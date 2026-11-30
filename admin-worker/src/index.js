/* 영도 루트 관리자 전용 Worker (yeongdo-admin)
   담당: ④ 데이터·운영
   관리자 화면(admin/)과 통계 API를 같은 주소에서 내줌. 관광객용 Worker(worker/)에는 관리자 기능이 없음.

   로그인 = 관리자 비밀번호 + 휴대폰 인증 앱(Google Authenticator 등)의 6자리 코드
   - 관리자마다 인증 앱 키가 따로 있음 → 한 사람 휴대폰을 잃어버리면 그 사람 키만 빼면 됨
   - 같은 곳(IP)에서 5번 틀리면 15분 동안 막음
   - 한 번 쓴 6자리 코드는 다시 못 씀 (엿보고 따라 넣기 방지)
   - 맞으면 1시간짜리 출입증(세션)을 줌. 1시간 뒤 자동 로그아웃

   Secret (코드·저장소에 쓰지 않음, admin-worker 폴더에서)
   - ADMIN_TOKEN : 관리자 비밀번호.  npx wrangler secret put ADMIN_TOKEN   (바꾸면 모든 세션이 바로 끊김)
   - TOTP_SECRETS: 관리자별 인증 앱 키. node make-totp.js 이름1 이름2 … 가 만들어 줌
                   형식 "이름1:키1,이름2:키2,…".  npx wrangler secret put TOTP_SECRETS */

const SESSION_SEC = 60 * 60;     // 출입증 유효 시간: 1시간
const MAX_FAILS = 5;             // 이만큼 틀리면
const LOCK_SEC = 15 * 60;        // 이 시간 동안 막음 (틀린 횟수도 이 시간 안의 것만 셈)
const STEP = 30;                 // 인증 앱 코드가 바뀌는 간격(초)

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

// 길이와 상관없이 끝까지 비교 (시간 차이로 맞히기 어렵게)
function sameText(a, b) {
  const x = enc.encode(a), y = enc.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

/* ---------- 인증 앱 6자리 코드 (TOTP, RFC 6238) ---------- */
function base32(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, val = 0; const out = [];
  for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, "")) {
    val = (val << 5) | A.indexOf(c); bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function totpAt(keyBytes, counter) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new DataView(new ArrayBuffer(8));
  msg.setUint32(0, Math.floor(counter / 2 ** 32)); msg.setUint32(4, counter >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1e6;
  return String(n).padStart(6, "0");
}
function admins(env) {
  return String(env.TOTP_SECRETS || "").split(",").map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.lastIndexOf(":");
    return { name: x.slice(0, i).trim(), key: base32(x.slice(i + 1)) };
  }).filter(a => a.name && a.key.length >= 10);
}
// 맞는 관리자와 코드 순번을 찾음. 휴대폰 시계가 조금 어긋나도 되게 앞뒤 30초까지 봐 줌
async function matchCode(env, code) {
  if (!/^\d{6}$/.test(code)) return null;
  const now = Math.floor(Date.now() / 1000 / STEP);
  let hit = null;
  for (const a of admins(env)) for (const c of [now - 1, now, now + 1])
    if (sameText(await totpAt(a.key, c), code) && !hit) hit = { name: a.name, counter: c };
  return hit;
}

/* ---------- 출입증(세션): 1시간 ---------- */
async function hmacKey(env) {
  return crypto.subtle.importKey("raw", enc.encode("yd-admin-session:" + env.ADMIN_TOKEN), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function makeSession(env, name) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SEC;
  const p = b64u(enc.encode(JSON.stringify({ n: name, exp })));
  const sig = b64u(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(p)));
  return { token: p + "." + sig, exp, name };
}
// "ok" | "expired" | "bad"
async function checkSession(req, env) {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  const [p, sig] = t.split(".");
  if (!p || !sig) return "bad";
  try {
    if (!await crypto.subtle.verify("HMAC", await hmacKey(env), unb64u(sig), enc.encode(p))) return "bad";
    const s = JSON.parse(new TextDecoder().decode(unb64u(p)));
    if (!admins(env).some(a => a.name === s.n)) return "bad"; // 키를 뺀 관리자는 바로 끊김
    return s.exp > Date.now() / 1000 ? "ok" : "expired";
  } catch { return "bad"; }
}

/* ---------- 로그인 ---------- */
async function ensureTables(env) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_login (k TEXT PRIMARY KEY, fails INTEGER NOT NULL, first INTEGER NOT NULL, until INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_totp (name TEXT PRIMARY KEY, last INTEGER NOT NULL)"),
  ]);
}

