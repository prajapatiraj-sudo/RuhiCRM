// Government forms library: the public list, and the admin's add / replace / hide
import { json, bad, str, int, bool, body, putFile, getFile, deleteFiles } from "./util.js";

export const FORM_CATS = ["aadhaar", "pan", "voter", "ration", "cert", "rto", "passport", "other"];
export const MAX_FORM_BYTES = 10 * 1024 * 1024;
const IST_TODAY = "date('now','+330 minutes')";

// An uploaded PDF wins over the built-in one. The key changes on every upload, so it also busts the cache.
const fileUrl = (f) => (f.r2_key ? `/api/public/forms/${f.id}/file?v=${f.r2_key.split("-").pop().split(".")[0]}`
  : f.path ? `/forms/pdf/${f.path}` : null);
const fileName = (f) => f.path || f.name_en.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) + ".pdf";

// GET /api/public/forms and GET /api/public/forms/:id/file
export async function publicForms(env, url, seg) {
  if (!seg[3]) {
    const { results } = await env.DB.prepare(
      "SELECT * FROM forms WHERE active=1 AND (path IS NOT NULL OR r2_key IS NOT NULL) ORDER BY sort, id").all();
    return json(results.map((f) => ({
      id: f.id, cat: f.cat, name_en: f.name_en, name_gu: f.name_gu, url: fileUrl(f), file_name: fileName(f),
      source_url: f.source_url, form_date: f.form_date, confirm: !!f.confirm, checked_on: f.checked_on,
    })));
  }
  if (seg[4] !== "file") return bad("Not found", 404);
  const f = await env.DB.prepare("SELECT * FROM forms WHERE id=? AND active=1").bind(Number(seg[3])).first();
  const obj = f?.r2_key ? await getFile(env, f.r2_key) : null;
  if (!obj) return bad("Not found", 404);
  return new Response(obj.body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `${url.searchParams.get("dl") ? "attachment" : "inline"}; filename="${fileName(f)}"`,
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
}

// /api/forms — admin only for anything but GET (checked by the caller)
export async function adminForms(req, env, seg) {
  const db = env.DB;
  const method = req.method;
  const id = seg[2] ? Number(seg[2]) : null;

  if (!id && method === "GET") {
    const { results } = await db.prepare("SELECT * FROM forms ORDER BY sort, id").all();
    return json(results.map((f) => ({ ...f, url: fileUrl(f) })));
  }
  const old = id ? await db.prepare("SELECT * FROM forms WHERE id=?").bind(id).first() : null;
  if (id && !old) return bad("Not found", 404);

  // PUT /api/forms/:id/file — raw PDF bytes
  if (seg[3] === "file" && method === "PUT") {
    const tooBig = () => bad("PDF must be 10 MB or smaller", 413);
    if (Number(req.headers.get("content-length") || 0) > MAX_FORM_BYTES) return tooBig();
    const data = await req.arrayBuffer();
    if (data.byteLength > MAX_FORM_BYTES) return tooBig();
    if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-") return bad("Choose a PDF file");
    const key = `forms/${id}-${Date.now()}.pdf`;
    await putFile(env, key, data, "application/pdf");
    // The stored source and date described the old file, so they no longer apply
    await db.prepare(`UPDATE forms SET r2_key=?, source_url=NULL, form_date=NULL, confirm=0, checked_on=${IST_TODAY} WHERE id=?`)
      .bind(key, id).run();
    if (old.r2_key) await deleteFiles(env, [old.r2_key]);
    return json({ ok: true });
  }

  if ((!id && method === "POST") || (id && !seg[3] && method === "PUT")) {
    const b = await body(req);
    if (!str(b.name_en)) return bad("English name is required");
    const source = str(b.source_url, 500);
    if (source && !/^https?:\/\//i.test(source)) return bad("Official link must start with https://");
    const month = str(b.form_date, 7);
    const vals = [FORM_CATS.includes(b.cat) ? b.cat : "other", str(b.name_en, 150), str(b.name_gu, 150), source,
      /^\d{4}-\d{2}$/.test(month || "") ? month : null, bool(b.confirm), b.active === undefined ? 1 : bool(b.active), int(b.sort) ?? 1000];
    const checked = bool(b.checked) ? IST_TODAY : "checked_on";
    const row = id
      ? await db.prepare(`UPDATE forms SET cat=?, name_en=?, name_gu=?, source_url=?, form_date=?, confirm=?, active=?, sort=?,
                          checked_on=${checked} WHERE id=? RETURNING *`).bind(...vals, id).first()
      : await db.prepare(`INSERT INTO forms (cat, name_en, name_gu, source_url, form_date, confirm, active, sort, checked_on)
                          VALUES (?,?,?,?,?,?,?,?,${IST_TODAY}) RETURNING *`).bind(...vals).first();
    return json(row, id ? 200 : 201);
  }

  // Built-in forms are only hidden; added ones are removed with their file
  if (id && !seg[3] && method === "DELETE") {
    if (old.path) {
      await db.prepare("UPDATE forms SET active=0 WHERE id=?").bind(id).run();
      return json({ ok: true, deactivated: true });
    }
    await db.prepare("DELETE FROM forms WHERE id=?").bind(id).run();
    if (old.r2_key) await deleteFiles(env, [old.r2_key]);
    return json({ ok: true });
  }
  return bad("Not found", 404);
}
