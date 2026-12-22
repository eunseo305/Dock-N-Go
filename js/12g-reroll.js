/* 리롤(다른 곳) 버튼: 결과 화면 아래 "이전" 버튼 자리에 "🎲 다른 곳" 버튼을 둠
   담당: ② 화면 (2026-12-10 사용자 요청: 이전 버튼을 없애고, 추천 장소를 바꾸는 버튼)
   - 누를 때마다 코스를 새로 짬 (2026-12-21 사용자 요청. 예전: 자리마다 같은 카테고리의 다른 곳으로 하나씩 바꿈 → 바꿀 곳이 없는 자리는 같은 곳이 계속 나왔음)
     1) 그대로 두는 곳(rerollLocked): 손님이 이름을 콕 집어 말한 곳(want·wantBoost 8), 맛집·장소 탭에서 직접 고른 곳(myPick, zone "C"),
        여행 중 지나간 곳(js/12j-reroll-time.js). 소품샵으로 들어온 곳은 잠그지 않음(rerollSouvOnly)
     2) 나머지는 모두 빼고, 고른 관심사마다 최소 1곳씩 넣음 ("선호도 안에 있는 장소는 최소 1개씩")
     3) 그래도 돌아올 시각까지 REROLL_GAP분 넘게 남으면 관심사 밖 장소로 채움 ("남은 시간은 선호도를 선택하지 않은 장소 중에서 몇 곳")
        관심사 밖 곳으로 못 채우면 관심사의 다른 곳으로
     4) 바로 전 코스에 있던 곳은 넣지 않고, 이번 바퀴에 이미 나온 곳(rerollSeen)은 안 나온 곳이 없을 때만 ("다른 곳 버튼을 눌렀을 때 같은 곳을 계속 추천하지 마")
        단 관심사의 곳이 바로 전 코스에 다 들어 있었으면(문화는 네 곳뿐) 그중 한 곳은 다시 넣음 (관심사가 빠지지 않게)
     · 카테고리 = 음식·카페·풍경·문화·액티비티·뷰티 (코스 장소는 js/16-custom.js MY_CAT, 맛집 목록 가게는 카페/음식). 사진은 풍경으로 봄
     · 후보 = 그 카테고리의 영도 장소 전부 (코스 장소 + 맛집 목록 FOOD). 섞어서 고르고, 터미널에 가장 빨리 돌아오는 자리에 끼움
     · 쇼핑 장소 수는 js/09-engine.js shopRoom (쇼핑을 골랐으면 롯데백화점 한 곳 또는 두 곳, 아니면 한 곳). 누를 때마다 다른 쇼핑 장소로
       쇼핑을 골랐으면 롯데백화점이 아닌 한 늘 두 곳을 넣음 (위 1-2)
     · 소품샵이면 바다상점과 미피카페를 번갈아 넣음 (js/16c-custom-mood.js souvSide). 미피카페는 카페이면서 쇼핑
   - 바꾼 뒤에도 지키는 것: 식사·카페는 한 번씩(원래 코스보다 늘리지 않음), 맛집 목록과 같은 가게(30m 안)는 겹쳐 넣지 않음,
     비 오는 날 야외는 새로 넣지 않음·추위·더위엔 야외 수 제한, 쇼핑은 코스 끝, 뷰티를 안 골랐으면 쇼핑 가게(올리브영 등)는 넣지 않음,
     귀선 시간(출항 2시간 전 복귀)·손님이 말한 코스 길이/복귀 시각, 영업시간, 문 열 때까지 FOOD_WAIT_MAX(60분)보다 오래 기다리지 않기
   - 버튼을 그릴 때 미리 한 번 짜 봄(rerollPlan): 새로 넣을 곳이 있으면 켜고, 없으면 흐리게 (2026-12-10 사용자 요청)
   - 바꾼 코스는 직접 고친 경로(state.route)로 저장됨 */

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
// 바꾸면 안 되는 곳
function rerollLocked(p){
  return p.zone==="C"||!!state.myPick?.includes(p.id)||((p.wantBoost||0)>=8||!!state.a.want?.includes(p.id))&&!rerollSouvOnly(p);
}
/* 소품샵 말로 들어온 곳(바다상점·미피카페, js/16c-custom-mood.js souvSide)은 이름을 콕 집은 곳이 아님 → 잠그지 않음.
   "다른 곳"을 누르면 rerollPlan이 두 곳을 번갈아 넣음 (2026-12-21 사용자 요청 "바다상점이나 미피카페 두 군데 중 하나로, 다른 곳 버튼 누르면 두 군데 돌아가면서")
   글에 가게 이름이 있으면 잠금. 바꿀 수 있으면 true */
