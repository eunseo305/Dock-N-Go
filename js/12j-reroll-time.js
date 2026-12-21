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

/* 스탬프 (2026-12-14 사용자 요청 "스탬프 찍은 곳은 지도에서도 스탬프에서도 빠지지 않게. 스탬프 찍힌 곳은 고정, 다음 코스부터 바꿔. 시간도 같이 고려")
   - 스탬프를 찍은 곳과 코스에서 그 앞에 있는 곳은 다녀온 곳 → "다른 곳"으로 바꾸지 않음
   - 스탬프를 찍는 순간 코스를 고정(state.route)하고, 출발 시각을 찍은 시각에 맞춤
     → 엔진이 "지금 출발"로 다시 짜면서 찍은 곳이 코스·지도에서 빠지는 일이 없고, 다음 장소 시간이 실제 시각 기준이 됨
   - "다른 곳"을 누를 때도 마지막으로 찍은 곳의 도착 시각 = 찍은 시각이 되도록 출발 시각을 다시 맞춤 */
let rrtPast=new Set(); // 지금 바꾸면 안 되는 지나간 곳 (rerollPlan을 도는 동안만 채움)

// 크루즈 날 0시부터 분 (ms 시각 → nowMinOfCruiseDay와 같은 단위)
function rrtMinOf(ms){
  const base=state.cdate?new Date(state.cdate+"T00:00"):new Date(new Date(ms).setHours(0,0,0,0));
  const m=Math.floor((ms-base)/6e4);
  return isNaN(m)?null:m;
}
// 코스에서 마지막으로 스탬프를 찍은 곳의 순서 (없으면 -1)
// 시연용 여권(js/20-stamp.js stampDemoData: ?stamp=full, STAMP_DEMO_DAY)은 코스 장소를 다 찍힌 것처럼 보여줄 뿐 다녀온 게 아님 → 보지 않음
// (2026-12-21 사용자 제보: 시연 날 20시 배를 15시에 고르니 코스 2곳이 다 '다녀온 곳'이 되어 다른 곳 버튼이 흐려짐)
function rrtStampIdx(r){
  if(!r||!r.chosen||typeof stampLoad!=="function")return -1;
  const d=stampLoad();if(d.demo)return -1;
  const got=new Set(d.s.map(x=>x.id));let k=-1;
  r.chosen.forEach((p,i)=>{if(got.has(p.id))k=i});
  return k;
}
// 마지막으로 찍은 곳에 찍은 시각에 도착하도록 하는 출발 시각 (찍은 곳이 없으면 null)
function rrtStampStart(r){
  const k=rrtStampIdx(r);if(k<0||!r.sim||!r.c)return null;
  const id=r.chosen[k].id,x=stampLoad().s.find(s=>s.id===id),st=r.sim.stops.find(s=>s.p.id===id);
  const m=x&&x.at?rrtMinOf(x.at):null;
  if(m==null||!st)return null;
  // 문 열 때까지 기다리는 곳은 출발을 한 번 당겨도 도착이 그대로라서, 찍은 시각에 맞을 때까지 몇 번 다시 계산
  let s=r.start,at=st.at;
  for(let n=0;n<6&&at!==m;n++){
    const ns=Math.max(r.c.arr,s+(m-at));if(ns===s)break;
    s=ns;const x=simulate(r.chosen,s).stops.find(q=>q.p.id===id);if(!x)break;at=x.at;
  }
  return s;
}

// 지나간 곳: 스탬프를 찍은 곳과 그 앞 + 도착 시각 ≤ 지금인 곳 (크루즈 날 여행 시간일 때만)
function rrtPastOf(r){
  const out=new Set();
  if(!r||!r.sim||!r.c)return out;
  const k=rrtStampIdx(r);
  for(let i=0;i<=k;i++)out.add(r.chosen[i].id);
  const now=typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;
  if(now==null||now<=r.start||now>=r.c.dep)return out;
  for(const st of r.sim.stops)if(st.at<=now)out.add(st.p.id);
  return out;
}
// 출발 시각을 고정 (같은 배·같은 날). 코스도 지금 순서로 고정됨
function rrtPinTo(r,start){
  if(!r||!r.chosen||state.teamPin)return false;
  state.route=r.chosen.map(p=>p.id);state.addAt=null;
  state.rerollPin={ship:state.ship,cdate:state.cdate,start,now:!!r.fromNow};
  return true;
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
    let r=lastR;
    if(!r)return runBase();
    rerollSync(r);
    // 스탬프를 찍었으면 마지막으로 찍은 곳의 도착 = 찍은 시각이 되게 출발 시각을 맞추고 다시 계산
    const old={route:state.route,pin:state.rerollPin},ss=rrtStampStart(r);
    if(ss!=null&&ss!==r.start&&rrtPinTo(r,ss))lastR=r=plan();
    const undo=()=>{state.route=old.route;state.rerollPin=old.pin;lastR=plan();return false};
    if(rrtPastOf(r).size){
      // 다 돌았으면 지금 코스만 남기고 기억을 비움 → 다시 돎
      if(!rerollPlan(r))rerollSeen=new Set((r.chosen||[]).map(p=>p.id));
      if(!rerollPlan(r))return undo();
    }
    // 처음 누를 때 출발 시각을 고정 (바꾼 뒤에도 지나간 곳이 지나간 시간에 남게)
    const hadPin=rrtPinOk();
    const pin=hadPin?state.rerollPin:(r&&r.start!=null?{ship:state.ship,cdate:state.cdate,start:r.start,now:!!r.fromNow}:null);
    const ok=runBase();
    if(ok&&state.route&&!state.teamPin)state.rerollPin=pin;
    if(!ok&&ss!=null)return undo();
    return ok;
  };
}
// 스탬프를 찍는 순간 코스를 고정 → 찍은 곳이 코스·지도·여권에서 빠지지 않음
if(typeof stampAt==="function"){
  const stampAtBase=stampAt;
  stampAt=function(ll,acc,pick){
    const p=stampAtBase(ll,acc,pick);
    try{
      const r=typeof lastR!=="undefined"?lastR:null;
      if(p&&r&&r.chosen&&r.chosen.some(q=>q.id===p.id)){
        const ss=rrtStampStart(r);
        if(ss!=null&&(!rrtPinOk()||ss!==r.start||!state.route))rrtPinTo(r,ss);
      }
    }catch(e){}
    return p;
  };
}
// 처음 추천 코스로 돌아가거나 새로 짜면 고정을 풂
onResult({id:"reroll-unpin",order:15,before(){if(!state.route)state.rerollPin=null}});
