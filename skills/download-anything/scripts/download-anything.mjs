#!/usr/bin/env node
// Lets an agent use Download Anything: starts a separate Chrome with the extension, opens the
// page and hands the work to the extension's own download center. Prints JSON.
import {spawn} from 'node:child_process'
import {constants,copyFileSync,existsSync,linkSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {extname,join,parse,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

const usage=`Usage:
  node download-anything.mjs list <url>...
  node download-anything.mjs save <url>... [--item v1] [--quality 1080] [--out folder]
  node download-anything.mjs images <url>... [--min 100] [--out folder]

Options:
  --item     Item from "list", such as v1, a1 or i3. Default: the main video or song.
             Only with a single address.
  --quality  Tallest video size to take, such as 720. Default: the best one.
  --out      Where files go. Default: the Downloads folder.
  --min      Smallest width and height of an image in pixels. Default: 100.
  --wait     Seconds to wait for media to show up. Default: 20.
  --timeout  Seconds the whole command may take. Default: 900.
  --show     Use a visible Chrome window.`
const root=resolve(process.env.DOWNLOAD_ANYTHING_DIR||fileURLToPath(new URL('../../../',import.meta.url)))
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const problem=(code,message)=>Object.assign(Error(message),{code})

function readArguments(){
  let parsed
  try{
    parsed=parseArgs({allowPositionals:true,options:{item:{type:'string'},quality:{type:'string'},out:{type:'string'},
      min:{type:'string',default:'100'},
      wait:{type:'string',default:'20'},timeout:{type:'string',default:'900'},show:{type:'boolean'},help:{type:'boolean'}}})
  }catch(error){throw problem('usage',error.message)}
  const {values,positionals:[command,...urls]}=parsed
  if(values.help){console.log(usage);process.exit(0)}
  if(!['list','save','images'].includes(command)||!urls.length) throw problem('usage',usage)
  for(const url of urls) if(!/^https?:\/\//i.test(url)||!URL.canParse(url)) throw problem('usage','The address must start with http:// or https://: '+url)
  if(values.item&&(command!=='save'||urls.length>1)) throw problem('usage','--item works with "save" and a single address')
  const number=name=>{
    const value=Number(values[name]?.replace(/p$/i,''))
    if(!(value>0)) throw problem('usage','--'+name+' must be a number')
    return value
  }
  if(values.item&&!/^[vai]\d+$/.test(values.item)) throw problem('usage','--item looks like v1, a1 or i1')
  return {command,urls:[...new Set(urls)],min:number('min'),item:values.item,show:values.show,out:resolve(values.out||join(homedir(),'Downloads')),
    quality:values.quality?number('quality'):100000,wait:number('wait')*1000,timeout:number('timeout')*1000}
}
function findChrome(){
  const {env}=process
  const places=env.CHROME_PATH?[env.CHROME_PATH]:{
    win32:[env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA].filter(Boolean).map(dir=>join(dir,'Google/Chrome/Application/chrome.exe')),
    darwin:['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',join(homedir(),'Applications/Google Chrome.app/Contents/MacOS/Google Chrome')]
  }[process.platform]||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/opt/google/chrome/chrome']
  const found=places.find(existsSync)
  if(!found) throw problem('no-chrome','Google Chrome 137 or later was not found. Set CHROME_PATH to its program file.')
  return found
}

// A Chrome of our own with an empty profile. The user's Chrome and sign-ins stay untouched.
async function startChrome({out,keep,show}){
  const program=findChrome()
  const profile=mkdtempSync(join(tmpdir(),'download-anything-'))
  // Files are finished in a folder of their own, next to where they will go.
  const files=keep?mkdtempSync(join(out,'.download-anything-')):join(profile,'files')
  mkdirSync(join(profile,'Default'))
  writeFileSync(join(profile,'Default/Preferences'),JSON.stringify({
    download:{default_directory:files,prompt_for_download:false},extensions:{ui:{developer_mode:true}}}))
  const chrome=spawn(program,['--remote-debugging-pipe','--enable-unsafe-extension-debugging','--user-data-dir='+profile,
    '--no-first-run','--no-default-browser-check','--lang=en-US','--mute-audio','--autoplay-policy=no-user-gesture-required',
    '--window-size=1300,900',...(show?[]:['--headless=new']),'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']})
  const waiting=new Map(),sessions=new Map()
  let next=0,rest=Buffer.alloc(0),gone=false
  const ended=new Promise(done=>{
    const end=()=>{
      gone=true
      for(const [,reject] of waiting.values()) reject(problem('chrome','Chrome closed unexpectedly'))
      waiting.clear()
      done()
    }
    chrome.on('exit',end)
    chrome.on('error',end)
  })
  chrome.stdio[3].on('error',()=>{})
  chrome.stdio[4].on('data',data=>{
    rest=Buffer.concat([rest,data])
    for(let end;(end=rest.indexOf(0))>=0;rest=rest.subarray(end+1)){
      const message=JSON.parse(rest.subarray(0,end))
      const [done,reject]=waiting.get(message.id)||[]
      waiting.delete(message.id)
      if(message.error) reject?.(Error(message.error.message))
      else done?.(message.result)
    }
  })
  const send=(method,params={},sessionId)=>new Promise((done,reject)=>{
    if(gone) return reject(problem('chrome','Chrome is closed'))
    waiting.set(++next,[done,reject])
    chrome.stdio[3].write(JSON.stringify({id:next,method,params,sessionId})+'\0')
  })
  // Runs a function in a tab and returns its result.
  async function run(tab,work,...args){
    if(!sessions.has(tab)) sessions.set(tab,(await send('Target.attachToTarget',{targetId:tab,flatten:true})).sessionId)
    const expression='('+work+')(...'+JSON.stringify(args)+')'
    const {result,exceptionDetails:failed}=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},sessions.get(tab))
    if(failed) throw Error(failed.exception?.description?.split('\n')[0].replace(/^\w*Error: /,'')||failed.text)
    return result.value
  }
  const open=async(url,background)=>(await send('Target.createTarget',{url,background})).targetId
  async function go(tab,url){
    const {sessionId}=await send('Target.attachToTarget',{targetId:tab,flatten:true})
    const {errorText}=await send('Page.navigate',{url},sessionId)
    if(errorText) throw problem('page','The page did not open: '+errorText)
  }
  async function close(){
    if(!gone){
      send('Browser.close').catch(()=>{})
      await Promise.race([ended,sleep(5000)])
      if(!gone) chrome.kill()
      await Promise.race([ended,sleep(3000)])
    }
    // Windows may hold the files a little longer.
    for(const dir of [profile,files]) try{rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
    catch{console.error('Could not remove the temporary folder '+dir)}
  }
  return {send,run,open,go,close}
}
async function until(check,ms,message){
  for(const end=Date.now()+ms;Date.now()<end;await sleep(200)){
    const value=await check().catch(()=>null)
    if(value) return value
  }
  throw problem('chrome',message)
}

// The functions below run inside the download center and use its code.
async function scanPage(address,nudge){
  const tab=(await chrome.tabs.query({})).find(tab=>tab.id===address.tab)
  const target={tabId:tab.id,allFrames:true}
  const limited=work=>Promise.race([work,new Promise(done=>setTimeout(done,4000))])
  await limited(chrome.scripting.executeScript({target,files:['src/content/page.js'],injectImmediately:true}))
  const frames=await limited(chrome.scripting.executeScript({target,func:inspectVideos,injectImmediately:true}))||[]
  const items=[]
  for(const {documentId,frameId,result} of frames) for(const video of result||[]){
    const item={...video,...(video.youtube?{mode:'download',format:'MP4'}:{}),documentId,top:!frameId,tabId:tab.id,page:tab.url}
    // Some players fetch nothing before they play.
    if(nudge&&item.paused&&!item.youtube&&!item.remote) await limited(askPage(item,'toggle').catch(()=>{}))
    items.push(item)
  }
  const [{result:page}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>({
    title:document.title,url:location.href,ready:document.readyState==='complete',
    status:performance.getEntriesByType('navigation')[0]?.responseStatus,
    password:!!document.querySelector('input[type=password]'),
    images:[...new Map([...document.images].filter(i=>i.naturalWidth>=100&&i.naturalHeight>=100)
      .map(i=>[i.currentSrc||i.src,{url:i.currentSrc||i.src,title:i.alt.trim().slice(0,200),width:i.naturalWidth,height:i.naturalHeight}])).values()]
  })})
  return {...page,items}
}
async function describeItem(item){
  if(item.youtube||!['download','sources'].includes(item.mode)) return {}
  const {url,links,duration,hero,advert,origin}=await askPage(item,'source')
  const info={hero,duration}
  const list=/\.m3u8([?#]|$)/i.test(url)
  if(!list&&item.mode==='download'&&!advert) return info
  return onBehalf(origin,async()=>{
    const signal=AbortSignal.timeout(30000)
    const source=list?url:(await matchPlaylists(links,duration,signal,hero))[0]?.link
    if(!source) return info
    const text=await (await fetch(source,{signal})).text()
    const qualities=[...new Set([...text.matchAll(/^#EXT-X-STREAM-INF:.*RESOLUTION=\d+x(\d+)/gm)].map(m=>Number(m[1])))]
    return {...info,qualities:qualities.sort((a,b)=>b-a)}
  })
}
async function startJob(item,max){
  const key=crypto.randomUUID()
  await chrome.storage.session.set({[key]:{items:[item],single:true,max}})
  return key
}
async function saveImage(url,info){
  const file=await follow(await download(url,info,info.title),null,AbortSignal.timeout(60000))
  return {path:file.filename,bytes:file.fileSize}
}
// Many pages load their images only when they are about to be seen.
async function scrollPage(tab){
  await chrome.scripting.executeScript({target:{tabId:tab},func:async()=>{
    const end=Date.now()+12000
    for(let y=0;y<document.documentElement.scrollHeight&&Date.now()<end;y+=innerHeight*0.8){
      scrollTo({top:y,behavior:'instant'})
      await new Promise(done=>setTimeout(done,150))
    }
    await Promise.race([new Promise(done=>setTimeout(done,5000)),
      Promise.all([...document.images].filter(i=>!i.complete).map(i=>new Promise(done=>i.onload=i.onerror=done)))])
  }})
}
// Opens the finished file to make sure that it plays.
function readFile(){
  const el=document.querySelector('video,img')
  if(el?.tagName==='IMG') return el.complete&&el.naturalWidth?{width:el.naturalWidth,height:el.naturalHeight}:null
  if(el?.error) return {error:true}
  return el?.readyState>=2?{width:el.videoWidth,height:el.videoHeight,duration:el.duration}:null
}

// Several commands may save files of the same name at once, and none may replace another.
function moveInto(folder,file){
  const {name,ext}=parse(file)
  for(let n=0;;n++){
    const path=join(folder,name+(n?' ('+n+')':'')+ext)
    try{
      try{linkSync(file,path)}
      catch(error){
        if(error.code==='EEXIST') throw error
        copyFileSync(file,path,constants.COPYFILE_EXCL)
      }
      return path
    }catch(error){if(error.code!=='EEXIST') throw error}
  }
}
function newFolder(out,name){
  for(let n=0;;n++){
    const path=join(out,name+(n?' ('+n+')':''))
    try{mkdirSync(path);return path}
    catch(error){if(error.code!=='EEXIST') throw error}
  }
}
const usable=item=>['download','sources'].includes(item.mode)
const seconds=value=>value>0?Math.round(value*10)/10:undefined
async function collect(browser,center,tab,{wait,item}){
  const begin=Date.now()
  let page,before,nudged=false
  for(;;){
    page=await browser.run(center,scanPage,{tab},!nudged&&Date.now()-begin>4000).catch(error=>{page??={error};return page})
    const age=Date.now()-begin
    if(age>4000) nudged=true
    const {items=[]}=page
    const now=items.map(x=>[x.id,x.mode,x.duration>0].join()).join()+page.images?.length
    const settled=now===before&&page.ready
    before=now
    const known=items.some(x=>usable(x)&&(x.duration>0||x.youtube||x.remote))
    if(settled&&age>2500&&(known||item?.[0]==='i')) break
    if(settled&&age>8000&&!items.length) break
    if(age>wait) break
    await sleep(700)
  }
  if(!page.items) throw problem('page',page.error?.message||'The page could not be opened')
  const counts={v:0,a:0}
  const media=[]
  for(const raw of page.items){
    const kind=raw.audio?'a':'v'
    const more=await browser.run(center,describeItem,raw).catch(()=>({}))
    media.push({id:kind+ ++counts[kind],raw,...more})
  }
  const ready=media.filter(x=>usable(x.raw))
  const longest=list=>[...list].sort((a,b)=>(b.duration||b.raw.duration)-(a.duration||a.raw.duration))[0]
  const main=ready.find(x=>x.raw.youtube&&x.raw.top)||longest(ready.filter(x=>x.raw.top&&x.hero))||
    longest(ready.filter(x=>!x.raw.audio))||longest(ready)
  return {page,media,main}
}
async function youtubeSizes(browser,base,id){
  const tab=await browser.open(base+'src/youtube/youtube.html#'+id,true)
  const found=await until(()=>browser.run(tab,()=>{
    if(document.body.dataset.state==='failed') return {error:document.querySelector('#status').textContent}
    const sizes=[...document.querySelector('#choices').children].map(x=>parseInt(x.textContent))
    return sizes.length?{qualities:sizes}:null
  }),120000,'YouTube did not answer')
  await browser.send('Target.closeTarget',{targetId:tab})
  return found
}
function report({page,media,main},images){
  return {
    page:{title:page.title,url:page.url,status:page.status||undefined,asksForPassword:page.password||undefined},
    items:[...media.map(({id,raw,duration,qualities,error})=>({id,type:raw.audio?'audio':'video',title:raw.title,
      main:id===main?.id||undefined,seconds:seconds(duration||raw.duration),format:raw.format||undefined,
      qualities:qualities?.length?qualities:undefined,canSave:usable(raw)&&!error,
      reason:error||(usable(raw)?undefined:'The page offers no complete file')})),
    ...images]
  }
}
async function main(){
  const options=readArguments()
  if(!existsSync(join(root,'manifest.json'))) throw problem('no-extension','Download Anything was not found in '+root+'. Set DOWNLOAD_ANYTHING_DIR to its folder.')
  const keep=options.command!=='list'
  if(keep) mkdirSync(options.out,{recursive:true})
  const browser=await startChrome({...options,keep})
  const stop=()=>browser.close().finally(()=>process.exit(1))
  process.once('SIGINT',stop)
  process.once('SIGTERM',stop)
  let timer
  const late=new Promise((_,reject)=>{timer=setTimeout(()=>reject(problem('timeout','Stopped after '+options.timeout/1000+' seconds')),options.timeout)})
  const results=[]
  try{
    const session=await Promise.race([prepare(browser),late])
    for(const url of options.urls){
      try{results.push({url,ok:true,...await Promise.race([work(session,url,options),late])})}
      catch(error){
        results.push({url,...failure(error)})
        // Without Chrome or time, the rest cannot work either.
        if(!['timeout','chrome'].includes(error.code)) continue
        for(const left of options.urls.slice(results.length)) results.push({url:left,...failure(problem(error.code,'Not started: '+error.message))})
        break
      }
    }
  }finally{clearTimeout(timer);await browser.close()}
  if(results.length>1) return {ok:results.every(result=>result.ok),results}
  const {url,...only}=results[0]
  return only
}
const failure=error=>({ok:false,error:error.code||'failed',message:error.message,page:error.page})
async function prepare(browser){
  const {id}=await browser.send('Extensions.loadUnpacked',{path:root})
  const base='chrome-extension://'+id+'/'
  const center=await browser.open(base+'src/center/center.html',true)
  await until(()=>browser.run(center,()=>typeof startBatch==='function'&&typeof inspectVideos==='function'),15000,'Download Anything did not start')
  return {browser,base,center}
}
// Every address gets its own tabs, which are closed before the next one.
async function work({browser,base,center},url,options){
  const tabs=[]
  const open=async(...args)=>{
    const tab=await browser.open(...args)
    tabs.push(tab)
    return tab
  }
  try{return await visit({...browser,open},base,center,{...options,url})}
  finally{for(const targetId of tabs) await browser.send('Target.closeTarget',{targetId}).catch(()=>{})}
}
async function saveImages(browser,center,tab,found,info,{out,min}){
  await browser.run(center,scrollPage,tab).catch(()=>{})
  const page=await browser.run(center,scanPage,{tab},false).catch(()=>found.page)
  const wanted=page.images.filter(image=>image.width>=min&&image.height>=min)
  if(!wanted.length) throw Object.assign(problem('no-file','No images of at least '+min+' pixels were found'),{page:report(found,[]).page})
  console.error('Saving '+wanted.length+' images')
  const files=[],failed=[],queue=wanted.entries()
  let folder
  await Promise.all([1,2,3,4].map(async()=>{
    for(const [order,image] of queue){
      const about={order,title:image.title||undefined,width:image.width,height:image.height}
      try{
        if(!/^(https?|data):/.test(image.url)) throw Error('This image exists only inside the page')
        const {path,bytes}=await browser.run(center,saveImage,image.url,{...info,title:image.title||page.title})
        folder??=newFolder(out,await browser.run(center,()=>folderName()))
        files.push({...about,path:moveInto(folder,path),bytes})
      }catch(error){
        if(error.code==='chrome') throw error
        failed.push({...about,url:image.url.slice(0,300),message:error.message})
      }
    }
  }))
  if(!files.length) throw problem('save-failed','None of '+wanted.length+' images could be saved: '+failed[0].message)
  const sorted=list=>list.sort((a,b)=>a.order-b.order).map(({order,...rest})=>rest)
  return {folder,saved:files.length,files:sorted(files),failed:failed.length?sorted(failed):undefined}
}
async function visit(browser,base,center,options){
  const known=await browser.run(center,async()=>(await chrome.tabs.query({})).map(tab=>tab.id))
  const view=await browser.open('about:blank')
  const tab=await until(()=>browser.run(center,async known=>(await chrome.tabs.query({})).find(tab=>!known.includes(tab.id))?.id,known),10000,'The page did not open')
  await browser.go(view,options.url)
  const onlyImages=options.command==='images'
  const found=await collect(browser,center,tab,onlyImages?{...options,item:'i'}:options)
  const images=found.page.images.map((image,index)=>({id:'i'+(index+1),type:'image',...image,title:image.title||undefined,
    url:image.url.startsWith('data:')?undefined:image.url,canSave:/^(https?|data):/.test(image.url)}))
  if(options.command==='list'){
    for(const item of found.media) if(item.raw.youtube) Object.assign(item,await youtubeSizes(browser,base,item.raw.youtube))
    return report(found,images)
  }

  let result
  const info={thumb:'',site:new URL(found.page.url).hostname,page:found.page.url}
  if(onlyImages) return {page:report(found,[]).page,...await saveImages(browser,center,tab,found,info,options)}
  if(options.item?.[0]==='i'){
    const index=Number(options.item.slice(1))-1,image=found.page.images[index]
    if(!image) throw problem('not-found','This page has no item '+options.item)
    result={item:options.item,type:'image',title:image.title||undefined,...await browser.run(center,saveImage,image.url,{...info,title:image.title||found.page.title})}
  }else{
    const chosen=options.item?found.media.find(item=>item.id===options.item):found.main
    if(!chosen){
      const note=found.media.length?'The page plays media but offers no complete file':'No video or music was found'
      throw Object.assign(problem(options.item?'not-found':'no-file',options.item?'This page has no item '+options.item:note),{page:report(found,[]).page})
    }
    if(!usable(chosen.raw)) throw problem('no-file','The page offers no complete file for '+chosen.id)
    const key=await browser.run(center,startJob,chosen.raw,options.quality)
    const job=await browser.open(base+'src/center/center.html#'+key,true)
    let shown
    for(;;await sleep(500)){
      const now=await browser.run(job,()=>{
        const [job]=batch.jobs
        return job&&{state:job.state,text:job.note.textContent,path:job.file?.filename,bytes:job.file?.fileSize}
      }).catch(error=>{if(error.code) throw error})
      if(!now) continue
      if(now.state==='failed') throw problem('save-failed',now.text)
      if(now.state==='done'&&now.path){
        result={item:chosen.id,type:chosen.raw.audio?'audio':'video',title:chosen.raw.title,path:now.path,bytes:now.bytes}
        break
      }
      const step=now.text.replace(/\d.*$/,'').trim()
      if(step!==shown) console.error(shown=step)
    }
  }
  if(!existsSync(result.path)) throw problem('save-failed','Chrome reported a file that is not there: '+result.path)
  result.path=moveInto(options.out,result.path)
  if(/^\.(mp4|webm|mp3|m4a|aac|wav|ogg|flac|jpe?g|png|gif|webp|avif)$/i.test(extname(result.path))){
    const check=await browser.open(pathToFileURL(result.path).href)
    const facts=await until(()=>browser.run(check,readFile),15000,'').catch(()=>({error:true}))
    result.plays=!facts.error
    if(facts.width) Object.assign(result,{width:facts.width,height:facts.height})
    result.seconds=seconds(facts.duration)
  }
  return {page:report(found,[]).page,file:result}
}

main().catch(failure).then(result=>{
  console.log(JSON.stringify(result,null,2))
  if(!result.ok) process.exitCode=1
})
