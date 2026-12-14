-- Preserve the separate disabled flag so restoration respects the original link setting.
ALTER TABLE invitations ADD COLUMN archived_at TEXT;
