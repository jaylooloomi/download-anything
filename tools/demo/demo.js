// A 46-second tour. Every frame depends on the time alone: frame(t) draws second t.
// Open demo.html through the server of render.cjs to watch it, or let render.cjs make a video.
const LENGTH=46
const stage=document.querySelector('#stage')
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const part=(t,from,to)=>clamp((t-from)/(to-from))
const smooth=p=>p*p*(3-2*p)
const bounce=p=>p>=1?1:1+2.4*(p-1)**3+1.4*(p-1)**2
const mix=(a,b,p)=>a+(b-a)*p
const icon=(name,size=28)=>`<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${{
  save:'M12 4v11m-5-5 5 5 5-5M5 20h14',pause:'M9 5v14M15 5v14',play:'M8 5l11 7-11 7z',stop:'M6 6l12 12M18 6 6 18',ok:'m5 12 5 5 9-10'}[name]}"/></svg>`
const picture=(kind,cls='pic')=>{
  const [sky,sun,far,near]={sea:['#8ec9f5','#ffe082','#4f7cac','#2f5578'],show:['#f7b58f','#fff0c2','#a65c7a','#6b3b5e'],hill:['#a8dcc0','#fff6d5','#3f9172','#286350'],night:['#b7b3ee','#ffe6f0','#6a63b8','#443e86']}[kind]
  return `<svg class="${cls}" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="${sky}"/><circle class="sun" cx="118" cy="28" r="13" fill="${sun}"/><path d="M0 90 46 34l34 38 22-22 58 40z" fill="${far}"/><path d="M0 90V74l30-14 40 24 42-20 48 22v4z" fill="${near}"/></svg>`
}
function add(html,x=0,y=0,cls=''){
  const el=document.createElement('div')
  el.className=cls
  el.innerHTML=html
  el.style.left=x+'px'
  el.style.top=y+'px'
  stage.append(el)
  return el
}
// Shows an element from one moment to another. It pops, slides or fades in and fades out.
function show(el,t,from,to,how='pop'){
  const on=t>=from&&t<to
  el.style.display=on?'':'none'
  if(!on) return
  const p=part(t,from,from+.45),out=1-smooth(part(t,to-.3,to))
  el.style.opacity=Math.min(how==='fade'?smooth(p):clamp(p*4),out)
  el.style.transform=how==='pop'?`scale(${mix(.55,1,bounce(p))})`:how==='drop'?`translateY(${mix(-430,0,bounce(p))}px)`:how==='rise'?`translateY(${mix(46,0,bounce(p))}px)`:''
}
const row=(kind,name,below,end)=>`<div class="row">${picture(kind)}<div><b>${name}</b>${below}</div>${end}</div>`
const text=words=>`<small>${words}</small>`

add('',0,0,'ground').style.cssText='left:0;top:480px'
// 1 Opening
const title=[add('<h1>看得到，</h1>',60,74),add('<h1>就能下載。</h1>',60,182),add('<h3>跟著小貓，認識 PointSave</h3>',66,310)]
// 2 Right click
const player=add('<div class="tabs"><i></i><i></i><i></i></div><div style="position:relative;height:308px">'+picture('sea','film')+'<i class="bar" style="position:absolute;left:20px;right:20px;bottom:16px"><u></u></i></div>',50,46,'card')
player.style.cssText+=';width:560px;overflow:hidden'
player.querySelector('.film').style.cssText='width:100%;height:100%'
const menu=add(icon('save')+'下載（.mp4）',250,190,'menu'),file=add('MP4',0,0,'file'),kinds=['JPG','MP3'].map(k=>add(k,0,0,'file'))
// 3 All tabs
const tabs=['海邊日落','夜間電台','登山紀錄','新聞','食譜','地圖'].map((name,i)=>add(name,40+i%3*200,60+Math.floor(i/3)*110,'tab'))
const panel=add([['sea','海邊日落','影片 · 播放中'],['night','夜間電台','音樂 · MP3'],['hill','登山紀錄','影片 · 已暫停']].map(([k,n,s])=>row(k,n,text(s),'<span class="end"></span>')).join('')+
  '<div class="foot" style="display:flex;justify-content:space-between;align-items:center;height:68px;padding:0 10px;border-top:4px solid #eadcc8;font-size:25px"><span>已全選</span><span class="go">下載 3 個</span></div>',50,40,'card')
