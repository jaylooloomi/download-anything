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
  const title=()=>clean(navigator.mediaSession?.metadata?.title)||clean(document.title)||location.hostname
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
  // A short clip in the main player of a page about a much longer video.
  const advert=el=>el?.tagName==='VIDEO'&&el.duration<=90&&stated()>=el.duration*2&&hero(el)
  return {playlists,label,title,clean,advert,hero,
    length:el=>advert(el)?stated():Number.isFinite(el?.duration)?el.duration:0}
})()
