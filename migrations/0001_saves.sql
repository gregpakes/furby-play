-- Only a hash of the access token and up to five encrypted snapshots.
CREATE TABLE IF NOT EXISTS saves (
  id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  snapshots TEXT NOT NULL
) WITHOUT ROWID;
