/* 공통 상태(state)와 도구 함수, 언어 버튼, 화면 전환(render), 첫 화면
   담당: ② 화면 */

const blankA=()=>({nat:null,comp:null,care:false,interests:[],weather:null});
// 동행(state.a.comp) = 누구랑: solo 혼자 · couple 커플·부부 · friends 친구 · family 가족(아이와 함께) · fam 가족(어른끼리)
// 배려(state.a.care) = 천천히 다녀야 하는 분(노약자·장애인·휠체어)이 있는지. 누구랑과 따로 켜고 끔 (2026-12-03 사용자 요청:
//   노약자·장애인은 친구·혼자·부부와도 올 수 있음). 예전 값 care(노약자)·both(노약자+아이)는 AI 읽기 중간값과 이용 기록에만 씀
const MIXV=["family","fam"];
const hasCare=c=>c==="care"||c==="both", hasKids=c=>c==="family"||c==="both";
// 지금 고른 답에 배려가 켜져 있는지 (코스 계산·이동수단·안내 팝업이 씀)
const careOn=(a=state.a)=>!!(a&&(a.care||hasCare(a.comp)));
// 예전 한 칸 값(care·both)을 누구랑 + 배려로 나눔. who = 글에서 찾은 다른 동행(친구·커플 등), 없으면 가족
function splitComp(c,who){
  if(c==="both")return {comp:"family",care:true};
  if(c==="care")return {comp:who&&!hasCare(who)?(who==="family"?"family":who):"fam",care:true};
  return {comp:c||null,care:false};
}
// 이용 기록(관리자 통계)용 한 칸 값: 관리자 DB가 아직 예전 칸 하나라서 배려가 켜져 있으면 care·both로 보냄
const compLog=(a=state.a)=>a.care?(hasKids(a.comp)?"both":"care"):a.comp;
let state={resTab:"map",foodCat:"all",foodMore:false,mapFull:false,photosOn:false,photoBig:null,adsOn:true,adSel:null,lang:detectLang(),screen:"home",q:0,a:blankA(),ship:null,rating:0,aiText:"",aiNote:"",aiBusy:false,aiMsg:"",aiFollow:null,fbSent:false,route:null,customPlaces:[],picking:null,addAt:null,editing:false};
// route: 사용자가 고친 경로(장소 id 순서). null이면 자동 추천 경로
// customPlaces: 사용자가 지도에서 직접 찍어 추가한 장소. picking: 위치 찍는 중인 장소 {name,dwell,at}
// addAt: 일정에서 '＋ 여기에 추가'를 펼친 자리 (null이면 닫힘)

// 언어: 주소 끝 ?lang=ko > 앱에서 고른 언어 > 휴대폰 언어 (규칙은 js/00-splash.js ydLang, 로딩 화면과 같이 씀)
function detectLang(){return ydLang()}
const t=()=>T[state.lang];
const hm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const crowdOf=p=>p>=3000?"high":p>=2000?"mid":"low";
const won=n=>"₩"+n.toLocaleString("ko-KR");

function loadReviews(){try{return JSON.parse(localStorage.getItem("yd-reviews")||"[]")}catch(e){return[]}}
function saveReview(r){try{const a=loadReviews();a.unshift(r);localStorage.setItem("yd-reviews",JSON.stringify(a.slice(0,30)))}catch(e){}}

function renderLang(){
  const bar=document.getElementById("langBar");
  bar.innerHTML=LANGS.map(([k,l])=>`<button type="button" id="lang-${k}" aria-pressed="${state.lang===k}" data-l="${k}">${l}</button>`).join("");
  bar.querySelectorAll("button").forEach(b=>b.onclick=()=>{state.lang=b.dataset.l;ydSaveLang(state.lang);render()});
  // 로고 글자: 뒷단어(루트·Route·ルート·路线)만 <b>로 감싸 파란색으로 칠함 (css/skin-a.css)
  const bt=t().brand,bm=bt.match(/^(.*[\s島岛])(.+)$/);
  document.getElementById("brandText").innerHTML=bm?`${esc(bm[1])}<b>${esc(bm[2])}</b>`:esc(bt);
  document.documentElement.lang=state.lang==="zh"?"zh-CN":state.lang;
}

const QUESTIONS=["comp","ship","interests"];  // 나라(nat)·연령(age)·날씨(weather) 질문은 뺌. weather가 비어 있으면 맑음으로 계산

function render(){
  // 결과 화면은 실제 길 거리(route-dist.json)를 다 받은 뒤 그림 (js/05-travel.js loadDist)
  if(state.screen==="result"&&RDIST===undefined){loadDist().then(render);return}
  parkNaverMap(); // 화면을 바꾸기 전에 지도 상자를 보관함으로 옮김
  renderLang();
  document.documentElement.dataset.screen=state.screen; // 화면별 CSS용 (첫 화면 한 화면에 맞추기: css/skin-a.css)
  const s=document.getElementById("screen"),a=document.getElementById("actions");
  if(state.screen==="home"){renderHome(s,a)}
  else if(state.screen==="q"){renderQ(s,a)}
  else{renderResult(s,a)}
  window.scrollTo({top:0});
}

