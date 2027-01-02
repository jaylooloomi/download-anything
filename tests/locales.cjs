// Every language has the same messages and placeholders, and code uses no unknown key.
const {readFileSync,readdirSync}=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
const root=path.join(__dirname,'..')
const read=file=>readFileSync(path.join(root,file),'utf8')
const all=Object.fromEntries(readdirSync(path.join(root,'_locales')).map(l=>[l,JSON.parse(read('_locales/'+l+'/messages.json'))]))
assert.deepEqual(Object.keys(all).sort(),['en','ja','ko','zh_CN','zh_TW'])
const slots=text=>(text.match(/\$\d/g)||[]).sort()
for(const [lang,messages] of Object.entries(all)){
  assert.deepEqual(Object.keys(messages),Object.keys(all.en),lang)
  for(const [key,{message}] of Object.entries(messages)){
    assert.ok(message.trim(),lang+' '+key)
    assert.deepEqual(slots(message),slots(all.en[key].message),lang+' '+key)
  }
  assert.ok(messages.appName.message.length<=75&&messages.appDescription.message.length<=132,lang)
}
const sources=readdirSync(path.join(root,'src'),{recursive:true}).filter(f=>/\.(js|html)$/.test(f)).map(f=>'src/'+f)
assert.ok(sources.length>20)
for(const file of ['manifest.json',...sources]){
  const source=read(file)
  for(const [,key] of source.matchAll(/\bt\('(\w+)'|data-i18n(?:-[\w-]+)?="(\w+)"|__MSG_(\w+)__/g).map(m=>[0,m[1]||m[2]||m[3]])) assert.ok(all.en[key],file+' '+key)
  assert.doesNotMatch(source,/[\u4e00-\u9fff]/,file+' has untranslated text')
}
console.log('Locales passed:',Object.keys(all.en).length,'messages in 5 languages.')
