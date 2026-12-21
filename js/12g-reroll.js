/* 리롤(다른 곳) 버튼: 결과 화면 아래 "이전" 버튼 자리에 "🎲 다른 곳" 버튼을 둠
   담당: ② 화면 (2026-12-10 사용자 요청: 이전 버튼을 없애고, 같은 종류 안에서 추천 장소를 바꾸는 버튼)
   - 바꾸는 곳: 카테고리별로 같은 카테고리의 다른 곳으로 (2026-12-10 사용자 요청 "음식은 음식 따로 카페는 카페 따로")
     · 카테고리 = 음식·카페·풍경·문화·액티비티·뷰티 (코스 장소는 js/16-custom.js MY_CAT, 맛집 목록 가게는 카페/음식)
     · 새로 들어오는 곳은 고른 관심사에 드는 곳만 (2026-12-20 사용자 제보: 문화·예술만 골랐는데 음식점·카페가 나옴)
       빈 시간을 채우려고 넣은 곳처럼 관심사 밖의 자리는 관심사 카테고리의 곳으로 바꾸고, 없으면 그대로 둠 (rerollKinds)
     · 후보 = 그 카테고리의 영도 장소 전부 (코스 장소 + 맛집 목록 FOOD). 쇼핑도 뷰티끼리 바꿈
     · 동네(동쪽/서쪽) 제한 없음. 원래 자리에서 가까운 곳부터 시도 (같은 거리대 안에서는 섞음)
     · 식사 자리는 한 코스에 한 번(원래 코스보다 늘리지 않음). 맛집 목록과 같은 가게(30m 안)는 겹쳐 넣지 않음
     · 비·추위·더위엔 실내 → 야외로는 바꾸지 않음
     · 예전 규칙(같은 종류·같은 구역·관심사와 맞는 관광지만, 쇼핑 제외)은 후보가 거의 없어 리롤이 자주 막혔음
       (2026-12-10 사용자 제보: 혼자·음식·카페·뷰티·문화, 20시 배 → 이송도 전망대·다이소 코스에서 리롤이 막힘)
   - 바꾸지 않는 곳: 손님이 이름을 콕 집어 말한 곳(want·wantBoost 8), 맛집·장소 탭에서 직접 고른 곳(myPick, zone "C")
   - 바꾼 뒤에도 지키는 것: 귀선 시간(출항 2시간 전 복귀)·손님이 말한 코스 길이/복귀 시각, 영업시간,
     문 열 때까지 FOOD_WAIT_MAX(60분)보다 오래 기다리지 않기. 못 지키면 그곳은 그대로 둠
   - 버튼을 그릴 때 미리 한 번 바꿔 봄(rerollPlan): 한 곳이라도 바꿀 수 있으면 켜고, 없으면 흐리게 (2026-12-10 사용자 요청)
     후보를 모두 시험하므로, 미리 볼 때 바꿀 곳이 있었으면 누를 때도 반드시 바뀜
   - 누를 때마다 후보를 섞어서 다른 결과가 나옴. 바꾼 코스는 직접 고친 경로(state.route)로 저장됨 */

const REROLLT={
  ko:{btn:"🎲 다른 곳",aria:"고른 관심사 안에서 다른 곳으로 바꾸기"},
  en:{btn:"🎲 Other places",aria:"Swap to other places within your interests"},
  ja:{btn:"🎲 別の場所",aria:"選んだ興味の中で別の場所に入れ替える"},
  zh:{btn:"🎲 换个地方",aria:"在所选兴趣内换成其他地方"}
};

// 카테고리: "food"·"cafe"·"view"·"culture"·"activity"·"beauty" / null(모름 → 바꾸지 않음)
function rerollKind(p){
  if(!p)return null;
  const c=typeof MY_CAT!=="undefined"&&MY_CAT[p.id];
  if(c)return c;
  if((p.tags||[]).includes("cafe"))return "cafe";
  if(p.food||p.meal||(p.tags||[]).includes("food"))return "food";
  return null;
}
// 이 자리에 넣을 수 있는 카테고리들: 관심사에 드는 자리는 같은 카테고리, 관심사 밖의 자리는 고른 관심사 전부
// 사진(photo)은 카테고리가 따로 없어 풍경·사진(view)으로 봄. 관심사가 비어 있으면 예전처럼 같은 카테고리
function rerollKinds(p){
  const kind=rerollKind(p);if(!kind)return [];
  const want=[...new Set((state.a.interests||[]).map(k=>k==="photo"?"view":k))];
  return !want.length||want.includes(kind)?[kind]:want;
}
// 바꾸면 안 되는 곳
function rerollLocked(p){
  return p.zone==="C"||!!state.myPick?.includes(p.id)||((p.wantBoost||0)>=8||!!state.a.want?.includes(p.id))&&!rerollSouvOnly(p);
}
/* "소품샵·기념품"이라는 말로만 들어온 곳(바다상점·미피카페, js/16c-custom-mood.js SOUV_PLACES·SOUV_SHOPS)은 이름을 콕 집은 곳이 아님 → 바꿀 수 있음
   (2026-12-21 사용자 제보 "가족, 점심, 카페, 소품샵이라고 했는데 미피카페와 삼진어묵만 계속 나오고 다른 가게는 추천하지도 않아"
    → "특정 장소를 말한 게 아닌 이상 새로운 장소로"). 글에 가게 이름이 있으면 지금처럼 잠금 */
