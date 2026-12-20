/* ---------- "일정" 탭 카드에 영업시간 한 줄 ----------
   담당: 황민수 (2026-12-07 사용자 요청: 일정 탭에도 영업시간 넣어줘)
   - 일정 탭 각 장소 카드의 설명 줄 바로 아래에 "🕒 영업 11:30~21:00 · 브레이크 15:00~17:00"
   - 글은 지도 탭 코스 목록과 같은 placeHoursLine (js/11c-food-break.js) → 두 탭이 늘 같게 나옴
     맛집은 맛집 목록 글(구글 종합 리스트 값), 관광지는 js/02-places.js open·close. 둘 다 없으면 안 붙임
   - renderResult(js/12-result.js)가 그린 뒤에 카드에 덧붙임. 원래 파일은 고치지 않음
   - 되돌리려면 index.html에서 이 파일 줄만 지우면 됨

   붙이는 법
   - index.html 에서 16d-custom-hours.js 바로 아래에 <script src="js/12f-tl-hours.js"></script> */

if(typeof renderResult==="function"){
  const renderResultTlHrs=renderResult;
  renderResult=function(s,a){
    renderResultTlHrs(s,a);
    if(typeof placeHoursLine!=="function"||!lastR?.sim?.stops)return;
    const L=state.lang,stops=lastR.sim.stops;
    document.querySelectorAll("#tab-tl .tl.stop[data-i]").forEach(li=>{
      const st=stops[+li.dataset.i];
      if(!st||st.p.id!==li.dataset.id||li.querySelector(".tlhrs"))return;
      const t=placeHoursLine(st.p,L);if(!t)return;
      const d=li.querySelector(".stopcard .d");if(!d)return;
      d.insertAdjacentHTML("afterend",`<span class="tlhrs">🕒 ${esc(t)}</span>`);
    });
  };
  document.head.insertAdjacentHTML("beforeend",`<style>.stopcard .tlhrs{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}</style>`);
}
