// 🔔 웹 푸시 서버 코드 확인 (worker/src/push.js): node tests/push.mjs
// - 암호화한 본문을 브라우저처럼 풀어서 원래 글이 나오는지 (RFC 8291)
// - VAPID 서명이 공개 키로 맞는지 (RFC 8292)
// - 페이지가 보낸 구독 검사, /push/sub·test·off 흐름 (가짜 D1·가짜 푸시 회사)
import { buildIcs, icsResponse } from "../worker/src/ics.js";
import { encrypt, vapidAuth, b64u, subRow, okEndpoint, handlePush, testText, planDue, planText, planRow, runDue, cleanDue } from "../worker/src/push.js";

let fail = 0;
const check = (name, ok, got) => { console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` (실제: ${JSON.stringify(got)})`}`); if (!ok) fail++; };
const S = crypto.subtle, utf8 = (s) => new TextEncoder().encode(s);
const cat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));

// 브라우저처럼 푸시 본문 풀기
async function decrypt(ua, uaPub, auth, body) {
  const salt = body.slice(0, 16), rs = new DataView(body.buffer, body.byteOffset).getUint32(16), idlen = body[20];
  const asPub = body.slice(21, 21 + idlen), sealed = body.slice(21 + idlen);
  const shared = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []) }, ua.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(utf8("WebPush: info\0"), uaPub, asPub), 32);
  const cek = await hkdf(salt, ikm, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, utf8("Content-Encoding: nonce\0"), 12);
  const plain = new Uint8Array(await S.decrypt({ name: "AES-GCM", iv: nonce }, await S.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  return { rs, idlen, last: plain[plain.length - 1], text: new TextDecoder().decode(plain.slice(0, -1)) };
}
async function browserKeys() {
  const ua = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const uaPub = new Uint8Array(await S.exportKey("raw", ua.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { ua, uaPub, auth };
}
async function vapidEnv() {
  const k = await S.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { k, env: { VAPID_PUBLIC: b64u.enc(await S.exportKey("raw", k.publicKey)), VAPID_PRIVATE: (await S.exportKey("jwk", k.privateKey)).d } };
}

// 1) 암호화
{
  const { ua, uaPub, auth } = await browserKeys();
  const text = JSON.stringify({ t: "🔔 알림 테스트", b: "알림이 잘 와요!" });
  const d = await decrypt(ua, uaPub, auth, await encrypt(uaPub, auth, text));
  check("암호화 머리: 레코드 크기 4096, 키 길이 65", d.rs === 4096 && d.idlen === 65, [d.rs, d.idlen]);
  check("마지막 레코드 표시(0x02)", d.last === 2, d.last);
  check("풀면 원래 글", d.text === text, d.text);
}

// 2) VAPID 서명
{
  const { k, env } = await vapidEnv();
  const h = await vapidAuth("https://web.push.apple.com/QAbc", env);
  const m = h.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
  const claims = m && JSON.parse(new TextDecoder().decode(b64u.dec(m[2])));
  const ok = m && await S.verify({ name: "ECDSA", hash: "SHA-256" }, k.publicKey, b64u.dec(m[3]), utf8(`${m[1]}.${m[2]}`));
  check("VAPID 서명이 공개 키로 맞음", !!ok, h);
  check("VAPID aud = 푸시 회사 주소, sub = https:/mailto: (애플 필수)", claims && claims.aud === "https://web.push.apple.com" && m[4] === env.VAPID_PUBLIC && /^https:|^mailto:/.test(claims.sub), claims);
}

// 3) 페이지가 보낸 구독
{
  const p256dh = b64u.enc(new Uint8Array(65).fill(4)), auth = b64u.enc(new Uint8Array(16));
  const ok = { id: "abcdefgh12", sub: { endpoint: "https://web.push.apple.com/QAbc", keys: { p256dh, auth } }, l: "ko" };
  check("좋은 구독은 받음 (모르는 언어는 영어)", subRow(ok)?.lang === "ko" && subRow({ ...ok, l: "xx" })?.lang === "en", subRow(ok));
  check("푸시 회사가 아닌 주소는 거절", subRow({ ...ok, sub: { ...ok.sub, endpoint: "https://evil.example.com/x" } }) === null
    && !okEndpoint("http://fcm.googleapis.com/x") && okEndpoint("https://fcm.googleapis.com/fcm/send/a") && okEndpoint("https://wns2-par02p.notify.windows.com/w/?token=1"), null);
  check("잘못된 키 길이·id는 거절", [
    { ...ok, sub: { ...ok.sub, keys: { p256dh: auth, auth } } }, { ...ok, sub: { ...ok.sub, keys: { p256dh, auth: p256dh } } },
    { ...ok, id: "x" }, { ...ok, id: "a b c d e f g h" }, { ...ok, sub: null }, null,
  ].every(b => subRow(b) === null), null);
}

// 4) /push/sub → /push/test → /push/off (가짜 D1 + 가짜 푸시 회사)
{
  const rows = new Map(); // id → 줄
  const DB = {
    prepare(q) {
      const st = { args: [], bind(...a) { st.args = a; return st; },
        async run() { return exec(q, st.args); }, async first() { return exec(q, st.args); } };
      return st;
    },
    async batch(list) { for (const s of list) await s.run(); },
  };
  function exec(q, a) {
    if (q.startsWith("DELETE FROM push_subs WHERE endpoint = ? AND id <> ?")) { for (const [k, r] of rows) if (r.endpoint === a[0] && k !== a[1]) rows.delete(k); return; }
    if (q.startsWith("DELETE FROM push_subs WHERE endpoint = ?")) { for (const [k, r] of rows) if (r.endpoint === a[0]) rows.delete(k); return; }
    if (q.startsWith("DELETE FROM push_subs WHERE id = ?")) { rows.delete(a[0]); return; }
    if (q.startsWith("DELETE FROM push_plans WHERE id = ?")) return;
    if (q.startsWith("INSERT INTO push_subs")) {
      const [id, endpoint, p256dh, auth, lang, created, updated] = a, old = rows.get(id);
      rows.set(id, { ...(old || { created, tested: 0 }), id, endpoint, p256dh, auth, lang, updated }); return;
    }
    if (q.startsWith("SELECT * FROM push_subs WHERE id = ?")) return rows.get(a[0]) || null;
    if (q.startsWith("UPDATE push_subs SET tested")) { const r = rows.get(a[1]); if (r) r.tested = a[0]; return; }
    throw new Error("모르는 SQL: " + q);
  }
  const { env: v } = await vapidEnv();
  const env = { ...v, DB };
  const { ua, uaPub, auth } = await browserKeys();
  const endpoint = "https://fcm.googleapis.com/fcm/send/dev1";
  const sub = { endpoint, keys: { p256dh: b64u.enc(uaPub), auth: b64u.enc(auth) } };

  let pushStatus = 201, got = null;
  globalThis.fetch = async (url, init) => { got = { url, init }; return new Response(null, { status: pushStatus }); };

  let [b, s] = await handlePush("/push/sub", { id: "device0001", sub, l: "ko" }, env);
  check("/push/sub 저장", s === 200 && rows.get("device0001")?.endpoint === endpoint, [b, s]);
  [b, s] = await handlePush("/push/sub", { id: "device0002", sub, l: "en" }, env);
  check("같은 기기가 새 id로 오면 예전 줄을 지움 (한 기기 한 줄)", rows.size === 1 && rows.has("device0002"), [...rows.keys()]);

  [b, s] = await handlePush("/push/test", { id: "device0002", l: "ko" }, env);
  const d = got && await decrypt(ua, uaPub, auth, new Uint8Array(got.init.body));
  const payload = d && JSON.parse(d.text);
  check("/push/test: 그 기기의 푸시 주소로 보냄", s === 200 && got.url === endpoint && got.init.headers["Content-Encoding"] === "aes128gcm" && /^vapid t=/.test(got.init.headers.Authorization), [b, s]);
  check("/push/test: 문구는 서버가 정함 (페이지 언어)", payload && payload.t === testText("ko").t && payload.b === testText("ko").b && payload.url === "./", payload);

  [b, s] = await handlePush("/push/test", { id: "device0002" }, env);
  check("/push/test: 10초 안에 또 누르면 429", s === 429, [b, s]);

  rows.get("device0002").tested = 0; pushStatus = 410;
  [b, s] = await handlePush("/push/test", { id: "device0002" }, env);
  check("구독이 사라졌으면(410) 줄을 지우고 410 → 페이지가 다시 구독", s === 410 && rows.size === 0, [b, s, rows.size]);

  [b, s] = await handlePush("/push/test", { id: "device0002" }, env);
  check("구독이 없으면 404", s === 404, [b, s]);

  pushStatus = 500;
  await handlePush("/push/sub", { id: "device0003", sub, l: "ja" }, env);
  [b, s] = await handlePush("/push/test", { id: "device0003" }, env);
  check("푸시 회사 오류(500)면 502, 줄은 남김", s === 502 && rows.has("device0003"), [b, s]);

  [b, s] = await handlePush("/push/off", { id: "device0003" }, env);
  check("/push/off: 지움", s === 200 && rows.size === 0, [b, s]);
  [b, s] = await handlePush("/push/off", { id: "x" }, env);
  check("/push/off·test: 잘못된 id는 400", s === 400, [b, s]);
}

// 5) 출발 알림: /push/plan → Cron(runDue)이 단계마다 한 번 (2026-12-10 "알림 받기 안 눌러도 자동으로")
{
  const M = 60e3, T0 = Date.UTC(2027, 0, 1, 7, 40); // 한국 16:40 = 출발
  const plan = { leave: T0, ab: T0 + 80 * M, dep: T0 + 200 * M }; // 승선 마감 18:00, 출항 20:00
  check("단계: 31분 전 없음 · 30분 전 soon · 출발 go · 마감 past · 출항 뒤 없음",
    JSON.stringify([-31, -30, -1, 0, 79, 80, 199, 200].map(m => planDue(T0 + m * M, plan))) === JSON.stringify([null, "soon", "soon", "go", "go", "past", "past", null]),
    [-31, -30, 0, 80, 200].map(m => planDue(T0 + m * M, plan)));
  check("보낸 단계는 다시 안 보냄", planDue(T0 - 10 * M, { ...plan, sent: "soon" }) === null && planDue(T0, { ...plan, sent: "soon" }) === "go", null);
  check("문구: 한국 시각·남은 분", JSON.stringify(planText("soon", T0 - 25 * M, plan, "ko")) === JSON.stringify({ t: "⏰ 25분 뒤 터미널로 출발해요", b: "16:40에 출발하면 도착 기한 18:00 전에 터미널에 도착해요." })
    && planText("past", T0 + 90 * M, plan, "en").b.includes("departs at 20:00"), planText("soon", T0 - 25 * M, plan, "ko"));
  const now = T0 - 60 * M;
  check("잘못된 일정은 거절 (순서·지난 일정·너무 먼 날·숫자 아님)", [
    { id: "device0009", ...plan, ab: T0 - M }, { id: "device0009", ...plan, dep: now - M, ab: now - 2 * M, leave: now - 3 * M },
    { id: "device0009", leave: now + 70 * 86400e3, ab: now + 70 * 86400e3, dep: now + 70 * 86400e3 }, { id: "device0009", ...plan, leave: "1" }, { ...plan, id: "x" },
  ].every(b => planRow(b, now) === null) && planRow({ id: "device0009", ...plan, l: "zz" }, now)?.lang === "en", null);

  // 가짜 D1 (push_subs + push_plans)
  const subs = new Map(), plans = new Map(); let cleaned = 0;
  const DB = {
    prepare(q) { const st = { args: [], bind(...a) { st.args = a; return st; }, run: async () => exec(q, st.args), first: async () => exec(q, st.args), all: async () => ({ results: exec(q, st.args) }) }; return st; },
    async batch(list) { for (const s of list) await s.run(); },
  };
  function exec(q, a) {
    if (q.startsWith("DELETE FROM push_subs WHERE id = ?")) { subs.delete(a[0]); return; }
    if (q.startsWith("DELETE FROM push_subs WHERE endpoint = ?")) { for (const [k, r] of subs) if (r.endpoint === a[0]) subs.delete(k); return; }
    if (q.startsWith("DELETE FROM push_plans WHERE id = ?")) { plans.delete(a[0]); return; }
    if (q.startsWith("DELETE FROM push_plans WHERE dep <= ?")) { cleaned++; for (const [k, p] of plans) if (p.dep <= a[0]) plans.delete(k); return; }
    if (q.startsWith("SELECT id FROM push_subs")) return subs.get(a[0]) || null;
    if (q.startsWith("INSERT INTO push_plans")) { const [id, leave, ab, dep, lang, sent, updated] = a; plans.set(id, { id, leave, ab, dep, lang, sent, updated }); return; }
    if (q.includes("FROM push_plans p JOIN push_subs s")) return [...plans.values()].filter(p => subs.has(p.id) && p.leave <= a[0] && p.dep > a[1]).map(p => ({ ...subs.get(p.id), ...p }));
    if (q.startsWith("UPDATE push_plans SET sent")) { const p = plans.get(a[1]); if (!p || p.sent !== a[2]) return { meta: { changes: 0 } }; p.sent = a[0]; return { meta: { changes: 1 } }; }
    throw new Error("모르는 SQL: " + q);
  }
  const { env: v } = await vapidEnv();
  const env = { ...v, DB };
  const { ua, uaPub, auth } = await browserKeys();
  subs.set("device0009", { id: "device0009", endpoint: "https://fcm.googleapis.com/fcm/send/dev9", p256dh: b64u.enc(uaPub), auth: b64u.enc(auth), lang: "ko" });
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse((await decrypt(ua, uaPub, auth, new Uint8Array(init.body))).text)); return new Response(null, { status: 201 }); };

  let [b, s] = await handlePush("/push/plan", { id: "nosub0001", ...plan, l: "ko" }, env);
  check("/push/plan: 구독이 없으면 404 (페이지가 다시 구독)", s === 404, [b, s]);

  // Date.now()를 바꿔 가며
  const realNow = Date.now;
  const at = async (m, f) => { Date.now = () => T0 + m * M; try { return await f(); } finally { Date.now = realNow; } };
  [b, s] = await at(-60, () => handlePush("/push/plan", { id: "device0009", ...plan, l: "ko" }, env));
  check("/push/plan: 저장", s === 200 && plans.get("device0009")?.sent === "", [b, s, plans.get("device0009")]);
  const n = [];
  for (const m of [-40, -30, -29, -1, 0, 1, 80, 81, 150, 201]) n.push(await runDue(env, T0 + m * M));
  check("Cron: 30분 전·출발·마감 지남에 한 번씩만", JSON.stringify(n) === JSON.stringify([0, 1, 0, 0, 1, 0, 1, 0, 0, 0]) && sent.map(p => p.tag).every(t => t === "yd-return"), n);
  check("Cron 문구", sent[0]?.t === "⏰ 30분 뒤 터미널로 출발해요" && sent[1]?.t === "🚢 지금 터미널로 출발하세요" && sent[2]?.t === "🚨 지금 바로 터미널로 가세요", sent.map(p => p.t));
  // 출항(11:00 UTC = n시 0분)이 지나도 바로는 안 지우고, 30분마다(정각·30분) 지움
  const c0 = cleaned;
  await runDue(env, plan.dep + M); const kept = plans.has("device0009") && cleaned === c0;
  await runDue(env, plan.dep + 30 * M);
  check("떠난 배 일정은 30분마다(정각·30분)만 지움", kept && cleaned === c0 + 1 && !plans.has("device0009") && cleanDue(Date.UTC(2027, 0, 1, 9, 30)) && !cleanDue(Date.UTC(2027, 0, 1, 9, 31)), [kept, cleaned - c0, [...plans.keys()]]);

  // 앱이 열려 있을 때 일정을 보내면 이미 들어선 단계는 안 보냄 (화면 팝업이 알려 줌)
  sent.length = 0;
  await at(-10, () => handlePush("/push/plan", { id: "device0009", ...plan, l: "en" }, env));
  const m2 = [await runDue(env, T0 - 9 * M), await runDue(env, T0)];
  check("일정을 보낸 순간의 단계(soon)는 건너뛰고 다음 단계(go)부터", JSON.stringify(m2) === "[0,1]" && sent[0]?.t === "🚢 Time to head back to the terminal", [m2, sent]);

  await handlePush("/push/off", { id: "device0009" }, env);
  check("/push/off: 일정도 지움", !plans.has("device0009") && !subs.has("device0009"), null);
}

// 6) 📅 캘린더 파일 GET /ics (worker/src/ics.js, 2026-12-10 아이폰은 홈 화면 추가 없이 캘린더 알림으로)
{
  const q = (o) => new URLSearchParams({ l: "ko", d: "2027-01-01", lv: "1000", ab: "1080", dp: "1320", s: "DEMO CRUISE 17:00", ...o });
  const ics = buildIcs(q({}), Date.UTC(2026, 11, 10));
  const un = ics && ics.text.replace(/\r\n /g, "");
  check("/ics: 한국 16:40 = 07:40Z, 알림 2개(30분 전·출발), 문구는 서버가 만듦", !!ics && /DTSTART:20270101T074000Z/.test(ics.text) && /DTEND:20270101T090000Z/.test(ics.text)
    && (ics.text.match(/TRIGGER:/g) || []).length === 2 && un.includes("SUMMARY:🚢 크루즈 터미널로 출발 (DEMO CRUISE 17:00)") && un.includes("터미널 도착 기한 18:00 · 출항 22:00"), un);
  check("/ics: 줄마다 75바이트 이하, CRLF", ics.text.split("\r\n").every(l => new TextEncoder().encode(l).length <= 75) && !/[^\r]\n/.test(ics.text), null);
  check("/ics: 배 이름의 기호·줄바꿈은 지움 (다른 내용을 넣지 못하게)", !buildIcs(q({ s: "X\nBEGIN:VALARM<a>" })).text.includes("\nBEGIN:VALARM<"), null);
  check("/ics: 잘못된 값은 거절 (날짜·분·순서)", [q({ d: "2027-1-1" }), q({ lv: "abc" }), q({ dp: "3000" }), q({ lv: "1100" })].every(x => buildIcs(x) === null), null);
  const r = icsResponse("https://w.example/ics?" + q({}).toString());
  check("/ics 응답: text/calendar, inline", r.status === 200 && r.headers.get("Content-Type").startsWith("text/calendar") && r.headers.get("Content-Disposition").startsWith("inline"), r.status);
}

console.log(fail ? `\n${fail}개 실패` : "\n모두 통과");
process.exit(fail ? 1 : 0);
