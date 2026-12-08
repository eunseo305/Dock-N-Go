/* 다음 장소 출발 10분 전 알림 + 휴대폰 캘린더에 넣기
   (2026-12-08 사용자 요청: "10시~11시 머물면 10:50에 '곧 다음 장소로 출발해야 해요!' 알림")
   - 🔔 알림 켜기: 앱 화면을 켜 두면, 장소를 떠날 시각 10분 전에 화면 위 안내창 + 진동 + 소리
                 마지막 장소에서는 "곧 크루즈터미널로 돌아가야 해요!"
                 웹앱이라 화면이 꺼지거나 다른 앱을 쓰는 중에는 울리지 않을 수 있음
   - 📅 캘린더에 넣기: 장소마다 "출발 10분 전" 일정 + 알림이 든 .ics 파일을 만들어 줌
                 휴대폰 캘린더가 알려 주므로 화면이 꺼져 있어도 옴
   - 시각은 코스 계산 결과(lastR.sim.stops: 도착 at, 머무는 시간 dw)를 그대로 씀 → 일정을 고치면 알림도 따라 바뀜
   - 크루즈 날짜(state.cdate, 없으면 오늘) 기준. 그날이 아니면 울리지 않음
   붙이는 법: index.html 에서 12f-tl-hours.js 아래에 <script src="js/19-alarm.js"></script> */

const ALARM_BEFORE=10; // 몇 분 전에 알릴지
const ALARM_T={
ko:{on:"🔔 출발 알림 켜기",off:"🔔 출발 알림 끄기",cal:"📅 캘린더에 넣기",
 note:"앱 화면을 켜 두면 장소를 떠나기 10분 전에 알려 드려요. 화면이 꺼져도 받으려면 캘린더에 넣어 주세요.",
 next:(t,n)=>`다음 알림 ${t} · ${n}`,notDay:"크루즈 날에 앱을 켜 두면 울려요.",done:"오늘 남은 알림이 없어요.",
 go:"곧 다음 장소로 출발해야 해요!",back:"곧 크루즈터미널로 돌아가야 해요!",
 leg:(a,b,t)=>`${a} → ${b} · ${t} 출발`,term:"크루즈터미널",close:"닫기",
 calTitle:"영도 코스 출발 알림",calSaved:"캘린더 파일을 받았어요. 파일을 열면 일정과 알림이 들어가요."},
en:{on:"🔔 Turn on departure alerts",off:"🔔 Turn off departure alerts",cal:"📅 Add to calendar",
 note:"Keep the app open and we'll alert you 10 minutes before you need to leave each stop. To get alerts with the screen off, add it to your calendar.",
 next:(t,n)=>`Next alert ${t} · ${n}`,notDay:"Alerts ring on your cruise day while the app is open.",done:"No more alerts today.",
 go:"Time to head to your next stop soon!",back:"Time to head back to the cruise terminal soon!",
 leg:(a,b,t)=>`${a} → ${b} · leave at ${t}`,term:"Cruise terminal",close:"Close",
 calTitle:"Yeongdo course departure alerts",calSaved:"Calendar file downloaded. Open it to add the schedule and alerts."},
ja:{on:"🔔 出発通知をオン",off:"🔔 出発通知をオフ",cal:"📅 カレンダーに追加",
 note:"アプリの画面を開いておくと、各場所を出る10分前にお知らせします。画面オフでも受け取るにはカレンダーに追加してください。",
 next:(t,n)=>`次の通知 ${t} · ${n}`,notDay:"クルーズ当日にアプリを開いておくと鳴ります。",done:"今日の残りの通知はありません。",
 go:"まもなく次の場所へ出発です！",back:"まもなくクルーズターミナルへ戻る時間です！",
 leg:(a,b,t)=>`${a} → ${b} · ${t} 出発`,term:"クルーズターミナル",close:"閉じる",
 calTitle:"影島コース 出発通知",calSaved:"カレンダーファイルを保存しました。開くと日程と通知が追加されます。"},
zh:{on:"🔔 开启出发提醒",off:"🔔 关闭出发提醒",cal:"📅 加入日历",
 note:"保持应用画面开启，我们会在离开每个地点前10分钟提醒您。熄屏也想收到提醒，请加入日历。",
 next:(t,n)=>`下次提醒 ${t} · ${n}`,notDay:"在邮轮当天开着应用就会提醒。",done:"今天没有剩余提醒了。",
 go:"马上要出发去下一个地点了！",back:"马上要返回邮轮码头了！",
 leg:(a,b,t)=>`${a} → ${b} · ${t} 出发`,term:"邮轮码头",close:"关闭",
 calTitle:"影岛路线出发提醒",calSaved:"已下载日历文件。打开即可加入行程和提醒。"}
};
const alarmL=()=>ALARM_T[state.lang]||ALARM_T.en;
const alarmName=p=>String(typeof p.name==="string"?p.name:(p.name?.[state.lang]||p.name?.en||p.name?.ko||"")).split(/[(（]/)[0].trim();
const alarmHm=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};

