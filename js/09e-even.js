/* 장소 고르게 추천: 관심사에 맞는 곳을 먼저 넣고, 같은 순위 안에서만 자주 나오는 곳은 내리고 덜 나오는 곳은 올림
   담당: ③ AI·동선 (2026-12-14 사용자 요청: "모든 장소가 비슷한 확률로" → "관심사에 맞는 장소를 1순위로 하고 고르게")
   - 1순위(EVEN_FIRST를 더함): 고른 관심사와 태그가 하나라도 맞는 곳, 손님이 이름·음식을 말한 곳. 안 맞는 곳은 늘 그 뒤
   - 같은 순위 안: 장소마다 정해 둔 보정값(EVEN) + 손님(기기·날짜)마다 다른 값(±EVEN_JIT, 승객이 많은 날은 ±EVEN_JIT_BUSY). 같은 손님은 다시 짜도 같은 코스
   - 이렇게 짜서 ROUTE_MIN(3)곳이 안 되면 예전 방식으로 한 번 더 짜서 장소가 더 많은 쪽을 씀
   - 휴무·계단·날씨·영업시간·복귀 시각 규칙은 엔진(js/09-engine.js)이 먼저 거르고, 여기서는 남은 곳의 순서만 바꿈
   - 삼진어묵은 올리지 않음 (같은 날 "자주 나온다"고 낮춘 곳. 09-engine.js SNACK_LOW)
   - 못 먹는 것·싫은 것을 말한 손님에게는 끔 (혼잡 분산과 같은 이유, js/09d-crowd.js) */
const EVEN_FIRST=15,EVEN_JIT=1.5,EVEN_JIT_BUSY=3; // 많은 날은 더 크게 섞어야 손님들이 한 코스로 몰리지 않음 (js/09d-crowd.js)
// 보정값: 관심사·동행·날씨를 섞어 만든 코스에서 나오는 비율이 비슷해지게 맞춘 값 (-3~3). 장소를 더하거나 점수 규칙을 바꾸면 다시 맞출 것
// 2026-12-16: 예비 장소 5곳(감지·봉래·깡깡이·절영·영도대교)을 다른 장소와 똑같이 추천하면서 값을 더하고, 봉래시장과 자리를 나눠 갖는 남항시장을 1 → 2
const EVEN={samjin:0,haenyeo:-1,namhang:2,momos:3,peak:2.7,heilleu:2.7,cafeage:2,huinnyeoul:1.7,isongdo:1.7,museum:-3,arte:-3,jonaegi:3,zipline:3,taejongdae:-3,dongsam:3,
  gamji:.5,bongnae:1,kkangkkangi:-1.5,trail:1,bridge:0};
let evenOff=false;
function evenRnd(id){return crowdRnd("even"+id)}
function evenScore(p,s){
  if(s<=0||evenOff||negNow().length)return s;
  const asked=state.a.want?.includes(p.id)||p.wantBoost>0||crowdAsked(p);
  const first=asked||(p.tags||[]).some(g=>state.a.interests.includes(g));
  const adj=asked||p.shop?0:(EVEN[p.id]||0)+(evenRnd(p.id)*2-1)*(crowdOn()?EVEN_JIT_BUSY:EVEN_JIT);
  return Math.max(.2,s+adj)+(first?EVEN_FIRST:0);
}
{
  const evenBasePlan=planWith;
  planWith=function(places){
    const r=evenBasePlan(places);
    if(r.custom||r.chosen.length>=ROUTE_MIN)return r;
    evenOff=true;
    try{const q=evenBasePlan(places);return q.chosen.length>r.chosen.length?q:r}finally{evenOff=false}
  };
}
