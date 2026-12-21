/* 지도 밑 배너 슬라이드: "송도 여의주" ↔ "부산 목욕탕 유형테스트 / 탕BTI" (CJ올리브네트웍스 시연용 배너 자리를 바꿈, 둘 다 영·일·중 글이 따로 있음)
   담당: ② 화면

   하는 일
   - js/10-map.js 의 bannerHTML()(결과 화면 지도 바로 밑)을 배너 슬라이드로 바꿔 그림.
     배너 칸은 하나, 그 안에서 3초마다 다음 배너가 오른쪽에서 들어옴 (끝없이 반복). 점(몇 번째 표시)은 없음.
   - 드래그: 손가락·마우스로 옆으로 끌면 따라 움직임. 왼쪽으로 끌면 다음 배너, 오른쪽으로 끌면 이전 배너.
     배너 폭의 20% 넘게 끌고 놓으면 넘어가고, 덜 끌면 제자리. 위아래로 끌면 화면 스크롤 (touch-action:pan-y)
   - 멈춤: 마우스를 올리거나(마우스가 있는 기기만), 배너를 만지거나 끌면 6초 동안 자동으로 안 넘어감.
     "동작 줄이기"(prefers-reduced-motion)를 켠 기기에서는 자동으로 넘기지 않음 (드래그로만 넘김).
   - 크기: 처음엔 원래 CJ올리브네트웍스 배너 칸과 같게 세로 44px였다가(2026-12-02 http://127.0.0.1:5501/ 에서 잰 값: 408×44px),
     사용자 요청으로 세로 최소 72px로 키움. 가로는 화면 폭에 꽉, 모서리 12px.
     위 줄 = 광고 + 이름, 아래 줄 = 소개(좁으면 두 줄까지). 380px 이하 폰에서는 오른쪽 장식만 숨김.
     두 배너 중 더 높은 쪽에 높이를 맞춤 (넘어갈 때 아래 내용이 들썩이지 않게)
   - 배너마다 모양:
       송도 여의주  img/ad/songdo-yeouiju.png  하늘·바다·모래, 여의주·반짝이
       탕BTI        img/ad/hero-bath.png      그림을 배경으로 꽉 채우고 왼쪽 위에 광고 + 제목 두 줄 (송도와 다른 모양)
   - 눌러서 갈 곳이 아직 정해지지 않아 링크 없음.

   붙이는 법
   - index.html 에서 14-start.js 바로 위에 <script src="js/17-banner-songdo.js"></script> */

const YJ_SLIDES=[
  // 순서: 탕BTI → 송도 여의주 → 돼지런 (2026-12-16 사용자 요청. 첫 화면에 먼저 보이는 배너가 탕BTI)
  // 탕BTI: 송도와 다른 모양. hero 그림을 배너 배경으로 꽉 채우고 왼쪽 위에 두 줄 제목 (2026-12-02 사용자 요청)
  // 제목 두 줄 (윗줄 / 아랫줄). 처음엔 모든 언어에서 한국어 그대로였는데, 외국어 화면에서 읽을 수 없어서 언어별로 바꿈 (2026-12-03)
  // 아랫줄 "탕BTI"는 이름이라 소리대로 옮김 (탕 = 목욕탕의 탕, MBTI 말장난). 일본어는 같은 뜻의 "湯"(ゆ/トウ) 대신 소리대로 タン
  {id:"tangbti",img:"img/ad/hero-bath.png",photo:true,url:"https://busan-hantang-rho.vercel.app", // 누르면 새 탭으로 (2026-12-15 사용자 요청). 주소 바뀜 (2026-12-21 사용자 요청)
   lines:{ko:["부산 목욕탕 유형테스트","탕BTI"],en:["Busan Bath Type Test","TangBTI"],
          ja:["釜山 銭湯タイプ診断","タンBTI"],zh:["釜山澡堂类型测试","TangBTI"]}},
  {id:"songdo",img:"img/ad/songdo-yeouiju.png",url:"https://seumseum-lab.pages.dev/", // 누르면 새 탭으로 (2026-12-15 사용자 요청)
   name:{ko:"송도 여의주",en:"Songdo Yeouiju",ja:"ソンド・ヨウィジュ",zh:"松岛如意珠"},
   sub:{ko:"반짝이는 여의주 들고 송도 바다에서 소원 빌기!",en:"Grab a shining pearl and make a wish by the Songdo sea!",
        ja:"光る如意珠を手に、ソンドの海で願いごと！",zh:"手握闪亮如意珠，在松岛海边许个愿！"}},
  // 돼지런: 배경 사진 없이 브랜드 분홍(#E11D63, https://piggyrun-mvp.vercel.app/ styles.css --pig) 바탕 + 동전 점무늬, 오른쪽에 돼지 (2026-12-15 사용자 요청 A안)
  // 소개는 사이트 첫 화면 문구 "맛집부터 팝업까지, 우리동네를 가장 돼지런하게 즐기는 방법"을 줄임
  {id:"piggyrun",img:"img/ad/piggyrun.png",pig:true,url:"https://piggyrun-mvp.vercel.app/", // 누르면 새 탭으로 (2026-12-15 사용자 요청)
   name:{ko:"돼지런",en:"Piggyrun",ja:"テジロン",zh:"Piggyrun"},
   sub:{ko:"맛집부터 팝업까지, 우리동네를 가장 돼지런하게!",en:"From local eats to pop-ups, enjoy the neighborhood the Piggyrun way!",
        ja:"グルメからポップアップまで、街をとことん楽しもう！",zh:"从美食到快闪店，尽情玩转街区！"}}
];
const YJ_EVERY=3000,YJ_HOLD=6000,YJ_SWIPE=.2; // 자동 넘김 간격, 손댄 뒤 멈춤, 넘어가는 드래그 거리(배너 폭 비율)

