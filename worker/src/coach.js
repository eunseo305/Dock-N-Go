/* AI 귀항 코치 (2026-12-09 사용자 요청: "알림 기능을 AI로")
   출발 알림(30분 전 soon · 출발 시각 go)에 손님 상황에 맞는 조언 한 문장을 AI가 써서 붙임
   - 시각 계산·알림 시각은 지금처럼 코드가 함 (push.js, 페이지 js/19-return-alert.js). AI는 문장만 씀
   - AI가 보는 것(ctx): 출발할 곳, 터미널까지 가는 방법·시간, 동행(아이·어르신), 날씨, 언어
   - AI 문장은 coachClean으로 검사: 주어진 숫자 말고 다른 숫자, 다른 언어, 주소(URL), 너무 긴 글이면 버림
   - AI가 늦거나(COACH_WAIT) 실패하면 문장 없이 원래 문구만 보냄 → 알림은 반드시 감
   - 쓰는 곳: push.js sendDue(탭을 닫았을 때 웹 푸시), index.js POST /coach(페이지가 열려 있을 때·알림 시험) */

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"; // index.js와 같은 모델
export const COACH_WAIT = 6000; // AI 답을 기다리는 최대 시간(ms)
const MAX_LEN = 110;            // 조언 한 문장 최대 글자 수
const LANG_NAME = { ko: "Korean", en: "English", ja: "Japanese", zh: "Simplified Chinese" };
const MODES = ["walk", "taxi", "bus"];
const COMPS = ["solo", "couple", "friends", "fam", "family", "care", "both"];
const WX = ["rain", "cold", "hot", "sun"];
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// 페이지가 보낸 상황 → 믿을 수 있는 값만 (DB에 저장하고 AI에 넣으므로 짧게, 줄바꿈 없이)
export function coachCtx(c) {
  if (!c || typeof c !== "object") return null;
  const one = (v, n) => (typeof v === "string" ? v.replace(/[\r\n"`{}<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "");
  const min = Number.isInteger(c.min) && c.min > 0 && c.min < 240 ? c.min : null;
  const out = {
    place: one(c.place, 40),
    mode: MODES.includes(c.mode) ? c.mode : null,
    min,
    comp: COMPS.includes(c.comp) ? c.comp : null,
    kids: c.kids === true,
    care: c.care === true,
    wx: WX.includes(c.wx) ? c.wx : null,
  };
  return out.place || out.mode || out.comp || out.wx ? out : null;
}

// AI 문장 검사 → 통과하면 다듬은 한 문장, 아니면 ""
// nums: 문장에 나와도 되는 숫자 (출발·승선 마감 시각, 이동 시간, 30분)
export function coachClean(raw, lang, nums) {
  let s = String(raw || "").split(/\r?\n/).map(x => x.trim()).find(Boolean) || "";
  s = s.replace(/^["'“”「『]+|["'“”」』]+$/g, "").replace(/!+/g, ".").replace(/！+/g, "。").trim();
  if (!s || s.length > MAX_LEN) return "";
  if (/https?:|www\.|@/.test(s)) return "";
  // 숫자: 주어진 것만 (AI가 시각을 지어내지 않게)
  const ok = new Set((nums || []).map(String));
  for (const n of s.match(/\d+(?::\d+)?/g) || []) if (!ok.has(n)) return "";
  // 언어: 손님 언어의 글자가 있어야 하고, 다른 언어 글자가 섞이면 버림
  const hangul = /[가-힣]/.test(s), kana = /[぀-ヿ]/.test(s), han = /[一-鿿]/.test(s), latin = /[a-z]{3}/i.test(s);
  const good = { ko: hangul && !kana, ja: kana && !hangul, zh: han && !hangul && !kana, en: latin && !hangul && !kana && !han }[lang];
  return good ? s : "";
}

function coachPrompt(lang, stage, lv, ab, dep, c) {
  const facts = [
    `stage: ${stage === "soon" ? "30 minutes before they should leave for the terminal" : "it is time to leave for the terminal now"}`,
    `leave at: ${hm(lv)}`,
    `all-aboard (must be at the terminal): ${hm(ab)}`,
    dep != null ? `ship departs: ${hm(dep)}` : "",
    c && c.place ? `they are at or finishing: ${c.place}` : "",
    c && c.mode && c.min ? `way back to the terminal: ${c.mode}, about ${c.min} min` : "",
    c && (c.care || c.comp === "care" || c.comp === "both") ? "travelling with older people or someone who walks slowly" : "",
    c && (c.kids || c.comp === "family" || c.comp === "both") ? "travelling with children" : "",
    // comp: fam = 가족(아이 여부 모름), family = 아이 동반, both = 노약자·아이 동반 (js/01-text.js comp)
    c && c.comp === "couple" ? "a couple" : c && c.comp === "friends" ? "a group of friends" : c && c.comp === "solo" ? "travelling alone" : c && c.comp === "fam" ? "travelling with family" : "",
    c && c.wx ? `weather: ${{ rain: "raining", cold: "cold and windy", hot: "hot", sun: "clear" }[c.wx]}` : "",
  ].filter(Boolean).join("\n");
  return [
    { role: "system", content:
      `You are a calm, friendly guide for cruise passengers visiting Yeongdo, Busan. Write ONE short sentence of practical advice in ${LANG_NAME[lang]} ` +
      `for getting back to the cruise terminal on time, fitted to their situation (place, way back, companions, weather). ` +
      `Rules: one sentence, at most ${lang === "en" ? "20 words" : "45 characters"}. Calm and kind, never alarming: no exclamation marks, no words like hurry, urgent, warning, danger. ` +
      `Do not repeat the leave or all-aboard time. Use no numbers except ones in the facts. Do not invent places, prices, phone numbers or links. ` +
      `Reply with the sentence only, in ${LANG_NAME[lang]}.` },
    { role: "user", content: facts },
  ];
}

// 조언 한 문장 → 실패·검사 탈락·시간 초과면 ""
export async function coachTip(env, { lang, stage, lv, ab, dep = null, ctx = null }) {
  if (!env || !env.AI || !LANG_NAME[lang] || !["soon", "go"].includes(stage)) return "";
  try {
    const run = env.AI.run(MODEL, { messages: coachPrompt(lang, stage, lv, ab, dep, ctx), max_tokens: 90, temperature: 0.4 });
    const out = await Promise.race([run, new Promise(ok => setTimeout(() => ok(null), COACH_WAIT))]);
    const nums = [hm(lv), hm(ab), dep != null ? hm(dep) : "", "30", ctx && ctx.min ? ctx.min : ""].filter(Boolean);
    return coachClean(out && out.response, lang, nums);
  } catch { return ""; }
}
