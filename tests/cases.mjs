// 회귀 테스트 목록: 예전에 제보돼서 고친 것들이 다시 망가지지 않았는지 확인
// - text: 손님이 "AI에게 말로 물어보기"에 쓴 글. 테스트에서는 AI 서버를 부르지 않으므로 AI가 실패했을 때의 길(단어 찾기)로 읽힘
// - check(r): r.a(읽은 답), r.stops(코스), r.plan(엔진 결과), r.run(코드 실행)을 보고 틀리면 문자열(이유)을 돌려줌. 맞으면 아무것도 안 돌려줌
// - 새 제보를 고쳤으면 여기에 한 줄 더 넣기 (출처: 커밋 번호나 날짜)
// - known: 아직 안 고친 알려진 버그. 틀려도 ⚠로만 보여 주고 전체 결과는 실패로 치지 않음. 고치면 known 줄을 지우기
//
// 모든 경우에 자동으로 확인하는 것 (run.mjs): 승선 마감 전에 터미널로 돌아오는지, 문 열기 전에 도착하는 곳이 없는지

const names = (r) => r.stops.map((s) => s.name);
const has = (r, re) => r.stops.some((s) => re.test(s.name));
const idx = (r, re) => r.stops.findIndex((s) => re.test(s.name));

export const CASES = [
  // ---------- 글 읽기 (누구랑·관심사·콕 집은 곳) ----------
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
    name: "'카페 갔다가 파스타' → 카페가 먼저",
    src: "커밋 9da4b79",
    text: "감성카페 갔다가 파스타 먹을래",
    check: (r) => {
      const cafe = r.stops.findIndex((s) => s.cafe), pasta = r.stops.findIndex((s) => s.italian);
      if (cafe < 0 || pasta < 0) return `카페(${cafe})나 파스타집(${pasta})이 코스에 없음: ${names(r)}`;
      if (cafe > pasta) return `파스타가 먼저: ${names(r)}`;
    },
  },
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

  // ---------- 음식 단어 ----------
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
];
