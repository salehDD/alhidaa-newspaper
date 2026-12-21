const ADMIN_HTML = "<!doctype html>\n<html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#101126\"><title>غرفة التحرير | الحِداء</title>\n<style>\n:root{color-scheme:dark;--bg:#0c0d1c;--panel:#17192e;--line:#ffffff20;--muted:#aaaac4;--violet:#9e91ff;--text:#f6f4ff}\n*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 12% 0,#29254b 0,transparent 35%),var(--bg);color:var(--text);font-family:system-ui,-apple-system,\"IBM Plex Sans Arabic\",sans-serif}\nheader{position:sticky;top:0;z-index:2;padding:17px max(18px,calc((100% - 1180px)/2));display:flex;align-items:center;justify-content:space-between;gap:12px;background:#101126dd;backdrop-filter:blur(20px);border-bottom:1px solid var(--line)}\n.brand{display:flex;align-items:center;gap:12px}.mark{display:grid;place-items:center;width:42px;height:42px;border:1px solid #ffffff55;border-radius:15px;background:linear-gradient(140deg,#ffffff45,#a69aff30);font-size:26px}.brand strong{font-size:18px}.brand small{display:block;color:var(--muted);font-size:11px}\nmain{max-width:1180px;margin:28px auto;padding:0 18px}.topline{display:flex;justify-content:space-between;align-items:end;gap:16px;margin-bottom:18px}.topline h1{margin:0;font-size:25px}.topline p{margin:5px 0 0;color:var(--muted);font-size:12px}\n.grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(300px,.75fr);gap:18px}.panel{border:1px solid var(--line);border-radius:22px;padding:19px;background:linear-gradient(145deg,#ffffff12,#ffffff05 60%,#a99aff10);box-shadow:0 18px 55px #0003}.panel h2{font-size:17px;margin:0 0 15px}\n.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 0;border-top:1px solid var(--line)}.row:first-of-type{border-top:0}.row strong{display:block;font-size:13px;line-height:1.6}.row small{display:block;color:var(--muted);font-size:11px;margin-top:3px}\nlabel{display:block;font-size:12px;color:#d8d4f4;margin:12px 0 6px}input,textarea,select{width:100%;border:1px solid #ffffff27;border-radius:12px;padding:11px 12px;background:#0c0e20;color:var(--text);font:inherit;font-size:13px;outline:none}textarea{min-height:105px;resize:vertical;line-height:1.8}input:focus,textarea:focus,select:focus{border-color:var(--violet)}\n.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.full{grid-column:1/-1}.check{display:flex;align-items:center;gap:8px}.check input{width:auto}\nbutton{border:1px solid #ffffff35;border-radius:12px;padding:10px 14px;background:linear-gradient(135deg,#ffffff26,#ffffff0a 60%,#a69aff26);color:var(--text);font:inherit;font-size:12px;cursor:pointer}button.primary{background:linear-gradient(130deg,#8779e9,#5b65b7);border-color:#c4baff88}button:disabled{opacity:.5;cursor:wait}.actions{display:flex;gap:7px;flex-wrap:wrap}.status{font-size:11px;color:var(--muted);min-height:22px;margin-top:10px}.pill{display:inline-block;padding:4px 8px;border-radius:99px;background:#9e91ff20;color:#c7beff;font-size:10px}.empty{color:var(--muted);font-size:12px;padding:15px 0}\n@media(max-width:780px){.grid{grid-template-columns:1fr}.topline{align-items:start;flex-direction:column}.panel{padding:15px}.formgrid{grid-template-columns:1fr}.full{grid-column:auto}}\n</style></head>\n<body><header><div class=\"brand\"><span class=\"mark\">حِ</span><div><strong>الحِداء</strong><small>غرفة التحرير الرقمية</small></div></div><button id=\"refresh\">تحديث القائمة</button></header>\n<main><div class=\"topline\"><div><h1>لوحة التحرير</h1><p id=\"identity\">جارٍ التحقق من صلاحية الدخول…</p></div><span class=\"pill\">V4 · بيئة التحرير</span></div>\n<div class=\"grid\"><section class=\"panel\"><h2>المواد الصحفية</h2><div id=\"articles\"><p class=\"empty\">جارٍ تحميل المواد…</p></div><div class=\"status\" id=\"listStatus\"></div></section>\n<section class=\"panel\"><h2 id=\"formTitle\">إنشاء مادة صحفية</h2><form id=\"editor\"><input type=\"hidden\" id=\"articleId\">\n<div class=\"formgrid\">\n<div class=\"full\"><label for=\"title_ar\">العنوان بالعربية *</label><input id=\"title_ar\" required maxlength=\"240\"></div>\n<div class=\"full\"><label for=\"title_fr\">العنوان بالفرنسية</label><input id=\"title_fr\" maxlength=\"240\"></div>\n<div><label for=\"article_type\">نوع المادة</label><select id=\"article_type\"><option value=\"news\">خبر</option><option value=\"article\">مقال</option></select></div>\n<div><label for=\"category\">القسم</label><select id=\"category\"><option value=\"mauritania\">موريتانيا</option><option value=\"world\">العالم</option><option value=\"middleeast\">الشرق الأوسط</option><option value=\"maghreb\">المغرب العربي</option><option value=\"politics\">سياسة</option><option value=\"economy\">اقتصاد</option><option value=\"culture\">ثقافة</option><option value=\"sports\">رياضة</option></select></div>\n<div><label for=\"slug\">الرابط المختصر (اختياري)</label><input id=\"slug\" placeholder=\"يُنشأ تلقائياً\"></div>\n<div class=\"full\"><label for=\"cover_file\">رفع صورة من الهاتف أو الجهاز</label><input id=\"cover_file\" type=\"file\" accept=\"image/jpeg,image/png,image/webp,image/gif\"><div class=\"actions\" style=\"margin-top:8px\"><button type=\"button\" id=\"uploadCover\">رفع الصورة إلى مكتبة الحِداء</button><span id=\"uploadStatus\" class=\"status\"></span></div><label for=\"cover_image_url\">رابط الصورة أو مسارها المحفوظ</label><input id=\"cover_image_url\" type=\"text\" placeholder=\"يُملأ تلقائياً بعد الرفع أو أدخل رابطاً مباشراً\"><small style=\"display:block;color:var(--muted);margin-top:6px\">الحد الأقصى 8 MB. الصيغ: JPG وPNG وWebP وGIF.</small><img id=\"coverPreview\" alt=\"معاينة الصورة\" style=\"display:none;max-width:100%;max-height:190px;object-fit:cover;border-radius:12px;margin-top:10px\"></div>\n<div><label for=\"cover_image_alt_ar\">وصف الصورة بالعربية</label><input id=\"cover_image_alt_ar\"></div>\n<div><label for=\"cover_image_alt_fr\">Description de l’image</label><input id=\"cover_image_alt_fr\"></div>\n<div class=\"full\"><label for=\"excerpt_ar\">مقدمة الخبر بالعربية</label><textarea id=\"excerpt_ar\" style=\"min-height:70px\"></textarea></div>\n<div class=\"full\"><label for=\"excerpt_fr\">مقدمة الخبر بالفرنسية</label><textarea id=\"excerpt_fr\" style=\"min-height:70px\"></textarea></div>\n<div class=\"full\"><label for=\"body_ar\">نص المادة بالعربية *</label><textarea id=\"body_ar\" required style=\"min-height:180px\"></textarea></div>\n<div class=\"full\"><label for=\"body_fr\">Texte en français</label><textarea id=\"body_fr\" style=\"min-height:150px\"></textarea></div>\n<div><label for=\"source_name\">اسم المصدر</label><input id=\"source_name\"></div><div><label for=\"source_url\">رابط المصدر</label><input id=\"source_url\" type=\"url\"></div>\n<div class=\"full check\"><input id=\"featured\" type=\"checkbox\"><label for=\"featured\">إبراز المادة في الخبر الرئيسي</label></div>\n</div><div class=\"actions\" style=\"margin-top:15px\"><button class=\"primary\" type=\"submit\" id=\"save\">نشر المادة</button><button type=\"button\" id=\"reset\">مادة جديدة</button></div><div class=\"status\" id=\"formStatus\" role=\"status\"></div></form></section></div></main>\n<script>\nconst $=id=>document.getElementById(id);\nlet currentUser=null;\nasync function api(path,opts={}){const isForm=opts.body instanceof FormData;const r=await fetch(path,{...opts,headers:{...(isForm?{}:{\"content-type\":\"application/json\"}),...(opts.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok)throw new Error(d.error||(\"HTTP \"+r.status));return d}\nfunction esc(s){return String(s??\"\").replace(/[&<>\"']/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]))}\nasync function load(){ $(\"listStatus\").textContent=\"\";try{const me=await api(\"/api/admin/me\");currentUser=me.user;$(\"identity\").textContent=currentUser.display_name+\" · \"+currentUser.role;const data=await api(\"/api/admin/articles\");$(\"articles\").innerHTML=data.articles.length?data.articles.map(a=>'<div class=\"row\"><div><strong>'+esc(a.title_ar)+'</strong><small>'+esc(a.category_ar||\"دون تصنيف\")+' · '+esc(a.status||\"مسودة\")+'</small></div><div class=\"actions\"><button data-edit=\"'+esc(a.id)+'\">تحرير</button>'+(currentUser.role===\"admin\"&&a.status!==\"published\"?'<button class=\"primary\" data-publish=\"'+esc(a.id)+'\">نشر</button>':\"\")+'</div></div>').join(\"\"):'<p class=\"empty\">لا توجد مواد بعد. ابدأ بإنشاء أول مادة.</p>'}catch(e){$(\"identity\").textContent=\"تعذر التحقق من الدخول\";$(\"articles\").innerHTML='<p class=\"empty\">تعذر تحميل المواد. تحقق من تسجيل الدخول وصلاحيات التحرير.</p>';$(\"listStatus\").textContent=e.message}}\nfunction payload(){return {article_type: $(\"article_type\").value,cover_image_key:$(\"cover_image_url\").value.trim(),cover_image_alt_ar:$(\"cover_image_alt_ar\").value,cover_image_alt_fr:$(\"cover_image_alt_fr\").value,title_ar:$(\"title_ar\").value,title_fr:$(\"title_fr\").value,slug:$(\"slug\").value,category:$(\"category\").value,excerpt_ar:$(\"excerpt_ar\").value,excerpt_fr:$(\"excerpt_fr\").value,body_ar:$(\"body_ar\").value,body_fr:$(\"body_fr\").value,source_name:$(\"source_name\").value,source_url:$(\"source_url\").value,featured:$(\"featured\").checked}}\nfunction reset(){ $(\"editor\").reset();$(\"articleId\").value=\"\";$(\"formTitle\").textContent=\"إنشاء مادة صحفية\";$(\"save\").textContent=\"نشر المادة\";$(\"formStatus\").textContent=\"\";$(\"uploadStatus\").textContent=\"\";showCover();$(\"formTitle\").scrollIntoView({behavior:\"smooth\",block:\"start\"});setTimeout(()=> $(\"title_ar\").focus({preventScroll:true}),350)}\n$(\"editor\").addEventListener(\"submit\",async e=>{e.preventDefault();if(!currentUser||currentUser.role!==\"admin\"){$(\"formStatus\").textContent=\"النشر متاح لحساب المدير فقط.\";return}if(!$ (\"editor\").reportValidity())return;$ (\"save\").disabled=true;$ (\"formStatus\").textContent=\"جارٍ حفظ المادة ونشرها…\";try{const id=$(\"articleId\").value;const result=await api(id?\"/api/admin/articles/\"+id:\"/api/admin/articles\",{method:id?\"PUT\":\"POST\",body:JSON.stringify(payload())});const articleId=result.id||id;if(!articleId)throw new Error(\"لم يُرجع الخادم رقم المادة\");await api(\"/api/admin/articles/\"+articleId+\"/publish\",{method:\"POST\",body:\"{}\"});reset();$(\"formStatus\").textContent=\"تم نشر المادة بنجاح.\";await load()}catch(err){$(\"formStatus\").textContent=\"تعذر النشر: \"+err.message}finally{$(\"save\").disabled=false}});$(\"articles\").addEventListener(\"click\",async e=>{const edit=e.target.closest(\"[data-edit]\"),pub=e.target.closest(\"[data-publish]\");if(edit){try{const d=await api(\"/api/admin/articles\");const a=d.articles.find(x=>x.id===edit.dataset.edit);if(!a)return;$(\"articleId\").value=a.id;for(const k of [\"title_ar\",\"title_fr\",\"excerpt_ar\",\"excerpt_fr\",\"body_ar\",\"body_fr\",\"source_name\",\"source_url\",\"slug\",\"cover_image_alt_ar\",\"cover_image_alt_fr\"])$(k).value=a[k]||\"\";$(\"category\").value=a.category||\"mauritania\";$(\"article_type\").value=a.article_type||\"news\";$(\"cover_image_url\").value=a.cover_image_key||\"\";showCover();$(\"featured\").checked=!!a.featured;$(\"formTitle\").textContent=\"تحرير المادة\";$(\"save\").textContent=\"نشر التعديلات\";window.scrollTo({top:document.body.scrollHeight,behavior:\"smooth\"})}catch(err){$(\"listStatus\").textContent=err.message}}if(pub){if(!confirm(\"هل تريد نشر هذه المادة الآن؟\"))return;try{await api(\"/api/admin/articles/\"+pub.dataset.publish+\"/publish\",{method:\"POST\",body:\"{}\"});await load()}catch(err){$(\"listStatus\").textContent=\"تعذر النشر: \"+err.message}}});\nfunction showCover(){const u=$(\"cover_image_url\").value.trim(),p=$(\"coverPreview\");if(u){p.src=u.startsWith(\"/\")?location.origin+u:u;p.style.display=\"block\";p.onerror=()=>{p.style.display=\"none\"}}else{p.removeAttribute(\"src\");p.style.display=\"none\"}}$(\"cover_image_url\").addEventListener(\"input\",showCover);$(\"uploadCover\").addEventListener(\"click\",async()=>{const file=$(\"cover_file\").files[0];if(!file){$(\"uploadStatus\").textContent=\"اختر صورة أولاً.\";return}if(file.size>8*1024*1024){$(\"uploadStatus\").textContent=\"حجم الصورة يتجاوز 8 MB.\";return}$(\"uploadCover\").disabled=true;$(\"uploadStatus\").textContent=\"جارٍ رفع الصورة…\";try{const fd=new FormData();fd.append(\"file\",file);const d=await api(\"/api/admin/media\",{method:\"POST\",body:fd});$(\"cover_image_url\").value=d.url;showCover();$(\"uploadStatus\").textContent=\"تم رفع الصورة وحفظها في مكتبة الحِداء.\"}catch(e){$(\"uploadStatus\").textContent=\"فشل الرفع: \"+e.message}finally{$(\"uploadCover\").disabled=false}});$(\"refresh\").onclick=load;$(\"reset\").onclick=reset;load();\n</script></body></html>";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const cors = (request, env) => {
  const origin = request.headers.get("Origin") || "";
  const allowedOrigins = (env.PUBLIC_ORIGIN || "").split(",").map(x=>x.trim()).filter(Boolean);
  const allowed = allowedOrigins.includes(origin) || origin.endsWith(".alhidaa-v4.pages.dev");
  return {
    "access-control-allow-origin": allowed ? origin : "",
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  };
};
function response(data, status=200, headers={}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}
function slugify(value) {
  return String(value || "").trim().toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 120);
}
function id() { return crypto.randomUUID(); }
async function accessIdentity(request, env) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const decode = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0))));
    const header = decode(parts[0]), claims = decode(parts[1]);
    if (header.alg !== "RS256" || claims.aud?.includes?.(env.ACCESS_AUD) !== true) return null;
    const issuer = "https://" + env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//,"").replace(/\/$/,"");
    if (claims.iss !== issuer || claims.exp * 1000 <= Date.now() || claims.nbf * 1000 > Date.now()) return null;
    const certs = await fetch(issuer + "/cdn-cgi/access/certs").then(r=>r.json());
    const jwk = certs.keys?.find(k=>k.kid===header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const signed = new TextEncoder().encode(parts[0]+"."+parts[1]);
    const sig = Uint8Array.from(atob(parts[2].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,sig,signed)) return null;
    return { email: String(claims.email || "").toLowerCase(), name: claims.name || claims.email || "" };
  } catch { return null; }
}
async function requireEditor(request, env, adminOnly=false) {
  const identity = await accessIdentity(request, env);
  if (!identity?.email) return null;
  const user = await env.DB.prepare("SELECT id,email,display_name,role,status FROM editor_users WHERE email=? AND status='active'").bind(identity.email).first();
  if (!user || (adminOnly && user.role !== "admin")) return null;
  return user;
}
const publicArticle = a => ({
  id:a.id, slug:a.slug, status:a.status, article_type:a.article_type || "news", updated_at:a.updated_at, title:a.title_ar, title_ar:a.title_ar, title_fr:a.title_fr,
  excerpt:a.excerpt_ar, excerpt_ar:a.excerpt_ar, excerpt_fr:a.excerpt_fr,
  body_ar:a.body_ar, body_fr:a.body_fr, category:a.category_slug,
  category_ar:a.category_ar, category_fr:a.category_fr, featured:!!a.featured,
  cover_image_url:a.cover_image_key ? ((a.cover_image_key.startsWith("https://") || a.cover_image_key.startsWith("http://")) ? a.cover_image_key : "https://alhidaa-v4-api.salehmedlemin125.workers.dev/media/"+encodeURIComponent(a.cover_image_key)) : null,
  cover_image_alt_ar:a.cover_image_alt_ar, cover_image_alt_fr:a.cover_image_alt_fr,
  source_name:a.source_name, source_url:a.source_url, published_at:a.published_at
});
const articleSelect = `SELECT a.*, c.slug AS category_slug,c.name_ar AS category_ar,c.name_fr AS category_fr
 FROM articles a LEFT JOIN categories c ON c.id=a.category_id`;
