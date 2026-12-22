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
const MAP_STICKY_MIN_ROOM=120,MAP_STICKY_SCALE=.72,MAP_STICKY_MS=120; // 줄고 늘어나는 시간 250→120ms (2026-12-11 사용자 요청, css/style.css transition과 같게)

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
  // 2026-12-22 사용자 요청: 코스 순서를 누른 직후(지도가 그 장소로 가는 중)에는 지금 가운데 대신 가던 곳(_goal, js/10-map.js)으로
  // (예전엔 가는 도중의 가운데로 setCenter 해서 지도가 끝까지 못 가고 멈췄음)
  const g=nmapObj._goal,going=g&&Date.now()-g.t<MAP_GOAL_MS;
  const c=going?g.c:nmapObj.getCenter();
  nmapObj.setSize(new naver.maps.Size(area.clientWidth||360,area.clientHeight||320));
  if(going&&typeof nmapObj.morph==="function")nmapObj.morph(c,g.z);else nmapObj.setCenter(c);
}
const MAP_GOAL_MS=2500; // 코스 순서를 누른 뒤 이 시간 안에 지도 크기가 바뀌면 가던 곳으로 마저 감
// 지도의 원래 높이. 줄어드는·되돌아오는 도중(style.height가 있음)에는 처음에 적어 둔 값을 씀
const mapStickyFull=(box,area)=>area.style.height&&+box.dataset.h0||area.offsetHeight;
/* 지도를 다 줄였을 때 목록이 보일 자리(px)
   2026-12-08 고침: 줄어드는 도중의 높이로 재서 "자리가 모자람 → 되돌리기 → 자리가 남음 → 줄이기"를 화면을 그릴 때마다 되풀이했음
   (창 높이 약 700px에서 스크롤하면 지도와 목록이 떨렸음) → 지금 높이(areaH)가 얼마든 다 줄인 높이로 셈 */
function mapStickyRoom({barTop,top,boxH,areaH,fullH,subH}){
  return barTop-(top+boxH-areaH+Math.round(fullH*MAP_STICKY_SCALE)+subH);
}
// 지도 줄이기(on=true)·되돌리기
/* 2026-12-22 사용자 요청: 줄어든 만큼 채우는 여백을 지도 밑이 아니라 목록 탭(.subtabs) 밑에 둠
   (지도 밑에 두면 지도가 막 붙은 뒤 그 여백만큼(약 54px) 지도와 목록 탭 사이가 벌어져, 목록이 지도 뒤로 넘어가는 게 보였음) */
function mapStickyShrink(box,area,on,sub){
  const gapEl=sub||box;
  if(!area||on===box.classList.contains("stuck"))return;
  clearTimeout(box._msT);
  if(on){
    const h0=mapStickyFull(box,area),h1=Math.round(h0*MAP_STICKY_SCALE);
    box.dataset.h0=h0;
    if(!area.style.height){area.style.height=h0+"px";void area.offsetHeight} // 지금 높이에서 출발해야 부드럽게 줄어듦
    box.classList.add("stuck");
    area.style.height=h1+"px";
    gapEl.style.marginBottom=(h0-h1)+"px";
  }else{
    const h0=+box.dataset.h0||area.scrollHeight;
    box.classList.remove("stuck");
    area.style.height=h0+"px";
    gapEl.style.marginBottom="0px";
  }
  box._msT=setTimeout(()=>{
    if(!on){area.style.height="";gapEl.style.marginBottom=""}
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
  mapStickyShrink(box,area,ok&&mark.getBoundingClientRect().top<top-1,sub);
  if(sub)sub.style.top=ok?top+box.offsetHeight+"px":"";
}
const mapStickyQueue=()=>{if(!mapStickyRaf)mapStickyRaf=requestAnimationFrame(mapStickyCheck)};
addEventListener("scroll",mapStickyQueue,{passive:true});
addEventListener("resize",mapStickyQueue);
// 결과 화면을 다시 그린 뒤(탭 바꾸기·화장실 켜기 등)에도 바로 맞춤
onResult({id:"map-sticky",order:80,after:()=>mapStickyQueue()});
document.addEventListener("click",e=>{if(e.target.closest?.("#rtabs,.mapbox"))mapStickyQueue()});

/* 코스 목록에서 누른 줄을 목록 보이는 칸의 가운데로 (2026-12-11 사용자 요청)
   보이는 칸 = 위에 고정되어 줄어든 지도·목록 탭 아래 ~ 아래 고정 버튼 줄 위
   - 첫 줄들처럼 가운데로 올릴 수 없으면 지도가 막 고정되는 위치까지만, 마지막 줄들은 페이지 끝까지만 감
   - 지도를 고정할 수 없으면(낮은 화면·전체 지도 보기) false → 10-map.js의 예전 동작 */
function crCenter(row){
  const panel=document.querySelector("#tab-map.map-pin:not([hidden])");if(!panel||!row)return false;
  const box=panel.querySelector(".mapbox"),sub=panel.querySelector(".subtabs"),mark=panel.querySelector(".map-mark");if(!box||!mark)return false;
  const tabs=document.getElementById("rtabs"),top=tabs?tabs.offsetHeight:0;
  const area=[...box.querySelectorAll("#nmap,#smap")].find(e=>e.offsetHeight>0)||null;
  const fullH=area?mapStickyFull(box,area):0,areaH=area?area.offsetHeight:0;
  const listTop=top+box.offsetHeight-areaH+Math.round(fullH*MAP_STICKY_SCALE)+(sub?sub.offsetHeight:0); // 지도가 줄어든 뒤 목록이 시작하는 화면 위치
  const bar=document.querySelector(".bar"),barTop=bar&&getComputedStyle(bar).position==="fixed"?bar.getBoundingClientRect().top:innerHeight;
  const rr=row.getBoundingClientRect(),rowMid=rr.top+scrollY+rr.height/2;
  const stuckY=mark.getBoundingClientRect().top+scrollY-top+2; // 이만큼 내려야 지도가 위에 고정되고 줄어듦
  const maxY=document.documentElement.scrollHeight-innerHeight;
  let y=Math.min(maxY,rowMid-(listTop+barTop)/2);
  // 첫 줄(크루즈터미널 등)처럼 가운데로 올릴 수 없으면 지도를 줄이지 않고 원래 크기로 (2026-12-11 사용자 요청: 작아진 지도·위 여백이 싫음)
  // 지도가 줄어든 뒤에도 줄어든 만큼(shrink) 더 내려가야 목록 탭이 지도 밑에 붙음 → 그 전에 멈추면 지도와 목록 탭 사이가 비어 보임
  const shrink=fullH-Math.round(fullH*MAP_STICKY_SCALE);
  if(y<stuckY+shrink)y=stuckY-4;
  window.scrollTo({top:Math.max(0,y),behavior:"smooth"});
  return true;
}

/* 결과 화면 아래 여백 = 아래 고정 버튼 줄 높이만큼만 (2026-12-11 사용자 요청: 코스 목록이 끝나면 더 내려가지 않게)
   버튼 줄 높이(--bar-h)는 언어·글자 크기·아이폰 아래 여백에 따라 달라서 재서 넣음 (css/style.css 맨 아래) */
{
  const setBarH=()=>{const b=document.querySelector(".bar-inner");if(b)document.documentElement.style.setProperty("--bar-h",b.offsetHeight+"px")};
  if(typeof ResizeObserver==="function"){const b=document.querySelector(".bar-inner");if(b)new ResizeObserver(setBarH).observe(b)}
  addEventListener("resize",setBarH);setBarH();
}
