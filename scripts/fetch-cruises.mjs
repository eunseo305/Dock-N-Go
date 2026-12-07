// 영도 크루즈터미널 입출항 일정(cruises.json)을 공공데이터포털 "부산광역시_크루즈 선석스케줄 정보"(15164308)에서 받아 만든다.
// GitHub Actions(.github/workflows/cruises.yml)가 매일 새벽 실행한다.
// 실행: CRUISE_API_KEY=발급받은키 node scripts/fetch-cruises.mjs
//       저장하지 않고 결과만 보기: CRUISE_API_KEY=발급받은키 node scripts/fetch-cruises.mjs --dry
// 키는 공개 저장소에 적지 않는다. GitHub 저장소 Settings → Secrets → CRUISE_API_KEY 에 넣는다.
// 받은 영도 일정이 10건보다 적거나 오류가 나면 기존 cruises.json을 바꾸지 않는다.
//
// 응답 한 건 (2026-12-07 미리보기로 확인):
//   poent 부두("영도 크루즈터미널 1선석"), vslNm 배 이름, ptentPrnmntDt 입항 예정("2026-01-01 10:00"),
//   dfptPrnmntDt 출항 예정, psngPscp 승객 정원("5,246"), dataCrtrYmd 기준일
// 만드는 모양 (js/03-cruises.js가 읽는 모양 그대로):
//   [{ name, arrive: "YYYY-MM-DDTHH:mm", depart: "YYYY-MM-DDTHH:mm", pax }]

import { writeFile } from "node:fs/promises";

const KEY = process.env.CRUISE_API_KEY;
if (!KEY) {
  console.error("CRUISE_API_KEY 가 없습니다.");
  process.exit(1);
}
const DRY = process.argv.includes("--dry");

const BASE = "https://apis.data.go.kr/6260000/CruiseBerthScheduleService/getCruiseBerthSchedule";
const ROWS = 100;

async function getPage(pageNo) {
  const qs = new URLSearchParams({ pageNo: String(pageNo), numOfRows: String(ROWS), resultType: "json" });
  // serviceKey는 이미 인코딩된 키를 그대로 붙인다 (두 번 인코딩 방지, fetch-foods.mjs와 같음)
  const res = await fetch(`${BASE}?serviceKey=${KEY}&${qs}`);
  const text = await res.text();
  let j;
  try { j = JSON.parse(text); } catch { throw new Error(`JSON 아님 (HTTP ${res.status}): ${text.slice(0, 200)}`); }
  const head = j?.response?.header;
  if (head && head.resultCode !== "00") throw new Error(`API 오류 ${head.resultCode}: ${head.resultMsg}`);
  const body = j?.response?.body;
  if (!body) throw new Error(`응답 형식 오류: ${text.slice(0, 200)}`);
  let items = body.items?.item ?? [];
  if (!Array.isArray(items)) items = [items];
  return { items, total: Number(body.totalCount) || 0 };
}

async function getAll() {
  const all = [];
  for (let p = 1; p <= 50; p++) {
    const { items, total } = await getPage(p);
    all.push(...items);
    if (!items.length || all.length >= total) break;
  }
  return all;
}

// "2026-01-01 10:00" → "2026-01-01T10:00" (형식이 다르면 null)
const iso = (v) => {
  const m = String(v || "").trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : null;
};

let raw;
try {
  raw = await getAll();
} catch (e) {
  console.error(`받기 실패: ${e.message}`);
  process.exit(1);
}
console.log(`전체 ${raw.length}건 받음`);

const seen = new Set();
const items = raw
  .filter((it) => /영도/.test(String(it.poent || "")))
  .map((it) => {
    const pax = Number(String(it.psngPscp || "").replace(/,/g, ""));
    // 승객 정원이 없거나 1명처럼 이상하면 비움 → 페이지가 2000명으로 계산
    return { name: String(it.vslNm || "").trim(), arrive: iso(it.ptentPrnmntDt), depart: iso(it.dfptPrnmntDt), pax: pax >= 100 ? pax : null };
  })
  .filter((c) => c.name && c.arrive && c.depart && c.depart > c.arrive)
  .filter((c) => { const k = c.name + "|" + c.arrive; return !seen.has(k) && seen.add(k); })
  .sort((a, b) => (a.arrive < b.arrive ? -1 : a.arrive > b.arrive ? 1 : a.name < b.name ? -1 : 1));

const dates = [...new Set(raw.map((it) => it.dataCrtrYmd).filter(Boolean))];
console.log(`영도 크루즈터미널 ${items.length}건 (${items[0]?.arrive ?? "-"} ~ ${items.at(-1)?.arrive ?? "-"}), 기준일 ${dates.join(", ") || "-"}`);

if (items.length < 10) {
  console.error(`영도 일정이 ${items.length}건뿐이라 cruises.json을 바꾸지 않습니다.`);
  process.exit(1);
}
if (DRY) {
  console.log("--dry: 저장하지 않았습니다. 앞 3건:", JSON.stringify(items.slice(0, 3)));
  process.exit(0);
}
await writeFile(new URL("../cruises.json", import.meta.url), JSON.stringify(items, null, 1) + "\n", "utf8");
console.log(`cruises.json 저장: ${items.length}건`);