export default {
 async fetch(request, env) {
  const headers = cors(request,env);
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
  const url = new URL(request.url), path = url.pathname.replace(/\/$/,"") || "/";
  try {
   if (path === "/health") return response({ok:true,service:"alhidaa-v4-api"},200,headers);
   if ((path === "/admin" || path === "/admin/index.html") && request.method === "GET") return new Response(ADMIN_HTML,{headers:{...headers,"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
   if (path.startsWith("/media/") && request.method === "GET") {
    const key=decodeURIComponent(path.slice(7));
    if(!key || key.includes("..") || key.includes("\\") || key.startsWith("/"))return response({error:"invalid_media_key"},400,headers);
    const object=await env.MEDIA.get(key);
    if(!object)return response({error:"not_found"},404,headers);
    const h=new Headers(headers);
    h.set("content-type",object.httpMetadata?.contentType||"application/octet-stream");
    h.set("cache-control","public, max-age=86400, s-maxage=604800");
    h.set("etag",object.httpEtag);
    if(object.size<=8*1024*1024)return new Response(object.body,{headers:h});
    return new Response(object.body,{headers:h});
   }
   if (path === "/api/categories" && request.method === "GET") {
    const rows=await env.DB.prepare("SELECT slug,name_ar,name_fr FROM categories WHERE is_active=1 ORDER BY sort_order").all();
    return response({categories:rows.results},200,headers);
   }
   if (path === "/api/articles" && request.method === "GET") {
    const limit=Math.min(50,Math.max(1,Number(url.searchParams.get("limit")||20)));
    const category=url.searchParams.get("category");
    const featured=url.searchParams.get("featured")==="1";
    let sql=articleSelect+" WHERE a.status='published' AND (a.published_at IS NULL OR a.published_at<=CURRENT_TIMESTAMP)";
    const params=[];
    if(category){sql+=" AND c.slug=?";params.push(category);}
    if(featured)sql+=" AND a.featured=1";
    sql+=" ORDER BY COALESCE(a.published_at,a.created_at) DESC LIMIT ?";
    params.push(limit);
    const rows=await env.DB.prepare(sql).bind(...params).all();
    return response({articles:rows.results.map(publicArticle)},200,headers);
   }
   const articleMatch=path.match(/^\/api\/articles\/([^/]+)$/);
   if(articleMatch && request.method==="GET"){
    const row=await env.DB.prepare(articleSelect+" WHERE a.slug=? AND a.status='published'").bind(decodeURIComponent(articleMatch[1])).first();
    return row?response({article:publicArticle(row)},200,headers):response({error:"not_found"},404,headers);
   }
   if(path.startsWith("/api/admin/")){
    const adminOnly=path==="/api/admin/users" || path==="/api/admin/invitations";
    const user=await requireEditor(request,env,adminOnly);
    if(!user)return response({error:"unauthorized"},401,headers);
    if(path==="/api/admin/media" && request.method==="POST"){
     if(!env.MEDIA)return response({error:"media_storage_unavailable"},503,headers);
     const form=await request.formData(),file=form.get("file");
     if(!file || typeof file.arrayBuffer!=="function")return response({error:"image_file_required"},400,headers);
     const allowed={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
     const ext=allowed[file.type];
     if(!ext)return response({error:"unsupported_image_type"},415,headers);
     if(file.size<1 || file.size>8*1024*1024)return response({error:"image_too_large_max_8mb"},413,headers);
     const key="covers/"+new Date().toISOString().slice(0,10)+"/"+id()+"."+ext;
     await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"public, max-age=86400"}});
     await env.DB.prepare("INSERT INTO media(id,object_key,original_name,content_type,byte_size,uploaded_by,created_at) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP)").bind(id(),key,file.name||"image."+ext,file.type,file.size,user.id).run();
     await env.DB.prepare("INSERT INTO audit_log(id,actor_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(id(),user.id,"media.upload","media",key).run();
     return response({ok:true,key,url:"/media/"+encodeURIComponent(key),size:file.size,type:file.type},201,headers);
    }
    if(path==="/api/admin/me" && request.method==="GET")return response({user},200,headers);
    if(path==="/api/admin/articles" && request.method==="GET"){
     const rows=await env.DB.prepare(articleSelect+" ORDER BY a.updated_at DESC LIMIT 200").all();
     return response({articles:rows.results.map(publicArticle),total:rows.results.length},200,headers);
    }
    if(path==="/api/admin/articles" && request.method==="POST"){
     const b=await request.json();
     if(!b.title_ar?.trim()||!b.body_ar?.trim())return response({error:"title_ar_and_body_ar_required"},400,headers);
     const articleId=id(), slug=slugify(b.slug||b.title_ar);
     if(!slug)return response({error:"invalid_slug"},400,headers);
     const cat=await env.DB.prepare("SELECT id FROM categories WHERE slug=?").bind(b.category||"mauritania").first();
     const now=new Date().toISOString();
     await env.DB.prepare("INSERT INTO articles(id,slug,title_ar,title_fr,excerpt_ar,excerpt_fr,body_ar,body_fr,category_id,status,featured,article_type,cover_image_key,cover_image_alt_ar,cover_image_alt_fr,source_name,source_url,author_id,editor_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(articleId,slug,b.title_ar,b.title_fr||"",b.excerpt_ar||"",b.excerpt_fr||"",b.body_ar,b.body_fr||"",cat?.id||null,"draft",b.featured?1:0,b.article_type==="article"?"article":"news",b.cover_image_key||"",b.cover_image_alt_ar||"",b.cover_image_alt_fr||"",b.source_name||"",b.source_url||"",user.id,user.id,now,now).run();
     await env.DB.prepare("INSERT INTO article_revisions(id,article_id,editor_id,snapshot_json) VALUES(?,?,?,?)").bind(id(),articleId,user.id,JSON.stringify(b)).run();
     await env.DB.prepare("INSERT INTO audit_log(id,actor_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(id(),user.id,"article.create","article",articleId).run();
     return response({ok:true,id:articleId,slug,status:"draft"},201,headers);
    }
    const editMatch=path.match(/^\/api\/admin\/articles\/([0-9a-f-]+)$/i);
    if(editMatch && request.method==="PUT"){
     const b=await request.json(), old=await env.DB.prepare("SELECT * FROM articles WHERE id=?").bind(editMatch[1]).first();
     if(!old)return response({error:"not_found"},404,headers);
     if(user.role!=="admin" && old.status==="published")return response({error:"admin_required_for_published_article"},403,headers);
     const cat=await env.DB.prepare("SELECT id FROM categories WHERE slug=?").bind(b.category||"mauritania").first();
     const nextStatus=b.status==="review"?"review":"draft";
     await env.DB.prepare("UPDATE articles SET slug=?,title_ar=?,title_fr=?,excerpt_ar=?,excerpt_fr=?,body_ar=?,body_fr=?,category_id=?,featured=?,article_type=?,cover_image_key=?,cover_image_alt_ar=?,cover_image_alt_fr=?,source_name=?,source_url=?,status=?,editor_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(slugify(b.slug||b.title_ar),b.title_ar,b.title_fr||"",b.excerpt_ar||"",b.excerpt_fr||"",b.body_ar,b.body_fr||"",cat?.id||null,b.featured?1:0,b.article_type==="article"?"article":"news",b.cover_image_key||"",b.cover_image_alt_ar||"",b.cover_image_alt_fr||"",b.source_name||"",b.source_url||"",nextStatus,user.id,old.id).run();
     await env.DB.prepare("INSERT INTO article_revisions(id,article_id,editor_id,snapshot_json) VALUES(?,?,?,?)").bind(id(),old.id,user.id,JSON.stringify(b)).run();
     await env.DB.prepare("INSERT INTO audit_log(id,actor_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(id(),user.id,"article.update","article",old.id).run();
     return response({ok:true,id:old.id,status:nextStatus},200,headers);
    }
    const publishMatch=path.match(/^\/api\/admin\/articles\/([0-9a-f-]+)\/publish$/i);
    if(publishMatch && request.method==="POST"){
     if(user.role!=="admin")return response({error:"admin_required"},403,headers);
     const result=await env.DB.prepare("UPDATE articles SET status='published',published_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP,editor_id=? WHERE id=? AND title_ar<>'' AND body_ar<>''").bind(user.id,publishMatch[1]).run();
     if(!result.meta.changes)return response({error:"article_not_ready"},400,headers);
     await env.DB.prepare("INSERT INTO audit_log(id,actor_id,action,entity_type,entity_id) VALUES(?,?,?,?,?)").bind(id(),user.id,"article.publish","article",publishMatch[1]).run();
     return response({ok:true,status:"published"},200,headers);
    }
    if(path==="/api/admin/users" && request.method==="GET"){
     const rows=await env.DB.prepare("SELECT id,email,display_name,role,status,created_at FROM editor_users ORDER BY created_at DESC").all();
     return response({users:rows.results},200,headers);
    }
   }
   return response({error:"not_found"},404,headers);
  } catch(e) {
   return response({error:"internal_error",message:env.DEBUG?String(e):"Request failed"},500,headers);
  }
 }
};
