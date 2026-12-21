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
  id:a.id, slug:a.slug, status:a.status, updated_at:a.updated_at, title:a.title_ar, title_ar:a.title_ar, title_fr:a.title_fr,
  excerpt:a.excerpt_ar, excerpt_ar:a.excerpt_ar, excerpt_fr:a.excerpt_fr,
  body_ar:a.body_ar, body_fr:a.body_fr, category:a.category_slug,
  category_ar:a.category_ar, category_fr:a.category_fr, featured:!!a.featured,
  cover_image_url:a.cover_image_key ? "/media/"+encodeURIComponent(a.cover_image_key) : null,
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
     await env.DB.prepare("INSERT INTO articles(id,slug,title_ar,title_fr,excerpt_ar,excerpt_fr,body_ar,body_fr,category_id,status,featured,source_name,source_url,author_id,editor_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(articleId,slug,b.title_ar,b.title_fr||"",b.excerpt_ar||"",b.excerpt_fr||"",b.body_ar,b.body_fr||"",cat?.id||null,"draft",b.featured?1:0,b.source_name||"",b.source_url||"",user.id,user.id,now,now).run();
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
     await env.DB.prepare("UPDATE articles SET slug=?,title_ar=?,title_fr=?,excerpt_ar=?,excerpt_fr=?,body_ar=?,body_fr=?,category_id=?,featured=?,source_name=?,source_url=?,status=?,editor_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(slugify(b.slug||b.title_ar),b.title_ar,b.title_fr||"",b.excerpt_ar||"",b.excerpt_fr||"",b.body_ar,b.body_fr||"",cat?.id||null,b.featured?1:0,b.source_name||"",b.source_url||"",nextStatus,user.id,old.id).run();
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
