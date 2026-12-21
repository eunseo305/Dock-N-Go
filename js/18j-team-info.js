/* AI 기항지 팀: 질문("우산 필요해?")과 상황("비 와요")을 나눠 읽고, 질문에는 일정을 바꾸지 않고 답만 함
   담당: ③ AI·동선 (2026-12-17 사용자 제보: "우산 필요하냐고 물어보니 경로수정해주고 이상한대답하는게 너무 많았어")
   - 원인: 우산·비·추워 같은 낱말만 있으면 "지금 비가 온다"로 읽어 야외 장소를 뺐음
   - req.info = 질문 종류. 앱이 가진 값으로 바로 답해서 AI(/chat, /ask)를 부르지 않음 (지어낸 답 없음, 무료 한도 아낌)
       wx   날씨·우산·옷차림 → 기상청 예보 (js/15-weather.js wxSummary)
       plan 지금 코스 · next 다음 장소 · why 코스를 고른 기준 · walk 걷는 양과 계단 → 지금 일정 (lastR)
       go   "○○ 어떻게 가?" → 택시·버스·도보 시간 (js/05-travel.js leg)
       where "기념품 어디서 사?" → 갈 만한 곳 카드 (js/18e-team-spare.js)
       free 그 밖의 질문 → ✨ AI 가이드 (js/18c-team-ask.js)
   - 먹을 곳·카페를 묻는 말은 가까운 5곳 카드(req.near, js/18g-team-near.js)
   - "비 오는데 어디 가지?"·"비 와요 어떡해요?"처럼 상황을 말한 글, "빼줘·바꿔줘" 같은 부탁은 예전처럼 팀이 일정을 다시 짬
   붙이는 법: index.html 에서 18i-team-faq.js 바로 아래 */

// 묻는 말인지
const INFO_ASK=/[?？]|설명|가는 ?(?:길|법|방법)|^(?:show|directions?)\b|行き方|看看|给我看|(?:까|나|가|지)요?[.!~ ]*$|어때|어떤가|어떨|알려 ?[줘주]|알고 ?싶|궁금|보여 ?[줘주]|짜 ?[줘주]|추천|(?:필요|챙겨야|가져가야|입어야|써야|걸어야) ?(?:해|하|되|돼)|몇 ?도|뭐야|뭐예요|뭐 ?먹|뭘 ?먹|어디|어떻게|얼마나|언제|왜 |^(?:is|are|do|does|did|will|would|should|can|could|what|when|where|which|who|how|why|any)\b|tell me|recommend|suggest|show me|^(?:please )?plan\b|^best\b|か[。 ]*$|教えて|見せて|どう|どこ|何|おすすめ|吗|嗎|呢|怎么|怎麼|什么|什麼|多少|哪|几|告诉|推荐|推薦|安排|会不会|要不要|有没有/i;
// 일정을 바꿔 달라는 부탁 · 어떻게 하면 좋을지 묻는 말 · "비 오는데"처럼 지금 상황을 말하는 이음말 → 질문으로 보지 않음
const INFO_CHANGE=/바꿔|바꾸|변경|수정해|(?:다시|새로) ?짜|빼 ?[줘주고]|넣어|추가|\bchange\b|\bremove\b|\breplan|\bskip\b|\badd\b|変えて|変更|外して|追加|入れて|改一下|修改|换掉|去掉|加上|加入/i;
const INFO_HELP=/어떡|어떻게 ?(?:하|해)|어쩌|어쩔|뭐 ?하|뭘 ?하|what (?:should|can|do) (?:i|we) do|どうし(?:よう|たら|ま)|怎么办|怎麼辦/i;
const INFO_IF=/오면|내리면|추우면|더우면|if it|雨なら|雨だったら|降ったら|如果|下雨的话/i;
const INFO_CONJ=/(?:오|부|추운|더운|아픈|힘든|피곤한)(?:는)?데|(?:오|추우|더우|부)니까?|와서|추워서|더워서|불어서|\bit'?s (?:so |too |very |really )?(?:raining|pouring|cold|freezing|hot|windy)|\bi'?m (?:so |too |very |really )?(?:cold|hot|wet|freezing)|\bsince\b|\bbecause\b|(?:る|ます|い|です)(?:ので|から|けど|が、)|(?:雨|雪)(?:な)?(?:ので|のに|だから|ですが)|下(?:着|起)?雨了(?!吗|嗎|没)|正在下雨(?!吗|嗎)/i;

// 날씨 이야기인지. 음식의 "뜨거운·cold noodles·热门"은 빼고, "비싸다·준비"의 비는 세지 않음
const INFO_WX=/날씨|흐[려린]|흐릴|맑|비 ?(?:맞|예보)|눈 ?(?:쌓|예보)|해 ?(?:나와|떠|쨍)|장갑|목도리|\bsunny\b|\bcloudy\b|\bsunshine|\bgloves\b|\bscarf\b|晴|曇|コート|手袋|出太阳|羽绒服|手套|기온|온도|몇 ?도(?!착)|우산|우비|양산|소나기|폭우|(?:^|[^가-힣])(?:비|눈)(?:가|는|도|이|은)? ?(?:언제 ?|많이 ?)?(?:안 ?)?(?:오|와|온|올|옴|내리|내릴|그치|그칠|그쳐|그쳤|소식)|춥|추[워운울웠]|더[워운울웠]|덥|쌀쌀|바람|옷.{0,10}(?:입|얇|두꺼|두껍|따뜻|챙|가져)|뭐 ?입|외투|패딩|겉옷|반팔|반바지|긴팔|\bweather|\bforecast|\btemperature|\bumbrella|\braincoat|\brain(?:s|ing|y)?\b|\bsnow|\bwind(?:y)?\b|\bdegrees\b|\bwear\b|\bjacket|\bcoat\b|\b(?:is|be|get|too|so|how|feel)\b[^?.!]{0,16}\b(?:cold|hot|warm|chilly)\b(?! ?-?(?:water|drink|food|coffee|tea|noodle|brew|beer|dish|pot|spring|dog))|天気|気温|何度|傘|雨|雪|寒[いくか]|暑[いくか]|風[がは強]|服装|何を着|上着|天气|天氣|气温|氣溫|多少度|几度|伞|降水|降雨|下雪|冷(?![面麺饮飲])|[热熱](?![门門鬧闹])|风大|刮风|穿什么|穿什麼|外套/i;
const INFO_UMB=/우산|우비|umbrella|raincoat|傘|伞/i;
const INFO_BUY=/사요|사지|사야|사[?？]|사나|살 ?(?:수|곳|데|만)|사고|파는|팔[아까]|\bbuy\b|\bsell|買|売|买|卖|賣/i;
const INFO_RAIN=/우산|우비|소나기|폭우|(?:^|[^가-힣])(?:비|눈)(?:가|는|도|이|은)? ?|umbrella|rain|snow|傘|雨|雪|伞|降水/i;
const INFO_TEMP=/기온|온도|몇 ?도|춥|추[워운울웠]|더[워운울웠]|덥|쌀쌀|옷|입|외투|패딩|겉옷|반팔|반바지|긴팔|장갑|목도리|gloves|scarf|コート|手袋|羽绒服|手套|temperature|degrees|wear|jacket|coat|cold|hot|warm|chilly|気温|何度|寒|暑|服|着|气温|氣溫|度|冷|热|熱|穿|外套/i;
const INFO_WIND=/바람|wind|風|风/i;
const INFO_WXALL=/날씨|흐[려린]|흐릴|맑|해 ?(?:나와|떠|쨍)|sunny|cloudy|sunshine|晴|曇|出太阳|weather|forecast|天気|天气|天氣/i;

