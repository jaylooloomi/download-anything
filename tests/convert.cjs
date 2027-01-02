// Convert real FFmpeg-made streams and compare every packet with its source.
const {readFileSync,writeFileSync,mkdtempSync,rmSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const os=require('node:os'),path=require('node:path')
const root=path.join(__dirname,'..')
// A data module may import files only through the real import of this script.
const source=readFileSync(path.join(root,'src/shared/convert.js'),'utf8').replace('await import(','await load(')
const chrome={runtime:{getURL:file=>pathToFileURL(path.join(root,file)).href}}
const convertToMp4=new Function('chrome','load',source+';return convertToMp4')(chrome,url=>import(url))
const dir=mkdtempSync(path.join(os.tmpdir(),'pointsave-'))
const at=name=>path.join(dir,name)
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args])
const probe=(file,...args)=>JSON.parse(execFileSync('ffprobe',['-v','error','-of','json',...args,file],{maxBuffer:1e8}))
async function convert(name,signal=new AbortController().signal){
  const data=readFileSync(at(name))
  let out=Buffer.alloc(0)
  const writable=new WritableStream({write({data,position}){
    if(out.length<position+data.length) out=Buffer.concat([out,Buffer.alloc(position+data.length-out.length)])
    out.set(data,position)
  }})
  const ok=await convertToMp4(new Blob([data]),writable,()=>{},signal)
  if(ok) writeFileSync(at(name+'.mp4'),out)
  return ok
}
// Elementary stream without container framing, and the shown duration of each stream.
function content(file,stream,filter){
  return execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:'+stream,...(stream==='v'?['-fps_mode','passthrough']:[]),'-f','framemd5','-'],{maxBuffer:1e8}).toString()
    .split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(',').at(-1).trim())
}
const starts=file=>Object.fromEntries(probe(file,'-show_entries','stream=codec_type,start_time').streams.map(s=>[s.codec_type,Number(s.start_time)]))
;(async()=>{
  try{
    const video=['-f','lavfi','-i','testsrc2=s=320x180:r=25'],audio=['-f','lavfi','-i','sine=440']
    const x264=['-c:v','libx264','-preset','veryfast','-bf','2','-g','50','-pix_fmt','yuv420p']
    const cases={
      'aac.ts':[...video,...audio,'-t','8',...x264,'-c:a','aac','-output_ts_offset','100'],
      'wrap.ts':[...video,...audio,'-t','8',...x264,'-c:a','aac','-output_ts_offset','95440'],
      'hevc.ts':[...video,...audio,'-t','4','-c:v','libx265','-x265-params','log-level=error','-c:a','aac'],
      'mp3.ts':[...video,...audio,'-t','4',...x264,'-c:a','libmp3lame'],
      'ac3.ts':[...video,...audio,'-t','4',...x264,'-c:a','ac3'],
      'silent.ts':[...video,'-t','4',...x264],
      'audio.ts':[...audio,'-t','4','-c:a','aac'],
      'fragmented.mp4':[...video,...audio,'-t','8',...x264,'-c:a','aac','-movflags','+frag_keyframe+empty_moov+default_base_moof']
    }
    for(const [name,args] of Object.entries(cases)){
      ffmpeg(...args,at(name))
      assert.equal(await convert(name),name==='audio.ts'?'m4a':'mp4',name)
      ffmpeg('-xerror','-i',at(name+'.mp4'),'-f','null','-')
      for(const stream of name==='silent.ts'?['v']:name==='audio.ts'?['a']:['v','a']){
        const before=content(at(name),stream),after=content(at(name+'.mp4'),stream)
        if(stream==='v') assert.ok(after.join()===before.join(),name+' frames '+after.length+' '+before.length)
        else assert.ok(Math.abs(after.length-before.length)<=1,name+' audio '+after.length+' '+before.length)
      }
      const a=starts(at(name)),b=starts(at(name+'.mp4'))
      if('video' in a&&'audio' in a) assert.ok(Math.abs((a.video-a.audio)-(b.video-b.audio))<0.03,name+' sync '+JSON.stringify([a,b]))
      assert.ok(Math.min(...Object.values(b))<0.1,name+' starts at '+JSON.stringify(b))
      console.log(name,'converted',JSON.stringify(b))
    }
    // A track that can't be carried over must keep the original instead of vanishing.
    const kept={
      'mpeg2.ts':['-c:v','mpeg2video','-c:a','mp2'],
      'mpeg4.ts':['-c:v','mpeg4','-c:a','aac'],
      'mpeg4.mp4':['-c:v','mpeg4','-c:a','aac']
    }
    for(const [name,codecs] of Object.entries(kept)){
      ffmpeg(...video,...audio,'-t','2',...codecs,at(name))
      assert.equal(await convert(name),false,name)
      console.log(name,'kept')
    }
    const stopped=new AbortController()
    stopped.abort()
    await assert.rejects(convert('aac.ts',stopped.signal))
    console.log('Conversion passed.')
  }finally{rmSync(dir,{recursive:true})}
})().catch(e=>{console.error(e);process.exit(1)})
