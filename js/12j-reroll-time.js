/* "다른 곳" 버튼을 시간에 맞게: 여행 중에는 앞으로 갈 곳만 바꿈
   담당: ② 화면 (2026-12-14 사용자 요청 "11시에 누를 때와 15시에 누를 때 장소 차이가 있었으면.
   시간이 지나면 이전 코스는 제외되고 앞으로 가야 하는 코스만 다른 곳 버튼을 눌렀을 때 수정")
   - 원래 파일(js/12g-reroll.js)은 그대로 두고 그 함수들을 감쌈
   - 지나간 곳 = 일정표의 도착 시각이 지금(nowMinOfCruiseDay, 크루즈 날 0시부터 분) 이전인 곳. 지금 머무는 곳도 포함 → 바꾸지 않음
     · 크루즈 날이 아니거나 아직 출발 전이면 지나간 곳이 없음 → 지금처럼 전부 바뀜
   - 출발 시각 고정: 크루즈 당일엔 엔진이 "지금 터미널에서 출발"로 다시 계산해서(js/09b-now-start.js)
     지나간 곳도 앞으로 갈 곳처럼 나옴. 그래서 "다른 곳"을 누를 때 처음 출발 시각을 기억(state.rerollPin)해 고정함
     (AI 기항지 팀의 state.teamPin과 같은 방식. 팀이 고정한 시각이 있으면 그쪽이 먼저)
   - 여행 중에 바꿀 곳을 다 돌면 처음 코스로 돌아가지 않음(지나간 곳까지 바뀌므로).
     대신 지금 코스를 그대로 두고 "이미 나온 곳" 기억(rerollSeen)만 비워 다시 돎
   - 앞으로 갈 곳이 하나도 없으면(마지막 장소에 있음) 버튼이 흐려짐 */

let rrtPast=new Set(); // 지금 바꾸면 안 되는 지나간 곳 (rerollPlan을 도는 동안만 채움)

// 지나간 곳 (도착 시각 ≤ 지금). 크루즈 날 여행 시간이 아니면 빈 목록
function rrtPastOf(r){
  const out=new Set();
  if(!r||!r.sim||!r.c||typeof nowMinOfCruiseDay!=="function")return out;
  const now=nowMinOfCruiseDay();
  if(now==null||now<=r.start||now>=r.c.dep)return out;
  for(const st of r.sim.stops)if(st.at<=now)out.add(st.p.id);
  return out;
}

// 고정한 출발 시각을 쓸 수 있는지 (같은 배·같은 날, "다른 곳"으로 고친 경로가 있을 때)
function rrtPinOk(){
  const p=state.rerollPin;
  return !!(p&&state.route&&!state.teamPin&&p.ship===state.ship&&p.cdate===state.cdate);
}
{
  const nsBase=nowStart;
  nowStart=function(c,start){
    if(rrtPinOk())return {start:state.rerollPin.start,now:state.rerollPin.now};
    return nsBase(c,start);
  };
}

// 지나간 곳은 잠금
{
  const lockedBase=rerollLocked;
  rerollLocked=function(p){return lockedBase(p)||rrtPast.has(p.id)};
}
{
  const planBase=rerollPlan;
  rerollPlan=function(r){
    const keep=rrtPast;rrtPast=rrtPastOf(r);
    try{return planBase(r)}finally{rrtPast=keep}
  };
}

// 여행 중(지나간 곳이 있음)에는 기억을 비워서라도 바꿀 수 있는지 봄. 처음 코스로 돌아가는 길은 쓰지 않음
{
  const hasBase=rerollHas;
  rerollHas=function(r){
    if(!rrtPastOf(r).size)return hasBase(r);
    rerollSync(r);
    if(rerollPlan(r))return true;
    const keep=rerollSeen;rerollSeen=new Set((r.chosen||[]).map(p=>p.id));
    try{return !!rerollPlan(r)}finally{rerollSeen=keep}
  };
}
{
  const runBase=rerollRun;
  rerollRun=function(){
    const r=lastR;
    if(rrtPastOf(r).size){
      rerollSync(r);
      // 다 돌았으면 지금 코스만 남기고 기억을 비움 → 다시 돎
      if(!rerollPlan(r))rerollSeen=new Set((r.chosen||[]).map(p=>p.id));
      if(!rerollPlan(r))return false;
    }
    // 처음 누를 때 출발 시각을 고정 (바꾼 뒤에도 지나간 곳이 지나간 시간에 남게)
    const hadPin=rrtPinOk();
    const pin=hadPin?state.rerollPin:(r&&r.start!=null?{ship:state.ship,cdate:state.cdate,start:r.start,now:!!r.fromNow}:null);
    const ok=runBase();
    if(ok&&state.route&&!state.teamPin)state.rerollPin=pin;
    return ok;
  };
}
// 처음 추천 코스로 돌아가거나 새로 짜면 고정을 풂
{
  const rr=renderResult;
  renderResult=function(s,a){
    if(!state.route)state.rerollPin=null;
    return rr(s,a);
  };
}
