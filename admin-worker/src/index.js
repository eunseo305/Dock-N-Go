/* 영도 루트 관리자 전용 Worker (yeongdo-admin)
   담당: ④ 데이터·운영
   관리자 화면(admin/)과 통계 API를 같은 주소에서 내줌. 관광객용 Worker(worker/)에는 관리자 기능이 없음.

   로그인 = "GitHub로 로그인"
   - GitHub 저장소(GITHUB_REPO)에 쓰기 권한으로 초대된 사람만 들어옴 → 팀원 추가·삭제는 GitHub 저장소 설정에서
   - GitHub에는 이름(아이디) 확인만 요청함 (저장소·코드 접근 권한은 요청하지 않음). 확인 뒤 GitHub 토큰은 바로 버림
   - 로그인하면 1시간짜리 출입증(쿠키)을 줌. 1시간 뒤 자동 로그아웃 (그 사이 팀에서 빠지면 다음 로그인부터 막힘)

   설정 (admin-worker 폴더에서, 코드·저장소에 비밀값을 쓰지 않음)
   - vars.GITHUB_CLIENT_ID   : GitHub OAuth 앱의 Client ID (wrangler.jsonc)
   - Secret GITHUB_CLIENT_SECRET: GitHub OAuth 앱의 Client Secret.  npx wrangler secret put GITHUB_CLIENT_SECRET
   - Secret SESSION_SECRET   : 출입증 서명용 아무 긴 글자.          npx wrangler secret put SESSION_SECRET  (바꾸면 모두 로그아웃) */

const SESSION_SEC = 60 * 60;   // 출입증 유효 시간: 1시간
const STATE_SEC = 10 * 60;     // GitHub 갔다 오는 데 허용하는 시간

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const SEC_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...SEC_HEADERS, ...extra } });
}
function redirect(to, cookies = []) {
  const h = new Headers({ Location: to, ...SEC_HEADERS });
  for (const c of cookies) h.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers: h });
}
function getCookie(req, name) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return m ? m[1] : "";
}
// HttpOnly: 페이지 스크립트가 못 읽음. SameSite=Lax: 다른 사이트에서 몰래 보내지 못함
const cookie = (name, val, maxAge) => `${name}=${val}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/* ---------- 서명한 값 (출입증·state) ---------- */
async function hmacKey(env) {
  return crypto.subtle.importKey("raw", enc.encode("yd-admin:" + env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function sign(env, obj) {
  const p = b64u(enc.encode(JSON.stringify(obj)));
  return p + "." + b64u(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(p)));
}
// 서명이 맞고 기한이 안 지났으면 내용, 아니면 null
async function unsign(env, t) {
  const [p, sig] = String(t || "").split(".");
  if (!p || !sig) return null;
  try {
    if (!await crypto.subtle.verify("HMAC", await hmacKey(env), unb64u(sig), enc.encode(p))) return null;
    const o = JSON.parse(new TextDecoder().decode(unb64u(p)));
    return o.exp > Date.now() / 1000 ? o : null;
  } catch { return null; }
}

/* ---------- 로그인 기록 (누가 언제 들어왔는지·막혔는지) ---------- */
// ok: 1 = 들어옴, 0 = 팀 저장소에 초대되지 않아 막힘. GitHub 아이디와 시각만 남김
const ensureLogins = env => env.DB.prepare(
  `CREATE TABLE IF NOT EXISTS logins (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT, ok INTEGER, ts INTEGER)`).run();
async function recordLogin(env, user, ok) {
  // 기록이 실패해도 로그인은 막지 않음
  try { await ensureLogins(env); await env.DB.prepare(`INSERT INTO logins (user, ok, ts) VALUES (?, ?, ?)`).bind(String(user).slice(0, 60), ok ? 1 : 0, Date.now()).run(); } catch {}
}

/* ---------- GitHub 로그인 ---------- */
const gh = (path, token) => fetch("https://api.github.com" + path, {
  headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "User-Agent": "yeongdo-admin", "X-GitHub-Api-Version": "2022-11-28" },
});

async function authStart(url, env) {
  const nonce = b64u(crypto.getRandomValues(new Uint8Array(16)));
  const state = await sign(env, { nonce, exp: Math.floor(Date.now() / 1000) + STATE_SEC });
  const q = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: url.origin + "/api/auth/callback", state, allow_signup: "false" });
  // scope 없음 = 공개 정보(아이디)만. 저장소·코드 접근 권한은 요청하지 않음
  return redirect("https://github.com/login/oauth/authorize?" + q, [cookie("yd_state", nonce, STATE_SEC)]);
}

async function authCallback(req, url, env) {
  const fail = why => redirect("/?login=" + why, [cookie("yd_state", "", 0)]);
  const st = await unsign(env, url.searchParams.get("state"));
  // 이 브라우저에서 시작한 로그인인지 확인 (다른 사람이 만든 로그인 링크로 들어오는 것 방지)
  if (!st || !getCookie(req, "yd_state") || st.nonce !== getCookie(req, "yd_state")) return fail("expired");
  const code = url.searchParams.get("code");
  if (!code) return fail("cancel");

  const tr = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "yeongdo-admin" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: url.origin + "/api/auth/callback" }),
  });
  const token = (await tr.json().catch(() => ({}))).access_token;
  if (!token) return fail("github");

  try {
    const user = await (await gh("/user", token)).json();
    const repo = await (await gh("/repos/" + env.GITHUB_REPO, token)).json();
    const p = repo.permissions || {};
    if (!user.login) return fail("github");
    if (!(p.push || p.maintain || p.admin)) {
      await recordLogin(env, user.login, false);
      return redirect("/?login=notmember&user=" + encodeURIComponent(user.login), [cookie("yd_state", "", 0)]);
    }
    await recordLogin(env, user.login, true);
    const exp = Math.floor(Date.now() / 1000) + SESSION_SEC;
    const s = await sign(env, { u: user.login, exp });
    return redirect("/", [cookie("yd_state", "", 0), cookie("yd_s", s, SESSION_SEC)]);
  } finally {
    // 확인이 끝난 GitHub 토큰은 바로 폐기
    fetch(`https://api.github.com/applications/${env.GITHUB_CLIENT_ID}/token`, {
      method: "DELETE",
      headers: { Authorization: "Basic " + btoa(env.GITHUB_CLIENT_ID + ":" + env.GITHUB_CLIENT_SECRET), Accept: "application/vnd.github+json", "User-Agent": "yeongdo-admin", "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token }),
    }).catch(() => {});
  }
}

