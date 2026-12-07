/* ---------- 폐업한 맛집 빼기 ----------
   담당: 황민수 (2026-12-07 사용자 요청)
   - 금영돼지국밥: 구글 지도에 "폐업함" 표시 + 2026-12-07 사용자가 폐업 확인
     (research/구글-별점-맛집40-2026-12-07.md, research/구글-맛집40-종합-2026-12-07.md)
   - 맛집 목록(FOOD)에서 빼면 추천 코스·맛집 탭·맞춤 탭·AI 맛집 고르기에서 모두 빠짐
     (js/11d·11f·11g·16b·16c에 남은 이름은 FOOD에 가게가 없으면 그냥 건너뜀)
   - 이 기기에 저장된 '내가 추가한 곳'(state.customPlaces)·직접 고친 경로(state.route)에서도 뺌
   - 맛집 탭 출처 문구 "부산어디? 36곳" → 35곳 (4개 언어)
   - 원래 파일은 고치지 않음. 되돌리려면 index.html에서 이 파일 줄만 지우면 됨
   - 다시 문을 열면 FOOD_CLOSED에서 이름만 지우면 됨

   붙이는 법
   - index.html 에서 11h-food-hours-fix.js 바로 아래에 <script src="js/11i-food-closed.js"></script> */

const FOOD_CLOSED=["금영돼지국밥"];

(function(){
  if(typeof FOOD==="undefined")return;
  const gone=FOOD.filter(f=>FOOD_CLOSED.includes(f.n));
  if(!gone.length)return;
  // 이 기기에 저장된 장소·경로에서도 뺌 (id는 빼기 전에 구해 둠)
  const ids=typeof foodPid==="function"?gone.filter(f=>f.ll).map(foodPid):[];
  FOOD=FOOD.filter(f=>!FOOD_CLOSED.includes(f.n));
  if(typeof state!=="undefined"&&ids.length){
    let changed=false;
    if(Array.isArray(state.customPlaces)){const n=state.customPlaces.length;state.customPlaces=state.customPlaces.filter(p=>!ids.includes(p.id));changed=n!==state.customPlaces.length}
    if(Array.isArray(state.route))state.route=state.route.filter(id=>!ids.includes(id));
    if(changed&&typeof saveCustom==="function")saveCustom();
  }
  // 출처 문구의 개수 (부산어디? 목록에서 남은 곳 36 → 35)
  if(typeof FT==="undefined")return;
  const n=gone.length,REP={ko:[/36곳/,`${36-n}곳`],en:[/the 36 places/,`the ${36-n} places`],ja:[/36店/,`${36-n}店`],zh:[/36家/,`${36-n}家`]};
  for(const L in REP)if(FT[L]&&typeof FT[L].src==="string")FT[L].src=FT[L].src.replace(REP[L][0],REP[L][1]);
})();
