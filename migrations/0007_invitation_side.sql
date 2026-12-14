ALTER TABLE invitations ADD COLUMN side TEXT NOT NULL DEFAULT 'Unassigned'
  CHECK (side IN ('Bride','Groom','Both','Unassigned'));
