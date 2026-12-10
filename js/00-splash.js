/* 로딩 화면: 처음 들어올 때 앱을 짧게 소개하면서 데이터·지도를 불러오는 동안 보여 줌
   담당: ② 화면
   - index.html의 <div id="splash"> 바로 아래에서 불러옴 (다른 js보다 먼저 실행돼야 바로 보임)
   - 최소 SPLASH_MIN(3초) 동안 보여 주고, 페이지가 다 열리면 사라짐. 아무 데나 누르면 바로 넘어감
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
    ko:{n:"도크 앤 고",t:"출항 전까지, 영도를 알차게",p:"크루즈 손님을 위한 영도 여행 도우미",f:["🚢 배 출항 시간에 맞춘 여행 코스 추천","🍜 맛집 탭에서 가게를 골라 일정 만들기"],l:"준비하고 있어요…",skip:"눌러서 바로 시작"},
    en:{n:"Dock & Go",t:"Make the most of Yeongdo before you sail",p:"A Yeongdo trip helper for cruise passengers",f:["🚢 Routes recommended around your ship's departure","🍜 Pick places in the Food tab to build your schedule"],l:"Getting ready…",skip:"Tap to start now"},
    ja:{n:"ドック＆ゴー",t:"出航まで、影島をたっぷり",p:"クルーズ旅行者のための影島旅行ガイド",f:["🚢 出航時刻に合わせた観光コースをおすすめ","🍜 グルメタブでお店を選んで日程を作れます"],l:"準備しています…",skip:"タップしてすぐ開始"},
    zh:{n:"Dock & Go",t:"开船前，玩转影岛",p:"专为邮轮游客打造的影岛旅行助手",f:["🚢 按开船时间推荐游览路线","🍜 在“美食”页面挑选店铺生成行程"],l:"正在准备…",skip:"点击立即开始"}
  };
  const L=ydLang();
  const x=T[L];
  const set=(sel,v)=>{const n=el.querySelector(sel);if(n)n.textContent=v};
  set(".sp-t",x.t);set(".sp-p",x.p);set(".sp-l",x.l);set(".sp-skip",x.skip);
  el.querySelectorAll(".sp-f li").forEach((li,i)=>{if(x.f[i])li.textContent=x.f[i]});
  // 앱 이름: 영어·중국어는 이름이 이미 "Dock & Go"라서 아래 작은 영어 이름을 뺌
  const nm=el.querySelector(".sp-name");
  if(nm){nm.firstChild.nodeValue=x.n;if(x.n==="Dock & Go")nm.querySelector("small")?.remove()}
  el.setAttribute("lang",L==="zh"?"zh-CN":L);

  const t0=Date.now();let done=false;
  document.documentElement.classList.add("splash-on");
  const hide=()=>{
    if(done)return;done=true;
    try{sessionStorage.setItem("yd-splash","1")}catch(e){}
    el.classList.add("out");
    document.documentElement.classList.remove("splash-on");
    setTimeout(()=>el.remove(),450);
  };
  const ready=()=>setTimeout(hide,Math.max(0,SPLASH_MIN-(Date.now()-t0)));
  if(document.readyState==="complete")ready();else window.addEventListener("load",ready);
  setTimeout(hide,SPLASH_MAX); // 지도·글꼴이 늦게 와도 너무 오래 붙잡지 않음
  el.addEventListener("click",hide);
  el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "||e.key==="Escape"){e.preventDefault();hide()}});
  el.focus();
})();
