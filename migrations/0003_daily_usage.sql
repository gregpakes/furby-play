-- One counter per category and UTC day. Never join dimensions or store events.
CREATE TABLE daily_usage (
  day TEXT NOT NULL,
  metric TEXT NOT NULL CHECK (metric IN ('total','country','source','browser','platform','feature')),
  label TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, metric, label)
) WITHOUT ROWID;
