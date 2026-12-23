-- Each email is tracked on its own, so a retry never sends one that already went out.
-- `mailed_at` still means both are away.
ALTER TABLE blessing_requests ADD COLUMN owner_mailed_at TEXT;
ALTER TABLE blessing_requests ADD COLUMN sender_mailed_at TEXT;
ALTER TABLE blessing_requests ADD COLUMN mail_attempts INTEGER NOT NULL DEFAULT 0;
