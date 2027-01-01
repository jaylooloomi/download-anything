// Keep the single-threaded WebAssembly heap out of the extension UI.
importScripts('vendor/ffmpeg-core.js')
self.onmessage=async({data:{video,audio}})=>{
  try{
    const wasmURL=new URL('vendor/ffmpeg-core.wasm',location.href).href
    const ff=await createFFmpegCore({mainScriptUrlOrBlob:'ffmpeg-core.js#'+btoa(JSON.stringify({wasmURL}))})
    ff.FS.writeFile('video.mp4',new Uint8Array(video))
    ff.FS.writeFile('audio.m4a',new Uint8Array(audio))
    const ret=ff.exec('-i','video.mp4','-i','audio.m4a','-map','0:v:0','-map','1:a:0','-c','copy','-movflags','+faststart','out.mp4')
    if(ret!==0) throw Error()
    const bytes=ff.FS.readFile('out.mp4')
    postMessage(bytes.buffer,[bytes.buffer])
  }catch{postMessage(null)}
}
