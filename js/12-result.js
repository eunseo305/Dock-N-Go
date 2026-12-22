/* 결과 화면: 추천 동선, 통계, 후기 남기기
   담당: ② 화면 */

/* ---------- 경로 수정 (일정 탭) — 따로 '수정' 버튼 없이 언제나 고칠 수 있음
   - 장소마다 카드 하나. 카드 오른쪽 ☰ 손잡이를 끌어서 위아래로 순서 바꾸기 (손잡이에서 ↑↓ 키도 됨)
   - 머무는 시간: 숫자 칸을 누르면 바로 입력 (5~240분)
   - 빼기: 카드의 ✕ 또는 왼쪽으로 밀기
   - 도보·택시·버스: 눌러서 고르기
   - 맨 아래 '＋ 장소 추가': 쇼핑 앞에 넣음 (넣은 뒤 ☰로 옮기면 됨)
   (EDT의 edit·done·doneP 등은 예전 '경로 수정' 버튼 문구라 지금은 안 씀) ---------- */
const EDT={
ko:{mySel:"내 선택 · 눌러서 바꿀 수 있어요",chipAria:v=>`${v} — 눌러서 바꾸기`,dragAria:n=>`${n} 순서 바꾸기. 끌어서 옮기거나 위·아래 화살표 키를 누르세요`,addPlace:"＋ 장소 추가",edit:"✏️ 경로 수정",done:"✓ 수정 완료",hint:"☰를 끌어서 순서를 바꿀 수 있어요. 머무는 시간은 숫자를 눌러 바로 고치세요. 왼쪽으로 밀거나 ✕를 누르면 빠져요.",up:"위로",down:"아래로",upAria:n=>`${n} 한 칸 위로`,downAria:n=>`${n} 한 칸 아래로`,swipeDel:"빼기",delAria:n=>`${n} 빼기`,
  addHere:"＋ 여기에 장소 추가",addAria:n=>`${n}번째 자리에 장소 추가`,addAt:n=>`${n}번째 자리에 넣기`,close:"닫기",addH:"목록에서 고르기",add:"넣기",none:"넣을 수 있는 장소가 없어요",
  myH:"또는 내가 원하는 장소",name:"장소 이름",dwell:"머무는 시간(분)",pick:"📍 지도에서 위치 찍기",picking:"지도에서 새 장소 위치를 눌러 주세요",cancel:"취소",reset:"추천 코스로 되돌리기",
  ovT:"귀선 시간을 넘겨요",ovP:(n,e,b)=>`${n}에 머무는 시간을 늘리면 ${e}에 터미널에 돌아와요. 귀선 시간 ${b}보다 늦어요. 일정을 변경할까요?`,ovFit:m=>`네, ${m}분으로 맞출게요`,ovBack:"네, 이전 시간으로 되돌릴게요",ovKeep:"아니요, 그대로 둘게요",
  doneP:(e,b)=>`지금 경로로는 ${e}에 터미널에 돌아와서 귀선 시간 ${b}을 넘겨요. 장소를 빼거나 머무는 시간을 줄여 주세요.`,doneFix:"경로 계속 고치기",doneKeep:"그래도 완료",
  picked:"내가 고른 이동:",modeBack:"네, 이전 이동 수단으로 되돌릴게요",modeAria:"이동 수단 고르기",modeP:(e,b)=>`이동 수단을 바꾸면 ${e}에 터미널에 돌아와요. 귀선 시간 ${b}보다 늦어요. 이전 이동 수단으로 되돌릴까요?`,
  stay:"머무는 시간",less:n=>`${n} 머무는 시간 10분 줄이기`,more:n=>`${n} 머무는 시간 10분 늘리기`,stayAria:n=>`${n} 머무는 시간(분)`,
  course:"나만의 영도 코스",mine:"내가 추가한 곳",reason:"직접 고친 경로예요. 이동시간은 직선거리로 어림한 값이에요.",over:(e,b)=>`이 경로는 ${e}에 터미널에 돌아와요. 귀선 기한 ${b}보다 늦어요. 장소를 빼거나 머무는 시간을 줄여 주세요.`},
en:{mySel:"Your choices · tap to change",chipAria:v=>`${v} — tap to change`,dragAria:n=>`Reorder ${n}. Drag it, or press the up and down arrow keys`,addPlace:"＋ Add a place",edit:"✏️ Edit route",done:"✓ Done",hint:"Drag ☰ to reorder. Tap the minutes to type a new stay time. Swipe left or tap ✕ to remove a stop.",up:"Up",down:"Down",upAria:n=>`Move ${n} up`,downAria:n=>`Move ${n} down`,swipeDel:"Remove",delAria:n=>`Remove ${n}`,
  addHere:"＋ Add a place here",addAria:n=>`Add a place at position ${n}`,addAt:n=>`Add at position ${n}`,close:"Close",addH:"Pick from the list",add:"Add",none:"No more places to add",
  myH:"Or add your own place",name:"Place name",dwell:"Time there (min)",pick:"📍 Pick on map",picking:"Tap the map where the new place is",cancel:"Cancel",reset:"Back to recommended route",
  ovT:"You'd miss all-aboard",ovP:(n,e,b)=>`With more time at ${n}, you'd get back to the terminal at ${e}, later than the ${b} all-aboard time. Change the schedule?`,ovFit:m=>`Yes, set it to ${m} min`,ovBack:"Yes, undo my change",ovKeep:"No, keep it",
  doneP:(e,b)=>`With this route you'd get back to the terminal at ${e}, past the ${b} all-aboard time. Remove a stop or shorten a visit.`,doneFix:"Keep editing",doneKeep:"Finish anyway",
  picked:"Your pick:",modeBack:"Yes, switch back",modeAria:"Choose how to get there",modeP:(e,b)=>`With this change you'd get back to the terminal at ${e}, later than the ${b} all-aboard time. Go back to the previous way of getting there?`,
  stay:"Time there",less:n=>`10 min less at ${n}`,more:n=>`10 min more at ${n}`,stayAria:n=>`Minutes at ${n}`,
  course:"My Yeongdo route",mine:"Added by you",reason:"You edited this route. Travel times are estimated from straight-line distance.",over:(e,b)=>`This route gets you back at ${e}, later than the ${b} all-aboard deadline. Remove a stop or shorten a visit.`},
ja:{mySel:"選んだ条件・タップで変更できます",chipAria:v=>`${v}（タップで変更）`,dragAria:n=>`${n}の順番を変える。ドラッグするか上下の矢印キーで動かせます`,addPlace:"＋ 場所を追加",edit:"✏️ ルート編集",done:"✓ 編集完了",hint:"☰をドラッグして順番を変えられます。滞在時間は数字をタップしてすぐ入力できます。左にスワイプするか✕で外せます。",up:"上へ",down:"下へ",upAria:n=>`${n}を1つ上へ`,downAria:n=>`${n}を1つ下へ`,swipeDel:"削除",delAria:n=>`${n}を削除`,
  addHere:"＋ ここに場所を追加",addAria:n=>`${n}番目に場所を追加`,addAt:n=>`${n}番目に追加`,close:"閉じる",addH:"リストから選ぶ",add:"追加",none:"追加できる場所がありません",
  myH:"または行きたい場所",name:"場所の名前",dwell:"滞在時間（分）",pick:"📍 地図で位置を選ぶ",picking:"地図で新しい場所の位置をタップしてください",cancel:"キャンセル",reset:"おすすめルートに戻す",
  ovT:"帰船時刻を過ぎます",ovP:(n,e,b)=>`${n}の滞在を延ばすと、ターミナルに戻るのは${e}で、帰船時刻${b}より遅くなります。日程を変更しますか？`,ovFit:m=>`はい、${m}分にします`,ovBack:"はい、元の時間に戻します",ovKeep:"いいえ、このままにします",
  doneP:(e,b)=>`このルートではターミナルに戻るのが${e}で、帰船時刻${b}を過ぎます。場所を減らすか滞在を短くしてください。`,doneFix:"編集を続ける",doneKeep:"このまま完了",
  picked:"自分で選んだ移動：",modeBack:"はい、前の移動手段に戻します",modeAria:"移動手段を選ぶ",modeP:(e,b)=>`移動手段を変えると、ターミナルに戻るのは${e}で、帰船時刻${b}より遅くなります。前の移動手段に戻しますか？`,
  stay:"滞在時間",less:n=>`${n}の滞在を10分減らす`,more:n=>`${n}の滞在を10分増やす`,stayAria:n=>`${n}の滞在時間（分）`,
  course:"わたしの影島ルート",mine:"自分で追加",reason:"手動で編集したルートです。移動時間は直線距離からの目安です。",over:(e,b)=>`このルートでは${e}にターミナルに戻ります。帰船期限${b}より遅いので、場所を減らすか滞在を短くしてください。`},
zh:{mySel:"我的选择 · 点击可修改",chipAria:v=>`${v}（点击修改）`,dragAria:n=>`调整${n}的顺序：拖动，或按上下方向键`,addPlace:"＋ 添加地点",edit:"✏️ 修改路线",done:"✓ 完成",hint:"拖动☰调整顺序。点击分钟数可直接输入停留时间。向左滑动或点击✕可移除。",up:"上移",down:"下移",upAria:n=>`将${n}上移一位`,downAria:n=>`将${n}下移一位`,swipeDel:"删除",delAria:n=>`删除${n}`,
  addHere:"＋ 在此添加地点",addAria:n=>`在第${n}个位置添加地点`,addAt:n=>`添加到第${n}个位置`,close:"关闭",addH:"从列表选择",add:"添加",none:"没有可添加的地点",
  myH:"或添加想去的地点",name:"地点名称",dwell:"停留时间（分钟）",pick:"📍 在地图上选择位置",picking:"请在地图上点击新地点的位置",cancel:"取消",reset:"恢复推荐路线",
  ovT:"会错过登船时间",ovP:(n,e,b)=>`延长在${n}的停留后，将于${e}回到码头，晚于登船时间${b}。要调整行程吗？`,ovFit:m=>`是，改为${m}分钟`,ovBack:"是，恢复原来的时间",ovKeep:"不，保持不变",
  doneP:(e,b)=>`按当前路线将于${e}回到码头，超过登船时间${b}。请删减地点或缩短停留。`,doneFix:"继续修改",doneKeep:"仍然完成",
  picked:"自选交通：",modeBack:"是，恢复之前的交通方式",modeAria:"选择交通方式",modeP:(e,b)=>`更换交通方式后，将于${e}回到码头，晚于登船时间${b}。要恢复之前的交通方式吗？`,
  stay:"停留时间",less:n=>`${n}停留减少10分钟`,more:n=>`${n}停留增加10分钟`,stayAria:n=>`${n}停留时间（分钟）`,
  course:"我的影岛路线",mine:"自己添加",reason:"这是手动修改的路线，交通时间按直线距离估算。",over:(e,b)=>`按此路线将于${e}回到码头，晚于${b}的登船期限。请删减地点或缩短停留。`}};
