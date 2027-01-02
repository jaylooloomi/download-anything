globalThis.pointSave = function(src,quick){
  if(globalThis.psClose){
    if(globalThis.psRecording) return
    globalThis.psClose()
    if(!src && !quick) return
  }
  const t=(key,...values)=>chrome.i18n.getMessage(key,values.map(String))
  const host=document.createElement('div')
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important'
  const ui=host.attachShadow({mode:'closed'})
  ui.innerHTML=`<style>
  :host{color-scheme:light dark}
  *{box-sizing:border-box;font:14px/1.5 "Google Sans",Roboto,"Segoe UI",${t('cjkFont')},system-ui,sans-serif;color:light-dark(#202124,#e8eaed)}
  div,section{color-scheme:light dark;position:fixed;background:light-dark(#fff,#292a2d);border-radius:14px;box-shadow:0 2px 6px #0002,0 6px 20px #0003;outline:1px solid light-dark(#dadce0,#3f4145)}
  section{pointer-events:auto;padding:8px;max-width:96vw;max-height:90vh;overflow:auto}
  #bar{top:14px;left:0;right:0;margin:auto;width:fit-content;padding:8px 14px;text-align:center}
  #bar button{white-space:nowrap}
  #ring{background:transparent;outline:3px solid light-dark(#1a73e8,#8ab4f8);outline-offset:-3px;border-radius:5px;box-shadow:none}
  #menu{width:310px;overflow-wrap:anywhere}
  b,p{display:block;padding:8px 12px;margin:0}
  b{font-weight:600}
  button{border:0;background:transparent;border-radius:22px;margin:0;padding:8px 13px;cursor:pointer;font-weight:500}
  #bar button{color:light-dark(#1a73e8,#8ab4f8)}
  #menu button{display:block;width:100%;text-align:left;border-radius:6px}
  #menu.single{width:max-content;padding:5px;border-radius:10px}
  #menu.single button{width:auto;white-space:nowrap;padding:7px 13px;display:flex;gap:12px;align-items:center}
  #menu.single button:before{content:'';width:16px;height:16px;background:currentColor;clip-path:polygon(44% 0,56% 0,56% 54%,78% 32%,87% 41%,50% 78%,13% 41%,22% 32%,44% 54%,44% 0,0 0,0 100%,100% 100%,100% 89%,0 89%,0 0)}
  button:hover{background:light-dark(#f1f3f4,#3c4043)}
  button:focus-visible{outline:2px solid light-dark(#1a73e8,#8ab4f8);outline-offset:-2px}
  </style><div id="ring" hidden></div><section id="bar"></section><section id="menu" hidden></section>`
  document.documentElement.append(host)
  const $=id=>ui.getElementById(id)
  const bar=$('bar'),menu=$('menu'),ring=$('ring')
  const events=new AbortController()
  const listen=(name,fn)=>window.addEventListener(name,fn,{capture:true,signal:events.signal})
  let timer,drag,recorder,stream,raf,area
  const close=globalThis.psClose=()=>{
    if(recorder?.state==='recording') return recorder.stop()
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    stream?.getTracks().forEach(t=>t.stop())
    if(!quick) globalThis.psRecording=false
    events.abort()
    host.remove()
    if(globalThis.psClose===close) delete globalThis.psClose
  }
  function btn(parent,text,fn){
    const b=document.createElement('button')
    b.textContent=text
    b.onclick=e=>{if(e.isTrusted) Promise.resolve().then(fn).catch(error=>done(error.message))}
    parent.append(b)
  }
  function done(message,time=3600){
    if(!host.isConnected) return
    if(quick && globalThis.psClose===close) delete globalThis.psClose
    events.abort()
    ring.hidden=menu.hidden=true
    bar.hidden=false
    bar.textContent=message
    clearTimeout(timer)
    timer=setTimeout(close,time)
  }
  async function send(msg){
    const reply=await chrome.runtime.sendMessage(msg)
    if(reply.error) throw Error(reply.error)
    return reply
  }
  // The extension saves the page's blobs. The page itself may only start one download
  // without a click, then Chrome holds back the rest until the user allows them.
  // The third argument is the saved element or a finished thumbnail.
  async function local(blob,name,el,folder){
    const thumb=typeof el==='string'?el:preview(el)
    // Large files take a few seconds to hand over.
    const progress=blob.size>3e7&&!folder?part=>{
      ring.hidden=menu.hidden=true
      bar.hidden=false
      bar.textContent=t('preparing')+' '+Math.round(part*100)+'%'
    }:undefined
    progress?.(0)
    return page.keep(blob,{name,thumb,folder,progress}).catch(()=>link(blob,name,thumb,folder))
  }
  // Instant even for long recordings. Announcing the file lets the download center list it.
  async function link(blob,name,thumb,folder){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=name
    await send({local:a.href,folder,thumb}).catch(()=>{})
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    return {url:a.href}
  }
  const page=globalThis.pointSavePage
  const titleOf=el=>page.label(el)||page.title()
  const mediaName=el=>/^(VIDEO|AUDIO)$/.test(el?.tagName)?
    'Download Anything - '+titleOf(el).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,96).trim():'Download Anything '+Date.now()
  const hls=url=>/\.m3u8(?:[?#]|$)/i.test(url)
  function resources(){
    const links=new Set(performance.getEntriesByType('resource').map(x=>x.name).concat(page.playlists())
      .filter(url=>hls(url)||/\.(mp4|webm|mp3|ogg|m4a|mov)([?#]|$)/i.test(url)))
    for(const el of document.querySelectorAll('video,audio,source,a[href]')){
      const url=el.currentSrc||el.src||el.href
      if(url && (el.tagName!=='A'||hls(url)||/\.(mp4|webm|mov|mp3)([?#]|$)/i.test(url))) links.add(url)
    }
    return [...links].filter(url=>/^(blob:|https?:)/.test(url)&&!globalThis.pointSaveIsPage?.(url))
  }
  function place(x,y){
    const {offsetWidth:w,offsetHeight:h}=menu
    menu.style.left=Math.max(2,Math.min(x,innerWidth-w-4))+'px'
    menu.style.top=Math.max(2,Math.min(y,innerHeight-h-4))+'px'
  }
  function panel(text,x=innerWidth/2-155,y=90){
    drag=null
    menu.className=''
    bar.hidden=!!quick
    menu.replaceChildren()
    const title=document.createElement('b')
    title.textContent=text
    menu.append(title)
    menu.hidden=false
    menu.style.left=Math.max(2,Math.min(x,innerWidth-315))+'px'
    menu.style.top=Math.max(2,Math.min(y,innerHeight-270))+'px'
    menu.style.maxHeight=Math.max(100,innerHeight-parseFloat(menu.style.top)-6)+'px'
  }
  function list(links=resources(),title=t('pageMedia')){
    ring.hidden=true
    panel(title+' · '+links.length)
    if(!links.length) menu.append(' '+t('noMedia'))
    for(const url of links){
      const label=url.startsWith('blob:')?'Blob':hls(url)?'HLS':t('media')
      btn(menu,label+' · '+new URL(url).pathname.split('/').pop().slice(-54),()=>save(url))
      menu.lastChild.title=url.split('?')[0]
    }
    btn(menu,quick?t('close'):t('back'),quick?close:reset)
  }
  const {mimeExt}=page
  async function format(url){
    if(!url) return 'png'
    if(url.startsWith('data:')) return mimeExt(url.slice(5,90).split(',')[0])
    if(url.startsWith('blob:')){
      const response=await fetch(url)
      response.body?.cancel()
      return mimeExt(response.headers.get('Content-Type')||'')
    }
    if(hls(url)){
      const signal=AbortSignal.timeout(3500)
      async function probe(path,master){
        const response=await fetch(path,{signal})
        if(!response.ok) return
        const text=await response.text()
        if(!text.trimStart().startsWith('#EXTM3U')) return
        if(/^#EXT-X-STREAM-INF:/m.test(text)){
          if(!master) return
          const children=text.split(/\r?\n/).map(v=>v.trim()).filter(v=>v&&!v.startsWith('#'))
          if(!children.length||children.length>8) return
          const types=await Promise.all(children.map(v=>probe(new URL(v,response.url),false)))
          return types.every(v=>v===types[0])?types[0]:undefined
        }
        if(/^#EXTINF:/m.test(text)) return 'mp4'
      }
      return probe(url,true)
    }
    const path=new URL(url)
    const suffix=path.pathname.match(/\.(jpg|jpeg|png|webp|avif|svg|bmp|gif|mp4|webm|m4v|mov|mkv|mp3|m4a|ogg|wav|flac|aac|opus|ts)$/i)
    if(suffix) return suffix[1].toLowerCase()
    if(path.origin===location.origin){
      const res=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(2500)})
      if(res.ok) return mimeExt(res.headers.get('Content-Type')||'')
    }
  }
  // A small picture for the download center. Cross-origin media can't be drawn.
  function preview(el){
    const width=el?.videoWidth||el?.naturalWidth||el?.width,height=el?.videoHeight||el?.naturalHeight||el?.height
    if(width&&height&&(el.tagName==='VIDEO'?el.readyState>=2:el.complete!==false)){
      try{
        const canvas=document.createElement('canvas'),scale=Math.min(1,400/width,400/height)
        canvas.width=Math.max(1,width*scale)
        canvas.height=Math.max(1,height*scale)
        const context=canvas.getContext('2d')
        context.fillStyle='#fff'
        if(el.tagName==='IMG') context.fillRect(0,0,canvas.width,canvas.height)
        context.drawImage(el,0,0,canvas.width,canvas.height)
        const fine=canvas.toDataURL('image/jpeg',0.75)
        return fine.length>40000?canvas.toDataURL('image/jpeg',0.4):fine
      }catch{}
    }
    if(!el||el.tagName==='AUDIO') return navigator.mediaSession?.metadata?.artwork?.[0]?.src||''
    return el.poster||(el.tagName==='IMG'?el.currentSrc||el.src:'')
  }
  // Returns what identifies the download: its id, or the address of a blob.
  async function file(url,el=elementFor(url),folder){
    if(url.startsWith('blob:')){
      const {blob,ext}=await page.readBlob(url)
      return local(blob,mediaName(el)+'.'+ext,el,folder)
    }
    const media=/^(VIDEO|AUDIO)$/.test(el?.tagName)
    return send({url,center:hls(url),title:media||hls(url)?titleOf(el||document.body):'',name:media?titleOf(el):'',folder,thumb:preview(el||document.querySelector('video'))})
  }
  function elementFor(url){
    return [...document.querySelectorAll('video,audio,img')].find(el=>(el.currentSrc||el.src)===url)
  }
  function imageSource(el){
    if(el?.tagName!=='IMG') return
    const original=el.dataset.canonicalSrc
    if(location.hostname==='github.com' && /^https:\/\/[^?#]+\.(png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(original)) return original
    if(/^https?:/.test(el.src)) return el.src
  }
  async function recoverImage(el,url){
    if((el.currentSrc||el.src)!==url) throw Error(t('imageChanged'))
    const original=imageSource(el)
    if(original) return file(original,el)
    if(!el.naturalWidth) throw Error(t('imageNotLoaded'))
    const canvas=document.createElement('canvas')
    canvas.width=el.naturalWidth
    canvas.height=el.naturalHeight
    canvas.getContext('2d').drawImage(el,0,0)
    const png=await new Promise(resolve=>canvas.toBlob(resolve))
    if(!png) throw Error(t('imageFailed'))
    await local(png,'Download Anything '+Date.now()+'.png',el)
  }
  // The download center finds the playlist that is as long as this video and offers its sizes.
  async function sendStream(el){
    await send({center:true,links:page.playlists(),duration:page.length(el),hero:page.hero(el),title:titleOf(el),thumb:page.advert(el)?el.poster:preview(el)})
    close()
  }
  function mediaFallback(el){
    const youtube=/(^|\.)youtube(?:-nocookie)?\.com$/.test(location.hostname)
    const video=el?.tagName==='VIDEO'
    const sources=[...el?.querySelectorAll('source[src]')||[]].map(node=>node.src)
      .filter(link=>/^https?:/.test(link)&&!globalThis.pointSaveIsPage?.(link))
    if(sources.length) return list([...new Set(sources)],t('candidates'))
    panel(video?(youtube?t('foundYoutube'):t('foundVideo')):t('noDirect'))
    const note=document.createElement('p')
    note.textContent=t('noDirectNote')
    menu.append(note)
    if(video && window.top===window && navigator.mediaDevices?.getDisplayMedia){
      btn(menu,t('recordPlayer'),()=>{
        area=rect(el.getBoundingClientRect())
        return record()
      })
      menu.append(t('recordNote'))
    }
    btn(menu,t('close'),close)
  }
  // Some players only keep the address of the complete file to themselves.
  async function saveOriginal({url,inPage},el){
    if(!inPage) return send({url,name:titleOf(el),thumb:preview(el)})
    const {blob,ext}=await page.readBlob(url)
    return local(blob,mediaName(el)+'.'+ext,el)
  }
  async function save(url,el=elementFor(url)){
    const original=await page.original(el)
    if(original) return saveOriginal(original,el).then(()=>done(t('sentToChrome')),e=>done(e.message))
    if(!url) return page.playlists().length?sendStream(el).catch(e=>done(e.message)):mediaFallback(el)
    if(page.advert(el)){
      if(!page.playlists().length) return done(t('adPlaying'))
      return sendStream(el).catch(e=>done(e.message))
    }
    try{await file(url,el);done(hls(url)?t('seeCenter'):t('sentToChrome'))}
    catch(e){
      if(!url.startsWith('blob:')) return done(e.message)
      if(el?.tagName==='IMG'){
        try{await recoverImage(el,url);done(t('imageSent'))}
        catch{done(t('imageUnreadable'))}
      }else if(page.playlists().length&&/^(VIDEO|AUDIO)$/.test(el?.tagName)) return sendStream(el).catch(e=>done(e.message))
      else mediaFallback(el)
    }
  }
  async function batch(){
    ring.hidden=true
    const links=[...new Set(Array.from(document.images,i=>i.currentSrc||i.src).filter(Boolean))]
    panel(t('pageImages',links.length))
    if(links.length) btn(menu,t('downloadAll'),async()=>{
      events.abort()
      menu.hidden=true
      let count=0
      const sent=[]
      const {folder}=await send({newFolder:true})
      for(const url of links){
        try{sent.push(await file(url,undefined,folder));count++}catch{}
        bar.textContent=t('sentCount',count,links.length)
      }
      const text=bar.textContent
      const {outside}=await send({checkFolder:folder,sent}).catch(()=>({}))
      if(outside) done(text+' · '+t('folderBlocked'),9000)
      else done(text)
    })
    btn(menu,t('cancel'),reset)
  }
  function target(x,y){
    let fallback
    for(const el of document.elementsFromPoint(x,y)){
      if(/^(VIDEO|IMG|AUDIO|CANVAS)$/.test(el.tagName)) return {el,url:el.currentSrc||el.src}
      if(el.tagName==='A'&&hls(el.href)) return {el,url:el.href}
      const bg=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)
      if(bg&&!fallback) fallback={el,url:bg[1]}
    }
    return fallback||{el:document.elementFromPoint(x,y)||document.body}
  }
  function rect({left,top,right,bottom}){
    const x=Math.max(0,left),y=Math.max(0,top)
    return {x,y,w:Math.min(innerWidth,right)-x,h:Math.min(innerHeight,bottom)-y,vw:innerWidth,vh:innerHeight}
  }
  function show(r){
    Object.assign(ring.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})
    ring.hidden=false
  }
  let recordingMode=false,opened=''
  // A second click on the same button closes its panel again.
  const toggle=(name,open)=>()=>{
    const again=opened===name&&!menu.hidden
    if(again) return reset()
    opened=name
    return open()
  }
  function reset(){
    recordingMode=false
    opened=''
    drag=null
    bar.hidden=false
    ring.hidden=menu.hidden=true
    bar.textContent=t('pickHint')
    btn(bar,t('media')+' '+resources().length,toggle('media',()=>list()))
    btn(bar,t('saveImages'),toggle('images',batch))
    btn(bar,t('record'),()=>{
      reset()
      recordingMode=true
      bar.textContent=t('recordHint')
      btn(bar,t('cancel'),reset)
    })
    btn(bar,t('downloadCenter'),async()=>{await send({center:true});close()})
    btn(bar,t('close'),close)
  }
  function options(r,x,y,item={}){
    area=r
    if(!quick) show(r)
    if(recordingMode){record();return}
    panel('',x,y)
    menu.className='single'
    menu.replaceChildren()
    bar.hidden=true
    if(item.el?.tagName==='VIDEO' && globalThis.pointSaveVideoId?.(location.href)){
      btn(menu,t('downloadAs','mp4'),async()=>{await send({youtube:true});close()})
      place(x+6,y+6)
      return
    }
    if(item.el?.tagName==='VIDEO' && globalThis.pointSaveIsPage?.(item.url)) return mediaFallback(item.el)
    const stream=!item.url&&page.streams(item.el)
    btn(menu,item.url||stream?t('download'):t('downloadAs','png'),item.url||stream?()=>save(item.url,item.el):async()=>{
      events.abort()
      ring.hidden=menu.hidden=bar.hidden=true
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
      const {image,thumb}=await send({rect:area})
      const bytes=Uint8Array.from(atob(image.split(',')[1]),c=>c.charCodeAt(0))
      await local(new Blob([bytes],{type:'image/png'}),'Download Anything '+Date.now()+'.png',thumb)
      done(t('screenshotSent'))
    })
    const button=menu.lastChild
    place(x+6,y+6)
    const rename=ext=>{button.textContent=t('downloadAs',ext);place(x+6,y+6)}
    if(stream) page.original(item.el).then(found=>{if(found||page.playlists().length) rename('mp4')})
    if(item.url) format(item.url).then(ext=>{
      if(ext) rename(ext)
    }).catch(async()=>{
      if(item.url.startsWith('blob:') && item.el?.tagName==='IMG'){
        const original=imageSource(item.el)
        const ext=original?await format(original):'png'
        if(ext) rename(ext)
      }else if(item.el?.tagName==='VIDEO'&&(page.playlists().length||await page.original(item.el))) rename('mp4')
    })

  }
  async function record(){
    const r=area
    if(r.w<2||r.h<2) throw Error(t('areaTooSmall'))
    globalThis.psRecording=true
    events.abort()
    menu.hidden=ring.hidden=bar.hidden=true
    try{
      stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:true,preferCurrentTab:true})
      const track=stream.getVideoTracks()[0]
      if(track.getSettings().displaySurface!=='browser') throw Error(t('shareThisTab'))
      const v=document.createElement('video')
      v.srcObject=stream
      v.muted=true
      await v.play()
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(2,2*Math.round(r.w*devicePixelRatio/2))
      canvas.height=Math.max(2,2*Math.round(r.h*devicePixelRatio/2))
      const ctx=canvas.getContext('2d')
      function paint(){
        // Chrome's sharing bar shrinks the page after the area was selected.
        const sx=v.videoWidth/innerWidth,sy=v.videoHeight/innerHeight
        ctx.drawImage(v,r.x*sx,r.y*sy,r.w*sx,r.h*sy,0,0,canvas.width,canvas.height)
        raf=requestAnimationFrame(paint)
      }
      paint()
      const output=canvas.captureStream(30)
      stream.getAudioTracks().forEach(t=>output.addTrack(t))
      recorder=new MediaRecorder(output,{mimeType:'video/webm'})
      const chunks=[]
      recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data)}
      recorder.onstop=()=>{
        if(chunks.length) link(new Blob(chunks,{type:'video/webm'}),'Download Anything '+Date.now()+'.webm',preview(canvas))
        close()
      }
      const stop=()=>{if(recorder.state==='recording') recorder.stop()}
      track.onended=stop
      const onKey=e=>{if(e.key==='Escape') stop()}
      window.addEventListener('keydown',onKey,true)
      recorder.addEventListener('stop',()=>window.removeEventListener('keydown',onKey,true))
      recorder.start(1000)
    }catch(e){close();alert(t('recordFailed',e.message))}
  }
  if(quick){
    if(quick.save){
      bar.hidden=true
      return save('',quick.el)
    }
    if(quick.fallback) mediaFallback(quick.el)
    else options(null,quick.x,quick.y,quick)
    listen('pointerdown',e=>{if(e.target!==host) close()})
    listen('keydown',e=>{if(e.key==='Escape') close()})
    if(!quick.fallback) listen('scroll',e=>{if(e.target!==host) close()})
    listen('blur',e=>{if(e.target===window) close()})
    // A video that switches its quality sends this event too.
    listen('resize',e=>{if(e.target===window) close()})
    return
  }
  reset()
  if(src){save(src);return}
  listen('keydown',e=>{if(e.key==='Escape')close()})
  function box(x,y){
    return rect({left:Math.min(x,drag.x),top:Math.min(y,drag.y),right:Math.max(x,drag.x),bottom:Math.max(y,drag.y)})
  }
  // The controls of a video keep presses and releases to themselves. Cover them while choosing.
  const cover=document.createElement('div')
  cover.style.cssText='all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important'
  events.signal.addEventListener('abort',()=>cover.remove())
  listen('pointermove',e=>{
    if(!menu.hidden||e.target===host&&!drag)return
    if(!drag){
      if(!document.elementsFromPoint(e.clientX,e.clientY).some(el=>el.tagName==='VIDEO'&&el.controls)) cover.remove()
      else if(!cover.isConnected) host.before(cover)
    }
    show(drag?box(e.clientX,e.clientY):rect(target(e.clientX,e.clientY).el.getBoundingClientRect()))
  })
  for(const name of ['pointerdown','pointerup','mousedown','mouseup','click','contextmenu','dragstart']){
    listen(name,e=>{
      if(!e.isTrusted||e.target===host&&!drag)return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!menu.hidden){
        if(name==='pointerdown') reset()
        return
      }
      const x=e.clientX,y=e.clientY
      if(name==='pointerdown'&&e.button===0) drag={x,y}
      if(name==='pointerup'&&drag){
        const r=box(x,y)
        drag=null
        if(r.w>5&&r.h>5) return options(r,x,y)
      }
      if(name==='click'||name==='contextmenu'){
        const item=target(x,y)
        options(rect(item.el.getBoundingClientRect()),x,y,item)
      }
    })
  }
}
