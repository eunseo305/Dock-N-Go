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
   - 브라우저 알림·화면 위 띠는 크루즈 날짜(state.cdate)가 오늘일 때만 동작
   - 코스를 못 짠 날(r.none, 예: 승선 마감 직전에 앱을 염)에도 상자는 보여 줌: 그때 알림이 제일 필요해서 (2026-12-08 사용자 제보)
     배가 떠난 뒤(출항 시각이 지난 뒤)에는 숨김
   - 📅 캘린더에 넣기 (2026-12-08 사용자 요청): 탭을 닫아도 휴대폰 캘린더가 출발 30분 전·출발 시각에 알려 줌
       .ics 파일(아이폰·삼성 캘린더·아웃룩) + 구글 캘린더 링크(알림은 구글 캘린더의 기본 알림 시간으로)
       크루즈 시각은 한국 시간이라 UTC로 바꿔 적음(raUtc) → 다른 나라 시간대 휴대폰에서도 맞는 시각에 울림
       오늘이 아니어도(미리 계획할 때) 넣을 수 있음. 코스를 바꾸면 다시 넣어야 함 (안내 문구)
   - 계산은 returnStage·raIcs(아래, 화면 없이도 돌아감. tests/cases.mjs에서 확인) */

const RA_SOON=30;   // 출발 몇 분 전에 미리 알릴지
const RA_BUF=10;    // 위치 기준으로 계산할 때 더 잡는 여유(분): 택시 잡기·길 찾기
const RA_FAR_KM=10; // 터미널에서 이보다 멀면(영도 밖) 위치는 무시
const RA_GPS_EVERY=2*60e3; // 위치 다시 받는 간격 (출발 90분 전부터만)