// 내가 추가한 장소는 이 기기에 저장해 두고 다음에도 고를 수 있게 함
function saveCustom(){try{localStorage.setItem("yd-custom",JSON.stringify(state.customPlaces))}catch(e){}}
try{state.customPlaces=JSON.parse(localStorage.getItem("yd-custom")||"[]").filter(p=>p&&p.id&&Array.isArray(p.ll))}catch(e){state.customPlaces=[]}
state.customPlaces.forEach(p=>{COORD[p.id]=p.ll});
const SWIPE_DEL=90; // 왼쪽으로 이만큼(px) 밀면 빠짐

// 일정 맨 아래 '＋ 장소 추가' 버튼 (at = 새 장소가 들어갈 순번, 0부터. 쇼핑이 있으면 쇼핑 바로 앞)
function addPosOf(r){const k=r.chosen.findIndex(p=>p.shop);return k<0?r.chosen.length:k}
function addBtnHTML(at){
  const E=EDT[state.lang]||EDT.en;
  return `<button type="button" class="addbtn" data-at="${at}" aria-expanded="${state.addAt===at}" aria-label="${esc(E.addAria(at+1))}">${E.addPlace}</button>`;
}
// 장소마다 아래에 붙는 작은 '＋ 여기에 장소 추가' (2026-12-11 사용자 요청: 맨 아래에만 있어서 눈에 안 띔 → 일정마다)
function addHereHTML(at){
  const E=EDT[state.lang]||EDT.en;
  return `<button type="button" class="addbtn addhere" data-at="${at}" aria-expanded="${state.addAt===at}" aria-label="${esc(E.addAria(at+1))}">${E.addHere}</button>`;
}
/* 목록에서 고른 장소를 넣을 때 머무는 시간: 상자의 "머무는 시간(분)" 칸 값을 씀 (2026-12-21 제보: 30분으로 넣어도 흰여울문화마을 기본 50분으로 들어갔음)
   - 칸에는 목록에서 고른 장소의 기본 시간이 먼저 들어가 있음 (고르면 바뀜). 기본 시간 그대로면 따로 적어 두지 않음
   - 돌려주는 값: 새 경로(route)와 머무는 시간(dwell) */
