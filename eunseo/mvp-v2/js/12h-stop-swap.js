/* 일정 카드마다 '바꾸기': 그 장소를 다른 곳으로 바로 바꿈
   담당: ② 화면 (2026-12-11 사용자 요청 "각각의 일정에서 바로 다른 걸로 수정할 수 있게")
   - 카드 안 머무는 시간 칸 옆의 '⇄ 바꾸기' 버튼 → 카드 바로 아래(＋ 여기에 장소 추가 위)에 '○○ 대신 갈 곳' 상자가 펼쳐짐
   - 추천 칩: 같은 카테고리(음식·카페·풍경·문화·액티비티·뷰티, js/12g-reroll.js rerollKind)의 영도 장소를
     가까운 순으로, 귀선 시간·영업시간을 지킬 수 있는 곳만 SWAP_MAX개. 카테고리를 모르는 곳은 코스 장소 전체에서
   - 그 밖에: 목록(select)에서 아무 곳이나 골라 바꾸기 (손님이 직접 고른 것이므로 시간 검사 없이, 넘치면 기존 경고가 알려 줌)
   - 바꾼 코스는 직접 고친 경로(state.route)로 저장. 새로 넣은 맛집은 '내가 추가한 곳'에 저장 (리롤과 같음)
   - 화면은 js/12-result.js가 그린 뒤에 버튼·상자만 끼워 넣음 (onResult로 등록, spec-v2) */
const SWAP_MAX=6;
const SWAPT={
  ko:{btn:"바꾸기",aria:n=>`${n} 다른 곳으로 바꾸기`,h:n=>`${n} 대신 갈 곳`,rec:"가까운 비슷한 곳",none:"시간 안에 갈 수 있는 비슷한 곳이 없어요. 아래 목록에서 골라 보세요.",all:"다른 장소 전체에서 고르기",go:"바꾸기",close:"닫기",same:"시간 같음"},
  en:{btn:"Swap",aria:n=>`Swap ${n} for another place`,h:n=>`Instead of ${n}`,rec:"Similar places nearby",none:"No similar place fits your time. Try the list below.",all:"Pick from all places",go:"Swap",close:"Close",same:"same time"},
  ja:{btn:"変更",aria:n=>`${n}を別の場所に変える`,h:n=>`${n}の代わりに`,rec:"近くの似た場所",none:"時間内に行ける似た場所がありません。下のリストから選んでください。",all:"すべての場所から選ぶ",go:"変更",close:"閉じる",same:"時間は同じ"},
  zh:{btn:"更换",aria:n=>`把${n}换成别的地方`,h:n=>`代替${n}`,rec:"附近类似的地方",none:"没有能在时间内去的类似地方，请从下面的列表选择。",all:"从所有地点中选择",go:"更换",close:"关闭",same:"时间不变"}
};
const swapT=()=>SWAPT[state.lang]||SWAPT.en;
const SWAP_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8"/></svg>';

