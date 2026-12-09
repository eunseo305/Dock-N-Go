// 웹 푸시 서버 코드 확인 (worker/src/push.js): node tests/push.mjs
// - 암호화한 본문을 브라우저처럼 풀어서 원래 글이 나오는지 (RFC 8291)
// - VAPID 서명이 공개 키로 맞는지 (RFC 8292)
// - 페이지가 보낸 값 검사·알림 시각·문구
import { encrypt, vapidAuth, b64u, pushRows, pushText, okEndpoint } from "../worker/src/push.js";

let fail = 0;
const check = (name, ok, got) => { console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` (실제: ${JSON.stringify(got)})`}`); if (!ok) fail++; };
const S = crypto.subtle, utf8 = (s) => new TextEncoder().encode(s);
const cat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));

// 1) 브라우저 쪽 키를 만들고, 서버가 암호화한 것을 브라우저처럼 풂
{
  const ua = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const uaPub = new Uint8Array(await S.exportKey("raw", ua.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const text = JSON.stringify({ t: "지금 터미널로 출발하세요", b: "승선 마감 18:00까지 40분 남았어요", k: "yd-ra|2027-01-01|d20270101_0|go" });
  const body = await encrypt(uaPub, auth, text);
  const salt = body.slice(0, 16), rs = new DataView(body.buffer).getUint32(16), idlen = body[20];
  const asPub = body.slice(21, 21 + idlen), sealed = body.slice(21 + idlen);
  const shared = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []) }, ua.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(utf8("WebPush: info\0"), uaPub, asPub), 32);
  const cek = await hkdf(salt, ikm, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, utf8("Content-Encoding: nonce\0"), 12);
  const plain = new Uint8Array(await S.decrypt({ name: "AES-GCM", iv: nonce }, await S.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  check("암호화 머리: 레코드 크기 4096, 키 길이 65", rs === 4096 && idlen === 65, [rs, idlen]);
  check("마지막 레코드 표시(0x02)", plain[plain.length - 1] === 2, plain[plain.length - 1]);
  check("풀면 원래 글", new TextDecoder().decode(plain.slice(0, -1)) === text, new TextDecoder().decode(plain.slice(0, -1)));
}

// 2) VAPID 서명
{
  const k = await S.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const env = { VAPID_PUBLIC: b64u.enc(await S.exportKey("raw", k.publicKey)), VAPID_PRIVATE: (await S.exportKey("jwk", k.privateKey)).d };
  const h = await vapidAuth("https://fcm.googleapis.com/fcm/send/abc", env);
  const m = h.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
  const claims = m && JSON.parse(new TextDecoder().decode(b64u.dec(m[2])));
  const ok = m && await S.verify({ name: "ECDSA", hash: "SHA-256" }, k.publicKey, b64u.dec(m[3]), utf8(`${m[1]}.${m[2]}`));
  check("VAPID 서명이 공개 키로 맞음", !!ok, h);
  check("VAPID aud = 푸시 회사 주소, k = 공개 키", claims && claims.aud === "https://fcm.googleapis.com" && m[4] === env.VAPID_PUBLIC && /^https:|^mailto:/.test(claims.sub), claims);
}

// 3) 페이지가 보낸 값
{
  const p256dh = b64u.enc(new Uint8Array(65).fill(4)), auth = b64u.enc(new Uint8Array(16));
  const ok = { id: "abcdefgh12", sub: { endpoint: "https://web.push.apple.com/QAbc", keys: { p256dh, auth } }, l: "ko", d: "2027-01-01", lv: 1000, ab: 1080, k: "yd-ra|2027-01-01|d20270101_0" };
  const now = Date.UTC(2027, 0, 1, 0, 0); // 한국 09:00
  const rows = pushRows(ok, now);
  // 1000분 = 16:40 한국 = 07:40 UTC, 30분 전 = 07:10 UTC
  check("알림 시각: 30분 전 07:10Z · 출발 07:40Z", rows && new Date(rows[0].at).toISOString() === "2027-01-01T07:10:00.000Z" && new Date(rows[1].at).toISOString() === "2027-01-01T07:40:00.000Z", rows && rows.map(r => new Date(r.at).toISOString()));
  check("아직 안 된 단계는 보낼 것으로", rows && rows.every(r => r.sent === 0), rows && rows.map(r => r.sent));
  const late = pushRows(ok, Date.UTC(2027, 0, 1, 7, 20));
  check("이미 지난 단계(30분 전)는 페이지가 띄우므로 보내지 않음", late && late[0].sent === 1 && late[1].sent === 0, late && late.map(r => r.sent));
  check("푸시 회사가 아닌 주소는 거절", pushRows({ ...ok, sub: { ...ok.sub, endpoint: "https://evil.example.com/x" } }, now) === null && !okEndpoint("http://fcm.googleapis.com/x") && okEndpoint("https://wns2-par02p.notify.windows.com/w/?token=1"), null);
  check("잘못된 키 길이·날짜·시각은 거절", [
    { ...ok, sub: { ...ok.sub, keys: { p256dh: auth, auth } } }, { ...ok, d: "2027-1-1" }, { ...ok, lv: 1100 }, { ...ok, id: "x" },
  ].every(b => pushRows(b, now) === null), null);
}

// 4) 문구
check("문구: 30분 전", JSON.stringify(pushText("ko", "soon", 1000, 1080)) === JSON.stringify(["30분 뒤 터미널로 출발해요", "16:40에 출발하면 승선 마감 18:00 전에 도착해요"]), pushText("ko", "soon", 1000, 1080));
check("문구: 출발 시각 (모르는 언어는 영어)", JSON.stringify(pushText("xx", "go", 1000, 1080)) === JSON.stringify(["Time to head back to the terminal", "80 min left until all-aboard at 18:00"]), pushText("xx", "go", 1000, 1080));

console.log(fail ? `\n${fail}개 실패` : "\n모두 통과");
process.exit(fail ? 1 : 0);
