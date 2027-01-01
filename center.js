const $=selector=>document.querySelector(selector)
function button(parent,text,fn){
  const el=document.createElement('button')
  el.textContent=text
  el.onclick=fn
  parent.append(el)
}
const rows=new Map()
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
  media.src=image||web+'#t=1'
  box.append(media)
  return box
}
function createRow(f,info){
  const node=document.createElement('article')
  const text=document.createElement('div'),name=document.createElement('span'),meta=document.createElement('small'),actions=document.createElement('div')
  text.className='text'
  actions.className='actions'
  text.append(name,meta)
  const picture=preview(f,info)
  node.append(picture,text,actions)
  let site=info?.site||''
  if(!site) try{site=new URL(/^https?:/.test(f.referrer)?f.referrer:f.finalUrl).hostname}catch{}
  return {node,preview:picture,name,meta,actions,site:site.replace(/^www\./,'')}
}
function updateRow(row,f){
  const file=f.filename.split(/[\\/]/).pop()
  const key=[file,f.state,f.paused,f.bytesReceived].join('|')
  if(row.key===key) return
  row.key=key
  row.name.textContent=row.name.title=file||t('downloading')
  const active=f.state==='in_progress'
  const state=f.state==='interrupted'?t('interrupted'):active?t(f.paused?'paused':'downloading'):''
  const total=active&&f.totalBytes>0?' / '+size(f.totalBytes):''
  row.meta.textContent=[state,dates.format(new Date(f.startTime)),size(f.bytesReceived)+total,
    file.match(/\.(\w{1,5})$/)?.[1].toUpperCase(),row.site].filter(Boolean).join(' · ')
  const mode=[f.state,f.paused].join()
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
      button(row.actions,t('openFile'),open)
      row.preview.onclick=open
      row.preview.title=t('openFile')
    }
    button(row.actions,t('showFile'),()=>chrome.downloads.show(f.id))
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
let filter='all'
const chips=new Map([['all','filterAll'],['video','filterVideo'],['image','filterImage'],['audio','filterAudio'],['other','filterOther']]
  .map(([type,label])=>{
    button($('#filters'),t(label),()=>{filter=type;refresh()})
    return [type,$('#filters').lastChild]
  }))
// Offers only types in the list, and nothing when there is just one.
function updateFilters(files){
  const found=new Set(files.map(typeOf))
  if(filter!=='all'&&!found.has(filter)) filter='all'
  $('#filters').hidden=found.size<2&&filter==='all'
  for(const [type,chip] of chips){
    chip.hidden=type!=='all'&&!found.has(type)
    chip.setAttribute('aria-pressed',type===filter)
  }
}
// One at a time, so that a click during an update can't add a row twice.
let queue=Promise.resolve()
function refresh(){return queue=queue.then(update).catch(e=>console.warn('PointSave list:',e.message))}
async function update(){
  const known=new Set(await chrome.storage.local.getKeys())
  const all=(await chrome.downloads.search({orderBy:['-startTime'],limit:200}))
    .filter(f=>f.byExtensionId===chrome.runtime.id||known.has('download-'+f.id))
    // Leave out finished files that were deleted or moved.
    .filter(f=>f.state!=='complete'||f.exists)
  updateFilters(all)
  const files=all.filter(f=>filter==='all'||typeOf(f)===filter).slice(0,40)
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
    empty.textContent=t('noRecent')
    list.append(empty)
  }else if(rows.size) empty?.remove()
}
refresh()
setInterval(refresh,2000)
chrome.downloads.onChanged.addListener(change=>{if(change.exists||change.state) refresh()})
let busy=false
addEventListener('beforeunload',event=>{if(busy) event.preventDefault()})
async function start(url,info){
  let folder,link
  busy=true
  $('#task').hidden=false
  const controller=new AbortController()
  const signal=controller.signal
  const status=text=>$('#statusLine').textContent=text
  $('#abort').onclick=()=>controller.abort()
  status(t('readingPlaylist'))
  const choose=variants=>new Promise((resolve,reject)=>{
    status(t('pickQuality'))
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
    for(const v of variants) button($('#choices'),v.label,()=>{
      $('#choices').replaceChildren()
      resolve(v.url)
    })
  })
  try{
    const result=await assemble(url,choose,(n,total,size)=>{
      $('progress').value=n/total
      status(t('mergedSegments',n,total,(size/1048576).toFixed(1)))
    },signal)
    status(t('convertingMp4'))
    $('progress').value=0
    folder=await jobStorage()
    let {blob,ext}=result,converted=false
    try{
      const handle=await folder.file('output')
      const writable=await handle.createWritable()
      converted=await convertToMp4(blob,writable,part=>{$('progress').value=part},signal)
      if(converted){
        blob=new Blob([await handle.getFile()],{type:'video/mp4'})
        ext='mp4'
      }else await writable.abort()
    }catch(e){
      if(signal.aborted) throw e
      console.warn('PointSave convert:',e.message)
    }
    $('#abort').parentElement.hidden=true
    link=URL.createObjectURL(blob)
    const id=await saveAs(link,'PointSave-'+Date.now()+'.'+ext)
    await remember(id,info)
    status(t('handedToChrome'))
    let file
    do{
      await new Promise(done=>setTimeout(done,700));
      [file]=await chrome.downloads.search({id})
    }while(file?.state==='in_progress')
    status(file?.state!=='complete'?t('downloadStopped'):ext==='ts'?t('keptTs'):t('downloadDone'))
  }catch(e){status(signal.aborted?t('cancelled'):e.message)}
  finally{
    $('#abort').parentElement.hidden=true
    $('#choices').replaceChildren()
    $('progress').hidden=true
    if(link) URL.revokeObjectURL(link)
    await folder?.clear()
    busy=false
  }
}
async function init(){
  const key=location.hash.slice(1)
  if(!key) return
  const job=(await chrome.storage.session.get(key))[key]
  await chrome.storage.session.remove(key)
  if(job) await start(job.url,job)
}
init()
