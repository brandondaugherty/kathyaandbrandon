CREATE TABLE IF NOT EXISTS households (
 id TEXT PRIMARY KEY NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 fullName TEXT NOT NULL, email TEXT NOT NULL, members TEXT NOT NULL DEFAULT '',
 country TEXT NOT NULL, street TEXT NOT NULL, apartment TEXT NOT NULL DEFAULT '',
 city TEXT NOT NULL, region TEXT NOT NULL DEFAULT '', postal TEXT NOT NULL DEFAULT '',
 diet TEXT NOT NULL DEFAULT '', other TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS households_created_at ON households(created_at);
