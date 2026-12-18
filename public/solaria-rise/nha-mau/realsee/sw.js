/* Static replay of the owner's downloaded tours. No proxy or remote fetch. */
/* Revision 20261217-v8: remove original branding and promotional controls. */
const BASE=new URL('./',self.location).pathname,manifests=new Map();
const folders=['can-studio','can-2pn'];
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function manifest(folder){
 if(!manifests.has(folder))manifests.set(folder,fetch(BASE+folder+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('manifest');return r.json()}).then(d=>{
  d.exact=new Map();d.urls=new Map();d.paths=new Map();
  for(const e of d.entries){d.exact.set(e.method+' '+e.url+' '+e.post,e);if(!d.urls.has(e.url))d.urls.set(e.url,e);if(!d.paths.has(e.url.split('?')[0]))d.paths.set(e.url.split('?')[0],e)}return d;
 }).catch(e=>{manifests.delete(folder);throw e}));return manifests.get(folder);
}
const folderFrom=url=>folders.find(f=>new URL(url).pathname.startsWith(BASE+f+'/'));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(u.origin!==self.location.origin){event.respondWith(new Response('',{status:403}));return}
 if(u.pathname.startsWith(BASE+'assets/')||u.pathname===BASE+'sw.js'||u.pathname===BASE+'index.html'||u.pathname===BASE||folders.some(f=>u.pathname===BASE+f+'.json'))return;
 event.respondWith(replay(event));
});
async function replay(event){
 const req=event.request,u=new URL(req.url),client=await self.clients.get(event.clientId);
 const folder=folderFrom(req.url)||(client&&folderFrom(client.url));
 if(!folder)return fetch(req);
 let rest=u.pathname.startsWith(BASE+folder+'/')?u.pathname.slice((BASE+folder).length):u.pathname;
 if(rest.includes('rumt-sg.com')||rest.endsWith('/get-ip-country'))return Response.json({});
 try{
  const d=await manifest(folder);
  const url=rest.startsWith('/_h/')?'https://'+rest.slice(4)+u.search:(rest==='/'?d.root:new URL(rest+u.search,d.root).href);
  let post='';if(req.method==='POST')post=await req.text();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(post)))).map(b=>b.toString(16).padStart(2,'0')).join('');
  const e=d.exact.get(req.method+' '+url+' '+hash)||d.urls.get(url)||d.paths.get(url.split('?')[0]);
  if(!e)return new Response('Nội dung chưa có trong bản lưu.',{status:404});
  const asset=await fetch(BASE+'assets/'+e.asset);if(!asset.ok)return asset;
  const headers=new Headers({'Content-Type':e.mime,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});
  if(e.mime.includes('text/html'))headers.set('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:");
  return new Response(asset.body,{status:e.status,headers});
 }catch(e){return new Response('Chưa tải được tour. Vui lòng thử lại.',{status:503});}
}
