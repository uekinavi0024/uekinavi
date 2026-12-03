CREATE TABLE IF NOT EXISTS contractor_jobs (
  id TEXT PRIMARY KEY,
  contractor_id TEXT NOT NULL REFERENCES contractors(id),
  reference TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  completed_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  review TEXT,
  reviewed_at INTEGER,
  published_at INTEGER,
  UNIQUE (contractor_id, reference)
);
CREATE INDEX IF NOT EXISTS contractor_job_reviews ON contractor_jobs(contractor_id, published_at DESC);