// 장소마다 알림 하나: 떠날 시각 d(분)와 다음 장소 이름
function alarmList(){
  const st=(typeof lastR!=="undefined"&&lastR?.sim?.stops)||[],T=alarmL();
  return st.map((s,i)=>{
    const d=s.at+s.dw,last=i===st.length-1;
    return {key:(state.cdate||"")+"|"+i+"|"+s.p.id+"|"+d,d,at:d-ALARM_BEFORE,last,
      from:alarmName(s.p),to:last?T.term:alarmName(st[i+1].p)};
  });
}
const alarmNow=()=>typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;

/* ---------- ① 앱 안 알림 ---------- */
let alarmOn=false,alarmAudio=null;
try{alarmOn=localStorage.getItem("yd_alarm")==="1"}catch(e){}
const alarmFired=new Set();
function alarmBeep(){
  if(!alarmAudio)return;
  try{
    if(alarmAudio.state==="suspended")alarmAudio.resume();
    [0,0.35,0.7].forEach(t=>{
      const o=alarmAudio.createOscillator(),g=alarmAudio.createGain(),s=alarmAudio.currentTime+t;
      o.frequency.value=880;g.gain.setValueAtTime(0.0001,s);g.gain.exponentialRampToValueAtTime(0.3,s+0.02);g.gain.exponentialRampToValueAtTime(0.0001,s+0.25);
      o.connect(g).connect(alarmAudio.destination);o.start(s);o.stop(s+0.3);
    });
  }catch(e){}
}
function alarmShow(a){
  const T=alarmL();
  document.getElementById("alarmToast")?.remove();
  document.body.insertAdjacentHTML("beforeend",`<div id="alarmToast" role="alert"><b>⏰ ${esc(a.last?T.back:T.go)}</b><span>${esc(T.leg(a.from,a.to,alarmHm(a.d)))}</span><button type="button">${esc(T.close)}</button></div>`);
  document.querySelector("#alarmToast button").onclick=()=>document.getElementById("alarmToast")?.remove();
  try{navigator.vibrate?.([300,150,300,150,300])}catch(e){}
  alarmBeep();
}
function alarmTick(){
  if(!alarmOn)return;
  const now=alarmNow();if(now==null)return;
  alarmList().forEach(a=>{
    if(now>=a.at&&now<a.d&&!alarmFired.has(a.key)){alarmFired.add(a.key);alarmShow(a)}
  });
  alarmHint();
}
setInterval(alarmTick,20000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)alarmTick()});

function alarmHint(){
  const el=document.getElementById("alarmHint");if(!el)return;
  const T=alarmL();
  if(!alarmOn){el.textContent=T.note;return}
  const now=alarmNow(),L=alarmList();
  if(now==null||now<0||now>=1440*2){el.textContent=T.notDay;return}
  const n=L.find(a=>a.d>now);
  el.textContent=n?T.next(alarmHm(n.at),n.from):T.done;
}

