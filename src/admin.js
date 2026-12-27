// Admin API (login required): CRM customers/enquiries, service requests, services, files
import { json, bad, str, int, bool, body, parseJSON, normPhone, getFile, deleteFiles } from "./util.js";
import { hashPassword, OWNER } from "./auth.js";
import { amount } from "./public.js";
import { adminForms } from "./forms.js";
import { adminJobs } from "./jobs.js";
import { adminRegister } from "./register.js";

const ENQ_STATUSES = ["new", "followup", "converted", "lost"];
export const REQ_STATUSES = ["submitted", "in_review", "docs_needed", "in_progress", "completed", "rejected", "cancelled"];
const CLOSED = ["completed", "rejected", "cancelled"];
const IST_TODAY = "date('now','+330 minutes')";
// Name of the user in a created_by / paid_by / user_id column (0 = built-in owner login)
const USER_NAME = (col) => `CASE WHEN ${col}=0 THEN '${OWNER.name}' ELSE (SELECT name FROM users WHERE id=${col}) END`;

// For "Other / Any service" requests, show what the customer typed as the title
function withCustomTitle(r) {
  const out = { ...r };
  if (r.is_custom) {
    const asked = Object.values(parseJSON(r.extra, {}))[0];
    if (asked) out.custom_title = asked;
  }
  if (typeof out.extra === "string") delete out.extra;
  return out;
}

// Metres between a GPS point and the shop location from settings (null if the shop location is not set)
async function distanceFromShop(db, lat, lng) {
  const { results } = await db.prepare("SELECT key, value FROM settings WHERE key IN ('shop_lat','shop_lng')").all();
  const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
  const sLat = parseFloat(s.shop_lat), sLng = parseFloat(s.shop_lng);
  if (!isFinite(sLat) || !isFinite(sLng)) return null;
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat - sLat) * rad, dLng = (lng - sLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(sLat * rad) * Math.cos(lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

// Income from amounts recorded on requests, by IST date of recording (admin only)
async function incomeStats(db) {
  const D = "date(r.paid_at, '+330 minutes')";
  const MONTH = "strftime('%Y-%m', r.paid_at, '+330 minutes') = strftime('%Y-%m', 'now', '+330 minutes')";
  const base = "FROM service_requests r WHERE r.paid_at IS NOT NULL AND r.amount IS NOT NULL AND r.status!='draft'";
  const [sum, days, people, svcs] = await db.batch([
    db.prepare(`SELECT
        COALESCE(SUM(CASE WHEN ${D} = ${IST_TODAY} THEN r.amount END), 0) today,
        COUNT(CASE WHEN ${D} = ${IST_TODAY} THEN 1 END) today_count,
        COALESCE(SUM(CASE WHEN ${D} = date(${IST_TODAY}, '-1 day') THEN r.amount END), 0) yesterday,
        COALESCE(SUM(CASE WHEN ${D} >= date(${IST_TODAY}, '-6 days') THEN r.amount END), 0) week,
        COALESCE(SUM(CASE WHEN ${MONTH} THEN r.amount END), 0) month,
        COUNT(CASE WHEN ${MONTH} THEN 1 END) month_count
      ${base}`),
    db.prepare(`SELECT ${D} day, SUM(r.amount) total, COUNT(*) n ${base} AND ${D} >= date(${IST_TODAY}, '-29 days') GROUP BY day ORDER BY day DESC`),
    db.prepare(`SELECT r.paid_by id, ${USER_NAME("r.paid_by")} name,
        COALESCE(SUM(CASE WHEN ${D} = ${IST_TODAY} THEN r.amount END), 0) today, SUM(r.amount) month, COUNT(*) n
      ${base} AND ${MONTH} GROUP BY r.paid_by ORDER BY month DESC`),
    db.prepare(`SELECT s.name_en, s.name_gu, COALESCE(SUM(CASE WHEN ${D} = ${IST_TODAY} THEN r.amount END), 0) today, SUM(r.amount) month, COUNT(*) n
      ${base.replace("FROM service_requests r", "FROM service_requests r JOIN services s ON s.id=r.service_id")} AND ${MONTH}
      GROUP BY s.id ORDER BY month DESC`),
  ]);
  return { ...sum.results[0], days: days.results, byUser: people.results, byService: svcs.results };
}

export async function purgeRequestFiles(env, requestId) {
  const { results } = await env.DB.prepare("SELECT r2_key FROM request_files WHERE request_id=?").bind(requestId).all();
  await deleteFiles(env, results.map((f) => f.r2_key));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM request_files WHERE request_id=?").bind(requestId),
    env.DB.prepare("UPDATE service_requests SET docs_purged_at=datetime('now') WHERE id=?").bind(requestId),
  ]);
  return results.length;
}

