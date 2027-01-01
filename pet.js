// A small cat that strolls along the bottom edge of the download center.
// It never takes clicks, rests while the tab is hidden, and sits still if the system asks for less motion.
(()=>{
  const body=[
    '............#...#.',
    '.#..........##.##.',
    '#...........#####.',
    '#...........#o#o#.',
    '.#..........####p.',
    '..##############..',
    '...############...',
    '...############...',
    '...############...',
    '...############...'
  ]
  const poses={
    walk1:[...body,'...##..#..##..#...','..#.....##.....#..'],
    walk2:[...body,'....###....###....','....#.#....#.#....'],
    sit:[
      '..........#...#...',
      '..........##.##...',
      '..........#####...',
      '..........#o#o#...',
      '..........####p...',
      '.........#####....',
      '........######....',
      '.......#######....',
      '.......#######....',
      '.#.....#######....',
      '#.....########....',
      '.#############....'
    ],
    sleep:[
      '','','','','',
      '...........#...#..',
      '...........##.##..',
      '....############..',
      '..##########-#-#..',
      '.##############p..',
      '#################.',
      '.###############..'
    ]
  }
  // The same cat sitting, but with its eyes closed.
  poses.blink=poses.sit.map(row=>row.replaceAll('o','-'))
  const colors={'#':'#17171a',o:'#ffd54f',p:'#f48fb1','-':'#6b6b72'}
  const scale=3,width=18*scale
  const canvas=document.createElement('canvas'),toggle=document.querySelector('#pet')
  canvas.id='cat'
  canvas.width=18
  canvas.height=12
  canvas.setAttribute('aria-hidden','true')
  const pen=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)')
  const random=(from,to)=>from+Math.random()*(to-from)
  let x=random(.2,.7)*innerWidth,way=1,act='walk',left=60,step=0,pointer=null,timer=0
  function draw(pose){
    pen.clearRect(0,0,18,12)
    poses[pose].forEach((row,y)=>[...row].forEach((dot,x)=>{
      if(!colors[dot]) return
      pen.fillStyle=colors[dot]
      pen.fillRect(x,y,1,1)
    }))
    canvas.dataset.pose=pose
    canvas.style.transform=`translateX(${Math.round(x)}px) scaleX(${way})`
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
    if(!on) return canvas.remove()
    if(!canvas.isConnected) document.body.append(canvas)
    move()
    if(!document.hidden) timer=setInterval(move,130)
  }
  toggle.onclick=()=>{
    localStorage.pet=localStorage.pet==='off'?'on':'off'
    run()
  }
  addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY}})
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null})
  document.addEventListener('visibilitychange',run)
  run()
})()
