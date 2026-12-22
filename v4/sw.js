/* ALHIDAA V4 — live-first navigation, 22 December 2026.
 * Do not precache editorial HTML or serve old news as if it were current. */
const scope = new URL(self.registration.scope);
const prefix = "alhidaa-v4-";
const freshnessParameter = "_alhidaa_fresh";
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith(prefix)).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
function freshURL(url) {
  const next = new URL(url.href);
  next.searchParams.set(freshnessParameter, Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8));
  return next.href;
}
function offlinePage() {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الحِداء — لا يوجد اتصال</title><style>body{font:16px system-ui;background:#14162d;color:#f5f3ff;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:28rem;text-align:center;padding:25px}button{font:inherit;padding:12px 22px;border:1px solid #b9b3ff;background:#2e3157;color:white;border-radius:20px;cursor:pointer}</style><main><h1>الحِداء</h1><p>يتعذّر جلب آخر الأخبار الآن. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.</p><p lang="fr" dir="ltr">Impossible de charger les dernières actualités. Vérifiez votre connexion puis réessayez.</p><button type="button" onclick="location.reload()">إعادة المحاولة · Réessayer</button></main></html>`, {status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Retry-After":"30"}});
}
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const navigation = request.mode === "navigate";
  const editorial = navigation || url.pathname.endsWith("/") || /\.(?:html?|json|js|css|webmanifest)$/i.test(url.pathname);
  if (!editorial) return; // Images and fonts keep normal HTTP caching for performance.
  const target = freshURL(url);
  const fresh = fetch(target, {cache:"no-store",credentials:request.credentials,headers:request.headers,redirect:"follow"});
  event.respondWith(navigation ? fresh.catch(() => offlinePage()) : fresh);
});
