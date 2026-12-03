/* 여유 시간 팝업: 코스가 일찍 끝나서 터미널 도착 기한까지 1시간 이상 남으면 알려 줌 (확인 버튼 하나)
   담당: ② 화면
   - 손님이 "아 그렇구나" 하고 알 수 있게 하는 안내라서 고를 것 없이 확인만 누름
   - 새 코스가 나왔을 때 한 번만 띄움. 탭을 바꾸거나 머무는 시간을 고칠 때(state.route가 생김)는 다시 띄우지 않음
   - 같은 배·날짜·동행·관심사·코스 길이면 같은 코스로 보고 다시 띄우지 않음 (state.spareKey)
   - 결과 화면 위 안내 상자의 초록색 "여유 시간" 줄은 그대로 둠 (js/12-result.js) */

const SPARE_MIN=60; // 이 분 이상 남으면 띄움 (js/12-result.js의 초록색 줄과 같은 기준)
// 2026-12-03 고침: 손님이 "4시간"을 골랐는데 출항 기준으로 "여유 5시간, 20:00까지 오세요"라고 떠서
// 코스 끝(15:00)과 기한(20:00) 중 언제 돌아가야 하는지 헷갈렸음 → 코스가 끝나는 시각을 먼저 보여 주고,
// 머무는 시간을 골랐으면 그 시간과 비교한 여유만 셈. 기한은 "늦어도"로 따로 한 줄
const SPARET={
  ko:{h:"여유 시간이 있어요",end:t=>`이 코스는 ${t}에 터미널에 돌아와요.`,early:(d,h)=>`고른 ${h}보다 ${d} 일찍 끝나요.`,by:t=>`늦어도 ${t}까지는 터미널에 돌아와야 해요 (출항 2시간 전).`,ok:"확인"},
  en:{h:"You have time to spare",end:t=>`This route gets you back to the terminal at ${t}.`,early:(d,h)=>`That's ${d} less than the ${h} you chose.`,by:t=>`Latest return to the terminal: ${t} (2 hours before departure).`,ok:"OK"},
  ja:{h:"時間に余裕があります",end:t=>`このコースは${t}にターミナルに戻ります。`,early:(d,h)=>`選んだ${h}より${d}早く終わります。`,by:t=>`遅くとも${t}までにターミナルへ戻ってください（出港2時間前）。`,ok:"OK"},
  zh:{h:"时间还很充裕",end:t=>`这条路线将在${t}回到码头。`,early:(d,h)=>`比您选择的${h}早${d}结束。`,by:t=>`最晚须在${t}前回到码头（离港前2小时）。`,ok:"确定"}
};
// 여유 시간: 머무는 시간을 골랐으면(직접 고친 경로 제외, js/09-engine.js와 같은 규칙) 그 시간 기준, 아니면 터미널 도착 기한 기준
function spareInfo(r){
  const want=!r.custom&&state.a&&state.a.hours?state.a.hours:0;
  const target=want?Math.min(r.allAboard,r.start+want):r.allAboard;
  return {sp:target-r.sim.end,want};
}

function showSparePopup(r){
  if(!r||r.none||state.route||document.querySelector(".pmodal"))return;
  const {sp,want}=spareInfo(r);
  if(sp<SPARE_MIN)return;
  const a=state.a||{};
  const key=JSON.stringify([r.c.id,state.cdate,a.comp,a.care,a.interests,a.hours,a.want]);
  if(state.spareKey===key)return;
  state.spareKey=key;
  const L=state.lang,x=t(),P=SPARET[L]||SPARET.en;
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="sp-t" aria-describedby="sp-p">
    <div class="qhead"><h2 id="sp-t">⏰ ${esc(P.h)}</h2>
    <p id="sp-p"><b>${esc(P.end(hmD(r.sim.end)))}</b><br>${esc(want?P.early(fmtDur(sp,L).trim(),fmtDur(want,L).trim()):x.spare(fmtDur(sp,L)))}<br>${esc(x.spareTip)}</p>
    <p class="muted">${esc(P.by(hmD(r.allAboard)))}</p></div>
    <div class="pm-act"><button class="btn" type="button" data-sp="ok">${esc(P.ok)}</button></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove()};
  const onKey=e=>{if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();close()}};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target===m||e.target.closest("[data-sp]"))close()};
  m.querySelector('[data-sp="ok"]').focus();
}
