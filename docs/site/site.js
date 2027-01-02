import {fish} from './cat.js'
const $=query=>document.querySelector(query)
const still=matchMedia('(prefers-reduced-motion: reduce)')
const both=(zh,en)=>`<span class="zh">${zh}</span><span class="en">${en}</span>`
const wait=ms=>new Promise(done=>setTimeout(done,still.matches?0:ms))

$('#language').onclick=()=>{
  const root=document.documentElement
  root.lang=root.lang==='en'?'zh-Hant':'en'
  try{localStorage.language=root.lang}catch{}
}

// The same numbers every time, so that the town never changes.
let seed=7
const random=(from,to)=>from+(seed=seed*16807%2147483647)/2147483647*(to-from)

// The town: its lit windows are little browser windows.
function town(svg,color,low,high,lit){
  let parts='',x=-20
  while(x<1940){
    const width=random(90,190),height=random(low,high),y=520-height
    parts+=`<path fill="${color}" d="M${x} 520V${y}h${width}V520z"/>`
    // Water tanks and slanted roofs.
    const top=random(0,1),at=x+width*.28
    if(top<.3) parts+=`<path fill="${color}" d="M${at} ${y-12}v-34l17-11 17 11v34zM${at+4} ${y}v-14h4v14zM${at+26} ${y}v-14h4v14z"/>`
    else if(top<.55) parts+=`<path fill="${color}" d="M${x} ${y+1}l${width*.5} ${-random(24,52)} ${width*.5} ${random(4,20)}V${y+1}z"/>`
    for(let row=y+22;row<500;row+=44) for(let at=x+16;at<x+width-36;at+=46) if(random(0,1)<lit){
      const glow=['#ffe082','#ffcf70','#f5a97f','#9fc3ff'][Math.floor(random(0,4))]
      parts+=`<g opacity="${random(.5,.95).toFixed(2)}"><rect x="${at}" y="${row}" width="30" height="22" rx="3" fill="${glow}"/><rect x="${at}" y="${row}" width="30" height="5" rx="2" fill="#0005"/></g>`
    }
    x+=width+random(-6,16)
  }
  svg.setAttribute('viewBox','0 0 1920 520')
  svg.setAttribute('preserveAspectRatio','xMidYMax slice')
  svg.innerHTML=parts
}
town($('#far'),'#353c7c',130,350,.22)
town($('#near'),'#141a42',50,190,.4)
$('#stars').setAttribute('viewBox','0 0 1920 700')
$('#stars').setAttribute('preserveAspectRatio','xMidYMid slice')
$('#stars').innerHTML=Array.from({length:130},()=>`<circle cx="${random(0,1920)|0}" cy="${random(0,640)|0}" r="${random(.7,2.3).toFixed(1)}" fill="#fff" opacity="${random(.25,.9).toFixed(2)}"/>`).join('')

// The cat on the roof looks at the pointer.
const lookout=$('#lookout'),face=lookout.shadowRoot.querySelector('.face')
if(!still.matches) addEventListener('pointermove',event=>{
  const box=lookout.getBoundingClientRect()
  if(box.bottom<0) return
  const x=(event.clientX-box.x-box.width/2)/innerWidth,y=(event.clientY-box.y-box.height/2)/innerHeight
  face.style.transform=`translate(${(x*9).toFixed(1)}px,${(Math.max(-.6,Math.min(.6,y))*7).toFixed(1)}px)`
},{passive:true})
const blink=()=>{
  lookout.setAttribute('pose','blink')
  setTimeout(()=>lookout.setAttribute('pose','sit'),140)
  setTimeout(blink,2400+Math.random()*3200)
}
if(!still.matches) setTimeout(blink,2200)

// Scrolling lets the cat slide down its rope, and climb up again.
const descent=$('.descent'),climber=$('#climber')
let last=scrollY,rest=0
function scrolled(){
  const end=document.documentElement.scrollHeight-innerHeight,down=scrollY>last
  document.documentElement.style.setProperty('--scroll',Math.min(scrollY,innerHeight)+'px')
  descent.style.setProperty('--depth',Math.min(1,scrollY/end).toFixed(4))
  descent.classList.toggle('on',scrollY>innerHeight*.7&&end-scrollY>260)
  if(Math.abs(scrollY-last)>1) climber.setAttribute('pose',(down?'ropeslide':'rope')+(Math.floor(scrollY/46)%2+1))
  last=scrollY
  clearTimeout(rest)
  rest=setTimeout(()=>climber.setAttribute('pose','ropeaway'),170)
}
addEventListener('scroll',scrolled,{passive:true})
addEventListener('resize',scrolled)
scrolled()

