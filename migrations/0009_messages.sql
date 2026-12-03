CREATE TABLE IF NOT EXISTS message_threads (
  id TEXT PRIMARY KEY, contractor_id TEXT NOT NULL REFERENCES contractors(id),
  guest_email TEXT NOT NULL, nickname TEXT NOT NULL, updated_at INTEGER NOT NULL,
  blocked INTEGER NOT NULL DEFAULT 0, reported_at INTEGER,
  UNIQUE(contractor_id,guest_email)
);
CREATE INDEX IF NOT EXISTS message_threads_guest ON message_threads(guest_email,updated_at);
CREATE TABLE IF NOT EXISTS message_entries (
  id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES message_threads(id),
  sender TEXT NOT NULL CHECK(sender IN ('guest','pro')),
  body TEXT NOT NULL, photo TEXT, created_at INTEGER NOT NULL, read_at INTEGER
);
CREATE INDEX IF NOT EXISTS message_entries_thread ON message_entries(thread_id,created_at,id);
CREATE TABLE IF NOT EXISTS message_tokens (
  hash TEXT PRIMARY KEY, guest_email TEXT NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS message_mail (
  id TEXT PRIMARY KEY REFERENCES message_entries(id), recipient TEXT NOT NULL,
  created_at INTEGER NOT NULL, next_attempt INTEGER NOT NULL, sent_at INTEGER, status INTEGER
);
