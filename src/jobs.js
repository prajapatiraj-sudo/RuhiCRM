// Gujarat job board: public list (no login) and team entry
import { json, bad, str, int, bool, body } from "./util.js";
import { syncOjas } from "./ojas.js";
import { marketEnabled } from "./market.js";

export const JOB_KINDS = ["govt", "private", "walkin"];
const IST_TODAY = "date('now','+330 minutes')";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const url = (v) => { const s = str(v, 500); return s && /^https?:\/\//i.test(s) ? s : null; };

// GET /api/public/jobs[?closed=1] — open jobs, soonest last date first; closed=1 adds the last 30 days
export async function publicJobs(env, reqUrl) {
  const since = reqUrl.searchParams.get("closed") ? `date(${IST_TODAY}, '-30 days')` : IST_TODAY;
  const { results } = await env.DB.prepare(
    `SELECT id, kind, title, org, location, posts, qualification, age_min, age_max, age_note, salary, fee, start_date, end_date,
            interview_info, contact, details, advt_no, source_url, apply_url, updated_at, auto, (end_date IS NOT NULL AND end_date < ${IST_TODAY}) closed
     FROM jobs WHERE active=1 AND (end_date IS NULL OR end_date >= ${since})
     ORDER BY closed, end_date IS NULL, end_date, id DESC LIMIT 500`).all();
  const [today, set] = await env.DB.batch([
    env.DB.prepare(`SELECT ${IST_TODAY} d`),
    env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('shop_phone','shop_address','jobs_sync_at')"),
  ]);
  const s = Object.fromEntries(set.results.map((r) => [r.key, r.value]));
  return json({ today: today.results[0].d, market: marketEnabled(env), synced_at: s.jobs_sync_at || null, contact: { phone: s.shop_phone || "", address: s.shop_address || "" },
    jobs: results.map((j) => ({ ...j, closed: !!j.closed })) });
}

// /api/jobs — staff can add and edit; delete is admin-only (checked by the caller)
export async function adminJobs(req, env, seg, user) {
  const db = env.DB;
  const method = req.method;
  const id = seg[2] ? Number(seg[2]) : null;

  // POST /api/jobs/sync — read the OJAS list now (at most once a minute)
  if (seg[2] === "sync" && method === "POST") {
    const last = await db.prepare("SELECT value FROM settings WHERE key='jobs_sync_at'").first();
    if (last && Date.now() - Date.parse(last.value) < 60000) return bad("Refreshed a moment ago. Try again in a minute.", 429);
    return json(await syncOjas(env));
  }
  if (!id && method === "GET") {
    const { results } = await db.prepare("SELECT * FROM jobs ORDER BY (end_date IS NOT NULL AND end_date < date('now','+330 minutes')), end_date IS NULL, end_date, id DESC LIMIT 1000").all();
    return json(results);
  }
  if ((!id && method === "POST") || (id && method === "PUT")) {
    const b = await body(req);
    if (!str(b.title)) return bad("Job title is required");
    const dates = [b.start_date, b.end_date].map((d) => (str(d, 10) || null));
    if (dates.some((d) => d && !DATE.test(d))) return bad("Dates must look like 2026-12-31");
    for (const k of ["source_url", "apply_url"]) if (str(b[k]) && !url(b[k])) return bad("Links must start with https://");
    const ageMin = int(b.age_min), ageMax = int(b.age_max);
    if ((ageMin != null && (ageMin < 0 || ageMin > 99)) || (ageMax != null && (ageMax < 0 || ageMax > 99))) return bad("Age must be between 0 and 99");
    const kind = JOB_KINDS.includes(b.kind) ? b.kind : "govt";
    if (kind === "walkin" && !dates[1]) return bad("Interview date is required for a walk-in job");
    const posts = int(b.posts);
    const vals = [kind, str(b.title, 200), str(b.org, 200), str(b.location, 150),
      posts != null && posts >= 0 ? posts : null, str(b.qualification, 800), ageMin, ageMax, str(b.age_note, 300), str(b.salary, 200), str(b.fee, 100),
      dates[0], dates[1], str(b.interview_info, 400), str(b.contact, 200), str(b.details, 1500), str(b.advt_no, 100), url(b.source_url), url(b.apply_url),
      b.active === undefined ? 1 : bool(b.active)];
    const cols = "kind, title, org, location, posts, qualification, age_min, age_max, age_note, salary, fee, start_date, end_date, interview_info, contact, details, advt_no, source_url, apply_url, active";
    const row = id
      ? await db.prepare(`UPDATE jobs SET ${cols.split(", ").map((c) => c + "=?").join(", ")}, edited=1, updated_at=datetime('now') WHERE id=? RETURNING *`).bind(...vals, id).first()
      : await db.prepare(`INSERT INTO jobs (${cols}, created_by) VALUES (${vals.map(() => "?").join(",")}, ?) RETURNING *`).bind(...vals, user.name).first();
    return row ? json(row, id ? 200 : 201) : bad("Not found", 404);
  }
  if (id && method === "DELETE") {
    await db.prepare("DELETE FROM jobs WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  return bad("Not found", 404);
}
