/* 크루즈로 돌아갈 시간 알림 (2026-12-08 사용자 요청)
   담당: ③ AI·동선
   - 결과 화면 "내 선택" 위에 작은 상자: "터미널로 출발 ○○:○○ · 승선 마감 ○○:○○" + [출발 알림 받기] 버튼
     (12-result.js의 .alert 상자는 15b-weather-fold.js가 숨겨서 따로 둠). 누르면 브라우저 알림 권한과 위치 권한을 물어봄
   - 알림 시점: 터미널로 출발 30분 전(soon) · 출발 시각(go) · 승선 마감에 못 맞출 때(late). 각각 한 번씩
   - 출발 시각 = 코스 계산의 출발 시각(r.sim.leave)과, 지금 위치에서 터미널까지 이동 시간으로 다시 계산한 시각 중 이른 쪽
       위치 기준 = 승선 마감(r.allAboard) − 지금 위치→터미널 이동 시간(leg, js/05-travel.js) − 여유 RA_BUF분
       → 코스보다 뒤처져 있으면 더 일찍 알려 줌. 앞서 있어도 코스보다 늦게 알려 주지는 않음
       위치를 못 받거나 영도에서 RA_FAR_KM 넘게 떨어져 있으면 코스 시각만 씀
   - 사이트가 열려 있는 동안만 울림 (서비스 워커 sw.js는 알림을 띄우는 데만 씀. 푸시 서버 없음)
     탭을 닫거나 휴대폰이 오래 잠기면 늦게 울리거나 안 울릴 수 있음 → 버튼 밑에 안내
   - 화면 위 띠(#raBar): 출발 30분 전부터 남은 시간을 보여 줌. 알림을 안 켰어도 보임
   - 크루즈 날짜(state.cdate)가 오늘일 때만 동작
   - 계산은 returnStage(아래, 화면 없이도 돌아감. tests/cases.mjs에서 확인) */

const RA_SOON=30;   // 출발 몇 분 전에 미리 알릴지
const RA_BUF=10;    // 위치 기준으로 계산할 때 더 잡는 여유(분): 택시 잡기·길 찾기
const RA_FAR_KM=10; // 터미널에서 이보다 멀면(영도 밖) 위치는 무시
const RA_GPS_EVERY=2*60e3; // 위치 다시 받는 간격 (출발 90분 전부터만)

