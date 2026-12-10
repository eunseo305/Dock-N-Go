/* ⏰ 앱 화면 안 출발 알림 (2026-12-09 사용자 요청: 홈 화면 추가·캘린더 없이, 손님이 아무것도 안 눌러도)
   담당: ③ AI·동선
   - 결과 화면 "내 선택" 위 상자(#raBox): "터미널로 출발 16:40 / 터미널 도착 기한 18:00 / (오늘이면) 출발까지 남은 시간" 한 줄씩. 20초마다 글만 고침
   - 터미널 도착 기한 = 출항 2시간 전 (부산항만공사 안내: 터미널 혼잡을 고려해 2시간 전 도착). 배의 터미널 도착 기한 시각이 아님
   - 팝업: 출발 30분 전(soon) · 출발 시각(go) · 택시로도 빠듯함(late) · 터미널 도착 기한 지남(past). 단계마다 한 번, 어느 화면이든
       크루즈 날짜(state.cdate)가 오늘일 때만. 앱을 늦게 열어 soon을 건너뛰면 지금 단계만 띄움
       다른 팝업이 떠 있으면 기다렸다가 다음 확인 때 띄움. 안드로이드는 짧게 진동(아이폰은 웹에서 진동 안 됨)
   - 화면이 꺼져 있거나 다른 앱을 보는 동안은 팝업이 안 보이므로, 🔔 알림을 허용한 기기면 휴대폰 알림도 같이 띄움 (sw.js)
     앱을 닫아도 오게: 결과 화면이 뜨면 출발 일정(raPushInfo)을 서버에 보냄 → Worker Cron이 시각에 맞춰 웹 푸시 (js/19-push.js pnAuto)
     서버에 일정이 들어갔으면(pnPlanned) 여기서는 휴대폰 알림을 따로 안 띄움 (두 번 울리지 않게)
     돌아오면(visibilitychange) 바로 다시 확인해서 팝업을 띄움
   - 출발 시각 = 코스의 출발 시각(r.sim.leave)과, 지금 위치→터미널 시간으로 거꾸로 셈한 시각 중 이른 쪽
       위치 기준 = 터미널 도착 기한 − 지금 위치→터미널 이동 시간(leg) − 여유 RA_BUF분 → 코스보다 늦어졌으면 더 일찍 알림
       위치는 이미 허락받았을 때만 씀 (이 기능 때문에 위치 권한 창을 띄우지 않음). 영도에서 RA_FAR_KM 넘게 멀면 무시
   - 코스를 못 짠 날(r.none, 터미널 도착 기한 직전에 앱을 엶)에도 씀: 그때 알림이 제일 필요함. 배가 떠난 뒤에는 숨김
   - 계산(returnStage·raPopupFor·raLegFrom)은 화면 없이도 돌아감 → tests/cases.mjs */

const RA_SOON=30;           // 출발 몇 분 전에 미리 알릴지
const RA_BUF=10;            // 위치 기준으로 계산할 때 더 잡는 여유(분): 택시 잡기·길 찾기
const RA_FAR_KM=10;         // 터미널에서 이보다 멀면(영도 밖) 위치는 무시
const RA_GPS_EVERY=2*60e3;  // 위치 다시 받는 간격 (출발 90분 전부터만)
const RA_EVERY=20e3;        // 확인 간격