const RAT={
ko:{times:(lv,ab)=>`터미널로 출발 <strong>${lv}</strong> · 승선 마감 <strong>${ab}</strong>`,btn:"🔔 출발 알림 받기",test:"알림 시험",testT:"🔔 알림이 이렇게 와요",testB:"출발 30분 전과 출발 시각에 이렇게 알려 드려요.",testOk:"알림을 보냈어요. 안 보이면 휴대폰 설정에서 이 브라우저의 알림을 켜 주세요. 무음 모드에서는 소리·진동이 나지 않아요.",testFail:"알림을 띄우지 못했어요. 브라우저나 휴대폰 설정에서 이 사이트의 알림을 허용해 주세요.",on:"🔔 출발 알림 켜짐",off:"알림 끄기",
  note:"이 페이지를 열어 두면 출발 30분 전과 출발 시각에 알려 드려요. 지금 위치에서 터미널까지 걸리는 시간도 반영해요. 탭을 닫으면 울리지 않아요.",
  denied:"브라우저 알림이 꺼져 있어요. 화면 위 띠로만 알려 드려요.",
  soonT:"30분 뒤 터미널로 출발해요",goT:"지금 터미널로 출발하세요",lateT:"서둘러 주세요! 바로 택시를 타세요",pastT:"승선 마감이 지났어요",
  body:(lv,ab,how)=>`${lv}에 출발하면 승선 마감 ${ab} 전에 도착해요${how?` · 지금 위치에서 ${how}`:""}`,
  goB:(left,ab,how)=>`승선 마감 ${ab}까지 ${left}분 남았어요${how?` · 지금 위치에서 ${how}`:""}`,
  lateB:(ab,how,dep)=>`승선 마감 ${ab}${how?` · 지금 위치에서 ${how}`:""} · 출항 ${dep}`,
  pastB:dep=>`출항 ${dep} 전에 바로 터미널로 가서 직원에게 알려 주세요`,
  bar:(m,lv)=>`⏰ 터미널로 출발까지 ${m}분 (${lv})`,barGo:"⏰ 지금 터미널로 출발하세요",barLate:"⏰ 늦었어요! 바로 택시를 타세요",
  cal:"📅 캘린더에 넣기",gcal:"구글 캘린더",calNote:"캘린더에 넣으면 이 페이지를 닫아도 휴대폰이 출발 30분 전과 출발 시각에 알려 줘요. 코스를 바꾸면 다시 넣어 주세요.",
  evT:ship=>`🚢 크루즈 터미널로 출발 (${ship})`,evD:(ab,dep)=>`승선 마감 ${ab} · 출항 ${dep}. 늦을 것 같으면 바로 택시를 타세요.`,loc:"부산항국제크루즈터미널 (영도)",
  gps:"지금 위치 기준"},
en:{times:(lv,ab)=>`Head back at <strong>${lv}</strong> · All aboard <strong>${ab}</strong>`,btn:"🔔 Remind me to head back",test:"Test",testT:"🔔 This is how reminders look",testB:"We'll remind you like this 30 minutes before and when it's time to head back.",testOk:"Sent. If you don't see it, turn on notifications for this browser in your phone settings. Silent mode mutes sound and vibration.",testFail:"Couldn't show a notification. Allow notifications for this site in your browser or phone settings.",on:"🔔 Reminders on",off:"Turn off",
  note:"Keep this page open and we'll remind you 30 minutes before and when it's time to head back, based on how far you are from the terminal. Closing the tab stops reminders.",
  denied:"Browser notifications are blocked. We'll remind you with the bar at the top of the screen.",
  soonT:"Head back to the terminal in 30 min",goT:"Time to head back to the terminal",lateT:"Hurry! Take a taxi now",pastT:"All-aboard time has passed",
  body:(lv,ab,how)=>`Leave at ${lv} to be back before all-aboard at ${ab}${how?` · ${how} from where you are`:""}`,
  goB:(left,ab,how)=>`${left} min left until all-aboard at ${ab}${how?` · ${how} from where you are`:""}`,
  lateB:(ab,how,dep)=>`All-aboard ${ab}${how?` · ${how} from where you are`:""} · Departs ${dep}`,
  pastB:dep=>`Go straight to the terminal and tell the staff before departure at ${dep}`,
  bar:(m,lv)=>`⏰ Head back in ${m} min (${lv})`,barGo:"⏰ Time to head back to the terminal",barLate:"⏰ You're late! Take a taxi now",
  cal:"📅 Add to calendar",gcal:"Google Calendar",calNote:"Add it to your calendar and your phone will remind you 30 minutes before and when it's time to head back, even with this page closed. If you change the route, add it again.",
  evT:ship=>`🚢 Head back to the cruise terminal (${ship})`,evD:(ab,dep)=>`All aboard ${ab} · Departs ${dep}. If you're running late, take a taxi right away.`,loc:"Busan Port International Cruise Terminal (Yeongdo)",
  gps:"from where you are"},
ja:{times:(lv,ab)=>`ターミナルへ出発 <strong>${lv}</strong>・乗船締切 <strong>${ab}</strong>`,btn:"🔔 帰船の通知を受け取る",test:"通知テスト",testT:"🔔 通知はこのように届きます",testB:"出発30分前と出発時刻にこのようにお知らせします。",testOk:"通知を送りました。表示されない場合は、スマホの設定でこのブラウザの通知をオンにしてください。マナーモードでは音・振動は鳴りません。",testFail:"通知を表示できませんでした。ブラウザやスマホの設定でこのサイトの通知を許可してください。",on:"🔔 帰船の通知オン",off:"オフにする",
  note:"このページを開いておくと、出発30分前と出発時刻にお知らせします。現在地からターミナルまでの時間も反映します。タブを閉じると通知されません。",
  denied:"ブラウザの通知がオフです。画面上部の帯でお知らせします。",
  soonT:"30分後にターミナルへ出発します",goT:"今すぐターミナルへ出発してください",lateT:"お急ぎください！すぐにタクシーへ",pastT:"乗船締切を過ぎました",
  body:(lv,ab,how)=>`${lv}に出発すれば乗船締切${ab}までに着きます${how?`・現在地から${how}`:""}`,
  goB:(left,ab,how)=>`乗船締切${ab}まであと${left}分${how?`・現在地から${how}`:""}`,
  lateB:(ab,how,dep)=>`乗船締切${ab}${how?`・現在地から${how}`:""}・出港${dep}`,
  pastB:dep=>`出港${dep}の前に、すぐターミナルへ行き係員に伝えてください`,
  bar:(m,lv)=>`⏰ ターミナルへ出発まで${m}分（${lv}）`,barGo:"⏰ 今すぐターミナルへ出発してください",barLate:"⏰ 遅れています！すぐにタクシーへ",
  cal:"📅 カレンダーに追加",gcal:"Googleカレンダー",calNote:"カレンダーに追加すると、このページを閉じても出発30分前と出発時刻にスマホがお知らせします。コースを変えたらもう一度追加してください。",
  evT:ship=>`🚢 クルーズターミナルへ出発（${ship}）`,evD:(ab,dep)=>`乗船締切${ab}・出港${dep}。遅れそうならすぐタクシーに乗ってください。`,loc:"釜山港国際クルーズターミナル（影島）",
  gps:"現在地基準"},
zh:{times:(lv,ab)=>`出发回码头 <strong>${lv}</strong>·登船截止 <strong>${ab}</strong>`,btn:"🔔 接收返船提醒",test:"测试通知",testT:"🔔 提醒会这样显示",testB:"我们会在出发前30分钟和出发时这样提醒您。",testOk:"已发送。如果没有看到，请在手机设置中开启此浏览器的通知。静音模式下不会有声音和振动。",testFail:"无法显示通知。请在浏览器或手机设置中允许此网站的通知。",on:"🔔 返船提醒已开启",off:"关闭",
  note:"保持此页面打开，我们会在出发前30分钟和出发时提醒您，并按您当前位置到码头的时间计算。关闭标签页后不会提醒。",
  denied:"浏览器通知已关闭，将通过屏幕顶部的提示条提醒您。",
  soonT:"30分钟后出发回码头",goT:"现在请出发回码头",lateT:"请抓紧！马上打车",pastT:"已过登船截止时间",
  body:(lv,ab,how)=>`${lv}出发即可在登船截止${ab}前到达${how?`·从当前位置${how}`:""}`,
  goB:(left,ab,how)=>`距登船截止${ab}还有${left}分钟${how?`·从当前位置${how}`:""}`,
  lateB:(ab,how,dep)=>`登船截止${ab}${how?`·从当前位置${how}`:""}·离港${dep}`,
  pastB:dep=>`请在离港${dep}前立即前往码头并告知工作人员`,
  bar:(m,lv)=>`⏰ 距出发回码头还有${m}分钟（${lv}）`,barGo:"⏰ 现在请出发回码头",barLate:"⏰ 已经晚了！马上打车",
  cal:"📅 添加到日历",gcal:"Google日历",calNote:"添加到日历后，即使关闭此页面，手机也会在出发前30分钟和出发时提醒您。更改路线后请重新添加。",
  evT:ship=>`🚢 出发回邮轮码头（${ship}）`,evD:(ab,dep)=>`登船截止${ab}·离港${dep}。如果可能迟到，请马上打车。`,loc:"釜山港国际邮轮码头（影岛）",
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

/* ---------- 캘린더 (화면 없이) ----------
   ds: 크루즈 날짜 "YYYY-MM-DD", min: 그날 0시부터 분 (한국 시간) → "YYYYMMDDTHHMMSSZ" (UTC) */
function raUtc(ds,min){
  const d=new Date(Date.UTC(+ds.slice(0,4),+ds.slice(5,7)-1,+ds.slice(8,10),0,min-9*60));
  return d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
}
const raEsc=x=>String(x).replace(/\\/g,"\\\\").replace(/[;,]/g,m=>"\\"+m).replace(/\r?\n/g,"\\n");
// 한 줄 75바이트 넘으면 접기 (ICS 규칙: 다음 줄은 빈칸으로 시작). 한글은 한 글자 3바이트
function raFold(line){
  const out=[];let cur="",n=0;
  for(const ch of line){
    const b=ch.codePointAt(0)<0x80?1:ch.codePointAt(0)<0x800?2:ch.codePointAt(0)<0x10000?3:4;
    if(n+b>(out.length?74:75)){out.push(cur);cur="";n=0}
    cur+=ch;n+=b;
  }
  out.push(cur);return out.join("\r\n ");
}
// ev: {ds, id, leave, allAboard, title, desc, loc, alarm} → .ics 글. 알림: 출발 30분 전 + 출발 시각
function raIcs(ev){
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Dock and Go//Yeongdo//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT",
    `UID:yd-return-${ev.ds}-${ev.id}@yeongdoroot`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").slice(0,15)}Z`,
    `DTSTART:${raUtc(ev.ds,ev.leave)}`,`DTEND:${raUtc(ev.ds,Math.max(ev.allAboard,ev.leave+5))}`,
    `SUMMARY:${raEsc(ev.title)}`,`DESCRIPTION:${raEsc(ev.desc)}`,`LOCATION:${raEsc(ev.loc)}`];
  for(const tr of [`-PT${RA_SOON}M`,"PT0M"])L.push("BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${raEsc(ev.title)}`,`TRIGGER:${tr}`,"END:VALARM");
  L.push("END:VEVENT","END:VCALENDAR");
  return L.map(raFold).join("\r\n")+"\r\n";
}
function raGcal(ev){
  const q=new URLSearchParams({action:"TEMPLATE",text:ev.title,dates:`${raUtc(ev.ds,ev.leave)}/${raUtc(ev.ds,Math.max(ev.allAboard,ev.leave+5))}`,details:ev.desc,location:ev.loc});
  return "https://calendar.google.com/calendar/render?"+q.toString();
}
function raEvent(r){
  const T=raT(),ds=state.cdate||ymdOf(new Date());
  return {ds,id:r.c.id,leave:raLeave(r),allAboard:r.allAboard,dep:r.c.dep,ship:r.c.name,title:T.evT(r.c.name),desc:T.evD(hmD(r.allAboard),hmD(r.c.dep)),loc:T.loc};
}
// 아이폰·아이패드 (아이패드는 "Macintosh"라고 알려 오므로 터치로 구분)
const raIsIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent||"")||(/Macintosh/.test(navigator.userAgent||"")&&navigator.maxTouchPoints>1);
// 📅 버튼 주소. 아이폰 사파리는 data: 캘린더 파일을 열지 않음 (2026-12-08 사용자 제보 "아이폰에서 캘린더로 연결이 안 돼")
// → 아이폰은 중계 서버(worker/src/index.js /ics)가 text/calendar로 내려 주는 주소로 감. 그래야 "캘린더에 추가" 창이 뜸
// 서버는 문구를 받지 않고 숫자·배 이름만 받아 직접 만듦 (아무 일정이나 만들어 주는 주소가 되지 않게)
function raCalHref(ev){
  if(typeof AI_PROXY==="string"&&AI_PROXY&&raIsIOS()){
    const q=new URLSearchParams({l:state.lang,d:ev.ds,lv:ev.leave,ab:ev.allAboard,dp:ev.dep,s:ev.ship});
    // 아이폰은 📅 하나로 아이폰 캘린더에 바로 들어가서 구글 캘린더 링크는 안 보여 줌 (2026-12-08 사용자 요청: 구글 로그인이 필요해 헷갈림)
    return {href:AI_PROXY.replace(/\/+$/,"")+"/ics?"+q.toString(),download:"",gcal:""};
  }
  // 안드로이드 구글 캘린더 앱은 .ics 파일을 열지 못하는 폰이 있어서 구글 캘린더 링크를 같이 둠
  return {href:"data:text/calendar;charset=utf-8,"+encodeURIComponent(raIcs(ev)),download:`dock-and-go-${ev.ds}.ics`,gcal:raGcal(ev)};
}

/* ---------- 상태 ---------- */
const raKey=r=>`yd-ra|${state.cdate}|${r.c.id}`;
const raOn=()=>{try{return localStorage.getItem("yd-ra-on")==="1"}catch(e){return false}};
function raSetOn(v){try{v?localStorage.setItem("yd-ra-on","1"):localStorage.removeItem("yd-ra-on")}catch(e){}}
function raFired(r,stage){try{return localStorage.getItem(raKey(r)+"|"+stage)==="1"}catch(e){return false}}
function raMarkFired(r,stage){try{localStorage.setItem(raKey(r)+"|"+stage,"1")}catch(e){}}
let raGps=null,raGpsAt=0,raSw=null;

// 알림을 계산할 결과: 코스를 못 짰어도(r.none) 배가 아직 안 떠났으면 씀
function raPlan(){
  const r=typeof lastR!=="undefined"?lastR:null;
  if(!r||!r.c||!r.sim||state.ship!==r.c.id)return null;
  const now=nowMinOfCruiseDay();
  if(now!=null&&now>=r.c.dep)return null; // 배가 떠난 뒤(지난 날짜 포함)
  return r;
}
const raIsToday=()=>!state.cdate||state.cdate===ymdOf(new Date());
// 터미널로 출발할 시각 (코스를 못 짠 날은 지금 시각이라 승선 마감보다 늦을 수 있음 → 승선 마감으로)
const raLeave=r=>Math.min(r.sim.leave,r.allAboard);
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
// 띄웠으면 true. 못 띄웠으면 false → raTick이 "보냄"으로 적지 않고 다음 확인 때 다시 시도
// (2026-12-08 제보 "아무것도 안 왔어": 권한을 묻기 전에 보내려다 실패해도 보냄으로 적었고,
//  막 등록해서 아직 안 켜진 서비스 워커로 띄우다 실패하면 new Notification으로 넘어가지 않았음)
async function raNotify(title,body){
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return false;
  let shown=false;
  try{
    // 안드로이드 크롬은 new Notification을 막아서 서비스 워커로 띄움. 켜질 때까지 3초만 기다림
    const sw=navigator.serviceWorker;
    const reg=sw&&sw.ready&&await Promise.race([sw.ready,new Promise(ok=>setTimeout(()=>ok(null),3000))]);
    if(reg&&reg.active&&reg.showNotification){
      await reg.showNotification(title,{body,tag:"yd-return",renotify:true,requireInteraction:true,vibrate:[300,150,300]});shown=true;
    }
  }catch(e){}
  if(!shown)try{new Notification(title,{body,tag:"yd-return"});shown=true}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}
  return shown;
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
  if(!r||!raIsToday()){raBar(null);return}
  const now=nowMinOfCruiseDay();if(now==null)return;
  // 출발 90분 전부터 위치를 받음 (알림을 켰을 때만. 위치 권한은 버튼을 누를 때 물어봄)
  if(raOn()&&now>=raLeave(r)-90&&now<r.allAboard)raAskGps(false);
  const s=returnStage(now,{leave:raLeave(r),allAboard:r.allAboard},raGps);
  raBar(s);
  if(!raOn()||s.stage==="wait")return;
  // 한 단계는 한 번만. 늦게 앱을 열어 soon을 건너뛰고 go부터여도 go만 알림
  // 실제로 띄웠을 때만 "보냄"으로 적음 (권한을 아직 안 줬거나 실패하면 다음 확인 때 다시)
  if(raFired(r,s.stage)||raSending[s.stage])return;
  const txt=raText(s,r,raGps);if(!txt)return;
  raSending[s.stage]=true;
  raNotify(txt[0],txt[1]).then(ok=>{if(ok)raMarkFired(r,s.stage)}).catch(()=>{}).then(()=>{delete raSending[s.stage]});
}
const raSending={}; // 띄우는 중인 단계 (화면을 다시 그릴 때마다 raTick이 불려서 두 번 보내지 않게)

