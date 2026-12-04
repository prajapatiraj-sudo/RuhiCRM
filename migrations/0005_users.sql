-- Staff / admin logins. The built-in owner login (username "admin" + ADMIN_PASSWORD secret) is not stored here.
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  pass_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  session_ver INTEGER NOT NULL DEFAULT 1,   -- bumped on password change / deactivation to log out old sessions
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Who did what. 0 = built-in owner login, NULL = customer (self-service). No FK because of the owner id 0.
ALTER TABLE service_requests ADD COLUMN created_by INTEGER;
ALTER TABLE service_requests ADD COLUMN amount INTEGER;      -- money received for this request (₹)
ALTER TABLE service_requests ADD COLUMN paid_at TEXT;        -- when the amount was recorded (income date)
ALTER TABLE service_requests ADD COLUMN paid_by INTEGER;     -- user who recorded it
CREATE INDEX idx_sr_paid_at ON service_requests(paid_at);
ALTER TABLE request_events ADD COLUMN user_id INTEGER;
