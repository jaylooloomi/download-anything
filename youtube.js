const id=location.hash.slice(1)
const $=sel=>document.querySelector(sel)
const limit=512*1024*1024
const button=$('#download'),cancel=$('#cancel'),progress=$('progress')
let selected,worker,timer,elapsed,downloadId,url,pageResult
const controller=new AbortController()
function status(text){$('#status').textContent=text}
function stop(){
  clearInterval(elapsed)
  clearTimeout(timer)
  worker?.terminate()
  controller.abort()
  if(url) URL.revokeObjectURL(url)
}
function fail(text){
  stop()
  $('#more').hidden=true
  status(text)
  progress.hidden=true
  button.disabled=true
  cancel.disabled=false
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
  const size=f=>Number(f?.filesize||f?.filesize_approx||0)
  const audio=tracks.filter(f=>f.vcodec==='none' && /^(m4a|mp4)$/.test(f.ext) && /^mp4a/.test(f.acodec))
    .sort((a,b)=>(b.language_preference||0)-(a.language_preference||0)||b.tbr-a.tbr)[0]
  const choices=new Map()
  for(const v of tracks){
    if(v.ext!=='mp4'||!v.height||!v.vcodec||v.vcodec==='none') continue
    const a=v.acodec==='none'?audio:null
    if(v.acodec==='none'&&!a) continue
    const bytes=size(v)+size(a)
    const score=(/^avc/.test(v.vcodec)?10000:0)+Number(v.fps||0)+(a?0:1)
    if((choices.get(v.height)?.score??-1)<score)
      choices.set(v.height,{v,a,bytes,score})
  }
  return choices
}
function choose(choices){
  if(!choices.size) return fail('找不到可直接下載的 MP4 影音組合。此影片可能只有受限或分段來源。')
  const list=$('#choices')
  for(const [height,item] of [...choices].sort((a,b)=>b[0]-a[0])){
    const option=document.createElement('button')
    option.textContent=height+'p'
    const note=document.createElement('small')
    note.textContent=item.bytes>limit?'超過上限':item.bytes?'約 '+(item.bytes/1048576).toFixed(1)+' MiB':'大小未知'
    option.append(note)
    option.disabled=item.bytes>limit
    option.onclick=()=>{
      selected=item
      for(const node of list.children) node.setAttribute('aria-pressed',String(node===option))
      status(item.a?'將下載影像和聲音，再用 FFmpeg 合併。':'來源已包含聲音，可直接儲存。')
      button.disabled=false
    }
    list.append(option)
  }
  progress.hidden=true
  const first=list.querySelector(':enabled')
  if(first) first.click()
  else fail('所有畫質均超過 512 MiB。')
}
// Inspect metadata for the requested video only. Never evaluate page scripts.
function pageFormats(id){
  if(!/(^|\.)youtube(?:-nocookie)?\.com$/.test(location.hostname)) return
  for(const script of document.scripts){
    const text=script.textContent.trimStart()
    const match=text.match(/^(?:var\s+)?ytInitialPlayerResponse\s*=\s*/)
    if(!match) continue
    let data
    try{data=JSON.parse(text.slice(match[0].length).split(/;\s*(?:var |window\.|$)/,1)[0])}catch{continue}
    if(data.videoDetails?.videoId!==id || data.videoDetails.isLiveContent ||
       data.playabilityStatus?.status!=='OK') continue
    const {formats=[],adaptiveFormats=[]}=data.streamingData||{}
    const tracks=[]
    for(const f of [...formats,...adaptiveFormats]){
      if(!f.url || f.drmFamilies || f.signatureCipher || f.cipher || f.isDrc) continue
      const type=f.mimeType||''
      const audio=type.startsWith('audio/mp4')
      if(!audio && !type.startsWith('video/mp4')) continue
      const codec=type.match(/codecs="([^"]+)"/)?.[1]||''
      const acodec=codec.split(',').map(c=>c.trim()).find(c=>c.startsWith('mp4a'))
      if(audio && !acodec) continue
      tracks.push({url:f.url,ext:audio?'m4a':'mp4',height:f.height,fps:f.fps,
        vcodec:audio?'none':codec.split(',')[0],acodec:acodec||'none',
        filesize:Number(f.contentLength)||0,tbr:f.bitrate/1000,
        language_preference:f.audioTrack?.audioIsDefault?1:0})
    }
    return {title:data.videoDetails.title,formats:tracks}
  }
}
async function inspect(skipPage=false){
  if(!/^[\w-]{11}$/.test(id)) return fail('影片網址無效')
  const start=performance.now()
  let current
  function stage(step,text){
    clearTimeout(timer)
    current=()=>status(step+'/4　'+text+' · '+Math.floor((performance.now()-start)/1000)+' 秒')
    current()
    timer=setTimeout(()=>lookupError('步驟 '+step+' 逾時，請稍後再試。'),step===4?45000:60000)
  }
  function finish(){
    clearTimeout(timer)
    clearInterval(elapsed)
    worker?.terminate()
  }
  elapsed=setInterval(()=>current(),1000)
  stage(1,'正在檢查影片頁面')
  const tabId=Number(new URLSearchParams(location.search).get('source'))
  if(!skipPage && tabId>0 && chrome.scripting){
    try{
      const frames=await Promise.race([
        chrome.scripting.executeScript({target:{tabId,allFrames:true},func:pageFormats,args:[id]}),
        new Promise(resolve=>setTimeout(()=>resolve([]),1400))
      ])
      if(controller.signal.aborted) return
      for(const {result} of frames){
        if(!result?.formats?.length) continue
        const choices=available(result.formats)
        if(![...choices.values()].some(x=>x.bytes<=limit)) continue
        finish()
        pageResult=result
        $('#title').textContent=result.title
        choose(choices)
        $('#more').hidden=false
        $('#more').onclick=()=>{
          $('#more').hidden=true
          $('#choices').replaceChildren()
          button.disabled=true
          progress.hidden=false
          inspect(true)
        }
        return
      }
    }catch{} // A navigation or a closed source tab still permits a fresh lookup.
  }
  if(controller.signal.aborted) return
  function lookupError(text){
    if(!pageResult) return fail(text)
    finish()
    choose(available(pageResult.formats))
    status(text+' 已保留原先的畫質。')
  }
  stage(2,'正在啟動下載元件')
  try{worker=new Worker('extract.js',{type:'module'})}
  catch{return lookupError('無法啟動下載元件，請重新載入外掛。')}
  worker.onerror=()=>lookupError('載入 yt-dlp 失敗，請確認安裝套件完整。')
  worker.onmessage=({data})=>{
    if(controller.signal.aborted) return
    if(data.stage) return stage(data.step,data.stage)
    finish()
    if(data.error) return lookupError(data.error)
    $('#title').textContent=data.title
    choose(available([...(pageResult?.formats||[]),...data.formats]))
  }
  worker.postMessage(id)
}
let total=0
async function read(track,label){
  const parts=[]
  let offset=0,expected
  do{
    const response=await fetch(track.url,{headers:{Range:'bytes='+offset+'-'+(offset+4194303)},credentials:'omit',signal:controller.signal})
    if(!response.ok || (offset && response.status!==206)) throw Error('來源拒絕下載，請重新取得畫質或稍後再試。')
    const range=response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i)
    if(response.status===206 && (!range||Number(range[1])!==offset)) throw Error('影片片段範圍不完整。')
    expected=Number(range?.[3]||response.headers.get('content-length')||track.filesize||0)
    if(total-offset+expected>limit) throw Error('檔案過大，請改選較低畫質。')
    const reader=response.body.getReader()
    const start=offset
    for(;;){
      const {done,value}=await reader.read()
      if(done) break
      total+=value.length
      offset+=value.length
      if(total>limit) throw Error('已達記憶體保護上限，請改選較低畫質。')
      parts.push(value)
      status('正在下載'+label+' · '+(total/1048576).toFixed(1)+' MiB')
      if(expected) progress.value=offset/expected
    }
    if(start===offset || (range && offset!==Number(range[2])+1)) throw Error('影片下載不完整。')
    if(response.status===200) break
  }while(offset<expected)
  if((expected&&offset!==expected)||(track.filesize&&offset!==Number(track.filesize))) throw Error('檔案大小不符，請重試。')
  const blob=new Blob(parts,{type:'video/mp4'})
  if(await blob.slice(4,8).text()!=='ftyp') throw Error('來源沒有回傳完整 MP4 容器。')
  return blob
}
async function merge(v,a){
  status('FFmpeg 正在合併影音…')
  progress.removeAttribute('value')
  worker=new Worker('mux.js')
  const [video,audio]=await Promise.all([v.arrayBuffer(),a.arrayBuffer()])
  return new Promise((resolve,reject)=>{
    const error=()=>reject(Error('影音合併失敗，請改用較低畫質。'))
    worker.onerror=error
    worker.onmessage=({data})=>{
      worker.terminate()
      if(!data?.byteLength) return error()
      resolve(new Blob([data],{type:'video/mp4'}))
    }
    worker.postMessage({video,audio},[video,audio])
  })
}
button.onclick=async()=>{
  $('#more').hidden=true
  button.disabled=true
  for(const option of $('#choices').children) option.disabled=true
  progress.hidden=false
  try{
    const {v,a}=selected
    let result=await read(v,'影片')
    if(a) result=await merge(result,await read(a,'音訊'))
    if(controller.signal.aborted) return
    const name=$('#title').textContent.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,96).trim()
    url=URL.createObjectURL(result)
    status('正在儲存 MP4，請保持分頁開啟。')
    downloadId=await chrome.downloads.download({url,filename:'PointSave - '+name+' - '+v.height+'p.mp4'})
    for(;;){
      const [file]=await chrome.downloads.search({id:downloadId})
      if(file?.state==='complete') break
      if(file?.state!=='in_progress') throw Error('下載已中斷。')
      await new Promise(done=>setTimeout(done,600))
    }
    stop()
    progress.value=1
    status('MP4 已儲存。')
    cancel.textContent='顯示檔案'
    cancel.onclick=()=>chrome.downloads.show(downloadId)
    button.textContent='重新選擇畫質'
    button.onclick=()=>location.reload()
    button.disabled=false
  }catch(error){if(!controller.signal.aborted) fail(error.message)}
}
inspect()