panel.style.cssText+=';width:520px;padding:10px;overflow:hidden'
// 4 Quality
const quality=add('<h2>選哪個畫質？</h2>'+[['1080p','126 MB'],['720p','62 MB'],['360p','18 MB']].map(([a,b])=>`<div class="size"><b>${a}</b><span>${b}</span></div>`).join(''),50,52,'card')
quality.style.cssText+=';width:480px;padding:22px 24px 14px'
const seen=add('畫面',0,150,'pill'),heard=add('聲音',0,150,'pill'),joined=add('MP4',0,150,'pill')
seen.style.background='#bfe3ff';heard.style.background='#ffd1dc';joined.style.background='#ffd9a0'
// 5 Download center
const center=add(row('sea','海邊日落.mp4','<i class="bar"><u></u></i>','<span class="end"></span>')+row('show','演唱會片段.mp4','<i class="bar"><u></u></i>','<span class="end"></span>')+row('hill','山上的早晨.jpg',text('已完成 · 2.4 MB'),icon('ok')),50,40,'card')
center.style.cssText+=';width:540px;padding:12px'
const rope=add('',0,0,'rope')
rope.style.cssText+=';left:823px;top:0;height:462px'
// 6 What it supports, and the end
const head=add('<h2 style="font-size:50px">這些都可以！</h2>',52,44)
const chips=[['YouTube',52,132],['Twitch 剪輯',240,132],['Vimeo',52,210],['一般影片',212,210],['音樂',402,210],['圖片',52,288]].map(([n,x,y])=>add(n,x,y,'chip'))
const note=add('<span style="font-size:27px">加密或 DRM 影片打不開喵</span>',56,376)
const logo=add('<img src="/icons/128.png" width="104" style="display:block">',66,70),name=add('<h1 style="font-size:80px">PointSave</h1>',190,68),
  motto=add('<h3 style="font-size:40px">看得到，就能下載。</h3>',66,206),where=add('<span style="font-size:25px">github.com/jaylooloomi/download-anything</span>',66,276)
// What the cat says: from, to, words, left, top
const says=[[5.9,9.4,'在影片上<br><b>按右鍵</b>就好！',655,104],[9.8,11.1,'存好了！',722,160],[11.2,12.7,'圖片和音樂<br><b>也可以</b>',680,104],
  [13.5,15.3,'分頁開太多？',668,150],[15.6,17.9,'<b>我幫你找！</b>',676,150],[18,20.8,'也能<br><b>一次下載</b>',690,104],
  [21.7,24.6,'畫質<b>自己選</b>',674,150],[25,28.8,'畫面和聲音<br><b>我會合好</b>',676,104],
  [32.2,34.5,'累了可以<b>暫停</b>',380,370,1],[34.6,36.3,'再從中間<b>繼續</b>',380,370,1]]
  .map(([from,to,words,x,y,side])=>({from,to,el:add(words,x,y,'bubble'+(side?' side':''))}))
const ring=add('',0,0,'ring'),pointer=add('<svg width="48" height="48" viewBox="0 0 24 24"><path d="M5 2v17l4.5-4 3 7 3-1.3-3-6.7H19z" fill="#fff" stroke="#3b2f2a" stroke-width="1.6" stroke-linejoin="round"/></svg>')

const pet=document.querySelector('[data-pointsave=pet]')
const shadow=pet.shadowRoot,cat=add('')
pet.remove()
const inner=cat.attachShadow({mode:'open'})
inner.innerHTML='<style>'+shadow.querySelector('style').textContent+`#cat{position:static!important;width:100%!important;height:100%!important;transform:none!important;filter:none!important}#cat,#cat *{transition:none!important}</style><div id="cat">${shadow.querySelector('#cat').innerHTML}</div>`
const body=inner.querySelector('#cat')
const fish=add(''),heart=add('')
fish.style.width='104px';heart.style.width='58px'

