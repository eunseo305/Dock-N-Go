// 웹 푸시용 VAPID 키 만들기 (worker/src/push.js). 한 번만 만들면 됨: 키를 바꾸면 이미 켠 알림은 다시 켜야 함
// 실행: node scripts/vapid-keys.mjs
// 나온 두 값을 Worker 비밀값으로 넣음 (worker 폴더에서):
//   npx wrangler secret put VAPID_PUBLIC   → 붙여 넣기
//   npx wrangler secret put VAPID_PRIVATE  → 붙여 넣기
// VAPID_PRIVATE는 저장소·채팅에 올리지 말 것
const b64u = (buf) => Buffer.from(buf).toString("base64url");
const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = await crypto.subtle.exportKey("raw", k.publicKey);
const jwk = await crypto.subtle.exportKey("jwk", k.privateKey);
console.log("VAPID_PUBLIC =", b64u(pub));
console.log("VAPID_PRIVATE =", jwk.d);
