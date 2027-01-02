// Leave the browser menu available on Shift + right-click and outside media.
window.addEventListener('contextmenu', event => {
  if (!event.isTrusted || event.shiftKey || !chrome.runtime?.id || globalThis.psClose) return
  const path = event.composedPath()
  const media = path.find(el => el.matches?.('video, img, audio')) ||
    document.elementsFromPoint(event.clientX, event.clientY).find(el => el.matches('video'))
  const url = media?.currentSrc || media?.src
  if (media?.tagName === 'VIDEO' && globalThis.pointSaveIsPage(url)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    globalThis.pointSave(null, {fallback:true, el:media})
    return
  }
  if (!url && globalThis.pointSavePage.streams(media)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    globalThis.pointSave(null, {el:media, x:event.clientX, y:event.clientY})
    return
  }
  if (!url || globalThis.pointSaveIsPage(url) || !/^(https?:|blob:|data:(image|audio|video)\/)/i.test(url)) return
  event.preventDefault()
  event.stopImmediatePropagation()
  globalThis.pointSave(null, {url, el:media, x:event.clientX, y:event.clientY})
}, true)
