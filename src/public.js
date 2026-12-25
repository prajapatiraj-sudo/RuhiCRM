// Customer-facing API: no login. Abuse is limited by rate limits, upload tokens and size/type checks.
import { currentUser } from "./auth.js";
import { publicForms } from "./forms.js";
import { publicJobs } from "./jobs.js";
import { publicMarket } from "./market.js";
import { json, bad, int, hmac, safeEqual, str, body, parseJSON, normPhone, newCode, clientIP, rateLimited, putFile, deleteFiles } from "./util.js";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 12;
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const UPLOAD_TOKEN_MINUTES = 60;

const serviceOut = (s) => ({
  id: s.id, name_en: s.name_en, name_gu: s.name_gu, desc_en: s.desc_en, desc_gu: s.desc_gu, fee: s.fee,
  docs: parseJSON(s.docs, []), fields: parseJSON(s.fields, []),
  needs_photo: !!s.needs_photo, needs_signature: !!s.needs_signature, is_custom: !!s.is_custom,
});

// Money received, in whole rupees; empty = not recorded
export const amount = (v) => { const n = int(v); return n == null || n < 0 ? null : Math.min(n, 10000000); };

async function uploadToken(env, code) {
  const exp = Date.now() + UPLOAD_TOKEN_MINUTES * 60000;
  return `${exp}.${await hmac(env.SESSION_SECRET, "upload:" + code + ":" + exp)}`;
}
async function checkUploadToken(env, code, tok) {
  const [exp, sig] = String(tok || "").split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(env.SESSION_SECRET, "upload:" + code + ":" + exp));
}

