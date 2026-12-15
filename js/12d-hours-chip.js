/* 결과 화면 '내 선택' 칩에 머무는 시간 추가
   담당: ② 화면

   하는 일
   - '내 선택 · 눌러서 바꿀 수 있어요' 상자의 크루즈 칩 바로 뒤에 머무는 시간 칩(⏱ 4시간)을 넣음
   - 누르면 질문 화면과 같은 3~8시간 버튼이 팝업으로 뜸 (js/12-result.js openPrefModal + js/08b-q-hours.js qBody("hours"))
   - 시간을 정하지 않았으면(AI 글에 시간이 없었던 경우) "⏱ 최대한 오래" = 출항 2시간 전까지
   - 시간이 바뀌면 손님이 고쳐 둔 경로 순서는 처음부터 다시 짬
     (경로를 고쳐 둔 상태에서는 새 시간으로 장소를 다시 고르지 않기 때문. 크루즈를 바꿀 때와 같은 방식)

   붙이는 법: index.html 에서 12c-review-popup.js 다음 줄 (12-result.js, 08b-q-hours.js 보다 뒤) */

const HCHIP_T={
  ko:{max:"최대한 오래"},
  en:{max:"As long as possible"},
  ja:{max:"できるだけ長く"},
  zh:{max:"尽量久"}};

(function hookHoursChip(){
  let lastHours=state.a.hours;
  // 머무는 시간이 바뀌었으면 고쳐 둔 경로를 비워서 새 시간으로 다시 짜게 함
  onResult({id:"hours-reset",order:20,before(){
    if(state.a.hours!==lastHours){
      if(lastHours!==undefined||state.a.hours!=null){state.route=null;state.addAt=null;state.editing=false}
      lastHours=state.a.hours;
    }
  }});
  onResult({id:"hours-chip",order:40,after(s,a){
    const shipChip=s.querySelector('.mysel [data-edit="ship"]');
    if(!shipChip||s.querySelector('.mysel [data-edit="hours"]'))return;
    const L=state.lang,E=EDT[L]||EDT.en,H=HCHIP_T[L]||HCHIP_T.en,m=state.a.hours;
    const label="⏱ "+(m?fmtDur(m,L):H.max);
    const b=shipChip.cloneNode(true);
    b.dataset.edit="hours";
    b.setAttribute("aria-label",E.chipAria(label));
    // 맨 앞 ▾ 그림은 그대로 두고 글자만 바꿈
    [...b.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());
    b.append(label);
    b.onclick=()=>openPrefModal("hours",s,a,b);
    shipChip.after(b);
  }});
})();