const INFO_GO=/가려면|(?:뭐|뭘|무엇을) ?타|\bbus\b.{0,10}\b(?:go|goes|to)\b|\bway to get\b|バス.{0,4}何番|[几幾]路(?:公交|车|車)|어떻게 ?(?:가|갈|이동|찾아)|가는 ?(?:길|법|방법)|얼마나 ?(?:걸|멀|떨어)|몇 ?분|멀어|먼가|멀까|(?:버스|택시|걸어서|도보)(?:로|를|을)? ?(?:타고 ?)?(?:갈|가|몇|얼마|있)|\bhow (?:do|can|should|to)\b.{0,16}\b(?:get|go|reach)\b|\bhow (?:long|far)\b|^is\b.{0,40}\bfar\b|\bdirections?\b|\b(?:bus|buses|taxi|train) to\b|\bwalk to\b|(?:どう|どうやって)(?:行|い)|行き方|何分|どのくらい|どれくらい|遠い|(?:バス|タクシー).{0,8}(?:あり|行け)|(?:公交|巴士|地铁|出租车).{0,4}(?:去|到)|[远遠][吗嗎不]|怎么[去走到]|怎麼[去走到]|多远|多遠|多久|多长时间/i;
const INFO_ROUTE="(?:코스|경로|동선|루트|일정|스케줄)",INFO_ROUTE_RE=/코스|경로|동선|루트|일정|스케줄|\broute\b|\bcourse\b|\bitinerary\b|\bplan\b|\bschedule\b|コース|ルート|日程|路线|路線|行程/i;
const INFO_PLAN=new RegExp("어디 ?어디|\\bwhat are we doing\\b|どこを(?:回|まわ)|去哪些|"+INFO_ROUTE+"(?:을|를|은|는|이|가|좀)? ?(?:좀 ?)?(?:다시 ?)?(?:추천|알려|보여|뭐|어때|어떻게 ?[돼되]|확인|설명|짜|어디)|추천 ?"+INFO_ROUTE+"|(?:recommend|suggest|show|tell|what'?s?|see|give|plan|make)\\b.{0,24}\\b(?:route|course|itinerary|plan|schedule)\\b|(?:コース|ルート|日程).{0,6}(?:教え|おすすめ|見せ|何|どう)|おすすめの?(?:コース|ルート)|(?:コース|ルート|日程)は?[?？]|(?:推荐|推薦|告诉|看|安排).{0,6}(?:路线|路線|行程)|(?:路线|路線|行程).{0,4}(?:推荐|是什么|怎么样)","i");
const INFO_NEXT=/(?:다음|이제|그다음)(?:에|엔|은|에는|으로)? ?(?:장소|일정|코스|곳)?(?:은|는|이|가)? ?(?:어디|뭐)|where.{0,14}\bnext\b|\bnext (?:stop|place)\b|次は?(?:どこ|の場所)|下一(?:站|个|個).{0,6}(?:哪|什么|是)|接下来.{0,4}哪/i;
const INFO_WHY=/왜.{0,14}(?:짰|짠|골랐|고른|추천|넣었|이렇게)|(?:추천|고른|짠) ?이유|\bwhy\b.{0,24}\b(?:route|course|plan|recommend|pick|choose|chose)|(?:なぜ|どうして).{0,12}(?:コース|ルート|おすすめ|選)|为什么.{0,10}(?:路线|行程|推荐|选|安排)/i;
const INFO_WALK=/몇 ?분.{0,4}걸[어을]|걷기에|\bwalking in total\b|\bminutes of walking\b|\bable to walk\b|(?:많이|얼마나|오래) ?걷|(?:많이|얼마나|오래) ?걸[어을]|걷는 ?(?:시간|거리|양|곳)|계단.{0,4}(?:많|있)|\bmuch walking\b|\b(?:lot|far|long|much)\b.{0,12}\bwalk|\bwalk(?:ing)? (?:a lot|far|much)|(?:たくさん|どのくらい|どれくらい)歩|\b(?:many|much|lots? of|any)\b.{0,8}\bstairs\b|階段.{0,4}(?:多|あり)|(?:台阶|楼梯|樓梯|台階).{0,3}(?:多|有)|走很多|走多[远少]|要走多/i;
const INFO_HARD=/힘들지 ?않|힘들|힘든|무리|\bhard\b|\btiring\b|\bdifficult\b|きつ|大変|累/i;
const INFO_BODY=/다리|발이|발도|무릎|허리|피곤|지쳤|지쳐|\blegs?\b|\bfeet\b|\bknees?\b|足が|膝|腿|脚/i;
const INFO_WHERE=/어디|먹을 ?수|(?:곳|데|집)[?？]|있어|있나|있을까|있습니까|추천|알려|\bwhere\b|\bany\b|\bbest\b|recommend|is there|are there|どこ|ありま|ある|おすすめ|哪|有没有|有什么|推荐/i;
const INFO_LOC=/어디|\bwhere\b|どこ|哪/i; // "체험존 있어?"처럼 있는지 물으면 예전처럼 일정에 넣어 제안 (2026-12-08 팀 결정), "어디?"만 목록으로
const INFO_EAT=/(?:뭐|뭘|무엇을) ?먹|what\b.{0,24}\beat\b|\bplaces? to eat\b|どこで.{0,4}食べ|パン屋|where\b.{0,16}\beat\b|何(?:を)?食べ|レストラン|グルメ|食堂|夕食|昼食|朝食|餐馆|餐館|ランチ|ディナー|(?:おいしい|美味しい) ?(?:お?店|もの|物|所|ところ)|美食|吃什么|吃什麼|好吃的/i;

// 배로 돌아가는 시간이 아니라 다른 곳까지 걸리는 시간 ("How long does it take to get to the airport?") → 귀항 시간으로 답하지 않음
const INFO_TRAVEL=/\bhow long\b.{0,20}\b(?:take|get|walk|drive)\b|(?:どのくらい|どれくらい)かか|要多久|얼마나 ?걸/i;
// 앱이 거절로 알아듣는 말(skip·以外·不去)로 바꿔 읽음: "Remove Taejongdae"·「太宗台を外して」·"去掉太宗台" (2026-12-17: 안내 문구대로 말해도 못 알아들었음)
const infoRemoveWord=s=>s.replace(/\b(?:remove|delete|get rid of|cancel)\b/gi,"skip")
  .replace(/(?:を|は)(?:外し|はずし|抜い|消し|削除し|やめ)(?:て|たい|ます)(?:ください|ほしい)?/g,"以外").replace(/패스(?:할래요?|할게요?|하자|해)/g,"안 갈래").replace(/去掉|删掉|刪掉|删除|刪除|取消/g,"不去");

