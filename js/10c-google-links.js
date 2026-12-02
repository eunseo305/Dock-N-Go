/* "네이버 지도" 버튼 옆에 "구글 지도" 버튼 붙이기
   담당: ② 화면

   하는 일
   - 화면에 "네이버 지도" 버튼(동선 일정 js/04-sample-data.js 의 mapLinks, 맛집 목록 js/11-food.js)이
     나타날 때마다 같은 검색어로 구글 지도 검색 버튼을 옆에 붙임. 지도 화면(네이버)은 그대로.
   - 순서: 한국어는 네이버 → 구글, 영·일·중은 구글 → 네이버 (외국인 손님에게 익숙한 구글을 앞에)
   - 구글 지도 검색 주소(https://www.google.com/maps/search/?api=1&query=…)라서 API 키가 필요 없음.
   - 원래 파일은 고치지 않고, 화면이 바뀌는 것을 지켜보다가(MutationObserver) 버튼을 붙임.

   붙이는 법
   - index.html 에서 14-start.js 바로 위에 <script src="js/10c-google-links.js"></script> */

const GMAP_T={ko:"구글 지도",en:"Google Maps",ja:"Googleマップ",zh:"谷歌地图"};
const NAVER_SEARCH="https://map.naver.com/p/search/";

function addGoogleLinks(root){
  root.querySelectorAll(`.maps a[href^="${NAVER_SEARCH}"]:not([data-gl])`).forEach(a=>{
    a.dataset.gl="1";
    // 네이버 링크의 검색어(이미 encodeURIComponent 된 값)를 그대로 씀. 예: 부산 영도 태종대
    const q=a.getAttribute("href").slice(NAVER_SEARCH.length);
    const g=document.createElement("a");
    g.href="https://www.google.com/maps/search/?api=1&query="+q;
    g.target="_blank";g.rel="noopener";g.dataset.gl="1";
    g.textContent=GMAP_T[state.lang]||GMAP_T.en;
    if(state.lang==="ko")a.after(g);else a.before(g);
  });
}

(function watchGoogleLinks(){
  addGoogleLinks(document.body);
  // 결과 화면·맛집 탭·팝업이 다시 그려질 때마다 새 네이버 버튼을 찾아 붙임 (이미 붙인 건 data-gl 로 건너뜀)
  new MutationObserver(()=>addGoogleLinks(document.body)).observe(document.body,{childList:true,subtree:true});
})();
