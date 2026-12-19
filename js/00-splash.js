/* 로딩 화면: 처음 들어올 때 크루즈 영상(약 5초) 위에 앱 이름을 보여 주면서 데이터·지도를 불러옴
   담당: ② 화면
   - index.html의 <div id="splash"> 바로 아래에서 불러옴 (다른 js보다 먼저 실행돼야 바로 보임)
   - 영상이 끝나고 페이지가 다 열리면 사라짐. 아무 데나 누르면 바로 넘어감
   - 영상을 못 트는 때(아이폰 저전력 모드·데이터 절약·움직임 줄이기)는 첫 장면 사진으로 SPLASH_MIN(3초)만 보여 줌
   - 영상: img/opening/opening.mp4 (원본 shorts/opening.mp4를 소리 빼고 0.7MB로 줄인 것), 첫 장면 사진: img/opening/poster.jpg
   - 같은 탭에서 새로고침할 때는 다시 띄우지 않음 (sessionStorage "yd-splash")
   - 언어: 아래 ydLang() (앱 화면 js/06-app.js detectLang도 같이 씀) */

/* 언어 정하기: 주소 끝 ?lang=ko > 앱에서 고른 언어 > 휴대폰(브라우저) 언어, 한·일·중이 아니면 영어
   앱에서 고른 언어는 고를 때의 휴대폰 언어(yd-lang-dev)와 같이 적어 두고, 그 뒤 휴대폰 언어가 바뀌면 휴대폰 언어를 따름
   (2026-12-10 제보: 휴대폰을 영어로 바꿔도 예전에 고른 한국어로 열림. yd-lang-dev 없이 저장된 예전 값도 쓰지 않음) */
function ydDevLang(){const n=(navigator.language||"ko").toLowerCase();return ["ja","zh","ko"].find(k=>n.startsWith(k))||"en"}
function ydSaveLang(l){try{localStorage.setItem("yd-lang",l);localStorage.setItem("yd-lang-dev",ydDevLang())}catch(e){}}
function ydLang(){
  const q=(location.search.match(/[?&]lang=(ko|en|ja|zh)\b/)||[])[1],dev=ydDevLang();
  if(q)return q;
  try{const v=localStorage.getItem("yd-lang");if(/^(ko|en|ja|zh)$/.test(v||"")&&localStorage.getItem("yd-lang-dev")===dev)return v}catch(e){}
  return dev;
}
(function(){
  const el=document.getElementById("splash");
  if(!el)return;
  let seen=false;try{seen=!!sessionStorage.getItem("yd-splash")}catch(e){}
  if(seen){el.remove();return}
  const SPLASH_MIN=3000,SPLASH_MAX=10000;
  const T={
    ko:{n:"도크 앤 고",t:"출항 전까지, 영도를 알차게",p:"크루즈 손님을 위한 영도 여행 도우미",skip:"눌러서 바로 시작"},
    en:{n:"Dock & Go",t:"Make the most of Yeongdo before you sail",p:"A Yeongdo trip helper for cruise passengers",skip:"Tap to start now"},
    ja:{n:"ドック＆ゴー",t:"出航まで、影島をたっぷり",p:"クルーズ旅行者のための影島旅行ガイド",skip:"タップしてすぐ開始"},
    zh:{n:"Dock & Go",t:"开船前，玩转影岛",p:"专为邮轮游客打造的影岛旅行助手",skip:"点击立即开始"}
  };
  const L=ydLang();
  const x=T[L];
  const set=(sel,v)=>{const n=el.querySelector(sel);if(n)n.textContent=v};
  set(".sp-t",x.t);set(".sp-p",x.p);set(".sp-skip",x.skip);
  // 앱 이름: 영어·중국어는 이름이 이미 "Dock & Go"라서 아래 작은 영어 이름을 뺌
  const nm=el.querySelector(".sp-name");
  if(nm){nm.firstChild.nodeValue=x.n;if(x.n==="Dock & Go")nm.querySelector("small")?.remove()}
  el.setAttribute("lang",L==="zh"?"zh-CN":L);

  // 위쪽 상태 줄 색을 영상 하늘색에 맞췄다가 닫을 때 되돌림
  const tc=document.querySelector('meta[name="theme-color"]'),tc0=tc&&tc.content;
  if(tc)tc.content="#1d4f86";

  const t0=Date.now();let done=false,loaded=false,shown=false;
  document.documentElement.classList.add("splash-on");
  const hide=()=>{
    if(done)return;done=true;
    try{sessionStorage.setItem("yd-splash","1")}catch(e){}
    el.classList.add("out");
    document.documentElement.classList.remove("splash-on");
    if(tc)tc.content=tc0;
    setTimeout(()=>el.remove(),750);
  };
  const next=()=>{if(loaded&&shown)hide()}; // 페이지도 다 열리고 영상도 다 보여 줬을 때
  const still=()=>setTimeout(()=>{shown=true;next()},Math.max(0,SPLASH_MIN-(Date.now()-t0)));
  const onLoad=()=>{loaded=true;next()};
  if(document.readyState==="complete")onLoad();else window.addEventListener("load",onLoad);
  setTimeout(hide,SPLASH_MAX); // 영상·지도·글꼴이 늦게 와도 너무 오래 붙잡지 않음

  const film=el.querySelector(".sp-film"),bar=el.querySelector(".sp-bar b");
  if(!film||matchMedia("(prefers-reduced-motion:reduce)").matches||navigator.connection?.saveData)still();
  else{
    const v=document.createElement("video");
    v.muted=true;v.playsInline=true;v.setAttribute("muted","");v.setAttribute("playsinline",""); // 아이폰 자동 재생 조건
    v.disablePictureInPicture=true;v.preload="auto";v.tabIndex=-1;
    let off=false;
    const fail=()=>{if(off||done)return;off=true;v.remove();still()}; // 첫 장면 사진만 남김
    v.addEventListener("error",fail);
    v.addEventListener("ended",()=>{shown=true;next()});
    v.addEventListener("playing",()=>el.classList.add("play"),{once:true});
    const tick=()=>{if(done||off)return;if(bar&&v.duration)bar.style.transform=`scaleX(${v.currentTime/v.duration})`;requestAnimationFrame(tick)};
    v.src="img/opening/opening.mp4";
    film.appendChild(v);
    Promise.resolve(v.play()).then(tick,fail); // 오래된 브라우저는 play()가 Promise를 안 줌
    setTimeout(()=>{if(!el.classList.contains("play"))fail()},4000); // 느린 통신: 4초 안에 시작 못 하면 사진으로 끝냄
  }
  el.addEventListener("click",hide);
  el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "||e.key==="Escape"){e.preventDefault();hide()}});
  el.focus();
})();
