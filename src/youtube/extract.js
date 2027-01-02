// Workers have no chrome.i18n, so this sends message keys to the page.
let lastFailure=''
const allowed=host=>/(^|\.)(youtube\.com|youtube-nocookie\.com|googlevideo\.com|youtubei\.googleapis\.com|ytimg\.com)$/.test(host)
self.browser_request=(url,method,raw,body)=>{
  const u=new URL(url)
  if(u.protocol!=='https:'||!allowed(u.hostname)||!['GET','POST','HEAD'].includes(method)) throw Error('Unsupported request')
  const xhr=new XMLHttpRequest()
  xhr.open(method,u.href,false)
  xhr.responseType='arraybuffer'
  for(const [key,value] of Object.entries(JSON.parse(raw))){
    if(/^(accept|accept-language|content-type|x-youtube-client-name|x-youtube-client-version|x-goog-visitor-id)$/i.test(key)) xhr.setRequestHeader(key,value)
  }
  try{ xhr.send(body?.toJs()||null) }
  catch(error){ lastFailure='network'; throw error }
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
    postMessage({stage:'stagePython'})
    const {loadPyodide}=await import('/vendor/pyodide.mjs')
    const [py,zip,code]=await Promise.all([
      loadPyodide({indexURL:new URL('/vendor/',location.href).href}),
      fetch('/vendor/yt-dlp.zip').then(r=>r.arrayBuffer()),
      fetch('/src/youtube/extract.py').then(r=>r.text())
    ])
    postMessage({stage:'stageYtdlp'})
    py.FS.writeFile('/tmp/yt.zip',new Uint8Array(zip))
    py.globals.set('requested_id',id)
    await py.runPythonAsync("import sys; sys.path.insert(0,'/tmp/yt.zip')\n"+code)
    postMessage({stage:'findingQualities'})
    postMessage(JSON.parse(await py.runPythonAsync('inspect_video(requested_id)')))
  }catch(error){
    const message=String(error)
    console.error('Download Anything yt-dlp:',message)
    if(lastFailure) return postMessage({error:'ytdlpNetwork',detail:lastFailure})
    postMessage({error:/TransportError|Unable to download|HTTP Error|Sign in|not available|Unsupported video|DownloadError|ExtractorError/i.test(message)?
      'ytdlpNoSource':'ytdlpMissing'})
  }
}
