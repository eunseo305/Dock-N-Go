/* 🔔 웹 푸시 1단계 뼈대 (2026-12-09): 구독 저장 + 테스트 알림 보내기
   - 페이지(js/19-push.js)가 [알림 켜기]를 누르면 브라우저 구독 정보를 POST /push/sub로 보냄 → D1 표 push_subs에 기기마다 한 줄
   - [테스트 알림]은 POST /push/test → 그 기기에만 정해진 문구로 바로 보냄 (sw.js의 push 이벤트가 알림을 띄움)
   - 문구는 받지 않고 여기서 만듦 (아무 글이나 보내 주는 주소가 되지 않게)
   - 외부 라이브러리 없이 WebCrypto로 암호화(RFC 8291 aes128gcm)와 서명(RFC 8292 VAPID)
   - 키: VAPID_PUBLIC·VAPID_PRIVATE (npx wrangler secret put). 예전 출발 알림 때 넣은 키를 그대로 씀
   - 정해진 시각 알림(출발 알림)은 아래 runDue: Cron이 1분마다 부름. sendTo는 사라진 구독 정리까지 함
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

/* ---------- 출발 알림 (2026-12-10): 앱을 닫아도 정해진 시각에 휴대폰 알림 ----------
   - 페이지가 결과 화면을 그릴 때 POST /push/plan {id, leave, ab, dep, l} (밀리초 시각) → 표 push_plans에 기기마다 한 줄
   - Cron(1분마다) runDue: 출발 30분 전(soon) · 출발 시각(go) · 터미널 도착 기한 지남(past) 중 지금 단계를 한 번씩 보냄
   - 일정을 보낸 그 순간 이미 들어선 단계는 보낸 것으로 침 (앱이 열려 있어서 화면 팝업이 알려 줌 → 두 번 울리지 않게)
   - 문구는 여기서 만듦. 시각 표시는 한국 시간 */