(function injectSongdoBannerCSS(){
  if(document.getElementById("songdo-bn-css"))return;
  const st=document.createElement("style");st.id="songdo-bn-css";
  st.textContent=`
/* 슬라이드 틀 */
.yj-slider{position:relative}
.yj-view{overflow:hidden;border-radius:12px;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none}
.yj-view.dragging{cursor:grabbing}
.yj-view img{-webkit-user-drag:none}
/* 배너를 한 자리에 겹쳐 둠 (높이 = 가장 높은 배너). 기다리는 배너는 오른쪽 밖(+100%),
   지금 배너(.on)는 제자리, 나간 배너(.out)는 왼쪽 밖(-100%) → 항상 오른쪽에서 왼쪽으로, 끝없이 반복 */
.yj-track{display:grid}
.yj-track>.banner{grid-area:1/1;min-width:0;transform:translateX(100%);transition:transform .55s cubic-bezier(.2,.8,.2,1)}
.yj-track>.banner.on{transform:translateX(0)}
.yj-track>.banner.out{transform:translateX(-100%)}
@media (prefers-reduced-motion:reduce){.yj-track>.banner{transition:none}}

/* 배너 한 장 (색은 배너마다 --ink 로) */
.banner.yj{--ink:#1b2a5c;position:relative;gap:10px;min-height:72px;height:auto;box-sizing:border-box;padding:0 12px 0 0;border:2px solid var(--ink);border-radius:12px;color:#fff;align-items:stretch}
.banner.yj::before{content:"";position:absolute;left:0;right:0;pointer-events:none}
.yj-face{flex:none;position:relative;width:62px;border-right:2px solid var(--ink);background:#fff;overflow:hidden}
.yj-face img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 30%;image-rendering:pixelated}
/* 위: 광고 + 이름, 아래: 소개 (좁으면 두 줄까지 줄바꿈) */
.yj-txt{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:8px 0}
.yj-top{display:flex;align-items:center;gap:7px;min-width:0}
.banner.yj .lbl{position:relative;color:var(--ink);background:#fff;border:1px solid var(--ink)}
/* 줄 높이를 넉넉히(1.3) 잡아 글자 둘레 테두리가 잘리지 않게 */
.banner.yj .yj-txt b,.banner.yj .yj-corner b{font-family:"Do Hyeon",var(--body);font-weight:400;font-size:22px;line-height:1.3;letter-spacing:.5px;color:#fff;white-space:nowrap;
  text-shadow:2px 0 0 var(--ink),-2px 0 0 var(--ink),0 2px 0 var(--ink),0 -2px 0 var(--ink),2px 2px 0 var(--ink),-2px 2px 0 var(--ink),2px -2px 0 var(--ink),-2px -2px 0 var(--ink)}
/* 강조색 변수는 --yj-hl (앱 CSS에 이미 --hl(파란색)이 있어서 이름을 따로 씀) */
.banner.yj b em{font-style:normal;color:var(--yj-hl,#ffc83d)}
.banner.yj .yj-txt small{flex:none;font-size:12.5px;font-weight:800;line-height:1.35;color:#fff;white-space:normal;text-overflow:clip;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;
  text-shadow:1px 0 0 var(--ink),-1px 0 0 var(--ink),0 1px 0 var(--ink),0 -1px 0 var(--ink),1px 1px 0 var(--ink),-1px -1px 0 var(--ink)}
.yj-deco{position:relative;flex:none;display:flex;align-items:center;gap:3px}
.yj-deco .yj-big{width:30px;height:30px}
.yj-spark{animation:yjTw 1.8s steps(3) infinite}
.yj-spark+.yj-spark,.yj-spark~.yj-spark{animation-delay:.7s}
@keyframes yjTw{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.3;transform:scale(.6)}}
@media (max-width:380px){.yj-deco{display:none}.banner.yj{gap:8px}}
@media (prefers-reduced-motion:reduce){.yj-spark{animation:none}}

/* 송도 여의주: 하늘·바다·모래 */
.banner.yj-songdo{background:linear-gradient(#6ec3f7 0 10px,#8cd1f9 10px 22px,#aee0fb 22px 38px,#3aa2e8 38px 46px,#2f93df 46px 54px,#2784d2 54px 62px,#f4e0b2 62px)}
.banner.yj-songdo::before{top:38px;height:2px;background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(255,255,255,.75) 22px 30px,transparent 30px 58px)}

/* 탕BTI: hero 그림을 배경으로 꽉 채움 (캐릭터·목욕탕 입구가 보이게 오른쪽 아래 쪽으로 맞춤), 왼쪽 위 하늘 자리에 제목 두 줄 */
.banner.yj-tangbti{--ink:#1d4f9c;--yj-hl:#ffd27a;padding:0;overflow:hidden;background:#bfe3fa}
.yj-photo{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:62% 68%;image-rendering:pixelated}
.yj-corner{position:absolute;left:10px;top:6px;display:flex;flex-direction:column;align-items:flex-start}
.yj-l1{display:flex;align-items:center;gap:7px}
.banner.yj .yj-corner .yj-l1 b{font-size:17px}
.banner.yj .yj-corner b.yj-l2{font-size:28px;line-height:1.2;color:var(--yj-hl)}

/* 돼지런: 진한 분홍 바탕 + 동전 점무늬(오른쪽으로 갈수록 진하게), 왼쪽 글, 오른쪽 돼지 (그림이 연분홍이라 바탕을 진하게) */
.banner.yj-piggyrun{--ink:#8a0f3c;--yj-hl:#ffe3ee;padding:0 0 0 12px;overflow:hidden;
  background:radial-gradient(circle at 70% 120%,#ff5a92 0 45%,transparent 46%),
    radial-gradient(circle,rgba(255,214,102,.55) 0 3px,transparent 3.5px) 0 0/22px 22px,
    radial-gradient(circle,rgba(255,255,255,.22) 0 2px,transparent 2.5px) 11px 11px/22px 22px,#e11d63}
.yj-pigw{position:relative;flex:none;width:86px;align-self:flex-end;margin:6px 4px -10px 0;line-height:0}
.yj-pig{display:block;width:100%;height:auto;filter:drop-shadow(0 3px 0 rgba(138,15,60,.45))}
@media (max-width:380px){.yj-pigw{width:72px}}
/* 크리스마스(css/xmas.css가 켜졌을 때, html[data-xmas]): 돼지를 조금 내리고 다른 배너처럼 산타 모자 (2026-12-15 사용자 요청)
   모자는 탕BTI와 같은 그림(가로:세로 2:1, 털 띠 가운데 = 가로 45%·세로 78%). 털 띠가 귀 사이 머리 위(돼지 높이의 약 10%)에 오게,
   크기·위치를 돼지 폭에 대한 비율로 잡아서 좁은 화면에서도 같이 줄어듦 */
html[data-xmas] .yj-pigw{margin-bottom:-16px} /* 처음 -24px(14px 내림) → "모자는 조금 잘려도 되니 너무 내리지 말자"(2026-12-15)로 6px만 내림 */
html[data-xmas] .yj-pigw::after{content:"";position:absolute;width:62%;aspect-ratio:2/1;left:22%;top:-18%;z-index:1;pointer-events:none;transform:rotate(-8deg);
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 30'%3E%3Cpath d='M8 22Q14 4 32 3q16 0 24 13l-6 4q-6-8-12-8 6 4 8 10z' fill='%23d32f2f'/%3E%3Crect x='4' y='19' width='46' height='9' rx='4.5' fill='%23fff' stroke='%23e3e3e3' stroke-width='.8'/%3E%3Ccircle cx='54' cy='17' r='5' fill='%23fff' stroke='%23e3e3e3' stroke-width='.8'/%3E%3C/svg%3E") center/contain no-repeat}`;
  document.head.appendChild(st);
})();

