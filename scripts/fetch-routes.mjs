/* 장소 사이 실제 이동 경로 → routes.json (지도에 직선 대신 길 따라 그리기)

   - TMAP(SK open API) 보행자 경로안내 → walk, 자동차 경로안내 → car (택시·버스 구간)
   - 점 목록: js/05-travel.js 의 COORD(터미널 T 포함) + js/11-food.js 맛집 + foods.json 맛집
   - 경로는 좌표로 찾음. 점 키 = "위도,경도"(소수 4자리, 약 10m), 쌍 키 = 두 점 키를 문자 순서로 정렬해 "|"로 이음.
     경로는 앞 키 → 뒤 키 방향. 반대 방향은 지도(js/10-map.js legPath)에서 뒤집어 씀
   - 경로 하나 = { m: 경로 길이(m), s: TMAP 예상 시간(초), p: 좌표 묶음(pack 참고) }
   - 실제로 쓰일 만한 구간만 받음: 도보는 직선 1.5km 이내, 자동차는 500m 넘는 구간
     (관광지끼리는 둘 다 받음. 순서: 관광지끼리 → 관광지↔맛집 → 맛집끼리)
   - 이미 받은 쌍은 건너뜀 → 하루 무료 사용량을 넘겨 멈춰도 다음에 이어서 받음
     (예상 시간 s 가 없는 예전 경로는 다시 받음. 관광지끼리 구간부터)
   - 앱 키는 환경변수 TMAP_APP_KEY 에서만 읽고, 파일·로그에는 쓰지 않습니다.

   - 거리·시간만 뽑은 route-dist.json 도 같이 저장 { walk:{쌍 키:[미터, 초]}, car:{...} } (추천 이동 시간 계산용, 작게)

   실행: TMAP_APP_KEY=... node scripts/fetch-routes.mjs */

import { readFile, writeFile } from "node:fs/promises";

const KEY = process.env.TMAP_APP_KEY;
if (!KEY) { console.error("TMAP_APP_KEY 환경변수가 없습니다."); process.exit(1); }
// 키는 영문·숫자·기호만 됨. 예시 글자(한글 등)를 그대로 넣으면 요청마다 실패하니 미리 멈춤
if (!/^[!-~]+$/.test(KEY)) { console.error("TMAP_APP_KEY 에 영문·숫자가 아닌 글자가 있습니다. TMAP 콘솔에서 받은 실제 키를 넣어 주세요."); process.exit(1); }
const OUT = "routes.json";
const pk = ([la, ln]) => la.toFixed(4) + "," + ln.toFixed(4);

// 관광지 좌표 (js/05-travel.js 의 COORD)
const travel = await readFile("js/05-travel.js", "utf8");
const COORD = Function("return " + travel.match(/const COORD=(\{[\s\S]*?\});/)[1])();
const base = [...new Set(Object.values(COORD).map(pk))];
// 맛집 좌표 (js/11-food.js 의 FOOD 목록 + foods.json 에서 더해지는 곳)
const foodSrc = await readFile("js/11-food.js", "utf8");
const foodPts = [...foodSrc.slice(foodSrc.indexOf("let FOOD=["), foodSrc.indexOf("].map(")).matchAll(/\[(35\.\d+),\s*(129\.\d+)\]/g)].map(m => [+m[1], +m[2]]);
try {
  const j = JSON.parse(await readFile("foods.json", "utf8"));
  for (const x of j.items || []) if (x.lat > 35 && x.lat < 35.2 && x.lng > 128.9 && x.lng < 129.2) foodPts.push([+x.lat, +x.lng]);
} catch {}
const food = [...new Set(foodPts.map(pk))].filter(k => !base.includes(k));

