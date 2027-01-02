const CACHE="alhidaa-v4-quiet-reading-61";
const scope=new URL(self.registration.scope);
const assets=["./quiet-reading.css?v=20270102-quiet-1","./alhidaa-motion.js?v=15.1.0-1","./alhidaa-components.css?v=20270101-shadcn-2","./alhidaa-components.js?v=20270101-shadcn-1","./tool-pages.css?v=20270101-1","./depth-components.css?v=20270102-quiet-1","./organic-glass.css?v=20270101-clear-glass-3","./organic-glass.js?v=20270101-motion-1","./podcast.css?v=20261231-1","./podcast-catalog.js?v=20261231-1","./podcast.js?v=20261231-1","./screen-fit.css?v=20261230-1","./saved.html","./reader-interactions.js?v=20270101-reader-motion-1","./reader-interactions.css?v=20270101-reader-motion-1","./","./index.html","./article.html","./about.html","./privacy.html","./navigation-memory.js?v=20270101-unified-motion-1","./motion-system.css?v=20270101-motion-1","./theme.js?v=20270102-quiet-1","./research.html","./manifest.webmanifest","./alhidaa-glass-32.png","./alhidaa-glass-180.png","./alhidaa-glass-192.png","./alhidaa-glass-512.png","./news-2026-12-21.js?v=20261227-photo-review-2","./news-2026-12-24-afternoon.js?v=20261224-dhar-report","./stories-catalog.js?v=20270101-economy-cover","./images/alhidaa-economy-2027-cover.webp","./bulletin-recordings.js?v=20261222-1","./bulletin-player.js?v=20270101-organic-orb-1","./space.html","./selected-opinion.css?v=20261230-2","./opinion.html","./author-mahmoud-mohieldin-202206.png","./alhidaa-history.css","./alhidaa-history.js","./space-nav.js?v=20261227-space","./essay-1956.html","./content-share.css?v=20261222-1","./alhidaa-qr.js?v=20261222-1","./content-share.js?v=20261222-1"];

// Refresh each asset without trusting the browser's old HTTP cache. An optional
// asset failure must not prevent the updated worker from replacing its predecessor.
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE);
      await Promise.allSettled(assets.map(async path=>{
        const request=new Request(new URL(path,scope),{cache:"reload"});
        const response=await fetch(request);
        if(response.ok)await cache.put(request,response);
      }));
    }catch{}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    try{
      const keys=await caches.keys();
      await Promise.all(keys.filter(key=>key.startsWith("alhidaa-v4-")&&key!==CACHE).map(key=>caches.delete(key)));
    }catch{}
    await self.clients.claim();
  })());
});

async function storeFresh(request,response){
  // Cache Storage can fail even when the network is healthy (e.g. quota).
  if(response.ok)try{const cache=await caches.open(CACHE);await cache.put(request,response.clone());}catch{}
}
async function offlineExact(request){
  try{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(request);
    if(cached)return cached;
  }catch{}
  // Never substitute the homepage for a missing article, image or script.
  return new Response("Offline — contenu indisponible / المحتوى غير متاح دون اتصال",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
}
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET"||request.headers.has("range"))return;
  const url=new URL(request.url);
  // Native audio streaming needs the original HTTP range response, especially on Safari.
  if(/\/bulletin-[a-z0-9-]+\.mp3$/i.test(url.pathname))return;
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||
     url.pathname.startsWith("/api/")||url.pathname.startsWith(new URL("./api/",scope).pathname))return;
  // Network first for all V4 assets, especially HTML and JavaScript. The current
  // release's exact cached URL is used only if the network request fails.
  // API responses and cross-origin images are not intercepted.
  event.respondWith((async()=>{
    try{
      const response=await fetch(request,{cache:"no-store"});
      await storeFresh(request,response);
      return response;
    }catch{return offlineExact(request);}
  })());
});
