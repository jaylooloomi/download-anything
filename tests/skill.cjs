// The agent command against local pages in a real Chrome: list, save and honest failures.
const {execFileSync,spawn}=require('node:child_process')
const {mkdtempSync,rmSync,writeFileSync,readFileSync,existsSync,readdirSync}=require('node:fs')
const assert=require('node:assert/strict')
const http=require('node:http'),os=require('node:os'),path=require('node:path')
const dir=mkdtempSync(path.join(os.tmpdir(),'download-anything-test-')),at=name=>path.join(dir,name)
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error',...args],{cwd:dir})
const picture=size=>['-f','lavfi','-i','testsrc2=s='+size+':r=10:d=20']
const tone=['-f','lavfi','-i','sine=d=20']
const h264=['-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac','-shortest']
ffmpeg(...picture('640x360'),...tone,...h264,'-movflags','+faststart','clip.mp4')
ffmpeg(...tone,'song.mp3')
ffmpeg(...picture('320x200'),'-frames:v','1','photo.png')
ffmpeg(...picture('400x300'),'-frames:v','1','late.png')
ffmpeg(...picture('40x40'),'-frames:v','1','tiny.png')
for(const [name,size] of [['low','320x180'],['high','1280x720']])
  ffmpeg(...picture(size),...tone,...h264,'-g','20','-hls_time','4','-hls_playlist_type','vod',name+'.m3u8')