const RAT={
ko:{times:(lv,ab)=>`터미널로 출발 <strong>${lv}</strong><br>터미널 도착 기한 <strong>${ab}</strong>`,
  wait:m=>`출발까지 ${m}`,soonL:m=>`⏰ 출발까지 ${m}`,goL:"🚢 지금 터미널로 출발하세요",lateL:"🚕 택시로 터미널에 가는 걸 권해요",pastL:m=>`🚨 지금 바로 터미널로 가세요 · 출항까지 ${m}`,gps:"지금 위치 기준",
  soonT:m=>`⏰ ${m} 뒤 터미널로 출발해요`,goT:"🚢 지금 터미널로 출발하세요",lateT:"🚕 택시로 터미널에 가는 걸 권해요",pastT:"🚨 지금 바로 터미널로 가세요",timesPast:(ab,dep)=>`터미널 도착 기한 <strong>${ab}</strong> 지남<br>출항 <strong>${dep}</strong>`,
  body:(lv,ab,how)=>`${lv}에 출발하면 도착 기한 ${ab} 전에 터미널에 도착해요.${how?` (지금 위치에서 ${how})`:""}`,
  goB:(left,ab,how)=>`터미널 도착 기한 ${ab}까지 ${left}분 남았어요.${how?` (지금 위치에서 ${how})`:""}`,
  lateB:(ab,how,dep)=>`터미널 도착 기한 ${ab} · 출항 ${dep}${how?` · 지금 위치에서 ${how}`:""}`,
  pastB:(ab,dep,how)=>`터미널 도착 기한(${ab})이 지났지만 배는 ${dep}에 떠나요. 늦으면 배가 먼저 떠날 수 있어요. 택시를 타고 바로 터미널로 가서 직원에게 알려 주세요.${how?` (지금 위치에서 ${how})`:""}`,ok:"확인했어요"},
en:{times:(lv,ab)=>`Head back at <strong>${lv}</strong><br>Be at the terminal by <strong>${ab}</strong>`,
  wait:m=>`${m} until you head back`,soonL:m=>`⏰ Head back in ${m}`,goL:"🚢 Time to head back to the terminal",lateL:"🚕 We suggest a taxi to the terminal",pastL:m=>`🚨 Go to the terminal now · ${m} until departure`,gps:"from where you are",
  soonT:m=>`⏰ Head back to the terminal in ${m}`,goT:"🚢 Time to head back to the terminal",lateT:"🚕 We suggest a taxi to the terminal",pastT:"🚨 Go to the terminal right now",timesPast:(ab,dep)=>`Terminal arrival time <strong>${ab}</strong> passed<br>Departs <strong>${dep}</strong>`,
  body:(lv,ab,how)=>`Leave at ${lv} to be at the terminal by ${ab}.${how?` (${how} from where you are)`:""}`,
  goB:(left,ab,how)=>`${left} min left to reach the terminal by ${ab}.${how?` (${how} from where you are)`:""}`,
  lateB:(ab,how,dep)=>`Be at the terminal by ${ab}; the ship departs at ${dep}.${how?` ${how} from where you are.`:""}`,
  pastB:(ab,dep,how)=>`The terminal arrival time (${ab}) has passed, but the ship departs at ${dep}. It may leave without you. Take a taxi straight to the terminal and tell the staff.${how?` (${how} from where you are)`:""}`,ok:"Got it"},
ja:{times:(lv,ab)=>`ターミナルへ出発 <strong>${lv}</strong><br>ターミナル到着期限 <strong>${ab}</strong>`,
  wait:m=>`出発まで${m}`,soonL:m=>`⏰ 出発まで${m}`,goL:"🚢 今すぐターミナルへ出発してください",lateL:"🚕 ターミナルへはタクシーがおすすめです",pastL:m=>`🚨 今すぐターミナルへ・出港まで${m}`,gps:"現在地基準",
  soonT:m=>`⏰ ${m}後にターミナルへ出発します`,goT:"🚢 今すぐターミナルへ出発してください",lateT:"🚕 ターミナルへはタクシーがおすすめです",pastT:"🚨 今すぐターミナルへ向かってください",timesPast:(ab,dep)=>`ターミナル到着期限 <strong>${ab}</strong> 経過<br>出港 <strong>${dep}</strong>`,
  body:(lv,ab,how)=>`${lv}に出発すれば到着期限${ab}までにターミナルに着きます。${how?`（現在地から${how}）`:""}`,
  goB:(left,ab,how)=>`ターミナル到着期限${ab}まであと${left}分です。${how?`（現在地から${how}）`:""}`,
  lateB:(ab,how,dep)=>`ターミナル到着期限は${ab}、出港は${dep}です。${how?`現在地から${how}。`:""}`,
  pastB:(ab,dep,how)=>`ターミナル到着期限（${ab}）を過ぎましたが、出港は${dep}です。遅れると船が先に出てしまうことがあります。タクシーですぐターミナルへ行き、係員に伝えてください。${how?`（現在地から${how}）`:""}`,ok:"確認しました"},
zh:{times:(lv,ab)=>`出发回码头 <strong>${lv}</strong><br>最晚抵达码头 <strong>${ab}</strong>`,
  wait:m=>`距出发还有${m}`,soonL:m=>`⏰ 距出发还有${m}`,goL:"🚢 现在请出发回码头",lateL:"🚕 建议打车回码头",pastL:m=>`🚨 请立即前往码头·距离港还有${m}`,gps:"按当前位置",
  soonT:m=>`⏰ ${m}后出发回码头`,goT:"🚢 现在请出发回码头",lateT:"🚕 建议打车回码头",pastT:"🚨 请立即前往码头",timesPast:(ab,dep)=>`最晚抵达码头 <strong>${ab}</strong> 已过<br>离港 <strong>${dep}</strong>`,
  body:(lv,ab,how)=>`${lv}出发即可在${ab}前抵达码头。${how?`（从当前位置${how}）`:""}`,
  goB:(left,ab,how)=>`距最晚抵达码头时间${ab}还有${left}分钟。${how?`（从当前位置${how}）`:""}`,
  lateB:(ab,how,dep)=>`最晚${ab}抵达码头，离港${dep}。${how?`从当前位置${how}。`:""}`,
  pastB:(ab,dep,how)=>`已过最晚抵达码头时间（${ab}），但邮轮${dep}才离港。迟到的话邮轮可能先开走。请马上打车前往码头并告知工作人员。${how?`（从当前位置${how}）`:""}`,ok:"知道了"}};
