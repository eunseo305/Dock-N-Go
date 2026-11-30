// 관리자별 휴대폰 인증 앱 키 만들기
// 사용:  node make-totp.js 이름1 이름2 이름3 이름4     (이름은 영문 권장, 쉼표·콜론 없이)
// 1) 각 관리자에게 자기 "설정 키"만 따로 전해 주세요 (단톡방 등 여러 사람이 보는 곳에 올리지 마세요)
//    → 인증 앱(Google Authenticator 등)에서 + → "설정 키 입력" → 키 붙여넣기, 유형 "시간 기준"
// 2) 맨 아래 TOTP_SECRETS 값 전체를  npx wrangler secret put TOTP_SECRETS  에 붙여넣기
// 이 화면의 키는 어디에도 저장되지 않아요. 창을 닫기 전에 위 두 가지를 끝내세요.
const crypto = require("crypto");
const names = process.argv.slice(2);
if (!names.length || names.some(n => /[,:]/.test(n))) {
  console.log("사용: node make-totp.js 이름1 이름2 …  (이름에 쉼표·콜론은 못 씀)");
  process.exit(1);
}
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b32 = buf => { let bits = 0, val = 0, out = ""; for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += A[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += A[(val << (5 - bits)) & 31]; return out; };
const rows = names.map(n => ({ n, k: b32(crypto.randomBytes(20)) }));
for (const { n, k } of rows) {
  console.log(`\n[${n}] 설정 키: ${k.match(/.{1,4}/g).join(" ")}`);
  console.log(`  (QR 앱용 주소) otpauth://totp/${encodeURIComponent("영도 루트 관리자:" + n)}?secret=${k}&issuer=${encodeURIComponent("영도 루트 관리자")}`);
}
console.log("\nTOTP_SECRETS 에 넣을 값:\n" + rows.map(r => `${r.n}:${r.k}`).join(","));
