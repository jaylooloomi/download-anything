"""Chromium smoke test. Only local fixture traffic, no live YouTube calls."""
import json, shutil, subprocess, tempfile, threading, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
video_id='PointSave01'

def run(*args):
    subprocess.run(['ffmpeg','-v','error','-xerror',*args],check=True)

class Fixture(SimpleHTTPRequestHandler):
    def copyfile(self,source,outputfile):
        try:
            super().copyfile(source,outputfile)
        except (ConnectionResetError,BrokenPipeError):
            pass  # The cancel test can stop a worker mid-request.
    def log_message(self,*args):
        pass
    def end_headers(self):
        self.send_header('Content-Security-Policy',json.loads((root/'manifest.json').read_text())['content_security_policy']['extension_pages'])
        super().end_headers()
    def do_POST(self):
        self.rfile.read(int(self.headers.get('Content-Length',0)))
        self.do_GET()

def prepare(folder):
    for name in ['youtube.html','chrome.css','pages.css','youtube.css','48.png','extract.py','mux.js']:
        shutil.copy(root/name,folder)
    shutil.copytree(root/'vendor',folder/'vendor')
    # Redirect only the two network boundaries inside the temporary test copy.
    s=(root/'extract.js').read_text().replace('xhr.open(method,u.href,false)',"""xhr.open(method,u.pathname==='/watch'?'watch.html':'player.json',false)""")
    (folder/'extract.js').write_text(s)
    s=(root/'youtube.js').read_text().replace('fetch(track.url,','fetch(new URL(track.url).pathname,')
    (folder/'youtube.js').write_text(s)
    tracks=[]
    for itag,h in ((134,360),(136,720)):
        width=h*16//9
        path=folder/f'{h}.mp4'
        run('-f','lavfi','-i',f'testsrc2=s={width}x{h}:r=15','-t','2','-c:v','libx264','-threads','2',str(path))
        tracks.append(dict(itag=itag,url=f'https://example.googlevideo.com/{h}.mp4',
            mimeType='video/mp4; codecs="avc1.4d401f"',height=h,width=width,qualityLabel=str(h)+'p',
            contentLength=str(path.stat().st_size),bitrate=500000,approxDurationMs='2000',fps=15))
    run('-f','lavfi','-i','sine=frequency=440','-t','2','-c:a','aac',str(folder/'sound.m4a'))
    tracks.append(dict(itag=140,url='https://example.googlevideo.com/sound.m4a',
        mimeType='audio/mp4; codecs="mp4a.40.2"',audioQuality='AUDIO_QUALITY_MEDIUM',
        audioSampleRate='44100',bitrate=120000,approxDurationMs='2000'))
    response=json.dumps(dict(playabilityStatus=dict(status='OK'),
        videoDetails=dict(title='PointSave 測試影片',videoId=video_id,lengthSeconds='2',author='Lab',
                          channelId='UC'+'a'*22,isLiveContent=False),
        streamingData=dict(formats=[],adaptiveFormats=tracks)))
    (folder/'watch.html').write_text('<html><script>var ytInitialPlayerResponse = '+response+';</script></html>')
    (folder/'player.json').write_text(response)

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
    folder=Path(tmp)
    prepare(folder)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Fixture,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(color_scheme='dark',viewport={'width':1000,'height':700})
    page.on('pageerror',lambda e:print(e,flush=True))
    page.set_default_timeout(100000)
    page.add_init_script("""chrome.downloads={
      download:async({url,filename})=>{const a=document.createElement('a');a.href=url;a.download=filename;a.click();return 123},
      search:async()=>[{state:'complete'}]}""")
    page.goto(f'http://127.0.0.1:{server.server_port}/youtube.html#{video_id}')
    page.locator('#cancel').click()
    assert page.locator('#status').inner_text()=='已取消'
    page.locator('#cancel').click()
    page.locator('#choices button').first.wait_for()
    assert page.locator('#choices button').count()==2
    if len(sys.argv)>1: page.screenshot(path=sys.argv[1])
    for h in [360,720]:
        page.get_by_text(f'{h}p').first.click()
        with page.expect_download(timeout=30000) as dl: page.locator('#download').click()
        path=folder/f'output-{h}.mp4'
        dl.value.save_as(path)
        tracks=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams']
        assert [(s['codec_name'],s.get('height')) for s in tracks]==[('h264',h),('aac',None)]
        run('-i',str(path),'-f','null','-')
        print(h,'MP4 video and audio verified',flush=True)
        if h==360:
            page.get_by_text('重新選擇畫質').click()
            page.locator('#choices button').first.wait_for()
    browser.close()
    server.shutdown()
