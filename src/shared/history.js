// Saves like a web page does. Chrome drops the name passed to downloads.download
// if another extension handles onDeterminingFilename, leaving an unnamed file.
async function saveAs(url,filename){
  const created=new Promise((done,reject)=>{
    const found=item=>{
      if(item.url!==url) return
      chrome.downloads.onCreated.removeListener(found)
      done(item.id)
    }
    chrome.downloads.onCreated.addListener(found)
    setTimeout(()=>{chrome.downloads.onCreated.removeListener(found);reject(Error(t('downloadStopped')))},15000)
  })
  // A batch sorts its files into a folder, also those of pages it embeds.
  parent.claimFile?.(url)
  const link=document.createElement('a')
  link.href=url
  link.download=filename
  link.click()
  return created
}
// Pages opened in incognito leave no address behind.
const pageOf=tab=>tab.incognito?'':tab.url
// Preview and source page of each download. Chrome's own list has neither.
async function remember(id,{thumb,site,page}={}){
  if(!/^https?:\/\//.test(page)||page.length>2000) page=''
  if(typeof thumb!=='string'||!/^(https?:\/\/|data:image\/(jpeg|png);)/.test(thumb)||thumb.length>45000) thumb=''
  const save=thumb=>chrome.storage.local.set({['download-'+id]:{thumb,site:String(site||'').slice(0,100),page}})
  // The list still works without a picture if storage is full.
  await save(thumb).catch(()=>save(''))
  const number=key=>Number(key.slice(9))
  const keys=Object.keys(await chrome.storage.local.get()).filter(key=>key.startsWith('download-'))
  await chrome.storage.local.remove(keys.sort((a,b)=>number(b)-number(a)).slice(200))
}
// Streams are often just called "index.mp4" or a number. Such files get the page's title instead.
function betterName(url,title){
  const [,name,ext]=url.match(/^https?:[^?#]*\/([^/?#]*)\.(mp4|webm|mov|m4v|mp3|m4a|aac|ogg|opus|wav|flac)(?:[?#]|$)/i)||[]
  if(title && ext && /^(index|video|videoplayback|source|stream|media|master|playlist|file|default|[\da-f-]{12,}|[\w-]{60,}|\d+)$/i.test(name))
    return fileName(title)+'.'+ext.toLowerCase()
}
async function download(url,info,title) {
  if(!/^(https?:\/\/|data:(image|video|audio)\/)/i.test(url)) throw Error(t('badSource'))
  const filename=betterName(url,title)
  // Chrome does not tell the folder's listener about this name.
  if(filename&&folders.has(url)) names.set(url,filename)
  const id = await chrome.downloads.download({url,filename})
  const [{mime}] = await chrome.downloads.search({id})
  if(/^(text\/html|application\/xhtml\+xml)/i.test(mime)){
    await chrome.downloads.cancel(id).catch(()=>{})
    await chrome.downloads.removeFile(id).catch(()=>{})
    await chrome.downloads.erase({id})
    throw Error(t('gotPage'))
  }
  await remember(id,info)
  return id
}
const fileName=title=>'Download Anything - '+title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,96).trim()
// Resolves when Chrome has finished the file. Events also arrive on time in a
// background tab, where timers may run only once a minute.
function follow(id,progress,signal){
  return new Promise((resolve,reject)=>{
    let timer
    const end=(settle,value)=>{
      clearInterval(timer)
      chrome.downloads.onChanged.removeListener(changed)
      signal?.removeEventListener('abort',cancel)
      settle(value)
    }
    const check=async()=>{
      const [file]=await chrome.downloads.search({id})
      if(file?.state==='complete') end(resolve,file)
      else if(file?.state!=='in_progress') end(reject,Error(t('downloadStopped')+(file?.error?' '+file.error:'')))
      else progress?.(file)
    }
    const changed=change=>{if(change.id===id&&change.state) check()}
    const cancel=()=>{
      chrome.downloads.cancel(id).catch(()=>{})
      end(reject,signal.reason)
    }
    chrome.downloads.onChanged.addListener(changed)
    signal?.addEventListener('abort',cancel)
    timer=setInterval(check,700)
    if(signal?.aborted) cancel()
    else check()
  })
}
function folderName(date=new Date()){
  const two=n=>String(n).padStart(2,'0')
  return 'Download Anything '+[date.getFullYear(),two(date.getMonth()+1),two(date.getDate())].join('-')+' '+
    [date.getHours(),date.getMinutes(),date.getSeconds()].map(two).join('')
}
// Puts a coming download into a folder, by its address. Chrome lets the most recently
// installed extension decide. If that is another one, files keep their names but land
// in the main download folder.
const folders=new Map(),names=new Map()
function sortInto(folder,url){
  folders.set(url,folder)
  if(!chrome.downloads.onDeterminingFilename.hasListener(intoFolder)) chrome.downloads.onDeterminingFilename.addListener(intoFolder)
  setTimeout(()=>{if(folders.get(url)===folder) unsort(url)},120000)
}
function unsort(url){
  folders.delete(url)
  names.delete(url)
  // Listening can cost other extensions their file names, so stop when idle.
  if(!folders.size) chrome.downloads.onDeterminingFilename.removeListener(intoFolder)
}
function intoFolder(item,suggest){
  const key=item.url
  if(!folders.has(key)) return suggest()
  suggest({filename:folders.get(key)+'/'+(names.get(key)||item.filename).split(/[\\/]/).pop(),conflictAction:'uniquify'})
  unsort(key)
}
const inFolder=(file,folder)=>file.filename.split(/[\\/]/).at(-2)===folder
// Whether any of the sent files went elsewhere. Chrome sets the path shortly after
// a download starts, so give the last ones a moment.
async function outsideFolder(folder,sent){
  for(let tries=0;;tries++){
    const found=await Promise.all(sent.map(({id,url})=>chrome.downloads.search(id===undefined?{url}:{id})))
    const files=found.map(([file])=>file)
    if(files.some(file=>file?.filename&&!inFolder(file,folder))) return true
    if(tries===20||files.every(file=>file?.filename||file?.state==='interrupted')) return false
    await new Promise(done=>setTimeout(done,250))
  }
}
