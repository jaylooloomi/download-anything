const $=selector=>document.querySelector(selector)
function button(parent,text,fn){
  const el=document.createElement('button')
  el.textContent=text
  el.onclick=fn
  parent.append(el)
}
const rows=new Map()
let wall=localStorage.view==='wall'
const dates=new Intl.DateTimeFormat(chrome.i18n.getUILanguage(),{dateStyle:'medium',timeStyle:'short'})
const size=bytes=>bytes>=2**30?(bytes/2**30).toFixed(2)+' GiB':bytes>=2**20?(bytes/2**20).toFixed(1)+' MiB':Math.ceil(bytes/1024)+' KiB'
const fileIcon='<svg viewBox="0 0 24 24"><path d="M6 3h8l5 5v13H6zM14 3v5h5"/></svg>'
function preview(f,info){
  const box=document.createElement('div')
  box.className='preview'
  box.innerHTML=fileIcon
  const web=/^https?:/.test(f.finalUrl)?f.finalUrl:''
  const type=f.mime||''
  // Older entries have no stored picture, so they fall back to the original address.
  const image=info?.thumb||(type.startsWith('image/')&&web)
  const media=document.createElement(image?'img':'video')
  if(!image&&!(type.startsWith('video/')&&web)) return box
  media.referrerPolicy='no-referrer'
  media.onerror=()=>media.remove()
  if(image) media.alt=''
  else{media.preload='metadata';media.muted=true}
  if(type.includes('svg')) media.className='vector'
  // Before 2.5.0, images that were still loading got a blank picture.
  if(type.startsWith('image/')&&web&&image.startsWith('data:')) media.onload=()=>{
    media.onload=null
    const context=Object.assign(document.createElement('canvas'),{width:16,height:16}).getContext('2d')
    context.drawImage(media,0,0,16,16)
    if(context.getImageData(0,0,16,16).data.every(value=>value>250)) media.src=web
  }
  media.addEventListener(image?'load':'loadeddata',()=>{
    const width=media.naturalWidth||media.videoWidth,height=media.naturalHeight||media.videoHeight
    if(!width||!height) return
    // Stored pictures have a white background already.
    if(media.className==='vector') media.style.background=media.src.startsWith('data:')?'#fff':''
    box.parentElement?.style.setProperty('--ratio',Math.min(2.4,Math.max(0.65,width/height)))
    box.parentElement?.classList.add('pictured')
    // Small pictures of earlier versions would look blurred on the wall.
    if(wall&&width<300&&type.startsWith('image/')&&web&&media.src!==web){
      const sharp=new Image()
      sharp.referrerPolicy='no-referrer'
      sharp.onload=()=>{media.src=web}
      sharp.src=web
    }
  })
  media.src=image||web+'#t=1'
  box.append(media)
  return box
}
// Entries from before 2.7.0 know only the site, or the video in YouTube's picture address.
function sourceOf(f,info,site){
  const video=info?.thumb?.match(/^https:\/\/i\.ytimg\.com\/vi\/([\w-]+)\//)?.[1]
  return info?.page||video&&'https://www.youtube.com/watch?v='+video||
    (/^https?:/.test(f.referrer)?f.referrer:'')||info?.site&&site.includes('.')&&'https://'+site||''
}
function createRow(f,info){
  const node=document.createElement('article')
  const text=document.createElement('div'),name=document.createElement('span'),meta=document.createElement('small'),actions=document.createElement('div')
  text.className='text'
  actions.className='actions'
  text.append(name,meta)
  const picture=preview(f,info)
  node.dataset.type=typeOf(f)
  node.append(picture,text,actions)
  let site=info?.site||''
  if(!site) try{site=new URL(/^https?:/.test(f.referrer)?f.referrer:f.finalUrl).hostname}catch{}
  return {node,preview:picture,name,meta,actions,site:site.replace(/^www\./,''),source:sourceOf(f,info,site)}
}
function iconButton(row,label,path,fn){
  button(row.actions,'',fn)
  const el=row.actions.lastChild
  el.className='icon'
  el.title=label
  el.setAttribute('aria-label',label)
  el.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
  return el
}
function bin(row,label,fn){
  iconButton(row,label,'M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5m3-5v5',fn).classList.add('bin')
}
function sourceButton(row){
  if(row.source) iconButton(row,t('openSource')+'\n'+row.source,'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
    ()=>chrome.tabs.create({url:row.source})).setAttribute('aria-label',t('openSource'))
}
async function forget(id){
  await chrome.downloads.erase({id})
  await chrome.storage.local.remove('download-'+id)
  await refresh()
}
// Chrome removes files for good and not to the recycle bin, so ask first.
function confirmDelete(title,detail){
  const dialog=$('#confirm')
  $('#confirmTitle').textContent=title
  dialog.querySelector('p').textContent=detail
  dialog.returnValue=''
  dialog.showModal()
  return new Promise(done=>{dialog.onclose=()=>done(dialog.returnValue==='delete')})
}
// True once the file is gone, also if someone else removed it before.
const removeFile=id=>chrome.downloads.removeFile(id)
  .then(()=>true,async()=>!(await chrome.downloads.search({id}))[0]?.exists)
async function askDelete(id,name){
  if(!await confirmDelete(t('deleteTitle'),name)) return
  if(await removeFile(id)) return forget(id)
  const row=rows.get(id)
  if(row) row.meta.textContent=t('deleteFailed')
}
// Deletes what the filter shows, also entries further down that are not loaded yet.
// Running downloads stay, and so do files that can't be deleted.
let deleting=false
$('#deleteAll').onclick=async()=>{
  const files=(await listed()).filter(f=>f.state!=='in_progress'&&matches(f))
  if(!files.length) return
  const title=files.length===1?t('deleteTitle'):t('deleteAllTitle',files.length)
  const scope=[filter==='all'?'':chips.get(filter).textContent,query&&'“'+query+'”'].filter(Boolean).join(' · ')
  if(!await confirmDelete(title,scope)) return
  deleting=$('#deleteAll').disabled=true
  try{
    for(const f of files){
      try{
        if(f.state==='complete'&&!await removeFile(f.id)) continue
        await chrome.downloads.erase({id:f.id})
        await chrome.storage.local.remove('download-'+f.id)
      }catch(e){console.warn('Download Anything delete:',e.message)}
    }
  }finally{
    deleting=false
    await refresh()
  }
}
function updateRow(row,f){
  const file=f.filename.split(/[\\/]/).pop()
  const key=[file,f.state,f.paused,f.canResume,f.bytesReceived].join('|')
  if(row.key===key) return
  row.key=key
  row.name.textContent=row.name.title=file||t('downloading')
  const active=f.state==='in_progress'
  row.node.classList.toggle('active',f.state!=='complete')
  const state=f.state==='interrupted'?t(f.error==='USER_CANCELED'?'cancelled':'interrupted'):active?t(f.paused?'paused':'downloading'):''
  const total=active&&f.totalBytes>0?' / '+size(f.totalBytes):''
  row.meta.textContent=[state,dates.format(new Date(f.startTime)),size(f.bytesReceived)+total,
    file.match(/\.(\w{1,5})$/)?.[1].toUpperCase(),row.site].filter(Boolean).join(' · ')
  const mode=[f.state,f.paused,f.canResume].join()
  if(row.mode===mode) return
  row.mode=mode
  row.actions.replaceChildren()
  row.preview.onclick=null
  row.preview.removeAttribute('title')
  if(active){
    button(row.actions,f.paused?t('resume'):t('pause'),()=>chrome.downloads[f.paused?'resume':'pause'](f.id))
    button(row.actions,t('cancel'),()=>chrome.downloads.cancel(f.id))
  }else if(f.state==='complete'){
    // Without an extension the system can't tell which app to use.
    if(/\.\w{1,5}$/.test(file)){
      const open=()=>chrome.downloads.open(f.id).catch(e=>{row.meta.textContent=e.message})
      iconButton(row,t('openFile'),'M14 4h6v6m-9 3 9-9M10 5H7a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-3',open)
      row.preview.onclick=open
      row.preview.title=t('openFile')
    }
    iconButton(row,t('showFile'),'M3.5 7.5a2 2 0 0 1 2-2h4l2.3 2.5h6.7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',()=>chrome.downloads.show(f.id))
    sourceButton(row)
    bin(row,t('deleteFile'),()=>askDelete(f.id,file))
  }else{
    // After a lost connection Chrome can often go on where it stopped.
    if(f.canResume) button(row.actions,t('resume'),()=>chrome.downloads.resume(f.id))
    sourceButton(row)
    bin(row,t('removeEntry'),()=>forget(f.id))
  }
}
const types={
  video:/^(mp4|webm|m4v|mov|mkv|avi|ts|m2ts|ogv|flv|3gp)$/,
  image:/^(jpe?g|jfif|png|webp|avif|svg|bmp|gif|ico|tiff?|heic)$/,
  audio:/^(mp3|m4a|ogg|oga|wav|flac|aac|opus|weba)$/
}
function typeOf(f){
  const ext=f.filename.match(/\.(\w{1,5})$/)?.[1].toLowerCase()||''
  return Object.keys(types).find(type=>types[type].test(ext))||
    Object.keys(types).find(type=>f.mime?.startsWith(type+'/'))||'other'
}
let filter='all',query=''
// Show a few rows and add more when the end of the list comes near.
const narrow=matchMedia('(max-width:520px)')
// Height of a row of thumbnails. Small windows use smaller ones for the same setting.
const thumbHeight=()=>Math.max(64,$('#size').value*(narrow.matches?0.65:1))
// Small thumbnails need more entries to fill the window.
const page=()=>wall?Math.max(40,Math.ceil(innerWidth*innerHeight*1.5/(thumbHeight()**2*1.3))):10
$('#size').value=localStorage.thumbSize||200
// Color the bar up to the middle of the 12 px handle.
function fillBar(){
  const {value,min,max}=$('#size'),part=(value-min)/(max-min)
  $('#size').style.setProperty('--fill',`calc(${part*100}% + ${6-part*12}px)`)
}
fillBar()
let shown=page(),hasMore=false
const nearEnd=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting||!hasMore) return
  shown+=page()
  refresh()
},{root:$('#page'),rootMargin:'300px'})
// Outlined shapes turn solid when chosen. Parts with the class "cut" stay visible on them.
const chips=new Map([
  ['all','filterAll','<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'],
  ['video','filterVideo','<rect x="2.75" y="4.75" width="18.5" height="14.5" rx="3.5"/><path class="cut" d="M10.2 9.1v5.8l4.8-2.9z"/>'],
  ['image','filterImage','<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle class="cut" cx="8.7" cy="8.7" r="1.3"/><path class="cut line" d="m4.5 17.5 4.6-4.6 3.2 3.2 3-3 4.2 4.2"/>'],
  ['audio','filterAudio','<circle cx="7" cy="17.3" r="3.2"/><circle cx="17" cy="15.3" r="3.2"/><path class="line" d="M10.2 17.3V6.6l10-2v10.7"/>'],
  ['other','filterOther','<path d="M7 3h6.5L19 8.5V18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2z"/><path class="cut line" d="M9 13h6M9 16.8h4"/>']]
  .map(([type,label,shapes])=>{
    button($('#filters'),t(label),()=>{filter=type;shown=page();refresh()})
    const chip=$('#filters').lastChild
    chip.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24">'+shapes+'</svg>')
    chip.title=t(label)
    return [type,chip]
  }))
