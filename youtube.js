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
  cancel.textContent='重試'
  cancel.onclick=()=>location.reload()
}
cancel.onclick=()=>{
  if(downloadId!=null) chrome.downloads.cancel(downloadId).catch(()=>{})
  fail('已取消')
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
    note.textContent=[/^avc/.test(item.v.vcodec)?'':'AV1',item.bytes?'約 '+human(item.bytes):'大小未知'].filter(Boolean).join(' · ')
    option.append(note)
    option.onclick=()=>{
      selected=item
      for(const node of list.children) node.setAttribute('aria-pressed',String(node===option))
      status(item.a?'將下載影像和聲音，並在 Chrome 內合併。':'來源已包含聲音，可直接儲存。')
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
    const timeout=setTimeout(()=>finish(reject,Error('yt-dlp 查詢逾時')),90000)
    function finish(settle,value){
      clearTimeout(timeout)
      worker?.terminate()
      settle(value)
    }
    worker=new Worker('extract.js',{type:'module'})
    worker.onerror=()=>finish(reject,Error('無法載入 yt-dlp，請確認安裝套件完整'))
    worker.onmessage=({data})=>{
      if(data.stage) return report(data.stage)
      if(data.error) return finish(reject,Error(data.error))
      finish(resolve,data)
    }
    worker.postMessage(id)
  })
}
async function inspect(){
  if(!/^[\w-]{11}$/.test(id)) return fail('影片網址無效')
  const start=performance.now()
  let text='正在查詢畫質'
  const show=()=>status(text+' · '+Math.floor((performance.now()-start)/1000)+' 秒')
  show()
  elapsed=setInterval(show,1000)
  const errors=[]
  await allowYouTubeRequests()
  for(const lookup of [()=>lookupVideo(id,signal),()=>lookupVideo(id,signal),
    ()=>lookupWithYtDlp(stage=>{text='改用 yt-dlp：'+stage;show()})]){
    try{
      const result=await lookup()
      if(signal.aborted) return
      const choices=available(result.formats)
      if(!choices.size) throw Error('找不到可下載的 MP4 影音組合')
      clearInterval(elapsed)
      $('#title').textContent=result.title
      return choose(choices)
    }catch(error){
      if(signal.aborted) return
      console.warn('PointSave lookup:',error.message)
      errors.push(error.message)
    }
  }
  fail([...new Set(errors)].join('。')+'。請確認影片可公開播放，再按「重試」。')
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
        const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stalled.abort(Error('連線逾時')),30000)}
        const parts=[]
        try{
          alive()
          const last=offset+chunk-1
          const response=await fetch(track.url,{credentials:'omit',signal:AbortSignal.any([signal,stalled.signal]),
            headers:{Range:'bytes='+offset+'-'+(expected?Math.min(last,expected-1):last)}})
          if(response.status!==206) throw Object.assign(Error('影片伺服器回應 HTTP '+response.status),{refused:true})
          const range=response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i)
          if(!range||Number(range[1])!==offset||expected&&Number(range[3])!==expected) throw Error('影片片段範圍不符')
          expected=Number(range[3])
          for await(const value of response.body){
            alive()
            parts.push(value)
            got+=value.length
            advance(value.length)
          }
          if(offset+got!==Number(range[2])+1) throw Error('影片片段不完整')
        }finally{clearTimeout(timer)}
        await writer.write(new Blob(parts))
        offset+=got
        failures=0
      }catch(error){
        if(signal.aborted) throw error
        advance(-got)
        console.warn('PointSave range:',offset,error.message)
        if(error.name==='QuotaExceededError') throw Error('磁碟空間不足，請改選較低畫質。')
        if(++failures>5) throw Error(error.message+'，已重試多次仍失敗。')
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
    if(bytes>quota-usage) throw Error('Chrome 可用的磁碟空間不足，請改選較低畫質。')
    folder=await storage()
    let done=0,shown=0
    const start=performance.now()
    const advance=count=>{
      done+=count
      const now=performance.now()
      if(now-shown<250 && done<bytes) return
      shown=now
      if(bytes) progress.value=Math.max(0,done/bytes)
      status('正在下載 · '+human(done)+(bytes?' / '+human(bytes):'')+' · 每秒 '+human(done/Math.max(1,(now-start)/1000)))
    }
    const files=[[v,'video'],...(a?[[a,'audio']]:[])]
    const handles=await Promise.all(files.map(([,name])=>folder.file(name)))
    await Promise.all(files.map(([track],i)=>save(track,handles[i],advance)))
    let result=await handles[0].getFile()
    if(a){
      status('正在合併影音…')
      progress.removeAttribute('value')
      result=await remuxMp4(result,await handles[1].getFile())
    }
    if(signal.aborted) return
    const name=$('#title').textContent.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,96).trim()
    url=URL.createObjectURL(new Blob([result],{type:'video/mp4'}))
    status('正在儲存 MP4，請保持分頁開啟。')
    downloadId=await chrome.downloads.download({url,filename:'PointSave - '+name+' - '+v.height+'p.mp4'})
    for(;;){
      const [file]=await chrome.downloads.search({id:downloadId})
      if(signal.aborted) return
      if(file?.state==='complete'){
        if(file.fileSize!==result.size) throw Error('儲存的檔案大小不符，請重試。')
        break
      }
      if(file?.state!=='in_progress') throw Error('下載已中斷'+(file?.error?'（'+file.error+'）':'')+'。')
      progress.value=file.bytesReceived/result.size
      await wait(600)
    }
    await stop()
    progress.value=1
    status('MP4 已儲存 · '+human(result.size))
    cancel.textContent='顯示檔案'
    cancel.onclick=()=>chrome.downloads.show(downloadId)
    button.textContent='重新選擇畫質'
    button.onclick=()=>location.reload()
    button.disabled=false
  }catch(error){if(!signal.aborted) fail(error.message)}
}
inspect()
