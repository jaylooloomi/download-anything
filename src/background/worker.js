importScripts('/src/shared/youtube-id.js','/src/shared/history.js')
const t=chrome.i18n.getMessage
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll()
  chrome.contextMenus.create({id:'save', title:t('download'), contexts:['video','image','audio']})
  chrome.contextMenus.create({id:'pick', title:t('menuPick'), contexts:['all']})
  chrome.contextMenus.create({id:"center",title:t('downloadCenter'),contexts:["all"]})
  chrome.contextMenus.create({id:"hls",title:t('downloadAs','mp4'),contexts:["link"],targetUrlPatterns:["*://*/*.m3u8*","*://*/*.M3U8*"]})
})

async function notice(tab, message) {
  try {
    await chrome.scripting.executeScript({target:{tabId:tab.id}, args:[message], func: text => {
      const box = document.createElement('div')
      box.style.cssText = 'all:initial;position:fixed;top:24px;left:50%;transform:translateX(-50%);z-index:2147483647;color-scheme:light dark;background:light-dark(#303134,#e8eaed);color:light-dark(#fff,#202124);border-radius:10px;padding:12px 18px;font:14px system-ui;pointer-events:none'
      box.textContent = text
      document.documentElement.append(box)
      setTimeout(()=>box.remove(),4000)
    }})
  } catch {
    await chrome.action.setBadgeText({tabId:tab.id, text:'!'})
    await chrome.action.setTitle({tabId:tab.id, title:message})
  }
}

