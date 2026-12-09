/* 장소 사이 버스 시간 계산 → bus-times.json
   - 재료: bus-network.json (scripts/fetch-bus.mjs 가 부산버스정보시스템에서 받은 영도 정류소·노선)
           route-dist.json 의 car 구간 (장소 쌍 목록. 키는 두 점 "위도,경도" 소수 4자리를 정렬해 "|"로 이음)
   - 바로 가는 버스 한 대만 봄 (갈아타기 없음). 심야버스는 뺌
   - 시간 = 정류장까지 걷기 + 기다림(평일 평시 배차 간격의 절반) + 버스(정류장 사이 평균 이동 시간 합) + 내려서 걷기
     걷기는 직선거리 × 1.3 ÷ 시속 4.2km, 정류장은 장소에서 직선 600m 안
   - 결과: { updated, t: { 쌍 키: [분, "노선 번호", 정거장 수] 또는 0(바로 가는 버스 없음) } }
     앱(js/05-travel.js leg)은 값이 있으면 그 시간, 0이면 버스 없음, 키가 없으면 예전처럼 어림셈
   실행: node scripts/compute-bus.mjs  (키 필요 없음. API를 부르지 않음) */
import { readFile, writeFile } from "node:fs/promises";

const net = JSON.parse(await readFile("bus-network.json", "utf8"));
const dist = JSON.parse(await readFile("route-dist.json", "utf8"));

const dm = ([a1, b1], [a2, b2]) => { const r = Math.PI / 180, x = (b2 - b1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r; return Math.hypot(x, y) * 6371000; };
const walkMin = m => m * 1.3 / 4.2 / 1000 * 60;
const NEAR = 600, MAX_STOPS = 40;
const lines = net.lines.filter(l => !/심야/.test(l.no));
const near = p => new Map(Object.entries(net.stops).map(([id, s]) => [id, dm(p, s)]).filter(x => x[1] <= NEAR));

function bus(pa, pb) {
  const A = near(pa), B = near(pb);
  let best = null;
  for (const l of lines) {
    const st = l.stops, wait = (l.headway[0] ?? 15) / 2;
    for (let i = 0; i < st.length; i++) {
      if (!A.has(st[i][0])) continue;
      let ride = 0;
      for (let j = i + 1; j < st.length && j <= i + MAX_STOPS; j++) {
        const [id, sec] = st[j], prev = net.stops[st[j - 1][0]], cur = net.stops[id];
        ride += sec != null ? sec : (prev && cur ? dm(prev, cur) / (15 / 3.6) : 90); // 평균 시간이 없으면 시속 15km
        if (!B.has(id)) continue;
        const tot = walkMin(A.get(st[i][0])) + wait + ride / 60 + walkMin(B.get(id));
        if (!best || tot < best.tot) best = { tot, no: l.no, n: j - i };
      }
    }
  }
  return best;
}

const t = {};
let found = 0;
for (const key of Object.keys(dist.car)) {
  const [a, b] = key.split("|").map(s => s.split(",").map(Number));
  const r = bus(a, b);
  t[key] = r ? [Math.round(r.tot), r.no, r.n] : 0;
  if (r) found++;
}
await writeFile("bus-times.json", JSON.stringify({ updated: net.updated, t }));
console.log(`버스 시간 ${Object.keys(t).length}구간 계산: 바로 가는 버스 있음 ${found}, 없음 ${Object.keys(t).length - found}`);