function edAddPlan(ids,at,id,v){
  const p=findPlace(id);if(!p)return null;
  const route=ids.slice();route.splice(at,0,id);
  const dw=Math.min(240,Math.max(5,Math.round(+v)||p.dwell||30)),dwell={...(state.dwell||{})};
  if(dw===p.dwell)delete dwell[id];else dwell[id]=dw;
  return {route,dwell};
}
// ＋를 누르면 그 자리에 펼쳐지는 넣기 상자
function addPanelHTML(r,at){
  const L=state.lang,E=EDT[L]||EDT.en,ids=r.chosen.map(p=>p.id);
  const rest=[...PLACES,...state.customPlaces].filter(p=>!ids.includes(p.id));
  return `<li class="addpanel" id="addPanel"><div class="card">
    <div class="aphead"><label class="f" for="edSel">${E.addH}</label><button type="button" class="link" id="apClose">${E.close}</button></div>
    <div class="edrow"><select id="edSel" ${rest.length?"":"disabled"}>${rest.length?rest.map(p=>`<option value="${p.id}">${esc(p.name[L])}${p.custom?" · "+E.mine:""}</option>`).join(""):`<option>${E.none}</option>`}</select>
      <button type="button" class="btn sea edadd" id="edAdd" ${rest.length?"":"disabled"}>${E.add}</button></div>
    <p style="font-weight:700;font-size:14.5px;margin-top:4px">${E.myH}</p>
    <div class="edrow"><label class="f" style="flex:1">${E.name}<input id="edName" class="edin" maxlength="40" autocomplete="off"></label>
      <label class="f" style="width:7.5em">${E.dwell}<input id="edDwell" class="edin" type="number" min="5" max="240" step="5" value="${rest[0]?.dwell||30}"></label></div>
    <button type="button" class="btn ghost" id="edPick">${E.pick}</button>
  </div></li>`;
}
// 지도에서 누른 위치로 새 장소를 만들어, ＋를 눌렀던 자리에 넣음
function pickAt(lat,lng){
  const d=state.picking;if(!d||!lastR)return;
  const id="c"+Date.now().toString(36),nm={ko:d.name,en:d.name,ja:d.name,zh:d.name};
  const desc=Object.fromEntries(Object.keys(EDT).map(k=>[k,EDT[k].mine]));
  const p={id,zone:"C",seq:0,dwell:d.dwell,tags:[],stairs:false,meal:false,custom:true,ll:[+lat.toFixed(5),+lng.toFixed(5)],name:nm,d:desc};
  COORD[id]=p.ll;state.customPlaces.push(p);saveCustom();
  const v=lastR.chosen.map(q=>q.id);
  if(Number.isInteger(d.at))v.splice(Math.min(d.at,v.length),0,id);else v.push(id);
  state.route=v;state.picking=null;state.resTab="tl";
  renderResult(document.getElementById("screen"),document.getElementById("actions"));
  document.querySelector(`#tab-tl li.stop[data-id="${id}"]`)?.scrollIntoView({block:"center"});
}
function wireEdit(r,s,a){
  const ids=()=>r.chosen.map(p=>p.id);
  // 경로를 바꾸고 다시 그림. 키보드로 쓰는 사람을 위해 방금 누른 버튼 자리로 포커스를 돌려줌
  const commit=(v,focusId,sel=".delbtn")=>{
    state.route=v;state.addAt=null;renderResult(s,a);
    if(!focusId)return;
    const li=document.querySelector(`#tab-tl li.stop[data-id="${focusId}"]`);
    (li?.querySelector(`${sel}:not(:disabled)`)||li?.querySelector(".draghandle"))?.focus();
  };

  // ＋ 여기에 추가 / 넣기 상자
  s.querySelectorAll(".addbtn").forEach(b=>b.onclick=()=>{
    const at=+b.dataset.at;state.addAt=state.addAt===at?null:at;renderResult(s,a);
    document.getElementById("edSel")?.focus();
  });
  const close=document.getElementById("apClose");
  if(close)close.onclick=()=>{const at=state.addAt;state.addAt=null;renderResult(s,a);s.querySelector(`.addbtn[data-at="${at}"]`)?.focus()};
  const add=document.getElementById("edAdd");
  if(add)add.onclick=()=>{const x=edAddPlan(ids(),state.addAt,document.getElementById("edSel").value,document.getElementById("edDwell").value);if(!x)return;state.dwell=x.dwell;commit(x.route,x.route[state.addAt])};
  // 목록에서 다른 장소를 고르면 머무는 시간 칸을 그 장소의 기본 시간으로
  const esel=document.getElementById("edSel");
  if(esel)esel.onchange=()=>{const p=findPlace(esel.value),dw=document.getElementById("edDwell");if(p&&dw&&p.dwell)dw.value=p.dwell};
  const pick=document.getElementById("edPick");
  if(pick)pick.onclick=()=>{
    const ni=document.getElementById("edName"),name=ni.value.trim();
    if(!name){ni.setAttribute("aria-invalid","true");ni.focus();return}
    const dw=Math.min(240,Math.max(5,Math.round(+document.getElementById("edDwell").value||30)));
    state.picking={name,dwell:dw,at:state.addAt};state.addAt=null;state.resTab="map";renderResult(s,a);
    document.getElementById("pickBar")?.scrollIntoView({block:"center"});
  };
  const rs=document.getElementById("edReset");
  // "다른 곳"을 눌렀으면 마지막으로 누른 코스로, 아니면 처음 추천 코스로 (js/12g-reroll.js rerollBack)
  if(rs)rs.onclick=()=>{if(!(typeof rerollBack==="function"&&rerollBack())){state.route=null;state.dwell={};state.legMode={};state.addAt=null}renderResult(s,a)};

  // 머무는 시간: 숫자 칸을 누르면 전체가 선택돼서 바로 새 숫자를 쓸 수 있음. Enter·칸 밖 누르기로 반영 (5~240분)
  const setDwell=(id,m,sel)=>{
    const old=r.sim.stops.find(st=>st.p.id===id)?.dw,wasOver=r.over;
    const nv=Math.min(240,Math.max(5,Math.round(m)));
    // 출항 2시간 전까지 못 돌아오게 되면 바꾸지 않고 이유를 보여 줌 (js/16-custom.js)
    const block=nv>old?myDwellBlocked(r,id,nv):"";
    if(block){
      const inp=document.querySelector(`#tab-tl .dwedit[data-id="${id}"] .dwin`);if(inp)inp.value=inp.dataset.old;
      const h=document.getElementById("tlHint");if(h){h.textContent=block;h.classList.add("myblockmsg");h.setAttribute("role","alert")}
      return;
    }
    state.dwell={...(state.dwell||{}),[id]:nv};
    commit(ids(),id,sel);
    // 시간을 늘려서 귀선 시간을 새로 넘기게 되면 팝업으로 물어봄
    const r2=lastR;
    if(r2.over&&!wasOver&&nv>old)overPopup(id,old,nv,r2,s,a,sel);
  };
  s.querySelectorAll("#tab-tl .dwedit").forEach(box=>{
    const id=box.dataset.id,inp=box.querySelector(".dwin");
    inp.onfocus=()=>setTimeout(()=>inp.select(),0);
    inp.oninput=()=>{const d=inp.value.replace(/\D/g,"");if(d!==inp.value)inp.value=d};
    inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();inp.blur()}else if(e.key==="Escape"){inp.value=inp.dataset.old;inp.blur()}};
    inp.onchange=()=>{const n=parseInt(inp.value,10);if(!n){inp.value=inp.dataset.old;return}if(n!==+inp.dataset.old)setDwell(id,n,".dwin")};
  });
  // 도보·택시·버스 고르기. 바꿔서 귀선 시간을 새로 넘기면 되돌릴지 물어봄
  s.querySelectorAll("#tab-tl .modebtn").forEach(b=>b.onclick=()=>{
    const key=b.dataset.leg,md=b.dataset.mode,sel=`.modebtn[data-leg="${key}"][data-mode="${md}"]`;
    const prev=state.legMode?.[key],wasOver=r.over;
    const focus=()=>document.querySelector(`#tab-tl ${sel}`)?.focus();
    state.legMode={...(state.legMode||{}),[key]:md};state.route=ids();state.addAt=null;renderResult(s,a);focus();
    const r2=lastR;if(!r2.over||wasOver)return;
    const E=EDT[state.lang]||EDT.en;
    askModal({title:E.ovT,body:E.modeP(hmD(r2.sim.end),hmD(r2.allAboard)),no:E.ovKeep,yes:E.modeBack},yes=>{
      if(yes){const lm={...state.legMode};if(prev)lm[key]=prev;else delete lm[key];state.legMode=lm;renderResult(s,a)}
      focus();
    });
  });
  const pc=document.getElementById("pickCancel");
  if(pc)pc.onclick=()=>{state.picking=null;state.resTab="tl";renderResult(s,a)};

  // ✕ 빼기 · ☰ 끌어서 순서 바꾸기 · 왼쪽으로 밀어서 빼기
  const stops=[...s.querySelectorAll("#tab-tl li.stop")];
  const moveTo=(i,j,keyboard)=>{
    if(j<0||j>=stops.length||j===i)return;
    const v=ids(),[m]=v.splice(i,1);v.splice(j,0,m);commit(v,m,".draghandle");
    if(keyboard)document.querySelector(`#tab-tl li.stop[data-id="${m}"]`)?.scrollIntoView({block:"nearest"});
  };
  stops.forEach(li=>{
    const i=+li.dataset.i;
    li.querySelector(".delbtn").onclick=()=>{const v=ids(),next=v[i+1]||v[i-1];v.splice(i,1);commit(v,next,".delbtn")};
    const h=li.querySelector(".draghandle");
    // 키보드: 손잡이에 초점이 있을 때 ↑ ↓ 로 한 칸씩 옮김
    h.onkeydown=e=>{if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();moveTo(i,i+(e.key==="ArrowUp"?-1:1),true)}};
    // 끌기: 끄는 카드는 손가락을 따라가고, 지나친 카드들은 한 칸씩 비켜 줌. 놓으면 그 자리로 순서 확정
    h.onpointerdown=e=>{
      if(e.button>0)return;
      e.preventDefault();h.setPointerCapture(e.pointerId);
      const sy0=scrollY,top=stops.map(el=>el.getBoundingClientRect().top+sy0),ht=stops.map(el=>el.offsetHeight);
      const y0=e.clientY+sy0;let to=i,cy=e.clientY,timer=null;
      li.classList.add("dragging");li.parentElement.classList.add("dragmode");
      const layout=()=>{
        const dy=cy+scrollY-y0;li.style.transform=`translateY(${dy}px)`;
        const mid=top[i]+ht[i]/2+dy;to=i;
        stops.forEach((el,j)=>{if(j>i&&mid>top[j]+ht[j]/2)to=j;if(j<i&&mid<top[j]+ht[j]/2&&to===i)to=j});
        stops.forEach((el,j)=>{if(j===i)return;const sh=(i<to&&j>i&&j<=to)?-ht[i]:(to<i&&j>=to&&j<i)?ht[i]:0;el.style.transform=sh?`translateY(${sh}px)`:""});
      };
      // 화면 위·아래 끝 가까이 끌면 저절로 스크롤
      const auto=()=>{const edge=70,sp=cy<edge?-(edge-cy)/4:cy>innerHeight-edge?(cy-innerHeight+edge)/4:0;if(sp){scrollBy(0,sp);layout()}timer=requestAnimationFrame(auto)};
      const move=ev=>{cy=ev.clientY;layout()};
      const finish=ok=>{
        cancelAnimationFrame(timer);h.removeEventListener("pointermove",move);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",cancel);
        stops.forEach(el=>el.style.transform="");li.classList.remove("dragging");li.parentElement.classList.remove("dragmode");
        if(ok&&to!==i)moveTo(i,to);
      };
      const up=()=>finish(true),cancel=()=>finish(false);
      h.addEventListener("pointermove",move);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",cancel);
      timer=requestAnimationFrame(auto);
    };
    // 왼쪽으로 밀어서 빼기 (세로로 움직이면 그냥 스크롤)
    li.onpointerdown=e=>{
      if(e.button>0||e.target.closest("button,a,select,input,label"))return;
      const x0=e.clientX,y0=e.clientY;let on=false,dx=0;
      const end=()=>{li.removeEventListener("pointermove",move);li.removeEventListener("pointerup",up);li.removeEventListener("pointercancel",cancel)};
      const move=ev=>{
        dx=ev.clientX-x0;const dy=ev.clientY-y0;
        if(!on){
          if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.5){on=true;li.setPointerCapture(ev.pointerId);li.classList.add("swiping")}
          else{if(Math.abs(dy)>10)end();return}
        }
        li.style.transform=`translateX(${Math.min(0,dx)}px)`;li.classList.toggle("willdel",dx<-SWIPE_DEL);
      };
      const cancel=()=>{end();li.classList.remove("swiping","willdel");li.style.transform=""};
      const up=()=>{
        if(on&&dx<-SWIPE_DEL){end();const v=ids();v.splice(i,1);commit(v)}
        else cancel();
      };
      li.addEventListener("pointermove",move);li.addEventListener("pointerup",up);li.addEventListener("pointercancel",cancel);
    };
  });

  // 약도(SVG)에서 위치 찍기: 화면 좌표 → 약도 좌표 → 위도·경도
  const sm=document.getElementById("smap");
  if(sm)sm.onclick=e=>{
    if(!state.picking)return;
    const svg=sm.querySelector("svg");if(!svg)return;
    const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
    const q=pt.matrixTransform(svg.getScreenCTM().inverse());
    pickAt(MB.lat0-q.y/MB.H*(MB.lat0-MB.lat1),MB.lng0+q.x/MB.W*(MB.lng1-MB.lng0));
  };
}

