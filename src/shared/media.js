// Runs in Chrome's isolated world, once per accessible frame while the popup is open.
async function inspectVideos(action) {
  const state = globalThis.psMedia ||= { entries:new WeakMap(), sounds:new Map(), next:0 }
  const page=globalThis.pointSavePage
  const videos = [...document.querySelectorAll('video,audio')]
  const source = v => [v.currentSrc, v.src, v.querySelector('source[src]')?.src].find(url => url && !globalThis.pointSaveIsPage?.(url)) || ''
  if(action){
    const sound=[...state.sounds].find(([,id])=>id===action.id)?.[0]
    if(sound){
      if(action.type==='source') return {url:sound,links:[],duration:0,origin:location.origin}
      if(action.type==='save') globalThis.pointSave(sound)
      return true
    }
    const video=videos.find(v=>state.entries.get(v)?.id===action.id)
    if(!video || source(video)!==state.entries.get(video).url) return false
    if(action.type==='source'){
      const links=[...video.querySelectorAll('source[src]')].map(s=>s.src).filter(url=>/^https?:.*\.m3u8([?#]|$)/i.test(url))
      const advert=page.advert(video)
      const original=await page.original(video)
      return {url:original?original.inPage?'blob:':original.url:source(video),links:[...new Set([...links,...page.playlists()])],duration:page.length(video),advert,hero:page.hero(video),origin:location.origin}
    }
    if(action.type==='keep'){
      const {blob,ext}=await page.readBlob((await page.original(video))?.url||source(video))
      return page.keep(blob,{name:action.name+'.'+ext,thumb:action.thumb,folder:action.folder})
    }
    if(action.type==='back'||action.type==='forward'){
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(action.type==='back'?-10:10)))
    } else if(action.type==='toggle'){
      if(video.paused) await video.play()
      else video.pause()
    } else if(action.type==='save'){
      if(globalThis.psRecording) return false
      if(action.mode==='download') source(video)?globalThis.pointSave(source(video)):globalThis.pointSave(null,{save:true,el:video})
      else {
        video.scrollIntoView({block:'center',behavior:'instant'})
        globalThis.pointSave(null,{fallback:true,el:video})
      }
    }
    return true
  }
  const metadata=navigator.mediaSession?.metadata
  const {clean}=page
  const poster=document.querySelector('meta[property="og:image"]')?.content
  const hls=/\.m3u8([?#]|$)/i
  const playlist=videos.length && page.playlists().length>0
  // During an ad, the player metadata describes the ad and not the requested video.
  const youtube=globalThis.pointSaveVideoId?.(location.href)||''
  const watch=youtube && document.title.replace(/^\(\d+\)\s*/,'').match(/^(.+) - YouTube$/)?.[1]
  const advert=!!watch && !!metadata?.title && metadata.title.trim()!==watch.trim()
  const result=[]
  // Skip notification sounds and the like.
  const shown=videos.filter(v=>(source(v)||v.srcObject||v.readyState) &&
    (v.tagName==='VIDEO' || !youtube && (v.controls||!v.paused||v.currentTime||v.duration>15)))
  for(const [index,v] of shown.entries()){
    const url=source(v)
    const audio=v.tagName==='AUDIO'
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
    const direct=entry.readable || !youtube && await page.original(v) || /^(https?:|data:video\/)/i.test(url) && !/\.mpd([?#]|$)/i.test(url)
    const candidates=playlist || [...v.querySelectorAll('source[src]')].some(s=>/^https?:/.test(s.src))
    const mode=direct?'download':candidates?'sources':audio?'visit':
      window===window.top && navigator.mediaDevices?.getDisplayMedia?'record':'visit'
    const main=shown.length===1 || !v.paused
    const title=watch || page.label(v) || (main && clean(metadata?.title)) || (page.heading()||location.hostname)+(shown.length>1&&!page.hero(v)?' · '+(index+1):'')
    let image=youtube?'https://i.ytimg.com/vi/'+youtube+'/mqdefault.jpg':v.poster || (main && (metadata?.artwork?.[0]?.src || poster))
    if(!audio && !image && v.readyState>=2 && !entry.attempted){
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
    result.push({id:entry.id,youtube,audio,
      playlist:mode==='sources'&&playlist,
      site:location.hostname.replace(/^www\./,''),title:title.trim().slice(0,200),thumb,
      artist:main && !advert && metadata?.artist || '',mode,paused:v.paused,position:v.currentTime,duration,
      format:hls.test(url)?'HLS':v.videoHeight?v.videoHeight+'p':audio?url.match(/\.(\w{2,4})(?:[?#]|$)/)?.[1].toUpperCase()||'':''})
  }
  // Many music players never add their audio element to the page. Its files still show up as requests.
  if(!result.length && !youtube){
    const found=performance.getEntriesByType('resource').filter(r=>!r.encodedBodySize||r.encodedBodySize>150000||hls.test(r.name)).map(r=>r.name)
    const files=[...new Set(found.filter(url=>/^https?:[^?#]+\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)([?#]|$)/i.test(url)))].slice(-5)
    const list=found.filter(url=>/^https?:/.test(url)&&hls.test(url)).at(-1)
    const urls=files.length?files:list?[list]:[]
    for(const url of urls){
      if(!state.sounds.has(url)) state.sounds.set(url,++state.next)
      const name=decodeURI(new URL(url).pathname.split('/').pop())
      let thumb=metadata?.artwork?.[0]?.src||poster||''
      try{thumb=thumb&&new URL(thumb,location.href).href}catch{thumb=''}
      result.push({id:state.sounds.get(url),youtube:'',audio:true,remote:true,site:location.hostname.replace(/^www\./,''),
        title:((url===urls.at(-1)&&clean(metadata?.title)||clean(document.title)||location.hostname)+(urls.length>1?' · '+name:'')).slice(0,200),
        thumb:/^https?:/.test(thumb)?thumb:'',artist:url===urls.at(-1)&&metadata?.artist||'',mode:'download',
        paused:true,position:0,duration:0,format:hls.test(url)?'HLS':name.split('.').pop().toUpperCase().slice(0,5)})
    }
  }
  return result
}
