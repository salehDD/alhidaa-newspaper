CREATE TABLE IF NOT EXISTS events (
 event_id TEXT PRIMARY KEY, recorded_at INTEGER NOT NULL, day TEXT NOT NULL, session_day TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('view','engaged','like','dislike','save','rating','share')),
 page TEXT NOT NULL CHECK(page IN ('home','article','space','research','essay')),
 article_id TEXT NOT NULL DEFAULT '', language TEXT NOT NULL CHECK(language IN ('ar','fr')),
 country TEXT NOT NULL DEFAULT 'XX', device TEXT NOT NULL, source TEXT NOT NULL, seconds INTEGER NOT NULL DEFAULT 0,
 rating INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS events_recorded ON events(recorded_at);
CREATE INDEX IF NOT EXISTS events_session_time ON events(session_day,recorded_at);

CREATE TABLE IF NOT EXISTS reader_feedback (
 event_id TEXT PRIMARY KEY, recorded_at INTEGER NOT NULL, session_day TEXT NOT NULL,
 article_id TEXT NOT NULL DEFAULT '', language TEXT NOT NULL CHECK(language IN ('ar','fr')),
 kind TEXT NOT NULL CHECK(kind IN ('helpful','clarification','new_information','deeper_understanding','more_details'))
);
CREATE INDEX IF NOT EXISTS reader_feedback_recorded ON reader_feedback(recorded_at);
CREATE INDEX IF NOT EXISTS reader_feedback_session_time ON reader_feedback(session_day,recorded_at);
