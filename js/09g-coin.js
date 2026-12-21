/* 동전 던지기 추천: 랜드마크 말고는 가게마다 반반 확률로 후보에 넣음
   담당: ③ AI·동선 (2026-12-16 사용자 요청: "예비(말해야 나오는 가게)에서 다 빼고 진짜 랜덤으로, 모든 가게는 50%,
   랜드마크 삼진어묵·해녀촌·태종대 짚라인·올리브영은 60~70%", 모모스커피도 랜드마크로)
   - 코스를 짤 때(planWith) 가게마다 동전을 던짐: 보통 가게 COIN_P(50%), 랜드마크 COIN_LANDMARK(65%). 이긴 곳만 후보
     · 후보 안에서는 무작위 순서. 단 랜드마크가 먼저, 그다음 손님이 고른 관심사와 맞는 곳 (관심사는 순서에만 씀)
     · 동전에서 이긴 곳만으로 3곳(ROUTE_MIN)이 안 되면 엔진이 원래대로 다른 곳으로 채움 (09-engine.js 빈자리 채우기)
   - 동전은 손님(기기)·크루즈 날짜마다 정해짐(crowdRnd, js/09d-crowd.js) → 화면을 다시 그려도, 다시 열어도 같은 코스
   - 맛집 목록(js/11-food.js) 가게도 모두 늘 후보 (예전: 음식·카페를 고르거나 말했을 때 3~5곳만)
   - 다이소·올리브영은 관심사를 하나도 안 골랐으면 동전에 참여. 관심사를 골랐는데 뷰티가 없으면 다른 장소처럼
     3곳이 안 될 때 빈자리 채우기로만 들어감 (2026-12-20 사용자 요청: 문화·예술만 골라도 올리브영이 나와 몰렸음). 롯데몰은 영도 밖(80분)이라 예전처럼 뷰티를 골랐을 때만
   - 그대로 지키는 것: 손님이 이름·먹고 싶은 것을 말한 곳은 동전 없이 먼저, 휴무·날씨·계단·알레르기·"가기 싫어"(점수 -1),
     영업시간·배 시간, 식사 한 곳·카페 한 곳
   - "고르게 추천"(js/09e-even.js) 보정값과 삼진어묵 낮추기(09-engine.js snackLow)는 동전 코스에서는 쓰지 않음
   - "다른 곳" 버튼·카드 바꾸기 후보는 동전과 상관없이 전체에서 고름 (동전은 planWith 안에서만)
   끄려면 COIN_ON=false (테스트에서 예전 규칙을 볼 때도 씀) */
