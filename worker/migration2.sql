-- messages (admin -> students) + per-course community
CREATE TABLE IF NOT EXISTS messages (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL DEFAULT '',
  body         TEXT NOT NULL,
  from_id      TEXT,
  from_name    TEXT NOT NULL DEFAULT '',
  audience     TEXT NOT NULL DEFAULT 'all',
  audience_key TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);

CREATE TABLE IF NOT EXISTS message_reads (
  message_id TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  read_at    TEXT NOT NULL,
  PRIMARY KEY (message_id, user_id)
);

ALTER TABLE community_posts ADD COLUMN course_id TEXT NOT NULL DEFAULT 'general';
ALTER TABLE community_posts ADD COLUMN parent_id TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_posts_course ON community_posts(course_id, created_at DESC);
