/* 🧭 AI 기항지 팀: "점심 추천", "저녁 메뉴 추천해 줘", "놀거리 추천"처럼 추천을 부탁하면 코스가 아니라 가게·장소 목록을 보여 줌
   담당: ③ AI·동선 (2026-12-17 사용자 제보: "저녁 메뉴를 추천해 달라고 했는데 11시부터 일정 코스를 쭉 나열함")
   - 순서를 말하지 않았으면 먼저 버튼으로 물어봄: 📍 가까운 순 · 🔥 인기순 (먼 순은 2026-12-17 사용자 요청으로 뺌)
     "근처·가까운"이면 바로 가까운 순, "인기·유명"이면 인기순
   - 인기순 (2026-12-17 사용자 결정): 맛집·카페는 구글 리뷰 수가 많은 순(foods 데이터 rv),
     관광지는 오늘 우리 앱 이용자가 코스에 많이 넣은 순(Worker /crowd). 기록이 없으면 손님 관심사 점수(score) 순
   - 후보는 팀과 같은 규칙: 안 먹는 음식·알레르기·날씨·계단·휴무일을 뺀 곳 (teamCands, teamBlock).
     도착할 때 문을 닫았거나, 들렀다 터미널로 돌아오면 승선 기한(teamLimit)을 넘는 곳은 뺌. 일정에 이미 있는 곳도 뺌
   - 카드는 "가까운 밥집 5곳"(js/18g-team-near.js)과 같은 모양. "일정에 넣기"를 누르면 정보 + "추가할까요?"
   - AI(/ask)에게 넘기지 않음 → AI가 일정표를 보고 코스를 늘어놓지 않음
   - 원래 대화 처리(teamAnswer, js/18-team.js)는 그대로 두고, 추천을 부탁하는 말만 먼저 가로챔
   붙이는 법: index.html 에서 14-start.js 바로 위 */
const REC_MAX=5;
// 추천을 부탁하는 말
const REC_Q=/추천|어디 ?(?:가|갈|먹)|뭐 ?먹|뭘 ?먹|먹을 ?(?:만한|곳|데)|갈 ?만한|가 ?볼 ?만한|볼 ?만한|놀 ?만한|\brecommend|\bsuggest|where (?:should|can|to)\b|what (?:should|to) (?:eat|do|see)|おすすめ|オススメ|お勧め|お薦め|推荐|推薦|去哪|吃什么|吃什麼/i;
// 끼니·메뉴를 말하면 먹을 곳 ("저녁 6시 출항"처럼 시각만 말할 때는 REC_Q가 없어서 가로채지 않음)
const REC_MEAL=/점심|저녁|아침|브런치|메뉴|끼니|\blunch|\bdinner|\bbreakfast|\bbrunch|\bmeal|\bmenu|ランチ|ディナー|朝ごはん|昼ごはん|夜ごはん|晩ごはん|メニュー|午饭|午餐|晚饭|晚餐|早餐|菜单|菜單/i;
// 가 볼 곳을 말하면 장소 (놀거리·볼거리는 teamPlay·teamSights가 먼저 읽음)
const REC_PLACE=/장소|명소|관광지|볼거리|놀거리|구경거리|즐길 ?거리|갈 ?(?:만한 ?)?(?:곳|데)|가 ?볼 ?(?:만한 ?)?(?:곳|데)|\bplaces?\b|\bspots?\b|\bsights?\b|\battractions?\b|things to (?:do|see)|観光|スポット|名所|見どころ|景点|景點|好玩/i;
// 순서를 말했는지
const REC_NEAR=/근처|가까운|가까이|주변|이 ?근방|\bnear(?:by| me| here)?\b|\bclosest\b|\bnearest\b|around here|close by|近く|近い|周辺|この辺|附近|周边|最近的|旁边/i;
const REC_POP=/인기|유명|핫플|핫한|사람 ?많은|\bpopular|\bfamous|人気|有名|話題|热门|熱門|人气|出名/i;
// 남은 시간을 말한 "1시간 남았는데 갈 만한 곳"은 남은 시간 맞춤 추천(js/18e-team-spare.js)이 맡음
const REC_SPARE_TIME=/남은|남았|남는|\bleft\b|残り|剩/i;
// 점심을 찾으면 저녁에만 여는 가게(REC_LUNCH_END 이후에 문을 여는 곳)는 뺌 (2026-12-17 사용자 요청)
const REC_LUNCH=/점심|런치|\blunch|ランチ|昼ごはん|昼食|お昼|午饭|午餐|中饭|午飯/i,REC_LUNCH_END=15*60;
// 저녁을 찾으면 REC_DINNER_FROM 이후에 들어가는 것으로 보고 영업시간을 따짐 (2026-12-17 사용자 요청: 영업시간도 다 고려)
const REC_DINNER=/저녁|디너|\bdinner|\bsupper|ディナー|夕食|夜ごはん|晩ごはん|晚饭|晚餐|晚飯/i,REC_DINNER_FROM=17*60;
const REC_MIN_STAY=30; // 문 닫기 전에 이만큼(분)은 머물 수 있어야 목록에 넣음

