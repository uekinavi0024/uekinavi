CREATE TABLE IF NOT EXISTS contractors (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  profile TEXT NOT NULL,
  verification TEXT NOT NULL DEFAULT 'pending' CHECK (verification IN ('pending', 'verified', 'rejected')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contractor_sessions (
  token_hash TEXT PRIMARY KEY,
  contractor_id TEXT NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contractor_sessions_expiry ON contractor_sessions(expires_at);

CREATE TABLE IF NOT EXISTS contractor_limits (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contractor_limits_expiry ON contractor_limits(expires_at);
