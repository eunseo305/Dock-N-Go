// 관리자 페이지 로컬 데모 (배포 없음, 내 컴퓨터에서만 열림)
// 사용 (admin-worker 폴더에서):
//   node demo.mjs            → http://localhost:8787/ 에 데모를 띄움 (Ctrl+C로 끔)
//   node demo.mjs --open     → 데모를 띄우고 브라우저도 엶
//   node demo.mjs --fetch    → 실제 이용 기록을 Cloudflare에서 읽어 와 demo-data.sql 로 저장한 뒤 띄움
//                              (Cloudflare 계정 권한 필요: 먼저 npx wrangler login)
// - 데모에서는 GitHub 대신 "GitHub로 로그인" 버튼을 누르면 바로 "demo"로 들어감 (localhost에서만)
// - 데이터: demo-data.sql 이 있으면 그 복사본을 씀(원본 D1은 건드리지 않음), 없으면 빈 표로 시작
// - 관리자 서버 코드(src/index.js)를 그대로 불러서 Node로 실행함. Node 22.5 이상 필요
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(dir, "public");
const dataFile = path.join(dir, "demo-data.sql");
const PORT = Number(process.env.DEMO_PORT) || 8787;
const run = (cmd, args) => spawnSync(cmd, args, { cwd: dir, stdio: "inherit", shell: process.platform === "win32" });

// 1) 화면 파일 모으기 (배포 때와 같은 build.js)
if (spawnSync(process.execPath, ["build.js"], { cwd: dir, stdio: "inherit" }).status !== 0) process.exit(1);

// 2) 실제 기록 읽어 오기 (--fetch 일 때만, 읽기만 함)
if (process.argv.includes("--fetch")) {
  console.log("\n실제 이용 기록을 읽어 오는 중… (원본은 바뀌지 않아요)");
  if (run("npx", ["wrangler", "d1", "export", "yeongdo-stats", "--remote", "--output", "demo-data.sql"]).status !== 0) {
    console.log("읽어 오지 못했어요. npx wrangler login 으로 이 프로젝트의 Cloudflare 계정에 로그인했는지 확인해 주세요.");
    process.exit(1);
  }
}

// 3) 데모 설정: 출입증 서명값은 켤 때마다 새로 만듦 (파일에 저장하지 않음)
const env = { DEMO_LOGIN: "1", SESSION_SECRET: crypto.randomBytes(32).toString("hex") };

// 4) 데이터베이스: 메모리 안 SQLite (끄면 사라짐)
const db = new DatabaseSync(":memory:");
const hasData = fs.existsSync(dataFile);
if (hasData) db.exec(fs.readFileSync(dataFile, "utf8"));
else db.exec(`CREATE TABLE visits (id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, lang TEXT, src TEXT, ts INTEGER);
  CREATE TABLE plans (id TEXT PRIMARY KEY, sid TEXT, lang TEXT, ship TEXT, ship_name TEXT, cdate TEXT, comp TEXT, interests TEXT, weather TEXT,
    ai INTEGER, custom INTEGER, over INTEGER, stops TEXT, start_min INTEGER, end_min INTEGER, created INTEGER, updated INTEGER);
  CREATE TABLE reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, lang TEXT, place TEXT, stars INTEGER, text TEXT, ts INTEGER);`);
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  async all() { return { results: db.prepare(sql).all(...args) }; },
  async first() { return db.prepare(sql).get(...args) ?? null; },
  async run() { db.prepare(sql).run(...args); return { success: true }; },
  _exec() { const s = db.prepare(sql); return s.columns().length ? { results: s.all(...args) } : (s.run(...args), { results: [] }); },
});
env.DB = { prepare: sql => stmt(sql), async batch(list) { return list.map(s => s._exec()); } };

// 5) 서버: 화면 파일은 public/ 에서, /api/* 는 관리자 서버 코드로
const worker = (await import(pathToFileURL(path.join(dir, "src", "index.js")).href)).default;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2" };
// 관광객 화면도 데모 안(/site/)에서 열어서, 위의 "← 관리자 페이지" 줄로 데모 관리자 화면에 돌아올 수 있게 함
const site = path.join(dir, "..");
const siteOk = rel => rel && !/^(\.|admin-worker|worker|node_modules)/i.test(rel.split(/[\\/]/)[0]);
http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://" + (req.headers.host || "localhost:" + PORT));
    if (url.pathname === "/site") { res.writeHead(302, { Location: "/site/" + url.search }); return res.end(); }
    if (url.pathname.startsWith("/site/")) {
      const rel = path.normalize(decodeURIComponent(url.pathname.slice(6)) || "index.html").replace(/^[\\/]+/, "");
      const f = path.join(site, rel);
      if (!f.startsWith(site + path.sep) || !siteOk(rel) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
      res.writeHead(200, { "Content-Type": types[path.extname(f).toLowerCase()] || "application/octet-stream" });
      return res.end(fs.readFileSync(f));
    }
    if (!url.pathname.startsWith("/api/")) {
      const f = path.join(pub, url.pathname === "/" ? "index.html" : path.normalize(decodeURIComponent(url.pathname)).replace(/^[\\/]+/, ""));
      if (!f.startsWith(pub) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
      res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" });
      return res.end(fs.readFileSync(f));
    }
    const chunks = []; for await (const c of req) chunks.push(c);
    const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) headers.set(k, String(v));
    headers.set("CF-Connecting-IP", req.socket.remoteAddress || "?");
    const r = await worker.fetch(new Request(url, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.writeHead(500); res.end(String(e)); }
}).on("error", e => {
  console.log(e.code === "EADDRINUSE" ? `
이미 데모가 켜져 있어요 → http://localhost:${PORT}/ 를 열어 주세요.` : String(e));
  process.exit(1);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`
==================== 관리자 페이지 데모 ====================
 주소   : http://localhost:${PORT}/
 데이터 : ${hasData ? "demo-data.sql (실제 기록 복사본)" : "비어 있음 (실제 기록을 보려면 node demo.mjs --fetch)"}
 로그인 : "GitHub로 로그인" 버튼을 누르면 바로 들어가요 (데모 전용, GitHub 확인 없음)
 끄기   : Ctrl+C
=============================================================`);
  if (process.argv.includes("--open")) {
    const u = `http://localhost:${PORT}/`;
    const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", u]] : [process.platform === "darwin" ? "open" : "xdg-open", [u]];
    spawnSync(cmd, args, { stdio: "ignore" });
  }
});
