// Losslessly turns separate fragmented MP4 tracks into one regular MP4 with a
// leading index. Media bytes are referenced as file slices, never loaded whole.
async function remuxMp4(video,audio){
  const bad=()=>{throw Error('影音格式無法合併，請改選其他畫質。')}
  const name=(view,at)=>String.fromCharCode(...new Uint8Array(view.buffer,view.byteOffset+at,4))
  function* boxes(view,start=0,end=view.byteLength){
    while(start+8<=end){
      let size=view.getUint32(start),head=8
      if(size===1){size=Number(view.getBigUint64(start+8));head=16}
      if(size<head||start+size>end) bad()
      yield {type:name(view,start+4),start,body:start+head,end:start+size}
      start+=size
    }
  }
  const find=(view,path,box={body:0,end:view.byteLength})=>{
    for(const type of path) if(!(box=boxes(view,box.body,box.end).find(b=>b.type===type))) return
    return box
  }
  const raw=(view,box)=>new Uint8Array(view.buffer,view.byteOffset+box.start,box.end-box.start)
  const load=async(file,start,end)=>new DataView(await file.slice(start,end).arrayBuffer())

  async function parse(file){
    let moov,defaults,position=0
    const track={file,chunks:[],sizes:[],durations:[],offsets:[],sync:[]}
    while(position<file.size){
      // A window large enough for nearly every index box saves a second read.
      let view=await load(file,position,position+65536)
      if(view.byteLength<8) bad()
      let size=view.getUint32(0)
      if(size===1) size=Number(view.getBigUint64(8))
      if(size<8||position+size>file.size) bad()
      const type=name(view,4)
      if(type==='moov'||type==='moof'){
        view=size>view.byteLength?await load(file,position,position+size):new DataView(view.buffer,0,size)
      }
      if(type==='moov'){
        moov=view
        const trex=find(view,['moov','mvex','trex'])
        if(!trex) bad()
        defaults={duration:view.getUint32(trex.body+12),size:view.getUint32(trex.body+16),flags:view.getUint32(trex.body+20)}
      }else if(type==='moof'){
        if(!moov) bad()
        fragment(view,position,track,defaults)
      }
      position+=size
    }
    if(!track.sizes.length) bad()
    const mdhd=find(moov,['moov','trak','mdia','mdhd'])
    track.timescale=moov.getUint32(mdhd.body+(moov.getUint8(mdhd.body)?20:12))
    track.language=moov.getUint16(mdhd.body+(moov.getUint8(mdhd.body)?32:20))
    const edit=find(moov,['moov','trak','edts','elst'])
    track.edited=!!edit
    track.mediaTime=edit&&moov.getUint32(edit.body+4)===1?
      (moov.getUint8(edit.body)?Number(moov.getBigInt64(edit.body+16)):moov.getInt32(edit.body+12)):0
    if(track.mediaTime<0) bad()
    track.moov=moov
    track.duration=track.durations.reduce((a,b)=>a+b,0)
    return track
  }

  function fragment(view,position,track,defaults){
    for(const traf of boxes(view,8)){
      if(traf.type!=='traf') continue
      const tfhd=find(view,['tfhd'],traf),tfdt=find(view,['tfdt'],traf)
      if(!tfhd||!tfdt) bad()
      let flags=view.getUint32(tfhd.body)&0xffffff,at=tfhd.body+8,base=position
      if(flags&1){base=Number(view.getBigUint64(at));at+=8}
      if(flags&2) at+=4
      const d={...defaults}
      if(flags&8){d.duration=view.getUint32(at);at+=4}
      if(flags&16){d.size=view.getUint32(at);at+=4}
      if(flags&32) d.flags=view.getUint32(at)
      const time=view.getUint8(tfdt.body)?Number(view.getBigUint64(tfdt.body+4)):view.getUint32(tfdt.body+4)
      if(track.end===undefined){track.first=time;track.end=time}
      // Keep the source clock if a fragment leaves a gap.
      const gap=time-track.end
      if(gap){
        const last=track.durations.length-1
        if(track.durations[last]+gap<0) bad()
        track.durations[last]+=gap
        track.end=time
      }
      let next
      for(const run of boxes(view,traf.body,traf.end)){
        if(run.type!=='trun') continue
        const version=view.getUint8(run.body)
        flags=view.getUint32(run.body)&0xffffff
        const count=view.getUint32(run.body+4)
        at=run.body+8
        const offset=flags&1?base+view.getInt32(at):next??bad()
        if(flags&1) at+=4
        let first
        if(flags&4){first=view.getUint32(at);at+=4}
        const chunk={offset,count,bytes:0,time:track.end}
        for(let i=0;i<count;i++){
          const read=(flag,fallback)=>{
            if(!(flags&flag)) return fallback
            at+=4
            return view.getUint32(at-4)
          }
          const duration=read(256,d.duration),size=read(512,d.size)
          const sample=read(1024,i===0&&first!==undefined?first:d.flags)
          let shift=0
          if(flags&2048){shift=version?view.getInt32(at):view.getUint32(at);at+=4}
          track.sizes.push(size)
          track.durations.push(duration)
          track.offsets.push(shift)
          if(!(sample&0x10000)) track.sync.push(track.sizes.length)
          track.end+=duration
          chunk.bytes+=size
        }
        next=offset+chunk.bytes
        if(next>track.file.size) bad()
        if(count) track.chunks.push(chunk)
      }
    }
  }

  function box(type,...parts){
    const size=8+parts.reduce((n,p)=>n+p.length,0)
    const out=new Uint8Array(size)
    new DataView(out.buffer).setUint32(0,size)
    for(let i=0;i<4;i++) out[4+i]=type.charCodeAt(i)
    let at=8
    for(const part of parts){out.set(part,at);at+=part.length}
    return out
  }
  const u32=values=>{
    const view=new DataView(new ArrayBuffer(values.length*4))
    for(let i=0;i<values.length;i++) view.setUint32(i*4,values[i])
    return new Uint8Array(view.buffer)
  }
  const u64=value=>[Math.floor(value/2**32),value%2**32]
  const table=(type,version,rows,width=1)=>box(type,u32([version<<24,rows.length/width]),u32(rows))
  function runs(values){
    const rows=[]
    for(const value of values){
      if(rows.length&&rows.at(-1)===value) rows[rows.length-2]++
      else rows.push(1,value)
    }
    return rows
  }
  const clock=1000
  function trak(track,id,wide){
    const {moov}=track
    const keep=path=>raw(moov,find(moov,['moov','trak',...path])||bad())
    const tkhd=find(moov,['moov','trak','tkhd'])
    // Layer, volume, matrix and dimensions occupy the last 60 bytes.
    const look=new Uint8Array(moov.buffer,moov.byteOffset+tkhd.end-60,60)
    const shown=Math.round((track.duration-track.mediaTime)/track.timescale*clock)
    const delay=Math.round(track.first/track.timescale*clock)
    const edits=[...(delay?[...u64(delay),0xffffffff,0xffffffff,0x10000]:[]),...u64(shown),...u64(track.mediaTime),0x10000]
    const stbl=[keep(['mdia','minf','stbl','stsd']),table('stts',0,runs(track.durations),2)]
    if(track.offsets.some(Boolean)) stbl.push(table('ctts',track.offsets.some(x=>x<0)?1:0,runs(track.offsets),2))
    if(track.sync.length<track.sizes.length) stbl.push(table('stss',0,track.sync))
    const layout=[]
    track.chunks.forEach((chunk,i)=>{if(layout.at(-2)!==chunk.count) layout.push(i+1,chunk.count,1)})
    stbl.push(table('stsc',0,layout,3),box('stsz',u32([0,0,track.sizes.length]),u32(track.sizes)))
    stbl.push(wide?table('co64',0,track.chunks.flatMap(c=>u64(c.target)),2):table('stco',0,track.chunks.map(c=>c.target)))
    const media=find(moov,['moov','trak','mdia','minf','vmhd'])?'vmhd':'smhd'
    return {end:delay+shown,bytes:box('trak',
      box('tkhd',u32([0x1000003,0,0,0,0,id,0,...u64(delay+shown),0,0]),look),
      ...(delay||track.edited?[box('edts',table('elst',1,edits,5))]:[]),
      box('mdia',
        box('mdhd',u32([0x1000000,0,0,0,0,track.timescale,...u64(track.duration),track.language*65536])),
        keep(['mdia','hdlr']),
        box('minf',keep(['mdia','minf',media]),keep(['mdia','minf','dinf']),box('stbl',...stbl))))}
  }

  const tracks=await Promise.all([video,audio].map(parse))
  const order=tracks.flatMap(track=>track.chunks.map(chunk=>({track,chunk,at:chunk.time/track.timescale})))
    .sort((a,b)=>a.at-b.at)
  const total=order.reduce((n,x)=>n+x.chunk.bytes,0)
  const wide=total>4e9
  const ftyp=box('ftyp',new TextEncoder().encode('isom\0\0\x02\0isomiso2mp41'))
  function build(){
    const parts=tracks.map((t,i)=>trak(t,i+1,wide))
    const mvhd=box('mvhd',u32([0,0,0,clock,Math.max(...parts.map(p=>p.end)),0x10000,0x1000000,0,0,
      0x10000,0,0,0,0x10000,0,0,0,0x40000000,0,0,0,0,0,0,3]))
    return box('moov',mvhd,...parts.map(p=>p.bytes))
  }
  // Offsets have a fixed width, so the first pass measures the final index.
  for(const {chunk} of order) chunk.target=0
  let target=ftyp.length+build().length+16
  for(const {chunk} of order){chunk.target=target;target+=chunk.bytes}
  const mdat=new Uint8Array(16)
  mdat.set(u32([1]));mdat.set([109,100,97,116],4);mdat.set(u32(u64(total+16)),8)
  return new Blob([ftyp,build(),mdat,...order.map(({track,chunk})=>
    track.file.slice(chunk.offset,chunk.offset+chunk.bytes))],{type:'video/mp4'})
}