async function handleLogin(req, env) {
  await ensureTables(env);
  const k = "ip:" + (req.headers.get("CF-Connecting-IP") || "?");
  const now = Date.now();
  const r = await env.DB.prepare("SELECT fails, first, until FROM admin_login WHERE k = ?").bind(k).first();
  if (r && r.until > now) return json({ error: "locked", retry: Math.ceil((r.until - now) / 1000) }, 429);

  let b = {};
  try { b = await req.json(); } catch {}
  const pw = String(b.password || ""), code = String(b.code || "").replace(/\s/g, "");
  // 비밀번호와 코드를 둘 다 검사하고, 어느 쪽이 틀렸는지는 알려 주지 않음
  const pwOk = !!pw && sameText(pw, env.ADMIN_TOKEN);
  const hit = await matchCode(env, code);
  let ok = pwOk && !!hit;
  if (ok) {
    // 이미 쓴 코드(또는 그보다 이전 코드)면 거절
    const used = await env.DB.prepare("SELECT last FROM admin_totp WHERE name = ?").bind(hit.name).first();
    if (used && used.last >= hit.counter) ok = false;
  }
  if (ok) {
    await env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO admin_totp (name, last) VALUES (?, ?)").bind(hit.name, hit.counter),
      env.DB.prepare("DELETE FROM admin_login WHERE k = ?").bind(k),
    ]);
    return json(await makeSession(env, hit.name));
  }

  // 틀림: 15분 안에 틀린 횟수를 올리고, 5번이 되면 15분 잠금
  const fresh = !r || now - r.first > LOCK_SEC * 1000;
  const fails = fresh ? 1 : r.fails + 1;
  const until = fails >= MAX_FAILS ? now + LOCK_SEC * 1000 : 0;
  await env.DB.prepare("INSERT OR REPLACE INTO admin_login (k, fails, first, until) VALUES (?, ?, ?, ?)")
    .bind(k, until ? 0 : fails, fresh ? now : r.first, until).run();
  if (until) return json({ error: "locked", retry: LOCK_SEC }, 429);
  return json({ error: "wrong", left: MAX_FAILS - fails }, 401);
}

/* ---------- 통계 ---------- */
const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));

async function handleStats(req, env) {
  const days = int(Number(new URL(req.url).searchParams.get("days")) || 30, 1, 365);
  const since = Date.now() - days * 864e5;
  const KST = 9 * 3600 * 1000;
  const [byDay, byLang, totals, plans, reviews] = await env.DB.batch([
    env.DB.prepare(`SELECT date((ts + ?) / 1000, 'unixepoch') AS d, COUNT(*) AS n, COUNT(DISTINCT sid) AS u FROM visits WHERE ts >= ? GROUP BY d ORDER BY d`).bind(KST, since),
    env.DB.prepare(`SELECT lang, COUNT(*) AS n FROM visits WHERE ts >= ? GROUP BY lang ORDER BY n DESC`).bind(since),
    env.DB.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT sid) AS u FROM visits WHERE ts >= ?`).bind(since),
    env.DB.prepare(`SELECT id, sid, lang, ship, ship_name, cdate, comp, interests, weather, ai, custom, over, stops, start_min, end_min, created, updated
      FROM plans WHERE updated >= ? ORDER BY updated DESC LIMIT 5000`).bind(since),
    env.DB.prepare(`SELECT lang, place, stars, text, ts FROM reviews WHERE ts >= ? ORDER BY ts DESC LIMIT 300`).bind(since),
  ]);
  return json({
    days, since,
    visits: { total: totals.results[0].n, users: totals.results[0].u, byDay: byDay.results, byLang: byLang.results },
    plans: plans.results.map(p => ({ ...p, interests: JSON.parse(p.interests || "[]"), stops: JSON.parse(p.stops || "[]") })),
    reviews: reviews.results,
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
      if (!env.ADMIN_TOKEN) return json({ error: "no_admin_token" }, 503);
      if (!admins(env).length) return json({ error: "no_totp" }, 503);
      if (!env.DB) return json({ error: "no_db" }, 503);

      if (url.pathname === "/api/login" && req.method === "POST") return await handleLogin(req, env);
      if (url.pathname === "/api/stats" && req.method === "GET") {
        const s = await checkSession(req, env);
        if (s !== "ok") return json({ error: s === "expired" ? "expired" : "unauthorized" }, 401);
        return await handleStats(req, env);
      }
      return json({ error: "method" }, 405);
    } catch (e) {
      return json({ error: "server", detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};