/* 머무는 시간을 늘려 귀선 시간을 넘길 때 뜨는 팝업
   - 네: 귀선 시간에 딱 맞는 시간으로 줄임 (5분 아래로 내려가야 하면 이전 시간으로 되돌림)
   - 아니요 / 바깥 클릭 / Esc: 바꾼 시간 그대로 둠 (빨간 경고는 계속 보임) */
function overPopup(id,old,nv,r,s,a,sel){
  const L=state.lang,E=EDT[L]||EDT.en,p=findPlace(id);
  const fit=Math.floor((nv-(r.sim.end-r.allAboard))/5)*5;
  const useFit=fit>=5&&fit>=old,to=useFit?fit:old;
  askModal({title:E.ovT,body:E.ovP(p.name[L],hmD(r.sim.end),hmD(r.allAboard)),no:E.ovKeep,yes:useFit?E.ovFit(to):E.ovBack},yes=>{
    if(yes){state.dwell={...state.dwell,[id]:to};renderResult(s,a)}
    const li=document.querySelector(`#tab-tl li.stop[data-id="${id}"]`);
    (li?.querySelector(`${sel}:not(:disabled)`)||li?.querySelector(".dwin"))?.focus();
  });
}
// 귀선 경고 팝업 공통 틀: 아니요 / 바깥 클릭 / Esc → done(false), 네 → done(true)
function askModal({title,body,no,yes},done){
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="alertdialog" aria-modal="true" aria-labelledby="ov-t" aria-describedby="ov-p">
    <div class="qhead"><h2 id="ov-t">⚠️ ${esc(title)}</h2><p class="muted" id="ov-p">${esc(body)}</p></div>
    <div class="pm-act"><button class="btn ghost" type="button" data-ov="no">${esc(no)}</button><button class="btn" type="button" data-ov="yes">${esc(yes)}</button></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=v=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();done(v)};
  const onKey=e=>{if(e.key==="Escape")close(false)};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{
    if(e.target===m)return close(false);
    const b=e.target.closest("[data-ov]");if(b)close(b.dataset.ov==="yes");
  };
  m.querySelector('[data-ov="yes"]').focus();
}

