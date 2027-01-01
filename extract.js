let lastFailure=''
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
  try{ xhr.send(body?.toJs()||null) }
  catch(error){ lastFailure='網路連線失敗'; throw error }
  if(xhr.status>=400) lastFailure='HTTP '+xhr.status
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
    postMessage({stage:'正在啟動瀏覽器內的 Python 環境',step:2})
    const {loadPyodide}=await import('./vendor/pyodide.mjs')
    const [py,zip,code]=await Promise.all([
      loadPyodide({indexURL:new URL('vendor/',location.href).href}),
      fetch('vendor/yt-dlp.zip').then(r=>r.arrayBuffer()),
      fetch('extract.py').then(r=>r.text())
    ])
    postMessage({stage:'正在載入 yt-dlp',step:3})
    py.FS.writeFile('/tmp/yt.zip',new Uint8Array(zip))
    py.globals.set('requested_id',id)
    await py.runPythonAsync("import sys; sys.path.insert(0,'/tmp/yt.zip')\n"+code)
    postMessage({stage:'正在向 YouTube 查詢畫質',step:4})
    postMessage(JSON.parse(await py.runPythonAsync('inspect_video(requested_id)')))
  }catch(error){
    const message=String(error)
    console.error('PointSave yt-dlp:',message)
    if(lastFailure) return postMessage({error:'查詢 YouTube 失敗（'+lastFailure+'）。請確認網路與影片存取權限。'})
    postMessage({error:/TransportError|Unable to download|HTTP Error|Sign in|not available|Unsupported video|DownloadError|ExtractorError/i.test(message)?
      '無法取得這支影片的公開來源。請確認網路、影片權限或稍後重試。':'無法載入下載元件或解析影片，請確認已安裝完整套件。'})
  }
}
