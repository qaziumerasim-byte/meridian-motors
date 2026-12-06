-- QUA AI gateway: daily counters only.
-- The bucket is a salted SHA-256 hash of the client IP or the literal "global".
-- No prompt, photo, response, user agent or raw IP is stored.
-- Retention: the daily Cron Trigger deletes rows where day < today - 30 days
-- (RATE_LIMIT_RETENTION_DAYS). The comparison is strict, so the cutoff day and
-- the current day are never removed. The idx_rate_limits_day index serves it.
CREATE TABLE IF NOT EXISTS rate_limits (
  day TEXT NOT NULL,
  bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (day, bucket)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_day ON rate_limits (day);
