import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const handlers={};
const entries=new Map([['/index.html',new Response('APP')]]);
const key=r=>typeof r==='string'?r:new URL(r.url).pathname;
const cache={match:async r=>entries.get(key(r))?.clone(),put:async(r,v)=>{entries.set(key(r),v)},addAll:async()=>{}};
const calls=[];
vm.runInNewContext(fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),{
 self:{addEventListener:(name,fn)=>{handlers[name]=fn},location:{origin:'http://local.test'},skipWaiting(){},clients:{claim:async()=>{}}},
 caches:{open:async()=>cache,match:cache.match,keys:async()=>[]},URL,Response,
 fetch:async r=>{calls.push(key(r));return new Response(key(r)==='/pesquisa.html'?'REPORT':'APP');}
});
async function navigate(path){
 let promise;
 handlers.fetch({request:{method:'GET',url:'http://local.test'+path,mode:'navigate'},respondWith:p=>{promise=p}});
 assert.ok(promise);return (await promise).text();
}
assert.equal(await navigate('/pesquisa.html'),'REPORT');
assert.equal(await (await cache.match('/index.html')).text(),'APP','O relatório não pode substituir a página inicial no cache.');
assert.equal(await navigate('/'),'APP');
let apiPromise;
handlers.fetch({request:{method:'GET',url:'http://local.test/api/cloud?action=health',mode:'cors'},respondWith:p=>{apiPromise=p}});
await apiPromise;
assert.ok(calls.includes('/api/cloud'));
assert.equal(entries.has('/api/cloud'),false);
console.log('OK: relatório e aplicação têm caches separados; API não é armazenada.');
