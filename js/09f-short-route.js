/* 카테고리에 맞는 곳만 고르고, 이동이 가장 짧은 순서로 늘어놓기
   담당: ③ AI·동선 (2026-12-15 사용자 요청: "동선 낭비가 심함" → "카테고리를 보고 장소를 설정하고 거기에 맞게 최소 동선을 짜줘")
   1) 장소 고르기: 손님이 관심사(사진·맛집·카페·체험 등)를 골랐으면 그 태그가 하나라도 맞는 곳만 넣음
      - 그래도 넣는 곳: 이름을 말한 곳(want·wantBoost), 먹고 싶은 것을 말했거나 AI가 고른 가게(crowdAsked), 쇼핑(뷰티를 고른 경우)
      - 맞는 곳만으로 3곳(ROUTE_MIN)이 안 되면 엔진이 원래대로 다른 곳으로 채움 (09-engine.js의 빈자리 채우기)
      - 관심사를 안 골랐으면 예전 그대로
   2) 순서: 고른 장소를 이동 시간(터미널 출발 → … → 터미널 복귀)의 합이 가장 짧은 순서로 바꿈
      - 쇼핑은 맨 끝 그대로, 손님이 순서를 말했으면("먹고 나서 카페") 그대로 둠
      - 영업시간·문 열기를 너무 오래 기다림·더운 날 한낮 야외(simulate의 late)에 걸리거나, 원래보다 늦게 돌아오면 그 순서는 안 씀
      - 승객이 많은 날은 첫 장소의 구역(동·서)을 그대로 둠 (손님 절반은 서쪽부터, js/09d-crowd.js)
   3) 그래도 돌아올 시각까지 1시간 넘게 남으면 다른 장소로 채움 (아래 srFill, 2026-12-21)
   직접 고친 경로(state.route)는 건드리지 않음 */
let srCatOn=false;
function srMatch(p){
  const ints=state.a.interests||[];
  if(!ints.length||p.shop)return true;
  if(state.a.want?.includes(p.id)||p.wantBoost>0)return true;
  if(typeof crowdAsked==="function"&&crowdAsked(p))return true;
  return (p.tags||[]).some(g=>ints.includes(g));
}
{
  const srBaseScore=score;
  // 0점은 후보(점수 > 0)에서 빠지지만, 3곳이 안 될 때 빈자리 채우기(점수 -1만 뺌)에는 들어감
  score=function(p){
    const s=srBaseScore(p);
    return srCatOn&&s>0&&!srMatch(p)?0:s;
  };
}
// 이동 시간 합 (터미널 → 장소들 → 터미널)
function srMove(sim){return sim.stops.reduce((n,x)=>n+x.lg.min,0)+sim.back}
function srShortest(r){
  const ch=r.chosen;
  if(ch.length<2)return r;
  if(typeof orderSegs==="function"&&orderSegs().length)return r; // 손님이 순서를 말함
  const head=ch.filter(p=>!p.shop),shops=ch.filter(p=>p.shop);
  const firstZone=typeof crowdOn==="function"&&crowdOn()?head[0]?.zone:null;
  const cur=simulate(ch,r.start);
  let best={ids:ch,m:srMove(cur),end:cur.end,late:cur.late};
  const used=new Array(head.length).fill(false),path=[];
  const go=(prev,part)=>{
    if(part>=best.m&&!best.late)return; // 이미 더 긴 순서
    if(path.length===head.length){
      const trial=path.concat(shops),s=simulate(trial,r.start);
      if(s.late||s.end>cur.end)return;
      const m=srMove(s);
      if(best.late||m<best.m||(m===best.m&&s.end<best.end))best={ids:trial,m,end:s.end,late:false};
      return;
    }
    for(let i=0;i<head.length;i++){
      if(used[i])continue;
      const p=head[i];
      if(!path.length&&firstZone&&p.zone!==firstZone)continue;
      used[i]=true;path.push(p);
      go(p.id,part+leg(prev,p.id).min);
      path.pop();used[i]=false;
    }
  };
  go("T",0);
  if(best.ids===ch)return r;
  return {...r,chosen:best.ids,sim:simulate(best.ids,r.start),ord:[...new Set(best.ids.map(p=>p.zone))]};
}
{
  const srBasePlan=planWith;
  planWith=function(places){
    if(state.route)return srBasePlan(places);
    srCatOn=true;
    let r;
    try{r=srBasePlan(places)}finally{srCatOn=false}
    // 맞는 곳만으로는 저녁에 여는 가게 앞에서 오래 기다리게 되면(late) 예전처럼 다른 곳으로 빈 시간을 채운 코스를 씀
    if(!r.custom&&!r.none&&r.sim.late){const q=srBasePlan(places);if(!q.none&&!q.sim.late)r=q}
    return r.custom||r.none?r:srFill(srShortest(r),places);
  };
}
/* 남는 시간 채우기 (2026-12-21 사용자 제보: "8시간 논다고 했는데 장소가 3개만 나와, 14시쯤 끝남 → 최대한 알차게")
   관심사에 맞는 곳만 넣다 보니 식사·카페 한 곳씩 넣고 나면, 돌아올 시각까지 몇 시간이 남아도 코스가 멈췄음
   → 짧은 순서로 늘어놓은 뒤에도 돌아올 시각(손님이 고른 시간·출항 2시간 전·돌아올 시각 중 이른 쪽)까지 SR_FILL_GAP분 넘게 남으면
     다른 장소를 가장 빨리 돌아오는 자리에 하나씩 끼워 넣음 (최대 ROUTE_MAX곳, 손님이 말한 곳 수가 있으면 그만큼)
   - 넣는 순서: 관심사에 맞는 곳(동전에서 진 곳 등) 먼저, 그다음 다른 곳. 같은 순위 안에서는 손님(기기·날짜)마다 다른 순서 (한 곳에 몰리지 않게)
   - 그대로 지키는 것: 점수 -1(휴무·날씨·계단·알레르기·"가기 싫어"), 비 오는 날 야외, 날씨별 야외 수, 식사 한 곳·카페 한 곳,
     쇼핑은 뷰티를 골랐을 때만(맨 끝)·쇼핑 장소 수(js/09-engine.js shopRoom), 영업시간·문 열기를 너무 오래 기다림(late), 손님이 말한 순서 */
