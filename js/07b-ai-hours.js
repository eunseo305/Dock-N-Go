/* "AI에게 말로 물어보기": 글에서 원하는 코스 길이(몇 시간)를 읽기
   담당: ③ AI·동선
   - "2~3시간", "3시간 반", "두세 시간", "3 hours", "2-3時間", "三个小时", "반나절" → 분
   - 범위로 쓰면 큰 쪽으로 맞춤 (2~3시간 → 180분, 2026-12-01 사용자 요청)
   - "출항 2시간 전"처럼 뒤에 전/before/前이 붙은 건 코스 길이가 아니라서 건너뜀
   - 못 찾으면 null (그러면 지금처럼 출항 2시간 전까지 채움) */

// 말로 쓴 숫자를 숫자로 (시간 단위 바로 앞에 있을 때만 바꿔서 "세계" 같은 말은 건드리지 않음)
const HR_UNIT="(?=\\s*(?:시간|個|个|小时|小時|時間|钟头|鐘頭))";
const HR_WORDS=[
  ["한두","1~2"],["두세","2~3"],["서너","3~4"],["네다섯","4~5"],
  ["다섯","5"],["여섯","6"],["한","1"],["두","2"],["세","3"],["네","4"],
  ["两","2"],["兩","2"],["一","1"],["二","2"],["三","3"],["四","4"],["五","5"],["六","6"]
];
const HR_EN={one:1,an:1,a:1,two:2,three:3,four:4,five:5,six:6};

function parseHoursWords(raw){
  let t=String(raw||"").toLowerCase();
  t=t.replace(/\b(?:an?|one) hour or two\b/g,"1-2 hours");
  // "2 and a half hours", "two and a half hours" → "2.5 hours" (2026-12-08: 못 읽었음)
  t=t.replace(/\b(\d+|one|two|three|four|five|six) and a half (hours?|hrs?)\b/g,(m,n,u)=>`${HR_EN[n]??n}.5 ${u}`);
  // "a couple of hours" → 2, "a few hours" → 3 (2026-12-08: 못 읽었음)
  t=t.replace(/\ba couple (?:of )?(hours?|hrs?)\b/g,"2 $1").replace(/\ba few (hours?|hrs?)\b/g,"3 $1");
  for(const [w,n] of HR_WORDS)t=t.replace(new RegExp(w+HR_UNIT,"g"),n);
  // 중국어는 "반"이 단위 앞에 옴: "三个半小时" → "3.5小时" (2026-12-08: 못 읽었음)
  t=t.replace(/(\d+)\s*(?:个|個)?半(?=\s*(?:小时|小時|钟头|鐘頭))/g,"$1.5");
  t=t.replace(/\b(one|an|a|two|three|four|five|six)(?=\s+(?:or\s+\w+\s+)?hours?\b)/g,w=>HR_EN[w]);
  t=t.replace(/\b(one|two|three|four|five|six)(?=\s*(?:-|to|or)\s*\d)/g,w=>HR_EN[w]);
  // "an hour early"처럼 일찍 돌아온다는 말도 코스 길이가 아님 (2026-12-08: 1시간 코스가 됐음)
  const notBefore="(?!\\s*(?:전|이전|일찍|먼저|before|early|earlier|ahead|prior|in advance|前|早))";
  const num="(\\d+(?:\\.\\d+)?)";
  // 시간 (범위·반·분까지)
  const h=t.match(new RegExp(num+"\\s*(?:(?:~|～|〜|-|–|—|to|or|或|到|至|から)\\s*"+num+")?\\s*(?:시간|hours?|hrs?|h\\b|時間|个?小时|個?小時|个?钟头)\\s*(반|半|and a half)?\\s*(?:(\\d+)\\s*(?:분|min|分))?"+notBefore));
  if(h){
    let m=Math.max(+h[1],+(h[2]||0))*60;
    if(h[3])m+=30;
    if(h[4])m+=+h[4];
    return hrClamp(m);
  }
  // 분만 쓴 경우 ("90분", "90 minutes")
  const mm=t.match(new RegExp(num+"\\s*(?:(?:~|～|〜|-|–|to|or)\\s*"+num+")?\\s*(?:분|minutes?|mins?|分钟|分鐘|分)"+notBefore));
  if(mm)return hrClamp(Math.max(+mm[1],+(mm[2]||0)));
  // 반나절 = 4시간
  if(/반나절|half[\s-]?(?:a\s)?day|半日|半天/.test(t))return 240;
  return null;
}
/* 들를 곳 수 (2026-12-08: "We only have time for 2 places", "Max 3 stops"인데 6곳)
   - only·just·max·at most·no more than·up to·time for 뒤의 숫자 + places·stops·spots, 또는 "3 places max·tops"
   - "top 5 places"·"3 people"은 아님. js/09-engine.js planWith가 코스를 이 수까지만 채움 */
