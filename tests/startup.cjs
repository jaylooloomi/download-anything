// Test the browser page as a script with fake Chrome tabs and player metadata.
const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {performance}=require('node:perf_hooks')
const script=readFileSync('youtube.js','utf8')
const id='qNZjfDzFfjY'
const video={height:720,url:'https://example.googlevideo.com/v.mp4',mimeType:'video/mp4; codecs="avc1.4d401f"'}
const audio={url:'https://example.googlevideo.com/a.m4a',mimeType:'audio/mp4; codecs="mp4a.40.2"'}
async function run(videoId,formats,host='www.youtube.com'){
  const nodes={}
  const worker=[];let instance
  function element(){return {
    children:[],setAttribute(){},append(el){this.children.push(el)},replaceChildren(){this.children=[]},
    querySelector(){return this.children.find(c=>!c.disabled)},click(){this.onclick()}
  }}
  const data={videoDetails:{videoId,title:'Test'},playabilityStatus:{status:'OK'},streamingData:{adaptiveFormats:formats}}
  const scope={
    location:{hostname:host,search:'?source=1',hash:'#'+id},
    document:{scripts:[{textContent:'var ytInitialPlayerResponse = '+JSON.stringify(data)+';'}],
      querySelector:key=>nodes[key]??=element(),createElement:element},
    chrome:{scripting:{executeScript:async({func,args})=>[{result:func(...args)}]}},
    Worker:class{constructor(){instance=this} postMessage(x){worker.push(x)} terminate(){}},
    URL,URLSearchParams,AbortController,performance,clearInterval,clearTimeout,
    setInterval:()=>0,setTimeout:()=>0
  }
  await vm.runInNewContext(script,scope)
  return {nodes,worker,send:data=>instance.onmessage({data})}
}
;(async()=>{
  const {nodes,worker,send}=await run(id,[video,audio])
  assert.equal(nodes['#choices'].children[0].textContent,'720p')
  assert.equal(worker.length,0)
  nodes['#more'].click()
  assert.deepEqual(worker,[id])
  send({error:'HTTP 403'})
  assert.equal(nodes['#choices'].children[0].textContent,'720p')
  assert.match(nodes['#status'].textContent,/403/)
  for(const args of [['PointSave01',[video,audio]],[id,[video]],[id,[{...video,url:null},audio]],[id,[video,audio],'notyoutube.com']]){
    assert.deepEqual((await run(...args)).worker,[id])
  }
  console.log('Direct MP4, explicit lookup and all four fallback cases passed.')
})()
