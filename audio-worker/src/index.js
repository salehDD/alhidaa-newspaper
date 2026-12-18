/**
 * Alhidaa Audio Worker — Cloudflare Workers
 * Required secret: HEYGEN_API_KEY
 * HeyGen TTS: POST https://api.heygen.com/v3/voices/speech
 */
const ALLOWED_ORIGIN = "https://salehdd.github.io";
const VOICES = {
  ar: "dc4ee8e4f0bc4099ad5be2a8431ca556", // Fouad
  fr: "c8aaa920a0df4675a36ae76948b825cf"  // Benoit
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
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden", {status:403});
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:cors});
    if (request.method !== "POST") return json({error:"Method not allowed"},405);
    if (!env.HEYGEN_API_KEY) return json({error:"HEYGEN_API_KEY secret is not configured"},503);
    let body;
    try { body = await request.json(); } catch { return json({error:"Invalid JSON"},400); }
    const language = body.language === "fr" ? "fr" : body.language === "ar" ? "ar" : null;
    const speechText = typeof body.text === "string" ? body.text.trim() : "";
    if (!language || !speechText || speechText.length > 5000) {
      return json({error:"Provide language ar/fr and text between 1 and 5000 characters"},400);
    }
    const speed = Math.min(2, Math.max(0.5, Number(body.speed) || 1.05));
    try {
      const response = await fetch("https://api.heygen.com/v3/voices/speech", {
        method: "POST",
        headers: {
          "X-Api-Key": env.HEYGEN_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          voice_id: VOICES[language],
          text: speechText,
          language,
          speed
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        return json({
          error: "HeyGen speech generation failed",
          provider_status: response.status,
          detail: result?.error?.message || result?.message || "Provider rejected the request"
        },502);
      }
      const data = result.data || result;
      if (!data.audio_url) return json({error:"HeyGen response did not include audio_url"},502);
      return json({
        audio_url: data.audio_url,
        duration: data.duration ?? null,
        language,
        voice: language === "ar" ? "Fouad" : "Benoit"
      });
    } catch {
      return json({error:"Could not reach HeyGen. Try again shortly."},502);
    }
  }
};
