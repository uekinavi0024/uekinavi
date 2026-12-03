CREATE TABLE IF NOT EXISTS garden_products (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL CHECK (json_valid(data)),
  updated_at INTEGER NOT NULL,
  archived_at INTEGER
);
