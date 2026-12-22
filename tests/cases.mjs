// 회귀 테스트 목록: 예전에 제보돼서 고친 것들이 다시 망가지지 않았는지 확인
// - text: 손님이 "AI에게 말로 물어보기"에 쓴 글. 테스트에서는 AI 서버를 부르지 않으므로 AI가 실패했을 때의 길(단어 찾기)로 읽힘
// - check(r): r.a(읽은 답), r.stops(코스), r.plan(엔진 결과), r.run(코드 실행)을 보고 틀리면 문자열(이유)을 돌려줌. 맞으면 아무것도 안 돌려줌
// - 새 제보를 고쳤으면 여기에 한 줄 더 넣기 (출처: 커밋 번호나 날짜)
// - known: 아직 안 고친 알려진 버그. 틀려도 ⚠로만 보여 주고 전체 결과는 실패로 치지 않음. 고치면 known 줄을 지우기
//
// 모든 경우에 자동으로 확인하는 것 (run.mjs): 승선 마감 전에 터미널로 돌아오는지, 문 열기 전에 도착하는 곳이 없는지

import { readFileSync, readdirSync } from "node:fs";

const names = (r) => r.stops.map((s) => s.name);
const has = (r, re) => r.stops.some((s) => re.test(s.name));
const idx = (r, re) => r.stops.findIndex((s) => re.test(s.name));

// AI 기항지 팀 테스트 준비: 흰여울 → 이송도 → 남항시장 → 깡깡이 일정. say(말, 지금 있는 곳) = 팀 회의 결과
const TEAM_SET = `WANT_LIST=true;setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};
  const IDS=["huinnyeoul","isongdo","namhang","kkangkkangi"];state.route=IDS.slice();lastR=plan();
  const say=(txt,here)=>{const tm=teamState();tm.here=here;teamAnswer(tm,teamRead(txt),false);return tm.log.at(-1)};`;

// 오래된 아이폰(iOS 16.3 이하)은 정규식의 뒤보기 문법을 못 읽어 파일 전체가 멈춤 → js 파일에 쓰인 곳 찾기 (// 설명 줄은 뺌)
const LOOKBEHIND = readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js")).flatMap((f) =>
  readFileSync(new URL("../js/" + f, import.meta.url), "utf8").split(/\r?\n/).flatMap((l, n) => (!/^\s*\/\//.test(l) && /\(\?<[!=]/.test(l) ? [f + ":" + (n + 1)] : [])));

// css 파일 괄호 짝 검사: 규칙 밖에 줄이 남아 '}'가 하나 더 있으면 그 뒤 규칙이 통째로 무시됨 → 짝이 안 맞는 파일:줄 찾기 (주석·따옴표 안은 뺌)
const CSS_BRACE = readdirSync(new URL("../css/", import.meta.url)).filter((f) => f.endsWith(".css")).flatMap((f) => {
  const t = readFileSync(new URL("../css/" + f, import.meta.url), "utf8");
  let d = 0, q = "", line = 1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "\n") line++;
    if (q) { if (c === q && t[i - 1] !== "\\") q = ""; continue; }
    if (c === "/" && t[i + 1] === "*") { const e = t.indexOf("*/", i + 2); line += (t.slice(i, e).match(/\n/g) || []).length; i = e < 0 ? t.length : e + 1; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === "{") d++;
    else if (c === "}" && --d < 0) return [f + ":" + line];
  }
  return d ? [f + ":끝"] : [];
});