const RAT={
ko:{times:(lv,ab)=>`터미널로 출발 <strong>${lv}</strong> · 승선 마감 <strong>${ab}</strong>`,btn:"🔔 출발 알림 받기",on:"🔔 출발 알림 켜짐",off:"알림 끄기",
  note:"이 페이지를 열어 두면 출발 30분 전과 출발 시각에 알려 드려요. 지금 위치에서 터미널까지 걸리는 시간도 반영해요. 탭을 닫으면 울리지 않아요.",
  denied:"브라우저 알림이 꺼져 있어요. 화면 위 띠로만 알려 드려요.",
  soonT:"30분 뒤 터미널로 출발해요",goT:"지금 터미널로 출발하세요",lateT:"서둘러 주세요! 바로 택시를 타세요",pastT:"승선 마감이 지났어요",
  body:(lv,ab,how)=>`${lv}에 출발하면 승선 마감 ${ab} 전에 도착해요${how?` · 지금 위치에서 ${how}`:""}`,
  goB:(left,ab,how)=>`승선 마감 ${ab}까지 ${left}분 남았어요${how?` · 지금 위치에서 ${how}`:""}`,
  lateB:(ab,how,dep)=>`승선 마감 ${ab}${how?` · 지금 위치에서 ${how}`:""} · 출항 ${dep}`,
  pastB:dep=>`출항 ${dep} 전에 바로 터미널로 가서 직원에게 알려 주세요`,
  bar:(m,lv)=>`⏰ 터미널로 출발까지 ${m}분 (${lv})`,barGo:"⏰ 지금 터미널로 출발하세요",barLate:"⏰ 늦었어요! 바로 택시를 타세요",
  gps:"지금 위치 기준"},
en:{times:(lv,ab)=>`Head back at <strong>${lv}</strong> · All aboard <strong>${ab}</strong>`,btn:"🔔 Remind me to head back",on:"🔔 Reminders on",off:"Turn off",
  note:"Keep this page open and we'll remind you 30 minutes before and when it's time to head back, based on how far you are from the terminal. Closing the tab stops reminders.",
  denied:"Browser notifications are blocked. We'll remind you with the bar at the top of the screen.",
  soonT:"Head back to the terminal in 30 min",goT:"Time to head back to the terminal",lateT:"Hurry! Take a taxi now",pastT:"All-aboard time has passed",
  body:(lv,ab,how)=>`Leave at ${lv} to be back before all-aboard at ${ab}${how?` · ${how} from where you are`:""}`,
  goB:(left,ab,how)=>`${left} min left until all-aboard at ${ab}${how?` · ${how} from where you are`:""}`,
  lateB:(ab,how,dep)=>`All-aboard ${ab}${how?` · ${how} from where you are`:""} · Departs ${dep}`,
  pastB:dep=>`Go straight to the terminal and tell the staff before departure at ${dep}`,
  bar:(m,lv)=>`⏰ Head back in ${m} min (${lv})`,barGo:"⏰ Time to head back to the terminal",barLate:"⏰ You're late! Take a taxi now",
  gps:"from where you are"},
ja:{times:(lv,ab)=>`ターミナルへ出発 <strong>${lv}</strong>・乗船締切 <strong>${ab}</strong>`,btn:"🔔 帰船の通知を受け取る",on:"🔔 帰船の通知オン",off:"オフにする",
  note:"このページを開いておくと、出発30分前と出発時刻にお知らせします。現在地からターミナルまでの時間も反映します。タブを閉じると通知されません。",
  denied:"ブラウザの通知がオフです。画面上部の帯でお知らせします。",
  soonT:"30分後にターミナルへ出発します",goT:"今すぐターミナルへ出発してください",lateT:"お急ぎください！すぐにタクシーへ",pastT:"乗船締切を過ぎました",
  body:(lv,ab,how)=>`${lv}に出発すれば乗船締切${ab}までに着きます${how?`・現在地から${how}`:""}`,
  goB:(left,ab,how)=>`乗船締切${ab}まであと${left}分${how?`・現在地から${how}`:""}`,
  lateB:(ab,how,dep)=>`乗船締切${ab}${how?`・現在地から${how}`:""}・出港${dep}`,
  pastB:dep=>`出港${dep}の前に、すぐターミナルへ行き係員に伝えてください`,
  bar:(m,lv)=>`⏰ ターミナルへ出発まで${m}分（${lv}）`,barGo:"⏰ 今すぐターミナルへ出発してください",barLate:"⏰ 遅れています！すぐにタクシーへ",
  gps:"現在地基準"},
zh:{times:(lv,ab)=>`出发回码头 <strong>${lv}</strong>·登船截止 <strong>${ab}</strong>`,btn:"🔔 接收返船提醒",on:"🔔 返船提醒已开启",off:"关闭",
  note:"保持此页面打开，我们会在出发前30分钟和出发时提醒您，并按您当前位置到码头的时间计算。关闭标签页后不会提醒。",
  denied:"浏览器通知已关闭，将通过屏幕顶部的提示条提醒您。",
  soonT:"30分钟后出发回码头",goT:"现在请出发回码头",lateT:"请抓紧！马上打车",pastT:"已过登船截止时间",
  body:(lv,ab,how)=>`${lv}出发即可在登船截止${ab}前到达${how?`·从当前位置${how}`:""}`,
  goB:(left,ab,how)=>`距登船截止${ab}还有${left}分钟${how?`·从当前位置${how}`:""}`,
  lateB:(ab,how,dep)=>`登船截止${ab}${how?`·从当前位置${how}`:""}·离港${dep}`,
  pastB:dep=>`请在离港${dep}前立即前往码头并告知工作人员`,
  bar:(m,lv)=>`⏰ 距出发回码头还有${m}分钟（${lv}）`,barGo:"⏰ 现在请出发回码头",barLate:"⏰ 已经晚了！马上打车",
  gps:"按当前位置"}};
const raT=()=>RAT[state.lang]||RAT.en;

