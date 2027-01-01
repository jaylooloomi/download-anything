const allowed=host=>/(^|\.)(youtube\.com|youtube-nocookie\.com|googlevideo\.com|youtubei\.googleapis\.com|ytimg\.com)$/.test(host)
self.browser_request=(url,method,raw,body)=>{
  const u=new URL(url)
  if(u.protocol!=='https:'||!allowed(u.hostname)||!['GET','POST','HEAD'].includes(method)) throw Error('不支援的請求')
  const xhr=new XMLHttpRequest()
  xhr.open(method,u.href,false)
  xhr.responseType='arraybuffer'
  for(const [key,value] of Object.entries(JSON.parse(raw))){
    if(/^(accept|accept-language|content-type|x-youtube-client-name|x-youtube-client-version|x-goog-visitor-id)$/i.test(key)) xhr.setRequestHeader(key,value)
  }
  xhr.send(body?.toJs()||null)
  const headers={}
  for(const line of xhr.getAllResponseHeaders().trim().split(/\r?\n/)){
    const i=line.indexOf(':')
    if(i>0) headers[line.slice(0,i)]=line.slice(i+1).trim()
  }
  return {body:new Uint8Array(xhr.response),url:xhr.responseURL,status:xhr.status,headers:JSON.stringify(headers)}
}
self.onmessage=async({data:id})=>{
  if(!/^[\w-]{11}$/.test(id)) return
  try{
    const {loadPyodide}=await import('./vendor/pyodide.mjs')
    const py=await loadPyodide({indexURL:new URL('vendor/',location.href).href})
    const zip=await (await fetch('vendor/yt-dlp.zip')).arrayBuffer()
    py.FS.writeFile('/tmp/yt.zip',new Uint8Array(zip))
    py.globals.set('requested_id',id)
    const code=await (await fetch('extract.py')).text()
    await py.runPythonAsync("import sys; sys.path.insert(0,'/tmp/yt.zip')\n"+code)
    postMessage({stage:'正在查詢可用畫質…'})
    postMessage(JSON.parse(await py.runPythonAsync('inspect_video(requested_id)')))
  }catch(error){
    const message=String(error)
    postMessage({error:/TransportError|Unable to download|HTTP Error|Sign in|not available|Unsupported video|DownloadError|ExtractorError/i.test(message)?
      '無法取得這支影片的公開來源。請確認網路、影片權限或稍後重試。':'無法載入下載元件或解析影片，請確認已安裝完整 v2.0 套件。'})
  }
}