const REC_T={
 ko:{ask:k=>`${k}, 어떤 순서로 추천해 드릴까요?`,o:{near:"📍 가까운 순",pop:"🔥 인기순"},
  kind:{food:"밥집",cafe:"카페",place:"가 볼 곳",play:"놀거리"},
  h:{near:(k,w,n)=>`${w}에서 가까운 ${k} ${n}곳이에요`,pop:(k,w,n)=>`인기 있는 ${k} ${n}곳이에요`},
  few:"배 시간 안에 다녀올 수 있는 곳이 이만큼이에요.",none:k=>`${k} 중에 배 시간 안에 다녀올 수 있는 곳을 찾지 못했어요.`,rev:n=>`리뷰 ${n}`,pick:n=>`오늘 ${n}명이 골랐어요`,
  bk:x=>`브레이크타임이라 ${x}부터`,at:x=>`${x} 도착`,dinner:x=>`저녁 ${x} 이후에 가는 것으로 영업시간을 따졌어요.`},
 en:{ask:k=>`How should I sort the ${k}?`,o:{near:"📍 Closest",pop:"🔥 Most popular"},
  kind:{food:"places to eat",cafe:"cafés",place:"places to visit",play:"things to do"},
  h:{near:(k,w,n)=>`${n} ${k} closest to ${w}`,pop:(k,w,n)=>`${n} most popular ${k}`},
  few:"These are all you can fit in before your ship.",none:k=>`I couldn't find any ${k} you can fit in before your ship.`,rev:n=>`${n} reviews`,pick:n=>`picked by ${n} today`,
  bk:x=>`on a break, from ${x}`,at:x=>`arrive ${x}`,dinner:x=>`Opening hours are checked for going after ${x}.`},
 ja:{ask:k=>`どの順番で${k}をおすすめしましょうか？`,o:{near:"📍 近い順",pop:"🔥 人気順"},
  kind:{food:"ごはん屋さん",cafe:"カフェ",place:"行きたい場所",play:"遊べる所"},
  h:{near:(k,w,n)=>`${w}から近い${k}${n}件です`,pop:(k,w,n)=>`人気の${k}${n}件です`},
  few:"船の時間に間に合うのはここまでです。",none:k=>`船の時間に間に合う${k}が見つかりませんでした。`,rev:n=>`口コミ${n}件`,pick:n=>`今日${n}人が選びました`,
  bk:x=>`休憩中・${x}から`,at:x=>`${x}着`,dinner:x=>`夕方${x}以降に行く前提で営業時間を確認しました。`},
 zh:{ask:k=>`要按什么顺序推荐${k}？`,o:{near:"📍 由近到远",pop:"🔥 按人气"},
  kind:{food:"餐厅",cafe:"咖啡店",place:"景点",play:"好玩的地方"},
  h:{near:(k,w,n)=>`离${w}最近的${n}个${k}`,pop:(k,w,n)=>`最受欢迎的${n}个${k}`},
  few:"赶得上开船的只有这些。",none:k=>`没有找到赶得上开船的${k}。`,rev:n=>`${n}条评价`,pick:n=>`今天有${n}人选择`,
  bk:x=>`休息时间，${x}起`,at:x=>`${x}到达`,dinner:x=>`按${x}以后前往确认了营业时间。`}
};
const recT=()=>REC_T[state.lang]||REC_T.en;

