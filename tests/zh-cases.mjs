// 중국어 손님 글 테스트 (js/07-ai.js·07b-ai-hours.js·16c-custom-mood.js의 중국어 규칙, 2026-12-08). 실행: node tests/run-zh.mjs
// tests/cases.mjs와 같은 모양: code+expect(함수 결과 비교) 또는 text+check(질문 칸에 쓴 글 → 코스, 틀렸을 때만 이유를 돌려줌)
// 화면 언어는 중국어(zh), AI 서버는 부르지 않음 (AI 무료 한도가 떨어진 날처럼 단어로만 읽음)

const SRC = "2026-12-08 중국어 테스트 (tests/zh-cases.mjs)";

export const CASES = [
  // ---------- 누구랑 ----------
  { name: "闺蜜(절친) → 친구", src: SRC, text: "我和闺蜜两个人，想去网红咖啡店打卡",
    check: (r) => { if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`; } },
  { name: "和男朋友 → 커플 (朋友가 들어 있어도 친구 아님)", src: SRC, text: "不是一个人来的，和男朋友",
    check: (r) => { if (r.a.comp !== "couple") return `동행이 ${r.a.comp}`; } },
  { name: "女朋友 → 커플", src: SRC, text: "带女朋友来玩，想看海",
    check: (r) => { if (r.a.comp !== "couple") return `동행이 ${r.a.comp}`; } },
  { name: "我跟我妈 + 身体还很好 → 가족, 배려 없음", src: SRC, text: "我跟我妈两个人来的，她六十多岁了，身体还很好",
    check: (r) => { if (r.a.comp !== "fam") return `동행이 ${r.a.comp}`; if (r.a.care) return "배려가 켜짐"; } },
  { name: "孩子已经上大学了 → 아이 동반 아님", src: SRC, text: "孩子已经上大学了，我们一家三口",
    check: (r) => { if (["family", "both"].includes(r.a.comp)) return `동행이 ${r.a.comp}(아이 동반)`; } },
  { name: "(그대로) 朋友 → 친구", src: SRC, text: "和朋友一起来的",
    check: (r) => { if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`; } },
  { name: "(그대로) 带两个孩子 → 아이 동반", src: SRC, text: "带两个孩子，一个五岁一个三岁",
    check: (r) => { if (!["family", "both"].includes(r.a.comp)) return `동행이 ${r.a.comp}`; } },
  { name: "(그대로) 一个人 → 혼자", src: SRC, text: "一个人来的，想吃好吃的",
    check: (r) => { if (r.a.comp !== "solo") return `동행이 ${r.a.comp}`; } },

  // ---------- 국적 ----------
  { name: "從台灣來 → 대만", src: SRC, text: "我们是從台灣來的，想喝咖啡、看海景",
    check: (r) => { if (r.a.nat !== "tw") return `국적이 ${r.a.nat}`; } },
  { name: "韩国传统料理 → 국적은 한국이 아님", src: SRC, text: "不想吃海鲜，想吃韩国传统料理",
    check: (r) => { if (r.a.nat === "kr") return "국적을 한국으로 읽음"; } },
  { name: "(그대로) 我是韩国人 → 한국", src: SRC, text: "我是韩国人，住在首尔",
    check: (r) => { if (r.a.nat !== "kr") return `국적이 ${r.a.nat}`; } },

  // ---------- 먹고 싶은 것 ----------
  { name: "韩国传统料理·韓式 → 한식", src: SRC,
    code: `JSON.stringify(["想吃韩国传统料理","想吃韓式料理","韩国料理"].map(t=>moodsOf(t).includes("korean")))`,
    expect: "[true,true,true]" },
  { name: "喝点酒·小酌 → 술", src: SRC,
    code: `JSON.stringify(["想喝点酒吃烤肉","晚上想小酌一下","喝两杯"].map(t=>moodsOf(t).includes("drink")))`,
    expect: "[true,true,true]" },
  { name: "不吃生的 → 회 빼기, 学生的·发生的는 회 아님", src: SRC,
    code: `JSON.stringify({neg:moodScan("我不能吃鱼，也不吃生的").neg.includes("raw"),
      not:["我是学生的妈妈","发生的事情","人生的意义"].filter(t=>moodScan(t).pos.includes("raw")||moodScan(t).neg.includes("raw"))})`,
    expect: `{"neg":true,"not":[]}` },
  { name: "除了咖啡厅 → 카페 빼기", src: SRC, text: "除了咖啡厅，哪里都可以",
    check: (r) => {
      if (r.a.interests.includes("cafe")) return "카페 관심사가 들어감";
      const c = r.stops.filter((s) => s.cafe).map((s) => s.name);
      if (c.length) return `코스에 카페: ${c.join(", ")}`;
    } },
  { name: "(그대로) 想喝咖啡 → 카페 1곳", src: SRC,
    code: `JSON.stringify(["想喝咖啡","想去咖啡厅"].map(cafeCount))`, expect: "[1,1]" },

  // ---------- 시간 ----------
  { name: "一个多小时 → 1시간 30분, 两个多小时 → 2시간 30분", src: SRC,
    code: `JSON.stringify(["一个多小时就够了","两个多小时","大概3个多小时"].map(parseHours))`, expect: "[90,150,210]" },
  { name: "(그대로) 三个半小时·两个小时·半天, 출항 3시간 전은 길이 아님", src: SRC,
    code: `JSON.stringify(["只有三个半小时","两个小时左右","半天时间","开船三个多小时前要回来"].map(parseHours))`, expect: "[210,120,240,null]" },
  { name: "下午四点前要回到船上 → 16:00까지", src: SRC,
    code: `JSON.stringify(["下午四点前要回到船上","4点半之前回船","15:30前要上船","下午三点前回码头"].map(parseBackBy))`,
    expect: "[960,990,930,900]" },
  { name: "배 말이나 '前'이 없으면 돌아올 시각 아님", src: SRC,
    code: `JSON.stringify(["下午四点去太宗台","四点回到船上看看","几点要回船上？"].map(parseBackBy))`, expect: "[null,null,null]" },
  { name: "下午四点前要回到船上 → 코스가 16:00 전에 끝남", src: SRC, text: "下午四点前要回到船上",
    check: (r) => { if (r.back > 960) return `${Math.floor(r.back / 60)}:${String(r.back % 60).padStart(2, "0")}에 돌아옴`; } },
];