function rerollSouvOnly(p){
  if(typeof SOUV_PLACES==="undefined")return false;
  const raw=String(state.aiText||"").toLowerCase();
  if(SOUV_PLACES.includes(p.id))return !wantIds(raw).includes(p.id);
  if(SOUV_SHOPS.includes(p.moodKey))return !wantFoodsNow().some(f=>f.n===p.moodKey);
  return false;
}
// 이 곳이 드는 카테고리들: 미피카페는 카페이면서 쇼핑 (js/16c-custom-mood.js SOUV_SHOPS)
function rerollKindsOf(p){
  const k=rerollKind(p);if(!k)return [];
  return typeof SOUV_SHOPS!=="undefined"&&SOUV_SHOPS.includes(p.moodKey)?[k,"beauty"]:[k];
}
/* 반복 (2026-12-14 사용자 제보 "몇번 눌러지다가 잠기는데" → "반복이 되게 해달라")
   - 이번 바퀴에 이미 나온 곳(rerollSeen)은 다시 넣지 않음 → 누를 때마다 안 나온 곳으로
   - 더 바꿀 곳이 없으면 잠그지 않고 처음 추천 코스로 돌아감(state.route=null). 그다음 누르면 다시 처음부터 돎
   - 처음 추천 코스(state.route 없음)일 때마다 기억을 그 코스로 새로 시작 */
