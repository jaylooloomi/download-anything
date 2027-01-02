// Downloads the videos selected in the popup. Plain files start together, while
// streams and YouTube take turns to keep memory use and requests low.
const batch={jobs:[],controller:null,folder:''}
globalThis.claimFile=url=>{if(batch.folder) sortInto(batch.folder,url)}
function batchRow(job){
  const node=document.createElement('article'),name=document.createElement('span')
  job.note=document.createElement('small')
  job.bar=document.createElement('progress')
  name.textContent=name.title=job.item.title
  job.bar.setAttribute('aria-label',t('downloadProgress'))
  node.append(name,job.note,job.bar)
  $('#batchItems').append(node)
}
function mark(job,state,text){
  job.state=state
  job.note.textContent=text
  job.note.classList.toggle('failed',state==='failed')
  job.bar.hidden=state!=='active'
  const count=name=>batch.jobs.filter(x=>x.state===name).length
  $('#batchTitle').textContent=t('batchTitle',count('done'),batch.jobs.length)
}
const show=(job,part)=>{
  if(part>=0) job.bar.value=Math.min(1,part)
  else job.bar.removeAttribute('value')
}
// A page can hold several playlists, ads included. Only those as long as the video are
// right. The one with the most sizes comes first.
async function matchPlaylists(links,duration,signal,hero){
  const read=async url=>{
    const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])})
    return {url:response.url,lines:response.ok?(await response.text()).split(/\r?\n/).map(s=>s.trim()).filter(Boolean):[]}
  }
  const found=await Promise.all(links.slice(0,24).map(async link=>{
    try{
      let {url,lines}=await read(link)
      const sizes=lines.filter(s=>s.startsWith('#EXT-X-STREAM-INF:')).length
      const variant=lines.findIndex(s=>s.startsWith('#EXT-X-STREAM-INF:'))
      if(variant>=0) lines=(await read(new URL(lines[variant+1],url).href)).lines
      const length=lines.reduce((sum,s)=>sum+(Number(s.match(/^#EXTINF:([\d.]+)/)?.[1])||0),0)
      if(length) return {link,sizes,length}
    }catch{if(signal.aborted) throw signal.reason}
  }))
  const order=list=>list.sort((a,b)=>b.sizes-a.sizes)
  const like=length=>order(found.filter(x=>x&&Math.abs(x.length-length)<=Math.max(2,length*0.02)))
  // Before the video of the main player comes an ad. The longest playlist belongs to the video.
  const longest=Math.max(0,...found.map(x=>x?.length||0))
  if(hero&&duration>0&&duration<=90&&longest>90&&longest>=duration*3) return like(longest).map(x=>({...x,advert:true}))
  return like(duration)
}
async function matchPlaylist(links,duration,signal,hero){
  const [best]=await matchPlaylists(links,duration,signal,hero)
  if(!best) throw Error(t('batchNoMatch'))
  return best.link
}
async function batchFile(job,id,signal){
  const file=await follow(id,f=>{
    mark(job,'active',t('downloading')+' · '+size(f.bytesReceived)+(f.totalBytes>0?' / '+size(f.totalBytes):''))
    show(job,f.totalBytes>0?f.bytesReceived/f.totalBytes:-1)
  },signal)
  job.file=file
  mark(job,'done',t('downloadDone')+' · '+size(file.fileSize))
}
function batchYouTube(job,max,signal){
  return new Promise((resolve,reject)=>{
    const frame=document.createElement('iframe')
    frame.hidden=true
    frame.src='youtube.html?max='+max+'#'+job.item.youtube
    let observer
    const stop=()=>frame.contentDocument?.querySelector('#cancel')?.click()
    const finish=(settle,value)=>{
      observer?.disconnect()
      signal.removeEventListener('abort',stop)
      // The page clears its temporary files right after reporting.
      setTimeout(()=>frame.remove(),4000)
      settle(value)
    }
    frame.onload=()=>{
      const page=frame.contentDocument
      const update=()=>{
        const text=page.querySelector('#status').textContent,bar=page.querySelector('progress'),state=page.body.dataset.state
        if(state==='saved'){
          mark(job,'done',text)
          return finish(resolve,chrome.downloads.search({id:Number(page.body.dataset.file)}).then(([file])=>{job.file=file}))
        }
        if(state==='failed') return finish(reject,Error(text))
        mark(job,'active',text)
        show(job,bar.hasAttribute('value')?bar.value:-1)
      }
      observer=new MutationObserver(update)
      observer.observe(page.body,{subtree:true,childList:true,characterData:true,attributes:true})
      if(signal.aborted) stop()
      update()
    }
    signal.addEventListener('abort',stop)
    document.body.append(frame)
  })
}
// What the page knows about the video now, as it may have changed since the selection.
async function askPage(item,type){
  const [reply]=await chrome.scripting.executeScript({target:{tabId:item.tabId,documentIds:[item.documentId]},
    func:inspectVideos,args:[{type,id:item.id,mode:'download'}]})
  if(!reply?.result) throw Error(t('videoActionFailed'))
  return reply.result
}
async function batchStream(job,url,max,signal){
  const choose=async variants=>(variants.find(v=>v.height&&v.height<=max)||
    (variants.some(v=>v.height)?variants.at(-1):variants[0])).url
  const {file,ext}=await saveHls(url,job.item,{choose,signal,name:fileName(job.item.title),
    status:text=>mark(job,'active',text),progress:part=>show(job,part)})
  job.file=file
  mark(job,'done',ext==='ts'?t('keptTs'):t('downloadDone')+' · '+size(file.fileSize))
}
// The page has to save its own blob. Recognise the download by the page's origin.
async function batchBlob(job,origin,signal){
  claimFile('blob:'+origin+'/')
  const target={tabId:job.item.tabId,documentIds:[job.item.documentId]}
  await chrome.scripting.executeScript({target,files:['page.js','picker.js']})
  let found
  const created=new Promise((resolve,reject)=>{
    found=file=>{if(file.url.startsWith('blob:'+origin+'/')) resolve(file.id)}
    chrome.downloads.onCreated.addListener(found)
    setTimeout(()=>reject(Error(t('blobUnreadable'))),60000)
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  created.catch(()=>{})
  try{
    await askPage(job.item,'save')
    await batchFile(job,await created,signal)
  }finally{
    chrome.downloads.onCreated.removeListener(found)
  }
}
async function runBatch(jobs,max){
  const {signal}=batch.controller=new AbortController()
  const attempt=async(job,work)=>{
    if(signal.aborted) return mark(job,'failed',t('cancelled'))
    mark(job,'active',t('preparing'))
    show(job,-1)
    try{await work(signal)}
    catch(e){mark(job,'failed',signal.aborted?t('cancelled'):e.message)}
  }
  busy=true
  $('#batchStop').hidden=false
  $('#batchRetry').hidden=$('#batchNote').hidden=$('#batchShow').hidden=true
  for(const job of jobs) mark(job,'waiting',t('waiting'))
  const queue=[],files=[]
  let refused
  await Promise.all(jobs.map(async job=>{
    if(job.item.youtube) return queue.push([job,async()=>{
      // Once YouTube asks for a sign-in, more requests would only prolong that.
      if(refused) throw refused
      try{await batchYouTube(job,max,signal)}
      catch(e){
        if(/not a bot/i.test(e.message)) refused=e
        throw e
      }
    }])
    try{
      const {url,links,duration,origin,advert,hero}=await askPage(job.item,'source')
      if(advert&&!links.length) throw Error(t('adPlaying'))
      if(advert) return queue.push([job,async()=>batchStream(job,await matchPlaylist(links,duration,signal),max,signal)])
      if(url.startsWith('blob:')&&job.item.mode==='download') queue.push([job,()=>batchBlob(job,origin,signal)])
      else if(/\.m3u8([?#]|$)/i.test(url)) queue.push([job,()=>batchStream(job,url,max,signal)])
      else if(/^(https?|data):/.test(url)) files.push([job,async()=>{claimFile(url);await batchFile(job,await download(url,job.item,job.item.title),signal)}])
      else queue.push([job,async()=>batchStream(job,await matchPlaylist(links,duration,signal,hero),max,signal)])
    }catch(e){mark(job,'failed',e.message)}
  }))
  queue.sort((a,b)=>jobs.indexOf(a[0])-jobs.indexOf(b[0]))
  await Promise.all([...files.map(entry=>attempt(...entry)),(async()=>{for(const entry of queue) await attempt(...entry)})()])
  busy=false
  const saved=batch.jobs.filter(job=>job.file)
  const sorted=saved.filter(job=>inFolder(job.file,batch.folder))
  $('#batchNote').textContent=sorted.length===saved.length?t('savedInFolder',batch.folder):t('folderBlocked')
  $('#batchNote').hidden=!saved.length||!batch.folder
  $('#batchShow').hidden=!saved.length
  $('#batchShow').onclick=()=>chrome.downloads.show((sorted[0]||saved[0]).file.id)
  const failed=batch.jobs.filter(job=>job.state==='failed').length
  $('#batchTitle').textContent=t('batchDone',batch.jobs.length-failed,failed)
  $('#batchStop').hidden=true
  $('#batchRetry').hidden=!failed
  $('#batchRetry').parentElement.hidden=!failed&&!saved.length
}
function startBatch({items,max,single}){
  $('#batch').hidden=false
  batch.folder=single?'':folderName()
  batch.jobs=items.map(item=>({item}))
  batch.jobs.forEach(batchRow)
  $('#batchStop').onclick=()=>batch.controller.abort(Error(t('cancelled')))
  $('#batchRetry').onclick=()=>runBatch(batch.jobs.filter(job=>job.state==='failed'),max)
  return runBatch(batch.jobs,max)
}