function parseLines(text) {
  // "English | ગુજરાતી" per line, leading * = required
  return String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 15).map((l) => {
    const required = l.startsWith("*");
    const [en, gu] = l.replace(/^\*\s*/, "").split("|").map((x) => x.trim());
    return { en: en.slice(0, 120), gu: (gu || "").slice(0, 120), required };
  });
}

export async function handleAdmin(req, env, url, seg, user) {
  const db = env.DB;
  const method = req.method;
  const id = seg[2] ? Number(seg[2]) : null;
  const isAdmin = user.role === "admin";

  // Staff can work on requests, enquiries and customers. Deleting, the service catalog, shop settings,
  // users and income figures are admin-only.
  const adminOnly = method === "DELETE" || seg[1] === "users" || seg[3] === "purge-files"
    || (seg[1] === "services" && method !== "GET") || (seg[1] === "forms" && method !== "GET") || (seg[1] === "settings" && method !== "GET")
    || (seg[1] === "attendance" && method === "PUT");
  if (adminOnly && !isAdmin) return bad("Only admin can do this", 403);

  // ---------- daily income register ----------
  if (seg[1] === "register") return adminRegister(req, env, url, seg, user);

  // ---------- attendance ----------
  if (seg[1] === "attendance") {
    const ATT_COLS = `a.*, u.name user_name, u.username, ${USER_NAME("a.edited_by")} edited_by_name`;
    // My current status: open shift (if any) and today's shifts
    if (seg[2] === "me" && method === "GET") {
      if (!user.id) return json({ owner: true });
      const { results } = await db.prepare(`SELECT ${ATT_COLS} FROM attendance a JOIN users u ON u.id=a.user_id
          WHERE a.user_id=? AND (a.out_at IS NULL OR date(a.in_at, '+330 minutes') = ${IST_TODAY}) ORDER BY a.id DESC LIMIT 10`).bind(user.id).all();
      return json({ open: results.find((a) => !a.out_at) || null, today: results });
    }
    // Clock in / out with the phone's GPS position
    if (seg[2] === "clock" && method === "POST") {
      if (!user.id) return bad("The owner login has no attendance. Create your own user in Team to clock in.");
      const b = await body(req);
      const lat = Number(b.lat), lng = Number(b.lng);
      if (b.lat == null || b.lng == null || !isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
        return bad("Location is required. Allow location access and try again.");
      const acc = int(b.acc);
      const dist = await distanceFromShop(db, lat, lng);
      const open = await db.prepare("SELECT id FROM attendance WHERE user_id=? AND out_at IS NULL ORDER BY id DESC").bind(user.id).first();
      if (b.action === "in") {
        if (open) return bad("Already clocked in. Clock out first.");
        const row = await db.prepare("INSERT INTO attendance (user_id, in_lat, in_lng, in_acc, in_dist) VALUES (?,?,?,?,?) RETURNING *")
          .bind(user.id, lat, lng, acc, dist).first();
        return json(row, 201);
      }
      if (b.action === "out") {
        if (!open) return bad("You are not clocked in.");
        const row = await db.prepare("UPDATE attendance SET out_at=datetime('now'), out_lat=?, out_lng=?, out_acc=?, out_dist=? WHERE id=? RETURNING *")
          .bind(lat, lng, acc, dist, open.id).first();
        return json(row);
      }
      return bad("Invalid action");
    }
    // List: admins see everyone (optionally one user), staff only themselves. from/to are IST dates.
    if (!id && method === "GET") {
      const from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("from") || "") ? url.searchParams.get("from") : null;
      const to = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("to") || "") ? url.searchParams.get("to") : from;
      const who = isAdmin ? Number(url.searchParams.get("user") || 0) : user.id;
      let sql = `SELECT ${ATT_COLS} FROM attendance a JOIN users u ON u.id=a.user_id WHERE 1=1`;
      const args = [];
      if (from) { sql += ` AND date(a.in_at, '+330 minutes') BETWEEN ? AND ?`; args.push(from, to); }
      if (who) { sql += " AND a.user_id=?"; args.push(who); }
      sql += " ORDER BY a.in_at DESC LIMIT 1000";
      return json((await db.prepare(sql).bind(...args).all()).results);
    }
    // Admin correction of times (given as IST "YYYY-MM-DDTHH:MM")
    if (id && method === "PUT") {
      const b = await body(req);
      const ts = (v) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v || "") ? v.replace("T", " ") + ":00" : null);
      const inAt = ts(b.in_at), outAt = ts(b.out_at);
      if (!inAt) return bad("Clock-in time is required");
      if (outAt && outAt <= inAt) return bad("Clock-out must be after clock-in");
      const row = await db.prepare(`UPDATE attendance SET in_at=datetime(?, '-330 minutes'),
          out_at=CASE WHEN ? IS NULL THEN NULL ELSE datetime(?, '-330 minutes') END, note=?, edited_by=? WHERE id=? RETURNING id`)
        .bind(inAt, outAt, outAt, str(b.note, 300), user.id, id).first();
      return row ? json(row) : bad("Not found", 404);
    }
    if (id && method === "DELETE") {
      await db.prepare("DELETE FROM attendance WHERE id=?").bind(id).run();
      return json({ ok: true });
    }
  }

  // ---------- users (admin only) ----------
  if (seg[1] === "users") {
    if (!id && method === "GET") {
      const { results } = await db.prepare(
        `SELECT u.id, u.username, u.name, u.role, u.active, u.last_login_at, u.created_at,
                (SELECT COUNT(*) FROM service_requests r WHERE r.created_by=u.id AND r.status!='draft') nreq
         FROM users u ORDER BY u.active DESC, u.name`).all();
      return json(results);
    }
    if (method === "POST" || (id && method === "PUT")) {
      const b = await body(req);
      const name = str(b.name, 100);
      const username = String(b.username || "").trim().toLowerCase();
      const role = b.role === "admin" ? "admin" : "staff";
      const password = b.password ? String(b.password) : "";
      if (!name) return bad("Name is required");
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) return bad("Username: 3-30 letters/numbers, no spaces");
      if (username === OWNER.username) return bad(`"${OWNER.username}" is reserved for the owner login`);
      if ((!id || password) && password.length < 6) return bad("Password must be at least 6 characters");
      if (id && id === user.id && (role !== "admin" || !bool(b.active))) return bad("You cannot remove your own admin access");
      const dup = await db.prepare("SELECT id FROM users WHERE username=? AND id!=?").bind(username, id || 0).first();
      if (dup) return bad("Username already taken");
      const hash = password ? await hashPassword(password) : null;
      if (!id) {
        const row = await db.prepare("INSERT INTO users (username, name, role, pass_hash) VALUES (?,?,?,?) RETURNING id")
          .bind(username, name, role, hash).first();
        return json({ id: row.id }, 201);
      }
      const active = bool(b.active);
      // New password or deactivation logs the user out everywhere
      const row = await db.prepare(`UPDATE users SET username=?, name=?, role=?, active=?, pass_hash=COALESCE(?, pass_hash),
          session_ver=session_ver + CASE WHEN ? IS NOT NULL OR active!=? OR role!=? THEN 1 ELSE 0 END WHERE id=? RETURNING id`)
        .bind(username, name, role, active, hash, hash, active, role, id).first();
      return row ? json({ id: row.id }) : bad("Not found", 404);
    }
    if (id && method === "DELETE") {
      if (id === user.id) return bad("You cannot delete yourself");
      // Keep the user's name on past records: deactivate instead of deleting if they did any work
      const used = await db.prepare(`SELECT (SELECT COUNT(*) FROM service_requests WHERE created_by=?1 OR paid_by=?1)
          + (SELECT COUNT(*) FROM request_events WHERE user_id=?1)
          + (SELECT COUNT(*) FROM income_entries WHERE created_by=?1) n`).bind(id).first();
      if (used.n) {
        await db.prepare("UPDATE users SET active=0, session_ver=session_ver+1 WHERE id=?").bind(id).run();
        return json({ ok: true, deactivated: true });
      }
      await db.prepare("DELETE FROM users WHERE id=?").bind(id).run();
      return json({ ok: true });
    }
  }

  // ---------- stats ----------
  if (seg[1] === "stats") {
    const IST = (col) => `date(${col}, '+330 minutes')`;
    const [byStatus, totals, due, reqs, period, bySvc, activity] = await db.batch([
      db.prepare("SELECT status, COUNT(*) n FROM enquiries GROUP BY status"),
      db.prepare("SELECT (SELECT COUNT(*) FROM customers) customers, (SELECT COUNT(*) FROM enquiries) enquiries"),
      db.prepare(`SELECT COUNT(*) n FROM enquiries WHERE status IN ('new','followup') AND followup_date IS NOT NULL AND followup_date <= ${IST_TODAY}`),
      db.prepare("SELECT status, COUNT(*) n FROM service_requests WHERE status!='draft' GROUP BY status"),
      db.prepare(`SELECT
          SUM(CASE WHEN ${IST("created_at")} = ${IST_TODAY} THEN 1 ELSE 0 END) today,
          SUM(CASE WHEN ${IST("created_at")} >= date(${IST_TODAY}, '-6 days') THEN 1 ELSE 0 END) week,
          SUM(CASE WHEN status='completed' AND strftime('%Y-%m', closed_at, '+330 minutes') = strftime('%Y-%m', 'now', '+330 minutes') THEN 1 ELSE 0 END) completed_month,
          SUM(CASE WHEN status='completed' AND ${IST("closed_at")} = ${IST_TODAY} THEN 1 ELSE 0 END) completed_today,
          COUNT(*) total
        FROM service_requests WHERE status!='draft'`),
      db.prepare(`SELECT s.id, s.name_en, s.name_gu, s.is_custom, COUNT(r.id) total,
          SUM(CASE WHEN r.status IN ('completed','rejected','cancelled') THEN 0 ELSE 1 END) open,
          SUM(CASE WHEN r.status='completed' THEN 1 ELSE 0 END) completed
        FROM services s JOIN service_requests r ON r.service_id=s.id AND r.status!='draft'
        GROUP BY s.id ORDER BY total DESC`),
      db.prepare(`SELECT e.status, e.note, e.is_public, e.created_at, r.id request_id, r.code, r.name, s.name_en, s.name_gu
        FROM request_events e JOIN service_requests r ON r.id=e.request_id JOIN services s ON s.id=r.service_id
        WHERE r.status!='draft' ORDER BY e.id DESC LIMIT 12`),
    ]);
    const out = { byStatus: byStatus.results, ...totals.results[0], dueToday: due.results[0].n, requests: reqs.results,
      period: period.results[0], byService: bySvc.results, activity: activity.results };
    if (isAdmin) out.income = await incomeStats(db);
    return json(out);
  }

  // ---------- customers ----------
  if (seg[1] === "customers") {
    if (!id && method === "GET") {
      const q = `%${url.searchParams.get("q") || ""}%`;
      const { results } = await db.prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM enquiries e WHERE e.customer_id=c.id) enquiry_count,
                (SELECT COUNT(*) FROM service_requests r WHERE r.customer_id=c.id) request_count
         FROM customers c WHERE c.name LIKE ?1 OR c.phone LIKE ?1 OR c.email LIKE ?1 ORDER BY c.id DESC LIMIT 200`).bind(q).all();
      return json(results);
    }
    if (!id && method === "POST") {
      const b = await body(req);
      if (!str(b.name)) return bad("Name is required");
      const row = await db.prepare("INSERT INTO customers (name, phone, email, address, notes) VALUES (?,?,?,?,?) RETURNING *")
        .bind(str(b.name, 200), normPhone(b.phone) || null, str(b.email, 200), str(b.address), str(b.notes)).first();
      return json(row, 201);
    }
    if (id && method === "GET") {
      const c = await db.prepare("SELECT * FROM customers WHERE id=?").bind(id).first();
      if (!c) return bad("Not found", 404);
      const [enq, reqs] = await db.batch([
        db.prepare("SELECT * FROM enquiries WHERE customer_id=? ORDER BY id DESC").bind(id),
        db.prepare(`SELECT r.id, r.code, r.status, r.created_at, r.extra, s.name_en, s.name_gu, s.is_custom FROM service_requests r
                    JOIN services s ON s.id=r.service_id WHERE r.customer_id=? AND r.status!='draft' ORDER BY r.id DESC`).bind(id),
      ]);
      return json({ ...c, enquiries: enq.results, requests: reqs.results.map(withCustomTitle) });
    }
    if (id && method === "PUT") {
      const b = await body(req);
      if (!str(b.name)) return bad("Name is required");
      const row = await db.prepare("UPDATE customers SET name=?, phone=?, email=?, address=?, notes=?, updated_at=datetime('now') WHERE id=? RETURNING *")
        .bind(str(b.name, 200), normPhone(b.phone) || null, str(b.email, 200), str(b.address), str(b.notes), id).first();
      return row ? json(row) : bad("Not found", 404);
    }
    if (id && method === "DELETE") {
      // Full erasure: files in R2, requests, enquiries, customer
      const { results } = await db.prepare("SELECT id FROM service_requests WHERE customer_id=?").bind(id).all();
      for (const r of results) await purgeRequestFiles(env, r.id);
      await db.batch([
        db.prepare("DELETE FROM request_events WHERE request_id IN (SELECT id FROM service_requests WHERE customer_id=?)").bind(id),
        db.prepare("DELETE FROM service_requests WHERE customer_id=?").bind(id),
        db.prepare("DELETE FROM followups WHERE enquiry_id IN (SELECT id FROM enquiries WHERE customer_id=?)").bind(id),
        db.prepare("DELETE FROM enquiries WHERE customer_id=?").bind(id),
        db.prepare("DELETE FROM customers WHERE id=?").bind(id),
      ]);
      return json({ ok: true });
    }
  }

  // ---------- enquiries ----------
  if (seg[1] === "enquiries") {
    if (!id && method === "GET") {
      const status = url.searchParams.get("status");
      const q = `%${url.searchParams.get("q") || ""}%`;
      const due = url.searchParams.get("due") === "1";
      let sql = `SELECT e.*, c.name customer_name, c.phone customer_phone FROM enquiries e JOIN customers c ON c.id=e.customer_id
                 WHERE (e.subject LIKE ?1 OR c.name LIKE ?1 OR c.phone LIKE ?1)`;
      const args = [q];
      if (status && ENQ_STATUSES.includes(status)) { sql += " AND e.status=?2"; args.push(status); }
      if (due) sql += ` AND e.status IN ('new','followup') AND e.followup_date IS NOT NULL AND e.followup_date <= ${IST_TODAY}`;
      sql += due ? " ORDER BY e.followup_date ASC LIMIT 200" : " ORDER BY e.id DESC LIMIT 200";
      return json((await db.prepare(sql).bind(...args).all()).results);
    }
    if (!id && method === "POST") {
      const b = await body(req);
      let customerId = int(b.customer_id);
      if (!str(b.subject)) return bad("Subject is required");
      if (!customerId) {
        if (!str(b.customer_name)) return bad("Choose a customer or enter a new name");
        const phone = normPhone(b.customer_phone) || null;
        const existing = phone ? await db.prepare("SELECT id FROM customers WHERE phone=?").bind(phone).first() : null;
        customerId = existing?.id ?? (await db.prepare("INSERT INTO customers (name, phone) VALUES (?,?) RETURNING id")
          .bind(str(b.customer_name, 200), phone).first()).id;
      }
      const status = ENQ_STATUSES.includes(b.status) ? b.status : "new";
      const row = await db.prepare(`INSERT INTO enquiries (customer_id, subject, details, source, status, budget, followup_date)
                                    VALUES (?,?,?,?,?,?,?) RETURNING *`)
        .bind(customerId, str(b.subject, 300), str(b.details), str(b.source, 50), status, int(b.budget), str(b.followup_date, 10)).first();
      return json(row, 201);
    }
    if (id && !seg[3] && method === "GET") {
      const e = await db.prepare(`SELECT e.*, c.name customer_name, c.phone customer_phone FROM enquiries e
                                  JOIN customers c ON c.id=e.customer_id WHERE e.id=?`).bind(id).first();
      if (!e) return bad("Not found", 404);
      const { results } = await db.prepare("SELECT * FROM followups WHERE enquiry_id=? ORDER BY id DESC").bind(id).all();
      return json({ ...e, followups: results });
    }
    if (id && !seg[3] && method === "PUT") {
      const b = await body(req);
      if (!str(b.subject)) return bad("Subject is required");
      const status = ENQ_STATUSES.includes(b.status) ? b.status : "new";
      const row = await db.prepare(`UPDATE enquiries SET subject=?, details=?, source=?, status=?, budget=?, followup_date=?, updated_at=datetime('now')
                                    WHERE id=? RETURNING *`)
        .bind(str(b.subject, 300), str(b.details), str(b.source, 50), status, int(b.budget), str(b.followup_date, 10), id).first();
      return row ? json(row) : bad("Not found", 404);
    }
    if (id && !seg[3] && method === "DELETE") {
      await db.batch([
        db.prepare("DELETE FROM followups WHERE enquiry_id=?").bind(id),
        db.prepare("DELETE FROM enquiries WHERE id=?").bind(id),
      ]);
      return json({ ok: true });
    }
    if (id && seg[3] === "followups" && method === "POST") {
      const b = await body(req);
      if (!str(b.note)) return bad("Note is empty");
      const sets = ["updated_at=datetime('now')"], args = [];
      if (ENQ_STATUSES.includes(b.status)) { sets.push("status=?"); args.push(b.status); }
      if (b.followup_date !== undefined) { sets.push("followup_date=?"); args.push(str(b.followup_date, 10)); }
      await db.batch([
        db.prepare("INSERT INTO followups (enquiry_id, note) VALUES (?,?)").bind(id, str(b.note)),
        db.prepare(`UPDATE enquiries SET ${sets.join(", ")} WHERE id=?`).bind(...args, id),
      ]);
      return json({ ok: true }, 201);
    }
  }

  // ---------- service requests ----------
  if (seg[1] === "requests") {
    if (!id && method === "GET") {
      const status = url.searchParams.get("status");
      const q = `%${url.searchParams.get("q") || ""}%`;
      let sql = `SELECT r.id, r.code, r.name, r.phone, r.status, r.created_at, r.updated_at, r.lang, r.extra, s.name_en, s.name_gu, s.is_custom,
                        r.amount, r.created_by, ${USER_NAME("r.created_by")} created_by_name,
                        (SELECT COUNT(*) FROM request_files f WHERE f.request_id=r.id) nfiles
                 FROM service_requests r JOIN services s ON s.id=r.service_id
                 WHERE r.status!='draft' AND (r.code LIKE ?1 OR r.name LIKE ?1 OR r.phone LIKE ?1)`;
      const args = [q];
      if (status === "open") sql += " AND r.status NOT IN ('completed','rejected','cancelled')";
      else if (REQ_STATUSES.includes(status)) { sql += " AND r.status=?2"; args.push(status); }
      const svc = Number(url.searchParams.get("service") || 0);
      if (svc) { sql += ` AND r.service_id=?${args.length + 1}`; args.push(svc); }
      sql += " ORDER BY r.id DESC LIMIT 300";
      return json((await db.prepare(sql).bind(...args).all()).results.map(withCustomTitle));
    }
    if (id && !seg[3] && method === "GET") {
      const r = await db.prepare(`SELECT r.*, s.name_en, s.name_gu, s.is_custom, s.fee,
                                    ${USER_NAME("r.created_by")} created_by_name, ${USER_NAME("r.paid_by")} paid_by_name
                                  FROM service_requests r JOIN services s ON s.id=r.service_id WHERE r.id=?`).bind(id).first();
      if (!r) return bad("Not found", 404);
      const [files, events] = await db.batch([
        db.prepare("SELECT id, kind, label, content_type, size, created_at FROM request_files WHERE request_id=? ORDER BY id").bind(id),
        db.prepare(`SELECT e.*, ${USER_NAME("e.user_id")} user_name FROM request_events e WHERE request_id=? ORDER BY id DESC`).bind(id),
      ]);
      return json({ ...withCustomTitle(r), extra: parseJSON(r.extra, {}), files: files.results, events: events.results });
    }
    if (id && !seg[3] && method === "PUT") {
      // Status update + note (public note is shown to the customer on the tracking page)
      const b = await body(req);
      const r = await db.prepare("SELECT status, amount FROM service_requests WHERE id=?").bind(id).first();
      if (!r) return bad("Not found", 404);
      const status = REQ_STATUSES.includes(b.status) ? b.status : r.status;
      const note = str(b.note, 1000);
      const isPublic = bool(b.is_public);
      const stmts = [db.prepare(
        `UPDATE service_requests SET status=?, internal_notes=COALESCE(?, internal_notes),
           public_remark=CASE WHEN ?=1 AND ? IS NOT NULL THEN ? WHEN ?=1 THEN NULL ELSE public_remark END,
           closed_at=CASE WHEN ? IN ('completed','rejected','cancelled') THEN COALESCE(closed_at, datetime('now')) ELSE NULL END,
           updated_at=datetime('now') WHERE id=?`)
        .bind(status, str(b.internal_notes, 4000), isPublic, note, note, status !== r.status ? 1 : 0, status, id)];
      const ev = (st, n, pub) => db.prepare("INSERT INTO request_events (request_id, status, note, is_public, user_id) VALUES (?,?,?,?,?)").bind(id, st, n, pub, user.id);
      // Money received: recording or changing it moves the income to today and to this user
      if (b.amount !== undefined) {
        const amt = amount(b.amount);
        if (amt !== r.amount) {
          stmts.push(db.prepare(`UPDATE service_requests SET amount=?1, paid_at=CASE WHEN ?1 IS NULL THEN NULL ELSE datetime('now') END,
              paid_by=CASE WHEN ?1 IS NULL THEN NULL ELSE ?2 END WHERE id=?3`).bind(amt, user.id, id),
            ev(null, amt == null ? `Amount removed (was ₹${r.amount})` : `Amount received: ₹${amt}` + (r.amount != null ? ` (was ₹${r.amount})` : ""), 0));
        }
      }
      const changed = status !== r.status;
      if (changed && (isPublic || !note)) stmts.push(ev(status, note, 1));          // status change (+ public note)
      else if (changed) stmts.push(ev(status, null, 1), ev(null, note, 0));          // status public, note private
      else if (note) stmts.push(ev(null, note, isPublic));                           // note only
      await db.batch(stmts);
      return json({ ok: true });
    }
    if (id && seg[3] === "purge-files" && method === "POST") {
      const n = await purgeRequestFiles(env, id);
      await db.prepare("INSERT INTO request_events (request_id, note, user_id) VALUES (?, ?, ?)").bind(id, `Documents deleted (${n} files)`, user.id).run();
      return json({ ok: true, deleted: n });
    }
    if (id && !seg[3] && method === "DELETE") {
      await purgeRequestFiles(env, id);
      await db.batch([
        db.prepare("DELETE FROM request_events WHERE request_id=?").bind(id),
        db.prepare("DELETE FROM service_requests WHERE id=?").bind(id),
      ]);
      return json({ ok: true });
    }
  }

  // ---------- files (private, streamed from R2) ----------
  if (seg[1] === "files" && id && method === "GET") {
    const f = await db.prepare("SELECT * FROM request_files WHERE id=?").bind(id).first();
    if (!f) return bad("Not found", 404);
    const obj = await getFile(env, f.r2_key);
    if (!obj) return bad("File missing", 404);
    const name = `${f.label || f.kind}`.replace(/[^\w.-]+/g, "_") + "." + f.r2_key.split(".").pop();
    return new Response(obj.body, {
      headers: {
        "content-type": f.content_type,
        "content-disposition": `${url.searchParams.get("dl") ? "attachment" : "inline"}; filename="${name}"`,
        "cache-control": "private, max-age=300",
        "x-content-type-options": "nosniff",
        // sandbox breaks the browser PDF viewer, so apply it to images only
        ...(f.content_type.startsWith("image/") ? { "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" } : {}),
      },
    });
  }

  // ---------- shop settings (contact shown on privacy notice) ----------
  if (seg[1] === "settings") {
    if (method === "PUT") {
      const b = await body(req);
      const keys = ["shop_phone", "shop_email", "shop_address", "shop_lat", "shop_lng", "shop_radius"];
      await db.batch(keys.filter((k) => k in b).map((k) =>
        db.prepare("INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(k, str(b[k], 300) || "")));
    }
    const { results } = await db.prepare("SELECT key, value FROM settings").all();
    return json(Object.fromEntries(results.map((r) => [r.key, r.value])));
  }

  // ---------- job vacancies ----------
  if (seg[1] === "jobs") return adminJobs(req, env, seg, user);

  // ---------- government forms ----------
  if (seg[1] === "forms") return adminForms(req, env, seg);

  // ---------- services (catalog) ----------
  if (seg[1] === "services") {
    if (!id && method === "GET") {
      const { results } = await db.prepare(
        `SELECT s.*, (SELECT COUNT(*) FROM service_requests r WHERE r.service_id=s.id AND r.status!='draft') nreq
         FROM services s ORDER BY s.sort, s.id`).all();
      return json(results.map((s) => ({ ...s, docs: parseJSON(s.docs, []), fields: parseJSON(s.fields, []) })));
    }
    if (method === "POST" || (id && method === "PUT")) {
      const b = await body(req);
      if (!str(b.name_en)) return bad("English name is required");
      const vals = [str(b.name_en, 150), str(b.name_gu, 150), str(b.desc_en, 1000), str(b.desc_gu, 1000), int(b.fee),
        JSON.stringify(parseLines(b.docs)), JSON.stringify(parseLines(b.fields)),
        bool(b.needs_photo), bool(b.needs_signature), b.active === undefined ? 1 : bool(b.active), int(b.sort) ?? 0];
      const row = id
        ? await db.prepare(`UPDATE services SET name_en=?, name_gu=?, desc_en=?, desc_gu=?, fee=?, docs=?, fields=?,
                            needs_photo=?, needs_signature=?, active=?, sort=? WHERE id=? RETURNING *`).bind(...vals, id).first()
        : await db.prepare(`INSERT INTO services (name_en, name_gu, desc_en, desc_gu, fee, docs, fields, needs_photo, needs_signature, active, sort)
                            VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING *`).bind(...vals).first();
      return row ? json(row, id ? 200 : 201) : bad("Not found", 404);
    }
    if (id && method === "DELETE") {
      const used = await db.prepare("SELECT (SELECT COUNT(*) FROM service_requests WHERE service_id=?1) + (SELECT is_custom FROM services WHERE id=?1) n").bind(id).first();
      if (used.n) {
        await db.prepare("UPDATE services SET active=0 WHERE id=?").bind(id).run();
        return json({ ok: true, deactivated: true });
      }
      await db.prepare("DELETE FROM services WHERE id=?").bind(id).run();
      return json({ ok: true });
    }
  }

  return bad("Not found", 404);
}

// Daily cleanup: abandoned drafts (>1 day) and documents of closed requests older than RETENTION_DAYS
export async function scheduledCleanup(env) {
  const days = Number(env.RETENTION_DAYS || 90);
  const db = env.DB;
  const drafts = (await db.prepare("SELECT id FROM service_requests WHERE status='draft' AND created_at < datetime('now','-1 day') LIMIT 200").all()).results;
  for (const r of drafts) {
    await purgeRequestFiles(env, r.id);
    await db.batch([
      db.prepare("DELETE FROM request_events WHERE request_id=?").bind(r.id),
      db.prepare("DELETE FROM service_requests WHERE id=?").bind(r.id),
    ]);
  }
  const old = (await db.prepare(
    `SELECT id FROM service_requests WHERE status IN (${CLOSED.map(() => "?").join(",")}) AND docs_purged_at IS NULL
     AND closed_at < datetime('now', ?) LIMIT 200`).bind(...CLOSED, `-${days} days`).all()).results;
  for (const r of old) {
    const n = await purgeRequestFiles(env, r.id);
    await db.prepare("INSERT INTO request_events (request_id, note) VALUES (?, ?)").bind(r.id, `Auto-deleted ${n} documents after ${days} days`).run();
  }
  return { drafts: drafts.length, purged: old.length };
}
