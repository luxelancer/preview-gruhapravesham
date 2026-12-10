ALTER TABLE guest_rsvps ADD COLUMN message TEXT NOT NULL DEFAULT '' CHECK(length(message) <= 320);
