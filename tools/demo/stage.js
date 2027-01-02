// What the scenes share: timing, things that appear, the cat and the mouse pointer.
// A scene defines frame(t), moves and high for the cat, and path, presses and visits for the mouse.
// Every scene comes in Chinese, and in English with ?en.
const say=(zh,en)=>location.search==='?en'?en:zh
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
const ring=add('',0,0,'ring'),pointer=add('<svg width="48" height="48" viewBox="0 0 24 24"><path d="M5 2v17l4.5-4 3 7 3-1.3-3-6.7H19z" fill="#fff" stroke="#3b2f2a" stroke-width="1.6" stroke-linejoin="round"/></svg>')
ring.style.zIndex=pointer.style.zIndex=5

const pet=document.querySelector('[data-pointsave=pet]')
const shadow=pet.shadowRoot,cat=add('')
pet.remove()
const inner=cat.attachShadow({mode:'open'})
inner.innerHTML='<style>'+shadow.querySelector('style').textContent+`#cat{position:static!important;width:100%!important;height:100%!important;transform:none!important;filter:none!important}#cat,#cat *{transition:none!important}</style><div id="cat">${shadow.querySelector('#cat').innerHTML}</div>`
const body=inner.querySelector('#cat')
function drawCat(t,size=200,floor=480){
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
  cat.style.cssText=`position:absolute;z-index:6;left:${x}px;top:${floor-size*.7-y+1}px;width:${size}px;height:${size*.7}px;${act==='back'||act==='eat'?'transform:scaleX(-1);':''}`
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
// Plays by itself unless a recorder draws the frames.
function play(length){
  if(location.hash==='#record') return
  const began=performance.now(),next=()=>{
    stage.style.transform=`scale(${Math.min(innerWidth/960,innerHeight/540)})`
    frame((performance.now()-began)/1000%length)
    requestAnimationFrame(next)
  }
  next()
}