// "맛집 좀"·"근처 카페"처럼 이름만 보낸 말 → 목록을 찾는 말
const INFO_NOUN=/^(?:근처 ?|영도 ?|가까운 ?)?(?:맛집|식당|밥집|카페)(?: ?좀)?[.!~ ]*$|^(?:nearby )?(?:restaurants?|caf[eé]s?)[.! ]*$|^(?:近くの)?(?:レストラン|カフェ)[。 ]*$|^(?:附近的?)?(?:餐厅|餐廳|咖啡店)[。 ]*$/i;
// 뜻·설명을 묻는 말: "해녀가 뭐야?"의 해녀를 해산물 먹고 싶다는 말로 읽지 않음
const INFO_DEF=/뭐야|뭐예요|뭐에요|뭔가요|뭔데|무엇|무슨 ?뜻|어떤 ?(?:곳|데|음식)|\bwhat(?:'s| is| are)\b|とは|って何|何ですか|是什么|是什麼/i;

// 크루즈 출항 시각을 묻는 말 ("크루즈 출발시간 알려줘", "배 몇 시에 떠나?", 2026-12-17 제보).
// INFO_SHIP_NO: 돌아갈 시각을 묻는 말, 배 시간이 바뀌었다는 말, 버스·택시 시간은 아님
const INFO_SHIP=/(?:(?:^|[^가-힣])배(?!고|부|달|터|우|낭|송|가 ?고|도 ?고)|크루즈|터미널에서).{0,12}(?:떠나|떠요|출발|출항|나가)|(?:^|[^가-힣])(?:배|크루즈) ?시[간각]|출항|출발 ?시[간각]|\b(?:ship|boat|cruise)\b.{0,15}\b(?:leav|depart|sail)|\b(?:departure|sailing) time|\bset sail|(?:船|クルーズ).{0,10}(?:出発|出る|出ま|時間)|出港|出航|出発時[間刻]|(?:船|邮轮|郵輪).{0,8}(?:开|開|出发|出發|离港|離港|启航|啟航|走|时间|時間)|开船|開船|离港|離港|出发时间|出發時間/i;
const INFO_SHIP_ASK=/몇 ?시|언제|시[간각]|\btime\b|\bwhen\b|時間|時刻|何時|いつ|[几幾][点點]|什么时候|什麼時候|时间/i;
const INFO_SHIP_NO=/까지|돌아|복귀|귀항|타야|승선|탑승|맞춰|맞출|늦|놓치|남았|남아|바뀌|바꼈|변경|앞당|당겨|연기|지연|미뤄|전에|\d ?시간|[한두세] ?시간|버스|택시|셔틀|열차|기차|\bback\b|aboard|\bboard|return|\bmust\b|\bleft\b|\bmiss|\bcatch|\bbefore\b|\buntil\b|\bin time\b|delay|chang|earl|\blater?\b|\bbus\b|\btaxi\b|\btrain\b|戻|帰|乗船|乗る|まで|間に合|変わ|変更|早ま|遅|バス|タクシー|回[来來去船到]|登船|上船|最晚|之前|以前|来得及|來得及|赶|趕|改|推迟|提前|公交|巴士|出租/i;

// 한국어 표현·번역을 묻는 말 ("식당에서 써먹을 한국어", "'계산해 주세요'를 한국어로?") → 식당·카페 낱말이 있어도 먹을 곳 찾기가 아니라 ✨ AI 가이드
// (2026-12-18 사용자 제보: "써먹을 수 있는 한국어 알려달랬는데 가까운 밥집을 알려줌". "한국어 메뉴 있는 식당"은 식당 찾기)
const INFO_LANG=/(?:한국어|한국말)(?:로 ?(?:뭐|어떻게|말|번역)|[을를은는이가도]? ?(?:표현|회화|문장|단어|인사|배우|공부))|(?:써먹|쓸 ?만|쓸 ?수|쓰는|유용|간단한|기본) ?[가-힣 ]{0,8}(?:한국어|한국말)|\bin korean\b|\bkorean (?:phrases?|words?|expressions?|greetings?)\b|\bhow (?:do|can|would) (?:i|you|we) say\b|韓国語(?:で|の ?(?:フレーズ|表現|挨拶|言い方))|韓国語 ?(?:フレーズ|表現|会話)|(?:使える|役立つ)韓国語|(?:韩语|韓語|韩国话|韓國話)(?:怎么说|怎麼說|用语|用語|句子|会话|會話)|用(?:韩语|韓語)(?:怎么|怎麼)?(?:说|說)/i;

/* ---------- 읽기: 질문이면 req.info(종류)를 붙이고, 날씨·몸 상태로 잘못 읽은 값을 지움 ---------- */
const teamReadInfoBase=teamRead;
teamRead=function(raw){
  const s=String(raw||"").trim(),o=teamReadInfoBase(infoRemoveWord(s));
  o.raw=raw;
  o.info=null;
  if(INFO_SHIP.test(s)&&INFO_SHIP_ASK.test(s)&&!INFO_SHIP_NO.test(s)&&!o.sos&&!o.need&&!o.add.length&&!o.remove.length&&!o.names.length&&!teamClock(s)){
    o.info="ship";o.q=true;o.dep=null;o.ask=o.hurry=o.spare=o.tired=false;o.wx=null;return o;
  }
  if(INFO_LANG.test(s)&&!o.sos&&!INFO_CHANGE.test(s)&&!o.allergy?.length&&!o.allergyRaw){ // 알레르기 말은 대화창이 직원에게 보여 줄 한국어 카드를 따로 만듦
    o.q=true;o.need=null;o.near=false;o.moods=[];o.sayCafe=false;o.sights=[];o.play=null;o.wx=null;o.tired=o.hurry=o.ask=o.spare=false;o.info="free";return o;
  }
  const cond=INFO_IF.test(s);
  o.q=!o.sos&&(INFO_ASK.test(s)||INFO_NOUN.test(s))&&!INFO_CHANGE.test(s)&&!o.mob&&(cond||!INFO_HELP.test(s)&&!INFO_CONJ.test(s));
  // "날씨"만 보내도 묻는 말. 날씨가 나빠졌다·좋아졌다는 말(o.wx)은 상황
  const noun=INFO_WXALL.test(s)&&!o.wx&&!o.sos&&!INFO_CHANGE.test(s);
  if(!o.q&&!noun)return o;
  // 채식을 찾는 말은 거절이 아니라 먹고 싶은 것 (고기·해산물이 neg로 따라옴)
  const picky=!!(o.allergy?.length||o.allergyRaw||o.cant?.length||o.avoid?.length||o.neg.length&&!o.moods.includes("vegan")||o.noCafe||o.noKinds.length);
  const other=()=>picky||o.need||o.play||o.sights.length||o.remove.length||o.dep;
  const wxWord=INFO_WX.test(s),set=k=>{o.info=k;o.wx=null;o.tired=false;o.hurry=false;o.ask=false;o.spare=false;o.add=[];return o};
  if(o.q&&!picky&&!o.remove.length){
    if(INFO_GO.test(s)&&infoGoTo(o))return set("go");
    if(INFO_TRAVEL.test(s)&&!TEAM_RETURN_W.test(s))o.ask=false;
    if(!INFO_BODY.test(s)&&!o.need&&!o.names.length&&(INFO_WALK.test(s)||INFO_HARD.test(s)&&INFO_ROUTE_RE.test(s)))return set("walk");
    if(!o.need&&!o.hoursQ&&INFO_WHY.test(s))return set("why");
    if(!o.need&&!o.hoursQ&&INFO_NEXT.test(s))return set("next");
    if(!o.need&&!o.hoursQ&&!o.play&&!o.sights.length&&!wxWord&&!(typeof parseHours==="function"&&parseHours(s))&&INFO_PLAN.test(s))return set("plan");
  }
  if(wxWord&&!other()&&!o.spare&&!o.add.length&&!o.tired&&!(INFO_UMB.test(s)&&INFO_BUY.test(s)))return set("wx");
  if(!o.q)return o;
  // 여기부터는 묻는 말이므로 낱말만으로 "비가 온다"고 보지 않음
  o.wx=null;
  if(!o.need&&!picky&&!o.hoursQ&&!o.add.length&&INFO_EAT.test(s))o.need=/パン屋/.test(s)?"cafe":"food";
  const find=INFO_WHERE.test(s)||INFO_EAT.test(s);
  // 콕 집은 곳에 대한 질문("삼진어묵은 왜 유명해?", "해녀촌 가격대 어때?")과 뜻을 묻는 말은 맛집 찾기가 아님
  if(o.need&&!find&&!picky&&(INFO_DEF.test(s)||o.names.length||/왜/.test(s))){o.need=null;o.moods=[];o.sayCafe=false}
  if(!find&&INFO_DEF.test(s))o.sights=[]; // "What's a good souvenir?"는 무엇을 살지 묻는 말
  // "영도대교 언제 열려?": 장소 이름이 있고 배·귀항 말이 없으면 귀항 시간 질문이 아님
  if(o.ask&&!TEAM_RETURN_W.test(s)&&(o.names.length||infoNames(s).length))o.ask=false;
  if(o.need==="food"&&o.moods.length&&o.moods.every(k=>k==="dessert")&&!o.noCafe)o.need="cafe"; // "디저트 먹을 만한 곳" → 밥집이 아니라 카페
  // 먹을 곳을 묻는 말은 모두 목록으로 (일정은 카드의 "일정에 넣기"를 눌러야 바뀜)
  if(o.need&&!picky&&!o.add.length&&!o.remove.length&&!o.hoursQ&&!o.tired&&!o.hurry){o.near=true;o.spare=false;o.ask=false;return o}
  if((o.sights.length||o.play&&!o.play.ids.length)&&!picky&&!o.need&&!o.add.length&&!o.remove.length&&!o.tired&&!o.hurry&&INFO_LOC.test(s)){o.info="where";return o}
  // 알아들은 부탁이 하나도 없는 질문 → AI 가이드. 일정 읽기 AI(/chat)가 "배고픔·피곤함"으로 잘못 읽어 일정을 바꾸지 않게
  if(!other()&&!o.tired&&!o.hurry&&!o.add.length&&!o.ask&&!o.spare&&!o.hoursQ&&!o.here)o.info="free";
  return o;
};
// 이름 찾기(teamNames)가 모르는 외국어 이름: 장소의 일본어·중국어 이름(번체 포함) 앞부분, "the museum"
function infoNames(raw){
  if(/白い波の村|白浅滩|白淺灘/.test(raw))return ["huinnyeoul"]; // 예전 안내 예문에 쓰던 이름
  const T={"灘":"滩","臺":"台","館":"馆","橋":"桥","島":"岛"},cn=x=>String(x||"").toLowerCase().replace(/[灘臺館橋島]/g,c=>T[c]),s=cn(raw);
  const hit=PLACES.filter(p=>!p.out&&["ja","zh"].some(l=>{const full=cn(p.name[l]).split(/[(（]/)[0].trim(),w=full.split(/\s/)[0];return full&&s.includes(full)||w.length>=4&&s.includes(w)})).map(p=>p.id);
  return hit.length?hit:/\bmuseum\b|박물관|博物[馆館]/i.test(s)?["museum"]:[];
}
// 가는 길을 묻는 곳 {from, to}. "흰여울에서 태종대까지"면 앞이 출발지. 장소를 모르면 null
function infoGoTo(o){
  const ids=(o.names.length?o.names:infoNames(o.raw)).filter(id=>COORD[id]),to=ids.find(id=>id!==o.here);
  return to?{from:o.here&&COORD[o.here]?o.here:null,to}:null;
}

/* ---------- 문구 ---------- */
const INFO_T={
 ko:{umbYes:"우산을 챙기세요. 비나 눈이 올 가능성이 높아요.",umbMay:"작은 우산을 챙기면 안심이에요.",umbNo:"우산은 필요 없을 것 같아요.",
  wear:["두꺼운 외투가 필요해요.","외투를 입는 게 좋아요.","얇은 겉옷이면 충분해요.","가벼운 옷이면 충분해요.","시원한 옷과 모자를 추천해요."],
  wind:["바람은 약한 편이에요.","바람이 조금 불어요.","바람이 강해요. 바닷가에서는 조심하세요."],
  day:(d,l)=>`${d} 영도: ${l.join(", ")}`,temp:(a,b)=>`${a}~${b}°`,one:a=>`${a}°`,now:(n,h)=>`지금 ${n}° (${h} 관측)`,p:n=>`강수확률 ${n}%`,w:n=>`바람 최대 ${n}m/s`,wet:l=>`비·눈 예보 시간: ${l}`,
  none:d=>`${d} 예보가 아직 없어요 (기상청 예보는 10일 뒤까지 나와요).`,fail:"지금은 날씨 예보를 불러오지 못했어요. 잠시 뒤에 다시 물어봐 주세요.",
  hint:"비가 오기 시작하면 '비 와요'라고 말해 주세요. 실내 위주로 일정을 다시 짜 드려요.",
  plan:"지금 추천 코스예요.",end:(e,l)=>`${e} 터미널 도착 (기한 ${l})`,change:"바꾸고 싶으면 '태종대 빼줘', '카페 가고 싶어요'처럼 말해 주세요.",
  next:(n,a,w)=>`다음 장소: ${n}\n${a} 도착 · ${w}`,last:(e,w)=>`남은 장소가 없어요. 이제 터미널로 가면 돼요.\n${e} 도착 · ${w}`,
  why:"고르신 관심사와 동행, 그날 날씨, 영업시간, 이동 시간을 함께 보고 배 시간 안에 돌아올 수 있는 곳으로 골랐어요.",
  walk:n=>`장소 사이를 걷는 시간은 모두 약 ${n}분이에요 (장소 안에서 걷는 시간은 뺐어요).`,noWalk:"장소 사이는 거의 걷지 않아요. 택시나 버스로 이동해요.",stairs:l=>`계단이 많은 곳: ${l}`,walkHint:"힘들면 '다리 아파요'라고 말해 주세요. 덜 걷는 일정으로 다시 짜 드려요.",
  go:(a,b)=>`${a} → ${b}`,min:(m,n)=>`${m} 약 ${n}분`,no:n=>` (${n}번)`,est:"예상 시간이라 교통 상황에 따라 달라질 수 있어요.",show:"",me:"지금 위치",
  have:l=>`일정에 이미 있어요: ${l}`,more:"더 갈 만한 곳이에요.",some:"이런 곳은 어때요?",ship:(n,d)=>`${n} 출항 시각은 ${d}이에요.`,shipSaid:d=>`말씀하신 출항 시각은 ${d}이에요.`,shipBack:l=>`터미널에는 ${l}까지 돌아오세요. 승선 마감 시각은 선사 안내로 꼭 확인하세요.`},
 en:{umbYes:"Take an umbrella. Rain or snow is likely.",umbMay:"A small umbrella would be a safe choice.",umbNo:"You probably won't need an umbrella.",
  wear:["You'll need a heavy coat.","A coat is a good idea.","A light jacket is enough.","Light clothes are fine.","Wear cool clothes and a hat."],
  wind:["The wind is light.","It's a little breezy.","It's very windy. Take care by the sea."],
  day:(d,l)=>`Yeongdo, ${d}: ${l.join(", ")}`,temp:(a,b)=>`${a}–${b}°C`,one:a=>`${a}°C`,now:(n,h)=>`now ${n}°C (observed ${h})`,p:n=>`${n}% chance of rain`,w:n=>`wind up to ${n} m/s`,wet:l=>`Rain or snow forecast: ${l}`,
  none:d=>`There's no forecast for ${d} yet (forecasts cover up to 10 days ahead).`,fail:"I couldn't load the forecast just now. Please ask again in a moment.",
  hint:"If it starts raining, tell me \"It's raining\" and I'll rework your plan around indoor stops.",
  plan:"Here's your recommended route.",end:(e,l)=>`${e} back at the terminal (deadline ${l})`,change:"To change it, say something like \"remove Taejongdae\" or \"I want a café\".",
  next:(n,a,w)=>`Next stop: ${n}\nArrive ${a} · ${w}`,last:(e,w)=>`No stops left. Head back to the terminal.\nArrive ${e} · ${w}`,
  why:"I looked at your interests, who you're with, the day's weather, opening hours and travel times, and picked places that get you back in time for your ship.",
  walk:n=>`Walking between stops adds up to about ${n} min (not counting walking inside each place).`,noWalk:"There's almost no walking between stops. You'll go by taxi or bus.",stairs:l=>`Places with many stairs: ${l}`,walkHint:"If it's too much, say \"my legs hurt\" and I'll plan a day with less walking.",
  go:(a,b)=>`${a} → ${b}`,min:(m,n)=>`${m}: about ${n} min`,no:n=>` (No. ${n})`,est:"These are estimates and can change with traffic.",show:n=>`For a taxi, show the driver: ${n}`,me:"Your location",
  have:l=>`Already in your plan: ${l}`,more:"Here are more places you can visit.",some:"How about these?",ship:(n,d)=>`${n} departs at ${d}.`,shipSaid:d=>`You told me your ship departs at ${d}.`,shipBack:l=>`Be back at the terminal by ${l}. Always check the boarding deadline with your cruise line.`},
 ja:{umbYes:"傘を持って行ってください。雨か雪の可能性が高いです。",umbMay:"小さな傘があると安心です。",umbNo:"傘はいらなさそうです。",
  wear:["厚手のコートが必要です。","コートを着るとよいです。","薄手の上着で十分です。","軽い服装で大丈夫です。","涼しい服と帽子がおすすめです。"],
  wind:["風は弱めです。","風が少しあります。","風が強いです。海辺ではお気をつけください。"],
  day:(d,l)=>`${d}の影島：${l.join("、")}`,temp:(a,b)=>`${a}〜${b}°`,one:a=>`${a}°`,now:(n,h)=>`現在${n}°（${h}観測）`,p:n=>`降水確率${n}%`,w:n=>`風 最大${n}m/s`,wet:l=>`雨・雪の予報時間：${l}`,
  none:d=>`${d}の予報はまだありません（予報は10日先までです）。`,fail:"今は天気予報を読み込めませんでした。少し後でもう一度聞いてください。",
  hint:"雨が降り始めたら「雨が降っています」と話しかけてください。屋内中心に組み直します。",
  plan:"現在のおすすめコースです。",end:(e,l)=>`${e} ターミナル着（期限${l}）`,change:"変えたいときは「太宗台を外して」「カフェに行きたい」のように話しかけてください。",
  next:(n,a,w)=>`次の場所：${n}\n${a}着・${w}`,last:(e,w)=>`残りの場所はありません。ターミナルへお戻りください。\n${e}着・${w}`,
  why:"お選びの興味と同行者、当日の天気、営業時間、移動時間を見て、船の時間までに戻れる場所を選びました。",
  walk:n=>`場所の間を歩く時間は合計で約${n}分です（各場所の中で歩く時間は含みません）。`,noWalk:"場所の間はほとんど歩きません。タクシーかバスで移動します。",stairs:l=>`階段が多い場所：${l}`,walkHint:"つらいときは「足が痛い」と話しかけてください。歩きの少ない日程に組み直します。",
  go:(a,b)=>`${a} → ${b}`,min:(m,n)=>`${m} 約${n}分`,no:n=>`（${n}番）`,est:"目安の時間です。交通状況で変わることがあります。",show:n=>`タクシーでは運転手さんにこの名前を見せてください：${n}`,me:"現在地",
  have:l=>`すでに日程に入っています：${l}`,more:"ほかに行ける場所です。",some:"こちらはいかがですか？",ship:(n,d)=>`${n}の出港時刻は${d}です。`,shipSaid:d=>`お聞きした出港時刻は${d}です。`,shipBack:l=>`ターミナルには${l}までにお戻りください。乗船の締め切りは必ず船会社の案内でご確認ください。`},
 zh:{umbYes:"请带伞，下雨或下雪的可能性很大。",umbMay:"带一把小伞会更放心。",umbNo:"应该不需要带伞。",
  wear:["需要穿厚外套。","建议穿外套。","薄外套就够了。","穿轻便的衣服就可以。","建议穿凉爽的衣服并戴帽子。"],
  wind:["风不大。","有一点风。","风很大，在海边请小心。"],
  day:(d,l)=>`${d} 影岛：${l.join("，")}`,temp:(a,b)=>`${a}~${b}°`,one:a=>`${a}°`,now:(n,h)=>`现在${n}°（${h}观测）`,p:n=>`降水概率${n}%`,w:n=>`最大风速${n}m/s`,wet:l=>`预计下雨或下雪的时间：${l}`,
  none:d=>`${d}的预报还没有出来（预报最多到10天后）。`,fail:"现在无法加载天气预报，请稍后再问一次。",
  hint:"如果开始下雨，请告诉我“下雨了”，我会改成以室内为主的行程。",
  plan:"这是现在的推荐路线。",end:(e,l)=>`${e} 回到码头（期限${l}）`,change:"想修改的话，可以说“去掉太宗台”或“想去咖啡店”。",
  next:(n,a,w)=>`下一站：${n}\n${a}到达 · ${w}`,last:(e,w)=>`没有剩下的地点了，请回码头。\n${e}到达 · ${w}`,
  why:"我参考了您的兴趣、同行的人、当天天气、营业时间和路上时间，选了能在开船前赶回来的地方。",
  walk:n=>`各地点之间步行一共约${n}分钟（不含在景点里走路的时间）。`,noWalk:"各地点之间几乎不用走路，坐出租车或公交。",stairs:l=>`台阶多的地方：${l}`,walkHint:"如果觉得累，请说“腿疼”，我会安排少走路的行程。",
  go:(a,b)=>`${a} → ${b}`,min:(m,n)=>`${m}约${n}分钟`,no:n=>`（${n}路）`,est:"这是预计时间，会随路况变化。",show:n=>`坐出租车时，请给司机看这个名字：${n}`,me:"您的位置",
  have:l=>`行程里已经有：${l}`,more:"还可以去这些地方。",some:"这些地方怎么样？",ship:(n,d)=>`${n}的开船时间是${d}。`,shipSaid:d=>`您告诉我的开船时间是${d}。`,shipBack:l=>`请在${l}前回到码头。登船截止时间请务必以邮轮公司通知为准。`}
};
const infoT=()=>INFO_T[state.lang]||INFO_T.en;

/* ---------- 날씨 답: 예보 숫자만 씀. "오늘·내일"이라고 하면 그날, 아니면 크루즈 날 ---------- */
const INFO_TODAY=/오늘|지금|현재|\btoday\b|\bnow\b|tonight|今日|今(?=[、はの])|現在|今天|现在/i,INFO_TOMO=/내일|\btomorrow\b|明日|明天/i;
const infoDate=day=>{const D=DT[state.lang]||DT.en,x=new Date(day+"T00:00");return D.fmt(x.getMonth()+1,x.getDate(),D.wd[x.getDay()])};
// 그날 예보 요약. 크루즈 날이면 육지에 있는 시간, 다른 날이면 낮 시간 (wxAshore)
function infoWxOn(day){
  const old=[state.cdate,state.ship];
  if(day!==state.cdate){state.cdate=day;state.ship=null}
  try{return wxSummary()}finally{[state.cdate,state.ship]=old}
}
// 볼 시간: 06~23시. 오늘이면 지금부터 (새벽에 이미 그친 비로 우산을 챙기라고 하지 않게, 2026-12-21)
const infoHourFrom=day=>day===kstToday()?Math.max(6,new Date(Date.now()+9*3600e3).getUTCHours()):6;
// 비·눈이 예보된 시각을 이어서: "14:00~16:00" (낮 시간만)
function infoWetHours(day){
  const from=infoHourFrom(day),hs=Object.entries(WXJ?.hourly||{}).filter(([k,v])=>k.slice(0,10)===day&&(v.p>=WX_RULE.rainProb||v.pty>0&&v.p>=WX_RULE.wetProb)).map(([k])=>+k.slice(11,13)).filter(h=>h>=from&&h<23).sort((a,b)=>a-b);
  const out=[];
  for(const h of hs){const l=out[out.length-1];if(l&&l[1]===h)l[1]=h+1;else out.push([h,h+1])}
  return out.map(([a,b])=>`${hmD(a*60)}~${hmD(b*60)}`);
}
function infoWxDay(raw,day){
  const I=infoT(),s=infoWxOn(day),d=infoDate(day);
  if(s.status!=="ok")return s.status==="none"||s.status==="noneDay"?{none:true,txt:I.none(d)}:{fail:true,txt:I.fail};
  const all=INFO_WXALL.test(raw),rain=all||INFO_RAIN.test(raw),wind=INFO_WIND.test(raw),temp=all||INFO_TEMP.test(raw)||!rain&&!wind;
  const lead=[],wets=s.mid?[]:infoWetHours(day),today=day===kstToday()&&!s.mid;
  // 강수확률은 위에서 본 시간의 최댓값 → 우산 말·비 오는 시각과 서로 맞음. 오늘은 남은 시간만
  const ps=s.mid?[]:Object.entries(WXJ.hourly).filter(([k,v])=>k.slice(0,10)===day&&+k.slice(11,13)>=infoHourFrom(day)&&+k.slice(11,13)<(wets.length||today?24:0)&&typeof v.p==="number").map(([,v])=>v.p);
  const p=today?(ps.length?Math.max(...ps):s.p??null):wets.length?Math.max(s.p||0,...ps):s.p??null;
  const wetNow=today&&WXNOW&&WXNOW.at.slice(0,10)===day&&WXNOW.pty>0&&+WXNOW.at.slice(11,13)>=infoHourFrom(day)-1; // 지금 비·눈이 오는 중
  if(rain&&p!=null)lead.push(wets.length||wetNow||!today&&s.cat==="rain"?I.umbYes:p>=30?I.umbMay:I.umbNo);
  if(temp){
    const hi=s.tMax??s.tMin,feel=typeof s.feelMin==="number"&&s.feelMin<99?s.feelMin:s.tMin??s.tMax;
    lead.push(I.wear[hi>=WX_RULE.hotTemp?4:feel<=WX_RULE.coldFeel?0:feel<=12?1:feel<=19?2:3]);
  }
  if(wind&&typeof s.wind==="number")lead.push(I.wind[s.wind>=WX_RULE.windMs?2:s.wind>=5?1:0]);
  const r=Math.round,num=[];
  if(WXNOW&&WXNOW.at.slice(0,10)===day)num.push(I.now(r(WXNOW.t),WXNOW.at.slice(11,16)));
  num.push(s.tMin!=null&&s.tMax!=null&&r(s.tMin)!==r(s.tMax)?I.temp(r(s.tMin),r(s.tMax)):I.one(r(s.tMax??s.tMin)));
  if(p!=null)num.push(I.p(r(p)));
  if(typeof s.wind==="number")num.push(I.w(r(s.wind)));
  return {txt:[lead.join(" "),I.day(d,num),wets.length?I.wet(wets.join(", ")):"",rain&&day===wxDay()?I.hint:""].filter(Boolean).join("\n")};
}
function teamWxText(raw){
  const today=kstToday(),tomo=new Date(Date.now()+33*3600e3).toISOString().slice(0,10);
  const day=INFO_TOMO.test(raw)?tomo:INFO_TODAY.test(raw)?today:wxDay(),a=infoWxDay(raw,day);
  if(!a.none||day===today)return a.txt;
  const b=infoWxDay(raw,today); // 크루즈 날 예보가 아직 없으면 오늘 날씨라도 알려 줌
  return b.none||b.fail?a.txt:a.txt+"\n\n"+b.txt;
}
// AI 가이드에게 넘길 날씨 한 줄 (js/18c-team-ask.js askCtx)
function teamWxCtx(){
  const s=infoWxOn(wxDay());
  if(s.status!=="ok")return "";
  const n=v=>typeof v==="number"?Math.round(v):"?";
  return `${s.day}: ${n(s.tMin)} to ${n(s.tMax)}C, rain chance ${n(s.p)}%, max wind ${n(s.wind)} m/s`+(!s.mid&&infoWetHours(s.day).length?`, rain or snow ${infoWetHours(s.day).join(" ")}`:"")+(WXNOW&&WXNOW.at.slice(0,10)===s.day?`, now ${n(WXNOW.t)}C`:"");
}

/* ---------- 일정·이동 답 ---------- */
const infoMode=lg=>infoT().min(t().modes[lg.mode],lg.min);
function infoPlanText(){
  const I=infoT(),r=lastR;
  return [...r.sim.stops.map(x=>`${hmD(x.at)} ${teamName(x.p)} · ${infoMode(x.lg)}`),I.end(hmD(r.sim.end),hmD(teamLimit()))].join("\n");
}
function infoNextText(tm){
  const I=infoT(),r=lastR,n=r.sim.stops[r.sim.stops.findIndex(x=>x.p.id===tm.here)+1];
  return n?I.next(teamName(n.p),hmD(n.at),infoMode(n.lg)):I.last(hmD(r.sim.end),infoMode(r.sim.backLeg));
}
function infoWalkText(){
  const I=infoT(),r=lastR,m=[...r.sim.stops.map(x=>x.lg),r.sim.backLeg].filter(l=>l.mode==="walk").reduce((n,l)=>n+l.min,0);
  const st=r.chosen.filter(p=>p.stairs).map(teamName);
  return [m?I.walk(m):I.noWalk,st.length?I.stairs(st.join(", ")):"",I.walkHint].filter(Boolean).join("\n");
}
function infoGoText(tm,req){
  const I=infoT(),g=infoGoTo(req),M=t().modes,p=findPlace(g.to),f=p?null:foodById(g.to);
  const nm=id=>{const x=findPlace(id),y=x?null:foodById(id);return x?teamName(x):y?foodNameL(y,state.lang):id==="ME"?tm.hereOff?.said||I.me:teamT().term};
  const ll=!g.from&&tm.hereLL,from=g.from||(ll?"ME":tm.here);
  if(from===g.to)return null;
  if(ll)COORD.ME=ll;
  try{
    const l=leg(from,g.to),row=[];
    row.push(["taxi",l.taxi,""]);
    if(l.bus!=null)row.push(["bus",l.bus,l.busNo?I.no(l.busNo):""]);
    if(l.walk<=60)row.push(["walk",l.walk,""]);
    row.sort((a,b)=>(b[0]===l.mode)-(a[0]===l.mode)); // 앱이 고른 방법을 맨 위로
    const ko=p?p.name.ko:f?.n;
    return [I.go(nm(from),nm(g.to)),...row.map(([m,n,x])=>I.min(M[m],n)+x),I.est,I.show&&ko?I.show(ko):""].filter(Boolean).join("\n");
  }finally{if(ll)delete COORD.ME}
}
// "기념품 어디서 사?"·"사진 찍기 좋은 곳 어디야?": 일정에 있는 곳을 알려 주고, 더 갈 수 있는 곳은 카드로
function infoWhereLog(tm,req){
  const I=infoT(),S=spareT(),r=lastR,L=state.lang;
  const ids=(req.sights||[]).flatMap(x=>x.ids),indoor=req.play?.indoor;
  const ok=p=>ids.includes(p.id)||(req.sights||[]).some(x=>!x.ids.length&&teamSightIs(p,x.k))||!!req.play&&(p.tags||[]).includes(indoor?"culture":"activity")&&(!indoor||!!p.indoor);
  const have=r.sim.stops.filter(x=>ok(x.p)).map(x=>`${teamName(x.p)} (${hmD(x.at)})`),{list}=teamSpareFind(tm,null,ok);
  const dur=m=>fmtDur(m,L).trim()||"0"+t().min;
  tm.log.push({steps:[{who:"lead",txt:[have.length?I.have(have.join(", ")):"",list.length?(have.length?I.more:I.some):have.length?"":teamT().none].filter(Boolean).join("\n")}],
    spare:list.map(x=>({id:x.p.id,name:teamName(x.p),row:S.row(hmD(x.at),dur(x.extra),hmD(x.end)),d:(x.p.d&&(x.p.d[L]||x.p.d.en))||""}))});
}

/* ---------- 📍 "흰여울마을에 있어요": 지금 있는 곳을 말함 (2026-12-17 제보) ----------
   req.said = 지금 있는 곳 (다음 말에도 기억, js/18d-team-where.js whereSaid). "T" = 터미널
   req.saidOnly = 위치만 말하고 다른 부탁은 없음 → 위치를 바꿨다고 답함
   req.nearAt = "태종대 근처 맛집"처럼 이번에만 기준으로 쓸 곳 */
const SAY_AFTER=/^ ?(?:문화|커피)? ?(?:마을|본점)? ?(?:(?:쪽|근처|앞|안)(?:에|이|인)? ?)?(?:인데|이에요|예요|에요|이야|야(?=[\s.!~]|$)|입니다|이요|에? ?있(?:어|는데|습|음|네|다(?!가)|지|죠|는 ?중)|에 ?(?:도착|왔|와 ?있))|^(?:文化村)?(?:の(?:近く|そば))?(?:に(?:い(?!つ)|居|着|来|到着)|です|だよ|なんですが)/i;
const SAY_BEFORE=/(?:我在|我们在|我們在|人在|现在在|現在在|到了|到達|到达)\s*$/,SAY_EN=/\b(?:i'?m|i am|we'?re|we are|currently|now|arrived)\b(?!.{0,6}\bnot\b)/i,SAY_EN_AT=/\b(?:at|in|near|by)(?: the)? ?$/i;
const SAY_NEAR=/^ ?(?:문화)? ?(?:마을|본점)? ?(?:근처|주변|쪽|가까이|에서|에 ?있는 )|^(?:文化村)?(?:で|の?(?:近く|周辺|付近|そば))|^(?:文化村)?(?:附近|周边|周圍|周围|旁)/;
// "근처"를 안 붙인 말: "흰여울 횟집", "태종대 맛집 추천", "Taejongdae restaurants"
const SAY_SHOP=/(?:맛집|식당|[가-힣]집|카페|음식점|레스토랑)(?:을|를|은|는|이|가|도)? ?(?:좀 ?)?(?:추천|알려|찾아|검색|있|어디|없).{0,10}$|(?:맛집|식당|[가-힣]집|카페|음식점|레스토랑)[.!~? ]*$|\b(?:restaurants?|caf[eé]s?|seafood|food)\b[^.!?]{0,12}[.!? ]*$|(?:グルメ|レストラン|カフェ|お?店)[^。]{0,10}$|(?:美食|餐[厅廳馆館]|咖啡[店厅馆]|生鱼片店|海鲜店)[^。]{0,8}$/i;
const SAY_TERM=/터미널(?:이에요|이야|예요|인데|입니다|에 ?있(?:어|는데|습|음)|에 ?도착)|\b(?:i'?m|we'?re|i am|we are|still)\b.{0,12}\b(?:at|in) the (?:cruise |ferry )?(?:terminal|port)\b|ターミナル(?:に(?:い|着)|です)|在.{0,4}(?:码头|碼頭|客运站)/i;
// 지난 일·앞으로 갈 곳은 지금 위치가 아님 ("흰여울에 있었어요", "내일은 태종대예요", "I'm interested in Taejongdae")
const SAY_NOT=/있었|왔었|있다가|있으면|있을|있고 ?싶|내일|다음은|다음에|나중에|\b(?:going|want|plan|planning|interested|hoping|thinking|looking|not|was|were|tomorrow|later)\b|明日|次は|明天|下一/i;
const sayReadBase=teamRead;
teamRead=function(raw){
  const o=sayReadBase(raw),s=String(raw||"").trim();
  o.said=o.nearAt=null;o.saidOnly=false;
  if(o.sos||o.info==="go"||o.info==="ship"||o.hoursQ)return o;
  // "삼진어묵에서 제일 유명한 어묵 말해줘": 무엇을 알려 달라는 부탁은 그곳에 와 있다는 말이 아님 (2026-12-18 제보)
  const tellMe=/(?:알려|말해|설명해|소개해|가르쳐) ?(?:줘|주세요|줄래|주라|달라|봐)|\btell me\b|\bexplain\b|教えて|告诉我|介绍一下/i.test(s);
  const L=teamNames(s).filter(x=>!o.remove.includes(x.id)),me=/(?:^|[^가-힣])(?:나|저|난|전|우리|여기|지금)(?:는|은|도)?(?= )|인데|는데|います|我|\b(?:i'?m|we'?re|i am|we are)\b/i.test(s),asks=/[?？]\s*$/.test(s)&&!me||SAY_NOT.test(s)||tellMe&&!me;
  const hit=L.find(x=>!asks&&(SAY_AFTER.test(x.after)||SAY_BEFORE.test(x.before))||!asks&&SAY_EN.test(s)&&SAY_EN_AT.test(x.before));
  if(hit)o.said=hit.id;
  else if(!L.length&&!o.remove.length&&/に(?:い|着)|です|我.{0,2}在/.test(s)&&!asks&&infoNames(s).length)o.said=infoNames(s)[0];
  else if(SAY_TERM.test(s)&&!asks&&!/까지|몇 ?시|언제/.test(s))o.said="T";
  else{
    const shop=L.filter(x=>!foodById(x.id)&&!teamIsCafe(findPlace(x.id)||{id:x.id})); // 가게 이름("작은시장횟집")은 기준 위치가 아님
    if(shop.length===1&&!o.add.length&&!o.remove.length&&SAY_SHOP.test(s)&&!SAY_NOT.test(s)&&!/싶|갔다|먹고/.test(s)){o.nearAt=shop[0].id;o.eat=/카페|caf|カフェ|咖啡/i.test(s)?"cafe":"food"}
    const n=!o.nearAt&&L.find(x=>SAY_NEAR.test(x.after)||SAY_EN_AT.test(x.before)||/在 ?$/.test(x.before));
    if(n&&(o.near||o.q&&(o.need||o.play||o.sights.length)))o.nearAt=n.id;else if(o.here&&!o.q&&!SAY_NOT.test(s)&&!tellMe)o.said=o.here}
  if(o.nearAt&&!o.remove.length&&/グルメ|レストラン|食堂|美食|餐[厅廳馆館]/.test(s)&&!o.need)o.eat="food";
  if(!o.said&&!o.nearAt)return o;
  // 이름 속 낱말(삼진"어묵"·모모스"커피")을 먹고 싶다는 말로 읽지 않게 이름을 지우고 다시 읽음
  const id=o.said||o.nearAt;let rest=s.toLowerCase();
  for(const [,key,re] of visitNameList())if(teamKeyId(key)===id){re.lastIndex=0;rest=rest.replace(re,"\u0001")}
  rest=rest.replace(/\u0001(?:\s*(?:커피|coffee|コーヒー|咖啡))?/g," ");
  const r=sayReadBase(rest);
  for(const k of ["need","moods","sayCafe","near","play","sights"])o[k]=r[k];
  if(o.eat){o.need=o.need||o.eat;o.near=true;o.info=null;o.play=null;o.sights=[];o.spare=false}
  if(o.said)o.saidOnly=!o.q&&!o.need&&!o.wx&&!o.tired&&!o.notTired&&!o.hurry&&!o.add.length&&!o.remove.length&&!o.play&&!o.sights.length&&!o.ask&&!o.spare&&!o.dep&&!o.mob&&!o.moods.length&&!o.neg.length&&!o.allergyRaw&&!o.cant?.length&&!o.noCafe&&!o.noKinds.length;
  return o;
};
const SAY_T={
 ko:n=>`알겠어요. ${n}에 계신 것으로 바꿨어요.\n이제 여기를 기준으로 맛집과 가는 길을 알려 드릴게요.`,
 en:n=>`Got it. I've set your location to ${n}.\nI'll use it for nearby places and directions from now on.`,
 ja:n=>`わかりました。現在地を「${n}」に変更しました。\nこれからはここを基準に、お店や行き方をご案内します。`,
 zh:n=>`好的，已把您的当前位置改为“${n}”。\n之后会以这里为准，推荐附近的店和路线。`
};

/* ---------- 답하기: 질문이면 답만 남기고 일정은 그대로 ---------- */
const teamAnswerInfoBase=teamAnswer;
teamAnswer=function(tm,req,byAI){
  if(req.saidOnly&&lastR&&whereSaid(tm,req.said)){tm.prop=null;tm.log.push({steps:[{who:"lead",txt:(SAY_T[state.lang]||SAY_T.en)(whereName(req.said))}]});return}
  const k=req.info;
  if(!k||k==="free"||!lastR)return teamAnswerInfoBase(tm,req,byAI);
  tm.prop=null;
  if(k==="where"){infoWhereLog(tm,req);return}
  if(k==="ship"){ // 손님이 출항 시각을 따로 말했으면 그 시각 (js/18-team.js tm.dep)
    const I=infoT(),c=lastR.c;
    tm.log.push({steps:[{who:"guard",txt:(tm.dep!=null?I.shipSaid(hmD(tm.dep)):I.ship(c.name,hmD(c.dep)))+"\n"+I.shipBack(hmD(teamLimit()))}]});return;
  }
  // 남은 시간이 없어 코스가 비었으면: 이미 늦었으면 바로 출발하라고, 아니면 터미널로 가면 된다고
  const end=lastR.sim.end,none=!lastR.chosen.length&&["plan","why","next","walk"].includes(k);
  const I=infoT(),txt=none?(end>teamLimit()?teamT().over(hmD(end),hmD(teamLimit())):infoNextText(tm)):k==="wx"?teamWxText(req.raw||""):k==="plan"?[I.plan,infoPlanText(),I.change].join("\n"):k==="why"?[I.why,infoPlanText()].join("\n\n")
    :k==="next"?infoNextText(tm):k==="walk"?infoWalkText():infoGoText(tm,req);
  if(!txt)return "free"; // 이미 그곳에 있을 때 등
  tm.log.push({steps:[{who:"lead",txt}]});
};

/* ---------- AI 가이드에 연결하지 못했을 때 (한도 초과·서버 꺼짐) ----------
   "아직 잘 모르는 말이에요"는 손님 말을 못 알아들은 것처럼 보임 → 앱이 아는 소개는 답하고, 모르면 연결이 안 된다고 말함 (2026-12-17 제보) */
const INFO_OFF_T={
 ko:{off:"지금은 AI 가이드에 연결하지 못해 이 질문에 답할 수 없어요. 잠시 뒤에 다시 물어봐 주세요.\n날씨, 코스, 가는 길, 가까운 맛집은 지금도 알려 드릴 수 있어요. 급하면 관광통역안내 1330으로 전화하세요.",
  haenyeo:"해녀는 산소통 없이 바다에 잠수해 전복, 소라, 해삼 같은 해산물을 따는 여성이에요. 영도에서는 중리 해녀촌에서 해녀 문화를 만날 수 있어요."},
 en:{off:"I can't reach the AI guide right now, so I can't answer this one. Please try again in a moment.\nI can still help with the weather, your route, directions and places to eat nearby. If it's urgent, call the 1330 travel helpline.",
  haenyeo:"Haenyeo are women who dive without oxygen tanks to gather seafood such as abalone, conch and sea cucumber. In Yeongdo, you can experience haenyeo culture at Jungni Haenyeo Village."},
 ja:{off:"今はAIガイドにつながらず、この質問にはお答えできません。少し後でもう一度お試しください。\n天気、コース、行き方、近くのお店は今でもご案内できます。お急ぎの場合は観光通訳案内1330へお電話ください。",
  haenyeo:"海女（ヘニョ）は、酸素ボンベを使わずに海に潜り、アワビやサザエ、ナマコなどをとる女性です。影島では中里海女村で海女の文化に触れられます。"},
 zh:{off:"现在无法连接AI向导，暂时不能回答这个问题，请稍后再试。\n天气、路线、怎么去和附近的餐厅现在仍可以告诉您。如有急事，请拨打旅游咨询热线1330。",
  haenyeo:"海女是不带氧气瓶潜入海里，采集鲍鱼、海螺、海参等海产的女性。在影岛，可以到中里海女村体验海女文化。"}
};
function infoOffline(raw){
  const I=INFO_OFF_T[state.lang]||INFO_OFF_T.en,s=String(raw||""),L=state.lang;
  if(!INFO_DEF.test(s)&&!/どんな|怎么样|怎麼樣|什么地方|소개|설명|알려/.test(s))return I.off;
  let ids=[];try{ids=teamNames(s).map(x=>x.id)}catch(e){}
  const p=findPlace(ids[0]||infoNames(s)[0]||"");
  if(p&&p.d&&!/\d|얼마|입장료|요금|\bfee|price|料金|门票|多少/i.test(s))return `${teamName(p)}: ${p.d[L]||p.d.en}`;
  return /해녀|haenyeo|海女/i.test(s)?I.haenyeo:I.off;
}
