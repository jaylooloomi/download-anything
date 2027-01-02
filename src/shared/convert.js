// Counts the video and audio streams that a transport stream declares and really
// carries. The converter skips codecs it doesn't know, which must not go unnoticed.
async function countStreams(blob){
  const media=new Set([1,2,3,4,0x0f,0x10,0x11,0x1b,0x20,0x24,0x33,0x42,0x80,0x81,0x82,0x83,0x84,0x85,0x86,0x87,0x88,0xd1,0xd2,0xea])
  // DVB marks these codecs only by a descriptor: AC-3, E-AC-3, DTS, AAC, and extensions such as Opus.
  const marks=new Set([0x6a,0x7a,0x7b,0x7c,0x7f])
  const declared=new Set(),carried=new Set(),size=188*50000
  for(let from=0;from<blob.size;from+=size){
    const b=new Uint8Array(await blob.slice(from,from+size).arrayBuffer())
    for(let at=0;at+188<=b.length;at+=188){
      if(b[at]!==0x47||!(b[at+1]&0x40)||!(b[at+3]&0x10)) continue
      const end=at+188,pid=(b[at+1]&31)<<8|b[at+2]
      let p=at+4+(b[at+3]&0x20?1+b[at+4]:0)
      if(p+4>end) continue
      if(!b[p]&&!b[p+1]&&b[p+2]===1){carried.add(pid);continue}
      p+=1+b[p]
      if(p+12>end||b[p]!==2||!(b[p+1]&0x80)) continue
      const stop=Math.min(end,p+3+((b[p+1]&15)<<8|b[p+2])-4)
      p+=12+((b[p+10]&15)<<8|b[p+11])
      while(p+5<=stop){
        const next=p+5+((b[p+3]&15)<<8|b[p+4])
        let known=media.has(b[p])
        if(b[p]===6) for(let d=p+5;d+2<=Math.min(next,stop);d+=2+b[d+1]) known||=marks.has(b[d])
        if(known) declared.add((b[p+1]&31)<<8|b[p+2])
        p=next
      }
    }
  }
  return [...declared].filter(pid=>carried.has(pid)).length
}
// MPEG-TS clocks restart after about 26.5 hours. Players handle that, but packets
// after a restart would be lost here, so count from the first timestamp instead.
async function unwrapClock(blob){
  const wrap=2**33,size=188*50000
  const read=(b,i)=>(b[i]>>1&7)*2**30+(b[i+1]<<22|(b[i+2]>>1)<<15|b[i+3]<<7|b[i+4]>>1)
  function write(b,i,value){
    b[i]=b[i]&0xf0|Math.floor(value/2**30)<<1|1
    b[i+1]=value>>>22&255
    b[i+2]=(value>>>15&127)<<1|1
    b[i+3]=value>>>7&255
    b[i+4]=(value&127)<<1|1
  }
  async function* blocks(){
    for(let at=0;at<blob.size;at+=size) yield new Uint8Array(await blob.slice(at,at+size).arrayBuffer())
  }
  function* stamps(b){
    for(let at=0;at+188<=b.length;at+=188){
      if(b[at]!==0x47||!(b[at+1]&0x40)||!(b[at+3]&0x10)) continue
      const pes=at+4+(b[at+3]&0x20?1+b[at+4]:0)
      if(pes+19>at+188||b[pes]||b[pes+1]||b[pes+2]!==1||b[pes+3]<0xbd||b[pes+3]>0xef||b[pes+3]===0xbe||b[pes+3]===0xbf) continue
      if(b[pes+7]&0x80) yield pes+9
      if((b[pes+7]&0xc0)===0xc0) yield pes+14
    }
  }
  let first,low=false,high=false
  for await(const b of blocks()) for(const i of stamps(b)){
    const value=read(b,i)
    first??=value
    if(value<wrap/4) low=true
    if(value>wrap*3/4) high=true
  }
  if(!low||!high) return blob
  const parts=[],base=first-90000*10
  for await(const b of blocks()){
    for(const i of stamps(b)) write(b,i,(read(b,i)-base+wrap)%wrap)
    parts.push(new Blob([b]))
  }
  return new Blob(parts)
}
// Repackages a stream as a regular MP4 without re-encoding.
// Returns the file type, m4a if there is only sound, or false if MP4 can't hold every track, so that the original can be kept.
async function convertToMp4(blob,writable,progress,signal){
  const {Input,Output,Conversion,BlobSource,StreamTarget,Mp4OutputFormat,MPEG_TS,MP4,ADTS}=await import(chrome.runtime.getURL('vendor/mediabunny.min.mjs'))
  let expected=0
  if(new Uint8Array(await blob.slice(0,1).arrayBuffer())[0]===0x47){
    expected=await countStreams(blob)
    blob=await unwrapClock(blob)
  }
  const input=new Input({source:new BlobSource(blob),formats:[MPEG_TS,MP4,ADTS]})
  const output=new Output({format:new Mp4OutputFormat({fastStart:false}),target:new StreamTarget(writable,{chunked:true})})
  const holds=new Mp4OutputFormat().getSupportedCodecs()
  const tracks=await input.getTracks()
  if(!tracks.length||tracks.length<expected) return false
  for(const track of tracks) if(!holds.includes(await track.getCodec())) return false
  const conversion=await Conversion.init({input,output,showWarnings:false})
  if(!conversion.isValid||conversion.discardedTracks.length) return false
  const cancel=()=>conversion.cancel()
  signal.addEventListener('abort',cancel,{once:true})
  conversion.onProgress=progress
  try{await conversion.execute()}
  finally{signal.removeEventListener('abort',cancel)}
  signal.throwIfAborted()
  return tracks.some(track=>track.type==='video')?'mp4':'m4a'
}
// Joins a stream's video with its separate sound, again without re-encoding.
async function mergeToMp4(video,audio,writable,progress,signal){
  const bad=()=>{throw Error(t('muxFailed'))}
  const {Input,Output,BlobSource,StreamTarget,Mp4OutputFormat,EncodedPacketSink,EncodedVideoPacketSource,EncodedAudioPacketSource,
    MPEG_TS,MP4,ADTS,MP3}=await import(chrome.runtime.getURL('vendor/mediabunny.min.mjs'))
  // A restarted clock can't be matched between two files.
  for(const blob of [video,audio])
    if(new Uint8Array(await blob.slice(0,1).arrayBuffer())[0]===0x47&&await unwrapClock(blob)!==blob) bad()
  const open=blob=>new Input({source:new BlobSource(blob),formats:[MPEG_TS,MP4,ADTS,MP3]})
  const sound=open(audio)
  const tracks=[await open(video).getPrimaryVideoTrack(),await sound.getPrimaryAudioTrack()]
  if(tracks.includes(null)) bad()
  const format=new Mp4OutputFormat({fastStart:false}),holds=format.getSupportedCodecs()
  const output=new Output({format,target:new StreamTarget(writable,{chunked:true})})
  const starts=await Promise.all(tracks.map(track=>track.getFirstTimestamp()))
  // Plain AAC and MP3 files carry no clock. They start with the video.
  const bare=[ADTS,MP3].includes(await sound.getFormat())
  const base=bare?[starts[0],starts[1]]:[Math.min(...starts),Math.min(...starts)]
  const length=await tracks[0].computeDuration()-starts[0]
  const jobs=[]
  for(const [i,track] of tracks.entries()){
    const codec=await track.getCodec()
    if(!holds.includes(codec)) bad()
    const source=i?new EncodedAudioPacketSource(codec):new EncodedVideoPacketSource(codec)
    if(i) output.addAudioTrack(source,{languageCode:await track.getLanguageCode()})
    else output.addVideoTrack(source,{rotation:await track.getRotation()})
    jobs.push({source,base:base[i],config:await track.getDecoderConfig(),packets:new EncodedPacketSink(track).packets()})
  }
  try{
    await output.start()
    await Promise.all(jobs.map(async({source,base,config,packets},i)=>{
      for await(const packet of packets){
        signal.throwIfAborted()
        const timestamp=Math.max(0,packet.timestamp-base)
        await source.add(packet.clone({timestamp}),{decoderConfig:config})
        if(!i) progress(Math.min(1,timestamp/length))
      }
      source.close()
    }))
    await output.finalize()
  }catch(e){
    await output.cancel().catch(()=>{})
    throw e
  }
}
