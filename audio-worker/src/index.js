/**
 * Alhidaa Audio Worker — Cloudflare Workers
 * Configure secrets:
 *   npx wrangler secret put HEYGEN_API_KEY
 * Deploy:
 *   npx wrangler deploy
 */
const ALLOWED_ORIGIN = "https://salehdd.github.io";
const VOICES = {
  ar: "dc4ee8e4f0bc4099ad5be2a8431ca556", // Fouad — approved Arabic voice
  fr: "c8aaa920a0df4675a36ae76948b825cf"  // Benoit — approved French voice
};
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
};
function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store" }
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden", {status:403});
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    if (request.method !== "POST") return json({error:"Method not allowed"},405);
    if (!env.HEYGEN_API_KEY) return json({error:"Audio service is not configured"},503);
    let body;
    try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400); }
    const language = body.language === "fr" ? "fr" : body.language === "ar" ? "ar" : null;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!language || !text || text.length > 5000) return json({error:"Provide language ar/fr and text up to 5000 characters"},400);
    const speed = Math.min(1.2, Math.max(0.9, Number(body.speed) || 1.05));
    try {
      const response = await fetch("https://api.heygen.com/v3/voices/speech", {
        method: "POST",
        headers: { "X-Api-Key": env.HEYGEN_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          voice_id: VOICES[language],
          text,
          language,
          speed,
          apply_text_normalization: "on"
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        return json({error:"HeyGen speech generation failed", status:response.status,
          detail: result?.error?.message || result?.message || "Provider error"},502);
      }
      const data = result.data || result;
      if (!data.audio_url) return json({error:"No audio URL returned by provider"},502);
      return json({audio_url:data.audio_url, duration:data.duration || null,
        language, voice:language === "ar" ? "Fouad" : "Benoit"});
    } catch (error) {
      return json({error:"Audio service temporarily unavailable"},502);
    }
  }
};
