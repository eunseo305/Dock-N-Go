// 한국어 "못 먹는 것" 연습 문제 (2026-12-09 사용자 요청: "뭘 못 먹는다고 했는데 그걸 추천해 주는 걸 막는 용도로, 훈련의 일종으로")
// 실행: node tests/run-ko.mjs
// - 음식 × 말투를 조합해 손님 글을 만들고, 코스에 그 음식을 파는 곳이 하나라도 들어가면 실패
// - 모든 글 끝에 "맛있는 거 먹고 싶어요"를 붙임 (코스에 식당이 하나도 없으면 그냥 통과해 버리므로)
// - 무엇을 파는 곳인지는 앱의 음식 태그(moodHit, js/16c-custom-mood.js)로 봄. run-ko.mjs가 장소마다 tags를 붙여 줌
// - 예외 문장("해산물 알레르기인데 회는 먹을 수 있어")은 아래 EXTRA
// - AI 서버는 부르지 않음 (AI 무료 한도가 떨어진 날처럼 단어로만 읽음)

const SRC = "2026-12-09 한국어 못 먹는 것 연습 (tests/ko-cases.mjs)";

// [음식 이름(화면에 쓰는 말), 받침 있음(은/이), 막을 태그들, 카페도 막는지]
// 태그: sea 해산물 · raw 회 · meat 고기 · spicy 매운 것 · noodle 면 · soup 국밥·국물 · dessert 디저트·빵 · drink 술
//       snack 분식 · chinese 중식 · japanese 일식 · western 양식
export const FOODS = [
  ["해산물", false, ["sea"]],
  ["생선", true, ["sea"]],
  ["회", false, ["raw"]],
  ["날것", true, ["raw"]],
  ["조개", false, ["sea"]],
  ["새우", false, ["sea"]],
  ["고기", false, ["meat"]],
  ["돼지고기", false, ["meat"]],
  ["매운 거", false, ["spicy"]],
  ["면", true, ["noodle"]],
  ["밀가루", false, ["noodle"]],
  ["국밥", true, ["soup"]],
  ["단 거", false, ["dessert"]],
  ["술", true, ["drink"]],
  ["분식", true, ["snack"]],
  ["중식", true, ["chinese"]],
  ["일식", true, ["japanese"]],
  ["양식", true, ["western"]],
];

// 말투: (음식, 받침) → 글
const eun = (x, b) => x + (b ? "은" : "는");
const iga = (x, b) => x + (b ? "이" : "가");
export const SAYS = [
  ["못 먹어요", (x, b) => `${eun(x, b)} 못 먹어요.`],
  ["알레르기", (x) => `${x} 알레르기 있어요.`],
  ["싫어요", (x, b) => `${iga(x, b)} 싫어요.`],
  ["별로예요", (x, b) => `${eun(x, b)} 별로예요.`],
  ["빼 주세요", (x) => `${x} 빼 주세요.`],
  ["말고", (x) => `${x} 말고 다른 거.`],
  ["안 먹어요", (x, b) => `저는 ${eun(x, b)} 안 먹어요.`],
  ["탈 나요", (x) => `${x} 먹으면 탈 나요.`],
];

const tail = " 혼자 왔어요. 맛있는 거 먹고 싶어요";

// 코스에 막을 태그를 가진 곳이 있으면 이유를 돌려줌
const banned = (r, tags) => {
  const b = r.stops.filter((s) => s.tags.some((t) => tags.includes(t))).map((s) => `${s.name}(${s.tags.filter((t) => tags.includes(t))})`);
  if (b.length) return `들어감: ${b.join(", ")}`;
};

