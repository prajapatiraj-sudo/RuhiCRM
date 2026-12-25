-- Gujarat job vacancy board: government, private and walk-in interview listings entered by the team
CREATE TABLE jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('govt','private','walkin')),
  title TEXT NOT NULL,
  org TEXT,
  location TEXT,
  posts INTEGER,
  qualification TEXT,
  age_min INTEGER,
  age_max INTEGER,
  age_note TEXT,
  salary TEXT,
  fee TEXT,
  start_date TEXT,          -- YYYY-MM-DD, first day to apply
  end_date TEXT,            -- YYYY-MM-DD, last day to apply (walk-in: interview day); empty = no fixed date
  interview_info TEXT,      -- walk-in time and venue
  details TEXT,
  advt_no TEXT,
  source_url TEXT,          -- official notification
  apply_url TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_jobs_end ON jobs (active, end_date);

-- Open recruitments listed on OJAS on 26 Dec 2026, details read from each official notification PDF
INSERT INTO jobs (kind, title, org, location, posts, qualification, age_min, age_max, age_note, salary, fee, start_date, end_date, details, advt_no, source_url, apply_url, created_by) VALUES
('govt', 'Food Safety Officer, Class-3', 'GSSSB for Health & Family Welfare Dept (Food & Drug Control Administration)', 'Gujarat', 84,
 'Degree in Food Technology, Dairy Technology, Biotechnology, Oil Technology, Agricultural Science, Horticulture, Fisheries or allied food subjects, or Master''s in Chemistry. See the notification for the full list.',
 18, 37, 'Age counted on 10 Nov 2026. Relaxation for women, reserved category, disabled and ex-servicemen.',
 '₹40,800 per month fixed for 5 years, then ₹29,200–92,300 (Level 5)', '₹500', '2026-12-10', '2026-12-28',
 'Window re-opened for candidates with the revised qualification. Exam fee can be paid online till 31 Dec 2026. Qualification cut-off date is 28 Dec 2026.',
 'GSSSB/202627/465', 'https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/GSSSB_202627_465.pdf', 'https://ojas.gujarat.gov.in/', 'OJAS 26 Dec 2026'),
('govt', 'Food Safety Officer, Class-3 (special drive for disabled candidates)', 'GSSSB for Health & Family Welfare Dept (Food & Drug Control Administration)', 'Gujarat', 6,
 'Same as Advt 465: degree in Food Technology, Dairy Technology, Biotechnology, Oil Technology, Agricultural Science, Horticulture, Fisheries or allied subjects, or Master''s in Chemistry.',
 18, 37, 'Age counted on 10 Nov 2026. Extra relaxation for disabled candidates as per rules.',
 '₹40,800 per month fixed for 5 years, then ₹29,200–92,300 (Level 5)', '₹500', '2026-12-10', '2026-12-28',
 'Special recruitment drive for persons with disabilities. Exam fee can be paid online till 31 Dec 2026.',
 'GSSSB/202627/466', 'https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/GSSSB_202627_466.pdf', 'https://ojas.gujarat.gov.in/', 'OJAS 26 Dec 2026'),
('govt', 'Technical Assistant, Class-3', 'GSSSB for Directorate of ICT & e-Governance (Science & Technology Dept)', 'Gujarat', 25,
 'Bachelor''s degree in Engineering/Technology (IT, Computer Science, Computer Engineering, Electronics, Electronics & Communication or ICT), or BCA, or MCA / M.Sc. (IT). Knowledge of Gujarati or Hindi.',
 18, 37, 'Age counted on 30 Dec 2026. Relaxation for women, reserved category, disabled and ex-servicemen.',
 '₹49,600 per month fixed for 5 years, then ₹39,900–1,26,600 (Level 7)', '₹500', '2026-12-16', '2026-12-30', NULL,
 'GSSSB/202627/456', 'https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/GSSSB_202627_456.pdf', 'https://ojas.gujarat.gov.in/', 'OJAS 26 Dec 2026'),
('govt', 'Research Assistant & Statistical Assistant, Class-3', 'Gujarat Panchayat Service Selection Board (GPSSB)', 'Gujarat (district-wise posts)', 79,
 'Post-graduate degree, or bachelor''s degree with Statistics, Economics or Mathematics as principal subject. Basic computer knowledge and knowledge of Gujarati or Hindi.',
 NULL, 37, 'Age counted on the last date of applying. Relaxation as per rules.',
 NULL, '₹100 + service charge (general category)', '2026-12-25', '2027-01-08', 'Common competitive exam for both posts. Salary is given in the notification.',
 'GPSSB/202627/9', 'https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/GPSSB_202627_9.pdf', 'https://ojas.gujarat.gov.in/', 'OJAS 26 Dec 2026'),
('govt', 'TET-I (Std 1 to 5) eligibility test', 'State Examination Board (SEB)', 'Gujarat', NULL,
 NULL, NULL, NULL, NULL, NULL, '₹350', NULL, '2026-12-28',
 'Teacher Eligibility Test, not a direct recruitment. Separate advertisements for Gujarati (51), English (52) and Hindi (53) medium. Read the notification for eligibility.',
 'SEB/202627/51, 52, 53', 'https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/SEB_202627_51.pdf', 'https://ojas.gujarat.gov.in/', 'OJAS 26 Dec 2026');
