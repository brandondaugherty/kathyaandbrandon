CREATE TABLE IF NOT EXISTS invitation_activity (
  invitation_id TEXT PRIMARY KEY NOT NULL REFERENCES invitations(id),
  sent_at TEXT,
  opened_at TEXT
);
