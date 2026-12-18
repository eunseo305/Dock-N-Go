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
    return r.custom||r.none?r:srShortest(r);
  };
}
