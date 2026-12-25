-- Jobs read automatically from OJAS: ext_key identifies the advertisement, edited = a team member changed it
ALTER TABLE jobs ADD COLUMN auto INTEGER NOT NULL DEFAULT 0;
ALTER TABLE jobs ADD COLUMN ext_key TEXT;
ALTER TABLE jobs ADD COLUMN edited INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX idx_jobs_ext ON jobs (ext_key) WHERE ext_key IS NOT NULL;

-- The jobs added by hand on 26 Dec 2026 now take part in the automatic refresh (last date and fee), but keep their own text
UPDATE jobs SET ext_key = 'OJAS:' || advt_no, edited = 1
  WHERE created_by = 'OJAS 26 Dec 2026' AND advt_no LIKE 'G%/%/%';
UPDATE jobs SET ext_key = 'OJAS:SEB/202627/51', advt_no = 'SEB/202627/51', edited = 1,
  title = 'TET-I (Std 1 to 5) eligibility test, Gujarati medium',
  details = 'Teacher Eligibility Test, not a direct recruitment. English (52) and Hindi (53) medium advertisements are listed separately. Read the notification for eligibility.'
  WHERE created_by = 'OJAS 26 Dec 2026' AND advt_no LIKE 'SEB/%';
