/* 추천 엔진: 장소 점수, 코스 고르기, 시간표 계산
   담당: ③ AI·동선 */

/* ---------- recommendation engine (rule-based stand-in for the AI model) ---------- */
// 장소별 실내(in)/지붕 있음(semi)/야외(out) 구분
const ENV={
 samjin:"in",momos:"in",peak:"in",heilleu:"in",cafeage:"in",museum:"in",arte:"in",daiso:"in",oliveyoung:"in",lotte:"in",bongnae:"in",badashop:"in",
 haenyeo:"semi",namhang:"semi",taejongdae:"semi",gamji:"semi",
 huinnyeoul:"out",isongdo:"out",jonaegi:"out",zipline:"out",dongsam:"out",kkangkkangi:"out",trail:"out",bridge:"out"};
// 날씨별로 아예 빼는 곳: 비 = 미끄럽거나 운영을 멈추는 곳, 추움·바람 = 바닷바람을 바로 맞는 곳
const WX_BLOCK={
 rain:["huinnyeoul","isongdo","jonaegi","zipline","dongsam","trail","bridge"],
 cold:["zipline","dongsam","isongdo","trail","bridge"]};
// 몸이 힘든 일행에게 추천하지 않는 곳: 계단 많은 곳, 짚라인 (2026-12-15 사용자 요청)
const careNo=p=>!!p.stairs||p.id==="zipline";
// 더운 날 한낮(12~15시)에 오래 있으면 힘든 야외 장소
const HOT_NOON=["zipline","dongsam","jonaegi","isongdo","huinnyeoul"];
function cruiseDow(){const d=state.cdate?new Date(state.cdate+"T00:00"):new Date();return isNaN(d)?new Date().getDay():d.getDay()}
function score(p){
  const {comp,nat,interests,weather}=state.a;
  if((p.out||p.shop)&&!interests.includes("beauty"))return -1;
  if(p.shop)return 12;
  // 손님이 말했을 때만 넣는 곳(js/02-places.js askOnly, 바다상점): 말하지 않았으면 예비 장소·빈 시간 채우기로도 넣지 않음
  if(p.askOnly&&!state.a.want?.includes(p.id))return -1;
  // 날씨: 위험하거나 운영을 멈추는 곳은 아예 뺌
  // 단, 손님이 이름을 콕 집어 말한 곳(want)은 날씨와 상관없이 남김 (2026-12-22 제보 "짚라인 타고싶다고 했는데 추천을 안 해줌",
  // 사용자 결정 "날씨로 빼는 게 맞지만 콕 집어 가고 싶다고 하면 넣어 줘". 12월은 거의 매일 cold라 짚라인이 늘 빠졌음)
  if(WX_BLOCK[weather]?.includes(p.id)&&!state.a.want?.includes(p.id))return -1;
  // 고른 크루즈 날짜에 쉬는 곳은 뺌 (날짜를 안 골랐으면 오늘 기준)
  if(p.closed&&p.closed.includes(cruiseDow()))return -1;
  const m=p.tags.filter(g=>interests.includes(g)).length;
  let s=m?1+3*m:0.6;
  const care=careOn(),kids=hasKids(comp); // 노약자·아이 동반 (둘 다면 둘 다 적용)
  if(care&&careNo(p)&&!(p.id==="zipline"&&state.a.want?.includes(p.id)))return -1; // 노약자 동반: 계단 많은 곳·짚라인은 아예 뺌 (안내 팝업과 맞춤). 짚라인은 손님이 이름을 말했을 때만 남김
  // 아이 동반: 짚라인은 30kg부터라 어린아이는 못 탐 → 뺌. 아이가 모두 열 살 이상이거나(js/07-ai.js kidsBig) 손님이 이름을 말했으면 남김 (2026-12-15)
  if(kids&&p.id==="zipline"&&!state.a.want?.includes(p.id)&&!(typeof moodFlag==="function"&&moodFlag("bigKid")))return -1;
  if(p.stairs&&kids)s-=1;
  if(kids&&p.indoor)s+=2;
  if(kids&&(p.id==="dongsam"||p.id==="arte"))s+=1.5;
  if(comp==="couple"&&(p.tags.includes("cafe")||p.tags.includes("photo")))s+=1;
  if(comp==="friends"&&(p.tags.includes("food")||p.tags.includes("photo")||p.tags.includes("activity")))s+=1;
  if(nat==="ja"&&(p.id==="haenyeo"||p.id==="samjin"))s+=0.8;
  if((nat==="zh"||nat==="tw")&&(p.id==="namhang"||p.id==="lotte"))s+=0.8;
  if(nat==="us"&&p.tags.includes("culture"))s+=0.5;
  // 날씨: 맑으면 야외를 올리고, 비·더위·추위엔 실내·지붕 있는 곳을 올리고 야외는 내림
  const env=ENV[p.id]||"out";
  if(weather==="sun")s+={in:0,semi:0.5,out:1.5}[env];
  if(weather==="rain"){s+={in:3,semi:0.5,out:-3.5}[env];if(p.stairs)s-=2} // 비 오면 계단길이 미끄러움
  if(weather==="hot"){s+={in:1.5,semi:0.3,out:-1}[env];if(p.tags.includes("cafe"))s+=0.8}
  if(weather==="cold"){s+={in:1,semi:0.3,out:-1.5}[env];if(p.tags.includes("cafe"))s+=0.5}
  // places people actually stay longer than planned and rate highly get a small boost (learning from reviews)
  s+=((RATING[p.id]??4.3)-4.3)*0.8;
  // 손님이 콕 집어 말한 곳(예: "시장 가고 싶어")은 다른 곳보다 먼저 들어가게 크게 올림. 휴무·계단·날씨로 뺀 곳은 위에서 이미 빠짐
  if(state.a.want?.includes(p.id))s+=8;
  return s;
}
// 경로를 직접 고친 경우엔 사용자가 고른 교통수단(도보·택시·버스)을 씀. key = "출발id>도착id"
function userLeg(a,b){
  const lg=leg(a,b),key=a+">"+b,m=state.route&&state.legMode?.[key];
  return m&&lg[m]!=null?{...lg,key,mode:m,why:"user",min:lg[m]}:{...lg,key};
}
// 코스에 알아서 넣은 맛집이 문 열 때까지 기다려도 되는 시간(분)
const FOOD_WAIT_MAX=60;
function simulate(route,start,okWait){
  let tm=start,prev="T",late=false;const out=[];
  const hot=state.a.weather==="hot";
  for(const p of route){const lg=userLeg(prev,p.id);tm+=lg.min;
    // 아직 안 열었으면 열 때까지 기다림. 코스에 알아서 넣은 맛집(courseFood)은 1시간 넘게 기다려야 하면 이 순서는 못 씀
    // (2026-12-06 사용자 요청: 17시에 여는 일식집을 11시 14분에 가라고 나왔음. 이런 곳은 planWith가 코스 맨 끝으로 옮겨 봄)
    // okWait: 코스 끝으로 옮긴 곳은 기다려도 됨 (그 앞을 다른 장소로 채워 가니까)
    if(p.open&&tm<p.open){if(p.courseFood&&!state.route&&p.open-tm>FOOD_WAIT_MAX&&!okWait?.has(p))late=true;tm=p.open}
    // 경로를 직접 고친 경우엔 사용자가 바꾼 머무는 시간을 씀
    const dw=(state.route&&state.dwell?.[p.id])||p.dwell;
    // 맛집·관광지(bk) 브레이크타임에 걸리면 끝날 때까지 기다렸다 들어감 (js/11c-food-break.js)
    if(p.food||p.bk)tm=foodBreakWait(p,tm,dw);
    // 닫기 전에 다 보고 나올 수 없거나, 더운 날 한낮에 야외 체험이면 이 순서는 못 씀
    if(p.close&&tm+dw>p.close)late=true;
    if(hot&&HOT_NOON.includes(p.id)&&tm<900&&tm+dw>720)late=true;
    out.push({p,at:tm,lg,dw});tm+=dw;prev=p.id}
  const backLeg=userLeg(prev,"T");
  return {stops:out,end:tm+backLeg.min,leave:tm,back:backLeg.min,backLeg,late};
}
// 출항 몇 분 전까지 크루즈터미널에 돌아와 있어야 하는지
const RETURN_BEFORE=120;
// 입항 후 몇 분 뒤에 관광을 시작하는지 (하선·입국 수속 시간)
const DEPART_AFTER=60;
// 추천 코스의 장소 수: 최소 3곳, 최대 7곳 (2026-12-02 사용자 요청)
// 최소는 시간이 되는 만큼만 채움 (출항 2시간 전 복귀·영업시간 규칙이 먼저)
const ROUTE_MIN=3,ROUTE_MAX=7;
/* 쇼핑 장소 수 (2026-12-21 사용자 요청 "쇼핑은 선호도로 선택되면 롯데백화점만 넣거나 두 군데, 그 외에는 한 군데만, 다른 곳 누르면 다른 쇼핑 장소")
   쇼핑 장소 = 바다상점·올리브영·다이소·롯데백화점(js/16-custom.js MY_CAT beauty) + 미피카페(카페이면서 쇼핑, js/16c-custom-mood.js SOUV_SHOPS)
   - 쇼핑(뷰티)을 골랐으면: 롯데백화점 한 곳만, 아니면 다른 쇼핑 장소 두 곳까지
   - 안 골랐으면(관심사 없이 짠 코스, 남는 시간 채우기): 한 곳까지
   - 손님이 이름을 말한 곳(want·wantBoost 8)은 늘 넣음 (수에는 셈)
   엔진(planWith)·남는 시간 채우기(js/09f-short-route.js srFill)·다른 곳(js/12g-reroll.js rerollPlan)이 같이 씀. list에 p를 더해도 되면 true */
