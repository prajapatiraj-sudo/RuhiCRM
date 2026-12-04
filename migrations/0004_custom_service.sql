-- "Other / Any service": customer describes the need and uploads any documents
ALTER TABLE services ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0;
INSERT INTO services (name_en, name_gu, desc_en, desc_gu, docs, fields, needs_photo, needs_signature, is_custom, sort) VALUES
('Other / Any Online Service', 'અન્ય / કોઈપણ ઓનલાઇન સેવા',
 'Service not listed? Tell us what you need and upload your documents. We will call you.',
 'સેવા યાદીમાં નથી? તમને શું જોઈએ છે તે જણાવો અને દસ્તાવેજો અપલોડ કરો. અમે તમને કૉલ કરીશું.',
 '[]', '[{"en":"Which service do you need?","gu":"તમને કઈ સેવા જોઈએ છે?","required":true}]', 0, 0, 1, 999);