function rerollSouvOnly(p){
  if(typeof SOUV_PLACES==="undefined")return false;
  if(SOUV_PLACES.includes(p.id))return !wantIds(String(state.aiText||"").toLowerCase()).includes(p.id);
  if(SOUV_SHOPS.includes(p.moodKey))return !wantFoodsNow().some(f=>f.n===p.moodKey);
  return false;
}
// 맛집 목록의 분식 가게(떡볶이 등)는 식사가 아니라 간식 자리(삼진어묵)와 바꿀 수 있음. 바꾼 자리에서는 식사로 세지 않음 (2026-12-21 같은 제보)
const rerollSnack=c=>!!(c.f&&c.f.c==="snack");
/* 노는 곳: 관심사 밖 자리라도 관심사의 곳으로 바꿀 수 없으면 같은 종류끼리 바꿈 (문화↔문화, 액티비티↔액티비티)
   (2026-12-21 사용자 요청 "노는 곳이 아르떼뮤지엄이 고정이야? 다른 곳이 있다면 다른 곳도 나올 수 있게".
    음식·카페만 고르면 식사·카페는 한 번씩이라 아르떼 자리를 바꿀 곳이 없어 늘 그대로였음)
   카페·음식·풍경 자리는 예전처럼 관심사의 곳으로만 (2026-12-20 "문화·예술만 골랐는데 음식점·카페가 나옴").
   문화·액티비티를 하나라도 골랐으면 하지 않음 (문화만 골랐는데 짚라인이 새로 들어오지 않게) */
const REROLL_PLAY=["culture","activity"];
/* 반복 (2026-12-14 사용자 제보 "몇번 눌러지다가 잠기는데" → "반복이 되게 해달라")
   - 이번 바퀴에 이미 나온 곳(rerollSeen)은 다시 넣지 않음 → 누를 때마다 안 나온 곳으로
   - 더 바꿀 곳이 없으면 잠그지 않고 처음 추천 코스로 돌아감(state.route=null). 그다음 누르면 다시 처음부터 돎
   - 처음 추천 코스(state.route 없음)일 때마다 기억을 그 코스로 새로 시작 */
