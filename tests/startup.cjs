// Direct player lookup: request shape, format filtering and refusals. No network.
const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
const source=readFileSync(path.join(__dirname,'../src/youtube/innertube.js'),'utf8')
const messages=JSON.parse(readFileSync(path.join(__dirname,'../_locales/zh_TW/messages.json'),'utf8'))
const t=(key,...values)=>messages[key].message.replace(/\$(\d)/g,(_,n)=>values[n-1])
const id='qNZjfDzFfjY'
const video={height:720,fps:30,bitrate:9000,contentLength:'5',url:'https://example.googlevideo.com/v',mimeType:'video/mp4; codecs="avc1.4d401f"'}
const audio={url:'https://example.googlevideo.com/a',bitrate:9000,mimeType:'audio/mp4; codecs="mp4a.40.2"',audioTrack:{audioIsDefault:true}}
const ok={playabilityStatus:{status:'OK'},videoDetails:{videoId:id,title:'測試'}}
async function lookup(data,{status=200,page='{"visitorData":"Cg%3D\\u003d"}'}={}){
  const calls=[]
  const fetch=async(url,options)=>{
    calls.push({url,options})
    return calls.length===1?new Response(page):new Response(JSON.stringify(data),{status})
  }
  const run=new Function('fetch','t',source+';return lookupVideo')(fetch,t)
  return {result:await run(id,new AbortController().signal),calls}
}
;(async()=>{
  const {result,calls}=await lookup({...ok,streamingData:{adaptiveFormats:[video,audio,
    {...audio,isDrc:true},{...video,drmFamilies:['WIDEVINE']},{...video,url:undefined},
    {...video,mimeType:'video/webm; codecs="vp9"'}]}})
  assert.equal(result.title,'測試')
  assert.deepEqual(result.formats.map(f=>[f.ext,f.height,f.vcodec,f.acodec,f.filesize]),
    [['mp4',720,'avc1.4d401f','none',5],['m4a',undefined,'none','mp4a.40.2',0]])
  assert.equal(calls[1].options.headers['X-Goog-Visitor-Id'],'Cg%3D=')
  assert.ok(calls.every(c=>c.options.credentials==='omit'))
  await assert.rejects(lookup(ok,{status:403}),/HTTP 403/)
  await assert.rejects(lookup(ok,{page:'<html>'}),/工作階段/)
  await assert.rejects(lookup({playabilityStatus:{status:'LOGIN_REQUIRED',reason:'Sign in'}}),/Sign in/)
  await assert.rejects(lookup({...ok,videoDetails:{videoId:'PointSave01'}}),/其他影片/)
  await assert.rejects(lookup({...ok,videoDetails:{videoId:id,isLive:true}}),/直播/)
  console.log('Player lookup passed.')
})()