// 픽셀 그림 (장식이라 aria-hidden)
const YJ_SPARK=c=>`<svg class="yj-spark" aria-hidden="true" width="12" height="12" viewBox="0 0 9 9" shape-rendering="crispEdges"><path d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z" fill="${c}"/></svg>`;
const YJ_PEARL=`<svg class="yj-big" aria-hidden="true" width="22" height="22" viewBox="0 0 11 11" shape-rendering="crispEdges">
<path d="M3 0h5v1h1v1h1v1h1v5h-1v1H9v1H8v1H3v-1H2V9H1V8H0V3h1V2h1V1h1z" fill="#1b2a5c"/>
<path d="M3 1h5v1h1v1h1v5H9v1H8v1H3V9H2V8H1V3h1V2h1z" fill="#f3f0ff"/>
<path d="M3 2h2v1H4v1H3z" fill="#fff"/><path d="M5 4h1v1h1v1h1v1H7V6H6v2H5V6H4V5h1z" fill="#ffc83d"/></svg>`;
const YJ_DECO={songdo:YJ_SPARK("#ffd84a")+YJ_PEARL+YJ_SPARK("#fff")};

let yjIdx=0,yjHoldUntil=0,yjDragAt=0; // yjDragAt: 마지막으로 옆으로 끌어 놓은 시각 (끌고 놓은 것을 누른 것으로 보지 않게)