const isShopPlace=p=>!!p&&((typeof MY_CAT!=="undefined"&&MY_CAT[p.id]==="beauty")||(typeof SOUV_SHOPS!=="undefined"&&SOUV_SHOPS.includes(p.moodKey)));
function shopRoom(list,p){
  if(!isShopPlace(p)||(p.wantBoost||0)>=8||state.a.want?.includes(p.id))return true;
  const have=list.filter(q=>q!==p&&isShopPlace(q));
  if(!(state.a.interests||[]).includes("beauty"))return !have.length;
  if(p.id==="lotte"||have.some(q=>q.id==="lotte"))return !have.length;
  return have.length<2;
}
function plan(){
  // 추천 장소만으로 먼저 짜 보고, 한 곳도 못 넣으면 예비 장소까지 넣어 다른 코스를 짬
  // 예비 장소(alt)라도 손님이 콕 집어 말한 곳(state.a.want, 예: "조개구이" → 감지해변 조개구이촌)은 처음부터 넣음 (2026-12-03 사용자 요청)
  const want=(state.a&&state.a.want)||[];
  const main=planWith(PLACES.filter(p=>!p.alt||want.includes(p.id)));
  if(!main.none)return main;
  const alt=planWith(PLACES);
  return alt.none?main:{...alt,alt:true};
}
/* 삼진어묵은 식사가 아니라 간식이라 '식사는 한 곳까지'에 안 걸려서 코스의 60%에 나왔음
   → 코스에 음식점(meal)이 같이 들어가면 점수를 SNACK_LOW로 낮춰 다시 짬: 다른 장소가 먼저 들어가고, 그래도 시간이 남으면 들어감 (2026-12-14 사용자 요청)
   그대로 두는 경우: 음식점이 없을 때, 손님이 이름·어묵·분식 등을 말했을 때, 카페를 빼 달라고 했을 때(쉬어 갈 곳) */
