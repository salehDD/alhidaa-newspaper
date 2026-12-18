# Alhidaa Audio Worker

Secure Cloudflare Worker proxy for HeyGen TTS. The HeyGen API key is stored as a Worker secret and is never sent to the browser.

## Requirements
- Cloudflare account with Workers enabled
- HeyGen API key with voice/TTS access
- Node.js and Wrangler CLI

## Deploy
1. Install Wrangler: `npm install -g wrangler`
2. Authenticate: `npx wrangler login`
3. From this folder, set the secret: `npx wrangler secret put HEYGEN_API_KEY`
4. Deploy: `npx wrangler deploy`
5. Set the resulting Worker URL in the Alhidaa site's audio client configuration.

The Worker only accepts browser requests from `https://salehdd.github.io`, accepts Arabic or French text up to 5,000 characters, and selects the approved Fouad (Arabic) or Benoit (French) voice server-side.

## Request
`POST /` with JSON:
```json
{"language":"ar","text":"نص الخبر المراد قراءته","speed":1.05}
```

Response:
```json
{"audio_url":"https://...","duration":42.1,"language":"ar","voice":"Fouad"}
```

The API key must never be added to the repository, frontend code, or browser storage.