const STOP_NUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,a:1,an:1,"a couple of":2,couple:2};
function parseStopMax(raw){
  const t=String(raw||"").toLowerCase(),n="(\\d|one|two|three|four|five|six|seven|a couple of)",u="(?:places?|stops?|spots?|sights?|attractions?|locations?)\\b";
  const m=t.match(new RegExp("\\b(?:only|just|max(?:imum)?|at most|no more than|up to|time for|limit(?:ed)? to)\\b[^.,!?;\\n]{0,15}?\\b"+n+"\\s+(?:[a-z]+\\s)?"+u))
    ||t.match(new RegExp("\\b"+n+"\\s+"+u+"\\s*(?:max(?:imum)?|tops|at most|only)\\b"));
  if(!m)return null;
  const v=STOP_NUM[m[1]]??+m[1];
  return v>=1&&v<=7?v:null;
}
function stopMaxNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()&&m.stops?m.stops:null;
}
/* 몇 시까지 배로 돌아와야 하는지 (2026-12-08: "We must be back on the ship by 4pm"을 못 읽어 17:51에 복귀)
   - back·return·on board·aboard 뒤 25글자 안의 by·before·at·until + 시각 → 자정부터 분 (4pm → 960)
   - am·pm이 없고 8시 전이면 오후로 봄 ("on board by 5" → 17:00). "by 4 hours"처럼 시간 길이는 아님
   - js/09-engine.js planWith가 그 시각 전에 터미널에 돌아오게 코스를 끝냄 (출항 2시간 전 규칙이 더 이르면 그쪽) */