function legHTML(lg,x){
  const E=EDT[state.lang]||EDT.en;
  // 도보·택시·버스를 눌러서 고를 수 있음 (버스가 없는 구간은 못 누름)
  // 버스는 노선 번호도 같이: "버스(17) 15분"
  const m=k=>{const v=lg[k];const on=lg.mode===k,txt=`${x.modes[k]}${k==="bus"&&v!==null&&lg.busNo?`(${esc(lg.busNo)})`:""} ${v===null?"—":v+x.min}`;
    return `<button type="button" class="mode modebtn${on?" on":""}" data-leg="${lg.key}" data-mode="${k}" aria-pressed="${on}" ${v===null?"disabled":""}>${txt}</button>`};
  const mv=lg.why==="user"?`<b>${E.picked} ${x.modes[lg.mode]}</b>`:`<b>${x.recLbl} ${x.modes[lg.mode]}</b> · ${x.why[lg.why]}`;
  return `<div class="leg"><div class="modes" role="group" aria-label="${E.modeAria}">${m("walk")}${m("taxi")}${m("bus")}</div><span class="move">${mv}</span></div>`;
}
function fmtDur(m,L){const h=Math.floor(m/60),n=m%60;
  if(L==="en")return (h?h+" h ":"")+(n?n+" min":"").trim();
  if(L==="ja")return (h?h+"時間":"")+(n?n+"分":"");
  if(L==="zh")return (h?h+"小时":"")+(n?n+"分钟":"");
  return (h?h+"시간 ":"")+(n?n+"분":"");}
