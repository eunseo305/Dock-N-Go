/* ---------- 맛집 라스트오더 반영 ----------
   담당: 황민수 (2026-12-07 사용자 요청: 라스트오더도 일정에 반영)
   - 맛집 영업시간 글 괄호 안의 "라스트오더 HH:MM"을 읽음
     예) "08:00~18:00 (라스트오더 17:30)", "17:00~다음 날 01:00 (라스트오더 00:00)"
   - 시각이 여러 개면 마지막 것 (예: 화목정 "라스트오더 14:50, 19:50" → 19:50)
   - "점심 라스트오더"만 있는 곳(또시아)은 읽지 않음: 바로 뒤가 브레이크타임이라
     js/11c-food-break.js가 이미 브레이크 끝날 때까지 기다리게 함
   - 라스트오더가 여는 시각보다 이르면 자정을 넘긴 것 → 24시간(1440분)을 더함 (사카나 00:00 → 24:00)
   - 도착 시각(문 열기·브레이크 기다린 뒤)이 라스트오더보다 늦으면 그 순서는 쓰지 않음
     = 문 닫는 시각을 넘길 때와 같은 방식(late). planWith가 다른 순서를 찾거나 그 가게를 뺌
   - 원래 파일(js/09-engine.js)은 고치지 않고 simulate를 감쌈. 되돌리려면 index.html에서 이 파일 줄만 지우면 됨

   붙이는 법
   - index.html 에서 11j-food-hours-update.js 바로 아래에 <script src="js/11k-food-last-order.js"></script> */

// 영업시간 글 → 라스트오더(자정부터 분) 또는 null
function foodLastOrder(h){
  const s=String(h||"");
  const times=[];
  // "라스트오더"·"마지막 주문" 뒤에 오는 시각들 (앞에 "점심"이 붙은 것은 뺌)
  const re=/(점심\s*)?(?:라스트\s*오더|마지막\s*주문)\s*((?:\d{1,2}:\d{2}\s*(?:,|·|、)?\s*)+)/g;
  let m;
  while((m=re.exec(s))){
    if(m[1])continue;
    for(const t of m[2].matchAll(/(\d{1,2}):(\d{2})/g))times.push(+t[1]*60+ +t[2]);
  }
  if(!times.length)return null;
  let lo=times[times.length-1];
  const open=typeof foodHours==="function"?foodHours(s.split("(")[0]).open:null;
  if(open!=null&&lo<=open)lo+=1440;
  return lo;
}

// 동선 장소 → 라스트오더 (장소에 영업시간 글이 없으면 맛집 목록에서 같은 가게를 찾음)
function foodPlaceLastOrder(p){
  if(!p||!p.food)return null;
  const f=typeof foodById==="function"?foodById(p.id):null;
  return foodLastOrder(f?.h||p.h||"");
}

if(typeof simulate==="function"){
  const simulateBase=simulate;
  simulate=function(route,start,okWait){
    const r=simulateBase(route,start,okWait);
    if(!r.late)for(const s of r.stops){
      const lo=foodPlaceLastOrder(s.p);
      if(lo!=null&&s.at>lo){r.late=true;break}
    }
    return r;
  };
}