// 추천을 부탁하는 말이면 {kind, order(말했으면)}, 아니면 null
function recOf(req){
  const raw=String(req.raw||"");
  if(!raw||!REC_Q.test(raw)&&!REC_POP.test(raw))return null;
  // 다른 일을 함께 부탁했으면 팀이 원래대로 (빼기·넣기·출항 시각·SOS·영업시간·귀항 시간·알레르기·콕 집은 체험)
  if(req.sos||req.hoursQ||req.ask||req.dep||req.add?.length||req.remove?.length||req.allergyRaw||req.play?.ids?.length)return null;
  if(req.spare&&REC_SPARE_TIME.test(raw))return null;
  const kind=req.need==="food"||REC_MEAL.test(raw)?"food":req.need==="cafe"?"cafe":req.play?"play":req.sights?.length||REC_PLACE.test(raw)?"place":null;
  if(!kind)return null;
  const order=REC_NEAR.test(raw)?"near":REC_POP.test(raw)?"pop":null;
  if(!order&&!REC_Q.test(raw))return null;
  return {kind,order};
}

// 장소 후보 (놀거리·볼거리·가 볼 곳). 팀이 체험·볼거리를 찾을 때와 같은 규칙 (js/18-team.js teamBuild)
function recPlaces(kind,req,opt,used){
  const {indoor,high}=req.play||{};
  const ok=p=>kind==="play"?(p.tags||[]).includes(indoor?"culture":"activity")&&(!indoor||!!p.indoor)
      &&!(p.id==="zipline"&&(high||careOn()||(typeof moodFlag==="function"&&moodFlag("height"))))
    :req.sights?.length?req.sights.some(x=>teamSightIs(p,x.k))
    :!p.meal&&!p.food&&!(p.tags||[]).includes("cafe");
  return PLACES.filter(p=>!p.out&&!p.alt&&COORD[p.id]&&!used.has(p.id)&&!(typeof isVisited==="function"&&isVisited(p.id))
    &&!(opt.mob&&typeof NO_WHEEL!=="undefined"&&NO_WHEEL.includes(p.id))&&!teamClosed(p)&&!teamBlock(p,opt)&&!(careOn()&&careNo(p))&&ok(p));
}

// 오늘 앱 이용자가 코스에 넣은 수 {장소 id 또는 맛집 이름: 사람 수}. 못 받으면 {}
const recCrowd={};
async function recCrowdLoad(d){
  if(d in recCrowd)return recCrowd[d];
  recCrowd[d]={};
  if(typeof STATS_URL!=="string"||!STATS_URL)return recCrowd[d];
  const ctl=new AbortController(),tmr=setTimeout(()=>ctl.abort(),4000);
  try{
    const r=await fetch(STATS_URL.replace(/\/log$/,"/crowd")+"?d="+encodeURIComponent(d),{signal:ctl.signal});
    const j=r.ok?await r.json():null;
    if(j&&j.n&&typeof j.n==="object")recCrowd[d]=j.n;
  }catch(e){}finally{clearTimeout(tmr)}
  return recCrowd[d];
}

