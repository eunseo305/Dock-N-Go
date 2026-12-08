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

function parseHours(raw){
  let t=String(raw||"").toLowerCase();
  t=t.replace(/\b(?:an?|one) hour or two\b/g,"1-2 hours");
  // "2 and a half hours", "two and a half hours" → "2.5 hours" (2026-12-08: 못 읽었음)
  t=t.replace(/\b(\d+|one|two|three|four|five|six) and a half (hours?|hrs?)\b/g,(m,n,u)=>`${HR_EN[n]??n}.5 ${u}`);
  for(const [w,n] of HR_WORDS)t=t.replace(new RegExp(w+HR_UNIT,"g"),n);
  // 중국어는 "반"이 단위 앞에 옴: "三个半小时" → "3.5小时" (2026-12-08: 못 읽었음)
  t=t.replace(/(\d+)\s*(?:个|個)?半(?=\s*(?:小时|小時|钟头|鐘頭))/g,"$1.5");
  t=t.replace(/\b(one|an|a|two|three|four|five|six)(?=\s+(?:or\s+\w+\s+)?hours?\b)/g,w=>HR_EN[w]);
  t=t.replace(/\b(one|two|three|four|five|six)(?=\s*(?:-|to|or)\s*\d)/g,w=>HR_EN[w]);
  const notBefore="(?!\\s*(?:전|이전|before|前))";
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
  if(/반나절|half[\s-]?day|半日|半天/.test(t))return 240;
  return null;
}
// 30분보다 짧거나 12시간보다 길면 코스 길이로 보지 않음
function hrClamp(m){return m>=30&&m<=720?Math.round(m):null}
