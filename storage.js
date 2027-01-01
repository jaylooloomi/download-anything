// Each job keeps its files in a private folder, guarded by a lock so that
// another tab can clear leftovers of a closed or crashed page.
async function jobStorage(){
  const root=await navigator.storage.getDirectory()
  const jobs=await root.getDirectoryHandle('jobs',{create:true})
  for await(const name of jobs.keys())
    await navigator.locks.request(name,{ifAvailable:true},lock=>lock&&jobs.removeEntry(name,{recursive:true})).catch(()=>{})
  const name='job-'+crypto.randomUUID()
  let release
  await new Promise((ready,reject)=>navigator.locks.request(name,()=>new Promise(done=>{release=done;ready()})).catch(reject))
  const handle=await jobs.getDirectoryHandle(name,{create:true})
  return {
    file:track=>handle.getFileHandle(track,{create:true}),
    // Files stay locked for a moment after a write is aborted.
    async clear(){
      for(let i=0;i<20;i++){
        if(await jobs.removeEntry(name,{recursive:true}).then(()=>true,()=>false)) break
        await new Promise(done=>setTimeout(done,150))
      }
      release()
    }
  }
}
