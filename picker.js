globalThis.pointSave = function(src,quick){
  if(globalThis.psClose){
    if(globalThis.psRecording) return
    globalThis.psClose()
    if(!src && !quick) return
  }
  const host=document.createElement('div')
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important'
  const ui=host.attachShadow({mode:'closed'})
  ui.innerHTML=`<style>
  :host{color-scheme:light dark}
  *{box-sizing:border-box;font:14px/1.5 "Google Sans",Roboto,"Segoe UI","Microsoft JhengHei",system-ui,sans-serif;color:light-dark(#1b211a,#e4e9df)}
  div,section{color-scheme:light dark;position:fixed;background:light-dark(#fff,#222a20);border-radius:14px;box-shadow:0 2px 6px #0002,0 6px 20px #0003;outline:1px solid light-dark(#d4ddcf,#465142)}
  section{pointer-events:auto;padding:8px;max-width:96vw;max-height:90vh;overflow:auto}
  #bar{top:14px;left:50%;transform:translateX(-50%);width:max-content;padding:8px 14px}
  #ring{background:transparent;outline:3px solid light-dark(#286b2a,#9cd694);outline-offset:-3px;border-radius:5px;box-shadow:none}
  #menu{width:310px;overflow-wrap:anywhere}
  b,p{display:block;padding:8px 12px;margin:0}
  b{font-weight:600}
  button{border:0;background:transparent;border-radius:22px;margin:0;padding:8px 13px;cursor:pointer;font-weight:500}
  #bar button{color:light-dark(#286b2a,#9cd694)}
  #menu button{display:block;width:100%;text-align:left;border-radius:6px}
  #menu.single{width:max-content;padding:5px;border-radius:10px}
  #menu.single button{width:auto;padding:7px 13px;display:flex;gap:12px;align-items:center}
  #menu.single button:before{content:'';width:16px;height:16px;background:currentColor;clip-path:polygon(44% 0,56% 0,56% 54%,78% 32%,87% 41%,50% 78%,13% 41%,22% 32%,44% 54%,44% 0,0 0,0 100%,100% 100%,100% 89%,0 89%,0 0)}
  button:hover{background:light-dark(#edf2eb,#364133)}
  button:focus-visible{outline:2px solid light-dark(#286b2a,#9cd694);outline-offset:-2px}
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
  function done(message){
    if(!host.isConnected) return
    if(quick && globalThis.psClose===close) delete globalThis.psClose
    events.abort()
    ring.hidden=menu.hidden=true
    bar.hidden=false
    bar.textContent=message
    clearTimeout(timer)
    timer=setTimeout(close,3600)
  }
  async function send(msg){
    const reply=await chrome.runtime.sendMessage(msg)
    if(reply.error) throw Error(reply.error)
  }
  function local(blob,name){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
  const hls=url=>/\.m3u8(?:[?#]|$)/i.test(url)
  function resources(){
    const links=new Set(performance.getEntriesByType('resource').map(x=>x.name)
      .filter(url=>hls(url)||/\.(mp4|webm|mp3|ogg|m4a|mov)([?#]|$)/i.test(url)))
    for(const el of document.querySelectorAll('video,audio,source,a[href]')){
      const url=el.currentSrc||el.src||el.href
      if(url && (el.tagName!=='A'||hls(url)||/\.(mp4|webm|mov|mp3)([?#]|$)/i.test(url))) links.add(url)
    }
    return [...links].filter(url=>/^(blob:|https?:)/.test(url))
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
  function list(links=resources(),title='本頁媒體'){
    ring.hidden=true
    panel(title+' · '+links.length)
    if(!links.length) menu.append('　請播放影片後重試，或使用框選錄影。')
    for(const url of links){
      const label=url.startsWith('blob:')?'Blob':hls(url)?'HLS':'媒體'
      btn(menu,label+' · '+new URL(url).pathname.split('/').pop().slice(-54),()=>save(url))
      menu.lastChild.title=url.split('?')[0]
    }
    btn(menu,quick?'關閉':'返回',quick?close:reset)
  }
  function mimeExt(value){
    const mime=value.split(';')[0].toLowerCase()
    return ({'audio/mpeg':'mp3','audio/mp4':'m4a','image/jpeg':'jpg','image/svg+xml':'svg',
      'video/quicktime':'mov','video/mp2t':'ts','audio/x-wav':'wav'})[mime]||
      mime.match(/^(?:audio|video|image)\/(mp4|webm|ogg|gif|png|webp|avif|wav|flac|aac|bmp|opus)$/)?.[1]
  }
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
        if(/^#EXTINF:/m.test(text)) return /^#EXT-X-MAP:/m.test(text)?'mp4':'ts'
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
  async function file(url){
    if(url.startsWith('blob:')){
      const r=await fetch(url)
      if(!r.ok) throw Error('無法讀取 Blob')
      const blob=await r.blob()
      if(!blob.size) throw Error('空白 Blob')
      const ext=mimeExt(blob.type)||'bin'
      local(blob,'PointSave-'+Date.now()+'.'+ext)
    }else await send({url,center:hls(url)})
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
    if((el.currentSrc||el.src)!==url) throw Error('圖片已變更，請重新選取')
    const original=imageSource(el)
    if(original) return file(original)
    if(!el.naturalWidth) throw Error('尚未載入圖片')
    const canvas=document.createElement('canvas')
    canvas.width=el.naturalWidth
    canvas.height=el.naturalHeight
    canvas.getContext('2d').drawImage(el,0,0)
    const png=await new Promise(resolve=>canvas.toBlob(resolve))
    if(!png) throw Error('圖片轉存失敗')
    local(png,'PointSave-'+Date.now()+'.png')
  }
  function mediaFallback(el){
    const youtube=/(^|\.)youtube(?:-nocookie)?\.com$/.test(location.hostname)
    const video=el?.tagName==='VIDEO'
    const sources=[...el?.querySelectorAll('source[src]')||[]].map(node=>node.src)
      .filter(link=>/^https?:/.test(link))
    const links=[...new Set([...sources,...resources().filter(hls)])]
    if(links.length) return list(links,'無法直接讀取 Blob，請確認候選來源')
    panel(video?(youtube?'已偵測到 YouTube 影片':'已偵測到影片'):'無法直接下載此媒體')
    const note=document.createElement('p')
    note.textContent='播放器的 Blob 無法直接讀取，也沒找到可下載的檔案或 M3U8。分段播放的影片可能沒有單一 MP4 網址。'
    menu.append(note)
    if(video && window.top===window && navigator.mediaDevices?.getDisplayMedia){
      btn(menu,'錄製播放區域（WebM）',()=>{
        area=rect(el.getBoundingClientRect())
        return record()
      })
      menu.append('請分享目前分頁，按 Esc 結束。只會錄下接下來播放的內容。')
    }
    btn(menu,'關閉',close)
  }
  async function save(url,el=elementFor(url)){
    try{await file(url);done(hls(url)?'請在下載管理中心查看串流':'已送出下載，請查看 Chrome 下載清單')}
    catch(e){
      if(!url.startsWith('blob:')) return done(e.message)
      if(el?.tagName==='IMG'){
        try{await recoverImage(el,url);done('已送出圖片下載')}
        catch{done('無法讀取原圖，請重新載入或框選截圖')}
      }else mediaFallback(el)
    }
  }
  async function batch(){
    const links=[...new Set(Array.from(document.images,i=>i.currentSrc||i.src).filter(Boolean))]
    panel('本頁圖片 · '+links.length+' 張')
    if(links.length) btn(menu,'全部下載',async()=>{
      events.abort()
      menu.hidden=true
      let count=0
      for(const url of links){
        try{await file(url);count++}catch{}
        bar.textContent='已送出 '+count+' / '+links.length
      }
      done(bar.textContent)
    })
    btn(menu,'取消',reset)
  }
  function target(x,y){
    let fallback
    for(const el of document.elementsFromPoint(x,y)){
      const kind={VIDEO:'影片',IMG:'圖片',AUDIO:'音訊',CANVAS:'畫布'}[el.tagName]
      if(kind) return {el,kind,url:el.currentSrc||el.src}
      if(el.tagName==='A'&&hls(el.href)) return {el,kind:'HLS',url:el.href}
      const bg=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)
      if(bg&&!fallback) fallback={el,url:bg[1],kind:'背景圖片'}
    }
    return fallback||{el:document.elementFromPoint(x,y)||document.body,kind:'網頁區域'}
  }
  function rect({left,top,right,bottom}){
    const x=Math.max(0,left),y=Math.max(0,top)
    return {x,y,w:Math.min(innerWidth,right)-x,h:Math.min(innerHeight,bottom)-y,vw:innerWidth,vh:innerHeight}
  }
  function show(r){
    Object.assign(ring.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})
    ring.hidden=false
  }
  let recordingMode=false
  function reset(){
    recordingMode=false
    drag=null
    bar.hidden=false
    ring.hidden=menu.hidden=true
    bar.textContent='點選或拖曳框選　'
    btn(bar,'媒體 '+resources().length,()=>list())
    btn(bar,'批次存圖',batch)
    btn(bar,'錄影',()=>{
      reset()
      recordingMode=true
      bar.textContent='點選或框選錄影範圍，分享目前分頁，Esc 停止'
      btn(bar,'取消',reset)
    })
    btn(bar,'下載中心',async()=>{await send({center:true});close()})
    btn(bar,'關閉',close)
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
      btn(menu,'下載（.mp4）',async()=>{await send({youtube:true});close()})
      menu.style.left=Math.max(2,Math.min(x+6,innerWidth-166))+'px'
      menu.style.top=Math.max(2,Math.min(y+6,innerHeight-56))+'px'
      return
    }
    btn(menu,item.url?'下載':'下載（.png）',item.url?()=>save(item.url,item.el):async()=>{
      events.abort()
      ring.hidden=menu.hidden=bar.hidden=true
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
      await send({rect:area})
      done('已送出截圖')
    })
    const button=menu.lastChild
    menu.style.left=Math.max(2,Math.min(x+6,innerWidth-166))+'px'
    menu.style.top=Math.max(2,Math.min(y+6,innerHeight-56))+'px'
    if(item.url) format(item.url).then(ext=>{
      if(ext) button.textContent='下載（.'+ext+'）'
    }).catch(async()=>{
      if(item.url.startsWith('blob:') && item.el?.tagName==='IMG'){
        const original=imageSource(item.el)
        const ext=original?await format(original):'png'
        if(ext) button.textContent='下載（.'+ext+'）'
      }
    })

  }
  async function record(){
    const r=area
    if(r.w<2||r.h<2) throw Error('選取範圍太小')
    globalThis.psRecording=true
    events.abort()
    menu.hidden=ring.hidden=bar.hidden=true
    try{
      stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:true,preferCurrentTab:true})
      const track=stream.getVideoTracks()[0]
      if(track.getSettings().displaySurface!=='browser') throw Error('請選擇目前分頁')
      const v=document.createElement('video')
      v.srcObject=stream
      v.muted=true
      await v.play()
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(2,2*Math.round(r.w*v.videoWidth/r.vw/2))
      canvas.height=Math.max(2,2*Math.round(r.h*v.videoHeight/r.vh/2))
      const ctx=canvas.getContext('2d')
      function paint(){
        const sx=v.videoWidth/r.vw,sy=v.videoHeight/r.vh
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
        if(chunks.length) local(new Blob(chunks,{type:'video/webm'}),'PointSave-'+Date.now()+'.webm')
        close()
      }
      const stop=()=>{if(recorder.state==='recording') recorder.stop()}
      track.onended=stop
      const onKey=e=>{if(e.key==='Escape') stop()}
      window.addEventListener('keydown',onKey,true)
      recorder.addEventListener('stop',()=>window.removeEventListener('keydown',onKey,true))
      recorder.start(1000)
    }catch(e){close();alert('錄影未啟動，請允許分享目前分頁。'+e.message)}
  }
  if(quick){
    if(quick.fallback) mediaFallback(quick.el)
    else options(null,quick.x,quick.y,quick)
    listen('pointerdown',e=>{if(e.target!==host) close()})
    listen('keydown',e=>{if(e.key==='Escape') close()})
    if(!quick.fallback) listen('scroll',e=>{if(e.target!==host) close()})
    listen('blur',e=>{if(e.target===window) close()})
    listen('resize',close)
    return
  }
  reset()
  if(src){save(src);return}
  listen('keydown',e=>{if(e.key==='Escape')close()})
  function box(x,y){
    return rect({left:Math.min(x,drag.x),top:Math.min(y,drag.y),right:Math.max(x,drag.x),bottom:Math.max(y,drag.y)})
  }
  listen('pointermove',e=>{
    if(!menu.hidden||e.target===host&&!drag)return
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