// Little landscapes stand in for photos and videos.
const skies=[['#8ec9f5','#ffe082','#4f7cac','#2f5578'],['#f7b58f','#fff0c2','#a65c7a','#6b3b5e'],['#a8dcc0','#fff6d5','#3f9172','#286350'],['#b7b3ee','#ffe6f0','#6a63b8','#443e86'],['#27346b','#ffe9a8','#1a2450','#0e1533'],['#ffd3a1','#ef7d57','#c9785c','#7c4046']]
function landscape(kind,shift=0){
  const [sky,sun,far,near]=skies[kind%skies.length]
  return `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="${sky}"/><circle cx="${118-shift*19}" cy="${26+shift*3}" r="${11+shift}" fill="${sun}"/><path d="M0 90V${74-shift*4}L${46+shift*9} ${36+shift*3}l34 34 22-20 58 34v6z" fill="${far}"/><path d="M0 90V74l30-14 40 24 42-20 48 22v4z" fill="${near}"/></svg>`
}
const note='<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="#5a3d7a"/><g fill="none" stroke="#ffe082" stroke-width="5" stroke-linecap="round"><path d="M28 38v14M42 26v38M56 34v22M70 18v54M84 30v30M98 22v46M112 36v18M126 30v30"/></g></svg>'
const paper='<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="#3e5a66"/><path fill="#eef3f5" d="M58 16h30l16 16v42H58z"/><path fill="none" stroke="#3e5a66" stroke-width="4" d="M68 44h26M68 54h26M68 64h16"/></svg>'

// Three quests in a make-believe browser.
const page=$('#page'),toolbar=$('#toolbar'),helper=$('#helper'),result=$('#result'),quests=[...document.querySelectorAll('.quests li')]
const names=[['山頂日出','Sunrise'],['分頁 23','Tab 23'],['選擇影片畫質','Choose video quality']]
const save='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>'
document.querySelectorAll('.tab:not(.on)').forEach((tab,i)=>{tab.innerHTML=[both('食譜','Recipes'),both('新聞','News'),both('地圖','Maps')][i]})
let current=0
async function won(text){
  result.innerHTML=text
  quests[current].classList.add('done')
  helper.classList.remove('hop')
  void helper.offsetWidth
  helper.classList.add('hop')
  const from=current
  await wait(1700)
  if(from!==current) return
  const next=quests.findIndex(quest=>!quest.classList.contains('done'))
  if(next>=0) return start(next,true)
  result.innerHTML=both('三個任務都完成了。裝起來以後，就是這樣用。','All three done. This is how it works once installed.')
}
function start(index,keep){
  current=index
  if(!keep) result.textContent=''
  quests.forEach((quest,i)=>i===index?quest.setAttribute('aria-current','step'):quest.removeAttribute('aria-current'))
  $('#tabname').innerHTML=both(...names[index])
  toolbar.classList.toggle('call',index===1)
  if(index===0){
    page.innerHTML=`<button type="button" class="photo" aria-label="Photo / 照片">${landscape(1)}</button>`
    const photo=page.firstChild
    const open=event=>{
      event.preventDefault()
      page.querySelector('.menu')?.remove()
      const box=page.getBoundingClientRect(),menu=document.createElement('button')
      menu.type='button'
      menu.className='menu'
      menu.innerHTML=save+both('下載（.jpg）','Download (.jpg)')
      page.append(menu)
      // Opened by the keyboard, there is no pointer position.
      const x=event.clientX?event.clientX-box.x:box.width*.35,y=event.clientY?event.clientY-box.y:box.height*.4
      menu.style.left=Math.max(8,Math.min(x,box.width-menu.offsetWidth-8))+'px'
      menu.style.top=Math.max(8,Math.min(y,box.height-menu.offsetHeight-8))+'px'
      menu.onclick=()=>{menu.remove();won(both('照片存好了。影片和音樂也是這樣存。','Photo saved. Videos and music work the same way.'))}
      if(!event.clientX) menu.focus()
    }
    photo.oncontextmenu=open
    photo.onclick=open
  }
  if(index===1) page.innerHTML=`<p class="lost">${both('歌在某個分頁裡播著，<br>但到底是哪一個？','A song is playing in one of your tabs.<br>But which one?')}</p>`
  if(index===2){
    page.innerHTML=`<form class="choose">${[['1080p','126 MB'],['720p','62 MB'],['360p','18 MB']].map(([a,b],i)=>`<label><input type="radio" name="quality" value="${a}"${i===1?' checked':''}><b>${a}</b>${b}</label>`).join('')}<button>${both('下載 MP4','Download MP4')}</button></form>`
    page.firstChild.onsubmit=event=>{
      event.preventDefault()
      const size=new FormData(event.target).get('quality')
      won(both(`${size} 存好了，畫面和聲音合在同一個 MP4。`,`${size} saved, with picture and sound in one MP4.`))
    }
  }
}
toolbar.onclick=()=>{
  const open=page.querySelector('.panel')
  if(open) return open.remove()
  toolbar.classList.remove('call')
  const panel=document.createElement('div')
  panel.className='panel'
  panel.innerHTML=[[note,both('夜間電台','Night radio'),both('音樂 · 播放中','Music · Playing')],[landscape(2),both('登山紀錄','Hiking diary'),both('影片 · 已暫停','Video · Paused')]]
    .map(([picture,name,about])=>`<div>${picture}<span><b>${name}</b><small>${about}</small></span><button type="button">${both('下載','Save')}</button></div>`).join('')
  page.append(panel)
  panel.querySelectorAll('button').forEach((button,i)=>{button.onclick=()=>{
    if(current!==1) return start(1)
    if(i) return void(result.innerHTML=both('這是影片。歌在上面那一列。','That’s the video. The song is in the row above.'))
    panel.remove()
    won(both('找到了，歌也存好了。','Found it, and saved it.'))
  }})
}
quests.forEach((quest,i)=>{quest.firstElementChild.onclick=()=>start(i)})
start(0)

