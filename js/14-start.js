/* 앱 시작: 첫 화면을 그리고 크루즈·맛집 데이터를 불러옴
   담당: ② 화면 */

render();
// 로고 '도크 앤 고'를 누르면 처음 화면으로 (2026-12-11 사용자 요청)
// 결과 화면에서는 '처음으로' 버튼(#againBtn)과 똑같이 정리하고 돌아감, 질문 화면에서는 첫 화면으로만 돌아감, 첫 화면에서는 맨 위로
(function(){
  const b=document.querySelector("header .brand");if(!b)return;
  b.setAttribute("role","button");b.tabIndex=0;b.style.cursor="pointer";
  const goHome=()=>{
    const again=document.getElementById("againBtn");
    if(state.screen==="result"&&again){again.click();return}
    if(state.screen!=="home"){state.screen="home";state.q=0;render();return}
    window.scrollTo({top:0,behavior:"smooth"});
  };
  b.addEventListener("click",goHome);
  b.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();goHome()}});
})();
const cruisesReady=loadCruises(); // 다시 열었을 때 결과 화면 이어 보기가 기다림 (js/19d-resume.js)
loadFoods();