// 첫 화면 'AI에게 말로 물어보기'와 '맞춤 코스로 시작하기' 사이 구분선 글자 (시작 칸 제목은 버튼과 겹쳐서 뺌, 2026-12-11 사용자 요청)
const HOME_OR={ko:"또는",en:"or",ja:"または",zh:"或者"};
function renderHome(s,a){
  const x=t();
  // 제목의 마지막 덩어리(알차게·sail·たっぷり 등)에 형광펜 밑줄
  const hm1=x.heroT.match(/^(.*[\s、，,])(\S+)$/);
  const heroT=hm1?`${hm1[1]}<em class="hl">${hm1[2]}</em>`:x.heroT;
  // 예시 버튼 아이콘: 가족, 포크·나이프, 시계
  const CHIP_IC=['<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.3c2 .8 3.5 2.8 3.5 5.7"/>',
    '<path d="M6 3v7a2 2 0 0 0 2 2v9M10 3v7a2 2 0 0 1-2 2M6 3v5M8 3v5M17 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'];
  s.innerHTML=`
<section class="hero">
  <svg class="hero-art" viewBox="0 0 400 164" aria-hidden="true">
    <path fill="#d9ebfc" d="M0 0h400v164H0z"/>
    <path fill="#fff" d="M18 42a9 9 0 0 1 9-9 14 14 0 0 1 26-3 10 10 0 0 1 13 12zM340 34a7 7 0 0 1 7-7 11 11 0 0 1 20-2 8 8 0 0 1 11 9z"/>
    <path fill="#a9cff8" d="M0 96c22-20 44-24 66-10s40 22 70 48H0z"/><path fill="#8fb7e4" d="M0 116c26-12 56-8 92 18H0z"/>
    <path fill="#fff" d="M36 104l3-36h10l3 36z"/><path fill="#1d6fe8" d="M38 80l.7-8h10.6l.7 8zM36.700 96l.6-8h13.400l.6 8zM37 62l7-6 7 6z"/><path fill="#ffd23f" d="M39 62h10v6H39z"/>
    <path d="M86 102L164 18q76 18 152 0l62 82" fill="none" stroke="#0b2350" stroke-width="1"/>
    <path d="M164 18v46M316 18v46" stroke="#0b2350" stroke-width="2"/>
    <!-- 국제 신호기 D O C K · G O (크리스마스 테마가 켜지면 숨기고 장식으로 바꿈: js/xmas.js) -->
    <g class="hero-flags">
    <g transform="translate(176 20.6)"><path fill="#ffd23f" d="M0 0h15v12H0z"/><path fill="#1559a6" d="M0 3h15v6H0z"/></g>
    <g transform="translate(197 24.1)"><path fill="#ffd23f" d="M0 0h15v12H0z"/><path fill="#d23f27" d="M0 0h15v12z"/></g>
    <g transform="translate(218 26.2)"><path fill="#1559a6" d="M0 0h15v12H0z"/><path fill="#fff" d="M0 2.4h15v7.2H0z"/><path fill="#d23f27" d="M0 4.8h15v2.4H0z"/></g>
    <g transform="translate(239 27.0)"><path fill="#ffd23f" d="M0 0h7.5v12H0z"/><path fill="#1559a6" d="M7.5 0H15v12H7.5z"/></g>
    <g transform="translate(267 25.9)"><path fill="#ffd23f" d="M0 0h15v12H0z"/><path fill="#1559a6" d="M2.5 0H5v12H2.5zM7.5 0H10v12H7.5zM12.5 0H15v12h-2.5z"/></g>
    <g transform="translate(288 23.4)"><path fill="#ffd23f" d="M0 0h15v12H0z"/><path fill="#d23f27" d="M0 0h15v12z"/></g>
    </g>
    <path fill="#1d6fe8" d="M262 42h30l5 24h-35z"/><path fill="#0b2350" d="M262 42h30l1.500 7H262z"/>
    <path fill="#fff" d="M150 62h186l6 14h8l5 14h8v14H112l10-14h10l8-14h5z"/>
    <path d="M152 70h182M142 83h204" stroke="#2f7be8" stroke-width="4" stroke-dasharray="6 3"/>
    <path d="M134 97h220" stroke="#f26b1d" stroke-width="5" stroke-linecap="round" stroke-dasharray="13 12"/>
    <path fill="#0b2350" d="M82 102h300q2 24-10 46H118Q98 128 82 102z"/>
    <path fill="#1d6fe8" d="M108 136h269l-5 14H121z"/>
    <path d="M124 115h240" stroke="#d9ebfc" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 12"/>
    <path fill="#7fb6f2" d="M0 134h74c14 0 18 8 34 8s20-4 36-4 20 5 36 5 20-5 36-5 20 5 36 5 20-5 36-5 20 5 36 5 20-5 36-5 24 4 40 4v22H0z"/>
    <path d="M22 151h44M128 154h60M250 151h38M330 156h46" stroke="#e8f2ff" stroke-width="2" stroke-linecap="round"/>
  </svg>
  <h1>${heroT}</h1>
  <p>${x.heroP}</p>
  <div class="aibox">
  <h2><span class="ai-ic"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8zM18 2l.8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8z" fill="currentColor"/></svg></span>${x.ai_h}</h2>
  <label for="aiText" class="muted" style="position:absolute;left:-9999px">${x.ai_h}</label>
  <div class="ai-field">
    <svg class="ai-bubble" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c5 0 9 3.1 9 7s-4 7-9 7c-1 0-2-.1-3-.4L4.5 20l1-3.6C4 15 3 13.1 3 11c0-3.9 4-7 9-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8.5" cy="11" r="1.1" fill="currentColor"/><circle cx="12" cy="11" r="1.1" fill="currentColor"/><circle cx="15.5" cy="11" r="1.1" fill="currentColor"/></svg>
    <textarea id="aiText" placeholder="${esc(x.ai_ph)}">${esc(state.aiText)}</textarea>
    <!-- 입력창 아래쪽 줄: 예시 버튼(왼쪽) + 전송 버튼(오른쪽), 둘 다 입력창 테두리 안 (2026-12-11 사용자 요청) -->
    <div class="ai-tools">
      <div class="ai-chips">${(x.ai_chips||[]).map((c,i)=>`<button type="button" data-chip="${esc(c)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CHIP_IC[i]||""}</svg>${esc(c)}</button>`).join("")}</div>
      <!-- 보내기: 큰 "AI 동선 추천받기" 버튼 대신 입력창 안 오른쪽 아래 전송(종이비행기) 버튼 (2026-12-11 사용자 요청) -->
      <button class="ai-send${state.aiBusy?" busy":""}" id="aiBtn" type="button" aria-label="${esc(state.aiBusy?x.ai_wait:x.ai_btn)}" title="${esc(x.ai_btn)}" ${state.aiBusy?"disabled":""}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/></svg></button>
    </div>
  </div>
  ${state.aiBusy?`<p class="muted ai-wait">${esc(x.ai_wait)}</p>`:""}
  ${state.aiMsg?`<p class="muted">${esc(state.aiMsg)}</p>`:""}
  </div>
  <!-- 맞춤 코스 시작: AI 칸과 '또는' 구분선으로 나눠 따로 둠 (2026-12-11 사용자 요청) -->
  <div class="home-or" aria-hidden="true"><span>${HOME_OR[state.lang]||HOME_OR.en}</span></div>
  <div class="home-pick">
  <button class="btn home-start" id="startBtn" type="button">${x.start}</button>
  </div>
</section>`;
  a.innerHTML="";
  document.getElementById("startBtn").onclick=()=>{state.screen="q";state.q=0;state.aiNote="";state.aiFollow=null;render()};
  const ta=document.getElementById("aiText");
  // 입력창 높이: 예시 문장(언어마다 길이가 다름)이나 쓴 글이 스크롤 없이 다 보이게 자동으로 맞춤 (2026-12-11 사용자 요청, 최대 220px)
  const fitTa=()=>{
    const v=ta.value;ta.style.height="auto";
    if(!v)ta.value=ta.placeholder; // 비어 있으면 예시 문장 길이로 잼
    const h=ta.scrollHeight;
    if(!v)ta.value="";
    ta.style.height=Math.min(h+2,220)+"px";
  };
  ta.oninput=()=>{state.aiText=ta.value;fitTa()};
  requestAnimationFrame(fitTa);
  window.fitAiText=fitTa; if(!window.fitAiBound){window.fitAiBound=1;addEventListener("resize",()=>{const t=document.getElementById("aiText");if(t)window.fitAiText()})} // 화면 크기가 바뀌면 다시 맞춤 (리스너는 한 번만)
  // 예시 버튼: 누르면 입력칸 끝에 그 말을 붙임
  s.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>{
    const w=b.dataset.chip,v=ta.value.trim();
    if(!v.includes(w)){ta.value=v?`${v}, ${w}`:w;state.aiText=ta.value;fitTa()}
    ta.focus();
  });
  document.getElementById("aiBtn").onclick=askAI;
  // 엔터 = 보내기 (Shift+엔터는 줄바꿈, 한글 조합 중에는 무시)
  ta.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(!state.aiBusy)document.getElementById("aiBtn").click()}};
}
