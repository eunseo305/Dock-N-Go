/* 결과 화면 '내 선택' 칸 접기·펴기 (2026-12-11 사용자 요청: "내 선택 부분도 접혔으면")
   담당: ② 화면
   - 접힘: "내 선택 ▾" 한 줄에 고른 값 요약 (배 · 동행 · 관심사…, 길면 …으로 자름)
   - 누르면 펼쳐서(요약 자리에 "눌러서 바꿀 수 있어요") 예전처럼 칩을 눌러 바꿈. 칩을 바꿔 화면을 다시 그려도 펼친 상태는 그대로(myselOpen)
   - 처음엔 접혀 있음. 영업시간 칩(12d-hours-chip.js)처럼 뒤에 붙는 칩도 요약에 들어가도록 다른 감싸기보다 바깥에서 실행
   - 붙이는 법: index.html 에서 14-start.js 바로 위 */
let myselOpen=false;
const MYSEL_T={ko:"내 선택",en:"Your choices",ja:"選んだ条件",zh:"我的选择"};

(function injectMyselFoldCSS(){
  if(document.getElementById("mysel-fold-css"))return;
  const st=document.createElement("style");st.id="mysel-fold-css";
  st.textContent=`
.mysel.fold,html[data-skin] .mysel.fold{padding:0;gap:0} /* skin-a.css의 .mysel 여백(14px 16px)보다 앞서게 */
.mysel-sum{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:10px 14px;border:0;background:none;font:inherit;color:var(--ink);text-align:left;cursor:pointer;border-radius:inherit;-webkit-tap-highlight-color:transparent}
.mysel-sum:focus-visible{outline:2px solid var(--sea,#0d4a5c);outline-offset:-2px}
.mysel-sum b{flex:none;font-size:13px;font-weight:700;color:var(--muted)}
.mysel-sum span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px;font-weight:600}
.mysel-sum i{flex:none;font-style:normal;font-size:12px;color:var(--sea,#0d4a5c);transition:transform .2s}
.mysel.fold.open .mysel-sum i{transform:rotate(180deg)}
.mysel.fold .mysel-sum small{display:none;flex:1;min-width:0;font-size:12.5px;color:var(--muted)}
.mysel.fold.open .mysel-sum span{display:none}
.mysel.fold.open .mysel-sum small{display:block}
.mysel.fold>.mysel-t,.mysel.fold:not(.open)>.chips{display:none}
.mysel.fold.open>.chips{padding:8px 14px 12px}`;
  document.head.appendChild(st);
})();

function myselFold(s){
  const ms=s&&s.querySelector&&s.querySelector(".mysel");
  if(!ms||ms.classList.contains("fold"))return;
  const chips=[...ms.querySelectorAll(".chips .chip")].map(c=>c.textContent.trim()).filter(Boolean);
  if(!chips.length)return;
  // 펼치면 요약 대신 "눌러서 바꿀 수 있어요" (원래 제목 "내 선택 · 눌러서 바꿀 수 있어요"의 뒷부분)
  const tip=(ms.querySelector(".mysel-t")?.textContent||"").split(/\s*[·・]\s*/).slice(1).join(" ");
  const list=ms.querySelector(".chips");if(list&&!list.id)list.id="myselChips";
  ms.classList.add("fold");ms.classList.toggle("open",myselOpen);
  const b=document.createElement("button");
  b.type="button";b.className="mysel-sum";
  b.setAttribute("aria-expanded",String(myselOpen));if(list)b.setAttribute("aria-controls",list.id);
  b.innerHTML=`<b>${esc(MYSEL_T[state.lang]||MYSEL_T.en)}</b><span>${esc(chips.join(" · "))}</span><small>${esc(tip)}</small><i aria-hidden="true">▾</i>`;
  b.onclick=()=>{myselOpen=ms.classList.toggle("open");b.setAttribute("aria-expanded",String(myselOpen))};
  ms.prepend(b);
}
if(typeof renderResult==="function"){
  const myselBaseResult=renderResult;
  renderResult=function(s,a){const out=myselBaseResult.apply(this,arguments);try{myselFold(s)}catch(e){}return out};
}