// Whether an entry belongs to the chosen type and the search text. Deleting all relies on it, too.
const matches=f=>(filter==='all'||typeOf(f)===filter)&&
  (!query||f.filename.split(/[\\/]/).pop().toLowerCase().includes(query))
$('#search input').oninput=event=>{
  query=event.target.value.trim().toLowerCase()
  shown=page()
  refresh()
}
// One at a time, so that a click during an update can't add a row twice.
let queue=Promise.resolve()
function refresh(){return queue=queue.then(update).catch(e=>console.warn('Download Anything list:',e.message))}
async function listed(known){
  known||=new Set(await chrome.storage.local.getKeys())
  return (await chrome.downloads.search({orderBy:['-startTime'],limit:200}))
    .filter(f=>f.byExtensionId===chrome.runtime.id||known.has('download-'+f.id))
    // Leave out finished files that were deleted or moved.
    .filter(f=>f.state!=='complete'||f.exists)
}
async function update(){
  const known=new Set(await chrome.storage.local.getKeys())
  const all=await listed(known)
  for(const [type,chip] of chips) chip.setAttribute('aria-pressed',type===filter)
  const matching=all.filter(matches)
  $('#deleteAll').disabled=deleting||!matching.some(f=>f.state!=='in_progress')
  const files=matching.slice(0,shown)
  hasMore=matching.length>files.length
  const list=$('#items')
  for(const [id,row] of rows) if(!files.some(f=>f.id===id)){row.node.remove();rows.delete(id)}
  // A preview may be stored just after its row first appeared.
  const fresh=files.filter(f=>!rows.has(f.id)||!rows.get(f.id).known&&known.has('download-'+f.id))
  if(fresh.length){
    const stored=await chrome.storage.local.get(fresh.map(f=>'download-'+f.id))
    for(const f of fresh){
      rows.get(f.id)?.node.remove()
      const info=stored['download-'+f.id]
      rows.set(f.id,{...createRow(f,info),known:!!info})
    }
    files.forEach((f,i)=>{
      const {node}=rows.get(f.id)
      if(list.children[i]!==node) list.insertBefore(node,list.children[i]||null)
    })
  }
  for(const f of files) updateRow(rows.get(f.id),f)
  let empty=list.querySelector('.empty')
  if(!rows.size&&!empty){
    empty=document.createElement('p')
    empty.className='empty'
    list.append(empty)
  }else if(rows.size) empty?.remove()
  if(empty) empty.textContent=t(all.length?'noMatches':'noRecent')
  // Observing anew reports the position again, in case the end is still in view.
  nearEnd.unobserve($('#listEnd'))
  nearEnd.observe($('#listEnd'))
}
function setSize(){
  const list=$('#items'),top=$('#tools').getBoundingClientRect().bottom
  // Keep the entries in view that the user is looking at.
  const first=$('#page').scrollTop>0&&[...list.children].find(el=>el.getBoundingClientRect().bottom>top)
  const before=first&&first.getBoundingClientRect().top
  list.style.setProperty('--size',thumbHeight()+'px')
  list.classList.toggle('compact',thumbHeight()<128)
  if(first) $('#page').scrollBy(0,first.getBoundingClientRect().top-before)
}
$('#size').oninput=()=>{
  localStorage.thumbSize=$('#size').value
  fillBar()
  setSize()
  shown=Math.max(shown,page())
  refresh()
}
narrow.onchange=setSize
// Collapsed, the menu still shows an icon for each type.
function setMenu(open){
  document.body.classList.toggle('menu',open)
  $('#menu').setAttribute('aria-expanded',open)
  $('#menu').title=t(open?'menuClose':'menuOpen')
  $('#menu').setAttribute('aria-label',$('#menu').title)
}
$('#menu').onclick=()=>{
  const open=!document.body.classList.contains('menu')
  localStorage.menu=open?'open':''
  setMenu(open)
}
setMenu(localStorage.menu==='open')
function setView(){
  setSize()
  document.body.classList.toggle('wall',wall)
  $('#viewWall').setAttribute('aria-pressed',wall)
  $('#viewList').setAttribute('aria-pressed',!wall)
  shown=page()
}
for(const view of ['List','Wall']) $('#view'+view).onclick=()=>{
  wall=view==='Wall'
  localStorage.view=view.toLowerCase()
  for(const row of rows.values()) row.node.remove()
  rows.clear()
  $('#page').scrollTo(0,0)
  setView()
  refresh()
}
setView()
refresh()
setInterval(refresh,2000)
chrome.downloads.onChanged.addListener(change=>{if(change.exists||change.state||change.paused||change.filename) refresh()})
let busy=false
addEventListener('beforeunload',event=>{if(busy) event.preventDefault()})
// Downloads a playlist and saves it as MP4, or as TS if MP4 can't hold its codecs.
async function saveHls(url,info,{choose,status,progress,signal,name}){
  let folder,link
  try{
    status(t('readingPlaylist'))
    const result=await assemble(url,choose,(n,total,bytes)=>{
      progress(n/total)
      status(t('mergedSegments',n,total,(bytes/1048576).toFixed(1)))
    },signal)
    status(t('convertingMp4'))
    progress(0)
    folder=await jobStorage()
    let {blob,ext}=result
    if(result.audio){
      const handle=await folder.file('output')
      await mergeToMp4(blob,result.audio,await handle.createWritable(),progress,signal)
      blob=new Blob([await handle.getFile()],{type:'video/mp4'})
      ext='mp4'
    }else if(ext!=='mp3') try{
      const handle=await folder.file('output')
      const writable=await handle.createWritable()
      const converted=await convertToMp4(blob,writable,progress,signal)
      if(converted){
        blob=new Blob([await handle.getFile()],{type:converted==='m4a'?'audio/mp4':'video/mp4'})
        ext=converted
      }else await writable.abort()
    }catch(e){
      if(signal.aborted) throw e
      console.warn('Download Anything convert:',e.message)
    }
    signal.throwIfAborted()
    link=URL.createObjectURL(blob)
    const id=await saveAs(link,name+'.'+ext)
    await remember(id,info)
    status(t('handedToChrome'))
    return {file:await follow(id,null,signal),ext}
  }finally{
    if(link) URL.revokeObjectURL(link)
    await folder?.clear()
  }
}
async function start(url,info){
  busy=true
  $('#task').hidden=false
  const controller=new AbortController()
  const signal=controller.signal
  const status=text=>$('#statusLine').textContent=text
  $('#abort').onclick=()=>controller.abort()
  let prompt=t('pickQuality')
  const choose=(variants,text=prompt)=>new Promise((resolve,reject)=>{
    status(text)
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
    for(const v of variants) button($('#choices'),v.label,()=>{
      $('#choices').replaceChildren()
      resolve(v.url)
    })
  })
  // Names a playlist by the end of its path, as no size is known.
  const option=link=>({url:link,label:new URL(link).pathname.split('/').slice(-2).join('/').slice(-60)})
  try{
    if(!url){
      status(t('readingPlaylist'))
      const {links,duration,hero}=info
      const found=links.length>1?await matchPlaylists(links,duration,signal,hero):[{link:links[0]}]
      if(found[0]?.advert){
        const s=Math.round(found[0].length)
        prompt=t('adSkipped',Math.floor(s/60)+':'+String(s%60).padStart(2,'0'))
      }
      if(!found.length) url=await choose(links.slice(0,24).map(option),t('pickSource'))
      else if(found[0].sizes||found.length===1) url=found[0].link
      else url=await choose(found.map(({link})=>option(link)))
    }
    if(info.title) $('#task h2').textContent=info.title
    const {ext}=await saveHls(url,info,{choose,status,signal,name:info.title?fileName(info.title):'Download Anything '+Date.now(),progress:part=>{$('#task progress').value=part}})
    status(ext==='ts'?t('keptTs'):t('downloadDone'))
  }catch(e){status(signal.aborted?t('cancelled'):e.message)}
  finally{
    $('#abort').parentElement.hidden=true
    $('#choices').replaceChildren()
    $('#task progress').hidden=true
    busy=false
  }
}
async function init(){
  const key=location.hash.slice(1)
  if(!key) return
  const job=(await chrome.storage.session.get(key))[key]
  await chrome.storage.session.remove(key)
  if(job?.items) await startBatch(job)
  else if(job) await onBehalf(job.origin,()=>start(job.url,job))
}
init()
// Lets the arrow keys scroll right away, as on any page.
$('#page').focus({preventScroll:true})