/* ---------- 버튼 ---------- */
function raBoxHTML(){
  const r=raPlan();if(!r)return "";
  const T=raT(),on=raOn(),denied=typeof Notification!=="undefined"&&Notification.permission==="denied";
  const today=raIsToday(),now=nowMinOfCruiseDay()??0;
  const s=returnStage(today?now:-1,{leave:raLeave(r),allAboard:r.allAboard},today?raGps:null);
  // 브라우저 알림: 오늘만. 캘린더: 출발 시각이 아직 안 지났을 때만 (지났으면 캘린더 알림이 안 울림)
  const notify=today?(on
    ?`<span class="ra-on">${T.on}</span> <button type="button" class="link" id="raTest">${T.test}</button> <button type="button" class="link" id="raOff">${T.off}</button>${raTestMsg?`<span class="ra-note ra-test" role="status">${raTestMsg==="ok"?T.testOk:T.testFail}</span>`:""}`
    :`<button type="button" class="btn ghost ra-btn" id="raBtn">${T.btn}</button>`):"";
  let cal="";
  if(!today||now<s.leave){
    const ev=raEvent(r);ev.leave=s.leave;
    const h=raCalHref(ev);
    cal=`<a class="btn ghost ra-btn" id="raCal" href="${esc(h.href)}"${h.download?` download="${esc(h.download)}"`:""}>${T.cal}</a>
    ${h.gcal?`<a class="link ra-gcal" href="${esc(h.gcal)}" target="_blank" rel="noopener">${T.gcal}</a>`:""}`;
  }
  return `<div class="ra-box" role="note"><span class="ra-times">${T.times(hmD(s.leave),hmD(r.allAboard))}</span>${notify}${cal}
    ${today?`<span class="muted ra-note">${on&&denied?T.denied:T.note}</span>`:""}${cal?`<span class="muted ra-note">${T.calNote}</span>`:""}</div>`;
}
// 알림 시험: 지금 바로 하나 띄워 봄. 결과를 버튼 밑에 보여 줌
let raTestMsg="";
async function raTestNow(){
  const T=raT();
  try{if(typeof Notification!=="undefined"&&Notification.permission==="default")await Notification.requestPermission()}catch(e){}
  raTestMsg=await raNotify(T.testT,T.testB)?"ok":"fail";
  render();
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
        const o=s.querySelector("#raOff");if(o)o.onclick=()=>{raSetOn(false);raTestMsg="";render()};
        const ts=s.querySelector("#raTest");if(ts)ts.onclick=raTestNow;
      }
      raTick();
    }catch(e){}
    return out;
  };
}
setInterval(raTick,20e3);
// 알림을 켜 둔 채로 다시 열었으면 서비스 워커를 미리 켜 둠 (등록은 한 번이면 되지만, 지워졌을 때를 위해)
try{if(raOn()&&navigator.serviceWorker&&navigator.serviceWorker.register)navigator.serviceWorker.register("sw.js").then(r=>{raSw=r},()=>{})}catch(e){}
// 휴대폰을 다시 켜거나 탭으로 돌아오면 바로 확인 (멈춰 있던 동안 지난 알림)
try{document.addEventListener("visibilitychange",()=>{if(!document.hidden)raTick()})}catch(e){}
