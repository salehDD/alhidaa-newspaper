# ALHIDAA V4 — Space Automation Foundation

Status: backend foundation is deployed to a dedicated Cloudflare Worker. The Space frontend and navigation are implemented on the feature branch; production publication remains gated by external API and device-level visual checks.

## Implemented resources
- Cloudflare Worker: `alhidaa-space-api`.
- D1 database: `alhidaa-space`.
- D1 tables: `sources`, `external_items`, `editorial_daily_photo`, `story_events`, `space_snapshots`.
- Worker API routes: `GET /api/health`, `GET /api/space`; non-GET requests are rejected.
- Cron trigger: hourly.
- D1 binding: `DB`.
- Public worker hostname: `https://alhidaa-space-api.salehmedlemin125.workers.dev`.
- Existing audio and research AI Workers are untouched.
- V3 and the published V4 frontend remain untouched; proposed V4 changes are isolated on `v4-space-automation-foundation`.

## Current ingestion scope
Five official RSS/Atom feeds are enabled as candidate-only intake:
- RSF Mauritania: `https://rsf.org/en/rss/afrique/mauritania/feed.xml`
- RSF Africa regional feed: `https://rsf.org/en/rss/afrique/feed.xml`
- RSF Middle East & North Africa regional feed: `https://rsf.org/en/rss/maghreb-moyen-orient/feed.xml`
- CPJ Africa: `https://cpj.org/africa/atom.xml`
- CPJ Middle East & North Africa: `https://cpj.org/mideast/atom.xml`

RSF's official RSS directory lists the Mauritania, Africa regional, and Middle East & North Africa feeds. The initial database snapshot showed 10 candidate items each from CPJ Africa and CPJ MENA, and no items from the Mauritania-specific RSF feed. RSF's official country page lists its latest Mauritania article as 2026-04-22; the empty country feed is consistent with the 45-day ingestion window, but a direct live feed response has not been verified. The two regional RSF feeds were added to widen coverage; their first scheduled ingestion remains pending.

## Worker behavior
- Scheduled ingestion fetches enabled feeds with per-feed timeout, response-size bound, and per-source failure isolation.
- RSS/Atom entries are normalized into title, canonical URL, summary, publication date, source and region. Atom entry extraction now matches each opening `item` or `entry` tag to its corresponding closing tag; Atom link parsing prefers the alternate link rather than the feed's `rel=self` link.
- Topic classification uses title and summary context, prioritizing press-freedom incidents involving journalists and media workers before general digital-media, broadcast, education, or industry topics.
- Each scheduled pass refreshes the topic of existing candidate rows as well as inserting new rows, so classifier improvements do not leave older candidates permanently misclassified.
- Successful feed checks now emit structured diagnostics: HTTP status, content type, response bytes, extracted entries, valid entries, and newly inserted rows. Ingestion failures are recorded in Worker logs with source and feed context.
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

## Remaining gates before production publication
1. Inspect the next scheduled diagnostics and verify the two new RSF regional feeds ingest expected entries; diagnose the Mauritania-specific feed if it remains empty.
2. Verify `/api/health` and `/api/space` from an external browser/client. The current connector environment can inspect Cloudflare configuration and telemetry but cannot directly fetch arbitrary Worker URLs.
3. Run visual checks on iPhone Safari in Arabic/French and light/dark modes, including navigation between the home page and Space.
4. Configure Cloudflare Access and explicit editor identity before implementing candidate approval/rejection or daily-photo write actions. Do not expose public write routes; the public API remains read-only.
5. Add privacy-safe first-party event collection and minimum-volume thresholds before exposing popularity rankings.
6. Keep this work on the feature branch until the above checks pass; do not alter V3 or the stable V4 experience.
