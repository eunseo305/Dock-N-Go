// AI 채점: node tests/ai-eval.mjs
// - tests/ai-cases.mjs의 문장을 진짜 AI 중계 서버(worker/, Workers AI)에 보내고 기대값과 비교해 점수를 냄
// - 두 가지를 따로 채점
//   · AI 답: 서버가 돌려준 그대로 (프롬프트·모델이 얼마나 잘 읽는지)
//   · 최종: 앱(js/07-ai.js askAI)이 단어 찾기 결과로 고치고 합친 뒤 손님 화면에 쓰는 값
// - 회귀 테스트(node tests/run.mjs)와 달리 PR마다 돌리지 않음: 한 번 돌릴 때마다 AI 무료 한도(하루 10,000 Neurons)를 씀
//   발표·시연 날에는 돌리지 않기
//
// 옵션
//   --only 회        글에 "회"가 들어간 문장만
//   --lang en        영어 문장만
//   --save           결과를 tests/ai-eval-results/날짜-시각.json으로 저장 (다음에 바뀐 점과 비교하려고)
//   --url http://localhost:8787/   AI 서버 주소를 바꿔 부름 (worker/에서 npx wrangler dev로 띄운 고친 프롬프트를 배포 전에 채점)
import { mkdirSync, writeFileSync } from "node:fs";
import { loadApp } from "./env.mjs";
import { AI_CASES } from "./ai-cases.mjs";

const DATE = "2027-01-01";
const GAP_MS = 1500; // 서버 제한(1분에 60번)보다 넉넉하게
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? ""; };
const only = arg("--only"), lang = arg("--lang"), save = process.argv.includes("--save"), aiUrl = arg("--url");

const cases = AI_CASES.filter((c) => (!only || c.text.includes(only)) && (!lang || c.lang === lang));
if (!cases.length) { console.log("고른 문장이 없어요"); process.exit(1); }
console.log(`AI 채점: 문장 ${cases.length}개 (AI 서버를 ${cases.length}번 불러요)${aiUrl ? ` → ${aiUrl}` : ""}\n`);

// 진짜 fetch. 서버는 Origin이 허용 목록·localhost일 때만 받음 → 로컬 테스트와 같은 localhost로 보냄
let lastStatus = null;
const netFetch = async (url, opt = {}) => {
  const ctl = new AbortController(), tm = globalThis.setTimeout(() => ctl.abort(), 30000);
  try {
    if (aiUrl && /workers\.dev\/?$/.test(String(url))) url = aiUrl; // 앱의 AI_PROXY 대신 --url로
    const r = await fetch(url, { ...opt, signal: ctl.signal, headers: { ...(opt.headers || {}), Origin: "http://localhost" } });
    lastStatus = r.status;
    return r;
  } catch (e) { lastStatus = "network"; throw e; }
  finally { globalThis.clearTimeout(tm); }
};

const results = [];
const field = {}; // 항목별 점수 {이름: {ai:[맞음,전체], fin:[맞음,전체]}}
let stopped = null;

for (const [i, c] of cases.entries()) {
  if (i) await new Promise((r) => globalThis.setTimeout(r, GAP_MS));
  const app = loadApp({ fetch: netFetch });
  lastStatus = null;
  let out;
  try {
    out = JSON.parse(await app.run(`(async()=>{
      state.lang=${JSON.stringify(c.lang)};
      setCruiseDate(${JSON.stringify(DATE)});
      state.aiText=${JSON.stringify(c.text)};
      let raw=null;const ap=askProxy;askProxy=async t=>(raw=await ap(t));
      await askAI();
      const m=state.aiMood||{};
      // 가게 태그 (약한 ~ 태그는 빼고: 짬뽕집의 ~sea는 "해산물 집"으로 치지 않음)
      const tags=n=>n?moodTagsOf(n).filter(t=>t[0]!=="~").map(t=>t.replace(/^\\+/,"")):[];
      return JSON.stringify({
        raw:raw&&{comp:raw.comp??null,interests:raw.interests||[],moods:raw.moods||[],picks:raw.picks||[],note:raw.note||"",pickTags:(raw.picks||[]).map(tags)},
        fin:{comp:compLog(state.a)??null,interests:state.a.interests||[],moods:m.moods||[],picks:m.picks||[],pickTags:(m.picks||[]).map(tags)}
      });
    })()`));
  } catch (e) {
    out = { raw: null, fin: null, err: e && e.message };
  }
  if (lastStatus === 429) { stopped = "서버가 요청이 너무 많다고 거절했어요(429). 1분 뒤 다시 돌려 주세요"; break; }

  const ai = out.raw ? grade(c, out.raw) : null;
  const fin = out.fin ? grade(c, out.fin) : null;
  for (const [g, key] of [[ai, "ai"], [fin, "fin"]]) if (g) for (const x of g) {
    const f = (field[x.f] ||= { ai: [0, 0], fin: [0, 0] });
    f[key][1]++; if (x.ok) f[key][0]++;
  }
  results.push({ ...c, raw: out.raw, fin: out.fin, aiChecks: ai, finChecks: fin, status: lastStatus });

  const mark = (g) => (!g ? "—" : g.every((x) => x.ok) ? "✓" : "✗");
  console.log(`${mark(ai)} AI  ${mark(fin)} 최종  [${c.lang}] ${c.text}`);
  if (!out.raw) console.log(`    → AI 답 없음 (${out.err || `서버 응답 ${lastStatus ?? "없음"}`}). 최종은 단어 찾기로만 읽은 값`);
  for (const [g, who] of [[ai, "AI"], [fin, "최종"]]) if (g) for (const x of g) if (!x.ok) console.log(`    ${who}: ${x.f} ${x.detail}`);
}

