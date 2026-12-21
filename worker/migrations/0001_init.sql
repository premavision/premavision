-- Blessing requests from premavision.net/richard/ and the click counts for that page.
-- Requests are kept so none is lost when an email fails: the row is written first, the
-- mail is sent after, and `mailed_at` says whether that part worked.

CREATE TABLE blessing_requests (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  recipient TEXT NOT NULL,        -- who the blessing is for
  occasion TEXT NOT NULL,
  wish TEXT NOT NULL,             -- what Richard should say
  needed_by TEXT,                 -- the date they need it, YYYY-MM-DD, optional
  may_publish INTEGER NOT NULL,   -- 1 yes, 0 no: may we publish a short clip
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  referrer TEXT,
  country TEXT,
  ip_hash TEXT NOT NULL,          -- sha-256 of the address, for rate limiting only
  mailed_at TEXT                  -- set once both emails are away
);

CREATE INDEX blessing_requests_created_at ON blessing_requests (created_at);
CREATE INDEX blessing_requests_ip_hash ON blessing_requests (ip_hash, created_at);

-- One row per click on a button, and one per page open. No names, no addresses:
-- this is a counter, not a visitor log.
CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  page TEXT NOT NULL,
  name TEXT NOT NULL,             -- 'view' or 'click'
  target TEXT NOT NULL,           -- which button: blessing, work, facebook, instagram
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  referrer TEXT,
  country TEXT
);

CREATE INDEX events_created_at ON events (created_at);
CREATE INDEX events_target ON events (page, name, target);