/* ---------- 통계 ---------- */
const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));

/* 최종 코스: 휴대폰(sid)·크루즈 날짜마다, 배가 떠나기 전 마지막으로 기록된 코스 1건 (2026-12-14 사용자 요청)
   - 이미 출항한 배만. 출항 시각(dep_min)이 없는 예전 기록은 그날이 끝나면 출항한 것으로 봄
   - 크루즈 날 출항 전에 앱을 연 손님만 (며칠 전에 구경만 했거나 시험한 기록을 거름)
   - 시연용 배(DEMO CRUISE·DUMMY CRUISE)는 DEMO_UNTIL 전 기록만 뺌 (2026-12-14 사용자 요청 "지금까지의 시연용 배 기록은 빼줘"). 기록을 지우지는 않음
   - 빈 코스는 뺌. 실제로 다녀왔는지는 알 수 없음 */
const DEMO_UNTIL = Date.parse("2026-12-15T00:00:00+09:00");
let depCol = null;
export async function finalPlans(env, since, now = Date.now()) {
  // 손님용 Worker가 아직 칸을 더하지 않았을 수 있음. 이미 있으면 오류가 나고 그냥 지나감
  if (!depCol) depCol = (async () => { try { await env.DB.prepare("ALTER TABLE plans ADD COLUMN dep_min INTEGER").run(); } catch (e) { if (!/duplicate column/i.test(String(e))) { depCol = null; throw e; } } })();
  await depCol;
  const { results } = await env.DB.prepare(`SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY sid, cdate ORDER BY updated DESC, id) AS rn FROM (
        SELECT id, sid, lang, ship, ship_name, cdate, dep_min, comp, interests, weather, ai, custom, over, stops, start_min, end_min, created, updated,
          CAST(strftime('%s', cdate) AS INTEGER) * 1000 - 32400000 AS day_at,
          CAST(strftime('%s', cdate) AS INTEGER) * 1000 - 32400000 + COALESCE(dep_min, 1440) * 60000 AS dep_at
        FROM plans WHERE sid IS NOT NULL AND cdate IS NOT NULL AND stops <> '[]'
          AND NOT (updated < ${DEMO_UNTIL} AND (COALESCE(ship_name, '') LIKE 'DEMO CRUISE%' OR COALESCE(ship_name, '') LIKE 'DUMMY CRUISE%'))) WHERE updated <= dep_at) f
    WHERE rn = 1 AND dep_at <= ? AND dep_at >= ?
      AND (updated >= day_at OR EXISTS (SELECT 1 FROM visits v WHERE v.sid = f.sid AND v.ts >= f.day_at AND v.ts <= f.dep_at))
    ORDER BY dep_at DESC, updated DESC LIMIT 5000`).bind(now, since).all();
  return results.map(({ rn, day_at, dep_at, ...p }) => ({ ...p, interests: JSON.parse(p.interests || "[]"), stops: JSON.parse(p.stops || "[]") }));
}