/* 선호도 다시 고르기 모달 (결과 화면 위에 뜸)
   - 동행: 누구랑과 배려(천천히 다녀야 하는 분)를 같이 고칠 수 있게 "결과 보기"로 반영
   - 관심사: 여러 개 고른 뒤 "결과 보기"로 반영
   - 바깥 클릭 / Esc: 바꾼 것 취소 (이전 버튼은 없음) */
function openPrefModal(key,s,a,opener){
  const x=t(),b=qBody(key),snap={...state.a,interests:state.a.interests.slice()};
  // 크루즈: 날짜를 바꿔 보다가 취소하면 원래 날짜·배로 되돌리려고 기억해 둠
  const snapShip=state.ship,snapDate=state.cdate;
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="pm-t">
    <div class="qhead"><h2 id="pm-t">${b.title}</h2>${b.sub?`<p class="muted">${b.sub}</p>`:""}</div>
    <div class="qblock pm-body" data-key="${key}">${b.opts}</div>
    ${key==="interests"||key==="comp"?`<div class="pm-act"><button class="btn" type="button" data-pm="ok">${x.see}</button></div>`:""}</div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=apply=>{
    if(!apply)state.a=snap;
    if(key==="ship"){
      if(!apply){if(state.cdate!==snapDate&&snapDate)setCruiseDate(snapDate);state.ship=snapShip}
      // 배나 날짜가 바뀌면 시간이 달라지므로 손님이 고쳐 둔 경로·머무는 시간·교통수단은 초기화
      else if(state.ship!==snapShip||state.cdate!==snapDate){state.route=null;state.dwell={};state.legMode={};state.addAt=null;state.editing=false}
    }
    document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();
    if(apply){renderResult(s,a);const c=s.querySelector(`[data-edit="${key}"]`);if(c)c.focus();
      if(key==="comp"&&careOn()&&!careOn(snap))showCareInfo(c)}else opener.focus();
  };
  const onKey=e=>{if(e.key==="Escape")close(false)};
  document.addEventListener("keydown",onKey);
  const ok=()=>{const o=m.querySelector('[data-pm="ok"]');if(o)o.disabled=!qFilled(key)};
  // 크루즈: 날짜를 바꾸면 그날 배 목록으로 팝업 안만 다시 그림 (질문 화면과 같은 날짜 버튼·달력)
  // 날짜 칩 줄이 맨 앞으로 돌아가지 않게 넘겨 둔 자리를 지킴 (js/08-questions.js dchipsKeep)
  const reShip=d=>{setCruiseDate(d);const b=m.querySelector(".pm-body");dchipsKeep(b,()=>{b.innerHTML=qBody("ship").opts;return b});m.querySelector(`[data-cd="${d}"]`)?.focus({preventScroll:true})};
  m.onchange=e=>{if(key==="ship"&&e.target.id==="cdate"&&e.target.value)reShip(e.target.value)};
  m.onclick=e=>{
    if(e.target===m)return close(false);
    const cd=key==="ship"&&e.target.closest("[data-cd]");
    if(cd)return reShip(cd.dataset.cd);
    const pm=e.target.closest("[data-pm]");
    if(pm)return pm.dataset.pm==="ok"?(qFilled(key)&&close(true)):close(false);
    const v=e.target.closest("[data-v]");if(!v)return;
    qApply(m.querySelector(".pm-body"),key,v.dataset.v);
    // 관심사·동행은 여러 번 누를 수 있게 열어 두고 "결과 보기"로 반영 (동행은 누구랑 + 배려 체크를 같이 고르니까)
    if(key==="interests"||key==="comp")ok();else close(true);
  };
  ok();
  (m.querySelector('[aria-pressed="true"]')||m.querySelector("[data-v]")).focus();
}

/* ---------- 결과 화면 등록 목록 (eunseo/spec/result-screen.md 5절) ----------
   다른 파일은 renderResult를 감싸지 않고 onResult({id, order, before?, after?})로 등록함.
   - before: 그리기 전, after: 그린 뒤. 각각 order 숫자가 작은 것부터 실행 (index.html 순서와 상관없음)
   - before와 after는 따로 돌므로 같은 숫자를 써도 됨. 순서표는 result-screen.md 3절
   - 한 등록이 오류를 내도 나머지는 계속 실행됨
   - 새 블록은 번호 사이(예: 75)에 끼움 */
const RESULT_HOOKS=[];
function onResult(h){RESULT_HOOKS.push(h)}
function renderResult(s,a){screenRun("onResult",RESULT_HOOKS,drawResult,s,a)} // js/06-app.js screenRun

/* ---------- 결과 화면 본문 (drawResult) 조각 ----------
   2026-12-14: 한 함수(84줄)에 있던 것을 화면 블록 순서(eunseo/spec/result-screen.md 2절)대로 나눔.
   HTML 글자는 나누기 전과 똑같음: 아래 *HTML 함수들이 돌려주는 글을 차례로 이으면 예전 s.innerHTML 템플릿 그대로.
   부르는 순서도 예전과 같게 둠 (칩 → 일정 → 머리 → 탭 줄 → 지도 → 일정 탭 → 맛집 → 맞춤·데모 → 연결 → 버튼 줄) */