// The wall of files.
const files=[['video',1.8,0,'海邊日落.mp4','Sunset.mp4'],['image',1,1,'封面.jpg','Cover.jpg'],['image',1.5,2,'步道.jpg','Trail.jpg'],['music',1.2,0,'夜間電台.m4a','Night radio.m4a'],['video',1.7,3,'演唱會.mp4','Concert.mp4'],['image',1.1,5,'沙漠.png','Desert.png'],
  ['image',1.6,4,'月夜.jpg','Moonlight.jpg'],['other',1,0,'企劃書.pdf','Proposal.pdf'],['video',1.9,5,'公路旅行.mp4','Road trip.mp4'],['image',1.2,0,'湖.jpg','Lake.jpg'],['music',1.3,1,'晨間練習.mp3','Morning.mp3'],['video',1.5,2,'登山紀錄.webm','Hiking.webm'],
  ['image',1.7,3,'薰衣草.jpg','Lavender.jpg'],['image',1,2,'茶園.jpg','Tea field.jpg'],['video',1.6,4,'星空縮時.mp4','Stars.mp4'],['other',1.1,0,'字幕.srt','Captions.srt'],['image',1.5,1,'晚霞.png','Dusk.png'],['music',1.2,2,'雨聲.mp3','Rain.mp3']]
function wall(kind){
  $('#tiles').innerHTML=files.filter(file=>kind==='all'||file[0]===kind).map(([type,width,look,zh,en],i)=>
    `<figure style="--w:${width}">${type==='music'?note:type==='other'?paper:landscape(look,i%4)}<figcaption>${both(zh,en)}</figcaption></figure>`).join('')
  document.querySelectorAll('.filters button').forEach(button=>button.setAttribute('aria-pressed',button.dataset.kind===kind))
}
document.querySelectorAll('.filters button').forEach(button=>{button.onclick=()=>wall(button.dataset.kind)})
wall('all')

// The cat at the bottom walks over and eats its fish.
const resident=$('#resident'),floor=$('#floor')
let place=.5,busy=false
const put=()=>{resident.style.left=place*(floor.clientWidth-190)+'px'}
put()
addEventListener('resize',put)
$('#feed').onclick=async()=>{
  if(busy) return
  busy=true
  const goal=place<.5?.6+Math.random()*.25:.15+Math.random()*.25,right=goal>place
  const food=document.createElement('div')
  food.className='fish'
  food.innerHTML=fish
  const spot=goal*(floor.clientWidth-190)
  food.style.left=spot+(right?176:-70)+'px'
  floor.append(food)
  await wait(450)
  resident.style.transform=right?'':'scaleX(-1)'
  if(!still.matches) for(let step=0;Math.abs(goal-place)>.012;step++){
    place+=(right?1:-1)*.011
    resident.setAttribute('pose','walk'+(step/4%2<1?1:2))
    put()
    await wait(26)
  }
  place=goal
  put()
  for(let bite=0;bite<5;bite++){resident.setAttribute('pose','eat'+(bite%2+1));await wait(260)}
  food.classList.add('eaten')
  resident.setAttribute('pose','sit')
  await wait(1300)
  food.remove()
  busy=false
}
