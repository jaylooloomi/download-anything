// Saving a page's blobs through the extension: contents, order and a lost connection. No network.
const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
const read=file=>readFileSync(path.join(__dirname,'..',file),'utf8')
const event=()=>{
  const list=new Set()
  return {addListener:f=>list.add(f),removeListener:f=>list.delete(f),fire:(...args)=>[...list].forEach(f=>f(...args))}
}
const log=[],blobs=new Map(),connected=event()
let lose=false,closed=0
function connect({name}){
  const ends=[0,1].map(()=>({name,onMessage:event(),onDisconnect:event()}))
  ends.forEach((end,i)=>{
    const other=ends[1-i]
    // Real ports carry JSON and answer later.
    end.postMessage=message=>setImmediate(()=>lose&&i===0?end.onDisconnect.fire():other.onMessage.fire(JSON.parse(JSON.stringify(message))))
    end.disconnect=()=>other.onDisconnect.fire()
  })
  connected.fire(ends[1])
  return ends[0]
}
const chrome={i18n:{getMessage:key=>key},runtime:{connect,onConnect:connected,
  sendMessage:async message=>{log.push(message);return {}}}}
class FileReader{
  async readAsDataURL(blob){
    this.result='data:application/octet-stream;base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64')
    this.onload()
  }
}
const urls={createObjectURL:blob=>{const url='blob:test/'+blobs.size;blobs.set(url,blob);return url},revokeObjectURL:url=>log.push({revoked:url})}
const document={createElement:()=>({click(){log.push({saved:this.href,name:this.download})}})}
const scope={}
new Function('globalThis','chrome','FileReader','PerformanceObserver',read('src/content/page.js'))(scope,chrome,FileReader,class{observe(){}})
new Function('chrome','URL','document','close','setTimeout',read('src/background/keep.js'))(chrome,urls,document,()=>closed++,f=>f())
;(async()=>{
  const {keep}=scope.pointSavePage
  const bytes=Buffer.alloc((8<<20)*2+12345,0)
  for(let i=0;i<bytes.length;i+=997) bytes[i]=i%251
  const parts=[]
  for(let round=0;round<3;round++){
    log.length=0
    const {url}=await keep(new Blob([bytes],{type:'video/mp4'}),{name:'a.mp4',folder:'f',thumb:'t',progress:part=>parts.push(part)})
    assert.equal(blobs.get(url).type,'video/mp4')
    assert.ok(Buffer.from(await blobs.get(url).arrayBuffer()).equals(bytes))
    // The download center has to know the address before the download starts.
    assert.deepEqual(log,[{keeper:true},{local:url,folder:'f',thumb:'t'},{saved:url,name:'a.mp4'},{revoked:url}])
  }
  assert.equal(parts.length,9)
  assert.equal(parts.at(-1),1)
  assert.equal(closed,3)
  lose=true
  await assert.rejects(keep(new Blob(['x']),{name:'b'}),/downloadStopped/)
  console.log('Blob saving passed.')
})().catch(error=>{console.error(error);process.exitCode=1})
