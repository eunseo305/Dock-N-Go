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
/* 영업시간을 묻는 말 (2026-12-09 사용자 요청: "카페 몇 시에 열어요?"에 귀항 시간을 답했음)
   → 귀항 시간 질문(ask)·카페 찾기(need)로 읽지 않고, ✨ AI 가이드가 앱의 영업시간 정보로 답함 (js/18c-team-ask.js)
   배·승선·터미널·돌아가는 말이 같이 있으면 귀항 시간 질문 ("승선 마감 몇 시예요?", "몇 시까지 돌아가야 해요?") */
const TEAM_HOURS_Q=/영업|몇 ?시에? ?(?:문을? ?)?(?:열|닫|오픈)|몇 ?시까지 ?(?:해|하나|하는|하죠|열|영업|오픈)|열어요|여나요|여는 ?(?:시간|날)|열려 ?있|열었|문 ?(?:을 ?)?(?:열|닫)|닫아요|닫나요|닫는 ?시간|브레이크 ?타임|휴무|휴관|휴일|쉬는 ?날|오픈 ?(?:시간|했)|\bopen(?:s|ing| now| today| yet)?\b(?! air)|\bclos(?:es|ing|ed)\b|\bclose (?:at|today|on)\b|(?:does|do|did|will|when|time)\b[^.?!]{0,25}\bclose\b|business hours|営業|開店|閉店|定休|休業|休館|開いて|閉ま|何時に?(?:開|閉)|营业|开门|关门|几点开|几点关|休息日|休馆|开着/i;
const TEAM_RETURN_W=/(?:^|[^가-힣])배(?!고|가 ?고|도 ?고)|승선|터미널|돌아가|돌아와|복귀|귀항|출항|\bship\b|\bboard|\bterminal|\bback\b|\breturn|船|乗船|帰|戻|码头|回去|回来|登船|开船/i;
const TEAM_RE={
  dry:/비(가|는|도)? ?(그쳤|그친|그침|멈|안 ?와|안 ?오)|날씨(가|는)? ?(좋|괜찮|갰|풀)|stopped raining|no rain|not raining|雨(が|は)?(やん|止)|晴れ(て|た)|雨停|不下雨|没下雨|放晴/i,
  rain:/(^|[\s,.!?])비(가|는|도)? ?(와|오|옴|온|왔|내리|맞|쏟|많이)|소나기|폭우|우산|\brain|\bpouring\b|\bumbrella|雨/i,
  cold:/춥|추워|추운|추웠|바람(이|도)? ?(불|세|많|너무|심)|\bcold\b(?! (noodle|drink|brew|beer))|\bfreezing|\bwindy|寒い|寒く|風が強|很冷|太冷|好冷|冷死|风(?:很|太)?大/i,
  hot:/더워|덥|더운 ?날|무더|폭염|(it'?s|so|too|very) hot\b|heat ?wave|暑い|暑く|暑すぎ|很热|太热|好热|热死/i,
  notTired:/안 ?(힘들|피곤|아프|아파|지쳤)|not tired|疲れてない|疲れていない|不累/i,
  tired:/(다리|발바닥|발|무릎|허리|발목)(이|가|도|은|는)? ?(너무|좀|많이|진짜)? ?(아프|아파|아픈|아픔|불편|저려|부었)|물집|힘들|힘드|지쳤|지쳐|지침|피곤|못 ?걷|못 ?걸|그만 ?걷|\btired|exhausted|(legs?|feet|foot|knees?|back)( \w+)? (hurts?|aches?|sore)|blister|can'?t walk|疲れ|(足|脚|膝|腰)(が|も)?(痛|疲)|歩けない|累|(腿|脚|腳|膝盖|膝蓋|腰)(很|好|太|都)?(疼|痛|酸)|走不动|走不動/i,
  cafe:/카페|커피|목말|목마르|목이 ?말|thirsty|(?:のど|喉)が(?:渇|かわ)|口渴|쉬고|쉴 ?(곳|데)|쉬었다|앉을|\bcaf[eé]|coffee|\brest\b|sit down|カフェ|コーヒー|休み|休憩|休め|咖啡|休息|坐一?下/i,
  // 먹을 곳: '써먹을 수 있는 한국어'의 써먹다는 빼고 (2026-12-18 제보. 옛 아이폰이 뒤보기 정규식을 못 읽어 [^써]로 막음)
  food:/배(가|도)? ?고[파프픈]|출출|밥|식사|식당|맛집|(?:^|[^써])먹(?:고 ?싶|을)|hungry|starving|restaurant|\blunch|\bdinner|something to eat|want to eat|お腹|おなか|ご飯|食べたい|食事|饿|吃饭|想吃|餐厅/i,
  hurry:/(일찍|빨리|얼른|지금|바로|그만|이제) ?(배로|배에|터미널로)? ?(돌아가고|돌아갈래|돌아가자|돌아갈게|복귀할|복귀하)|(go|get|head|return) back (early|earlier|now|sooner)|return early|早く(船に)?(戻|帰)|もう(戻|帰)|早(点|些)(儿)?(回|返)|(现在|马上)(回|返)/i,
  ask:/몇 ?시|얼마나 ?남|언제(까지)?|시간.{0,6}(남|괜찮|충분)|늦지 ?않|what time|\bwhen\b|how (long|much time)|in time|何時|いつ|間に合|几点|什么时候|来得及/i,
  add:/넣어|넣고|넣을|추가|가고 ?싶|가 ?보고 ?싶|갈래|가자|가 ?볼래|가 ?볼까|가 ?보자|들러 ?볼|行ってみたい|去看看|들르|들를|들렀다|\badd\b|want to (go|visit|see)|行きたい|追加|入れて|想去|加(入|上)|添加/i,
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
// 빼 달라는 카페의 이름을 지운 글. 이름 속·바로 옆의 "커피·카페"를 카페 전체 이야기로 읽지 않게
// (2026-12-08 사용자 요청: "모모스커피 빼줘"에 카페가 모두 빠졌음)
function teamCafeText(raw,remove){
  let s=String(raw||"").toLowerCase();
  const ids=remove.filter(id=>teamIsCafe(findPlace(id)||{id}));if(!ids.length)return s;
  const w="(?:카페|커피|caf[eé]|coffee|カフェ|コーヒー|咖啡[店馆厅]?)";
  for(const [,key,re] of visitNameList())if(ids.includes(teamKeyId(key))){re.lastIndex=0;s=s.replace(re,"\u0001")}
  return s.replace(new RegExp("(?:"+w+"\\s*)?\u0001(?:\\s*"+w+")?","g")," ");
}
function teamRead(raw){
  raw=spotWord(raw); // "노을 맛집"은 먹을 곳이 아님 (js/07-ai.js)
  // visitedOf: 빼 달라는 곳 + 함께 빼는 곳 (태종대 → 짚라인, js/16c-custom-mood.js AVOID_WITH. 2026-12-14 사용자 요청 "AI 기항지도 똑같이")
  const remove=[...new Set([...visitedOf(raw).map(teamKeyId).filter(Boolean),...teamNoPlay(raw),...(noFishCake(raw)?["samjin"]:[])])],cafeRaw=teamCafeText(raw,remove);
  const noCafe=cafeCount(cafeRaw)===0||teamNoKinds(cafeRaw).includes("cafe"); // "카페는 싫어요" (js/07-ai.js), 「不要咖啡」「不喝咖啡」 (teamNoKinds)
  const R=TEAM_RE,moods=moodsOf(raw).filter(k=>k!=="view"&&k!=="cheap"&&(k!=="dessert"||moodsOf(cafeRaw).includes(k)));
  const all=teamNames(raw),names=all.filter(x=>!remove.includes(x.id));
  // "흰여울마을인데", "태종대에 있어요", "I'm at Taejongdae" → 지금 있는 곳
  const at=names.find(x=>/^(문화)?(마을)?(인데|이에요|예요|이야|입니다|에서|에 ?있|에 ?도착|에 ?왔|にい|です|で、)/.test(x.after)||/(\bat|i'?m in|我在|在) ?$/.test(x.before));
  const add=R.add.test(raw)?names.map(x=>x.id).filter(id=>id!==at?.id):[];
  const play=add.some(id=>findPlace(id)?.tags?.includes("activity"))?null:teamPlay(raw,[...remove,at?.id]); // "짚라인 넣어줘"는 add가 맡음
  const need=moods.some(k=>k!=="dessert")||R.food.test(raw)?"food":moods.includes("dessert")||(noCafe?TEAM_REST:R.cafe).test(cafeRaw)?"cafe":null;
  return {play,sights:teamSights(raw,{need,add,play}),wx:R.dry.test(raw)?"sun":R.rain.test(raw)?"rain":R.cold.test(raw)?"cold":R.hot.test(raw)?"hot":null,
    tired:!R.notTired.test(raw)&&R.tired.test(raw),notTired:R.notTired.test(raw),
    need,
    noCafe,sayCafe:!noCafe&&(moods.includes("dessert")||R.cafe.test(cafeRaw.replace(new RegExp(TEAM_REST.source,"gi")," "))),
    moods,neg:moodScan(raw).neg||[],allergy:moodScan(raw).allergy,avoid:moodScan(raw).avoid,cant:moodScan(raw).cant,allergyRaw:allergyParts(raw).length?raw:null,hurry:R.hurry.test(raw),ask:R.ask.test(raw),sos:R.sos.test(raw),
    remove,add,
    here:at?.id||null,names:all.map(x=>x.id),dep:teamDepart(raw),
    mob:TEAM_MOB.test(raw)||STAIR_HARD.some(re=>re.test(String(raw).toLowerCase())),noKinds:teamNoKinds(raw).filter(k=>k!=="cafe")}; // 카페는 noCafe가 맡음
}
// 영업시간 질문이면 귀항 시간·장소 찾기·넣기로 읽지 않음 (위 TEAM_HOURS_Q). 날씨·몸 상태·빼기 등 다른 말은 그대로
const teamReadWords=teamRead;
teamRead=function(raw){
  const o=teamReadWords(raw);
  o.hoursQ=TEAM_HOURS_Q.test(raw)&&!TEAM_RETURN_W.test(raw);
  if(o.hoursQ){o.ask=false;o.need=null;o.sayCafe=false;o.sights=[];o.play=null;o.add=[]}
  // 남는 시간에 할 것을 묻는 말 ("1시간 남았는데 뭐 하지?") → 귀항 시간 질문이 아니라 남은 시간 맞춤 추천 (js/18e-team-spare.js)
  o.raw=raw;o.spare=!o.hoursQ&&typeof TEAM_SPARE_Q!=="undefined"&&TEAM_SPARE_Q.test(raw);
  if(o.spare)o.ask=false;
  // "근처 카페 찾아줘" → 가까운 순 5곳 (js/18g-team-near.js). 카페·먹을 곳을 찾는 말일 때만
  o.near=!!o.need&&!o.hoursQ&&typeof TEAM_NEAR_Q!=="undefined"&&TEAM_NEAR_Q.test(raw);
  if(o.near)o.spare=false;
  return o;
};
/* ---------- 체험·액티비티 (2026-12-08 제보: "액티비티", "체험존"을 모르는 말이라고 함) ----------
   play = {ids: 콕 집은 체험(짚라인·다누비열차·낚시), indoor: 실내 체험을 원함, kid: 아이·가족과 함께, high: 높은 곳이 무서움}, 체험을 찾는 말이 아니면 null
   싫다·말고·이미 했다는 말과 장소 이름 속 "체험"(동삼어촌체험마을)은 세지 않음 */
const TEAM_PLAY=/[액엑]티비티|체험|놀 ?거리|즐길 ?거리|놀 ?(?:만한|곳|데)|재[미밌]있?는 ?(?:거|것|곳|데)|\bactivit(?:y|ies)\b|(?:something|anything) fun|fun (?:things?|stuff)|things to do|アクティビティ|体験|遊べる|遊ぶ(?:所|ところ|場所)|体验|體驗|(?:活动|活動)(?!不|困)|好玩的/g;
const TEAM_PLAY_ID={zipline:/[짚집]라인|zip ?-?line|ジップライン|滑索/g,taejongdae:/다누비|열차|danubi|ダヌビ|小火车/g,dongsam:/낚시|어촌 ?체험|\bfishing\b|釣り|漁村体験|钓鱼|渔村体验/g};
const TEAM_PLAY_WANT=/고 ?싶|탈래|할래|타자|하자|타러|하러|[탈할] ?수|추천|있[어나을]|\bwant|\blike to|\btry\b|\bcan (?:i|we)\b|\bride\b|たい|想|可以/;
const TEAM_PLAY_NO=/^[^.,!?\n。！？、，]{0,8}?(?:싫|말고|빼|별로|필요 ?없|관심 ?없|취소|무서|안 ?[할하해갈타탈]|못 ?[하해타]|했|[해타] ?[봤보았]|탔|끝났|몇 ?시|ました|何時|嫌|以外|过了|過了|几点)/;
function teamPlay(raw,skip){
  let s=stripNegInterest(String(raw||"").toLowerCase());
  const ok=re=>[...s.matchAll(re)].some(m=>!TEAM_PLAY_NO.test(s.slice(m.index+m[0].length))&&!/(?:不想|不要|不玩|别|別)[去玩做]?$/.test(s.slice(0,m.index)));
  const ids=TEAM_PLAY_WANT.test(s)?Object.keys(TEAM_PLAY_ID).filter(id=>!skip.includes(id)&&ok(TEAM_PLAY_ID[id])):[];
  for(const [,key,re] of visitNameList())if(teamKeyId(key)){re.lastIndex=0;s=s.replace(re,x=>" ".repeat(x.length))}
  return ids.length||ok(TEAM_PLAY)?{ids,indoor:!ids.length&&INDOOR_RE.test(s),kid:compWho(raw)==="family",high:HEIGHT_RE.test(s)}:null;
}
/* ---------- 쇼핑·박물관·사진·바다 풍경 (2026-12-08 사용자 요청: "쇼핑하고 싶어요" 등을 모르는 말이라고 함) ----------
   sights = [{k: 종류, ids: 콕 집은 곳(앞이 먼저, 없으면 종류 전체에서 가까운 곳)}]
   "바다가 예뻐요"처럼 감상일 수 있어서, 찾거나 하고 싶다는 말이 같이 있거나 그 낱말만 보냈을 때만 */
const TEAM_SIGHT={
  beauty:/쇼핑|화장품|뷰티|기념품|선물|소품|백화점|\bshop(?:ping|s)?\b|\bcosmetics?\b|\bsouvenirs?\b|\bgifts?\b|department store|ショッピング|買い物|コスメ|お土産|おみやげ|百貨店|购物|購物|美妆|化妆品|纪念品|紀念品|百货/g,
  culture:/박물관|미술관|전시|예술|벽화|\bmuseums?\b|\bgaller(?:y|ies)\b|\bexhibitions?\b|\bart\b|博物館|美術館|展示|アート|博物馆|美术馆|展览|艺术/g,
  photo:/사진|포토 ?(?:존|스팟)|인스타|\bphotos?\b|\bpictures?\b|\binstagram|写真|フォト|映え|拍照|打卡/g,
  view:/바다|풍경|경치|전망|\bsea\b|\bocean\b|\bviews?\b|\bscenery\b|海(?![鲜鮮産产女苔云雲])|景色|眺め|风景|風景/g
};
const TEAM_SIGHT_ID=[["beauty",/백화점|department store|百貨店|百货/,["lotte"]],["beauty",/기념품|소품|souvenir|お土産|おみやげ|纪念品|紀念品/,["badashop","daiso"]],
  ["culture",/박물관|museum|博物館|博物馆/,["museum","arte"]],["culture",/미술관|galler|美術館|美术馆/,["arte"]]];
const TEAM_SIGHT_WANT=/고 ?싶|[할갈볼살찍] ?(?:래|곳|데|만한|수)|하자|가자|보자|러 ?가|추천|있[어나을]|좋은 ?(?:곳|데)|어디|말고|대신|넣어|\bwant|\blike to|\bany\b|\bwhere\b|\bgood\b|\bbest\b|nearby|recommend|instead|\bcan (?:i|we)\b|たい|ありま|ある|どこ|おすすめ|想|有没有|哪里|哪儿|推荐/;
const TEAM_SIGHT_NO=/^(?:인데|이에요|예요|이야|입니다|에서|에 ?있|에 ?왔|에 ?도착|です|にい)|^[^.,!?\n。！？、，]{0,8}?(?:찍었|샀|봤|買った|撮った|見た(?!い)|买了|拍了|看了)/;
// 장소가 그 종류인지 (풍경·사진은 카페나 풍경이 덤인 박물관·짚라인 말고 경치가 주된 곳)
const teamSightIs=(p,k)=>{const g=p.tags||[];return k==="photo"?g.includes(k)&&!g.includes("cafe"):k==="view"?g.includes(k)&&["view","photo"].includes(g[0]):g.includes(k)&&!g.includes("food")};
function teamSights(raw,o){
  let s=stripNegInterest(String(raw||"").toLowerCase());
  for(const [,key,re] of visitNameList())if(teamKeyId(key)){re.lastIndex=0;s=s.replace(re,x=>" ".repeat(x.length))}
  const want=TEAM_SIGHT_WANT.test(s);
  return Object.keys(TEAM_SIGHT).filter(k=>!((k==="view"||k==="photo")&&o.need) // "바다 보이는 카페"는 카페를 찾는 말
      &&!(k==="culture"&&o.play?.indoor)&&!o.add.some(id=>(findPlace(id)?.tags||[]).includes(k))) // 이름을 말한 곳은 add가 맡음
    .filter(k=>[...s.matchAll(TEAM_SIGHT[k])].some(m=>{
      const after=s.slice(m.index+m[0].length);
      return (want||s.trim().length<=m[0].length+2)&&!TEAM_PLAY_NO.test(after)&&!TEAM_SIGHT_NO.test(after)&&!INT_NEG_BEFORE.test(s.slice(Math.max(0,m.index-20),m.index));
    })).map(k=>({k,ids:TEAM_SIGHT_ID.find(x=>x[0]===k&&x[1].test(s))?.[2]||[]}));
}
/* ---------- 휠체어·계단 (2026-12-08 제보: 「我妈坐轮椅，不能爬楼梯」를 못 읽음) ----------
   휠체어 말이나 계단이 힘들다는 말(js/07-ai.js STAIR_HARD + 번체) → 계단 많은 곳(p.stairs)을 빼고, 걷는 구간은 되도록 택시로
   (걷기 힘들다·다리 아프다(tired)와 달리 쉴 곳을 새로 찾지는 않음) */
const TEAM_MOB=/轮椅|輪椅|휠체어|wheel ?chair|車椅子|(?:不能|不想|爬不了|爬不動|怕)[^。，！？.,!?\n]{0,4}?(?:樓梯|台階)|(?:樓梯|台階)[^。，！？.,!?\n]{0,6}?(?:累|困難|吃力|不方便|不了|不動)/i;
/* ---------- 거절한 종류 (2026-12-08 제보: 「不要咖啡」를 무시해 모모스커피가 남음) ----------
   관심사 단어(js/07-ai.js KW.interests) 중 부정이 붙은 것(js/07-ai.js stripNegInterest와 같은 규칙) → 그 종류 장소를 모두 뺌
   음식(海鲜 등)은 종류 전체가 아니라 그 음식만 뺌 (req.neg, moodScan)
   단 "음식과 카페는 가고 싶지 않아"처럼 음식 전체를 말하면(TEAM_FOOD_ALL) 음식 장소를 모두 뺌
   (2026-12-14 사용자 제보 "챗봇에 물어보니까 둘다 빼주는게 아니라 하나만 빼주네" → "AI 기항지도 똑같이 적용해줘")
   "해산물은 안 먹어요"·"배고파요"는 음식 전체가 아님 */
const TEAM_NO_KINDS=["cafe","culture","beauty","activity","food"],TEAM_FOOD_ALL=["음식","맛집","food","restaurant","グルメ","美食"];
function teamNoKinds(raw){
  const low=String(raw||"").toLowerCase(),rest=stripNegInterest(low);
  // 장소 하나를 거절한 말은 종류 전체로 보지 않음: "짚라인 빼줘"·"다이소 빼줘"·"국립해양박물관 빼줘"는 그곳만 뺌 (teamNoPlay, 2026-12-08 사용자 요청)
  let gen=low;
  for(const re of [...visitNameList().filter(x=>teamKeyId(x[1])).map(x=>x[2]),...Object.values(TEAM_ONE_ID)]){re.lastIndex=0;gen=gen.replace(re,x=>" ".repeat(x.length))}
  const genRest=stripNegInterest(gen);
  return TEAM_NO_KINDS.filter(k=>{const w=k==="food"?TEAM_FOOD_ALL:NEG_GENERIC[k]||KW.interests[k];return k==="cafe"?has(low,w)&&!has(rest,w):has(gen,w)&&!has(genRest,w)});
}
// 거절한 체험·가게·박물관 하나하나 ("낚시는 빼줘" → 어촌체험마을, "백화점은 빼줘" → 롯데백화점)
const TEAM_ONE_ID={...TEAM_PLAY_ID,daiso:/다이소|\bdaiso\b|ダイソー|大创|大創/g,oliveyoung:/올리브 ?영|올영|olive ?young|オリーブ ?ヤング/g,
  lotte:/롯데(?: ?백화점)?|백화점|\blotte\b|department store|ロッテ|百貨店|乐天(?:百货)?|百货/g,museum:/(?:국립 ?)?해양 ?박물관|maritime museum|(?:国立)?海洋博物[館馆]/g};
function teamNoPlay(raw){
  const low=String(raw||"").toLowerCase(),rest=stripNegInterest(low); // rest: "no zipline or fishing"처럼 이어진 거절
  // 낱말마다 앞뒤에 거절하는 말이 붙었는지 봄 (js/07-ai.js stripNegInterest와 같은 규칙)
  return Object.keys(TEAM_ONE_ID).filter(id=>{const l=[...low.matchAll(TEAM_ONE_ID[id])];
    return l.length&&(rest.search(TEAM_ONE_ID[id])<0||l.every(m=>INT_NEG_BEFORE.test(low.slice(Math.max(0,m.index-20),m.index))||INT_NEG_AFTER.test(low.slice(m.index+m[0].length,m.index+m[0].length+14))))});
}
// 장소가 거절한 종류·안 먹는 음식에 해당하는지
function teamRefused(p,opt){
  const f=foodById(p.id);
  if((opt.noKinds||[]).some(k=>p.tags?.includes(k)))return true;
  const neg=opt.neg||[];
  return !!neg.length&&moodTagsOf(f?f.n:p.id).some(t=>t[0]!=="~"&&neg.includes(t.replace(/^\+/,"")));
}

/* ---------- ⏰ 손님이 말한 출항 시각 (2026-12-08 제보: 「船下午三点半开」를 못 읽고 일정표 기한 20:00으로 "여유 있어요"라고 함) ----------
   - 배가 떠난다·배로 돌아간다는 말이 있고 시각이 있으면 그 시각을 출항으로 봄 → 귀항 기한 = 출항 − RETURN_BEFORE(앱 규칙, 2시간)
   - 시각: 15:30 · 3:30pm · 3pm · 3시 반 · 오후 세 시 · 下午三点半 · 3点一刻 · 十五点 · 午後3時半 · 15時
   - 오전·오후 말이 없으면 입항 뒤의 시각으로 봄 (입항 9:00 배에서 "3시 반" → 15:30)
   - 배 말·시각 말은 있는데 시각을 못 읽으면 unknown → 다시 물어봄 (기본값으로 "괜찮아요"라고 하지 않음). 묻는 말("몇 시까지?")은 제외 */
const TEAM_DEP_CTX=/(船.{0,15}?(?:开|開|出发|出發|离港|離港|起航|启航|啟航|走)|开船|開船|起航|离港|離港|回船|回到船|登船|上船|출항|승선|(?:배|크루즈)(?:가|는|도)?.{0,15}?(?:떠|출발|나가)|(?:ship|boat|cruise)\b.{0,25}?(?:leav|depart|sail)|all aboard|back (?:on|to) (?:the )?(?:ship|boat)|出港|出航|乗船|(?:船|クルーズ).{0,15}?(?:出発|出る|出ま))/i;
const TEAM_TIME_WORD=/(\d\s*[:：]\s*\d|\d\s*(?:am|pm|a\.m|p\.m)\b|点|點|时|時|시|o'?clock|下午|上午|中午|晚上|傍晚|午後|午前|오후|오전|저녁)/i;
const TEAM_CN_NUM={"一":1,"二":2,"两":2,"兩":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
const teamCnNum=s=>{if(/^\d+$/.test(s))return +s;if(s.length===1)return TEAM_CN_NUM[s];const i=s.indexOf("十");return i<0?null:(i?TEAM_CN_NUM[s[0]]:1)*10+(s[i+1]?TEAM_CN_NUM[s[i+1]]:0)};
const TEAM_KO_NUM=[["열두",12],["열한",11],["열",10],["아홉",9],["여덟",8],["일곱",7],["여섯",6],["다섯",5],["네",4],["세",3],["두",2],["한",1]];
// 글에서 시각 하나 → {min: 0시부터 분, pm·am: 오후·오전 말이 있었는지}. 없으면 null
function teamClock(raw){
  let s=" "+String(raw||"").toLowerCase().replace(/：/g,":")+" ";
  s=s.replace(/([一二两兩三四五六七八九十]{1,3})(?=\s*(?:点|點|时|時))/g,m=>teamCnNum(m)??m)
     .replace(/(点|點|时|時)\s*([一二三四五六七八九十]{1,3})(?=\s*分)/g,(m,a,b)=>a+(teamCnNum(b)??b));
  for(const [w,n] of TEAM_KO_NUM)s=s.replace(new RegExp(w+"(?=\\s*시(?!간))","g"),n);
  const m=s.match(/(\d{1,2})\s*:\s*(\d{2})\s*(a\.?m\.?|p\.?m\.?)?/)||s.match(/(\d{1,2})\s*(?:点|點|时|時|시(?!간))\s*(半|반|一刻|三刻|(\d{1,2})\s*(?:分|분))?/)||s.match(/(\d{1,2})\s*(a\.?m\.?|p\.?m\.?|o'?clock)/);
  if(!m)return null;
  let h=+m[1],min=0;const tail=m[2]||"";
  if(/^\d{2}$/.test(tail))min=+tail;else if(/半|반/.test(tail))min=30;else if(tail==="一刻")min=15;else if(tail==="三刻")min=45;else if(m[3])min=+m[3];
  const before=s.slice(Math.max(0,m.index-8),m.index),near=before+m[0];
  const pm=/p\.?m|下午|晚上|傍晚|午後|오후|저녁|밤/.test(near),am=/a\.?m|上午|早上|午前|오전|아침/.test(near),noon=/中午|正午|낮/.test(before);
  if(h>24||min>59)return null;
  if(pm&&h<12)h+=12;else if(am&&h===12)h=0;else if(noon&&h<6)h+=12;
  return {min:h*60+min,ampm:pm||am||noon||h>12};
}
function teamDepart(raw){
  const s=String(raw||"");
  if(!TEAM_DEP_CTX.test(s))return null;
  const c=teamClock(s);
  if(!c)return TEAM_TIME_WORD.test(s)&&!TEAM_RE.ask.test(s)?{unknown:true}:null;
  return c;
}
// 오전·오후를 말하지 않았으면 입항 뒤 시각으로 (3시 반 → 15:30)
function teamDepMin(d,cr){let m=d.min;if(!d.ampm&&m<12*60&&cr&&m<=cr.arr)m+=12*60;return m}
// 지금 쓰는 귀항 기한: 일정표 기한과 손님이 말한 출항 − 2시간 중 이른 쪽 (늦은 시각을 말해도 일정표보다 늦추지 않음)
function teamLimit(){
  const tm=teamState(),r=lastR;
  return tm.dep!=null?Math.min(r.allAboard,tm.dep-RETURN_BEFORE):r.allAboard;
}
async function teamAI(raw,stops){
  if(!/\p{L}/u.test(raw))return null;
  raw=spotWord(raw);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{
    const r=await fetch(TEAM_URL,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,
      body:JSON.stringify({text:raw.slice(0,500),lang:state.lang,stops:stops.map(p=>({id:p.id,name:teamName(p)}))})});
    const j=r.ok?await r.json():null;
    if(!(j&&typeof j==="object"&&!j.error)){console.warn("[team] AI 서버 답을 못 받아 단어로 읽음:",r.status,j&&j.error||"");return null}
    return j;
  // 서버가 꺼져 있으면(연결 거부) fetch가 바로 실패해서 15초를 기다리지 않고 단어로 넘어감. 15초는 서버가 답을 안 줄 때만
  }catch(e){console.warn("[team] AI 서버에 연결하지 못해 단어로 읽음:",e&&e.name==="AbortError"?"15초 동안 답 없음":e&&e.message||e);return null}
  finally{clearTimeout(tm)}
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
  // 묻는 말이면 AI가 짐작한 날씨·피곤함·배고픔을 쓰지 않음: "우산 필요해?" → 비가 온다고 보고 일정을 바꿨음 (js/18j-team-info.js, 2026-12-17 제보)
  if(o.q)ai={...ai,weather:null,tired:false,need:null,hurry:false};
  if(!o.wx&&["rain","cold","hot","sun"].includes(ai.weather))o.wx=ai.weather;
  if(!o.notTired&&ai.tired===true)o.tired=true;
  if(!o.hoursQ&&!o.need&&!o.play&&!o.sights?.length&&["cafe","food"].includes(ai.need)&&!(ai.need==="cafe"&&(o.noCafe||o.remove.some(id=>teamIsCafe(findPlace(id)||{id})))))o.need=ai.need;
  if(ai.hurry===true&&!o.ask)o.hurry=true; // "몇 시까지 돌아가야 해요?"를 일찍 가고 싶다는 말로 읽지 않게
  // 영업시간 질문은 귀항 시간 질문이 아님. 배·귀항 말 없이 장소 이름 + "시간"("영도대교 시간")도 아님 (2026-12-18 제보: 귀항 시간만 답했음)
  if(ai.ask_time===true&&!o.hoursQ&&(TEAM_RETURN_W.test(raw)||!o.names.some(id=>id!==o.here)))o.ask=true;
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
    const lim=opt.mob?2:opt.tired?7:opt.wx==="rain"?10:Infinity;let ch=false; // 휠체어·계단이 어려우면 거의 모든 구간을 택시로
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
// 조금이라도 들어가면 빼는 음식: 알레르기 + 전에 못 먹는다고 한 것(cant) + 이번 말에서 안 먹는다고 한 것
// 할랄(js/16c-custom-mood.js halalBlock)도 다음 말까지 기억. 손님이 이름을 말해 넣어 달라는 곳이 있으면 그 말에서는 막지 않음
const teamAvoid=(tm,req)=>[...new Set([...(tm.allergy||[]),...(tm.cant||[]),...(tm.halal?["halal"]:[]),...(req?.avoid||[])])].filter(k=>k!=="halal"||!req?.add?.length);
function teamBlock(p,opt){
  if(opt.allergy?.some(k=>allergyHit(foodById(p.id)?.n||p.id,k)))return "user"; // 팀에게 말한 알레르기 → 남은 일정과 새 후보에서 모두 뺌
  if(opt.remove?.includes(p.id)||(opt.dropCafe&&teamIsCafe(p))||teamRefused(p,opt))return "user"; // "카페는 싫어요" → 남은 일정의 카페도 뺌, 박물관 등 거절한 종류·안 먹는 음식도 뺌
  if(!opt.asked?.includes(p.id)&&(WX_BLOCK[opt.wx]?.includes(p.id)||(opt.wx==="rain"&&teamEnv(p)==="out")))return opt.wx; // 콕 집은 곳은 날씨로 빼지 않음
  if((opt.tired||opt.mob)&&careNo(p))return p.stairs?"stairs":"hard"; // hard = 짚라인 (js/09-engine.js careNo)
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
  return list.filter(p=>COORD[p.id]&&!used.has(p.id)&&!isVisited(p.id)&&!moodNegOf(p.key||p.id)&&!teamClosed(p)&&!teamBlock(p,opt)&&!(careOn()&&careNo(p)))
    .map(p=>({p,m:moods.length?moodHit(p.key||p.id,moods).score:0,d:km(from,p.id)}))
    .filter(x=>!moods.length||x.m>0).sort((a,b)=>b.m-a.m||a.d-b.d).map(x=>x.p);
}

/* ---------- 팀 회의: 읽은 말(req) → 단계별 의견(steps)과 제안(prop, 바꿀 게 없으면 null) ---------- */
function teamBuild(req,hereId){
  const T=teamT(),r=lastR,tm=teamState(),steps=[],say=(who,txt)=>steps.push({who,txt});
  // 카페가 싫다고 했으면(질문 칸이나 팀 대화) 쉴 곳을 카페 말고 다른 실내로. 나중에 카페를 원한다고 하면 다시 권함 (2026-12-08 사용자 요청)
  const am=state.aiMood,noCafe=tm.noCafe??!!(am&&am.text===(state.aiText||"").trim()&&am.cafe===0);
  // asked = 이번 말에서 손님이 이름을 콕 집은 곳 ("짚라인 타고 싶어") → 날씨로 빼지 않음 (2026-12-22 사용자 결정, teamBlock)
  const opt={wx:tm.wx,tired:tm.tired,mob:tm.mob,remove:req.remove,noCafe,dropCafe:req.noCafe,allergy:teamAvoid(tm,req),noKinds:req.noKinds,neg:req.neg,asked:[...(req.add||[]),...(req.play?.ids||[])]};
  const k=r.chosen.findIndex(p=>p.id===hereId),done=r.chosen.slice(0,k+1),left=r.chosen.slice(k+1),from=k<0?"T":hereId;
  const trip=teamTrip(r,k),ev=v=>teamEval(done,v,trip,opt),limit=teamLimit(); // 손님이 출항 시각을 말했으면 그 기준 (teamLimit)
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
  else if(!drop.length&&(tm.wx||tm.tired||tm.mob))say("field",T.keep);
  for(const p of adds)if(!fit([p]))say("guard",T.no(label([{p,why:"time"}])));

  // 🍜 쉴 곳·먹을 곳
  const used=()=>new Set([...r.chosen,...rest].map(p=>p.id));
  const way=p=>{const lg=ev(rest).sim.stops.find(x=>x.p.id===p.id).lg;return T.way(t().modes[lg.mode],lg.min)};
  const need=req.need||(req.tired&&!req.hurry?"cafe":null),kind=need==="cafe"&&noCafe?"indoor":need;
  let nAdd=0;
  // 체험·쇼핑·박물관·사진·풍경: 남은 일정에 있으면 먼저 가고, 없으면 일정을 가장 적게 빼는 자리에
  // ok = 그 종류인지, rank = 작을수록 먼저 (같으면 가까운 곳)
  const seek=(ok,rank)=>{
    const have=rest.find(p=>ok(p)),moved=have&&insert(rest.filter(p=>p!==have),have,true);
    if(have){if(moved)rest=moved;nAdd++;must.add(have.id);say("food",moved?T.moved(teamName(have)):T.same);return}
    const u=used(),all=PLACES.filter(p=>ok(p)&&COORD[p.id]&&!u.has(p.id)&&!isVisited(p.id)).sort((a,b)=>rank(a)-rank(b)||km(from,a.id)-km(from,b.id));
    const no=all.map(p=>({p,why:teamBlock(p,opt)||(teamClosed(p)?"hours":null)})),hit=fit(no.filter(x=>!x.why).map(x=>x.p),false);
    // 설명(체중 제한·예약 필요·야외)도 같이 보여 줌
    if(hit){nAdd++;say("food",T.found(teamName(hit),way(hit))+" · "+(hit.d[state.lang]||hit.d.en))}
    else say("food",all.length?T.no(label(no.map(x=>({p:x.p,why:x.why||"time"})))):T.none);
  };
  if(req.play){
    const {ids,indoor,kid,high}=req.play;
    seek(p=>(ids.length?ids.includes(p.id):!p.alt&&(p.tags||[]).includes(indoor?"culture":"activity")&&(!indoor||!!p.indoor))
        &&!(opt.mob&&NO_WHEEL.includes(p.id))&&!(p.id==="zipline"&&!ids.length&&(high||careOn()||moodFlag("height"))),
      // 어촌체험은 미리 예약해야 해서 맨 뒤, 짚라인은 체중 제한(30kg부터)이 있어 가족이면 뒤로
      p=>p.id==="dongsam"?2:p.id==="zipline"&&(kid||state.a.comp==="family")?1:0);
  }
  for(const {k,ids} of req.sights||[])seek(p=>ids.length?ids.includes(p.id):!p.alt&&teamSightIs(p,k),p=>ids.indexOf(p.id));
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
      // 바로 다음 자리에 못 넣으면(아직 문을 안 열었거나 시간이 안 맞음) 남은 일정 중 맞는 자리에 (2026-12-08 제보: 「想吃海鲜」→ 못 찾음)
      const cands=teamCands(kind,req,opt,from,used()).slice(0,12),hit=fit(cands,true)||fit(cands,false);
      if(hit){nAdd++;say("food",T.found(teamName(hit),way(hit)))}else say("food",T.none);
    }
  }
  // 날씨 때문에 뺀 자리는 실내로 채움 (모두 2곳까지. 걷기 힘들거나 일찍 가고 싶으면 채우지 않음)
  const wet=drop.filter(x=>x.why!=="user").length;
  // 먹을 곳·쉴 곳을 찾는 말이면 그것만 찾고, 날씨로 빈 자리를 박물관 등으로 채우지 않음 (2026-12-08 제보: 「饿死了」에 박물관 추천)
  if(!req.hurry&&!tm.tired&&!req.need)while(nAdd<Math.min(wet,2)){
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
    opt:{wx:tm.wx,tired:tm.tired,mob:tm.mob},end:e.end,
    rows:e.sim.stops.slice(done.length).map(s=>({at:s.at,name:teamName(s.p),isNew:!was.some(p=>p.id===s.p.id),mode:s.lg.mode})),
    backMode:e.sim.backLeg.mode,gone:was.filter(p=>!rest.some(q=>q.id===p.id)).map(teamName)};
}
// 손님이 "바꿀게요"를 누르면: 지금 시각으로 한 번 더 검사하고 일정에 넣음. 늦어졌거나 일정이 달라졌으면 false
function teamApply(prop){
  const r=lastR,tm=teamState(),k=r.chosen.findIndex(p=>p.id===prop.here);
  if(r.chosen.map(p=>p.id).join()!==prop.base)return false;
  const trip=teamTrip(r,k),e=teamEval(r.chosen.slice(0,k+1),prop.rest,trip,prop.opt);
  if(prop.rest.length&&(e.end>teamLimit()||e.bad.length))return false;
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
/* 팀 답을 짧게 (2026-12-09 사용자 요청: "총괄·귀항 지킴이·맛집·쉼터처럼 파트를 나눠 대답해서 길다, 원하는 대답만")
   - "이렇게 이해했어요"·"피해야 할 곳은 없어요"는 뺌 (바뀌는 일정은 제안 카드에 나옴)
   - 나머지 글은 말풍선 하나로 합침. 알레르기 카드가 붙은 단계만 따로 둠
   - 앞 대화를 AI 가이드에 보낼 때도 이 짧은 글이 가서 AI 한도를 덜 씀 (js/18c-team-ask.js askHistory) */
function teamShort(steps){
  const T=teamT(),txt=steps.filter(s=>!s.card&&s.txt&&s.txt!==T.keep).map(s=>s.txt);
  return [...(txt.length?[{who:"lead",txt:txt.join("\n")}]:[]),...steps.filter(s=>s.card)];
}
function teamAnswer(tm,req,byAI){
  const T=teamT(),lead=txt=>({who:"lead",txt,tag:byAI?T.byAI:T.byWord});
  tm.prop=null;
  if(req.sos){tm.log.push({steps:[{who:"lead",txt:T.sos}],urgent:true});return}
  if(req.said&&typeof whereSaid==="function")whereSaid(tm,req.said); // 말한 곳이 GPS·시간 짐작보다 먼저 (js/18d-team-where.js)
  // 날씨·몸 상태는 다음 말에도 기억함 ("비 와요" 다음에 "배고파요" → 비도 계속 반영)
  if(req.wx)tm.wx=req.wx==="sun"?null:req.wx;
  if(req.tired)tm.tired=true;else if(req.notTired)tm.tired=false;
  if(req.allergy?.length)tm.allergy=[...new Set([...(tm.allergy||[]),...req.allergy])]; // 알레르기도 다음 말까지 기억
  // "새우 못 먹어요"도 기억. 나중에 해산물을 먹고 싶다고 하면 잊음 (새우만 못 먹는 손님도 있음. 알레르기라고 한 것은 안 잊음)
  if(req.cant?.length)tm.cant=req.cant.slice();else if(["sea","raw","stew"].some(k=>req.moods.includes(k)))tm.cant=[];
  const halal=!!req.avoid?.includes("halal");if(halal)tm.halal=true;
  if(req.noCafe)tm.noCafe=true;else if(req.sayCafe)tm.noCafe=false;
  if(req.mob)tm.mob=true; // 휠체어·계단은 다음 말에도 기억함
  const MT=TEAM_MOB_T[state.lang]||TEAM_MOB_T.en;
  // 출항 시각: 읽었으면 기억해서 귀항 기한을 그 기준으로 (teamLimit). 배 말·시각 말은 있는데 못 읽었으면 다시 물어봄
  const DT=TEAM_DEP_T[state.lang]||TEAM_DEP_T.en,depSteps=[];
  if(req.dep?.unknown){tm.log.push({steps:[{who:"guard",txt:DT.ask}],urgent:true});return}
  if(req.dep){
    tm.dep=teamDepMin(req.dep,lastR.c);
    if(tm.dep>lastR.c.dep)depSteps.push({who:"guard",txt:DT.later(hmD(tm.dep),hmD(lastR.c.dep))});
  }
  const nm=id=>{const p=findPlace(id),f=foodById(id);return p?teamName(p):f?foodNameL(f,state.lang):""};
  const got=[req.dep&&DT.got(hmD(tm.dep)),req.wx&&T.wx[req.wx],req.tired&&T.tired,
    req.need&&T.need[req.need]+(req.moods.length?` (${req.moods.map(k=>moodT()[k]).filter(Boolean).join("·")})`:""),
    ...(req.play?(req.play.ids.length?req.play.ids.map(nm):[MT.kind.activity]).map(T.add):[]),...(req.sights||[]).map(x=>T.add(MT.kind[x.k])),req.hurry&&T.hurry,req.mob&&MT.mob,req.allergy?.length&&T.rm(moodT()[req.allergy[0]]),halal&&!req.add.length&&T.rm(HALAL_FOOD[state.lang]||HALAL_FOOD.en),req.noCafe&&T.rm(TEAM_CAFE[state.lang]||TEAM_CAFE.en),...req.noKinds.map(k=>T.rm(MT.kind[k])),...req.neg.filter(k=>!(req.allergy||[]).includes(k)).map(k=>moodT()[k]).filter(Boolean).map(T.rm),...req.remove.map(id=>T.rm(nm(id))),...req.add.map(id=>T.add(nm(id)))].filter(Boolean);
  const al=req.allergyRaw?allergyNote(req.allergyRaw):null,alStep=al?[{who:"food",txt:al.txt,card:al.card}]:[]; // 알레르기 안내 (js/18b-team-chat.js)
  if(halal||(tm.halal&&req.need==="food"))alStep.push({who:"food",txt:halalText()});
  if(!got.length&&al){tm.log.push({steps:alStep});return}
  if(!got.length){
    const lim=teamLimit();
    // 일정과 관계없는 말(질문·번역·메뉴 등)은 ✨ AI 가이드가 자유롭게 답함 (js/18c-team-ask.js, 2026-12-09 사용자 요청). 못 하면 아래 안내
    if(req.spare&&typeof teamSpareLog==="function"){teamSpareLog(tm,req.raw);return typeof teamFree==="function"?"free":undefined} // ⏰ 남은 시간 맞춤 추천 + AI 설명
    if(!req.ask&&typeof teamFree==="function")return "free";
    tm.log.push({steps:[req.ask?{who:"guard",txt:T.time(hmD(lim-lastR.sim.back),hmD(lim))}:lead(T.huh)]});
    return;
  }
  // "○○ 가고 싶어" 한 곳만이면 정보 + "추가할까요?" (js/18f-team-addask.js, 2026-12-09 사용자 요청)
  if(!depSteps.length&&!al&&typeof teamAddAsk==="function"&&teamAddAsk(tm,req))return;
  // "근처 카페·밥집" → 가까운 순 5곳 카드 (js/18g-team-near.js, 2026-12-09 사용자 요청). 콕 집은 곳·뺄 곳이 같이 있으면 팀이 원래대로
  if(req.near&&!req.add.length&&!req.remove.length&&!depSteps.length&&typeof teamNearLog==="function"){if(al)tm.log.push({steps:alStep});teamNearLog(tm,req);return}
  const b=teamBuild(req,tm.here);
  tm.prop=b.prop;
  tm.log.push({steps:teamShort([...depSteps,...b.steps,...alStep]),urgent:b.urgent||!!req.dep,prop:b.prop});
  if(req.hoursQ&&typeof teamFree==="function")return "free"; // 일정도 바꾸고, 물어본 영업시간은 ✨ AI 가이드가 이어서 답함
}
