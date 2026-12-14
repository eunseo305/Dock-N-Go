/* 📅 캘린더에 넣기 (2026-12-10 사용자 요청: 아이폰은 홈 화면에 추가하지 않으면 웹 푸시가 안 됨 → 캘린더 알림으로)
   - "귀선 알림 받기" 창(js/19-push.js pnOpen) 안의 버튼. 웹 푸시가 안 되는 기기(아이폰 사파리 등)에서는 맨 위에 보임
   - 일정 하나: 터미널로 출발 시각 ~ 터미널 도착 기한. 알림 둘: 출발 30분 전 + 출발 시각 (웹 푸시 soon·go와 같음)
   - 아이폰: 사파리는 페이지 안의 data: 캘린더 파일을 열지 않음 → Worker GET /ics 주소(text/calendar)로 감 (worker/src/ics.js)
     서버는 문구를 받지 않고 숫자·배 이름만 받아 직접 만듦 (아무 일정이나 만들어 주는 주소가 되지 않게)
   - 안드로이드·PC: 페이지가 만든 .ics 파일 + 구글 캘린더 링크 (구글 캘린더 앱이 .ics를 못 여는 폰이 있어서)
   - 시각은 크루즈 날짜 0시부터 분, 한국 시간. 문구는 worker/src/ics.js ICS_TEXT와 같게 맞춤 */
const CAL_T={
  ko:{cal:"📅 캘린더에 넣기",gcal:"구글 캘린더로 넣기",note:"캘린더에 넣으면 이 페이지를 닫아도 휴대폰 캘린더가 출발 30분 전과 출발 시각에 알려 줘요. 코스를 바꾸면 다시 넣어 주세요.",
    evT:s=>`🚢 크루즈 터미널로 출발 (${s})`,evD:(ab,dep)=>`터미널 도착 기한 ${ab} · 출항 ${dep}. 늦을 것 같으면 바로 택시를 타세요.`,loc:"부산항국제크루즈터미널 (영도)"},
  en:{cal:"📅 Add to calendar",gcal:"Add to Google Calendar",note:"Add it to your calendar and your phone will remind you 30 minutes before and when it's time to head back, even with this page closed. If you change the route, add it again.",
    evT:s=>`🚢 Head back to the cruise terminal (${s})`,evD:(ab,dep)=>`Be at the terminal by ${ab} · Departs ${dep}. If you're running late, take a taxi right away.`,loc:"Busan Port International Cruise Terminal (Yeongdo)"},
  ja:{cal:"📅 カレンダーに追加",gcal:"Googleカレンダーに追加",note:"カレンダーに追加すると、このページを閉じても出発30分前と出発時刻にスマホのカレンダーがお知らせします。コースを変えたらもう一度追加してください。",
    evT:s=>`🚢 クルーズターミナルへ出発（${s}）`,evD:(ab,dep)=>`ターミナル到着期限${ab}・出港${dep}。遅れそうならすぐタクシーに乗ってください。`,loc:"釜山港国際クルーズターミナル（影島）"},
  zh:{cal:"📅 添加到日历",gcal:"添加到Google日历",note:"添加到日历后，即使关闭此页面，手机日历也会在出发前30分钟和出发时提醒您。更改路线后请重新添加。",
    evT:s=>`🚢 出发回邮轮码头（${s}）`,evD:(ab,dep)=>`最晚抵达码头时间${ab}·离港${dep}。如果可能迟到，请马上打车。`,loc:"釜山港国际邮轮码头（影岛）"}};
const calT=()=>CAL_T[state.lang]||CAL_T.en;
const CAL_SOON=30; // 출발 몇 분 전에 먼저 알릴지 (js/19-return-alert.js RA_SOON과 같음)

