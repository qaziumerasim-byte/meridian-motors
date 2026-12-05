-- QUA AI gateway: daily counters only.
-- The bucket is a salted SHA-256 hash of the client IP or the literal "global".
-- No prompt, photo, response, user agent or raw IP is stored.
CREATE TABLE IF NOT EXISTS rate_limits (
  day TEXT NOT NULL,
  bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (day, bucket)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_day ON rate_limits (day);