const SR_FILL_GAP=60;
function srFill(r,places){
  const routeMax=Math.min(ROUTE_MAX,(typeof stopMaxNow==="function"&&stopMaxNow())||ROUTE_MAX);
  const backBy=typeof backByNow==="function"?backByNow():null,h=state.a.hours;
  const courseEnd=Math.min(h?Math.min(r.allAboard,r.start+h):r.allAboard,backBy&&backBy>r.start?backBy:Infinity);
  if(r.chosen.length>=routeMax||courseEnd-r.sim.end<=SR_FILL_GAP)return r;
  const W=state.a.weather,OUTMAX={rain:1,cold:2,hot:3}[W]??99,isOut=p=>(ENV[p.id]||"out")==="out";
  const ints=state.a.interests||[],beauty=ints.includes("beauty");
  const am=state.aiMood,cafeMax=am&&am.text&&am.text===(state.aiText||"").trim()?am.cafe??1:1;
  const isCafe=p=>(p.tags||[]).includes("cafe"),named=p=>!!state.a.want?.includes(p.id)||(p.wantBoost||0)>0;
  // 삼진어묵은 식사 장소가 있으면 맨 뒤 (09-engine.js snackLow와 같은 규칙)
  const rank=p=>((p.tags||[]).some(g=>ints.includes(g))?0:1)+crowdRnd("fill|"+p.id)*.9+(p.id==="samjin"&&snackLow(r.chosen.concat(p),cafeMax)?2:0);
  const cands=places.filter(p=>!r.chosen.includes(p)&&COORD[p.id]&&score(p)!==-1&&!(p.shop&&!beauty)&&!(W==="rain"&&isOut(p))&&(p.zone!=="O"||beauty))
    .sort((a,b)=>rank(a)-rank(b));
  let ch=r.chosen.slice(),sim=r.sim;
  const fits=p=>{
    if(p.meal&&ch.some(q=>q.meal))return false;
    if(isCafe(p)&&!named(p)&&ch.filter(q=>isCafe(q)&&!named(q)).length>=cafeMax-ch.filter(q=>isCafe(q)&&named(q)).length)return false;
    if(isOut(p)&&ch.filter(isOut).length>=OUTMAX)return false;
    return shopRoom(ch,p); // 쇼핑 장소 수 (js/09-engine.js)
  };
  for(const p of cands){
    if(ch.length>=routeMax||courseEnd-sim.end<=SR_FILL_GAP)break;
    if(!fits(p))continue;
    const shopAt=p.shop?ch.length:ch.findIndex(q=>q.shop),max=shopAt<0?ch.length:shopAt;
    let best=null;
    for(let i=p.shop?ch.length:0;i<=max;i++){
      let trial=[...ch.slice(0,i),p,...ch.slice(i)];
      if(typeof orderFix==="function")trial=orderFix(trial);
      const s=simulate(trial,r.start);
      if(!s.late&&s.end<=courseEnd&&(!best||s.end<best.s.end))best={trial,s};
    }
    if(best){ch=best.trial;sim=best.s}
  }
  return ch===r.chosen?r:{...r,chosen:ch,sim,ord:[...new Set(ch.map(p=>p.zone))]};
}
