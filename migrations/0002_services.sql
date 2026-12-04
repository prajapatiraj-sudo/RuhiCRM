CREATE TABLE services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_en TEXT NOT NULL,
  name_gu TEXT,
  desc_en TEXT,
  desc_gu TEXT,
  fee INTEGER,
  docs TEXT NOT NULL DEFAULT '[]',     -- JSON [{en,gu,required}]
  fields TEXT NOT NULL DEFAULT '[]',   -- JSON [{en,gu,required}]
  needs_photo INTEGER NOT NULL DEFAULT 0,
  needs_signature INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE service_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  service_id INTEGER NOT NULL REFERENCES services(id),
  customer_id INTEGER REFERENCES customers(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  details TEXT,
  extra TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft',
  public_remark TEXT,
  internal_notes TEXT,
  lang TEXT,
  consent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT,
  docs_purged_at TEXT
);
CREATE INDEX idx_sr_status ON service_requests(status);
CREATE INDEX idx_sr_phone ON service_requests(phone);
CREATE INDEX idx_sr_customer ON service_requests(customer_id);

CREATE TABLE request_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,        -- photo | signature | doc:<n>
  label TEXT,
  r2_key TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_rf_request ON request_files(request_id);

CREATE TABLE request_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  status TEXT,
  note TEXT,
  is_public INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_re_request ON request_events(request_id);

-- Sample services (admin panel se edit/delete kar sakte hain)
INSERT INTO services (name_en, name_gu, desc_en, desc_gu, fee, docs, fields, needs_photo, needs_signature, sort) VALUES
('Computer / Laptop Repair', 'કમ્પ્યુટર / લેપટોપ રિપેર',
 'Tell us the problem. We will call you with an estimate.', 'સમસ્યા જણાવો. અમે અંદાજિત ખર્ચ માટે તમને કૉલ કરીશું.',
 NULL, '[{"en":"Photo of device / problem","gu":"ડિવાઇસ / સમસ્યાનો ફોટો","required":false}]',
 '[{"en":"Device brand & model","gu":"ડિવાઇસ બ્રાન્ડ અને મોડલ","required":true}]', 0, 0, 1),
('PAN Card Application / Correction', 'પાન કાર્ડ અરજી / સુધારો',
 'New PAN card or correction in existing PAN.', 'નવું પાન કાર્ડ અથવા હાલના પાનમાં સુધારો.',
 NULL, '[{"en":"Proof of identity","gu":"ઓળખનો પુરાવો","required":true},{"en":"Proof of address","gu":"સરનામાનો પુરાવો","required":true},{"en":"Proof of date of birth","gu":"જન્મ તારીખનો પુરાવો","required":true}]',
 '[{"en":"Father''s name","gu":"પિતાનું નામ","required":true},{"en":"Date of birth","gu":"જન્મ તારીખ","required":true}]', 1, 1, 2),
('Online Form Filling (Exam / Job / Scholarship)', 'ઓનલાઇન ફોર્મ ભરવું (પરીક્ષા / નોકરી / શિષ્યવૃત્તિ)',
 'We fill and submit online forms for you.', 'અમે તમારા માટે ઓનલાઇન ફોર્મ ભરી અને સબમિટ કરીએ છીએ.',
 NULL, '[{"en":"Marksheet / certificate","gu":"માર્કશીટ / પ્રમાણપત્ર","required":false},{"en":"ID proof","gu":"ઓળખનો પુરાવો","required":true}]',
 '[{"en":"Form / exam name","gu":"ફોર્મ / પરીક્ષાનું નામ","required":true}]', 1, 1, 3),
('Print / Scan / Xerox', 'પ્રિન્ટ / સ્કેન / ઝેરોક્સ',
 'Upload your file, collect prints from the shop.', 'ફાઇલ અપલોડ કરો, દુકાનેથી પ્રિન્ટ લઈ જાઓ.',
 NULL, '[{"en":"File to print","gu":"પ્રિન્ટ કરવાની ફાઇલ","required":true}]',
 '[{"en":"Number of copies","gu":"કોપીની સંખ્યા","required":true}]', 0, 0, 4);