const SOON_MS = 30 * 60e3;
const RT = {
  ko: { soonT: m => `⏰ ${m}분 뒤 터미널로 출발해요`, soonB: (lv, ab) => `${lv}에 출발하면 도착 기한 ${ab} 전에 터미널에 도착해요.`,
    goT: () => "🚢 지금 터미널로 출발하세요", goB: (m, ab) => `터미널 도착 기한 ${ab}까지 ${m}분 남았어요.`,
    pastT: () => "🚨 지금 바로 터미널로 가세요", pastB: (ab, dep) => `터미널 도착 기한(${ab})이 지났지만 배는 ${dep}에 떠나요. 택시를 타고 바로 터미널로 가서 직원에게 알려 주세요.` },
  en: { soonT: m => `⏰ Head back to the terminal in ${m} min`, soonB: (lv, ab) => `Leave at ${lv} to be at the terminal by ${ab}.`,
    goT: () => "🚢 Time to head back to the terminal", goB: (m, ab) => `${m} min left to reach the terminal by ${ab}.`,
    pastT: () => "🚨 Go to the terminal right now", pastB: (ab, dep) => `The terminal arrival time (${ab}) has passed, but the ship departs at ${dep}. Take a taxi straight to the terminal and tell the staff.` },
  ja: { soonT: m => `⏰ ${m}分後にターミナルへ出発します`, soonB: (lv, ab) => `${lv}に出発すれば到着期限${ab}までにターミナルに着きます。`,
    goT: () => "🚢 今すぐターミナルへ出発してください", goB: (m, ab) => `ターミナル到着期限${ab}まであと${m}分です。`,
    pastT: () => "🚨 今すぐターミナルへ向かってください", pastB: (ab, dep) => `ターミナル到着期限（${ab}）を過ぎましたが、出港は${dep}です。タクシーですぐターミナルへ行き、係員に伝えてください。` },
  zh: { soonT: m => `⏰ ${m}分钟后出发回码头`, soonB: (lv, ab) => `${lv}出发即可在${ab}前抵达码头。`,
    goT: () => "🚢 现在请出发回码头", goB: (m, ab) => `距最晚抵达码头时间${ab}还有${m}分钟。`,
    pastT: () => "🚨 请立即前往码头", pastB: (ab, dep) => `已过最晚抵达码头时间（${ab}），但邮轮${dep}才离港。请马上打车前往码头并告知工作人员。` },
};
const hmKST = ms => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16);
// 단계와 그 시간 범위 [시작, 끝)
const stages = p => [["soon", p.leave - SOON_MS, p.leave], ["go", p.leave, p.ab], ["past", p.ab, p.dep]];
// 지금 보낼 단계 (이미 보냈으면 null)
export function planDue(now, p) {
  const st = stages(p).find(([, a, b]) => a <= now && now < b);
  if (!st || (p.sent || "").split(",").includes(st[0])) return null;
  return st[0];
}
// 지금까지 들어선 단계들 ("soon,go") → 보낸 것으로 칠 목록
const reached = (now, p) => stages(p).filter(([, a]) => a <= now).map(s => s[0]).join(",");
export function planText(stage, now, p, lang) {
  const T = RT[lang] || RT.en, ab = hmKST(p.ab);
  if (stage === "soon") return { t: T.soonT(Math.max(1, Math.ceil((p.leave - now) / 60e3))), b: T.soonB(hmKST(p.leave), ab) };
  if (stage === "go") return { t: T.goT(), b: T.goB(Math.max(0, Math.floor((p.ab - now) / 60e3)), ab) };
  return { t: T.pastT(), b: T.pastB(ab, hmKST(p.dep)) };
}
// b: {id, leave, ab, dep, l} → null(잘못됨) 또는 저장할 줄
export function planRow(b, now) {
  if (!okId(b)) return null;
  const n = k => (Number.isSafeInteger(b[k]) ? b[k] : NaN), leave = n("leave"), ab = n("ab"), dep = n("dep");
  if (!(leave <= ab && ab <= dep && dep - leave <= 24 * 3600e3 && dep > now && dep < now + 60 * 86400e3)) return null;
  return { id: b.id, leave, ab, dep, lang: RT[b.l] ? b.l : "en" };
}
// 떠난 배 일정 지우기는 30분에 한 번 (D1 읽기·쓰기를 줄이려고, 2026-12-10)
const CLEAN_EVERY_MIN = 30;
export const cleanDue = now => Math.floor(now / 60e3) % CLEAN_EVERY_MIN === 0;
// Cron: 지금 보낼 알림을 모두 보냄 → 보낸 수
// 읽는 줄: 색인 push_plans_leave로 "30분 안에 출발할(또는 이미 출발한) 일정"만. 떠난 배 일정은 30분마다 지워서 쌓이지 않음
export async function runDue(env, now = Date.now()) {
  const { results = [] } = await env.DB.prepare(`SELECT p.id, p.leave, p.ab, p.dep, p.lang, p.sent, s.endpoint, s.p256dh, s.auth
    FROM push_plans p JOIN push_subs s ON s.id = p.id WHERE p.leave <= ? AND p.dep > ?`).bind(now + SOON_MS, now).all();
  let n = 0;
  for (const p of results) {
    const st = planDue(now, p);
    if (!st) continue;
    // 먼저 보낸 것으로 적음 (Cron이 겹쳐 돌아도 한 번만). 다른 Cron이 먼저 고쳤으면 건너뜀
    const upd = await env.DB.prepare("UPDATE push_plans SET sent = ? WHERE id = ? AND sent = ?").bind(reached(now, p), p.id, p.sent || "").run();
    if (upd && upd.meta && upd.meta.changes === 0) continue;
    const end = stages(p).find(s => s[0] === st)[2];
    if (await sendTo(env, p, { ...planText(st, now, p, p.lang), tag: "yd-return", url: "./" }, Math.max(60, Math.floor((end - now) / 1000))) === "sent") n++;
  }
  if (cleanDue(now)) await env.DB.prepare("DELETE FROM push_plans WHERE dep <= ?").bind(now).run();
  return n;
}

/* ---------- 받기 (페이지 → Worker) ---------- */
export const PUSH_SQL = [
  `CREATE TABLE IF NOT EXISTS push_subs (id TEXT PRIMARY KEY, endpoint TEXT UNIQUE, p256dh TEXT, auth TEXT, lang TEXT,
     created INTEGER, updated INTEGER, tested INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS push_plans (id TEXT PRIMARY KEY, leave INTEGER, ab INTEGER, dep INTEGER, lang TEXT, sent TEXT DEFAULT '', updated INTEGER)`,
  `CREATE INDEX IF NOT EXISTS push_plans_leave ON push_plans(leave)`,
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
    await env.DB.batch([
      env.DB.prepare("DELETE FROM push_subs WHERE id = ?").bind(b.id),
      env.DB.prepare("DELETE FROM push_plans WHERE id = ?").bind(b.id),
    ]);
    return [{ ok: true }, 200];
  }
  if (path === "/push/plan") {
    const p = planRow(b, now);
    if (!p) return [{ error: "bad" }, 400];
    if (!await env.DB.prepare("SELECT id FROM push_subs WHERE id = ?").bind(b.id).first()) return [{ error: "no_sub" }, 404];
    // 보낸 단계 = 지금까지 들어선 단계 (같은 일정을 다시 보내도 이미 보낸 건 그대로, 시각이 바뀌면 새로 셈)
    await env.DB.prepare(`INSERT INTO push_plans (id, leave, ab, dep, lang, sent, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET leave=excluded.leave, ab=excluded.ab, dep=excluded.dep, lang=excluded.lang, sent=excluded.sent, updated=excluded.updated`)
      .bind(p.id, p.leave, p.ab, p.dep, p.lang, reached(now, p), now).run();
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
