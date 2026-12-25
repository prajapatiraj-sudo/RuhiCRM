// Reads the list of open government recruitments from OJAS (Gujarat's online job application system)
// and keeps the jobs table up to date. OJAS has no feed, so this reads the same public list page a visitor sees,
// a few requests per refresh. Only the advertisement number, title, last date and fee are on that list.
import { str } from "./util.js";

const SITES = [
  { key: "OJAS", home: "https://ojas.gujarat.gov.in/", fallback: "AdvtList.aspx?type=lCxUjNjnTp8%3d", pdfs: true },
  { key: "GPSC", home: "https://gpsc-ojas.gujarat.gov.in/", fallback: "AdvtList.aspx?type=lCxUjNjnTp8%3d", org: "Gujarat Public Service Commission (GPSC)" },
];
const ORGS = {
  GSSSB: "Gujarat Subordinate Service Selection Board (GSSSB)",
  GPSSB: "Gujarat Panchayat Service Selection Board (GPSSB)",
  SEB: "State Examination Board (SEB)",
};
const UA = "Mozilla/5.0 (compatible; RuhiComputerJobList/1.0)";
const MAX_NEW = 60;

const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const text = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function hidden(html) {
  const out = {};
  for (const m of html.matchAll(/<input\b[^>]*type="hidden"[^>]*>/gi)) {
    const name = m[0].match(/name="([^"]+)"/i), value = m[0].match(/value="([^"]*)"/i);
    if (name) out[name[1]] = value ? decode(value[1]) : "";
  }
  return out;
}

function rows(html, defaultOrg) {
  const out = [];
  for (const tr of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const c = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => text(m[1]));
    const date = c[2]?.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (c.length < 4 || !c[0] || !c[1] || !date) continue;
    out.push({ advt: c[0].slice(0, 60), title: c[1].slice(0, 200), end: `${date[3]}-${date[2]}-${date[1]}`,
      fee: /^\d+$/.test(c[3]) ? "₹" + c[3] : c[3].slice(0, 60) || null, org: defaultOrg });
  }
  return out;
}

class Fetcher {
  cookies = new Map();
  remember(res) {
    for (const line of res.headers.getSetCookie?.() || []) {
      const [pair] = line.split(";"); const i = pair.indexOf("=");
      if (i > 0) this.cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1));
    }
  }
  async go(url, init = {}) {
    const headers = { "user-agent": UA, ...(init.headers || {}) };
    if (this.cookies.size) headers.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(20000) });
    this.remember(res);
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return res;
  }
}

async function readSite(site) {
  const f = new Fetcher();
  const home = await (await f.go(site.home)).text();
  const link = home.match(/href="([^"]*AdvtList\.aspx\?type=[^"]+)"/i);
  const listUrl = new URL(link ? decode(link[1]) : site.fallback, site.home).href;
  const page = await (await f.go(listUrl)).text();
  const select = page.match(/<select\b[^>]*name="ddlDept"[\s\S]*?<\/select>/i);
  if (!select) return rows(page, site.org || null); // list shown straight away
  const fields = hidden(page), found = [];
  const options = [...select[0].matchAll(/<option\b[^>]*value="([^"]*)"[^>]*>([\s\S]*?)<\/option>/gi)]
    .map((m) => [m[1], text(m[2])]).filter(([v]) => v && v !== "0");
  for (const [value, name] of options) {
    const code = name.match(/^[A-Za-z]+/)?.[0] || name;
    const body = new URLSearchParams({ ...fields, __EVENTTARGET: "ddlDept", ddlDept: value });
    const html = await (await f.go(listUrl, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" } })).text();
    found.push(...rows(html, ORGS[code] || name.slice(0, 120)));
  }
  return found;
}

// A notification link is only kept if the file really is a PDF
async function pdfLink(advt) {
  const url = `https://ojas.gujarat.gov.in/ojas1/AdvtDetailFiles/${advt.replace(/\//g, "_")}.pdf`;
  try {
    const res = await fetch(url, { headers: { "user-agent": UA, range: "bytes=0-4" }, signal: AbortSignal.timeout(15000) });
    const head = res.ok ? new TextDecoder().decode((await res.arrayBuffer()).slice(0, 5)) : "";
    return head === "%PDF-" ? url : null;
  } catch { return null; }
}

export async function syncOjas(env) {
  const db = env.DB;
  const result = { found: 0, added: 0, updated: 0, errors: [] };
  const seen = [];
  for (const site of SITES) {
    try { for (const r of await readSite(site)) seen.push({ ...r, site }); }
    catch (e) { result.errors.push(`${site.key}: ${e.message}`.slice(0, 160)); }
  }
  result.found = seen.length;
  if (seen.length) {
    const have = new Map((await db.prepare("SELECT id, ext_key, source_url FROM jobs WHERE ext_key IS NOT NULL").all()).results.map((r) => [r.ext_key, r]));
    const stmts = [];
    for (const r of seen) {
      const key = `${r.site.key}:${r.advt}`, old = have.get(key);
      if (old) {
        stmts.push(db.prepare(`UPDATE jobs SET end_date=?, fee=COALESCE(?, fee), title=CASE WHEN edited=0 THEN ? ELSE title END, updated_at=datetime('now') WHERE id=?`)
          .bind(r.end, r.fee, r.title, old.id));
        result.updated++;
      } else if (result.added < MAX_NEW) {
        const pdf = r.site.pdfs ? await pdfLink(r.advt) : null;
        stmts.push(db.prepare(`INSERT INTO jobs (kind, title, org, location, fee, end_date, advt_no, source_url, apply_url, auto, ext_key, created_by)
          VALUES ('govt', ?, ?, 'Gujarat', ?, ?, ?, ?, ?, 1, ?, ?)`)
          .bind(r.title, r.org, r.fee, r.end, r.advt, pdf, r.site.home, key, "OJAS auto"));
        result.added++;
      }
    }
    // Automatic entries nobody touched are dropped two months after their last date
    stmts.push(db.prepare("DELETE FROM jobs WHERE auto=1 AND edited=0 AND end_date < date('now','-60 days')"));
    await db.batch(stmts);
  }
  const msg = result.errors.length && !seen.length ? "Failed: " + result.errors.join("; ")
    : `OK: ${result.found} advertisements, ${result.added} new` + (result.errors.length ? ". Problem: " + result.errors.join("; ") : "");
  await db.batch(["jobs_sync_msg", "jobs_sync_at"].map((k, i) =>
    db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .bind(k, i ? new Date().toISOString() : str(msg, 300))));
  return { ...result, message: msg };
}
