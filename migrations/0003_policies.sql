CREATE TABLE IF NOT EXISTS policy_documents (
  version TEXT NOT NULL,
  document TEXT NOT NULL CHECK (document IN ('terms', 'disclaimer', 'privacy', 'contractors', 'customers')),
  body TEXT NOT NULL CHECK (length(body) > 0),
  PRIMARY KEY (version, document)
);

CREATE TABLE IF NOT EXISTS policy_consents (
  kind TEXT NOT NULL CHECK (kind IN ('contractor', 'consultation')),
  subject_id TEXT NOT NULL,
  version TEXT NOT NULL,
  accepted_at INTEGER NOT NULL,
  PRIMARY KEY (kind, subject_id, version)
);
