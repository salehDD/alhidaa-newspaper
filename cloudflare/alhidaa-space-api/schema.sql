PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  canonical_url TEXT NOT NULL UNIQUE,
  feed_url TEXT NOT NULL,
  category TEXT NOT NULL,
  region TEXT NOT NULL,
  trust_tier INTEGER NOT NULL DEFAULT 1,
  enabled INTEGER NOT NULL DEFAULT 0,
  checked_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS external_items (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  source_item_id TEXT,
  canonical_url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT,
  published_at TEXT,
  fetched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  language TEXT,
  region TEXT,
  topic TEXT,
  dedupe_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'candidate'
    CHECK (status IN ('candidate', 'approved', 'rejected', 'archived'))
);
CREATE INDEX IF NOT EXISTS idx_external_items_published ON external_items(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_external_items_status_topic ON external_items(status, topic);

CREATE TABLE IF NOT EXISTS editorial_daily_photo (
  id TEXT PRIMARY KEY,
  story_id TEXT,
  external_item_id TEXT REFERENCES external_items(id),
  image_url TEXT NOT NULL,
  image_credit TEXT NOT NULL,
  why_ar TEXT NOT NULL,
  why_fr TEXT,
  approved_by TEXT NOT NULL,
  approved_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'approved'
    CHECK (status IN ('draft', 'approved', 'expired', 'withdrawn'))
);
CREATE INDEX IF NOT EXISTS idx_daily_photo_expiry ON editorial_daily_photo(status, expires_at DESC);

CREATE TABLE IF NOT EXISTS story_events (
  event_id TEXT PRIMARY KEY,
  story_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'share', 'save', 'rating')),
  occurred_at TEXT NOT NULL,
  session_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_story_events_time ON story_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_story_events_story_time ON story_events(story_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS space_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  generated_at TEXT NOT NULL,
  payload_version INTEGER NOT NULL,
  payload_json TEXT NOT NULL
);