// 크루즈 날짜 ds의 0시부터 min분 (한국 시간) → 20270101T071000Z
const calUtc=(ds,min)=>new Date(Date.UTC(+ds.slice(0,4),+ds.slice(5,7)-1,+ds.slice(8,10),0,min-9*60)).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
const calEsc=x=>String(x).replace(/\\/g,"\\\\").replace(/[;,]/g,m=>"\\"+m).replace(/\r?\n/g,"\\n");
// 한 줄 75바이트 넘으면 접기 (다음 줄은 빈칸으로 시작)
function calFold(line){
  const out=[];let cur="",n=0;
  for(const ch of line){
    const c=ch.codePointAt(0),b=c<0x80?1:c<0x800?2:c<0x10000?3:4;
    if(n+b>(out.length?74:75)){out.push(cur);cur="";n=0}
    cur+=ch;n+=b;
  }
  out.push(cur);return out.join("\r\n ");
}
// 지금 결과의 일정 → {ds, leave, ab, dep, ship} 또는 null (raPlan: 배가 떠났으면 null)
function calEvent(){
  const r=typeof raPlan==="function"?raPlan():null;
  if(!r)return null;
  return {ds:state.cdate||ymdOf(new Date()),leave:raLeave(r),ab:r.allAboard,dep:r.c.dep,ship:r.c.name};
}
function calIcs(ev){
  const T=calT(),title=T.evT(ev.ship);
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Dock and Go//Yeongdo//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT",
    `UID:yd-return-${ev.ds}-${ev.leave}@yeongdoroot`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").slice(0,15)}Z`,
    `DTSTART:${calUtc(ev.ds,ev.leave)}`,`DTEND:${calUtc(ev.ds,Math.max(ev.ab,ev.leave+5))}`,
    `SUMMARY:${calEsc(title)}`,`DESCRIPTION:${calEsc(T.evD(hmD(ev.ab),hmD(ev.dep)))}`,`LOCATION:${calEsc(T.loc)}`];
  for(const tr of [`-PT${CAL_SOON}M`,"PT0M"])L.push("BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${calEsc(title)}`,`TRIGGER:${tr}`,"END:VALARM");
  L.push("END:VEVENT","END:VCALENDAR");
  return L.map(calFold).join("\r\n")+"\r\n";
}
function calGcal(ev){
  const T=calT();
  const q=new URLSearchParams({action:"TEMPLATE",text:T.evT(ev.ship),dates:`${calUtc(ev.ds,ev.leave)}/${calUtc(ev.ds,Math.max(ev.ab,ev.leave+5))}`,details:T.evD(hmD(ev.ab),hmD(ev.dep)),location:T.loc});
  return "https://calendar.google.com/calendar/render?"+q.toString();
}
// 버튼 주소: 아이폰은 Worker /ics, 그 밖에는 페이지가 만든 파일 + 구글 캘린더 링크
function calHref(ev){
  if(typeof AI_PROXY==="string"&&AI_PROXY&&pnIOS()){
    const q=new URLSearchParams({l:state.lang,d:ev.ds,lv:ev.leave,ab:ev.ab,dp:ev.dep,s:ev.ship});
    return {href:AI_PROXY.replace(/\/+$/,"")+"/ics?"+q.toString(),download:"",gcal:""};
  }
  return {href:"data:text/calendar;charset=utf-8,"+encodeURIComponent(calIcs(ev)),download:`dock-and-go-${ev.ds}.ics`,gcal:calGcal(ev)};
}
// 창 안에 넣을 HTML (일정이 없으면 "")
function calBlockHTML(){
  const ev=calEvent();if(!ev)return "";
  const T=calT(),h=calHref(ev);
  return `<div class="pn-cal"><a class="btn pn-cal-btn" href="${esc(h.href)}"${h.download?` download="${esc(h.download)}"`:""}>${esc(T.cal)}</a>`
    +(h.gcal?`<a class="link pn-gcal" href="${esc(h.gcal)}" target="_blank" rel="noopener">${esc(T.gcal)}</a>`:"")
    +`<p class="pn-cal-note muted">${esc(T.note)}</p></div>`;
}
