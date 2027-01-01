const id=location.hash.slice(1)
const $=sel=>document.querySelector(sel)
const button=$('#download'),cancel=$('#cancel'),progress=$('progress')
let selected,worker,elapsed,downloadId,url,folder,release,busy=false
const controller=new AbortController()
const {signal}=controller
const wait=ms=>new Promise(done=>setTimeout(done,ms))
const size=f=>Number(f?.filesize||f?.filesize_approx||0)
const human=bytes=>bytes>=2**30?(bytes/2**30).toFixed(2)+' GiB':(bytes/2**20).toFixed(1)+' MiB'
function status(text){$('#status').textContent=text}
addEventListener('beforeunload',event=>{if(busy) event.preventDefault()})

// Each job keeps its tracks in a private folder, guarded by a lock so that
// another tab can clear leftovers of a closed or crashed page.
async function storage(){
  const root=await navigator.storage.getDirectory()
  const jobs=await root.getDirectoryHandle('jobs',{create:true})
  for await(const name of jobs.keys())
    await navigator.locks.request(name,{ifAvailable:true},lock=>lock&&jobs.removeEntry(name,{recursive:true})).catch(()=>{})
  const name='job-'+crypto.randomUUID()
  await new Promise((ready,reject)=>navigator.locks.request(name,()=>new Promise(done=>{release=done;ready()})).catch(reject))
  const handle=await jobs.getDirectoryHandle(name,{create:true})
  return {file:track=>handle.getFileHandle(track,{create:true}),clear:()=>jobs.removeEntry(name,{recursive:true})}
}
async function stop(){
  busy=false
  clearInterval(elapsed)
  worker?.terminate()
  controller.abort()
  if(url) URL.revokeObjectURL(url)
  const old=folder
  url=folder=undefined
  await old?.clear().catch(()=>{})
  release?.()
}
function fail(text){
  stop()
  status(text)
  progress.hidden=true
  button.disabled=true
  for(const option of $('#choices').children) option.disabled=true
  cancel.textContent=t('retry')
  cancel.onclick=()=>location.reload()
}
cancel.onclick=()=>{
  if(downloadId!=null) chrome.downloads.cancel(downloadId).catch(()=>{})
  fail(t('cancelled'))
}
function available(formats){
  const tracks=formats.filter(f=>{
    try{
      const u=new URL(f.url)
      return u.protocol==='https:' && /(^|\.)googlevideo\.com$/.test(u.hostname)
    }catch{return false}
  })
  const audio=tracks.filter(f=>f.vcodec==='none' && /^(m4a|mp4)$/.test(f.ext) && /^mp4a/.test(f.acodec))
    .sort((a,b)=>(b.language_preference||0)-(a.language_preference||0)||b.tbr-a.tbr)[0]
  const choices=new Map()
  for(const v of tracks){
    if(v.ext!=='mp4'||!v.height||!v.vcodec||v.vcodec==='none') continue
    const a=v.acodec==='none'?audio:null
    if(v.acodec==='none'&&!a) continue
    // H.264 plays everywhere, so AV1 is used only for sizes without it.
    const score=(/^avc/.test(v.vcodec)?10000:0)+Number(v.fps||0)+(a?0:1)
    if((choices.get(v.height)?.score??-1)<score)
      choices.set(v.height,{v,a,bytes:size(v)+size(a),score})
  }
  return choices
}
function choose(choices){
  const list=$('#choices')
  const sorted=[...choices].sort((a,b)=>b[0]-a[0])
  for(const [height,item] of sorted){
    const option=document.createElement('button')
    option.textContent=height+'p'
    const note=document.createElement('small')
    note.textContent=[/^avc/.test(item.v.vcodec)?'':'AV1',item.bytes?t('approx',human(item.bytes)):t('unknownSize')].filter(Boolean).join(' · ')
    option.append(note)
    option.onclick=()=>{
      selected=item
      for(const node of list.children) node.setAttribute('aria-pressed',String(node===option))
      status(item.a?t('willMerge'):t('hasAudio'))
      button.disabled=false
    }
    list.append(option)
  }
  progress.hidden=true
  const index=sorted.findIndex(([height])=>height<=1080)
  list.children[Math.max(0,index)].click()
}
// The bundled yt-dlp is slower to start, so it only runs if the direct lookup fails.
function lookupWithYtDlp(report){
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>finish(reject,Error(t('ytdlpTimeout'))),90000)
    function finish(settle,value){
      clearTimeout(timeout)
      worker?.terminate()
      settle(value)
    }
    worker=new Worker('extract.js',{type:'module'})
    worker.onerror=()=>finish(reject,Error(t('ytdlpMissing')))
    worker.onmessage=({data})=>{
      if(data.stage) return report(t(data.stage))
      if(data.error) return finish(reject,Error(t(data.error,data.detail||'')))
      finish(resolve,data)
    }
    worker.postMessage(id)
  })
}
async function inspect(){
  if(!/^[\w-]{11}$/.test(id)) return fail(t('invalidVideo'))
  const start=performance.now()
  let text=t('findingQualities')
  const show=()=>status(t('elapsed',text,Math.floor((performance.now()-start)/1000)))
  show()
  elapsed=setInterval(show,1000)
  const errors=[]
  await allowYouTubeRequests()
  for(const lookup of [()=>lookupVideo(id,signal),()=>lookupVideo(id,signal),
    ()=>lookupWithYtDlp(stage=>{text=t('usingYtdlp',stage);show()})]){
    try{
      const result=await lookup()
      if(signal.aborted) return
      const choices=available(result.formats)
      if(!choices.size) throw Error(t('noMp4'))
      clearInterval(elapsed)
      $('#title').textContent=result.title
      return choose(choices)
    }catch(error){
      if(signal.aborted) return
      console.warn('PointSave lookup:',error.message)
      errors.push(error.message)
    }
  }
  fail(t('lookupFailed',[...new Set(errors)].reduce((a,b)=>t('sentenceJoin',a,b))))
}

