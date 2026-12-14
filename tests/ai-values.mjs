// AI 허용값이 중계 서버와 페이지에서 같은지 확인: node tests/ai-values.mjs
// - 서버: worker/src/values.js (프롬프트·clean()이 씀)
// - 페이지: js/07-ai.js AI_NAT·AI_COMP·AI_INTERESTS (KW 키에서 만듦), js/16c-custom-mood.js MOOD_KW
// 한쪽만 고치면 AI가 고른 값을 페이지가 버리거나, 페이지가 아는 값을 AI가 못 고름 → 여기서 빨간 ✗
import { NAT, COMP, INTERESTS, MOODS } from "../worker/src/values.js";
import { loadApp } from "./env.mjs";

const app = loadApp();
if (app.errors.length) { console.log(`✗ 앱 파일을 불러오다 오류: ${app.errors.join(" / ")}`); process.exit(1); }
const page = JSON.parse(await app.run(`JSON.stringify({nat:AI_NAT,comp:AI_COMP,interests:AI_INTERESTS,moods:Object.keys(MOOD_KW)})`));

let fail = 0;
const diff = (a, b) => a.filter(x => !b.includes(x));
const check = (name, onlyServer, onlyPage) => {
  const ok = !onlyServer.length && !onlyPage.length;
  console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : ` (서버에만: ${JSON.stringify(onlyServer)}, 페이지에만: ${JSON.stringify(onlyPage)})`}`);
  if (!ok) fail++;
};
check("나라 nat", diff(NAT, page.nat), diff(page.nat, NAT));
check("누구랑 comp", diff(COMP, page.comp), diff(page.comp, COMP));
check("관심사 interests", diff(INTERESTS, page.interests), diff(page.interests, INTERESTS));
// 음식 종류: 서버 값은 모두 페이지에 있어야 함. 페이지에만 있는 건 단어 찾기 전용(raw 등)이라 괜찮음
check("먹고 싶은 것 moods (서버 ⊂ 페이지)", diff(MOODS, page.moods), []);

if (fail) { console.log(`\n${fail}개 틀림`); process.exit(1); }
console.log("\n모두 같음");