// Where the mouse goes: time, x, y. It presses at the times below.
const path=[[6.2,700,560],[7.3,300,200],[7.9,300,200],[8.6,400,222],[9.5,400,222],[10.2,560,600],
  [16,760,560],[16.9,520,76],[17.5,520,76],[18.7,500,352],[19.4,500,352],[20.2,620,600],
  [22,700,560],[23.3,330,146],[24.4,330,146],[25,600,600],
  [31.8,600,560],[32.9,518,88],[35.3,518,88],[36.2,640,600]]
const presses=[7.5,8.9,17.1,19,23.9,33.2,34.9]
const visits=[[6.2,10.2],[16,20.2],[22,25],[31.8,36.2]]
// The cat: from, to, x from, x to, what it does. x is its left edge and y its height above ground.
const moves=[[0,2.7,-230,560,'walk'],[2.7,4.9,560,560,'sit'],[4.9,5.8,560,715,'walk'],[5.8,9.8,715,715,'sit'],[9.8,10.6,715,715,'jump'],[10.6,20.9,715,715,'sit'],
  [20.9,29.2,715,715,'sit'],[29.2,30.1,715,730,'walk'],[30.1,32,730,730,'climb'],[32,36.3,730,730,'hang'],[36.3,37,730,730,'slide'],[37,37.5,730,730,'land'],[37.5,39.4,730,730,'sit'],
  [39.4,40.2,730,652,'back'],[40.2,42.3,652,652,'eat'],[42.3,43.2,652,700,'walk'],[43.2,46,700,700,'sit']]
const high=170

