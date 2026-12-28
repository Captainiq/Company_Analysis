// build_pages.py substitutes the release digest and explicit public shell URLs.
const prefix='panapetty-shell:'+self.registration.scope+':';
const version=prefix+'__RELEASE__';
const files=__SHELL_URLS__;
const urls=new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    [...urls].map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'}))
  )));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('authorization')||request.headers.has('range'))return;
  const url=new URL(request.url);
  if(request.mode==='navigate'&&[self.registration.scope,self.registration.scope+'index.html'].includes(url.origin+url.pathname)){
    url.href=self.registration.scope+'index.html';
  }
  if(!urls.has(url.href))return;
  event.respondWith((async()=>{
    try{
      const result=await fetch(request);
      if(result.status<500)return result;
      return await caches.match(url.href,{cacheName:version})||result;
    }catch(error){
      const saved=await caches.match(url.href,{cacheName:version});
      if(saved)return saved;
      throw error;
    }
  })());
});