/* ---------- 계산 (화면 없이) ----------
   now: 크루즈 날 0시부터 분 (nowMinOfCruiseDay). plan: {leave: 코스 출발 시각, allAboard: 승선 마감}
   gps: 지금 위치→터미널 {min: 추천 수단 시간, taxi: 택시 시간} 또는 null
   → {stage: "wait"|"soon"|"go"|"late"|"past", leave: 알릴 출발 시각, left: 승선 마감까지 분, byGps} */
function returnStage(now,plan,gps){
  const ab=plan.allAboard,gpsLeave=gps&&gps.min!=null?ab-gps.min-RA_BUF:null;
  const leave=gpsLeave!=null?Math.min(plan.leave,gpsLeave):plan.leave;
  const out={leave,left:ab-now,byGps:gpsLeave!=null&&gpsLeave<plan.leave};
  if(now>=ab)return {...out,stage:"past"};
  // 택시로 바로 가도 승선 마감에 못 맞추거나 빠듯하면
  const fast=gps?Math.min(gps.taxi??gps.min,gps.min):null;
  if(fast!=null&&now+fast>ab-5)return {...out,stage:"late"};
  if(now>=leave)return {...out,stage:now>=leave+RA_BUF&&gps==null?"late":"go"};
  if(now>=leave-RA_SOON)return {...out,stage:"soon"};
  return {...out,stage:"wait"};
}

/* ---------- 상태 ---------- */
const raKey=r=>`yd-ra|${state.cdate}|${r.c.id}`;
const raOn=()=>{try{return localStorage.getItem("yd-ra-on")==="1"}catch(e){return false}};
function raSetOn(v){try{v?localStorage.setItem("yd-ra-on","1"):localStorage.removeItem("yd-ra-on")}catch(e){}}
function raFired(r,stage){try{return localStorage.getItem(raKey(r)+"|"+stage)==="1"}catch(e){return false}}
function raMarkFired(r,stage){try{localStorage.setItem(raKey(r)+"|"+stage,"1")}catch(e){}}
let raGps=null,raGpsAt=0,raSw=null;

// 지금 알림을 계산할 코스: 오늘 날짜이고 결과가 있을 때만
function raPlan(){
  const r=typeof lastR!=="undefined"?lastR:null;
  if(!r||!r.c||r.none||!r.sim||state.ship!==r.c.id)return null;
  if(state.cdate&&state.cdate!==ymdOf(new Date()))return null;
  return r;
}
// 지금 위치 → 터미널 이동 (leg는 장소 id로 계산하므로 잠깐 "ME" 좌표를 넣음)
function raLegFrom(ll){
  COORD.ME=ll;
  try{
    if(km("ME","T")/1.35>RA_FAR_KM)return null;
    const lg=leg("ME","T");return {min:lg.min,taxi:lg.taxi,mode:lg.mode};
  }finally{delete COORD.ME}
}
function raAskGps(force){
  const g=typeof myGeo==="function"?myGeo():navigator.geolocation;
  if(!g||(!force&&Date.now()-raGpsAt<RA_GPS_EVERY))return;
  raGpsAt=Date.now();
  g.getCurrentPosition(p=>{raGps=raLegFrom([p.coords.latitude,p.coords.longitude]);raTick()},()=>{raGps=null},{enableHighAccuracy:false,maximumAge:60e3,timeout:15e3});
}
function raHow(g){if(!g)return "";const x=t();return `${x.modes[g.mode]} ${g.min}${x.min}`}

/* ---------- 알림 띄우기 ---------- */
async function raNotify(title,body){
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return;
  try{
    // 안드로이드 크롬은 new Notification을 막아서 서비스 워커로 띄움
    const reg=raSw||(navigator.serviceWorker&&await navigator.serviceWorker.getRegistration());
    if(reg&&reg.showNotification){await reg.showNotification(title,{body,tag:"yd-return",renotify:true,requireInteraction:true,vibrate:[300,150,300]});return}
    new Notification(title,{body,tag:"yd-return"});
  }catch(e){}
  try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}
}
function raText(s,r,g){
  const T=raT(),ab=hmD(r.allAboard),how=raHow(g);
  if(s.stage==="soon")return [T.soonT,T.body(hmD(s.leave),ab,how)];
  if(s.stage==="go")return [T.goT,T.goB(Math.max(0,s.left),ab,how)];
  if(s.stage==="late")return [T.lateT,T.lateB(ab,g?raHow({...g,mode:"taxi",min:g.taxi}):"",hmD(r.c.dep))];
  if(s.stage==="past")return [T.pastT,T.pastB(hmD(r.c.dep))];
  return null;
}

