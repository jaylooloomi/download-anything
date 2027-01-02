// Sound-only streams may come as plain AAC or MP3, with an ID3 tag before each piece.
async function withoutTag(piece){
  for(;;){
    const b=new Uint8Array(await piece.slice(0,10).arrayBuffer())
    if(b[0]!==0x49||b[1]!==0x44||b[2]!==0x33) return piece
    piece=piece.slice(10+(b[6]<<21|b[7]<<14|b[8]<<7|b[9]))
  }
}
// Some servers only hand streams to the site that shows them. Names that site the way
// its own page does, for requests of this tab and only while the work runs.
async function onBehalf(origin,work){
  if(!/^https?:\/\//.test(origin)) return work()
  const {id:tab}=await chrome.tabs.getCurrent()
  const id=1000+tab,rules=chrome.declarativeNetRequest
  const set=(header,value)=>({header,operation:'set',value})
  await rules.updateSessionRules({removeRuleIds:[id],addRules:[{
    id,
    action:{type:'modifyHeaders',requestHeaders:[set('referer',origin+'/'),set('origin',origin)]},
    condition:{tabIds:[tab],initiatorDomains:[chrome.runtime.id],resourceTypes:['xmlhttprequest']}
  }]})
  try{return await work()}
  finally{await rules.updateSessionRules({removeRuleIds:[id]})}
}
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
  const attribute=(line,name)=>{
    const found=line.match(new RegExp('[:,]'+name+'=(?:"([^"]*)"|([^,]*))'))
    return found?.[1]??found?.[2]
  }
  // Follows a playlist down to its segments. Sound may be listed on its own.
  async function open(url){
    let lines,base,audio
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
        const height=attribute(s,'RESOLUTION')?.split('x')[1]
        const rate=Number(attribute(s,'BANDWIDTH')||0)
        const codec=/av01/.test(attribute(s,'CODECS'))?' · AV1':''
        variants.push({url:resolve(lines[i+1],base),group:attribute(s,'AUDIO'),rate,height:Number(height||0),label:(height?height+'p · ':'')+Math.round(rate/1000)+' kbps'+codec})
      })
      if(!variants.length) break
      if(depth===4) fail(t('hlsDepth'))
      url=await choose(variants.sort((a,b)=>b.height-a.height||b.rate-a.rate))
      const {group}=variants.find(v=>v.url===url)
      const tracks=group?lines.filter(s=>s.startsWith('#EXT-X-MEDIA:')&&attribute(s,'TYPE')==='AUDIO'&&attribute(s,'GROUP-ID')===group):[]
      const track=tracks.find(s=>attribute(s,'DEFAULT')==='YES')||tracks[0]
      const path=track&&attribute(track,'URI')
      // Without an address of its own, the sound is part of the video.
      if(path&&resolve(path,base)!==url) audio=resolve(path,base)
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
    return {parts,mp4,audio}
  }
  const main=await open(resolve(source))
  const extra=main.audio&&await open(main.audio)
  const total=main.parts.length+(extra?.parts.length||0)
  let size=0,count=0
  async function collect({parts,mp4}){
    const chunks=[]
    let sound=''
    for(const part of parts){
      const res=await read(part.url,part.range)
      let piece=await res.blob()
      size+=piece.size
      if(!piece.size || size>1024**3) fail(t('hlsTooBig'))
      if(part.range && piece.size!==part.range.end-part.range.start+1) fail(t('shortRange'))
      if(!chunks.length){
        const head=new Uint8Array(await piece.slice(0,12).arrayBuffer())
        if(mp4){
          if(!['ftyp','moov'].includes(String.fromCharCode(...head.slice(4,8)))) fail(t('hlsFormat'))
        }else if(head[0]!==71){
          const [a,b]=new Uint8Array(await (await withoutTag(piece)).slice(0,2).arrayBuffer())
          if(a!==0xff||(b&0xe0)!==0xe0) fail(t('hlsFormat'))
          sound=b&6?'mp3':'aac'
        }
      }
      if(sound) piece=await withoutTag(piece)
      chunks.push(piece)
      progress(++count,total,size)
    }
    if(sound) return {blob:new Blob(chunks,{type:sound==='mp3'?'audio/mpeg':'audio/aac'}),ext:sound}
    return {blob:new Blob(chunks,{type:mp4?'video/mp4':'video/mp2t'}),ext:mp4?'mp4':'ts'}
  }
  const result=await collect(main)
  if(extra) result.audio=(await collect(extra)).blob
  return result
}
