const ORIGIN = "https://salehdd.github.io";
const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
  "access-control-allow-origin": ORIGIN,
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type"
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "access-control-max-age": "86400" } });
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
    if (url.pathname === "/api/health") return json({ ok: true, service: "alhidaa-space-api", version: 1 });
    if (url.pathname !== "/api/space") return json({ error: "not_found" }, 404);

    try {
      const now = new Date().toISOString();
      const dailyPhoto = await env.DB.prepare(
        "SELECT id, story_id, external_item_id, image_url, image_credit, why_ar, why_fr, approved_at, expires_at FROM editorial_daily_photo WHERE status = 'approved' AND expires_at > ? ORDER BY approved_at DESC LIMIT 1"
      ).bind(now).first();

      const external = await env.DB.prepare(
        "SELECT e.id, e.title, e.summary, e.canonical_url, e.published_at, e.language, e.region, e.topic, s.name AS source_name, s.category AS source_category FROM external_items e JOIN sources s ON s.id = e.source_id WHERE e.status = 'approved' AND e.published_at IS NOT NULL ORDER BY e.published_at DESC LIMIT 18"
      ).all();

      const metrics = await env.DB.prepare(
        "SELECT story_id, event_type, COUNT(*) AS total FROM story_events WHERE occurred_at >= datetime('now', '-7 days') GROUP BY story_id, event_type ORDER BY total DESC LIMIT 30"
      ).all();

      return json({
        version: 1,
        generatedAt: now,
        dailyPhoto: dailyPhoto || null,
        externalItems: external.results || [],
        internalMetrics: metrics.results || [],
        notice: "External monitoring items are not ALHIDAA-published stories. Metrics include only recorded first-party events."
      });
    } catch {
      return json({ error: "space_unavailable", message: "Space data is temporarily unavailable." }, 503);
    }
  },

  async scheduled(event, env) {
    const now = new Date().toISOString();
    await env.DB.prepare(
      "UPDATE editorial_daily_photo SET status = 'expired' WHERE status = 'approved' AND expires_at <= ?"
    ).bind(now).run();
  }
};