function yjSlideHTML(sl,i,lbl,L){
  const lines=sl.lines?(sl.lines[L]||sl.lines.en):null;
  const name=lines?lines.join(" "):(sl.name[L]||sl.name.en),sub=sl.sub?(sl.sub[L]||sl.sub.en):"";
  // 이름의 뒷단어(여의주 등)만 강조색
  const m=name.match(/^(.*[\s・])(\S+)$/),nameHTML=m?`${esc(m[1])}<em>${esc(m[2])}</em>`:esc(name);
  const head=`<div class="banner yj yj-${sl.id}${i===yjIdx?" on":""}" role="${sl.url?"link":"group"}"${sl.url?` data-url="${esc(sl.url)}" tabindex="${i===yjIdx?0:-1}"`:""} aria-roledescription="slide" aria-label="${esc(`${i+1}/${YJ_SLIDES.length} · ${name}${sub?" · "+sub:""}`)}"${i===yjIdx?"":' aria-hidden="true"'}>`;
  // 그림 배경형: 그림을 꽉 채우고 왼쪽 위에 윗줄(광고 + 작은 제목) / 아랫줄(큰 제목, 강조색)
  if(sl.photo)return `${head}<img class="yj-photo" src="${sl.img}" alt="" loading="lazy" draggable="false">
    <span class="yj-corner"><span class="yj-l1"><span class="lbl">${esc(lbl)}</span><b>${esc(lines[0])}</b></span><b class="yj-l2">${esc(lines[1])}</b></span></div>`;
  // 돼지형: 왼쪽 글(광고 + 이름 / 소개), 오른쪽 큰 돼지 (얼굴 칸 없음)
  if(sl.pig)return `${head}<span class="yj-txt"><span class="yj-top"><span class="lbl">${esc(lbl)}</span><b>${nameHTML}</b></span><small>${esc(sub)}</small></span>
    <span class="yj-pigw"><img class="yj-pig" src="${sl.img}" alt="" loading="lazy" draggable="false"></span></div>`;
  return `${head}<span class="yj-face"><img src="${sl.img}" alt="" loading="lazy"></span>
    <span class="yj-txt"><span class="yj-top"><span class="lbl">${esc(lbl)}</span><b>${nameHTML}</b></span><small>${esc(sub)}</small></span>
    <span class="yj-deco">${YJ_DECO[sl.id]||""}</span></div>`;
}

