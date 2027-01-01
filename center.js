const $=selector=>document.querySelector(selector)
function button(parent,text,fn){
  const el=document.createElement('button')
  el.textContent=text
  el.onclick=fn
  parent.append(el)
}
async function refresh(){
  const files=await chrome.downloads.search({orderBy:['-startTime'],limit:200})
  const list=$('#items')
  list.replaceChildren()
  for(const f of files.filter(f=>f.byExtensionId===chrome.runtime.id).slice(0,40)){
    const row=document.createElement('p')
    const label=document.createElement('span')
    label.textContent=f.filename.split(/[\\/]/).pop()||'下載中'
    const size=document.createElement('small')
    size.textContent=(f.bytesReceived/1048576).toFixed(1)+' MiB'
    label.append(size)
    row.append(label)
    list.append(row)
    if(f.state==='complete') button(row,'顯示檔案',()=>chrome.downloads.show(f.id))
    else if(f.state==='in_progress'){
      button(row,f.paused?'繼續':'暫停',()=>chrome.downloads[f.paused?'resume':'pause'](f.id))
      button(row,'取消',()=>chrome.downloads.cancel(f.id))
    }else row.append('已中斷')
  }
  if(!list.childElementCount){
    const empty=document.createElement('p')
    empty.className='empty'
    empty.textContent='近期沒有外掛下載紀錄'
    list.append(empty)
  }
}
refresh()
setInterval(refresh,2000)
async function start(url){
  $('#task').hidden=false
  const controller=new AbortController()
  const signal=controller.signal
  const status=text=>$('#statusLine').textContent=text
  $('#abort').onclick=()=>controller.abort()
  status('正在讀取播放清單…')
  const choose=variants=>new Promise((resolve,reject)=>{
    status('請選擇畫質')
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
    for(const v of variants) button($('#choices'),v.label,()=>{
      $('#choices').replaceChildren()
      resolve(v.url)
    })
  })
  try{
    const result=await assemble(url,choose,(n,total,size)=>{
      $('progress').value=n/total
      status('已合併 '+n+' / '+total+' 段 · '+(size/1048576).toFixed(1)+' MB，請保持此分頁開啟')
    },signal)
    const link=URL.createObjectURL(result.blob)
    const id=await chrome.downloads.download({url:link,filename:'PointSave-'+Date.now()+'.'+result.ext})
    status('已交給 Chrome，儲存完成前請保持此頁開啟')
    const timer=setInterval(async()=>{
      const [file]=await chrome.downloads.search({id})
      if(file?.state==='in_progress') return
      clearInterval(timer)
      URL.revokeObjectURL(link)
      status(file?.state==='complete'?'已完成下載':'下載已中斷')
    },700)
  }catch(e){status(signal.aborted?'已取消':e.message)}
  finally{$('#abort').parentElement.hidden=true;$('#choices').replaceChildren();$('progress').hidden=true}
}
async function init(){
  const key=location.hash.slice(1)
  if(!key) return
  const url=(await chrome.storage.session.get(key))[key]
  await chrome.storage.session.remove(key)
  if(url) await start(url)
}
init()
