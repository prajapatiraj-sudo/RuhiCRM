// Online private-sector jobs for Gujarat from the Adzuna API (free key). Shown live, never stored in the jobs table.
// Keys are Worker secrets ADZUNA_APP_ID and ADZUNA_APP_KEY. Results are cached for 3 hours so a few visitors cannot use up
// Adzuna's free daily limit (250 requests).
import { json, bad, clientIP, rateLimited } from "./util.js";

export const WHERE = ["Gujarat", "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar", "Bhavnagar", "Jamnagar", "Junagadh", "Anand", "Mehsana", "Bharuch", "Navsari", "Morbi", "Vapi"];
const CACHE_SECONDS = 3 * 3600;
const DAILY_BUDGET = 200;
const PER_PAGE = 20;

export const marketEnabled = (env) => !!(env.ADZUNA_APP_ID && env.ADZUNA_APP_KEY);

const decode = (s) => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&nbsp;/g, " ")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const clean = (s, max) => decode(String(s ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, max);
const money = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.round(Number(n)) : null);

function normalize(r) {
  const url = typeof r.redirect_url === "string" && /^https?:\/\//i.test(r.redirect_url) ? r.redirect_url : null;
  if (!url || !r.title) return null;
  return {
    id: String(r.id ?? url).slice(0, 60), title: clean(r.title, 200), company: clean(r.company?.display_name, 150),
    location: clean(r.location?.display_name, 150), salary_min: money(r.salary_min), salary_max: money(r.salary_max),
    salary_estimated: String(r.salary_is_predicted) === "1", posted: typeof r.created === "string" ? r.created.slice(0, 10) : null,
    kind: clean(r.contract_time || r.contract_type, 40), category: clean(r.category?.label, 80),
    description: clean(r.description, 700), url,
  };
}

// GET /api/public/market-jobs?where=Surat&what=driver&walkin=1&page=1
export async function publicMarket(env, req, url) {
  if (!marketEnabled(env)) return json({ configured: false, jobs: [], count: 0 });
  if (await rateLimited(env.STATUS_LIMITER, "market:" + clientIP(req, env))) return bad("Too many searches. Wait a minute.", 429);
  const q = url.searchParams;
  const where = WHERE.includes(q.get("where")) ? q.get("where") : "Gujarat";
  const what = (q.get("what") || "").toLowerCase().replace(/[^\p{L}\p{N} .+&/-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  const walkin = q.get("walkin") === "1";
  const page = Math.min(5, Math.max(1, parseInt(q.get("page") || "1", 10) || 1));
  const key = `market/v1/${page}/${where}/${walkin ? "w" : "-"}/${what}`;

  const kv = env.FILES_KV;
  const hit = kv && (await kv.get(key, { type: "json" }));
  if (hit) return json({ ...hit, cached: true });

  // Daily budget: stop calling Adzuna well before its free limit
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), budgetKey = `market/budget/${day}`;
  const used = kv ? parseInt((await kv.get(budgetKey)) || "0", 10) : 0;
  if (used >= DAILY_BUDGET) return bad("Online jobs are resting for today. Try again tomorrow.", 503);
  if (kv) await kv.put(budgetKey, String(used + 1), { expirationTtl: 2 * 86400 });

  const base = (env.ADZUNA_BASE || "https://api.adzuna.com").replace(/\/$/, "");
  const api = new URL(`${base}/v1/api/jobs/in/search/${page}`);
  api.search = new URLSearchParams({
    app_id: env.ADZUNA_APP_ID, app_key: env.ADZUNA_APP_KEY, results_per_page: String(PER_PAGE), where, sort_by: "date", max_days_old: "30",
    "content-type": "application/json", ...(what ? { what } : {}), ...(walkin ? { what_or: "walkin walk-in" } : {}),
  }).toString();
  let data;
  try {
    const res = await fetch(api, { headers: { accept: "application/json", "user-agent": "RuhiComputerJobs/1.0" }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("Adzuna answered " + res.status);
    data = await res.json();
  } catch (e) {
    console.log("market failed", e.message);
    return bad("Online jobs are not available right now. Please try again later.", 502);
  }
  const out = { configured: true, page, per_page: PER_PAGE, count: Number(data.count) || 0, jobs: (data.results || []).map(normalize).filter(Boolean) };
  if (kv) await kv.put(key, JSON.stringify(out), { expirationTtl: CACHE_SECONDS });
  return json(out);
}
