-- Website bookings and quick quote requests. Business HQ reads this table.
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kind TEXT NOT NULL DEFAULT 'booking',
  service TEXT NOT NULL,
  sector TEXT NOT NULL DEFAULT 'lighting',
  date TEXT,
  start TEXT,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  notes TEXT,
  hq_synced INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bookings_created_idx ON bookings (created_at);
-- Two people can't take the same open time. Once HQ has a booking, HQ's own schedule (hq_busy) decides.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_slot_idx ON bookings (date, start) WHERE kind = 'booking' AND hq_synced = 0;

-- Times already taken in Business HQ. Dates and times only, never customer details.
CREATE TABLE IF NOT EXISTS hq_busy (
  date TEXT NOT NULL,
  start TEXT NOT NULL DEFAULT '',
  hours REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS hq_busy_date_idx ON hq_busy (date);
