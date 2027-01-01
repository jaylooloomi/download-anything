// Fills the static text of extension pages in the browser's language.
const t=(key,...values)=>chrome.i18n.getMessage(key,values.map(String))
document.documentElement.lang=chrome.i18n.getUILanguage()
document.documentElement.style.setProperty('--cjk',t('cjkFont'))
for(const root of [document,...[...document.querySelectorAll('template')].map(x=>x.content)]){
  for(const node of root.querySelectorAll('[data-i18n]')) node.textContent=t(node.dataset.i18n)
  for(const name of ['title','aria-label','placeholder'])
    for(const node of root.querySelectorAll('[data-i18n-'+name+']')) node.setAttribute(name,t(node.getAttribute('data-i18n-'+name)))
}
