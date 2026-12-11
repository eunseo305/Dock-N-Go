/* 🎅 탕BTI 배너 물방울의 산타 모자를 머리에 맞춤 (2026-12-11 사용자 요청: "크리스마스 모자가 살짝 안 맞아")
   - 원래 모자(css/xmas.css .banner.yj-tangbti::after)는 크기·높이가 px로 고정이라,
     화면 폭에 따라 커지고 작아지는 배경 그림(img/ad/hero-bath.png, object-fit:cover)과 한 화면 폭에서만 맞았음
   - 원본 파일은 건드리지 않고, 여기서 배너 크기를 재서 모자 위치·크기를 CSS 변수(--hat-*)로 넣어 덮어씀
   - 그림 안 좌표(원본 1672×941 기준, 그림을 열어 잰 값): 아래 DROP 표 (높이별 물방울 폭)
   - 그림 맞춤 방식은 js/17-banner-songdo.js .yj-photo 와 같아야 함: object-fit:cover, object-position 62% 68% */
(function(){
  const IMG_W=1672,IMG_H=941;          // hero-bath.png 원본 크기
  const POS_X=.62,POS_Y=.68;           // .yj-photo object-position
  // 그림 좌표로 물방울 머리 끝(x·y)과 모자 폭 (모자 SVG는 가로:세로 = 2:1)
  // 2026-12-11 사용자 확인: 위 끝 425 → "머리가 살짝 튀어나와", 380으로 올리니 → "위로 보내면 안 보여"
  //   휴대폰 배너에서는 머리 끝이 배너 맨 위 가장자리에 걸려 있어서, 모자를 올리면 배너 밖으로 잘림
  //   → 모자를 키우고(290), 머리 끝이 빨간 부분 안에 들어가게 놓되, 배너 밖으로는 꼭대기 끝(높이의 10%)까지만 나가게 막음
  // 2026-12-11 다시: "위쪽이 살짝 잘려도 되니까 살짝 올려서, 모자 밑단 크기를 머리 크기에 맞게. 아까처럼 막 올리지 마"
  //   → 흰 털 띠(밑단) 폭 = 그 높이의 물방울 폭 × 1.05, 털 띠 가운데를 머리 가운데에
  //   → 그 조건에서 가장 위로 올리되, 배너 위로 잘리는 건 모자 높이의 20%까지만
  const CX=1077;      // 물방울 가운데 x (머리 끝 좌우 테두리의 가운데)
  // 높이 y별 물방울 폭 (hero-bath.png 진한 파랑 테두리를 픽셀로 잰 값, 오른쪽 테두리 × 2)
  const DROP=[[410,16],[430,46],[450,84],[470,108],[490,148],[510,166],[530,206],[550,224],[570,246],[590,266]];
  // 모자 SVG(viewBox 60×30): 흰 털 띠 x 4~50 (폭 46/60, 가운데 27/60), y 19~28 (가운데 23.5/30)
  const BRIM_W=46/60,BRIM_CX=27/60,BRIM_CY=23.5/30;
  const OVER=1.05;    // 털 띠가 머리보다 이만큼 넓게
  const MAX_OUT=.20;  // 배너 위로 잘려도 되는 모자 높이 비율
  const dropW=y=>{for(let i=1;i<DROP.length;i++)if(y<=DROP[i][0]){const [y0,w0]=DROP[i-1],[y1,w1]=DROP[i];return w0+(w1-w0)*(y-y0)/(y1-y0);}return DROP[DROP.length-1][1];};
  // 털 띠 가운데 높이 yb에 놓을 때의 모자 (그림 좌표): 폭 w, 위 끝 top
  const hatAt=yb=>{const w=dropW(yb)*OVER/BRIM_W;return {yb,w,top:yb-BRIM_CY*w/2};};

  const st=document.createElement("style");
  st.textContent=`html[data-xmas] .banner.yj-tangbti::after{
  left:var(--hat-x,calc(64.3% - 30px))!important;top:var(--hat-y,-3px)!important;
  width:var(--hat-w,60px)!important;height:var(--hat-h,30px)!important}`;
  document.head.appendChild(st);

  function fit(banner){
    const img=banner.querySelector(".yj-photo");
    if(!img)return;
    const W=img.clientWidth,H=img.clientHeight;
    if(!W||!H)return; // 아직 안 보이는 슬라이드 → 보일 때 ResizeObserver가 다시 부름
    const iw=img.naturalWidth||IMG_W,ih=img.naturalHeight||IMG_H;
    const s=Math.max(W/iw,H/ih);                 // cover: 칸을 꽉 채우는 배율
    const dx=(W-iw*s)*POS_X,dy=(H-ih*s)*POS_Y;   // 잘린 만큼 밀린 거리
    const k=iw/IMG_W;                            // 그림 파일이 바뀌어 크기가 달라져도 비율로 맞춤
    const S=k*s;                                 // 그림 좌표 → 화면 px
    const bannerTop=-dy/S;                       // 배너 맨 위가 그림에서 몇 y인지
    // 위(y 480, 머리 끝이 가장 잘 덮이는 자리)부터 내려가며, 잘리는 양이 20% 이하인 첫 자리
    let hat=hatAt(590);
    for(let yb=480;yb<=590;yb+=2){const c=hatAt(yb);if(c.top>=bannerTop-MAX_OUT*c.w/2){hat=c;break;}}
    const w=hat.w*S;
    banner.style.setProperty("--hat-w",w.toFixed(1)+"px");
    banner.style.setProperty("--hat-h",(w/2).toFixed(1)+"px");
    banner.style.setProperty("--hat-x",(dx+CX*S-BRIM_CX*w).toFixed(1)+"px");
    banner.style.setProperty("--hat-y",(dy+hat.top*S).toFixed(1)+"px");
  }

  const seen=new WeakSet();
  const ro=typeof ResizeObserver==="function"?new ResizeObserver(es=>es.forEach(e=>fit(e.target))):null;
  function scan(){
    document.querySelectorAll(".banner.yj-tangbti").forEach(b=>{
      fit(b);
      if(seen.has(b))return;
      seen.add(b);
      if(ro)ro.observe(b);
      const img=b.querySelector(".yj-photo");
      if(img&&!img.complete)img.addEventListener("load",()=>fit(b),{once:true});
    });
  }
  // 배너는 js/17-banner-songdo.js가 나중에 만들고, 언어를 바꾸면 다시 만들 수 있어서 새로 생길 때마다 찾음
  let q=0;
  new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;scan();});})
    .observe(document.documentElement,{childList:true,subtree:true});
  addEventListener("resize",scan);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan);else scan();
})();