let rerollSeen=new Set(),rerollDid=false;
function rerollSync(r){
  if(!state.route){rerollSeen=new Set((r&&r.chosen||[]).map(p=>p.id));rerollDid=false}
}
// 처음 추천 코스로 돌아가면 관심사 밖의 곳(빈 시간을 채운 음식점 등)이 다시 들어오는지
// (2026-12-20 사용자 제보: 다른 곳은 고른 관심사의 장소로만) → 그러면 돌아가지 않고 지금 코스에서 기억만 비워 다시 돎(rerollAgain)
function rerollBackOff(r){
  const keep=state.route,now=new Set(r.chosen.map(p=>p.id));
  state.route=null;
  try{return plan().chosen.some(p=>!now.has(p.id)&&!rerollKinds(p).includes(rerollKind(p)))}finally{state.route=keep}
}
function rerollAgain(r){
  const keep=rerollSeen;rerollSeen=new Set(r.chosen.map(p=>p.id));
  try{return rerollPlan(r)}finally{rerollSeen=keep}
}
// 코스에서 한 곳이라도 바꿀 수 있는지 (미리 바꿔 봄). 없으면 버튼을 흐리게
// "다른 곳"으로 바꾼 코스라면 처음 코스로 돌아갈 수 있으므로 켜 둠
function rerollHas(r){
  rerollSync(r);
  return !!rerollPlan(r)||(rerollDid&&!!state.route&&(!rerollBackOff(r)||!!rerollAgain(r)));
}
function rerollShuffle(arr){
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
  return arr;
}
// 같은 카테고리의 후보 (지금 코스에 든 곳·그와 같은 가게는 뺌). 원래 자리(from)에서 가까운 거리대부터, 같은 거리대 안에서는 섞음
const REROLL_BAND=1000; // m
function rerollCands(kind,from,used,usedLL){
  const out=[];
  const near=ll=>usedLL.some(u=>distM(u,ll)<30); // 코스에 이미 있는 곳과 같은 가게 (맛집 목록 ↔ 코스 장소)
  for(const p of PLACES){
    if(used.has(p.id)||rerollKind(p)!==kind||!COORD[p.id])continue;
    if(score(p)>0)out.push({p,ll:COORD[p.id]});
  }
  if((kind==="food"||kind==="cafe")&&typeof FOOD!=="undefined"&&typeof courseFoodObj==="function"){
    for(const f of FOOD){
      if(!f.ll||(myIsCafeFood(f)?"cafe":"food")!==kind||near(f.ll))continue;
      if(typeof myFoodOk==="function"&&!myFoodOk(f))continue;
      if(typeof isVisited==="function"&&isVisited(f.n))continue;
      if(typeof moodNegOf==="function"&&moodNegOf(f.n))continue;
      if(typeof noIntNow==="function"&&noIntNow().includes(kind))continue;
      const id=foodPid(f);if(used.has(id))continue;
      out.push({f,id,ll:f.ll});
    }
  }
  const band=c=>from?Math.floor(distM(from,c.ll)/REROLL_BAND):0;
  return rerollShuffle(out).sort((a,b)=>band(a)-band(b));
}
// 맛집 후보를 코스 장소 모양으로 (구역이 맞는지 보려면 먼저 만들어 봐야 함)
function rerollFoodObj(c){
  const had=state.customPlaces.find(q=>q.id===c.id);
  if(had&&had.zone!=="C"){COORD[had.id]=had.ll;if(!ENV[had.id])ENV[had.id]="in";return had}
  return courseFoodObj(c.f,0,null);
}
// 코스를 지킬 수 있는지: 끝나는 시각, 영업시간, 문 열 때까지 기다리는 시간
function rerollFits(route,start,endMax,baseLate,swapped){
  const sim=simulate(route,start);
  if(sim.end>endMax)return false;
  if(sim.late&&!baseLate)return false;
  let leave=start;
  for(const st of sim.stops){
    if(swapped.has(st.p)&&st.at-(leave+st.lg.min)>FOOD_WAIT_MAX)return false;
    leave=st.at+st.dw;
  }
  return true;
}
// 바꾼 코스를 만들어 봄 (상태는 바꾸지 않음). 한 곳도 못 바꾸면 null
function rerollPlan(r){
  if(!r||!r.c||!r.sim||!r.chosen||!r.chosen.length)return null;
  const limit=r.c.dep-RETURN_BEFORE;
  const backBy=typeof backByNow==="function"?backByNow():null;
  let endMax=Math.min(limit,state.a.hours?r.start+state.a.hours:Infinity,backBy&&backBy>r.start?backBy:Infinity);
  endMax=Math.max(endMax,r.sim.end); // 원래 코스가 이미 넘었으면 더 나빠지지만 않게
  const baseLate=!!r.sim.late;
  let route=r.chosen.slice();
  const used=new Set(route.map(p=>p.id)),swapped=new Set(),addFood=[];
  const wx=state.a.weather,isOut=x=>(ENV[x.id]||"out")==="out";
  const usedLL=route.map(p=>COORD[p.id]||p.ll).filter(Boolean);
  const mealMax=Math.max(1,route.filter(p=>p.meal).length); // 식사는 한 번 (원래 코스보다 늘리지 않음)
  const isCafe=x=>(x.tags||[]).includes("cafe"),cafeMax=Math.max(1,route.filter(isCafe).length); // 카페도 늘리지 않음
  for(let i=0;i<route.length;i++){
    const p=route[i],kinds=rerollKinds(p),from=COORD[p.id]||p.ll;
    if(!kinds.length||rerollLocked(p))continue;
    const cands=kinds.flatMap(k=>rerollCands(k,from,used,usedLL));
    if(kinds.length>1)rerollShuffle(cands); // 관심사가 여럿이면 앞 관심사만 뽑히지 않게 섞음
    // 관심사 밖의 노는 곳(문화·액티비티)은 관심사 쪽 후보로 못 바꾸면 같은 종류의 다른 곳으로 (뒤에 붙여서 관심사 쪽을 먼저 시도)
    const own=rerollKind(p);
    // 노는 곳(문화·액티비티)을 하나라도 골랐으면 하지 않음 → 고른 쪽이 아닌 노는 곳이 새로 들어오지 않게
    const playPicked=(state.a.interests||[]).some(k=>REROLL_PLAY.includes(k));
    if(REROLL_PLAY.includes(own)&&!kinds.includes(own)&&!playPicked)cands.push(...rerollCands(own,from,used,usedLL));
    for(const c of cands){
      if(rerollSeen.has(c.p?c.p.id:c.id))continue; // 이번 바퀴에 이미 나온 곳
      let q=c.p||rerollFoodObj(c);
      // 간식 자리(식사가 아닌 음식, 삼진어묵)는 분식 가게로도 바꿈. 식사 수가 늘지 않게 간식으로 둠
      if(!p.meal&&rerollKind(p)==="food"&&q.meal&&rerollSnack(c))q={...q,meal:false};
      if(used.has(q.id))continue;
      // 비·추위·더위엔 실내(지붕 있는 곳)를 야외로 바꾸지 않음
      if((wx==="rain"||wx==="cold"||wx==="hot")&&isOut(q)&&!isOut(p))continue;
      const trial=route.slice();trial[i]=q;
      if(trial.filter(x=>x.meal).length>mealMax||trial.filter(isCafe).length>cafeMax)continue;
      if(q.shop&&!p.shop&&route.slice(i+1).some(x=>!x.shop))continue; // 쇼핑은 짐이 무거워지니 코스 끝에만
      const sw=new Set(swapped);sw.add(q);
      if(!rerollFits(trial,r.start,endMax,baseLate,sw))continue;
      route=trial;used.add(q.id);swapped.add(q);usedLL.push(c.ll);
      if(c.f)addFood.push(q);
      break;
    }
  }
  return swapped.size?{route,addFood}:null;
}
function rerollRun(){
  rerollSync(lastR);
  let x=rerollPlan(lastR);
  if(!x){
    if(!rerollDid||!state.route)return false;
    if(rerollBackOff(lastR)){
      x=rerollAgain(lastR);if(!x)return false;
      rerollSeen=new Set(lastR.chosen.map(p=>p.id));
    }
  }
  if(!x){
    // 다 나왔음 → 처음 추천 코스로 돌아가 다시 시작
    state.route=null;state.addAt=null;state.picking=null;rerollDid=false;
    return true;
  }
  const {route,addFood}=x;
  for(const p of route)rerollSeen.add(p.id);
  rerollDid=true;
  // 새로 넣은 맛집은 '내가 추가한 곳'에 저장해 둬야 일정 탭·지도에서 찾을 수 있음
  let saved=false;
  for(const q of addFood)if(!state.customPlaces.some(x=>x.id===q.id)){state.customPlaces.push(q);saved=true}
  if(saved)saveCustom();
  state.route=route.map(p=>p.id);state.addAt=null;state.picking=null;
  return true;
}

