-- Daily income register: one row per payment taken at the counter (xerox, photo, forms...).
-- The category name is copied into the entry, so removing a category never changes past entries.
CREATE TABLE income_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);
INSERT INTO income_categories (name) VALUES
  ('Xerox'), ('Photo'), ('Online Print'), ('Online Payment'), ('Aadhaar Lamination'), ('Aadhaar Number'), ('Degree Form');

CREATE TABLE income_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,                       -- IST date YYYY-MM-DD
  category TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('cash', 'online')),
  amount INTEGER NOT NULL CHECK (amount > 0),   -- whole rupees
  created_by INTEGER NOT NULL,             -- user id, 0 = built-in owner login
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_income_day ON income_entries(day);
