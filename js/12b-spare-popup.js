/* 여유 시간 팝업: 코스가 일찍 끝나서 터미널 도착 기한까지 1시간 이상 남으면 알려 줌 (확인 버튼 하나)
   담당: ② 화면
   - 손님이 "아 그렇구나" 하고 알 수 있게 하는 안내라서 고를 것 없이 확인만 누름
   - 새 코스가 나왔을 때 한 번만 띄움. 탭을 바꾸거나 머무는 시간을 고칠 때(state.route가 생김)는 다시 띄우지 않음
   - 같은 배·날짜·동행·관심사·코스 길이면 같은 코스로 보고 다시 띄우지 않음 (state.spareKey)
   - 결과 화면 위 안내 상자의 초록색 "여유 시간" 줄은 그대로 둠 (js/12-result.js) */

const SPARE_MIN=60; // 이 분 이상 남으면 띄움 (js/12-result.js의 초록색 줄과 같은 기준)
const SPARET={
  ko:{h:"여유 시간이 있어요",by:t=>`터미널 도착 기한: ${t}`,ok:"확인"},
  en:{h:"You have time to spare",by:t=>`Be back at the terminal by ${t}`,ok:"OK"},
  ja:{h:"時間に余裕があります",by:t=>`ターミナル到着期限：${t}`,ok:"OK"},
  zh:{h:"时间还很充裕",by:t=>`返回码头截止时间：${t}`,ok:"确定"}
};

function showSparePopup(r){
  if(!r||r.none||state.route||document.querySelector(".pmodal"))return;
  const sp=r.allAboard-r.sim.end;
  if(sp<SPARE_MIN)return;
  const a=state.a||{};
  const key=JSON.stringify([r.c.id,state.cdate,a.comp,a.interests,a.hours,a.want]);
  if(state.spareKey===key)return;
  state.spareKey=key;
  const L=state.lang,x=t(),P=SPARET[L]||SPARET.en;
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="sp-t" aria-describedby="sp-p">
    <div class="qhead"><h2 id="sp-t">⏰ ${esc(P.h)}</h2>
    <p id="sp-p"><b>${esc(x.spare(fmtDur(sp,L)))}</b><br>${esc(x.spareTip)}</p>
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