function drawCat(t){
  const [from,to,a,b,act]=moves.find(m=>t<m[1])||moves.at(-1),p=part(t,from,to)
  const beat=(t*6|0)%2+1
  let x=mix(a,b,p),y=0,pose='sit'
  if(act==='walk'||act==='back') pose='walk'+beat
  if(act==='sit'&&t%2.6<.16) pose='blink'
  if(act==='jump') y=Math.abs(Math.sin(p*Math.PI*2))*34
  if(act==='climb'){y=mix(20,high,p);pose='rope'+((t*4|0)%2+1)}
  if(act==='hang'){y=high;pose=t%2.4<.16?'ropeblink':'ropeaway'}
  if(act==='slide'){y=mix(high,0,p*p);pose='ropeslide'+beat}
  if(act==='land') pose='land'
  if(act==='eat') pose='eat'+((t*4|0)%2+1)
  const size=200
  cat.style.cssText=`position:absolute;left:${x}px;top:${480-size*.7-y+1}px;width:${size}px;height:${size*.7}px;${act==='back'||act==='eat'?'transform:scaleX(-1);':''}`
  body.dataset.pose=pose
}
function drawMouse(t){
  const on=visits.some(([a,b])=>t>=a&&t<b)
  pointer.style.display=on?'':'none'
  ring.style.display='none'
  if(!on) return
  const i=path.findIndex((m,i)=>t>=m[0]&&t<path[i+1]?.[0]),[a,x1,y1]=path[i],[b,x2,y2]=path[i+1],p=smooth(part(t,a,b))
  const x=mix(x1,x2,p),y=mix(y1,y2,p),press=presses.find(s=>t>=s&&t<s+.4)
  pointer.style.transform=`translate(${x-10}px,${y-4}px) scale(${press&&t<press+.14?.84:1})`
  if(press===undefined) return
  const q=(t-press)/.4
  ring.style.display=''
  ring.style.opacity=1-q
  ring.style.transform=`translate(${x-35}px,${y-35}px) scale(${mix(.3,1.25,q)})`
}
const set=(el,html)=>{if(el.innerHTML!==html) el.innerHTML=html}
// Lets a thing fly in a curve and land on the ground.
function fly(el,t,from,to,[x1,y1],[x2,y2],until){
  const p=smooth(part(t,from,to)),on=t>=from&&t<until
  el.style.display=on?'':'none'
  if(!on) return
  el.style.opacity=1-part(t,until-.3,until)
  el.style.transform=`translate(${mix(x1,x2,p)}px,${mix(y1,y2,p)-Math.sin(p*Math.PI)*70}px) rotate(${mix(-14,0,p)}deg) scale(${mix(.5,1,p)})`
}
function frame(t){
  title.forEach((el,i)=>show(el,t,[.7,1.2,2][i],4.9,'rise'))
  show(player,t,5,12.9,'drop')
  player.querySelector('.sun').setAttribute('cy',mix(40,20,part(t,5,13)))
  player.querySelector('u').style.width=mix(12,58,part(t,5,13))+'%'
  show(menu,t,7.6,9.3)
  menu.classList.toggle('on',t>=8.5)
  fly(file,t,9.1,9.8,[330,200],[590,396],12.9)
  kinds.forEach((el,i)=>fly(el,t,11.3+i*.25,11.9+i*.25,[330,200],[470-i*120,396],12.9))

  tabs.forEach((el,i)=>show(el,t,13+i*.16,15.5))
  show(panel,t,15.4,20.9,'rise')
  const all=t>=17.9,done=t>=19.1
  panel.querySelectorAll('.end').forEach((el,i)=>set(el,done&&t>=19.1+i*.25||!i&&t>=17.2&&!all?`<span class="round ok">${icon('ok')}</span>`:
    all?`<span class="tick">${icon('ok',26)}</span>`:`<span class="round">${icon('save')}</span>`))
  panel.querySelector('.foot').style.display=all?'flex':'none'

  show(quality,t,21.2,25,'rise')
  const chosen=t<22.3?2:t<22.9?1:0
  quality.querySelectorAll('.size').forEach((el,i)=>el.classList.toggle('on',i===chosen))
  const near=smooth(part(t,26,26.7))
  show(seen,t,25.1,26.8);show(heard,t,25.3,26.8);show(joined,t,26.7,28.9)
  seen.style.left=mix(90,200,near)+'px';heard.style.left=mix(390,280,near)+'px';joined.style.left='230px'
  joined.style.fontSize='52px';joined.style.top='134px'

  show(center,t,29.2,38,'rise')
  const first=t<33.3?mix(20,62,part(t,29.5,33.3)):mix(62,100,part(t,35,37)),second=mix(8,74,part(t,29.5,38))
  const [one,two]=center.querySelectorAll('u'),ends=center.querySelectorAll('.end')
  one.style.width=first+'%';two.style.width=second+'%'
  const both=left=>`<span style="display:flex;gap:14px">${icon(left)}${icon('stop')}</span>`
  set(ends[0],first>=100?icon('ok'):both(t>=33.3&&t<35?'play':'pause'))
  set(ends[1],both('pause'))
  show(rope,t,29.4,37.7,'')
  rope.style.transform=`scaleY(${smooth(part(t,29.4,30))*(1-smooth(part(t,37.2,37.7)))})`

  show(head,t,38.1,42.4,'rise')
  chips.forEach((el,i)=>show(el,t,38.4+i*.17,42.4))
  show(note,t,39.7,42.4,'fade')
  ;[logo,name,motto,where].forEach((el,i)=>show(el,t,42.6+i*.25,99,i?'rise':'pop'))

  for(const {from,to,el} of says) show(el,t,from,to)
  drawCat(t)
  drawMouse(t)
  // The fish lies left of the cat, which turns around to reach it.
  show(fish,t,38.9,42.4,'drop')
  fish.style.left='556px';fish.style.top='420px'
  const eaten=t>=41.2
  fish.querySelector('.whole').style.display=eaten?'none':''
  fish.querySelector('.bones').style.display=eaten?'':'none'
  const love=part(t,41.3,42.4)
  heart.style.display=love>0&&love<1?'':'none'
  heart.style.opacity=1-love**3
  heart.style.left='708px';heart.style.top=mix(310,250,love)+'px'
}
window.ready=(async()=>{
  const source=await (await fetch('/src/content/pet.js')).text()
  fish.innerHTML=source.match(/const fish=`([\s\S]*?)`/)[1]
  fish.querySelector('.bones').style.stroke='#8d7566'
  heart.innerHTML=source.match(/const love='(.*?)'/)[1]
  await document.fonts.ready
  await document.querySelector('img').decode()
  frame(0)
  // Plays by itself unless a recorder draws the frames.
  if(location.hash==='#record') return
  const began=performance.now(),play=()=>{
    stage.style.transform=`scale(${Math.min(innerWidth/960,innerHeight/540)})`
    frame((performance.now()-began)/1000%LENGTH)
    requestAnimationFrame(play)
  }
  play()
})()