// 크리스마스 "Merry Christmas"는 첫 화면 배 그림(.hero-art) 안에만: 첫 화면 아래에 떠 있으면 'AI 동선 추천받기' 버튼과 겹침
const XMAS_CSS = readFileSync(new URL("../css/xmas.css", import.meta.url), "utf8");
const XMAS_JS = readFileSync(new URL("../js/xmas.js", import.meta.url), "utf8");
const XMAS_HERO = [/\.hero::after\s*\{[^}]*content:\s*"Merry/.test(XMAS_CSS), /const XMAS_ART=`[\s\S]*?Merry Christmas[\s\S]*?`/.test(XMAS_JS), /insertAdjacentHTML\("beforeend",`<g class="xm-art">/.test(XMAS_JS)];

// 크리스마스 배 그림 바다(#7fb6f2)는 파란 계열이어야 함: 언덕용 회색 규칙이 바다까지 칠하던 문제
const XMAS_SEA = (() => { const m = readFileSync(new URL("../css/xmas.css", import.meta.url), "utf8").match(/\.hero-art \[fill="#7fb6f2"\]\{fill:#([0-9a-f]{6})\}/i); if (!m) return "규칙 없음";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); return b - r >= 40 ? "파랑" : "#" + m[1] + " (회색/파랑 아님)"; })();

export const CASES = [
  {
    name: "오래된 아이폰이 못 읽는 정규식 문법(뒤보기)을 쓰지 않음",
    src: "2026-12-08 fix-report 스킬로 발견, 사용자 요청 (js/16c-custom-mood.js KW_NOT_BEFORE)",
    code: JSON.stringify(LOOKBEHIND.join(", ")),
    expect: "",
  },
  {
    name: "커피 한잔은 술이 아님, fish cake는 디저트가 아님, 쫄우동은 일식이 아님 (뒤보기 문법 없이)",
    src: "2026-12-08 (js/16c-custom-mood.js KW_NOT_BEFORE)",
    code: `JSON.stringify([["커피 한잔","drink"],["차 한 잔","drink"],["술 한잔","drink"],["바다 보며 한잔","drink"],["fish cake","dessert"],["I want cake","dessert"],["쫄우동","japanese"],["우동","japanese"]].map(([x,k])=>+moodScan(x).pos.includes(k)))`,
    expect: "[0,0,1,1,0,1,0,1]",
  },
  {
    name: "영어 girlfriend·boyfriend → 커플, friend·girlfriends(여자 친구들) → 친구",
    src: "2026-12-08 fix-report 스킬로 발견, 사용자 요청 (js/07-ai.js EN_WORD)",
    code: `JSON.stringify(["with my girlfriend","With my boyfriend, we love seafood","my girlfriend's birthday","with a friend","with my friends","with my girlfriends","friendly people"].map(x=>parseLocal(x).a.comp).concat(compWho("my girlfriend uses a wheelchair")))`,
    expect: `["couple","couple","couple","friends","friends","friends",null,"couple"]`,
  },
  // ---------- 글 읽기 (누구랑·관심사·콕 집은 곳) ----------
  {
    name: "'가족여행, 해산물, 카페, 관광' → 음식·카페·문화. AI가 음식만 답해도 글에 쓴 카페·관광을 더함. '관광지 추천'은 종류를 말하지 않은 부탁 그대로",
    src: "2026-12-21 사용자 제보 '해산물 카페 관광 선택 했는데 선호도에 음식만 들어간 것' (js/07-ai.js KW.interests.culture·askAI)",
    code: `(async()=>{const go=async(x,ai)=>{fetch=async()=>{if(!ai)throw 0;return {ok:true,json:async()=>({nat:null,comp:null,ship:null,note:"",moods:[],picks:[],interests:ai})}};
        state.aiText=x;await askAI();return state.a.interests.slice().sort().join()};
      return JSON.stringify([await go("가족여행, 해산물, 카페, 관광"),await go("가족여행, 해산물, 카페, 관광",["food"]),await go("관광하고 싶어요"),
        await go("관광지 추천해줘"),await go("관광지 추천해줘",["culture"]),await go("영도 관광 명소 알려줘")])})()`,
    expect: `["cafe,culture,food","cafe,culture,food","culture","","",""]`,
  },
  {
    name: "해산물만 말하면 풍경은 고르지 않음",
    src: "js/07-ai.js VIEW_NOT (2026-12-04)",
    text: "해산물 좋아해요",
    check: (r) => {
      if (!r.a.interests.includes("food")) return `관심사에 음식이 없음: ${r.a.interests}`;
      if (r.a.interests.includes("view")) return `풍경이 같이 골라짐: ${r.a.interests}`;
    },
  },
  {
    name: "'점심은 배에서 먹었어요' → 음식 관심사로 읽지 않음",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js stripAte)",
    text: "점심은 배에서 먹었어요. 산책하고 싶어요",
    check: (r) => { if (r.a.interests.includes("food")) return `관심사: ${r.a.interests}`; },
  },
  {
    name: "이미 먹었다·안 먹어도 된다는 말은 4개 언어 모두 음식 관심사가 아님, 다른 관심사는 그대로",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js stripAte)",
    code: `JSON.stringify(["점심은 먹었어요","밥 먹고 왔어요","배불러요. 밥은 안 먹어도 돼요","점심으로 해산물 먹었어요","I've already eaten","We already had seafood for lunch",
      "昼食は食べました","昼食は済ませました","午饭吃过了","我们吃了午饭"].filter(x=>parseLocal(x).a.interests.includes("food"))
      .concat(parseLocal("점심 먹었으니 카페 가고 싶어요").a.interests,parseLocal("바다 보고 싶고 점심은 먹었어요").a.interests))`,
    expect: `["cafe","view"]`,
  },
  {
    name: "먹었다는 말이 있어도 먹고 싶다는 말이 있거나 아직 못 먹었으면 음식 관심사",
    src: "2026-12-08 (js/07-ai.js stripAte)",
    code: `JSON.stringify(["점심 먹고 싶어요","점심은 먹었고 저녁은 해산물 먹고 싶어요","해산물 먹고 싶어요 점심은 먹었어요","해산물 먹었으면 좋겠어요","아직 점심 못 먹었어요","아침을 안 먹었어요",
      "예전에 먹었던 국밥 또 먹고 싶어요","회 먹고 바다 보고 싶어요","I haven't eaten yet","I already ate lunch but want seafood for dinner","海鮮が食べたいです","昼食は食べました。夜は海鮮が食べたいです",
      "还没吃午饭","没吃过韩国菜","午饭吃过了，晚上想吃海鲜"].filter(x=>!parseLocal(x).a.interests.includes("food")))`,
    expect: "[]",
  },
  {
    name: "'점심으로 국밥 먹었어요' → 국밥을 먹고 싶은 것으로 읽지 않음",
    src: "2026-12-08 fix-report 스킬로 발견 (js/16c-custom-mood.js moodsAte)",
    text: "점심으로 국밥 먹었어요. 바다 보고 싶어요",
    check: (r) => {
      const m = r.run("state.aiMood.moods.join()");
      if (r.a.interests.join() !== "view" || m !== "view") return `관심사 ${r.a.interests}, 먹고 싶은 것 ${m}`;
    },
  },
  {
    name: "이미 먹은 메뉴는 AI가 먹고 싶은 것이라고 해도 빼고, 따로 먹고 싶다고 한 메뉴는 남김",
    src: "2026-12-08 (js/16c-custom-mood.js moodsAte·moodMergeAI)",
    code: `(()=>{const m=(x,ai)=>{state.aiBusy=false;state.aiText=x;askAI();const k=moodMergeAI(x,ai,[]);return k.join()+":"+state.aiMood.moods.join()};
      return JSON.stringify([m("점심으로 국밥 먹었어요",["soup","korean"]),m("We already had pizza for lunch",["italian"]),m("점심은 국밥 먹었고 저녁은 파스타 먹고 싶어요",["soup","italian"]),m("국밥 먹었는데 또 국밥 먹고 싶어요",["soup"]).includes("soup")])})()`,
    expect: `[":",":","food:italian",true]`,
  },
  {
    name: "영어 great·weather 속의 'eat'은 음식이 아님, 진짜 eat·meat는 음식",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js KW.interests.food)",
    code: `JSON.stringify([["What a great view","The weather is nice","I love theater","Great!"],["I want to eat","Eat and walk","Sea view, eat later","good eating places","I love meat","Great seafood please"]]
      .map(l=>l.map(x=>+parseLocal(x).a.interests.includes("food")).join("")))`,
    expect: `["0000","111111"]`,
  },
  {
    name: "'a great cafe and then eat' → 카페 마디와 식당 마디를 나눠 읽음",
    src: "2026-12-08 (js/09c-order-words.js orderSegs)",
    code: `(()=>{state.aiText="a great cafe and then eat";state.aiMood={text:state.aiText,moods:[],neg:[]};return JSON.stringify(orderSegs().map(g=>[g.cafe,g.food]))})()`,
    expect: "[[true,false],[false,true]]",
  },
  {
    name: "영어 'a person alone' → 아이 동반이 아니라 혼자",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js EN_WORD)",
    text: "I am a person alone",
    check: (r) => { if (r.a.comp !== "solo") return `동행이 ${r.a.comp}`; },
  },
  {
    name: "영어 낱말 속 글자(person·season·start·friendly)를 son·sea·art·friend로 읽지 않음",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js EN_WORD)",
    code: `JSON.stringify(["We are four people this season","Where should I start?","Friendly people","For some reason","Is there a party or a seat?","Let me search"]
      .map(x=>parseLocal(x).a).filter(a=>a.comp||a.interests.length).map(a=>[a.comp,a.interests]))`,
    expect: "[]",
  },
  {
    name: "진짜 son·sea·art·friend는 그대로 읽음",
    src: "2026-12-08 (js/07-ai.js EN_WORD)",
    code: `JSON.stringify([["with my son","family"],["My sons are here","family"],["with my grandson","family"],["with a friend","friends"],["with friends","friends"]].filter(([x,k])=>parseLocal(x).a.comp!==k)
      .concat([["I want to see the sea","view"],["seaside walk","view"],["sea, please","view"],["I love art","culture"],["arts and crafts","culture"],["local artists","culture"],["street-art","culture"]].filter(([x,k])=>!parseLocal(x).a.interests.includes(k))))`,
    expect: "[]",
  },
  {
    name: "아빠랑 → 가족",
    src: "js/07-ai.js KW.comp.fam (2026-12-04)",
    text: "아빠랑 왔어요",
    check: (r) => { if (r.a.comp !== "fam") return `동행이 ${r.a.comp}`; },
  },
  {
    name: "부모님 + 못 걸어요 → 노약자 배려",
    src: "worker 예시 문답과 같은 글",
    text: "부모님이랑 왔어요. 해산물 좋아하고 많이 못 걸어요.",
    check: (r) => { if (!r.a.care) return `배려가 꺼져 있음 (동행 ${r.a.comp})`; },
  },
  {
    name: "'계단은 힘들어요' → 배려를 켜고 계단 많은 곳을 뺌",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js STAIR_HARD)",
    text: "엄마 모시고 왔어요. 계단은 힘들어요",
    check: (r) => {
      if (r.a.comp !== "fam" || !r.a.care) return `동행 ${r.a.comp}, 배려 ${r.a.care}`;
      const s = r.stops.find((x) => x.stairs);
      if (s) return `계단 많은 곳이 들어감: ${s.name}`;
    },
  },
  {
    name: "계단이 힘들다는 말을 4개 언어로 읽음",
    src: "2026-12-08 fix-report 스킬로 발견 (js/07-ai.js STAIR_HARD)",
    code: `JSON.stringify(["계단은 힘들어요","계단 못 올라가요","계단 없는 곳으로 가고 싶어요","계단 많은 곳은 빼주세요","계단 오르내리기가 어려워요",
      "We love seafood but no stairs please","I can't climb stairs","Stairs are hard for me","階段がつらいです","階段は上れません","階段のない所がいいです","爬楼梯很累","不想爬楼梯","没有台阶的地方"]
      .filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "계단을 말해도 힘들다는 뜻이 아니면 배려를 켜지 않음",
    src: "2026-12-08 (js/07-ai.js STAIR_HARD)",
    code: `JSON.stringify(["계단 사진 찍고 싶어요","계단 괜찮아요","계단 상관없어요","계단은 문제없어요","계단 힘들지 않아요","계단 안 힘들어요",
      "I like the stairs","No problem with stairs","Stairs are not a problem","Stairs are not hard","階段は大丈夫です","階段は問題ないです","階段は辛くないです","楼梯没问题","爬楼梯不累","不怕爬楼梯"]
      .filter(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "'걷기힘들어요'(붙여 씀) → 배려를 켜고 흰여울·헤일르 등 계단 많은 곳을 뺌",
    src: "2026-12-08 제보: 걷기 힘들다고 했는데 흰여울·헤일르 추천 (js/07-ai.js WALK_HARD)",
    text: "친구랑 왔어요 걷기힘들어요 사진 찍고 카페 가고 싶어요",
    check: (r) => {
      if (!r.a.care) return `배려가 꺼져 있음 (동행 ${r.a.comp})`;
      const s = r.stops.find((x) => x.stairs);
      if (s) return `계단 많은 곳이 들어감: ${s.name}`;
    },
  },
  {
    name: "걷기·다리가 힘들다는 말을 띄어쓰기·조사와 상관없이 4개 언어로 읽음",
    src: "2026-12-08 제보 (js/07-ai.js WALK_HARD)",
    code: `JSON.stringify(["걷기힘들어요","걷기가 힘들어요","걸어다니기 힘들어요","많이 걷는 게 어려워요","오래 걷기 싫어요","다리가 아파요","무릎 아파요","발이 너무 아파요",
      "It's hard to walk","I can't walk far","walking is difficult for me","歩くのがつらいです","足が痛いです","走路很累","不能走太远"]
      .filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "걷기가 괜찮다는 말이나 영도 다리 이야기는 배려를 켜지 않음",
    src: "2026-12-08 제보 (js/07-ai.js CARE_NOT)",
    code: `JSON.stringify(["걷기 힘들지 않아요","걷는 건 괜찮아요","걷기 안 힘들어요","많이 걸어도 괜찮아요","잘 걸어요","영도 다리가 예뻐요","다리 건너서 가고 싶어요",
      "Walking is not a problem","歩くのは大丈夫です","走路没问题"]
      .filter(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  // 2026-12-08 영어 예시 10개 점검 (지팡이·나이·무릎·임신·유모차·친구·관심 없는 관심사·채식)
  {
    name: "영어: 지팡이·70세·무릎·임신·유모차 → 배려",
    src: "2026-12-08 영어 예시 점검 (js/07-ai.js KW.comp.care·WALK_HARD·OLD_AGE)",
    code: `JSON.stringify(["My mom uses a cane, we want seafood","Traveling with my 70-year-old father, he gets tired easily","We want to see Taejongdae but my knees are bad",
      "My wife is pregnant so nothing strenuous","I have a stroller with a toddler","my grandmother is in her 80s","I tire easily","sore knees","70대 아빠랑 왔어요"]
      .filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "영어: 배려가 아닌 말 (허리케인·무릎 괜찮음·아빠랑 해산물)",
    src: "2026-12-08 영어 예시 점검",
    code: `JSON.stringify(["Is the hurricane season over?","My knees are fine, we walk a lot","My father and I love seafood","I'm 30 years old","We'll be back by 3pm"]
      .filter(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "영어: buddies → 친구, toddler → 아이 동반",
    src: "2026-12-08 영어 예시 점검 (js/07-ai.js KW.comp)",
    code: `JSON.stringify([parseLocal("Me and my buddies want to drink soju and eat raw fish").a.comp,hasKids(parseLocal("We're with our toddler").a.comp),hasKids(parseLocal("traveling with a baby").a.comp)])`,
    expect: `["friends",true,true]`,
  },
  {
    name: "유모차+아이 → 아이 동반·배려, 계단 많은 곳 빼기",
    src: "2026-12-08 영어 예시 점검",
    text: "I have a stroller with a toddler",
    check: (r) => {
      if (r.a.comp !== "family" || !r.a.care) return `동행 ${r.a.comp}, 배려 ${r.a.care}`;
      const s = r.stops.find((x) => x.stairs);
      if (s) return `계단 많은 곳이 들어감: ${s.name}`;
    },
  },
  {
    name: "Anything but museums → 박물관 빼고, hiking → 풍경",
    src: "2026-12-08 영어 예시 점검 (js/07-ai.js INT_NEG_BEFORE, js/16c-custom-mood.js noInt)",
    text: "Anything but museums please, we love hiking",
    check: (r) => {
      if (r.a.interests.includes("culture")) return `문화 관심사가 골라짐: ${r.a.interests}`;
      if (!r.a.interests.includes("view")) return `풍경이 안 골라짐: ${r.a.interests}`;
      const s = r.stops.find((x) => x.id === "museum" || x.id === "arte");
      if (s) return `박물관·미술관이 들어감: ${s.name}`;
    },
  },
  {
    name: "don't care about shopping or art → art도 빼고, lighthouse → 풍경",
    src: "2026-12-08 영어 예시 점검 (js/07-ai.js stripNegInterest 'or' 이어짐)",
    text: "I don't care about shopping or art, just the lighthouse",
    check: (r) => {
      if (r.a.interests.includes("culture") || r.a.interests.includes("beauty")) return `빼 달라는 관심사가 골라짐: ${r.a.interests}`;
      if (!r.a.interests.includes("view")) return `풍경이 안 골라짐: ${r.a.interests}`;
      const s = r.stops.find((x) => x.id === "museum" || x.id === "arte");
      if (s) return `박물관·미술관이 들어감: ${s.name}`;
    },
  },
  {
    name: "not into coffee → 코스에 카페를 넣지 않음",
    src: "2026-12-08 영어 예시 점검 (js/16c-custom-mood.js noInt)",
    text: "We're a couple, not into coffee at all, just want ocean views",
    check: (r) => {
      const s = r.stops.filter((x) => x.cafe);
      if (s.length) return `카페가 들어감: ${s.map((x) => x.name)}`;
    },
  },
  {
    name: "vegetarian → 어촌체험(해산물)도 빼기",
    src: "2026-12-08 영어 예시 점검 (js/16c-custom-mood.js MOOD_TAG.dongsam)",
    text: "I'm vegetarian, show me cafes",
    check: (r) => {
      const s = r.stops.find((x) => ["dongsam", "samjin", "haenyeo", "namhang", "gamji"].includes(x.id));
      if (s) return `해산물 장소가 들어감: ${s.name}`;
    },
  },
  // 2026-12-08 영어 예시 두 번째 10개 (다녀온 곳·알레르기·활동적인 어르신·시간·빼기·나이·다 큰 자녀·술·노을·휠체어)
  {
    name: "already did Taejongdae → 태종대 빼기",
    src: "2026-12-08 영어 예시 2차 (js/16c-custom-mood.js VISIT_RE)",
    text: "We already did Taejongdae yesterday, show us something else",
    check: (r) => {
      if (r.a.want.includes("taejongdae")) return "태종대를 콕 집은 곳으로 읽음";
      const s = r.stops.find((x) => x.id === "taejongdae");
      if (s) return `다녀온 곳이 들어감: ${s.name}`;
    },
  },
  {
    name: "allergic to shellfish → 조개·해산물 체험 빼기",
    src: "2026-12-08 영어 예시 2차 (js/16c-custom-mood.js MOOD_KW.sea)",
    text: "My husband is allergic to shellfish",
    check: (r) => {
      const s = r.stops.find((x) => ["dongsam", "gamji"].includes(x.id));
      if (s) return `조개 장소가 들어감: ${s.name}`;
    },
  },
  {
    name: "활동적인 어르신(seniors but very active) → 배려 안 함",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js CARE_ACTIVE)",
    code: `JSON.stringify(["We're seniors but very active and love hiking","My parents are in their 70s but walk a lot","할머니가 정정하셔서 잘 걸으세요","My parents are 78 and 80 but they hike every week"]
      .filter(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "활동적이어도 휠체어·걷기 힘듦은 배려",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js CARE_ACTIVE)",
    code: `JSON.stringify(["My grandma is very active but uses a wheelchair","Seniors, active, but my knees are bad"]
      .filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "2 and a half hours → 150분",
    src: "2026-12-08 영어 예시 2차 (js/07b-ai-hours.js)",
    code: `JSON.stringify(["We have about 2 and a half hours","two and a half hours","2.5 hours"].map(parseHours))`,
    expect: "[150,150,150]",
  },
  {
    name: "Skip the cafes and the market → 시장을 콕 집지 않고 빼기",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js INT_OR_R·negWantIds)",
    text: "Skip the cafes and the market",
    check: (r) => {
      if (r.a.want.length) return `콕 집은 곳: ${r.a.want}`;
      const s = r.stops.find((x) => ["namhang", "bongnae"].includes(x.id) || x.cafe);
      if (s) return `빼 달라는 곳이 들어감: ${s.name}`;
    },
  },
  {
    name: "Skip the market이어도 식당은 넣을 수 있음 (음식 전체를 빼지 않음)",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js negInterests)",
    code: `JSON.stringify(negInterests("Skip the cafes and the market"))`,
    expect: `["cafe"]`,
  },
  {
    name: "숫자로만 쓴 나이(both 72) → 배려",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js OLD_AGE)",
    code: `JSON.stringify(["Me and my wife, both 72","I'm 75 and my husband is 78","We are over 70"].filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "숫자 나이 오해 안 함 (72 hours, 75 minutes, 70 dollars)",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js OLD_AGE)",
    code: `JSON.stringify(["The cruise is 72 hours long","We have 75 minutes","budget is 70 dollars","we're 4 people, both 30"].filter(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "다 큰 자녀(kids are adults) → 아이 동반 아님",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js stripNegComp)",
    code: `JSON.stringify(["My kids are adults now, it's just us two","with our grown-up kids","our children are all grown","My daughter is 25, she likes cafes"].filter(x=>hasKids(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "We don't drink alcohol → 술집 빼기",
    src: "2026-12-08 영어 예시 2차 (js/16c-custom-mood.js noDrink)",
    text: "We don't drink alcohol",
    check: (r) => {
      if (r.a.interests.includes("food")) return `술 말을 음식 관심사로 읽음: ${r.a.interests}`;
      const s = r.stops.find((x) => /스페이스 원지|아델라베일리/.test(x.name));
      if (s) return `술집이 들어감: ${s.name}`;
    },
  },
  {
    name: "sunset → 풍경",
    src: "2026-12-08 영어 예시 2차 (js/07-ai.js KW.interests.view)",
    code: `JSON.stringify(["Can we see the sunset before boarding?","노을 보고 싶어요","夕日が見たい","想看日落"].filter(x=>!parseLocal(x).a.interests.includes("view")))`,
    expect: "[]",
  },
  {
    name: "Wheelchair → 짚라인·어촌체험 빼기",
    src: "2026-12-08 영어 예시 2차 (js/16c-custom-mood.js NO_WHEEL)",
    text: "Wheelchair accessible places only",
    check: (r) => {
      if (!r.a.care) return "배려가 꺼져 있음";
      const s = r.stops.find((x) => ["zipline", "dongsam"].includes(x.id));
      if (s) return `휠체어로 어려운 곳이 들어감: ${s.name}`;
    },
  },
  // 2026-12-08 4개 언어 예시 3차 (아기·회는·苦手·不想去·三个半小时·White Yeoul·건강한 부모님·fishing)
  {
    name: "유모차+아기 → 아이 동반·배려",
    src: "2026-12-08 예시 3차 (js/07-ai.js KW.comp.family 아기)",
    code: `JSON.stringify(["유모차 끌고 아기랑 왔어요","아기랑 왔어요"].map(x=>parseLocal(x).a.comp).concat(parseLocal("아기자기한 카페 좋아요").a.comp))`,
    expect: `["both","family",null]`,
  },
  {
    name: "회는 못 먹어요 → 회를 안 먹는 것으로",
    src: "2026-12-08 예시 3차 (js/16c-custom-mood.js MOOD_KW.raw)",
    code: `JSON.stringify([moodScan("회는 못 먹어요, 고기 좋아해요").neg.includes("raw"),moodScan("기회는 많아요").pos.includes("raw")])`,
    expect: "[true,false]",
  },
  {
    name: "海鮮が苦手 → 해산물을 안 먹는 것으로",
    src: "2026-12-08 예시 3차 (js/16c-custom-mood.js MOOD_NEG_AFTER)",
    text: "海鮮が苦手です。カフェでゆっくりしたい",
    check: (r) => {
      const s = r.stops.find((x) => ["dongsam", "samjin", "haenyeo", "gamji"].includes(x.id) || /복국|횟집|수산|해녀촌/.test(x.name));
      if (s) return `해산물 장소가 들어감: ${s.name}`;
    },
  },
  {
    name: "不想去博物馆 → 박물관 빼기",
    src: "2026-12-08 예시 3차 (js/07-ai.js INT_NEG_BEFORE)",
    text: "我和老婆一起，想吃海鲜，不想去博物馆",
    check: (r) => {
      if (r.a.interests.includes("culture")) return `문화 관심사가 골라짐: ${r.a.interests}`;
      const s = r.stops.find((x) => x.id === "museum" || x.id === "arte");
      if (s) return `박물관이 들어감: ${s.name}`;
    },
  },
  {
    name: "三个半小时·两个半小时 → 210·150분",
    src: "2026-12-08 예시 3차 (js/07b-ai-hours.js)",
    code: `JSON.stringify(["我们只有三个半小时","两个半小时","3個半小時"].map(parseHours))`,
    expect: "[210,150,210]",
  },
  {
    name: "White Yeoul·Huinyeoul → 흰여울",
    src: "2026-12-08 예시 3차 (js/16c-custom-mood.js VISIT_ALIAS)",
    code: `JSON.stringify(["White Yeoul village is a must","Huinyeoul culture village please"].map(x=>parseLocal(x).a.want.includes("huinnyeoul")))`,
    expect: "[true,true]",
  },
  {
    name: "부모님이 건강하시면 배려 없이 가족",
    src: "2026-12-08 예시 3차 (js/07-ai.js CARE_ACTIVE)",
    code: `JSON.stringify(["부모님 모시고 왔는데 두 분 다 건강하세요","My parents are very active"].map(x=>parseLocal(x).a.comp))`,
    expect: `["fam","fam"]`,
  },
  {
    name: "fishing은 해산물이 아님",
    src: "2026-12-08 예시 3차 (js/16c-custom-mood.js MOOD_KW_MORE.sea)",
    code: `JSON.stringify([moodScan("I want to go fishing").pos.includes("sea"),moodScan("fresh fish please").pos.includes("sea")])`,
    expect: "[false,true]",
  },
  // 2026-12-08 영어 예시 4차 (돌아갈 시각·시간 표현·seen enough·실내·동료·식당·긴 걷기·언니 남편·짚라인만 빼기)
  {
    name: "back on the ship by 4pm → 16시 전에 터미널 복귀",
    src: "2026-12-08 영어 예시 4차 (js/07b-ai-hours.js parseBackBy, js/09-engine.js)",
    text: "We must be back on the ship by 4pm",
    check: (r) => {
      const last = r.stops.at(-1);
      if (!last) return "코스가 비어 있음";
      const end = r.run(`plan().sim.end`);
      if (end > 16 * 60) return `복귀 ${Math.floor(end / 60)}:${String(end % 60).padStart(2, "0")}`;
    },
  },
  {
    name: "돌아갈 시각 읽기: 한국어·일본어 (까지·전에 / まで·前)",
    src: "2026-12-15 '오후 3시까지 터미널에 돌아가야 해요'인데 17:16 복귀 (js/07b-ai-hours.js parseBackBy)",
    code: `JSON.stringify(["3시까지 돌아와야 해요. 시장 구경","오후 3시까지 터미널에 돌아가야 해요","15시까지 배로 돌아가야 해요","4시 반까지 배에 타야 해요","16:30까지 복귀해야 해요","네 시 전에 배로 가야 해요","복귀는 3시까지예요","2시까지 시장 보고 4시까지 배로 돌아가요",
      "3時までに船に戻りたい","午後4時半までに港へ帰らないと","15時前に乗船します","１６時までにターミナルに戻ります"].map(parseBackBy))`,
    expect: `[900,900,900,990,990,960,900,960,900,990,900,960]`,
  },
  {
    name: "돌아갈 시각이 아닌 한국어·일본어 시각은 읽지 않음",
    src: "2026-12-15 위 규칙이 넓게 잡지 않게",
    code: `JSON.stringify(["3시간 전에 배에서 내렸어요","출항 2시간 전까지 돌아올게요","3시까지 여는 카페 가고 싶어요","배는 6시에 떠나요","3시까지 안 돌아가도 돼요","3시간 코스로 짜 주세요","3時間前に船を降りました","3時まで営業のカフェ","出港の2時間前までに戻ります"].map(parseBackBy))`,
    expect: `[null,null,null,null,null,null,null,null,null]`,
  },
  {
    name: "'오후 3시까지 돌아가야 해요' → 코스가 3시 전에 끝남",
    src: "2026-12-15 17:16에 복귀하는 코스가 나옴",
    text: "오후 3시까지 터미널에 돌아가야 해요",
    check: (r) => { if (!(r.back <= 900)) return `복귀가 ${r.back}분`; },
  },
  {
    name: "몸이 힘든 일행이 있으면 카페 아게를 넣은 이유(노을 명소)를 4개 언어로 알려 줌, 다른 장소·다른 손님에게는 없음",
    src: "2026-12-15 사용자 요청 '노을 보여주려고 넣은 거라고 해줘' (js/08-questions.js careNote)",
    code: `(()=>{const z=findPlace("cafeage"),m=findPlace("zipline"),o=[];
      for(const l of ["ko","en","ja","zh"]){state.lang=l;state.a={...blankA(),comp:"couple",care:true};o.push(/노을|sunset|夕日|日落/.test(careNote(z)),careNote(m));
        state.a={...blankA(),comp:"couple"};o.push(careNote(z))}
      state.lang="ko";return JSON.stringify(o)})()`,
    expect: `[true,"","",true,"","",true,"","",true,"",""]`,
  },
  {
    name: "돌아갈 시각 읽기 (back by·return by·on board by)",
    src: "2026-12-08 영어 예시 4차 (js/07b-ai-hours.js parseBackBy)",
    code: `JSON.stringify(["We must be back on the ship by 4pm","need to return by 3:30 pm","on board by 5","back to the boat before 14:00","I'll be back by 4 hours"].map(parseBackBy))`,
    expect: "[960,930,1020,840,null]",
  },
  {
    name: "an hour early·half a day·a couple of hours",
    src: "2026-12-08 영어 예시 4차 (js/07b-ai-hours.js)",
    code: `JSON.stringify(["Our ship leaves at 6, we want to be back an hour early","We have half a day","Just a couple of hours","a few hours"].map(parseHours))`,
    expect: "[null,240,120,180]",
  },
  {
    name: "a couple of hours는 커플이 아님",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js EN_WORD.couple)",
    code: `JSON.stringify([parseLocal("Just a couple of hours").a.comp,parseLocal("We're a couple").a.comp])`,
    expect: `[null,"couple"]`,
  },
  {
    name: "seen enough museums → 박물관 빼기",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js INT_NEG_BEFORE)",
    text: "Not the museum, we've seen enough museums on this trip",
    check: (r) => {
      if (r.a.interests.includes("culture")) return `문화 관심사가 골라짐: ${r.a.interests}`;
      const s = r.stops.find((x) => x.id === "museum" || x.id === "arte");
      if (s) return `박물관이 들어감: ${s.name}`;
    },
  },
  {
    name: "indoor → 야외 장소 빼기",
    src: "2026-12-08 영어 예시 4차 (js/16c-custom-mood.js indoor)",
    text: "We prefer indoor activities, it's too cold",
    check: (r) => {
      const s = r.stops.find((x) => r.run(`(ENV[${JSON.stringify(x.id)}]||"out")==="out"`));
      if (s) return `야외 장소가 들어감: ${s.name}`;
    },
  },
  {
    name: "coworkers·colleagues → 친구",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js KW.comp.friends)",
    code: `JSON.stringify(["Group of 6 coworkers, we want beer","with my colleagues"].map(x=>parseLocal(x).a.comp))`,
    expect: `["friends","friends"]`,
  },
  {
    name: "no restaurants → 식당 빼기",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js KW.interests.food restaurant)",
    text: "We're not hungry, no restaurants please",
    check: (r) => {
      const s = r.stops.find((x) => r.run(`(findPlace(${JSON.stringify(x.id)})?.tags||[])[0]==="food"`));
      if (s) return `식당이 들어감: ${s.name}`;
    },
  },
  {
    name: "no long walks → 배려",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js WALK_HARD)",
    code: `JSON.stringify(["Please no long walks","we don't want to walk too much","minimal walking please"].filter(x=>!hasCare(parseLocal(x).a.comp)))`,
    expect: "[]",
  },
  {
    name: "my sister and her husband → 가족 (커플 아님)",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js)",
    code: `JSON.stringify(["Me, my sister and her husband","with my brother and his wife","Me and my husband"].map(x=>parseLocal(x).a.comp))`,
    expect: `["fam","fam","couple"]`,
  },
  {
    name: "skip the zipline → 짚라인만 빼고 다른 체험은 남김",
    src: "2026-12-08 영어 예시 4차 (js/07-ai.js negInterests)",
    code: `JSON.stringify([negInterests("Let's skip the zipline, too scary"),negInterests("no activities please")])`,
    expect: `[[],["activity"]]`,
  },
  // 2026-12-08 영어 예시 5차 (finish by·anything but seafood·bar·history·nature·heights·romantic·my mom·pescatarian·seasick)
  {
    name: "finish by 3 → 15시 전에 복귀",
    src: "2026-12-08 영어 예시 5차 (js/07b-ai-hours.js parseBackBy)",
    code: `JSON.stringify(["We'd like to finish by 3 so we can rest on the ship","done by 2pm","wrap up before 4:30"].map(parseBackBy))`,
    expect: "[900,840,990]",
  },
  {
    name: "anything but seafood → 해산물만 빼고 다른 음식은 괜찮음",
    src: "2026-12-08 영어 예시 5차 (js/16c-custom-mood.js MOOD_NEG_BEFORE, js/07-ai.js EN_WORD.food)",
    code: `JSON.stringify([moodScan("Anything but seafood please").neg.includes("sea"),moodScan("Anything but seafood please").pos.includes("sea"),negInterests("Anything but seafood please"),negInterests("no food please")])`,
    expect: `[true,false,[],["food"]]`,
  },
  {
    name: "good bar? → 술",
    src: "2026-12-08 영어 예시 5차 (js/16c-custom-mood.js MOOD_KW.drink)",
    code: `JSON.stringify([moodScan("Is there a good bar?").pos.includes("drink"),moodScan("a barbecue place").pos.includes("drink")])`,
    expect: "[true,false]",
  },
  {
    name: "history·old buildings → 문화, nature·trails → 경치",
    src: "2026-12-08 영어 예시 5차 (js/07-ai.js KW.interests)",
    code: `JSON.stringify(["We're into history and old buildings","We love nature and quiet trails"].map(x=>parseLocal(x).a.interests))`,
    expect: `[["culture"],["view"]]`,
  },
  {
    name: "afraid of heights → 짚라인 빼기",
    src: "2026-12-08 영어 예시 5차 (js/16c-custom-mood.js NO_HEIGHT)",
    text: "No heights, I'm afraid of heights",
    check: (r) => { if (r.stops.some((x) => x.id === "zipline")) return "짚라인이 들어감"; },
  },
  {
    name: "romantic·anniversary·honeymoon → 커플",
    src: "2026-12-08 영어 예시 5차 (js/07-ai.js KW.comp.couple)",
    code: `JSON.stringify(["Somewhere romantic for an anniversary","We're on our honeymoon"].map(x=>parseLocal(x).a.comp))`,
    expect: `["couple","couple"]`,
  },
  {
    name: "my mom and me → 가족",
    src: "2026-12-08 영어 예시 5차 (js/07-ai.js KW.comp.fam)",
    code: `JSON.stringify(["Just my mom and me","me and my dad","wait a moment"].map(x=>parseLocal(x).a.comp))`,
    expect: `["fam","fam",null]`,
  },
  {
    name: "pescatarian → 해산물",
    src: "2026-12-08 영어 예시 5차 (js/16c-custom-mood.js MOOD_KW.sea)",
    code: `JSON.stringify(moodScan("I'm pescatarian").pos.includes("sea"))`,
    expect: "true",
  },
  {
    name: "seasick은 바다 경치가 아님",
    src: "2026-12-08 영어 예시 5차 (js/07-ai.js EN_WORD.sea)",
    code: `JSON.stringify([parseLocal("I get seasick, nothing on boats").a.interests,parseLocal("sea view please").a.interests])`,
    expect: `[[],["view"]]`,
  },
  // 2026-12-08 영어 예시 6차 (walker·knee surgery·teenagers·bachelor party·stroller·snacks)
  {
    name: "walker·crutches·knee surgery → 배려",
    src: "2026-12-08 영어 예시 6차 (js/07-ai.js WALK_HARD)",
    code: `JSON.stringify(["My partner uses a walker","I just had knee surgery","I'm on crutches","my mom had a hip replacement","I sprained my ankle yesterday","Walker Hill hotel"].map(x=>hasCare(parseLocal(x).a.comp)))`,
    expect: "[true,true,true,true,true,false]",
  },
  {
    name: "teenagers → 아이 동반 (fifteen·canteen은 아님)",
    src: "2026-12-08 영어 예시 6차 (js/07-ai.js EN_WORD.teen)",
    code: `JSON.stringify(["Two teenagers who get bored easily","with our teens","back by fifteen hundred"].map(x=>parseLocal(x).a.comp))`,
    expect: `["family","family",null]`,
  },
  {
    name: "bachelor party·girls trip → 친구",
    src: "2026-12-08 영어 예시 6차 (js/07-ai.js KW.comp.friends)",
    code: `JSON.stringify(["Bachelor party, we want to drink","Girls trip, we want cute cafes","hen party","guys' trip"].map(x=>parseLocal(x).a.comp))`,
    expect: `["friends","friends","friends","friends"]`,
  },
  {
    name: "stroller는 산책(경치)이 아님",
    src: "2026-12-08 영어 예시 6차 (js/07-ai.js EN_WORD.stroll)",
    code: `JSON.stringify([parseLocal("We have twins in a double stroller").a.interests,parseLocal("a stroll by the sea").a.interests])`,
    expect: `[[],["view"]]`,
  },
  {
    name: "local snacks → 음식",
    src: "2026-12-08 영어 예시 6차 (js/07-ai.js KW.interests.food)",
    code: `JSON.stringify(parseLocal("Somewhere to shop for local snacks").a.interests)`,
    expect: `["food"]`,
  },
  // 2026-12-08 영어 예시 7차 (장소 수·끼니·물가·모험·but I do)
  {
    name: "장소 수 읽기 (only 2 places·max 3 stops)",
    src: "2026-12-08 영어 예시 7차 (js/07b-ai-hours.js parseStopMax)",
    code: `JSON.stringify(["We only have time for 2 places","Max 3 stops please","just two spots","no more than 4 places","2 hours","3 people","top 5 places in Yeongdo"].map(parseStopMax))`,
    expect: "[2,3,2,4,null,null,null]",
  },
  {
    name: "Max 3 stops → 코스 3곳 이하",
    src: "2026-12-08 영어 예시 7차 (js/09-engine.js)",
    text: "Max 3 stops please",
    check: (r) => { if (!r.stops.length || r.stops.length > 3) return `${r.stops.length}곳`; },
  },
  {
    name: "breakfast·starving → 음식, 배에서 먹을 거면 음식 아님",
    src: "2026-12-08 영어 예시 7차 (js/07-ai.js KW.interests.food, stripAte)",
    code: `JSON.stringify(["Breakfast first please, we're starving","We don't need lunch, we'll eat on the ship","We're not hungry","lunch somewhere nice"].map(x=>parseLocal(x).a.interests.includes("food")))`,
    expect: "[true,false,false,true]",
  },
  {
    name: "by the water·beach → 경치",
    src: "2026-12-08 영어 예시 7차 (js/07-ai.js KW.interests.view)",
    code: `JSON.stringify(["We just want to relax by the water","a nice beach","waterfront walk"].map(x=>parseLocal(x).a.interests))`,
    expect: `[["view"],["view"],["view"]]`,
  },
  {
    name: "adventurous·exciting → 체험",
    src: "2026-12-08 영어 예시 7차 (js/07-ai.js KW.interests.activity)",
    code: `JSON.stringify(["Something adventurous and exciting","we love a thrill"].map(x=>parseLocal(x).a.interests))`,
    expect: `[["activity"],["activity"]]`,
  },
  {
    name: "남편은 싫어해도 but I do → 관심사 남김",
    src: "2026-12-08 영어 예시 7차 (js/07-ai.js stripNegInterest)",
    code: `JSON.stringify([parseLocal("My husband doesn't like museums but I do").a.interests,negInterests("My husband doesn't like museums but I do"),negInterests("I don't like museums")])`,
    expect: `[["culture"],[],["culture"]]`,
  },
  {
    name: "노약자·아이 없다고 하면 배려 안 함",
    src: "js/07-ai.js stripNegComp (2026-12-02)",
    text: "노약자 아이 없음 친구랑 왔어요",
    check: (r) => {
      if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`;
      if (r.a.care) return "배려가 켜짐";
    },
  },
  {
    name: "가게 이름 속 '카페'는 관심사가 아님",
    src: "js/07-ai.js stripShopNames (2026-12-03)",
    text: "미피카페 갔다가 조개구이 먹을거야",
    check: (r) => { if (r.a.interests.includes("cafe")) return `카페 관심사가 골라짐: ${r.a.interests}`; },
  },
  {
    name: "태종대짬뽕을 말해도 태종대를 콕 집지 않음",
    src: "js/07-ai.js wantIds (2026-12-03)",
    text: "태종대짬뽕 먹고 싶어",
    check: (r) => { if (r.a.want.includes("taejongdae")) return `콕 집은 곳: ${r.a.want}`; },
  },
  {
    name: "'태종대 넣어줘' → 태종대를 콕 집음",
    src: "js/07-ai.js wantIds VISIT_ALIAS (2026-12-03)",
    text: "태종대 넣어줘",
    check: (r) => {
      if (!r.a.want.includes("taejongdae")) return `콕 집은 곳: ${r.a.want}`;
      if (!has(r, /태종대/)) return `코스에 태종대가 없음: ${names(r)}`;
    },
  },
  {
    name: "시장 → 시장이 코스에 들어감",
    src: "js/07-ai.js WANT",
    text: "시장 구경하고 싶어요",
    check: (r) => { if (!has(r, /시장/)) return `코스에 시장이 없음: ${names(r)}`; },
  },
  {
    name: "'흰여울 빼고' → 흰여울이 코스에 없음",
    src: "js/16c-custom-mood.js avoidStrip",
    text: "사진 찍고 풍경 보고 싶은데 흰여울 빼고",
    // 흰여울문화마을만 봄. 이름에 "(흰여울)"이 붙은 카페 헤일르는 마을이 아니라서 남을 수 있음
    check: (r) => { if (r.stops.some((s) => s.id === "huinnyeoul")) return `흰여울문화마을이 들어감: ${names(r)}`; },
  },
  {
    name: "다녀왔다·빼 달라는 장소는 4개 언어 모두 뺄 곳으로 읽음 (중국어는 장소가 앞에 와도)",
    src: "2026-12-08 제보: 한국어만 되고 영어·일본어·중국어는 안 됨 (js/16c-custom-mood.js VISIT_RE·EXCL_RE·avoidArea)",
    code: `JSON.stringify([["흰여울 빼고 짜 주세요","huinnyeoul"],["Please skip Huinnyeoul","huinnyeoul"],["白瀬は行かなくていいです","huinnyeoul"],["白滩不用去","huinnyeoul"],
      ["태종대는 어제 다녀왔어요","taejongdae"],["We already visited Taejongdae yesterday","taejongdae"],["太宗台は昨日行きました","taejongdae"],["太宗台昨天去过了","taejongdae"],["去过太宗台","taejongdae"]]
      .filter(([t,id])=>!visitedOf(t).includes(id)||parseLocal(avoidStrip(t)).a.want.includes(id)).map(x=>x[0]))`,
    expect: "[]",
  },
  {
    name: "가 보고 싶다는 말은 4개 언어 모두 뺄 곳이 아님",
    src: "2026-12-08 (위 제보를 고치며 함께 확인)",
    code: `JSON.stringify(["태종대 가고 싶어요","I want to go to Taejongdae","太宗台に行きたいです","我想去太宗台","太宗台还没去过","太宗台には行ったことがない"].filter(t=>visitedOf(t).length))`,
    expect: "[]",
  },
  {
    name: "관심 없다·안 해도 된다는 관심사는 4개 언어 모두 고르지 않음, 다른 관심사는 그대로",
    src: "2026-12-08 제보를 확인하다 발견 (js/07-ai.js 관심사 읽기에 '싫다' 거르기가 없었음)",
    code: `JSON.stringify(["카페는 관심 없어요","I'm not interested in cafes","カフェには興味がありません","我对咖啡厅不感兴趣","카페 말고 바다 보고 싶어요","No cafe, just the sea please",
      "쇼핑은 안 해도 돼요","No shopping please","買い物はしなくていいです","不用购物"].map(t=>parseLocal(t).a.interests.filter(k=>k==="cafe"||k==="beauty")).flat()
      .concat(parseLocal("카페 말고 바다 보고 싶어요").a.interests,parseLocal("카페 가고 싶어요").a.interests,parseLocal("I want shopping and coffee").a.interests))`,
    expect: `["view","cafe","cafe","beauty"]`,
  },
  {
    name: "'음식과 카페는 가고 싶지 않아' → 음식·카페 둘 다 뺌 (과·와·랑·쉼표로 묶은 말은 함께), 따로 말한 '카페 가고 싶은데'는 그대로",
    src: "2026-12-14 사용자 제보 '음식과 카페는 가고 싶지 않아 라고 챗봇에 물어보니까 둘다 빼주는게 아니라 하나만 빼주네' (js/07-ai.js INT_NEG_AFTER·stripNegInterest)",
    code: `const NT=["음식과 카페는 가고 싶지 않아","카페와 음식은 가고 싶지 않아","음식이랑 카페는 싫어","음식, 카페는 별로예요","카페는 가고 싶지 않아요","음식이랑 카페랑 바다는 원하지 않아"];
      JSON.stringify(NT.map(t=>[parseLocal(t).a.interests.filter(k=>k==="food"||k==="cafe"||k==="view").length,negInterests(t).sort().join("+")])
        .concat([parseLocal("카페 말고 바다 보고 싶어요").a.interests.includes("view"),parseLocal("카페 가고 싶은데 바다는 가고 싶지 않아").a.interests.sort().join("+")]))`,
    expect: `[[0,"cafe+food"],[0,"cafe+food"],[0,"cafe+food"],[0,"cafe+food"],[0,"cafe"],[0,"cafe+food+view"],true,"cafe"]`,
  },
  {
    name: "여러 곳을 묶어 '말고·빼줘·가고 싶지 않아' → 묶은 것 모두 뺌 (관심사·장소 이름 모두), 빼 달라는 '해녀촌'으로 음식을 원한다고 읽지 않음",
    src: "2026-12-14 사용자 요청 '음식과 카페 말고도 어디어디어디 가고 싶지 않다고 하면 다 빼줘' (js/07-ai.js stripNegInterest, js/16c-custom-mood.js askAI moodsOf)",
    code: `const NT2=["카페랑 음식이랑 박물관 말고 바다 보고 싶어","카페랑 음식 말고 바다 보고 싶어요","카페, 음식, 쇼핑은 빼줘","카페랑 바다 말고 시장"];
      const r1=NT2.map(t=>parseLocal(t).a.interests.filter(k=>k!=="view"||t.startsWith("카페랑 바다")).join("+"));
      const r2=["흰여울, 태종대, 해녀촌은 가고 싶지 않아","흰여울이랑 태종대랑 해녀촌 빼줘"].map(t=>visitedOf(t).concat(negWantIds(t)).sort().join("+"));
      state.aiText="흰여울, 태종대, 해녀촌은 가고 싶지 않아";askAI();
      JSON.stringify([r1,r2,state.aiMood.moods.length])`,
    expect: `[["","","","food"],["haenyeo+huinnyeoul+taejongdae+zipline","haenyeo+huinnyeoul+taejongdae+zipline"],0]`,
  },
  {
    name: "태종대를 빼 달라거나 다녀왔다고 하면 짚라인(태종대 오션 플라잉)도 같이 뺌, 짚라인을 따로 원하면 그대로",
    src: "2026-12-14 사용자 요청 '태종대 말하면 짚라인도 같이 빼줘' (js/16c-custom-mood.js AVOID_WITH·avoidScan)",
    code: `JSON.stringify(["태종대는 가고 싶지 않아","태종대 다녀왔어요","Skip Taejongdae please","태종대는 빼고 짚라인은 타고 싶어","흰여울 빼줘","짚라인 타고 싶어"].map(t=>visitedOf(t).includes("zipline")))`,
    expect: "[true,true,true,false,false,false]",
  },

  // ---------- 4개 언어 (2026-12-08: 같은 뜻을 한·영·일·중으로 써도 똑같이 읽는지) ----------
  ...[
    ["영어", "I came with my parents. We love seafood but can't walk much."],
    ["일본어", "両親と来ました。海鮮が好きで、あまり歩けません"],
    ["중국어", "和父母一起来的，喜欢海鲜，走不了太远"],
  ].map(([lang, text]) => ({
    name: `${lang}: 부모님 + 해산물 + 못 걸어요 → 노약자 배려, 음식`,
    src: "2026-12-08 4개 언어 점검 (한국어는 위 '부모님 + 못 걸어요')",
    text,
    check: (r) => {
      if (!r.a.care) return `배려가 꺼져 있음 (동행 ${r.a.comp})`;
      if (!r.a.interests.includes("food")) return `관심사에 음식이 없음: ${r.a.interests}`;
      if (r.a.interests.includes("view")) return `해산물(海鮮·海鲜·seafood)인데 풍경이 골라짐: ${r.a.interests}`;
    },
  })),
  {
    name: "영어: 아내랑 커피·바다 → 커플, 카페+풍경",
    src: "2026-12-08 4개 언어 점검",
    text: "Traveling with my wife, we want coffee and ocean views",
    check: (r) => {
      if (r.a.comp !== "couple") return `동행이 ${r.a.comp}`;
      for (const k of ["cafe", "view"]) if (!r.a.interests.includes(k)) return `관심사에 ${k}가 없음: ${r.a.interests}`;
    },
  },
  {
    name: "일본어: 친구랑 카페·사진 → 친구, 카페+사진",
    src: "2026-12-08 4개 언어 점검",
    text: "友達と来ました。カフェと写真が好きです",
    check: (r) => {
      if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`;
      for (const k of ["cafe", "photo"]) if (!r.a.interests.includes(k)) return `관심사에 ${k}가 없음: ${r.a.interests}`;
    },
  },
  {
    name: "중국어: 친구랑 拍照打卡 → 친구, 사진",
    src: "2026-12-08 4개 언어 점검",
    text: "和朋友一起，想拍照打卡",
    check: (r) => {
      if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`;
      if (!r.a.interests.includes("photo")) return `관심사에 사진이 없음: ${r.a.interests}`;
    },
  },
  ...[
    ["영어", "no kids, just my husband and me", "couple"],
    ["일본어", "子供なし、夫婦で来ました", "couple"],
    ["중국어", "没有孩子，和朋友来的", "friends"],
  ].map(([lang, text, comp]) => ({
    name: `${lang}: 아이 없다고 하면 아이 동반 아님 → ${comp}`,
    src: "js/07-ai.js stripNegComp, 2026-12-08 4개 언어 점검",
    text,
    check: (r) => {
      if (r.a.comp !== comp) return `동행이 ${r.a.comp}`;
      if (r.a.care) return "배려가 켜짐";
    },
  })),
  ...[
    ["영어", "I'm alone, want sushi"],
    ["일본어", "一人旅です。お寿司が食べたい"],
  ].map(([lang, text]) => ({
    name: `${lang}: 혼자 + 스시 → 혼자, 일식집이 코스에`,
    src: "2026-12-08 4개 언어 점검",
    text,
    check: (r) => {
      if (r.a.comp !== "solo") return `동행이 ${r.a.comp}`;
      if (!has(r, /사카나/)) return `일식집(사카나)이 코스에 없음: ${names(r)}`;
    },
  })),
  {
    name: "영어: 시장 + fish cake → 시장·삼진어묵을 콕 집음",
    src: "js/07-ai.js WANT, 2026-12-08 4개 언어 점검",
    text: "Want to visit the market and eat fish cake",
    check: (r) => {
      if (!r.a.want.includes("samjin")) return `콕 집은 곳에 삼진어묵이 없음: ${r.a.want}`;
      if (!has(r, /시장/) || !has(r, /삼진어묵/)) return `코스에 시장이나 삼진어묵이 없음: ${names(r)}`;
    },
  },
  {
    name: "중국어: '我一个人'(혼자) → 혼자",
    src: "2026-12-08 4개 언어 점검",
    text: "我一个人，想喝咖啡",
    check: (r) => {
      if (r.a.comp !== "solo") return `동행이 ${r.a.comp}`;
      if (!r.a.interests.includes("cafe")) return `관심사에 카페가 없음: ${r.a.interests}`;
    },
  },
  {
    name: "영어: 'fish cake'(어묵)는 디저트·카페가 아님",
    src: "2026-12-08 4개 언어 점검",
    code: `JSON.stringify(moodScan("eat fish cake").pos.includes("dessert"))`,
    expect: `false`,
  },

  // ---------- 장소 이름 없는 문장 ----------
  {
    name: "'바다 보면서 조용히 걷고 싶어요' → 풍경, 음식은 아님",
    src: "docs/ai-roadmap.md ⑥-1 끝났다는 기준 문장",
    text: "바다 보면서 조용히 걷고 싶어요",
    check: (r) => {
      if (!r.a.interests.includes("view")) return `관심사에 풍경이 없음: ${r.a.interests}`;
      if (r.a.interests.includes("food")) return `음식이 같이 골라짐: ${r.a.interests}`;
    },
  },
  {
    name: "'아이랑 체험할 거' → 아이 동반, 체험",
    src: "2026-12-08",
    text: "아이랑 왔는데 체험할 거 있어요?",
    check: (r) => {
      if (r.a.comp !== "family") return `동행이 ${r.a.comp}`;
      if (!r.a.interests.includes("activity")) return `관심사에 체험이 없음: ${r.a.interests}`;
    },
  },
  {
    name: "'남편이랑 국밥' → 커플, 국밥집이 코스에",
    src: "2026-12-08",
    text: "남편이랑 왔어요 국밥 먹고 싶어요",
    check: (r) => {
      if (r.a.comp !== "couple") return `동행이 ${r.a.comp}`;
      if (!has(r, /국밥/)) return `국밥집이 코스에 없음: ${names(r)}`;
    },
  },
  {
    name: "'해녀촌 가고 싶어요' → 해녀촌을 콕 집음",
    src: "js/07-ai.js WANT, 2026-12-08",
    text: "해녀촌 가고 싶어요",
    check: (r) => {
      if (!r.a.want.includes("haenyeo")) return `콕 집은 곳: ${r.a.want}`;
      if (!has(r, /해녀/)) return `코스에 해녀촌이 없음: ${names(r)}`;
    },
  },
  {
    name: "'회 먹고 싶어요' → 횟집이 코스에",
    src: "2026-12-08",
    text: "친구랑 왔어요 회 먹고 싶어요",
    check: (r) => { if (!has(r, /횟집|수산|해녀촌/)) return `횟집이 코스에 없음: ${names(r)}`; },
  },
  {
    name: "'커피 한잔' → 술(drink)·음식으로 읽지 않음",
    src: "2026-12-08",
    text: "혼자 왔어요 커피 한잔하고 싶어요",
    check: (r) => {
      if (!r.a.interests.includes("cafe")) return `관심사에 카페가 없음: ${r.a.interests}`;
      if (r.a.interests.includes("food")) return `음식이 같이 골라짐: ${r.a.interests}`;
    },
  },
  {
    name: "'술 한잔'은 그대로 술, '커피 한 잔'은 술이 아님",
    src: "2026-12-08 ('한잔'을 커피에도 잡던 것 고친 뒤 확인)",
    code: `JSON.stringify([moodScan("술 한잔하고 싶어요").pos.includes("drink"),moodScan("한 잔 하고 싶어요").pos.includes("drink"),moodScan("커피 한 잔").pos.includes("drink")])`,
    expect: `[true,true,false]`,
  },
  {
    name: "'탁 트인 곳에서 산책' → 풍경 (AI 없이도)",
    src: "2026-12-08",
    text: "탁 트인 곳에서 산책하고 싶어",
    check: (r) => { if (!r.a.interests.includes("view")) return `관심사에 풍경이 없음: ${r.a.interests}`; },
  },

  // ---------- 코스 (순서·영업시간·안전) ----------
  {
    name: "8시간을 고르면 관심사에 맞는 곳을 넣고 남는 시간을 다른 곳으로 채움 (끝나고 1시간 반 넘게 비지 않거나 7곳)",
    src: "2026-12-21 사용자 제보 '8시간 논다고 했는데 장소가 3개만 나와, 14시쯤 끝남 최대한 알차게' (js/09f-short-route.js srFill)",
    code: `(async()=>{const bad=[];
      for(const [x,h] of [["가족여행, 해산물, 카페, 관광",480],["가족여행, 해산물, 카페",480],["해산물 먹고 싶어요",480],["카페 가고 싶어요",360],["가족여행, 해산물, 카페, 관광",null]])
        for(const sid of ["a","b","c"]){const R=seeded;seeded=k=>R(sid+k);
          try{setCruiseDate("2027-01-01");state.route=null;state.aiText=x;await askAI();state.ship=CRUISES[0].id;state.a.hours=h;
            const r=plan(),end=Math.min(r.allAboard,h?r.start+h:Infinity);
            if(r.chosen.length<ROUTE_MAX&&end-r.sim.end>90)bad.push(x+" "+(h/60||"")+"h "+sid+": "+r.chosen.length+"곳, "+(end-r.sim.end)+"분 남음")}
          finally{seeded=R}}
      return JSON.stringify(bad)})()`,
    expect: "[]",
  },
  ...["바다 보고 싶어요", "산책하고 싶어요", "카페 가고 싶어요", "케이크 먹고 싶어요"].map((text) => ({
    name: `카페는 한 코스에 한 곳까지: "${text}"`,
    src: "2026-12-08 사용자 제보 '카페를 두번 추천해주는 경우도 있어' (js/09-engine.js planWith)",
    text,
    check: (r) => {
      const c = r.stops.filter((s) => s.cafe && r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`));
      if (c.length > 1) return `카페 ${c.length}곳: ${c.map((s) => s.name)}`;
      if (/카페|케이크/.test(text) && !c.length) return "카페를 원했는데 한 곳도 없음";
    },
  })),
  {
    name: "손님이 이름을 말한 카페는 두 곳이어도 모두 넣고, 다른 카페는 더하지 않음",
    src: "2026-12-08 (js/09-engine.js planWith)",
    text: "미피카페랑 모모스커피 가고 싶어요",
    check: (r) => {
      const c = r.stops.filter((s) => r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`)).map((s) => s.name);
      if (c.length !== 2 || !c.some((n) => /미피/.test(n)) || !c.some((n) => /모모스/.test(n))) return `카페: ${c}`;
    },
  },
  ...[["카페 두 곳 가고 싶어요", 2], ["카페투어 하고 싶어요", 3], ["I want to go cafe hopping", 3], ["미피카페 포함해서 카페 두 곳 가고 싶어요", 2], ["카페 한 곳만 가고 싶어요", 1]].map(([text, n]) => ({
    name: `말한 만큼 카페를 넣음: "${text}" → ${n}곳`,
    src: "2026-12-08 사용자 요청 '두곳 카페투어 같은 말을 알아들어줘' (js/07-ai.js cafeCount)",
    text,
    check: (r) => {
      const c = r.stops.filter((s) => r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`)).map((s) => s.name);
      if (c.length !== n) return `카페 ${c.length}곳: ${c}`;
      if (/미피/.test(text) && !c.some((x) => /미피/.test(x))) return `미피카페가 없음: ${c}`;
    },
  })),
  {
    name: "카페 개수를 4개 언어로 읽고, 다른 숫자(맛집 두 곳·두 시간·두 명)는 카페 개수로 읽지 않음",
    src: "2026-12-08 사용자 요청 (js/07-ai.js cafeCount)",
    code: `JSON.stringify([["두곳 카페투어",2],["카페를 2군데 가고 싶어요",2],["카페 두세 곳",3],["커피숍 세 군데",3],["카페 여러 곳 가고 싶어요",3],["맛집 두 곳 카페 한 곳",1],
      ["two cafes please",2],["a couple of cute cafés",2],["3 coffee shops",3],["several cafes",3],["カフェを2軒",2],["カフェ巡りがしたい",3],["想去两家咖啡店",2],["咖啡店巡礼",3],
      ["카페 가고 싶어요",1],["카페랑 맛집 두 곳",1],["카페에서 두 시간 쉬고 싶어요",1],["두 명이서 카페 가요",1],["카페투어는 싫어요",0],["no cafe hopping please",0],["two people, one cafe",1],["",1]]
      .filter(([x,n])=>cafeCount(x)!==n).map(([x])=>[x,cafeCount(x)]))`,
    expect: "[]",
  },
  ...["카페투어는 싫어요", "카페투어는 싫어요. 바다 보고 싶어요", "카페 말고 바다 보고 싶어요", "No cafes please, we love the sea"].map((text) => ({
    name: `카페가 싫다고 하면 카페를 넣지 않음: "${text}"`,
    src: "2026-12-08 사용자 요청 '카페투어는 싫어요는 카페를 추천하지 말아줘' (js/07-ai.js CAFE_NO)",
    text,
    check: (r) => {
      const c = r.stops.filter((s) => r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`)).map((s) => s.name);
      if (c.length) return `카페가 들어감: ${c}`;
      if (r.a.interests.includes("cafe")) return `관심사: ${r.a.interests}`;
      if (r.stops.length < 3) return `코스가 ${r.stops.length}곳뿐`;
    },
  })),
  {
    name: "카페투어는 싫어도 이름을 말한 카페는 넣음",
    src: "2026-12-08 (js/09-engine.js planWith)",
    text: "카페투어는 싫고 미피카페만 가고 싶어요",
    check: (r) => {
      const c = r.stops.filter((s) => r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`)).map((s) => s.name);
      if (c.length !== 1 || !/미피/.test(c[0])) return `카페: ${c}`;
    },
  },
  {
    name: "카페가 싫다는 말을 4개 언어로 읽고, 다른 것이 싫다는 말과 가게 하나만 빼는 말은 구분함",
    src: "2026-12-08 사용자 요청 (js/07-ai.js CAFE_NO)",
    code: `JSON.stringify([["카페는 싫어요",0],["카페는 빼고",0],["카페 가기 싫어요",0],["카페는 안 가도 돼요",0],["카페는 별로예요",0],["I don't want to go to cafes",0],["カフェは苦手です",0],["カフェ巡りはしたくない",0],["不想去咖啡店",0],
      ["카페 갔다가 회는 싫어요",1],["미피카페는 빼고 카페 가고 싶어요",1],["미피카페는 싫어요",1],["카페 빼놓지 말고 넣어줘",1],["카페 싫어하지 않아요",1],["카페 좋아요. 시장은 싫어요",1],["카페 여러 곳은 싫어요",1],["no stairs, one cafe",1]]
      .filter(([x,n])=>cafeCount(x)!==n).map(([x])=>[x,cafeCount(x)]))`,
    expect: "[]",
  },
  {
    name: "'커피는 안 마셔요' → 카페 관심사도 카페 추천도 없음",
    src: "2026-12-08 fix-report 스킬로 발견, 사용자 요청 (js/07-ai.js COFFEE_NO)",
    text: "커피는 안 마셔요. 바다 보고 싶어요",
    check: (r) => {
      const c = r.stops.filter((s) => r.run(`(findPlace("${s.id}").tags||[]).includes("cafe")`)).map((s) => s.name);
      if (c.length || r.a.interests.join() !== "view") return `관심사 ${r.a.interests}, 카페 ${c}`;
    },
  },
  {
    name: "커피가 싫다는 말을 4개 언어로 읽고, 카페·디저트를 원하거나 커피를 아직 못 마신 것은 구분함",
    src: "2026-12-08 사용자 요청 (js/07-ai.js COFFEE_NO)",
    code: `JSON.stringify([["커피 싫어요",0],["커피를 못 마셔요",0],["I don't drink coffee",0],["I hate coffee",0],["コーヒーは苦手です",0],["我不喝咖啡",0],
      ["커피는 싫지만 카페는 좋아요",1],["커피는 못 마시고 케이크 먹고 싶어요",1],["커피 말고 차 마시고 싶어요",1],["아직 커피 못 마셨어요",1],["커피 좋아해요",1],["모모스커피 싫어요",1],["커피 싫어하지 않아요",1],["I don't like coffee shops that are loud",0]]
      .filter(([x,n])=>cafeCount(x)!==n).map(([x])=>[x,cafeCount(x)]))`,
    expect: "[]",
  },
  ...["소품샵 가고 싶어요", "기념품 사고 싶어요", "I want to buy souvenirs", "お土産を買いたいです", "想买纪念品"].map((text) => ({
    name: `소품샵·기념품을 말하면 미피카페와 바다상점 중 한 곳을 넣음: "${text}"`,
    src: "2026-12-08 사용자 요청 '소품샵 기념품 추천시 미피카페,바다상점 추천' → 2026-12-21 '두 군데 중 하나로' (js/16c-custom-mood.js souvSide)",
    text,
    check: (r) => { if (has(r, /미피/) === has(r, /바다상점/)) return `코스: ${names(r)}`; },
  })),
  {
    // 2026-12-16 사용자 요청으로 바다상점도 다른 가게처럼 동전으로 나올 수 있게 바뀜 (js/09g-coin.js) → 말했을 때 꼭 들어가는지만 봄
    name: "짧은 일정에서도 바다상점을 말하면 코스에 넣음 (말 안 하면 다른 가게처럼 동전)",
    src: "2026-12-09 제보 '테마 선호도 조사에서 음식을 선택했는데 바다가게가 떴어' → 2026-12-16 동전 추천 (js/09g-coin.js)",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;
      const c=CRUISES[0];c.arr=850;c.dep=1080; // 15:10 출발, 16:00까지 복귀
      state.a.interests=["food"];state.a.comp="solo";
      state.a.want=["badashop"];
      const yes=plan().chosen.some(p=>p.id==="badashop");
      return JSON.stringify([yes])})()`,
    expect: "[true]",
  },
  {
    name: "부모님과 기념품 → 계단 없는 바다상점(또는 번갈아 넣는 미피카페)은 넣음",
    src: "2026-12-08 사용자 확인 '계단x' (js/02-places.js badashop). 2026-12-21부터 미피카페와 번갈아 (js/16c-custom-mood.js souvSide)",
    text: "부모님이랑 왔어요. 기념품 사고 싶어요",
    check: (r) => { if (!has(r, /바다상점|미피/)) return `코스: ${names(r)}`; },
  },
  {
    name: "카페는 싫고 기념품 → 바다상점만 (미피카페는 카페라서 뺌)",
    src: "2026-12-08 사용자 요청 (js/16c-custom-mood.js souvAsk)",
    text: "카페는 싫고 기념품 사고 싶어요",
    check: (r) => { if (!has(r, /바다상점/) || has(r, /미피/)) return `코스: ${names(r)}`; },
  },
  ...["바다상점 가고 싶어요", "바다 상점 가고 싶어요"].map((text) => ({
    name: `"${text}" → 바다상점을 넣고, 이름 속 '바다'를 풍경으로 읽지 않음`,
    src: "2026-12-08 (js/16c-custom-mood.js askAI)",
    text,
    check: (r) => {
      const m = r.run("state.aiMood.moods.join()");
      if (!has(r, /바다상점/) || r.a.interests.length || m) return `코스 ${names(r)}, 관심사 ${r.a.interests}, ${m}`;
    },
  })),
  ...["바다 보고 싶어요", "기념품은 필요 없어요", "바다상점 빼고 기념품 사고 싶어요"].map((text) => ({
    name: `바다상점을 넣지 않음: "${text}"`,
    src: "2026-12-08 (js/16c-custom-mood.js souvAsk)",
    text,
    // 2026-12-16: 바다상점도 동전으로 나올 수 있어서 "바다 보고 싶어요"는 콕 집은 곳(want)으로 읽지 않는지만 봄
    check: (r) => { if (/^바다 /.test(text)) { if (r.a.want?.includes("badashop")) return `want: ${r.a.want}`; } else if (has(r, /바다상점/)) return `코스: ${names(r)}`; },
  })),
  {
    name: "기념품이 필요 없거나 이미 샀거나 카페가 싫다고 하면 기념품 가게를 더하지 않음",
    src: "2026-12-08 (js/16c-custom-mood.js souvFoods)",
    code: `(()=>{const q=x=>{state.aiText=x;state.aiMood={text:x,moods:[],neg:[],visited:visitedOf(x),cafe:cafeCount(x)};return souvFoods().map(f=>f.n).join()};
      return JSON.stringify(["기념품은 필요 없어요","소품샵 말고 바다 보고 싶어요","기념품은 이미 샀어요","No souvenirs please","不要纪念品","카페는 싫고 기념품 사고 싶어요","바다 보고 싶어요"].map(q).concat((()=>{const got=q("기념품 사고 싶어요"),sv=souvSide();return !!sv&&got===(sv==="miffy"?"미피카페 부산":"")})()))})()`,
    // 2026-12-21부터 소품샵은 바다상점과 미피카페 중 한 곳 (souvSide) → 미피카페 차례일 때만 미피카페
    expect: `["","","","","","","",true]`,
  },
  // 알레르기: 안전 문제라 해산물이 조금이라도 들어가는 곳(해물 짬뽕·해물 육수)도 뺌
  ...[["I have a fish allergy", 180, "rain"], ["I'm allergic to all fish"], ["I am allergic to fish and shellfish", 240], ["I have a severe allergy to fish. We want local food", 180, "rain"], ["魚アレルギーがあります", 180], ["我对鱼过敏", 180, "rain"]].map(([text, hours, weather]) => ({
    name: `생선 알레르기 → 어묵·해산물 가게를 넣지 않음: "${text}"${hours ? ` ${hours / 60}시간` : ""}${weather ? " 비" : ""}`,
    src: "2026-12-08 사용자 제보 '영어로 피쉬 알러지 있는데 삼진 어묵 추천' (js/16c-custom-mood.js allergyTags, js/09-engine.js 빈자리 채우기)",
    text, hours, weather,
    check: (r) => {
      const b = r.stops.filter((s) => /삼진|해녀촌|남항시장|동삼어촌|조개구이|횟집|수산|복국|사카나|빨간등대|짬뽕|떡볶이/.test(s.name)).map((s) => s.name);
      if (b.length) return `들어감: ${b}`;
    },
  })),
  {
    name: "생선 알레르기를 4개 언어와 여러 표현으로 읽음",
    src: "2026-12-08 사용자 제보 (js/16c-custom-mood.js allergyTags)",
    code: `JSON.stringify(["I have a fish allergy","I'm allergic to all fish","I'm allergic to any kind of fish","I have a severe allergy to fish","I am allergic to fish and shellfish","I have allergies to fish, shrimp and crab","I'm allergic to raw fish","I’m allergic to fish","I can’t eat fish","Fish makes me sick","I have a fish allergy. Is fish cake ok?","I love meat and have a fish allergy","생선이랑 새우 알레르기 있어요","魚アレルギーがあります","魚が食べられません","我对鱼过敏","我喜欢肉，对鱼和虾过敏"].filter(x=>{const m=moodScan(x);return !m.neg.includes("sea")||m.pos.includes("sea")}))`,
    expect: "[]",
  },
  {
    name: "생선 알레르기면 분식을 원해도 분식집·시장을 넣지 않음 (어묵을 쓰는 곳이 많음). 알레르기가 없으면 넣음",
    src: "2026-12-08 사용자 요청 '분식집 빼주고' (js/16c-custom-mood.js allergyHit)",
    code: `JSON.stringify([FOOD.filter(f=>f.c==="snack"||moodTagsOf(f.n).some(x=>x.replace(/^[~+]/,"")==="snack")).filter(f=>!allergyHit(f.n,"sea")).map(f=>f.n),["samjin","namhang","bongnae"].filter(id=>!allergyHit(id,"sea")),allergyHit("백설대학","meat")])`,
    expect: "[[],[],false]",
  },
  ...[["I have a fish allergy but I want to try street food", false], ["I want to try street food", true]].map(([text, want]) => ({
    name: `분식집 ${want ? "넣음" : "빼기"}: "${text}"`,
    src: "2026-12-08 사용자 요청 '분식집 빼주고'",
    text,
    check: (r) => { if (has(r, /백설대학|떡볶이|삼진/) !== want) return `코스: ${names(r)}`; },
  })),
  {
    name: "fish 바로 앞의 '안 먹는다'는 말을 읽음 (can't eat·no·don't like fish), fishing은 해산물이 아님",
    src: "2026-12-08 합칠 때 발견 (js/16c-custom-mood.js kwHits: 정규식 낱말의 첫 글자가 끼어 부정하는 말을 놓쳤음)",
    code: `JSON.stringify(["I can't eat fish","no fish please","I don't like fish","I don't eat eel","fish and chips","fishing"].map(x=>{const m=moodScan(x);return m.neg.includes("sea")?"-":m.pos.includes("sea")?"+":"0"}).join(""))`,
    expect: `"----+0"`,
  },
  {
    name: "알레르기가 없거나 다른 것 알레르기면 해산물을 빼지 않음",
    src: "2026-12-08 (js/16c-custom-mood.js allergyTags)",
    code: `JSON.stringify(["I love fish","I'm allergic to nuts, I love fish","I have a nut allergy but love seafood","I'm not allergic to fish","No allergies. We want seafood","해산물 먹고 싶어요. 알레르기는 없어요","생선 알레르기 없어요. 해산물 좋아해요","땅콩 알레르기 있고 해산물 좋아해요","アレルギーはありません。海鮮が食べたい","我没有过敏，想吃海鲜"].filter(x=>moodScan(x).neg.includes("sea")))`,
    expect: "[]",
  },
  {
    name: "'카페 갔다가 파스타' → 카페가 먼저",
    src: "커밋 9da4b79",
    text: "감성카페 갔다가 파스타 먹을래",
    check: (r) => {
      const cafe = r.stops.findIndex((s) => s.cafe), pasta = r.stops.findIndex((s) => s.italian);
      if (cafe < 0 || pasta < 0) return `카페(${cafe})나 파스타집(${pasta})이 코스에 없음: ${names(r)}`;
      if (cafe > pasta) return `파스타가 먼저: ${names(r)}`;
    },
  },
  ...["초밥 먹고 싶어요", "초밥 추천해줘", "스시 먹고 싶어요", "I want sushi", "寿司が食べたい", "想吃寿司"].map((text) => ({
    name: `초밥집이 없으니 회로 대신 추천: "${text}"`,
    src: "2026-12-22 사용자 요청 \"초밥 추천하면 우리 목록에 초밥이 없으니까 회로 대신해서 추천해줘\" (js/16c-custom-mood.js MOOD_KW.raw)",
    text, hours: 300,
    check: (r) => {
      const ms = r.run(`moodNow().join()`);
      if (!/(^|,)raw(,|$)/.test(ms)) return `회로 읽지 않음: ${ms}`;
      if (r.run(`String(plan().chosen.some(p=>moodHit(p.moodKey||p.id,["raw"]).hit.length>0))`) !== "true") return `회를 파는 곳이 없음: ${names(r)}`;
    },
  })),
  {
    name: "할머니랑 스시, 4시간 → 17시에 여는 사카나는 넣지 않고 이유를 알려 줌",
    src: "커밋 b0062c7, 쫄우동 착각은 2026-12-07 테스트로 발견해 고침",
    text: "할머니랑 스시 먹으러 갈거야",
    hours: 240,
    check: (r) => {
      if (has(r, /사카나/)) return `사카나가 코스에 있음: ${names(r)}`;
      const note = r.run("(moodLateInfo(plan())||{}).text||''");
      if (!/사카나/.test(note)) return `못 넣은 이유 안내가 없음: "${note}"`;
    },
  },
  {
    name: "노약자 동반 → 계단 많은 곳 빼기",
    src: "js/08-questions.js 노약자 안내 팝업",
    text: "할머니 모시고 왔어요. 바다 경치 보고 싶어요",
    check: (r) => {
      const st = r.stops.filter((s) => s.stairs);
      if (st.length) return `계단 많은 곳이 들어감: ${st.map((s) => s.name)}`;
    },
  },
  {
    name: "비 오는 날 → 야외 위험한 곳 빼기",
    src: "js/09-engine.js WX_BLOCK.rain",
    text: "친구랑 왔어요. 사진이랑 풍경 좋아해요",
    weather: "rain",
    check: (r) => {
      const bad = r.stops.filter((s) => r.run(`WX_BLOCK.rain.includes(${JSON.stringify(s.id)})`));
      if (bad.length) return `비 올 때 빼는 곳이 들어감: ${bad.map((s) => s.name)}`;
    },
  },

  {
    name: "남항시장 좌표: 시장 주소(절영로49번길 73-5) 지점에서 60m 안",
    src: "2026-12-14 제보: 남항시장 위치 안 맞음 (js/05-travel.js COORD.namhang, 기준 = 영도구 공중화장실 데이터 '남항시장 1호' source/toilets.csv)",
    code: `String(Math.round(distM(COORD.namhang,[35.088889,129.042222]))<=60)`,
    expect: "true",
  },
  {
    name: "감지해변 조개구이촌 좌표: 주소 감지해변길 79 지점에서 30m 안",
    src: "2026-12-14 좌표 확인: 태종대공원 안쪽으로 약 900m 어긋나 있었음 (js/05-travel.js COORD.gamji, 주소 = 2026-12-14 사용자 확인 감지해변길 79, 좌표 = 같은 주소의 source/toilets.csv '감지해변')",
    code: `String(Math.round(distM(COORD.gamji,[35.060493,129.078234]))<=30)`,
    expect: "true",
  },
  // ---------- 음식 단어 ----------
  {
    name: "안 먹는다·싫다는 음식은 4개 언어 모두 '안 먹는 것'으로 읽음",
    src: "2026-12-08 제보: 한국어만 되고 영어·일본어·중국어는 안 됨 (js/16c-custom-mood.js MOOD_NEG_BEFORE·MOOD_NEG_AFTER)",
    code: `JSON.stringify([["해산물 말고 다른 거 먹고 싶어요","sea"],["I want to eat something other than seafood","sea"],["海鮮以外のものが食べたいです","sea"],["我想吃海鲜以外的东西","sea"],["除了海鲜都可以","sea"],
      ["I can't eat seafood","sea"],["海鮮は食べられません","sea"],["我不能吃海鲜","sea"],
      ["매운 건 싫어요","spicy"],["I don't like spicy food","spicy"],["辛いものは苦手です","spicy"],["我不喜欢辣的","spicy"],["I hate spicy food","spicy"],["I don't really like spicy food","spicy"],["辛いのは嫌いです","spicy"]]
      .filter(([t,k])=>{const m=moodScan(t);return m.pos.includes(k)||!m.neg.includes(k)}).map(x=>x[0]))`,
    expect: "[]",
  },
  {
    name: "먹고 싶다·좋아한다는 음식은 4개 언어 모두 원하는 것으로 읽음",
    src: "2026-12-08 (위 제보를 고치며 함께 확인)",
    code: `JSON.stringify([["해산물 먹고 싶어요","sea"],["I like seafood","sea"],["I'd like seafood","sea"],["海鮮が好きです","sea"],["我喜欢海鲜","sea"],["我想吃辣的","spicy"],["I love spicy food","spicy"]]
      .filter(([t,k])=>!moodScan(t).pos.includes(k)).map(x=>x[0]))`,
    expect: "[]",
  },
  {
    name: "분식집 백설대학('쫄우동')은 일식집이 아님, 면 요리로는 잡힘",
    src: "2026-12-07 테스트로 발견 (js/16c-custom-mood.js MOOD_KW.japanese)",
    code: `JSON.stringify({jp:moodTagsOf("백설대학").includes("japanese"),noodle:moodTagsOf("백설대학").includes("noodle")})`,
    expect: `{"jp":false,"noodle":true}`,
  },
  {
    name: "손님이 '우동'이라고 하면 일식",
    src: "2026-12-07",
    code: `JSON.stringify(moodScan("우동 먹고 싶어요").pos.includes("japanese"))`,
    expect: `true`,
  },
  {
    name: "손님이 '쫄우동'이라고 하면 일식이 아니라 면",
    src: "2026-12-07",
    code: `JSON.stringify((p=>({jp:p.includes("japanese"),noodle:p.includes("noodle")}))(moodScan("쫄우동 먹고 싶어요").pos))`,
    expect: `{"jp":false,"noodle":true}`,
  },

  // ---------- 영업시간 읽기 ----------
  {
    name: "영업시간 '17:00~다음 날 01:00' → 17:00~25:00",
    src: "커밋 b0062c7, js/11h-food-hours-fix.js",
    code: `JSON.stringify(foodHours("17:00~다음 날 01:00 (라스트오더 00:00)"))`,
    expect: `{"open":1020,"close":1500}`,
  },
  {
    name: "요일마다 다른 영업시간 → 토요일 것",
    src: "커밋 b0062c7 (c9ddbd1에서 덮어쓰기 막음)",
    code: `JSON.stringify(foodHours("평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00", new Date("2027-01-02T00:00")))`,
    expect: `{"open":780,"close":1350}`,
  },
  {
    name: "요일마다 다른 영업시간 → 수요일 것",
    src: "커밋 b0062c7",
    code: `JSON.stringify(foodHours("평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00", new Date("2027-01-06T00:00")))`,
    expect: `{"open":1020,"close":1410}`,
  },

  // ---------- "노을 맛집" ----------
  {
    name: "맛집 앞말이 먹을 수 없는 것(노을·사진·뷰 등)이면 음식 관심사가 아님. 동네·사람·음식 뒤의 맛집은 그대로 음식",
    src: "2026-12-15 사용자 제보 '노을 맛집이라고 했더니 음식이 선호도에 잡혔어' (js/07-ai.js spotWord)",
    code: `(()=>{const f=t=>parseLocal(t).a.interests.includes("food");
      return JSON.stringify([["노을 맛집 가고 싶어요","노을맛집","사진 맛집 추천해줘","오션뷰 맛집","야경 찐 맛집","노을 맛집 카페","인생샷 맛집이래요","분위기 맛집"].filter(f),
        ["영도 맛집 추천해줘","맛집 가고 싶어요","해산물 맛집","현지인 맛집","부모님이랑 갈 맛집","노을 보고 맛집 가고 싶어요","노을, 맛집","노을 맛집이랑 국밥 맛집","노을 맛집에서 밥 먹고 싶어요","리뷰 맛집"].filter(t=>!f(t)),
        parseLocal("노을 맛집 가고 싶어요").a.interests,parseLocal("사진 맛집").a.interests])})()`,
    expect: `[[],[],["view"],["photo"]]`,
  },
  {
    name: "'노을 맛집' → AI가 음식이라고 답해도 음식을 넣지 않음, 'AI에 보내는 글'도 명소로. 진짜 맛집은 AI 답 그대로",
    src: "2026-12-15 사용자 제보 (js/07-ai.js askAI)",
    code: `(async()=>{const keep=askProxy,o=[];let sent="";
      try{for(const t of ["친구랑 왔어요. 노을 맛집 가고 싶어요","친구랑 왔어요. 영도 맛집 가고 싶어요"]){
        askProxy=async x=>{sent=x;return {nat:null,comp:"friends",interests:["food","view"],ship:null,note:"",moods:[],picks:[]}};
        state.aiText=t;state.aiBusy=false;await askAI();o.push(state.a.interests.includes("food"),sent.includes("맛집"))}
        return JSON.stringify(o)}finally{askProxy=keep;state.aiText=""}})()`,
    expect: `[false,false,true,true]`,
  },
  {
    name: "팀: '노을 맛집 어디예요?' → 먹을 곳을 찾지 않음, '근처 맛집 어디예요?'는 찾음",
    src: "2026-12-15 사용자 제보와 같은 규칙 (js/18-team.js teamRead)",
    code: `JSON.stringify(["노을 맛집 어디예요?","근처 맛집 어디예요?"].map(t=>teamRead(t).need))`,
    expect: `[null,"food"]`,
  },
  {
    name: "팀: '써먹을 수 있는 한국어 알려줘'의 '써먹다'는 먹을 곳을 찾는 말이 아님 (밥 먹을 곳·먹고 싶어요는 그대로 찾음)",
    src: "2026-12-18 사용자 제보 '써먹을 수 있는 한국어 알려달랬는데 가까운 밥집을 알려줌' (js/18-team.js TEAM_RE.food)",
    code: `JSON.stringify(["써먹을 수 있는 한국어 알려줘","써먹을수있는 한국어 알려줘","여행에서 써먹고 싶은 한국어","먹을 곳 있어요?","밥 먹을 데 알려줘","떡볶이 먹고 싶어요"].map(t=>teamRead(t).need))`,
    expect: `[null,null,null,"food","food","food"]`,
  },
  {
    name: "팀: 한국어 표현·번역을 묻는 말은 식당·카페 낱말이 있어도 일정을 바꾸지 않고 AI 가이드로 (한국어 메뉴 있는 식당 찾기는 그대로)",
    src: "2026-12-18 사용자 제보 '써먹을 수 있는 한국어 알려달랬는데 가까운 밥집을 알려줌' (js/18j-team-info.js INFO_LANG)",
    code: `JSON.stringify(["식당에서 써먹을 한국어 알려줘","카페에서 주문할 때 쓸 만한 한국어","'계산해 주세요'를 한국어로 뭐라고 해요?","How do I say thank you in Korean?","レストランで使える韓国語のフレーズを教えて","餐厅里用韩语怎么说买单?","한국어 메뉴 있는 식당 알려줘"].map(t=>{const r=teamRead(t);return (r.info||"")+"/"+(r.need||"")}))`,
    expect: `["free/","free/","free/","free/","free/","free/","/food"]`,
  },

  // ---------- 카페 아게 ----------
  ...["커플이에요. 노을 맛집 카페 추천해줘", "친구랑 왔어요. 노을 보고 싶어요", "I'd love a sunset cafe with my husband", "夫と夕日が見えるカフェに行きたい", "和朋友一起，想看日落", "할머니랑 왔어요. 노을 보고 싶어요"].map((text) => ({
    name: `노을을 말하면 카페 아게를 먼저 추천: "${text}"`,
    src: "2026-12-15 사용자 요청 (js/16c-custom-mood.js SUNSET_RE)",
    text,
    check: (r) => { if (!r.stops.some((s) => s.id === "cafeage")) return `코스: ${names(r)}`; },
  })),
  ...["노을 보고 싶은데 카페는 싫어요", "노을 보고 싶어요. 카페 아게는 가봤어요"].map((text) => ({
    name: `노을을 말해도 카페 아게를 넣지 않음: "${text}"`,
    src: "2026-12-15 위 규칙이 거절·다녀온 곳보다 앞서지 않게",
    text,
    check: (r) => { if (r.stops.some((s) => s.id === "cafeage")) return `코스: ${names(r)}`; },
  })),
  ...["할머니가 무릎이 아파요. 바다 보고 싶어요", "임산부예요. 액티비티 하고 싶어요", "We have a baby stroller and want cafes", "和父母一起来的，不想走太多路，想看海"].map((text) => ({
    name: `몸이 힘든 손님에게는 짚라인을 추천하지 않음: "${text}"`,
    src: "2026-12-15 사용자 요청 '짚라인은 몸이 힘든 관광객에게는 추천하지마' (js/09-engine.js careNo)",
    text,
    check: (r) => { if (!r.a.care) return "배려가 꺼져 있음"; if (r.stops.some((s) => s.id === "zipline")) return `코스: ${names(r)}`; },
  })),
  {
    name: "몸이 힘든 손님: 카페 아게는 추천 후보(엘리베이터 있음), 짚라인은 직접 말했을 때만. 다른 손님은 짚라인 그대로. AI 기항지 팀도 뺌",
    src: "2026-12-15 사용자 요청",
    code: `(()=>{setCruiseDate("2027-01-01");const z=findPlace("zipline"),c=findPlace("cafeage"),f=(a)=>{state.a={...blankA(),comp:"couple",interests:["view"],...a};return [score(z)>0,score(c)>0]};
      return JSON.stringify([f({care:true}),f({care:true,want:["zipline"]}),f({}),teamBlock(z,{tired:true}),teamBlock(c,{mob:true}),teamBlock(z,{}),["ko","en","ja","zh"].every(l=>careNote&&CARE_SUNSET[l])])})()`,
    expect: `[[false,true],[true,true],[true,true],"hard",null,null,true]`,
  },
  ...["카페 아게 가고 싶어요", "스릴온더머그 가고 싶어요", "친구랑 왔어요. 아게 카페에서 노을 보고 싶어요"].map((text) => ({
    name: `카페 아게를 이름으로 말하면 코스에 넣음: "${text}"`,
    src: "2026-12-15 사용자 요청 '노을 맛집 카페 장소 추가해줘' (js/02-places.js cafeage)",
    text,
    check: (r) => { if (!r.stops.some((s) => s.id === "cafeage")) return `코스: ${names(r)}`; },
  })),
  ...["카페 아게 빼고 카페 추천해 주세요", "아게다시도후 먹고 싶어요"].map((text) => ({
    name: `카페 아게를 넣지 않음: "${text}"`,
    src: "2026-12-15 빼 달라는 말, 다른 말 속의 '아게'",
    text,
    check: (r) => { if (r.stops.some((s) => s.id === "cafeage") && !/도후/.test(text)) return `코스: ${names(r)}`; if (/도후/.test(text) && (r.a.want || []).includes("cafeage")) return "콕 집은 곳으로 읽음"; },
  })),
  {
    name: "스탬프: 짚라인·카페 아게(같은 건물)는 저절로 안 찍히고 둘 중 누른 곳만. 흰여울 쪽 버튼과 섞이지 않음",
    src: "2026-12-15 카페 아게 추가 (js/20-stamp.js STAMP_PAIRS)",
    code: `(()=>{const keep=stampData,ids=()=>stampData.s.map(x=>x.id).join("+")||"-",ask=()=>stampAskList().map(p=>p.id).join("+")||"-";
      try{stampData={d:stDay(),on:true,s:[]};const o=[];stampAt(COORD.cafeage,10);o.push(ids(),ask());stampAt(null,0,"cafeage");o.push(ids(),ask());
        stampData={d:stDay(),on:true,s:[]};stampAt(COORD.heilleu,10);o.push(ask());stampAt(COORD.zipline,10);o.push(ask());
        stampData={d:stDay(),on:true,s:[],near:5};o.push(ask());stampAt(null,0,"badashop");o.push(stampData.s[0].at);return o.join()}
      finally{stampData=keep;stampSave()}})()`,
    expect: "-,zipline+cafeage,cafeage,zipline,heilleu+badashop,heilleu+badashop+zipline+cafeage,heilleu+badashop,5",
  },

  // ---------- 2026-12-15 점검: 어린아이 짚라인·내리는 시각·할랄·배에서 먹는 말 ----------
  ...["4살 딸이랑 왔어요. 바다 보고 싶어요", "with our 3 year old toddler, sea view", "带着5岁的孩子，想看海", "5歳の子どもと来ました。海が見たい", "아이랑 왔어요. 체험하고 싶어요", "5살이랑 12살 아이랑 왔어요. 바다 보고 싶어요"].map((text) => ({
    name: `어린아이가 있으면 짚라인을 추천하지 않음: "${text}"`,
    src: "2026-12-15 점검, 사용자 승인 (30kg부터 탈 수 있음, js/09-engine.js score)",
    text, hours: 300,
    check: (r) => { if (r.a.comp !== "family") return `동행이 ${r.a.comp}`; if (r.stops.some((s) => s.id === "zipline")) return `코스: ${names(r)}`; },
  })),
  {
    name: "짚라인: 열 살 이상 아이뿐이거나 손님이 직접 말하면 후보로 남김",
    src: "2026-12-15 점검 (js/07-ai.js kidsBig)",
    code: `JSON.stringify(["15살 아들이랑 왔어요","with our teenagers","12살, 14살 아이들이랑","中学生の息子と来ました","带着13岁的孩子","12살 5살 아이랑","초등학생 아들이랑","아기랑 중학생 딸이랑","kids aged 5 and 12 years old","아이랑 왔어요","우리 아이는 9살이에요"].map(kidsBig))`,
    expect: "[true,true,true,true,true,false,false,false,false,false,false]",
  },
  {
    name: "아이랑 와서 짚라인을 직접 말하면 넣음",
    src: "2026-12-15 점검",
    text: "아이랑 왔는데 짚라인 타고 싶어요",
    check: (r) => { if (!r.stops.some((s) => s.id === "zipline")) return `코스: ${names(r)}`; },
  },
  {
    name: "추운 날이라도 짚라인을 타고 싶다고 하면 넣음",
    src: "2026-12-22 제보 \"짚라인 타고싶다고 했는데 추천을 안 해줌\" (12월은 거의 매일 cold, js/09-engine.js WX_BLOCK)",
    text: "짚라인 타고싶어요", hours: 300, weather: "cold",
    check: (r) => { if (!r.stops.some((s) => s.id === "zipline")) return `코스: ${names(r)}`; },
  },
  ...[["짚라인 타고싶어요", "rain"], ["ジップラインに乗りたい", "cold"], ["我想玩滑索", "cold"], ["I want to ride the zipline", "rain"]].map(([text, weather]) => ({
    name: `날씨로 빠지는 날이라도 짚라인을 콕 집어 말하면 넣음 (${weather}): "${text}"`,
    src: "2026-12-22 사용자 결정 \"날씨로 빼는 게 맞지만 콕 집어 가고 싶다고 하면 넣어 줘\" (js/09-engine.js score, js/16c-custom-mood.js VISIT_ALIAS)",
    text, hours: 300, weather,
    check: (r) => { if (!r.a.want.includes("zipline")) return `콕 집은 곳: ${r.a.want}`; if (!r.stops.some((s) => s.id === "zipline")) return `코스: ${names(r)}`; },
  })),
  {
    name: "날씨 규칙: 말 안 하면 추운 날·비 오는 날 짚라인을 뺌, 콕 집으면 남김 (코스와 챗봇 모두)",
    src: "2026-12-22 사용자 결정 (js/09-engine.js score, js/18-team.js teamBlock opt.asked)",
    code: `(()=>{setCruiseDate("2027-01-01");const z=findPlace("zipline"),f=(w,a)=>{state.a={...blankA(),interests:["activity"],weather:w,...a};return score(z)>0};
      return JSON.stringify([f("cold"),f("rain"),f("cold",{want:["zipline"]}),f("rain",{want:["zipline"]}),teamBlock(z,{wx:"rain"}),teamBlock(z,{wx:"cold",asked:["zipline"]}),teamBlock(z,{wx:"rain",asked:["zipline"]})])})()`,
    expect: `[false,false,true,true,"rain",null,null]`,
  },
  {
    name: "배에서 내리는 시각 읽기 (한·영·일·중), 배가 떠나는 시각·돌아올 시각·영업시간은 아님",
    src: "2026-12-15 점검 (js/07b-ai-hours.js parseOffAt)",
    code: `JSON.stringify([["오후 2시에 내려요. 3시간 정도요","오후 1시에 나가서 5시까지 돌아올게요","2시부터 4시간 정도 놀 수 있어요","하선은 13시예요","두 시 반에 배에서 내려요","We get off the ship at 1pm, 3 hours","disembarking around 12:30","13時に下船します","下船は午後2時です","下午一点下船","下船时间是下午两点"].map(parseOffAt),
      ["배가 6시에 출발해요","6시에 출항해요","3시까지 돌아가야 해요","2시부터 여는 카페","3시간 정도 놀 수 있어요","The ship leaves at 6pm","back on the ship by 4pm","船は18時に出発","18時までに船に戻る","船下午六点出发","下午四点前要回到船上","내려서 3시간 놀아요","10시부터 18시까지 여는 카페 가고 싶어요"].map(parseOffAt)])`,
    expect: "[[840,780,840,780,870,780,750,780,840,780,840],[null,null,null,null,null,null,null,null,null,null,null,null,null]]",
  },
  ...[["오후 2시에 내려요. 3시간 정도요", 840, 1020], ["We get off the ship at 1pm, 3 hours, cafes", 780, 960], ["13時に下船します。3時間、カフェ", 780, 960], ["오후 1시에 나가서 5시까지 돌아올게요. 카페 좋아해요", 780, 1020]].map(([text, from, to]) => ({
    name: `내리는 시각부터 코스를 짬: "${text}"`,
    src: "2026-12-15 점검, 사용자 승인: 11시에 출발해 13:43에 돌아오는 코스가 나왔음 (js/09-engine.js planWith)",
    text,
    check: (r) => { if (!r.stops.length || r.stops[0].at < from) return `첫 곳 ${r.stops[0]?.at}분`; if (r.end > to) return `복귀 ${r.end}분`; },
  })),
  ...["할랄 음식만 먹어요", "halal food only please", "무슬림이에요. 밥 먹고 싶어요", "ハラル料理が食べたい", "我是穆斯林，想吃饭", "할랄 한식 먹고 싶어요"].map((text) => ({
    name: `할랄: 확인된 식당이 없으니 식당을 넣지 않고 안내: "${text}"`,
    src: "2026-12-15 점검, 사용자 승인 (js/16c-custom-mood.js halalBlock)",
    code: `(async()=>{setCruiseDate("2027-01-01");state.aiText=${JSON.stringify(text)};await askAI();state.ship=CRUISES[0].id;state.a.hours=300;const r=plan();
      const bad=r.chosen.filter(p=>p.meal||p.id==="samjin"||(p.food&&!myIsCafeFood(foodById(p.id)||{}))).map(p=>p.id);
      return JSON.stringify([r.chosen.length>=3,bad,halalNote()!=="",moodClosedNote(),myTopItems("ko").length])})()`,
    expect: `[true,[],true,"",0]`,
  })),
  {
    name: "할랄: 아니라고 하면 그대로, 이름을 말한 식당은 남김, 안내 글 4개 언어",
    src: "2026-12-15 점검",
    code: `(async()=>{setCruiseDate("2027-01-01");const q=async t=>{state.aiText=t;await askAI();state.ship=CRUISES[0].id;return plan()};
      await q("저는 무슬림이 아니에요. 밥 먹고 싶어요");const a=halalNow();await q("할랄 아니어도 돼요. 밥 먹고 싶어요");const b=halalNow();
      const r=await q("무슬림인데 목장원은 가고 싶어요"),c=r.chosen.some(p=>p.moodKey==="목장원"),n=["ko","en","ja","zh"].map(l=>{state.lang=l;return halalNote()});state.lang="ko";
      return JSON.stringify([a,b,c,new Set(n).size])})()`,
    expect: "[false,false,true,4]",
  },
  ...["점심은 배에서 먹고 나가요. 바다 보고 싶어요", "점심 먹고 나갈 거예요. 사진 찍고 싶어요", "밥은 크루즈에서 먹을 거예요. 바다 보고 싶어요", "昼食は船で食べます。海が見たい", "午饭在船上吃，想看海", "We'll eat before we get off. Photo spots please"].map((text) => ({
    name: `배에서 먹는다는 말은 음식 관심사가 아님: "${text}"`,
    src: "2026-12-15 점검, 사용자 승인 (js/07-ai.js stripAte)",
    text, hours: 240,
    check: (r) => { if (r.a.interests.includes("food")) return `관심사 ${r.a.interests}`; },
  })),
  ...["배에서 내려서 밥 먹고 싶어요", "배에서 내리면 회 먹을 거예요", "조개구이 먹고 카페 갈 거예요", "점심은 배에서 먹고 저녁은 맛집에서 먹고 싶어요"].map((text) => ({
    name: `내려서 먹는다는 말은 그대로 음식: "${text}"`,
    src: "2026-12-15 점검",
    text,
    check: (r) => { if (!r.a.interests.includes("food")) return `관심사 ${r.a.interests}`; },
  })),
  // ---------- 화면 ----------
  {
    name: "영·일·중 화면에서 화장실 지도 핀 이름이 그 나라 말로 나옴 (한국어 화면은 한국어 그대로)",
    src: "2026-12-22 피드백 '각국 언어로 바꿔도 부분마다 한국어로 나와' — 핀 이름표·말풍선이 공공데이터 한국어 이름만 씀 (js/13b-toilets.js wcLabel)",
    code: `(()=>{const w={n:"흰여울문화마을",open:""},o=state.lang,r=["ko","en","ja","zh"].map(l=>{state.lang=l;return wcLabel(w)});state.lang=o;return JSON.stringify(r)})()`,
    expect: `["흰여울문화마을","Huinnyeoul Culture Village","白瀬文化村","白滩文化村"]`,
  },
  {
    name: "영·일·중 화면에서 약도의 '남포·광복'·'영도' 글자가 그 나라 말로 나옴",
    src: "2026-12-22 피드백 '부분마다 한국어로 나와' (js/10-map.js 약도 글자)",
    code: `JSON.stringify(["ko","en","ja","zh"].map(l=>[MAPT[l].nampo,MAPT[l].yd]))`,
    expect: `[["남포·광복","YEONGDO 영도"],["Nampo","YEONGDO"],["南浦・光復","YEONGDO 影島"],["南浦·光复","YEONGDO 影岛"]]`,
  },
  {
    name: "화면 맨 아래 도고 인스타그램 링크 글자가 언어마다 바뀜",
    src: "2026-12-22 피드백 '부분마다 한국어로 나와' — index.html .dg-foot 글자가 한국어로 고정 (js/18f-dokgo-fab.js DG_FOOT_T)",
    code: `JSON.stringify(["en","ja","zh"].map(l=>/[가-힣]/.test(DG_FOOT_T[l].name+DG_FOOT_T[l].aria)))`,
    expect: `[false,false,false]`,
  },
  {
    name: "일정 탭 장소 추가: 목록에서 흰여울문화마을을 고르고 머무는 시간 칸에 30을 쓰면 30분으로 들어감(기본 50분 아님). 칸을 안 고치면 그 장소 기본 시간",
    src: "2026-12-21 제보 '흰여울 문화마을 머무는 시간 30분으로 추가해도 자동으로 50분으로 바뀌어서 일정에 등록돼' (js/12-result.js edAddPlan)",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.dwell={};
      const ids=plan().chosen.map(p=>p.id).filter(id=>id!=="huinnyeoul"),dw=()=>plan().sim.stops.find(x=>x.p.id==="huinnyeoul")?.dw;
      let x=edAddPlan(ids,1,"huinnyeoul","30");state.route=x.route;state.dwell=x.dwell;const a=dw();
      state.dwell={huinnyeoul:90};x=edAddPlan(ids,1,"huinnyeoul",String(findPlace("huinnyeoul").dwell));state.route=x.route;state.dwell=x.dwell;const b=dw();
      state.route=null;state.dwell={};return JSON.stringify([a,b,addPanelHTML({chosen:[]},0).includes('value="'+PLACES[0].dwell+'"')])})()`,
    expect: `[30,50,true]`,
  },
  {
    name: "날씨 예보를 못 불러오면 몇 분 뒤 다시 불러옴 (새로고침 안 해도 됨)",
    src: "2026-12-14 사용자 제보 'Run workflow 했는데도 안 되네' — 처음 한 번만 불러와서 실패가 계속 남음 (js/15-weather.js loadWeather)",
    code: `(async()=>{
      const q=[];setTimeout=(f,ms)=>{q.push([f,ms]);return q.length};
      fetch=()=>Promise.reject(new Error("off"));
      wxState="idle";await loadWeather();
      const st1=wxState,retry=q.find(([,ms])=>ms>=60e3&&ms<=10*60e3);
      fetch=()=>Promise.resolve({ok:true,json:async()=>({updated:new Date().toISOString(),hourly:{}})});
      if(retry)await retry[0]();
      return JSON.stringify([st1,!!retry,wxState]);
    })()`,
    expect: `["fail",true,"ok"]`,
  },
  {
    name: "새벽·밤에만 오는 비는 비 오는 날로 치지 않음, 육지에 있는 시간에 오면 비",
    src: "2026-12-15 비가 0~3시뿐인데 하루 종일 실내 코스 (js/15-weather.js wxSummary)",
    code: `(()=>{
      setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;const c=CRUISES[0],D=state.cdate,pad=n=>String(n).padStart(2,"0");
      const on=Math.floor((c.arr+DEPART_AFTER)/60),off=Math.ceil((c.dep-RETURN_BEFORE)/60);
      const f=(...wet)=>{const hourly={};for(let h=0;h<24;h++){const r=wet.includes(h);hourly[D+"T"+pad(h)+":00"]={t:15,w:2,p:r?60:20,mm:r?2:0,pty:r?1:0}}
        WXJ={hourly,daily:{}};WXNOW=null;wxState="ok";return wxSummary().cat};
      return JSON.stringify([f(),f(0,1,2,3),f(off+1),f(on),f(off-1),f(13)]);
    })()`,
    expect: `["sun","sun","sun","rain","rain","rain"]`,
  },
  {
    name: "날씨 예보 갱신이 하루쯤 늦어도 받아 둔 예보를 씀, 이틀 넘게 멈추면 쓰지 않음",
    src: "2026-12-15 사용자 제보 '날씨 반영 안 된대' — Actions 예약 실행이 13~18시간씩 비어 12시간 기준에 걸림 (js/15-weather.js WX_STALE)",
    code: `(async()=>{
      setTimeout=()=>0;state.cdate=kstToday();const out=[];
      for(const h of [1,13,18,30,49]){
        fetch=()=>Promise.resolve({ok:true,json:async()=>({updated:new Date(Date.now()-h*3600e3).toISOString(),hourly:{[kstToday()+"T12:00"]:{t:10,w:2,p:80,mm:2,pty:1}}})});
        WXJ=null;wxState="idle";state.a={...blankA()};await loadWeather();applyAutoWeather();out.push(state.a.weather);
      }
      return JSON.stringify(out);
    })()`,
    expect: `["rain","rain","rain","rain",null]`,
  },
  {
    name: "맛집·장소 탭: 맞춤 탭에 있던 장소(풍경·문화·액티비티·쇼핑, 맛집 목록에 없는 음식·카페)를 고를 수 있음",
    src: "2026-12-10 사용자 제보 '이전 맞춤에 있었던 액티비티 등이 들어가지 않았다' (js/16h-place-pick.js)",
    code: `JSON.stringify([ppList("p_activity").map(p=>p.id).sort(),ppList("p_view").length,ppList("p_culture").length,ppList("p_beauty").length,
      ppList("p_market").map(p=>p.id).sort(),ppList("sea").map(p=>p.id),ppList("snack").map(p=>p.id),ppList("cafe").map(p=>p.id).sort(),ppList("kr").length,TABT.ko.food])`,
    expect: `[["dongsam","taejongdae","zipline"],4,4,4,["bongnae","namhang"],["gamji"],["samjin"],["cafeage","heilleu"],0,"🍜 맛집·장소"]`,
  },
  {
    name: "시연용 광고(제휴) 가게 9곳은 보이지 않음 (맛집·장소 탭 노란 칸, 지도 별 모두)",
    src: "2026-12-10 사용자 요청 '시연 다 없애줘' → 광고 가게만 (js/10e-no-ads.js)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};state.myPick=[];state.lang="ko";state.foodCat="sea";
      const r=plan(),h=foodHTML(r);
      JSON.stringify([ADS.length,state.adsOn,h.includes("fdad"),h.includes("data-adgo"),adsSvg(r)])`,
    expect: `[0,false,false,false,""]`,
  },
  {
    name: "맛집·장소 탭: '전체' 버튼 없음, 처음엔 첫 분류가 골라져 있음",
    src: "2026-12-10 사용자 요청 '전체 탭도 없애줘 카테고리로 다 나눠놨으니까' (js/16h-place-pick.js)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};state.myPick=[];state.lang="ko";state.foodCat="all";
      const h=foodHTML(plan()),first=(h.match(/data-fc="([^"]+)"/)||[])[1];
      JSON.stringify([h.includes('data-fc="all"'),state.foodCat===first,h.includes('data-fc="'+first+'" aria-pressed="true"')])`,
    expect: "[false,true,true]",
  },
  {
    name: "맛집·장소 탭 제목: '영도 맛집 n곳' → '영도 장소 n곳' (맛집 + 장소, 겹치는 곳은 한 번만)",
    src: "2026-12-10 사용자 요청 (js/16h-place-pick.js ppTitle)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};state.myPick=[];state.lang="ko";state.foodCat="cafe";
      const h=foodHTML(plan()),sum=[...h.matchAll(/data-fc="[^"]+" aria-pressed="(?:true|false)">[^<]*?(\\d+)<\\/button>/g)].reduce((s,m)=>s+ +m[1],0);
      const title=+(ppTitle().match(/\\d+/)||[0])[0];
      JSON.stringify([title===sum,title>FOOD.length,(h.match(/<strong>[^<]*모모스/g)||[]).length<=1])`,
    expect: "[true,true,true]", // 2026-12-16: 코스가 동전으로 바뀌면 카페 칸에 보이는 가게도 바뀌어서 "두 번 나오지 않음"만 봄
  },
  {
    name: "맛집·장소 탭 카페: 영도 장소(카페 아게·헤일르)가 따로 칸 없이 맛집 목록에 섞이고, 'n곳 더 보기'가 장소까지 셈",
    src: "2026-12-22 사용자 질문 '카페 보면 영도 장소랑 6곳 더보기는 뭐야?' → 한 목록으로 (js/16h-place-pick.js foodHTML)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};state.myPick=[];state.lang="ko";state.foodCat="cafe";state.foodMore=false;
      const r=plan(),n=FOOD.filter(f=>fcatTab(f.c)==="cafe").length,pl=ppList("cafe").length;
      const lists=h=>{const at=h.lastIndexOf('<ol class="flist">');return h.slice(at,h.indexOf("</ol>",at))};
      const h1=foodHTML(r),c1=(lists(h1).match(/<li class="fd/g)||[]).length,more=(h1.match(/(\\d+)곳 더 보기/)||[])[1];
      state.foodMore=true;const h2=foodHTML(r),l2=lists(h2);
      JSON.stringify([h1.includes("pphead"),h1.includes("영도 장소</h3>"),c1===Math.min(8,n+pl),+more===n+pl-8,(l2.match(/<li class="fd/g)||[]).length===n+pl,l2.includes('data-fpick="cafeage"')&&l2.includes('data-fpick="heilleu"'),h2.includes(">접기</button>")])`,
    expect: "[false,false,true,true,true,true,true]",
  },
  {
    name: "맛집·장소 탭 장소 분류(액티비티): 제목 + 장소 카드, 빈 맛집 목록은 없음",
    src: "2026-12-22 한 목록으로 합치면서 장소 분류 화면이 그대로인지 (js/16h-place-pick.js foodHTML)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};state.myPick=[];state.lang="ko";state.foodCat="p_activity";
      const h=foodHTML(plan());
      JSON.stringify([h.includes('<ol class="flist"></ol>'),h.includes('class="pphead"'),(h.match(/data-fpick=/g)||[]).length,h.includes('id="foodMore"')])`,
    expect: "[false,true,3,false]",
  },
  {
    name: "맛집·장소 탭: 맛집 목록에 같은 가게가 있는 장소(30m 안, 둘 다 식당·카페)는 한 번만 — 피아크·모모스·해녀촌",
    src: "2026-12-10 사용자 제보 '모모스가 카페 칸에 두 번' (js/16h-place-pick.js ppInFood)",
    code: `JSON.stringify(PLACES.filter(ppInFood).map(p=>p.id).sort())`,
    expect: `["haenyeo","momos","peak"]`,
  },
  {
    name: "리롤·경로 수정 뒤 관심사·동행을 바꾸면 고친 경로를 비우고 새로 짬, 안 바꾸면 그대로",
    src: "2026-12-10 사용자 제보 '카테고리 동선을 바꿨는데 실시간 적용이 안되는거 같은데' (js/12g-reroll.js rerollPrefCheck)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};
      state.route=["huinnyeoul","isongdo"];rerollPrefCheck();
      const same=rerollPrefCheck(),keep=!!state.route;
      state.a.interests=["food"];const ch1=rerollPrefCheck(),gone1=state.route===null;
      state.route=["huinnyeoul"];state.a.comp="couple";const ch2=rerollPrefCheck(),gone2=state.route===null;
      JSON.stringify([same,keep,ch1,gone1,ch2,gone2])`,
    expect: "[false,true,true,true,true,true]",
  },
  {
    name: "리롤: 식사·카페는 한 번씩(원래 코스보다 늘리지 않음), 직접 고른 곳만 있거나 빈 코스면 흐리게",
    src: "2026-12-10 사용자 요청 '음식은 음식 따로 카페는 카페 따로' → 2026-12-21 '선호도마다 최소 1곳 + 남는 시간은 다른 곳'으로 바뀜 (js/12g-reroll.js rerollPlan)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];
      state.a={...blankA(),comp:"solo",interests:["food","cafe","beauty","culture"]};const r=plan(),isCafe=p=>(p.tags||[]).includes("cafe");
      let meal1=true,cafe1=true,changed=0;
      for(let k=0;k<10;k++){const x=rerollPlan(r);if(!x)continue;changed++;
        if(x.route.filter(p=>p.meal).length>Math.max(1,r.chosen.filter(p=>p.meal).length))meal1=false;
        if(x.route.filter(isCafe).length>Math.max(1,r.chosen.filter(isCafe).length))cafe1=false}
      state.myPick=r.chosen.map(p=>p.id);const lockedAll=rerollHas(r);state.myPick=[];
      JSON.stringify([rerollHas(r),changed>0,meal1,cafe1,lockedAll,rerollHas({chosen:[]})])`,
    expect: "[true,true,true,true,false,false]",
  },
  {
    name: "리롤: 혼자·음식·카페·뷰티·문화인데 코스가 '이송도 전망대·다이소'뿐이어도 리롤됨 (풍경↔풍경, 뷰티↔뷰티)",
    src: "2026-12-10 사용자 제보 '혼자 크루즈 8시간 음식, 카페, 뷰티, 문화를 골랐는데 리롤이 안되었는지' (js/12g-reroll.js)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.myPick=[];
      state.a={...blankA(),comp:"solo",interests:["food","cafe","beauty","culture"],hours:480};
      state.route=["isongdo","daiso"];const r=plan();state.route=null;
      JSON.stringify([rerollHas(r),rerollKind(PLACES.find(p=>p.id==="daiso")),rerollKind(PLACES.find(p=>p.id==="isongdo"))])`,
    expect: `[true,"beauty","view"]`,
  },
  {
    name: "일정 탭 '추천 코스로 되돌리기': '다른 곳'을 눌렀으면 마지막으로 누른 코스로 돌아감 (안 눌렀으면 처음 추천). 고친 게 없으면 버튼 안 보임",
    src: "2026-12-22 사용자 요청 '일정탭 수정하다가 추천코스로 되돌리기 할 때 마지막으로 다른 곳 버튼을 누른 걸 기준으로 되돌려줘' (js/12g-reroll.js rerollKeep·rerollBack)",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.dwell={};state.legMode={};state.myPick=[];
      state.a={...blankA(),comp:"solo",interests:["food","cafe","culture"]};
      lastR=plan();rerollKeep();const noReroll=rerollBack();
      rerollRun();rerollKeep();lastR=plan();rerollRun();rerollKeep();lastR=plan();
      const last=state.route.join(),fresh=rerollIsBase();
      state.route=state.route.slice(0,-1);state.dwell={[state.route[0]]:90};const edited=!rerollIsBase();
      const back=rerollBack(),same=state.route&&state.route.join()===last,dw=Object.keys(state.dwell).length;
      state.route=null;state.dwell={};rerollKeep();const cleared=rerollBack();
      return JSON.stringify([noReroll,fresh,edited,back,same,dw,cleared])})()`,
    expect: `[false,true,true,true,true,0,false]`,
  },
  {
    name: "리롤 반복: 누를 때마다 안 나온 곳이 하나 이상 들어오고, 다 나오면 처음 추천 코스로 돌아간 뒤 다시 바뀜 (잠기지 않음)",
    src: "2026-12-14 사용자 제보 '다른곳 버튼을 누르니까 몇번 눌러지다가 잠기는데' → '반복이 되게 해달라' (js/12g-reroll.js rerollSeen)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];
      state.a={...blankA(),comp:"solo",interests:["food","cafe","beauty","culture"]};
      lastR=plan();const first=lastR.chosen.map(p=>p.id).join();
      const shown=new Set(lastR.chosen.map(p=>p.id));let noRepeat=true,back=false,k=0;
      for(;k<200;k++){
        const prev=new Set(lastR.chosen.map(p=>p.id));
        if(!rerollRun())break;
        lastR=plan();
        if(state.route===null){back=true;break}
        // 2026-12-21 관심사의 곳이 적으면(문화 네 곳) 이미 나온 곳을 다시 넣을 수 있게 바뀜 → 안 나온 곳이 하나라도 들어오는지 봄
        if(!lastR.chosen.some(p=>!prev.has(p.id)&&!shown.has(p.id)))noRepeat=false;
        for(const p of lastR.chosen)shown.add(p.id);
      }
      const same=lastR.chosen.map(p=>p.id).join()===first;
      const again=rerollHas(lastR)&&rerollRun()&&!!state.route;
      JSON.stringify([back,same,noRepeat,again,k>1])`,
    expect: "[true,true,true,true,true]",
  },
  {
    name: "리롤 시간: 출발 전엔 모두 바뀌고, 여행 중엔 지나간 곳은 그대로·앞으로 갈 곳만 바뀜(출발 시각 고정), 마지막 장소면 흐리게",
    src: "2026-12-14 사용자 요청 '11시에 누를 때와 15시에 누를 때 장소 차이… 앞으로 가야 하는 코스만 다른곳 버튼으로 수정' (js/12j-reroll-time.js)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;
      state.a={...blankA(),comp:"solo",interests:["food","cafe","beauty","culture"]};
      let NOW=600;nowMinOfCruiseDay=()=>NOW; // 10:00 (출발 전)
      lastR=plan();const start0=lastR.start,first=lastR.chosen.map(p=>p.id);
      // 출발 전: 여러 번 누르면 첫 장소도 바뀔 수 있음
      let firstChanged=false;
      for(let k=0;k<20;k++){if(!rerollRun())break;lastR=plan();if(lastR.chosen[0].id!==first[0])firstChanged=true}
      // 여행 중: 두 번째 장소에 머무는 시각 (뒤쪽 뷰티 3곳·삼진어묵은 원래 바꿀 후보가 없어 카페가 남게)
      // 다 돌면 처음 코스로 돌아가므로(js/12g-reroll.js) 20번째에 처음 코스면 한 번 더 눌러 바뀐 코스에서 봄 (후보 섞기가 무작위라 바퀴 길이가 매번 다름, 2026-12-16)
      if(!state.route)rerollRun();
      lastR=plan();const pinned=lastR.start===start0;
      NOW=lastR.sim.stops[1].at+1;lastR=plan();
      const keepStart=lastR.start===start0,past=lastR.chosen.slice(0,2).map(p=>p.id).join();
      let pastSame=true,futureChanged=false,neverReset=true;
      for(let k=0;k<30;k++){
        const before=lastR.chosen.map(p=>p.id);
        if(!rerollRun())break;
        if(!state.route){neverReset=false;break}
        lastR=plan();
        if(lastR.chosen.slice(0,2).map(p=>p.id).join()!==past)pastSame=false;
        if(lastR.chosen.slice(2).some((p,i)=>p.id!==before[i+2]))futureChanged=true;
      }
      // 마지막 장소에 있음 → 바꿀 곳 없음
      NOW=lastR.sim.stops[lastR.sim.stops.length-1].at+1;lastR=plan();
      const lastLocked=!rerollHas(lastR);
      JSON.stringify([firstChanged,pinned,keepStart,pastSame,futureChanged,neverReset,lastLocked,lastR.chosen.length>3])`,
    expect: "[true,true,true,true,true,true,true,true]",
  },
  {
    name: "스탬프: 찍은 곳은 코스·여권에 고정(도착 = 찍은 시각), 다른 곳은 그다음부터 바꾸고 여권 칸이 따라감, 추가한 가게도 찍힘",
    src: "2026-12-14 사용자 요청 '스탬프 찍은 곳은 지도에서도 스탬프에서도 빠지지 않게… 임의로 사용자가 코스를 짜면 스탬프도 찍힐 수 있게' (js/12j-reroll-time.js, js/20-stamp.js)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;
      state.a={...blankA(),comp:"solo",interests:["food","cafe","beauty","culture"]};
      const base=new Date("2027-01-01T00:00").getTime();let NOW=600;Date.now=()=>base+NOW*6e4;
      stampData={d:"2027-01-01",on:true,s:[]};
      lastR=plan();
      // 11:40에 첫 장소에 도착해 스탬프
      NOW=700;lastR=plan();const p0=lastR.chosen[0];
      const got=stampAt(stampLL(p0),0);
      lastR=plan();const fixed=!!state.route&&lastR.chosen[0].id===p0.id&&lastR.sim.stops[0].at===700;
      // 13:00에 "다른 곳"을 여러 번
      NOW=780;lastR=plan();
      let keep=true,changed=false,follow=true,customOk=true,customSeen=false,stay=true;
      for(let k=0;k<20;k++){
        const before=lastR.chosen.map(p=>p.id).join();
        if(!rerollRun())break;lastR=plan();
        if(lastR.chosen[0].id!==p0.id||lastR.sim.stops[0].at!==700)keep=false;
        if(lastR.chosen.map(p=>p.id).join()!==before)changed=true;
        const sl=ppSlots(),th=sl.map(b=>stampThemeOf(b.x));
        if(!(sl[0].x.id===p0.id&&sl[0].at))stay=false;
        // 여권 칸: 테마마다 하나, 안 찍은 칸은 지금 코스의 장소 (2026-12-21 테마 규칙)
        if(new Set(th).size!==th.length||sl.some(b=>!b.at&&!lastR.chosen.some(p=>p.id===b.x.id)))follow=false;
        const sp=new Set(stampSpots().map(p=>p.id));
        for(const p of lastR.chosen)if(p.custom&&!p.out){customSeen=true;if(!sp.has(p.id))customOk=false}
      }
      JSON.stringify([got&&got.id===p0.id,fixed,keep,changed,stay,follow,customSeen,customOk])`,
    expect: "[true,true,true,true,true,true,true,true]",
  },
  {
    name: "스탬프: 문 열 때까지 기다리는 곳에서 늦게 찍어도 도착 시각 = 찍은 시각 (바로 맞음)",
    src: "2026-12-14 사용자 요청으로 하루 흐름을 시험하다 발견: 12:40에 찍었는데 12:30✔로 나옴 (js/12j-reroll-time.js rrtStampStart)",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;
      state.a={...blankA(),comp:"friends",interests:["view","food","cafe"]};
      const base=new Date("2027-01-01T00:00").getTime();let NOW=700;Date.now=()=>base+NOW*6e4;
      stampData={d:"2027-01-01",on:true,s:[]};
      lastR=plan();const s0=lastR.sim.stops[0];
      NOW=s0.at+10;stampAt(stampLL(s0.p),5);
      lastR=plan();const at0=lastR.sim.stops[0].at;
      NOW+=60;lastR=plan();rerollRun();lastR=plan();
      JSON.stringify([at0===s0.at+10,lastR.sim.stops[0].p.id===s0.p.id&&lastR.sim.stops[0].at===s0.at+10])`,
    expect: "[true,true]",
  },
  {
    name: "리롤: 스탬프 시연(다 찍힌 여권)은 진짜로 다녀온 게 아니므로 '다른 곳'을 잠그지 않음",
    src: "2026-12-21 사용자 제보 '오늘날짜 20시 출발 크루즈로 선택했는데 다른곳이 안 눌러져' (js/12j-reroll-time.js rrtStampIdx)",
    code: `(()=>{const keepQ=location.search,keepT=stampDemoT;
      try{location.search="?stamp=full";stampDemoT=0;
      setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;
      state.a={...blankA(),comp:"solo",interests:["food","cafe","view","culture"],hours:150};
      lastR=plan();const r=lastR,demo=!!stampLoad().demo&&stampLoad().s.some(x=>r.chosen.some(p=>p.id===x.id));
      return JSON.stringify([demo,rrtStampIdx(r),rerollHas(r)])}
      finally{location.search=keepQ;stampDemoT=keepT;stampData=null}})()`,
    expect: "[true,-1,true]",
  },
  {
    name: "리롤: 고른 관심사마다 최소 1곳씩 넣고, 남는 시간은 관심사 밖 장소로 채움 (끝나고 1시간 반 넘게 비지 않거나 7곳)",
    src: "2026-12-21 사용자 요청 '다른 곳을 눌렀을 때 선호도 안에 있는 장소는 최소 1개씩, 남은 시간은 선호도를 선택하지 않은 장소 중에서 몇 곳' (js/12g-reroll.js rerollPlan)",
    code: `(()=>{const bad=[];let n=0,other=0;
      for(const [it,h] of [[["food","cafe","culture"],480],[["culture"],480],[["view","activity"],360],[["food","cafe"],null]])for(const d of ["2027-01-01","2027-01-09"]){
        setCruiseDate(d);state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;state.aiText="";
        state.a={...blankA(),comp:"solo",interests:it,hours:h};lastR=plan();
        for(let k=0;k<6;k++){if(!rerollRun())break;lastR=plan();if(!state.route)continue;n++;
          const ks=lastR.chosen.map(rerollKind),end=Math.min(lastR.allAboard,h?lastR.start+h:Infinity);
          const miss=it.map(x=>x==="photo"?"view":x).filter(x=>!ks.includes(x));
          if(miss.length)bad.push(it+" "+k+": "+miss+" 없음");
          if(lastR.chosen.length<ROUTE_MAX&&end-lastR.sim.end>90)bad.push(it+" "+k+": "+(end-lastR.sim.end)+"분 남음");
          if(ks.some(x=>!it.includes(x)))other++}}
      return JSON.stringify([n>20,other>0,bad])})()`,
    expect: "[true,true,[]]",
  },
  {
    name: "리롤: 누를 때마다 이름을 말하지 않은 곳은 모두 바뀜(바로 전 코스의 곳이 다시 안 나옴), 이름을 말한 곳은 그대로",
    src: "2026-12-21 사용자 요청 '특정 가게를 ai 질문하기에서 받지 않는 이상 다른 곳 버튼을 눌렀을 때 같은 곳을 계속 추천해 주지마' (js/12g-reroll.js rerollPlan)",
    code: `(async()=>{const stay=[],keep=[];
      for(const [txt,it] of [["",["food","cafe","beauty","culture"]],["",["cafe"]],["",["culture"]],["해녀촌 가고 싶어요",["food","view"]]]){
        setCruiseDate("2027-01-01");state.route=null;state.myPick=[];state.rerollPin=null;state.aiText=txt;if(txt)await askAI();
        state.ship=CRUISES[0].id;state.a={...state.a,interests:it,hours:null};lastR=plan();
        for(let k=0;k<8;k++){const prev=lastR.chosen.map(p=>p.id);if(!rerollRun())break;lastR=plan();if(!state.route)continue;
          // 관심사의 곳이 바로 전 코스에 다 들어 있었으면(문화 네 곳) 한 곳은 다시 나올 수 있음
          const only=k=>it.includes(k)&&PLACES.filter(q=>rerollKind(q)===k&&score(q)>0).every(q=>prev.includes(q.id));
          for(const p of lastR.chosen)if(prev.includes(p.id)&&!rerollLocked(p)&&!only(rerollKind(p)))stay.push(it+": "+p.id);
          if(txt&&!lastR.chosen.some(p=>p.id==="haenyeo"))keep.push(k)}}
      return JSON.stringify([stay,keep])})()`,
    expect: "[[],[]]",
  },
  {
    name: "리롤: '소품샵'이면 관심사는 쇼핑, 바다상점과 미피카페 중 한 곳만 넣고 누를 때마다 번갈아 넣음(4개 언어). 두 곳 이름을 말하면 둘 다 그대로",
    src: "2026-12-21 사용자 요청 '소품샵이라는 키워드가 들어왔을 때 선호도는 쇼핑으로 넣고 바다상점이나 미피카페 두 군데 중 하나로, 다른 곳 버튼 누르면 두 군데 돌아가면서' (js/16c-custom-mood.js souvSide, js/12g-reroll.js rerollPlan)",
    code: `(async()=>{const go=async(txt,n)=>{setCruiseDate("2027-01-01");state.route=null;state.myPick=[];state.rerollPin=null;state.aiText=txt;await askAI();
        state.ship=CRUISES[0].id;state.a.hours=480;lastR=plan();const seen=[lastR.chosen.map(p=>p.moodKey||p.id)];
        for(let k=0;k<n;k++){if(!rerollRun())break;lastR=plan();seen.push(lastR.chosen.map(p=>p.moodKey||p.id))}return seen};
      const side=v=>v.includes("badashop")&&!v.includes("미피카페 부산")?"B":v.includes("미피카페 부산")&&!v.includes("badashop")?"M":"x";
      const out=[];
      for(const x of ["가족이랑 소품샵 가고 싶어요","I want to visit a gift shop","雑貨屋に行きたい","想去杂货店"]){const s=(await go(x,5)).map(side).join("");
        out.push(state.a.interests.includes("beauty")&&/^(BM|MB)+[BM]?$/.test(s)?"ok":x+" "+s)}
      const both=await go("가족이랑 미피카페랑 바다상점 가고 싶어요",3);
      return JSON.stringify([out,both.every(v=>v.includes("badashop")&&v.includes("미피카페 부산"))])})()`,
    expect: `[["ok","ok","ok","ok"],true]`,
  },
  {
    name: "리롤: '쇼핑하고 싶어요'면 누를 때마다 롯데백화점 한 곳만, 아니면 다른 쇼핑 장소 두 곳",
    src: "2026-12-21 사용자 요청 '쇼핑하고 싶어요 했을 때 2번 3번 4번 n번 모두 롯데백화점은 하나만 넣어주고 그 외의 장소들을 두 곳씩' (js/12g-reroll.js rerollPlan)",
    code: `(async()=>{const R=seeded;let sid="";const bad=[];let n=0,lotte=0;
      try{seeded=k=>R(sid+k);
        for(const [x,h] of [["쇼핑하고 싶어요",480],["쇼핑하고 싶어요",360],["쇼핑하고 맛있는 거 먹고 싶어요",480],["I want to go shopping",null]])for(const t of ["a","b"]){
          sid=t;setCruiseDate("2027-01-01");state.route=null;state.myPick=[];state.rerollPin=null;state.aiText=x;await askAI();state.ship=CRUISES[0].id;state.a.hours=h;lastR=plan();
          for(let k=1;k<=8;k++){if(!rerollRun())break;lastR=plan();if(!state.route)continue;n++;
            const sh=lastR.chosen.filter(isShopPlace).map(p=>p.moodKey||p.id);if(sh.includes("lotte"))lotte++;
            if(sh.includes("lotte")?sh.length!==1:sh.length!==2)bad.push(x+" "+(h/60||"")+"h "+k+"번: "+sh)}}}
      finally{seeded=R}
      return JSON.stringify([n>30,lotte>0,bad])})()`,
    expect: "[true,true,[]]",
  },
  {
    name: "쇼핑 장소 수: 쇼핑을 골랐으면 롯데백화점 한 곳만 또는 다른 쇼핑 두 곳까지, 안 골랐으면 한 곳까지. 미피카페는 카페이면서 쇼핑. '다른 곳'을 누르면 다른 쇼핑 장소로",
    src: "2026-12-21 사용자 요청 '미피카페는 쇼핑과 카페 두 군데로', '쇼핑은 선호도로 선택되면 롯데백화점만 넣거나 두 군데, 그 외에는 한 군데만, 다른 곳 누르면 다른 쇼핑 장소' (js/09-engine.js shopRoom)",
    code: `(()=>{const R=seeded;let sid="";const bad=[],shops=new Set();let n=0;
      const chk=(v,beauty,tag)=>{const sh=v.filter(isShopPlace);if(beauty?(sh.length>2||sh.length>1&&sh.some(p=>p.id==="lotte")):sh.length>1)bad.push(tag+": "+sh.map(p=>p.moodKey||p.id))};
      try{seeded=k=>R(sid+k);
        for(const it of [["beauty"],["beauty","food"],["food","cafe"],["culture"],[]])for(let k=0;k<6;k++){
          sid="s"+n;n++;setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.myPick=[];state.rerollPin=null;state.aiText="";
          state.a={...blankA(),comp:"solo",interests:it,hours:k%2?480:null};lastR=plan();chk(lastR.chosen,it.includes("beauty"),it+" 처음");
          for(let j=0;j<4;j++){const prev=lastR.chosen.filter(isShopPlace).map(p=>p.id);if(!rerollRun())break;lastR=plan();chk(lastR.chosen,it.includes("beauty"),it+" 다른 곳");
            if(it.join()==="beauty"&&state.route)for(const p of lastR.chosen.filter(isShopPlace))if(!prev.includes(p.id))shops.add(p.moodKey||p.id)}}}
      finally{seeded=R}
      const m=FOOD.find(f=>f.n==="미피카페 부산"),mo=courseFoodObj(m,0,null);
      state.a={...blankA(),interests:["beauty"]};
      return JSON.stringify([bad,shops.size>=3,isShopPlace(mo),mo.tags.includes("cafe")&&mo.tags.includes("beauty"),rerollKindsOf(mo)])})()`,
    expect: `[[],true,true,true,["cafe","beauty"]]`,
  },
  {
    name: "소품샵·gift shop·lifestyle store(일본어·중국어도)는 쇼핑(뷰티) 관심사",
    src: "2026-12-21 사용자 요청 '소품샵, gift shop, lifestyle store, 동일한 일본어와 중국어는 쇼핑 선호도에 넣어' (js/07-ai.js KW.interests.beauty)",
    code: `JSON.stringify(["소품샵 가고 싶어요","소품 가게 구경","I want a gift shop","any lifestyle stores?","雑貨屋に行きたい","ギフトショップ","想去杂货店","礼品店在哪","生活杂货店"].filter(x=>!parseLocal(x).a.interests.includes("beauty")))`,
    expect: "[]",
  },
  {
    name: "AI가 '유명한 곳'에 문화·예술을 지어내도 관심사를 잡지 않고 질문으로 물어봄 (글에 있는 관심사는 남김)",
    src: "2026-12-20 사용자 제보 '영도에서 유명한 곳 알려줘에 문화예술이 잡혔어' (js/07-ai.js ANY_PLACE)",
    code: `(async()=>{const out=[];
      const ask=async(txt,ints)=>{askProxy=async()=>({nat:null,comp:null,interests:ints,ship:null,moods:[],picks:[FOOD[0].n],note:"문화를 즐기는 하루"});
        state.aiText=txt;await askAI();out.push(state.a.interests.join("+")+(aiMissing().includes("interests")?"?":""))};
      await ask("영도에서 유명한 곳 알려줘",["culture"]);
      await ask("What are the famous places in Yeongdo?",["culture","view"]);
      await ask("影島で有名な場所を教えて",["culture"]);
      await ask("影岛有名的地方",["culture"]);
      await ask("유명한 박물관이랑 유명한 곳 알려줘",["culture"]);
      await ask("유명한 전시 보고 싶어요",["culture"]);
      return JSON.stringify([out.slice(0,4),out[4].startsWith("culture"),out[5].startsWith("culture")])})()`,
    expect: '[["?","?","?","?"],true,true]',
  },
  {
    name: "술 옆의 '한 잔'은 카페가 아님: AI가 카페를 넣어도 뺌 (커피 한 잔은 카페 그대로)",
    src: "2026-12-22 사용자 제보 '어묵은 싫고 소주 한 잔 하고 싶다에 선호도에 카페가 잡힘' (js/07-ai.js ALC_CUP)",
    code: `(async()=>{const out=[];
      const ask=async(txt)=>{askProxy=async()=>({nat:null,comp:null,interests:["food","cafe"],ship:null,moods:["soju","dessert"],picks:[],note:""});
        state.aiText=txt;await askAI();out.push(state.a.interests.includes("cafe"))};
      for(const x of ["어묵은 싫고 소주 한 잔 하고 싶다","맥주 한잔 하고 싶어요","막걸리 두 잔","한 잔 술이 생각나요","I want a glass of wine","ビールを一杯飲みたい","想喝一杯啤酒"])await ask(x);
      for(const x of ["커피 한 잔 하고 싶어요","소주 한 잔 하고 카페도 가고 싶어요"])await ask(x);
      state.aiText="";return JSON.stringify(out)})()`,
    expect: "[false,false,false,false,false,false,false,true,true]",
  },
  {
    name: "술 + 잔은 음식만: AI가 카페 가게를 골라(picks) 와도 카페가 다시 붙지 않음",
    src: "2026-12-22 사용자 제보 '어묵은 싫어 소주 한 잔 원해 라고 했는데 선호도에 카페' (js/07-ai.js cupRule)",
    code: `(async()=>{const out=[];
      const ask=async(txt)=>{askProxy=async()=>({nat:null,comp:null,interests:["food","cafe"],ship:null,moods:["soju"],picks:FOOD.filter(f=>myIsCafeFood(f)).slice(0,2).map(f=>f.n),note:""});
        state.aiText=txt;await askAI();out.push(state.a.interests.slice().sort().join("+"))};
      for(const x of ["어묵은 싫어 소주 한 잔 원해","맥주 한잔 하고 싶어요","소주 한 잔 하고 카페도 가고 싶어요"])await ask(x);
      state.aiText="";return JSON.stringify(out)})()`,
    expect: '["food","food","cafe+food"]',
  },
  {
    name: "술 아닌 음료 + 잔은 카페: 주스·아메리카노·우유·밀크티 한 잔 (4개 언어). 그냥 '한잔'과 술 + 잔은 음식",
    src: "2026-12-22 사용자 요청 '잔 앞에 소주·맥주·술 같은 알코올이 있으면 음식, 그 외의 음료는 다 카페로' (js/07-ai.js SOFT_CUP, js/16c-custom-mood.js KW_NOT_BEFORE)",
    code: `(async()=>{const out=[];
      for(const x of ["주스 한 잔 마시고 싶어","아메리카노 두 잔","우유 한 잔","밀크티 한잔 하고 싶어","a glass of juice","一杯奶茶","ジュースを一杯",
        "한잔 하고 싶어","어묵은 싫어 소주 한 잔 원해","소주 한 잔 하고 주스 한 잔","주스 한 잔 하고 국밥 먹고 싶어","소주 한 잔 하고 차 타고 갈래요"]){
        state.aiText=x;await askAI();out.push(state.a.interests.slice().sort().join("+"))}
      state.aiText="";return JSON.stringify(out)})()`,
    expect: '["cafe","cafe","cafe","cafe","cafe","cafe","cafe","food","food","cafe+food","cafe+food","food"]',
  },
  {
    name: "술 아닌 음료 + 잔에 AI가 음식·술을 붙여도 카페만 (다른 음식 말이 없을 때)",
    src: "2026-12-22 사용자 요청 (js/07-ai.js cupRule)",
    code: `(async()=>{const out=[];
      const ask=async(txt)=>{askProxy=async()=>({nat:null,comp:null,interests:["food"],ship:null,moods:["drink"],picks:FOOD.filter(f=>!myIsCafeFood(f)).slice(0,2).map(f=>f.n),note:""});
        state.aiText=txt;await askAI();out.push(state.a.interests.slice().sort().join("+")+"/"+state.aiMood.moods.join())};
      for(const x of ["주스 한 잔 마시고 싶어","에이드 한 잔 원해","주스 한 잔 하고 회 먹고 싶어"])await ask(x);
      state.aiText="";return JSON.stringify(out)})()`,
    expect: '["cafe/","cafe/","cafe+food/raw"]',
  },
  {
    name: "지도 탭 스크롤: 지도가 줄어드는 도중에도 고정 판단이 바뀌지 않음 (떨림 방지)",
    src: "2026-12-08 사용자 제보 '스크롤 내릴 때 렉 걸리는 것처럼' (js/12d-map-sticky.js)",
    code: `JSON.stringify([...new Set([320,300,260,230].map(h=>mapStickyRoom({barTop:620,top:60,boxH:100+h,areaH:h,fullH:320,subH:50})))])`,
    expect: `[180]`,
  },

  {
    name: "AI 팀 배: 넓은 화면에서는 앱을 가리지 않고, 휴대폰에서는 화면 밖으로 나가지 않음",
    src: "2026-12-08 사용자 제보 'AI 팀 버튼이 지도와 내용을 가림' (js/18b-team-chat.js shipPos)",
    code: `JSON.stringify([320,390,560,600,768,1536].flatMap(vw=>["l","r"].map(side=>{
      const w=Math.min(440,vw),appL=(vw-w)/2,appR=appL+w,p=shipPos({side,y:1},{vw,appL,appR,y0:72,y1:500});
      const clear=p.left>=appR||p.left+SHIP_SIZE<=appL;
      return p.left>=0&&p.left+SHIP_SIZE<=vw&&p.top===500&&(!p.out||clear)&&(vw<600||clear)})).every(Boolean))`,
    expect: "true",
  },

  // ---------- AI 기항지 팀 (js/18-team.js) ----------
  {
    name: "챗봇 이름은 '도고' (영어 Dogo · 일본어 ドゴ · 중국어 多高): 대화창 제목, 배 버튼 '도고에게 말하기', 기다릴 때 '도고가 생각하고 있어요…'",
    src: "2026-12-21 사용자 요청 '챗봇이름 기항지팀 말고 도고로 바꿔줘', '도고에게 말하기, 도고가 생각하고 있어요 로' (js/18b-team-chat.js TEAMT.h·fabAria·busy)",
    code: `JSON.stringify(["ko","en","ja","zh"].map(l=>[TEAMT[l].h,TEAMT[l].fabAria,TEAMT[l].busy]))`,
    expect: `[["도고","도고에게 말하기","도고가 생각하고 있어요…"],["Dogo","Talk to Dogo","Dogo is thinking…"],["ドゴ","ドゴに話す","ドゴが考えています…"],["多高","告诉多高","多高正在思考…"]]`,
  },
  {
    name: "팀: '비 오고 다리 아파요' → 야외·계단은 빼고 쉴 곳을 넣고 기한 안에 복귀, 다녀온 곳은 그대로",
    src: "2026-12-08 사용자 요청",
    code: `(()=>{${TEAM_SET}
      const p=say("비 오고 다리 아파요","huinnyeoul").prop;if(!p)return "제안 없음";
      if(!teamApply(p))return "적용 실패";
      const r=plan(),ids=r.chosen.map(x=>x.id);
      if(ids[0]!=="huinnyeoul")return "다녀온 곳이 바뀜 "+ids;
      if(r.chosen.slice(1).some(x=>teamEnv(x)==="out"||x.stairs))return "야외·계단이 남음 "+ids;
      if(!p.rows[0].isNew)return "쉴 곳이 바로 다음이 아님";
      if(r.sim.end!==p.end)return "제안한 시각과 일정 시각이 다름 "+p.end+" "+r.sim.end;
      if(r.over)return "기한을 넘김";
      teamUndo();return plan().chosen.map(x=>x.id).join()===IDS.join()?"ok":"되돌리기 실패"})()`,
    expect: "ok",
  },
  {
    name: "팀: 크루즈 당일 여행 중이면 지금 있는 곳에서 지금 떠나는 것으로 계산",
    src: "2026-12-08 (엔진은 다녀온 곳까지 지금부터 다시 도는 것으로 계산함)",
    code: `(()=>{${TEAM_SET}
      nowMinOfCruiseDay=()=>15*60;lastR=plan();
      const b=say("다리 아파요","huinnyeoul");if(!b.prop||!teamApply(b.prop))return "제안 없음";
      const s=plan().sim.stops;
      return s[0].at+s[0].dw===900&&s[1].at>=900&&s[1].at<960?"ok":JSON.stringify(s.map(x=>[x.p.id,x.at,x.dw]))})()`,
    expect: "ok",
  },
  {
    name: "팀: 바로 돌아가도 늦는 시각이면 새 장소를 권하지 않고 복귀시킴",
    src: "2026-12-08",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      nowMinOfCruiseDay=()=>lastR.allAboard+10;
      const b=say("배고파요","huinnyeoul");return JSON.stringify([!!b.urgent,b.prop.ids.join()])})()`,
    expect: `[true,"huinnyeoul"]`,
  },
  {
    name: "팀: 카페가 싫다고 한 손님에게는 쉴 곳·비 피할 곳으로 카페를 권하지 않음, 지금 카페를 원하면 권함",
    src: "2026-12-08 fix-report 스킬로 발견, 사용자 요청 (js/18-team.js noCafe)",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      const cafe=b=>b.prop?b.prop.rest.filter(p=>p.tags.includes("cafe")||(foodById(p.id)&&myIsCafeFood(foodById(p.id)))).length:0;
      const q=(first,...talk)=>{state.aiText=first;state.aiMood={text:first,moods:[],neg:[],cafe:cafeCount(first)};state.team=null;let b;
        const tm=teamState();tm.log=[];tm.wx=null;tm.tired=false;tm.noCafe=undefined;tm.here="huinnyeoul";for(const x of talk)teamAnswer(tm,teamRead(x),false);b=tm.log.at(-1);return cafe(b)};
      const no="카페투어는 싫어요";
      return JSON.stringify([q(no,"다리 아파요"),q(no,"쉬고 싶어요"),q(no,"비 와요"),q("바다","카페는 싫어요","다리 아파요"),q("바다","카페는 싫어요"),q(no,"카페 가고 싶어요"),q("바다","다리 아파요")])})()`,
    expect: "[0,0,0,0,0,1,1]",
  },
  {
    name: "팀: '카페는 싫어요' → 남은 일정의 카페를 빼고, AI가 카페를 찾는다고 해도 믿지 않음",
    src: "2026-12-08 사용자 요청 (js/18-team.js dropCafe)",
    code: `(()=>{${TEAM_SET}
      state.route=["huinnyeoul","heilleu","namhang","momos"];lastR=plan();
      const b=say("카페는 싫어요","huinnyeoul");return JSON.stringify([b.prop&&b.prop.ids,teamMerge(teamRead("카페는 싫어요"),{need:"cafe"},"카페는 싫어요").need])})()`,
    expect: `[["huinnyeoul","namhang"],null]`,
  },
  {
    name: "팀: 생선 알레르기가 있으면 쉴 곳·비 피할 곳·식당으로 해산물·어묵을 권하지 않고, 팀에게 말하면 남은 일정에서도 빼고 기억함",
    src: "2026-12-08 사용자 제보 (js/18-team.js allergy)",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      const q=(first,route,...talk)=>{state.aiText=first;const sc=moodScan(first);state.aiMood={text:first,moods:[],neg:sc.neg,allergy:sc.allergy,cafe:cafeCount(first)};state.team=null;state.route=route;lastR=plan();
        const tm=teamState();tm.here="huinnyeoul";for(const x of talk)teamAnswer(tm,teamRead(x),false);const p=tm.log.at(-1).prop;return p?p.rest.filter(x=>allergyHit(foodById(x.id)?.n||x.id,"sea")).length:"없음"};
      const R=["huinnyeoul","isongdo","kkangkkangi"],F="I have a fish allergy";
      return JSON.stringify([q(F,R,"It's raining"),q(F+". No cafes please",R,"My legs hurt"),q(F,R,"I'm hungry"),q("바다",R,F,"It's raining"),q("바다",["huinnyeoul","isongdo","samjin"],F)])})()`,
    expect: "[0,0,0,0,0]",
  },
  {
    name: "배 말풍선: 알레르기를 말하면 4개 언어로 안내하고, 직원에게 보여 줄 한국어에 음식 이름이 들어감",
    src: "2026-12-08 사용자 요청 '안내문구는 배모양 챗봇이 말풍선으로' (js/18b-team-chat.js allergyNote)",
    code: `(()=>{const q=(L,x)=>{state.lang=L;const n=allergyNote(x);return n?[n.txt.length>20,n.card,n.left]:null};
      return JSON.stringify([q("en","I have a fish allergy"),q("ja","魚アレルギーがあります"),q("zh","我对鱼过敏"),q("ko","생선 알레르기 있어요"),q("en","I have a peanut allergy"),q("en","I'm allergic to shrimp and eggs"),q("en","I have food allergies"),q("en","I'm not allergic to fish"),q("en","I have a pollen allergy"),q("en","I love fish")])})()`,
    expect: JSON.stringify([[true, "생선·해산물 알레르기가 있어요. 육수나 양념에도 들어가나요?", true], [true, "생선·해산물 알레르기가 있어요. 육수나 양념에도 들어가나요?", true], [true, "생선·해산물 알레르기가 있어요. 육수나 양념에도 들어가나요?", true], [true, "", true],
      [true, "땅콩 알레르기가 있어요. 육수나 양념에도 들어가나요?", false], [true, "생선·해산물, 달걀 알레르기가 있어요. 육수나 양념에도 들어가나요?", true], [true, "음식 알레르기가 있어요. 재료를 알려 주실 수 있나요?", false], null, null, null]),
  },
  {
    name: "배 말풍선은 짧게(80글자 안), 음식 이름은 들어감",
    src: "2026-12-08 사용자 요청 '말풍선 크기가 너무 큰것 같아서' (js/18b-team-chat.js ALLERGY_T.short)",
    code: `JSON.stringify([["ko","생선"],["en","fish"],["ja","魚"],["zh","鱼"]].filter(([L,w])=>{state.lang=L;const s=allergyNote("I have a fish allergy").short;return s.length>80||!s.includes(w)}))`,
    expect: "[]",
  },
  {
    name: "배 말풍선: 휴대폰·넓은 화면, 왼쪽·오른쪽 모두 화면 밖으로 나가지 않고 배를 가리지 않음",
    src: "2026-12-08 (js/18b-team-chat.js sayPos)",
    code: `JSON.stringify([[320,"r",0],[320,"l",1],[390,"r",1],[390,"l",0],[1280,"r",1],[1280,"l",.5]].filter(([vw,side,y])=>{
      const aw=Math.min(440,vw),appL=(vw-aw)/2,ar={vw,appL,appR:appL+aw,y0:72,y1:560},p=shipPos({side,y},ar),h=240,s=sayPos(p,side,ar,h);
      return s.left<0||s.left+s.width>vw||s.top<0||s.top+h>606||!(s.left>=p.left+SHIP_SIZE||s.left+s.width<=p.left)}))`,
    expect: "[]",
  },
  {
    name: "팀 대화: 알레르기를 말하면 같은 안내를 함께 보여 주고, 앱이 못 거르는 땅콩도 '모르는 말'이라고 하지 않음",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamAnswer)",
    code: `(()=>{${TEAM_SET} state.lang="en";
      return JSON.stringify(["I have a fish allergy. It's raining","I have a peanut allergy","It's raining"].map(x=>say(x,"huinnyeoul").steps.filter(s=>s.card).length))})()`,
    expect: "[1,1,0]",
  },
  {
    name: "팀: '일찍 돌아가고 싶어요' → 1시간 이상 당김",
    src: "2026-12-08",
    code: `(()=>{${TEAM_SET} const e=lastR.sim.end,b=say("일찍 돌아가고 싶어요","huinnyeoul");return String(b.prop.end<=e-60)})()`,
    expect: "true",
  },
  {
    name: "팀: '배고파요'만 말하면 AI가 지어낸 음식 종류(한식)를 쓰지 않음, 음식을 말했으면 씀",
    src: "2026-12-08 운영 사이트 확인 중 발견 (js/18-team.js teamDishOk)",
    code: `(()=>{const m=(t,dish,moods)=>teamMerge(teamRead(t),{need:"food",dish,moods},t).moods.join();
      return JSON.stringify([m("배고파요",null,["korean"]),m("배고파요","배고파요",["korean"]),m("배고파요","비빔밥",["korean"]),m("I'm hungry","hungry",["korean"]),
        m("お腹がすきました","お腹がすきました",["korean"]),m("我饿了","饿了",["korean"]),m("뜨끈한 거 먹고 싶어","뜨끈한 거",["soup"]).includes("soup")])})()`,
    expect: `["","","","","","",true]`,
  },
  {
    name: "팀: 식당을 넣을 때 일정을 가장 적게 뺌 (한 곳만 빼면 되는데 여러 곳을 빼지 않음)",
    src: "2026-12-08 운영 사이트 확인 중 발견 ('배고파요' → 해녀촌·태종대 등을 뺌)",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      state.route=["isongdo","huinnyeoul","heilleu","samjin","arte","taejongdae"];lastR=plan();
      const all=lastR.chosen,trip=teamTrip(lastR,-1),opt={},req=teamRead("배고파요"),p=say("배고파요","T").prop;
      if(!p)return "제안 없음";
      // 새로 넣을 수 있는 식당마다 한 곳 덜 빼는 방법이 남아 있으면 틀림
      const n=p.gone.length,c=teamCands("food",req,opt,"T",new Set(all.map(x=>x.id))).slice(0,12);
      for(let b=0;b<64;b++){
        const keep=all.filter((_,i)=>!(b>>i&1));if(all.length-keep.length>=n)continue;
        for(const f of c){const e=teamEval([],[f,...keep],trip,opt);if(e.end<=lastR.allAboard&&!e.bad.length&&e.wait[f.id]<=TEAM_WAIT_MAX)return n+"곳을 뺐지만 "+(all.length-keep.length)+"곳만 빼도 됨"}
      }
      return "ok"})()`,
    expect: "ok",
  },
  {
    name: "팀: 말 읽기 (비싸다≠비, 영도 다리≠다리 아픔, 비 그침, 빼기, 넣기, 지금 있는 곳)",
    src: "2026-12-08",
    code: `JSON.stringify([teamRead("여기 너무 비싸요").wx,teamRead("준비 오래 걸려요").wx,teamRead("영도 다리 보여요").tired,teamRead("비 그쳤어요").wx,
      teamRead("태종대 빼줘").remove,teamRead("태종대 넣어줘").add,teamRead("흰여울마을인데 비 와요").here,teamRead("It's raining and my legs hurt").tired])`,
    expect: `[null,null,false,"sun",["taejongdae","zipline"],["taejongdae"],"huinnyeoul",true]`, // 태종대를 빼면 짚라인도 (2026-12-14 사용자 요청)
  },
  {
    name: "팀: 예시 버튼 문구는 질문마다 맞는 답이 나오고 일정을 바꾸지 않음 (4개 언어)",
    src: "2026-12-17 사용자 요청 '예시 문구가 너무 부정적' (js/18b-team-chat.js·18c-team-ask.js chips). AI 없이도 답하는 질문만",
    code: `(()=>{${TEAM_SET}
      const out=Object.keys(TEAMT).map(l=>{state.lang=l;return TEAMT[l].chips.map(x=>{state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x);teamAnswer(tm,r,false);
        return tm.prop?"P":tm.recAsk?"rec":r.info||(r.near?"near-"+r.need:r.ask?"ask":"-")}).join()});
      state.lang="ko";return JSON.stringify([...new Set(out)])})()`,
    expect: `["near-food,wx,where,ask,rec,where,go"]`,
  },
  {
    name: "팀: 예전 예시 문구(비·배고픔·일찍 복귀·귀항 시간)를 4개 언어 모두 단어 찾기만으로 읽음",
    src: "2026-12-08",
    code: `JSON.stringify(Object.entries({ko:["비 오고 다리 아파요","배고파요","일찍 돌아가고 싶어요","몇 시까지 돌아가야 해요?"],en:["It's raining and my legs hurt","I'm hungry","I want to go back early","What time must I be back?"],
      ja:["雨が降って足が痛いです","お腹がすきました","早く戻りたいです","何時までに戻ればいい？"],zh:["下雨了，腿很疼","我饿了","我想早点回去","最晚几点要回来？"]}).filter(([L,x])=>{const [a,b,c,d]=x.map(teamRead);return !(a.wx==="rain"&&a.tired&&b.need==="food"&&c.hurry&&d.ask&&!d.hurry)}))`,
    expect: `[]`,
  },
  {
    name: "팀: 손님이 말한 출항 시각을 4개 언어로 읽음 (오전·오후 말이 없으면 입항 뒤 시각)",
    src: "2026-12-08 제보: 「船下午三点半开」를 못 읽고 일정표 기한으로 '여유 있어요' (js/18-team.js teamDepart)",
    code: `(()=>{setCruiseDate("2027-01-01");const c=CRUISES[0];
      return JSON.stringify(["船下午三点半开，我妈坐轮椅，不能爬楼梯。","船三点半开","船15:30开","배 3시 반에 떠요","배 오후 세 시 반에 출발해요","Ship leaves at 3:30pm","Our ship departs at 3:30 pm","クルーズ船は午後3時半に出ます","船は15時30分に出港します"]
        .filter(t=>{const d=teamDepart(t);return !d||d.unknown||teamDepMin(d,c)!==930}))})()`,
    expect: "[]",
  },
  {
    name: "팀: 배·시각 말은 있는데 시각을 못 읽으면 다시 물어봄, 묻는 말·상관없는 말은 출항으로 읽지 않음",
    src: "2026-12-08 제보 (js/18-team.js teamDepart)",
    code: `JSON.stringify({unknown:["船下午开","배 오후에 떠나요"].map(t=>!!teamDepart(t)?.unknown),none:["几点要回船上？","배 몇 시에 떠나요?","배고파요","下雨了","我想吃海鲜","What time does the ship leave?"].filter(t=>teamDepart(t))})`,
    expect: `{"unknown":[true,true],"none":[]}`,
  },
  {
    name: "팀: 출항 시각을 말하면 귀항 기한을 그 기준(출항 2시간 전)으로 바꾸고, 못 읽으면 '괜찮아요'라고 하지 않음",
    src: "2026-12-08 제보 (js/18-team.js teamLimit)",
    code: `(()=>{${TEAM_SET} const old=lastR.allAboard,b=say("船下午三点半开","T"),lim=teamLimit(),txt=b.steps.map(x=>x.txt).join(" ");
      const ok=lim===Math.min(old,930-RETURN_BEFORE)&&txt.includes(hmD(lim));
      state.team=null;const u=say("船下午开","T"),utxt=u.steps.map(x=>x.txt).join(" ");
      state.team=null;const q=say("几点要回船上？","T");
      return JSON.stringify([ok,u.steps.length===1&&u.steps[0].who==="guard"&&!utxt.includes(hmD(old)),q.steps[0].who==="guard"&&q.steps[0].txt.includes(hmD(old))])})()`,
    expect: "[true,true,true]",
  },
  {
    name: "팀: 휠체어·계단·무릎(간체·번체·4개 언어)을 읽음, '계단 사진'은 아님, 비가 와도 무릎을 놓치지 않음",
    src: "2026-12-08 제보: 「坐轮椅，不能爬楼梯」 못 읽음, 「下雨了，膝蓋痛」에서 무릎을 놓침 (js/18-team.js TEAM_MOB·TEAM_RE.tired)",
    code: `JSON.stringify({mob:["我妈坐轮椅","不能爬楼梯","不能爬樓梯","她坐輪椅","휠체어 타요","계단은 힘들어요","I use a wheelchair","車椅子です"].filter(t=>!teamRead(t).mob),
      notMob:["계단 사진 찍고 싶어요","下雨了"].filter(t=>teamRead(t).mob),
      knee:(r=>[r.wx,r.tired])(teamRead("下雨了，膝蓋痛，想找室內的地方。")),tired:["膝盖很痛","腿疼","走不動了"].filter(t=>!teamRead(t).tired)})`,
    expect: `{"mob":[],"notMob":[],"knee":["rain",true],"tired":[]}`,
  },
  {
    name: "팀: 거절한 종류(카페·박물관 등)를 4개 언어로 읽음, '안 온다'는 날씨는 그대로",
    src: "2026-12-08 제보: 「不要咖啡」를 무시함 (js/18-team.js teamNoKinds), 不下雨·没下雨 회귀 확인",
    code: `JSON.stringify({no:["不要咖啡","不喝咖啡","我不想去博物馆","I don't want coffee","카페는 싫어요","カフェはいいです"].map(t=>(r=>r.noCafe?"cafe":r.noKinds.join())(teamRead(t))),
      yes:["咖啡厅很好","카페 가고 싶어요"].map(t=>(r=>r.noCafe?"cafe":r.noKinds.join())(teamRead(t))),wx:["不下雨了","没下雨","下雨了"].map(t=>teamRead(t).wx)})`,
    expect: `{"no":["cafe","cafe","culture","cafe","cafe","cafe"],"yes":["",""],"wx":["sun","sun","rain"]}`,
  },
  {
    name: "팀: 카페를 거절하면 남은 일정의 카페를 빼고, 휠체어면 계단 많은 곳을 뺌",
    src: "2026-12-08 제보 (js/18-team.js teamRefused·teamBlock)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"isongdo","peak","huinnyeoul","namhang"`)}
      const a=say("不要咖啡","T"),ra=a.prop?a.prop.ids:IDS;state.team=null;
      const b=say("我妈坐轮椅","T"),rb=b.prop?b.prop.ids:IDS;
      return JSON.stringify([ra.includes("peak"),rb.some(id=>findPlace(id)?.stairs)])})()`,
    expect: "[false,false]",
  },
  {
    name: "팀: 비가 온 뒤 배고프다고 하면 새로 넣는 곳은 음식점뿐 (박물관·카페를 채우지 않음)",
    src: "2026-12-08 제보: 「饿死了，先去吃饭吧」에 국립해양박물관 추천 (js/18-team.js teamBuild 실내 채우기)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"huinnyeoul","isongdo","kkangkkangi"`)}WANT_LIST=false;
      say("下雨了","T");const b=say("饿死了，先去吃饭吧","T"),add=b.prop?b.prop.ids.filter(id=>!IDS.includes(id)):[];
      return JSON.stringify({n:add.length,bad:add.filter(id=>{const f=foodById(id);return !(f&&!myIsCafeFood(f))&&!findPlace(id)?.meal})})})()`,
    expect: `{"n":1,"bad":[]}`,
  },
  {
    name: "팀: 해산물 말(간체·번체·일본어)을 읽고, 해산물집을 찾아 넣음",
    src: "2026-12-08 제보: 「想吃海鲜」→ 못 찾음 (js/16c-custom-mood.js MOOD_KW.sea, js/18-team.js fit)",
    code: `(()=>{const miss=["想吃海鲜","想吃海產","想吃海产","生魚片","海産物が食べたい","魚介が食べたい","刺身","회 먹고 싶어요","seafood please"].filter(t=>!moodsOf(t).some(k=>k==="sea"||k==="raw")); // 회는 raw로 따로 읽음(팀원 변경)
      ${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"huinnyeoul","isongdo","kkangkkangi"`)}WANT_LIST=false;
      const b=say("想吃海鲜","T"),add=b.prop?b.prop.ids.filter(id=>!IDS.includes(id)):[];
      return JSON.stringify({miss,sea:add.some(id=>{const f=foodById(id);return f&&moodTagsOf(f.n).some(t=>t[0]!=="~"&&t.replace("+","")==="sea")})})})()`,
    expect: `{"miss":[],"sea":true}`,
  },
  {
    name: "팀: 액티비티·체험존·놀거리 말을 4개 언어로 읽음, 싫다·이미 했다·장소 이름 속 체험은 아님",
    src: "2026-12-08 제보: 챗봇이 액티비티, 체험존 등을 못 알아들음 (js/18-team.js teamPlay)",
    code: `(()=>{const on=t=>{const p=teamRead(t).play;return p?p.ids.join()||(p.indoor?"indoor":"any"):"-"};
      return JSON.stringify([["액티비티 하고 싶어요","엑티비티 추천","체험존 있어?","놀거리 추천해줘","즐길 거리 없어?","I want to do some activities","anything fun to do?","体験したい","アクティビティがしたい","想玩体验活动","有什么好玩的"].filter(t=>on(t)!=="any"),
        ["짚라인 타고 싶어","다누비열차 타고 싶어","낚시 하고 싶어","想玩滑索","실내 체험존 있어?"].map(on),
        ["액티비티는 싫어요","엑티비티 싫어요","체험 말고 밥 먹고 싶어","no activities please","不想玩体验","我妈妈活动不方便","체험은 다 했고 배고파요","어제 짚라인 탔어요","짚라인 빼줘","동삼어촌체험마을인데 배고파요","배고파요"].filter(t=>on(t)!=="-")])})()`,
    expect: `[[],["zipline","taejongdae","dongsam","zipline","indoor"],[]]`,
  },
  {
    name: "팀: 체험을 원하면 체험 장소를 기한 안에 넣고, 비가 오면 야외 체험은 권하지 않음(짚라인을 콕 집으면 넣음), AI가 카페라고 해도 카페를 더하지 않음",
    src: "2026-12-08 제보: 챗봇이 액티비티, 체험존 등을 못 알아들음 (js/18-team.js teamBuild). 2026-12-22 사용자 결정으로 '비 오는데 짚라인 타고 싶어'는 짚라인을 넣음 (세 번째 값 false → true)",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      const go=t=>{state.team=null;const b=say(t,"T");return b.prop?b.prop.rest.filter(p=>!IDS.includes(p.id)):[]};
      const a=go("체험존 있어?"),end=teamState().prop?.end,b=go("비 오는데 액티비티 할 거 있어?"),c=go("비 오는데 짚라인 타고 싶어"),d=go("휠체어인데 체험할 거 있어?"),e=go("실내 체험존 있어?"),f=go("아이랑 체험할 거 있어?"),g=go("고소공포증 있는데 액티비티 하고 싶어");
      return JSON.stringify([a.length===1&&a[0].tags.includes("activity")&&end<=lastR.allAboard,b.some(p=>teamEnv(p)==="out"),c.some(p=>p.id==="zipline"),
        d.some(p=>["zipline","dongsam"].includes(p.id)),e.length===1&&teamEnv(e[0])==="in",[...f,...g].map(p=>p.id),teamMerge(teamRead("체험존 있어?"),{need:"cafe"},"체험존 있어?").need])})()`,
    expect: `[true,false,true,false,true,["taejongdae","taejongdae"],null]`,
  },
  {
    name: "팀: '점심 추천'·'저녁 메뉴 추천'·'놀거리 추천'은 일정을 다시 짜지 않고 가까운 순·인기순 버튼으로 물어봄 (AI가 먹을 곳이라고 읽어도)",
    src: "2026-12-17 사용자 제보: 저녁 메뉴를 추천해 달라고 했는데 11시부터 코스를 나열함 (js/18j-team-rec.js)",
    code: `(()=>{${TEAM_SET}
      const go=(t,ai)=>{state.team=null;const tm=teamState();tm.here="T";const r=teamAnswer(tm,teamMerge(teamRead(t),ai,t),!!ai);const b=tm.log.at(-1);
        return [t,tm.recAsk&&tm.recAsk.kind,!!b.prop,r==="free"].join("/")};
      return JSON.stringify([go("점심 추천해 줘"),go("저녁 메뉴 추천해줘",{need:"food"}),go("영도에서 먹을 저녁 메뉴를 추천해 달라"),go("놀거리 추천해 줘"),go("카페 추천해줘"),go("가 볼 만한 장소 추천해줘"),go("recommend lunch"),
        go("배고파요"),go("저녁 6시 출항이에요")])})()`,
    expect: `["점심 추천해 줘/food/false/false","저녁 메뉴 추천해줘/food/false/false","영도에서 먹을 저녁 메뉴를 추천해 달라/food/false/false","놀거리 추천해 줘/play/false/false","카페 추천해줘/cafe/false/false","가 볼 만한 장소 추천해줘/place/false/false","recommend lunch/food/false/false","배고파요//false/false","저녁 6시 출항이에요//false/false"]`,
  },
  {
    name: "팀: '국밥 먹고 싶어'·'카페 가고 싶어'·'체험하고 싶어'·'배고파요'는 일정에 바로 넣지 않고 가까운 순 목록. 이름을 콕 집은 곳·승선 기한에 늦을 때는 원래대로",
    src: "2026-12-18 사용자 요청: 국밥집 등을 추천해 달라고 하면 코스에 추가하지 말고 뭐가 있는지 먼저 고르게 (js/18k-team-want-list.js)",
    code: `(()=>{${TEAM_SET}
      const f=x=>{state.team=null;const tm=teamState();tm.here="T";teamAnswer(tm,teamRead(x),false);const m=tm.log.at(-1),ids=(m.spare||[]).map(c=>c.id),d=ids.map(id=>distM(COORD.T,COORD[id]));
        return tm.prop||m.prop?"P":ids.length?(d.every((v,i)=>!i||v>=d[i-1]-1)?"L":"L!sort")+(tm.recAsk?"!ask":""):"-"};
      const out=["국밥 먹고 싶어","회 먹고 싶어요","짜장면 먹고 싶어","카페 가고 싶어","체험하고 싶어","배고파요","想吃海鲜","I want coffee","삼진어묵 가고 싶어"].map(f);
      const now0=nowMinOfCruiseDay;nowMinOfCruiseDay=()=>lastR.allAboard+10;
      try{state.team=null;const tm=teamState();tm.here="huinnyeoul";teamAnswer(tm,teamRead("배고파요"),false);out.push(tm.log.at(-1).urgent?"U":"-")}finally{nowMinOfCruiseDay=now0}
      return JSON.stringify(out)})()`,
    expect: `["L","L","L","L","L","L","L","L","P","U"]`,
  },
  {
    name: "팀 추천 목록: 3곳 이상, 가까운 순은 가까운 것부터, 맛집 인기순은 리뷰 많은 순. 말로 순서를 정하면 바로 목록. 고소공포증이면 짚라인 빼기",
    src: "2026-12-17 사용자 요청: 버튼(가까운 순, 인기순. 먼 순은 2026-12-17에 뺌), 최소 3개 (js/18j-team-rec.js recFind)",
    code: `(()=>{${TEAM_SET}
      const tm=teamState();tm.here="T";const req={...teamRead("점심 추천"),need:"food"};
      const sorted=(a,f)=>a.every((x,i)=>!i||f(a[i-1],x));
      const n=recFind(tm,req,"food","near").list,p=recFind(tm,req,"food","pop").list,pl=recFind(tm,{...teamRead("놀거리 추천"),need:null},"play","near").list;
      const say2=t=>{state.team=null;const t2=teamState();t2.here="T";teamAnswer(t2,teamRead(t),false);const b=t2.log.at(-1);return [!!t2.recAsk,(b.spare||[]).length>=3]};
      const hi=(()=>{state.team=null;const t2=teamState();t2.here="T";const r=teamRead("고소공포증 있는데 놀거리 추천해줘");return recFind(t2,r,"play","near").list.map(x=>x.p.id)})();
      return JSON.stringify([n.length>=3,p.length>=3,pl.length>=3,sorted(n,(a,b)=>a.m<=b.m),sorted(p,(a,b)=>a.rv>=b.rv),
        say2("인기 있는 맛집 추천해줘"),say2("근처 맛집 추천해줘"),hi.includes("zipline")])})()`,
    expect: `[true,true,true,true,true,[false,true],[false,true],false]`,
  },
  {
    name: "팀 추천 목록: 점심을 찾으면 저녁에만 여는 가게(15시 이후 오픈)는 어느 순서로도 빼고, 저녁을 찾을 때는 그대로 둠",
    src: "2026-12-17 사용자 요청: 점심 추천일 때 저녁에만 여는 가게는 빼 줘 (js/18j-team-rec.js REC_LUNCH)",
    code: `(()=>{${TEAM_SET}
      const tm=teamState();tm.here="T";
      const late=(t,o)=>recFind(tm,{...teamRead(t),need:"food"},"food",o).list.filter(x=>x.p.open!=null&&x.p.open>=900).length;
      const near=(()=>{state.team=null;const t2=teamState();t2.here="T";teamAnswer(t2,teamRead("근처 점심 맛집 추천해줘"),false);
        return (t2.log.at(-1).spare||[]).map(x=>x.id).filter(id=>{const p=findPlace(id)||(foodById(id)&&myFoodObj(foodById(id),"ko"));return p&&p.open>=900}).length})();
      return JSON.stringify([late("점심 추천해 줘","near"),late("점심 추천해 줘","pop"),late("lunch recommendation","pop"),near,late("저녁 추천해 줘","near")>0])})()`,
    expect: `[0,0,0,0,true]`,
  },
  {
    name: "팀 추천 목록: 영업시간을 다 따짐 — 들어갈 때 문이 열려 있고 브레이크타임이 아니며 30분은 머물 수 있음, 30분 넘게 기다리는 곳은 뺌, 저녁을 찾으면 17시 이후 기준",
    src: "2026-12-17 사용자 요청: 영업시간도 다 고려해서 말해 줘 (js/18j-team-rec.js recFind)",
    code: `(()=>{${TEAM_SET}
      const bad=[];
      for(const here of ["T","huinnyeoul","namhang"])for(const tx of ["점심 추천해 줘","저녁 추천해 줘","맛집 추천","카페 추천해줘","가 볼 만한 장소 추천해줘"])for(const o of ["near","pop"]){
        state.team=null;const tm=teamState();tm.here=here;const req=teamRead(tx),rc=recOf(req);
        for(const x of recFind(tm,{...req,need:rc.kind==="food"?"food":req.need},rc.kind,o).list){
          const p=x.p,inBk=p.food&&foodBreakWait(p,x.at,1)!==x.at;
          if(p.open!=null&&x.at<p.open||p.close!=null&&x.at+30>p.close||inBk||x.at-x.arrive>TEAM_WAIT_MAX||/저녁/.test(tx)&&x.at<17*60)bad.push(tx+"/"+o+"/"+teamName(p)+"@"+x.at);
        }
      }
      return JSON.stringify(bad.slice(0,5))})()`,
    expect: `[]`,
  },
  {
    name: "팀: 쇼핑·박물관·사진·바다 풍경을 찾는 말을 4개 언어로 읽음, 싫다·이미 했다·감상·지금 있는 곳은 아님",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamSights)",
    code: `(()=>{const on=t=>(teamRead(t).sights||[]).map(x=>x.k).join();
      const want={beauty:["쇼핑하고 싶어요","화장품 사고 싶어","기념품 살 데 있어?","백화점 가고 싶어","박물관 말고 쇼핑","쇼핑","쇼핑하고 밥 먹고 싶어","I want to go shopping","買い物したい","想购物"],
        culture:["박물관 가고 싶어요","전시 보고 싶어","미술관 있어?","any museums nearby?","博物館に行きたい","想去博物馆"],
        photo:["사진 찍기 좋은 곳 있어?","포토존 추천해줘","good photo spots?","写真を撮りたい","想拍照"],
        view:["바다 보고 싶어","전망 좋은 곳 추천","I want to see the sea","海が見たい","想看海"],
        "":["쇼핑은 싫어요","기념품은 필요 없어요","no souvenirs please","쇼핑 다 했어요","박물관인데 밥 먹고 싶어","국립해양박물관에 있어요","여기 사진 찍어도 돼요?","사진 다 찍었어요","바다가 예뻐요","바다 보이는 카페 가고 싶어","想吃海鲜","해산물 먹고 싶어","不想购物","올리브영 가고 싶어","배고파요"]};
      return JSON.stringify(Object.entries(want).flatMap(([k,l])=>l.filter(t=>on(t)!==k).map(t=>t+"→"+on(t))))})()`,
    expect: `[]`,
  },
  {
    name: "팀: 쇼핑·박물관·사진·풍경을 원하면 그 종류의 장소를 기한 안에 넣고, 비·휠체어에 안 맞는 곳은 권하지 않음",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamBuild seek)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"namhang","samjin"`)}
      const go=t=>{state.team=null;const b=say(t,"T");return b.prop&&b.prop.end<=lastR.allAboard?b.prop.rest.filter(p=>!IDS.includes(p.id)):[]};
      const has1=(t,k)=>{const l=go(t);return l.length===1&&l[0].tags.includes(k)};
      const wet=go("비 오는데 사진 찍을 곳 있어?").concat(go("비 오는데 쇼핑하고 싶어")),wheel=go("휠체어인데 바다 보고 싶어");
      return JSON.stringify([has1("쇼핑하고 싶어요","beauty"),has1("사진 찍기 좋은 곳 있어?","photo"),has1("바다 보고 싶어","view"),go("박물관 가고 싶어요").map(p=>p.id),go("백화점 가고 싶어").map(p=>p.id),
        go("기념품 살 데 있어?").map(p=>p.id),go("미술관 있어?").map(p=>p.id),wet.length>1&&!wet.some(p=>teamEnv(p)==="out"),wheel.length===1&&!wheel[0].stairs,
        teamMerge(teamRead("바다 보고 싶어"),{need:"cafe"},"바다 보고 싶어").need])})()`,
    expect: `[true,true,true,["museum"],["lotte"],["badashop"],["arte"],true,true,null]`,
  },
  {
    name: "팀: '음식과 카페는 가고 싶지 않아' → 음식·카페 모두 뺌(음식 전체를 말할 때만), '태종대 빼줘' → 짚라인도, 짚라인을 따로 원하면 그대로",
    src: "2026-12-14 사용자 제보 '챗봇에 음식과 카페는 가고 싶지 않아 라고 하니 하나만 빼줌' + 요청 'AI 기항지도 똑같이' (js/18-team.js teamNoKinds·teamRead)",
    code: `JSON.stringify([["음식과 카페는 가고 싶지 않아","카페랑 음식이랑 박물관 말고","맛집은 별로예요","해산물은 안 먹어요","배고파요","No food please"].map(t=>teamNoKinds(t).sort().join("+")),
      teamRead("음식과 카페는 가고 싶지 않아").noKinds.includes("food"),teamRead("태종대 빼줘").remove.includes("zipline"),teamRead("태종대는 빼고 짚라인은 탈래요").remove.includes("zipline")])`,
    expect: `[["cafe+food","cafe+culture+food","food","","","food"],true,true,false]`,
  },
  {
    name: "팀: '짚라인 빼줘' → 짚라인만 빼고 다른 체험은 남김, '체험 빼줘'는 모두 뺌",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamNoKinds·teamNoPlay)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"dongsam","zipline","taejongdae"`)}
      const gone=t=>{state.team=null;const b=say(t,"T"),ids=b.prop?b.prop.ids:b.steps.some(x=>x.txt.includes(teamT().empty))?[]:IDS;return IDS.filter(x=>!ids.includes(x)).join()};
      return JSON.stringify(["짚라인 빼줘","짚라인은 싫어요","skip the zipline","ジップラインはいらない","不要滑索","낚시는 빼줘","어촌체험 빼줘","동삼어촌체험마을 빼줘","다누비열차 빼줘","no zipline or fishing","짚라인 말고 다른 체험 하고 싶어","체험은 빼줘","no activities please"].map(gone))})()`,
    expect: `["zipline","zipline","zipline","zipline","zipline","dongsam","dongsam","dongsam","zipline,taejongdae","dongsam,zipline","zipline","dongsam,zipline,taejongdae","dongsam,zipline,taejongdae"]`, // 다누비열차(태종대)를 빼면 짚라인도 (2026-12-14 사용자 요청)
  },
  {
    name: "팀: '다이소 빼줘'·'국립해양박물관 빼줘' → 그곳만 빼고 다른 쇼핑·전시는 남김, '쇼핑·박물관 빼줘'는 모두 뺌",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamNoKinds·teamNoPlay)",
    code: `(()=>{const ids=["daiso","oliveyoung","lotte","museum","arte","kkangkkangi"];
      const gone=t=>{const r=teamRead(t);return ids.filter(id=>teamBlock(findPlace(id),{remove:r.remove,noKinds:r.noKinds,neg:r.neg})).join()};
      return JSON.stringify(["다이소 빼줘","올리브영은 싫어요","올영 빼줘","백화점은 빼줘","skip Daiso","不要大创","オリーブヤングはいらない","국립해양박물관 빼줘","해양박물관은 싫어요","skip the maritime museum","아르떼뮤지엄 빼줘","깡깡이예술마을 빼줘","흰여울문화마을 빼줘","다이소 말고 쇼핑하고 싶어","쇼핑은 빼줘","박물관 빼줘","no shopping please"].map(gone))})()`,
    expect: `["daiso","oliveyoung","oliveyoung","lotte","daiso","daiso","oliveyoung","museum","museum","museum","arte","kkangkkangi","","daiso","daiso,oliveyoung,lotte","museum,arte,kkangkkangi","daiso,oliveyoung,lotte"]`,
  },
  {
    name: "팀: '모모스커피 빼줘' → 그 카페만 빼고 다른 카페는 남김 (카페를 찾는 말로도 읽지 않음), '카페 빼줘'는 모두 뺌",
    src: "2026-12-08 사용자 요청 (js/18-team.js teamCafeText)",
    code: `(()=>{const ids=["momos","peak","heilleu"];
      const f=t=>{const r=teamRead(t);return ids.filter(id=>teamBlock(findPlace(id),{remove:r.remove,dropCafe:r.noCafe,noKinds:r.noKinds,neg:r.neg})).join()+(r.need?"+"+r.need:"")};
      return JSON.stringify(["모모스커피 빼줘","모모스 커피는 싫어요","피아크 카페 빼줘","피아크 빼줘","헤일르 카페 빼줘","카페 헤일르 빼줘","skip Momos Coffee","모모스커피 말고 다른 카페 가고 싶어","모모스커피 빼고 쉬고 싶어","카페 빼줘","커피는 싫어요","No cafes please","不要咖啡","카페 가고 싶어요"].map(f)
        .concat(teamMerge(teamRead("모모스커피 빼줘"),{need:"cafe"},"모모스커피 빼줘").need,/[\\u0008]/.test(Object.values(TEAM_ONE_ID).map(r=>r.source).join())))})()`,
    expect: `["momos","momos","peak","peak","heilleu","heilleu","momos","momos+cafe","momos+cafe","momos,peak,heilleu","momos,peak,heilleu","momos,peak,heilleu","momos,peak,heilleu","+cafe",null,false]`,
  },
  {
    name: "팀: 다음 말에도 기억하는 조건(비·휠체어·출항 시각)을 '지금 적용 중인 조건'으로 보여 줌",
    src: "2026-12-08 제보: 앞 말의 '비'가 계속 적용되는데 안 보였음 (js/18b-team-chat.js teamConds)",
    code: `(()=>{${TEAM_SET} say("下雨了","T");const a=teamConds().map(x=>x[0]);say("船下午三点半开，我妈坐轮椅","T");const b=teamConds().map(x=>x[0]);
      teamState().wx=null;return JSON.stringify([a,b,teamConds().map(x=>x[0])])})()`,
    expect: `[["wx"],["wx","mob","dep"],["mob","dep"]]`,
  },
  {
    name: "팀: 영업시간 질문('카페 몇 시에 열어요?')은 귀항 시간 답·카페 찾기가 아니라 AI 가이드로, 승선·귀항 시간 질문은 그대로 귀항 시간 답",
    src: "2026-12-09 사용자 요청 (카페 몇 시에 열어요? → 정보를 찾아서 알려 주기)",
    code: `(()=>{${TEAM_SET}
      const f=t=>{const r=teamRead(t),tm=teamState();tm.log=[];const out=teamAnswer(tm,r,false);return (r.hoursQ?"H":"")+(r.ask?"A":"")+(r.need?"N":"")+(out==="free"?"F":"")+(tm.log.at(-1)?.steps?.[0]?.who||"")};
      const hrs=askHours("카페 몇 시에 열어요?");
      return JSON.stringify(["카페 몇 시에 열어요?","흰여울 카페 몇 시까지 해요?","What time does the cafe open?","Is the museum closed today?","カフェは何時に開きますか？","咖啡店几点开门？","몇 시까지 돌아가야 해요?","승선 마감 몇 시예요?","What time must I be back?","카페 가고 싶어요"].map(f)
        .concat(hrs.length>10,hrs.some(x=>/^[*] /.test(x)),hrs.some(x=>/: [0-9]{2}:[0-9]{2}~/.test(x))))})()`,
    expect: `["HF","HF","HF","HF","HF","HF","Aguard","Aguard","Aguard","Nlead",true,true,true]`,
  },
  {
    name: "팀: '지금 어디예요?'를 묻지 않고 위치로 찾음 (장소 가까이 → 그곳, 두 장소 사이 → 앞 장소, 부산 밖 → 안 씀, 크루즈 날 전 → 터미널)",
    src: "2026-12-09 사용자 요청 (지금 어디에요 라는 질문 없이 그냥 위치 파악해줘)",
    code: `(()=>{${TEAM_SET}
      const c=lastR.chosen.map(p=>p.id),ll=id=>COORD[id],mid=(a,b)=>[(ll(a)[0]+ll(b)[0])/2,(ll(a)[1]+ll(b)[1])/2];
      const near=[ll(c[0])[0]+0.001,ll(c[0])[1]];
      return JSON.stringify([whereFromLL(near,lastR)===c[0],whereFromLL(mid(c[1],c[2]),lastR)===c[1],whereFromLL(mid("T",c[0]),lastR),
        whereFromLL([37.5665,126.978],lastR),whereFromLL(ll("T"),lastR),whereFromTime(lastR)])})()`,
    expect: `[true,true,"T",null,"T","T"]`,
  },
  {
    name: "팀: '1시간 남았는데 뭐 하지?' → 승선 기한·말한 시간 안에 다녀올 곳 카드(최대 3곳), 귀항 시간 질문·카페·비는 원래대로",
    src: "2026-12-09 사용자 요청 (AI 챗봇 기능: 남은 시간 맞춤 추천)",
    code: `(()=>{${TEAM_SET}
      const f=txt=>{const tm=teamState();tm.log=[];tm.here="T";const r=teamRead(txt),o=teamAnswer(tm,r,false),m=tm.log.at(-1)||{};
        const lim=teamLimit(),ok=(m.spare||[]).every(x=>!lastR.chosen.some(p=>p.id===x.id));
        return (r.spare?"S":"")+(r.ask?"A":"")+(o==="free"?"F":"")+(m.spare?m.spare.length:"-")+(ok?"":"!")};
      const cap=(()=>{const tm=teamState();tm.here="T";const a=teamSpareFind(tm,30);return a.list.every(x=>x.extra<=30&&x.end<=a.limit)})();
      // 30분: 몇 곳이 들어오는지는 좌표·이동 시간에 따라 1~3곳 (2026-12-14 남항시장 좌표 수정으로 1→2곳). 시간 안인지는 cap이 확인
      const out=["1시간 남았는데 뭐 하지?","30분 정도 남았어요 뭐 할까요?","We have 2 hours, what should we do?","時間が余ったので何をしよう？","还有一个小时，做什么好？","몇 시까지 돌아가야 해요?"].map(f);
      out[1]=out[1].replace(/^SF[1-3]$/,"SF1~3");
      return JSON.stringify(out.concat(cap,teamRead("카페 추천해줘").need,teamRead("비 오는데 뭐 하지?").wx))})()`,
    expect: `["SF3","SF1~3","SF3","SF3","SF3","A-",true,"cafe","rain"]`,
  },
  {
    name: "팀: '모모스커피 가고싶어' → 영업시간·소개·도착 시각을 알려 주고 '추가할까요?' (이미 있는 곳은 있다고만, 다른 부탁이 섞이면 원래대로)",
    src: "2026-12-09 사용자 요청 (모모스커피 가고싶어 하면 영업시간이랑 정보 알려주고 추가할까요? 형식으로)",
    code: `(()=>{${TEAM_SET}
      const f=x=>{state.team=null;const tm=teamState();tm.here="T";teamAnswer(tm,teamRead(x),false);const m=tm.log.at(-1),s=m.steps.map(q=>q.txt).join();
        return (m.ask?"Q":m.prop?"P":"-")+(/08:00~18:00/.test(s)?"h":"")+(s.includes(addT().ask)?"a":"")+(s.includes("이미 일정에")?"i":"")};
      const yes=(()=>{state.team=null;const tm=teamState();tm.here="T";teamAnswer(tm,teamRead("모모스커피 가고싶어"),false);return teamApply(tm.prop)&&state.route.includes("momos")})();
      return JSON.stringify(["모모스커피 가고싶어","I want to go to Momos Coffee","삼진어묵 가볼래","흰여울 가고싶어","비 오는데 피아크 가고 싶어"].map(f).concat(yes))})()`,
    expect: `["Qha","Qha","Qa","-i","P",true]`,
  },
  {
    name: "버스 시간: 계산해 둔 값(걷기·기다림 포함)과 노선 번호를 쓰고, 바로 가는 버스가 없으면 버스를 못 고름, 없는 구간만 어림셈",
    src: "2026-12-09 사용자 요청: 부산버스정보시스템으로 버스 시간 넣기 (js/05-travel.js busLeg, bus-times.json)",
    code: `(()=>{const sv=BUST,pk=([la,ln])=>la.toFixed(4)+","+ln.toFixed(4),ka=pk(COORD.haenyeo),kb=pk(COORD.taejongdae),k=ka<kb?ka+"|"+kb:kb+"|"+ka;
      state.a={...blankA(),comp:"couple",weather:"clear"};const f=()=>{const l=leg("haenyeo","taejongdae");return [l.bus,l.busNo,l.mode]};
      BUST={[k]:[44,"3003",4]};const a=f();BUST={[k]:0};const b=f();BUST={};const c=f();BUST=sv;
      return JSON.stringify([a,b,typeof c[0],c[1]])})()`,
    expect: `[[44,"3003","taxi"],[null,null,"taxi"],"number",null]`,
  },
  {
    name: "짚라인: 09:15~17:15, 휴게 11:30~12:30에 걸리면 끝날 때까지 기다림 (관광지 휴게시간)",
    src: "2026-12-09 사용자 제보: 네이버 지도 영업시간 (js/02-places.js zipline bk, js/09-engine.js simulate)",
    code: `(()=>{const z=findPlace("zipline"),d=new Date("2027-01-01T00:00");
      return JSON.stringify([z.open,z.close,foodBreakWait(z,700,40,d),foodBreakWait(z,660,40,d),foodBreakWait(z,760,40,d),placeHoursLine(z,"ko")])})()`,
    expect: `[555,1035,750,750,760,"영업 09:15~17:15 · 브레이크 11:30~12:30"]`,
  },
  {
    name: "팀: '근처 카페 찾아줘'·'가까운 밥집 추천해줘' → 가까운 순 5곳 카드 (일정에 있는 곳·닫은 곳은 빼고, GPS면 그 좌표 기준), '배고파요'도 가까운 순 목록(2026-12-18 사용자 결정, js/18k-team-want-list.js), '모모스커피 가고싶어'는 원래대로",
    src: "2026-12-09 사용자 요청 (근처 카페나 밥집을 찾아 달라고 하면 가장 가까운 순으로 top 5)",
    code: `(()=>{${TEAM_SET}
      const f=(x,here,ll)=>{state.team=null;const tm=teamState();tm.here=here;if(ll){tm.hereLL=ll;tm.hereBy="gps"}const r=teamRead(x);teamAnswer(tm,r,false);const m=tm.log.at(-1);
        const ids=(m.spare||[]).map(c=>c.id),from=ll?ll:COORD[here],d=ids.map(id=>distM(from,COORD[id]));
        const sorted=d.every((v,i)=>!i||v>=d[i-1]-1),inPlan=ids.some(id=>lastR.chosen.some(p=>p.id===id));
        return (r.near?"N":"")+ids.length+(sorted?"":"!sort")+(inPlan?"!plan":"")+(ll&&m.steps[0].txt.startsWith("지금 위치")?"g":"")};
      return JSON.stringify([f("근처 카페 찾아줘","T"),f("가까운 밥집 추천해줘","huinnyeoul"),f("nearby cafe please","T"),f("近くのカフェを探して","T"),f("附近有什么餐厅？","T"),
        f("근처 카페 찾아줘","T",[35.0786,129.0446]),f("배고파요","T"),f("모모스커피 가고싶어","T")])})()`,
    expect: `["N5","N5","N5","N5","N5","N5g","5","0"]`,
  },
  {
    name: "팀: 위치 줄 — 일정 길에서 멀면 '○○ 근처 (일정 밖)'·'일정 밖 · 터미널에서 약 N km', 길 위·장소 앞은 그대로",
    src: "2026-12-09 사용자 요청 (위치 줄 문제: 일정에 없는 곳·영도 밖 7km에서도 '○○ → ○○ 가는 길'로 나왔음)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"museum","peak","taejongdae"`)}
      const c=lastR.chosen.map(p=>p.id),ll=id=>COORD[id],mid=(a,b)=>[(ll(a)[0]+ll(b)[0])/2,(ll(a)[1]+ll(b)[1])/2];
      const hw=[ll("huinnyeoul")[0]+0.0004,ll("huinnyeoul")[1]],far=[35.14,129.06];
      const line=o=>{const tm=teamState();tm.hereOff=o;tm.hereBy="time";return whereLine(tm).replace(/<[^>]+>/g,"").replace(/다르면.*$/,"").trim()};
      return JSON.stringify([whereFromLL(mid(c[1],c[2]),lastR)===c[1],whereFromLL(ll(c[0]),lastR)===c[0],whereFromLL(hw,lastR),whereFromLL(far,lastR),
        whereSpot(hw),whereSpot(far),line({spot:whereSpot(hw),km:"2.3"}),line({spot:null,km:"7.1"})])})()`,
    expect: `[true,true,null,null,"흰여울문화마을",null,"📍 지금 위치: 흰여울문화마을 근처 (일정 밖) · 위치로 찾음","📍 지금 위치: 일정 밖 · 터미널에서 약 7.1km · 위치로 찾음"]`,
  },
  // ---------- 질문과 상황 구별 (js/18j-team-info.js) ----------
  {
    name: "팀: 오늘 날씨는 남은 시간만 봄. 새벽에 그친 비로 우산을 챙기라고 하지 않고, 우산 말과 강수확률이 서로 맞음",
    src: "2026-12-21 화면 확인 중 발견: '비나 눈이 올 가능성이 높아요'라면서 '강수확률 0%' (새벽 6~8시 비가 이미 그친 뒤, js/18j-team-info.js infoWxDay)",
    code: `(()=>{const D=Date,W=WXJ,N=WXNOW,S=wxState,L=state.lang,C=[state.cdate,state.ship],day="2027-03-10";
      const run=(kst,wet,lang)=>{const t=D.parse(day+"T"+kst+":00+09:00");
        globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(t)}static now(){return t}};
        const hourly={};for(let h=0;h<24;h++){const w=wet.includes(h);hourly[day+"T"+String(h).padStart(2,"0")+":00"]={t:5,w:3,sky:w?4:1,pty:w?1:0,p:w?60:0,mm:w?1:0}}
        WXJ={hourly,daily:{[day]:{tmn:2,tmx:8}},mid:{}};WXNOW=null;wxState="ok";state.cdate=day;state.ship=null;
        const x=infoWxDay("오늘 날씨 어때요?",day).txt;return [x.includes(INFO_T.ko.umbYes),(x.match(/강수확률 (\\d+)%/)||[])[1],/예보 시간/.test(x)].join()};
      try{state.lang="ko";return JSON.stringify([run("12:00",[6,7]),run("05:00",[6,7]),run("12:00",[20,21]),run("15:00",[10,11,12]),run("12:00",[])])}
      finally{globalThis.Date=D;WXJ=W;WXNOW=N;wxState=S;state.lang=L;[state.cdate,state.ship]=C}})()`,
    expect: `["false,0,false","true,60,true","true,60,true","false,0,false","false,0,false"]`,
  },
  {
    name: "팀: 영도 이름의 유래는 정해진 답(절영도)으로. 영도대교·다른 장소·'왜 유명해'는 이 답이 아님",
    src: "2026-12-21 화면 확인 중 발견: '영도는 왜 영도라고 불러요?'에 AI가 '영주들이 사는 곳'이라고 지어냄 (js/18i-team-faq.js name)",
    code: `(()=>{const k=x=>(teamFaqFind(x)||{}).k||"";
      const yes=["영도는 왜 영도라고 불러요?","왜 영도예요?","영도 이름의 유래가 뭐예요?","영도 뜻이 뭐야?","영도가 무슨 뜻이에요?","Why is it called Yeongdo?","What does Yeongdo mean?","影島の名前の由来は？","なぜ影島と呼ばれるの？","为什么叫影岛？","影岛名字的由来是什么？"].filter(x=>k(x)!=="name");
      const no=["영도는 왜 유명해요?","영도대교는 왜 영도대교예요?","흰여울문화마을 이름 유래가 뭐예요?","영도 맛집 추천해 주세요","영도에서 뭐 해요?","Why is Yeongdo famous?","影島大橋の由来は？","影岛有什么好玩的？"].filter(x=>k(x)==="name");
      const a=TEAM_FAQ.find(q=>q.k==="name");
      return JSON.stringify([yes,no,!!a&&a.a.ko.includes("절영도")&&["en","ja","zh"].every(l=>a.a[l])])})()`,
    expect: "[[],[],true]",
  },
  {
    name: "팀: 날씨 질문('우산 필요해?')은 예보로 답하고 일정을 바꾸지 않음. 상황('비 와요')은 원래대로 일정을 다시 짬",
    src: "2026-12-17 사용자 제보 '우산 필요하냐고 물어보니 경로수정해주고 이상한대답' (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET}
      const f=x=>{state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x),o=teamAnswer(tm,r,false);return tm.prop||tm.wx?"P":r.info==="wx"?"w":o||"-"};
      return JSON.stringify([["우산 필요해?","우산 필요해","오늘 비 와?","비 올까요?","영도 날씨 알려줘","지금 몇 도야?","추워?","바람 많이 불어?","옷 어떻게 입어야 해?","비 오면 어떡해?","비 언제 그쳐?","Do I need an umbrella?","Will it rain today?","Is it cold today?","傘は必要ですか？","今日は雨が降りますか？","今天会下雨吗？","需要带伞吗？"].map(f).join(""),
        ["비 와요","비가 많이 와요","비 오는데 어디 가지?","비 오니까 일정 바꿔줘","비 와요 어떡해요?","너무 추워요","It's raining","雨が降っています","下雨了"].map(f).join(""),f("우산 어디서 사?")])})()`,
    expect: `["${"w".repeat(18)}","PPPPPPPPP","free"]`,
  },
  {
    name: "팀: 날씨 답은 예보 숫자 그대로 — 비 예보면 우산 챙기기와 비 오는 시각, 맑으면 필요 없음, 예보가 없으면 없다고 말함",
    src: "2026-12-17 사용자 제보 (js/18j-team-info.js teamWxText)",
    code: `(()=>{${TEAM_SET}
      const day="2027-01-01",H=(p,pty,mm)=>{const o={};for(let h=0;h<24;h++)o[day+"T"+String(h).padStart(2,"0")+":00"]={t:8,w:4,p:h===14||h===15?p:0,pty:h===14||h===15?pty:0,mm:h===14?mm:0};return o};
      const sv=[WXJ,WXNOW,wxState];WXNOW=null;wxState="ok";
      WXJ={hourly:H(80,1,3),daily:{}};const a=teamWxText("우산 필요해?");WXJ={hourly:H(10,0,0),daily:{}};const b=teamWxText("우산 필요해?");WXJ={hourly:{},daily:{}};const c=teamWxText("우산 필요해?");
      wxState="fail";const d=teamWxText("우산 필요해?");[WXJ,WXNOW,wxState]=sv;
      return JSON.stringify([/챙기/.test(a)&&/14:00~16:00/.test(a)&&/80%/.test(a),/필요 없/.test(b)&&/10%/.test(b),/예보가 아직 없/.test(c)&&!/필요 없/.test(c),/불러오지 못/.test(d)])})()`,
    expect: "[true,true,true,true]",
  },
  {
    name: "팀: 맛집·기념품·코스·가는 길·걷는 양을 물으면 답만 하고 일정을 바꾸지 않음. '다리 아파요'·'○○ 빼줘'는 원래대로, '배고파요'는 일정을 바꾸지 않고 목록(js/18k-team-want-list.js) (rec = 가까운 순·인기순 버튼, js/18j-team-rec.js)",
    src: "2026-12-17 사용자 제보 '맛집추천 / 경로 추천 / 날씨 등 질문 잘 대답하는지' (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET}
      const f=x=>{state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x),o=teamAnswer(tm,r,false),m=tm.log.at(-1);return tm.prop?"P":tm.recAsk?"rec":r.info&&r.info!=="free"?r.info:r.near&&m?.spare?.length?"near":o||"-"};
      return JSON.stringify(["영도 맛집 알려줘","국밥 맛있는 곳 어디야?","점심 뭐 먹지?","회 먹을 수 있는 곳 있어?","디저트 먹을 만한 곳 알려줘","おすすめのレストランは？","附近有什么好吃的？","기념품 어디서 사?","사진 찍기 좋은 곳 어디야?","경로 추천해줘","지금 일정 알려줘","다음에 어디 가?","Recommend a route","태종대 어떻게 가?","How do I get to Taejongdae?","많이 걸어야 해?","힘들지 않은 코스야?","영도에서 유명한 음식이 뭐야?","택시는 어떻게 불러요?","배고파요","다리 아파요","이송도 전망대 빼줘"].map(f))})()`,
    expect: `["near","near","rec","near","rec","rec","near","where","where","plan","plan","next","plan","go","go","walk","walk","free","free","-","P","P"]`,
  },
  {
    name: "팀: 외국어 질문도 답만 하고, 'remove·外して·去掉 ○○'는 그곳을 뺌 (챗봇 안내 문구가 알려 주는 말 그대로)",
    src: "2026-12-17 사용자 요청 '외국어도 챗봇 돌려서 테스트해줘' (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"taejongdae","huinnyeoul","isongdo","momos"`)}
      const f=(l,x)=>{state.lang=l;state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x),o=teamAnswer(tm,r,false);
        return tm.prop?(tm.prop.gone.length?"-"+tm.prop.ids.filter(i=>["taejongdae","momos"].includes(i)).join():"P"):tm.recAsk?"rec":r.info&&r.info!=="free"?r.info:r.near?"near":r.ask?"ask":o||"-"};
      const out=[["Remove Taejongdae","Please remove Momos Coffee","Is there a bus to Taejongdae?","Can I walk to Huinnyeoul?","Are there many stairs?","Where can I eat?","Best seafood restaurant?","How long does it take to get to the airport?","How long do I have?"].map(x=>f("en",x)),
        ["太宗台を外して","太宗台行きのバスはありますか？","階段は多いですか？","ルートを見せて","ランチはどこがいい？","写真を撮るのにいい場所はどこ？","雨なのでどこに行けばいい？"].map(x=>f("ja",x)),
        ["去掉太宗台","太宗台远吗？","台阶多吗？","推薦路線","帮我安排行程"].map(x=>f("zh",x))];
      state.lang="ko";return JSON.stringify(out)})()`,
    expect: `[["-momos","-taejongdae","go","go","walk","rec","near","free","ask"],["-momos","go","walk","plan","near","where","-taejongdae,momos"],["-momos","go","walk","plan","plan"]]`,
  },
  {
    name: "AI 가이드: 숫자만 든 조각(서버가 17을 글자가 아니라 숫자로 보냄)도 빠뜨리지 않음 — '17:30 关门'이 ':30 关门'이 되지 않게",
    src: "2026-12-17 배포 사이트에서 외국어 챗봇 확인 중 발견 (js/18c-team-ask.js askStream)",
    code: `(async()=>{const c=(r,d)=>"data: "+JSON.stringify({...(d!==undefined?{choices:[{delta:{content:d}}]}:{}),response:r})+"\\n\\n";
      const body=[c("关门 ","关门 "),c(17,"17"),c(":",":"),c(0,"00"),c(" / "),c(21),c(":30"),c("",""),c(undefined),"data: [DONE]\\n\\n"].join("");
      const sv=fetch;let sent=false;fetch=async()=>({ok:true,body:{getReader:()=>({read:async()=>sent?{done:true}:(sent=true,{done:false,value:body})})}});
      const D=globalThis.TextDecoder;globalThis.TextDecoder=function(){return {decode:x=>x||""}};
      try{return await askStream({},()=>{})}finally{fetch=sv;globalThis.TextDecoder=D}})()`,
    expect: "关门 17:00 / 21:30",
  },
  {
    name: "팀: 음식 낱말이 든 질문도 일정을 바꾸지 않음 ('해녀가 뭐야?'는 설명, '맛집 좀'·'조개구이 먹을 수 있는 곳?'은 목록). 외국어 장소 이름으로 가는 길 묻기. '배고파요'·'회 먹고 싶어요'도 일정을 바꾸지 않음(2026-12-18)",
    src: "2026-12-17 챗봇 500문장 테스트 (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET.replace(`"huinnyeoul","isongdo","namhang","kkangkkangi"`,`"taejongdae","huinnyeoul","isongdo","momos"`)}
      const f=(l,x)=>{state.lang=l;state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x),o=teamAnswer(tm,r,false);
        return tm.prop?"P":tm.recAsk?"rec":r.info&&r.info!=="free"?r.info+(r.info==="go"?":"+infoGoTo(r).to:""):r.near?"near":r.ask?"ask":o||"-"};
      const out=[["ko","해녀가 뭐야?"],["ko","맛집 좀"],["ko","조개구이 먹을 수 있는 곳?"],["ko","삼진어묵 가는 길"],["ko","비 그쳤어?"],["ko","배 시간까지 얼마나 남았어?"],["en","How do I get to the museum?"],["ja","モモスコーヒーまで何分ですか？"],["ja","降水確率は？"],["zh","去海洋博物馆怎么走？"],["zh","怎麼去白灘文化村？"],["zh","有面包店吗？"],["ko","배고파요"],["ko","회 먹고 싶어요"]].map(x=>f(...x));
      state.lang="ko";return JSON.stringify(out)})()`,
    expect: `["free","near","near","go:samjin","wx","ask","go:museum","go:momos","wx","go:museum","go:huinnyeoul","near","-","-"]`,
  },
  {
    name: "팀: 장소에 대한 질문을 귀항 시간·맛집 목록·일정 변경으로 잘못 답하지 않음 ('영도대교 언제 열려?', '삼진어묵은 왜 유명해?')",
    src: "2026-12-17 챗봇 500문장 테스트 뒤 새 문장 확인 (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET}
      const f=(l,x)=>{state.lang=l;state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x),o=teamAnswer(tm,r,false);
        return tm.prop?"P":tm.recAsk?"rec":r.info&&r.info!=="free"?r.info:r.near||tm.log.at(-1)?.spare?.length?"near":r.ask?"ask":o||"-"};
      const out=[["ja","影島大橋はいつ開きますか？"],["zh","影岛大桥什么时候打开？"],["ko","삼진어묵은 왜 유명해?"],["ko","해녀촌 해산물 가격대가 어때?"],["en","What's a good souvenir from Busan?"],["en","Which bus goes to Taejongdae?"],["ko","비 예보 있어?"],["en","Is it sunny today?"],["zh","今天我们去哪些地方？"],["ko","몇 시까지 돌아가야 해?"],["en","When do I have to be back?"]].map(x=>f(...x));
      state.lang="ko";return JSON.stringify(out)})()`,
    expect: `["free","free","free","free","free","go","wx","wx","plan","ask","ask"]`,
  },
  {
    name: "AI 가이드 연결이 안 돼도 '잘 모르는 말'이라고 하지 않음: 해녀·장소 소개는 앱이 답하고, 나머지는 연결이 안 된다고 말함 (4개 언어)",
    src: "2026-12-17 사용자 제보 '해녀가 뭐냐고 물으니까 잘 모르는 말이라고 하는데' (js/18j-team-info.js infoOffline)",
    code: `(async()=>{${TEAM_SET}
      const f=async(l,x)=>{state.lang=l;state.team=null;await teamSend(x);return teamState().log.at(-1).steps.map(s=>s.txt).join()};
      const a=[await f("ko","해녀가 뭐야?"),await f("en","What is haenyeo?"),await f("ja","海女とは何ですか？"),await f("zh","海女是什么？"),await f("ko","흰여울문화마을은 어떤 곳이야?"),await f("ko","한국 전압은 몇 볼트야?"),await f("ko","흰여울문화마을 입장료 얼마야?")];
      state.lang="ko";const huh=Object.values(TEAMT).map(t=>t.huh),d=findPlace("huinnyeoul").d.ko;
      return JSON.stringify([a.some(x=>huh.includes(x)),/잠수/.test(a[0]),/div/.test(a[1]),/潜/.test(a[2]),/潜/.test(a[3]),a[4].includes(d),/연결/.test(a[5]),/연결/.test(a[6])&&!a[6].includes(d)])})()`,
    expect: "[false,true,true,true,true,true,true,true]",
  },
  {
    name: "팀: 크루즈 출발(출항) 시각을 물으면 귀항 기한이 아니라 출항 시각을 답함. 돌아갈 시각 질문·시각을 알려 주는 말·시간이 바뀐 말은 그대로 (4개 언어)",
    src: "2026-12-17 사용자 제보 '크루즈 출발시간 물어보는데 자꾸 돌아가야하는 시간알려주는거같아' (js/18j-team-info.js INFO_SHIP)",
    code: `(()=>{${TEAM_SET}
      const f=(l,x)=>{state.lang=l;state.team=null;const tm=teamState();tm.here="T";const r=teamRead(x);teamAnswer(tm,r,false);const m=tm.log.at(-1);
        return (r.info==="ship"?"ship":r.ask?"ask":r.dep?(r.dep.unknown?"dep?":"dep"):"-")+(r.info==="ship"&&!(m?.steps?.[0]?.txt||"").split("\\n")[0].includes(hmD(lastR.c.dep))?"!시각없음":"")};
      const A=[["ko","크루즈 출발시간 알려줘"],["ko","크루즈 몇 시에 출발해?"],["ko","배 몇 시에 떠나?"],["ko","출항 시간이 언제야?"],["ko","크루즈 출항시간"],["ko","배 시간 알려줘"],["en","What time does the ship leave?"],["en","What's the departure time?"],["en","When do we set sail?"],["ja","船は何時に出港しますか？"],["ja","クルーズの出発時間は？"],["zh","邮轮几点出发？"],["zh","开船时间是什么时候？"]].map(x=>f(...x));
      const B=[["ko","몇 시까지 돌아가야 해요?"],["ko","배 몇 시까지 타야 해?"],["ko","배 떠나기 전까지 얼마나 남았어?"],["en","What time must I be back on the ship?"],["en","What time is all aboard?"],["ja","何時までに船に戻ればいい？"],["zh","最晚几点要回船？"],["ko","배 오후 3시 반에 떠요"],["en","The ship leaves at 3:30pm"],["zh","船下午三点半开"],["ko","출항 시간이 바뀌었어요"],["ko","버스 출발 시간 알려줘"]].map(x=>f(...x));
      state.lang="ko";return JSON.stringify([[...new Set(A)],B])})()`,
    expect: `[["ship"],["ask","ask","ask","ask","ask","ask","ask","dep","dep","dep","dep?","-"]]`,
  },
  {
    name: "팀: 손님이 말한 위치는 다음 말에도 남고 GPS가 덮어쓰지 않음. 일정에 없는 곳도, 안내 예문 그대로도 알아들음 (4개 언어)",
    src: "2026-12-17 사용자 제보 '흰여울 마을에있다고하고 맛집추천하니까 다시 잘못찍힌 장소 기준으로 추천' (js/18d-team-where.js whereSaid)",
    code: `(async()=>{${TEAM_SET}
      const g0=whereGps,bad=COORD.T.map((x,i)=>x+(i?.001:0));let ll=bad;whereGps=async()=>ll;
      const A={ko:"근처 맛집 추천해 주세요",en:"Recommend a restaurant nearby",ja:"近くのおいしいお店を教えて",zh:"推荐附近的美食"};
      const f=async(l,...q)=>{state.lang=l;state.team=null;ll=bad;for(const x of q){if(Array.isArray(x)){ll=x;continue}await teamSend(x)}
        const b=state.team.log.findLast(m=>m.spare?.length),id=b?.spare[0].id,c=b&&(COORD[id]||foodById(id)?.ll);
        return Object.entries({huinnyeoul:COORD.huinnyeoul,taejongdae:COORD.taejongdae,T:bad}).map(([k,v])=>[k,c?distM(c,v):1e9]).sort((x,y)=>x[1]-y[1])[0][0]};
      const W=WHERE_T,ex=l=>W[l].tip.match(/["「“](.+?)["」”]/)[1],h=COORD.huinnyeoul;
      const out=[await f("ko",A.ko),await f("ko",ex("ko"),A.ko),await f("ko","흰여울 마을에있어",A.ko,A.ko),await f("en",ex("en"),A.en),await f("ja",ex("ja"),A.ja),await f("zh",ex("zh"),A.zh),
        await f("ko","지금 태종대예요",A.ko),await f("ko","흰여울마을인데 근처 맛집 추천해줘"),await f("ko","태종대 근처 맛집 추천해줘"),await f("ko","태종대 근처 맛집 추천해줘",A.ko),
        await f("ko","흰여울마을에 있어요","나 터미널이야",A.ko),await f("ko","터미널에 있어요",h,A.ko),await f("ko","흰여울마을에 있어요",A.ko,COORD.taejongdae,A.ko)];
      state.lang="ko";state.team=null;ll=bad;await teamSend("삼진어묵에 있어요");const t1=teamState(),r1=[!!t1.prop,/삼진어묵/.test(t1.log.at(-1).steps[0].txt),/삼진어묵/.test(whereLine(t1)),/말씀하신/.test(whereLine(t1))];
      const no=["흰여울에서 태종대까지 어떻게 가?","태종대는 어떤 곳이에요?","흰여울에 있었어요","태종대 빼줘","터미널에 몇 시까지 있어야 해?","태종대에 있는 맛집 추천해줘","I'm interested in Taejongdae"].map(x=>teamRead(x).said||null);
      whereGps=g0;return JSON.stringify([out,r1,no])})()`,
    expect: `[["T","huinnyeoul","huinnyeoul","huinnyeoul","huinnyeoul","huinnyeoul","taejongdae","huinnyeoul","taejongdae","T","T","huinnyeoul","taejongdae"],[false,true,true,true],[null,null,null,null,null,null,null]]`,
  },
  {
    name: "팀: 팁을 줘야 하는지 물으면 정해진 답 (4개 언어). '여행 팁 알려줘'는 AI 가이드에게",
    src: "2026-12-17 사용자 요청: AI가 '10%가 관례'라고 틀리게 답함 (js/18i-team-faq.js)",
    code: `JSON.stringify(["팁 줘야 해?","한국은 팁 문화가 있어요?","식당에서 팁 얼마나 줘야 하나요","Do I need to tip?","Should we tip the taxi driver?","Is tipping expected in Korea?","How much should I tip?","チップは必要ですか？","需要给小费吗？","여행 팁 알려줘","꿀팁 있어?","Any tips for visiting Yeongdo?","Give me a tip"].map(x=>TEAM_FAQ.find(q=>q.re.test(x))?.k||"-"))`,
    expect: `["tip","tip","tip","tip","tip","tip","tip","tip","tip","-","-","-","-"]`,
  },
  {
    name: "팀: '흰여울 문화마을 근처 횟집'은 흰여울 기준 횟집만, '근처'가 없어도('태종대 맛집') 그곳 기준 (4개 언어)",
    src: "2026-12-17 사용자 제보 '흰여울 문화마을 근처 횟집 검색해도 크루즈터미널에서 가까운 밥집만 알려줘' (js/18j-team-info.js nearAt, js/18d-team-where.js whereFood)",
    code: `(async()=>{${TEAM_SET}
      const g0=whereGps;whereGps=async()=>null;
      const f=async(l,x)=>{state.lang=l;state.team=null;await teamSend(x);const tm=teamState(),m=tm.log.at(-1),n=teamRead(x).nearAt;
        const raw=(m.spare||[]).every(y=>{const z=foodById(y.id);return z&&moodTagsOf(z.n).some(k=>/raw/.test(k))});
        const d=(m.spare||[]).map(y=>distM(COORD[n]||COORD.T,COORD[y.id]||foodById(y.id).ll));
        return [n,tm.prop?"P":tm.recAsk?"rec":m.spare?.length?"list":"-",raw&&!!m.spare?.length,d.every((v,i)=>!i||v>=d[i-1]-1),n&&m.steps[0].txt.includes(whereName(n))].join()};
      const out=[];for(const x of [["ko","흰여울 문화마을 근처 횟집"],["ko","흰여울 문화마을 근처 횟집 검색해줘"],["ko","흰여울 횟집"],["en","Sashimi restaurant near Huinnyeoul Village"],["ja","白瀬文化村の近くの刺身のお店"],["zh","白滩文化村附近的生鱼片店"]])out.push(await f(...x));
      const o2=[];for(const x of [["ko","태종대 맛집"],["ko","깡깡이마을 쪽 밥집"],["ja","太宗台周辺のグルメ"],["zh","太宗台附近的美食"]])o2.push((await f(...x)).split(",").filter((_,i)=>i!==2).join());
      state.lang="ko";const no=["작은시장횟집 넣어줘","모모스커피 카페","태종대 빼고 맛집"].map(x=>teamRead(x).nearAt||null);
      whereGps=g0;return JSON.stringify([[...new Set(out)],o2,no])})()`,
    expect: `[["huinnyeoul,list,true,true,true"],["taejongdae,list,true,true","kkangkkangi,list,true,true","taejongdae,list,true,true","taejongdae,list,true,true"],[null,null,null]]`,
  },
  {
    name: "팀: 삼진어묵에서 유명한 어묵을 물으면 대표 메뉴(어묵고로케)로 답함 (4개 언어). 가는 길·근처 맛집·넣기는 그대로",
    src: "2026-12-18 제보 '삼진어묵에서 제일 유명한 어묵 말해달라 했는데 딴소리' (인기 밥집 3곳을 보여 줌) (js/18i-team-faq.js samjin)",
    code: `(()=>{const k=x=>TEAM_FAQ.find(q=>q.re.test(x))?.k||"-",L={
      samjin:["삼진어묵에서 제일 유명한 어묵 말해줘","삼진어묵에서 제일 유명한 어묵 말해달라","삼진어묵 뭐가 유명해?","삼진어묵 대표 메뉴가 뭐야?","삼진어묵에서 뭐 먹어야 돼?","삼진어묵 추천 메뉴 알려줘","What's the most famous fish cake at Samjin?","What should I eat at Samjin Eomuk?","三進かまぼこで一番有名なのは？","三进鱼糕最有名的是什么？"],
      "-":["삼진어묵 어떻게 가?","삼진어묵 근처 맛집 추천해줘","삼진어묵 넣어줘","삼진어묵 빼줘","삼진어묵 몇 시에 열어?","How do I get to Samjin?","삼진어묵 근처 유명한 카페"]};
      const bad=Object.entries(L).flatMap(([w,xs])=>xs.filter(x=>k(x)!==w).map(x=>x+"="+k(x)));
      const q=TEAM_FAQ.find(y=>y.k==="samjin");return JSON.stringify([bad,!!q&&["ko","en","ja","zh"].every(l=>/고로케|croquette|コロッケ|可乐饼/.test(q.a[l]))])})()`,
    expect: `[[],true]`,
  },
  {
    name: "팀: 맛집 14곳의 대표 메뉴를 물으면 정해진 답 (4개 언어). 근처·가는 길·영업시간·넣기는 그대로",
    src: "2026-12-18 사용자 요청: 확실한 15곳 대표 메뉴를 챗봇 답에 (research/대표메뉴-맛집39-2026-12-18.md, js/18i-team-faq.js TEAM_MENU)",
    code: `(()=>{const k=x=>TEAM_FAQ.find(q=>q.re.test(x))?.k||"-",L={
      "그라치에":["그라치에 대표 메뉴 뭐야?","그라치에에서 뭐 먹어야 돼?","What's good at Grazie?"],
      "스페이스 원지":["스페이스 원지 뭐가 유명해?","원지 대표 메뉴 알려줘"],
      "몽작":["몽작 뭐가 맛있어?","モンジャクのおすすめは？"],
      "재기돼지국밥":["재기돼지국밥 뭐가 유명해?","Jaegi pork soup what should I order?"],
      "아르프":["아르프 대표 메뉴","What's the signature dish at ARP?","アルプの人気メニューは？"],
      "도날드즉석떡볶이":["도날드 떡볶이 뭐가 유명해?"],
      "제주복국":["제주복국 대표 메뉴가 뭐예요?","济州河豚汤有什么招牌菜？"],
      "태종대짬뽕":["태종대짬뽕 뭐가 유명해?","What is Taejongdae Jjamppong famous for?"],
      "선인장식당 영도본점":["선인장식당 대표 메뉴 알려줘"],
      "화복반점":["화복반점 뭐 먹어?"],
      "백설대학":["백설대학 뭐가 맛있어?","백설대학 추천 메뉴"],
      "카페 385":["카페 385 시그니처 뭐야?","カフェ385の名物は？"],
      "선생조고매":["선생조고매 뭐가 유명해?","Seonsaeng Jogomae signature drink?"],
      "무명일기":["무명일기 대표 메뉴 뭐야?"],
      "-":["그라치에 어떻게 가?","몽작 근처 카페","아르프 몇 시에 열어?","백설대학 넣어줘","태종대 맛집 추천해줘","태종대 뭐가 유명해?","385번 버스 어디서 타?","카페 추천해줘","How do I get to Grazie?"]};
      const bad=Object.entries(L).flatMap(([w,xs])=>xs.filter(x=>k(x)!==w).map(x=>x+"="+k(x)));
      const ms=TEAM_FAQ.filter(q=>TEAM_MENU[q.k]),full=ms.length===14&&ms.every(q=>["ko","en","ja","zh"].every(l=>q.a[l]&&!/undefined/.test(q.a[l])));
      return JSON.stringify([bad,full])})()`,
    expect: `[[],true]`,
  },
  {
    name: "팀: '○○에서 … 말해줘/알려줘'는 손님이 그곳에 와 있다는 말이 아님",
    src: "2026-12-18 제보 '삼진어묵에서 제일 유명한 어묵 말해줘' → 삼진어묵에 있다고 읽음 (js/18j-team-info.js teamRead said)",
    code: `JSON.stringify(["삼진어묵에서 제일 유명한 어묵 말해줘","흰여울문화마을에서 볼 거 알려줘","태종대에서 뭐 하는지 설명해 줘"].map(x=>teamRead(x).said||null).concat(teamRead("흰여울문화마을에 있어요").said))`,
    expect: `[null,null,null,"huinnyeoul"]`,
  },
  {
    name: "팀: 대화창에 'AI가 잘못된 정보를 줄 수 있다'는 안내 (4개 언어)",
    src: "2026-12-18 사용자 요청 (js/18b-team-chat.js warn)",
    code: `(()=>{const l0=state.lang,w={ko:/잘못된 정보/,en:/wrong information/,ja:/誤った情報/,zh:/错误信息/};const r=Object.keys(w).filter(l=>{state.lang=l;return !w[l].test(teamT().warn||"")});state.lang=l0;return JSON.stringify(r)})()`,
    expect: `[]`,
  },
  {
    name: "팀: 영도대교 들어 올리기·환전·택시 부르기는 정해진 답 (4개 언어). 가는 길·넣기·요금 등 다른 말은 그대로",
    src: "2026-12-17 사용자 요청: AI가 엉뚱하거나 확인 안 된 답을 함 (js/18i-team-faq.js). 도개 행사는 2026-10-10부터 점검으로 중단 (부산시설공단)",
    code: `(()=>{const k=x=>TEAM_FAQ.find(q=>q.re.test(x))?.k||"-",L={
      lift:["영도다리는 왜 들려?","영도대교 언제 열려?","영도대교 몇 시에 올라가?","도개 행사 언제 해?","When does Yeongdo Bridge open?","Why does the Yeongdo bridge lift?","影島大橋はいつ開きますか？","影岛大桥什么时候打开？"],
      money:["환전은 어디서 해?","환전소 있어?","Where can I exchange money?","Is there a currency exchange?","両替はどこでできますか？","哪里可以换钱？"],
      taxi:["택시는 어떻게 불러요?","택시 어디서 잡아?","How do I get a taxi?","How can I call a cab?","タクシーはどう呼ぶ？","怎么叫出租车？"],
      "-":["영도대교 어떻게 가?","영도대교 넣어줘","영도대교 들렸다가 갈래","영도대교 근처 문 연 카페","영도대교는 어떤 곳이야?","How old is Yeongdo Bridge?","택시로 태종대 얼마나 걸려?","태종대까지 택시비 얼마야?","How much is a taxi to Taejongdae?","택시 타고 흰여울 어떻게 가?","坐出租车去影岛大桥多久？"]};
      const bad=Object.entries(L).flatMap(([w,xs])=>xs.filter(x=>k(x)!==w).map(x=>x+"="+k(x)));
      const full=["lift","money","taxi"].every(x=>{const q=TEAM_FAQ.find(y=>y.k===x);return q&&["ko","en","ja","zh"].every(l=>q.a[l])});
      return JSON.stringify([bad,full,/중단/.test(findPlace("bridge").d.ko)])})()`,
    expect: `[[],true,true]`,
  },
  {
    name: "팀: '영도대교 시간'은 도개(들어 올리기) 안내로 답함. 장소 이름 + '시간'에 일정 읽기 AI가 '시간을 묻는다(ask_time)'고 해도 귀항 시간으로 답하지 않음. 가는 시간·귀항 시간 질문은 그대로",
    src: "2026-12-18 사용자 제보 '챗봇에 영도대교 시간이라고 치니까 되돌아갈 시간만 나오는데?' (js/18i-team-faq.js lift, js/18-team.js teamMerge)",
    code: `(()=>{${TEAM_SET}
      const k=x=>TEAM_FAQ.find(q=>q.re.test(x))?.k||"-";
      const lift=["영도대교 시간","영도대교 몇시","영도다리 시간 알려줘","영도대교 시간이 어떻게 돼?","Yeongdo Bridge time","What time is the Yeongdo Bridge lift?","影島大橋の時間","影岛大桥时间","影岛大桥几点"];
      const not=["영도대교까지 시간 얼마나 걸려?","영도대교 가는 시간","영도대교에서 몇 시까지 돌아가야 해?","영도대교 들렀다 가면 시간 괜찮아?"];
      const bad=[...lift.filter(x=>k(x)!=="lift"),...not.filter(x=>k(x)==="lift").map(x=>x+"=lift")];
      const ask=x=>{state.team=null;const tm=teamState();tm.here="T";return teamMerge(teamRead(x),{ask_time:true,remove:[],moods:[]},x).ask};
      return JSON.stringify([bad,ask("영도대교 시간"),ask("태종대 시간"),ask("시간 괜찮아?"),ask("몇 시까지 배로 돌아가야 해?")])})()`,
    expect: `[[],false,false,true,true]`,
  },
  {
    name: "팀: 코스가 비었을 때(시간 부족) '경로 추천해줘' → 빈 코스 대신 터미널로 가라고 답함",
    src: "2026-12-17 화면 확인 중 발견 (js/18j-team-info.js)",
    code: `(()=>{${TEAM_SET}
      const r=lastR,f=end=>{lastR={...r,chosen:[],sim:{...r.sim,stops:[],end}};state.team=null;const tm=teamState();teamAnswer(tm,teamRead("경로 추천해줘"),false);const s=tm.log.at(-1).steps[0].txt;return [s.includes("추천 코스"),/터미널로/.test(s)]};
      const out=[f(r.allAboard+5),f(r.allAboard-60)];lastR=r;return JSON.stringify(out)})()`,
    expect: "[[false,true],[false,true]]",
  },
  {
    name: "팀: 질문에는 AI가 날씨·피곤함·배고픔을 지어내도 일정에 쓰지 않음. 상황을 말한 글은 AI 읽기를 그대로 씀",
    src: "2026-12-17 사용자 제보 (js/18-team.js teamMerge)",
    code: `(()=>{const ai={weather:"rain",tired:true,need:"cafe",hurry:true,ask_time:false,moods:[],remove:[]},m=x=>{const r=teamMerge(teamRead(x),ai,x);return [r.wx,r.tired,r.need,r.hurry]};
      return JSON.stringify([m("우산 필요해?"),m("국밥집 어디야?"),m("옷이 다 젖었어요")])})()`,
    expect: `[[null,false,null,false],[null,false,"food",false],["rain",true,"cafe",true]]`,
  },
  // ---------- ⏰ 앱 화면 안 출발 알림 (js/19-return-alert.js) ----------
  // 코스: 16:40(1000분)에 터미널로 출발, 승선 마감 18:00(1080분)
  {
    name: "출발 알림 서버 일정: 크루즈 날짜 0시 + 출발·승선 마감·출항 분을 밀리초 시각으로 (앱을 닫아도 오는 웹 푸시용)",
    src: "2026-12-10 사용자 요청 '알림 받기 안 누르고 자동으로 알림'",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;lastR={c:CRUISES[0],sim:{leave:1000},allAboard:1080};const p=raPushInfo();const b=new Date("2027-01-01T00:00").getTime();return JSON.stringify([(p.leave-b)/6e4,(p.ab-b)/6e4,(p.dep-b)/6e4])})()`,
    expect: `[1000,1080,1320]`,
  },
  {
    name: "이어 보기: 결과 화면 상태를 저장 → 다시 열면 같은 배·답·고친 경로로 결과 화면 (아이폰이 페이지를 내렸다 다시 열어도)",
    src: "2026-12-10 사용자 요청 '홈버튼 눌렀다가 다시 들어가면 처음 화면으로 되어 있어' (js/19d-resume.js)",
    code: `(()=>{setCruiseDate("2027-01-01");const c=CRUISES[0];state.ship=c.id;state.a={...blankA(),comp:"couple",interests:["cafe"]};state.route=["huinnyeoul","momos"];state.dwell={momos:40};state.resTab="tl";state.screen="result";
      rsSave();const saved=rsLoad();
      state.screen="home";state.ship=null;state.a=blankA();state.route=null;state.dwell={};
      const id=rsPick(saved);rsApply(saved,id);
      return JSON.stringify([state.screen,state.ship===c.id,state.a.comp,state.a.interests,state.route,state.dwell.momos,state.resTab,state.cdate])})()`,
    expect: `["result",true,"couple",["cafe"],["huinnyeoul","momos"],40,"tl","2027-01-01"]`,
  },
  {
    name: "이어 보기 안 함: 24시간 지남 · 배가 떠남 · 배를 못 찾음, 순서가 바뀌어도 이름이 같은 배는 찾음",
    src: "2026-12-10 사용자 요청 (js/19d-resume.js rsPick)",
    code: `(()=>{setCruiseDate("2027-01-01");const c=CRUISES[0];const s={v:1,ts:Date.now(),cdate:"2027-01-01",ship:c.id,shipName:c.name,a:blankA()};
      const old=rsPick({...s,ts:Date.now()-25*3600e3}),gone=rsPick({...s,shipName:"NO SUCH SHIP",ship:"x"}),moved=rsPick({...s,ship:"d20270101_9"});
      const left=rsPick(s,Date.now())&&(()=>{const n=Date.now;Date.now=()=>new Date("2027-01-01T00:00").getTime()+(c.dep+1)*6e4;try{return rsPick({...s,ts:Date.now()})}finally{Date.now=n}})();
      return JSON.stringify([old,gone,moved===c.id,left])})()`,
    expect: `[null,null,true,null]`,
  },
  {
    name: "📅 캘린더: 아이폰은 Worker /ics 주소(구글 캘린더 링크 없음), 안드로이드는 .ics 파일 + 구글 캘린더 링크",
    src: "2026-12-10 사용자 요청 '아이폰은 홈 추가 말고 알림 오는 방법' → 캘린더에 넣기 (js/19b-calendar.js calHref)",
    code: `(()=>{state.lang="ko";setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;lastR={c:CRUISES[0],sim:{leave:1000},allAboard:1080};const ev=calEvent();
      navigator.userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";const ios=calHref(ev);
      navigator.userAgent="Mozilla/5.0 (Linux; Android 14) Chrome/130";const and=calHref(ev);
      return JSON.stringify([ios.href.replace(/^.*\\/ics\\?/,"/ics?"),ios.download,!!ios.gcal,and.href.startsWith("data:text/calendar"),and.download,and.gcal.startsWith("https://calendar.google.com/")])})()`,
    expect: `["/ics?l=ko&d=2027-01-01&lv=1000&ab=1080&dp=1320&s=ADORA+MAGIC+CITY","",false,true,"dock-and-go-2027-01-01.ics",true]`,
  },
  {
    name: "📅 캘린더 파일: 출발 16:40(한국) = 07:40Z, 알림 30분 전·출발 시각, '터미널 도착 기한' 문구, 75바이트 접기",
    src: "2026-12-10 사용자 요청 (js/19b-calendar.js calIcs)",
    code: `(()=>{state.lang="ko";const t=calIcs({ds:"2027-01-01",leave:1000,ab:1080,dep:1320,ship:"DEMO CRUISE 17:00"});const un=t.replace(/\\r\\n /g,"");
      return JSON.stringify([/DTSTART:20270101T074000Z/.test(t),/DTEND:20270101T090000Z/.test(t),(t.match(/TRIGGER:/g)||[]).length,/TRIGGER:-PT30M/.test(t),
        un.includes("터미널 도착 기한 18:00 · 출항 22:00"),t.split("\\r\\n").every(l=>new TextEncoder().encode(l).length<=75)])})()`,
    expect: `[true,true,2,true,true,true]`,
  },
  {
    name: "출발 알림: 위치 모를 때 → 30분 전 예고·출발·10분 넘게 늦으면 서두르기·마감 지남",
    src: "2026-12-09 사용자 요청 '앱 화면 안 출발 알림'",
    code: `JSON.stringify([960,970,999,1000,1009,1010,1080].map(n=>returnStage(n,{leave:1000,allAboard:1080},null).stage))`,
    expect: `["wait","soon","soon","go","go","late","past"]`,
  },
  {
    name: "출발 알림: 코스보다 앞서 있어도 코스 출발 시각보다 늦게 알리지 않음",
    src: "2026-12-09 사용자 요청",
    code: `JSON.stringify((s=>[s.leave,s.byGps,s.stage])(returnStage(975,{leave:1000,allAboard:1080},{min:15,taxi:8})))`,
    expect: `[1000,false,"soon"]`,
  },
  {
    name: "출발 알림: 지금 위치에서 터미널이 멀면(도보 90분) 더 일찍 알림",
    src: "2026-12-09 사용자 요청",
    // 1080 − 90 − 여유 10 = 980분(16:20)에 출발해야 함 → 950부터 예고
    code: `JSON.stringify([949,950,980].map(n=>(s=>[s.leave,s.byGps,s.stage])(returnStage(n,{leave:1000,allAboard:1080},{min:90,taxi:40}))))`,
    expect: `[[980,true,"wait"],[980,true,"soon"],[980,true,"go"]]`,
  },
  {
    name: "출발 알림: 택시로 가도 승선 마감에 빠듯하면 바로 '택시 권함'",
    src: "2026-12-09 사용자 요청",
    code: `returnStage(1040,{leave:1000,allAboard:1080},{min:90,taxi:40}).stage`,
    expect: `late`,
  },
  {
    name: "출발 알림: 지금 위치→터미널 시간 (터미널 바로 옆은 몇 분, 영도 밖이면 위치 무시)",
    src: "2026-12-09 사용자 요청",
    code: `JSON.stringify([(raLegFrom(COORD.T)||{}).min<=5,raLegFrom(COORD.taejongdae)!=null,raLegFrom([37.5665,126.978])])`,
    expect: `[true,true,null]`,
  },
  {
    name: "출발 알림 팝업: 단계마다 한 번만, 기다리는 중(wait)엔 안 띄움, 늦게 열면 지금 단계만",
    src: "2026-12-09 사용자 요청",
    code: `JSON.stringify([raPopupFor("wait",{}),raPopupFor("soon",{}),raPopupFor("soon",{soon:1}),raPopupFor("go",{soon:1}),raPopupFor("go",{})])`,
    expect: `[null,"soon",null,"go","go"]`,
  },
  {
    name: "출발 알림: 코스를 못 짠 날(승선 마감 직전)에도 쓰고, 출발 시각은 승선 마감을 넘지 않음, 배가 떠나면 숨김",
    src: "2026-12-08 사용자 제보 'DEMO CRUISE에서 2시간 전에는 못 돌아온다고만 떠 있어'",
    code: `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;JSON.stringify([19*60+55,22*60].map(n=>{const c=CRUISES[0];lastR={c,sim:{leave:n},allAboard:c.dep-120,none:true};const r=(nowMinOfCruiseDay=()=>n,raPlan());return r?[raLeave(r),returnStage(n,{leave:raLeave(r),allAboard:r.allAboard},null).stage]:null}))`,
    expect: `[[1195,"go"],null]`,
  },
  {
    name: "출발 알림: 남은 시간 글 (1시간 20분 / 25분, 4개 언어)",
    src: "2026-12-09 사용자 요청",
    code: `JSON.stringify(["ko","en","ja","zh"].map(l=>{state.lang=l;return [raDur(80),raDur(25)]}))`,
    expect: `[["1시간 20분","25분"],["1 h 20 min","25 min"],["1時間20分","25分"],["1小时20分钟","25分钟"]]`,
  },

  {
    name: "출발 알림 팝업: 늦게 열어 20분 남았으면 제목도 '20분 뒤' (늘 30분이 아님)",
    src: "2026-12-09 화면 확인 중 발견",
    code: `(()=>{state.lang="ko";const r={c:{dep:1200},allAboard:1080};return raText(returnStage(980,{leave:1000,allAboard:1080},null),r,null,980)[0]})()`,
    expect: `⏰ 20분 뒤 터미널로 출발해요`,
  },
  {
    name: "출발 알림: 승선 마감이 지나도 출항 전이면 '지금 바로 터미널로' (마감 지남 안내만 하지 않음), 택시 시간·출항까지 남은 시간",
    src: "2026-12-09 사용자 지적 '19시 출항인데 17시 이후면 마감 지난 게 아니라 빨리 가야 하는 거 아냐?'",
    code: `(()=>{state.lang="ko";state.cdate="";const r={c:{dep:1140},allAboard:1020,sim:{leave:1020}};const s=returnStage(1035,{leave:1020,allAboard:1020},null);
      const p=raText(s,r,{min:20,taxi:12,mode:"bus"},1035);const st={s,today:true,now:1035};
      return JSON.stringify([s.stage,p[0],/19:00에 떠나요/.test(p[1])&&/택시 12분/.test(p[1]),raLine(r,st),raTimes(r,st).replace(/<br>/g," / ").replace(/<[^>]+>/g,"")])})()`,
    expect: `["past","🚨 지금 바로 터미널로 가세요",true,"🚨 지금 바로 터미널로 가세요 · 출항까지 1시간 45분","터미널 도착 기한 17:00 지남 · 출항 19:00"]`,
  },
  {
    name: "출발 알림 상자: 출발 · 터미널 도착 기한을 한 줄에 ('승선 마감'이라고 하지 않음, 2026-12-11 두 줄 → 한 줄)",
    src: "2026-12-10 사용자 요청 '출항 2시간 전은 BPA 안내의 터미널 도착 시각이라 승선 마감이 아님'",
    code: `(()=>{state.lang="ko";const r={c:{dep:1200},allAboard:1080};return raTimes(r,{s:{stage:"wait",leave:1000},today:true,now:900}).replace(/<br>/g," / ").replace(/<[^>]+>/g,"")})()`,
    expect: `출발 16:40 · 터미널 도착 기한 18:00`,
  },
  {
    name: "스탬프: 장소 50m 안이면 찍힘(가장 가까운 곳만, 그 자리에 계속 있어도 옆 가게는 안 찍힘), 멀면 안 찍힘, 3곳이면 완료(더 안 찍힘)",
    src: "2026-12-10 사용자 요청 (스탬프 쿠폰 + 갈매기 엽서, js/20-stamp.js)",
    code: `(()=>{${TEAM_SET}
      const a=stampAt(COORD.samjin,10),b=stampAt(COORD.samjin,10),c=stampAt([35.14,129.06],10);
      const d=stampAt(COORD.momos,10);stampAt(COORD.museum,10);const e=stampAt(COORD.taejongdae,10);
      return JSON.stringify([a&&a.id,b===null,c,d&&d.id,e,stampDone(),stampLoad().s.length])})()`,
    expect: `["samjin",true,null,"momos",null,true,3]`,
  },
  {
    name: "스탬프 시연: 주소 끝 ?stamp=full 이면 3곳 다 찍힌 여권(완료), 이 기기에는 저장 안 함. 다른 주소는 꺼짐",
    src: "2026-12-15 사용자 요청 '스탬프 다 모인 경우로 해서 깃에 올려줘' (js/20-stamp.js stampDemoOn·stampDemoData)",
    code: `(()=>{const d=stampDemoData(Date.now()),keep=stampData,before=localStorage.getItem("yd-stamp");
      stampData=d;stampSave();const same=localStorage.getItem("yd-stamp")===before;stampData=keep;
      return JSON.stringify([stampDemoOn("?stamp=full"),stampDemoOn("?xmas=1&stamp=full"),stampDemoOn(""),stampDemoOn("?stamp=fully"),stampDemoOn("?stamp=1"),d.s.map(x=>x.id),d.s.length>=STAMP_N,same])})()`,
    expect: `[true,true,false,false,false,["huinnyeoul","taejongdae","bridge"],true,true]`,
  },
  {
    name: "스탬프 시연 기간(STAMP_DEMO_DAY 2026-12-21 ~ STAMP_DEMO_END 2026-12-22)에는 주소 없이도 다 찍힌 여권, 전날·12-23 0시부터는 원래대로, ?stamp=0 이면 그날에도 끔",
    src: "2026-12-15 사용자 요청 '오늘 하루만 스탬프 다 찍힌 상태로 배포해줘', 2026-12-17 '오늘 자정까지만', 2026-12-18 '오늘 하루', 2026-12-21 '12/22일 자정까지 스탬프 전부 찍힌 걸로 해줘' (js/20-stamp.js STAMP_DEMO_DAY·STAMP_DEMO_END)",
    code: `JSON.stringify([STAMP_DEMO_DAY,STAMP_DEMO_END,stampDemoOn("",new Date(2026,11,21,0,0)),stampDemoOn("",new Date(2026,11,21,23,59)),stampDemoOn("",new Date(2026,11,22,12,0)),stampDemoOn("",new Date(2026,11,22,23,59)),stampDemoOn("",new Date(2026,11,20,23,59)),stampDemoOn("",new Date(2026,11,23,0,0)),stampDemoOn("?stamp=0",new Date(2026,11,22,12,0)),stampDemoOn("?stamp=full",new Date(2026,11,23,12,0))])`,
    expect: `["2026-12-21","2026-12-22",true,true,true,true,false,false,false,true]`,
  },
  {
    name: "스탬프 개수는 코스 장소 수에 맞춤: 1곳이면 1칸(1개 찍으면 완료), 2곳이면 2칸, 4곳이어도 3칸(음식·카페·장소 하나씩), 코스가 없으면 3칸",
    src: "2026-12-15 사용자 요청 '시간이 없어서 장소 추천이 1개나 2개만 나오는 경우에 스탬프도 그에 맞게 1개나 2개로' (js/20-stamp.js stampNeed)",
    code: `(()=>{const keepR=lastR,keep=stampData,course=(...ids)=>{lastR={sim:{stops:ids.map(id=>({p:findPlace(id)}))}}};
      try{const out=[];
        course("museum");stampData={d:stDay(),on:true,s:[]};out.push(stampNeed(),ppSlots().length);const a=stampAt(COORD.museum,5);out.push(a&&a.id,stampDone(),stampAt(COORD.samjin,5));
        course("museum","samjin");stampData={d:stDay(),on:true,s:[]};out.push(stampNeed(),ppSlots().length,stampDone());
        course("museum","samjin","momos","huinnyeoul");out.push(stampNeed());
        lastR=null;out.push(stampNeed());
        return out.join()}finally{lastR=keepR;stampData=keep;stampSave()}})()`,
    expect: "1,1,museum,true,,2,2,false,3,3",
  },
  {
    name: "엽서는 휴대폰에서도 PC와 같은 1200×800 가로",
    src: "2026-12-15 사용자 요청 '엽서 휴대폰으로 봤을때도 컴퓨터로 보는 것처럼 비율 맞춰서' (js/20-stamp.js pcSize)",
    code: `JSON.stringify(pcSize())`,
    expect: `{"W":1200,"H":800,"P":false}`,
  },
  {
    name: "엽서 크게 보기 버튼 이름이 네 언어 모두 있음",
    src: "2026-12-15 사용자 요청 '만든 갈매기 엽서 사진 누르면 커지면 좋겠어' (js/20-stamp.js pcBigOpen)",
    code: `JSON.stringify(["ko","en","ja","zh"].map(l=>!!STAMP_S[l].zoom).concat(typeof pcBigOpen,typeof pcBigClose))`,
    expect: `[true,true,true,true,"function","function"]`,
  },
  {
    name: "엽서: AI 스타일 답은 정해진 값만 남기고(이상한 값은 기본 도고), 갈매기 그림에 안경·모자·옷이 입혀짐",
    src: "2026-12-10 사용자 요청 (사진 스타일을 갈매기에 입히기, js/20-stamp.js cleanStyle·gullSVG)",
    code: `(()=>{const a=cleanStyle({top:"red",stripe:"yes",hat:"crown",hatC:"#12ab34",glasses:"sun",hair:"#000"});
      const sv=gullSVG({top:"#3B82C4",stripe:true,hat:"none",hair:"#111111",glasses:"round"}),d=gullSVG(DOGO);
      return JSON.stringify([a,sv.includes("dgClip")&&sv.includes("#3B82C4"),sv.includes('r="12.5"'),sv.includes('fill="#111111"'),d.includes("dgClip"),d.includes('r="4.5"')])})()`,
    expect: `[{"top":"","stripe":false,"bottom":"none","bottomC":"#1F4766","hat":"captain","hatC":"#12AB34","glasses":"sun","hair":""},true,true,true,false,true]`,
  },
  {
    name: "엽서: 상의와 하의가 따로 입혀짐(긴바지·반바지·치마 모양과 색), 하의 답이 없거나 이상하면 하의 없이 그대로",
    src: "2026-12-15 사용자 요청 (도고 상하의를 나눠 옷차림에 맞게, js/20-stamp.js cleanStyle·gullSVG)",
    code: `(()=>{const g=(bottom,bottomC)=>gullSVG({top:"#C0392B",bottom,bottomC}),two=["pants","shorts","skirt"].map(b=>g(b,"#2e7d5b"));
      return JSON.stringify([two.every(v=>v.includes("#C0392B")&&v.includes("#2E7D5B")),new Set(two).size,g("cape","#2E7D5B")===g(undefined,""),g("pants","blue").includes("#1F4766")])})()`,
    expect: `[true,3,true,true]`,
  },
  {
    name: "엽서: AI가 뭉뚱그린 옷 색(#FF0000·#0000FF)을 사진의 실제 색으로 맞춤. 살색·배경은 안 따라가고, 비슷한 색이 없으면 AI 답 그대로",
    src: "2026-12-15 사용자 제보 (상의 색은 맞는데 하의 색이 자꾸 틀림, js/20-stamp.js pcSnap)",
    code: `(()=>{const w=20,h=20,d=new Uint8ClampedArray(w*h*4),put=(y0,y1,c)=>{for(let y=y0;y<y1;y++)for(let x=0;x<w;x++)d.set([...(x<7||x>12?[173,214,239]:c),255],(y*w+x)*4)};
      put(0,5,[224,176,144]);put(5,11,[192,57,43]);put(11,20,[77,114,145]);
      return JSON.stringify([pcSnap(d,w,h,"#FF0000",.1,.6),pcSnap(d,w,h,"#FFFFFF",.2,.6),pcSnap(d,w,h,"#00FF00",.2,.9),pcSnap(d,w,h,"",0,1)])})()`,
    expect: `["#C0392B","#FFFFFF","#00FF00",""]`,
  },
  {
    name: "여권: 회색 도장은 테마(음식·카페·장소)마다 한 칸(코스 앞쪽부터, 찍기 전엔 날짜 없음), 찍으면 그 테마 칸에 날짜·시각, 이미 찍은 테마는 안 찍힘, 다 모으면 더 안 찍힘",
    src: "2026-12-10 사용자 요청 (처음엔 회색 스탬프, 도착하면 색이 입혀지며 찍히고 날짜·시간 표시 · 스탬프는 최대 3개), 2026-12-21 사용자 요청 (음식 1·카페 1·장소 1)",
    code: `(()=>{${TEAM_SET}
      const before=ppSlots().map(o=>o.x.id+(o.at?"+":"")).join(",");
      stampAt(COORD.isongdo,5);const same=[stampAt(COORD.taejongdae,5),stampAt(COORD.huinnyeoul,5)];stampAt(COORD.momos,5);stampAt(COORD.namhang,5);const fourth=stampAt(COORD.samjin,5);
      const after=ppSlots(),is=after.find(o=>o.x.id==="isongdo"),w=ppWhen(is.at);
      return JSON.stringify([before,after.map(o=>o.x.id+(o.at?"+":"")).join(","),same,/^\\d\\d\\.\\d\\d$/.test(w.day)&&/^\\d\\d:\\d\\d$/.test(w.time),ppInkSVG(is.x,0,is.at).includes(w.time),ppInkSVG({id:"a",name:{ko:"가"}},0,0).includes(PP_GREY),stampDone(),fourth])})()`,
    expect: `["huinnyeoul,namhang","momos+,isongdo+,namhang+",[null,null],true,true,true,true,null]`,
  },
  {
    name: "css 파일 괄호 짝이 맞음 (규칙 밖에 남은 줄 때문에 뒤 규칙이 무시되지 않음)",
    src: "2026-12-11 크리스마스 테마 적용 중 발견 (css/xmas.css 광고 배너 칸에 복사돼 남은 background 줄 → 배너 호랑가시나무가 안 보임)",
    code: JSON.stringify(CSS_BRACE.join(", ")),
    expect: "",
  },
  {
    name: "크리스마스: 어두운 엽서 창의 보조 버튼(공유·꾸미기·찍기·앨범)은 흰 바탕이 아님",
    src: "2026-12-21 화면설계서 캡처 중 발견 (css/xmas.css .btn.ghost 흰 바탕이 엽서 창의 투명 버튼을 덮어써 크림색 글자가 안 보임)",
    code: `(()=>{const x=${JSON.stringify(XMAS_CSS)}.replace(/\\/\\*[\\s\\S]*?\\*\\//g,"");
      const all=x.indexOf("html[data-xmas][data-skin] .btn.ghost{"),pc=x.indexOf("html[data-xmas][data-skin] .pc-box .btn.ghost{background:transparent}");
      return all<0||pc>all})()`,
    expect: true,
  },
  {
    name: "크리스마스: Merry Christmas 글자가 버튼과 안 겹침 (배 그림 안에 넣음, js/xmas.js)",
    src: "2026-12-11 사용자 제보 (Merry Christmas 글자가 'AI 동선 추천받기' 버튼에 겹침)",
    code: JSON.stringify(JSON.stringify(XMAS_HERO)),
    expect: "[false,true,true]",
  },
  {
    name: "크리스마스 스위치: auto는 12월 21일~31일만, on은 항상, off는 끔, 주소 ?xmas=1/0이 스위치보다 우선",
    src: "2026-12-11 사용자 요청 (시즌에만 쓰도록 스위치로 넣었다 뺐다 · auto는 21일부터)",
    code: `JSON.stringify([xmasOn("auto","",new Date(2026,11,21,0,0)),xmasOn("auto","",new Date(2026,11,31,23,59)),xmasOn("auto","",new Date(2026,11,20,23,59)),xmasOn("auto","",new Date(2026,11,1,12,0)),xmasOn("auto","",new Date(2027,0,1,0,0)),xmasOn("auto","",new Date(2026,10,30,23,59)),
      xmasOn("on","",new Date(2026,6,1)),xmasOn("off","",new Date(2026,11,25)),xmasOn("off","?xmas=1",new Date(2026,6,1)),xmasOn("on","?lang=en&xmas=0",new Date(2026,11,25))])`,
    expect: "[true,true,false,false,false,false,true,false,true,false]",
  },
  {
    name: "크리스마스: 첫 화면 배 그림의 바다가 회색이 아니라 겨울 바다색(파랑 계열)",
    src: "2026-12-11 사용자 제보 (바다색이 회색 → 언덕용 색 규칙이 같은 파란색인 바다까지 칠함)",
    code: JSON.stringify(JSON.stringify(XMAS_SEA)),
    expect: '"파랑"',
  },
  {
    name: "언어: 앱에서 고른 언어는 기억하되, 그 뒤 휴대폰 언어를 바꾸면 휴대폰 언어를 따름 (예전에 저장된 값도 휴대폰 언어를 따름)",
    src: "2026-12-10 제보 (휴대폰 언어를 영어로 바꿔도 한국어로 열림, js/00-splash.js ydLang)",
    code: `(()=>{const n0=navigator.language,out=[],K=["yd-lang","yd-lang-dev"],clr=()=>K.forEach(k=>localStorage.removeItem(k));
      try{clr();
        localStorage.setItem("yd-lang","ko");navigator.language="en-US";out.push(detectLang());
        clr();out.push(detectLang());navigator.language="fr-FR";out.push(detectLang());navigator.language="zh-TW";out.push(detectLang());
        navigator.language="ko-KR";if(typeof ydSaveLang==="function")ydSaveLang("ja");out.push(detectLang());
        navigator.language="en-US";out.push(detectLang());
      }finally{clr();navigator.language=n0}
      return out.join(",")})()`,
    expect: "en,en,en,zh,ja,en",
  },
  {
    name: "결과 화면: 없애기로 한 \"이렇게 추천한 이유\" 칸이 다시 생기지 않음",
    src: "2026-12-14 사용자 요청 (2026-11-25에 뺐는데 2026-12-14에 다시 들어감, js/12-result.js)",
    code: `[renderResult.toString(),drawResult.toString(),typeof whyHTML,typeof whyReasons].some(s=>/whyT|function$/.test(s))`,
    expect: false,
  },
  {
    name: "결과 화면: renderResult를 감싸는 파일이 없음 (모두 onResult 등록 목록으로)",
    src: "2026-12-14 결과 화면 정비 (eunseo/spec/result-screen.md 5절, js/12-result.js)",
    code: `renderResult.toString().includes("RESULT_HOOKS")`,
    expect: true,
  },
  {
    name: "결과 화면: 그리기 전 등록 순서가 순서표와 같음 (날씨 → 다른 곳 고정 풀기 → 머무는 시간 → 바꾸기 상자 → 선택 바뀜)",
    src: "2026-12-14 결과 화면 정비 (eunseo/spec/result-screen.md 3절)",
    code: `[...RESULT_HOOKS].filter(h=>h.before).sort((x,y)=>x.order-y.order).map(h=>h.id).join(",")`,
    expect: "weather-fill,reroll-unpin,hours-reset,swap-close,reroll-pref",
  },
  {
    name: "결과 화면: 그린 뒤 등록 순서가 순서표와 같음 (후기 버튼이 스탬프보다 먼저, ⏱칩이 내 선택 접기보다 먼저, 날씨 상자 → 한 줄, 복귀 알림 → 기한 상자 숨김, 저장은 맨 끝)",
    src: "2026-12-14 결과 화면 정비 (eunseo/spec/result-screen.md 3·4절)",
    code: `[...RESULT_HOOKS].filter(h=>h.after).sort((x,y)=>x.order-y.order).map(h=>h.id).join(",")`,
    expect: "review-btn,reroll-btn,swap-wire,hours-chip,stats,banner-move,tl-hours,map-sticky,team-ship,return-alert,stamp-btn,mysel-fold,weather-box,weather-fold,terminal-box-hide,resume-save",
  },
  {
    name: "첫 화면·질문 화면: renderHome·renderQ를 감싸는 파일이 없음 (모두 onHome·onQuestions 등록 목록으로)",
    src: "2026-12-14 화면 정비 (js/06-app.js screenRun, js/08-questions.js)",
    code: `[renderHome.toString().includes("HOME_HOOKS"),renderQ.toString().includes("Q_HOOKS")].join(",")`,
    expect: "true,true",
  },
  {
    name: "첫 화면: 그리기 전 등록 순서 (AI 팀 대화 지우기 → 혼잡 분산 잠금 풀기 → 이용 기록 새로 시작)",
    src: "2026-12-14 화면 정비 (js/18b-team-chat.js, js/09d-crowd.js, js/13d-stats.js)",
    code: `[...HOME_HOOKS].sort((x,y)=>x.order-y.order).map(h=>h.id+(h.before?"":"(after)")).join(",")+" | "+[...Q_HOOKS].sort((x,y)=>x.order-y.order).map(h=>h.id).join(",")`,
    expect: "team-reset,crowd-unlock,stats-new | team-hide",
  },
  {
    name: "결과·첫·질문 화면: 등록 번호가 겹치지 않음 (겹치면 순서가 불러온 순서에 따라 달라짐)",
    src: "2026-12-14 결과 화면 정비 (js/12-result.js)",
    code: `[RESULT_HOOKS,HOME_HOOKS,Q_HOOKS].flatMap(L=>["before","after"].map(k=>{const o=L.filter(h=>h[k]).map(h=>h.order);return new Set(o).size===o.length})).join(",")`,
    expect: "true,true,true,true,true,true",
  },
  {
    name: "혼잡 분산: 승객이 많은 날은 같은 답이라도 손님(기기)마다 코스가 갈리고 동·서로 나뉨, 복귀 시각은 지킴. 같은 손님은 늘 같은 코스",
    src: "2026-12-14 사용자 요청 (크루즈 승객이 많으면 혼잡하지 않게 추천, js/09d-crowd.js)",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"couple",interests:["food"]};
      const seed0=seeded;let who=0,bad=0;const all=new Set(),first=new Set();
      const go=()=>{state.route=null;const r=plan();if(r.sim.end>r.allAboard||r.sim.late)bad++;first.add(r.chosen[0].zone);return r.chosen.map(p=>p.id).join()};
      try{seeded=k=>seed0(who+k);for(who=0;who<40;who++){const x=go();if(go()!==x)bad++;all.add(x)}}finally{seeded=seed0}
      return [all.size>=10,first.size,bad].join()})()`,
    expect: "true,2,0",
  },
  {
    name: "혼잡 분산: 승객이 적은 날은 점수를 안 바꿈. 많은 날도 콕 집어 말한 곳은 안 깎음",
    src: "2026-12-14 사용자 요청 (js/09d-crowd.js)",
    code: `(()=>{setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.lang="ko";state.route=null;state.a={...blankA(),comp:"solo",interests:["view"]};
      const p=findPlace("museum"),busy=score(p);
      state.a.want=["museum"];const w1=score(p);CRUISES[0].pax=1000;const w0=score(p);state.a.want=[];
      const calm=score(p);return [busy<calm,w1===w0].join()})()`,
    expect: "true,true",
  },
  {
    name: "혼잡 분산: 이용자가 많이 고른 곳은 점수가 내려가고(후보에서는 안 빠짐), 결과를 본 뒤 새 집계가 와도 코스는 그대로",
    src: "2026-12-14 사용자 요청 (js/09d-crowd.js crowdCounts)",
    code: `(()=>{const D="2027-01-01";setCruiseDate(D);state.ship=CRUISES[0].id;state.route=null;state.a={...blankA(),comp:"solo",interests:["culture"]};
      const p=findPlace("arte"),a=score(p);crowdData[D]={total:10,n:{arte:10}};const b=score(p);delete crowdData[D];
      state.screen="result";crowdLock=null;const c=score(p);crowdData[D]={total:10,n:{arte:10}};const d=score(p);
      return [b<a,b>0,c===a,d===a].join()})()`,
    expect: "true,true,true,true",
  },
  {
    name: "최종 코스(손님 화면): 다시 열어 앱이 저절로 새로 짠 코스는 안 보내고, 손님이 고치면 같은 기록으로 보냄. 출항 시각도 보냄",
    src: "2026-12-14 사용자 요청 (관리자 페이지 '최근 코스' → '최종 코스', js/13d-stats.js·js/19d-resume.js)",
    code: `(()=>{const NOW=Date.now,ids=[];const at=h=>{const b=+new Date("2027-01-01T00:00");Date.now=()=>b+h*36e5};
      const send=()=>{const was=statsPending;statsPending=null;statsPlan();const o=statsPending;clearTimeout(statsTimer);if(o){statsFlush();return o}return null};
      try{at(9);setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.route=null;state.dwell={};state.legMode={};state.planId=null;statsIn="";statsLast="";
        state.a={...blankA(),comp:"couple",interests:["culture"]};state.screen="result";
        const dep=CRUISES[0].dep;lastR=plan();const first=send();
        // 오후에 닫았다 다시 엶: 남은 시간에 맞춰 코스가 저절로 짧아짐
        const snap=JSON.parse(JSON.stringify(rsSnap()));state.planId=null;statsIn="";statsLast="";at(dep/60-3.5);
        rsApply(snap,CRUISES[0].id);lastR=plan();const shrunk=lastR.chosen.length<first.stops.length,auto=send();
        // 손님이 직접 고침
        state.route=[lastR.chosen[0]?lastR.chosen[0].id:"museum"];lastR=plan();const mine=send();
        return [first.dep===dep,shrunk,auto===null,!!mine&&mine.id===first.id].join()}
      finally{Date.now=NOW;state.route=null;state.planId=null;state.screen="home";lastR=null;statsIn="";statsPending=null;clearTimeout(statsTimer)}})()`,
    expect: "true,true,true,true",
  },
  {
    name: "최종 코스(관리자): 휴대폰·크루즈 날짜마다 1건, 출항 전 마지막 코스만. 아직 안 떠난 배·당일에 안 연 손님·빈 코스·출항 뒤 기록은 뺌",
    src: "2026-12-14 사용자 요청 (admin-worker/src/index.js finalPlans)",
    code: JSON.stringify(await (async () => {
      const { DatabaseSync } = await import("node:sqlite");
      const { finalPlans } = await import("../admin-worker/src/index.js");
      const db = new DatabaseSync(":memory:");
      db.exec(`CREATE TABLE visits (id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, lang TEXT, src TEXT, ts INTEGER);
        CREATE TABLE plans (id TEXT PRIMARY KEY, sid TEXT, lang TEXT, ship TEXT, ship_name TEXT, cdate TEXT, comp TEXT, interests TEXT, weather TEXT, ai INTEGER,
          custom INTEGER, over INTEGER, stops TEXT, start_min INTEGER, end_min INTEGER, created INTEGER, updated INTEGER)`); // dep_min 칸이 없는 예전 표
      const env = { DB: { prepare: (q) => ({ bind: (...v) => ({ all: async () => ({ results: db.prepare(q).all(...v) }) }), run: async () => db.prepare(q).run() }) } };
      const T = (s) => Date.parse(s + ":00+09:00");
      await finalPlans(env, T("2027-01-01T00:00"), T("2027-01-03T12:00")); // 처음 부르면 칸을 더함
      const plan = (id, sid, d, dep, u, stops = [{ id: "arte", dw: 60 }]) => db.prepare("INSERT INTO plans (id,sid,cdate,dep_min,stops,interests,created,updated) VALUES (?,?,?,?,?,'[]',?,?)").run(id, sid, d, dep, JSON.stringify(stops), u, u);
      const visit = (sid, t) => db.prepare("INSERT INTO visits (sid, ts) VALUES (?,?)").run(sid, t);
      plan("a1", "A", "2027-01-02", 1080, T("2027-01-02T10:00")); plan("a2", "A", "2027-01-02", 1080, T("2027-01-02T15:00"));
      plan("a3", "A", "2027-01-02", 1080, T("2027-01-02T16:00"), []); plan("a4", "A", "2027-01-02", 1080, T("2027-01-02T18:30"));
      plan("b1", "B", "2027-01-02", 1080, T("2026-12-30T20:00")); visit("B", T("2027-01-02T11:00")); // 며칠 전에 만들고 당일에 다시 엶
      plan("c1", "C", "2027-01-02", 1080, T("2026-12-30T20:00")); // 당일에 안 엶
      plan("d1", "D", "2027-01-03", 1200, T("2027-01-03T10:00")); // 아직 출항 전
      plan("e1", "E", "2027-01-02", null, T("2027-01-02T12:00")); // 출항 시각이 없는 예전 기록 → 그날이 지나면 셈
      plan("f1", "F", "2027-01-02", 1560, T("2027-01-03T01:00")); // 다음 날 새벽 2시 출항
      // 시연용 배: 2026-12-14까지의 기록만 뺌 (그날 실제 배 기록은 남음)
      for (const [id, ship, d] of [["x1", "DEMO CRUISE 20:00", "2026-12-11"], ["x2", "DUMMY CRUISE (임시)", "2026-12-08"], ["x3", "ADORA MAGIC CITY", "2026-12-04"], ["x4", "DEMO CRUISE 18:00", "2026-12-21"]]) {
        plan(id, id, d, 1080, T(d + "T12:00")); db.prepare("UPDATE plans SET ship_name = ? WHERE id = ?").run(ship, id);
      }
      return JSON.stringify((await finalPlans(env, T("2026-12-01T00:00"), T("2027-01-03T12:00"))).map((p) => p.id).sort());
    })()),
    expect: JSON.stringify(["a2", "b1", "e1", "f1", "x3", "x4"]),
  },
  {
    name: "스탬프 거리: 40m면 찍히고 90m면 안 찍힘, 위치가 부정확해도 20m까지만 더 봐줌. 넓은 곳 5곳은 140m도 찍히고 190m는 안 찍힘",
    src: "2026-12-14 사용자 요청 (150m → 약 50m, js/20-stamp.js STAMP_M)",
    code: `(()=>{const keep=stampData;
      const go=(m,acc,id="museum",dir=1)=>{const [a,b]=COORD[id];stampData={d:stDay(),on:true,s:[]};const p=stampAt([a+dir*m/111195,b],acc);return p?p.id:"-"};
      const wide=Object.keys(STAMP_WIDE),only=id=>{const f=stampSpots;stampSpots=()=>[findPlace(id)];try{return go(140,5,id)+go(190,100,id)}finally{stampSpots=f}};
      try{return [go(40,5),go(90,5),go(65,100),go(90,100),wide.length,wide.every(id=>only(id)===id+"-")].join()}finally{stampData=keep;stampSave()}})()`,
    expect: "museum,-,museum,-,5,true",
  },
  {
    name: "스탬프: 헤일르·바다상점에 있으면(이미 찍었어도) 흰여울문화마을은 안 찍힘. 마을 쪽으로 가면 찍힘",
    src: "2026-12-14 사용자 요청 (넓은 곳 150m 때문에 근처 가게에서 같이 찍힘, js/20-stamp.js stampAt)",
    code: `(()=>{const keep=stampData,at=(...lls)=>{stampData={d:stDay(),on:true,s:[]};for(const ll of lls)for(let i=0;i<4;i++)stampAt(ll,20);return stampData.s.map(x=>x.id).sort().join("+")};
      const H=COORD.heilleu,B=COORD.badashop,V=COORD.huinnyeoul;
      try{return [at(H).includes("huinnyeoul"),at(B).includes("huinnyeoul"),at(V),at([V[0]-100/111195,V[1]]),at(H,V).includes("huinnyeoul")].join()}
      finally{stampData=keep;stampSave()}})()`,
    expect: "false,false,huinnyeoul,huinnyeoul,true",
  },
  {
    name: "스탬프: 헤일르·바다상점(약 35m)은 위치가 얼마나 틀려도 저절로 안 찍히고, 손님이 누른 가게만 찍힘(한 곳이면 하나, 둘 다면 둘). 근처에 안 갔으면 못 누름",
    src: "2026-12-14 사용자 요청 '들르면 찍혀야 하되 한 곳만 들렀을 때 두 개가 찍히면 안 됨' → '버튼 방식으로 해줘' (js/20-stamp.js STAMP_ASK)",
    code: `(()=>{const keep=stampData,set=()=>{stampData={d:stDay(),on:true,s:[]}},ids=()=>stampData.s.map(x=>x.id).join("+")||"-",ask=()=>stampAskList().map(p=>p.id).join("+")||"-";
      const H=COORD.heilleu,B=COORD.badashop,mid=k=>[H[0]+(B[0]-H[0])*k,H[1]+(B[1]-H[1])*k];
      const walk=()=>{for(const k of [0,.2,.6,1,1.5,-.8,.1,1])stampAt(mid(k),20)};
      try{set();const o=[ask(),stampAt(null,0,"heilleu")===null];walk();o.push(ids(),ask());
        stampAt(null,0,"heilleu");walk();o.push(ids(),ask());stampAt(null,0,"heilleu");o.push(ids());
        stampAt(null,0,"badashop");walk();o.push(ids(),ask());
        set();walk();stampAt(COORD.momos,10);stampAt(COORD.samjin,10);stampAt(null,0,"badashop");o.push(ids(),ask(),stampAt(null,0,"heilleu")===null);return o.join()}
      finally{stampData=keep;stampSave()}})()`,
    expect: "-,true,-,heilleu+badashop,heilleu,badashop,heilleu,heilleu+badashop,-,momos+samjin+badashop,-,true",
  },
  {
    name: "스탬프: 영도의 모든 장소는 그 자리에서 찍을 수 있음(옆의 다른 테마 장소를 이미 찍었어도). 헤일르·바다상점은 버튼으로",
    src: "2026-12-14 사용자 요청 (js/20-stamp.js stampAt)",
    code: `(()=>{const keep=stampData;
      try{return PLACES.filter(p=>COORD[p.id]&&!p.out).filter(p=>{
          const near=PLACES.filter(q=>q.id!==p.id&&COORD[q.id]&&stampTheme(q)!==stampTheme(p)&&distM(COORD[p.id],COORD[q.id])<200).slice(0,2);
          stampData={d:stDay(),on:true,s:near.map(q=>({id:q.id,name:q.name,at:1}))};
          const r=stampAt(COORD[p.id],10)||stampAt(null,0,p.id);return !r||r.id!==p.id}).map(p=>p.id).join("+")||"-"}
      finally{stampData=keep;stampSave()}})()`,
    expect: "-",
  },
  {
    name: "스탬프 테마: 2칸(장소·음식)을 다 찍은 뒤 카페가 새로 들어오면 찍은 곳은 그대로 두고 3칸째로 추가, 이미 찍은 테마(음식)의 새 곳은 안 들어감",
    src: "2026-12-21 사용자 요청 '스탬프 선정 개수가 2개일 때 중간에 새로운 장소가 추가될 경우 이미 찍힌 곳은 놔두고 새로운 장소를 추가' (js/20-stamp.js stampPick)",
    code: `(()=>{const keepR=lastR,keep=stampData,course=(...ids)=>{lastR={sim:{stops:ids.map(id=>({p:findPlace(id)}))}}},sl=()=>ppSlots().map(o=>o.x.id+(o.at?"+":"")).join(",");
      try{const out=[];stampData={d:stDay(),on:true,s:[]};
        course("museum","samjin");out.push(sl());stampAt(COORD.museum,5);stampAt(COORD.samjin,5);out.push(sl(),stampDone());
        course("museum","samjin","momos");out.push(sl(),stampNeed(),stampDone());
        course("museum","namhang","samjin","momos");out.push(sl());
        return JSON.stringify(out)}finally{lastR=keepR;stampData=keep;stampSave()}})()`,
    expect: `["museum,samjin","museum+,samjin+",true,"museum+,samjin+,momos",3,false,"museum+,samjin+,momos"]`,
  },
  {
    name: "스탬프 테마: 3칸일 때 새 장소가 들어오면 안 찍힌 같은 테마 칸을 새 곳으로 바꿈(찍힌 칸은 그대로), 같은 테마가 2칸이 되지 않음",
    src: "2026-12-21 사용자 요청 '3개 다 있는데 새로운 장소가 추가될 경우 스탬프가 안 찍힌 곳을 새로 추가된 장소로 바꾸기, 음식 1개 카페 1개 장소 1개' (js/20-stamp.js stampPick)",
    code: `(()=>{const keepR=lastR,keep=stampData,course=(...ids)=>{lastR={sim:{stops:ids.map(id=>({p:findPlace(id)}))}}},sl=()=>ppSlots().map(o=>o.x.id+(o.at?"+":"")).join(",");
      const uniq=()=>{const t=ppSlots().map(o=>stampThemeOf(o.x));return new Set(t).size===t.length};
      try{const out=[];stampData={d:stDay(),on:true,s:[]};
        course("museum","samjin","momos");out.push(sl());stampAt(COORD.museum,5);out.push(sl());
        course("museum","namhang","samjin","momos");out.push(sl());
        course("museum","namhang","samjin","huinnyeoul","momos");out.push(sl());
        course("museum","namhang","samjin","huinnyeoul","momos","peak");out.push(sl());
        course("museum","namhang","peak");out.push(sl(),uniq());
        course("museum","peak");out.push(sl());
        return JSON.stringify(out)}finally{lastR=keepR;stampData=keep;stampSave()}})()`,
    expect: `["museum,samjin,momos","museum+,samjin,momos","museum+,namhang,momos","museum+,namhang,momos","museum+,namhang,peak","museum+,namhang,peak",true,"museum+,peak"]`,
  },
  {
    name: "스탬프 여권: 헤일르·바다상점 근처면 '어느 가게에 들렀어요?' 버튼 2개(4개 국어), 하나를 찍으면 나머지 하나만, 근처가 아니면 없음",
    src: "2026-12-14 사용자 요청 (js/20-stamp.js ppAskHTML)",
    code: `(()=>{const keep=stampData,L=state.lang,n=()=>(ppPageHTML().match(/data-ask=/g)||[]).length;
      try{stampData={d:stDay(),on:true,s:[]};const o=[n()];stampAt(COORD.badashop,10);
        for(const l of ["ko","en","ja","zh"]){state.lang=l;o.push(n(),!!ppT().ask&&ppPageHTML().includes(ppT().ask))}
        state.lang="ko";stampAt(null,0,"badashop");o.push(n(),ppPageHTML().includes('data-ask="heilleu"'));return o.join()}
      finally{state.lang=L;stampData=keep;stampSave()}})()`,
    expect: "0,2,true,2,true,2,true,2,true,1,true",
  },
  {
    name: "삼진어묵: 코스에 음식점이 있으면 맨 나중 순서(다른 장소가 먼저), 음식점이 없거나 손님이 말했거나 카페를 빼 달라고 했으면 그대로",
    src: "2026-12-14 사용자 요청 '음식점이 있을 때만 삼진어묵 점수 낮춰줘' (js/09-engine.js SNACK_LOW)",
    // 2026-12-16 동전 추천(js/09g-coin.js)에서는 삼진어묵이 랜드마크라 낮추지 않음 → 동전을 끄고 예전 규칙만 봄
    code: `(()=>{COIN_ON=false;const keep=[state.ship,state.a,state.route,state.cdate,state.aiMood,state.aiText],low=(ids,a={})=>{state.a={...blankA(),...a};return snackLow(ids.map(id=>PLACES.find(p=>p.id===id)),a.cafe??1)};
      try{const o=[low(["samjin","haenyeo"]),low(["samjin","museum"]),low(["haenyeo","museum"]),low(["samjin","haenyeo"],{want:["samjin"]}),low(["samjin","haenyeo"],{cafe:0})];
        setCruiseDate("2027-02-24");state.ship=CRUISES[0].id;state.route=null;let n=0,both=0;
        for(const comp of ["solo","couple","friends"])for(const weather of ["sun","rain","cold",null])for(const i of ["food","cafe","photo","view","culture","activity"]){
          state.a={...blankA(),comp,weather,interests:[i]};const c=plan().chosen;n++;if(c.some(p=>p.id==="samjin")&&c.some(p=>p.meal))both++}
        state.a={...blankA(),comp:"couple",interests:["food"],want:["samjin"]};
        return [...o,both/n<.35,plan().chosen.some(p=>p.id==="samjin")].join()}
      finally{setCruiseDate(keep[3]);[state.ship,state.a,state.route,,state.aiMood,state.aiText]=keep}})()`,
    expect: "true,false,false,false,false,true,true",
  },
  {
    name: "고르게 추천: 관심사에 맞는 곳이 늘 안 맞는 곳보다 먼저. 못 먹는 것을 말한 손님은 예전 점수 그대로",
    src: "2026-12-14 사용자 요청 '관심사에 맞는 장소를 1순위로 하고 고르게' (js/09e-even.js)",
    code: `(()=>{const neg=negNow,keep=[state.a,state.cdate];let bad=0,n=0;
      try{for(const d of ["2027-01-01","2027-02-24"]){setCruiseDate(d);for(const comp of ["solo","family","care"])for(const weather of ["sun","rain","cold",null])for(const i of ["food","cafe","photo","view","culture","activity"]){
          state.a={...blankA(),comp,weather,interests:[i]};
          const L=PLACES.filter(p=>!p.shop&&!p.out).map(p=>({m:p.tags.includes(i),s:score(p),e:evenScore(p,score(p))})).filter(x=>x.s>0);
          n++;if(Math.min(...L.filter(x=>x.m).map(x=>x.e),1e9)<=Math.max(...L.filter(x=>!x.m).map(x=>x.e),-1e9))bad++}}
        negNow=()=>["x"];return [n>100,bad,evenScore(PLACES[0],4)].join()}
      finally{negNow=neg;state.a=keep[0];setCruiseDate(keep[1])}})()`,
    expect: "true,0,4",
  },
  {
    name: "고르게 추천: 손님·관심사·날씨를 섞어 짜면 장소마다 나오는 비율의 표준편차가 18%p 이하(예전 21%p)이고, 기본 장소는 모두 5% 넘게 나옴. 관심사에 맞는 곳이 70% 넘음",
    src: "2026-12-14 사용자 요청 (js/09e-even.js EVEN. 장소·점수 규칙을 바꿔서 실패하면 보정값을 다시 맞출 것)",
    // 2026-12-18 관심사에 맞는 곳만 넣기(js/09f-short-route.js)로 최소 비율이 10% → 6~7%, 관심사에 맞는 비율이 70% → 94%가 됨. 여기서 시험하지 않는 쇼핑(뷰티) 태그뿐인 바다상점은 뺌
    // 2026-12-21 남는 시간 채우기(js/09f-short-route.js srFill)로 관심사에 맞는 비율이 94% → 75%, 코스 평균 4.6곳 → 5.8곳. 사용자가 "채우고 기준 낮추기"로 정함 → 85% → 70%
    // 2026-12-16 동전 추천(js/09g-coin.js)이 켜지면 보정값을 쓰지 않음 → 동전을 끄고 예전 규칙만 봄
    code: `(()=>{COIN_ON=false;const R=seeded,keep=[state.a,state.cdate,state.ship,state.route];let sid="",N=0,hit=0,len=0;const n={};
      const I=["food","cafe","photo","view","culture","activity"],C=[];I.forEach((x,i)=>{C.push([x]);I.slice(i+1).forEach(y=>C.push([x,y]))});
      try{seeded=k=>R(sid+k);for(const d of ["2027-01-01","2027-02-24"]){setCruiseDate(d);for(const comp of ["solo","couple","friends","family","care"])for(const weather of ["sun","rain","hot","cold",null])for(const it of C){
          sid="t"+N;state.ship=CRUISES[0].id;state.route=null;state.a={...blankA(),comp,weather,interests:it,hours:N%3?null:240};
          N++;for(const p of plan().chosen){n[p.id]=(n[p.id]||0)+1;len++;if(p.tags.some(t=>it.includes(t)))hit++}}}
        const v=PLACES.filter(p=>!p.out&&!p.shop&&!p.askOnly&&!p.alt&&p.tags.some(t=>I.includes(t))).map(p=>(n[p.id]||0)/N);
        const m=v.reduce((a,b)=>a+b)/v.length;return [Math.sqrt(v.reduce((a,x)=>a+(x-m)**2,0)/v.length)<=.18,Math.min(...v)>.05,hit/len>.7].join()}
      finally{seeded=R;[state.a,,state.ship,state.route]=keep;setCruiseDate(keep[1])}})()`,
    expect: "true,true,true",
  },
  {
    name: "혼잡 분산 서버(/crowd): 기기마다 마지막 코스만 세고, 5명보다 적으면 장소별 수를 안 보냄",
    src: "2026-12-14 사용자 요청 (worker/src/index.js crowdCounts)",
    code: JSON.stringify(await (async () => {
      const { DatabaseSync } = await import("node:sqlite");
      const { crowdCounts } = await import("../worker/src/index.js");
      const db = new DatabaseSync(":memory:");
      db.exec("CREATE TABLE plans (id TEXT PRIMARY KEY, sid TEXT, cdate TEXT, stops TEXT, updated INTEGER)");
      const env = { DB: { prepare: (q) => ({ bind: (...v) => ({ all: async () => ({ results: db.prepare(q).all(...v) }) }) }) } };
      const add = (id, sid, d, stops, u) => db.prepare("INSERT INTO plans VALUES (?,?,?,?,?)").run(id, sid, d, JSON.stringify(stops), u);
      for (let i = 0; i < 5; i++) add("a" + i, "s" + i, "2027-01-01", [{ id: "arte" }, { id: "food", name: "목장원" }, { id: "custom" }], 10);
      add("b0", "s0", "2027-01-01", [{ id: "museum" }], 20); // s0은 코스를 다시 짬
      add("c0", "s0", "2027-01-05", [{ id: "arte" }], 10);
      const r = [await crowdCounts(env, "2027-01-01"), await crowdCounts(env, "2027-01-05")];
      return JSON.stringify(r.map((x) => [x.total, Object.entries(x.n).sort()]));
    })()),
    expect: JSON.stringify([[5, [["arte", 4], ["museum", 1], ["목장원", 4]]], [1, []]]),
  },
  {
    name: "혼잡 분산: 못 먹는 것을 말한 손님에게는 해산물 든 가게가 어떤 기기에서도 안 나오고, 먹고 싶다고 한 국밥은 늘 나옴",
    src: "2026-12-14 개발 중 발견 (혼잡한 날 맛집 후보를 넓히자 '새우 못 먹어요'에 해물 육수 떡볶이가 나옴, js/09d-crowd.js)",
    code: `(async()=>{setCruiseDate("2027-01-01");const seed0=seeded;let who=0,bad=0,soup=0;
      const ask=async x=>{state.a=blankA();state.aiText=x;await askAI();state.ship=CRUISES[0].id;state.route=null};
      try{seeded=k=>seed0(who+k);
        await ask("새우 못 먹어요. 혼자 왔어요. 맛있는 거 먹고 싶어요");
        for(who=0;who<30;who++)if(plan().chosen.some(p=>allergyHit(p.moodKey||p.id,"sea")))bad++;
        await ask("남편이랑 국밥");
        for(who=0;who<30;who++)if(plan().chosen.some(p=>moodHit(p.moodKey||p.id,["soup"]).score>0))soup++;
      }finally{seeded=seed0}
      return bad+","+soup})()`,
    expect: "0,30",
  },
  {
    name: "오뎅 = 어묵 = 삼진어묵: 싫다고 하면 다른 분식을 원해도 삼진어묵을 안 넣고, 먹고 싶다고 하면 콕 집은 곳으로 넣음",
    src: "2026-12-15 사용자 제보 '오뎅 싫다고 하니까 삼진어묵이 들어갔어' (js/07-ai.js noFishCake)",
    code: `(async()=>{
      const go=async x=>{setCruiseDate("2027-01-01");state.aiText=x;await askAI();state.ship=CRUISES[0].id;state.a.hours=360;
        return [state.a.want.includes("samjin"),plan().chosen.some(p=>p.id==="samjin")].join()};
      const no=[],yes=[];
      for(const x of ["오뎅 싫다","오뎅 싫고 떡볶이 먹고 싶어","오뎅이랑 순대는 싫고 떡볶이 먹고 싶어","어묵 싫어요","어묵 못 먹어요. 김밥 먹고 싶어요","오뎅 말고 떡볶이","I hate fish cake but I want tteokbokki","おでんは嫌い","不要鱼糕"])if(await go(x)!=="false,false")no.push(x);
      for(const x of ["오뎅 먹고 싶어요","어묵 먹고 싶어요","회는 싫고 오뎅 먹고 싶어","떡볶이 말고 오뎅 먹고 싶어"])if(await go(x)!=="true,true")yes.push(x);
      return JSON.stringify([no,yes,teamRead("오뎅 싫어").remove,teamRead("오뎅 먹고 싶어").remove])})()`,
    expect: `[[],[],["samjin"],[]]`,
  },
  {
    name: "첫 화면: 글을 쓰고 '맞춤 코스 시작'을 눌러도 전송 버튼처럼 글을 읽음. 글이 없으면 질문부터, 이미 읽은 글이면 고른 답을 그대로 둠",
    src: "2026-12-15 사용자 제보 '오뎅 싫어 분식 좋아 라고 했는데 음식이 선호도에 선정이 안 됐어' (js/06-app.js homeStart)",
    code: `(async()=>{setCruiseDate("2027-01-01");const out=[];
      for(const x of ["오뎅 싫어 분식 좋아 ","오뎅 싫어 한식 좋아",""]){state.screen="home";state.a=blankA();state.aiMood=null;state.aiText=x;await homeStart();
        out.push(state.screen,state.a.interests.join(),isVisited("samjin"))}
      state.aiText="한식 좋아";state.screen="home";await homeStart();state.a.interests.push("photo");state.screen="home";await homeStart();out.push(state.screen,state.a.interests.join());
      return JSON.stringify(out)})()`,
    expect: `["q","food",true,"q","food",true,"q","",false,"q","food,photo"]`,
  },
  {
    name: "이어 보기: 다시 열어도 손님이 쓴 글(싫다·좋다)을 기억해 같은 코스를 짬 ('오뎅 싫어'인데 삼진어묵이 들어가지 않음)",
    src: "2026-12-15 사용자 제보 '오뎅 싫어 한식 좋아 라고 했는데 삼진어묵이 들어갔어' (js/19d-resume.js rsSnap)",
    code: `(async()=>{setCruiseDate("2027-01-01");state.aiText="오뎅 싫어 한식 좋아";await askAI();state.ship=CRUISES[0].id;state.screen="result";
      const c=()=>plan().chosen.map(p=>p.moodKey||p.id).join(),out=[];
      for(const h of [3,5,8]){state.a.hours=h*60;const before=c(),s=JSON.parse(JSON.stringify(rsSnap()));
        state.aiText="";state.aiMood=null;rsApply(s,s.ship);out.push(c()===before,isVisited("samjin"),state.a.interests.join())}
      return JSON.stringify(out)})()`,
    expect: `[true,true,"food",true,true,"food",true,true,"food"]`,
  },
  {
    name: "'○○ 좋아해' → 맞는 테마를 고름. AI가 하나만 답해도 좋아한다고 한 것은 모두. 좋아하지 않는다는 말은 아님",
    src: "2026-12-15 사용자 요청 '##좋아해 라고 하면 ##에 맞는 테마 잡아줘' (js/07-ai.js likeThemes)",
    code: `(async()=>{const bad=[],go=async(x,ai)=>{fetch=async()=>{if(!ai)throw 0;return {ok:true,json:async()=>({nat:null,comp:null,ship:null,note:"",moods:[],picks:[],interests:ai})}};
        state.aiText=x;await askAI();return state.a.interests.slice().sort().join()};
      for(const [x,w,ai] of [["오뎅 싫어 한식 좋아","food"],["한식 좋아해","food"],["만두 좋아해","food"],["라떼 좋아해","cafe"],["미술 좋아해","culture"],["전시 보는 거 좋아해요","culture"],["야경 좋아해","view"],["걷는 거 좋아해","view"],
        ["운동 좋아해","activity"],["옷 좋아해","beauty"],["셀카 찍는 거 좋아해","photo"],["미술이랑 야경 좋아해","culture,view"],["I love exhibitions","culture"],["夜景が好き","view"],["喜欢美术","culture"],
        ["한식 좋아하고 박물관도 좋아해","culture,food",["food"]],["사진 좋아해, 한식 좋아해","food,photo",["food"]],
        ["박물관 좋아하지 않아",""],["미술은 싫고 야경 좋아해","view"],["운동 안 좋아해",""],["산책 좋아해","view"],["꽃게 좋아해","food"],["미술관 말고 한식 좋아","food"]]){const g=await go(x,ai);if(g!==w)bad.push(x+" → "+g)}
      return JSON.stringify(bad)})()`,
    expect: "[]",
  },
  {
    name: "해산물을 못 먹는다고 하면('알레르기'라는 말이 없어도) 해물 육수·오징어·어묵이 든 가게까지 뺌. 다른 것을 못 먹으면 그대로",
    src: "2026-12-14 사용자 요청 (js/16c-custom-mood.js moodScan avoid)",
    code: `(()=>{const left=x=>{state.aiText=x;const r=moodScan(x);state.aiMood={...r,text:x,moods:r.pos};
        return [...FOOD.map(f=>f.n),...PLACES.map(p=>p.id)].filter(k=>allergyHit(k,"sea")&&!moodNegOf(k)).length};
      const no=["새우 못 먹어요","해산물은 안 먹어요","생선 싫어요","새우 먹으면 탈 나요","I can't eat shrimp","no seafood please","エビが食べられません","魚が苦手です","我不能吃虾","我不吃海鲜"].filter(x=>left(x));
      const ok=["매운 거 못 먹어요","새우 좋아해요","술 못 마셔요"].filter(x=>!left(x));
      return JSON.stringify([no,ok])})()`,
    expect: "[[],[]]",
  },
  {
    name: "팀 대화: '새우 못 먹어요'는 다음 말에도 기억해 해산물 든 가게를 안 권함. '해산물 말고'는 그때만이고, 나중에 회를 원하면 다시 권함",
    src: "2026-12-14 사용자 요청 (js/18-team.js teamAvoid)",
    code: `(()=>{${TEAM_SET}WANT_LIST=false;
      const q=(...talk)=>{state.team=null;state.route=["huinnyeoul","isongdo","kkangkkangi"];lastR=plan();let l;for(const x of talk)l=say(x,"huinnyeoul");
        return {p:(l.prop?l.prop.rest:[]).map(x=>foodById(x.id)?.n||x.id),tm:teamState()}};
      const sea=o=>o.p.filter(k=>allergyHit(k,"sea")).length;
      const a=q("새우 못 먹어요","배고파요"),b=q("I can't eat shrimp","I'm hungry"),c=q("해산물 말고 고기 먹고 싶어요"),d=q("새우 못 먹어요","회 먹고 싶어요");
      return JSON.stringify([a.p.length>0,sea(a),b.p.length>0,sea(b),sea(c),teamAvoid(c.tm,{}).length,sea(d)>0])})()`,
    expect: "[true,0,true,0,0,0,true]",
  },
  {
    name: "동전 추천: 관심사를 안 고르면 랜드마크(해녀촌·짚라인·올리브영·모모스)는 코스의 55~75%, 다른 관광지는 그보다 적고, 삼진어묵은 30~48%로 낮춤, 맛집 목록 가게도 나옴. 같은 가게(30m 안)가 두 번 들어가지 않고, 같은 손님은 다시 짜도 같은 코스",
    src: "2026-12-16 사용자 요청 '예비(말해야 나오는 가게)에서 다 빼고 모든 가게는 50%, 랜드마크는 60~70%', 2026-12-21 '삼진어묵 비율 더 낮춰' (js/09g-coin.js). 관심사를 고르면 js/09f-short-route.js가 먼저라 2026-12-20에 나눔 → 아래 경우",
    code: `(()=>{const R=seeded;let sid="",N=0,food=0,dup=0,same=0;const n={};
      try{seeded=k=>R(sid+k);for(const d of ["2027-01-01","2027-02-24"]){setCruiseDate(d);for(const comp of ["solo","couple","friends","fam","care"])for(let k=0;k<29;k++){
        sid="c"+N;N++;state.ship=CRUISES[0].id;state.route=null;state.a={...blankA(),comp,interests:[]};
        const ch=plan().chosen;if(plan().chosen.map(p=>p.id).join()===ch.map(p=>p.id).join())same++;
        for(const p of ch)n[p.id]=(n[p.id]||0)+1;
        if(ch.some(p=>p.courseFood))food++;
        if(ch.some(p=>p.courseFood&&ch.some(q=>!q.courseFood&&(MY_CAT[q.id]==="food"||MY_CAT[q.id]==="cafe")&&COORD[q.id]&&distM(COORD[q.id],p.ll||COORD[p.id])<30)))dup++}}}
      finally{seeded=R}
      const r=id=>(n[id]||0)/N,land=["haenyeo","zipline","oliveyoung","momos"],other=PLACES.filter(p=>!land.includes(p.id)&&!p.out).map(p=>r(p.id));
      return JSON.stringify([land.every(id=>r(id)>=.55&&r(id)<=.75),Math.max(...other)<Math.min(...land.map(r)),r("samjin")>=.3&&r("samjin")<=.48,food/N>.2,dup,same===N])})()`,
    expect: "[true,true,true,true,0,true]",
  },
  {
    name: "바다상점은 쇼핑: 쇼핑·뷰티만 고르면 코스의 20% 넘게 나오고, 문화·예술만 고르면 10%보다 적게 나옴",
    src: "2026-12-20 사용자 요청 '바다상점은 쇼핑에 넣어' (js/02-places.js badashop tags)",
    code: `(()=>{const R=seeded;let sid="";const rate=it=>{let N=0,n=0;for(const d of ["2027-01-01","2027-02-24"]){setCruiseDate(d);for(const comp of ["solo","couple","friends","fam","care"])for(let k=0;k<20;k++){
        sid="b"+N;N++;state.ship=CRUISES[0].id;state.route=null;state.a={...blankA(),comp,interests:it};if(plan().chosen.some(p=>p.id==="badashop"))n++}}return n/N};
      try{seeded=k=>R(sid+k);return JSON.stringify([rate(["beauty"])>.2,rate(["culture"])<.1])}finally{seeded=R}})()`,
    expect: "[true,true]",
  },
  {
    name: "몰림 막기: 관심사를 고르면 어느 장소도 코스의 60%를 넘지 않고, 뷰티를 안 골랐으면 올리브영·다이소는 10%보다 적게(빈자리 채우기로만), 뷰티를 고르면 그대로 나옴. 같은 가게가 두 번 들어가지 않음",
    src: "2026-12-20 사용자 요청: 같은 곳만 나오면 몰림·다른 가게 배제. 문화·예술만 골라도 올리브영이 82% 나왔음 (js/09g-coin.js, js/09f-short-route.js)",
    code: `(()=>{const R=seeded;let sid="",N=0,nb=0,shop=0,b=0,bs=0,dup=0;const n={};
      const I=["food","cafe","photo","view","culture","activity","beauty"],C=[];I.forEach((x,i)=>{C.push([x]);I.slice(i+1).forEach(y=>C.push([x,y]))});
      try{seeded=k=>R(sid+k);for(const d of ["2027-01-01","2027-02-24"]){setCruiseDate(d);for(const comp of ["solo","couple","friends","fam","care"])for(const it of C){
        sid="c"+N;N++;state.ship=CRUISES[0].id;state.route=null;state.a={...blankA(),comp,interests:it};
        const ch=plan().chosen,s=ch.some(p=>p.shop);for(const p of ch)n[p.id]=(n[p.id]||0)+1;
        if(it.includes("beauty")){b++;if(s)bs++}else{nb++;if(s)shop++}
        if(ch.some(p=>p.courseFood&&ch.some(q=>!q.courseFood&&(MY_CAT[q.id]==="food"||MY_CAT[q.id]==="cafe")&&COORD[q.id]&&distM(COORD[q.id],p.ll||COORD[p.id])<30)))dup++}}}
      finally{seeded=R}
      state.a={...blankA(),comp:"solo",interests:["culture"],want:["oliveyoung"]};state.ship=CRUISES[0].id;
      return JSON.stringify([Math.max(...Object.values(n))/N<=.6,shop/nb<.1,bs/b>.7,dup,plan().chosen.some(p=>p.id==="oliveyoung")])})()`,
    expect: "[true,true,true,0,true]",
  },
  {
    name: "'OO 추천하지 마' → 그 장소를 코스에서 빼고, 챗봇도 그 가게 설명(FAQ)을 하지 않음 (4개 언어). '추천해 줘'는 그대로",
    src: "2026-12-21 사용자 제보 '삼진 어묵 추천해 주지마 라고 했는데 챗봇은 삼진어묵을 설명하고 있어' (js/16c-custom-mood.js EXCL_RE·VISIT_ALIAS, js/18i-team-faq.js teamFaqFind)",
    code: `(()=>{const NO=[["삼진 어묵 추천해 주지마","samjin"],["삼진어묵 추천하지 마","samjin"],["삼진어묵은 추천하지 말아줘","samjin"],["삼진어묵 추천 안 해도 돼","samjin"],["Don't recommend Samjin Eomuk","samjin"],["Please don't suggest Samjin","samjin"],
        ["サムジンは勧めないで","samjin"],["三進かまぼこはおすすめしないで","samjin"],["不要推荐三进鱼糕","samjin"],["别推荐三进鱼糕","samjin"],
        ["흰여울문화마을은 추천하지 마","huinnyeoul"],["태종대 넣지 마","taejongdae"],["Do not recommend Taejongdae","taejongdae"],["太宗台は入れないで","taejongdae"],["别推荐太宗台","taejongdae"]];
      const bad=NO.filter(([x,id])=>!visitedOf(x).includes(id)||parseLocal(avoidStrip(x)).a.want.includes(id)).map(v=>v[0]);
      const ok=["삼진어묵 추천해 줘","삼진어묵 추천해 주세요","Recommend Samjin please"].filter(x=>visitedOf(x).length);
      const faq=["삼진 어묵 추천해 주지마","Don't recommend Samjin","三进鱼糕不要推荐","그라치에 추천하지 마"].filter(x=>teamFaqFind(x));
      const faqOk=["삼진어묵 추천 메뉴 알려줘","그라치에 대표 메뉴 뭐야?","화장실 어디야?"].filter(x=>!teamFaqFind(x));
      return JSON.stringify([bad,ok,faq,faqOk])})()`,
    expect: "[[],[],[],[]]",
  },
];