// ---------- 요약 ----------
const pct = ([a, b]) => (b ? `${a}/${b} (${Math.round((a / b) * 100)}%)` : "—");
const sum = (key) => Object.values(field).reduce((s, f) => [s[0] + f[key][0], s[1] + f[key][1]], [0, 0]);
const casePass = (key) => results.filter((r) => r[key] && r[key].every((x) => x.ok)).length;
const aiAnswered = results.filter((r) => r.raw).length;

console.log(`\n항목별            AI 답              최종`);
for (const [k, f] of Object.entries(field)) console.log(`  ${k.padEnd(14)}  ${pct(f.ai).padEnd(17)}  ${pct(f.fin)}`);
console.log(`  ${"합계".padEnd(14)}  ${pct(sum("ai")).padEnd(17)}  ${pct(sum("fin"))}`);
console.log(`\n문장 전부 맞음: AI 답 ${casePass("aiChecks")}/${aiAnswered}, 최종 ${casePass("finChecks")}/${results.length}`);
if (aiAnswered < results.length) console.log(`AI가 답하지 않은 문장 ${results.length - aiAnswered}개 (한도 초과·서버 오류)`);
if (stopped) console.log(`\n⚠ ${stopped}`);

if (save) {
  const dir = new URL("./ai-eval-results/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const name = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
  writeFileSync(new URL(name, dir), JSON.stringify({ at: d.toISOString(), field, results }, null, 2));
  console.log(`\n저장: tests/ai-eval-results/${name}`);
}
process.exit(aiAnswered ? 0 : 1);

// 한 문장 채점 → [{f: 항목, ok, detail}]
function grade(c, g) {
  const out = [], add = (f, ok, detail) => out.push({ f, ok, detail });
  const show = (v) => (Array.isArray(v) ? `[${v.join(",")}]` : String(v));
  if ("comp" in c) {
    const want = Array.isArray(c.comp) ? c.comp : [c.comp];
    add("누구랑", want.includes(g.comp), `기대 ${want.map(show).join("·")}, 실제 ${show(g.comp)}`);
  }
  for (const k of c.int?.has || []) add("관심사", g.interests.includes(k), `${k}가 없음: ${show(g.interests)}`);
  for (const k of c.int?.not || []) add("관심사(아님)", !g.interests.includes(k), `${k}가 들어감: ${show(g.interests)}`);
  for (const k of c.moods?.has || []) add("먹을 것", g.moods.includes(k), `${k}가 없음: ${show(g.moods)}`);
  if (c.moods?.any) add("먹을 것", c.moods.any.some((k) => g.moods.includes(k)), `${c.moods.any.join("·")} 중 하나도 없음: ${show(g.moods)}`);
  for (const k of c.moods?.not || []) add("먹을 것(아님)", !g.moods.includes(k), `${k}가 들어감: ${show(g.moods)}`);
  if (c.pick) add("고른 가게", (g.pickTags[0] || []).includes(c.pick), `첫 가게에 ${c.pick} 태그가 없음: ${g.picks[0] ?? "(안 고름)"} ${show(g.pickTags[0] || [])}`);
  if (c.pickIn) add("고른 가게", g.pickTags.some((t) => t.includes(c.pickIn)), `고른 가게 중 ${c.pickIn} 태그인 곳이 없음: ${show(g.picks)}`);
  if (c.noPicks) add("고른 가게(없음)", !g.picks.length, `음식 얘기가 없는데 가게를 고름: ${show(g.picks)}`);
  return out;
}