let rerollSeen=new Set(),rerollDid=false;
function rerollSync(r){
  if(!state.route){rerollSeen=new Set((r&&r.chosen||[]).map(p=>p.id));rerollDid=false}
}
// 코스에서 한 곳이라도 바꿀 수 있는지 (미리 바꿔 봄). 없으면 버튼을 흐리게
// "다른 곳"으로 바꾼 코스라면 처음 코스로 돌아갈 수 있으므로 켜 둠
function rerollHas(r){
  rerollSync(r);
  return !!rerollPlan(r)||(rerollDid&&!!state.route);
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
  if((kind==="food"||kind==="cafe"||kind==="beauty")&&typeof FOOD!=="undefined"&&typeof courseFoodObj==="function"){
    for(const f of FOOD){
      // 쇼핑(beauty)은 미피카페만 (카페이면서 쇼핑)
      if(!f.ll||(kind==="beauty"?!SOUV_SHOPS.includes(f.n):(myIsCafeFood(f)?"cafe":"food")!==kind)||near(f.ll))continue;
      if(typeof myFoodOk==="function"&&!myFoodOk(f))continue;
      if(typeof isVisited==="function"&&isVisited(f.n))continue;
      if(typeof moodNegOf==="function"&&moodNegOf(f.n))continue;
      if(typeof noIntNow==="function"&&noIntNow().includes(kind==="beauty"?"cafe":kind))continue;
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
// 코스가 끝나고 돌아올 시각까지 이보다(분) 많이 남으면 관심사 밖 장소로 더 채움 (js/09f-short-route.js SR_FILL_GAP과 같은 값)
const REROLL_GAP=60;
// 새 코스를 만들어 봄 (상태는 바꾸지 않음). 새로 넣을 곳이 하나도 없으면 null
function rerollPlan(r){
  if(!r||!r.c||!r.sim||!r.chosen||!r.chosen.length)return null;
  const limit=r.c.dep-RETURN_BEFORE;
  const backBy=typeof backByNow==="function"?backByNow():null;
  let endMax=Math.min(limit,state.a.hours?r.start+state.a.hours:Infinity,backBy&&backBy>r.start?backBy:Infinity);
  endMax=Math.max(endMax,r.sim.end); // 원래 코스가 이미 넘었으면 더 나빠지지만 않게
  const baseLate=!!r.sim.late,old=r.chosen;
  // 그대로 두는 곳. 맨 앞에 이어진 곳(지나간 곳 등)은 그 자리 그대로, 새 곳은 그 뒤에만 넣음
  let route=old.filter(p=>rerollLocked(p));
  if(route.length===old.length)return null;
  let head=0;while(head<old.length&&rerollLocked(old[head]))head++;
  // 바로 전 코스에 있던 곳은 넣지 않음. 이번 바퀴에 이미 나온 곳(rerollSeen)은 안 나온 곳이 없을 때만 (문화처럼 곳이 적은 관심사도 한 곳은 넣게)
  const ban=new Set(old.map(p=>p.id)),seen=id=>rerollSeen.has(id);
  const isSouv=p=>typeof SOUV_PLACES!=="undefined"&&(SOUV_PLACES.includes(p.id)||SOUV_SHOPS.includes(p.moodKey));
  const usedLL=route.map(p=>COORD[p.id]||p.ll).filter(Boolean),added=new Set(),addFood=[];
  const wx=state.a.weather,OUTMAX={rain:1,cold:2,hot:3}[wx]??99,isOut=x=>(ENV[x.id]||"out")==="out";
  const isCafe=x=>(x.tags||[]).includes("cafe");
  const mealMax=Math.max(1,old.filter(p=>p.meal).length),cafeMax=Math.max(1,old.filter(isCafe).length); // 원래 코스보다 늘리지 않음
  const routeMax=Math.min(ROUTE_MAX,(typeof stopMaxNow==="function"&&stopMaxNow())||ROUTE_MAX);
  const ints=[...new Set((state.a.interests||[]).map(k=>k==="photo"?"view":k))];
  const KINDS=["food","cafe","view","culture","activity","beauty"];
  const cands=kinds=>{
    const all=rerollShuffle(kinds.flatMap(k=>rerollCands(k,null,new Set(route.map(p=>p.id)),usedLL)).filter(c=>!ban.has(c.p?c.p.id:c.id)));
    return [...all.filter(c=>!seen(c.p?c.p.id:c.id)),...all.filter(c=>seen(c.p?c.p.id:c.id))];
  };
  // 한 곳을 터미널에 가장 빨리 돌아오는 자리에 끼워 봄. 넣었으면 true
  const put=(c,again)=>{
    let q=c.p||rerollFoodObj(c);
    if(route.some(x=>x.id===q.id)||ban.has(q.id)&&!again)return false;
    if(wx==="rain"&&isOut(q))return false;
    if(isOut(q)&&route.filter(isOut).length>=OUTMAX)return false;
    if(q.meal&&route.filter(x=>x.meal).length>=mealMax)return false;
    if(isCafe(q)&&route.filter(isCafe).length>=cafeMax)return false;
    if(!shopRoom(route,q))return false; // 쇼핑 장소 수 (js/09-engine.js)
    const shopAt=route.findIndex((x,i)=>i>=head&&x.shop),last=shopAt<0?route.length:shopAt; // 쇼핑은 코스 끝에만
    const sw=new Set(added);sw.add(q);
    let best=null;
    for(let i=q.shop?route.length:head;i<=(q.shop?route.length:last);i++){
      let trial=[...route.slice(0,i),q,...route.slice(i)];
      if(typeof orderFix==="function")trial=orderFix(trial);
      if(!rerollFits(trial,r.start,endMax,baseLate,sw))continue;
      const end=simulate(trial,r.start).end;
      if(!best||end<best.end)best={trial,end};
    }
    if(!best)return false;
    route=best.trial;added.add(q);usedLL.push(c.ll);if(c.f)addFood.push(q);if(!seen(q.id))fresh=true;
    return true;
  };
  const gap=()=>endMax-simulate(route,r.start).end;
  let fresh=false; // 이번 바퀴에 안 나온 곳을 하나라도 넣었는지. 못 넣었으면 한 바퀴 다 돎 → rerollRun이 처음 코스로 돌아감
  // 0) 소품샵: 바다상점과 미피카페를 번갈아 (js/16c-custom-mood.js souvSide). 다른 한 곳은 이번 코스에 넣지 않음
  const sv=typeof souvSide==="function"?souvSide():null;
  if(sv){
    const miffy=FOOD.find(f=>SOUV_SHOPS.includes(f.n)),mid=miffy&&foodPid(miffy);
    const had=old.some(p=>SOUV_PLACES.includes(p.id))?"badashop":old.some(p=>SOUV_SHOPS.includes(p.moodKey))?"miffy":null;
    const next=!souvMiffyOk()?"badashop":had==="badashop"?"miffy":had==="miffy"?"badashop":sv;
    ban.add(next==="miffy"?SOUV_PLACES[0]:mid);
    const c=next==="miffy"?{f:miffy,id:mid,ll:miffy.ll}:{p:findPlace(SOUV_PLACES[0]),ll:COORD[SOUV_PLACES[0]]};
    if(c.p||c.f)put(c,true);
  }
  // 1-2) 쇼핑을 골랐으면 쇼핑 장소를 두 곳 (롯데백화점이면 그 한 곳만, js/09-engine.js shopRoom)
  //      (2026-12-21 사용자 요청 "쇼핑하고 싶어요 했을 때 n번 모두 롯데백화점은 하나만, 그 외의 장소들은 두 곳씩")
  //      안 나온 쇼핑 장소로 못 채우면 바로 전 코스의 쇼핑 장소를 다시 씀 (두 곳이 먼저)
  const shop2=()=>{
    if(route.length>=routeMax)return;
    const sh=route.filter(isShopPlace);
    if(sh.length!==1||sh[0].id==="lotte"||cands(["beauty"]).some(c=>put(c)))return;
    rerollShuffle(old.filter(p=>!rerollLocked(p)&&isShopPlace(p)&&!(sv&&isSouv(p)))).some(p=>put({p,ll:COORD[p.id]||p.ll},true));
  };
  // 1) 고른 관심사마다 한 곳 (그대로 두는 곳이 이미 그 관심사면 넘어감. 미피카페는 카페·쇼핑 둘 다)
  // 쇼핑을 먼저: 쇼핑 장소는 다섯 곳뿐이고 미피카페는 카페 자리도 차지해서, 다른 관심사가 먼저 차면 두 곳을 못 채우기 쉬움 (아래 1-2)
  for(const k of rerollShuffle(ints.slice()).sort((a,b)=>(b==="beauty")-(a==="beauty"))){
    if(route.length>=routeMax)break;
    if(route.some(p=>rerollKindsOf(p).includes(k))||cands([k]).some(c=>put(c))){if(k==="beauty")shop2();continue}
    // 그 관심사의 곳이 바로 전 코스에 다 들어 있었으면(문화처럼 곳이 적을 때) 그중 하나를 다시 넣음 → 관심사가 빠지지 않게
    rerollShuffle(old.filter(p=>!rerollLocked(p)&&rerollKindsOf(p).includes(k)&&!(sv&&isSouv(p)))).some(p=>put({p,ll:COORD[p.id]||p.ll},true));
  }
  if(ints.includes("beauty"))shop2(); // 쇼핑 자리를 바로 전 코스의 곳으로 채운 경우
  // 2) 남는 시간: 관심사 밖 장소로, 못 넣으면 관심사의 다른 곳으로
  const others=KINDS.filter(k=>!ints.includes(k));
  while(route.length<routeMax&&gap()>REROLL_GAP){
    let ok=false;
    for(const ks of [others,ints]){if(!ks.length)continue;for(const c of cands(ks))if(put(c)){ok=true;break}if(ok)break}
    if(!ok)break;
  }
  return added.size?{route,addFood,repeat:!fresh}:null;
}
function rerollRun(){
  rerollSync(lastR);
  let x=rerollPlan(lastR);
  // 안 나온 곳을 하나도 못 넣음 = 한 바퀴 다 돎 → 처음 추천 코스로 (여행 중에는 돌아가지 않고 그대로 씀, js/12j-reroll-time.js)
  const trip=typeof rrtPastOf==="function"&&rrtPastOf(lastR).size>0;
  if(x&&x.repeat&&rerollDid&&state.route&&!trip)x=null;
  if(!x){
    if(!rerollDid||!state.route)return false;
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

/* 일정 탭 "추천 코스로 되돌리기"의 기준 (2026-12-22 사용자 요청 "마지막으로 다른 곳 버튼을 누른 걸 기준으로 되돌려줘")
   - "다른 곳"을 누를 때마다 그 코스(와 출발 시각 고정, js/12j-reroll-time.js)를 기억해 둠
   - 되돌리기: 기억한 코스가 있으면 그 코스로, 없으면 예전처럼 처음 추천 코스로. 머무는 시간·이동 수단 고친 것은 둘 다 지움
   - 처음 추천 코스로 돌아가면(한 바퀴 다 돎·내 선택 바뀜·처음부터) 기억을 지움. 새로고침하면 기억은 남지 않음 */
let rerollBase=null;
function rerollKeep(){rerollBase=state.route?{route:state.route.slice(),pin:state.rerollPin||null}:null}
// 지금 코스가 마지막 "다른 곳" 코스 그대로인지 (고친 게 없으면 되돌리기 버튼을 안 보여 줌)
function rerollIsBase(){
  return !!(rerollBase&&state.route&&state.route.join()===rerollBase.route.join()
    &&!Object.keys(state.dwell||{}).length&&!Object.keys(state.legMode||{}).length);
}
// 기억한 코스로 되돌림. 기억이 없으면 false (부르는 쪽이 처음 추천 코스로 되돌림)
function rerollBack(){
  if(!rerollBase)return false;
  state.route=rerollBase.route.slice();state.rerollPin=rerollBase.pin;state.dwell={};state.legMode={};state.addAt=null;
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

// 처음 추천 코스가 되면(내 선택이 바뀐 경우 포함) "다른 곳" 기억도 지움 (rerollBase)
onResult({id:"reroll-pref",order:40,before:()=>{rerollPrefCheck();if(!state.route)rerollBase=null}});
onResult({id:"reroll-btn",order:20,after(s,a){
    const old=document.getElementById("backBtn");if(!old)return;
    const T=REROLLT[state.lang]||REROLLT.en;
    const b=document.createElement("button");
    b.className="btn ghost";b.type="button";b.id="rerollBtn";
    b.textContent=T.btn;b.setAttribute("aria-label",T.aria);
    // 미리 바꿔 봐서 한 곳도 못 바꾸면 흐리게 하고 눌러도 아무 반응 없음 (안내 문구 없음, 2026-12-10 사용자 요청)
    if(!rerollHas(lastR)){b.disabled=true;b.style.opacity=".45"}
    b.onclick=()=>{if(rerollRun()){rerollKeep();renderResult(s,a);document.getElementById("rerollBtn")?.focus()}};
    old.replaceWith(b); // 순서: 다른 곳 · 처음부터 · 후기
}});
