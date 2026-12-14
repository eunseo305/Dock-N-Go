/* 맛집 휴무일 읽기
   js/11-food.js 맛집 목록의 휴무 칸(예: "월요일", "월~목요일", "둘째·넷째 일요일", "연중무휴")을 읽어서
   고른 크루즈 날짜(날짜를 안 골랐으면 오늘)에 그 가게가 쉬는지 알려 줌.
   - "연중무휴"·빈칸·알 수 없는 글 → 쉬지 않는 것으로 침
   - 괄호 안 글은 읽지 않음. 예: "월요일 (공휴일이면 영업)" → 월요일 휴무 (공휴일 달력이 없어 안전한 쪽으로)
   - "둘째·넷째 일요일" → 그 달의 2번째·4번째 일요일만 휴무 (1~7일 = 첫째, 8~14일 = 둘째 …) */
const FOOD_DOW={"일":0,"월":1,"화":2,"수":3,"목":4,"금":5,"토":6};
const FOOD_NTH={"첫째":1,"둘째":2,"셋째":3,"넷째":4,"다섯째":5};

// 휴무 글 → {days:[쉬는 요일(0=일…6=토)], weeks:[몇째 주만 쉬는지, 비어 있으면 매주]} 또는 null(휴무 없음)
function foodOffRule(off){
  const s=(off||"").split("(")[0].trim();
  if(!s||s.includes("연중무휴"))return null;
  let days=[];
  const range=/([일월화수목금토])\s*~\s*([일월화수목금토])요일/.exec(s);
  if(range){
    // "월~목요일" → 월·화·수·목
    const b=FOOD_DOW[range[2]];
    for(let d=FOOD_DOW[range[1]];;d=(d+1)%7){days.push(d);if(d===b)break}
  }else{
    days=(s.match(/[일월화수목금토]요일/g)||[]).map(w=>FOOD_DOW[w[0]]);
  }
  if(!days.length)return null;
  const weeks=Object.entries(FOOD_NTH).filter(([k])=>s.includes(k)).map(([,v])=>v);
  return {days,weeks};
}

// 고른 크루즈 날짜 (js/09-engine.js의 cruiseDow와 같은 기준)
function foodCruiseDate(){
  const d=state.cdate?new Date(state.cdate+"T00:00"):new Date();
  return isNaN(d)?new Date():d;
}

// 이 휴무 글의 가게가 그날(date, 안 주면 크루즈 날짜) 쉬는지
function foodOffOn(off,date){
  const r=foodOffRule(off);if(!r)return false;
  const d=date||foodCruiseDate();
  if(!r.days.includes(d.getDay()))return false;
  return !r.weeks.length||r.weeks.includes(Math.ceil(d.getDate()/7));
}