bannerHTML=function(){
  const L=state.lang,lbl=(ADT[L]||ADT.en).ad;
  yjIdx%=YJ_SLIDES.length;
  return `<section class="yj-slider" aria-roledescription="carousel" aria-label="${esc(lbl)}">
    <div class="yj-view"><div class="yj-track">${YJ_SLIDES.map((sl,i)=>yjSlideHTML(sl,i,lbl,L)).join("")}</div></div>
  </section>`;
};

/* 배너 자리: 지도·일정·맛집·맞춤 탭 줄(#rtabs) 바로 위 (2026-12-03 사용자 요청)
   12-result.js 는 배너를 지도 탭 안에 그리므로, 다 그린 뒤 탭 줄 앞으로 옮김. 이제 어느 탭을 봐도 배너가 보임 */
(function moveBannerAboveTabs(){
  const st=document.createElement("style");
  // #screen 은 칸 사이가 16px(flex gap)이라, 배너 위아래를 -8px 씩 당겨서 8px 로 좁힘 (2026-12-03 사용자 요청)
  st.textContent=`.yj-slider.yj-top-of-tabs{margin:-8px 0}`;
  document.head.appendChild(st);
  onResult({id:"banner-move",order:60,after(s){
    const sl=s.querySelector(".rpanel .yj-slider"),tabs=s.querySelector("#rtabs");
    if(sl&&tabs){sl.classList.add("yj-top-of-tabs");tabs.before(sl)}
  }});
})();

// i번째 배너로 넘김 (화면에 슬라이드가 있을 때만). 앞 번호로 갈 때도 항상 오른쪽에서 들어옴
function yjGo(i){
  const s=document.querySelector(".yj-slider");if(!s)return;
  const n=YJ_SLIDES.length,next=((i%n)+n)%n;
  if(next===yjIdx)return;
  const slides=[...s.querySelectorAll(".yj-track>.banner")],cur=slides[yjIdx],inc=slides[next];
  // 들어올 배너를 움직임 없이 오른쪽 밖으로 옮겨 둔 뒤(왼쪽 밖에 나가 있던 배너도 여기로), 한 번에 같이 밀기
  inc.style.transition="none";inc.classList.remove("on","out");
  void inc.offsetWidth; // 위치를 먼저 적용시킴
  inc.style.transition="";
  cur.classList.remove("on");cur.classList.add("out");
  inc.classList.add("on");
  yjIdx=next;
  yjMarkHidden(slides);
}
// 지금 보이는 배너만 화면 읽기 프로그램에 읽히게
function yjMarkHidden(slides){
  slides.forEach((b,k)=>{if(k===yjIdx)b.removeAttribute("aria-hidden");else b.setAttribute("aria-hidden","true");
    if(b.dataset.url)b.tabIndex=k===yjIdx?0:-1}); // 누를 수 있는 배너는 보일 때만 Tab으로 갈 수 있게
}

(function startYjSlider(){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)"),canHover=matchMedia("(hover: hover)");
  setInterval(()=>{
    const s=document.querySelector(".yj-slider");
    if(!s||document.hidden||reduce.matches||Date.now()<yjHoldUntil)return;
    if(canHover.matches&&s.matches(":hover"))return;
    yjGo(yjIdx+1);
  },YJ_EVERY);
  document.addEventListener("touchstart",e=>{if(e.target.closest(".yj-slider"))yjHoldUntil=Date.now()+YJ_HOLD},{passive:true});
})();

/* ---------- 드래그로 넘기기 (양쪽) ----------
   끄는 동안: 지금 배너와 옆 배너를 손가락 위치대로 직접 옮김(transition 끔)
   놓으면: 20% 넘게 끌었으면 옆 배너로, 아니면 제자리. 위치(class)를 정한 뒤 직접 옮긴 값(style)을 지우면 그 자리로 부드럽게 감 */
