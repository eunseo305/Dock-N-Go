// 배포 전에 관리자 화면에 필요한 파일만 public/ 으로 복사 (npx wrangler deploy 가 알아서 실행)
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), out = path.join(__dirname, "public");
const files = { "admin/index.html": "index.html", "admin/admin.js": "admin.js", "js/01-text.js": "js/01-text.js", "js/02-places.js": "js/02-places.js" };
fs.rmSync(out, { recursive: true, force: true });
for (const [from, to] of Object.entries(files)) {
  fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true });
  fs.copyFileSync(path.join(root, from), path.join(out, to));
}
console.log("public/ 준비 완료:", Object.values(files).join(", "));
