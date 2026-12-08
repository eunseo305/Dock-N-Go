/* "AI 기항지 팀": 결과 화면에서 말하면("비 오고 다리 아파요") 역할을 나눈 에이전트들이 남은 일정을 다시 짜서 제안함
   담당: ③ AI·동선 (2026-12-08 사용자 요청: 한 번 묻고 끝나는 AI → 여러 에이전트)
   - 🧭 총괄       손님 말을 읽음. worker/src/index.js 의 /chat (AI) + 단어 찾기. AI가 안 되면 단어 찾기만
   - 🌦 현장 상황   남은 장소 중 날씨·계단·손님 요청에 걸리는 곳을 뺌 (WX_BLOCK·ENV·stairs)
   - 🍜 맛집·쉼터   지금 있는 곳에서 가까운 카페·맛집·실내를 찾음 (PLACES·FOOD)
   - ⏰ 귀항 지킴이 simulate(js/09-engine.js)로 계산해서 출항 2시간 전 복귀·영업시간을 못 지키면 퇴짜
   AI는 말을 읽기만 하고, 장소·시간은 전부 엔진이 정함. 손님이 "바꿀게요"를 눌러야 일정(state.route)이 바뀜
   이미 다녀온 곳("지금 어디" 앞쪽)은 건드리지 않음

   이 파일은 계산만 함. 문구와 대화 화면은 js/18b-team-chat.js
   붙이는 법: index.html 에서 14-start.js 바로 위에 18-team.js, 18b-team-chat.js 순서로 */

// 내 컴퓨터에서는 worker 폴더의 `npx wrangler dev --port 8788` 을, 배포된 사이트에서는 AI 중계 서버를 부름
const TEAM_URL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://127.0.0.1:8788/chat":AI_PROXY+"chat";
const TEAM_WAIT_MAX=30; // 새로 넣는 곳이 문 열 때까지 기다려도 되는 시간(분)
const TEAM_EARLY=60;    // "일찍 돌아가고 싶어요" → 이만큼(분) 이상 당김

