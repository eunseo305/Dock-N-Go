/* 웹 푸시: 크루즈로 돌아갈 시간 알림을 탭을 닫아도 받게 (2026-12-09 사용자 요청)
   - 페이지(js/19-return-alert.js raPushSync)가 [출발 알림 받기]를 누르면 브라우저 구독 정보와 출발 시각을 POST /push로 보냄
   - D1 표 pushes에 단계마다(soon: 출발 30분 전, go: 출발 시각) 한 줄씩 저장
   - Cron(wrangler.jsonc triggers, 1분마다)이 보낼 때가 된 줄을 찾아 푸시를 보냄 → sw.js의 push 이벤트가 알림을 띄움
   - 문구는 받지 않고 여기서 만듦 (아무 글이나 보내 주는 주소가 되지 않게). 문구는 페이지 RAT의 soonT·goT·body·goB와 같게 맞춤
   - 외부 라이브러리 없이 WebCrypto로 암호화(RFC 8291 aes128gcm)와 서명(RFC 8292 VAPID)을 함
   - 키: VAPID_PUBLIC·VAPID_PRIVATE (npx wrangler secret put, 만들기는 node scripts/vapid-keys.mjs)
   - "늦었어요(late)" 알림은 실시간 위치가 있어야 해서 페이지가 열려 있을 때만 (여기서는 보내지 않음)
   - AI 귀항 코치 (2026-12-09, coach.js): 페이지가 상황(c: 출발할 곳·가는 방법·동행·날씨)도 보내면 ctx로 저장해 두고,
     보낼 때 AI가 쓴 조언 한 문장을 본문 아래에 붙임. AI가 실패하면 원래 문구만 */
import { coachCtx, coachTip } from "./coach.js";

const SOON = 30;              // 출발 몇 분 전에 먼저 알릴지 (페이지 RA_SOON과 같음)
const SEND_WINDOW = 15 * 60e3; // 이보다 늦어진 알림은 보내지 않음 (휴대폰이 꺼져 있다 켜진 뒤 한참 지난 알림 방지)
const KEEP = 2 * 864e5;       // 이틀 지난 줄은 지움

const TEXT = {
  ko: { soonT: "30분 뒤 터미널로 출발해요", goT: "지금 터미널로 출발하세요",
    body: (lv, ab) => `${lv}에 출발하면 승선 마감 ${ab} 전에 도착해요`, goB: (left, ab) => `승선 마감 ${ab}까지 ${left}분 남았어요` },
  en: { soonT: "Head back to the terminal in 30 min", goT: "Time to head back to the terminal",
    body: (lv, ab) => `Leave at ${lv} to be back before all-aboard at ${ab}`, goB: (left, ab) => `${left} min left until all-aboard at ${ab}` },
  ja: { soonT: "30分後にターミナルへ出発します", goT: "今すぐターミナルへ出発してください",
    body: (lv, ab) => `${lv}に出発すれば乗船締切${ab}までに着きます`, goB: (left, ab) => `乗船締切${ab}まであと${left}分` },
  zh: { soonT: "30分钟后出发回码头", goT: "现在请出发回码头",
    body: (lv, ab) => `${lv}出发即可在登船截止${ab}前到达`, goB: (left, ab) => `距登船截止${ab}还有${left}分钟` },
};
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// 크루즈 날짜 0시부터 분(한국 시간) → UTC 밀리초
const atMs = (ds, min) => Date.UTC(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10), 0, min - 9 * 60);

export function pushText(lang, stage, lv, ab) {
  const T = TEXT[lang] || TEXT.en;
  return stage === "soon" ? [T.soonT, T.body(hm(lv), hm(ab))] : [T.goT, T.goB(Math.max(0, ab - lv), hm(ab))];
}

/* ---------- base64url ---------- */
export const b64u = {
  enc: buf => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); },
  dec: s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0)),
};
const cat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const utf8 = s => new TextEncoder().encode(s);

/* ---------- 암호화 (RFC 8291, Content-Encoding: aes128gcm) ---------- */
async function hkdf(salt, ikm, info, bytes) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bytes * 8));
}
// uaPublic: 브라우저 키(p256dh, 65바이트), auth: 16바이트 → 푸시 본문
export async function encrypt(uaPublic, auth, text) {
  const ua = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const mine = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", mine.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: ua }, mine.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(utf8("WebPush: info\0"), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, utf8("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(utf8(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 0x10, 0]); // 레코드 크기 4096
  return cat(salt, rs, new Uint8Array([asPublic.length]), asPublic, sealed);
}