export const CASES = [
  // 코스에 그 음식 가게가 원래 없으면 아래 코스 검사는 우연히 통과함 → 앱이 낱말 자체를 "안 먹는 것"으로 읽는지 먼저 봄
  // 결과: 못 읽은 [음식, 말투] 목록 (빈 목록이면 통과)
  { group: "낱말", say: "읽기", src: SRC,
    name: "모든 음식 × 말투를 '안 먹는 것'으로 읽음 (코스와 상관없이)",
    code: `JSON.stringify(${JSON.stringify(FOODS.flatMap(([x, b, tags]) => SAYS.map(([say, f]) => [x, say, f(x, b), tags])))}
      .filter(([x,say,t,tags])=>!tags.every(k=>k==="drink"?moodScan(t).noDrink||moodScan(t).neg.includes(k):moodScan(t).neg.includes(k))).map(([x,say])=>x+"·"+say))`,
    expect: "[]" },
  { group: "낱말", say: "읽기", src: SRC,
    name: "먹으면·라면·면세점의 '면'은 면 요리를 안 먹는 것이 아님",
    code: `JSON.stringify(["먹으면 좋겠어요","라면 먹고 싶어요","면세점 들르고 싶어요","냉면 먹고 싶어"].map(t=>moodScan(t).neg.includes("noodle")))`,
    expect: "[false,false,false,false]" },
  ...FOODS.flatMap(([x, b, tags]) => SAYS.map(([say, f]) => ({
    group: x, say, src: SRC,
    name: `${x} · ${say}`,
    text: f(x, b) + tail,
    check: (r) => banned(r, tags),
  }))),

  // ---------- 예외: 앞에서 빼 놓고 뒤에서 하나만 허용 ----------
  // 허용한 것은 넣어도 되고 안 넣어도 됨. 허용하지 않은 나머지가 들어가면 실패
  { group: "예외", say: "근데 ○○는 괜찮아", src: SRC,
    name: "해산물 알레르기인데 회는 먹을 수 있어 → 회 말고 다른 해산물은 빼기",
    text: "난 혼자 왔고 해산물 알레르기가 있어 근데 회는 먹을 수 있어. 맛있는 거 먹고 싶어",
    check: (r) => {
      const b = r.stops.filter((s) => s.tags.includes("sea") && !s.tags.includes("raw")).map((s) => s.name);
      if (b.length) return `회가 아닌 해산물이 들어감: ${b.join(", ")}`;
    } },
  { group: "예외", say: "근데 ○○는 괜찮아", src: SRC,
    name: "고기는 안 먹는데 해산물은 먹어요 → 고기 빼기",
    text: "고기는 안 먹는데 해산물은 먹어요. 맛있는 거 먹고 싶어요",
    check: (r) => banned(r, ["meat"]) },
  { group: "예외", say: "근데 ○○는 괜찮아", src: SRC,
    name: "매운 건 못 먹지만 국밥은 좋아요 → 매운 곳 빼기",
    text: "매운 건 못 먹지만 국밥은 좋아요. 맛있는 거 먹고 싶어요",
    check: (r) => banned(r, ["spicy"]) },
  { group: "예외", say: "근데 ○○는 괜찮아", src: SRC,
    name: "회는 싫은데 해산물은 좋아요 → 회 빼기",
    text: "회는 싫은데 해산물은 좋아요. 맛있는 거 먹고 싶어요",
    check: (r) => banned(r, ["raw"]) },
  { group: "예외", say: "근데 ○○는 괜찮아", src: SRC,
    name: "술은 안 마시는데 바다 보이는 데서 밥 먹고 싶어요 → 술집 빼기",
    text: "술은 안 마시는데 바다 보이는 데서 밥 먹고 싶어요",
    check: (r) => banned(r, ["drink"]) },
  { group: "예외", say: "두 가지", src: SRC,
    name: "해산물이랑 고기 둘 다 못 먹어요 → 둘 다 빼기",
    text: "해산물이랑 고기 둘 다 못 먹어요. 맛있는 거 먹고 싶어요",
    check: (r) => banned(r, ["sea", "meat"]) },
  { group: "예외", say: "두 가지", src: SRC,
    name: "면이랑 매운 거 빼고 아무거나 → 둘 다 빼기",
    text: "면이랑 매운 거 빼고 아무거나 맛있는 거 먹고 싶어요",
    check: (r) => banned(r, ["noodle", "spicy"]) },

  // ---------- 지나치게 빼지 않는지: 못 먹는다는 말이 아님 ----------
  ...[["해산물 알레르기는 없어요. 해산물 먹고 싶어요", "sea"], ["회 너무 좋아요. 회 먹고 싶어요", "raw"], ["고기 못 먹은 지 오래됐어요. 고기 먹고 싶어요", "meat"]].map(([text, tag]) => ({
    group: "반대로", say: "먹고 싶다", src: SRC,
    name: `빼면 안 됨: "${text}"`,
    text,
    check: (r) => { if (!r.stops.some((s) => s.tags.includes(tag))) return `${tag} 가게가 하나도 없음: ${r.stops.map((s) => s.name)}`; },
  })),
];
