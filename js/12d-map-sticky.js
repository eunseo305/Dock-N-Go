/* 결과 화면 지도 탭: 아래로 내려도 지도와 "코스 순서 | 화장실" 탭이 위에 고정되고, 그 아래 목록만 움직임
   담당: ② 화면
   - 2026-12-03 사용자 요청: 광고는 지도 위로(js/12-result.js), 지도는 움직이지 않게, 목록 탭도 고정
   - 2026-12-03 사용자 요청: 고정된 채로 내리면 일정이 잘 보이게 지도 크기를 조금(MAP_STICKY_SCALE) 줄임
     · 줄어든 만큼 지도 아래 여백을 늘려 아래 목록이 튀어 오르지 않게 함. 맨 위로 올리면 원래 크기로
     · 네이버 지도는 크기가 바뀐 뒤 setSize로 다시 맞춤 (가운데 유지). 그림 약도(#smap)는 상자 높이만 줄임
   - 지도(.mapbox)는 위쪽 탭 줄(.rtabs, 이미 상단 고정) 바로 밑에, 목록 탭(.subtabs)은 지도 바로 밑에 붙음
     붙는 위치는 탭 줄·지도의 실제 높이로 맞춤 (언어·화면 폭에 따라 줄바꿈되면 높이가 바뀌어서)
   - 고정했을 때 목록이 보일 자리가 MAP_STICKY_MIN_ROOM px도 안 남는 낮은 화면, 전체 지도 보기에서는 붙이지 않음
   - 스타일은 css/style.css 맨 아래 */
const MAP_STICKY_MIN_ROOM=120,MAP_STICKY_SCALE=.72,MAP_STICKY_MS=250;

let mapStickyRaf=0;
const mapStickyRO=typeof ResizeObserver==="function"?new ResizeObserver(()=>mapStickyQueue()):null;
// 지도가 원래 있던 자리를 알려 주는 0px 표시 (지도 바로 앞). 화면을 다시 그리면 없어지므로 그때마다 만듦
function mapStickyMark(box){
  let mark=box.previousElementSibling;
  if(mark&&mark.classList.contains("map-mark"))return mark;
  mark=document.createElement("div");mark.className="map-mark";mark.setAttribute("aria-hidden","true");box.before(mark);
  // .rpanel은 칸 사이 간격(gap)이 있어서, 표시가 끼면 간격이 한 번 더 생김 → 그만큼 당겨 둠
  const gap=parseFloat(getComputedStyle(box.parentElement).rowGap)||0;
  if(gap)mark.style.marginBottom=-gap+"px";
  return mark;
}
// 네이버 지도 크기를 상자에 다시 맞춤 (가운데 유지)
function mapStickyResize(area){
  if(!area||area.id!=="nmap"||typeof nmapObj==="undefined"||!nmapObj||!window.naver?.maps)return;
  const c=nmapObj.getCenter();
  nmapObj.setSize(new naver.maps.Size(area.clientWidth||360,area.clientHeight||320));
  nmapObj.setCenter(c);
}
// 지도의 원래 높이. 줄어드는·되돌아오는 도중(style.height가 있음)에는 처음에 적어 둔 값을 씀
const mapStickyFull=(box,area)=>area.style.height&&+box.dataset.h0||area.offsetHeight;
/* 지도를 다 줄였을 때 목록이 보일 자리(px)
   2026-12-08 고침: 줄어드는 도중의 높이로 재서 "자리가 모자람 → 되돌리기 → 자리가 남음 → 줄이기"를 화면을 그릴 때마다 되풀이했음
   (창 높이 약 700px에서 스크롤하면 지도와 목록이 떨렸음) → 지금 높이(areaH)가 얼마든 다 줄인 높이로 셈 */
function mapStickyRoom({barTop,top,boxH,areaH,fullH,subH}){
  return barTop-(top+boxH-areaH+Math.round(fullH*MAP_STICKY_SCALE)+subH);
}
// 지도 줄이기(on=true)·되돌리기
function mapStickyShrink(box,area,on){
  if(!area||on===box.classList.contains("stuck"))return;
  clearTimeout(box._msT);
  if(on){
    const h0=mapStickyFull(box,area),h1=Math.round(h0*MAP_STICKY_SCALE);
    box.dataset.h0=h0;
    if(!area.style.height){area.style.height=h0+"px";void area.offsetHeight} // 지금 높이에서 출발해야 부드럽게 줄어듦
    box.classList.add("stuck");
    area.style.height=h1+"px";
    box.style.marginBottom=(h0-h1)+"px";
  }else{
    const h0=+box.dataset.h0||area.scrollHeight;
    box.classList.remove("stuck");
    area.style.height=h0+"px";
    box.style.marginBottom="0px";
  }
  box._msT=setTimeout(()=>{
    if(!on){area.style.height="";box.style.marginBottom=""}
    mapStickyResize(area);
  },MAP_STICKY_MS+30);
}
function mapStickyCheck(){
  mapStickyRaf=0;
  const panel=document.querySelector("#tab-map:not([hidden])");if(!panel)return;
  const box=panel.querySelector(".mapbox"),sub=panel.querySelector(".subtabs");if(!box)return;
  const tabs=document.getElementById("rtabs"),top=tabs?tabs.offsetHeight:0;
  const mark=mapStickyMark(box),area=[...box.querySelectorAll("#nmap,#smap")].find(e=>e.offsetHeight>0)||null;
  // 네이버 지도가 늦게 뜨거나 버튼 줄이 줄바꿈되면 높이가 바뀌므로 지켜봄 (줄어드는 동안에도 목록 탭 위치를 따라 맞춤)
  if(mapStickyRO){for(const el of [box,tabs])if(el&&!el._msRO){mapStickyRO.observe(el);el._msRO=1}}
  // 목록이 보일 자리 = 아래 고정 버튼 줄(.bar) 위쪽 - (탭 줄 + 줄어든 지도 + 목록 탭)
  const bar=document.querySelector(".bar"),barTop=bar&&getComputedStyle(bar).position==="fixed"?bar.getBoundingClientRect().top:innerHeight;
  const room=mapStickyRoom({barTop,top,boxH:box.offsetHeight,areaH:area?area.offsetHeight:0,fullH:area?mapStickyFull(box,area):0,subH:sub?sub.offsetHeight:0});
  const ok=room>=MAP_STICKY_MIN_ROOM&&!state.mapFull;
  panel.classList.toggle("map-pin",ok);
  box.style.top=ok?top+"px":"";
  // 지도가 원래 자리를 지나 위에 붙었으면 줄이고, 다시 원래 자리로 오면 되돌림
  mapStickyShrink(box,area,ok&&mark.getBoundingClientRect().top<top-1);
  if(sub)sub.style.top=ok?top+box.offsetHeight+"px":"";
}
const mapStickyQueue=()=>{if(!mapStickyRaf)mapStickyRaf=requestAnimationFrame(mapStickyCheck)};
addEventListener("scroll",mapStickyQueue,{passive:true});
addEventListener("resize",mapStickyQueue);
// 결과 화면을 다시 그린 뒤(탭 바꾸기·화장실 켜기 등)에도 바로 맞춤
{
  const rr=renderResult;
  renderResult=function(s,a){const out=rr(s,a);mapStickyQueue();return out};
}
document.addEventListener("click",e=>{if(e.target.closest?.("#rtabs,.mapbox"))mapStickyQueue()});
