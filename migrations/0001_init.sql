-- Initial Cloudflare D1 schema for mombatti-wedding
-- Executed once in D1 Console or via `wrangler d1 execute`

CREATE TABLE IF NOT EXISTS guests (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  expected_guests INTEGER NOT NULL DEFAULT 1,
  max_party INTEGER NOT NULL DEFAULT 1,
  allowed_events TEXT NOT NULL DEFAULT '["e1","e2","e3"]',
  active INTEGER NOT NULL DEFAULT 1,
  archived INTEGER NOT NULL DEFAULT 0,
  sent INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  total_guests INTEGER NOT NULL DEFAULT 0,
  responded_at TEXT,
  reply_source TEXT,
  host_notes TEXT NOT NULL DEFAULT '',
  last_submission_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_guests_active_status
  ON guests(archived, active, status);
CREATE INDEX IF NOT EXISTS idx_guests_normalized_name
  ON guests(normalized_name);
CREATE INDEX IF NOT EXISTS idx_guests_responded_at
  ON guests(responded_at);

CREATE TABLE IF NOT EXISTS rsvp_history (
  id TEXT PRIMARY KEY,
  guest_code TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL,
  total_guests INTEGER NOT NULL DEFAULT 0,
  actor TEXT NOT NULL,
  submission_id TEXT,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rsvp_history_guest_code
  ON rsvp_history(guest_code, created_at);

CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO config (key, value, updated_at) VALUES
  ('rsvpOpen', 'true', '2026-11-29T00:00:00Z'),
  ('banner', '', '2026-11-29T00:00:00Z'),
  ('publicCounters', 'true', '2026-11-29T00:00:00Z');
