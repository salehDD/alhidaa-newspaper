const SITE="https://alhidaa-v4.pages.dev";
const kinds=new Set(["view","engaged","like","dislike","save","rating","share"]);
const feedbackKinds=new Set(["helpful","clarification","new_information","deeper_understanding","more_details"]);
const pages=new Set(["home","article","space","research","essay"]);
const sources=new Set(["direct","search","facebook","instagram","x","whatsapp","tiktok","other","internal"]);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const article=/^[a-zA-Z0-9_-]{1,120}$/;
const MAX=1800;
const noCache={"cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const cors={...noCache,"access-control-allow-origin":SITE,"access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"Content-Type","vary":"Origin"};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function out(status=204,headers=cors){return new Response(null,{status,headers})}
async function smallJson(req){
 if(Number(req.headers.get("content-length"))>MAX||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let size=0,txt="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX){await reader.cancel();return null}txt+=decoder.decode(value,{stream:true})}txt+=decoder.decode();return JSON.parse(txt)}catch{return null}finally{reader.releaseLock()}
}
async function digest(s){let bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));return Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("")}
function device(ua){return /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?"tablet":/Mobile|iPhone|Android/i.test(ua)?"mobile":"desktop"}
async function collect(req,env){
 if(req.headers.get("origin")!==SITE)return out(403,noCache);
 if(req.method==="OPTIONS")return out();
 if(req.method!=="POST")return out(405);
 if(req.headers.get("dnt")==="1"||req.headers.get("sec-gpc")==="1"||req.cf?.botManagement?.verifiedBot===true)return out();
 let ua=req.headers.get("user-agent")||"";if(/bot|crawler|spider|headless|facebookexternalhit|slurp|preview/i.test(ua))return out();
 let b=await smallJson(req);if(!b||typeof b!=="object"||!uuid.test(b.eid||"")||!uuid.test(b.sid||"")||(!kinds.has(b.kind)&&!feedbackKinds.has(b.kind))||!pages.has(b.page)||!["ar","fr"].includes(b.lang))return out(400);
 const now=Date.now(),day=new Date(now).toISOString().slice(0,10),session=await digest(day+":"+b.sid);
 const id=typeof b.article==="string"&&article.test(b.article)?b.article:"";
 const country=/^[A-Z]{2}$/.test(req.cf?.country||"")?req.cf.country:"XX";
 const sec=b.kind==="engaged"?Math.max(1,Math.min(125,Math.round(Number(b.seconds)||0))):0;
 const rating=b.kind==="rating"?Math.max(1,Math.min(5,Math.round(Number(b.rating)||1))):0;
 if(b.kind==="engaged"&&!Number.isFinite(sec))return out(400);
 const recent=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM events WHERE session_day=? AND recorded_at>=?)+(SELECT COUNT(*) FROM reader_feedback WHERE session_day=? AND recorded_at>=?) AS n").bind(session,now-60000,session,now-60000).first();
 if(Number(recent?.n)>=25)return out(429);
 if(feedbackKinds.has(b.kind)){
  if(b.page!=="article")return out(400);
  await env.DB.prepare("INSERT OR IGNORE INTO reader_feedback(event_id,recorded_at,session_day,article_id,language,kind) VALUES(?,?,?,?,?,?)").bind(b.eid,now,session,id,b.lang,b.kind).run();
  return out();
 }
 await env.DB.prepare("INSERT OR IGNORE INTO events(event_id,recorded_at,day,session_day,kind,page,article_id,language,country,device,source,seconds,rating) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(b.eid,now,day,session,b.kind,b.page,id,b.lang,country,device(ua),sources.has(b.source)?b.source:"other",sec,rating).run();
 return out();
}
function decode64(s){
 let base=s.replace(/-/g,"+").replace(/_/g,"/");while(base.length%4)base+="=";
 return Uint8Array.from(atob(base),c=>c.charCodeAt(0));
}
async function authorized(req,env){
 try{
  if(!env.ACCESS_AUD||!env.ACCESS_TEAM_DOMAIN||!env.ADMIN_EMAIL)return false;
  const token=req.headers.get("cf-access-jwt-assertion");if(!token||token.length>10000)return false;
  const parts=token.split(".");if(parts.length!==3)return false;
  const head=JSON.parse(new TextDecoder().decode(decode64(parts[0]))),p=JSON.parse(new TextDecoder().decode(decode64(parts[1])));
  const issuer="https://"+env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//,"").replace(/\/$/,"");
  if(head.alg!=="RS256"||typeof head.kid!=="string"||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(env.ACCESS_AUD)||!Number.isFinite(p.exp)||p.exp<=Date.now()/1000|| (p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>Date.now()/1000+5))||String(p.email||"").toLowerCase()!==env.ADMIN_EMAIL.toLowerCase())return false;
  let cert=await fetch(issuer+"/cdn-cgi/access/certs",{cf:{cacheTtl:300}});if(!cert.ok)return false;
  let jwk=(await cert.json()).keys?.find(k=>k.kid===head.kid&&k.kty==="RSA");if(!jwk)return false;
  let key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode64(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
 }catch{return false}
}
const fmt=new Intl.NumberFormat("ar-MR",{maximumFractionDigits:0});
const labels={ar:"العربية",fr:"الفرنسية",mobile:"هاتف",tablet:"جهاز لوحي",desktop:"حاسوب",direct:"مباشر",search:"محركات البحث",facebook:"Facebook",instagram:"Instagram",x:"X",whatsapp:"WhatsApp",tiktok:"TikTok",other:"مصادر أخرى",internal:"داخلي",home:"الرئيسية",article:"التفاصيل",space:"المساحة",research:"البحث العلمي",essay:"المقالات",XX:"غير معروف",helpful:"مفيد",clarification:"يحتاج توضيحًا",new_information:"معلومة جديدة",deeper_understanding:"فهم أعمق",more_details:"أحتاج تفاصيل"};
function barRows(rows,key="name"){
 if(!rows.length)return '<p class="empty">لا توجد بيانات مسجلة في هذه الفترة.</p>';
 const max=Math.max(1,...rows.map(r=>Number(r.n)||0));
 return rows.map(r=>'<div class="barrow"><div class="barlabel"><span>'+esc(labels[r[key]]||r[key])+'</span><b>'+fmt.format(r.n)+'</b></div><div class="track"><i style="width:'+Math.round(Number(r.n)/max*100)+'%"></i></div></div>').join("");
}
async function stats(env,days){
 const now=Date.now(),start=Date.parse(new Date(now).toISOString().slice(0,10)+"T00:00:00Z")-(days-1)*86400000;
 const pr=(s,...a)=>env.DB.prepare(s).bind(...a);
 const queries=[
 pr("SELECT COUNT(CASE WHEN kind='view' THEN 1 END) AS views, COUNT(DISTINCT CASE WHEN kind='view' THEN session_day END) AS sessions, COUNT(CASE WHEN kind='view' AND page='article' THEN 1 END) AS articles, SUM(CASE WHEN kind='engaged' THEN seconds ELSE 0 END) AS seconds, AVG(CASE WHEN kind='rating' THEN rating END) AS avg_rating, COUNT(CASE WHEN kind='rating' THEN 1 END) AS ratings FROM events WHERE recorded_at>=?",start),
 pr("SELECT COUNT(DISTINCT session_day) AS n FROM events WHERE recorded_at>=?",now-300000),
 pr("SELECT kind AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind IN ('like','dislike','save','share','rating') GROUP BY kind",start),
 pr("SELECT day AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' GROUP BY day ORDER BY day",start),
 pr("SELECT language AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' GROUP BY language ORDER BY n DESC",start),
 pr("SELECT country AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' GROUP BY country ORDER BY n DESC LIMIT 12",start),
 pr("SELECT device AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' GROUP BY device ORDER BY n DESC",start),
 pr("SELECT source AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' GROUP BY source ORDER BY n DESC",start),
 pr("SELECT article_id AS name,COUNT(*) AS n FROM events WHERE recorded_at>=? AND kind='view' AND page='article' AND article_id<>'' GROUP BY article_id ORDER BY n DESC LIMIT 12",start),
 pr("SELECT kind AS name,COUNT(*) AS n FROM reader_feedback WHERE recorded_at>=? GROUP BY kind",start),
 pr("SELECT article_id AS name,COUNT(*) AS n FROM reader_feedback WHERE recorded_at>=? AND kind IN ('clarification','more_details') AND article_id<>'' GROUP BY article_id ORDER BY n DESC LIMIT 12",start)
 ];
 const result=await env.DB.batch(queries);
 const [summary,live,interactions,trend,languages,countries,devices,referrals,articles,feedback,needsDetails]=result.map(x=>x.results||[]);
 return {summary:summary[0]||{},live:live[0]?.n||0,interactions,trend,languages,countries,devices,referrals,articles,feedback,needsDetails};
}
function dashboard(data,days){
 const s=data.summary,counts=Object.fromEntries(data.interactions.map(x=>[x.name,x.n])),n=x=>fmt.format(Number(x)||0);
 const feedback=Object.fromEntries(data.feedback.map(x=>[x.name,x.n])),total=[...Object.values(counts),...Object.values(feedback)].reduce((a,b)=>a+Number(b),0),avg=s.views?Math.round(Number(s.seconds||0)/Number(s.views)):0;
 function metric(label,value,desc){return '<section class="metric"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><p>'+esc(desc)+'</p></section>'}
 const dates=days===1?"اليوم":days===7?"آخر 7 أيام":days===30?"آخر 30 يومًا":"آخر 90 يومًا";
 const filters=[1,7,30,90].map((d,i)=>'<a class="'+(d===days?'active':'')+'" href="/?days='+d+'">'+["اليوم","7 أيام","30 يومًا","90 يومًا"][i]+'</a>').join("");
 const top=data.articles.length?data.articles.map(r=>'<li><a href="'+SITE+'/article.html?lang=ar&amp;id='+encodeURIComponent(r.name)+'" target="_blank" rel="noopener noreferrer">'+esc(r.name)+'</a><b>'+n(r.n)+'</b></li>').join(""):'<li class="empty">لم تُسجل قراءات بعد.</li>';
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>ALHIDAA Analytics | الإدارة</title><style>'+
 ':root{color-scheme:dark;--ink:#f4f2ff;--muted:#b4b3d2;--line:#ffffff22;--accent:#ada5ff}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 85% 0,#37306c,transparent 55%),radial-gradient(ellipse at 0 60%,#22355a,transparent 54%),#0d1025;color:var(--ink);font-family:system-ui,-apple-system,sans-serif;min-height:100dvh}main{max-width:1150px;margin:auto;padding:calc(28px + env(safe-area-inset-top)) 20px calc(34px + env(safe-area-inset-bottom))}header{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:24px}.brand{display:flex;align-items:center;gap:13px}.mark{display:grid;place-items:center;width:58px;height:58px;border:1px solid #fff7;border-radius:20px;background:linear-gradient(145deg,#b9a9ff66,#637ddd44);font-size:36px;box-shadow:inset 0 1px 7px #ffffff40}.brand h1{font-size:22px;margin:0}.muted,p,small{color:var(--muted)}.brand p{margin:5px 0;font-size:12px}.controls{display:flex;flex-wrap:wrap;gap:7px}a{color:inherit}.controls a{padding:9px 14px;border:1px solid var(--line);border-radius:99px;text-decoration:none;background:#ffffff10;font-size:13px}.controls .active{background:#8a7edf55;border-color:#c8c1ff77}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0}.metric,.panel{padding:18px;border:1px solid var(--line);border-radius:22px;background:linear-gradient(145deg,#ffffff13,#ffffff05);box-shadow:inset 0 1px 0 #ffffff35,0 12px 30px #0002;backdrop-filter:blur(20px)}.metric strong{display:block;font-size:clamp(26px,4vw,39px);font-weight:670;margin:9px 0;font-variant-numeric:tabular-nums}.metric p{font-size:11px;line-height:1.6;margin:0}.panel h2{font-size:16px;margin:0 0 18px}.panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.full{grid-column:1/-1}.barrow{margin:12px 0}.barlabel{display:flex;justify-content:space-between;gap:10px;font-size:12px;margin-bottom:7px}.track{height:7px;background:#ffffff13;border-radius:99px;overflow:hidden}.track i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#6587db,#a99af4)}.pill{font-size:12px;color:#9be8cb}.empty{font-size:13px;color:var(--muted)}ul{list-style:none;padding:0;margin:0}li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);font-size:13px}li a{overflow-wrap:anywhere;text-decoration:none}footer{color:var(--muted);font-size:12px;line-height:1.8;padding:20px 0}@media(max-width:740px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.panels{grid-template-columns:1fr}.full{grid-column:auto}.metric,.panel{padding:15px}}@media(max-width:340px){.metrics{grid-template-columns:1fr}}</style></head><body><main><header><div class="brand"><span class="mark">حِ</span><div><h1>ALHIDAA Analytics</h1><p>لوحة الإحصاءات الخاصة بالإدارة · '+esc(dates)+'</p></div></div><nav class="controls" aria-label="الفترة">'+filters+'<a href="/?days='+days+'">تحديث</a></nav></header><div class="pill">● '+n(data.live)+' جلسة نشطة تقريبًا خلال آخر 5 دقائق</div><div class="metrics">'+metric("مشاهدات الصفحات",n(s.views),"كل فتح مسجل لصفحة الصحيفة")+metric("الجلسات اليومية",n(s.sessions),"تقدير للجلسات، وليس أشخاصًا فريدين")+metric("قراءات الأخبار",n(s.articles),"فتح صفحات تفاصيل الأخبار")+metric("التفاعلات",n(total),"عمليات التفاعل المسجلة")+metric("متوسط الوقت المرصود",avg?n(avg)+" ث":"—","الثواني النشطة لكل مشاهدة تقريبًا")+metric("مفيد",n(feedback.helpful),"مرات اختيار مفيد في تفاصيل الخبر")+metric("المشاركة",n(counts.share),"محاولات مشاركة / نسخ رابط")+metric("الحفظ",n(counts.save),"مرات اختيار الحفظ")+'</div><div class="panels"><section class="panel full"><h2>الزيارات حسب اليوم (UTC)</h2>'+barRows(data.trend)+'</section><section class="panel"><h2>اللغات</h2>'+barRows(data.languages)+'</section><section class="panel"><h2>الأجهزة</h2>'+barRows(data.devices)+'</section><section class="panel"><h2>الدول (مشاهدات)</h2>'+barRows(data.countries)+'</section><section class="panel"><h2>مصادر الوصول (مشاهدات)</h2>'+barRows(data.referrals)+'</section><section class="panel full"><h2>الأخبار الأكثر قراءة</h2><ul>'+top+'</ul></section><section class="panel full"><h2>ملاحظات القرّاء والقيمة الصحفية</h2>'+barRows([...feedbackKinds].map(name=>({name,n:feedback[name]||0})))+'<p class="muted">عدد الاختيارات المسجلة، لا عدد القرّاء. تُسجَّل الاختيارات الإيجابية فقط ولا تُحتسب الإلغاءات كاختيارات جديدة.</p></section><section class="panel full"><h2>مواد طلب القرّاء فيها توضيحًا أو تفاصيل إضافية</h2><ul>'+(data.needsDetails.length?data.needsDetails.map(r=>'<li><a href="'+SITE+'/article.html?lang=ar&amp;id='+encodeURIComponent(r.name)+'" target="_blank" rel="noopener noreferrer">'+esc(r.name)+'</a><b>'+n(r.n)+'</b></li>').join(""):'<li class="empty">لا توجد طلبات مسجلة بعد.</li>')+'</ul></section><section class="panel full"><h2>التفاعلات القديمة (قبل التحديث)</h2><ul><li>إعجاب <b>'+n(counts.like)+'</b></li><li>عدم إعجاب <b>'+n(counts.dislike)+'</b></li><li>التقييمات السابقة بالنجوم <b>'+n(counts.rating)+'</b></li><li>متوسط التقييم السابق <b>'+(s.avg_rating?Number(s.avg_rating).toFixed(1)+" / 5":"—")+'</b></li></ul></section></div><footer>بيانات حقيقية منذ بدء التسجيل فقط. لا يُخزَّن عنوان IP أو اسم أو ملف تعريف ارتباط، وتُحذف سجلات القياس بعد 90 يومًا. القياس يستبعد من أوقفوه والمتصفحات التي ترسل إشارات عدم التتبع، وقد يتأثر بحجب الطلبات. الجلسات اليومية تقديرية؛ ومحاولات المشاركة لا تثبت وصول المشاركة إلى الطرف الآخر.</footer></main></body></html>';
}
const adminHeaders={...noCache,"content-type":"text/html; charset=utf-8","x-robots-tag":"noindex, nofollow","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","permissions-policy":"camera=(), microphone=(), geolocation=()"};
export default {
 async fetch(req,env){
  try{
   let url=new URL(req.url);
   if(env.MODE==="collector"){
    if(url.pathname!=="/collect")return out(404,noCache);
    return await collect(req,env);
   }
   if(env.MODE!=="admin"||req.method!=="GET"||url.pathname!=="/")return out(404,noCache);
   if(!await authorized(req,env))return new Response("Access required — ALHIDAA administration only",{status:403,headers:{...noCache,"content-type":"text/plain; charset=utf-8","x-robots-tag":"noindex"}});
   let days=Number(url.searchParams.get("days")||7);if(![1,7,30,90].includes(days))days=7;
   return new Response(dashboard(await stats(env,days),days),{headers:adminHeaders});
  }catch{if(env.MODE==="collector")return out(503,cors);return new Response("تعذر تحميل الإحصاءات مؤقتًا.",{status:503,headers:adminHeaders})}
 },
 async scheduled(_controller,env,ctx){if(env.MODE==="collector")ctx.waitUntil(env.DB.batch([env.DB.prepare("DELETE FROM events WHERE recorded_at<?").bind(Date.now()-90*86400000),env.DB.prepare("DELETE FROM reader_feedback WHERE recorded_at<?").bind(Date.now()-90*86400000)]));}
};
