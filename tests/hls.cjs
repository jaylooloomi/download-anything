// Streams with separate sound: playlist choice, download and a lossless merge. No network.
const {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const os=require('node:os'),path=require('node:path')
const root=path.join(__dirname,'..'),read=file=>readFileSync(path.join(root,file),'utf8')
const dir=mkdtempSync(path.join(os.tmpdir(),'pointsave-')),at=name=>path.join(dir,name)
const slash=file=>file.replaceAll('\\','/')
const site='https://example.test/'
const fetch=async url=>{
  const file=at(url.slice(site.length))
  const response=new Response(existsSync(file)?readFileSync(file):'',{status:existsSync(file)?200:404})
  return Object.defineProperty(response,'url',{value:url})
}
const chrome={runtime:{getURL:file=>pathToFileURL(path.join(root,file)).href}}
const {assemble,mergeToMp4,matchPlaylists}=new Function('chrome','fetch','t','load','globalThis','$',
  read('src/shared/hls.js')+read('src/shared/convert.js').replaceAll('await import(','await load(')+read('src/center/batch.js')+';return {assemble,mergeToMp4,matchPlaylists}')(
  chrome,fetch,key=>key,url=>import(url),{},()=>{})
const {signal}=new AbortController()
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args])
const frames=(file,stream)=>execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:'+stream,'-fps_mode','passthrough','-f','framemd5','-'],{maxBuffer:1e8})
  .toString().split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(',').at(-1).trim())
;(async()=>{
  try{
    ffmpeg('-f','lavfi','-i','testsrc2=s=320x180:r=25','-f','lavfi','-i','sine=440','-t','8','-c:v','libx264','-preset','veryfast','-bf','2','-g','50','-pix_fmt','yuv420p','-c:a','aac',at('source.mp4'))
    for(const [type,ext] of [['fmp4','m4s'],['mpegts','ts']]) for(const track of ['v','a'])
      ffmpeg('-i',at('source.mp4'),'-map','0:'+track,'-c','copy','-f','hls','-hls_time','2','-hls_playlist_type','vod','-hls_segment_type',type,
        '-hls_fmp4_init_filename',track+'.init.mp4','-hls_segment_filename',at(type+track+'%d.'+ext),slash(at(type+track+'.m3u8')))
    ffmpeg('-i',at('source.mp4'),'-map','0:a','-c','copy','-f','segment','-segment_time','2','-segment_list',at('plaina.m3u8'),'-segment_format','adts',at('plain%d.aac'))
    const master=(video,audio)=>['#EXTM3U','#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="other",DEFAULT=NO,URI="missing.m3u8"',
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="main",DEFAULT=YES,URI="'+audio+'a.m3u8"',
      '#EXT-X-STREAM-INF:AVERAGE-BANDWIDTH=1,BANDWIDTH=900000,CODECS="avc1.4d400d,mp4a.40.2",RESOLUTION=320x180,AUDIO="a"',video+'v.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=640x360,AUDIO="a"',video+'v.m3u8?big'].join('\n')
    for(const [name,video,audio] of [['fmp4','fmp4','fmp4'],['ts','mpegts','mpegts'],['aac','mpegts','plain']]){
      writeFileSync(at(name+'.m3u8'),master(video,audio))
      let offered
      const result=await assemble(site+name+'.m3u8',async list=>{offered=list;return list[1].url},()=>{},signal)
      assert.deepEqual(offered.map(v=>v.label),['360p · 500 kbps','180p · 900 kbps'])
      let out=Buffer.alloc(0)
      await mergeToMp4(result.blob,result.audio,new WritableStream({write({data,position}){
        if(out.length<position+data.length) out=Buffer.concat([out,Buffer.alloc(position+data.length-out.length)])
        out.set(data,position)
      }}),()=>{},signal)
      const file=at(name+'.out.mp4')
      writeFileSync(file,out)
      assert.deepEqual(frames(file,'v'),frames(at('source.mp4'),'v'),name+' frames')
      assert.ok(Math.abs(frames(file,'a').length-frames(at('source.mp4'),'a').length)<=2,name+' sound')
      const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_entries','stream=codec_type,start_time',file])).streams
      assert.ok(Math.abs(streams[0].start_time-streams[1].start_time)<0.1,name+' sync '+JSON.stringify(streams))
      console.log(name,'merged')
    }
    writeFileSync(at('locked.m3u8'),'#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="k"\n#EXTINF:2,\nx.ts\n#EXT-X-ENDLIST')
    await assert.rejects(assemble(site+'locked.m3u8',null,()=>{},signal),/hlsEncrypted/)
    // The list with sizes wins. During an ad, the much longer video is meant.
    writeFileSync(at('film.m3u8'),'#EXTM3U\n#EXTINF:600,\nx.ts\n#EXT-X-ENDLIST')
    const links=['fmp4v','fmp4','film','gone'].map(name=>site+name+'.m3u8')
    assert.equal((await matchPlaylists(links,8,signal))[0].link,site+'fmp4.m3u8')
    const [film]=await matchPlaylists(links,8,signal,true)
    assert.deepEqual([film.link,film.advert],[site+'film.m3u8',true])
    assert.deepEqual(await matchPlaylists(links,300,signal,true),[])
    console.log('HLS passed.')
  }finally{rmSync(dir,{recursive:true})}
})().catch(e=>{console.error(e);process.exit(1)})