(function yjDrag(){
  let d=null;
  document.addEventListener("pointerdown",e=>{
    const view=e.target.closest(".yj-view");
    if(!view||e.button>0)return;
    const slides=[...view.querySelectorAll(".yj-track>.banner")];
    if(slides.length<2)return;
    d={view,slides,w:view.getBoundingClientRect().width,x0:e.clientX,y0:e.clientY,dx:0,id:e.pointerId,mode:null,nb:null,nbIdx:-1};
  });
  window.addEventListener("pointermove",e=>{
    if(!d||e.pointerId!==d.id)return;
    const dx=e.clientX-d.x0,dy=e.clientY-d.y0;
    if(!d.mode){
      if(Math.abs(dx)<6&&Math.abs(dy)<6)return;
      if(Math.abs(dy)>Math.abs(dx)){d=null;return} // 위아래로 끌면 화면 스크롤에 맡김
      d.mode="x";d.view.classList.add("dragging");yjHoldUntil=Infinity;
      try{d.view.setPointerCapture(d.id)}catch(_){}
      d.slides.forEach(b=>b.style.transition="none");
    }
    e.preventDefault();
    d.dx=dx;
    const n=d.slides.length,cur=d.slides[yjIdx];
    // 왼쪽으로 끌면 다음 배너가 오른쪽에서, 오른쪽으로 끌면 이전 배너가 왼쪽에서
    const nbIdx=((yjIdx+(dx<0?1:-1))%n+n)%n,nb=d.slides[nbIdx];
    if(d.nb&&d.nb!==nb&&d.nb!==cur)d.nb.style.transform="";
    d.nb=nb;d.nbIdx=nbIdx;
    cur.style.transform=`translateX(${dx}px)`;
    if(nb!==cur)nb.style.transform=`translateX(${dx<0?d.w+dx:-d.w+dx}px)`;
  });
  const end=e=>{
    if(!d||e.pointerId!==d.id)return;
    const x=d;d=null;
    if(x.mode!=="x")return;
    x.view.classList.remove("dragging");yjDragAt=Date.now();
    yjHoldUntil=Date.now()+YJ_HOLD;
    const cur=x.slides[yjIdx],nb=x.nb,left=x.dx<0,go=nb&&nb!==cur&&Math.abs(x.dx)>x.w*YJ_SWIPE;
    if(go){
      // 넘어감: 지금 배너는 끈 방향 밖으로(왼쪽 = out, 오른쪽 = 기본 +100%), 옆 배너는 가운데로
      cur.classList.remove("on");cur.classList.toggle("out",left);
      nb.classList.remove("out");nb.classList.add("on");
      yjIdx=x.nbIdx;yjMarkHidden(x.slides);
    }else if(nb&&nb!==cur){
      // 제자리: 옆 배너는 들어오던 쪽 밖으로 돌려보냄 (화면을 가로질러 가지 않게)
      nb.classList.remove("on");nb.classList.toggle("out",!left);
    }
    x.slides.forEach(b=>{b.style.transition="";b.style.transform=""});
  };
  window.addEventListener("pointerup",end);
  window.addEventListener("pointercancel",end);
})();

/* ---------- 주소(url)가 있는 배너는 누르면 새 탭으로 (송도 여의주·탕BTI·돼지런, 2026-12-15 사용자 요청) ----------
   - 옆으로 끌어 넘긴 직후(400ms 안)의 누름은 무시. 키보드는 Enter·스페이스
   - 지금 보이는 배너만 (넘어가는 중 옆 배너가 눌리지 않게) */
(function yjLink(){
  const open=b=>{
    if(!b||!b.classList.contains("on")||Date.now()-yjDragAt<400)return;
    yjHoldUntil=Date.now()+YJ_HOLD;
    window.open(b.dataset.url,"_blank","noopener");
  };
  document.addEventListener("click",e=>open(e.target.closest(".yj-track>.banner[data-url]")));
  document.addEventListener("keydown",e=>{
    if(e.key!=="Enter"&&e.key!==" ")return;
    const b=e.target.closest&&e.target.closest(".yj-track>.banner[data-url]");
    if(b){e.preventDefault();open(b)}
  });
  const st=document.createElement("style");
  st.textContent=".yj-track>.banner[data-url]{cursor:pointer}.yj-view.dragging .banner[data-url]{cursor:grabbing}";
  document.head.appendChild(st);
})();