function parseBackByWords(raw){
  const t=String(raw||"").toLowerCase();
  // finish·done·wrap up도 (2026-12-08: "We'd like to finish by 3"을 못 읽었음)
  const m=t.match(/\b(?:back|return(?:ed)?|on board|aboard|be on (?:the )?(?:ship|boat)|finish(?:ed)?|done|wrap(?:ped)? up|end)\b[^.,!?;\n]{0,25}?\b(?:by|before|at|until|no later than)\s+(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?(?!\s*(?:hours?|hrs?|minutes?|mins?|h\b))/);
  if(!m)return null;
  let h=+m[1];const mi=+(m[2]||0),ap=(m[3]||"").replace(/\./g,"");
  if(h>23||mi>59)return null;
  if(ap==="pm"&&h<12)h+=12;else if(ap==="am"&&h===12)h=0;else if(!ap&&h<8)h+=12;
  return h*60+mi;
}
// 지금 질문 칸 글에서 읽은 복귀 시각 (js/16c-custom-mood.js askAI가 state.aiMood.backBy에 넣어 둠)
function backByNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()&&m.backBy?m.backBy:null;
}
// 위 규칙으로 못 읽으면 중국어로 한 번 더 (2026-12-08 중국어)
// "一个多小时" = 한 시간 남짓 → 1시간 30분
const ZH_HR_MORE=/(\d+|一|两|兩|二|三|四|五|六)\s*(?:个|個)?多\s*(?:小时|小時|钟头|鐘頭)(?!\s*(?:前|以前|之前))/;
const ZH_HR_N={"一":1,"两":2,"兩":2,"二":2,"三":3,"四":4,"五":5,"六":6};
function parseHours(raw){
  const r=parseHoursWords(raw);
  if(r!=null)return r;
  const m=String(raw||"").match(ZH_HR_MORE);
  return m?hrClamp((ZH_HR_N[m[1]]||+m[1])*60+30):null;
}
// "下午四点前要回到船上" = 그 시각까지 배로. 시각 읽기는 AI 기항지 팀과 같은 규칙(js/18-team.js teamClock).
// 배·부두로 돌아간다는 말 + 前·之前·以前이 있을 때만
const ZH_BACK_CTX=/回到?船|回船上|上船|登船|回码头|回碼頭|回港口?|回到码头|回到碼頭|回到港口?|回邮轮|回郵輪/;
const ZH_BACK_BEFORE=/(?:点|點|时|時|:\d{2})(?:半|一刻|三刻|\d{1,2}分|[一二三四五]十(?:[一二三四五六七八九])?分)?\s*(?:前|之前|以前)/;
// 한국어·일본어 (2026-12-15: "오후 3시까지 터미널에 돌아가야 해요"를 못 읽어 17:16에 복귀)
// 시각 + 까지·전(에) / まで·前 이 배·터미널로 돌아간다는 말과 같은 문장에 가까이 있을 때만. "3시간 전"·"3시까지 여는 카페"는 아님
const KJ_TIME="(?:(?:오전|오후|아침|낮|저녁|밤|午前|午後|夕方|夜)\\s*(?:の\\s*)?)?(?:\\d{1,2}\\s*:\\s*\\d{2}|(?:\\d{1,2}|열두|열한|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열|[一二三四五六七八九十]{1,3})\\s*(?:시(?!간)|時(?!間))\\s*(?:반|半|\\d{1,2}\\s*[분分])?)";
const KJ_BY="\\s*(?:쯤|정도|頃|ごろ)?\\s*(?:까지|이전|전|まで|以前|前)";
const KJ_BACK="(?:돌아가|돌아와|돌아오|돌아갈|돌아올|복귀|귀선|귀항|승선|배에?\\s*(?:타|탑승)|배로|배에|크루즈로|터미널|부두|戻|帰|乗船|船に|船へ|ターミナル|港に|港へ)";
const KJ_AFTER=new RegExp("("+KJ_TIME+")"+KJ_BY+"((?:(?!까지|まで)[^.,!?。、！？\\n]){0,14}?"+KJ_BACK+"[^.,!?。、！？\\n]{0,10})");
const KJ_BEFORE=new RegExp(KJ_BACK+"[^.,!?。、！？\\n]{0,10}?("+KJ_TIME+")"+KJ_BY);
// "안 돌아가도 돼요"처럼 아니라는 말
const KJ_NOT=/(?:^|\s)안\s|지\s*않아도|なくても/;
function parseBackByKJ(raw){
  const t=String(raw||"").normalize("NFKC");
  const a=t.match(KJ_AFTER),m=a||t.match(KJ_BEFORE);
  return m&&!(a&&KJ_NOT.test(a[2]))?backClock(m[1]):null;
}
// 시각 글자 → 자정부터 분. 오전·오후 없이 8시 전이면 오후 (영어 "on board by 5"와 같은 규칙)
function backClock(t){
  const c=typeof teamClock==="function"?teamClock(t):null;
  if(!c)return null;
  const m=!c.ampm&&c.min<8*60?c.min+12*60:c.min;
  return m>=0&&m<24*60?m:null;
}
function parseBackBy(raw){
  const r=parseBackByWords(raw)??parseBackByKJ(raw);
  if(r!=null)return r;
  const t=String(raw||"");
  return ZH_BACK_CTX.test(t)&&ZH_BACK_BEFORE.test(t)?backClock(t):null;
}
// 30분보다 짧거나 12시간보다 길면 코스 길이로 보지 않음
function hrClamp(m){return m>=30&&m<=720?Math.round(m):null}
