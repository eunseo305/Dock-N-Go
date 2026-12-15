/* "맞춤" 탭: AI 추천 대신 손님이 카테고리를 보고 가고 싶은 곳을 직접 고름
   담당: ③ AI·동선
   - 카테고리 버튼 + 장소 목록 + 체크(state.myPick)
   - 맞춤 탭에서는 시간을 보여 주지 않고 장소만 고름 (2026-11-30 사용자 요청)
   - 일정 탭에서 머무는 시간을 늘려 출항 HARD_BEFORE=2시간 전을 넘기면 막음 (myDwellBlocked)
   - "이 장소들로 일정 만들기" → 동선이 짧은 순서로 줄 세워 state.route에 넣고 일정 탭으로 */

// 출항 몇 분 전을 넘기면 아예 고르지 못하게 막는지 (경고선은 js/09-engine.js의 RETURN_BEFORE)
const HARD_BEFORE=120;
// 승선 시간까지 여유가 이보다 적으면 "빠듯해요"
const TIGHT_SPARE=30;

// 코스 장소의 대표 분류 (labeling/장소_라벨링_58곳.csv의 '분류' 칸과 같게)
const MY_CAT={
  samjin:"food",haenyeo:"food",namhang:"food",gamji:"food",bongnae:"food",
  momos:"cafe",peak:"cafe",heilleu:"cafe",cafeage:"cafe",
  huinnyeoul:"view",isongdo:"view",trail:"view",bridge:"view",
  museum:"culture",arte:"culture",jonaegi:"culture",kkangkkangi:"culture",
  daiso:"beauty",oliveyoung:"beauty",lotte:"beauty",badashop:"beauty",
  zipline:"activity",taejongdae:"activity",dongsam:"activity"
};
const MY_CATS=["food","cafe","view","culture","activity","beauty","eat"]; // eat = 맛집 목록(js/11-food.js)

const CUSTT={
ko:{h:"가고 싶은 곳을 직접 골라 보세요",p:"카테고리를 누르고 장소를 체크하면, 고른 곳으로 일정을 만들 수 있어요.",
 cat:{food:"음식",cafe:"카페",view:"풍경·사진",culture:"문화·예술",activity:"액티비티",beauty:"쇼핑·뷰티",eat:"맛집"},
 min:n=>`약 ${n}분`,stairs:"계단 많음",picked:n=>`고른 곳 ${n}곳`,none:"아직 고른 곳이 없어요",clear:"모두 해제",aria:"카테고리",
 back:t=>`터미널 복귀 ${t}`,ok:(b,n)=>`승선 시간(${b})까지 여유 ${n}분`,tight:n=>`여유 ${n}분 · 빠듯해요`,
 over:(b,n)=>`승선 시간(${b})보다 ${n}분 늦어요. 한 곳을 빼 보세요`,late:"영업시간 안에 다 못 보는 곳이 있어요",
 block:t=>`출항 2시간 전(${t})까지 못 돌아와요`,build:"이 장소들로 일정 만들기",
 dwBlock:(n,t)=>`${n}분으로 늘리면 출항 2시간 전(${t})까지 못 돌아와요. 시간을 줄여 주세요.`},
en:{h:"Pick the places you want to go",p:"Choose a category and tick places to build your own schedule.",
 cat:{food:"Food",cafe:"Café",view:"Views & photos",culture:"Culture & art",activity:"Activities",beauty:"Shopping & beauty",eat:"Restaurants"},
 min:n=>`about ${n} min`,stairs:"Many stairs",picked:n=>`${n} picked`,none:"Nothing picked yet",clear:"Clear all",aria:"Categories",
 back:t=>`Back at the terminal ${t}`,ok:(b,n)=>`${n} min to spare before all-aboard (${b})`,tight:n=>`Only ${n} min to spare`,
 over:(b,n)=>`${n} min later than all-aboard (${b}). Try removing a place`,late:"Some places close before you'd finish",
 block:t=>`You couldn't be back 2 hours before sailing (${t})`,build:"Build my schedule",
 dwBlock:(n,t)=>`With ${n} min you couldn't be back 2 hours before sailing (${t}). Please shorten it.`},
ja:{h:"行きたい場所を自分で選んでみましょう",p:"カテゴリを押して場所にチェックすると、選んだ場所で日程を作れます。",
 cat:{food:"グルメ",cafe:"カフェ",view:"景色・写真",culture:"文化・アート",activity:"アクティビティ",beauty:"ショッピング・美容",eat:"飲食店"},
 min:n=>`約${n}分`,stairs:"階段が多い",picked:n=>`${n}か所選択`,none:"まだ選んでいません",clear:"すべて解除",aria:"カテゴリ",
 back:t=>`ターミナル帰着 ${t}`,ok:(b,n)=>`乗船時刻(${b})まで余裕${n}分`,tight:n=>`余裕${n}分・ぎりぎりです`,
 over:(b,n)=>`乗船時刻(${b})より${n}分遅れます。1か所減らしてみてください`,late:"営業時間内に回りきれない場所があります",
 block:t=>`出航2時間前(${t})までに戻れません`,build:"この場所で日程を作る",
 dwBlock:(n,t)=>`${n}分にすると出航2時間前(${t})までに戻れません。時間を短くしてください。`},
zh:{h:"自己挑选想去的地方",p:"点击类别并勾选地点，即可用所选地点生成行程。",
 cat:{food:"美食",cafe:"咖啡馆",view:"风景·拍照",culture:"文化·艺术",activity:"体验活动",beauty:"购物·美妆",eat:"餐厅"},
 min:n=>`约${n}分钟`,stairs:"台阶多",picked:n=>`已选${n}处`,none:"还没有选择地点",clear:"全部取消",aria:"类别",
 back:t=>`返回码头 ${t}`,ok:(b,n)=>`距登船时间(${b})还有${n}分钟`,tight:n=>`只剩${n}分钟 · 时间较紧`,
 over:(b,n)=>`比登船时间(${b})晚${n}分钟，请减少一个地点`,late:"有地点无法在营业时间内游览完",
 block:t=>`无法在开船前2小时(${t})返回`,build:"用这些地点生成行程",
 dwBlock:(n,t)=>`改为${n}分钟将无法在开船前2小时(${t})返回，请缩短时间。`}
};
const custT=()=>CUSTT[state.lang]||CUSTT.en;

