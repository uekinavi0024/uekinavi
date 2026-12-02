CREATE TABLE consultations (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  email TEXT NOT NULL,
  question TEXT NOT NULL,
  publication_consent INTEGER NOT NULL CHECK (publication_consent IN (0, 1)),
  created_at INTEGER NOT NULL,
  answer TEXT,
  answered_at INTEGER
);
CREATE TABLE consultation_photos (
  consultation_id TEXT PRIMARY KEY REFERENCES consultations(id) ON DELETE CASCADE,
  jpeg TEXT NOT NULL
);
CREATE TABLE consultation_mail (
  id TEXT PRIMARY KEY,
  consultation_id TEXT NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('new', 'answer')),
  created_at INTEGER NOT NULL,
  next_attempt INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER,
  last_status INTEGER
);
CREATE INDEX consultation_mail_pending ON consultation_mail(next_attempt) WHERE sent_at IS NULL;
CREATE TABLE consultation_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE garden_qa (
  consultation_id TEXT PRIMARY KEY REFERENCES consultations(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  published_at INTEGER NOT NULL
);