const teamName=p=>String(p.name[state.lang]||p.name.en||p.name.ko||"").split(/[(（]/)[0].trim();
// 대화 상태. 배나 날짜가 바뀌면 새로 시작. wx·tired 는 다음 말에도 기억함
function teamState(){
  const key=state.ship+"|"+state.cdate;
  if(!state.team||state.team.key!==key)state.team={key,log:[],here:"T",wx:null,tired:false,prop:null,undo:null,busy:false};
  return state.team;
}

/* ---------- 🧭 총괄: 손님 말 읽기 ---------- */
const TEAM_RE={
  dry:/비(가|는|도)? ?(그쳤|그친|그침|멈|안 ?와|안 ?오)|날씨(가|는)? ?(좋|괜찮|갰|풀)|stopped raining|no rain|not raining|雨(が|は)?(やん|止)|晴れ(て|た)|雨停|不下雨|没下雨|放晴/i,
  rain:/(^|[\s,.!?])비(가|는|도)? ?(와|오|옴|온|왔|내리|맞|쏟|많이)|소나기|폭우|우산|\brain|\bumbrella|雨/i,
  cold:/춥|추워|추운|추웠|바람(이|도)? ?(불|세|많|너무|심)|\bcold\b(?! (noodle|drink|brew|beer))|\bfreezing|\bwindy|寒い|寒く|風が強|很冷|太冷|好冷|冷死|风很?大/i,
  hot:/더워|덥|더운 ?날|무더|폭염|(it'?s|so|too|very) hot\b|heat ?wave|暑い|暑く|很热|太热|好热|热死/i,
  notTired:/안 ?(힘들|피곤|아프|아파|지쳤)|not tired|疲れてない|疲れていない|不累/i,
  tired:/(다리|발|무릎|허리|발목)(이|가|도|은|는)? ?(너무|좀|많이|진짜)? ?(아프|아파|아픈|아픔|불편|저려|부었)|물집|힘들|힘드|지쳤|지쳐|지침|피곤|못 ?걷|못 ?걸|그만 ?걷|\btired|exhausted|(legs?|feet|foot|knees?|back)( \w+)? (hurts?|aches?|sore)|blister|can'?t walk|疲れ|(足|脚|膝|腰)(が|も)?(痛|疲)|歩けない|累|(腿|脚|膝盖|腰)(很|好|太|都)?(疼|痛|酸)|走不动/i,
  cafe:/카페|커피|쉬고|쉴 ?(곳|데)|쉬었다|앉을|\bcaf[eé]|coffee|\brest\b|sit down|カフェ|コーヒー|休み|休憩|休め|咖啡|休息|坐一?下/i,
  food:/배(가|도)? ?고[파프픈]|출출|밥|식사|식당|맛집|먹고 ?싶|먹을|hungry|starving|restaurant|\blunch|\bdinner|something to eat|want to eat|お腹|おなか|ご飯|食べたい|食事|饿|吃饭|想吃|餐厅/i,
  hurry:/(일찍|빨리|얼른|지금|바로|그만|이제) ?(배로|배에|터미널로)? ?(돌아가고|돌아갈래|돌아가자|돌아갈게|복귀할|복귀하)|(go|get|head|return) back (early|earlier|now|sooner)|return early|早く(船に)?(戻|帰)|もう(戻|帰)|早(点|些)(儿)?(回|返)|(现在|马上)(回|返)/i,
  ask:/몇 ?시|언제(까지)?|시간.{0,6}(남|괜찮|충분)|늦지 ?않|what time|\bwhen\b|how (long|much time)|in time|何時|いつ|間に合|几点|什么时候|来得及/i,
  add:/넣어|넣고|넣을|추가|가고 ?싶|가 ?보고 ?싶|갈래|가자|들르|들를|들렀다|\badd\b|want to (go|visit|see)|行きたい|追加|入れて|想去|加(入|上)|添加/i,
  sos:/다쳤|다침|응급|쓰러졌|숨(을|이)? ?(못|안) ?쉬|구급차|emergency|ambulance|injured|救急|怪我|けが|ケガ|受伤|急救|救护/i
};
// 맛집 이름·장소 id → 동선 장소 id
function teamKeyId(key){
  if(PLACES.some(p=>p.id===key))return key;
  const f=FOOD.find(x=>x.n===key&&x.ll);return f?foodPid(f):null;
}
// 글에 나온 장소들 (긴 이름부터 찾고 지움). after·before = 이름 앞뒤 말
function teamNames(raw){
  let s=String(raw||"").toLowerCase();const out=[];
  for(const [,key,re] of visitNameList()){
    re.lastIndex=0;const m=re.exec(s);if(!m)continue;
    const id=teamKeyId(key),end=m.index+m[0].length;
    if(id&&!out.some(x=>x.id===id))out.push({id,after:s.slice(end,end+12),before:s.slice(Math.max(0,m.index-12),m.index)});
    re.lastIndex=0;s=s.replace(re,x=>" ".repeat(x.length));
  }
  return out;
}
// 쉬고 싶다는 말 (카페라고 하지 않아도 쉴 곳을 찾음. TEAM_RE.cafe에서 카페·커피 말을 뺀 것)
const TEAM_REST=/쉬고|쉴 ?(곳|데)|쉬었다|앉을|\brest\b|sit down|休み|休憩|休め|休息|坐一?下/i;
function teamRead(raw){
  const noCafe=cafeCount(raw)===0; // "카페는 싫어요" (js/07-ai.js)
  const R=TEAM_RE,moods=moodsOf(raw).filter(k=>k!=="view"&&k!=="cheap");
  const remove=avoidScan(raw).ids.map(teamKeyId).filter(Boolean);
  const all=teamNames(raw),names=all.filter(x=>!remove.includes(x.id));
  // "흰여울마을인데", "태종대에 있어요", "I'm at Taejongdae" → 지금 있는 곳
  const at=names.find(x=>/^(문화)?(마을)?(인데|이에요|예요|이야|입니다|에서|에 ?있|에 ?도착|에 ?왔|にい|です|で、)/.test(x.after)||/(\bat|i'?m in|我在|在) ?$/.test(x.before));
  return {wx:R.dry.test(raw)?"sun":R.rain.test(raw)?"rain":R.cold.test(raw)?"cold":R.hot.test(raw)?"hot":null,
    tired:!R.notTired.test(raw)&&R.tired.test(raw),notTired:R.notTired.test(raw),
    need:moods.some(k=>k!=="dessert")||R.food.test(raw)?"food":moods.includes("dessert")||(noCafe?TEAM_REST:R.cafe).test(raw)?"cafe":null,
    noCafe,sayCafe:!noCafe&&(moods.includes("dessert")||R.cafe.test(raw.replace(new RegExp(TEAM_REST.source,"gi")," "))),
    moods,neg:moodScan(raw).neg||[],allergy:moodScan(raw).allergy,allergyRaw:allergyParts(raw).length?raw:null,hurry:R.hurry.test(raw),ask:R.ask.test(raw),sos:R.sos.test(raw),
    remove,add:R.add.test(raw)?names.map(x=>x.id).filter(id=>id!==at?.id):[],
    here:at?.id||null,names:all.map(x=>x.id)};
}
async function teamAI(raw,stops){
  if(!/\p{L}/u.test(raw))return null;
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{
    const r=await fetch(TEAM_URL,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,
      body:JSON.stringify({text:raw.slice(0,500),lang:state.lang,stops:stops.map(p=>({id:p.id,name:teamName(p)}))})});
    const j=r.ok?await r.json():null;
    return j&&typeof j==="object"&&!j.error?j:null;
  }catch(e){return null}finally{clearTimeout(tm)}
}
/* AI가 읽은 음식 종류(moods)는 손님이 음식을 실제로 말했을 때만 씀
   (2026-12-08: "배고파요"만 보냈는데 AI가 한식이라고 지어냄 → 식당 후보가 줄었음)
   dish = AI가 글에서 그대로 옮겨 온 음식 말. 글에 없거나, 배고프다·먹고 싶다 같은 말뿐이면 음식을 말한 게 아님 */
const TEAM_HUNGRY=/배(가|도|는)?\s*(너무|좀|많이|진짜|정말)?\s*고[가-힣]*|출출[가-힣]*|허기[가-힣]*|밥|식사|식당|맛집|음식|맛있는|먹[가-힣]*|싶[가-힣]*|무언가|뭔가|뭐|점심|저녁|아침|너무|좀|\b(i|i'm|im|am|so|very|really|we|we're|are|hungry|starving|want|to|eat|eating|food|foods|something|some|a|the|meal|restaurant|lunch|dinner|breakfast|place|good|delicious)\b|お腹|おなか|腹|空[いき]*|(が|も)?(すい|すき|減っ|減り|へっ|ぺこ)[ぁ-ん]*|ご飯|ごはん|食べ[ぁ-ん]*|食事|何か|レストラン|我|很|好|太|肚子|饿[了]?|吃饭|想吃|吃|东西|餐厅|饭|点/gi;
function teamDishOk(raw,dish){
  const sq=s=>String(s||"").toLowerCase().replace(/\s+/g,""),d=String(dish||"").trim();
  return !!d&&sq(raw).includes(sq(d))&&/\p{L}/u.test(d.replace(TEAM_HUNGRY," "));
}
// AI 답을 단어 찾기에 더함. 단어로 분명히 읽힌 것이 먼저, AI는 빈 곳만 채움
function teamMerge(loc,ai,raw){
  if(!ai)return loc;
  const o={...loc};
  if(!o.wx&&["rain","cold","hot","sun"].includes(ai.weather))o.wx=ai.weather;
  if(!o.notTired&&ai.tired===true)o.tired=true;
  if(!o.need&&["cafe","food"].includes(ai.need)&&!(o.noCafe&&ai.need==="cafe"))o.need=ai.need;
  if(ai.hurry===true&&!o.ask)o.hurry=true; // "몇 시까지 돌아가야 해요?"를 일찍 가고 싶다는 말로 읽지 않게
  if(ai.ask_time===true)o.ask=true;
  if(o.need==="food"&&Array.isArray(ai.moods)&&teamDishOk(raw,ai.dish))o.moods=[...new Set([...o.moods,...ai.moods.filter(k=>MOOD_KW[k]&&!o.neg.includes(k)&&k!=="view"&&k!=="cheap")])];
  // AI가 빼자고 한 곳은 손님이 그 이름을 말했고, 넣어 달라거나 거기 있다는 뜻이 아닐 때만
  if(Array.isArray(ai.remove))o.remove=[...new Set([...o.remove,...ai.remove.filter(id=>o.names.includes(id)&&!o.add.includes(id)&&id!==o.here)])];
  return o;
}

/* ---------- 지금 있는 곳과 시각 ----------
   엔진은 크루즈 당일이면 "지금 터미널에서 출발"로 계산함(js/09b-now-start.js). 여행 중에는 이미 다녀온 곳까지 지금부터 다시 도는
   것으로 나오므로, 다녀온 곳은 지나간 시간에 두고 지금 있는 곳에서 "지금" 떠나는 것으로 맞춤
   (start = 처음 출발 시각, 지금 있는 곳의 머문 시간 = 지금까지) */
function teamTrip(r,k){
  const trip={start:r.start,dwell:{...(state.route?state.dwell:{})},legMode:{...(state.route?state.legMode:{})},pin:null};
  const now=nowMinOfCruiseDay();
  if(k<0||now==null||now<r.c.arr||now>r.c.dep)return trip; // 터미널이거나 크루즈 날이 아니면 일정표 시각 그대로
  const t5=Math.ceil(now/5)*5,done=r.chosen.slice(0,k+1),id=done[k].id;
  trip.start=r.start-Math.max(0,r.sim.stops[k].at+5-t5);
  delete trip.dwell[id];
  const at=teamEval(done,[],trip,{}).sim.stops[k].at;
  trip.dwell[id]=Math.max(5,t5-at);
  trip.pin={ship:state.ship,cdate:state.cdate,done:done.map(p=>p.id),start:trip.start,now:r.fromNow};
  return trip;
}
// 여행 중에 바꾼 일정은 출발 시각을 고정 (앞부분 장소가 그대로일 때만. 추천으로 되돌리거나 새로 만들면 풀림)
{
  const nowStartBase=nowStart;
  nowStart=function(c,start){
    const p=state.teamPin;
    if(p&&state.route&&p.ship===state.ship&&p.cdate===state.cdate&&p.done.every((id,i)=>state.route[i]===id))return {start:p.start,now:p.now};
    return nowStartBase(c,start);
  };
}

/* ---------- ⏰ 귀항 지킴이: 엔진으로 시간표를 계산해 검사 ---------- */
function teamEval(done,rest,trip,opt){
  const old=[state.route,state.dwell,state.legMode],all=done.concat(rest),lm={...trip.legMode};
  state.route=all.map(p=>p.id);state.dwell={...trip.dwell};state.legMode=lm;
  try{
    let sim=simulate(all,trip.start);
    // 걷기 힘들거나 비가 오면 오래 걷는 구간은 택시로
    const lim=opt.tired?7:opt.wx==="rain"?10:Infinity;let ch=false;
    for(const lg of [...sim.stops.slice(done.length).map(s=>s.lg),sim.backLeg])
      if(lg.mode==="walk"&&lg.walk>lim&&lg.taxi!=null){lm[lg.key]="taxi";ch=true}
    if(ch)sim=simulate(all,trip.start);
    const bad=[],wait={};
    sim.stops.forEach((s,i)=>{
      if(i<done.length)return;
      const b=sim.stops[i-1],p=s.p,lo=foodPlaceLastOrder(p);
      wait[p.id]=s.at-(b?b.at+b.dw:trip.start)-s.lg.min;
      if((p.close&&s.at+s.dw>p.close)||(lo!=null&&s.at>lo))bad.push({p,why:"hours"});
      else if(opt.wx==="hot"&&HOT_NOON.includes(p.id)&&s.at<900&&s.at+s.dw>720)bad.push({p,why:"hot"});
    });
    return {sim,legMode:lm,bad,wait,end:sim.end};
  }finally{[state.route,state.dwell,state.legMode]=old}
}

/* ---------- 🌦 현장 상황: 이 장소가 지금 괜찮은지 (괜찮으면 null, 아니면 이유) ---------- */
function teamEnv(p){return ENV[p.id]||(p.food?"in":p.custom?"":"out")}
const TEAM_CAFE={ko:"카페",en:"cafés",ja:"カフェ",zh:"咖啡店"};
const teamIsCafe=p=>{const f=foodById(p.id);return (p.tags||[]).includes("cafe")||!!f&&myIsCafeFood(f)};
function teamBlock(p,opt){
  if(opt.allergy?.some(k=>allergyHit(foodById(p.id)?.n||p.id,k)))return "user"; // 팀에게 말한 알레르기 → 남은 일정과 새 후보에서 모두 뺌
  if(opt.remove?.includes(p.id)||(opt.dropCafe&&teamIsCafe(p)))return "user"; // "카페는 싫어요" → 남은 일정의 카페도 뺌
  if(WX_BLOCK[opt.wx]?.includes(p.id)||(opt.wx==="rain"&&teamEnv(p)==="out"))return opt.wx;
  if(opt.tired&&p.stairs)return "stairs";
  return null;
}
function teamClosed(p){
  if(p.closed&&p.closed.includes(cruiseDow()))return true;
  const f=p.food?foodById(p.id):null;return !!f&&foodOffOn(f.off);
}

/* ---------- 🍜 맛집·쉼터: 지금 있는 곳(from)에서 가까운 후보. kind = cafe · food · indoor ---------- */
function teamCands(kind,req,opt,from,used){
  const foods=FOOD.filter(f=>myFoodOk(f)&&!isVisited(f.n)&&!moodNegOf(f.n)&&!moodTagsOf(f.n).some(x=>x[0]!=="~"&&req.neg.includes(x.replace(/^\+/,""))));
  const obj=f=>({...myFoodObj(f,state.lang),key:f.n});
  const list=kind==="cafe"?PLACES.filter(p=>p.tags.includes("cafe")).concat(foods.filter(myIsCafeFood).map(obj))
    :kind==="food"?foods.filter(f=>!myIsCafeFood(f)).map(obj)
    :PLACES.filter(p=>p.indoor&&!p.out&&!p.shop&&!p.meal&&!(opt.noCafe&&p.tags.includes("cafe")));
  const moods=kind==="food"?req.moods:[];
  return list.filter(p=>COORD[p.id]&&!used.has(p.id)&&!isVisited(p.id)&&!moodNegOf(p.key||p.id)&&!teamClosed(p)&&!teamBlock(p,opt)&&!(careOn()&&p.stairs))
    .map(p=>({p,m:moods.length?moodHit(p.key||p.id,moods).score:0,d:km(from,p.id)}))
    .filter(x=>!moods.length||x.m>0).sort((a,b)=>b.m-a.m||a.d-b.d).map(x=>x.p);
}

/* ---------- 팀 회의: 읽은 말(req) → 단계별 의견(steps)과 제안(prop, 바꿀 게 없으면 null) ---------- */
function teamBuild(req,hereId){
  const T=teamT(),r=lastR,tm=teamState(),steps=[],say=(who,txt)=>steps.push({who,txt});
  // 카페가 싫다고 했으면(질문 칸이나 팀 대화) 쉴 곳을 카페 말고 다른 실내로. 나중에 카페를 원한다고 하면 다시 권함 (2026-12-08 사용자 요청)
  const am=state.aiMood,noCafe=tm.noCafe??!!(am&&am.text===(state.aiText||"").trim()&&am.cafe===0);
  const opt={wx:tm.wx,tired:tm.tired,remove:req.remove,noCafe,dropCafe:req.noCafe,allergy:tm.allergy||[]};
  const k=r.chosen.findIndex(p=>p.id===hereId),done=r.chosen.slice(0,k+1),left=r.chosen.slice(k+1),from=k<0?"T":hereId;
  const trip=teamTrip(r,k),ev=v=>teamEval(done,v,trip,opt),limit=r.allAboard;
  const fine=e=>e.end<=limit&&!e.bad.length;
  const label=l=>l.map(x=>`${teamName(x.p)} (${T.why[x.why]})`).join(", ");

  // 바로 돌아가도 늦으면 의논할 것 없이 복귀
  const straight=ev([]);
  if(straight.end>limit){
    say("guard",T.over(hmD(straight.end),hmD(limit)));
    return {steps,urgent:true,prop:k>=0&&left.length?teamProp(r,done,[],straight,k):null};
  }
  // 🌦 남은 일정에서 뺄 곳
  const drop=left.map(p=>({p,why:teamBlock(p,opt)})).filter(x=>x.why);
  let rest=left.filter(p=>!drop.some(x=>x.p===p));
  for(const b of ev(rest).bad)if(b.why==="hot"){drop.push(b);rest=rest.filter(p=>p!==b.p)}
  const must=new Set(),cut=[],refused=[]; // must = 방금 요청한 곳(끝까지 남김), cut = 시간 때문에 빼는 곳
  // 가장 빨리 돌아올 수 있는 자리(front면 바로 다음)에 끼워 봄. 안 되면 null
  const insert=(v,p,front)=>{
    let best=null;
    for(let i=0;i<=(front?0:v.length);i++){
      const trial=[...v.slice(0,i),p,...v.slice(i)],e=ev(trial);
      if(fine(e)&&e.wait[p.id]<=TEAM_WAIT_MAX&&(!best||e.end<best.end))best={v:trial,end:e.end};
    }
    return best&&best.v;
  };
  // 후보를 넣어 보고, 안 되면 일정을 가장 적게 빼는 방법을 찾음. 넣은 곳을 돌려줌
  // (2026-12-08: 맨 뒤부터 차례로 빼서, 한 곳만 빼면 되는데 여러 곳이 빠졌음)
  // 빼는 수가 같으면 앞 순위 후보(가까운 곳) → 손님 관심사에 덜 맞는 곳을 빼는 쪽
  const fit=(cands,front)=>{
    const free=rest.filter(q=>!must.has(q.id)),loss=g=>g.reduce((n,q)=>n+Math.max(0,score(q)),0),sets=[];
    for(let b=0;b<1<<Math.min(free.length,10);b++)sets.push(free.filter((_,i)=>b>>i&1));
    sets.sort((a,b)=>a.length-b.length||loss(a)-loss(b));
    for(let n=0;n<=free.length;n++)for(const p of cands)for(const gone of sets){
      if(gone.length!==n)continue;
      const v=insert(rest.filter(q=>!gone.includes(q)),p,front);
      if(v){rest=v;cut.push(...gone.map(q=>({p:q,why:"time"})));must.add(p.id);return p}
    }
    return null;
  };
  // max 시각까지 돌아올 때까지 뺌: 영업시간에 걸리는 곳 먼저, 그다음 맨 뒤부터
  const trim=(max,why)=>{
    while(rest.length){
      const e=ev(rest),b=e.bad[0];
      if(e.end<=max&&!b)return;
      const gone=b?b.p:rest.filter(p=>!must.has(p.id)).pop()||rest[rest.length-1];
      cut.push({p:gone,why:b?b.why:why});rest=rest.filter(p=>p!==gone);
    }
  };
  if(drop.length)say("field",T.drop(label(drop)));

  // 손님이 넣어 달라고 한 곳
  const adds=[];
  for(const id of req.add){
    if(done.some(p=>p.id===id)||rest.some(p=>p.id===id))continue;
    const f=foodById(id),p=PLACES.find(x=>x.id===id)||(f&&myFoodObj(f,state.lang));if(!p)continue;
    const why=teamBlock(p,opt)||(teamClosed(p)?"hours":null);
    if(why)refused.push({p,why});else adds.push(p);
  }
  if(refused.length)say("field",T.no(label(refused)));
  else if(!drop.length&&(tm.wx||tm.tired))say("field",T.keep);
  for(const p of adds)if(!fit([p]))say("guard",T.no(label([{p,why:"time"}])));

  // 🍜 쉴 곳·먹을 곳
  const used=()=>new Set([...r.chosen,...rest].map(p=>p.id));
  const way=p=>{const lg=ev(rest).sim.stops.find(x=>x.p.id===p.id).lg;return T.way(t().modes[lg.mode],lg.min)};
  const need=req.need||(req.tired&&!req.hurry?"cafe":null),kind=need==="cafe"&&noCafe?"indoor":need;
  let nAdd=0;
  if(kind){
    // 남은 일정에 이미 맞는 곳이 있으면 새로 찾지 않고 먼저 가게 함
    const isKind=p=>{
      const f=foodById(p.id);
      if(kind==="cafe")return p.tags.includes("cafe")||!!f&&myIsCafeFood(f);
      if(kind==="indoor")return !!p.indoor&&!p.shop&&!p.meal&&!p.food&&!p.tags.includes("cafe");
      return (p.meal||!!f&&!myIsCafeFood(f))&&(!req.moods.length||moodHit(f?f.n:p.id,req.moods).score>0);
    };
    const have=rest.find(isKind),moved=have&&insert(rest.filter(p=>p!==have),have,true);
    if(moved){rest=moved;must.add(have.id);say("food",T.moved(teamName(have)))}
    else{
      const hit=fit(teamCands(kind,req,opt,from,used()).slice(0,12),true);
      if(hit){nAdd++;say("food",T.found(teamName(hit),way(hit)))}else say("food",T.none);
    }
  }
  // 날씨 때문에 뺀 자리는 실내로 채움 (모두 2곳까지. 걷기 힘들거나 일찍 가고 싶으면 채우지 않음)
  const wet=drop.filter(x=>x.why!=="user").length;
  if(!req.hurry&&!tm.tired)while(nAdd<Math.min(wet,2)){
    let hit=null;
    for(const p of teamCands("indoor",req,opt,from,used())){const v=insert(rest,p);if(v){hit=p;rest=v;break}}
    if(!hit)break;
    nAdd++;say("food",T.found(teamName(hit),way(hit)));
  }
  // ⏰ 마지막 검사
  trim(limit,"time");
  if(req.hurry)trim(Math.max(straight.end,Math.min(limit,r.sim.end-TEAM_EARLY)),"early");
  if(cut.length)say("guard",T.cut(label(cut)));
  if(!done.length&&!rest.length){say("lead",T.empty);return {steps,prop:null}}
  const e=ev(rest);
  say("guard",T.ok(hmD(e.end),hmD(limit),fmtDur(limit-e.end,state.lang).trim()||"0"+t().min));
  const same=rest.map(p=>p.id).join()===left.map(p=>p.id).join()&&JSON.stringify(e.legMode)===JSON.stringify(trip.legMode);
  if(same){say("lead",T.same);return {steps,prop:null}}
  return {steps,prop:teamProp(r,done,rest,e,k)};
}
// 제안 카드에 보일 내용과, 나중에 적용할 때 다시 검사할 값
function teamProp(r,done,rest,e,k){
  const was=r.chosen.slice(k+1),tm=teamState();
  return {base:r.chosen.map(p=>p.id).join(),here:k<0?"T":done[k].id,ids:done.concat(rest).map(p=>p.id),rest,
    opt:{wx:tm.wx,tired:tm.tired},end:e.end,
    rows:e.sim.stops.slice(done.length).map(s=>({at:s.at,name:teamName(s.p),isNew:!was.some(p=>p.id===s.p.id),mode:s.lg.mode})),
    backMode:e.sim.backLeg.mode,gone:was.filter(p=>!rest.some(q=>q.id===p.id)).map(teamName)};
}
// 손님이 "바꿀게요"를 누르면: 지금 시각으로 한 번 더 검사하고 일정에 넣음. 늦어졌거나 일정이 달라졌으면 false
function teamApply(prop){
  const r=lastR,tm=teamState(),k=r.chosen.findIndex(p=>p.id===prop.here);
  if(r.chosen.map(p=>p.id).join()!==prop.base)return false;
  const trip=teamTrip(r,k),e=teamEval(r.chosen.slice(0,k+1),prop.rest,trip,prop.opt);
  if(prop.rest.length&&(e.end>r.allAboard||e.bad.length))return false;
  tm.undo={route:state.route,dwell:state.dwell,legMode:state.legMode,pin:state.teamPin||null,ids:prop.ids.join()};
  for(const p of prop.rest){const f=p.food?foodById(p.id):null;if(f){foodPlace(f);ENV[p.id]=ENV[p.id]||"in"}} // 일정 탭·지도에서 찾을 수 있게 저장
  state.route=prop.ids.slice();state.dwell=trip.dwell;state.legMode=e.legMode;state.teamPin=trip.pin;state.addAt=null;
  return true;
}
function teamUndo(){
  const tm=teamState(),u=tm.undo;if(!u||(state.route||[]).join()!==u.ids)return false;
  state.route=u.route;state.dwell=u.dwell;state.legMode=u.legMode;state.teamPin=u.pin;tm.undo=null;
  return true;
}

// 읽은 말(req)에 답해서 대화(tm.log)에 넣음
function teamAnswer(tm,req,byAI){
  const T=teamT(),lead=txt=>({who:"lead",txt,tag:byAI?T.byAI:T.byWord});
  tm.prop=null;
  if(req.sos){tm.log.push({steps:[{who:"lead",txt:T.sos}],urgent:true});return}
  if(req.here&&lastR.chosen.some(p=>p.id===req.here))tm.here=req.here;
  // 날씨·몸 상태는 다음 말에도 기억함 ("비 와요" 다음에 "배고파요" → 비도 계속 반영)
  if(req.wx)tm.wx=req.wx==="sun"?null:req.wx;
  if(req.tired)tm.tired=true;else if(req.notTired)tm.tired=false;
  if(req.allergy?.length)tm.allergy=[...new Set([...(tm.allergy||[]),...req.allergy])]; // 알레르기도 다음 말까지 기억
  if(req.noCafe)tm.noCafe=true;else if(req.sayCafe)tm.noCafe=false;
  const nm=id=>{const p=findPlace(id),f=foodById(id);return p?teamName(p):f?foodNameL(f,state.lang):""};
  const got=[req.wx&&T.wx[req.wx],req.tired&&T.tired,
    req.need&&T.need[req.need]+(req.moods.length?` (${req.moods.map(k=>moodT()[k]).filter(Boolean).join("·")})`:""),
    req.hurry&&T.hurry,req.allergy?.length&&T.rm(moodT()[req.allergy[0]]),req.noCafe&&T.rm(TEAM_CAFE[state.lang]||TEAM_CAFE.en),...req.remove.map(id=>T.rm(nm(id))),...req.add.map(id=>T.add(nm(id)))].filter(Boolean);
  const al=req.allergyRaw?allergyNote(req.allergyRaw):null,alStep=al?[{who:"food",txt:al.txt,card:al.card}]:[]; // 알레르기 안내 (js/18b-team-chat.js)
  if(!got.length&&al){tm.log.push({steps:alStep});return}
  if(!got.length){
    tm.log.push({steps:[req.ask?{who:"guard",txt:T.time(hmD(lastR.allAboard-lastR.sim.back),hmD(lastR.allAboard))}:lead(T.huh)]});
    return;
  }
  const b=teamBuild(req,tm.here);
  tm.prop=b.prop;
  tm.log.push({steps:[lead(T.read(got)),...b.steps,...alStep],urgent:b.urgent,prop:b.prop});
}