const SNACK_LOW=.1;
function snackLow(chosen,cafeMax){
  if(typeof evenOff!=="undefined"&&evenOff)return false; // 3곳이 안 돼서 예전 방식으로 다시 짜는 중 (js/09e-even.js)
  const p=chosen.find(x=>x.id==="samjin");
  if(!p||!chosen.some(x=>x.meal)||cafeMax===0||state.a.want?.includes(p.id)||p.wantBoost>0)return false;
  if(typeof picksNow==="function"&&picksNow().includes(p.id))return false;
  return !(typeof moodNow==="function"&&moodNow().length&&moodHit(p.id,moodNow()).score>0);
}
function planWith(places){
  const c=CRUISES.find(x=>x.id===state.ship);
  // 입항 1시간 뒤가 원래 출발. 그보다 늦게 앱을 켰으면 지금 시각부터 (js/09b-now-start.js)
  // 손님이 내리는 시각을 말했으면("오후 2시에 내려요") 그 시각부터 (js/07b-ai-hours.js parseOffAt, 2026-12-15)
  const limit=c.dep-RETURN_BEFORE, allAboard=limit;
  const off=typeof offAtNow==="function"?offAtNow():null,offOk=off!=null&&off>c.arr+DEPART_AFTER&&off<limit;
  const ns=nowStart(c,offOk?off:c.arr+DEPART_AFTER),fromNow=ns.now;
  const start=ns.start,fromOff=offOk&&!fromNow&&start===off;
  // 손님이 "2~3시간 코스"처럼 길이를 말했으면 터미널 출발부터 복귀까지 그 안에 끝냄 (js/07b-ai-hours.js)
  // 직접 고친 경로(state.route)에는 적용하지 않고 출항 2시간 전만 지킴
  // "back by 4pm"처럼 돌아올 시각을 말했으면 그 시각 전에 터미널 복귀 (js/07b-ai-hours.js parseBackBy, 2026-12-08)
  const backBy=typeof backByNow==="function"?backByNow():null;
  // "Max 3 stops"처럼 들를 곳 수를 말했으면 그만큼만 (js/07b-ai-hours.js parseStopMax, 2026-12-08)
  const routeMax=Math.min(ROUTE_MAX,(typeof stopMaxNow==="function"&&stopMaxNow())||ROUTE_MAX);
  const wantMin=state.a.hours, courseEnd=Math.min(wantMin?Math.min(limit,start+wantMin):limit,backBy&&backBy>start?backBy:Infinity);
  // 사용자가 경로를 직접 고쳤으면 그 순서 그대로 시간표만 계산
  if(state.route){
    const chosen=state.route.map(findPlace).filter(Boolean);
    const sim=simulate(chosen,start);
    return {c,start,allAboard,sim,ord:[...new Set(chosen.map(p=>p.zone))],chosen,dur:c.dep-c.arr,free:limit-start,none:false,custom:true,over:sim.end>limit,fromNow,fromOff};
  }
  const W=state.a.weather,OUTMAX={rain:1,cold:2,hot:3}[W]??99;
  const isOut=p=>(ENV[p.id]||"out")==="out";
  // 비 오는 날 야외는 관심사와 아주 잘 맞는 곳(점수 3 이상) 한 곳까지만
  const scored=places.map(p=>({p,s:score(p)})).filter(x=>x.s>0&&!(W==="rain"&&isOut(x.p)&&x.s<3))
    .map(x=>typeof evenScore==="function"?{p:x.p,s:evenScore(x.p,x.s)}:x); // 관심사에 맞는 곳 먼저, 그 안에서 고르게 (js/09e-even.js)
  const beauty=state.a.interests.includes("beauty");
  let orders=[["E"],["W"],["E","W"],["W","E"]];
  if(beauty)orders=orders.concat([["E","O"],["W","O"],["E","W","O"]]);
  // 크루즈 승객이 많은 날: 손님 절반은 서쪽부터 돌게 (js/09d-crowd.js). tie = 점수가 같다고 볼 차이(소수점 계산 오차)
  const crowded=typeof crowdOn==="function"&&crowdOn(),tie=crowded?1e-9:0;
  if(crowded)orders=crowdOrders(orders);
  // 카페도 식사처럼 한 코스에 한 곳까지 (2026-12-08 사용자 제보: 카페를 두 번 추천함)
  // 손님이 "카페 두 곳", "카페투어"라고 했으면 그만큼, "카페는 싫어요"면 0곳 (js/07-ai.js cafeCount. AI 버튼을 누른 그 글이 질문 칸에 그대로 있을 때만)
  // 손님이 이름을 말한 카페(want·wantBoost)는 여러 곳이어도 넣고, 남은 수만큼만 다른 카페를 더함
  const am=state.aiMood,cafeMax=am&&am.text&&am.text===(state.aiText||"").trim()?am.cafe??1:1;
  const isCafe=p=>(p.tags||[]).includes("cafe"),named=p=>!!state.a.want?.includes(p.id)||(p.wantBoost||0)>0;
  let best=null;
  const jobs=orders.map(ord=>({ord,low:false}));
  for(const job of jobs){
    const {ord,low}=job;
    const pool=scored.filter(x=>ord.includes(x.p.zone)).map(x=>low&&x.p.id==="samjin"?{p:x.p,s:Math.min(x.s,SNACK_LOW)}:x).sort((a,b)=>b.s-a.s);
    let chosen=[],meal=false;
    const cafeFree=cafeMax-pool.filter(x=>isCafe(x.p)&&named(x.p)).length;
    const tail=new Set(); // 코스 끝으로 옮긴 곳 (저녁에 여는 맛집 등). 다음 장소를 넣을 때도 끝에 둠
    const sortT=arr=>arr.sort((a,b)=>(!!a.shop-!!b.shop)||(tail.has(a)-tail.has(b))||ord.indexOf(a.zone)-ord.indexOf(b.zone)||a.seq-b.seq);
    const tryAdd=p=>{
      if(chosen.length>=routeMax)return;
      if(!shopRoom(chosen,p))return;
      if(p.meal&&meal)return;
      if(isCafe(p)&&!named(p)&&chosen.filter(q=>isCafe(q)&&!named(q)).length>=cafeFree)return;
      if(isOut(p)&&chosen.filter(isOut).length>=OUTMAX)return;
      // 쇼핑(shop)은 짐이 무거워지니 코스 맨 끝에, 나머지는 구역 순서·seq 순서대로
      let trial=sortT(chosen.concat(p));
      // "파스타 먹고 카페" 처럼 순서를 말했으면 그 순서로 (js/09c-order-words.js)
      if(typeof orderFix==="function")trial=orderFix(trial);
      let sm=simulate(trial,start,tail);
      // 저녁에 여는 맛집처럼 순서대로 가면 너무 일찍 닿는 곳은 코스 끝(쇼핑 앞)으로 옮겨 봄
      if((sm.end>courseEnd||sm.late)&&p.open){
        // 끝에 둔 곳은 문 열 때까지 기다려도 넣어 둠. 다음 장소들이 그 앞의 빈 시간을 채움 (돌아올 시간 안에 끝날 때만)
        tail.add(p);
        let t2=sortT(chosen.concat(p));
        if(typeof orderFix==="function")t2=orderFix(t2);
        const s2=simulate(t2,start,tail);
        if(s2.end<=courseEnd&&!s2.late){trial=t2;sm=s2}else tail.delete(p);
      }
      if(sm.end<=courseEnd&&!sm.late){chosen=trial;if(p.meal)meal=true}
    };
    for(const x of pool)tryAdd(x.p);
    // 관심사에 맞는 곳만으로 ROUTE_MIN곳이 안 되면, 같은 구역의 다른 장소를 별점 높은 순으로 넣어 채움 (시간이 되는 만큼만)
    if(chosen.length<ROUTE_MIN){
      const rt=p=>(typeof RATING!=="undefined"&&RATING[p.id])||0;
      // 점수 -1은 아예 뺀 곳(알레르기·휴무·계단 등)이라 빈자리를 채울 때도 넣지 않음 (2026-12-08: 생선 알레르기인데 삼진어묵으로 채움)
      const extra=places.filter(p=>ord.includes(p.zone)&&!chosen.includes(p)&&score(p)!==-1&&!(W==="rain"&&isOut(p))).sort((a,b)=>rt(b)-rt(a));
      for(const p of extra){if(chosen.length>=ROUTE_MIN)break;tryAdd(p)}
    }
    if(!low&&snackLow(chosen,cafeMax)){jobs.splice(jobs.indexOf(job)+1,0,{ord,low:true});continue} // 같은 방향을 점수를 낮춰 바로 다시 짬
    if(!chosen.length)continue;
    const total=chosen.reduce((n,p)=>n+(pool.find(y=>y.p===p)?.s||0),0)-(ord.length-1)*1.2;
    // ROUTE_MIN곳 이상인 코스를 먼저 고르고, 그 안에서 점수가 높은 코스
    const ok=chosen.length>=ROUTE_MIN;
    if(!best||ok>best.ok||(ok===best.ok&&total>best.total+tie))best={ord,chosen,total,ok};
  }
  if(!best){best={ord:["E"],chosen:[],total:0,none:true}}
  const sim=simulate(best.chosen,start);
  return {c,start,allAboard,sim,ord:best.ord,chosen:best.chosen,dur:c.dep-c.arr,free:limit-start,none:!!best.none,fromNow,fromOff};
}
// 기본 장소 + 사용자가 추가한 장소에서 id로 찾기
function findPlace(id){return PLACES.find(p=>p.id===id)||state.customPlaces.find(p=>p.id===id)}
// 새 장소를 넣었을 때 터미널 복귀가 가장 빠른 자리에 끼워 넣음 (maxAt: 이 순번보다 뒤에는 넣지 않음, 예: 쇼핑 앞까지만)
function insertBest(ids,newId,start,maxAt=ids.length){
  let best=null;
  for(let i=0;i<=Math.min(ids.length,maxAt);i++){
    const trial=[...ids.slice(0,i),newId,...ids.slice(i)];
    const end=simulate(trial.map(findPlace),start).end;
    if(!best||end<best.end)best={trial,end};
  }
  return best.trial;
}
function seeded(str){let h=2166136261;for(const ch of str){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return((h>>>0)%10000)/10000}}
