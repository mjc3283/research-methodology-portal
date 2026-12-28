CREATE TABLE IF NOT EXISTS learning_events (
  id BIGSERIAL PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL,
  session_hash CHAR(64) NOT NULL,
  event_type VARCHAR(32) NOT NULL CHECK (event_type IN ('page_view','module_open','lesson_open','quiz_attempt','lesson_complete','module_complete','session_end','heartbeat')),
  page VARCHAR(120) NOT NULL DEFAULT '',
  module_name VARCHAR(180) NOT NULL DEFAULT '',
  lesson_name VARCHAR(180) NOT NULL DEFAULT '',
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds BETWEEN 0 AND 3600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS learning_events_created_at_idx ON learning_events(created_at);
CREATE INDEX IF NOT EXISTS learning_events_visitor_idx ON learning_events(visitor_hash,created_at);
CREATE INDEX IF NOT EXISTS learning_events_session_idx ON learning_events(session_hash,created_at);
CREATE INDEX IF NOT EXISTS learning_events_type_idx ON learning_events(event_type,created_at);
