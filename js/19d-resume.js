/* 결과 화면 이어 보기 (2026-12-10 사용자 요청: 아이폰에서 홈 버튼을 눌렀다 돌아오거나 캘린더에 넣고 돌아오면 첫 화면으로 돌아가 있음)
   - 아이폰 사파리는 뒤로 간 페이지를 메모리에서 내렸다가 다시 열 때 새로 불러옴 → 앱이 처음부터 시작했음
   - 결과 화면을 그릴 때마다(+ 화면을 떠날 때) 이 기기(localStorage)에 고른 날짜·배·답·고친 경로를 적어 둠
   - 다시 열면 크루즈 일정을 받은 뒤(cruisesReady, js/14-start.js) 같은 날짜·배를 찾아 결과 화면으로 바로 감
   - 이어 보지 않는 경우: 24시간이 지남 · 배가 이미 떠남 · 그 배를 일정에서 못 찾음 · 불러오는 사이 손님이 벌써 다른 화면으로 감
   - 손님이 첫 화면으로 돌아가면(다시 하기 등) 지움
   - 손님이 쓴 글과 그 글에서 읽은 것(aiText·aiMood)도 적어 둠: 없으면 "오뎅 싫어"를 잊고 다시 짜서 삼진어묵이 들어갔음 (2026-12-15 사용자 제보)
   - 코스 시각은 다시 열 때 계산함: 입항 뒤면 지금 시각부터 (js/09b-now-start.js, 결과 화면을 다시 그릴 때와 같음) */
const RS_KEY="yd-resume",RS_MAX=24*3600e3;
// 저장할 것 (JSON으로 바꿀 수 있는 값만)
function rsSnap(){
  const c=typeof CRUISES!=="undefined"&&CRUISES.find(x=>x.id===state.ship);
  if(!c||!state.cdate)return null;
  return {v:1,ts:Date.now(),cdate:state.cdate,ship:state.ship,shipName:c.name,a:state.a,route:state.route||null,
    aiText:state.aiText||"",aiMood:state.aiMood||null,dwell:state.dwell||{},legMode:state.legMode||{},resTab:state.resTab||"map",aiNote:state.aiNote||"",planId:state.planId||null,crowd:typeof crowdLock!=="undefined"?crowdLock:null};
}
function rsSave(){
  if(state.screen!=="result")return;
  const s=rsSnap();if(!s)return;
  try{localStorage.setItem(RS_KEY,JSON.stringify(s))}catch(e){}
}
function rsClear(){try{localStorage.removeItem(RS_KEY)}catch(e){}}
function rsLoad(){try{return JSON.parse(localStorage.getItem(RS_KEY)||"null")}catch(e){return null}}

// 저장해 둔 것 → 이어 볼 배 id (못 쓰면 null). 크루즈 일정(ALLC)이 있어야 함
function rsPick(s,now=Date.now()){
  if(!s||s.v!==1||!s.cdate||!s.ship||!(now-s.ts<RS_MAX)||!s.a)return null;
  setCruiseDate(s.cdate);
  // 같은 날 배 순서가 바뀌었을 수 있어서 이름이 같은 배를 먼저 찾음
  const c=CRUISES.find(x=>x.id===s.ship&&x.name===s.shipName)||CRUISES.find(x=>x.name===s.shipName);
  if(!c)return null;
  const m=nowMinOfCruiseDay();
  if(m!=null&&m>=c.dep)return null; // 배가 떠난 뒤
  return c.id;
}
function rsApply(s,id){
  state.ship=id;state.a={...blankA(),...s.a};
  state.route=Array.isArray(s.route)?s.route:null;state.dwell=s.dwell||{};state.legMode=s.legMode||{};
  state.resTab=s.resTab||"map";state.aiNote=s.aiNote||"";state.aiText=s.aiText||"";state.aiMood=s.aiMood||null;
  if(typeof crowdLock!=="undefined")crowdLock=s.crowd||null; // 혼잡 분산에 쓴 값도 그대로 → 같은 코스 (js/09d-crowd.js)
  state.addAt=null;state.picking=null;state.editing=false;state.rating=0;state.fbSent=false;
  state.screen="result";
  if(typeof statsResume==="function")statsResume(s.planId); // 이용 기록도 같은 코스로 이어 씀 (js/13d-stats.js)
}

// 다시 열었을 때: 크루즈 일정을 받은 뒤, 손님이 아직 첫 화면에 있으면 이어 봄
let rsTried=false;
(function rsBoot(){
  const s=rsLoad();
  if(!s){rsTried=true;return}
  const go=()=>{
    rsTried=true;
    if(state.screen!=="home")return; // 그사이 손님이 이미 시작함
    const keepDate=state.cdate;
    const id=typeof ALLC!=="undefined"&&ALLC.length?rsPick(s):null;
    if(!id){if(keepDate)setCruiseDate(keepDate);rsClear();return}
    rsApply(s,id);render();
  };
  (typeof cruisesReady!=="undefined"&&cruisesReady?cruisesReady:Promise.resolve()).then(go,go);
})();

// 결과 화면을 그릴 때마다 저장, 첫 화면으로 가면 지움
if(typeof render==="function"){
  const rsRender=render;
  render=function(){
    const out=rsRender.apply(this,arguments);
    try{if(state.screen==="result")rsSave();else if(state.screen==="home"&&rsTried)rsClear()}catch(e){}
    return out;
  };
}
onResult({id:"resume-save",order:160,after:()=>rsSave()});
// 홈 버튼·다른 앱으로 갈 때 마지막 상태를 한 번 더 (경로를 고친 직후 등)
try{
  document.addEventListener("visibilitychange",()=>{if(document.hidden)rsSave()});
  addEventListener("pagehide",rsSave);
}catch(e){}
