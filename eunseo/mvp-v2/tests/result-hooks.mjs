// 결과 화면 등록 목록(onResult) 회귀 테스트: node tests/result-hooks.mjs
// 화면 없이 확인함. 근거: eunseo/spec/result-screen.md 3·4·5절
import { readFileSync, readdirSync } from "node:fs";
import { loadApp } from "./env.mjs";

// 3절 순서표 (after: A1~A16, before: B1~B4). 파일을 옮길 때 이 id와 숫자로 등록함
const AFTER = [
  ["review", 10], ["reroll", 20], ["stop-swap", 30], ["hours-chip", 40], ["stats", 50], ["banner", 60],
  ["tl-hours", 70], ["map-sticky", 80], ["team-chat", 90], ["return-alert", 100], ["stamp", 110],
  ["mysel-fold", 120], ["weather", 130], ["weather-fold", 140], ["deadline-hide", 150], ["resume", 160],
];
const BEFORE = [["weather", 10], ["hours-chip", 20], ["stop-swap", 30], ["reroll", 40]];

let pass = 0, fail = 0;
const ok = (name, cond, info = "") => { if (cond) pass++; else { fail++; console.log("✗", name, info); } };

// 1. 앱이 오류 없이 불러와지고 등록 목록 함수가 있음
const { run, errors } = loadApp();
ok("앱 불러오기 오류 없음", errors.length === 0, errors.join("; "));
ok("onResult·runResult·drawResult 있음", run(`[typeof onResult,typeof runResult,typeof drawResult].join()`) === "function,function,function");

// 2. 지금 등록된 블록이 순서표와 맞음 (옮긴 만큼만 들어 있음)
const reg = JSON.parse(run(`JSON.stringify(RESULT_HOOKS.map(h=>({id:h.id,o:h.order,b:h.before?(typeof h.beforeOrder==="number"?h.beforeOrder:h.order):null})))`));
const AF = new Map(AFTER), BF = new Map(BEFORE);
for (const h of reg) {
  ok(`${h.id}: 순서표에 있는 id`, AF.has(h.id), h.id);
  ok(`${h.id}: order ${AF.get(h.id)}`, AF.get(h.id) === h.o, `지금 ${h.o}`);
  if (h.b !== null) ok(`${h.id}: beforeOrder ${BF.get(h.id)}`, BF.get(h.id) === h.b, `지금 ${h.b}`);
}

// 3. 감싸기 수 = 16 - 옮긴 감싸기 (15b는 2겹, 등록은 weather-fold·deadline-hide 2개)
const wraps = readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js"))
  .reduce((n, f) => n + (readFileSync(new URL("../js/" + f, import.meta.url), "utf8").match(/renderResult\s*=\s*function/g) || []).length, 0);
ok(`감싸기 ${16 - reg.length}겹 남음`, wraps === 16 - reg.length, `지금 ${wraps}겹, 등록 ${reg.length}개`);

// 4. 실행 순서: 등록한 차례가 섞여 있어도 before(beforeOrder) → draw → after(order)
const seq = run(`(()=>{
  const log=[],keep=RESULT_HOOKS.splice(0),draw=drawResult;
  drawResult=()=>log.push("draw");
  onResult({id:"t-c",order:30,beforeOrder:10,before:()=>log.push("bc"),after:()=>log.push("ac")});
  onResult({id:"t-a",order:10,beforeOrder:30,before:()=>log.push("ba"),after:()=>log.push("aa")});
  onResult({id:"t-b",order:20,after:()=>log.push("ab")});
  try{runResult(null,null)}finally{drawResult=draw;RESULT_HOOKS.splice(0,RESULT_HOOKS.length,...keep)}
  return log.join(" ");
})()`);
ok("실행 순서 bc ba draw aa ab ac", seq === "bc ba draw aa ab ac", seq);

// 5. 한 블록이 오류를 내도 나머지는 실행됨
const err = run(`(()=>{
  const log=[],keep=RESULT_HOOKS.splice(0),draw=drawResult,ce=console.error;
  drawResult=()=>log.push("draw");console.error=()=>log.push("err");
  onResult({id:"t-x",order:10,after:()=>{throw new Error("x")}});
  onResult({id:"t-y",order:20,after:()=>log.push("y")});
  try{runResult(null,null)}finally{drawResult=draw;console.error=ce;RESULT_HOOKS.splice(0,RESULT_HOOKS.length,...keep)}
  return log.join(" ");
})()`);
ok("오류 난 블록 다음도 실행", err === "draw err y", err);

// 6. id 겹침·order 빠짐은 등록 거부
ok("id 겹치면 거부", run(`(()=>{const keep=RESULT_HOOKS.splice(0);try{onResult({id:"d",order:1});onResult({id:"d",order:2});return "통과"}catch(e){return "거부"}finally{RESULT_HOOKS.splice(0,RESULT_HOOKS.length,...keep)}})()`) === "거부");
ok("order 없으면 거부", run(`(()=>{try{onResult({id:"n"});return "통과"}catch(e){return "거부"}})()`) === "거부");

console.log(`${pass}/${pass + fail} 통과 (등록 ${reg.length}개, 감싸기 ${wraps}겹)`);
if (fail) process.exit(1);