/* ---------- ③ 캘린더 파일 (.ics) ---------- */
function alarmIcs(){
  const T=alarmL(),L=alarmList();
  const day=state.cdate?new Date(state.cdate+"T00:00:00+09:00"):(()=>{const t=new Date(Date.now()+9*36e5);return new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate())-9*36e5)})();
  const utc=m=>new Date(+day+m*6e4).toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const txt=s=>String(s).replace(/\\/g,"\\\\").replace(/[,;]/g,c=>"\\"+c).replace(/\n/g,"\\n");
  const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const ev=L.map((a,i)=>{
    const title=a.last?T.back:T.go;
    return ["BEGIN:VEVENT",`UID:yeongdo-${stamp}-${i}@yeongdoroot`,`DTSTAMP:${stamp}`,`DTSTART:${utc(a.at)}`,`DTEND:${utc(a.d)}`,
      `SUMMARY:${txt(title)}`,`DESCRIPTION:${txt(T.leg(a.from,a.to,alarmHm(a.d)))}`,`LOCATION:${txt(a.from)}`,
      "BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${txt(title)}`,"TRIGGER:PT0M","END:VALARM","END:VEVENT"].join("\r\n");
  });
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//yeongdoroot//course//KO","CALSCALE:GREGORIAN","METHOD:PUBLISH",`X-WR-CALNAME:${txt(T.calTitle)}`,...ev,"END:VCALENDAR"].join("\r\n")+"\r\n";
}
function alarmDownload(){
  if(!alarmList().length)return;
  const blob=new Blob([alarmIcs()],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=`yeongdo-course-${state.cdate||"today"}.ics`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  const el=document.getElementById("alarmHint");if(el)el.textContent=alarmL().calSaved;
}

/* ---------- 일정 탭에 버튼 붙이기 ---------- */
if(typeof renderResult==="function"){
  const renderResultAlarm=renderResult;
  renderResult=function(s,a){
    renderResultAlarm(s,a);
    // 자리: 지도·일정·맛집·맞춤 탭 줄(#rtabs) 바로 밑 → 어느 탭에서든 보임 (2026-12-08 사용자 요청)
    const tabs=document.getElementById("rtabs");
    if(!tabs||document.getElementById("alarmBar")||!alarmList().length)return;
    const T=alarmL();
    tabs.insertAdjacentHTML("afterend",`<div id="alarmBar"><div class="alarm-btns"><button type="button" class="btn ghost" id="alarmToggle" aria-pressed="${alarmOn}">${esc(alarmOn?T.off:T.on)}</button><button type="button" class="btn ghost" id="alarmCal">${esc(T.cal)}</button></div><p class="muted" id="alarmHint"></p></div>`);
    document.getElementById("alarmToggle").onclick=e=>{
      alarmOn=!alarmOn;
      try{localStorage.setItem("yd_alarm",alarmOn?"1":"0")}catch(x){}
      // 소리는 손님이 누른 순간에 준비해 둬야 나중에 울릴 수 있음 (휴대폰 브라우저 규칙)
      if(alarmOn&&!alarmAudio){try{alarmAudio=new (window.AudioContext||window.webkitAudioContext)()}catch(x){}}
      e.currentTarget.setAttribute("aria-pressed",alarmOn);e.currentTarget.textContent=alarmOn?alarmL().off:alarmL().on;
      alarmTick();alarmHint();
    };
    document.getElementById("alarmCal").onclick=alarmDownload;
    alarmHint();
  };
  document.head.insertAdjacentHTML("beforeend",`<style>
#alarmBar{margin:-12px 0 0} /* main 의 칸 사이 간격 18px 을 당겨서 탭 줄과 6px 만 띄움 */
#alarmBar .alarm-btns{display:flex;gap:8px;flex-wrap:wrap}
#alarmBar .btn{flex:1 1 auto;padding:11px 14px;min-height:44px;font-size:15px}
#alarmBar #alarmToggle[aria-pressed="true"]{background:var(--sea);color:#fff;border-color:var(--sea)}
#alarmBar #alarmHint{margin:6px 2px 0;font-size:13px}
#alarmToast{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9999;width:min(92vw,420px);background:var(--buoy,#e0442d);color:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:4px}
#alarmToast b{font-size:17px}
#alarmToast span{font-size:14px}
#alarmToast button{align-self:flex-end;margin-top:4px;background:#fff;color:var(--buoy,#e0442d);border:0;border-radius:10px;padding:8px 14px;font-weight:700;font-size:14px;cursor:pointer}
</style>`);
}

/* ---------- 휴대폰 시험용 배 (주소 뒤에 ?alarmtest 를 붙였을 때만) ----------
   (2026-12-08 사용자 요청: 오늘 휴대폰으로 알림을 시험하고 싶음. 오늘은 실제 입항 배가 없음)
   오늘 "1시간 전 입항 · 22:00 출항"인 배를 하나 넣고 오늘 날짜를 고름 → 코스가 지금 시각부터 짜여서 알림을 바로 시험할 수 있음
   + 임시 시간표: 2026-12-21까지 매일 09:00~22:00 머무는 "DUMMY CRUISE (임시)"
   ?alarmtest 가 없으면 아무것도 하지 않음 (손님 화면에는 안 보임) */
if(/[?&]alarmtest\b/.test(location.search)&&typeof loadCruises==="function"){
  const loadCruisesAlarm=loadCruises;
  loadCruises=async function(){
    await loadCruisesAlarm();
    const now=new Date();now.setSeconds(0,0);
    // 출항은 오늘 22:00 (2026-12-08 사용자 요청). 19시가 넘어 열면 코스 짤 시간이 없으므로 그때만 지금+8시간
    const at22=new Date(now.getFullYear(),now.getMonth(),now.getDate(),22,0);
    ALLC.push({name:"ALARM TEST (시험용)",a:new Date(+now-60*6e4),d:at22-now>=3*60*6e4?at22:new Date(+now+8*60*6e4),pax:1000});
    // 임시 시간표: 2026-12-21까지 매일 09:00 입항 · 22:00 출항 (2026-12-08 사용자 요청)
    for(let d=new Date(now.getFullYear(),now.getMonth(),now.getDate());d<=new Date(2026,11,21);d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))
      ALLC.push({name:"DUMMY CRUISE (임시)",a:new Date(d.getFullYear(),d.getMonth(),d.getDate(),9,0),d:new Date(d.getFullYear(),d.getMonth(),d.getDate(),22,0),pax:2000});
    ALLC.sort((x,y)=>x.a-y.a);
    setCruiseDate(ymdOf(now));
    if(state.screen==="q")render();
  };
}