// i번째 장소를 바꿀 후보 (가까운 순, 시간을 지킬 수 있는 곳만)
function swapCands(r,i){
  const p=r.chosen[i];if(!p)return [];
  const from=COORD[p.id]||p.ll,used=new Set(r.chosen.map(q=>q.id));
  const usedLL=r.chosen.map(q=>COORD[q.id]||q.ll).filter(Boolean);
  const kind=typeof rerollKind==="function"?rerollKind(p):null;
  let list=kind&&typeof rerollCands==="function"?rerollCands(kind,from,used,usedLL)
    :PLACES.filter(q=>!used.has(q.id)&&COORD[q.id]).map(q=>({p:q,ll:COORD[q.id]}));
  if(from)list=list.slice().sort((a,b)=>distM(from,a.ll)-distM(from,b.ll));
  // 끝나야 하는 시각: 귀선(출항 2시간 전 터미널)·손님이 말한 복귀 시각. 고른 코스 길이(3시간 등)는 넘어도 됨
  // (손님이 직접 바꾸는 것이라서. 꽉 찬 코스에서 몇 분만 늘어도 후보가 하나도 안 나왔음) → 칩에 몇 분 늘고 주는지 보여 줌
  const backBy=typeof backByNow==="function"?backByNow():null;
  let endMax=Math.min(r.c.dep-RETURN_BEFORE,backBy&&backBy>r.start?backBy:Infinity);
  endMax=Math.max(endMax,r.sim.end);
  const mealMax=Math.max(1,r.chosen.filter(q=>q.meal).length);
  const out=[];
  for(const c of list){
    if(out.length>=SWAP_MAX)break;
    const q=c.p||(typeof rerollFoodObj==="function"?rerollFoodObj(c):null);
    if(!q||used.has(q.id))continue;
    const trial=r.chosen.slice();trial[i]=q;
    if(trial.filter(x=>x.meal).length>mealMax)continue;
    if(typeof rerollFits==="function"&&!rerollFits(trial,r.start,endMax,!!r.sim.late,new Set([q])))continue;
    out.push({q,d:simulate(trial,r.start).end-r.sim.end,name:c.p?c.p.name[state.lang]||c.p.name.en:(typeof foodNameL==="function"?foodNameL(c.f,state.lang):c.f.n),
      kind:typeof placeKind==="function"?placeKind(q,state.lang):""});
  }
  return out;
}
// 일정 끝 시각이 몇 분 달라지는지: +12분 / −5분 / 시간 같음
function swapDelta(d){const T=swapT();return Math.abs(d)<1?T.same:(d>0?"+":"−")+fmtDur(Math.abs(Math.round(d)),state.lang)}
function swapPanelHTML(r,i){
  const T=swapT(),L=state.lang,p=r.chosen[i],nm=p.name[L]||p.name.en;
  const cs=swapCands(r,i),ids=r.chosen.map(q=>q.id);
  const rest=[...PLACES,...state.customPlaces].filter(q=>!ids.includes(q.id));
  window._swapCands=cs;
  return `<div class="swappanel" id="swapPanel"><div class="card">
    <div class="aphead"><b>${esc(T.h(nm))}</b><button type="button" class="link" id="swClose">${T.close}</button></div>
    <p class="f">${T.rec}</p>
    ${cs.length?`<div class="swchips">${cs.map((c,k)=>`<button type="button" class="swchip" data-k="${k}"><b>${esc(c.name)}</b><small>${[c.kind,swapDelta(c.d)].filter(Boolean).map(esc).join(" · ")}</small></button>`).join("")}</div>`:`<p class="muted">${T.none}</p>`}
    <label class="f" for="swSel">${T.all}</label>
    <div class="edrow"><select id="swSel" ${rest.length?"":"disabled"}>${rest.map(q=>`<option value="${q.id}">${esc(q.name[L]||q.name.en)}</option>`).join("")}</select>
      <button type="button" class="btn sea edadd" id="swGo" ${rest.length?"":"disabled"}>${T.go}</button></div>
  </div></div>`;
}
// i번째 장소를 q로 바꾸고 다시 그림
function swapDo(i,q){
  const r=lastR;if(!r||!q)return;
  if(q.food&&!state.customPlaces.some(x=>x.id===q.id)&&!PLACES.some(x=>x.id===q.id)){state.customPlaces.push(q);saveCustom()}
  if(q.ll&&!COORD[q.id])COORD[q.id]=q.ll;
  const v=r.chosen.map(p=>p.id);v[i]=q.id;
  state.route=v;state.swapId=null;state.addAt=null;
  renderResult(document.getElementById("screen"),document.getElementById("actions"));
  const li=document.querySelector(`#tab-tl li.stop[data-id="${q.id}"]`);
  if(li){li.scrollIntoView({block:"center",behavior:"smooth"});li.classList.add("swapped");setTimeout(()=>li.classList.remove("swapped"),1600)}
}
function swapWire(){
  const r=lastR,tl=document.querySelector("#tab-tl .timeline");if(!r||!tl)return;
  const T=swapT(),L=state.lang;
  const swapI=state.swapId?r.chosen.findIndex(p=>p.id===state.swapId):-1; // 순서가 바뀌거나 빠져도 같은 장소를 따라감
  tl.querySelectorAll("li.stop").forEach(li=>{
    // 자리: 머무는 시간 칸 바로 옆 (카드 머리에 두면 장소 이름이 좁아져 줄바꿈됨)
    const i=+li.dataset.i,p=r.chosen[i],dw=li.querySelector(".dwedit");if(!p||!dw||li.querySelector(".swapbtn"))return;
    const nm=p.name[L]||p.name.en;
    const row=document.createElement("div");row.className="dwrow";dw.before(row);row.append(dw); // 머무는 시간 칸과 바꾸기 버튼을 한 줄에
    row.insertAdjacentHTML("beforeend",`<button type="button" class="swapbtn" aria-label="${esc(T.aria(nm))}" aria-expanded="${swapI===i}" title="${esc(T.btn)}">${SWAP_IC}<span>${T.btn}</span></button>`);
    li.querySelector(".swapbtn").onclick=()=>{
      state.swapId=state.swapId===p.id?null:p.id;state.addAt=null;
      renderResult(document.getElementById("screen"),document.getElementById("actions"));
      const box=document.getElementById("swapPanel");
      if(box){box.scrollIntoView({block:"nearest",behavior:"smooth"});box.querySelector(".swchip,#swSel")?.focus({preventScroll:true})}
    };
    if(swapI===i){
      li.querySelector(".stopcard").insertAdjacentHTML("afterend",swapPanelHTML(r,i)); // 카드 바로 밑 (＋ 버튼 위)
      const box=document.getElementById("swapPanel");
      box.querySelector("#swClose").onclick=()=>{state.swapId=null;renderResult(document.getElementById("screen"),document.getElementById("actions"));
        document.querySelector(`#tab-tl li.stop[data-id="${p.id}"] .swapbtn`)?.focus()};
      box.querySelectorAll(".swchip").forEach(b=>b.onclick=()=>swapDo(i,window._swapCands[+b.dataset.k]?.q));
      box.querySelector("#swGo").onclick=()=>swapDo(i,findPlace(box.querySelector("#swSel").value));
    }
  });
}
// 결과 화면 B3·A3 (spec-v2): 넣기 상자와 바꾸기 상자는 하나만, 그린 뒤 일정 카드 바꾸기 버튼 연결
onResult({id:"stop-swap",order:30,beforeOrder:30,
  before(){if(state.addAt!=null)state.swapId=null},
  after(){swapWire()}});