async function handleStats(req, env) {
  const days = int(Number(new URL(req.url).searchParams.get("days")) || 30, 1, 365);
  const since = Date.now() - days * 864e5;
  const KST = 9 * 3600 * 1000;
  await ensureLogins(env);
  const [byDay, byHour, byLang, totals, plans, reviews, loginUsers, loginRecent] = await env.DB.batch([
    env.DB.prepare(`SELECT date((ts + ?) / 1000, 'unixepoch') AS d, COUNT(*) AS n, COUNT(DISTINCT sid) AS u FROM visits WHERE ts >= ? GROUP BY d ORDER BY d`).bind(KST, since),
    // 일별 막대에 마우스를 올리면 그날 시간대별 접속 수를 보여 줌 (한국 시간)
    env.DB.prepare(`SELECT date((ts + ?) / 1000, 'unixepoch') AS d, CAST(strftime('%H', (ts + ?) / 1000, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS n FROM visits WHERE ts >= ? GROUP BY d, h ORDER BY d, h`).bind(KST, KST, since),
    env.DB.prepare(`SELECT lang, COUNT(*) AS n FROM visits WHERE ts >= ? GROUP BY lang ORDER BY n DESC`).bind(since),
    env.DB.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT sid) AS u FROM visits WHERE ts >= ?`).bind(since),
    env.DB.prepare(`SELECT id, sid, lang, ship, ship_name, cdate, comp, interests, weather, ai, custom, over, stops, start_min, end_min, created, updated
      FROM plans WHERE updated >= ? ORDER BY updated DESC LIMIT 5000`).bind(since),
    env.DB.prepare(`SELECT lang, place, stars, text, ts FROM reviews WHERE ts >= ? ORDER BY ts DESC LIMIT 300`).bind(since),
    // 로그인 기록은 기간과 상관없이 전체 (사람별 요약 + 최근 100번)
    env.DB.prepare(`SELECT user, SUM(ok) AS ok, SUM(1 - ok) AS blocked, MAX(ts) AS last FROM logins GROUP BY user ORDER BY last DESC`),
    env.DB.prepare(`SELECT user, ok, ts FROM logins ORDER BY ts DESC LIMIT 100`),
  ]);
  const finals = await finalPlans(env, since);
  return json({
    days, since, finals,
    visits: { total: totals.results[0].n, users: totals.results[0].u, byDay: byDay.results, byHour: byHour.results, byLang: byLang.results },
    plans: plans.results.map(p => ({ ...p, interests: JSON.parse(p.interests || "[]"), stops: JSON.parse(p.stops || "[]") })),
    reviews: reviews.results,
    logins: { users: loginUsers.results, recent: loginRecent.results },
  });
}

export default {
  async fetch(req, env) {
    // 화면 파일(index.html 등)은 Worker를 거치지 않고 바로 나감 (데이터는 없음). 여기는 /api/* 만 옴
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return json({ error: "not_found" }, 404);
    // 다른 사이트에서 몰래 부르지 못하게: 같은 주소에서 온 요청만
    const origin = req.headers.get("Origin");
    if (origin && origin !== url.origin) return json({ error: "origin" }, 403);

    try {
      // 설정이 빠졌으면 열지 않고 막음
      const demo = env.DEMO_LOGIN === "1" && /^(localhost|127\.0\.0\.1)$/.test(url.hostname); // node demo.mjs 전용
      if (!env.SESSION_SECRET) return json({ error: "no_session_secret" }, 503);
      if (!demo && (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.GITHUB_REPO)) return json({ error: "no_github" }, 503);
      if (!env.DB) return json({ error: "no_db" }, 503);

      if (url.pathname === "/api/auth/start" && req.method === "GET") {
        // 내 컴퓨터 데모: GitHub 없이 "demo"로 로그인
        if (demo) await recordLogin(env, "demo", true);
        if (demo) return redirect("/", [cookie("yd_s", await sign(env, { u: "demo", exp: Math.floor(Date.now() / 1000) + SESSION_SEC }), SESSION_SEC)]);
        return await authStart(url, env);
      }
      if (url.pathname === "/api/auth/callback" && req.method === "GET") return await authCallback(req, url, env);
      if (url.pathname === "/api/logout" && req.method === "POST") return json({ ok: true }, 200, { "Set-Cookie": cookie("yd_s", "", 0) });

      // 여기부터 출입증 필요
      const s = await unsign(env, getCookie(req, "yd_s"));
      if (!s) return json({ error: getCookie(req, "yd_s") ? "expired" : "unauthorized" }, 401);
      if (url.pathname === "/api/me" && req.method === "GET") return json({ user: s.u, exp: s.exp });
      if (url.pathname === "/api/stats" && req.method === "GET") return await handleStats(req, env);
      return json({ error: "method" }, 405);
    } catch (e) {
      return json({ error: "server", detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};
