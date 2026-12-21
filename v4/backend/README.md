# ALHIDAA V4 — Dynamic newsroom foundation

This branch adds the first isolated V4 backend foundation. It does not alter V3, V4 production files, or V5.

## Cloudflare resources
- D1 database: `alhidaa-v4-prod` (primary location hint WEUR; automatic read replication).
- Worker service planned: `alhidaa-v4-api`.
- D1 binding name: `DB`.
- Optional media binding: R2 bucket `alhidaa-v4-media`, binding `MEDIA` (not created yet).
- Admin authentication: Cloudflare Access JWT + active `editor_users` allow-list. Do not expose the API until Access is configured.

## Data model
Migration `migrations/0001_initial.sql` creates bilingual Arabic/French editorial content, categories, tags, media metadata, revisions, invitations, editor roles, and audit events.

## API contract
- `GET /health`
- `GET /api/categories`
- `GET /api/articles?limit=20&category=...`
- `GET /api/articles/:slug`
- Protected: `GET /api/admin/me`, `GET /api/admin/articles`, `POST /api/admin/articles`, `PUT /api/admin/articles/:id`, `POST /api/admin/articles/:id/publish`, `GET /api/admin/users`.

## Security requirements before production
1. Create a Cloudflare Access self-hosted application for the admin origin and configure the allowed identity provider and invited email policy.
2. Set Worker vars `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `PUBLIC_ORIGIN`.
3. Add initial admin identity to `editor_users` out-of-band; never put credentials or tokens in Git.
4. Configure CORS to the exact public V4 origin.
5. Test JWT verification, role checks, CSRF/origin boundaries, publication workflow, and restore procedures.
6. Configure R2 for media uploads before enabling media routes.

## Deployment isolation
Use branch `v4-dynamic-foundation` for implementation and validation. Production V4 and V5 remain untouched until an explicit cutover.
