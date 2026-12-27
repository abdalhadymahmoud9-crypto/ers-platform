-- bug platform — D1 schema
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  phone       TEXT NOT NULL UNIQUE,          -- E.164, e.g. +201554336448
  name        TEXT NOT NULL DEFAULT '',
  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin','teacher','student')),
  pw_hash     TEXT,                           -- PBKDF2-SHA256, base64
  pw_salt     TEXT,
  pw_iter     INTEGER,
  created_at  TEXT NOT NULL,
  last_login  TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,               -- sha256(token)
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  ua          TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  phone       TEXT NOT NULL,
  ip          TEXT NOT NULL DEFAULT '',
  ok          INTEGER NOT NULL DEFAULT 0,
  ts          TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_attempts_phone_ts ON login_attempts(phone, ts);

CREATE TABLE IF NOT EXISTS codes (
  code        TEXT PRIMARY KEY,
  type        TEXT NOT NULL DEFAULT 'عادي',
  days        INTEGER NOT NULL DEFAULT 0,
  note        TEXT NOT NULL DEFAULT '',
  used        INTEGER NOT NULL DEFAULT 0,
  used_by     TEXT,
  used_at     TEXT,
  created_at  TEXT NOT NULL,
  created_by  TEXT
);

CREATE TABLE IF NOT EXISTS activations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code        TEXT NOT NULL,
  type        TEXT NOT NULL,
  days        INTEGER NOT NULL DEFAULT 0,
  activated_at TEXT NOT NULL,
  expires_at  TEXT
);

CREATE TABLE IF NOT EXISTS progress (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_key  TEXT NOT NULL,
  done_at     TEXT NOT NULL,
  PRIMARY KEY (user_id, lesson_key)
);

CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL DEFAULT '',
  tag         TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);

CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_edits (
  course_id   TEXT NOT NULL,
  lesson_id   TEXT NOT NULL,
  title       TEXT,
  dur         TEXT,
  description TEXT,
  updated_at  TEXT NOT NULL,
  updated_by  TEXT,
  PRIMARY KEY (course_id, lesson_id)
);

INSERT OR IGNORE INTO settings(key, value) VALUES
  ('site_name', 'E.RS'),
  ('support_email', 'hello@ers.academy'),
  ('support_phone', '+201554336448'),
  ('notify_on_publish', '1');

CREATE TABLE IF NOT EXISTS community_posts (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL DEFAULT '',
  text        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON community_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  tag         TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id, created_at DESC);
