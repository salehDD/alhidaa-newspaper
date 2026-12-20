# ALHIDAA V4 — Space Automation Foundation

Status: backend foundation deployed to a dedicated Cloudflare Worker; V4 frontend is not yet connected.

## Implemented resources
- Cloudflare Worker: `alhidaa-space-api`.
- D1 database: `alhidaa-space`.
- D1 tables: `sources`, `external_items`, `editorial_daily_photo`, `story_events`, `space_snapshots`.
- Worker API routes: `GET /api/health`, `GET /api/space`; non-GET requests are rejected.
- Cron trigger: hourly.
- D1 binding: `DB`.
- Public worker hostname: `https://alhidaa-space-api.salehmedlemin125.workers.dev`.
- Existing audio and research AI Workers are untouched.
- V3 and V4 production frontend are untouched.

## Current ingestion scope
Two official RSS/Atom feeds are enabled, both as candidate-only intake:
- RSF Mauritania: `https://rsf.org/en/rss/afrique/mauritania/feed.xml`
- CPJ Africa: `https://cpj.org/africa/atom.xml`

The organizations' official feed directories identify these regional feeds. Feed retrieval has not yet been observed in a completed scheduled run; `sources.checked_at` is still null as of the latest database inspection on 2026-12-20. The Atom link-selection parser was hardened on the feature branch, but that change has not yet been deployed or exercised against a live feed. Do not describe ingestion as operational until a scheduled run updates the source checks and inserts candidate items.

## Worker behavior
- Scheduled ingestion fetches enabled feeds with per-feed timeout, response-size bound, and per-source failure isolation.
- RSS/Atom entries are normalized into title, canonical URL, summary, publication date, source and region. Atom parsing prefers `rel=alternate` (or an unqualified alternate link) rather than accidentally selecting a feed's `rel=self` link.
- Old, future-dated, malformed, or URL-less entries are skipped.
- Items are inserted as `candidate`, never automatically approved or published.
- Duplicate canonical URLs and normalized-title hashes are ignored.
- Candidate records older than 45 days are archived.
- Approved daily photo expiry is enforced by the hourly scheduled handler.
- Public API returns approved external items only, plus the approved non-expired daily photo and first-party event aggregates.

## Editorial and trust rules
- External items are not represented as stories published by ALHIDAA.
- Keep original source attribution, canonical URL, and publication timestamp.
- The editor must review and approve external items before public display.
- The daily photo is selected by the editor; its item-specific “Why?” rationale is approved by the editor and expires after 24 hours.
- Do not fabricate readership, interaction, or trend metrics. Public rankings require server-recorded events and a stated comparison window.

## Remaining gates before V4 integration
1. Observe a scheduled feed run and inspect actual RSS/Atom parse results and source health.
2. Verify `/api/health` and `/api/space` from an external client; the current connector environment cannot directly fetch arbitrary Worker URLs.
3. Add authenticated editorial actions for candidate review, approval/rejection, and daily-photo selection. Cloudflare Access is the intended identity gate; do not expose write routes until the Access application and explicit editor identity policy are configured. Public API remains read-only.
4. Add privacy-safe first-party event collection and minimum-volume thresholds before exposing popularity rankings.
5. Build the V4 Space interface with asynchronous loading, graceful fallback, theme parity, and mobile testing.
6. Keep all work on this feature branch until the above checks pass; do not alter V3 or the stable V4 experience.
