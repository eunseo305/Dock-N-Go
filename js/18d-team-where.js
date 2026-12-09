/* 📍 AI 기항지 팀: "지금 어디예요?"를 묻지 않고 지금 있는 곳을 알아서 찾기
   담당: ③ AI·동선 (2026-12-09 사용자 요청: "지금 어디에요 라는 질문 없이 그냥 위치 파악해줘")
   tm.here = 일정에서 지금 있는(마지막으로 들른) 곳의 id, 출발 전이면 "T". 그 앞은 다녀온 곳으로 보고 건드리지 않음 (js/18-team.js)
   찾는 순서
   1) GPS (js/13c-myloc.js myGeo): 일정의 장소에서 WHERE_NEAR m 안이면 그곳.
      아니면 두 장소 사이 중 가장 덜 돌아가는 구간을 걷는 중으로 보고 그 앞 장소 (터미널 → 1번 사이면 "T")
      부산 밖(터미널에서 WHERE_FAR m 넘게)이면 GPS를 쓰지 않음 (시연·집에서 열었을 때)
   2) 손님이 말한 곳 ("흰여울마을인데요" → teamRead here). GPS가 없을 때 시간으로 덮어쓰지 않음
   3) 지금 시각과 일정표: 이미 도착 시각이 지난 마지막 장소. 크루즈 날이 아니거나 첫 장소 전이면 "T"
   대화창을 열 때와 말을 보낼 때마다 다시 찾음 */
const WHERE_NEAR=300,WHERE_FAR=20000;
const WHERE_T={
 ko:{h:"지금 위치",gps:"위치로 찾음",time:"일정 시간으로 짐작",said:"말씀하신 곳",finding:"위치 찾는 중…",way:(a,b)=>`${a} → ${b} 가는 길`,tip:"다르면 \"흰여울마을에 있어요\"처럼 말해 주세요."},
 en:{h:"You are at",gps:"from your location",time:"guessed from your schedule",said:"as you told us",finding:"Finding where you are…",way:(a,b)=>`on the way from ${a} to ${b}`,tip:"If that's wrong, just say e.g. \"I'm at Huinnyeoul Village\"."},
 ja:{h:"現在地",gps:"位置情報から",time:"日程の時間から推定",said:"お聞きした場所",finding:"現在地を確認中…",way:(a,b)=>`${a} → ${b} へ移動中`,tip:"違う場合は「白い波の村にいます」のように話してください。"},
 zh:{h:"当前位置",gps:"根据定位",time:"按行程时间推测",said:"您告诉我们的位置",finding:"正在确定位置…",way:(a,b)=>`${a} → ${b} 途中`,tip:"如果不对，请说“我在白浅滩文化村”之类的话。"}
};
const whereT=()=>WHERE_T[state.lang]||WHERE_T.en;

// GPS 한 번 받기 → [위도, 경도] 또는 null (허용 안 함·실패·8초 넘게 걸림)
function whereGps(){
  const g=typeof myGeo==="function"?myGeo():navigator.geolocation;
  if(!g)return Promise.resolve(null);
  return new Promise(ok=>{
    let done=false;const end=v=>{if(!done){done=true;ok(v)}};
    setTimeout(()=>end(null),9000); // 아무 답이 없는 브라우저도 있음
    try{g.getCurrentPosition(p=>end([p.coords.latitude,p.coords.longitude]),()=>end(null),{enableHighAccuracy:true,maximumAge:30e3,timeout:8e3})}
    catch(e){end(null)}
  });
}
// 위치 → 일정에서 지금 있는 곳 id ("T" = 출발 전). 부산 밖이면 null
function whereFromLL(ll,r){
  if(!ll||!COORD.T||distM(ll,COORD.T)>WHERE_FAR)return null;
  const ids=["T",...r.chosen.map(p=>p.id)].filter(id=>COORD[id]);
  // 장소 가까이 있으면 그곳 (돌아와서 터미널 근처면 마지막 장소까지 다녀온 것으로 보지 않고 출발 전으로: 일정을 다시 짤 일이 거의 없음)
  let best=null,bd=Infinity;
  for(const id of ids){const d=distM(ll,COORD[id]);if(d<bd){bd=d;best=id}}
  if(bd<=WHERE_NEAR)return best;
  // 두 장소 사이를 걷는 중: 앞 장소 → 나 → 다음 장소가 가장 덜 돌아가는 구간의 앞 장소 (마지막 장소 → 터미널도)
  const path=[...ids,"T"];let at="T",bx=Infinity;
  for(let i=0;i<path.length-1;i++){
    const a=COORD[path[i]],b=COORD[path[i+1]],x=distM(a,ll)+distM(ll,b)-distM(a,b);
    if(x<bx){bx=x;at=path[i]}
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
// 지금 있는 곳을 찾아 tm.here·tm.hereBy 에 넣음
async function teamWhere(tm){
  const r=lastR;if(!r)return;
  tm.finding=true;
  const ll=await whereGps();
  tm.finding=false;
  if(state.team!==tm||lastR!==r)return;
  const g=whereFromLL(ll,r);
  // way = 두 장소 사이를 걷는 중 (보여 주기만 함. 계산은 here 기준)
  tm.hereLL=g?ll:null; // 근처 카페·밥집을 찾을 때 기준 좌표 (js/18g-team-near.js)
  if(g){tm.here=g;tm.hereBy="gps";tm.hereWay=COORD[g]&&distM(ll,COORD[g])>WHERE_NEAR;return}
  tm.hereWay=false;
  if(tm.hereBy==="said"&&(tm.here==="T"||r.chosen.some(p=>p.id===tm.here)))return; // 손님이 말한 곳은 시간으로 덮어쓰지 않음
  tm.here=whereFromTime(r);tm.hereBy="time";
}
// 대화창에 보여 줄 한 줄 (고르는 칸 대신)
function whereLine(tm){
  const W=whereT(),T=teamT();
  if(tm.finding&&!tm.hereBy)return `📍 ${esc(W.finding)}`;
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
