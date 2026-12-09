/* 맛집 브레이크타임 반영
   js/11-food.js 맛집 목록의 브레이크타임 칸(예: "15:00~17:00", "평일 15:00~17:00", "화~금 14:00~16:00")을 읽어서
   동선 계산(js/09-engine.js simulate)에서 브레이크에 걸리면 끝날 때까지 기다렸다 들어가는 것으로 계산함.
   - 걸린다 = 도착해서 머무는 동안(도착~도착+머무는 시간)이 브레이크 시간과 겹침 → 브레이크가 끝나는 시각에 들어감
   - "평일" = 월~금, "화~금" = 화·수·목·금, 요일이 없으면 매일
   - 괄호 안 글은 읽지 않음. 예: "(카페는 이용 가능)"도 식당처럼 막음 (안전한 쪽)
   - 날짜는 휴무일과 같이 고른 크루즈 날짜, 없으면 오늘 (foodCruiseDate, js/11b-food-off.js) */
const FOOD_BK_DOW={"일":0,"월":1,"화":2,"수":3,"목":4,"금":5,"토":6};

// 브레이크타임 글 → {days:[해당 요일], start, end(자정부터 분)} 또는 null(브레이크 없음·못 읽음)
function foodBreakRule(bk){
  const s=(bk||"").split("(")[0].trim();
  const t=/(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})/.exec(s);
  if(!t)return null;
  const start=+t[1]*60+ +t[2],end=+t[3]*60+ +t[4];
  if(!(end>start))return null;
  let days=[0,1,2,3,4,5,6];
  const range=/([일월화수목금토])\s*~\s*([일월화수목금토])/.exec(s);
  if(s.includes("평일"))days=[1,2,3,4,5];
  else if(s.includes("주말"))days=[0,6];
  else if(range){
    days=[];const b=FOOD_BK_DOW[range[2]];
    for(let d=FOOD_BK_DOW[range[1]];;d=(d+1)%7){days.push(d);if(d===b)break}
  }else{
    const one=(s.match(/[일월화수목금토]요일/g)||[]).map(w=>FOOD_BK_DOW[w[0]]);
    if(one.length)days=one;
  }
  return {days,start,end};
}

// 동선 장소의 브레이크타임 글: 장소에 있으면 그것, 없으면 같은 가게를 맛집 목록에서 찾아 씀
// (예전에 저장된 '내가 추가한 곳'에는 브레이크 칸이 없어서)
let foodBkSrc=null,foodBkMap=null;
// 동선 장소 id → 맛집 목록의 그 가게 (없으면 null)
function foodById(id){
  if(typeof FOOD==="undefined")return null;
  if(foodBkSrc!==FOOD){foodBkSrc=FOOD;foodBkMap=new Map(FOOD.filter(f=>f.ll).map(f=>[foodPid(f),f]))}
  return foodBkMap.get(id)||null;
}
function foodBreakText(p){
  if(p.bk!=null)return p.bk;
  return foodById(p.id)?.bk||"";
}

// 지도 탭 코스 목록에 보일 시간 정보: "영업 10:00~19:00 · 브레이크 15:00~17:00"
// 맛집은 목록에 적힌 글 그대로, 관광지는 js/02-places.js의 open/close. 둘 다 없으면 빈 글
function placeHoursLine(p,L){
  const H=(FT[L]||FT.en).hr,f=p.food?foodById(p.id):null;
  // 맛집 글은 화면 언어로 바꿔 보여 줌 (js/11d-food-names.js). 계산은 위 함수들이 한국어 원문으로 함
  const tr=s=>typeof foodHrL==="function"?foodHrL(s,L):s;
  let h=tr(f?.h||"");const bk=tr(f?.bk||p.bk||"");
  if(!h&&p.open!=null&&p.close!=null)h=hm(p.open)+"~"+hm(p.close);
  return [h&&`${H.open} ${h}`,bk&&`${H.bk} ${bk}`].filter(Boolean).join(" · ");
}

// 도착 시각 tm에 dw분 머물 때, 브레이크에 걸리면 브레이크가 끝나는 시각을, 아니면 tm 그대로 돌려줌
function foodBreakWait(p,tm,dw,date){
  const b=foodBreakRule(foodBreakText(p));if(!b)return tm;
  if(!b.days.includes((date||foodCruiseDate()).getDay()))return tm;
  return tm<b.end&&tm+dw>b.start?b.end:tm;
}
