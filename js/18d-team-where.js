/* 📍 AI 기항지 팀: "지금 어디예요?"를 묻지 않고 지금 있는 곳을 알아서 찾기
   담당: ③ AI·동선 (2026-12-09 사용자 요청: "지금 어디에요 라는 질문 없이 그냥 위치 파악해줘")
   tm.here = 일정에서 지금 있는(마지막으로 들른) 곳의 id, 출발 전이면 "T". 그 앞은 다녀온 곳으로 보고 건드리지 않음 (js/18-team.js)
   찾는 순서
   1) GPS (js/13c-myloc.js myGeo): 일정의 장소에서 WHERE_NEAR m 안이면 그곳.
      아니면 두 장소를 잇는 길에서 WHERE_WAY m 안이면 그 사이를 걷는 중으로 보고 그 앞 장소 (터미널 → 1번 사이면 "T")
      둘 다 아니면 "일정 밖" (2026-12-09 사용자 요청: 일정에 없는 곳·영도 밖에서도 "○○ → ○○ 가는 길"로 나왔음)
      → 아는 장소가 WHERE_SPOT m 안이면 "○○ 근처 (일정 밖)", 없으면 "일정 밖 · 터미널에서 약 N km".
        어디까지 다녀왔는지는 2)·3)으로 정하고, 근처 카페·밥집 찾기는 GPS 좌표를 그대로 씀 (tm.hereLL)
      부산 밖(터미널에서 WHERE_FAR m 넘게)이면 GPS를 쓰지 않음 (시연·집에서 열었을 때)
   2) 손님이 말한 곳 ("흰여울마을에 있어요" → teamRead said, js/18j-team-info.js). 1)보다 먼저: GPS가 틀려서 말해 준 것이므로 덮어쓰지 않음 (2026-12-17 제보)
      말한 뒤 GPS가 WHERE_MOVE m 넘게 움직였을 때만(= 다른 곳으로 이동) 다시 GPS를 씀. 일정에 없는 곳도 됨
   3) 지금 시각과 일정표: 이미 도착 시각이 지난 마지막 장소. 크루즈 날이 아니거나 첫 장소 전이면 "T"
   대화창을 열 때와 말을 보낼 때마다 다시 찾음 */
const WHERE_NEAR=300,WHERE_WAY=400,WHERE_SPOT=500,WHERE_FAR=20000,WHERE_MOVE=700;
const WHERE_T={
 ko:{h:"지금 위치",gps:"위치로 찾음",time:"일정 시간으로 짐작",said:"말씀하신 곳",finding:"위치 찾는 중…",way:(a,b)=>`${a} → ${b} 가는 길`,near:n=>`${n} 근처 (일정 밖)`,off:k=>`일정 밖 · 터미널에서 약 ${k}km`,tip:"다르면 \"흰여울마을에 있어요\"처럼 말해 주세요."},
 en:{h:"You are at",gps:"from your location",time:"guessed from your schedule",said:"as you told us",finding:"Finding where you are…",way:(a,b)=>`on the way from ${a} to ${b}`,near:n=>`near ${n} (off your plan)`,off:k=>`off your plan · about ${k} km from the terminal`,tip:"If that's wrong, just say e.g. \"I'm at Huinnyeoul Village\"."},
 ja:{h:"現在地",gps:"位置情報から",time:"日程の時間から推定",said:"お聞きした場所",finding:"現在地を確認中…",way:(a,b)=>`${a} → ${b} へ移動中`,near:n=>`${n}付近（日程外）`,off:k=>`日程外・ターミナルから約${k}km`,tip:"違う場合は「白瀬文化村にいます」のように話してください。"},
 zh:{h:"当前位置",gps:"根据定位",time:"按行程时间推测",said:"您告诉我们的位置",finding:"正在确定位置…",way:(a,b)=>`${a} → ${b} 途中`,near:n=>`${n}附近（行程外）`,off:k=>`行程外·距码头约${k}公里`,tip:"如果不对，请说“我在白滩文化村”之类的话。"}
};
const whereT=()=>WHERE_T[state.lang]||WHERE_T.en;

