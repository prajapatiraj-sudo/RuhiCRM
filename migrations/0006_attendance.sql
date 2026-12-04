-- Staff attendance: one row per shift (clock in -> clock out), with phone GPS location at both ends
CREATE TABLE attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  in_at TEXT NOT NULL DEFAULT (datetime('now')),
  in_lat REAL, in_lng REAL, in_acc INTEGER,
  in_dist INTEGER,             -- metres from the shop at clock-in (NULL if shop location not set)
  out_at TEXT,
  out_lat REAL, out_lng REAL, out_acc INTEGER,
  out_dist INTEGER,
  note TEXT,                   -- admin correction note
  edited_by INTEGER
);
CREATE INDEX idx_att_user ON attendance(user_id, in_at);
CREATE INDEX idx_att_in ON attendance(in_at);

-- Shop location for the "at shop" check (set from Admin -> Settings)
INSERT INTO settings (key, value) VALUES ('shop_lat', ''), ('shop_lng', ''), ('shop_radius', '150');
