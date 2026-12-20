/* ---------- "맞춤" 탭 기능을 "맛집" 탭으로 옮김 ----------
   담당: 황민수 (2026-12-09 사용자 요청: 맛집과 맞춤이 많이 겹쳐서 맞춤 탭을 없애고,
         맛집에서 가게를 고르면 코스를 짤 수 있게)
   - 탭 줄에서 "✋ 맞춤"을 뺌 (TAB_KEYS에서 "my"만 지움)
     · js/16-custom.js 등 맞춤 파일은 지우지 않음: 일정 탭의 머무는 시간 막기(myDwellBlocked),
       코스 순서 짜기(myOrder), 문구(custT)를 여기서도 그대로 씀
   - 맛집 탭: 가게 카드나 "＋ 고르기"를 누르면 골라짐/풀림 (state.myPick, 맞춤 탭과 같은 칸)
     하나라도 고르면 목록 아래에 "고른 곳 n곳 · 모두 해제 · 이 장소들로 일정 만들기" 막대가 뜸
   - "이 장소들로 일정 만들기": 맞춤 탭과 똑같이, 고른 곳만으로 터미널에 가장 빨리 돌아오는 순서로 새 일정을 짬
   - 원래의 "＋ 경로에 추가"(지금 코스에 한 곳 더하기) 버튼은 "＋ 고르기"로 바뀜
     이미 코스에 있는 가게도 고를 수 있음 (새 일정을 짜니까). 크루즈 날짜에 쉬는 가게는 그대로 "이날 휴무"
   - 광고(노란 칸, js/10-map.js ADS 시연용 가상 가게)도 "지도에서 보기" 옆에 "＋ 고르기" (2026-12-09 사용자 요청)
     · 고르면 '내가 추가한 곳'(state.customPlaces)으로 저장, id는 "ad_"+광고 id. 영업시간 정보는 없음
   - 맛집 탭 출처 줄 아래 설명 한 줄 (2026-12-09 사용자 문구: "가고 싶은 가게 혹은 장소를 고르기로 담아 나만의 코스를 만들어 보세요")
   - 기존 파일은 고치지 않고 foodHTML·wireFood를 감쌈 (js/11e-food-addr-en.js도 foodHTML을 감싸므로 그보다 뒤에 불러야 함)
   - 되돌리려면 index.html에서 이 파일 줄만 지우면 됨 (맞춤 탭이 다시 나옴)

   붙이는 법
   - index.html 에서 14-start.js 바로 위에 <script src="js/16e-food-pick.js"></script> */

// 1) 탭 줄에서 맞춤 탭 빼기 (TAB_KEYS는 const 배열이라 안의 "my"만 지움. tab-my 칸은 늘 숨겨진 채로 남음)
(function(){const i=TAB_KEYS.indexOf("my");if(i>=0)TAB_KEYS.splice(i,1)})();

const FPICKT={
ko:{pick:"＋ 고르기",on:"✓ 골랐어요",aria:n=>`${n} 고르기`,hint:"가고 싶은 가게 혹은 장소를 고르기로 담아 나만의 코스를 만들어 보세요"},
en:{pick:"＋ Pick",on:"✓ Picked",aria:n=>`Pick ${n}`,hint:"Pick the shops and places you'd like to visit to make your own course"},
ja:{pick:"＋ 選ぶ",on:"✓ 選びました",aria:n=>`${n}を選ぶ`,hint:"行きたいお店や場所を「選ぶ」で集めて、自分だけのコースを作ってみましょう"},
zh:{pick:"＋ 选择",on:"✓ 已选",aria:n=>`选择${n}`,hint:"用“选择”挑出想去的店铺或地点，打造你的专属路线"}};
const fpickT=()=>FPICKT[state.lang]||FPICKT.en;

