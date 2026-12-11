// Shared leaderboard for «اختبر معلوماتك عن التراث البحري» — دار شراع
// GET    /api/scores?lv=easy            -> { top: [...10] }
// POST   /api/scores {id,lv,n,s,t}      -> { top, pos, total }
// DELETE /api/scores?lv=easy  (header x-admin-code = ADMIN_CODE env var)
// PATCH  /api/scores {lv,id,n}    rename one player (header x-admin-code)
import { getStore } from "@netlify/blobs";

const LEVELS = ["easy", "normal", "hard"];
const MAX_Q = 5, KEEP = 200, TOP = 10;
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const sortB = a => a.sort((x, y) => y.s - x.s || x.t - y.t || x.d - y.d);
const pub = e => ({ id: e.id, n: e.n, s: e.s, t: e.t });

export default async (req, context) => {
  const url = new URL(req.url);
  const store = getStore({ name: "leaderboard", consistency: "strong" });

  if (req.method === "GET") {
    const lv = url.searchParams.get("lv");
    if (!LEVELS.includes(lv)) return json({ error: "level" }, 400);
    const list = (await store.get(lv, { type: "json" })) || [];
    return json({ top: list.slice(0, TOP).map(pub), total: list.length });
  }

  if (req.method === "POST") {
    let b; try { b = await req.json(); } catch { return json({ error: "body" }, 400); }
    const lv = b.lv, s = Number(b.s), t = Math.round(Number(b.t));
    const n = String(b.n || "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 20);
    const id = String(b.id || "").slice(0, 40);
    if (!LEVELS.includes(lv) || !Number.isInteger(s) || s < 0 || s > MAX_Q || !(t >= 5 && t <= 3600) || !n || !id)
      return json({ error: "invalid" }, 400);

    // simple rate limit: one score per device/IP every 8 seconds
    const ip = context.ip || req.headers.get("x-nf-client-connection-ip") || "x";
    const rl = getStore({ name: "ratelimit" });
    const last = Number(await rl.get(ip)) || 0;
    if (Date.now() - last < 8000) return json({ error: "slow down" }, 429);
    await rl.set(ip, String(Date.now()));

    const list = (await store.get(lv, { type: "json" })) || [];
    if (!list.some(e => e.id === id)) list.push({ id, n, s, t, d: Date.now() });
    sortB(list);
    const total = list.length, pos = list.findIndex(e => e.id === id) + 1;
    await store.setJSON(lv, list.slice(0, KEEP));
    return json({ top: list.slice(0, TOP).map(pub), pos, total });
  }

  if (req.method === "DELETE") {
    const code = req.headers.get("x-admin-code") || "";
    if (!process.env.ADMIN_CODE || code !== process.env.ADMIN_CODE) return json({ error: "code" }, 401);
    const lv = url.searchParams.get("lv");
    if (!LEVELS.includes(lv)) return json({ error: "level" }, 400);
    await store.setJSON(lv, []);
    return json({ ok: true });
  }

  if (req.method === "PATCH") {
    const code = req.headers.get("x-admin-code") || "";
    if (!process.env.ADMIN_CODE || code !== process.env.ADMIN_CODE) return json({ error: "code" }, 401);
    let b; try { b = await req.json(); } catch { return json({ error: "body" }, 400); }
    const lv = b.lv, id = String(b.id || "");
    const n = String(b.n || "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 20);
    if (!LEVELS.includes(lv) || !id || !n) return json({ error: "invalid" }, 400);
    const list = (await store.get(lv, { type: "json" })) || [];
    const e = list.find(x => x.id === id);
    if (!e) return json({ error: "notfound" }, 404);
    e.n = n;
    await store.setJSON(lv, list);
    return json({ ok: true, top: list.slice(0, TOP).map(pub) });
  }

  return json({ error: "method" }, 405);
};

export const config = { path: "/api/scores" };