/* 관심사·동행 등 '내 선택'이 바뀌면 고친 경로(state.route)를 비워 새로 짬
   (2026-12-10 사용자 제보 "카테고리 동선을 바꿨는데 실시간 적용이 안되는거 같은데")
   - 리롤이나 경로 수정 뒤에는 엔진이 그 순서만 다시 계산하고 장소를 새로 고르지 않아서, 관심사를 바꿔도 코스가 그대로였음
   - 머무는 시간 칩(js/12d-hours-chip.js)·크루즈 변경과 같은 방식. 바뀌었으면 true */
let rerollPrefKey;
function rerollPrefCheck(){
  const A=state.a||{},k=JSON.stringify([A.nat,A.comp,!!A.care,(A.interests||[]).slice().sort(),A.weather]);
  const changed=rerollPrefKey!==undefined&&k!==rerollPrefKey;
  rerollPrefKey=k;
  if(changed&&state.route){state.route=null;state.addAt=null;state.editing=false}
  return changed;
}

onResult({id:"reroll-pref",order:40,before:()=>{rerollPrefCheck()}});
onResult({id:"reroll-btn",order:20,after(s,a){
    const old=document.getElementById("backBtn");if(!old)return;
    const T=REROLLT[state.lang]||REROLLT.en;
    const b=document.createElement("button");
    b.className="btn ghost";b.type="button";b.id="rerollBtn";
    b.textContent=T.btn;b.setAttribute("aria-label",T.aria);
    // 미리 바꿔 봐서 한 곳도 못 바꾸면 흐리게 하고 눌러도 아무 반응 없음 (안내 문구 없음, 2026-12-10 사용자 요청)
    if(!rerollHas(lastR)){b.disabled=true;b.style.opacity=".45"}
    b.onclick=()=>{if(rerollRun()){renderResult(s,a);document.getElementById("rerollBtn")?.focus()}};
    old.replaceWith(b); // 순서: 다른 곳 · 처음부터 · 후기
}});
