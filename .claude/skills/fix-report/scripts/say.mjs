// 손님 글 하나를 넣어 앱이 어떻게 읽고 어떤 코스를 짜는지 보기 (tests/run.mjs와 같은 환경, AI 서버는 부르지 않음)
// 사용: node .claude/skills/fix-report/scripts/say.mjs "손님 글" [--hours 4] [--weather rain]  (hours는 시간 단위. 앱 안에서는 분으로 씀)
import { parseArgs } from "node:util";
import { loadApp } from "../../../../tests/env.mjs";

const { values: o, positionals: [text] } = parseArgs({
  allowPositionals: true,
  options: { hours: { type: "string" }, weather: { type: "string" } },
});
if (!text || (o.hours && !(Number(o.hours) > 0))) {
  console.error('사용: node .claude/skills/fix-report/scripts/say.mjs "손님 글" [--hours 4] [--weather rain]');
  process.exit(1);
}

const app = loadApp();
if (app.errors.length) {
  console.error("앱 파일을 불러오다 오류:\n" + app.errors.join("\n"));
  process.exit(1);
}
const r = JSON.parse(await app.run(`(async()=>{
  setCruiseDate("2027-01-01");
  state.aiText=${JSON.stringify(text)};
  await askAI();
  state.ship=CRUISES[0].id;
  ${o.hours ? `state.a.hours=${Number(o.hours) * 60};` : ""}
  ${o.weather ? `state.a.weather=${JSON.stringify(o.weather)};` : ""}
  const r=plan();
  const nm=p=>p.name&&typeof p.name==="object"?(p.name.ko||Object.values(p.name)[0]):String(p.name||p.id);
  return JSON.stringify({a:state.a,end:r.sim.end,allAboard:r.allAboard,stops:r.sim.stops.map(s=>({id:s.p.id,name:nm(s.p),at:s.at}))});
})()`));

const hm = (m) => (m == null ? "?" : `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")}`);
console.log(`손님 글: ${text}\n읽은 답: ${JSON.stringify(r.a)}\n코스:`);
for (const s of r.stops) console.log(`  ${hm(s.at)}  ${s.name} (${s.id})`);
console.log(`터미널 복귀 ${hm(r.end)} / 승선 마감 ${hm(r.allAboard)}`);