// GPS 한 번 받기 → [위도, 경도] 또는 null (허용 안 함·실패·8초 넘게 걸림)
function whereGps(){
  const g=typeof myGeo==="function"?myGeo():navigator.geolocation;
  if(!g)return Promise.resolve(null);
  return new Promise(ok=>{
    let done=false;const end=v=>{if(!done){done=true;ok(v)}};
    setTimeout(()=>end(null),9000); // 아무 답이 없는 브라우저도 있음
    try{g.getCurrentPosition(p=>end([p.coords.latitude,p.coords.longitude,p.coords.accuracy]),()=>end(null),{enableHighAccuracy:true,maximumAge:30e3,timeout:8e3})}
    catch(e){end(null)}
  });
}
// 점(ll)에서 선분(a-b)까지 거리(m). 짧은 거리라 위도·경도를 평면으로 봄
function whereSegM(ll,a,b){
  const k=Math.cos(ll[0]*Math.PI/180),P=q=>[(q[1]-ll[1])*k*111320,(q[0]-ll[0])*110540];
  const [ax,ay]=P(a),[bx,by]=P(b),dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;
  const s=L?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L)):0;
  return Math.hypot(ax+s*dx,ay+s*dy);
}
// 일정 밖일 때 보여 줄 가까운 장소 이름 (영도 장소·맛집 중 WHERE_SPOT m 안). 없으면 null
function whereSpot(ll){
  let best=null,bd=WHERE_SPOT;
  for(const p of PLACES)if(!p.out&&COORD[p.id]){const d=distM(ll,COORD[p.id]);if(d<bd){bd=d;best=teamName(p)}}
  for(const f of (typeof FOOD!=="undefined"?FOOD:[]))if(f.ll){const d=distM(ll,f.ll);if(d<bd){bd=d;best=foodNameL(f,state.lang)}}
  return best;
}
// 위치 → 일정에서 지금 있는 곳 id ("T" = 출발 전). 부산 밖이거나 일정 밖이면 null
function whereFromLL(ll,r){
  if(!ll||!COORD.T||distM(ll,COORD.T)>WHERE_FAR)return null;
  const ids=["T",...r.chosen.map(p=>p.id)].filter(id=>COORD[id]);
  // 장소 가까이 있으면 그곳 (돌아와서 터미널 근처면 마지막 장소까지 다녀온 것으로 보지 않고 출발 전으로: 일정을 다시 짤 일이 거의 없음)
  let best=null,bd=Infinity;
  for(const id of ids){const d=distM(ll,COORD[id]);if(d<bd){bd=d;best=id}}
  if(bd<=WHERE_NEAR)return best;
  // 두 장소 사이를 걷는 중: 앞 장소 → 나 → 다음 장소가 가장 덜 돌아가는 구간의 앞 장소 (마지막 장소 → 터미널도)
  // 길에서 WHERE_WAY m 넘게 떨어져 있으면 일정 밖 (null)
  const path=[...ids,"T"];let at=null,bx=WHERE_WAY;
  for(let i=0;i<path.length-1;i++){
    const x=whereSegM(ll,COORD[path[i]],COORD[path[i+1]]);
    if(x<=bx){bx=x;at=path[i]}
  }
  return at;
}
// 지금 시각과 일정표로 짐작
function whereFromTime(r){
  const now=typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;
  if(now==null||!r?.sim?.stops)return "T";
  let at="T";
  for(const s of r.sim.stops)if(s.at<=now)at=s.p.id;
  return at;
}
/* ---------- 손님이 말한 위치 (tm.saidAt = {id, ll: 그때 GPS}) ---------- */
const whereName=id=>{const p=id==="T"?null:findPlace(id),f=p||id==="T"?null:foodById(id);return p?teamName(p):f?foodNameL(f,state.lang):TERM_NAME[state.lang]||teamT().term};
const whereCoord=id=>COORD[id]||foodById(id)?.ll||null;
function whereSaid(tm,id){
  if(!lastR||!whereCoord(id))return false;
  if(tm.saidAt?.id!==id||!tm.saidAt.ll)tm.saidAt={id,ll:tm.gpsLL||null};
  whereUseSaid(tm);return true;
}
function whereUseSaid(tm){
  const id=tm.saidAt.id,inPlan=id==="T"||lastR.chosen.some(p=>p.id===id);
  tm.here=inPlan?id:whereFromTime(lastR); // 일정에 없는 곳이면 어디까지 다녀왔는지는 시간으로 짐작
  tm.hereLL=inPlan?null:whereCoord(id);tm.hereOff=inPlan?null:{said:whereName(id)};
  tm.hereBy="said";tm.hereWay=false;
}
// 말한 위치를 계속 쓸지: GPS가 그때보다 WHERE_MOVE m 넘게 (정확하게) 움직였으면 이동한 것
function whereKeepSaid(tm,ll){
  const s=tm.saidAt;
  if(!s)return false;
  if(!ll)return true;
  if(!s.ll){s.ll=ll;return true}
  return distM(ll,s.ll)<=WHERE_MOVE||ll[2]>WHERE_NEAR;
}
// 가까운 곳을 찾을 기준: 이번 말에 나온 곳("태종대 근처 맛집") → 말한 곳·GPS → 일정의 지금 장소
function whereBase(tm,req){
  const T=teamT(),at=req?.nearAt,ll0=at&&whereCoord(at);
  if(ll0)return {ll:ll0,from:"ME",where:whereName(at),id:at};
  const ll=tm.hereLL||null,here=tm.here!=="T"&&lastR.chosen.find(p=>p.id===tm.here);
  return {ll,from:ll?"ME":tm.here,id:tm.hereBy==="said"&&tm.saidAt?tm.saidAt.id:null,
    where:ll?tm.hereOff?.said||nearT().me:here?teamName(here):(typeof TERM_NAME!=="undefined"&&TERM_NAME[state.lang])||T.term};
}
// 콕 집은 음식("횟집" = 해산물+회)은 그 음식만 찾음: 넓은 종류(해산물·한식·일식)를 빼서 복국·장어집이 섞이지 않게 (2026-12-17 제보)
const WHERE_WIDE=["sea","korean","japanese"];
function whereFood(req){
  const m=(req.moods||[]).filter(k=>!WHERE_WIDE.includes(k));
  return m.length&&m.length<req.moods.length?{...req,moods:m}:req;
}
const WHERE_RAW={ko:"횟집",en:"sashimi restaurants",ja:"刺身のお店",zh:"生鱼片店"};
const whereKind=(req,k)=>req.need==="food"&&whereFood(req).moods?.join()==="raw"?WHERE_RAW[state.lang]||WHERE_RAW.en:k;
// 지금 있는 곳을 찾아 tm.here·tm.hereBy 에 넣음
async function teamWhere(tm){
  const r=lastR;if(!r)return;
  tm.finding=true;
  const ll=await whereGps();
  tm.finding=false;
  if(state.team!==tm||lastR!==r)return;
  const inArea=!!ll&&!!COORD.T&&distM(ll,COORD.T)<=WHERE_FAR,g=inArea?whereFromLL(ll,r):null;
  tm.gpsLL=inArea?ll:null;
  if(whereKeepSaid(tm,tm.gpsLL)){whereUseSaid(tm);return} // 손님이 말한 곳이 먼저
  tm.saidAt=null;
  // way = 두 장소 사이를 걷는 중 (보여 주기만 함. 계산은 here 기준)
  tm.hereLL=inArea?ll:null; // 근처 카페·밥집을 찾을 때 기준 좌표 (js/18g-team-near.js). 일정 밖이어도 씀
  tm.hereOff=inArea&&!g?{spot:whereSpot(ll),km:(distM(ll,COORD.T)/1000).toFixed(1)}:null; // 일정 밖 (보여 주기만 함)
  if(g){tm.here=g;tm.hereBy="gps";tm.hereWay=COORD[g]&&distM(ll,COORD[g])>WHERE_NEAR;return}
  tm.hereWay=false;
  if(tm.hereBy==="said"&&(tm.here==="T"||r.chosen.some(p=>p.id===tm.here)))return; // 손님이 말한 곳은 시간으로 덮어쓰지 않음
  tm.here=whereFromTime(r);tm.hereBy="time";
}
// 대화창에 보여 줄 한 줄 (고르는 칸 대신)
function whereLine(tm){
  const W=whereT(),T=teamT();
  if(tm.finding&&!tm.hereBy)return `📍 ${esc(W.finding)}`;
  if(tm.hereOff)return `📍 ${esc(W.h)}: <b>${esc(tm.hereOff.said?tm.hereOff.said:tm.hereOff.spot?W.near(tm.hereOff.spot):W.off(tm.hereOff.km))}</b> <small>· ${esc(tm.hereOff.said?W.said:W.gps)}</small><span class="muted">${esc(W.tip)}</span>`; // 일정 밖
  const p=tm.here!=="T"&&lastR.chosen.find(x=>x.id===tm.here);
  const ids=lastR.chosen.map(x=>x.id),nx=tm.hereWay?lastR.chosen[tm.here==="T"?0:ids.indexOf(tm.here)+1]:null;
  const nm=id=>{const q=lastR.chosen.find(x=>x.id===id);return q?teamName(q):(TERM_NAME[state.lang]||T.term)};
  const name=tm.hereWay?W.way(nm(tm.here),nx?teamName(nx):(TERM_NAME[state.lang]||T.term)):p?teamName(p):T.atT;
  return `📍 ${esc(W.h)}: <b>${esc(name)}</b> <small>· ${esc(W[tm.hereBy]||W.time)}</small><span class="muted">${esc(W.tip)}</span>`;
}

(function injectWhereCSS(){
  const s=document.createElement("style");
  s.textContent=`.team-where{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-size:14px;flex:none}
.team-where small{color:var(--muted)}.team-where .muted{flex-basis:100%;font-size:12.5px}`;
  document.head.appendChild(s);
})();
