PRAGMA foreign_keys = ON;

-- ALHIDAA OS core schema, migration 0001.
-- Apply to a development D1 database only after review.

CREATE TABLE departments (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  auth_subject TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'ar' CHECK (preferred_language IN ('ar','fr')),
  department_id TEXT REFERENCES departments(id),
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active','suspended','disabled')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE roles (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0,1))
);

CREATE TABLE permissions (
  code TEXT PRIMARY KEY,
  description TEXT NOT NULL
);

CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  granted_by TEXT REFERENCES users(id),
  granted_at TEXT NOT NULL,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_code TEXT NOT NULL REFERENCES permissions(code) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_code)
);

CREATE TABLE invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  token_hash TEXT NOT NULL UNIQUE,
  role_id TEXT NOT NULL REFERENCES roles(id),
  invited_by TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES categories(id),
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1))
);

CREATE TABLE articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','scheduled','published','archived','rejected')),
  author_id TEXT NOT NULL REFERENCES users(id),
  assigned_editor_id TEXT REFERENCES users(id),
  cover_media_id TEXT,
  published_at TEXT,
  scheduled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived_at TEXT
);

CREATE TABLE article_translations (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('ar','fr')),
  title TEXT NOT NULL,
  summary TEXT,
  body TEXT NOT NULL,
  reading_time_minutes INTEGER,
  seo_title TEXT,
  seo_description TEXT,
  UNIQUE(article_id, language)
);

CREATE TABLE article_categories (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id),
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0,1)),
  PRIMARY KEY (article_id, category_id)
);

CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL UNIQUE,
  media_type TEXT NOT NULL CHECK (media_type IN ('image','video','audio','document')),
  mime_type TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
  alt_ar TEXT,
  alt_fr TEXT,
  uploaded_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE article_media (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media_assets(id),
  usage TEXT NOT NULL DEFAULT 'inline' CHECK (usage IN ('cover','inline','attachment')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (article_id, media_id, usage)
);

CREATE TABLE article_sources (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_url TEXT,
  source_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE editorial_reviews (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id),
  decision TEXT NOT NULL CHECK (decision IN ('changes_requested','approved','rejected')),
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE article_revisions (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  editor_id TEXT NOT NULL REFERENCES users(id),
  snapshot_json TEXT NOT NULL,
  change_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_json TEXT,
  after_json TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('success','failure')),
  request_id TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_articles_status_updated ON articles(status, updated_at DESC);
CREATE INDEX idx_articles_published ON articles(published_at DESC) WHERE status = 'published';
CREATE INDEX idx_reviews_article_created ON editorial_reviews(article_id, created_at DESC);
CREATE INDEX idx_audit_entity_created ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_invitations_email_expiry ON invitations(email, expires_at);

-- Permission catalogue. Role assignments are seeded separately after the first
-- administrator identity has been securely provisioned.
INSERT INTO permissions (code, description) VALUES
('dashboard.read','View dashboard'),
('article.create','Create articles'),
('article.edit.own','Edit own draft articles'),
('article.edit.any','Edit any article'),
('article.review','Review submitted articles'),
('article.approve','Approve articles editorially'),
('article.publish','Publish or unpublish approved articles'),
('article.archive','Archive articles'),
('team.read','View team directory'),
('team.manage','Manage team members'),
('team.invite','Invite users'),
('hr.read','View HR records'),
('hr.manage','Manage HR records'),
('finance.read','View finance records'),
('finance.manage','Manage finance records'),
('ads.read','View advertising records'),
('ads.manage','Manage advertising records'),
('analytics.read','View audience analytics'),
('media.manage','Manage media library'),
('settings.manage','Manage system settings'),
('system.audit.read','Read audit logs');
