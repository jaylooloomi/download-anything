// 24 seconds: save all images of a page, save the videos of all tabs, find everything on the file wall.
// batch.html shows it in Chinese, batch.html?en in English. The pictures are stills of NASA videos.
const LENGTH=24
const say=(zh,en)=>location.search==='?en'?en:zh
const photo=name=>`background-image:url(photos/${name}.jpg)`
// name, title, width:height on the wall
const images=[['launchpad',say('發射台','Launch pad'),1.35],['nebula',say('星雲','Nebula'),.72],['earth',say('地球','Earth'),1.35],['eclipse',say('日食','Eclipse'),.72],
  ['dusk',say('返航','Homecoming'),1.35],['earthrise',say('地出','Earthrise'),.72],['sea',say('入海','Into the sea'),1.35],['plane',say('飛越雲端','Above the clouds'),.72]]
const videos=[['launch',say('火箭升空','Rocket launch'),1.35,'1:40','86 MB'],['orbit',say('繞行軌道','In orbit'),1.35,'0:52','41 MB'],
  ['moon',say('滿月升起','Moonrise'),.72,'0:29','12 MB'],['parachutes',say('降落傘','Parachutes'),1.35,'0:36','28 MB']]
// The wall lists the newest first and mixes them like a real one.
const wall=[videos[3],images[7],images[6],videos[2],images[4],images[1],videos[1],images[3],images[2],images[5],videos[0],images[0]]
const isVideo=item=>videos.includes(item)

