/* 🔔 웹 푸시 1단계 뼈대 (2026-12-09): 구독 저장 + 테스트 알림 보내기
   - 페이지(js/19-push.js)가 [알림 켜기]를 누르면 브라우저 구독 정보를 POST /push/sub로 보냄 → D1 표 push_subs에 기기마다 한 줄
   - [테스트 알림]은 POST /push/test → 그 기기에만 정해진 문구로 바로 보냄 (sw.js의 push 이벤트가 알림을 띄움)
   - 문구는 받지 않고 여기서 만듦 (아무 글이나 보내 주는 주소가 되지 않게)
   - 외부 라이브러리 없이 WebCrypto로 암호화(RFC 8291 aes128gcm)와 서명(RFC 8292 VAPID)
   - 키: VAPID_PUBLIC·VAPID_PRIVATE (npx wrangler secret put). 예전 출발 알림 때 넣은 키를 그대로 씀
   - 나중에 정해진 시각 알림(Cron)을 붙일 때는 sendTo(env, row, payload)를 쓰면 사라진 구독 정리까지 됨
   - 예전 표 pushes(출발 알림)는 쓰지 않음 */

const TEST_TTL = 300;        // 테스트 알림: 휴대폰이 꺼져 있으면 5분만 기다렸다 전달
const TEST_GAP = 10e3;       // 같은 기기 테스트 알림은 10초에 한 번만

const TEXT = {
  ko: { t: "🔔 알림 테스트", b: "알림이 잘 와요! 크루즈 출발 시간도 이렇게 알려 드릴게요." },
  en: { t: "🔔 Test notification", b: "Notifications work! We'll remind you about your cruise like this." },
  ja: { t: "🔔 通知テスト", b: "通知が届きました！クルーズの出発時間もこのようにお知らせします。" },
  zh: { t: "🔔 通知测试", b: "通知正常！邮轮出发时间也会这样提醒您。" },
};
export const testText = lang => TEXT[lang] || TEXT.en;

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
export async function sendPush(env, row, payload, ttl) {
  const body = await encrypt(b64u.dec(row.p256dh), b64u.dec(row.auth), JSON.stringify(payload));
  const res = await fetch(row.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuth(row.endpoint, env),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(ttl),
      Urgency: "high",
    },
    body,
  });
  return res.status;
}

// 보내고, 구독이 사라졌으면(앱을 지움·알림을 끔) 표에서 지움 → "sent" | "gone" | "fail"
export async function sendTo(env, row, payload, ttl = TEST_TTL) {
  let status = 0;
  try { status = await sendPush(env, row, payload, ttl); } catch { status = 0; }
  if (status === 404 || status === 410) {
    await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(row.endpoint).run();
    return "gone";
  }
  return status >= 200 && status < 300 ? "sent" : "fail";
}

/* ---------- 받기 (페이지 → Worker) ---------- */
export const PUSH_SQL = [
  `CREATE TABLE IF NOT EXISTS push_subs (id TEXT PRIMARY KEY, endpoint TEXT UNIQUE, p256dh TEXT, auth TEXT, lang TEXT,
     created INTEGER, updated INTEGER, tested INTEGER DEFAULT 0)`,
];
// 푸시 회사 주소만 받음 (구글 FCM·모질라·애플·마이크로소프트). 다른 주소로 요청을 보내는 데 쓰이지 않게
const PUSH_HOST = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
export function okEndpoint(s) {
  try { const u = new URL(s); return u.protocol === "https:" && PUSH_HOST.test(u.hostname) && s.length <= 1000; } catch { return false; }
}
const ID_RE = /^[a-z0-9_-]{8,40}$/i;
const okId = b => !!b && typeof b.id === "string" && ID_RE.test(b.id);

// b: {id, sub:{endpoint, keys:{p256dh, auth}}, l} → null(잘못됨) 또는 저장할 줄
export function subRow(b) {
  const sub = b && b.sub, keys = sub && sub.keys;
  if (!okId(b) || !sub || !okEndpoint(sub.endpoint) || !keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string") return null;
  try { if (b64u.dec(keys.p256dh).length !== 65 || b64u.dec(keys.auth).length !== 16) return null; } catch { return null; }
  return { id: b.id, endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth, lang: TEXT[b.l] ? b.l : "en" };
}

// path: /push/sub · /push/off · /push/test → [body, status]
export async function handlePush(path, b, env) {
  const now = Date.now();
  if (path === "/push/sub") {
    const r = subRow(b);
    if (!r) return [{ error: "bad" }, 400];
    // 같은 기기(endpoint)가 새 id로 오면(저장소를 지움) 예전 줄을 지우고, 같은 id면 구독 정보를 고침
    await env.DB.batch([
      env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ? AND id <> ?").bind(r.endpoint, r.id),
      env.DB.prepare(`INSERT INTO push_subs (id, endpoint, p256dh, auth, lang, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint, p256dh=excluded.p256dh, auth=excluded.auth, lang=excluded.lang, updated=excluded.updated`)
        .bind(r.id, r.endpoint, r.p256dh, r.auth, r.lang, now, now),
    ]);
    return [{ ok: true }, 200];
  }
  if (!okId(b)) return [{ error: "bad_id" }, 400];
  if (path === "/push/off") {
    await env.DB.prepare("DELETE FROM push_subs WHERE id = ?").bind(b.id).run();
    return [{ ok: true }, 200];
  }
  // /push/test
  const row = await env.DB.prepare("SELECT * FROM push_subs WHERE id = ?").bind(b.id).first();
  if (!row) return [{ error: "no_sub" }, 404];
  if (now - (row.tested || 0) < TEST_GAP) return [{ error: "too_soon" }, 429];
  await env.DB.prepare("UPDATE push_subs SET tested = ? WHERE id = ?").bind(now, b.id).run();
  const T = testText(TEXT[b.l] ? b.l : row.lang);
  const res = await sendTo(env, row, { t: T.t, b: T.b, tag: "yd-test", url: "./" });
  if (res === "gone") return [{ error: "gone" }, 410];
  if (res === "fail") return [{ error: "push_failed" }, 502];
  return [{ ok: true }, 200];
}
