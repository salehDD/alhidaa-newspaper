# ALHIDAA V4 — Space Automation Foundation

Status: implementation specification; no production resources or deployments created.

## Goals
- Preserve V3 and the current V4 visual system and interactions.
- Keep the editorial daily photo explicitly selected and approved by an editor.
- Separate newsroom-owned stories from external media-monitoring items.
- Generate the Space overview from verified, normalized data rather than hard-coded content or browser-local counters.
- Keep the public page payload small and cacheable.

## Proposed architecture
1. A dedicated Cloudflare Worker API, separate from `alhidaa-audio` and `alhidaa-research-ai`.
2. A scheduled ingestion job that retrieves only approved RSS/Atom feeds and official newsroom endpoints.
3. D1 for normalized story metadata, source provenance, deduplication keys, editorial status, and aggregate event counts.
4. KV only if measured read caching is useful; do not introduce it before a performance need is demonstrated.
5. R2 is not required for the first iteration; image URLs remain source-attributed and are not copied unless licensing and storage needs are established.
6. A lightweight public API returns a compact Space payload. The V4 page consumes that payload asynchronously and retains a graceful static fallback.

## Data model (proposed)
- `sources`: id, name, canonical_url, feed_url, category, region, trust_tier, enabled, checked_at.
- `external_items`: id, source_id, source_item_id, canonical_url, title, summary, published_at, fetched_at, language, region, topic, dedupe_hash, status.
- `editorial_daily_photo`: id, story_id or external_item_id, image_url, image_credit, why_ar, why_fr, approved_by, approved_at, expires_at, status.
- `story_events`: event_id, story_id, event_type, occurred_at, privacy-safe session hash.
- `space_snapshots`: generated_at, payload_version, payload_json.

## Editorial and trust rules
- External items are never represented as stories published by ALHIDAA.
- Store the original source name, canonical URL, and publication timestamp.
- Reject missing or implausible publication dates; deduplicate by canonical URL and normalized title.
- External monitoring items remain clearly labeled and do not auto-publish as ALHIDAA reporting.
- The daily photo is displayed only while approved and before `expires_at`; the editor chooses the image and supplies/approves the item-specific “Why?” rationale.
- Do not fabricate readership, interaction, or trend metrics. Public rankings require server-recorded events and a stated comparison window.

## Space sections
- Internal readership/engagement trend: calculated from real first-party events, with the period and comparison baseline stated.
- Journalism and media topics: curated from approved sources, deduplicated and grouped by topic/region.
- Media experiences and innovation: separate editorial category, not mixed into breaking news.
- Press freedom and solidarity: separate category with source attribution and dates.

## Performance and resilience
- Do not fetch external feeds from the visitor's browser.
- Use scheduled ingestion and bounded feed limits, timeouts, and per-source failure isolation.
- Cache the compact public payload at the edge with a short TTL and serve stale data on temporary upstream failure.
- Load the Space payload after the main headline content; never block first paint.
- Preserve light/dark theme behavior, Arabic/French labels, and responsive Liquid Glass styling.

## Deployment gates
- First inspect the account's plan and permissions; D1 and Worker usage must remain within an explicitly accepted cost boundary.
- Create only the dedicated resources required for the approved design.
- Test feed parsing, deduplication, source attribution, expiry, API response size, theme parity, and mobile behavior.
- Deploy to a preview/staging target first. Production merge/deployment follows review and verification.
