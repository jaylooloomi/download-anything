// Ask YouTube's player API for direct track URLs. The watch page itself only
// exposes SABR streams without URLs. Results use the field names of yt-dlp.
const youtubeClient={clientName:'VISIONOS',clientVersion:'1.02',deviceMake:'Apple',deviceModel:'RealityDevice17,1',
  userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
  osName:'visionOS',osVersion:'26.5.23O471',hl:'en',timeZone:'UTC',utcOffsetMinutes:0}

// YouTube answers 403 to any request with a chrome-extension:// Origin.
// The rule only covers requests made by this extension.
function allowYouTubeRequests(){
  return chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:[1],addRules:[{
    id:1,
    action:{type:'modifyHeaders',requestHeaders:[{header:'origin',operation:'remove'}]},
    condition:{initiatorDomains:[chrome.runtime.id],requestDomains:['youtube.com','googlevideo.com'],
      resourceTypes:['xmlhttprequest']}
  }]})
}

async function lookupVideo(id,signal){
  const limited=AbortSignal.any([signal,AbortSignal.timeout(20000)])
  async function request(url,options){
    const response=await fetch(url,{credentials:'omit',signal:limited,...options})
    if(!response.ok) throw Error('YouTube 回應 HTTP '+response.status)
    return response
  }
  const page=await (await request('https://www.youtube.com/watch?v='+id+'&hl=en')).text()
  const found=page.match(/"visitorData":("[^"]+")/)?.[1]
  if(!found) throw Error('YouTube 頁面沒有提供工作階段資料')
  const visitorData=JSON.parse(found)
  const data=await (await request('https://www.youtube.com/youtubei/v1/player?prettyPrint=false',{method:'POST',
    headers:{'Content-Type':'application/json','X-YouTube-Client-Name':'101',
      'X-YouTube-Client-Version':youtubeClient.clientVersion,'X-Goog-Visitor-Id':visitorData},
    body:JSON.stringify({context:{client:{...youtubeClient,visitorData}},videoId:id,contentCheckOk:true,racyCheckOk:true})
  })).json()
  const state=data.playabilityStatus||{}
  if(state.status!=='OK') throw Error('YouTube 拒絕提供來源：'+(state.reason||state.status||'未知原因'))
  if(data.videoDetails?.videoId!==id) throw Error('YouTube 回傳了其他影片')
  if(data.videoDetails.isLive||data.videoDetails.isUpcoming) throw Error('不支援直播或尚未開始的影片')
  return {title:data.videoDetails.title,formats:parseFormats(data.streamingData)}
}

function parseFormats({formats=[],adaptiveFormats=[]}={}){
  const tracks=[]
  for(const f of [...formats,...adaptiveFormats]){
    if(!f.url||f.drmFamilies||f.isDrc) continue
    const [,kind,codec]=(f.mimeType||'').match(/^(video|audio)\/mp4; codecs="([^"]+)"/)||[]
    if(!kind) continue
    const codecs=codec.split(',').map(c=>c.trim())
    tracks.push({url:f.url,ext:kind==='audio'?'m4a':'mp4',height:f.height,fps:f.fps,
      vcodec:kind==='audio'?'none':codecs[0],acodec:codecs.find(c=>c.startsWith('mp4a'))||'none',
      filesize:Number(f.contentLength)||0,tbr:f.bitrate/1000,language_preference:f.audioTrack?.audioIsDefault?1:0})
  }
  return tracks
}
