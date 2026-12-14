// 중국어 손님 글 테스트 실행: node tests/run-zh.mjs (tests/zh-cases.mjs. 중국어 읽기는 js/07-ai.js·07b-ai-hours.js·16c-custom-mood.js의 ZH_ 규칙)
// tests/run.mjs와 같고, 화면 언어만 중국어(zh)로 바꿔서 돌림. 자동 테스트(GitHub Actions)에는 들어가 있지 않음
// - 경우마다 앱을 새로 불러옴(서로 영향 없게). 크루즈는 2027-01-01 ADORA MAGIC CITY(10:00 입항~22:00 출항)로 고정
// - AI 서버는 부르지 않음 → AI가 실패했을 때의 길(단어 찾기 + 추천 엔진)을 확인
// - 하나라도 틀리면 끝에 실패 수를 보여 주고 종료 코드 1 (GitHub Actions에서 빨간 ✗)
import { loadApp } from "./env.mjs";
import { CASES } from "./zh-cases.mjs";

const DATE = "2027-01-01";
let fail = 0, known = 0;

for (const c of CASES) {
  const app = loadApp();
  let why;
  try {
    if (app.errors.length) throw new Error(`앱 파일을 불러오다 오류: ${app.errors.join(" / ")}`);
    if (c.code) {
      const got = await app.run(`state.lang="zh";` + c.code); // async 코드(Promise)도 기다림 (tests/run.mjs와 같게)
      if (got !== c.expect) why = `기대 ${c.expect}, 실제 ${got}`;
    } else {
      const res = JSON.parse(await app.run(`(async()=>{
        state.lang="zh";
        setCruiseDate(${JSON.stringify(DATE)});
        state.aiText=${JSON.stringify(c.text)};
        await askAI();
        state.ship=CRUISES[0].id;
        ${c.hours ? `state.a.hours=${c.hours};` : ""}
        ${c.weather ? `state.a.weather=${JSON.stringify(c.weather)};` : ""}
        const r=plan();
        const nm=p=>p.name&&typeof p.name==="object"?(p.name.ko||Object.values(p.name)[0]):String(p.name||p.id);
        const hit=(p,m)=>typeof moodHit==="function"&&moodHit(p.moodKey||p.id,[m]).hit.length>0;
        return JSON.stringify({
          a:state.a,
          allAboard:r.allAboard, back:r.sim.back, late:!!r.sim.late,
          stops:r.sim.stops.map(s=>({id:s.p.id,name:nm(s.p),at:s.at,open:s.p.open??null,close:s.p.close??null,
            stairs:!!s.p.stairs,cafe:(s.p.tags||[]).includes("cafe")||hit(s.p,"dessert"),italian:hit(s.p,"italian")}))
        });
      })()`));
      const r = { ...res, run: app.run, plan: res };
      // 모든 경우에 지켜야 하는 것
      if (res.late || res.back > res.allAboard) why = `승선 마감(${hm(res.allAboard)})보다 늦게 돌아옴(${hm(res.back)})`;
      const early = res.stops.find((s) => s.open != null && s.at < s.open);
      if (!why && early) why = `${early.name}에 문 열기 전(${hm(early.open)}) ${hm(early.at)}에 도착`;
      if (!why) why = c.check(r);
    }
  } catch (e) {
    why = `실행 오류: ${e && e.message}`;
  }
  // known: 아직 안 고친 알려진 버그 → ⚠로만 표시. 고쳐져서 통과하면 known 줄을 지우라고 알려 줌
  if (c.known) {
    if (why) { known++; console.log(`⚠ ${c.name}\n    → 알려진 버그: ${c.known}\n    → ${why}`); }
    else console.log(`✓ ${c.name}  (알려진 버그가 고쳐졌어요: tests/zh-cases.mjs에서 known 줄을 지워 주세요)`);
    continue;
  }
  if (why) fail++;
  console.log(`${why ? "✗" : "✓"} ${c.name}${why ? `\n    → ${why}\n    (출처: ${c.src})` : ""}`);
}

console.log(`\n${CASES.length - fail - known}/${CASES.length} 통과${fail ? `, ${fail}개 실패` : ""}${known ? `, 알려진 버그 ${known}개` : ""}`);
process.exit(fail ? 1 : 0);

function hm(m) {
  if (m == null) return "?";
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  return `${h}:${mm}`;
}
