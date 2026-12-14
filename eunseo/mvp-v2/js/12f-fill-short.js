/* 시간 채움 안내 팝업 줄이기 (js/12e-fill-popup.js)
   담당: ② 화면

   2026-12-03 사용자 요청: 팝업에는 아래 세 줄만 남김
   - 제목: "시간을 채우려고 다른 곳도 넣었어요"
   - "머무는 시간을 채우려고 함께 넣은 곳: ○○"
   - "일정 탭의 경로 수정에서 빼거나 바꿀 수 있어요."
   뺀 줄: "고르신 ○○에 맞는 곳: …" / "고르신 ○○에 맞는 곳을 이 코스에 넣지 못했어요." (+ 휴무 안내)

   하는 일: 12e 가 팝업을 그린 직후, 설명 문단(#fill-p)에서 마지막 줄(함께 넣은 곳)만 남김.
   팝업을 띄우는 조건·순서는 12e 그대로.

   붙이는 법: index.html 에서 12e-fill-popup.js 다음 줄 */

(function shortFillPopup(){
  if(typeof showFillPopup!=="function")return;
  const orig=showFillPopup;
  showFillPopup=function(r,onDone){
    orig(r,onDone);
    const p=document.getElementById("fill-p");
    // 문단 = <b>맞는 곳</b> [<br>휴무 안내] <br> 함께 넣은 곳 → 맨 끝 글(함께 넣은 곳)만 남김
    if(p&&p.lastChild&&p.lastChild.nodeType===3)p.replaceChildren(p.lastChild);
  };
})();
