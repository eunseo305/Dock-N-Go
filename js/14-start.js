/* 앱 시작: 첫 화면을 그리고 크루즈·맛집 데이터를 불러옴
   담당: ② 화면 */

render();
const cruisesReady=loadCruises(); // 다시 열었을 때 결과 화면 이어 보기가 기다림 (js/19d-resume.js)
loadFoods();