// 내 선택 칩
function resultChipsHTML(r,x,E){
  // 선호도 칩: 누르면 모달로 그 항목만 다시 고름 (openPrefModal). 나라는 칩에서 뺌
  // 터미널 도착 기한 카드 밑 '내 선택' 상자에 보임. 앞의 ▾로 눌러서 바꿀 수 있다는 걸 알려 줌
  const caret='<svg class="chip-caret" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 3.5h8L6 9z" fill="currentColor"/></svg>';
  const chip=(k,v)=>`<button type="button" class="chip" data-edit="${k}" aria-haspopup="dialog" aria-label="${esc(E.chipAria(v))}">${caret}${esc(v)}</button>`;
  // 맨 앞은 크루즈(배 이름): 눌러서 날짜·배를 바꿀 수 있음 (openPrefModal의 "ship")
  // 배려(천천히 다녀야 하는 분)는 누구랑 칩 옆에 따로 칩 하나 (누르면 같은 동행 팝업)
  return chip("ship",r.c.name)+[["comp",x.comp[state.a.comp]],["comp",careOn()?x.careChip:""]].filter(([,v])=>v).map(([k,v])=>chip(k,v)).join("")+state.a.interests.map(k=>chip("interests",x.int[k])).join("");
}
// 일정 탭 카드 목록 (<li>들)
function resultTimelineHTML(r,x,E,L){
  // 장소 하나 = 카드 하나. ☰ 손잡이로 끌어서 순서 바꾸기, 머무는 시간 숫자 칸은 누르면 바로 입력
  const addAt=addPosOf(r),nStop=r.sim.stops.length;
  const grip='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  let tl=`<li class="tl"><span class="t">${hm(r.start)}</span><span class="rail"><span class="dot end"></span><span class="line"></span></span><div class="body"><strong>${startLabel(r)}</strong><span class="d">${r.c.name}</span>${nStop?addHereHTML(0):addBtnHTML(addAt)}</div></li>`;
  if(nStop&&state.addAt===0)tl+=addPanelHTML(r,0);
  if(!nStop&&state.addAt!==null)tl+=addPanelHTML(r,state.addAt);
  r.sim.stops.forEach((st,i)=>{
    const nm=st.p.name[L];
    tl+=`<li class="tl stop" data-i="${i}" data-id="${st.p.id}"><span class="swipedel" aria-hidden="true">${E.swipeDel}</span><span class="t">${hm(st.at)}</span><span class="rail"><span class="dot"></span><span class="line"></span></span><div class="body">
      ${legHTML(st.lg,x)}
      <div class="stopcard">
        <div class="sc-head"><strong>${i+1}. ${esc(nm)}${(k=>k?` <span class="kind">${esc(k)}</span>`:"")(typeof placeKind==="function"?placeKind(st.p,L):"")}${st.p.out?`<span class="tag-out">${x.outside}</span>`:""}</strong>
          <button type="button" class="delbtn" aria-label="${esc(E.delAria(nm))}">✕</button>
          <button type="button" class="draghandle" aria-label="${esc(E.dragAria(nm))}" aria-describedby="tlHint">${grip}</button></div>
        ${(rt=>st.p.custom||!rt?"":`<span class="rt" aria-label="${x.rtAria} ${rt.avg}/5"><span class="st">★</span> ${rt.avg} <small>(${rt.n})</small></span>`)(placeRating(st.p.id))}
        <span class="d">${st.p.custom?"":`<span class="envb ${ENV[st.p.id]||"out"}">${x.env[ENV[st.p.id]||"out"]}</span> `}${esc(typeof placeDescLine==="function"?placeDescLine(st.p,L):st.p.d[L])}</span>
        ${(n=>n?`<span class="d carenote">${esc(n)}</span>`:"")(careNote(st.p))}
        <label class="dwedit" data-id="${st.p.id}"><span class="dwlbl">${E.stay}</span><input class="dwin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="${st.dw}" data-old="${st.dw}" aria-label="${esc(E.stayAria(nm))}"><span>${x.min}</span></label>
        ${mapLinks(st.p,L)}
      </div>
      ${addHereHTML(i+1)}</div></li>`;
    if(state.addAt===i+1)tl+=addPanelHTML(r,i+1);
  });
  tl+=`<li class="tl"><span class="t">${hm(r.sim.end)}</span><span class="rail"><span class="dot end"></span></span><div class="body">${legHTML(r.sim.backLeg,x)}<strong>${x.terminal}</strong></div></li>`;
  return tl;
}
// 머리: 코스 이름 · 안내 문구 · 터미널 도착 기한 상자 · 내 선택
function resultHeadHTML({r,x,E,L,ordKey,prof}){
  return `
  <div style="display:flex;flex-direction:column;gap:8px">
    <div class="course-name">${r.custom?E.course:x.course[ordKey]}</div>
    ${/* "날씨 반영 · 맑음 / 실내 ○곳…" 줄은 뺌 (2026-12-02 사용자 요청). 그 자리에 15-weather.js·15b-weather-fold.js 가 "영도 날씨 · 날짜 ☀️ 최고/최저" 한 줄을 넣음 */""}
  </div>
  ${state.aiMsg&&!state.aiNote?`<p class="muted">${esc(state.aiMsg)}</p>`:""}
  ${(()=>{const n=typeof moodClosedNote==="function"?moodClosedNote():"";return n?`<p class="muted" role="note">${esc(n)}</p>`:""})()}
  ${(()=>{const n=typeof halalNote==="function"?halalNote():"";return n?`<p class="muted" role="note">${esc(n)}</p>`:""})()}
  ${(()=>{const n=typeof wantMissNote==="function"?wantMissNote(r):"";return n?`<p class="muted" role="note">${esc(n)}</p>`:""})()}
  <div class="alert" role="note"><span>${x.leaveBy} <strong>${hmD(r.sim.leave)}</strong> · ${x.returnBy} <strong>${hmD(r.allAboard)}</strong></span><span class="muted">${x.alertP} (${x.dep} ${hmD(r.c.dep)})</span>${(()=>{const sp=typeof spareInfo==="function"?spareInfo(r).sp:r.allAboard-r.sim.end;return !r.none&&sp>=60?`<span class="spare"><b>${x.spare(fmtDur(sp,L))}</b> ${x.spareTip}</span>`:""})()}${r.over?`<span class="over" role="alert">${E.over(hmD(r.sim.end),hmD(r.allAboard))}</span>`:""}${r.none?`<span class="over" role="alert">${x.r.tooShort}</span>`:""}
  </div>
  <section class="mysel" aria-labelledby="myselT"><p class="mysel-t" id="myselT">${E.mySel}</p><div class="chips">${prof}</div></section>`
}
// 탭 줄 (지도·일정·맛집·맞춤)
function resultTabsNavHTML({L}){
  return `
  <nav class="rtabs" id="rtabs" role="tablist" aria-label="${(TABT[L]||TABT.en).aria}">${TAB_KEYS.map(k=>`<button type="button" role="tab" id="tabbtn-${k}" data-tab="${k}" aria-controls="tab-${k}">${(TABT[L]||TABT.en)[k]}</button>`).join("")}</nav>`
}
// 지도 탭
function resultMapTabHTML({r,E,L}){
  return `
  <div class="rpanel" id="tab-map" role="tabpanel" aria-labelledby="tabbtn-map">
  ${bannerHTML()}
  ${state.picking?`<div class="pickbar" id="pickBar" role="status"><span><b>${esc(state.picking.name)}</b> · ${E.picking}</span><button type="button" class="adtoggle" id="pickCancel" style="color:var(--sea)">${E.cancel}</button></div>`:""}
  <section class="mapbox${state.picking?" picking":""}" aria-label="map">
    <div id="nmap"></div>
    <div id="smap">${sketchMap(r)}</div>
    ${myLocBtnHTML(r)}
    <div class="map-legend"><span><i class="lg-go"></i>${MAPT[L].go}</span><span><i class="lg-back"></i>${MAPT[L].back}</span>${state.adsOn?`<span><i class="lg-ad">★</i>${MAPT[L].adLg}</span>`:""}</div>
    <div class="map-cap"><span id="mapCap">${MAPT[L].sketch}</span><span class="map-btns">${wcBtnHTML()}<button type="button" class="adtoggle" id="photoToggle" aria-pressed="${state.photosOn}" style="color:var(--sea)">${state.photosOn?MAPT[L].photoHide:MAPT[L].photoShow}</button></span></div>
  </section>
  ${subTabsHTML(r)}
  <div id="coursePanel" role="tabpanel" aria-labelledby="subtab-course"${crTab!=="course"?" hidden":""}>${courseListHTML(r)}</div>
  <div id="wcPanel" role="tabpanel" aria-labelledby="subtab-wc"${crTab!=="wc"?" hidden":""}></div>
  </div>`
}
// 일정 탭
function resultTlTabHTML({r,x,E,tl}){
  return `
  <div class="rpanel" id="tab-tl" role="tabpanel" aria-labelledby="tabbtn-tl" hidden>
  <div class="edbar">
    <p class="muted" id="tlHint">${E.hint}</p>
    ${r.custom&&!(typeof rerollIsBase==="function"&&rerollIsBase())?`<button type="button" class="link" id="edReset">${E.reset}</button>`:""}
  </div>
  <ol class="timeline">${tl}</ol>
  <p class="muted" style="margin-top:-8px">${x.rtSrc} ${x.modeNote}</p>
  </div>`
}
// 맛집 탭
function resultFoodTabHTML({r}){
  return `
  <div class="rpanel" id="tab-food" role="tabpanel" aria-labelledby="tabbtn-food" hidden>
  <section class="card" id="foodSec">${foodHTML(r)}</section>
  </div>`
}
// 맞춤 탭 · 데모 안내
function resultMyTabHTML({x}){
  return `
  <div class="rpanel" id="tab-my" role="tabpanel" aria-labelledby="tabbtn-my" hidden></div>
  <p class="demo">${x.demo}</p>`
}
// 그린 뒤 연결: 지도·광고·화장실·코스 목록·내 위치·맛집·맞춤·탭·일정 고치기, 여유 시간 팝업, 칩 누르기
function resultWire(r,s,a){
  lastR=r;naverMap(r);wireAds(r);wireWc(r);wireCourse();wireMyLoc(r);wireFood(r);wireMy();wireTabs();wireEdit(r,s,a);
  if(typeof showSparePopup==="function")showSparePopup(r); // 여유 시간 1시간 이상이면 팝업 (js/12b-spare-popup.js)
  s.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openPrefModal(b.dataset.edit,s,a,b));
}
// 아래 버튼 줄: [이전][처음부터] (12g가 이전 → 다른 곳, 12c·20-stamp가 후기·스탬프를 붙임)
function resultActions(s,a,x){
  a.innerHTML=`<button class="btn ghost" id="backBtn" type="button">${x.back}</button><button class="btn" id="againBtn" type="button">${x.again}</button>`;
  document.getElementById("backBtn").onclick=()=>{state.screen="q";state.q=QUESTIONS.length-1;render()};
  document.getElementById("againBtn").onclick=()=>{wcStop();myLocReset();if(wcPrevFull!==null){state.mapFull=wcPrevFull;wcPrevFull=null}state={...state,screen:"home",q:0,a:blankA(),ship:null,rating:0,aiText:"",aiNote:"",aiMsg:"",aiFollow:null,fbSent:false,route:null,myPick:[],dwell:{},legMode:{},picking:null,addAt:null,editing:false,photoBig:null};render()};
}
function drawResult(s,a){
  const x=t(),r=plan(),L=state.lang;
  const ordKey=r.ord.includes("O")?"O":r.ord.join("");
  const E=EDT[L]||EDT.en;
  const prof=resultChipsHTML(r,x,E),tl=resultTimelineHTML(r,x,E,L);
  const c={r,x,E,L,ordKey,prof,tl};
  s.innerHTML=resultHeadHTML(c)+resultTabsNavHTML(c)+resultMapTabHTML(c)+resultTlTabHTML(c)+resultFoodTabHTML(c)+resultMyTabHTML(c);
  resultWire(r,s,a);
  resultActions(s,a,x);
}
