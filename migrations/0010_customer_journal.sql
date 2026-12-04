CREATE TABLE IF NOT EXISTS journal_records (
  owner TEXT NOT NULL REFERENCES contractors(id),
  kind TEXT NOT NULL CHECK(kind IN ('work','customer','category')),
  id TEXT NOT NULL,
  body TEXT NOT NULL CHECK(json_valid(body)),
  PRIMARY KEY(owner,kind,id)
);
CREATE INDEX IF NOT EXISTS journal_work_date ON journal_records(owner,json_extract(body,'$.date')) WHERE kind='work';
CREATE INDEX IF NOT EXISTS journal_work_due ON journal_records(json_extract(body,'$.notifyDate')) WHERE kind='work';
CREATE TABLE IF NOT EXISTS journal_photos (
  owner TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'work' CHECK(kind='work'),
  work_id TEXT NOT NULL,
  slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 4),
  jpeg TEXT NOT NULL,
  PRIMARY KEY(owner,work_id,slot),
  FOREIGN KEY(owner,kind,work_id) REFERENCES journal_records(owner,kind,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS journal_notices (
  owner TEXT NOT NULL REFERENCES contractors(id),
  id TEXT NOT NULL,
  message TEXT NOT NULL,
  date TEXT NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(owner,id)
);
CREATE INDEX IF NOT EXISTS journal_notice_pending ON journal_notices(sent,date);
