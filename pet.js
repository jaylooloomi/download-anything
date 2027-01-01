// A small cat that strolls along the bottom edge of the download center and of web pages.
// Clicking it drops a piece of food. It rests while the tab is hidden, and sits still if the system
// asks for less motion.
(()=>{
  const center=location.protocol==='chrome-extension:'
  if(!center&&(window!==top||!(document instanceof HTMLDocument))) return
  const t=key=>chrome.i18n.getMessage(key)
  // Drawn facing right. The style sheet moves the parts for each pose.
  const leg=(x,name)=>`<path class="leg ${name}" d="M${x} 72v6"/>`
  // On the rope an arm or a leg bends outwards and its round paw holds on.
  const limb=(name,x,y,right)=>`<g class="limb ${name}"><path d="M${x} ${y}q${right?'18 9 -9 15':'-18 9 9 15'}"/><ellipse cx="${right?64:56}" cy="${y+15}" rx="8" ry="6.5"/></g>`
  const picture=`<svg viewBox="0 0 120 84"><path class="tail" d="M34 68C16 70 12 56 20 48"/>
    ${leg(44,'a')}${leg(54,'b')}${leg(68,'b')}${leg(78,'a')}<ellipse class="trunk" cx="60" cy="66" rx="27" ry="14"/>
    <g class="puff"><circle cx="18" cy="78" r="6"/><circle cx="8" cy="80" r="4"/><circle cx="102" cy="78" r="6"/><circle cx="112" cy="80" r="4"/></g>
    <g class="hang"><path class="whoosh" d="M36-6v-16M84-6v-16M26 6v-9M94 6v-9"/><path class="tail" d="M62 98C80 104 92 98 88 112q-2 7-9 4"/><ellipse class="trunk" cx="60" cy="81" rx="20" ry="25"/>
    <path class="cord" d="M60 54v50"/><path class="twist" d="M55 64l10-5M55 72l10-5M55 80l10-5M55 88l10-5M55 96l10-5M55 103l10-5"/>
    ${limb('up',47,59,0)}${limb('down',73,65,1)}${limb('down',48,91,0)}${limb('up',72,84,1)}</g>
    <g class="head"><path class="fur" d="M30 30V6q1-3 4-1l14 9q12-3 24 0l14-9q3-2 4 1v24q4 28-30 28T30 30z"/>
    <path class="pink" d="M35 20v-9l7 5zM85 20v-9l-7 5z"/><g class="face">
    <g class="open"><circle class="iris" cx="46" cy="35" r="7"/><circle class="iris" cx="74" cy="35" r="7"/><circle cx="47" cy="35" r="4.6"/><circle cx="75" cy="35" r="4.6"/><circle class="shine" cx="48.8" cy="33" r="1.7"/><circle class="shine" cx="76.8" cy="33" r="1.7"/></g>
    <path class="closed line" d="M40 35q6 5 12 0M68 35q6 5 12 0"/><path class="pink" d="M58 42h4l-2 2.4z"/>
    <path class="line" d="M55 47q2.5 2.5 5 0 2.5 2.5 5 0"/><path class="yay" d="M53 46q7 3 14 0-1 9-7 9t-7-9z"/><ellipse class="cheek" cx="38" cy="45" rx="4" ry="2.3"/><ellipse class="cheek" cx="82" cy="45" rx="4" ry="2.3"/></g></g></svg>`
  const scale=3,width=60
  // Styles of the page do not reach into the shadow tree, and the other way round.
  const host=document.createElement('div')
  host.dataset.pointsave='pet'
  host.setAttribute('aria-hidden','true')
  host.style.cssText='all:initial!important;position:fixed!important;left:0!important;bottom:0!important;width:0!important;height:0!important;color-scheme:light dark!important;z-index:'+(center?5:2147483646)+'!important'
  const ui=host.attachShadow({mode:'open'})
  ui.innerHTML=`<style>
    /* A light rim keeps the cat visible on dark pages. */
    #cat{position:fixed;left:0;bottom:0;z-index:4;width:60px;height:42px;cursor:pointer;transition:transform .13s linear;--fur:#1d1d22;--rim:${center?"light-dark(transparent,#c4c7cc)":"#c4c7cc"};filter:drop-shadow(1px 0 var(--rim)) drop-shadow(-1px 0 var(--rim)) drop-shadow(0 -1px var(--rim))}
    #cat svg{display:block;width:100%;height:100%;overflow:visible;fill:#17171a;stroke:none}
    #cat.left svg{transform:scaleX(-1)}
    #cat :is(.trunk,.fur){fill:var(--fur)}
    #cat :is(.tail,.leg,.line){fill:none;stroke:var(--fur);stroke-width:8;stroke-linecap:round}
    #cat .leg{stroke-width:10}
    #cat .line{stroke:#9aa0a6;stroke-width:2}
    #cat .pink{fill:#f48fb1}
    #cat .cheek{fill:#f48fb1;opacity:.6}
    #cat .iris{fill:#ffe082}
    #cat .shine{fill:#fff}
    #cat :is(.leg,.head,.trunk,.tail){transition:transform .13s linear}
    #cat .leg{transform-box:fill-box;transform-origin:50% 0}
    #cat .tail{transform-box:fill-box;transform-origin:100% 100%}
    #cat .closed,#cat:is([data-pose=blink],[data-pose=sleep],[data-pose^=eat]) .open{display:none}
    #cat:is([data-pose=blink],[data-pose=sleep],[data-pose^=eat]) .closed{display:inline}
    #cat[data-pose^=walk] .head{transform:translate(8px,0)}
    #cat[data-pose^=walk] .face{transform:translate(4px,0)}
    #cat[data-pose=walk2] .head{transform:translate(8px,2px)}
    #cat .hang,#cat[data-pose^=rope]>svg>:not(.hang,.head){display:none}
    #cat[data-pose^=rope] .hang{display:inline}
    #cat .limb{transition:transform .2s ease-in-out}
    #cat .limb path{fill:none;stroke:var(--fur);stroke-width:10;stroke-linecap:round}
    #cat .limb ellipse{fill:var(--fur);stroke:#6b6b75;stroke-width:1.4}
    #cat .cord{fill:none;stroke:#c89b6c;stroke-width:10}
    #cat .twist{fill:none;stroke:#a47449;stroke-width:3}
    #cat[data-pose=rope1] .up,#cat[data-pose=rope2] .down{transform:translate(0,-5px)}
    #cat[data-pose=rope2] .up,#cat[data-pose=rope1] .down{transform:translate(0,4px)}
    #cat[data-pose=rope1] .head{transform:translate(-2px,1px)}
    #cat[data-pose=rope2] .head{transform:translate(2px,-1px)}
    #cat:is([data-pose=rope1],[data-pose=rope2]) .face{transform:translate(0,-4px)}
    #cat[data-pose=ropeaway] .face{transform:translate(-3px,1px)}
    /* Sliding down: holding tight, tail up, mouth open. Then a soft landing. */
    #cat :is(.yay,.whoosh,.puff),#cat[data-pose=land]>svg>.hang{display:none}
    #cat .yay{fill:#f06292}
    #cat .whoosh{fill:none;stroke:#9aa0a6;stroke-width:3;stroke-linecap:round}
    #cat .puff{fill:#b0b5bb;opacity:.8}
    #cat[data-pose^=ropeslide] :is(.yay,.whoosh),#cat[data-pose=land] .puff{display:inline}
    #cat[data-pose^=ropeslide] .hang .tail{transform-origin:0 0;transform:scaleY(-1)}
    #cat[data-pose^=ropeslide] .up{transform:translate(0,3px)}
    #cat[data-pose^=ropeslide] .down{transform:translate(0,-3px)}
    #cat[data-pose=ropeslide1] svg{rotate:-5deg}
    #cat[data-pose=ropeslide2] svg{rotate:5deg}
    #cat[data-pose=land] .head{transform:translate(0,15px)}
    #cat[data-pose=land] .trunk{transform:translate(0,4px)}
    #cat[data-pose=ropeblink] .open{display:none}
    #cat[data-pose=ropeblink] .closed{display:inline}
    /* A rope comes down at the side, with a knot at its end. */
    .rope{position:fixed;top:0;bottom:12px;width:5px;border-radius:3px;pointer-events:none;background:repeating-linear-gradient(-35deg,#c89b6c 0 4px,#a47449 4px 6px);box-shadow:0 0 1px #0008;transform-origin:50% 0;transition:transform .45s ease-in;animation:unroll .45s ease-out}
    .rope:after{content:'';position:absolute;bottom:-3px;left:-3px;width:11px;height:9px;border-radius:5px;background:#a47449;box-shadow:0 0 1px #0008}
    .rope.gone{transform:scaleY(0)}
    @keyframes unroll{from{transform:scaleY(0)}}
    #cat:is([data-pose=walk1],[data-pose=walk2]) .tail{transform:rotate(8deg)}
    #cat[data-pose=walk2] .tail{transform:rotate(-4deg)}
    #cat[data-pose=walk1] .a,#cat[data-pose=walk2] .b{transform:rotate(24deg)}
    #cat[data-pose=walk1] .b,#cat[data-pose=walk2] .a{transform:rotate(-24deg)}
    #cat:is([data-pose=sit],[data-pose=blink]) .head{transform:translate(0,6px)}
    #cat:is([data-pose=sit],[data-pose=blink]) .trunk{transform:translate(0,3px)}
    #cat[data-pose=sleep] .head{transform:translate(6px,25px)}
    #cat[data-pose=sleep] .trunk{transform:translate(-6px,4px)}
    #cat[data-pose=eat1] .head{transform:translate(22px,20px)}
    #cat[data-pose=eat2] .head{transform:translate(22px,24px)}
    /* The food lies in front of the cat. Neither food nor hearts take clicks. */
    .food,.heart{position:fixed;z-index:5;pointer-events:none}
    .food{bottom:1px;width:26px;height:15px;filter:drop-shadow(0 0 .6px #0009)}
    .heart{bottom:46px;width:16px;height:15px}
    .food svg,.heart svg{display:block;fill:none;stroke:none;width:100%;height:100%}
    .food:not(.eaten) .bones,.eaten .whole{display:none}
    .food{animation:drop .35s ease-in}
    .heart{animation:rise 1.2s ease-out forwards}
    @keyframes drop{from{transform:translateY(-90px)}}
    @keyframes rise{to{transform:translateY(-22px);opacity:0}}
    @media(prefers-reduced-motion:reduce){.food,.heart{animation:none}#cat,#cat *{transition:none!important}}
    @media print{:host{display:none!important}}
  </style><div id="cat">${picture}</div>`
  const cat=ui.querySelector('#cat')
  const space=()=>(center?document.querySelector('#page'):document.documentElement).clientWidth||innerWidth
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  const random=(from,to)=>from+Math.random()*(to-from)
  // Pieces of food on the ground, the next one first.
  const food=[]
  let eating=0
  // While on the rope: what it does there, how high it wants to go, and the rope itself.
  let climb=null,y=0,side=1
  let x=random(.2,.7)*innerWidth,way=1,act='walk',left=60,step=0,pointer=null,timer=0
  function draw(pose){
    cat.dataset.pose=pose
    cat.style.transform=`translate(${Math.round(x)}px,${-Math.round(y)}px)`
    cat.classList.toggle('left',way<0)
  }
  // A little fish, of which only the bones are left in the end.
  const fish=`<svg viewBox="0 0 48 28"><g class="whole"><path fill="#ff8a65" d="M12 14 3 5.5q-2-1.5-2 1v15q0 2.5 2 1z"/><path fill="#ffab91" d="M8 14Q17 2 30 3.5 44 5 46.5 14 44 23 30 24.5 17 26 8 14z"/>
    <path fill="#ffe0d6" d="M13 18.5Q28 23 45.5 17 42 23.5 30 24.5 20 25.3 13 18.5z"/><path fill="none" stroke="#ff8a65" stroke-width="2" stroke-linecap="round" d="M31 8q-4 6 0 11M24 9q-3.5 5 0 9M18 11q-2 3 0 6"/>
    <circle cx="38.5" cy="11.5" r="2.6" fill="#2b2b30"/><circle cx="39.4" cy="10.6" r=".9" fill="#fff"/><circle cx="36" cy="16.5" r="1.8" fill="#f48fb1"/></g>
    <g class="bones" fill="none" stroke="#e8eaed" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14h22M16 9v10M22 8v12M28 9v10M9 14 3 8v12z"/><path fill="#e8eaed" d="M33 8q9-1 12 6-3 7-12 6z"/><circle cx="38.5" cy="12.5" r="1.3" fill="#2b2b30" stroke="none"/></g></svg>`
  const love='<svg viewBox="0 0 20 18"><path fill="#f48fb1" d="M10 17C-6 7 4-3 10 4c6-7 16 3 0 13z"/></svg>'
  function put(name,picture,left){
    const el=document.createElement('div')
    el.className=name
    el.innerHTML=picture
    el.style.left=Math.round(left)+'px'
    ui.append(el)
    return el
  }
  // Drops the food a few steps away, on the side with more room.
  function feed(){
    if(food.length>=5) return
    const room=space(),middle=x+width/2
    const side=middle<room/2?1:-1
    const at=still.matches?middle+way*26:Math.min(Math.max(middle+side*random(80,200),12),room-12)
    food.push({at,el:put('food',fish,at-13)})
  }
  function eat(){
    const {at,el}=food[0]
    if(!eating){
      way=at>x+width/2?1:-1
      const goal=still.matches?x:at-(way>0?56:4),distance=goal-x
      if(Math.abs(distance)>1){
        x+=Math.sign(distance)*Math.min(Math.abs(distance),scale*2)
        return draw(step%2?'walk1':'walk2')
      }
      eating=16
    }
    draw(eating%4<2?'eat1':'eat2')
    el.classList.toggle('eaten',eating<8)
    if(--eating) return
    el.remove()
    food.shift()
    const heart=put('heart',love,x+width/2-8)
    setTimeout(()=>heart.remove(),1200)
    act='sit'
    left=12
  }
  function next(){
    const pick=Math.random()
    act=act!=='walk'||pick<.45?'walk':pick<.85?'sit':'sleep'
    left=Math.round(act==='walk'?random(40,140):act==='sit'?random(20,50):random(60,120))
    if(act!=='walk') return
    // Every now and then it trots to the nearer side to climb.
    if(!still.matches&&innerHeight>240&&Math.random()<.4){
      act='trot'
      side=x+width/2<space()/2?-1:1
    }else if(Math.random()<.4) way=-way
  }
  // In the download center the left rope hangs beside the menu and not over its icons.
  const leftSide=()=>center&&innerWidth>860?Math.round(document.querySelector('aside').getBoundingClientRect().right-10):0
  function grab(){
    const rope=document.createElement('div')
    rope.className='rope'
    ui.prepend(rope)
    climb={rope,act:'wait',left:5,goal:random(.45,.85)*(innerHeight-70)}
  }
  function release(){
    if(!climb) return
    const {rope}=climb
    rope.classList.add('gone')
    setTimeout(()=>rope.remove(),500)
    climb=null
    y=0
    cat.style.pointerEvents=''
  }
  function onRope(end){
    x=way<0?leftSide():end
    climb.rope.style.left=Math.round(x+width/2-2.5)+'px'
    // What lies under the climbing cat stays clickable.
    const under=pointer&&Math.abs(pointer.x-x-width/2)<50&&Math.abs(innerHeight-pointer.y-y-20)<60
    if(under){
      cat.style.pointerEvents='none'
      const hit=document.elementFromPoint(pointer.x,pointer.y)
      cat.style.pointerEvents=hit?.closest('a,button,input,select,textarea,video,audio,[role=button]')?'none':''
    }
    if((food.length||still.matches)&&climb.act!=='land') climb.act='down'
    if(climb.act==='wait'){
      if(--climb.left<0) climb.act='up'
      return draw('sit')
    }
    if(climb.act==='up'){
      // The body hangs lower than it stands, so it starts with a hop.
      y=Math.min(Math.max(y+4,22),climb.goal,innerHeight-60)
      if(y>=Math.min(climb.goal,innerHeight-60)){climb.act='rest';climb.left=Math.round(random(40,110))}
      return draw(step%6<3?'rope1':'rope2')
    }
    if(climb.act==='rest'){
      if(--climb.left<0) climb.act='down'
      return draw(step%24===0?'ropeblink':step%60<22?'ropeaway':'ropehold')
    }
    // It gets faster on its way down.
    if(climb.act==='down'&&!still.matches){
      climb.speed=Math.min((climb.speed||2)+2.5,30)
      y-=climb.speed
      if(y>20) return draw(step%4<2?'ropeslide1':'ropeslide2')
      climb.act='land'
      climb.left=4
    }
    y=0
    if(climb.act==='land'&&!still.matches&&climb.left-->0) return draw('land')
    release()
    way=-way
    act='walk'
    left=Math.round(random(40,140))
    draw('sit')
  }
  function move(){
    // After an update of the extension, its older copy in open pages stops here.
    if(!chrome.runtime?.id) return leave()
    // Keep out of screenshots and recordings.
    const busy=!!(globalThis.psClose||globalThis.psRecording)
    host.style.setProperty('display',busy?'none':'block','important')
    if(busy) return
    step++
    const end=space()-width
    x=Math.min(Math.max(x,0),end)
    if(climb) return onRope(end)
    if(food.length) return eat()
    // Someone is near: sit down and look.
    const near=pointer&&innerHeight-pointer.y<110&&Math.abs(pointer.x-x-width/2)<130
    if(still.matches||near){
      if(near&&Math.abs(pointer.x-x-width/2)>12) way=pointer.x>x+width/2?1:-1
      if(act==='sleep') next()
      return draw(!still.matches&&step%24===0?'blink':'sit')
    }
    if(--left<0) next()
    if(act==='trot'){
      const goal=side<0?leftSide():end,distance=goal-x
      way=Math.sign(distance)||side
      x+=way*Math.min(Math.abs(distance),scale*2)
      if(x===goal){way=side;grab();return draw('sit')}
      return draw(step%2?'walk1':'walk2')
    }
    if(act!=='walk') return draw(act==='sit'&&step%24===0?'blink':act)
    x+=way*scale
    if(x<=0||x>=end){x=Math.min(Math.max(x,0),end);way=x<=0?1:-1}
    draw(step%4<2?'walk1':'walk2')
  }
  let settings={}
  const shown=()=>settings.pet!=='off'&&(center||settings.petPages!=='off')
  function leave(){
    clearInterval(timer)
    eating=0
    climb?.rope.remove()
    climb=null
    y=0
    for(const {el} of food.splice(0)) el.remove()
    host.remove()
  }
  function run(){
    clearInterval(timer)
    if(center){
      const button=id=>document.getElementById(id)
      button('pet').setAttribute('aria-pressed',settings.pet!=='off')
      button('petPages').setAttribute('aria-pressed',settings.petPages!=='off')
      button('petPages').disabled=settings.pet==='off'
    }
    if(!shown()) return leave()
    if(document.hidden) return
    if(!host.isConnected) (center?document.body:document.documentElement).append(host)
    move()
    timer=setInterval(move,130)
  }
  // The cat goes on where it was in the last tab.
  async function load(){
    if(center&&localStorage.pet){
      await chrome.storage.local.set({pet:localStorage.pet})
      localStorage.removeItem('pet')
    }
    settings=await chrome.storage.local.get(['pet','petPages','petAt'])
    if(settings.petAt) ({way}=settings.petAt),x=settings.petAt.x*Math.max(0,space()-width)
    run()
  }
  function tab(){
    if(!chrome.runtime?.id) return leave()
    if(!document.hidden) return load()
    clearInterval(timer)
    if(shown()) chrome.storage.local.set({petAt:{x:x/Math.max(1,space()-width),way}})
  }
  if(center) for(const id of ['pet','petPages'])
    document.getElementById(id).onclick=()=>chrome.storage.local.set({[id]:settings[id]==='off'?'on':'off'})
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local'||!changes.pet&&!changes.petPages) return
    for(const id of ['pet','petPages']) if(changes[id]) settings[id]=changes[id].newValue
    run()
  })
  cat.title=t('feedPet')
  cat.onclick=event=>{event.stopPropagation();feed()}
  addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY}})
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null})
  document.addEventListener('visibilitychange',tab)
  if(!document.hidden) load()
})()