async function crop(tab, rect) {
  const check = async () => {
    const [active] = await chrome.tabs.query({active:true, windowId:tab.windowId})
    if (active?.id !== tab.id) throw new Error(t('tabSwitched'))
  }
  await check()
  const data = await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'})
  await check()
  const img = await createImageBitmap(await (await fetch(data)).blob())
  const sx = img.width / rect.vw, sy = img.height / rect.vh
  const canvas = new OffscreenCanvas(Math.round(rect.w*sx),Math.round(rect.h*sy))
  canvas.getContext('2d').drawImage(img,-Math.round(rect.x*sx),-Math.round(rect.y*sy))
  img.close()
  const encode = blob => new Promise((resolve,reject)=>{
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
  const scale = Math.min(1,400/canvas.width,400/canvas.height)
  const small = new OffscreenCanvas(Math.max(1,canvas.width*scale),Math.max(1,canvas.height*scale))
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height)
  return {image:await encode(await canvas.convertToBlob()),thumb:await encode(await small.convertToBlob({type:'image/jpeg'}))}
}

async function openVideo(href,tabId){
  const id=pointSaveVideoId(href)
  if(!id) throw Error(t('badVideoUrl'))
  await chrome.tabs.create({url:chrome.runtime.getURL('src/youtube/youtube.html')+'?source='+tabId+'#'+id})
}
async function center(url,info){
  const key=crypto.randomUUID()
  if(url) await chrome.storage.session.set({[key]:{...info,...(typeof url==='string'?{url}:{})}})
  await chrome.tabs.create({url:chrome.runtime.getURL('src/center/center.html')+(url?'#'+key:'')})
}
async function run(tab,url,frameId=0){
  try{
    const target={tabId:tab.id,frameIds:[frameId]}
    await chrome.scripting.executeScript({target,files:['src/content/page.js','src/content/picker.js']})
    await chrome.scripting.executeScript({target,func:src=>globalThis.pointSave(src),args:[url||null]})
  }catch{await notice(tab,t('pageBlocked'))}
}
// Runs inside the page. Players of Facebook, Instagram, Threads and TikTok hand the browser a
// stream, but their component keeps the address of the complete file, sound included.
function originalFile(mark){
  const el=document.querySelector('['+mark+']')
  let node=el,part
  while(node&&!part){
    const key=Object.keys(node).find(name=>name.startsWith('__reactFiber$'))
    part=node[key]
    node=node.parentElement
  }
  // The player's own component is close. Further up, the data may belong to other videos.
  for(let depth=0;part&&depth<25;depth++,part=part.return){
    const props=part.memoizedProps
    if(!props||typeof props!=='object') continue
    for(const player of Array.isArray(props.implementations)?props.implementations:[]){
      const url=player?.data?.hdSrc||player?.data?.sdSrc
      if(typeof url==='string') return {url}
    }
    const sizes=props.bitrateInfo||props.videoInfo?.bitrateInfo
    if(Array.isArray(sizes)){
      const area=({PlayAddr:file})=>(file.Width||0)*(file.Height||0)
      const [best]=sizes.filter(size=>size?.PlayAddr?.UrlList?.length)
        .sort((a,b)=>area(b)-area(a)||/h264/.test(b.CodecType)-/h264/.test(a.CodecType)||b.Bitrate-a.Bitrate)
      // This server only answers its own site.
      if(best) return {url:best.PlayAddr.UrlList[0],inPage:true}
    }
  }
}
// Only a document can hold a blob. This one has no window and closes itself when idle.
let keeper
const openKeeper=()=>keeper??=(async()=>{
  if(!await chrome.offscreen.hasDocument())
    await chrome.offscreen.createDocument({url:'src/background/keep.html',reasons:['BLOBS'],justification:'Saves files that only exist inside a page'})
})().finally(()=>{keeper=null})
// Files saved by a page do not carry the extension's id, so match the announced address.
chrome.downloads.onCreated.addListener(async item=>{
  const key='local-'+item.url
  const info=item.url.startsWith('blob:') && (await chrome.storage.session.get(key))[key]
  if(!info) return
  await remember(item.id,info)
  await chrome.storage.session.remove(key)
})
chrome.commands.onCommand.addListener((name,tab)=>{if(name==='picker' && tab) run(tab)})
chrome.contextMenus.onClicked.addListener((info,tab)=>{
  if(info.menuItemId==='center') return center()
  if(info.menuItemId==='hls') return center(info.linkUrl,{site:new URL(tab.url).hostname,page:pageOf(tab),origin:new URL(info.frameUrl||tab.url).origin})
  if(info.menuItemId==='save' && info.mediaType==='video' && pointSaveVideoId(info.frameUrl||info.pageUrl))
    return openVideo(info.frameUrl||info.pageUrl,tab.id)
  if(info.menuItemId==='save'&&info.srcUrl) return run(tab,info.srcUrl,info.frameId)
  return run(tab)
})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.url===chrome.runtime.getURL('src/popup/popup.html') && Number.isInteger(msg.focusTab)){
    chrome.tabs.update(msg.focusTab,{active:true})
      .then(tab=>chrome.windows.update(tab.windowId,{focused:true}))
      .then(()=>reply({ok:true}),()=>reply({ok:false}))
    return true
  }
  if(!sender.tab) return
  const task=async()=>{
    if(msg.youtube) return openVideo(sender.url,sender.tab.id)
    if(msg.rect){
      if(sender.frameId!==0) throw Error(t('topFrameOnly'))
      return crop(sender.tab,msg.rect)
    }
    const info={thumb:msg.thumb,site:new URL(sender.tab.url).hostname,page:pageOf(sender.tab)}
    if(msg.keeper) return openKeeper()
    if(/^data-pointsave-\d+$/.test(msg.original)){
      const [found]=await chrome.scripting.executeScript({target:{tabId:sender.tab.id,documentIds:[sender.documentId]},world:'MAIN',func:originalFile,args:[msg.original]})
      return {original:/^https:\/\//.test(found?.result?.url)?found.result:null}
    }
    if(msg.checkFolder) return {outside:await outsideFolder(msg.checkFolder,msg.sent)}
    if(msg.newFolder) return {folder:folderName()}
    if(/^Download Anything [\d -]+$/.test(msg.folder)) sortInto(msg.folder,msg.local||msg.url)
    if(msg.local) return chrome.storage.session.set({['local-'+msg.local]:info})
    if(msg.center) return center(msg.url||msg.links,{...info,origin:sender.origin,links:msg.links,duration:msg.duration,hero:msg.hero,title:msg.title})
    return {id:await download(msg.url,info,msg.name)}
  }
  task().then(result=>reply(result||{}),e=>reply({error:e.message}))
  return true
})
