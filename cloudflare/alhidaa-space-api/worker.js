const ORIGIN = "https://salehdd.github.io";
const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
  "access-control-allow-origin": ORIGIN,
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const decodeXml = (s = "") => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
const tag = (block, name) => {
  const re = new RegExp("<(?:[\\w.-]+:)?" + name + "\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?" + name + "\\s*>","i");
  return decodeXml((block.match(re)||[])[1] || "");
};
const itemLink = block => {
  const links = [...block.matchAll(/<link\b([^>]*)\/?\s*>/gi)].map(m => m[1]);
  for (const attrs of links) {
    const href = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
    const rel = attrs.match(/\brel=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (href && (!rel || rel === "alternate")) return decodeXml(href);
  }
  return tag(block,"link");
};
const hash = s => {
  let h = 2166136261;
  for (let i=0;i<s.length;i++) { h ^= s.charCodeAt(i); h = Math.imul(h,16777619); }
  return (h>>>0).toString(16).padStart(8,"0");
};
const classify = (title, summary = "") => {
  const t = (title + " " + summary).toLowerCase();
  const journalismContext = /journalis[mt]|journalist|reporter|correspondent|editor|newsroom|press|media worker|news outlet|newspaper|broadcaster/.test(t);
  const coerciveLegalContext = /detain|arrest|prison|jailed|kidnap|attack|threat|assault|tortur|charge[sd]?|prosecut|sentenc|convict|trial|court|bail|criminali[sz]|legislation|decree.?law|legal proceedings|referred to trial/.test(t);
  if (/press freedom|media freedom|freedom of the press|censor(ship)?|media ban/.test(t) ||
      (journalismContext && coerciveLegalContext) ||
      /journalist.{0,45}(detain|arrest|prison|jailed|kidnap|attack|threat|assault|tortur|charge|prosecut|sentenc|convict|trial)|((detain|arrest|prison|jailed|kidnap|attack|threat|assault|tortur|charge|prosecut|sentenc|convict|trial).{0,45}(journalist|reporter|editor|correspondent))/.test(t)) return "press_freedom";
  if (/training|journalism school|media education|university|fellowship|scholarship/.test(t)) return "media_education";
  if (/broadcast|radio|television|\btv\b|podcast/.test(t)) return "broadcast";
  if (/artificial intelligence|\bai\b|algorithm|platform|social media|digital|cyber|internet/.test(t)) return "digital_media";
  return "media_industry";
};
async function ingest(env) {
  const sources = await env.DB.prepare("SELECT id,name,feed_url,region FROM sources WHERE enabled=1 ORDER BY trust_tier DESC LIMIT 12").all();
  const report = [];
  for (const s of sources.results || []) {
    let timer;
    try {
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(s.feed_url, { signal: controller.signal, headers: { "user-agent":"ALHIDAA-SpaceBot/1.0 (+https://salehdd.github.io/)", "accept":"application/atom+xml, application/rss+xml, application/xml, text/xml" } });
      clearTimeout(timer);
      if (!res.ok) throw new Error("feed_http_" + res.status);
      const xml = await res.text();
      if (xml.length > 1500000) throw new Error("feed_too_large");
      const blocks = [...xml.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1\s*>/gi)].map(m=>m[0]).slice(0,30);
      let inserted = 0, valid = 0;
      for (const b of blocks) {
        const title = tag(b,"title");
        const link = itemLink(b);
        const dateRaw = tag(b,"published") || tag(b,"updated") || tag(b,"pubDate") || tag(b,"date");
        const published = dateRaw ? new Date(dateRaw) : null;
        if (!title || !link || !/^https?:\/\//i.test(link) || !published || !Number.isFinite(published.getTime())) continue;
        const age = Date.now() - published.getTime();
        if (age < -86400000 || age > 45*86400000) continue;
        const canonical = new URL(link);
        canonical.hash = "";
        for (const k of [...canonical.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(k)) canonical.searchParams.delete(k);
        const canonicalUrl = canonical.toString();
        const summary = (tag(b,"summary") || tag(b,"description") || tag(b,"content")).slice(0,900);
        const itemId = tag(b,"id") || tag(b,"guid") || canonicalUrl;
        const id = hash(s.id + "|" + itemId);
        const dedupe = hash(title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim());
        const result = await env.DB.prepare("INSERT OR IGNORE INTO external_items (id,source_id,source_item_id,canonical_url,title,summary,published_at,fetched_at,language,region,topic,dedupe_hash,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'candidate')").bind(id,s.id,itemId,canonicalUrl,title.slice(0,300),summary,published.toISOString(),new Date().toISOString(),"en",s.region,classify(title,summary),dedupe).run();
        inserted += result.meta?.changes || 0;
        // Refresh classification for existing candidate rows as the classifier evolves.
        await env.DB.prepare("UPDATE external_items SET topic=? WHERE id=? AND status='candidate'").bind(classify(title,summary),id).run();
        valid++;
      }
      await env.DB.prepare("UPDATE sources SET checked_at=? WHERE id=?").bind(new Date().toISOString(),s.id).run();
      console.info("space_feed_ingest_complete", {
        source:s.id, feed:s.feed_url, httpStatus:res.status,
        contentType:res.headers.get("content-type") || "",
        bytes:xml.length, entries:blocks.length, valid, inserted
      });
      report.push({source:s.id,items:blocks.length,valid,inserted,ok:true});
    } catch (e) {
      if (timer) clearTimeout(timer);
      console.error("space_feed_ingest_failed", {source:s.id,feed:s.feed_url,error:String(e).slice(0,240)});
      report.push({source:s.id,ok:false,error:String(e).slice(0,120)});
    }
  }
  await env.DB.prepare("UPDATE external_items SET status='archived' WHERE status='candidate' AND published_at < datetime('now','-45 days')").run();
  await env.DB.prepare("UPDATE editorial_daily_photo SET status='expired' WHERE status='approved' AND expires_at <= ?").bind(new Date().toISOString()).run();
  return report;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "access-control-max-age": "86400" } });
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    if (url.pathname === "/api/health") {
      try { await env.DB.prepare("SELECT 1 AS ok").first(); return json({ ok:true, service:"alhidaa-space-api", database:"connected", version:2 }); }
      catch { return json({ ok:false, service:"alhidaa-space-api", database:"unavailable" },503); }
    }
    if (url.pathname !== "/api/space") return json({ error: "not_found" }, 404);
    try {
      const now = new Date().toISOString();
      const dailyPhoto = await env.DB.prepare("SELECT id, story_id, external_item_id, image_url, image_credit, why_ar, why_fr, approved_at, expires_at FROM editorial_daily_photo WHERE status = 'approved' AND expires_at > ? ORDER BY approved_at DESC LIMIT 1").bind(now).first();
      const external = await env.DB.prepare("SELECT e.id, e.title, e.summary, e.canonical_url, e.published_at, e.language, e.region, e.topic, s.name AS source_name, s.category AS source_category FROM external_items e JOIN sources s ON s.id = e.source_id WHERE e.status = 'approved' AND e.published_at IS NOT NULL ORDER BY e.published_at DESC LIMIT 18").all();
      const metrics = await env.DB.prepare("SELECT story_id, event_type, COUNT(*) AS total FROM story_events WHERE occurred_at >= datetime('now', '-7 days') GROUP BY story_id, event_type ORDER BY total DESC LIMIT 30").all();
      return json({ version:2, generatedAt:now, dailyPhoto:dailyPhoto||null, externalItems:external.results||[], internalMetrics:metrics.results||[], notice:"External monitoring items are not ALHIDAA-published stories. Metrics include only recorded first-party events." });
    } catch { return json({ error:"space_unavailable", message:"Space data is temporarily unavailable." },503); }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(ingest(env));
  }
};