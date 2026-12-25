// Ruhi Computer — customer portal + admin CRM on Cloudflare Workers, D1 and R2
import { json, bad, body, clientIP, rateLimited } from "./util.js";
import { currentUser, checkLogin, sessionCookie, clearCookie, publicUser } from "./auth.js";
import { handlePublic } from "./public.js";
import { handleAdmin, scheduledCleanup } from "./admin.js";
import { syncOjas } from "./ojas.js";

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
      const { username, password } = await body(req);
      const user = await checkLogin(env, username, password);
      if (!user) return bad("Wrong username or password", 401);
      return json(publicUser(user), 200, { "set-cookie": await sessionCookie(env, user) });
    }
    if (path === "/api/logout") return json({ ok: true }, 200, { "set-cookie": clearCookie });

    const user = await currentUser(req, env);
    if (!user) return bad("Login required", 401);
    if (path === "/api/me") return json(user);
    return handleAdmin(req, env, url, seg, user);
  },

  async scheduled(event, env, ctx) {
    // Every 6 hours: read OJAS. Once a day at 02:00 IST: cleanup.
    if (event.cron === "15 */6 * * *") ctx.waitUntil(syncOjas(env).then((r) => console.log("ojas sync", r.message), (e) => console.log("ojas sync failed", e.message)));
    else ctx.waitUntil(scheduledCleanup(env).then((r) => console.log("cleanup", r)));
  },
};
