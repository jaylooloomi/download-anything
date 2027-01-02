"""Use the bundled yt-dlp extractor with Chrome's same-process network bridge."""
import io
import json
from js import browser_request
import yt_dlp
from yt_dlp.networking.common import Response, Request
from yt_dlp.networking.exceptions import HTTPError, TransportError

class BrowserDL(yt_dlp.YoutubeDL):
    def urlopen(self, req):
        if isinstance(req,str):
            req=Request(req)
        try:
            response=browser_request(req.url,req.method,json.dumps(dict(req.headers)),req.data)
            data=Response(io.BytesIO(response.body.to_py()),response.url,
                          json.loads(response.headers),status=response.status)
        except Exception as error:
            raise TransportError('Browser request failed') from error
        if not 200 <= data.status < 300:
            raise HTTPError(data)
        return data

def inspect_video(video_id):
    opts=dict(quiet=True,no_warnings=True,noplaylist=True,skip_download=True,
              cachedir=False,js_runtimes={},remote_components=set(),retries=0,
              extractor_retries=0,ignore_no_formats_error=True,check_formats=False,
              extract_flat=False,allowed_extractors=['youtube'],nocheckcertificate=False)
    with BrowserDL(opts) as ydl:
        info=ydl.extract_info('https://www.youtube.com/watch?v='+video_id,download=False,process=False)
    if info.get('id')!=video_id or info.get('is_live') or info.get('live_status') in ('is_live','is_upcoming'):
        raise ValueError('Unsupported video')
    fields=('url','ext','height','fps','vcodec','acodec','tbr','filesize','filesize_approx','language_preference')
    formats=[{k:f.get(k) for k in fields} for f in info.get('formats',[])
             if f.get('url','').startswith('https://') and not f.get('has_drm')
             and not f.get('fragments') and f.get('protocol','https')=='https']
    return json.dumps(dict(title=info.get('title',video_id),formats=formats))
