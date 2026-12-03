CREATE TABLE IF NOT EXISTS operator_intake (
  id TEXT PRIMARY KEY,
  contractor_id TEXT REFERENCES contractors(id),
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS operator_mail (
  kind TEXT NOT NULL,
  item_id TEXT NOT NULL,
  next_attempt INTEGER NOT NULL,
  first_attempt INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER,
  last_status INTEGER,
  PRIMARY KEY (kind, item_id)
);
CREATE INDEX IF NOT EXISTS operator_mail_pending ON operator_mail(next_attempt) WHERE sent_at IS NULL;

CREATE TRIGGER IF NOT EXISTS operator_new_contractor AFTER INSERT ON contractors
BEGIN
  INSERT INTO operator_mail(kind, item_id, next_attempt) VALUES ('registration', NEW.id, NEW.updated_at);
END;

CREATE TRIGGER IF NOT EXISTS operator_new_review AFTER UPDATE OF reviewed_at ON contractor_jobs
WHEN OLD.reviewed_at IS NULL AND NEW.reviewed_at IS NOT NULL
BEGIN
  INSERT INTO operator_mail(kind, item_id, next_attempt) VALUES ('review', NEW.id, NEW.reviewed_at);
END;

CREATE TRIGGER IF NOT EXISTS operator_new_intake AFTER INSERT ON operator_intake
BEGIN
  INSERT INTO operator_mail(kind, item_id, next_attempt)
  VALUES (CASE WHEN NEW.contractor_id IS NULL THEN 'contact' ELSE 'request' END, NEW.id, NEW.created_at);
END;