let out = { walk: {}, car: {} };
try { out = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const URLS = {
  walk: "https://apis.openapi.sk.com/tmap/routes/pedestrian?version=1",
  car: "https://apis.openapi.sk.com/tmap/routes?version=1",
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ll = k => k.split(",").map(Number);
function distM([a1, b1], [a2, b2]) { const r = Math.PI / 180, x = (b2 - b1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r; return Math.hypot(x, y) * 6371000; }

// 점이 너무 많으면 줄임 (선에서 약 4m 안쪽으로 벗어나는 점은 뺌, Douglas-Peucker)
function simplify(pts, tol = 0.00004) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ay, ax] = pts[a], [by, bx] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][1] - ax) - dx * (pts[i][0] - ay)) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// 파일 크기 줄이기: 좌표를 10만 배 정수로, 둘째 점부터는 앞 점과의 차이만 [위도, 경도, Δ위도, Δ경도, ...]
// (지도 쪽 js/10-map.js unpack 이 되돌림)
function pack(pts) {
  const o = []; let py = 0, px = 0;
  for (const [y, x] of pts) { const iy = Math.round(y * 1e5), ix = Math.round(x * 1e5); o.push(iy - py, ix - px); py = iy; px = ix; }
  return o;
}

async function route(mode, a, b) {
  const [ay, ax] = ll(a), [by, bx] = ll(b);
  const body = { startX: String(ax), startY: String(ay), endX: String(bx), endY: String(by), reqCoordType: "WGS84GEO", resCoordType: "WGS84GEO" };
  if (mode === "walk") Object.assign(body, { startName: encodeURIComponent("출발"), endName: encodeURIComponent("도착") });
  const res = await fetch(URLS[mode], { method: "POST", headers: { appKey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const txt = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${txt.slice(0, 200)}`);
  const j = JSON.parse(txt);
  let dist = null, time = null, pts = [];
  for (const f of j.features || []) {
    if (dist == null && f.properties?.totalDistance != null) dist = f.properties.totalDistance;
    if (time == null && f.properties?.totalTime != null) time = f.properties.totalTime;
    if (f.geometry?.type !== "LineString") continue;
    for (const [x, y] of f.geometry.coordinates) {
      const p = [+y.toFixed(5), +x.toFixed(5)], q = pts[pts.length - 1];
      if (!q || q[0] !== p[0] || q[1] !== p[1]) pts.push(p);
    }
  }
  if (pts.length < 2) throw new Error("경로 없음");
  return { m: dist, s: time, p: pack(simplify(pts)) };
}

// 받을 목록 만들기
const jobs = [];
const add = (a, b, all) => {
  const [x, y] = a < b ? [a, b] : [b, a], d = distM(ll(x), ll(y));
  if (all || d < 1500) jobs.push(["walk", x, y]);
  if (all || d > 500) jobs.push(["car", x, y]);
};
for (let i = 0; i < base.length; i++) for (let k = i + 1; k < base.length; k++) add(base[i], base[k], true);
for (const a of base) for (const b of food) add(a, b, false);
for (let i = 0; i < food.length; i++) for (let k = i + 1; k < food.length; k++) add(food[i], food[k], false);
const need = ([m, a, b]) => { const r = out[m][a + "|" + b]; return !r || r.s == null; };
const todo = jobs.filter(need);
console.log(`관광지 ${base.length}곳, 맛집 ${food.length}곳 → 전체 ${jobs.length}구간 중 남은 ${todo.length}구간`);

let n = 0, fail = 0;
// route-dist.json: 거리(m)만 뽑은 작은 파일. 추천할 때 이동 시간 계산에 씀 (js/05-travel.js realKm)
const dist = () => { const d = { walk: {}, car: {} }; for (const k of ["walk", "car"]) for (const [key, v] of Object.entries(out[k])) if (v.m) d[k][key] = [v.m, v.s ?? null]; return d; };
const save = () => Promise.all([writeFile(OUT, JSON.stringify(out)), writeFile("route-dist.json", JSON.stringify(dist()))]);
for (const [mode, a, b] of todo) {
  try { out[mode][a + "|" + b] = await route(mode, a, b); n++; }
  catch (e) {
    console.error(mode, a + "|" + b, e.message); fail++;
    if (/^(401|403|429)/.test(e.message)) { console.error("키 또는 사용량 문제로 멈춥니다. 나중에 다시 실행하면 이어서 받습니다."); break; }
  }
  if (n % 20 === 0) await save();
  await sleep(250);
}
await save();
const left = jobs.filter(need).length;
console.log(`새로 받음 ${n}, 실패 ${fail}, 남은 구간 ${left}`);
