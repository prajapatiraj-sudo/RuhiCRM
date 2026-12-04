const enc = new TextEncoder();

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
export const bad = (msg, status = 400) => json({ error: msg }, status);

export async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]);
}

export function safeEqual(a, b) {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? m[1] : null;
}

export const str = (v, max = 2000) => (v == null || v === "" ? null : String(v).trim().slice(0, max) || null);
export const int = (v) => (v == null || v === "" || isNaN(Number(v)) ? null : Math.round(Number(v)));
export const bool = (v) => (v === true || v === 1 || v === "1" || v === "on" || v === "true" ? 1 : 0);

export async function body(req) {
  try { return await req.json(); } catch { return {}; }
}

export function parseJSON(s, fallback) {
  try { return JSON.parse(s); } catch { return fallback; }
}

// Normalise Indian mobile numbers: keep digits, drop leading 91/0 for 10-digit numbers
export function normPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  return d;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
export function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return "RC-" + Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
}

// Real visitor IP. Behind our own nginx proxy (custom domain), every request comes from the proxy's IP,
// so trust X-Real-IP only when the proxy proves itself with the shared PROXY_KEY secret.
export function clientIP(req, env) {
  const key = req.headers.get("x-proxy-key");
  if (env?.PROXY_KEY && key && safeEqual(key, env.PROXY_KEY)) return req.headers.get("x-real-ip") || "proxy";
  return req.headers.get("cf-connecting-ip") || "local";
}

export async function rateLimited(limiter, key) {
  if (!limiter) return false;
  try { return !(await limiter.limit({ key })).success; } catch { return false; }
}

// ---- File storage: R2 if bound as FILES, otherwise Workers KV (FILES_KV, free plan, no card needed) ----
export async function putFile(env, key, body, contentType) {
  if (env.FILES) return env.FILES.put(key, body, { httpMetadata: { contentType } });
  return env.FILES_KV.put(key, body, { metadata: { contentType } });
}
export async function getFile(env, key) {
  if (env.FILES) return env.FILES.get(key); // has .body
  const body = await env.FILES_KV.get(key, { type: "stream" });
  return body ? { body } : null;
}
export async function deleteFiles(env, keys) {
  if (!keys.length) return;
  if (env.FILES) return env.FILES.delete(keys);
  await Promise.all(keys.map((k) => env.FILES_KV.delete(k)));
}
