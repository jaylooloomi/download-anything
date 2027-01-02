// Draws a scene frame by frame in Chrome and makes an MP4 and a GIF for the READMEs of it.
// Usage: node tools/demo/render.cjs <tour|tour-en|batch|batch-en> [--serve | --at=1,7.8,30 <folder>]   Needs Chrome and FFmpeg.
const {spawn,execFileSync}=require('node:child_process')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const root=path.join(__dirname,'../..'),FPS=30,WORKERS=3
const chrome=process.env.CHROME||{win32:'C:/Program Files/Google/Chrome/Application/chrome.exe',darwin:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}[process.platform]||'google-chrome'
const scenes={tour:['demo.html',46],'tour-en':['demo.html?en',46],batch:['batch.html',24],'batch-en':['batch.html?en',24]}
const [scene,mode,target]=process.argv.slice(2)
if(!scenes[scene]) throw Error('Name a scene: '+Object.keys(scenes).join(', '))
const [document,LENGTH]=scenes[scene]
const types={'.jpg':'image/jpeg','.css':'text/css','.html':'text/html','.js':'text/javascript','.png':'image/png'}
const server=http.createServer((request,response)=>{
  const file=path.join(root,decodeURIComponent(new URL(request.url,'http://x').pathname))
  if(!file.startsWith(root+path.sep)||!types[path.extname(file)]||!fs.existsSync(file)) return response.writeHead(404).end()
  response.writeHead(200,{'Content-Type':types[path.extname(file)]}).end(fs.readFileSync(file))
})
async function open(url){
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pointsave-demo-'))
  const browser=spawn(chrome,['--headless=new','--remote-debugging-pipe','--no-first-run','--hide-scrollbars','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']})
  const waiting=new Map()
  let next=0,rest=Buffer.alloc(0)
  browser.stdio[4].on('data',data=>{
    rest=Buffer.concat([rest,data])
    for(let end;(end=rest.indexOf(0))>=0;rest=rest.subarray(end+1)){
      const {id,result,error}=JSON.parse(rest.subarray(0,end)),call=waiting.get(id)
      waiting.delete(id)
      if(call) error?call.reject(Error(error.message)):call.resolve(result)
    }
  })
  const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
    waiting.set(++next,{resolve,reject})
    browser.stdio[3].write(JSON.stringify({id:next,method,params,sessionId})+'\0')
  })
  const {targetId}=await send('Target.createTarget',{url:'about:blank'})
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
  const page=(method,params)=>send(method,params,sessionId)
  const run=async expression=>{
    const {exceptionDetails}=await page('Runtime.evaluate',{expression,awaitPromise:true})
    if(exceptionDetails) throw Error(exceptionDetails.exception?.description||exceptionDetails.text)
  }
  await page('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:2,mobile:false})
  await page('Page.enable')
  await page('Page.navigate',{url})
  await run('new Promise(done=>{const until=Date.now()+9000,wait=()=>Date.now()>until?done():window.ready?ready.then(done):setTimeout(wait,50);wait()})').catch(()=>new Promise(r=>setTimeout(r,800)).then(()=>run('ready')))
  return {
    async shot(time,file){
      await run(`frame(${time})`)
      const {data}=await page('Page.captureScreenshot',{format:'jpeg',quality:96})
      fs.writeFileSync(file,Buffer.from(data,'base64'))
    },
    async close(){
      const gone=new Promise(done=>browser.on('exit',done))
      send('Browser.close').catch(()=>{})
      await gone
      fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})
    }
  }
}
server.listen(mode==='--serve'?8123:0,'127.0.0.1',async()=>{
  const url=`http://127.0.0.1:${server.address().port}/tools/demo/${document}`
  if(mode==='--serve') return console.log(url)
  const at=mode?.match(/^--at=(.+)/)?.[1].split(',').map(Number)
  const folder=at?target:fs.mkdtempSync(path.join(os.tmpdir(),'pointsave-frames-'))
  const times=at||Array.from({length:FPS*LENGTH},(_,i)=>i/FPS)
  await Promise.all(Array.from({length:WORKERS},async(_,worker)=>{
    const page=await open(url+'#record')
    for(let i=worker;i<times.length;i+=WORKERS) await page.shot(times[i],path.join(folder,String(i).padStart(5,'0')+'.jpg'))
    await page.close()
  }))
  server.close()
  if(at) return
  const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-y','-framerate',String(FPS),'-i',path.join(folder,'%05d.jpg'),...args])
  const out=path.join(root,'docs/demo')
  fs.mkdirSync(out,{recursive:true})
  ffmpeg('-c:v','libx264','-preset','slow','-crf','20','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path.join(out,'pointsave-'+scene+'.mp4'))
  // GitHub plays GIFs inside a README, but no MP4 from the repository.
  ffmpeg('-vf','fps=10,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',path.join(out,'pointsave-'+scene+'.gif'))
  fs.rmSync(folder,{recursive:true})
})
