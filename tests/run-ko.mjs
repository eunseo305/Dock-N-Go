// 한국어 "못 먹는 것" 연습 실행: node tests/run-ko.mjs (tests/ko-cases.mjs)
// tests/run-zh.mjs와 같은 방식, 화면 언어만 한국어(ko). 자동 테스트(GitHub Actions)에는 들어가 있지 않음
// - 경우마다 앱을 새로 불러옴(서로 영향 없게). 크루즈는 2027-01-01 ADORA MAGIC CITY(10:00 입항~22:00 출항)로 고정
// - AI 서버는 부르지 않음 → AI가 실패했을 때의 길(단어 찾기 + 추천 엔진)을 확인
// - 장소마다 tags(무엇을 파는 곳인지)를 붙임
//   · 앱의 음식 태그(moodTagsOf). "~"가 붙은 약한 태그(곁들일 수는 있는 것, 예: 국밥집의 ~soju)는 뺌
//   · 술 종류(soju·beer·wine·cocktail·trad)는 drink 하나로. 단 "+"(그게 대표인 곳, 예: 스페이스 원지 +beer)만 술 가게로 침
//   · 해산물은 안전 문제라 앱의 알레르기 판정(allergyHit: 해물 육수·짬뽕·어묵 등)도 sea로 침
// - 끝에 음식별·말투별 표를 보여 줌. 하나라도 틀리면 종료 코드 1
import { loadApp } from "./env.mjs";
import { CASES, FOODS, SAYS } from "./ko-cases.mjs";

const DATE = "2027-01-01";
let fail = 0, known = 0;
const grid = {}; // grid[음식][말투] = "✓" | "✗"
const fails = [];

for (const c of CASES) {
  const app = loadApp();
  let why;
  try {
    if (app.errors.length) throw new Error(`앱 파일을 불러오다 오류: ${app.errors.join(" / ")}`);
    if (c.code) {
      const got = await app.run(`state.lang="ko";` + c.code);
      if (got !== c.expect) why = `기대 ${c.expect}, 실제 ${got}`;
    } else {
      const res = JSON.parse(await app.run(`(async()=>{
        state.lang="ko";
        setCruiseDate(${JSON.stringify(DATE)});
        state.aiText=${JSON.stringify(c.text)};
        await askAI();
        state.ship=CRUISES[0].id;
        ${c.hours ? `state.a.hours=${c.hours};` : ""}
        const r=plan();
        const nm=p=>p.name&&typeof p.name==="object"?(p.name.ko||Object.values(p.name)[0]):String(p.name||p.id);
        const DR=["soju","beer","wine","cocktail","trad"];
        const tagsOf=p=>{
          const key=p.moodKey||p.id,out=new Set();
          // 술은 그게 대표인 곳(+ 태그)만: 해녀촌의 soju(소주가 어울림)는 술을 못 마셔도 갈 수 있는 곳 (2026-12-09)
          for(const t of (typeof moodTagsOf==="function"?moodTagsOf(key):[])){if(t[0]==="~")continue;const k=t.replace(/^\\+/,"");if(DR.includes(k)){if(t[0]==="+")out.add("drink")}else out.add(k)}
          if(typeof allergyHit==="function"&&allergyHit(key,"sea"))out.add("sea");
          if((p.tags||[]).includes("cafe"))out.add("cafe");
          return [...out];
        };
        return JSON.stringify({
          a:state.a,
          allAboard:r.allAboard, back:r.sim.back, late:!!r.sim.late,
          stops:r.sim.stops.map(s=>({id:s.p.id,name:nm(s.p),at:s.at,open:s.p.open??null,tags:tagsOf(s.p)}))
        });
      })()`));
      const r = { ...res, run: app.run };
      if (res.late || res.back > res.allAboard) why = `승선 마감(${hm(res.allAboard)})보다 늦게 돌아옴(${hm(res.back)})`;
      const early = res.stops.find((s) => s.open != null && s.at < s.open);
      if (!why && early) why = `${early.name}에 문 열기 전(${hm(early.open)}) ${hm(early.at)}에 도착`;
      if (!why) why = c.check(r);
      if (why) why += `\n      코스: ${res.stops.map((s) => s.name).join(" → ")}`;
    }
  } catch (e) {
    why = `실행 오류: ${e && e.message}`;
  }
  if (c.group) (grid[c.group] ||= {})[c.say] = why ? "✗" : "✓";
  if (c.known && why) { known++; continue; }
  if (why) { fail++; fails.push(`✗ ${c.name}\n    글: ${c.text}\n    → ${why}`); }
}

// 음식별·말투별 표
const says = SAYS.map(([s]) => s);
console.log(`음식 \\ 말투 | ${says.join(" | ")}`);
for (const [x] of FOODS) console.log(`${x} | ${says.map((s) => grid[x]?.[s] || "-").join(" | ")}`);
for (const g of ["예외", "반대로"]) {
  const row = CASES.filter((c) => c.group === g);
  console.log(`${g}: ${row.filter((c) => !fails.some((f) => f.startsWith(`✗ ${c.name}\n`))).length}/${row.length} 통과`);
}
if (fails.length) console.log("\n---------- 틀린 것 ----------\n" + fails.join("\n"));
console.log(`\n${CASES.length - fail - known}/${CASES.length} 통과${fail ? `, ${fail}개 실패` : ""}${known ? `, 알려진 버그 ${known}개` : ""}`);
process.exit(fail ? 1 : 0);

function hm(m) {
  if (m == null) return "?";
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  return `${h}:${mm}`;
}
