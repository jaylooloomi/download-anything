// A small cat that strolls along the bottom edge of the download center.
// Clicking it drops a piece of food. It rests while the tab is hidden, and sits still if the system
// asks for less motion.
(()=>{
  // Drawn facing right. The style sheet moves the parts for each pose.
  const leg=(x,name)=>`<path class="leg ${name}" d="M${x} 72v6"/>`
  const picture=`<svg viewBox="0 0 120 84"><path class="tail" d="M34 68C16 70 12 56 20 48"/>
    ${leg(44,'a')}${leg(54,'b')}${leg(68,'b')}${leg(78,'a')}<ellipse class="trunk" cx="60" cy="66" rx="27" ry="14"/>
    <g class="head"><path class="fur" d="M30 30V6q1-3 4-1l14 9q12-3 24 0l14-9q3-2 4 1v24q4 28-30 28T30 30z"/>
    <path class="pink" d="M35 20v-9l7 5zM85 20v-9l-7 5z"/><g class="face">
    <g class="open"><circle class="iris" cx="46" cy="35" r="7"/><circle class="iris" cx="74" cy="35" r="7"/><circle cx="47" cy="35" r="4.6"/><circle cx="75" cy="35" r="4.6"/><circle class="shine" cx="48.8" cy="33" r="1.7"/><circle class="shine" cx="76.8" cy="33" r="1.7"/></g>
    <path class="closed line" d="M40 35q6 5 12 0M68 35q6 5 12 0"/><path class="pink" d="M58 42h4l-2 2.4z"/>
    <path class="line" d="M55 47q2.5 2.5 5 0 2.5 2.5 5 0"/><ellipse class="cheek" cx="38" cy="45" rx="4" ry="2.3"/><ellipse class="cheek" cx="82" cy="45" rx="4" ry="2.3"/></g></g></svg>`
  const scale=3,width=60
  const cat=document.createElement('div'),toggle=document.querySelector('#pet')
  cat.id='cat'
  cat.setAttribute('aria-hidden','true')
  cat.innerHTML=picture
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  const random=(from,to)=>from+Math.random()*(to-from)
  // Pieces of food on the ground, the next one first.
  const food=[]
  let eating=0
  let x=random(.2,.7)*innerWidth,way=1,act='walk',left=60,step=0,pointer=null,timer=0
  function draw(pose){
    cat.dataset.pose=pose
    cat.style.transform=`translateX(${Math.round(x)}px)`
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
    document.body.append(el)
    return el
  }
  // Drops the food a few steps away, on the side with more room.
  function feed(){
    if(food.length>=5) return
    const room=document.querySelector('#page').clientWidth,middle=x+width/2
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
    if(act==='walk'&&Math.random()<.4) way=-way
  }
  function move(){
    step++
    const end=document.querySelector('#page').clientWidth-width
    x=Math.min(Math.max(x,0),end)
    if(food.length) return eat()
    // Someone is near: sit down and look.
    const near=pointer&&innerHeight-pointer.y<110&&Math.abs(pointer.x-x-width/2)<130
    if(still.matches||near){
      if(near&&Math.abs(pointer.x-x-width/2)>12) way=pointer.x>x+width/2?1:-1
      if(act==='sleep') next()
      return draw(!still.matches&&step%24===0?'blink':'sit')
    }
    if(--left<0) next()
    if(act!=='walk') return draw(act==='sit'&&step%24===0?'blink':act)
    x+=way*scale
    if(x<=0||x>=end){x=Math.min(Math.max(x,0),end);way=x<=0?1:-1}
    draw(step%4<2?'walk1':'walk2')
  }
  function run(){
    clearInterval(timer)
    const on=localStorage.pet!=='off'
    toggle.setAttribute('aria-pressed',on)
    if(!on){
      eating=0
      for(const {el} of food.splice(0)) el.remove()
      return cat.remove()
    }
    if(!cat.isConnected) document.body.append(cat)
    move()
    if(!document.hidden) timer=setInterval(move,130)
  }
  toggle.onclick=()=>{
    localStorage.pet=localStorage.pet==='off'?'on':'off'
    run()
  }
  cat.title=t('feedPet')
  cat.onclick=feed
  addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY}})
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null})
  document.addEventListener('visibilitychange',run)
  run()
})()
