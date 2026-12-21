# ALHIDAA V4 — Space Automation Foundation

Status: backend foundation is deployed to a dedicated Cloudflare Worker. The Space frontend and navigation are implemented on the feature branch; the API hardening is deployed; frontend publication remains gated. Production publication remains gated by external API, branch integration and device-level visual checks.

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


## Release verification — 21 December 2026, 20:04 UTC
- Worker version 5 (`3540d01a-775a-4606-a394-f7c2629f5b16`) was uploaded from commit `d32074b`, then deployed after the regression tests passed. Previous version 4 (`48f4512b-4e1f-4e87-977a-3ef5ebece0a2`) remains available for rollback.
- Public `/api/health` and `/api/space` were opened in an external browser; health confirmed a connected database and Space returned `internalSummary: {total: 0, stories: 0}`. No approved external items or daily photo existed at verification time.
- The original D1 binding and hourly schedule were rechecked after deployment and remained unchanged. No editorial records were approved and no story events were invented.
- V5 Cloudflare Pages preview branch controls now exclude `main`, `v4`, `v4-*` and `v4/*`; its production branch is still `v5`. The audio Worker build watch paths exclude only the V4 Space paths and associated documentation/tests. These are isolation changes, not V5 or audio source/deployment changes.
- A three-way simulation against the latest main snapshot (`b42a1fe`) merged the V4 homepage without conflict; only the Space navigation styling and deferred script differed from main. The six Node regression tests and SQLite test passed again on that simulated result.
- RSF regional feeds remain disabled; RSF Mauritania remains enabled but has not yielded recent valid items. CPJ Africa and CPJ MENA have 12 candidate items each. New/failed feeds cannot grant publication approval. Before activating any replacement source, validate its official URL and contents.
- Physical iPhone Safari verification remains outstanding. The local graphical browser was unavailable; Node DOM fixtures and SQLite tests are not a substitute for physical-device testing. Do not claim it passed.

- An isolated temporary Worker review site (`alhidaa-v4-pr13-review`) serves the simulated main+PR frontend, with a read-only service binding proxy to Space; no production site routing or database writes were added by the preview. Desktop Chrome verified the news navigation, French and Arabic, theme persistence and current live empty states. A physical iPhone Safari test and production-origin cross-origin browser confirmation remain outstanding. The editor requested to review the temporary page before merge.

## Dynamic V4 integration — 21 December 2026

PR #13 targets `v4-dynamic-foundation`, not `main`. Its integrated tree is based on the exact dynamic branch snapshot `8c06291ba2380ccd69de8136d43558f2585896ece469dcc5045013dc61de135c`. The V3 and V5 content is not modified. Preview-only same-origin API proxies and inline navigation were replaced by real API URLs and deferred external navigation. The Space API accepts only the official GitHub Pages origin and the isolated V4 Pages project and its preview subdomains; V5 and arbitrary sites are not added. The API remains read-only publicly.

The two frontends now use the same approved daily photo from D1. Apply `schema.sql` for a new database, then `002_daily_photo_metadata.sql` once (for an existing database, apply only missing columns). The four nullable columns provide bilingual captions, credit and the original source; existing rows are preserved. Approval remains editorial, and expiry is at most 24 hours. No source feed or analytics approval is inferred from release approval. The current preview-approved editorial materials, original lead image fallback, detailed lead context, report labels and new telecommunications article are preserved; the latter is stored in the shared news-card dataset rather than overwriting existing stories. A physical iPhone Safari test is not independently certified by desktop or fixture tests. RSF feeds remain subject to separate validation; disabled sources stay disabled.

Checks: `node tests/v4-js-syntax.mjs`, `node --test tests/v4-space.test.mjs`, and `python3 tests/v4-space-sql.py`. The scoped workflow tests the checked-out commit on the dedicated V4 branches and pull requests, not a mutable main snapshot.
