importScripts('youtube-id.js','history.js')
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
      box.style.cssText = 'all:initial;position:fixed;top:24px;left:50%;transform:translateX(-50%);z-index:2147483647;color-scheme:light dark;background:light-dark(#30362e,#e4e9df);color:light-dark(#fff,#1b211a);border-radius:10px;padding:12px 18px;font:14px system-ui;pointer-events:none'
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
  const scale = Math.min(1,192/canvas.width,192/canvas.height)
  const small = new OffscreenCanvas(Math.max(1,canvas.width*scale),Math.max(1,canvas.height*scale))
  small.getContext('2d').drawImage(canvas,0,0,small.width,small.height)
  return {image:await encode(await canvas.convertToBlob()),thumb:await encode(await small.convertToBlob({type:'image/jpeg'}))}
}

async function openVideo(href,tabId){
  const id=pointSaveVideoId(href)
  if(!id) throw Error(t('badVideoUrl'))
  await chrome.tabs.create({url:chrome.runtime.getURL('youtube.html')+'?source='+tabId+'#'+id})
}
async function center(url,info){
  const key=crypto.randomUUID()
  if(url) await chrome.storage.session.set({[key]:{url,...info}})
  await chrome.tabs.create({url:chrome.runtime.getURL('center.html')+(url?'#'+key:'')})
}
async function download(url,info) {
  if(!/^(https?:\/\/|data:(image|video|audio)\/)/i.test(url)) throw Error(t('badSource'))
  const id = await chrome.downloads.download({url})
  const [{mime}] = await chrome.downloads.search({id})
  if(/^(text\/html|application\/xhtml\+xml)/i.test(mime)){
    await chrome.downloads.cancel(id).catch(()=>{})
    await chrome.downloads.removeFile(id).catch(()=>{})
    await chrome.downloads.erase({id})
    throw Error(t('gotPage'))
  }
  await remember(id,info)
}
async function run(tab,url,frameId=0){
  try{
    const target={tabId:tab.id,frameIds:[frameId]}
    await chrome.scripting.executeScript({target,files:['picker.js']})
    await chrome.scripting.executeScript({target,func:src=>globalThis.pointSave(src),args:[url||null]})
  }catch{await notice(tab,t('pageBlocked'))}
}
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
  if(info.menuItemId==='hls') return center(info.linkUrl)
  if(info.menuItemId==='save' && info.mediaType==='video' && pointSaveVideoId(info.frameUrl||info.pageUrl))
    return openVideo(info.frameUrl||info.pageUrl,tab.id)
  if(info.menuItemId==='save'&&info.srcUrl) return run(tab,info.srcUrl,info.frameId)
  return run(tab)
})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.url===chrome.runtime.getURL('popup.html') && Number.isInteger(msg.focusTab)){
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
    const info={thumb:msg.thumb,site:new URL(sender.tab.url).hostname}
    if(msg.local) return chrome.storage.session.set({['local-'+msg.local]:info})
    if(msg.center) return center(msg.url,info)
    return download(msg.url,info)
  }
  task().then(result=>reply(result||{}),e=>reply({error:e.message}))
  return true
})