// 광고 가게 (id "ad_ad1" …)
const FP_AD="ad_";
const fpAd=id=>String(id).startsWith(FP_AD)?ADS.find(a=>a.id===id.slice(FP_AD.length))||null:null;
// 광고 가게를 동선 장소로 저장 (js/11-food.js foodPlace와 같은 모양)
function fpAdPlace(a){
  const id=FP_AD+a.id,LS=Object.keys(FT),cafe=a.cat==="cafe";
  const name=Object.fromEntries(LS.map(k=>[k,adName(a,k)]));
  let p=state.customPlaces.find(q=>q.id===id);
  if(!p){
    p={id,zone:"C",seq:0,dwell:cafe?40:60,tags:[],stairs:false,meal:!cafe,custom:true,food:true,ll:a.ll.slice(),
      name,d:Object.fromEntries(LS.map(k=>[k,(ADT[k]||ADT.en).cat[a.cat]||""]))};
    state.customPlaces.push(p);saveCustom();
  }else if(JSON.stringify(p.name)!==JSON.stringify(name)){
    // 예전에 저장한 곳은 이름을 새로 읽음 (2026-12-09 일본어·중국어 이름을 더하기 전에 영어로 저장된 것)
    p.name=name;saveCustom();
  }
  COORD[id]=p.ll;return p;
}

// 골라진 가게 카드 모양 (맞춤 탭 .mypick과 같은 파란 테두리)
(function(){
  const st=document.createElement("style");
  st.textContent=`#foodSec li.fd[data-fpick-li]{cursor:pointer}
#foodSec li.fd.fpon{outline:1.5px solid var(--sea);outline-offset:0;border-radius:12px;padding:12px;margin:4px -12px;border-top-color:transparent} /* 2026-12-11 사용자 요청: 테두리 안 여백을 사방 똑같이(글이 왼쪽에 붙어 보이던 것), 고른 가게가 연달아 있어도 테두리가 안 겹치게 (글 위치는 그대로) */
#foodSec li.fd.fpon .fph{top:12px;right:12px}
#foodSec li.fd.fpon+li.fd{border-top-color:transparent}
#foodSec li.fd.fpon:not(.fdad){background:#f4f9ff}
#foodSec .fphint{margin-top:-4px;color:var(--sea);font-weight:600}
#foodSec .fadd.fpick[aria-pressed="false"]{color:var(--sea);background:transparent}
#foodSec .fpickbar{margin-top:14px;z-index:5;bottom:var(--bar-h,84px)} /* 아래 버튼 줄 바로 위에 붙임: 사이로 목록이 비쳐 겹쳐 보이던 것 (2026-12-11, --bar-h는 js/12d-map-sticky.js) */`;
  document.head.appendChild(st);
})();

// 2) 맛집 목록 그리기: "＋ 경로에 추가" → "＋ 고르기", 아래에 고른 곳 막대
const fpBaseHTML=foodHTML;
foodHTML=function(r){
  if(!state.myPick)state.myPick=[];
  state.myPick=state.myPick.filter(id=>!myOffPick(id)); // 크루즈 날짜를 바꿔 쉬는 날이 된 가게는 뺌
  // 이미 코스에 있는 가게도 고를 수 있게, 그리는 동안만 "코스에 없음"으로 봄
  const keep=foodInRoute;let html;
  foodInRoute=()=>false;
  try{html=fpBaseHTML(r)}finally{foodInRoute=keep}
  const P=fpickT();
  // 화면 읽기 프로그램용 이름표도 "○○ 경로에 추가" → "○○ 고르기" (가게 이름은 화면 언어로)
  html=html.replace(/<button type="button" class="fadd" data-fadd="([^"]+)" aria-label="([^"]*)">[^<]*<\/button>/g,(m,id,al)=>{
    const on=state.myPick.includes(id),f=FOOD.find(x=>x.ll&&foodPid(x)===id);
    const lbl=f?esc(P.aria(foodNameL(f,state.lang))):al;
    return `<button type="button" class="fadd fpick" data-fpick="${id}" aria-pressed="${on}" aria-label="${lbl}">${on?P.on:P.pick}</button>`;
  });
  // 광고 가게: "＋ 고르기"를 "지도에서 보기" 앞(맨 왼쪽)에. 다른 가게(＋ 고르기 · 네이버 지도)와 같은 순서 (2026-12-09 사용자 요청)
  html=html.replace(/(<button type="button" class="fadd" data-adgo="([^"]+)">[^<]*<\/button>)/g,(m,btn,aid)=>{
    const a=ADS.find(v=>v.id===aid);if(!a)return m;
    const id=FP_AD+aid,on=state.myPick.includes(id);
    return `<button type="button" class="fadd fpick" data-fpick="${id}" aria-pressed="${on}" aria-label="${esc(P.aria(adName(a,state.lang)))}">${on?P.on:P.pick}</button>${btn}`;
  });
  // 출처 줄 바로 아래 설명 한 줄
  html=html.replace(/<p class="muted">[\s\S]*?<\/p>/,m=>`${m}<p class="muted fphint">${esc(P.hint)}</p>`);
  return html+fpBarHTML();
};

