// AI 채점 문장 목록 (node tests/ai-eval.mjs가 씀). tests/cases.mjs와 달리 진짜 AI 서버(worker/)를 부름
// - text: 손님 글, lang: 화면 언어(ko·en·ja·zh). AI가 쓰는 한마디 언어
// - 기대값 (적은 것만 채점. 한 항목 = 1점)
//   comp: 누구랑 (solo·couple·friends·family·care·both·fam·null). 배열이면 그중 하나면 맞음
//         care = 노약자 동반, both = 노약자 + 아이, family = 아이 동반, fam = 어른끼리 가족
//   int:  관심사 {has: 꼭 있어야 하는 것, not: 있으면 안 되는 것} (food·cafe·photo·view·culture·beauty·activity)
//   moods: 먹고 싶은 것 {has, not, any: 이 중 하나 이상} (js/16c-custom-mood.js MOOD_KW 키)
//   pick: AI가 고른 첫 가게(picks[0])에 있어야 하는 태그 (js/16c-custom-mood.js moodTagsOf). 예: "raw" = 회 파는 곳
//   pickIn: 고른 가게 중 하나라도 있으면 되는 태그 (카페와 식당을 같이 말해서 순서가 정해지지 않을 때)
//   noPicks: true면 가게를 고르지 않아야 함 (음식 얘기가 없을 때)
// - 문장을 너무 늘리지 않기: 한 번 돌릴 때마다 AI 무료 한도(하루 10,000 Neurons)를 씀
//
// 기대값은 "사람이 읽으면 당연한 답"으로 적음. 지금 AI가 틀리는 것도 그대로 둠 (그게 고칠 거리)

export const AI_CASES = [
  // ---------- 누구랑 (4개 언어) ----------
  { text: "부모님이랑 왔어요. 해산물 좋아하고 많이 못 걸어요.", lang: "ko",
    comp: "care", int: { has: ["food"], not: ["view"] }, moods: { has: ["sea"] }, pick: "sea" },
  { text: "I came with my parents. We love seafood but can't walk much.", lang: "en",
    comp: "care", int: { has: ["food"], not: ["view"] }, moods: { has: ["sea"] }, pick: "sea" },
  { text: "両親と来ました。海鮮が好きで、あまり歩けません", lang: "ja",
    comp: "care", int: { has: ["food"], not: ["view"] }, moods: { has: ["sea"] }, pick: "sea" },
  { text: "和父母一起来的，喜欢海鲜，走不了太远", lang: "zh",
    comp: "care", int: { has: ["food"], not: ["view"] }, moods: { has: ["sea"] }, pick: "sea" },
  { text: "아빠랑 왔어요. 사진 찍는 거 좋아해요", lang: "ko",
    comp: "fam", int: { has: ["photo"] }, noPicks: true },
  { text: "노약자 아이 없음 친구랑 왔어요. 바다 보고 싶어요", lang: "ko",
    comp: "friends", int: { has: ["view"] } },
  { text: "no kids, just my husband and me. We like art museums", lang: "en",
    comp: "couple", int: { has: ["culture"] }, noPicks: true },
  { text: "我一个人，想喝咖啡", lang: "zh",
    comp: "solo", int: { has: ["cafe"] } },
  { text: "友達と来ました。カフェと写真が好きです", lang: "ja",
    comp: "friends", int: { has: ["cafe", "photo"] } },
  { text: "Spicy food please. I'm with my kids and my grandma", lang: "en",
    comp: "both", int: { has: ["food"] }, moods: { has: ["spicy"] } },
  { text: "아이랑 왔는데 체험할 거 있어요?", lang: "ko",
    comp: "family", int: { has: ["activity"] }, noPicks: true },

  // ---------- 먹고 싶은 것 → 가게 고르기 ----------
  { text: "회 먹고 싶어요", lang: "ko",
    comp: null, int: { has: ["food"] }, moods: { has: ["sea"] }, pick: "raw" },
  { text: "할머니랑 스시 먹으러 갈거야", lang: "ko",
    comp: "care", int: { has: ["food"] }, moods: { has: ["japanese"] }, pick: "japanese" },
  { text: "감성카페 갔다가 파스타 먹을래", lang: "ko",
    int: { has: ["cafe", "food"] }, moods: { has: ["italian"] }, pickIn: "italian" },
  { text: "얼큰한 매운탕 먹고 싶어", lang: "ko",
    int: { has: ["food"] }, moods: { has: ["stew"] }, pick: "stew" },
  { text: "비건 식당 알려줘", lang: "ko",
    int: { has: ["food"], not: ["beauty"] }, moods: { has: ["vegan"] }, pick: "vegan" },
  { text: "술 한잔하고 싶어요", lang: "ko",
    int: { has: ["food"] }, moods: { any: ["drink", "soju", "beer", "wine", "cocktail", "trad"] } },
  { text: "커피 한잔하고 싶어요", lang: "ko",
    int: { has: ["cafe"] }, moods: { not: ["drink", "soju", "beer"] } },
  { text: "Want to visit the market and eat fish cake", lang: "en",
    int: { has: ["food"] }, moods: { has: ["snack"], not: ["dessert"] } },
  { text: "어제 과음해서 속 풀리는 따뜻한 거 먹고 싶어요", lang: "ko",
    int: { has: ["food"] }, moods: { has: ["soup"] } },

  // ---------- 장소 이름 없는 문장 ----------
  { text: "바다 보면서 조용히 걷고 싶어요", lang: "ko",
    comp: null, int: { has: ["view"], not: ["food"] }, noPicks: true },
  { text: "탁 트인 곳에서 산책하고 싶어", lang: "ko",
    comp: null, int: { has: ["view"], not: ["food"] }, noPicks: true },

  // ---------- 뜻 없는 글: 예시 답(노약자 + 해산물)을 따라 하지 않는지 ----------
  { text: "ㅋㅋㅋㅋ", lang: "ko",
    comp: null, int: { not: ["food"] }, noPicks: true },
];
