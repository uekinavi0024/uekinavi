CREATE TABLE IF NOT EXISTS contractor_reports (
  id TEXT PRIMARY KEY,
  contractor_id TEXT NOT NULL REFERENCES contractors(id),
  reason TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);
CREATE INDEX IF NOT EXISTS contractor_report_queue ON contractor_reports(resolved_at, created_at);

CREATE TABLE IF NOT EXISTS contractor_restrictions (
  contractor_id TEXT PRIMARY KEY REFERENCES contractors(id),
  state TEXT NOT NULL CHECK (state IN ('suspended', 'revoked')),
  updated_at INTEGER NOT NULL
);
