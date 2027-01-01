// Shared by the picker, popup and service worker.
globalThis.pointSaveVideoId = href => {
  try {
    const u=new URL(href)
    if(u.protocol!=='https:' || !/(^|\.)youtube(?:-nocookie)?\.com$/.test(u.hostname)) return ''
    const id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]
    return /^[\w-]{11}$/.test(id||'')?id:''
  }catch{return ''}
}
// An empty or placeholder source resolves to the page itself, which is not media.
globalThis.pointSaveIsPage=url=>/html/.test(document.contentType)&&String(url).split('#')[0]===location.href.split('#')[0]