const raT=()=>RAT[state.lang]||RAT.en;

/* ---------- 계산 (화면 없이) ----------
   now: 크루즈 날 0시부터 분 (nowMinOfCruiseDay). plan: {leave: 코스 출발 시각, allAboard: 터미널 도착 기한}
   gps: 지금 위치→터미널 {min: 추천 수단 시간, taxi: 택시 시간} 또는 null
   → {stage: "wait"|"soon"|"go"|"late"|"past", leave: 알릴 출발 시각, left: 터미널 도착 기한까지 분, byGps} */
function returnStage(now,plan,gps){
  const ab=plan.allAboard,gpsLeave=gps&&gps.min!=null?ab-gps.min-RA_BUF:null;
  const leave=gpsLeave!=null?Math.min(plan.leave,gpsLeave):plan.leave;
  const out={leave,left:ab-now,byGps:gpsLeave!=null&&gpsLeave<plan.leave};
  if(now>=ab)return {...out,stage:"past"};
  // 택시로 바로 가도 터미널 도착 기한에 못 맞추거나 빠듯하면
  const fast=gps?Math.min(gps.taxi??gps.min,gps.min):null;
  if(fast!=null&&now+fast>ab-5)return {...out,stage:"late"};
  if(now>=leave)return {...out,stage:now>=leave+RA_BUF&&gps==null?"late":"go"};
  if(now>=leave-RA_SOON)return {...out,stage:"soon"};
  return {...out,stage:"wait"};
}
// 지금 띄울 팝업 단계 (이미 띄운 단계는 다시 안 띄움) → 단계 또는 null
function raPopupFor(stage,fired){
  if(!stage||stage==="wait")return null;
  return fired&&fired[stage]?null:stage;
}
// 지금 위치 → 터미널 이동 (leg는 장소 id로 계산하므로 잠깐 "ME" 좌표를 넣음)
function raLegFrom(ll){
  COORD.ME=ll;
  try{
    if(km("ME","T")/1.35>RA_FAR_KM)return null;
    const lg=leg("ME","T");return {min:lg.min,taxi:lg.taxi,mode:lg.mode};
  }finally{delete COORD.ME}
}
// "1시간 20분" / "25분"
function raDur(m){
  const L=state.lang,h=Math.floor(m/60),mm=m%60;
  if(L==="en")return h?`${h} h${mm?` ${mm} min`:""}`:`${mm} min`;
  if(L==="ja")return h?`${h}時間${mm?`${mm}分`:""}`:`${mm}分`;
  if(L==="zh")return h?`${h}小时${mm?`${mm}分钟`:""}`:`${mm}分钟`;
  return h?`${h}시간${mm?` ${mm}분`:""}`:`${mm}분`;
}
function raHow(g){if(!g)return "";const x=t();return `${x.modes[g.mode]} ${g.min}${x.min}`}