// 맛집을 동선 장소 모양으로 (아직 저장하지 않음. 일정을 만들 때만 foodPlace로 저장)
function myFoodObj(f,L){
  const cafe=f.c==="cafe"||f.c==="bakery",F=FT[L]||FT.en;
  COORD[foodPid(f)]=f.ll;
  return {id:foodPid(f),zone:"C",seq:0,dwell:cafe?40:60,tags:[],stairs:false,meal:!cafe,food:true,ll:f.ll,
    name:{[L]:foodNameL(f,L),en:foodNameL(f,"en")},d:{[L]:[F.cat[f.c],foodDescL(f,L)].filter(Boolean).join(" · "),en:foodDescL(f,"en")},...foodHours(f.h)};
}
function myFoods(L){return FOOD.filter(f=>f.ll).map(f=>myFoodObj(f,L))}
function myFind(id,L){return PLACES.find(p=>p.id===id)||myFoods(L).find(p=>p.id===id)||null}

// 카테고리 안의 장소들
// 맛집은 크루즈 날짜에 쉬는 가게를 뺌 (js/11b-food-off.js)
// 카페는 카페 탭에만, 식당은 맛집 탭에만 (2026-12-01 사용자 요청)
// - 맛집 목록(FOOD)의 카페·베이커리는 카페 탭으로 옮김
// - 코스 장소에도 있는 곳(피아크·모모스·헤일르·해녀촌)은 코스 장소 쪽만 남김 (맛집 이름에 아래 말이 들어 있으면 같은 곳)
//   해녀촌: 음식 탭의 "중리 해녀촌"을 남기고 맛집 탭의 "영도해녀촌"은 뺌 (labeling/README.md의 중복 메모와 같음)
const MY_SAME={peak:"피아크",momos:"모모스",heilleu:"헤일르",haenyeo:"해녀촌"};
const myIsCafeFood=f=>f.c==="cafe"||f.c==="bakery";
const myFoodOk=f=>f.ll&&!foodOffOn(f.off)&&!Object.values(MY_SAME).some(w=>f.n.includes(w));
function myItems(cat,L){
  if(cat==="eat")return FOOD.filter(f=>myFoodOk(f)&&!myIsCafeFood(f)).map(f=>myFoodObj(f,L));
  const places=PLACES.filter(p=>MY_CAT[p.id]===cat);
  if(cat!=="cafe")return places;
  return places.concat(FOOD.filter(f=>myFoodOk(f)&&myIsCafeFood(f)).map(f=>myFoodObj(f,L)));
}
// 고른 것 중 크루즈 날짜에 쉬는 맛집인지 (날짜를 바꾼 뒤 남아 있는 것을 빼려고)
function myOffPick(id){const f=FOOD.find(x=>x.ll&&foodPid(x)===id);return !!f&&foodOffOn(f.off)}

// 고른 장소들을 터미널 복귀가 가장 빠른 순서로 (쇼핑은 짐이 무거워지니 맨 끝)
function myOrder(places,start){
  let v=[];
  const shop=places.filter(p=>p.shop),rest=places.filter(p=>!p.shop);
  for(const p of rest){
    let best=null;
    for(let i=0;i<=v.length;i++){const trial=[...v.slice(0,i),p,...v.slice(i)];const end=simulate(trial.concat(shop),start).end;if(!best||end<best.end)best={trial,end}}
    v=best.trial;
  }
  return v.concat(shop);
}