const chunk=10*2**20
// Downloads in ranges. A failed range is repeated, with new URLs if they were refused.
async function save(track,handle,advance){
  const writer=await handle.createWritable()
  try{
    let offset=0,expected=size({filesize:track.filesize}),failures=0
    do{
      let got=0
      try{
        const stalled=new AbortController()
        let timer
        const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stalled.abort(Error(t('timedOut'))),30000)}
        const parts=[]
        try{
          alive()
          const last=offset+chunk-1
          const response=await fetch(track.url,{credentials:'omit',signal:AbortSignal.any([signal,stalled.signal]),
            headers:{Range:'bytes='+offset+'-'+(expected?Math.min(last,expected-1):last)}})
          if(response.status!==206) throw Object.assign(Error(t('mediaHttp',response.status)),{refused:true})
          const range=response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i)
          if(!range||Number(range[1])!==offset||expected&&Number(range[3])!==expected) throw Error(t('badRange'))
          expected=Number(range[3])
          for await(const value of response.body){
            alive()
            parts.push(value)
            got+=value.length
            advance(value.length)
          }
          if(offset+got!==Number(range[2])+1) throw Error(t('shortRange'))
        }finally{clearTimeout(timer)}
        await writer.write(new Blob(parts))
        offset+=got
        failures=0
      }catch(error){
        if(signal.aborted) throw error
        advance(-got)
        console.warn('PointSave range:',offset,error.message)
        if(error.name==='QuotaExceededError') throw Error(t('diskFull'))
        if(++failures>5) throw Error(t('gaveUp',error.message))
        await wait(Math.min(1000*2**(failures-1),10000))
        if(signal.aborted) throw error
        if(error.refused) await renew(track).catch(()=>{})
      }
    }while(!expected||offset<expected)
    await writer.close()
  }catch(error){
    await writer.abort().catch(()=>{})
    throw error
  }
}
// Continue only with the identical encoding, so that ranges still fit together.
async function renew(track){
  const key=f=>['itag','lmt','clen','xtags'].map(name=>new URL(f.url).searchParams.get(name)).join()
  const {formats}=await lookupVideo(id,signal)
  const same=formats.find(f=>key(f)===key(track))
  if(same) track.url=same.url
}
button.onclick=async()=>{
  button.disabled=true
  // Keep the progress in view, even in a small window.
  for(const option of $('#choices').children){
    option.disabled=true
    option.hidden=option.getAttribute('aria-pressed')!=='true'
  }
  progress.hidden=false
  progress.value=0
  busy=true
  try{
    const {v,a,bytes}=selected
    const {quota,usage}=await navigator.storage.estimate()
    if(bytes>quota-usage) throw Error(t('diskFull'))
    folder=await storage()
    let done=0,shown=0
    const start=performance.now()
    const advance=count=>{
      done+=count
      const now=performance.now()
      if(now-shown<250 && done<bytes) return
      shown=now
      if(bytes) progress.value=Math.max(0,done/bytes)
      status(t('progress',human(done)+(bytes?' / '+human(bytes):''),human(done/Math.max(1,(now-start)/1000))))
    }
    const files=[[v,'video'],...(a?[[a,'audio']]:[])]
    const handles=await Promise.all(files.map(([,name])=>folder.file(name)))
    await Promise.all(files.map(([track],i)=>save(track,handles[i],advance)))
    let result=await handles[0].getFile()
    if(a){
      status(t('merging'))
      progress.removeAttribute('value')
      result=await remuxMp4(result,await handles[1].getFile())
    }
    if(signal.aborted) return
    const name=$('#title').textContent.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,96).trim()
    url=URL.createObjectURL(new Blob([result],{type:'video/mp4'}))
    status(t('savingMp4'))
    downloadId=await chrome.downloads.download({url,filename:'PointSave - '+name+' - '+v.height+'p.mp4'})
    await remember(downloadId,{thumb:'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg',site:'youtube.com'})
    for(;;){
      const [file]=await chrome.downloads.search({id:downloadId})
      if(signal.aborted) return
      if(file?.state==='complete'){
        if(file.fileSize!==result.size) throw Error(t('sizeMismatch'))
        break
      }
      if(file?.state!=='in_progress') throw Error(t('downloadStopped')+(file?.error?' '+file.error:''))
      progress.value=file.bytesReceived/result.size
      await wait(600)
    }
    await stop()
    progress.value=1
    status(t('saved',human(result.size)))
    cancel.textContent=t('showFile')
    cancel.onclick=()=>chrome.downloads.show(downloadId)
    button.textContent=t('chooseAgain')
    button.onclick=()=>location.reload()
    button.disabled=false
  }catch(error){if(!signal.aborted) fail(error.message)}
}
inspect()
