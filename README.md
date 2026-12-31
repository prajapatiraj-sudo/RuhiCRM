# Ruhi Computer — Online Services Portal & CRM

Bilingual (English / ગુજરાતી) customer portal and admin CRM for a computer & online-services shop, running on Cloudflare Workers.

- **Customer portal** (`/`): browse services, 3-step application (details → documents → review), photo/signature capture, document upload, "Other / Any service" option, tracking by ID + mobile, printable acknowledgement slip with QR code, WhatsApp sharing.
- **Admin** (`/admin`): dashboard with stage-wise counts, service-wise report, recent activity; requests table with status updates and one-click WhatsApp updates; enquiries & follow-ups; customers; service catalog editor; shop settings.
- **Team logins**: admins and shop staff each have their own username/password (Admin → Team). Staff fill requests for walk-in customers from the portal while logged in ("shop mode"), update status and record the amount received. Only admins see income (today / month / day-wise / per staff / per service), and only they can edit services, settings and the team, or delete anything. The owner can always log in as `admin` with the `ADMIN_PASSWORD` secret.
- **Daily income register** (Admin → Daily income, also linked from the staff bar): date fills in with today, pick an income type or add a new one, amount, Cash or Online, submit. Staff see their own entries; admins see everyone's with day-wise cash / online / total, share a summary on WhatsApp, print or save as PDF, delete wrong entries and tidy the type list. It is separate from the amounts recorded on service requests (the dashboard Income card).
- **Attendance**: staff clock in / clock out from their dashboard; the phone's GPS location is saved with both and compared with the shop location (Admin → Settings). Admins see day-wise and month-wise attendance (days present, hours, entries away from the shop) and can correct forgotten clock-outs.
- **Login from the portal**: the customer portal header has a "Staff login" button for staff and admins.
- **Passport Photo Maker** (`/photo/`): upload a photo, adjust and crop it (35×45 mm, 2×2 inch or custom), optionally remove the background, arrange copies on 4×6 inch, 5×7 inch or A4 paper (A4 keeps a 5 mm border) at 300 DPI, download JPG/PNG or print. Runs fully in the browser; the photo is never uploaded. Background removal downloads Google's MediaPipe model (about 25 MB, from jsDelivr and Google Storage) on first use. Shown as a card in the customer portal's services list (no login needed) and linked from the admin menu and the staff bar. It is a three-step flow (Upload → Set photo → Preview & print) with a live preview, fits the window without page scrolling, defaults to a portrait 4×6 page and works in English and ગુજરાતી (strings in `public/photo/lang.js`).
- **Government Forms** (`/forms/`): printable Aadhaar, PAN, voter, ration card (Gujarat), certificate, RTO and passport forms with search in English and ગુજરાતી; open to print or download, no login needed. The built-in PDFs in `public/forms/pdf/` were taken from official or authorised websites on 20 Dec 2026 (listed with their source in `migrations/0007_forms.sql`). Old district-office copies are marked "confirm before use". Admins keep them current in Admin → Manage forms: add a form, upload a newer PDF (up to 10 MB, stored with the other uploads), hide or delete.
- **Gujarat Jobs** (`/jobs/`): daily vacancy board without login, in three tabs (Government, Private, Walk-in interview) showing posts, age, salary, qualification, start and last date, fee and a link to the official notification. Jobs disappear after their last date (optionally shown for 30 days as "closed"). The team adds jobs in Admin → Jobs (staff can add and edit, only admins delete). Government jobs are read automatically from OJAS (GSSSB, GPSSB, SEB) and the GPSC list every 6 hours by a cron trigger (`src/ojas.js`), or on demand with "Refresh from OJAS now": advertisement number, title, last date, fee and a link to the notification PDF. OJAS has no feed, so this reads the same public list page a visitor sees. Posts, age and qualification are not on that list: the team adds them by opening the automatic job (it is then marked edited and keeps its text, while its last date still follows OJAS). Private and walk-in jobs are entered by hand (no source has a public feed): the add form shows only the fields that type needs, takes a contact number (the card gets Call and WhatsApp buttons), "Copy as new job" repeats an earlier walk-in, and logged-in team members see "+ Walk-in / Private / Government" buttons on `/jobs/` that open the form (`/admin/#addjob-walkin`). Every job card has "Share on WhatsApp" and "Save image": a 1080-wide picture drawn in the browser (`public/jobs/poster.js`), shared with the phone's share sheet, or copied for pasting into WhatsApp Web. `/jobs/#j<id>` opens at one job. The first five jobs (`migrations/0008_jobs.sql`) were read from their OJAS notification PDFs.
- **Privacy**: consent capture, private file storage, auto-deletion of documents 90 days after a request is closed, full customer erasure.

## Stack

| Part | Cloudflare product |
|---|---|
| App / API | Workers (`src/`) + static assets (`public/`) |
| Database | D1 (`migrations/`) |
| Uploaded files | Workers KV (`FILES_KV`); R2 is used instead if a `FILES` R2 binding is added |
| Abuse protection | Workers rate limiting bindings |
| Cleanup | Cron trigger, daily at 02:00 IST |

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars        # set a local admin password + session secret
npx wrangler d1 migrations apply ruhi-crm-db --local
npx wrangler dev                       # http://localhost:8787  (admin: /admin)
```

## Deploy

```bash
npx wrangler login
npx wrangler d1 migrations apply ruhi-crm-db --remote   # only when migrations/ changed
npx wrangler deploy
```

Secrets (set once, never committed):

```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET   # any long random string
```

## Database changes

Add a new numbered file in `migrations/` (e.g. `0005_something.sql`) and apply it with the migrations command above. Never edit an already-applied migration.

### Online private jobs (Adzuna, optional)

The jobs page gets an "Online jobs" tab with live private-sector search for Gujarat cities (and a walk-in-only filter) when two Worker
secrets are set. Get a free key at https://developer.adzuna.com/ and run:

    npx wrangler secret put ADZUNA_APP_ID
    npx wrangler secret put ADZUNA_APP_KEY

Results come from `src/market.js` (`/api/public/market-jobs`): cached 3 hours in KV, at most 200 Adzuna calls a day (free limit is 250), shown live and
never saved or turned into share images (Adzuna's terms). The page shows "Jobs by Adzuna" and links each job to Adzuna. Without the secrets the tab is hidden.
