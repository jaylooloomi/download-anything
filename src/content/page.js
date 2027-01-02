// What a page knows about its videos. Shared by the picker and the popup.
globalThis.pointSavePage ||= (()=>{
  const hls=url=>/^https?:.*\.m3u8([?#]|$)/i.test(url)
  // Some players clear the browser's request log, so note playlists as they load.
  const seen=new Set()
  const note=entries=>{
    for(const {name} of entries) if(hls(name)){
      seen.delete(name)
      seen.add(name)
      if(seen.size>60) seen.delete(seen.values().next().value)
    }
  }
  new PerformanceObserver(list=>note(list.getEntries())).observe({type:'resource',buffered:true})
  // Newest first.
  const playlists=()=>{
    for(const {name} of performance.getEntriesByType('resource')) if(hls(name)&&!seen.has(name)) seen.add(name)
    return [...new Set([...[...seen].reverse(),...[...document.links].map(a=>a.href).filter(hls)])]
  }
  // Some sites title a song without an artist "Song - undefined".
  const clean=text=>(text||'').replace(/\s+[-–—|·]\s+(undefined|null)\s*$/,'').trim()
  // Many players label every video just "Video player".
  const label=el=>clean([el.title,el.getAttribute('aria-label'),el.closest('figure')?.querySelector('figcaption')?.textContent]
    .find(text=>text?.trim()&&!/player|\u64ad\u653e\u5668|\u30d7\u30ec[\u30fc\u30a4]\u30e4\u30fc|\ud50c\ub808\uc774\uc5b4/i.test(text)))
  // Instagram calls every page "Instagram". Its description is only right for the page that was loaded first.
  function heading(){
    const name=clean(document.title),meta=key=>document.querySelector('meta[property="og:'+key+'"]')?.content||''
    if(name.toLowerCase()!==location.hostname.split('.').at(-2)) return name
    try{if(new URL(meta('url')).pathname===location.pathname) return clean(meta('title'))||name}catch{}
    return name
  }
  const title=()=>clean(navigator.mediaSession?.metadata?.title)||heading()||location.hostname
  const seconds=text=>{
    if(/^\d+(\.\d+)?$/.test(text)) return Number(text)
    const m=String(text||'').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/i)
    return m?(m[1]||0)*86400+(m[2]||0)*3600+(m[3]||0)*60+Number(m[4]||0):0
  }
  // The length that the page states for its video, or 0 if it names none or several.
  function stated(){
    const found=[...document.querySelectorAll('meta[property$="video:duration"],meta[property="og:duration"],meta[itemprop="duration"]')].map(m=>m.content)
    const walk=node=>{
      if(!node||typeof node!=='object') return
      if([node['@type']].flat().includes('VideoObject')) found.push(node.duration)
      else for(const value of Object.values(node)) walk(value)
    }
    for(const script of document.querySelectorAll('script[type="application/ld+json"]')) try{walk(JSON.parse(script.textContent))}catch{}
    const lengths=found.map(seconds).filter(Boolean)
    return lengths.length&&Math.max(...lengths)-Math.min(...lengths)<=2?lengths[0]:0
  }
  // The biggest video, which a page is usually about.
  function hero(el){
    const area=v=>v.offsetWidth*v.offsetHeight
    return area(el)>0&&[...document.querySelectorAll('video')].every(v=>area(v)<=area(el))
  }
  // A short clip in the main player of a page about a much longer video. Ads do not loop, teasers do.
  const advert=el=>el?.tagName==='VIDEO'&&!el.loop&&el.duration<=90&&stated()>=el.duration*2&&hero(el)
  function mimeExt(value){
    const mime=value.split(';')[0].toLowerCase()
    return ({'audio/mpeg':'mp3','audio/mp4':'m4a','image/jpeg':'jpg','image/svg+xml':'svg',
      'video/quicktime':'mov','video/mp2t':'ts','audio/x-wav':'wav'})[mime]||
      mime.match(/^(?:audio|video|image)\/(mp4|webm|ogg|gif|png|webp|avif|wav|flac|aac|bmp|opus)$/)?.[1]
  }
  async function readBlob(url){
    const response=await fetch(url)
    if(!response.ok) throw Error(chrome.i18n.getMessage('blobUnreadable'))
    const blob=await response.blob()
    if(!blob.size) throw Error(chrome.i18n.getMessage('blobEmpty'))
    return {blob,ext:mimeExt(blob.type)||'bin'}
  }
  // A stream that is set without an address. Cameras and calls are not files.
  const streams=el=>el?.tagName==='VIDEO'&&!!el.srcObject&&!(el.srcObject instanceof MediaStream)
  // The complete file behind a stream, if the page knows it: {url, inPage}.
  let asked=0
  async function original(el){
    const url=el?.currentSrc||el?.src||''
    if(!streams(el)&&!(el?.tagName==='VIDEO'&&url.startsWith('blob:'))) return null
    const mark='data-pointsave-'+ ++asked
    el.setAttribute(mark,'')
    try{return (await chrome.runtime.sendMessage({original:mark}))?.original||null}
    catch{return null}
    finally{el.removeAttribute(mark)}
  }
  // Hands a blob to keep.js, which saves it. Returns the address of the copy.
  async function keep(blob,{name,thumb,folder,progress}){
    const call=async message=>{
      const reply=await chrome.runtime.sendMessage(message)
      if(reply?.error) throw Error(reply.error)
    }
    await call({keeper:true})
    const port=chrome.runtime.connect({name:'keep'})
    const ask=message=>new Promise((resolve,reject)=>{
      const settle=(done,value)=>{
        port.onMessage.removeListener(answer)
        port.onDisconnect.removeListener(lost)
        done(value)
      }
      const answer=reply=>settle(resolve,reply)
      const lost=()=>settle(reject,Error(chrome.i18n.getMessage('downloadStopped')))
      port.onMessage.addListener(answer)
      port.onDisconnect.addListener(lost)
      port.postMessage(message)
    })
    try{
      const step=8<<20
      const read=at=>new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result)
        reader.onerror=()=>reject(reader.error)
        reader.readAsDataURL(blob.slice(at,at+step))
      })
      // The next piece is read while the last one is on its way.
      let next=read(0)
      for(let at=0;at<blob.size;at+=step){
        const piece=await next
        if(at+step<blob.size) next=read(at+step)
        next.catch(()=>{})
        await ask({piece})
        progress?.(Math.min(1,(at+step)/blob.size))
      }
      const {url}=await ask({type:blob.type})
      // Announcing the file lets the download center list it.
      await call({local:url,folder,thumb})
      await ask({name})
      return {url}
    }finally{port.disconnect()}
  }
  return {streams,original,playlists,label,title,heading,clean,advert,hero,mimeExt,readBlob,keep,
    length:el=>advert(el)?stated():Number.isFinite(el?.duration)?el.duration:0}
})()