/* ---------- 상태 ---------- */
// 알림을 계산할 결과: 코스를 못 짰어도(r.none) 배가 아직 안 떠났으면 씀
function raPlan(){
  const r=typeof lastR!=="undefined"?lastR:null;
  if(!r||!r.c||!r.sim||state.ship!==r.c.id)return null;
  const now=nowMinOfCruiseDay();
  if(now!=null&&now>=r.c.dep)return null; // 배가 떠난 뒤(지난 날짜 포함)
  return r;
}
const raIsToday=()=>!state.cdate||state.cdate===ymdOf(new Date());
// 터미널로 출발할 시각 (코스를 못 짠 날은 지금 시각이라 터미널 도착 기한보다 늦을 수 있음 → 터미널 도착 기한으로)
const raLeave=r=>Math.min(r.sim.leave,r.allAboard);
// 서버 출발 알림에 보낼 시각 (밀리초). 크루즈 날짜 0시(이 휴대폰 시계) + 분
function raPushInfo(){
  const r=raPlan();if(!r)return null;
  const base=state.cdate?new Date(state.cdate+"T00:00").getTime():new Date().setHours(0,0,0,0);
  if(isNaN(base))return null;
  const at=m=>base+Math.round(m)*6e4;
  return {leave:at(raLeave(r)),ab:at(r.allAboard),dep:at(r.c.dep)};
}
const raKey=r=>`yd-ra|${state.cdate||ymdOf(new Date())}|${r.c.id}`;
function raFired(r){try{return JSON.parse(localStorage.getItem(raKey(r))||"{}")||{}}catch(e){return {}}}
function raMarkFired(r,stage){try{const f=raFired(r);f[stage]=1;localStorage.setItem(raKey(r),JSON.stringify(f))}catch(e){}}

// 위치: 이미 허락받았을 때만 (권한 창을 띄우지 않음)
let raGps=null,raGpsAt=0;
async function raGeoAllowed(){
  if(typeof MYLOC_TEST!=="undefined"&&MYLOC_TEST)return true;
  try{return (await navigator.permissions.query({name:"geolocation"})).state==="granted"}catch(e){return false}
}
function raAskGps(){
  if(Date.now()-raGpsAt<RA_GPS_EVERY)return;
  raGpsAt=Date.now();
  raGeoAllowed().then(ok=>{
    const g=ok&&(typeof myGeo==="function"?myGeo():navigator.geolocation);
    if(!g)return;
    g.getCurrentPosition(p=>{raGps=raLegFrom([p.coords.latitude,p.coords.longitude]);raTick()},()=>{},{enableHighAccuracy:false,maximumAge:60e3,timeout:15e3});
  }).catch(()=>{});
}

/* ---------- 결과 화면 상자 ---------- */
function raNow(r){
  const today=raIsToday(),now=nowMinOfCruiseDay();
  const s=returnStage(today&&now!=null?now:-1,{leave:raLeave(r),allAboard:r.allAboard},today?raGps:null);
  return {s,today,now};
}
function raLine(r,st){
  const {s,today,now}=st,T=raT();
  if(!today)return "";
  if(s.stage==="wait")return T.wait(raDur(Math.max(1,s.leave-now)));
  if(s.stage==="soon")return T.soonL(raDur(Math.max(1,s.leave-now)))+(s.byGps?` · ${T.gps}`:"");
  if(s.stage==="past")return T.pastL(raDur(Math.max(1,r.c.dep-now)));
  return T[s.stage+"L"]||"";
}
// 위 줄: 평소엔 "터미널로 출발 · 터미널 도착 기한", 터미널 도착 기한이 지났으면 "터미널 도착 기한 지남 · 출항" (출발 시각이 의미 없어서)
function raTimes(r,st){
  const T=raT();
  return st.today&&st.s.stage==="past"?T.timesPast(hmD(r.allAboard),hmD(r.c.dep)):T.times(hmD(st.s.leave),hmD(r.allAboard));
}
// 오른쪽 위 🔔 + 밑에 "귀선 알림 받기" → 누르면 머리글 🔔와 같은 알림 창 (js/19-push.js pnOpen)
const RA_BELL={ko:"귀선 알림 받기",en:"Get return alerts",ja:"帰船通知を受け取る",zh:"接收回船提醒"};
function raBoxHTML(r){
  const st=raNow(r),line=raLine(r,st),bl=RA_BELL[state.lang]||RA_BELL.en;
  return `<div class="ra-box ra-${st.today?st.s.stage:"wait"}" id="raBox" role="note"><div class="ra-txt"><span class="ra-times">${raTimes(r,st)}</span>`
    +`<span class="ra-left" aria-live="polite">${esc(line)}</span></div>`
    +`<button class="ra-bell" type="button" onclick="typeof pnOpen==='function'&&pnOpen()"><span class="ra-bell-i" aria-hidden="true">🔔</span><span class="ra-bell-t">${esc(bl)}</span></button></div>`;
}
function raUpdateBox(r){
  const el=document.getElementById("raBox");if(!el||!r)return;
  const st=raNow(r);
  el.className=`ra-box ra-${st.today?st.s.stage:"wait"}`;
  const tm=el.querySelector(".ra-times"),lf=el.querySelector(".ra-left");
  if(tm)tm.innerHTML=raTimes(r,st);
  if(lf)lf.textContent=raLine(r,st);
}

