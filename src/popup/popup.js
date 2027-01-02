const $=selector=>document.querySelector(selector)
const cards=new Map()
const main=$('main')
const shorts=$('#shorts')
const shortLimit=15
// Previews and ads last a few seconds. They share one row, unless a lone short video is all there is.
function group(){
  const all=[...cards.values()]
  const isShort=({item})=>!item.youtube&&item.duration>0&&item.duration<=shortLimit
  const count=all.filter(isShort).length
  const fold=count>1||count<all.length
  for(const card of all){
    const parent=fold&&isShort(card)?shorts.lastElementChild:$('#cards')
    if(card.parentNode===parent) continue
    if(card.item.tabId===active) parent.prepend(card)
    else parent.append(card)
  }
  const folded=fold?count:0
  shorts.hidden=!folded
  shorts.querySelector('small').textContent=t('shortCount',shortLimit,folded)
  $('#count').textContent=t('videoCount',all.length-folded||all.length)
  updateSelection()
}
let selecting=false
const canSelect=({item})=>!!item.youtube||item.mode==='download'||item.mode==='sources'
const chosen=()=>[...main.querySelectorAll('article')].filter(card=>card.querySelector('.check').checked)
function updateSelection(){
  const usable=[...cards.values()].filter(canSelect)
  $('#select').hidden=usable.length<2
  for(const card of cards.values()){
    const box=card.querySelector('.check')
    box.disabled=!canSelect(card)
    if(box.disabled) box.checked=false
    box.setAttribute('aria-label',card.item.title)
  }
  const picked=chosen(),regular=usable.filter(card=>card.parentNode===$('#cards'))
  const all=$('#selectAll'),count=regular.filter(card=>picked.includes(card)).length
  all.disabled=!regular.length
  all.checked=!!count&&count===regular.length
  all.indeterminate=!all.checked&&picked.length>0
  // The limit matters only for sources that offer several sizes.
  $('#maxRow').hidden=!picked.some(({item})=>!item.audio&&(item.youtube||item.mode==='sources'||item.format==='HLS'))
  $('#selectStart').disabled=!picked.length
  $('#selectStart').textContent=t('downloadCount',picked.length)
}
function setSelecting(on){
  selecting=on
  document.body.classList.toggle('selecting',on)
  $('#batchBar').hidden=!on
  $('footer').hidden=on
  for(const box of main.querySelectorAll('.check')) box.checked=false
  updateSelection()
}
$('#select').onclick=()=>setSelecting(true)
$('#selectCancel').onclick=()=>setSelecting(false)
$('#selectAll').onchange=({target})=>{
  for(const card of $('#cards').children) card.querySelector('.check').checked=target.checked&&canSelect(card)
  updateSelection()
}
// While selecting, the whole card works as its checkbox.
main.addEventListener('click',event=>{
  const card=selecting&&event.target.closest('article')
  if(!card) return
  const box=card.querySelector('.check')
  if(event.target!==box){
    event.preventDefault()
    event.stopPropagation()
    if(!box.disabled) box.checked=!box.checked
  }
  updateSelection()
},true)
async function startJob(cards,single){
  const items=cards.map(({item})=>({id:item.id,youtube:item.youtube,mode:item.mode,tabId:item.tabId,documentId:item.documentId,
    title:item.title,site:item.site,page:item.page,thumb:item.thumb.length>45000?'':item.thumb}))
  const key=crypto.randomUUID()
  await chrome.storage.session.set({[key]:{items,single,max:Number($('#max').value)}})
  await chrome.tabs.create({url:chrome.runtime.getURL('src/center/center.html')+'#'+key})
  window.close()
}
$('#batchBar').onsubmit=event=>{
  event.preventDefault()
  return startJob(chosen())
}
shorts.ontoggle=()=>{if(shorts.open) shorts.scrollIntoView({block:'start',behavior:'smooth'})}
let active, busy=false, messageTimer
function notify(text){
  $('#message').textContent=text
  $('#message').hidden=false
  clearTimeout(messageTimer)
  messageTimer=setTimeout(()=>$('#message').hidden=true,3800)
}
function clock(seconds){
  const n=Math.max(0,Math.floor(seconds||0))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
async function visit(item){
  const reply=await chrome.runtime.sendMessage({focusTab:item.tabId})
  if(!reply?.ok) throw Error()
  window.close()
}
async function openStream(item,{links,duration,hero,origin}){
  const key=crypto.randomUUID()
  await chrome.storage.session.set({[key]:{links,duration,hero,origin,title:item.title,site:item.site,page:item.page,thumb:item.thumb}})
  await chrome.tabs.create({url:chrome.runtime.getURL('src/center/center.html')+'#'+key})
  window.close()
}
async function act(card,type){
  const item=card.item
  const target={tabId:item.tabId,documentIds:[item.documentId]}
  if(card.working) return
  card.working=true
  try{
    if(type==='save' && item.youtube){
      return await chrome.tabs.create({url:chrome.runtime.getURL('src/youtube/youtube.html')+'?source='+item.tabId+'#'+item.youtube})
    }
    // The download center finds the playlist of a music stream by its length.
    if(type==='save' && item.audio && (item.mode==='sources'||item.format==='HLS')) return await startJob([card],true)
    if(type==='visit'||(type==='save' && item.mode==='visit')) return await visit(item)
    if(type==='save'){
      const [reply]=await chrome.scripting.executeScript({target,func:inspectVideos,args:[{type:'source',id:item.id}]})
      const source=reply?.result
      if(!source) throw Error()
      // The download center finds the video's own playlist and offers its sizes.
      if(source.links.length && (item.mode==='sources'||source.advert)) return await openStream(item,source)
      if(source.advert) return notify(t('adPlaying'))
      await chrome.scripting.executeScript({target,files:['src/content/page.js','src/content/picker.js']})
    }
    const [response]=await chrome.scripting.executeScript({target,func:inspectVideos,args:[{type,id:item.id,mode:item.mode}]})
    if(!response?.result) throw Error()
    if(type!=='save') return scan()
    if(item.mode!=='download') return await visit(item)
    notify(t('requestSent'))
  }catch{notify(t('videoActionFailed'))}
  finally{card.working=false}
}
function createCard(){
  const card=$('template').content.firstElementChild.cloneNode(true)
  for(const selector of ['.cover','.title','.open']) card.querySelector(selector).onclick=()=>act(card,'visit')
  card.querySelector('.toggle').onclick=()=>act(card,'toggle')
  for(const step of ['back','forward']) card.querySelector('.'+step).onclick=()=>act(card,step)
  card.querySelector('.save').onclick=()=>act(card,'save')
  const img=card.querySelector('img')
  img.onerror=()=>img.hidden=true
  img.onload=()=>img.hidden=false
  return card
}
function update(card,item){
  const find=s=>card.querySelector(s)
  const {title,site,artist,format,paused,position,duration,thumb}=item
  const mode=(item.audio||item.playlist)&&item.mode==='sources'?'download':item.mode
  if(item.audio) find('.cover svg').innerHTML='<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'
  find('.transport').hidden=!!item.remote
  if(thumb!==card.item?.thumb){
    const img=find('img')
    img.hidden=true
    if(thumb) img.src=thumb
    else img.removeAttribute('src')
  }
  card.item=item
  find('.site').textContent=site
  find('.site').classList.toggle('youtube',!!item.youtube)
  find('.title').textContent=title
  find('.title').title=title+' · '+t('goToTab')
  find('.info').textContent=[artist,format,mode==='record'?t('noDirectFile'):item.remote?'':paused?t('paused'):t('playing')].filter(Boolean).join(' · ')
  const save=find('.save')
  save.classList.toggle('alt',mode!=='download')
  save.querySelector('span').textContent=t({download:'shortDownload',sources:'shortSources',record:'shortRecord',visit:'shortVisit'}[mode])
  save.querySelector('path').setAttribute('d',{
    download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    record:'M12 4a8 8 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0',
    sources:'M4 6h16M4 12h16M4 18h16',visit:'M5 19 19 5M6 5h13v13'
  }[mode])
  save.title=t({download:'tipDownload',sources:'tipSources',record:'tipRecord',visit:'goToTab'}[mode])
  find('.toggle path').setAttribute('d',paused?'M7 4v16l12-8z':'M6 4h4v16H6zM14 4h4v16h-4z')
  find('.toggle').setAttribute('aria-label',paused?t('play'):t('pause'))
  find('.back').disabled=find('.forward').disabled=!duration
  find('.toggle').title=paused?t('play'):t('pause')
  find('progress').value=duration?position/duration:0
  find('.time').textContent=clock(position)+(duration?' / '+clock(duration):'')
}
async function scan(){
  if(busy) return
  busy=true
  $('#refresh').disabled=true
  try{
    const [current]=await chrome.tabs.query({active:true,currentWindow:true})
    active=current?.id
    const tabs=(await chrome.tabs.query({})).filter(t=>!t.discarded && !t.frozen && /^https?:/.test(t.url||''))
    tabs.sort((a,b)=>Number(b.id===active)-Number(a.id===active))
    const seen=new Set()
    const read=async(tab,target)=>{
      try{
        const frames=await Promise.race([
          (async()=>{
            // Pages opened before the extension was updated don't have it yet.
            await chrome.scripting.executeScript({target,files:['src/content/page.js'],injectImmediately:true})
            return chrome.scripting.executeScript({target,func:inspectVideos,injectImmediately:true})
          })(),
          new Promise(resolve=>setTimeout(resolve,4000))
        ])
        // Keep what is known about a page that is too busy to answer.
        if(!frames) for(const key of cards.keys()) if(key.startsWith(tab.id+'/')) seen.add(key)
        for(const {documentId,result} of frames||[]){
          for(const video of result||[]){
            const key=tab.id+'/'+documentId+'/'+video.id
            seen.add(key)
            if(!cards.has(key)) cards.set(key,createCard())
            update(cards.get(key),{...video,...(video.youtube?{mode:'download',format:'MP4'}:{}),documentId,tabId:tab.id,windowId:tab.windowId,page:tab.incognito?'':tab.url})
          }
        }
        group()
      }catch{} // Chrome internal pages, revoked access and closed tabs.
    }
    // The page itself comes first, as its ad frames may never finish loading.
    await Promise.all(tabs.map(async tab=>{
      await read(tab,{tabId:tab.id})
      await read(tab,{tabId:tab.id,allFrames:true})
    }))
    for(const [key,card] of cards) if(!seen.has(key)){card.remove();cards.delete(key)}
    group()
    if(!cards.size && !main.querySelector('p')){
      const empty=document.createElement('p')
      empty.textContent=t('noVideos')
      main.append(empty)
    }
    if(cards.size) main.querySelector('p')?.remove()
  }finally{busy=false;$('#refresh').disabled=false}
}
$('#refresh').onclick=scan
$('#center').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('src/center/center.html')})
$('#picker').onclick=async()=>{
  try{
    const target={tabId:active}
    await chrome.scripting.executeScript({target,files:['src/content/picker.js']})
    await chrome.scripting.executeScript({target,func:()=>globalThis.pointSave()})
    window.close()
  }catch{notify(t('pickerNeedsPage'))}
}
scan()
setInterval(scan,2500)
