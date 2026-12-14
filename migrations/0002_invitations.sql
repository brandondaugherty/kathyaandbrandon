-- The opaque primary key doubles as the invitation token. Never derive it from a name.
CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY NOT NULL,
  household TEXT NOT NULL CHECK(length(household) BETWEEN 1 AND 60),
  household_key TEXT NOT NULL UNIQUE,
  display TEXT NOT NULL CHECK(length(display) BETWEEN 1 AND 36),
  max_guests INTEGER NOT NULL CHECK(max_guests BETWEEN 1 AND 99),
  language TEXT NOT NULL CHECK(language IN ('EN','ES')),
  notes TEXT NOT NULL DEFAULT '' CHECK(length(notes) <= 1000),
  disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
