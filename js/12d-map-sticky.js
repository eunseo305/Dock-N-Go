/* 결과 화면 지도 탭: 아래로 내려도 지도와 "코스 순서 | 화장실" 탭이 위에 고정되고, 그 아래 목록만 움직임
   담당: ② 화면
   - 2026-12-03 사용자 요청: 광고는 지도 위로(js/12-result.js), 지도 크기는 그대로, 지도는 움직이지 않게
   - 지도(.mapbox)는 위쪽 탭 줄(.rtabs, 이미 상단 고정) 바로 밑에, 목록 탭(.subtabs)은 지도 바로 밑에 붙음
   - 붙는 위치는 탭 줄·지도의 실제 높이로 맞춤 (언어·화면 폭에 따라 줄바꿈되면 높이가 바뀌어서)
   - 고정했을 때 목록이 보일 자리가 MAP_STICKY_MIN_ROOM px도 안 남는 낮은 화면, 전체 지도 보기에서는 붙이지 않음
   - 스타일은 css/style.css 맨 아래 */
const MAP_STICKY_MIN_ROOM=120;

let mapStickyRaf=0;
const mapStickyRO=typeof ResizeObserver==="function"?new ResizeObserver(()=>mapStickyQueue()):null;
function mapStickyCheck(){
  mapStickyRaf=0;
  const panel=document.querySelector("#tab-map:not([hidden])");if(!panel)return;
  const box=panel.querySelector(".mapbox"),sub=panel.querySelector(".subtabs");if(!box)return;
  const tabs=document.getElementById("rtabs"),top=tabs?tabs.offsetHeight:0;
  // 네이버 지도가 늦게 뜨거나 버튼 줄이 줄바꿈되면 높이가 바뀌므로 지켜봄
  if(mapStickyRO){for(const el of [box,tabs])if(el&&!el._msRO){mapStickyRO.observe(el);el._msRO=1}}
  // 목록이 보일 자리 = 아래 고정 버튼 줄(.bar) 위쪽 - (탭 줄 + 지도 + 목록 탭)
  const bar=document.querySelector(".bar"),barTop=bar&&getComputedStyle(bar).position==="fixed"?bar.getBoundingClientRect().top:innerHeight;
  const room=barTop-(top+box.offsetHeight+(sub?sub.offsetHeight:0));
  const ok=room>=MAP_STICKY_MIN_ROOM&&!state.mapFull;
  panel.classList.toggle("map-pin",ok);
  box.style.top=ok?top+"px":"";
  if(sub)sub.style.top=ok?top+box.offsetHeight+"px":"";
}
const mapStickyQueue=()=>{if(!mapStickyRaf)mapStickyRaf=requestAnimationFrame(mapStickyCheck)};
addEventListener("resize",mapStickyQueue);
// 결과 화면을 다시 그린 뒤(탭 바꾸기·화장실 켜기 등)에도 바로 맞춤
{
  const rr=renderResult;
  renderResult=function(s,a){const out=rr(s,a);mapStickyQueue();return out};
}
document.addEventListener("click",e=>{if(e.target.closest?.("#rtabs,.mapbox"))mapStickyQueue()});
