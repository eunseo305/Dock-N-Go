/* 리롤(다른 곳) 버튼: 결과 화면 아래 "이전" 버튼 자리에 "🎲 다른 곳" 버튼을 둠
   담당: ② 화면 (2026-12-10 사용자 요청: 이전 버튼을 없애고, 같은 종류 안에서 추천 장소를 바꾸는 버튼)
   - 바꾸는 곳
     · 가게: 카페 → 다른 카페, 식사 자리(맛집·시장·해녀촌 등) → 다른 식사 자리. 후보는 코스 장소 + 맛집 목록(FOOD)
     · 관광지 (2026-12-10 사용자 요청 "카테고리 고른거 중에서"): 같은 분류(js/16-custom.js MY_CAT: 풍경·문화·액티비티 등)의
       다른 관광지로. 단 손님이 고른 관심사(state.a.interests)와 맞는 곳(태그가 겹치는 곳)만 후보
       비·추위·더위엔 실내 → 야외로는 바꾸지 않음. 쇼핑(shop)은 코스 끝 순서가 있어 바꾸지 않음
     · 같은 구역(동쪽 E/서쪽 W)에서만 고름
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

// 종류: "cafe" / "meal" / "t_view"·"t_culture"… (관광지, MY_CAT 분류) / null(바꾸지 않음)
function rerollKind(p){
  if(!p)return null;
  if((p.tags||[]).includes("cafe"))return "cafe";
  if(p.meal)return "meal";
  if(p.shop||p.custom)return null;
  const c=typeof MY_CAT!=="undefined"&&MY_CAT[p.id];
  return c?"t_"+c:null;
}
// 바꾸면 안 되는 곳
function rerollLocked(p){
  return p.zone==="C"||(p.wantBoost||0)>=8||!!state.a.want?.includes(p.id)||!!state.myPick?.includes(p.id);
}
// 코스에서 한 곳이라도 바꿀 수 있는지 (미리 바꿔 봄). 없으면 버튼을 흐리게
function rerollHas(r){
  return !!rerollPlan(r);
}
function rerollShuffle(arr){
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
  return arr;
}
// 같은 종류·같은 구역의 후보 (지금 코스에 든 곳은 뺌)
function rerollCands(kind,zone,used){
  const out=[],tour=kind.startsWith("t_"),ints=state.a.interests||[];
  for(const p of PLACES){
    if(used.has(p.id)||p.zone!==zone||rerollKind(p)!==kind||p.shop)continue;
    // 관광지는 손님이 고른 관심사와 맞는 곳만
    if(tour&&!(p.tags||[]).some(t=>ints.includes(t)))continue;
    if(score(p)>0)out.push({p});
  }
  if(!tour&&typeof FOOD!=="undefined"&&typeof courseFoodObj==="function"){
    for(const f of FOOD){
      if(!f.ll||(myIsCafeFood(f)?"cafe":"meal")!==kind)continue;
      if(typeof myFoodOk==="function"&&!myFoodOk(f))continue;
      if(typeof isVisited==="function"&&isVisited(f.n))continue;
      if(typeof moodNegOf==="function"&&moodNegOf(f.n))continue;
      if(typeof noIntNow==="function"&&noIntNow().includes(kind==="cafe"?"cafe":"food"))continue;
      const id=foodPid(f);if(used.has(id))continue;
      out.push({f,id});
    }
  }
  return rerollShuffle(out);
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
  for(let i=0;i<route.length;i++){
    const p=route[i],kind=rerollKind(p);
    if(!kind||rerollLocked(p))continue;
    for(const c of rerollCands(kind,p.zone,used)){
      const q=c.p||rerollFoodObj(c);
      if(q.zone!==p.zone||used.has(q.id))continue;
      // 비·추위·더위엔 실내(지붕 있는 곳)를 야외로 바꾸지 않음
      if((wx==="rain"||wx==="cold"||wx==="hot")&&isOut(q)&&!isOut(p))continue;
      const trial=route.slice();trial[i]=q;
      const sw=new Set(swapped);sw.add(q);
      if(!rerollFits(trial,r.start,endMax,baseLate,sw))continue;
      route=trial;used.add(q.id);swapped.add(q);
      if(c.f)addFood.push(q);
      break;
    }
  }
  return swapped.size?{route,addFood}:null;
}
function rerollRun(){
  const x=rerollPlan(lastR);if(!x)return false;
  const {route,addFood}=x;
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

{
  const rr=renderResult;
  renderResult=function(s,a){
    rerollPrefCheck();
    rr(s,a);
    const old=document.getElementById("backBtn");if(!old)return;
    const T=REROLLT[state.lang]||REROLLT.en;
    const b=document.createElement("button");
    b.className="btn ghost";b.type="button";b.id="rerollBtn";
    b.textContent=T.btn;b.setAttribute("aria-label",T.aria);
    // 미리 바꿔 봐서 한 곳도 못 바꾸면 흐리게 하고 눌러도 아무 반응 없음 (안내 문구 없음, 2026-12-10 사용자 요청)
    if(!rerollHas(lastR)){b.disabled=true;b.style.opacity=".45"}
    b.onclick=()=>{if(rerollRun()){renderResult(s,a);document.getElementById("rerollBtn")?.focus()}};
    old.replaceWith(b); // 순서: 다른 곳 · 처음부터 · 후기
  };
}