// 고른 곳이 하나라도 있으면 막대를 띄움 (문구는 맞춤 탭 것 그대로: js/16-custom.js CUSTT)
function fpBarHTML(){
  const L=state.lang,M=custT(),n=state.myPick.filter(id=>fpAd(id)||myFind(id,L)).length;
  if(!n)return "";
  return `<div class="mybar fpickbar" role="status"><b>${M.picked(n)}</b>
  <div class="myact"><button type="button" class="link" id="fpClear">${M.clear}</button><button type="button" class="btn" id="fpBuild">${M.build}</button></div></div>`;
}

// 3) 누르면 고르기/풀기, 일정 만들기
// 화면이 움직이지 않게 다시 그림 (wireFood의 분류 버튼과 같은 방식)
function fpRedraw(r,focusSel){
  const sec=document.getElementById("foodSec");if(!sec)return;
  const y=window.scrollY,x=sec.querySelector(".fcats")?.scrollLeft||0;
  sec.style.minHeight=sec.offsetHeight+"px";
  sec.innerHTML=foodHTML(r);wireFood(r);
  const row=sec.querySelector(".fcats");if(row)row.scrollLeft=x;
  window.scrollTo(0,y);
  if(focusSel)sec.querySelector(focusSel)?.focus({preventScroll:true});
}
function fpToggle(r,id){
  const i=state.myPick.indexOf(id);
  if(i<0)state.myPick.push(id);else state.myPick.splice(i,1);
  fpRedraw(r,`[data-fpick="${id}"]`);
}
const fpBaseWire=wireFood;
wireFood=function(r){
  fpBaseWire(r);
  const sec=document.getElementById("foodSec");if(!sec)return;
  sec.querySelectorAll("[data-fpick]").forEach(b=>{
    const id=b.dataset.fpick,li=b.closest("li.fd");
    b.onclick=e=>{e.stopPropagation();fpToggle(r,id)};
    // 가게 카드 아무 곳이나 눌러도 골라짐 (네이버 지도 링크·다른 버튼은 원래대로)
    if(li){
      li.dataset.fpickLi="1";li.classList.toggle("fpon",state.myPick.includes(id));
      li.onclick=e=>{if(e.target.closest("a,button"))return;fpToggle(r,id)};
    }
  });
  const c=document.getElementById("fpClear");
  if(c)c.onclick=()=>{state.myPick=[];fpRedraw(r)};
  const go=document.getElementById("fpBuild");
  if(go)go.onclick=()=>{
    // js/16-custom.js wireMy의 "이 장소들로 일정 만들기"와 같은 순서
    const L=state.lang;
    const picks=state.myPick.filter(id=>!myOffPick(id)).map(id=>{const a=fpAd(id);if(a)return fpAdPlace(a);const f=FOOD.find(x=>x.ll&&foodPid(x)===id);return f?foodPlace(f):myFind(id,L)}).filter(Boolean);
    if(!picks.length)return;
    state.route=myOrder(picks,r.start).map(p=>p.id);
    state.dwell={};state.legMode={};state.addAt=null;state.resTab="tl";
    renderResult(document.getElementById("screen"),document.getElementById("actions"));
    document.getElementById("rtabs")?.scrollIntoView({block:"start"});
  };
};
