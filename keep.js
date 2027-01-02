// Saves blobs handed over by pages, piece by piece. Downloads started here need no click.
let open=0
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='keep') return
  open++
  const pieces=[]
  let url
  const end=()=>{
    if(url) URL.revokeObjectURL(url)
    if(!--open) close()
  }
  port.onDisconnect.addListener(()=>{
    // Chrome may still be reading the file.
    if(url) setTimeout(end,60000)
    else end()
  })
  port.onMessage.addListener(async({piece,type,name})=>{
    if(piece){
      pieces.push(await (await fetch(piece)).blob())
      port.postMessage({})
    }else if(name){
      const link=document.createElement('a')
      link.href=url
      link.download=name
      link.click()
      port.postMessage({})
    }else{
      url=URL.createObjectURL(new Blob(pieces,{type}))
      port.postMessage({url})
    }
  })
})
