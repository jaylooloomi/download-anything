async function assemble(source, choose, progress, signal) {
  const fail = text => { throw Error(text) }
  function resolve(path,base){
    const url=new URL(path,base)
    if(!/^https?:$/.test(url.protocol)) fail(t('hlsProtocol'))
    return url.href
  }
  async function read(url,range){
    const headers=range?{Range:'bytes='+range.start+'-'+range.end}:{}
    const res=await fetch(url,{signal,headers,credentials:'same-origin'})
    if(!res.ok || (range && res.status!==206)) fail(t('hlsHttp',res.status))
    return res
  }
  let url=resolve(source), lines, base
  for(let depth=0;depth<5;depth++){
    const res=await read(url)
    base=res.url
    lines=(await res.text()).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
    if(lines[0]!=='#EXTM3U') fail(t('hlsNotPlaylist'))
    if(lines.some(s=>/^#EXT-X-(SESSION-)?KEY:/.test(s)&&!/^#EXT-X-KEY:METHOD=NONE$/.test(s)))
      fail(t('hlsEncrypted'))
    const variants=[]
    lines.forEach((s,i)=>{
      if(!s.startsWith('#EXT-X-STREAM-INF:')) return
      const height=s.match(/RESOLUTION=\d+x(\d+)/)?.[1]
      const rate=Number(s.match(/BANDWIDTH=(\d+)/)?.[1]||0)
      variants.push({url:resolve(lines[i+1],base),rate,height:Number(height||0),label:(height?height+'p · ':'')+Math.round(rate/1000)+' kbps'})
    })
    if(!variants.length) break
    if(lines.some(s=>s.startsWith('#EXT-X-MEDIA:')&&s.includes('TYPE=AUDIO')&&s.includes('URI='))) fail(t('hlsSeparateAudio'))
    if(depth===4) fail(t('hlsDepth'))
    url=await choose(variants.sort((a,b)=>b.rate-a.rate))
  }
  if(!lines.includes('#EXT-X-ENDLIST')) fail(t('hlsLive'))
  const parts=[]
  let pending,mp4=false
  function append(path,spec){
    const url=resolve(path,base)
    let range
    if(spec){
      const [length,offset]=spec.split('@').map(Number)
      const prev=parts.at(-1)
      const start=offset??(prev?.url===url?prev.range?.end+1:NaN)
      if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<=0) fail(t('hlsRange'))
      range={start,end:start+length-1}
    }
    parts.push({url,range})
  }
  for(const s of lines){
    if(s.startsWith('#EXT-X-MAP:')){
      if(parts.length) fail(t('hlsInit'))
      mp4=true
      append(s.match(/URI="([^"]+)"/)?.[1],s.match(/BYTERANGE="([^"]+)"/)?.[1])
    } else if(s.startsWith('#EXT-X-BYTERANGE:')) pending=s.split(':')[1]
    else if(/^#EXT-X-(GAP|DISCONTINUITY)$/.test(s)) fail(t('hlsGap'))
    else if(!s.startsWith('#')) {append(s,pending);pending=null}
  }
  if(parts.length<=Number(mp4)) fail(t('hlsEmpty'))
  const chunks=[]
  let size=0
  for(const part of parts){
    const res=await read(part.url,part.range)
    const piece=await res.blob()
    size+=piece.size
    if(!piece.size || size>1024**3) fail(t('hlsTooBig'))
    if(part.range && piece.size!==part.range.end-part.range.start+1) fail(t('shortRange'))
    if(!chunks.length){
      const head=new Uint8Array(await piece.slice(0,12).arrayBuffer())
      if(mp4?!['ftyp','moov'].includes(String.fromCharCode(...head.slice(4,8))):head[0]!==71)
        fail(t('hlsFormat'))
    }
    chunks.push(piece)
    progress(chunks.length,parts.length,size)
  }
  return {blob:new Blob(chunks,{type:mp4?'video/mp4':'video/mp2t'}),ext:mp4?'mp4':'ts'}
}
