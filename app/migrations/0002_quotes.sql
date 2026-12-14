CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  notes TEXT,
  colors TEXT,
  runs INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new',
  design_key TEXT NOT NULL,
  photo_key TEXT
);
CREATE INDEX IF NOT EXISTS quotes_created_idx ON quotes (created_at);

CREATE TABLE IF NOT EXISTS gallery (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  caption TEXT,
  image_key TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'image/jpeg'
);
