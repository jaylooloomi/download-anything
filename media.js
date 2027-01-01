// Runs in Chrome's isolated world, once per accessible frame while the popup is open.
async function inspectVideos(action) {
  const state = globalThis.psMedia ||= { entries:new WeakMap(), next:0 }
  const videos = [...document.querySelectorAll('video')]
  const source = v => [v.currentSrc, v.src, v.querySelector('source[src]')?.src].find(url => url && !globalThis.pointSaveIsPage?.(url)) || ''
  if(action){
    const video=videos.find(v=>state.entries.get(v)?.id===action.id)
    if(!video || source(video)!==state.entries.get(video).url) return false
    if(action.type==='source'){
      const links=[...video.querySelectorAll('source[src]')].map(s=>s.src)
        .concat(performance.getEntriesByType('resource').map(r=>r.name),[...document.links].map(a=>a.href))
        .filter(url=>/^https?:.*\.m3u8([?#]|$)/i.test(url))
      return {url:source(video),links:[...new Set(links)],duration:video.duration,origin:location.origin}
    }
    if(action.type==='back'||action.type==='forward'){
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(action.type==='back'?-10:10)))
    } else if(action.type==='toggle'){
      if(video.paused) await video.play()
      else video.pause()
    } else if(action.type==='save'){
      if(globalThis.psRecording) return false
      if(action.mode==='download') globalThis.pointSave(source(video))
      else {
        video.scrollIntoView({block:'center',behavior:'instant'})
        globalThis.pointSave(null,{fallback:true,el:video})
      }
    }
    return true
  }
  const metadata=navigator.mediaSession?.metadata
  const poster=document.querySelector('meta[property="og:image"]')?.content
  const hls=/\.m3u8([?#]|$)/i
  const playlist=videos.length && (performance.getEntriesByType('resource').some(r=>hls.test(r.name)) ||
    [...document.links].some(a=>hls.test(a.href)))
  // During an ad, the player metadata describes the ad and not the requested video.
  const youtube=globalThis.pointSaveVideoId?.(location.href)||''
  const watch=youtube && document.title.replace(/^\(\d+\)\s*/,'').match(/^(.+) - YouTube$/)?.[1]
  const advert=!!watch && !!metadata?.title && metadata.title.trim()!==watch.trim()
  const result=[]
  for(const [index,v] of videos.entries()){
    const url=source(v)
    if(!url && !v.srcObject && !v.readyState) continue
    let entry=state.entries.get(v)
    if(!entry || entry.url!==url){
      entry={id:++state.next,url}
      state.entries.set(v,entry)
    }
    const isBlob=url.startsWith('blob:')
    if(isBlob && entry.readable===undefined){
      try{
        const response=await fetch(url,{signal:AbortSignal.timeout(1500)})
        entry.readable=response.ok
        response.body?.cancel().catch(()=>{})
      }catch{entry.readable=false}
    }
    const direct=entry.readable || /^(https?:|data:video\/)/i.test(url) && !/\.mpd([?#]|$)/i.test(url)
    const candidates=playlist || [...v.querySelectorAll('source[src]')].some(s=>/^https?:/.test(s.src))
    const mode=direct?'download':candidates?'sources':
      window===window.top && navigator.mediaDevices?.getDisplayMedia?'record':'visit'
    const main=videos.length===1 || !v.paused
    const label=v.title || v.getAttribute('aria-label') || v.closest('figure')?.querySelector('figcaption')?.textContent
    const title=watch || label || (main && metadata?.title) || (document.title||location.hostname)+(videos.length>1?' · '+(index+1):'')
    let image=youtube?'https://i.ytimg.com/vi/'+youtube+'/mqdefault.jpg':v.poster || (main && (metadata?.artwork?.[0]?.src || poster))
    if(!image && v.readyState>=2 && !entry.attempted){
      entry.attempted=true
      try{
        const canvas=document.createElement('canvas')
        canvas.width=180
        canvas.height=Math.min(320,Math.max(1,Math.round(180*v.videoHeight/v.videoWidth)))
        canvas.getContext('2d').drawImage(v,0,0,canvas.width,canvas.height)
        entry.frame=canvas.toDataURL('image/jpeg',0.76)
      }catch{} // Cross-origin frames may be unavailable.
    }
    try{image=image?new URL(image,location.href).href:entry.frame}catch{image=null}
    const thumb=/^(https?:|data:image\/(png|jpeg|webp|gif|avif);)/i.test(image) && image.length<180000?image:''
    const duration=Number.isFinite(v.duration)?v.duration:0
    result.push({id:entry.id,youtube,
      site:location.hostname.replace(/^www\./,''),title:title.trim().slice(0,200),thumb,
      artist:main && !advert && metadata?.artist || '',mode,paused:v.paused,position:v.currentTime,duration,
      format:hls.test(url)?'HLS':v.videoHeight?v.videoHeight+'p':''})
  }
  return result
}
