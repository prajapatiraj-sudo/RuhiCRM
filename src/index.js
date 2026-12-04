// Ruhi Computer — customer portal + admin CRM on Cloudflare Workers, D1 and R2
import { json, bad, hmac, safeEqual, getCookie, body, clientIP, rateLimited } from "./util.js";
import { handlePublic } from "./public.js";
import { handleAdmin, scheduledCleanup } from "./admin.js";

const SESSION_DAYS = 7;

async function isAuthed(req, env) {
  const tok = getCookie(req, "session");
  if (!tok) return false;
  const [exp, sig] = tok.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(env.SESSION_SECRET, "admin:" + exp));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return bad("Server secrets not configured", 500);

    const seg = path.split("/").filter(Boolean); // ["api", resource, ...]
    if (seg[1] === "public") return handlePublic(req, env, url, seg);

    if (path === "/api/login" && req.method === "POST") {
      if (await rateLimited(env.STATUS_LIMITER, "login:" + clientIP(req, env))) return bad("Too many attempts. Wait a minute.", 429);
      const { password } = await body(req);
      if (!password || !safeEqual(String(password), env.ADMIN_PASSWORD)) return bad("Wrong password", 401);
      const exp = Date.now() + SESSION_DAYS * 864e5;
      const tok = `${exp}.${await hmac(env.SESSION_SECRET, "admin:" + exp)}`;
      return json({ ok: true }, 200, {
        "set-cookie": `session=${tok}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`,
      });
    }
    if (path === "/api/logout") {
      return json({ ok: true }, 200, { "set-cookie": "session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
    }
    if (!(await isAuthed(req, env))) return bad("Login required", 401);
    if (path === "/api/me") return json({ ok: true });
    return handleAdmin(req, env, url, seg);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(scheduledCleanup(env).then((r) => console.log("cleanup", r)));
  },
};