export async function handlePublic(req, env, url, seg) {
  const db = env.DB;
  const method = req.method;

  // GET /api/public/forms — government forms library
  if (seg[2] === "forms" && method === "GET") return publicForms(env, url, seg);

  // GET /api/public/market-jobs — online private jobs (Adzuna)
  if (seg[2] === "market-jobs" && method === "GET") return publicMarket(env, req, url);

  // GET /api/public/jobs — Gujarat job vacancies
  if (seg[2] === "jobs" && method === "GET") return publicJobs(env, url);

  // GET /api/public/services
  if (seg[2] === "services" && method === "GET") {
    const [svc, set] = await db.batch([
      db.prepare("SELECT * FROM services WHERE active=1 ORDER BY sort, id"),
      db.prepare("SELECT key, value FROM settings WHERE key IN ('shop_phone','shop_email','shop_address')"),
    ]);
    return json({
      retention_days: Number(env.RETENTION_DAYS || 90),
      contact: Object.fromEntries(set.results.map((r) => [r.key, r.value])),
      services: svc.results.map(serviceOut),
    });
  }

  // POST /api/public/requests  -> creates a draft, returns code + upload token
  if (seg[2] === "requests" && !seg[3] && method === "POST") {
    // Shop staff filling the form for a customer are logged in: no rate limit, and the request is linked to them
    const staff = await currentUser(req, env);
    if (!staff && (await rateLimited(env.SUBMIT_LIMITER, "submit:" + clientIP(req, env)))) return bad("Too many requests. Try again in a minute.", 429);
    const b = await body(req);
    if (b.website) return bad("Invalid", 400); // honeypot field, humans never fill it
    const svc = await db.prepare("SELECT * FROM services WHERE id=? AND active=1").bind(Number(b.service_id) || 0).first();
    if (!svc) return bad("Service not found");
    const name = str(b.name, 200), phone = normPhone(b.phone);
    if (!name) return bad("Name is required");
    if (!/^\d{10}$/.test(phone)) return bad("Enter a valid 10-digit mobile number");
    if (!b.consent) return bad("Consent is required");

    // Only keep answers to fields the service actually asks for
    const fields = parseJSON(svc.fields, []);
    const extra = {};
    for (let i = 0; i < fields.length; i++) {
      const v = str(b.extra?.[i], 500);
      if (fields[i].required && !v) return bad(`Required: ${fields[i].en}`);
      if (v) extra[fields[i].en] = v;
    }

    const code = newCode();
    const row = await db
      .prepare(`INSERT INTO service_requests (code, service_id, name, phone, email, address, details, extra, lang, consent_at, created_by, amount, paid_by)
                VALUES (?,?,?,?,?,?,?,?,?,datetime('now'),?,?,?) RETURNING id, code`)
      .bind(code, svc.id, name, phone, str(b.email, 200), str(b.address, 500), str(b.details, 2000),
            JSON.stringify(extra), b.lang === "gu" ? "gu" : "en",
            staff ? staff.id : null, staff ? amount(b.amount) : null, staff && amount(b.amount) != null ? staff.id : null)
      .first();
    return json({ code: row.code, token: await uploadToken(env, row.code) }, 201);
  }

  // PUT /api/public/requests/:code/files?kind=photo|signature|doc:N  (raw body, streamed to R2)
  if (seg[2] === "requests" && seg[3] && seg[4] === "files" && method === "PUT") {
    const code = seg[3];
    if (!(await checkUploadToken(env, code, req.headers.get("x-upload-token")))) return bad("Upload link expired", 403);
    const type = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const size = Number(req.headers.get("content-length") || 0);
    if (!ALLOWED_TYPES.includes(type)) return bad("Only JPG, PNG, WEBP or PDF allowed", 415);
    if (!size) return bad("Empty file", 411);
    if (size > MAX_FILE_BYTES) return bad("File too large (max 5 MB)", 413);

    const r = await db.prepare(
      `SELECT r.id, r.status, s.docs, s.needs_photo, s.needs_signature, s.is_custom,
              (SELECT COUNT(*) FROM request_files f WHERE f.request_id=r.id) nfiles
       FROM service_requests r JOIN services s ON s.id=r.service_id WHERE r.code=?`).bind(code).first();
    if (!r) return bad("Not found", 404);
    if (r.status !== "draft") return bad("Request already submitted", 409);
    if (r.nfiles >= MAX_FILES_PER_REQUEST) return bad("Too many files", 400);

    const kind = url.searchParams.get("kind") || "";
    const docs = parseJSON(r.docs, []);
    let label;
    if (kind === "photo" && (r.needs_photo || r.is_custom)) label = "Photo";
    else if (kind === "signature" && (r.needs_signature || r.is_custom)) label = "Signature";
    else if (/^doc:\d+$/.test(kind) && docs[Number(kind.slice(4))]) label = docs[Number(kind.slice(4))].en;
    else if (/^extra:\d+$/.test(kind) && Number(kind.slice(6)) < MAX_FILES_PER_REQUEST) label = str(url.searchParams.get("label"), 80) || "Other document";
    else return bad("Invalid file kind");

    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" }[type];
    const key = `requests/${code}/${kind.replace(":", "-")}-${crypto.randomUUID()}.${ext}`;
    await putFile(env, key, req.body, type);

    // Replace any earlier upload of the same kind (customer retried)
    const old = await db.prepare("SELECT id, r2_key FROM request_files WHERE request_id=? AND kind=?").bind(r.id, kind).all();
    if (old.results.length) {
      await deleteFiles(env, old.results.map((o) => o.r2_key));
      await db.prepare("DELETE FROM request_files WHERE request_id=? AND kind=?").bind(r.id, kind).run();
    }
    await db.prepare("INSERT INTO request_files (request_id, kind, label, r2_key, content_type, size) VALUES (?,?,?,?,?,?)")
      .bind(r.id, kind, label, key, type, size).run();
    return json({ ok: true }, 201);
  }

  // POST /api/public/requests/:code/submit -> verifies required files, moves draft -> submitted
  if (seg[2] === "requests" && seg[3] && seg[4] === "submit" && method === "POST") {
    const code = seg[3];
    if (!(await checkUploadToken(env, code, req.headers.get("x-upload-token")))) return bad("Link expired", 403);
    const r = await db.prepare(
      `SELECT r.*, s.docs, s.needs_photo, s.needs_signature FROM service_requests r
       JOIN services s ON s.id=r.service_id WHERE r.code=?`).bind(code).first();
    if (!r) return bad("Not found", 404);
    if (r.status !== "draft") return json({ ok: true, code });
    const have = new Set((await db.prepare("SELECT kind FROM request_files WHERE request_id=?").bind(r.id).all()).results.map((f) => f.kind));
    const missing = [];
    if (r.needs_photo && !have.has("photo")) missing.push("Photo");
    if (r.needs_signature && !have.has("signature")) missing.push("Signature");
    parseJSON(r.docs, []).forEach((d, i) => { if (d.required && !have.has("doc:" + i)) missing.push(d.en); });
    if (missing.length) return json({ error: "Missing: " + missing.join(", "), missing }, 400);

    // Link to (or create) a CRM customer by mobile number
    let cust = await db.prepare("SELECT id FROM customers WHERE phone=?").bind(r.phone).first();
    if (!cust) {
      cust = await db.prepare("INSERT INTO customers (name, phone, email, address) VALUES (?,?,?,?) RETURNING id")
        .bind(r.name, r.phone, r.email, r.address).first();
    }
    await db.batch([
      db.prepare(`UPDATE service_requests SET status='submitted', customer_id=?, updated_at=datetime('now'),
                  paid_at=CASE WHEN amount IS NOT NULL THEN datetime('now') END WHERE id=?`).bind(cust.id, r.id),
      db.prepare("INSERT INTO request_events (request_id, status, note, is_public, user_id) VALUES (?, 'submitted', 'Request received', 1, ?)").bind(r.id, r.created_by),
    ]);
    return json({ ok: true, code });
  }

  // GET /api/public/status?code=..&phone=..
  if (seg[2] === "status" && method === "GET") {
    if (await rateLimited(env.STATUS_LIMITER, "status:" + clientIP(req, env))) return bad("Too many attempts. Try again in a minute.", 429);
    const code = String(url.searchParams.get("code") || "").trim().toUpperCase();
    const phone = normPhone(url.searchParams.get("phone"));
    const r = await db.prepare(
      `SELECT r.id, r.code, r.status, r.public_remark, r.created_at, r.updated_at, r.name, r.phone, r.extra,
              s.name_en, s.name_gu, s.fee, s.is_custom
       FROM service_requests r JOIN services s ON s.id=r.service_id
       WHERE r.code=? AND r.phone=? AND r.status!='draft'`).bind(code, phone).first();
    if (!r) return bad("No request found for this tracking ID and mobile number", 404);
    // Caller already proved they know code + mobile, so return what the acknowledgement slip needs
    const [events, files] = await db.batch([
      db.prepare("SELECT status, note, created_at FROM request_events WHERE request_id=? AND is_public=1 ORDER BY id").bind(r.id),
      db.prepare("SELECT kind, label FROM request_files WHERE request_id=? ORDER BY id").bind(r.id),
    ]);
    const extra = parseJSON(r.extra, {});
    const custom_title = r.is_custom ? Object.values(extra)[0] || null : null;
    delete r.id; delete r.extra;
    return json({ ...r, custom_title, details: extra, documents: files.results.map((f) => f.label), timeline: events.results });
  }

  return bad("Not found", 404);
}
