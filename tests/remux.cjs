// Merge real FFmpeg-made fragmented tracks and compare every packet and timestamp.
const {readFileSync,writeFileSync,mkdtempSync,rmSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const os=require('node:os'),path=require('node:path')
const source=readFileSync(path.join(__dirname,'../src/youtube/remux.js'),'utf8')
// The second build treats every file as larger than 4 GB to cover 64-bit offsets.
const builds=[source,source.replace('total>4e9','total>0')].map(s=>new Function('t',s+';return remuxMp4')(key=>key))
assert.notEqual(source,source.replace('total>4e9','total>0'))
const dir=mkdtempSync(path.join(os.tmpdir(),'pointsave-'))
const at=name=>path.join(dir,name)
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror','-y',...args])
const packets=(file,stream)=>JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams',stream,'-show_data_hash','md5',
  '-show_entries','packet=pts_time,dts_time,size,data_hash,flags','-of','json',file],{maxBuffer:1e8})).packets
;(async()=>{
  try{
    const fragment=['-movflags','+frag_keyframe+empty_moov+default_base_moof']
    ffmpeg('-f','lavfi','-i','testsrc2=s=320x180:r=30000/1001','-t','9','-c:v','libx264','-g','60','-bf','2',...fragment,at('v.mp4'))
    ffmpeg('-f','lavfi','-i','sine=frequency=440','-t','9','-c:a','aac',...fragment,'-frag_duration','2000000',at('a.m4a'))
    for(const [index,remuxMp4] of builds.entries()){
    const blob=await remuxMp4(...['v.mp4','a.m4a'].map(n=>new Blob([readFileSync(at(n))])))
    writeFileSync(at('out.mp4'),Buffer.from(await blob.arrayBuffer()))
    assert.equal(Buffer.from(await blob.arrayBuffer()).includes('co64'),index===1)
    for(const [stream,source] of [['v:0','v.mp4'],['a:0','a.m4a']]){
      const before=packets(at(source),stream),after=packets(at('out.mp4'),stream)
      assert.equal(after.length,before.length)
      before.forEach((p,i)=>{
        assert.equal(after[i].data_hash,p.data_hash)
        assert.equal(after[i].flags[0],p.flags[0])
        for(const t of ['pts_time','dts_time']) assert.ok(Math.abs(after[i][t]-p[t])<0.002,stream+' '+i+' '+t+' '+after[i][t]+' '+p[t])
      })
      console.log(stream,before.length,'packets identical')
    }
    ffmpeg('-i',at('out.mp4'),'-f','null','-')
    }
    await assert.rejects(builds[0](new Blob(['not an mp4 file']),new Blob([])),/muxFailed/)
    console.log('Remux passed.')
  }finally{rmSync(dir,{recursive:true})}
})()