writeFileSync(at('all.m3u8'),'#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=300000,RESOLUTION=320x180\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720\nhigh.m3u8\n')
writeFileSync(at('locked.m3u8'),readFileSync(at('high.m3u8'),'utf8').replace('#EXTINF','#EXT-X-KEY:METHOD=AES-128,URI="key"\n#EXTINF'))
const pages={
  '/plain':'<title>Plain clip</title><video src="clip.mp4" controls width="640"></video><img src="photo.png" alt="A test photo">',
  '/stream':'<title>Two sizes</title><video src="all.m3u8" controls muted autoplay width="640"></video>',
  '/locked':'<title>Locked</title><video controls width="640"><source src="locked.m3u8"></video>',
  '/blob':'<title>From memory</title><video controls width="640"></video><script>fetch("clip.mp4").then(r=>r.blob()).then(b=>document.querySelector("video").src=URL.createObjectURL(b))</script>',
  '/song':'<title>A song</title><audio src="song.mp3" controls></audio>',
  '/album':'<title>Album</title><img src="photo.png" alt="First"><img src="photo.png?again"><img src="tiny.png"><img src="gone.png" width="300" height="300"><div style="height:9000px"></div><img src="late.png" loading="lazy" width="400" height="300">',
  '/nothing':'<title>Members only</title><form><input type="password"></form>'
}
const types={mp4:'video/mp4',mp3:'audio/mpeg',png:'image/png',m3u8:'application/vnd.apple.mpegurl',ts:'video/mp2t'}
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://x')
  if(pathname==='/hang') return
  if(pages[pathname]) return response.writeHead(200,{'content-type':'text/html'}).end(pages[pathname])
  const file=at(path.basename(pathname))
  if(!existsSync(file)) return response.writeHead(404).end()
  const body=readFileSync(file),range=request.headers.range?.match(/bytes=(\d+)-(\d*)/)
  const headers={'content-type':types[path.extname(file).slice(1)],'accept-ranges':'bytes'}
  if(!range) return response.writeHead(200,{...headers,'content-length':body.length}).end(body)
  const from=Number(range[1]),to=Math.min(Number(range[2]||Infinity),body.length-1)
  response.writeHead(206,{...headers,'content-range':`bytes ${from}-${to}/${body.length}`,'content-length':to-from+1}).end(body.subarray(from,to+1))
})
const script=path.join(__dirname,'../skills/download-anything/scripts/download-anything.mjs')
const call=(...args)=>new Promise(done=>{
  const child=spawn(process.execPath,[script,...args])
  let out='',log=''
  child.stdout.on('data',data=>out+=data)
  child.stderr.on('data',data=>log+=data)
  child.on('exit',code=>{
    let value
    try{value=JSON.parse(out)}catch{value={broken:out+log}}
    done({code,...value})
  })
})
const streams=file=>execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,height','-of','csv=p=0',file]).toString().trim().split(/\r?\n/).join()
server.listen(0,'127.0.0.1',async()=>{
  const site='http://127.0.0.1:'+server.address().port,out=at('out')
  const save=(page,...more)=>call('save',site+page,'--out',out,...more)
  const check=(name,work)=>work().then(()=>console.log('ok  '+name),error=>{process.exitCode=1;console.log('BAD '+name+'\n'+error.message)})
  const saved=(r,kind)=>{
    assert.equal(r.code,0,JSON.stringify(r))
    assert.equal(r.file.type,kind)
    assert.equal(r.file.plays,true)
    assert.equal(readFileSync(r.file.path).length,r.file.bytes)
    assert.equal(path.dirname(r.file.path),out)
  }
  const cases=[
    ['list',async()=>{
      const r=await call('list',site+'/plain')
      assert.equal(r.code,0,JSON.stringify(r))
      assert.deepEqual(r.items.map(x=>[x.id,x.type,x.canSave]),[['v1','video',true],['i1','image',true]])
      assert.equal(r.items[0].main,true)
      assert.equal(Math.round(r.items[0].seconds),20)
      assert.equal(r.items[1].title,'A test photo')
    }],
    ['plain file, unchanged',async()=>{
      const r=await save('/plain')
      saved(r,'video')
      assert.ok(readFileSync(r.file.path).equals(readFileSync(at('clip.mp4'))))
    }],
    ['image',async()=>{
      const r=await save('/plain','--item','i1')
      saved(r,'image')
      assert.ok(readFileSync(r.file.path).equals(readFileSync(at('photo.png'))))
    }],
    ['qualities',async()=>assert.deepEqual((await call('list',site+'/stream')).items[0].qualities,[720,180])],
    ['stream, best size',async()=>{
      const r=await save('/stream')
      saved(r,'video')
      assert.equal(r.file.height,720)
      assert.match(streams(r.file.path),/video,720.*audio/)
    }],
    ['stream, limited size',async()=>{
      const r=await save('/stream','--quality','480p')
      saved(r,'video')
      assert.equal(r.file.height,180)
    }],
    ['blob',async()=>{
      const r=await save('/blob')
      saved(r,'video')
      assert.ok(readFileSync(r.file.path).equals(readFileSync(at('clip.mp4'))))
    }],
    ['music',async()=>saved(await save('/song'),'audio')],
    ['address of a file',async()=>saved(await save('/clip.mp4'),'video')],
    ['encrypted stream is refused',async()=>{
      const r=await save('/locked')
      assert.equal(r.code,1)
      assert.ok(['no-file','save-failed'].includes(r.error),JSON.stringify(r))
    }],
    ['page without media',async()=>{
      const r=await save('/nothing')
      assert.equal(r.code,1)
      assert.equal(r.error,'no-file')
      assert.equal(r.page.asksForPassword,true)
    }],
    ['all images of a page',async()=>{
      const r=await call('images',site+'/album','--out',at('album'))
      assert.equal(r.code,0,JSON.stringify(r))
      assert.equal(r.saved,3)
      assert.equal(path.dirname(r.folder),at('album'))
      assert.deepEqual(readdirSync(r.folder).sort(),r.files.map(file=>path.basename(file.path)).sort())
      assert.deepEqual(r.files.map(file=>file.width),[320,320,400])
      for(const [index,name] of ['photo.png','photo.png','late.png'].entries())
        assert.ok(readFileSync(r.files[index].path).equals(readFileSync(at(name))))
      assert.deepEqual(readdirSync(at('album')).length,1)
    }],
    ['image size limit',async()=>{
      const r=await call('images',site+'/album','--min','299','--out',at('large'))
      assert.equal(r.saved,1,JSON.stringify(r))
    }],
    ['page without images',async()=>{
      const r=await call('images',site+'/nothing','--out',at('none'))
      assert.equal(r.error,'no-file')
      assert.deepEqual(readdirSync(at('none')),[])
    }],
    ['several addresses, one fails',async()=>{
      const r=await call('save',site+'/plain',site+'/nothing',site+'/song','--out',at('many'))
      assert.equal(r.code,1)
      assert.deepEqual(r.results.map(x=>[x.url.slice(site.length),x.ok,x.error]),[['/plain',true,undefined],['/nothing',false,'no-file'],['/song',true,undefined]])
      assert.deepEqual(readdirSync(at('many')).sort(),['clip.mp4','song.mp3'])
    }],
    ['images of several pages',async()=>{
      const r=await call('images',site+'/plain',site+'/album','--out',at('pages'))
      assert.equal(r.ok,true,JSON.stringify(r))
      assert.notEqual(r.results[0].folder,r.results[1].folder)
      assert.deepEqual(r.results.map(x=>x.saved),[1,3])
    }],
    ['out of time keeps what is done',async()=>{
      const r=await call('save',site+'/plain',site+'/hang',site+'/song','--out',at('late'),'--timeout','14','--wait','60')
      assert.deepEqual(r.results.map(x=>x.error),[undefined,'timeout','timeout'],JSON.stringify(r))
    }],
    ['plugin version matches',async()=>{
      const read=file=>JSON.parse(readFileSync(path.join(__dirname,'..',file),'utf8'))
      assert.equal(read('.claude-plugin/plugin.json').version,read('manifest.json').version)
    }],
    ['unknown item',async()=>assert.equal((await save('/plain','--item','v9')).error,'not-found')],
    ['wrong arguments',async()=>{
      assert.equal((await call('save','file:///c:/x')).error,'usage')
      assert.equal((await call('save',site,'--quality','big')).error,'usage')
      assert.equal((await call('save',site,site+'/b','--item','v1')).error,'usage')
    }]
  ]
  // Three at a time keep the computer usable.
  const queue=[...cases]
  await Promise.all([1,2,3].map(async()=>{for(let next;next=queue.shift();) await check(...next)}))
  const kept=readdirSync(out)
  if(new Set(kept).size!==7||kept.some(name=>name.startsWith('.'))){process.exitCode=1;console.log('BAD files: '+kept.join(' | '))}
  server.close()
  rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})
  const left=readdirSync(os.tmpdir()).filter(name=>/^download-anything-\w{6}$/.test(name))
  if(left.length){process.exitCode=1;console.log('BAD temporary folders left: '+left)}
  console.log(process.exitCode?'skill: failed':'skill: all passed')
})
