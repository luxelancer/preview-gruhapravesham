CREATE TABLE guest_rsvps (
  id TEXT PRIMARY KEY NOT NULL,
  guest_name TEXT NOT NULL CHECK(length(guest_name) BETWEEN 1 AND 80),
  attending INTEGER NOT NULL CHECK(attending IN (0,1)),
  party_size INTEGER NOT NULL CHECK((attending=0 AND party_size=0) OR (attending=1 AND party_size BETWEEN 1 AND 20)),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
