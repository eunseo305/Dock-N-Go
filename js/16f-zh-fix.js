/* 중국어 손님 글 읽기 고침 (2026-12-08 사용자 요청: "중국어는 우리가 직접 테스트할 수 없으니 맡길게")
   원본 파일(07-ai.js, 07b-ai-hours.js, 16c-custom-mood.js)은 건드리지 않고, 여기서 단어를 더하거나 함수를 덧씌움.
   이 파일을 index.html에서 빼면 고치기 전으로 돌아감. 테스트: node tests/run-zh.mjs (tests/zh-cases.mjs)

   AI 없이 단어로 읽을 때(AI 무료 한도가 떨어진 날 등) 틀렸던 것:
   1. 闺蜜(절친) → 동행 못 읽음                     6. 韩国传统料理 → 국적을 한국으로, 한식은 못 읽음
   2. 男朋友·女朋友 → 친구로 읽음(커플이어야 함)      7. 喝点酒 → 술을 못 읽음
   3. 我跟我妈 → 동행 못 읽음                       8. 一个多小时 → 코스 길이 못 읽음
   4. 孩子已经上大学了 → 아이 동반으로 읽음           9. 下午四点前回到船上 → 돌아올 시각 못 읽음
   5. 從台灣來 → 대만을 못 읽음                     10. 不吃生的 → 회를 안 먹는다는 걸 못 읽음
                                                  11. 除了咖啡厅 → 카페 빼기를 못 읽음 */

/* ---------- 1~3, 5. 단어 더하기 (js/07-ai.js KW) ---------- */
KW.comp.friends.push("闺蜜","閨蜜","好友","死党","死黨","同学","同學");
KW.comp.couple.push("男朋友","女朋友","男友","女友","未婚夫","未婚妻");
KW.comp.fam.push("我妈","我媽","我爸","跟妈","和妈","跟爸","和爸","父母","兄弟","姐姐","妹妹","哥哥","弟弟","一家人","一家三口","一家四口");
KW.nat.tw.push("台灣","臺灣","台北","臺北");
// 朋友는 男朋友·女朋友 안에도 있음 → 그 앞이 男·女면 친구로 치지 않음 (js/07-ai.js has()가 EN_WORD를 먼저 봄)
EN_WORD["朋友"]=/(?:^|[^男女])朋友/;
// 我妈·我爸는 我妈妈 안에도 있어서 괜찮음. 爸妈(부모님)는 원래 배려 쪽(care)에서 읽음

/* ---------- 4. 다 큰 자녀는 아이 동반이 아님 (영어 "grown-up kids"와 같은 규칙, js/07-ai.js KID_ADULT) ---------- */
const ZH_KID_ADULT=/(?:孩子|小孩|儿子|女儿|兒子|女兒)(?:们|們)?(?:都|已经|已經|早就|也)*(?:上大学|上大學|读大学|讀大學|大学生|大學生|成年|长大|長大|工作|结婚|結婚)|(?:成年|长大|長大)(?:了)?的(?:孩子|小孩|儿子|女儿|兒子|女兒)/g;
const zhStripNegCompBase=stripNegComp;
stripNegComp=function(txt){
  return zhStripNegCompBase(String(txt).replace(ZH_KID_ADULT,m=>" ".repeat(m.length)));
};

/* ---------- 6. "韩国料理"의 韩国은 국적이 아님 ---------- */
// 중국어 韩国·韓國은 "나는 한국 사람" 뜻일 때만 국적으로 (我是韩国人, 从韩国来). 한국어·영어로 쓴 국적은 그대로
const ZH_KR_WORD=/韩国|韓國|韓国/,ZH_KR_ME=/(?:我是|我们是|我們是|来自|來自|从|從)韩国|(?:我是|我们是|我們是|来自|來自|从|從)韓國|韩国人|韓國人|韓国人/;
const zhParseLocalBase=parseLocal;
parseLocal=function(raw){
  const r=zhParseLocalBase(raw);
  if(r&&r.a&&r.a.nat==="kr"){
    const low=String(raw||"").toLowerCase();
    const other=KW.nat.kr.filter(w=>!ZH_KR_WORD.test(w));
    if(ZH_KR_WORD.test(low)&&!ZH_KR_ME.test(low)&&!has(low,other))r.a.nat=null; // 빈 값이면 화면 언어로 (js/07-ai.js fillDefaults)
  }
  return r;
};

/* ---------- 6~7, 10. 먹고 싶은 것 단어 더하기 (js/16c-custom-mood.js MOOD_KW) ---------- */
MOOD_KW.korean.push("韩国传统","韓國傳統","传统料理","傳統料理","韩国料理","韓國料理","韩式","韓式","韓餐");
MOOD_KW.drink.push("喝点酒","喝點酒","喝两杯","喝兩杯","喝几杯","喝幾杯","小酌","喝一点","喝一點");
// 生的(날것): 发生的·学生的·人生的 등은 아님
MOOD_KW.raw.push(/(?:^|[^发發学學先医醫产產卫衛天出人陌卖賣])生的/,"生食","生鱼","生魚");

/* ---------- 11. "除了咖啡厅" = 카페 빼고 (js/07-ai.js CAFE_NO) ---------- */
CAFE_NO.push(/(?:除了|除去|不包括|别去|別去|不用去|不必去)\s?咖啡[店馆館厅廳]?/);

/* ---------- 8. "一个多小时" = 한 시간 남짓 → 1시간 30분 (js/07b-ai-hours.js parseHours) ---------- */
const ZH_HR_MORE=/(\d+|一|两|兩|二|三|四|五|六)\s*(?:个|個)?多\s*(?:小时|小時|钟头|鐘頭)(?!\s*(?:前|以前|之前))/;
const ZH_HR_N={"一":1,"两":2,"兩":2,"二":2,"三":3,"四":4,"五":5,"六":6};
const zhParseHoursBase=parseHours;
parseHours=function(raw){
  const r=zhParseHoursBase(raw);
  if(r!=null)return r;
  const m=String(raw||"").match(ZH_HR_MORE);
  return m?hrClamp((ZH_HR_N[m[1]]||+m[1])*60+30):null;
};

/* ---------- 9. "下午四点前要回到船上" = 그 시각까지 배로 (js/07b-ai-hours.js parseBackBy) ---------- */
// 시각 읽기는 AI 기항지 팀과 같은 규칙(js/18-team.js teamClock). 배·부두로 돌아간다는 말 + 前·之前·以前이 있을 때만
const ZH_BACK_CTX=/回到?船|回船上|上船|登船|回码头|回碼頭|回港口?|回到码头|回到碼頭|回到港口?|回邮轮|回郵輪/;
const ZH_BACK_BEFORE=/(?:点|點|时|時|:\d{2})(?:半|一刻|三刻|\d{1,2}分|[一二三四五]十(?:[一二三四五六七八九])?分)?\s*(?:前|之前|以前)/;
const zhParseBackByBase=parseBackBy;
parseBackBy=function(raw){
  const r=zhParseBackByBase(raw);
  if(r!=null)return r;
  const t=String(raw||"");
  if(typeof teamClock!=="function"||!ZH_BACK_CTX.test(t)||!ZH_BACK_BEFORE.test(t))return null;
  const c=teamClock(t);
  if(!c)return null;
  let m=c.min;
  if(!c.ampm&&m<8*60)m+=12*60; // 오전·오후 없이 8시 전이면 오후 (영어 "on board by 5"와 같은 규칙)
  return m>=0&&m<24*60?m:null;
};
