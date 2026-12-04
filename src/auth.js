// Logins: staff/admin users in D1, plus the built-in owner (username "admin" + ADMIN_PASSWORD secret)
import { hmac, safeEqual, getCookie } from "./util.js";

export const SESSION_DAYS = 7;
export const OWNER = { id: 0, username: "admin", name: "Owner", role: "admin", session_ver: 1 };
// PBKDF2 cost. Kept modest so a login fits the Workers CPU limit; stored per hash so it can be raised later.
const ITERATIONS = 25000;
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(await pbkdf2(password, salt, ITERATIONS))}`;
}

export async function verifyPassword(password, stored) {
  const [alg, it, salt, hash] = String(stored || "").split("$");
  if (alg !== "pbkdf2" || !hash) return false;
  return safeEqual(b64(await pbkdf2(password, unb64(salt), Number(it))), hash);
}

// Cookie value: uid.ver.exp.sig
export async function sessionCookie(env, user) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const payload = `${user.id}.${user.session_ver}.${exp}`;
  const tok = `${payload}.${await hmac(env.SESSION_SECRET, "sess:" + payload)}`;
  return `session=${tok}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`;
}
export const clearCookie = "session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";

// Returns { id, username, name, role } or null
export async function currentUser(req, env) {
  const tok = getCookie(req, "session");
  if (!tok || !env.SESSION_SECRET) return null;
  const parts = tok.split(".");
  if (parts.length !== 4) return null;
  const [uid, ver, exp, sig] = parts;
  if (Number(exp) < Date.now()) return null;
  if (!safeEqual(sig, await hmac(env.SESSION_SECRET, `sess:${uid}.${ver}.${exp}`))) return null;
  if (uid === "0") return publicUser(OWNER);
  const u = await env.DB.prepare("SELECT id, username, name, role, active, session_ver FROM users WHERE id=?").bind(Number(uid)).first();
  if (!u || !u.active || String(u.session_ver) !== ver) return null;
  return publicUser(u);
}
export const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, role: u.role });

// Returns the user record for a username/password pair, or null
export async function checkLogin(env, username, password) {
  const name = String(username || "").trim().toLowerCase();
  if (!name || !password) return null;
  if (name === OWNER.username) return env.ADMIN_PASSWORD && safeEqual(String(password), env.ADMIN_PASSWORD) ? OWNER : null;
  const u = await env.DB.prepare("SELECT * FROM users WHERE username=? AND active=1").bind(name).first();
  if (!u || !(await verifyPassword(String(password), u.pass_hash))) return null;
  await env.DB.prepare("UPDATE users SET last_login_at=datetime('now') WHERE id=?").bind(u.id).run();
  return u;
}