/* ---------- 팝업 ---------- */
function raText(s,r,g,now){
  const T=raT(),ab=hmD(r.allAboard),how=raHow(g);
  if(s.stage==="soon")return [T.soonT(raDur(Math.max(1,s.leave-now))),T.body(hmD(s.leave),ab,how)];
  if(s.stage==="go")return [T.goT,T.goB(Math.max(0,s.left),ab,how)];
  if(s.stage==="late")return [T.lateT,T.lateB(ab,g?raHow({...g,mode:"taxi",min:g.taxi}):"",hmD(r.c.dep))];
  if(s.stage==="past")return [T.pastT,T.pastB(ab,hmD(r.c.dep),g?raHow({...g,mode:"taxi",min:g.taxi}):"")];
  return null;
}
function raPopup(stage,txt){
  const T=raT(),m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box ra-pop ra-${stage}" role="alertdialog" aria-modal="true" aria-labelledby="ra-pt" aria-describedby="ra-pb">
    <div class="qhead"><h2 id="ra-pt">${esc(txt[0])}</h2><p id="ra-pb">${esc(txt[1])}</p></div>
    <div class="pm-act"><button class="btn" type="button" data-ra="ok">${esc(T.ok)}</button></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove()};
  const onKey=e=>{if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();close()}};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target===m||e.target.closest("[data-ra]"))close()};
  m.querySelector("[data-ra]").focus();
  try{navigator.vibrate&&navigator.vibrate(stage==="soon"?[200]:[300,150,300])}catch(e){}
}
// 화면을 안 보고 있으면 휴대폰 알림도 (🔔 알림을 허용한 기기만)
async function raSystemNotify(txt){
  try{
    if(!document.hidden||typeof Notification==="undefined"||Notification.permission!=="granted")return;
    if(typeof pnPlanned!=="undefined"&&pnPlanned)return; // 서버가 웹 푸시로 보냄
    const reg=await navigator.serviceWorker.getRegistration();
    if(reg)await reg.showNotification(txt[0],{body:txt[1],tag:"yd-return",renotify:true,icon:"img/icon-192.png",data:{url:"./"}});
  }catch(e){}
}

/* ---------- 확인 (20초마다 + 화면으로 돌아올 때) ---------- */
let raShownHidden={}; // 화면을 안 볼 때 휴대폰 알림으로 이미 보낸 단계 (돌아오면 팝업은 그래도 띄움)
function raTick(){
  const r=raPlan();
  if(!r)return;
  raUpdateBox(r);
  if(!raIsToday())return;
  const now=nowMinOfCruiseDay();if(now==null)return;
  if(now>=raLeave(r)-90&&now<r.allAboard)raAskGps();
  const s=returnStage(now,{leave:raLeave(r),allAboard:r.allAboard},raGps);
  const stage=raPopupFor(s.stage,raFired(r));
  if(!stage)return;
  const txt=raText(s,r,raGps,now);if(!txt)return;
  if(document.hidden){
    if(!raShownHidden[stage]){raShownHidden[stage]=1;raSystemNotify(txt)}
    return; // 팝업은 돌아왔을 때
  }
  if(document.querySelector(".pmodal"))return; // 다른 팝업이 떠 있으면 다음에
  raMarkFired(r,stage);
  raPopup(stage,txt);
}

if(typeof renderResult==="function"){
  const rrRA=renderResult;
  renderResult=function(s,a){
    const out=rrRA(s,a);
    try{
      const at=s.querySelector&&s.querySelector(".mysel"),r=raPlan();
      if(at&&at.insertAdjacentHTML&&r)at.insertAdjacentHTML("beforebegin",raBoxHTML(r));
      // 터미널 도착 기한이 지났으면 결과 화면의 "다녀올 시간이 부족해요. 터미널 주변에서 쉬어 가세요"는 틀린 안내 → 빼고 위 상자(지금 바로 터미널로)만
      if(r&&r.none&&raNow(r).today&&raNow(r).s.stage==="past"){const w=s.querySelector(".alert .over");if(w)w.remove()}
      setTimeout(raTick,0);
      if(r&&typeof pnAuto==="function")pnAuto(); // 출발 알림 자동 (허락 창·서버 일정)
    }catch(e){}
    return out;
  };
}
try{
  setInterval(raTick,RA_EVERY);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)raTick()});
}catch(e){}