add('',0,0,'ground').style.cssText='left:0;top:480px'
const title=[add(`<h1 style="font-size:${say(78,70)}px">${say('一次下載，','Save it all.')}</h1>`,60,90),add(`<h1 style="font-size:${say(78,70)}px;color:#c8401f">${say('一面牆看完。','See it all.')}</h1>`,60,190)]
const browser=(tabs,x,y,w,h,inside)=>{
  const el=add(`<div class="strip"><i></i><i></i><i></i>${tabs.map(([name,now])=>`<span class="${now?'now':''}">${name}</span>`).join('')}</div><div class="view" style="height:${h-50}px">${inside}</div>`,x,y,'card browser')
  el.style.width=w+'px';el.style.height=h+'px'
  return el
}
// 1 All images of a page. Positions are relative to the view, which starts at (35, 69) on the stage.
const spot=i=>({x:20+i%4*166,y:62+Math.floor(i/4)*158,w:156,h:148})
const album=browser([[say('太空相簿','Space album'),1]],30,24,700,440,`<div class="site"><h4>${say("太空相簿","Space")}</h4>${images.map(([name],i)=>{
  const {x,y,w,h}=spot(i)
  return `<div class="shot" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${photo(name)}"></div>`}).join('')}</div>
  <div class="ui pick" style="top:12px;left:${say(178,168)}px"><span>${say('點選或拖曳框選','Click or drag to select')}</span><button>${say('媒體','Media')} 0</button><button class="all">${say('批次存圖','Save images')}</button><button>${say('錄影','Record')}</button></div>
  <div class="ui ask" style="top:100px;left:210px"><b>${say('本頁圖片 · 8 張','Images on this page · 8')}</b><button class="go">${say('全部下載','Download all')}</button><button>${say('取消','Cancel')}</button></div>
  <div class="ui pick sent" style="top:12px;left:260px"><span></span></div>`)
// 2 The videos of all tabs.
const row=([name,label,,length],end,below)=>`<div class="item"><div class="shot" style="${photo(name)}"></div><div><b>${label}</b>${below||`<small>${length}</small>`}</div>${end}</div>`
const tabs=browser([...videos.map(([,label],i)=>[label,i===0])],30,24,700,440,`<div class="site"><div class="shot big" style="inset:0;border-radius:0;${photo('launch')}"></div></div>
  <div class="ui popup" style="top:10px;left:292px;width:382px;padding-top:6px">${videos.map(item=>row(item,`<span class="box">${icon('ok',18)}</span>`)).join('')}
  <div class="foot"><span class="box">${icon('ok',18)}</span><span style="margin-right:auto">${say('全選','Select all')}</span><button class="solid">${say('下載 4 個','Download 4')}</button></div></div>
  <div class="ui jobs" style="top:10px;left:120px;width:450px;padding:6px 0 10px"><b style="display:block;padding:12px 16px 10px;font-size:20px"></b>${videos.map(item=>row(item,'<span class="end"></span>','<span class="line"><u></u></span>')).join('')}</div>`)
// 3 The file wall. Its view starts at (35, 79).
const center=browser([[say('下載中心','Download center'),1]],30,34,900,350,`<div class="center"><div class="head"><b style="font-weight:400">${say('下載中心','Download center')}</b><div class="search">${say('搜尋檔案','Search files')}</div><div class="views"><span>${say('清單','List')}</span><span>${say('檔案','Files')}</span></div></div>
  <div class="rail">${[say('全部','All'),say('影片','Videos'),say('圖片','Images')].map(name=>`<div>${name}</div>`).join('')}</div>
  <div class="list" style="position:absolute;left:134px;right:16px;top:62px">${wall.slice(0,3).map(item=>row(item,icon('ok',22),`<small>${isVideo(item)?'MP4 · '+item[4]:'JPG · 2.4 MB'}</small>`)).join('')}</div>
  ${wall.map(item=>`<div class="shot tile" style="${photo(item[0])}">${isVideo(item)?`<span class="play">${icon('play',17)}</span>`:''}<p>${item[1]}${isVideo(item)?'.mp4':'.jpg'}</p></div>`).join('')}</div>`)
const logo=add('<img src="/icons/128.png" width="104" style="display:block">',66,80),name=add('<h1 style="font-size:80px">PointSave</h1>',190,78),
  motto=add(`<h3 style="font-size:38px">${say('看得到，就能下載。','If you can see it, you can save it.')}</h3>`,66,214),
  where=add('<span style="font-size:25px">github.com/jaylooloomi/download-anything</span>',66,284),credit=add(`<span class="credit">${say('示範畫面：NASA','Demo pictures: NASA')}</span>`,66,336)

const says=[[2.9,4.6,say('這頁的圖<br><b>全都要！</b>','I want<br><b>them all!</b>'),748,150],[8.6,10.6,say('分頁裡的<br>影片<b>也要</b>','And the<br><b>videos</b>'),748,150]]
  .map(([from,to,words,x,y])=>({from,to,el:add(words,x,y,'bubble low')}))
const counter=add('',748,190,'bubble low')
const answers=[[15.6,17.1,say('<b>12 個檔案</b>，一眼看完','<b>12 files</b> at a glance')],[17.1,18.7,say('<b>4 支影片</b>','<b>4 videos</b>')],[18.7,20.4,say('<b>8 張圖片</b>','<b>8 images</b>')]]
  .map(([from,to,words])=>({from,to,el:add(words,60,446,'bubble side')}))
const flying=[...images,...videos].map(([name])=>{
  const el=add('',0,0,'shot fly')
  el.style.cssText+=photo(name)
  return el
})
// The mouse: images button, all, select all, download, files view, filters, a tile.
const allX=say(477,556)
const path=[[2.7,760,520],[3.6,allX,104],[4.1,allX,104],[4.9,330,232],[5.3,330,232],[6.2,620,620],
  [8.9,760,540],[9.7,353,394],[10.3,353,394],[10.9,645,394],[11.3,645,394],[12.2,700,620],
  [14,600,600],[14.7,868,106],[15.2,868,106],[16.7,90,208],[17.3,90,208],[18.4,90,254],[19,90,254],[19.6,90,160],[20.1,90,160],[20.7,250,182],[21.4,250,182]]
const presses=[3.8,5,9.9,11,14.9,16.9,18.6,19.9]
const visits=[[2.7,6.2],[8.9,12.2],[14,21.3]]
const moves=[[0,1.35,-230,735,'walk'],[1.5,5.5,745,745,'sit'],[5.5,7.6,745,745,'jump'],[7.6,11.9,745,745,'sit'],[11.9,13.4,745,745,'jump'],[13.4,13.9,745,745,'sit'],
  [13.9,14.3,745,790,'walk'],[14.3,21.3,790,790,'sit'],[21.3,21.8,790,715,'back'],[21.8,24,715,715,'sit']]
const high=0
const sentAt=i=>i<8?5.4+i*.2:12+(i-8)*.28
// Rows of equal height that fill the width, like the real wall. Filtering moves the tiles that stay.
function layout(list,width=740,height=108){
  const places=new Map(),gap=6
  for(let from=0,y=0;from<list.length;y+=height+gap){
    let to=from,sum=0
    while(to<list.length&&(sum+list[to][2])*height+(to-from)*gap<=width+40) sum+=list[to++][2]
    const space=width-(to-from-1)*gap,grow=Math.min(space/(sum*height),1.12)
    let x=0
    for(const item of list.slice(from,to)){
      const w=item[2]*height*grow
      places.set(item,{x:134+x,y:62+y,w,h:height})
      x+=w+gap
    }
    from=to
  }
  return places
}
const views=[[14.9,wall],[16.9,wall.filter(isVideo)],[18.6,wall.filter(item=>!isVideo(item))],[19.9,wall]].map(([at,list])=>({at,places:layout(list)}))
const hot=(el,on)=>el.classList.toggle('hot',on)
function frame(t){
  title.forEach((el,i)=>show(el,t,[.3,.72][i],2.5,'rise'))

  show(album,t,2.4,8.3,'drop')
  const $=(root,selector)=>root.querySelector(selector)
  $(album,'.pick').style.visibility=t>=2.9&&t<5.1?'':'hidden'
  $(album,'.ask').style.visibility=t>=3.9&&t<5.1?'':'hidden'
  $(album,'.sent').style.visibility=t>=5.1?'':'hidden'
  hot($(album,'.all'),t>=3.5&&t<5.1);hot($(album,'.go'),t>=4.7)
  const sent=images.filter((_,i)=>t>=sentAt(i)).length
  set($(album,'.sent span'),say(`已送出 ${sent} / 8`,`Sent ${sent} of 8`))

  show(tabs,t,8.3,13.9,'rise')
  const list=t<11.2
  const popup=$(tabs,'.popup'),jobs=$(tabs,'.jobs')
  popup.style.display=list&&t>=8.9?'':'none';jobs.style.display=list?'none':''
  popup.querySelectorAll('.item').forEach(el=>el.classList.toggle('on',t>=9.9))
  popup.querySelectorAll('.box').forEach(el=>el.classList.toggle('on',t>=9.9))
  hot($(popup,'.solid'),t>=10.8);$(popup,'.solid').style.opacity=t>=9.9?1:.45
  const done=videos.filter((_,i)=>t>=sentAt(i+8)).length
  set($(jobs,'b'),say(`批次下載 · 已完成 ${done} / 4`,`Batch download · ${done} of 4`))
  jobs.querySelectorAll('u').forEach((el,i)=>{el.style.width=part(t,11.2,sentAt(i+8))*100+'%'})
  jobs.querySelectorAll('.end').forEach((el,i)=>set(el,t>=sentAt(i+8)?`<span style="color:#1a73e8">${icon('ok',26)}</span>`:''))

  // What was saved flies to the cat.
  flying.forEach((el,i)=>{
    const from=sentAt(i),p=part(t,from,from+.65),on=p>0&&p<1
    el.style.display=on?'':'none'
    if(!on) return
    const s=i<8?spot(i):{x:136,y:74+(i-8)*72,w:120,h:72}
    const q=smooth(p),x=mix(35+s.x+s.w/2,845,q),y=mix(68+s.y+s.h/2,410,q)-Math.sin(q*Math.PI)*90,size=mix(1,.16,q)
    el.style.width=s.w+'px';el.style.height=s.h+'px'
    el.style.transform=`translate(${x-s.w/2}px,${y-s.h/2}px) scale(${size}) rotate(${q*16}deg)`
  })
  const got=[...flying].filter((_,i)=>t>=sentAt(i)+.6).length
  const counting=t>=6&&t<8.3||t>=12.6&&t<13.9
  counter.style.display=counting?'':'none'
  if(t<9) set(counter,say(`圖片 <b>${got}</b> 張`,`<b>${got}</b> images`))
  else set(counter,say(`影片 <b>${got-8}</b> 支`,`<b>${got-8}</b> videos`))

  show(center,t,13.9,21.5,'rise')
  const onWall=t>=14.9,chosen=t<16.9?0:t<18.6?1:t<19.9?2:0
  center.querySelectorAll('.views span').forEach((el,i)=>el.classList.toggle('on',onWall===!!i))
  center.querySelectorAll('.rail div').forEach((el,i)=>el.classList.toggle('on',i===chosen))
  $(center,'.list').style.display=onWall?'none':''
  const now=views.findLastIndex(v=>t>=v.at)
  center.querySelectorAll('.tile').forEach((el,i)=>{
    const item=wall[i],to=views[now]?.places.get(item)
    el.style.display=to?'':'none'
    if(!to) return
    const before=views[now-1]?.places.get(item),start=views[now].at
    const p=before?smooth(part(t,start,start+.4)):bounce(part(t,start+i*(now?0:.05),start+.35+i*(now?0:.05)))
    const from=before||to,at=key=>mix(from[key],to[key],before?p:1)
    Object.assign(el.style,{left:at('x')+'px',top:at('y')+'px',width:at('w')+'px',height:at('h')+'px',opacity:before?1:clamp(p*2),transform:before?'':`scale(${mix(.7,1,p)})`})
    // As on the real wall, the name shows under the mouse.
    $(el,'p').style.opacity=i===0&&t>=20.5?1:0
  })
  for(const {from,to,el} of answers) show(el,t,from,to)

  ;[logo,name,motto,where,credit].forEach((el,i)=>show(el,t,21.5+i*.18,99,i?'rise':'pop'))
  for(const {from,to,el} of says) show(el,t,from,to)
  drawCat(t,t>=14.1&&t<21.4?140:200)
  drawMouse(t)
}
window.ready=(async()=>{
  document.documentElement.lang=say('zh-Hant','en')
  await document.fonts.ready
  await Promise.all([...images,...videos].map(([name])=>Object.assign(new Image,{src:`photos/${name}.jpg`}).decode()).concat(document.querySelector('img').decode()))
  frame(0)
  play(LENGTH)
})()
