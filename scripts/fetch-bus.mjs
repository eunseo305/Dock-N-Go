/* 영도 버스망 받기 (부산버스정보시스템 BIMS, 공공데이터포털)
   - 정류소 전체(busStopList) 중 영도 근처만 남김
   - 노선 전체(busInfo) → 노선별 정류소 순서(busInfoByRouteId) 중 영도 정류소를 지나는 노선만 남김
   - 결과: bus-network.json
     { stops: { 정류소id: [위도, 경도, 이름] },
       lines: [ { id, no, type, headway: [평일 평시, 출퇴근, 휴일](분), first, last,
                  stops: [ [정류소id, 앞 정류소에서 오는 평균 시간(초) 또는 null], ... ] } ] }
   - 키는 .env.local 또는 환경변수 BUSAN_BUS_KEY (Decoding 키). 파일·로그에는 쓰지 않음
   실행: node scripts/fetch-bus.mjs */
import { readFile, writeFile } from "node:fs/promises";

let KEY = process.env.BUSAN_BUS_KEY;
if (!KEY) try { KEY = (await readFile(".env.local", "utf8")).match(/BUSAN_BUS_KEY=(.+)/)?.[1]?.trim(); } catch {}
if (!KEY || KEY.includes("여기에")) { console.error("BUSAN_BUS_KEY 가 없습니다 (.env.local 또는 환경변수)."); process.exit(1); }

// 영도 + 다리 건너 남포·중앙 조금 (장소 좌표가 이 안에 다 들어감)
const BOX = { s: 35.045, n: 35.102, w: 129.028, e: 129.095 };
const inBox = (y, x) => y > BOX.s && y < BOX.n && x > BOX.w && x < BOX.e;

const BASE = "http://apis.data.go.kr/6260000/BusanBIMS/";
let calls = 0;
async function api(op, params) {
  const q = new URLSearchParams({ serviceKey: KEY, ...params });
  for (let t = 0; t < 3; t++) {
    calls++;
    try {
      const r = await fetch(BASE + op + "?" + q);
      const x = await r.text();
      const code = x.match(/<resultCode>(\d+)</)?.[1] ?? x.match(/<returnReasonCode>(\d+)</)?.[1];
      if (code && code !== "00") throw new Error(`${op} 오류 코드 ${code}`);
      if (!r.ok) throw new Error(`${op} HTTP ${r.status}`);
      return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m =>
        Object.fromEntries([...m[1].matchAll(/<(\w+)>([^<]*)<\/\1>/g)].map(a => [a[1], a[2]])));
    } catch (e) {
      if (/코드 (22|30|31|32)/.test(e.message) || t === 2) throw e; // 한도 초과·키 문제는 바로 멈춤
      await new Promise(r => setTimeout(r, 1000));
    }
  }
}
const hw = s => { const n = (s || "").match(/\d+/g); return n ? Math.round(n.map(Number).reduce((a, b) => a + b) / n.length) : null; };

// 1. 정류소
const stops = {};
for (let p = 1; ; p++) {
  const it = await api("busStopList", { pageNo: p, numOfRows: 1000 });
  for (const s of it) if (inBox(+s.gpsy, +s.gpsx)) stops[s.bstopid] = [+(+s.gpsy).toFixed(6), +(+s.gpsx).toFixed(6), s.bstopnm];
  if (it.length < 1000) break;
}
console.log(`영도 근처 정류소 ${Object.keys(stops).length}곳`);

// 2. 노선 목록
const all = [];
for (let p = 1; ; p++) {
  const it = await api("busInfo", { pageNo: p, numOfRows: 1000 });
  all.push(...it);
  if (it.length < 1000) break;
}
console.log(`부산 전체 노선 ${all.length}개 — 노선별 정류소 순서 받는 중`);

// 3. 노선별 정류소 순서 → 영도 정류소를 지나는 노선만
const lines = [];
for (const [i, l] of all.entries()) {
  const seq = await api("busInfoByRouteId", { lineid: l.lineid, pageNo: 1, numOfRows: 1000 });
  seq.sort((a, b) => a.bstopidx - b.bstopidx);
  if (!seq.some(s => stops[s.nodeid])) continue;
  lines.push({
    id: l.lineid, no: l.buslinenum, type: l.bustype,
    headway: [hw(l.headwaynorm || l.headway), hw(l.headwaypeak), hw(l.headwayholi)],
    first: l.firsttime, last: l.endtime,
    stops: seq.map(s => [s.nodeid, s.avgym ? +s.avgym : null]),
  });
  if ((i + 1) % 50 === 0) console.log(`  ${i + 1}/${all.length}`);
}
await writeFile("bus-network.json", JSON.stringify({ updated: new Date().toISOString().slice(0, 10), stops, lines }));
console.log(`영도 지나는 노선 ${lines.length}개: ${lines.map(l => l.no).join(", ")}`);
console.log(`API 호출 ${calls}번`);