// 목록 찾기 → {list:[{p, min, mode, m, at, opens, rv, pick}], where}
function recFind(tm,req,kind,order,crowd){
  const T=teamT(),r=lastR,ll=tm.hereLL||null;
  const from=ll?"ME":tm.here;
  const here=tm.here!=="T"&&r.chosen.find(p=>p.id===tm.here);
  const where=ll?nearT().me:here?teamName(here):(typeof TERM_NAME!=="undefined"&&TERM_NAME[state.lang])||T.term;
  const opt={wx:tm.wx,tired:tm.tired,mob:tm.mob,remove:req.remove||[],noCafe:!!tm.noCafe,dropCafe:false,allergy:teamAvoid(tm,req),noKinds:req.noKinds||[],neg:req.neg||[]};
  if(ll)COORD.ME=ll;
  try{
    const used=new Set(r.chosen.map(p=>p.id)),base=nearNow(tm),limit=teamLimit(),all=[];
    const raw=String(req.raw||""),moods=kind==="food"&&req.moods?.length?req.moods:null;
    const lunch=kind==="food"&&REC_LUNCH.test(raw),dinner=kind==="food"&&!lunch&&REC_DINNER.test(raw);
    const from0=dinner?Math.max(base,REC_DINNER_FROM):base; // 저녁을 찾으면 저녁 시각에 들어가는 것으로 계산
    const cands=kind==="food"||kind==="cafe"?teamCands(kind,req,opt,from,used):recPlaces(kind,req,opt,used);
    for(const p of cands){
      if(lunch&&p.open!=null&&p.open>=REC_LUNCH_END)continue; // 저녁에만 여는 가게
      if(all.some(x=>distM(COORD[x.p.id],COORD[p.id])<40))continue; // 같은 가게가 두 목록에
      // 영업시간: 도착 → 문 열 때까지 → 브레이크타임이면 끝날 때까지 기다림 (js/11c-food-break.js)
      const lg=leg(from,p.id),arrive=from0+lg.min,dw=p.dwell||40,at0=Math.max(arrive,p.open||0);
      const at=p.food&&typeof foodBreakWait==="function"?foodBreakWait(p,at0,dw):at0;
      if(at-arrive>TEAM_WAIT_MAX)continue; // 가서 오래 기다려야 하는 곳은 뺌 (팀이 새 곳을 넣을 때와 같은 기준)
      if((p.close&&at+REC_MIN_STAY>p.close)||at+dw+leg(p.id,"T").min>limit)continue; // 곧 닫거나, 들렀다 오면 승선 기한을 넘음
      const f=p.food?foodById(p.id):null;
      all.push({p,min:lg.min,mode:lg.mode,m:distM(COORD[from],COORD[p.id]),at,arrive,bk:at>at0,dinner:dinner&&from0>base,
        rv:f?+f.rv||0:0,pick:+(crowd||{})[f?f.n:p.id]||0,ms:moods?moodHit(p.key||p.id,moods).score:0});
    }
    // 음식을 말했으면(회·국밥 등) 그 음식이 잘 맞는 곳이 먼저, 그다음 고른 순서
    const by={near:(a,b)=>a.m-b.m,
      pop:(a,b)=>b.rv-a.rv||b.pick-a.pick||(kind==="food"||kind==="cafe"?0:score(b.p)-score(a.p))||a.m-b.m}[order];
    all.sort((a,b)=>b.ms-a.ms||by(a,b));
    return {list:all.slice(0,REC_MAX),where};
  }finally{if(ll)delete COORD.ME}
}

// 목록 카드를 대화에 남김
function recLog(tm,req,kind,order,crowd){
  const R=recT(),N=nearT(),L=state.lang,k=R.kind[kind];
  const {list,where}=recFind(tm,req,kind,order,crowd);
  // 영업시간 + 브레이크타임 (js/11c-food-break.js placeHoursLine)
  const hrOf=p=>typeof placeHoursLine==="function"?placeHoursLine(p,L):p.open!=null&&p.close!=null?`${N.hr} ${hmD(p.open)}~${hmD(p.close)}`:"";
  // 들어갈 수 있는 때: 브레이크가 끝나면 · 문을 열면 · 저녁 시각에 도착 · 지금 영업 중
  const when=x=>x.bk?R.bk(hmD(x.at)):x.at>x.arrive?N.opens(hmD(x.at)):x.dinner?R.at(hmD(x.at)):N.open;
  const txt=list.length?R.h[order](k,where,list.length)+(list[0].dinner?" "+R.dinner(hmD(REC_DINNER_FROM)):"")+(list.length<3?" "+R.few:""):R.none(k);
  tm.log.push({steps:[{who:"lead",txt}],
    spare:list.map(x=>({id:x.p.id,name:teamName(x.p),
      row:[`${t().modes[x.mode]} ${x.min}${t().min} (${nearDist(x.m)})`,when(x),
        order==="pop"&&x.rv?R.rev(x.rv.toLocaleString()):"",order==="pop"&&x.pick?R.pick(x.pick):"",hrOf(x.p)].filter(Boolean).join(" · "),
      d:(x.p.d&&(x.p.d[L]||x.p.d.en))||""}))});
}

