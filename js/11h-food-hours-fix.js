/* ---------- 맛집 영업시간 읽기 고침: "다음 날"·자정 넘기는 가게 ----------
   담당: 황민수 (2026-12-07 사용자 요청: 일식집이 영업 안 하는 시간에 일정에 들어감)
   문제
   - js/11-food.js의 foodHours()가 "17:00~다음 날 01:00"(사카나)처럼 "다음 날"이 끼어 있으면 시간을 아예 못 읽음 → {}
   - 영업시간이 없으면 엔진(js/09-engine.js simulate)이 "언제든 영업"으로 보고 낮 시간에도 일정을 넣음
   고침
   - "다음 날"·"익일"을 건너뛰고 읽음
   - 닫는 시각이 여는 시각보다 이르거나 같으면 자정을 넘기는 곳 → 닫는 시각에 24시간(1440분)을 더함
     (js/16c-custom-mood.js courseFoodObj도 같은 방식. 이미 더해져 오므로 거기서 또 더하지 않음)
   - 이 기기에 이미 저장된 '내가 추가한 곳'(state.customPlaces) 맛집 중 영업시간이 빠진 곳을 다시 채움
   - 원래 파일은 고치지 않음. 되돌리려면 index.html에서 이 파일 줄만 지우면 됨

   붙이는 법
   - index.html 에서 11g-food-google.js 바로 아래에 <script src="js/11h-food-hours-fix.js"></script> */

// js/11-food.js의 foodHours가 이미 "다음 날"·요일별 시간까지 읽으면(인자 2개: 영업시간 글, 날짜) 덮어쓰지 않음
// (2026-12-07: 은서 커밋 "맛집 영업시간과 일정 비교"와 같이 쓰려고. 덮어쓰면 요일별 영업시간을 못 읽게 됨)
if(foodHours.length<2)foodHours=function(h){
  const m=/(\d{1,2}):(\d{2})\s*~\s*(?:다음\s*날|익일)?\s*(\d{1,2}):(\d{2})/.exec(h||"");
  if(!m)return {};
  const open=+m[1]*60+ +m[2];let close=+m[3]*60+ +m[4];
  if(close<=open)close+=1440;
  return {open,close};
};

(function fixSavedFoodHours(){
  if(typeof state==="undefined"||!Array.isArray(state.customPlaces)||typeof FOOD==="undefined")return;
  let changed=false;
  for(const p of state.customPlaces){
    if(!p.food)continue;
    const f=FOOD.find(x=>x.ll&&foodPid(x)===p.id);if(!f)continue;
    const h=foodHours(f.h);
    if(h.open!=null&&(p.open!==h.open||p.close!==h.close)){p.open=h.open;p.close=h.close;changed=true}
  }
  if(changed&&typeof saveCustom==="function")saveCustom();
})();
