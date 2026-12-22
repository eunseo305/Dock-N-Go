/* 지도 사진 확대 카드가 지도 밖으로 잘리지 않게 (js/10-map.js의 사진 카드)
   담당: ② 화면

   2026-12-04 사용자 요청: "지도에 있는 사진을 확대하면 지도가 잘려 보여"
   - 원인: 확대 카드는 번호 핀 위쪽으로 커져서, 지도 위쪽에 있는 장소면 카드 윗부분이 지도 상자 밖으로 나가 잘림
     (지도가 위에 고정돼 작아졌을 때(js/12d-map-sticky.js)는 더 많이 잘림)
   - 하는 일: 사진을 확대한 뒤 카드가 네이버 지도 상자 안에 다 들어오도록 지도를 그만큼 옮김 (panBy)
     지도 크기가 바뀔 때(고정되며 작아질 때 등)도 다시 맞춤
   - 그림 약도(#smap, 네이버 지도가 안 뜰 때)는 그대로

   붙이는 법: index.html 에서 12d-map-sticky.js 다음 줄 */

const PHOTO_FIT_PAD=8; // 카드와 지도 가장자리 사이에 남길 여백(px)

function photoFit(){
  if(typeof nmapObj==="undefined"||!nmapObj||!window.naver?.maps||state.photoBig==null)return;
  const area=document.getElementById("nmap"),card=document.querySelector(".nphoto.big .box");
  if(!area||!card||!area.offsetHeight)return;
  const a=area.getBoundingClientRect(),c=card.getBoundingClientRect(),P=PHOTO_FIT_PAD;
  // 카드가 지도보다 크면 위쪽·왼쪽이 보이게 맞춤
  let dx=0,dy=0;
  if(c.top<a.top+P)dy=a.top+P-c.top;else if(c.bottom>a.bottom-P)dy=Math.max(a.bottom-P-c.bottom,a.top+P-c.top);
  if(c.left<a.left+P)dx=a.left+P-c.left;else if(c.right>a.right-P)dx=Math.max(a.right-P-c.right,a.left+P-c.left);
  // panBy(+값)은 지도 내용을 반대쪽으로 옮기므로 부호를 바꿔서 넘김
  if(Math.abs(dx)>1||Math.abs(dy)>1)nmapObj.panBy(new naver.maps.Point(-Math.round(dx),-Math.round(dy)));
}
// 마커가 다시 그려진 다음(다음 화면 그리기 뒤)에 맞춤
const photoFitSoon=()=>requestAnimationFrame(()=>requestAnimationFrame(photoFit));

if(typeof togglePhoto==="function"){
  const orig=togglePhoto;
  togglePhoto=function(i,r){const out=orig(i,r);photoFitSoon();return out};
}
/* 코스 순서에서 장소를 누를 때 (js/10-map.js wireCourse)
   2026-12-04 사용자 요청: 사진이 켜져 있으면 핀을 가운데보다 조금 아래에 둬서 확대 사진과 핀이 같이 보이게
   - 사진이 꺼져 있으면 지금처럼 핀이 정가운데
   - 2026-12-04 사용자 요청으로 바꿈: 사진이 켜져 있으면 누른 장소의 사진을 자동으로 확대 (예전엔 자동 확대 안 함)
     터미널(T)을 누르면 확대한 사진을 원래 크기로
   - 내리는 거리: 확대 카드(핀 위 169px, .nphoto big 기준점)와 핀(26px)을 합친 덩어리의 가운데가 지도 가운데에 오도록
     = (169-26)/2 ≈ 72px. 지도가 작아도 핀이 지도 밖으로 나가지 않게 지도 높이 절반 - 핀 - 여백까지만 */
const PHOTO_CARD_UP=169,PHOTO_PIN_H=26;
function photoCenterShift(c,z){
  const area=document.getElementById("nmap");
  if(!state.photosOn||!area||!nmapObj.getProjection)return c;
  const px=Math.max(0,Math.min((PHOTO_CARD_UP-PHOTO_PIN_H)/2,area.clientHeight/2-PHOTO_PIN_H-PHOTO_FIT_PAD));
  // 지금 배율에서 1px이 위도 몇 도인지 재고, 옮겨 갈 배율(z)에 맞게 바꿈 (배율 1 올라가면 반)
  const pr=nmapObj.getProjection(),a=pr.fromOffsetToCoord(new naver.maps.Point(0,0)),b=pr.fromOffsetToCoord(new naver.maps.Point(0,100));
  const perPx=(a.lat()-b.lat())/100*Math.pow(2,nmapObj.getZoom()-z);
  // 지도 가운데를 핀보다 위(북쪽)로 → 핀은 가운데보다 아래에 보임
  return new naver.maps.LatLng(c.lat()+px*perPx,c.lng());
}
if(typeof wireCourse==="function"){
  const origWire=wireCourse;
  wireCourse=function(){
    const out=origWire.apply(this,arguments);
    document.querySelectorAll("#coursePanel [data-crid]").forEach(b=>{
      const click=b.onclick;if(!click)return;
      b.onclick=function(e){
        const m=typeof nmapObj!=="undefined"&&nmapObj;
        if(!m||!state.photosOn||!window.naver?.maps)return click.call(this,e);
        // 누른 장소의 사진 카드 확대 (지도를 옮기기 전에 다시 그려야 카드 크기가 맞음)
        if(typeof lastR!=="undefined"&&lastR){
          const i=lastR.sim.stops.findIndex(st=>st.p.id===b.dataset.crid),want=i>=0?i:null;
          if(state.photoBig!==want){state.photoBig=want;refreshMap(lastR)}
        }
        // 원래 동작(지도를 그 장소로 옮김)이 쓰는 morph·setCenter에 넘어가는 가운데 좌표만 바꿔 줌
        const om=m.morph,os=m.setCenter;
        // 옮긴 좌표를 이동 목표(_goal, js/10-map.js)에도 적어 둠 → 지도가 작아진 뒤 마저 갈 때도 같은 곳으로
        const goal=c2=>{if(m._goal)m._goal.c=c2;return c2};
        m.morph=function(c,z,...rest){return om.call(m,goal(photoCenterShift(c,z)),z,...rest)};
        m.setCenter=function(c,...rest){return os.call(m,goal(photoCenterShift(c,m.getZoom())),...rest)};
        try{return click.call(this,e)}finally{m.morph=om;m.setCenter=os;setTimeout(photoFit,700)} // 지도 이동이 끝난 뒤 카드가 잘리면 맞춤
      };
    });
    return out;
  };
}
// 지도 상자 크기가 바뀌면(위에 고정돼 작아지거나 원래대로 커질 때) 다시 맞춤
if(typeof ResizeObserver==="function"){
  const ro=new ResizeObserver(()=>{clearTimeout(ro._t);ro._t=setTimeout(photoFit,120)});
  new MutationObserver(()=>{const m=document.getElementById("nmap");if(m&&!m._pfRO){ro.observe(m);m._pfRO=1}})
    .observe(document.body,{childList:true,subtree:true});
}