// 아래 막대: 고른 개수 + 모두 해제 + 일정 만들기 (맞춤 탭에서는 시간을 보여 주지 않음)
function myStatusHTML(r,M){
  const L=state.lang,n=state.myPick.map(id=>myFind(id,L)).filter(Boolean).length;
  if(!n)return `<span>${M.none}</span>`;
  return `<b>${M.picked(n)}</b>
  <div class="myact"><button type="button" class="link" id="myClear">${M.clear}</button><button type="button" class="btn" id="myBuild">${M.build}</button></div>`;
}

function myCustomHTML(r){
  const L=state.lang,M=custT();
  if(!state.myPick)state.myPick=[];
  state.myPick=state.myPick.filter(id=>!myOffPick(id));
  if(!MY_CATS.includes(state.myCat))state.myCat="food";
  const chk='<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const items=myItems(state.myCat,L).map(p=>{
    const on=state.myPick.includes(p.id);
    return `<li><button type="button" class="mypick" data-my="${p.id}" aria-pressed="${on}">
    <span class="mybox">${on?chk:""}</span>
    <span class="mytxt"><b>${esc(p.name[L]||p.name.en)}</b><small>${esc(p.d[L]||p.d.en)}</small>${p.stairs?`<small class="mymeta">${M.stairs}</small>`:""}</span>
  </button></li>`}).join("");
  return `<section class="card mycustom">
  <h2>${M.h}</h2>
  <p class="muted">${M.p}</p>
  <div class="fcats" role="group" aria-label="${esc(M.aria)}">${MY_CATS.map(c=>`<button type="button" data-mycat="${c}" aria-pressed="${c===state.myCat}">${esc(M.cat[c])}</button>`).join("")}</div>
  <ul class="mylist">${items}</ul>
  <div class="mybar" role="status">${myStatusHTML(r,M)}</div>
</section>`;
}

// 카테고리·장소를 누를 때 화면이 움직이지 않게 다시 그림
// - 카테고리 줄(옆으로 미는 줄)의 가로 위치를 그대로 둠
// - 목록이 짧아져도(예: 쇼핑·뷰티 3곳) 페이지가 줄어 위로 끌려가지 않게 높이를 유지하고 세로 위치도 되돌림
function myRedrawStill(box,focusSel){
  const y=window.scrollY,h=box.offsetHeight,x=box.querySelector(".fcats")?.scrollLeft||0;
  box.style.minHeight=h+"px";
  wireMy();
  const row=box.querySelector(".fcats");if(row)row.scrollLeft=x;
  window.scrollTo(0,y);
  box.querySelector(focusSel)?.focus({preventScroll:true});
}

// 맞춤 탭 안만 다시 그림 (지도·다른 탭은 그대로)
function wireMy(){
  const box=document.getElementById("tab-my"),r=lastR;if(!box||!r)return;
  box.innerHTML=myCustomHTML(r);
  box.querySelectorAll("[data-mycat]").forEach(b=>b.onclick=()=>{state.myCat=b.dataset.mycat;myRedrawStill(box,`[data-mycat="${state.myCat}"]`)});
  box.querySelectorAll("[data-my]").forEach(b=>b.onclick=()=>{
    if(b.getAttribute("aria-disabled")==="true")return;
    const id=b.dataset.my,i=state.myPick.indexOf(id);
    if(i<0)state.myPick.push(id);else state.myPick.splice(i,1);
    myRedrawStill(box,`[data-my="${id}"]`);
  });
  const c=document.getElementById("myClear");
  if(c)c.onclick=()=>{state.myPick=[];wireMy()};
  const go=document.getElementById("myBuild");
  if(go)go.onclick=()=>{
    const L=state.lang;
    // 맛집은 이때 동선 장소로 저장(foodPlace)해서 일정 탭·지도에서도 찾을 수 있게 함
    const picks=state.myPick.filter(id=>!myOffPick(id)).map(id=>{const f=FOOD.find(x=>x.ll&&foodPid(x)===id);return f?foodPlace(f):myFind(id,L)}).filter(Boolean);
    if(!picks.length)return;
    state.route=myOrder(picks,r.start).map(p=>p.id);
    state.dwell={};state.legMode={};state.addAt=null;state.resTab="tl";
    renderResult(document.getElementById("screen"),document.getElementById("actions"));
    document.getElementById("rtabs")?.scrollIntoView({block:"start"});
  };
}

// 일정 탭에서 머무는 시간을 바꿀 때: 출항 2시간 전까지 못 돌아오게 되면 막음 (js/12-result.js의 setDwell에서 부름)
function myDwellBlocked(r,id,nv){
  // simulate는 state.route가 있을 때만 바꾼 머무는 시간을 쓰므로 잠깐 넣었다가 되돌림
  const old={dwell:state.dwell,route:state.route};
  state.dwell={...(state.dwell||{}),[id]:nv};state.route=state.route||r.chosen.map(p=>p.id);
  const end=simulate(r.chosen,r.start).end;
  state.dwell=old.dwell;state.route=old.route;
  const hard=r.c.dep-HARD_BEFORE;
  return end>hard?custT().dwBlock(nv,hmD(hard)):"";
}
