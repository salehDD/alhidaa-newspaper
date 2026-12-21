# ALHIDAA V4 — Space Automation Foundation

Status: backend foundation is deployed to a dedicated Cloudflare Worker. The Space frontend and navigation are implemented on the feature branch; proposed hardening has not been deployed. Production publication remains gated by external API, branch integration and device-level visual checks.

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
Three official RSS/Atom feeds remain enabled as candidate-only intake:
- RSF Mauritania: `https://rsf.org/en/rss/afrique/mauritania/feed.xml`
- CPJ Africa: `https://cpj.org/africa/atom.xml`
- CPJ Middle East & North Africa: `https://cpj.org/mideast/atom.xml`

RSF's official RSS directory links to the Africa and Middle East & North Africa regional feed URLs, but the first live scheduled ingestion returned HTTP 404 for both. Those two endpoints have therefore been disabled in D1 rather than left to fail hourly. The Mauritania-specific RSF feed returned HTTP 200 but yielded no entries passing the 45-day/date validation window in the observed run. CPJ Africa and CPJ MENA both returned HTTP 200 and valid Atom entries.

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
1. Find and validate replacement RSF regional feed endpoints before re-enabling regional RSF intake; diagnose the Mauritania-specific feed if it remains empty.
2. Verify `/api/health` and `/api/space` from an external browser/client. The current connector environment can inspect Cloudflare configuration and telemetry but cannot directly fetch arbitrary Worker URLs.
3. Run visual checks on iPhone Safari in Arabic/French and light/dark modes, including navigation between the home page and Space.
4. Configure Cloudflare Access and explicit editor identity before implementing candidate approval/rejection or daily-photo write actions. Do not expose public write routes; the public API remains read-only.
5. Add privacy-safe first-party event collection and minimum-volume thresholds before exposing popularity rankings.
6. Keep this work on the feature branch until the above checks pass; do not alter V3 or the stable V4 experience.


## Branch hardening and regression checks (21 December 2026)
- Space navigation is injected by a deferred, isolated script so the news navigation markup and current main-branch news-card edits need not be replaced. The Home ↔ Space links preserve the selected Arabic/French language. The shared theme key stays `alhidaa_theme`.
- API responses are non-cacheable to avoid showing expired approvals. The dashboard displays the exact seven-day aggregate from `internalSummary`, not the sum of the top 30 grouped rows. If the deployed API does not yet return that aggregate, the UI shows no estimated count.
- Feed reads are bounded before buffering and the timeout covers the response body. Invalid links and date-window exclusions are counted separately. SQLite time comparisons use `julianday()` to compare actual timestamps rather than ISO versus SQL text formats.
- The API and front end enforce a maximum 24-hour approval window for the daily photo; the front end also checks source/image URL protocols and hides failed images. No approval, ingestion or analytics write route was added.
- Run `node --test tests/v4-space.test.mjs` and `python3 tests/v4-space-sql.py` against the feature branch. These are local regression checks, not proof of production configuration or physical Safari rendering.
- Before release, review the current main-branch integration result, the failed audio Worker check, and the live API, D1 data, cron logs, source health, offline PWA behavior and iPhone Safari. Do not infer deployment success from these local tests.