// 목록 보여 주기. 관광지 인기순만 오늘 이용 기록을 받아 오느라 기다림
async function recShow(tm,req,kind,order){
  let crowd=null;
  if(order==="pop"&&kind!=="food"&&kind!=="cafe"){tm.busy=true;teamDraw();crowd=await recCrowdLoad(state.cdate||"");tm.busy=false}
  if(state.team!==tm)return; // 기다리는 동안 처음으로 돌아갔거나 배를 바꿈
  recLog(tm,req,kind,order,crowd);
  teamDraw();
}
// 순서 버튼을 눌렀을 때
async function recPickOrder(order){
  const tm=teamState(),a=tm.recAsk;
  if(!a||tm.busy||!lastR||!REC_T.ko.o[order])return;
  tm.recAsk=null;
  tm.log.push({me:recT().o[order]});
  await recShow(tm,a.req,a.kind,order);
}

// teamAnswer 앞에서 추천 부탁만 가로챔
{
  const recBaseAnswer=teamAnswer;
  teamAnswer=function(tm,req,byAI){
    const rc=recOf(req);
    if(!rc)return recBaseAnswer(tm,req,byAI);
    // 날씨·몸 상태는 팀과 똑같이 기억 (다음 말에도 반영)
    if(req.wx)tm.wx=req.wx==="sun"?null:req.wx;
    if(req.tired)tm.tired=true;else if(req.notTired)tm.tired=false;
    if(req.mob)tm.mob=true;
    if(req.noCafe)tm.noCafe=true;else if(req.sayCafe)tm.noCafe=false;
    tm.prop=null;
    if(rc.kind==="food"&&!req.need)req={...req,need:"food"};
    // 가까운 밥집·카페도 여기서 맡음: 영업시간·브레이크타임·기다리는 시간까지 따짐 (js/18g-team-near.js는 추천 부탁이 아닌 "근처 카페 찾아줘"만)
    if(rc.order){tm.recAsk=null;recShow(tm,req,rc.kind,rc.order).catch(err=>console.error("[rec]",err));return}
    // 순서를 안 말했으면 버튼으로 물어봄
    const ask={kind:rc.kind,req};
    tm.recAsk=ask;
    tm.log.push({steps:[{who:"lead",txt:recT().ask(recT().kind[rc.kind])}],rec:ask});
  };
}

// 물어본 말 아래에 순서 버튼 (마지막으로 물어본 것에만)
{
  const recBaseCards=typeof spareCardsHTML==="function"?spareCardsHTML:()=>"";
  spareCardsHTML=function(m){
    const tm=teamState(),R=recT();
    const btn=m.rec&&m.rec===tm.recAsk?`<div class="team-rec">${["near","pop"].map(o=>`<button type="button" data-rec="${o}"${tm.busy?" disabled":""}>${esc(R.o[o])}</button>`).join("")}</div>`:"";
    return recBaseCards(m)+btn;
  };
  document.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest("[data-rec]");
    if(b&&b.closest(".teambox"))recPickOrder(b.dataset.rec).catch(err=>console.error("[rec]",err));
  });
  const s=document.createElement("style");
  s.textContent=`.team-rec{display:flex;flex-wrap:wrap;gap:8px}
.team-rec button{flex:1 1 30%;min-height:44px;padding:0 10px;border:1px solid var(--sea);border-radius:22px;background:#eef5fe;color:var(--sea);font:700 14px var(--body);cursor:pointer}
.team-rec button:disabled{opacity:.5;cursor:default}`;
  document.head.appendChild(s);
}
