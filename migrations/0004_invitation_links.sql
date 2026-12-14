-- Keep the original URLs valid until an organizer explicitly replaces one.
ALTER TABLE invitations ADD COLUMN link_token TEXT;
CREATE UNIQUE INDEX invitations_current_link ON invitations(COALESCE(link_token,id));

-- Preserve the organizer's household label at submission time.
ALTER TABLE households ADD COLUMN household_name TEXT;
UPDATE households SET household_name = (
  SELECT household FROM invitations WHERE invitations.id = substr(households.id,8)
) WHERE households.id LIKE 'invite:%';
