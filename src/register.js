// Daily income register. Everyone logged in can add entries; staff see only their own, admins see all.
// Deleting is admin-only (enforced in admin.js, like every other delete).
import { json, bad, str, body } from "./util.js";
import { amount } from "./public.js";
import { OWNER } from "./auth.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const todayIST = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const realDate = (d) => DATE.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;

export async function adminRegister(req, env, url, seg, user) {
  const db = env.DB;
  const method = req.method;

  // /api/register/categories[/:id]
  if (seg[2] === "categories") {
    const cid = Number(seg[3] || 0);
    if (!cid && method === "GET") return json((await db.prepare("SELECT id, name FROM income_categories ORDER BY id").all()).results);
    if (cid && method === "DELETE") {
      await db.prepare("DELETE FROM income_categories WHERE id=?").bind(cid).run();
      return json({ ok: true });
    }
    return bad("Not found", 404);
  }

  const id = seg[2] ? Number(seg[2]) : null;
  if (!id && method === "GET") {
    const from = url.searchParams.get("from") || todayIST();
    const to = url.searchParams.get("to") || from;
    if (!DATE.test(from) || !DATE.test(to)) return bad("Invalid date");
    let sql = `SELECT e.id, e.day, e.category, e.mode, e.amount, e.created_at,
        CASE WHEN e.created_by=0 THEN '${OWNER.name}' ELSE (SELECT name FROM users WHERE id=e.created_by) END by_name
      FROM income_entries e WHERE e.day BETWEEN ? AND ?`;
    const args = [from, to];
    if (user.role !== "admin") { sql += " AND e.created_by=?"; args.push(user.id); }
    sql += " ORDER BY e.day, e.id LIMIT 5000";
    return json((await db.prepare(sql).bind(...args).all()).results);
  }
  if (!id && method === "POST") {
    const b = await body(req);
    const day = b.day ? String(b.day) : todayIST();
    const category = str(String(b.category || "").replace(/\s+/g, " "), 60);
    const value = amount(b.amount);
    if (!realDate(day) || day > todayIST()) return bad("Choose today or an earlier date");
    if (!category) return bad("Choose a category");
    if (b.mode !== "cash" && b.mode !== "online") return bad("Choose Cash or Online");
    if (!value) return bad("Enter the amount");
    // A new name becomes a category; an existing one keeps its original spelling
    await db.prepare("INSERT OR IGNORE INTO income_categories (name) VALUES (?)").bind(category).run();
    const cat = await db.prepare("SELECT name FROM income_categories WHERE name=?").bind(category).first();
    const row = await db.prepare("INSERT INTO income_entries (day, category, mode, amount, created_by) VALUES (?,?,?,?,?) RETURNING *")
      .bind(day, cat.name, b.mode, value, user.id).first();
    return json(row, 201);
  }
  if (id && method === "DELETE") {
    await db.prepare("DELETE FROM income_entries WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  return bad("Not found", 404);
}