let COIN_ON=true;const COIN_P=.5;
// 짚라인은 비·추위·노약자·아이 동반·짧은 일정에서 빠지는 일이 많아서, 65%로 던지면 코스의 50%에만 나옴 → 82%로 던져 60~70%에 맞춤
// 모모스커피: 2026-12-16 사용자 요청으로 랜드마크에 더함 (카페는 한 코스에 한 곳이라 그만큼 다른 카페가 줄어듦)
// 삼진어묵: 2026-12-21 사용자 요청 "삼진어묵 비율 더 낮춰" → .65(코스의 65%) → .35(약 40%, 보통 가게 50%보다 적게)
const COIN_LANDMARK={samjin:.35,haenyeo:.65,zipline:.82,oliveyoung:.65,momos:.65};
let coinPlan=false; // planWith 안에서만 true
const coinWin=id=>crowdRnd("coin|"+id)<(COIN_LANDMARK[id]??COIN_P);
// 손님이 콕 집어 말한 곳 (동전 없이 넣음)
// 소품샵·기념품이 필요 없다고 말했는지 ("기념품은 필요 없어요" → 바다상점·미피카페를 동전으로도 넣지 않음)
function coinSouvNo(){
  const m=state.aiMood,t=m&&m.text&&m.text===(state.aiText||"").trim()?String(m.text).toLowerCase():"";
  return !!t&&SOUV_RE.test(t)&&!souvAsk(t);
}
// 맛집 목록 가게 중 코스 장소와 같은 곳(30m 안: 모모스·피아크·해녀촌)은 코스 장소 쪽만 씀 (한 코스에 두 번 들어가지 않게)
//   코스 장소가 음식·카페일 때만 (조내기 고구마 역사공원 3m 옆 카페 선생조고매는 다른 가게)
const coinSameAsPlace=f=>PLACES.some(p=>{const k=MY_CAT[p.id];return (k==="food"||k==="cafe")&&COORD[p.id]&&distM(COORD[p.id],f.ll)<30});
const coinAsked=p=>!!state.a.want?.includes(p.id)||(p.wantBoost||0)>0||(typeof crowdAsked==="function"&&crowdAsked(p))
  ||(typeof picksNow==="function"&&picksNow().includes(p.moodKey||p.id));
{
  const coinBaseScore=score;
  score=function(p){
    if(!COIN_ON||!coinPlan)return coinBaseScore(p);
    let s=coinBaseScore(p);
    const ints=state.a.interests||[];
    // 다이소·올리브영: 뷰티를 안 골라서 빠진 거면 뷰티를 고른 셈 치고 다시 봄 (다른 이유로 빠진 건 그대로)
    if(s===-1&&p.shop&&!p.out&&!ints.includes("beauty")){
      state.a.interests=ints.concat("beauty");
      try{s=coinBaseScore(p)}finally{state.a.interests=ints}
      if(s>0&&ints.length&&!coinAsked(p))return 0; // 관심사 밖 (js/09f-short-route.js와 같은 규칙: 0점은 빈자리 채우기에만)
    }
    if(s<=0)return s;
    if(coinSouvNo()&&(SOUV_PLACES.includes(p.id)||SOUV_SHOPS.includes(p.moodKey)))return -1;
    if(coinAsked(p))return 100+s;
    if(!coinWin(p.id))return 0;
    const land=p.id in COIN_LANDMARK,match=(p.tags||[]).some(g=>ints.includes(g));
    return (land?40:0)+(match?20:0)+1+crowdRnd("tie|"+p.id)*10;
  };
  // 동전 코스에서는 보정값·삼진어묵 낮추기를 쓰지 않음
  const coinBaseEven=evenScore;
  evenScore=function(p,s){return COIN_ON&&coinPlan?s:coinBaseEven(p,s)};
  const coinBaseSnack=snackLow;
  snackLow=function(chosen,cafeMax){return COIN_ON&&coinPlan?false:coinBaseSnack(chosen,cafeMax)};
  // 맛집 목록 가게를 모두 후보에 (쉬는 날·다녀온 곳·빼 달라는 곳·관심 없다고 한 종류는 뺌)
  const coinBaseFood=courseFoodCands;
  courseFoodCands=function(){
    const out=coinBaseFood();
    if(!COIN_ON||state.route)return out;
    const have=new Set(out.map(p=>p.id));
    for(const f of FOOD){
      if(!f.ll||!myFoodOk(f)||isVisited(f.n)||moodNegOf(f.n))continue;
      if(noIntNow().includes(myIsCafeFood(f)?"cafe":"food")||coinSameAsPlace(f))continue;
      if(coinSouvNo()&&SOUV_SHOPS.includes(f.n))continue;
      const id=foodPid(f);if(have.has(id))continue;
      out.push(courseFoodObj(f,0,null));have.add(id);
    }
    return out;
  };
  const coinBasePlan=planWith;
  planWith=function(places){
    if(!COIN_ON||state.route)return coinBasePlan(places);
    const keep=coinPlan;coinPlan=true;
    let r;
    try{r=coinBasePlan(places)}finally{coinPlan=keep}
    // 동전 결과로 저녁에 여는 가게 앞에서 1시간 넘게 기다리게 되면(late) 예전 방식 코스를 씀
    if(!r.custom&&!r.none&&r.sim.late){const q=coinBasePlan(places);if(!q.none&&!q.sim.late)return q}
    return r;
  };
}