/* ---------- 화면 위 띠 ---------- */
function raBar(s){
  let el=document.getElementById("raBar");
  const T=raT(),show=s&&s.stage!=="wait"&&state.screen==="result";
  if(!show){if(el)el.hidden=true;return}
  if(!el||typeof el.setAttribute!=="function"){
    if(typeof document.createElement!=="function")return;
    el=document.createElement("div");el.id="raBar";el.className="ra-bar";el.setAttribute("role","alert");
    if(!el.setAttribute||!document.body||!document.body.appendChild)return;document.body.appendChild(el);
  }
  el.hidden=false;
  el.className="ra-bar "+(s.stage==="soon"?"soon":"go");
  el.textContent=s.stage==="soon"?T.bar(Math.max(1,s.leave-nowMinOfCruiseDay()),hmD(s.leave))+(s.byGps?` · ${T.gps}`:""):s.stage==="go"?T.barGo:T.barLate;
}

/* ---------- 매 20초 확인 ---------- */
function raTick(){
  const r=raPlan();
  if(!r){raBar(null);return}
  const now=nowMinOfCruiseDay();if(now==null)return;
  // 출발 90분 전부터 위치를 받음 (알림을 켰을 때만. 위치 권한은 버튼을 누를 때 물어봄)
  if(raOn()&&now>=r.sim.leave-90&&now<r.allAboard)raAskGps(false);
  const s=returnStage(now,{leave:r.sim.leave,allAboard:r.allAboard},raGps);
  raBar(s);
  if(!raOn()||s.stage==="wait")return;
  // 한 단계는 한 번만. 늦게 앱을 열어 soon을 건너뛰고 go부터여도 go만 알림
  if(raFired(r,s.stage))return;
  raMarkFired(r,s.stage);
  const txt=raText(s,r,raGps);
  if(txt)raNotify(txt[0],txt[1]);
}

/* ---------- 버튼 ---------- */
function raBoxHTML(){
  const r=raPlan();if(!r)return "";
  const T=raT(),on=raOn(),denied=typeof Notification!=="undefined"&&Notification.permission==="denied";
  const s=returnStage(nowMinOfCruiseDay()??0,{leave:r.sim.leave,allAboard:r.allAboard},raGps);
  return `<div class="ra-box" role="note"><span class="ra-times">${T.times(hmD(s.leave),hmD(r.allAboard))}</span>${on
    ?`<span class="ra-on">${T.on}</span> <button type="button" class="link" id="raOff">${T.off}</button>`
    :`<button type="button" class="btn ghost ra-btn" id="raBtn">${T.btn}</button>`}
    <span class="muted ra-note">${on&&denied?T.denied:T.note}</span></div>`;
}
async function raTurnOn(){
  raSetOn(true);
  render(); // 권한 창에 답하기 전에도 버튼은 바로 "켜짐"으로
  try{
    if(typeof Notification!=="undefined"&&Notification.permission==="default")await Notification.requestPermission();
    if(navigator.serviceWorker&&!raSw)raSw=await navigator.serviceWorker.register("sw.js").catch(()=>null);
  }catch(e){}
  raAskGps(true); // 위치 권한도 지금 물어봄
  render();raTick();
}
if(typeof renderResult==="function"){
  const rrRA=renderResult;
  renderResult=function(s,a){
    const out=rrRA(s,a);
    try{
      const at=s.querySelector&&s.querySelector(".mysel");
      if(at&&at.insertAdjacentHTML&&raPlan()){
        at.insertAdjacentHTML("beforebegin",raBoxHTML());
        const b=s.querySelector("#raBtn");if(b)b.onclick=raTurnOn;
        const o=s.querySelector("#raOff");if(o)o.onclick=()=>{raSetOn(false);render()};
      }
      raTick();
    }catch(e){}
    return out;
  };
}
setInterval(raTick,20e3);
// 휴대폰을 다시 켜거나 탭으로 돌아오면 바로 확인 (멈춰 있던 동안 지난 알림)
try{document.addEventListener("visibilitychange",()=>{if(!document.hidden)raTick()})}catch(e){}
