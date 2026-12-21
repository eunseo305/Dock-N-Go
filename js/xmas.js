// 🎄 크리스마스 테마 (시즌 전용 · 따로 넣었다 뺐다 하는 부품)
// - 스위치: index.html 머리의 XMAS 한 줄 → "auto"(12월 21일~31일) · "on"(항상 켬) · "off"(끔)
// - 주소 끝 ?xmas=1 / ?xmas=0 은 스위치보다 우선 (미리 보기·비교용)
// - 켜질 때만: <html data-xmas> 표시 + css/xmas.css 불러오기 + 첫 화면 배 그림에 장식 넣기
//   꺼져 있으면 css·장식을 아예 안 불러오므로 원래 디자인 그대로
// - 첫 화면 사진도 켜질 때만 img/home-thum-xmas.jpg로 바뀜 (js/06-app.js drawHome이 data-xmas를 보고 고름)
// - 테마를 통째로 빼려면 index.html의 스위치 두 줄만 지우면 됨 (js/20-stamp.js의 산타 모자는 data-xmas가 없으면 안 씀)
const XMAS_CSS_V=20;
const XMAS_FROM_DAY=21; // "auto"가 켜지는 12월 날짜 (끝은 12월 31일)
function xmasOn(sw,search,now){
  const q=(String(search||"").match(/[?&]xmas=([01])/)||[])[1];
  if(q)return q==="1";
  if(sw==="on")return true;
  if(sw==="off")return false;
  // "auto": 12월 21일 0시 ~ 12월 31일 자정 (보는 사람 기기 시계 기준, 2026-12-11 사용자 요청: 21일부터)
  return now.getMonth()===11&&now.getDate()>=XMAS_FROM_DAY;
}
// 첫 화면 배 그림(js/06-app.js .hero-art) 장식: "Merry Christmas", 밧줄 전구, 국기 대신 양말·선물·오너먼트·종·지팡이 사탕·별, 갑판 트리, 굴뚝·등대 산타 모자, 선체 리스
const XMAS_ART=`
    <text x="48" y="19" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-weight="600" font-size="12" fill="#c62828" stroke="#fff" stroke-width="2.5" paint-order="stroke">Merry Christmas</text>
    <g class="xm-bulbs"><circle cx="93.8" cy="93.6" r="2.2" fill="#e53935"/><circle cx="101.6" cy="85.2" r="2.2" fill="#f2b705"/><circle cx="109.4" cy="76.8" r="2.2" fill="#2e9d4f"/><circle cx="117.2" cy="68.4" r="2.2" fill="#e53935"/><circle cx="125.0" cy="60.0" r="2.2" fill="#f2b705"/><circle cx="132.8" cy="51.6" r="2.2" fill="#2e9d4f"/><circle cx="140.6" cy="43.2" r="2.2" fill="#e53935"/><circle cx="148.4" cy="34.8" r="2.2" fill="#f2b705"/><circle cx="156.2" cy="26.4" r="2.2" fill="#2e9d4f"/><circle cx="322.2" cy="26.2" r="2.2" fill="#e53935"/><circle cx="328.4" cy="34.4" r="2.2" fill="#f2b705"/><circle cx="334.6" cy="42.6" r="2.2" fill="#2e9d4f"/><circle cx="340.8" cy="50.8" r="2.2" fill="#e53935"/><circle cx="347.0" cy="59.0" r="2.2" fill="#f2b705"/><circle cx="353.2" cy="67.2" r="2.2" fill="#2e9d4f"/><circle cx="359.4" cy="75.4" r="2.2" fill="#e53935"/><circle cx="365.6" cy="83.6" r="2.2" fill="#f2b705"/><circle cx="371.8" cy="91.8" r="2.2" fill="#2e9d4f"/></g>
    <!-- 국기 대신 줄에 매단 크리스마스 장식: 양말 · 선물 · 오너먼트 · 종 · 지팡이 사탕 · 별 -->
    <g transform="translate(176 20.6)"><path fill="#d32f2f" d="M3 2h7v5q4 1 4 4 0 2-2 2H6Q2 13 3 8z"/><rect x="2" y="0" width="9" height="3.2" rx="1.2" fill="#fff"/></g>
    <g transform="translate(197 24.1)"><rect x="1.5" y="3" width="12" height="9" rx="1" fill="#2e7d32"/><path fill="#f2b705" d="M6.5 3h2v9h-2zM1.5 6.5h12v2h-12z"/><circle cx="5.5" cy="2" r="1.8" fill="none" stroke="#f2b705" stroke-width="1.3"/><circle cx="9.5" cy="2" r="1.8" fill="none" stroke="#f2b705" stroke-width="1.3"/></g>
    <g transform="translate(218 26.2)"><rect x="6" y="0" width="3" height="2.2" fill="#f2b705"/><circle cx="7.5" cy="7" r="5" fill="#c62828"/><path d="M2.8 7h9.4" stroke="#f2b705" stroke-width="1.4"/><circle cx="5.6" cy="5" r="1.1" fill="#fff" opacity=".8"/></g>
    <g transform="translate(239 27.0)"><path fill="#f2b705" d="M7.5 1.5Q3 1.5 3 7.5L1.5 10.5h12L12 7.5q0-6-4.5-6z"/><circle cx="7.5" cy="11.6" r="1.4" fill="#a97c1f"/><path fill="#c62828" d="M7.5 1.5L4.5 0v3zM7.5 1.5l3-1.5v3z"/></g>
    <g transform="translate(254 26.0)"><path d="M9.5 11V4.5a2.6 2.6 0 0 0-5.2 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M9.5 11V4.5a2.6 2.6 0 0 0-5.2 0" fill="none" stroke="#d32f2f" stroke-width="2.6" stroke-dasharray="2 2"/></g>
    <g transform="translate(288 23.4)"><path fill="#f2b705" stroke="#e0a526" stroke-width=".6" d="M7.5 0l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></g>
    <!-- 갑판 위 트리 -->
    <path fill="#2e7d32" d="M215 41l6 8h-3l6 7h-3l6 6h-24l6-6h-3l6-7h-3z"/><circle cx="215" cy="41" r="2.2" fill="#f2b705"/><circle cx="212" cy="53" r="1.3" fill="#e53935"/><circle cx="219" cy="57" r="1.3" fill="#f2b705"/><circle cx="210" cy="59.5" r="1.3" fill="#fff"/>
    <!-- 굴뚝 산타 모자 -->
    <path fill="#d32f2f" d="M265 40Q270 31 282 31Q293 31 298 37L294 39Q290 35 286 35Q289 37 289 40z"/><rect x="260" y="38" width="34" height="6" rx="3" fill="#fff"/><circle cx="298" cy="37" r="3" fill="#fff"/>
    <!-- 등대 산타 모자 -->
    <path fill="#d32f2f" d="M38.5 55Q41 45 47 45Q53 46 55.5 51L52.5 53Q50 50 48 50Q50 52 49.5 55z"/><rect x="36" y="53.5" width="16" height="4" rx="2" fill="#fff"/><circle cx="55.5" cy="51" r="1.9" fill="#fff"/>
    <!-- 선체 리스 -->
    <circle cx="356" cy="131" r="7" fill="none" stroke="#3fa34d" stroke-width="3.6"/><circle cx="351" cy="127" r="1.3" fill="#e53935"/><circle cx="361" cy="134" r="1.3" fill="#e53935"/><path fill="#e53935" d="M356 137l-4 3 4-1 4 1z"/>
`;
function xmasDecorate(){
  document.querySelectorAll("svg.hero-art") /* 사진(img)일 땐 장식 안 넣음 */.forEach(svg=>{
    if(svg.querySelector(".xm-art"))return;
    svg.insertAdjacentHTML("beforeend",`<g class="xm-art">${XMAS_ART}</g>`);
  });
}
(function(){
  try{
    if(typeof document==="undefined"||!document.documentElement||!document.head)return;
    if(!xmasOn(window.XMAS,location.search,new Date()))return;
    document.documentElement.setAttribute("data-xmas","");
    const l=document.createElement("link");l.rel="stylesheet";l.href="css/xmas.css?v="+XMAS_CSS_V;document.head.appendChild(l);
    // 첫 화면은 언어를 바꿀 때마다 새로 그려지므로, 그림이 생길 때마다 장식을 다시 넣음
    const go=()=>{xmasDecorate();new MutationObserver(xmasDecorate).observe(document.body,{childList:true,subtree:true})};
    if(document.body)go();else document.addEventListener("DOMContentLoaded",go);
  }catch(e){}
})();
