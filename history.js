// Preview and source page of each download. Chrome's own list has neither.
async function remember(id,{thumb,site}={}){
  if(typeof thumb!=='string'||!/^(https?:\/\/|data:image\/(jpeg|png);)/.test(thumb)||thumb.length>60000) thumb=''
  await chrome.storage.local.set({['download-'+id]:{thumb,site:String(site||'').slice(0,100)}})
  const number=key=>Number(key.slice(9))
  const keys=Object.keys(await chrome.storage.local.get()).filter(key=>key.startsWith('download-'))
  await chrome.storage.local.remove(keys.sort((a,b)=>number(b)-number(a)).slice(200))
}
