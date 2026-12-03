/* 결과 화면 지도: 아래로 내리면 지도가 위쪽 탭 줄 바로 밑에 붙어 따라오고, 살짝 작아짐 (2026-12-03 사용자 요청)
   담당: ② 화면
   - 지도 탭(#tab-map)에서만. 코스 순서·화장실 목록을 내려 보면서 지도를 계속 볼 수 있게
   - 붙는 순간 지도 높이를 MAP_STICKY_H로 부드럽게 줄임. 줄어든 만큼 지도 아래 여백을 늘려서 아래 목록이 튀어 오르지 않게 함
   - 다시 위로 올려 지도가 원래 자리로 돌아오면 원래 크기로
   - 네이버 지도는 크기가 바뀐 뒤 setSize로 다시 맞춤 (가운데는 그대로). 그림 약도(#smap)는 상자 높이만 줄임
   - 화면이 아주 낮은 기기(MAP_STICKY_MIN_VH 미만)에서는 붙이지 않음 (목록 볼 자리가 너무 좁아져서)
   - 붙는 위치: 위쪽 탭 줄(.rtabs, 이미 상단 고정) 높이만큼 아래. 스타일은 css/style.css 맨 아래 */
const MAP_STICKY_H=190,MAP_STICKY_MIN_VH=560,MAP_STICKY_MS=250;

function mapStickyEls(){
  const box=document.querySelector("#tab-map:not([hidden]) .mapbox");
  if(!box)return null;
  // 지도가 원래 있던 자리를 알려 주는 0px 표시 (지도 바로 앞). 화면을 다시 그리면 없어지므로 그때마다 만듦
  let mark=box.previousElementSibling;
  if(!mark||!mark.classList.contains("map-mark")){
    mark=document.createElement("div");mark.className="map-mark";mark.setAttribute("aria-hidden","true");box.before(mark);
    // .rpanel은 칸 사이 간격(gap)이 있어서, 표시가 끼면 간격이 한 번 더 생김 → 그만큼 당겨 둠
    const gap=parseFloat(getComputedStyle(box.parentElement).rowGap)||0;
    if(gap)mark.style.marginBottom=-gap+"px";
  }
  const area=[...box.querySelectorAll("#nmap,#smap")].find(e=>e.offsetHeight>0)||null;
  return {box,mark,area};
}
// 네이버 지도 크기를 상자에 다시 맞춤 (가운데 유지)
function mapStickyResize(area){
  if(!area||area.id!=="nmap"||typeof nmapObj==="undefined"||!nmapObj||!window.naver?.maps)return;
  const c=nmapObj.getCenter();
  nmapObj.setSize(new naver.maps.Size(area.clientWidth||360,area.clientHeight||MAP_STICKY_H));
  nmapObj.setCenter(c);
}
function mapStickySet(on,e){
  const {box,area}=e;
  if(on===box.classList.contains("stuck")||!area)return;
  clearTimeout(box._msT);
  if(on){
    const h0=area.offsetHeight;
    if(h0<=MAP_STICKY_H)return;
    box.dataset.h0=h0;
    area.style.height=h0+"px";void area.offsetHeight; // 지금 높이에서 출발해야 부드럽게 줄어듦
    box.classList.add("stuck");
    area.style.height=MAP_STICKY_H+"px";
    box.style.marginBottom=(h0-MAP_STICKY_H)+"px";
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
let mapStickyRaf=0;
function mapStickyCheck(){
  mapStickyRaf=0;
  const e=mapStickyEls();if(!e)return;
  const tabs=document.getElementById("rtabs"),top=tabs?tabs.offsetHeight:0;
  e.box.style.top=top+"px";
  const ok=innerHeight>=MAP_STICKY_MIN_VH&&!state.mapFull;
  e.box.classList.toggle("sticky-ok",ok);
  mapStickySet(ok&&e.mark.getBoundingClientRect().top<top-1,e);
}
const mapStickyQueue=()=>{if(!mapStickyRaf)mapStickyRaf=requestAnimationFrame(mapStickyCheck)};
addEventListener("scroll",mapStickyQueue,{passive:true});
addEventListener("resize",mapStickyQueue);
// 결과 화면을 다시 그린 뒤(탭 바꾸기·화장실 켜기 등)에도 바로 맞춤
{
  const rr=renderResult;
  renderResult=function(s,a){const out=rr(s,a);mapStickyQueue();return out};
}
document.addEventListener("click",e=>{if(e.target.closest?.("#rtabs"))mapStickyQueue()});
