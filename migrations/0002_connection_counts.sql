-- Independent sets of opaque keys. No relationship between profiles and toys,
-- connection log, timestamps or references to cloud saves.
CREATE TABLE connection_keys (
  kind TEXT NOT NULL CHECK (kind IN ('browser', 'pairing')),
  key TEXT NOT NULL,
  PRIMARY KEY (kind, key)
) WITHOUT ROWID;

-- Keep publication constant-cost as the sets grow. Ignored duplicate inserts
-- never fire this trigger.
CREATE TABLE connection_totals (
  kind TEXT PRIMARY KEY,
  total INTEGER NOT NULL
) WITHOUT ROWID;
INSERT INTO connection_totals VALUES ('browser', 0), ('pairing', 0);

CREATE TRIGGER count_new_connection AFTER INSERT ON connection_keys
BEGIN
  UPDATE connection_totals SET total = total + 1 WHERE kind = NEW.kind;
END;