/* ---------- 서명 (RFC 8292 VAPID) ---------- */
let signKey = null;
async function vapidKey(env) {
  if (!signKey) {
    const pub = b64u.dec(env.VAPID_PUBLIC);
    signKey = crypto.subtle.importKey("jwk",
      { kty: "EC", crv: "P-256", x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), d: env.VAPID_PRIVATE, ext: true },
      { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]).catch(e => { signKey = null; throw e; });
  }
  return signKey;
}
export async function vapidAuth(endpoint, env) {
  const enc = o => b64u.enc(utf8(JSON.stringify(o)));
  // sub: 푸시 회사가 문제가 있을 때 연락할 곳. 애플은 mailto: 또는 https: 주소가 꼭 있어야 함
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || "https://dockngo.vercel.app" };
  const unsigned = `${enc({ typ: "JWT", alg: "ES256" })}.${enc(claims)}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await vapidKey(env), utf8(unsigned));
  return `vapid t=${unsigned}.${b64u.enc(sig)}, k=${env.VAPID_PUBLIC}`;
}

// 푸시 하나 보내기 → 푸시 회사의 응답 코드 (201이면 받음, 404·410이면 구독이 사라짐)
export async function sendPush(env, row, payload) {
  const body = await encrypt(b64u.dec(row.p256dh), b64u.dec(row.auth), JSON.stringify(payload));
  const res = await fetch(row.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuth(row.endpoint, env),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(SEND_WINDOW / 1000), // 휴대폰이 꺼져 있으면 이 시간 동안만 기다렸다 전달
      Urgency: "high",
    },
    body,
  });
  return res.status;
}

/* ---------- 받기 (페이지 → Worker) ---------- */
// ctx·dep 칸은 나중에 더함 (이미 만든 표에는 ALTER로. 이미 있으면 오류가 나도 넘어감)
let ctxReady = false;
export async function ensurePushCtx(env) {
  if (ctxReady) return;
  for (const q of ["ALTER TABLE pushes ADD COLUMN ctx TEXT", "ALTER TABLE pushes ADD COLUMN dep INTEGER"])
    try { await env.DB.prepare(q).run(); } catch {}
  ctxReady = true;
}
export const PUSH_SQL = [
  `CREATE TABLE IF NOT EXISTS pushes (id TEXT, stage TEXT, endpoint TEXT, p256dh TEXT, auth TEXT, lang TEXT,
     lv INTEGER, ab INTEGER, rkey TEXT, at INTEGER, sent INTEGER DEFAULT 0, created INTEGER, PRIMARY KEY (id, stage))`,
  `CREATE INDEX IF NOT EXISTS pushes_at ON pushes(sent, at)`,
];
// 푸시 회사 주소만 받음 (구글 FCM·모질라·애플·마이크로소프트). 다른 주소로 요청을 보내는 데 쓰이지 않게
const PUSH_HOST = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
export function okEndpoint(s) {
  try { const u = new URL(s); return u.protocol === "https:" && PUSH_HOST.test(u.hostname) && s.length <= 1000; } catch { return false; }
}
const ID_RE = /^[a-z0-9_-]{8,40}$/i;
const LANGS = Object.keys(TEXT);

// b: {id, sub:{endpoint, keys:{p256dh, auth}}, l, d, lv, ab, dep, k, c} → null(잘못됨) 또는 [soon 줄, go 줄]
export function pushRows(b, now) {
  const sub = b && b.sub, keys = sub && sub.keys;
  if (!b || !ID_RE.test(b.id || "") || !sub || !okEndpoint(sub.endpoint) || !keys) return null;
  try { if (b64u.dec(keys.p256dh).length !== 65 || b64u.dec(keys.auth).length !== 16) return null; } catch { return null; }
  const ds = typeof b.d === "string" ? b.d : "";
  const int = v => (Number.isInteger(v) && v >= 0 && v < 2880 ? v : null);
  const lv = int(b.lv), ab = int(b.ab);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds) || lv == null || ab == null || lv > ab) return null;
  // 페이지 localStorage의 raKey (sw.js가 "보냄"으로 적어 같은 단계를 페이지가 다시 띄우지 않게). 그대로 되돌려 주기만 함
  const rkey = typeof b.k === "string" ? b.k.replace(/[^\w|:.-]/g, "").slice(0, 120) : "";
  const lang = LANGS.includes(b.l) ? b.l : "en";
  const dep = int(b.dep) != null && b.dep >= ab ? b.dep : null;
  const c = coachCtx(b.c), ctx = c ? JSON.stringify(c) : null;
  return [["soon", lv - SOON], ["go", lv]].map(([stage, min]) => {
    const at = atMs(ds, min);
    // 이미 지난 단계는 지금 열려 있는 페이지가 띄우므로 보냄으로 적어 둠 (두 번 오지 않게)
    return { id: b.id, stage, endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth, lang, lv, ab, dep, ctx, rkey, at, sent: at <= now ? 1 : 0 };
  });
}

export async function handlePush(path, b, env) {
  const now = Date.now();
  if (path === "/push/off") {
    if (!ID_RE.test(b && b.id || "")) return [{ error: "bad_id" }, 400];
    await env.DB.prepare("DELETE FROM pushes WHERE id = ?").bind(b.id).run();
    return [{ ok: true }, 200];
  }
  if (path === "/push/done") {
    if (!ID_RE.test(b && b.id || "") || !["soon", "go"].includes(b.stage)) return [{ error: "bad" }, 400];
    await env.DB.prepare("UPDATE pushes SET sent = 1 WHERE id = ? AND stage = ?").bind(b.id, b.stage).run();
    return [{ ok: true }, 200];
  }
  await ensurePushCtx(env);
  const rows = pushRows(b, now);
  if (!rows) return [{ error: "bad" }, 400];
  // 시각이 바뀌면(위치 때문에 더 일찍 출발해야 함) 아직 안 보낸 줄만 고침. 다른 날·다른 배(rkey가 다름)면 처음부터 다시
  await env.DB.batch(rows.map(r => env.DB.prepare(`INSERT INTO pushes (id, stage, endpoint, p256dh, auth, lang, lv, ab, dep, ctx, rkey, at, sent, created)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id, stage) DO UPDATE SET endpoint=excluded.endpoint, p256dh=excluded.p256dh, auth=excluded.auth, lang=excluded.lang,
        lv=excluded.lv, ab=excluded.ab, dep=excluded.dep, ctx=excluded.ctx, rkey=excluded.rkey, at=excluded.at, sent=excluded.sent, created=excluded.created
      WHERE pushes.sent = 0 OR pushes.rkey <> excluded.rkey`)
    .bind(r.id, r.stage, r.endpoint, r.p256dh, r.auth, r.lang, r.lv, r.ab, r.dep, r.ctx, r.rkey, r.at, r.sent, now)));
  return [{ ok: true }, 200];
}

/* ---------- 보내기 (Cron, 1분마다) ---------- */
export async function sendDue(env) {
  if (!env.DB || !env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return;
  await ensurePushCtx(env);
  const now = Date.now();
  const { results } = await env.DB.prepare("SELECT * FROM pushes WHERE sent = 0 AND at <= ? AND at > ? ORDER BY at LIMIT 50")
    .bind(now, now - SEND_WINDOW).all();
  // AI 귀항 코치: 보낼 알림마다 조언 한 문장을 한꺼번에 받음 (실패하면 "")
  const tips = await Promise.all((results || []).map(r => {
    let ctx = null;
    try { ctx = r.ctx ? coachCtx(JSON.parse(r.ctx)) : null; } catch {}
    return coachTip(env, { lang: r.lang, stage: r.stage, lv: r.lv, ab: r.ab, dep: r.dep ?? null, ctx });
  }));
  for (const [i, r] of (results || []).entries()) {
    const [t, b0] = pushText(r.lang, r.stage, r.lv, r.ab);
    const b = tips[i] ? `${b0}\n${tips[i]}` : b0;
    let status = 0;
    try { status = await sendPush(env, r, { t, b, k: r.rkey ? `${r.rkey}|${r.stage}` : "" }); } catch { status = 0; }
    if (status === 404 || status === 410) {
      // 구독이 사라짐 (사이트 알림을 끄거나 앱을 지움) → 이 기기의 줄을 모두 지움
      await env.DB.prepare("DELETE FROM pushes WHERE endpoint = ?").bind(r.endpoint).run();
    } else if (status === 429 || status >= 500 || status === 0) {
      // 푸시 회사가 잠깐 안 됨 → 다음 1분에 다시 (SEND_WINDOW 안에서만)
    } else {
      await env.DB.prepare("UPDATE pushes SET sent = 1 WHERE id = ? AND stage = ?").bind(r.id, r.stage).run();
    }
  }
  await env.DB.prepare("DELETE FROM pushes WHERE at < ?").bind(now - KEEP).run();
}
