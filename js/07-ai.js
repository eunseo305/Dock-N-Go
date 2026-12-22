/* "AI에게 말로 물어보기": 자유 입력을 질문 답으로 바꾸기
   담당: ③ AI·동선 */

/* ---------- AI: read free text into the same answers the questions collect ---------- */
// " eat"은 앞에 빈칸이 있어야 잡힘 → great·weather·theater 속 "eat"은 음식이 아님 (2026-12-08). 찾는 글 앞에는 빈칸을 붙여 줌
const KW={
 // "한잔"은 뺌: "커피 한잔"도 음식으로 읽었음 (2026-12-08). 술 한잔은 MOOD_KW.drink가 잡아 moodMergeAI가 음식을 더함
 interests:{food:["해산물","음식","맛집","시장","먹","횟집","회에","회를","회랑","소주","맥주","막걸리","soju","beer","sashimi","刺身","ビール","焼酎","啤酒","烧酒","seafood","food"," eat","snack","breakfast","brunch","lunch","dinner","hungry","starving","starved","meat","market","restaurant","海鮮","グルメ","食","海鲜","美食","吃"],
  cafe:["카페","커피","cafe","café","coffee","カフェ","咖啡"],
  photo:["사진","인스타","photo","picture","instagram","写真","映え","拍照","打卡"],
  view:["바다","풍경","경치","등대","산책","탁 트인","확 트인","탁트인","등산","트레킹","sea","ocean","view","coast","stroll","lighthouse","sunset","노을","석양","夕日","夕焼け","日落","夕阳","hiking","hike","trekking","海","景色","绝景","海景","散歩","散步","灯台","ハイキング","登山","灯塔","徒步",
   "nature","trail","scenery","scenic","by the water","waterfront","seaside","beach","harbor","harbour","자연","自然"], // 2026-12-08: "We love nature and quiet trails"를 못 읽었음
  culture:["박물관","예술","문화","벽화","관광","museum","art","culture", // 관광: 2026-12-21 사용자 제보 "해산물, 카페, 관광"에 문화·예술이 안 들어감 ("관광지·관광 명소"는 아래 EN_WORD로 뺌)
   "history","historic","heritage","old building","역사","歴史","历史", // 2026-12-08: "history and old buildings"를 못 읽었음
   "博物館","アート","文化","艺术","博物馆"],
  activity:["액티비티","체험","짚라인","다누비","열차","낚시","어촌","activity","activities","zipline","zip line","train","fishing","adventur","exciting","thrill","adrenaline","アクティビティ","体験","ジップライン","釣り","活动","体验","滑索","钓鱼"],
  beauty:["쇼핑","화장품","뷰티","다이소","올리브영","올영","백화점","롯데","lotte","department store","百貨店","百货","daiso","olive young","shopping","cosmetic","beauty","ショッピング","コスメ","買い物","购物","美妆","化妆品",
   // 소품샵 (2026-12-21 사용자 요청 "소품샵, gift shop, lifestyle store, 동일한 일본어와 중국어는 쇼핑 선호도에 넣어")
   "소품샵","소품 샵","소품숍","소품 가게","소품가게","소품 상점","gift shop","lifestyle store","lifestyle shop","雑貨屋","雑貨店","ギフトショップ","ライフスタイルショップ","杂货店","雜貨店","礼品店","禮品店","生活用品店"]},
 // care(노약자): AI가 노약자라고 답해도 글에 이 말 중 하나가 없으면 믿지 않음 (askAI). "엄마·아빠"는 아이와 온 부모도 쓰는 말이라 넣지 않음
 comp:{care:["노약자","부모님","어르신","할머니","할아버지","할머님","할아버님","노인","못 걸","무릎","휠체어","거동","장애","어머니","아버지","노모","노부모","시부모","장모","지팡이","임신","임산부","유모차","다리가 불편","다리 불편","걷기 힘","걷기 어려","걷는 게 힘","걷는게 힘","parents","elderly","senior","grandparent","grandma","grandpa","can't walk","cannot walk","wheelchair","mobility","disab","walking stick","cane","pregnan","stroller","grandmother","grandfather","両親","高齢","歩けな","車椅子","障害","祖母","祖父","おばあ","おじい","杖","足が悪","父母","老人","长辈","走不","轮椅","残疾","行动不便","爷爷","奶奶","外公","外婆","拐杖","腿脚不便","妊娠","妊婦","ベビーカー","怀孕","孕妇","婴儿车"],
  family:["아이","애기","아기","아들","딸","유아","kid","child","son","daughter","toddler","baby","infant","teen","子ども","子供","孩子","小孩","赤ちゃん","幼児","宝宝","婴儿"],
  couple:["남편","아내","와이프","여자친구","남자친구","부부","커플","husband","wife","girlfriend","boyfriend","partner","couple","romantic","anniversary","honeymoon","신혼","기념일","ハネムーン","記念日","蜜月","纪念日","夫","妻","彼氏","彼女","夫妻","老公","老婆","情侣","男朋友","女朋友","男友","女友","未婚夫","未婚妻"],
  friends:["친구","friend","buddy","buddies","coworker","co-worker","bachelor","bachelorette","hen party","stag party","stag do","girls trip","girls' trip","girls’ trip","guys trip","guys' trip","guys’ trip","girls' night","boys trip","colleague","workmate","동료","同僚","同事","友","朋友","闺蜜","閨蜜","好友","死党","死黨","同学","同學"],fam:["가족","family","家族","家人",
   // 형제·친척 (2026-12-08: "Me, my sister and her husband"를 커플로 읽었음)
   "sister","brother","sibling","cousin","aunt","uncle","in-law","niece","nephew",
   // 아빠·엄마랑 (2026-12-04 사용자 요청: "아빠랑 …"인데 가족이 안 골라졌음). 노약자(배려)로는 보지 않음 — 아버지·어머니·부모님은 위 care
   // 영어 mom·dad는 moment 등에 섞여 잡혀서 "with/my …"로만
   "아빠","엄마","아버님","어머님","with dad","with mom","with my dad","with my mom","my father","my mother","my mom","father","mother","お父さん","お母さん","父親","母親","パパ","ママ","爸爸","妈妈","老爸","老妈","我妈","我媽","我爸","跟妈","和妈","跟爸","和爸","父母","兄弟","姐姐","妹妹","哥哥","弟弟","一家人","一家三口","一家四口"],solo:["혼자","alone","solo","myself","ひとり","一人","独自","自己","一个人","一個人"]},
 nat:{ja:["일본","japan","日本"],zh:["중국","china","中国"],tw:["대만","taiwan","台湾","台灣","臺灣","台北","臺北"],us:["미국","america","usa"],kr:["한국","korea","韓国","韩国"]}
};
// AI 답에 허용하는 값: 단어 찾기 목록(KW)의 키에서 만듦 → 목록을 따로 적지 않음
// other(나라 모름)·both(노약자+아이)는 단어로 찾는 값이 아니라 더함. 중계 서버(worker/src/values.js)와 같은지는 tests/ai-values.mjs가 확인
const AI_NAT=[...Object.keys(KW.nat),"other"],AI_COMP=[...Object.keys(KW.comp),"both"],AI_INTERESTS=Object.keys(KW.interests);
// 손님이 콕 집어 말한 곳: 이 말이 있으면 그 장소를 코스에 꼭 넣으려고 점수를 크게 올림 (09-engine.js score의 want)
// 장소 이름(괄호 앞 부분)을 그대로 말해도 잡힘
// 오뎅 = 어묵 = 삼진어묵 (2026-12-15 사용자 제보). 싫다고 하면 noFishCake가 삼진어묵을 뺌
const FISHCAKE_W=["어묵","오뎅","fish cake","fishcake","練り物","おでん","鱼糕","魚糕"];
const WANT=[
 [["시장","market","市場","市场"],["namhang","bongnae"]],
 [FISHCAKE_W,["samjin"]],
 [["해녀","haenyeo","海女"],["haenyeo"]],
 [["조개구이","clam","貝焼","烤贝"],["gamji"]]];
function wantIds(txt){
  const ids=new Set();
  for(const [words,list] of WANT)if(has(txt,words))list.forEach(id=>ids.add(id));
  for(const p of PLACES)for(const n of Object.values(p.name)){const k=n.split(/[(（]/)[0].trim().toLowerCase();if(k.length>1&&txt.includes(k))ids.add(p.id)}
  // 짧게 부르는 이름도 (2026-12-03: "태종대 넣어줘"가 "태종대 다누비열차"와 안 맞아 콕 집은 곳으로 안 잡혔음)
  // js/16c-custom-mood.js의 VISIT_ALIAS(태종대·흰여울·해녀촌 등). 맛집 이름("태종대짬뽕")은 지우고 찾음 → 짬뽕집을 말했는데 태종대가 잡히지 않게
  if(typeof VISIT_ALIAS!=="undefined"){
    let t2=txt;
    // 긴 이름(맛집, "다이소 영도대교점" 같은 장소 전체 이름)은 먼저 지움 → 그 안의 "태종대"·"영도대교"로 다른 곳이 잡히지 않게 (전체 이름은 위에서 이미 찾음)
    const full=[...(typeof FOOD!=="undefined"?FOOD.map(f=>f.n):[]),...PLACES.flatMap(p=>Object.values(p.name).map(n=>n.split(/[(（]/)[0].trim()))]
      .map(n=>n.toLowerCase()).filter(n=>n.length>1).sort((a,b)=>b.length-a.length);
    for(const n of full)t2=t2.split(n).join(" ");
    for(const [id,list] of Object.entries(VISIT_ALIAS))if(PLACES.some(p=>p.id===id)&&list.some(w=>t2.includes(w.toLowerCase())))ids.add(id);
  }
  return [...ids];
}
// AI가 아이 동반을 지어내지 않게: 글에 아이를 가리키는 말이 있을 때만 AI 답을 받아들임 (askAI, 김시은 95b4008)
/* 아이가 모두 열 살 이상이라고 한 글인지 → 짚라인(30kg부터)을 추천해도 됨 (2026-12-15 점검: 4살 아이가 있는데 짚라인이 들어갔음)
   나이를 말하지 않았거나 어린아이가 한 명이라도 있으면 false. js/09-engine.js score가 씀 */
const KID_SMALL=/아기|애기|유아|유모차|유치원|어린이집|초등|baby|babies|infant|toddler|stroller|preschool|kindergart|赤ちゃん|幼児|幼稚園|小学生|ベビーカー|宝宝|婴儿|幼儿|小学/i;
const KID_TEEN=/중학생|고등학생|중고생|십대|10대|\bteen(?:s|agers?|aged?)?\b|中学生|高校生|中高生|初中|高中/i;
const KID_AGE=/((?:\d{1,2}(?!\d)\s*(?:살|세|歳|才|岁)?\s*(?:,|、|，|&|~|-|and|or|to|이랑|랑|하고|와|과|と|和)?\s*){0,3})(\d{1,2})\s*-?\s*(?:살|세(?!대|기)|歳|才|岁|years?[\s-]*old|yrs?[\s-]*old|y\/?o\b)/gi;
function kidsBig(raw){
  const t=String(raw||"");
  if(KID_SMALL.test(t))return false;
  const ages=[...t.matchAll(KID_AGE)].flatMap(m=>[...(m[1].match(/\d+/g)||[]),m[2]]).map(Number).filter(n=>n<20);
  return ages.length?Math.min(...ages)>=10:KID_TEEN.test(t);
}
const KID_HINT=/아이|애기|아기|애들|아들|딸|자녀|어린이|유아|초등|유모차|\bkids?\b|child|\bsons?\b|daughter|baby|toddler|子ども|子供|息子|娘|赤ちゃん|孩子|小孩|儿子|女儿|宝宝/i;
// 부정한 노약자·아이 말은 지우고 읽음: "노약자 아이 없음", "아이는 없고", "no kids", "子供なし", "没有孩子" (2026-12-02 사용자 요청)
// - 뒤 8글자 안에 없·아니·안 와/왔·なし·いない·没有 등이 있으면 부정. 단 그 사이에 랑·하고·와·과·and·with·和·跟(다른 사람을 잇는 말)이 있으면 아님
//   ("부모님이랑 아이 없이" → 부모님은 그대로). 거리를 짧게 잡은 건 "아이 먹을 게 없어" 같은 글을 잘못 지우지 않으려고
// - 앞 12글자 안에 no·without·not with·没有·没带·不带·无 가 있으면 부정 (쉼표·마침표를 넘어가지는 않음)
const NEG_AFTER=/^(?:(?!랑|하고|와\s|과\s|\band\b|with|和|跟)[^.,!?;\n]){0,8}?(?:없|아니|안\s?(?:와|왔|오|데려)|なし|無し|いな|いません|没有|没)/;
const NEG_BEFORE=/(?:\bno\b|without|not with|没有|没带|不带|无)[^.,!?;\n]{0,12}$/;
let COMP_WORD_RE=null;
const KID_ADULT=/\b(?:adult|grown(?:[- ]?up)?)\s+(?:kids?|children|sons?|daughters?)\b|\b(?:kids?|children|sons?|daughters?)\s+(?:is|are)\s+(?:1[89]|[2-9]\d)\b|\b(?:kids?|children|sons?|daughters?)\s+(?:are|is)\s+(?:all\s+|now\s+)?(?:grown(?:[- ]?ups?)?|adults?)\b|(?:다 ?큰|성인|어른인|장성한)\s?(?:아이|애들|자녀|아들|딸)|(?:아이|애들|자녀|아들|딸)(?:들)?(?:은|는|이|가)?\s?(?:다\s?)?(?:컸|성인|어른)/gi;
// 중국어 "孩子已经上大学了"(다 큰 자녀)도 아이 동반이 아님 (2026-12-08 중국어, 위 KID_ADULT와 같은 규칙)
const ZH_KID_ADULT=/(?:孩子|小孩|儿子|女儿|兒子|女兒)(?:们|們)?(?:都|已经|已經|早就|也)*(?:上大学|上大學|读大学|讀大學|大学生|大學生|成年|长大|長大|工作|结婚|結婚)|(?:成年|长大|長大)(?:了)?的(?:孩子|小孩|儿子|女儿|兒子|女兒)/g;
function stripNegComp(txt){
  txt=String(txt).replace(ZH_KID_ADULT,m=>" ".repeat(m.length));
  if(!COMP_WORD_RE){
    const words=[...KW.comp.care,...KW.comp.family].map(w=>w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
    COMP_WORD_RE=new RegExp(words.join("|")+"|"+KID_HINT.source,"gi");
  }
  // 다 큰 자녀는 아이 동반이 아님 (2026-12-08: "My kids are adults now"를 아이 동반으로 읽었음)
  txt=txt.replace(KID_ADULT,m=>" ".repeat(m.length));
  // 남의 남편·아내는 내 커플이 아님 (2026-12-08: "Me, my sister and her husband"를 커플로 읽었음)
  txt=txt.replace(/\b(?:her|his|their|[a-z]+'s) (?:husbands?|wife|wives|partners?|boyfriends?|girlfriends?)\b/g,m=>" ".repeat(m.length));
  return txt.replace(COMP_WORD_RE,(m,i,s)=>
    NEG_AFTER.test(s.slice(i+m.length,i+m.length+12))||NEG_BEFORE.test(s.slice(Math.max(0,i-20),i))?" ".repeat(m.length):m);
}
// 다른 영어 낱말 속에 들어가기 쉬운 말은 낱말로 찾음 (2026-12-08: "a person alone"이 아이 동반으로, "start"가 문화로 읽혔음)
// son ≠ person·season, sea ≠ season·seat·search, art ≠ start·party, friend ≠ friendly
const EN_WORD={
 son:/(?:^|[^a-z])(?:grand|step)?sons?(?![a-z])/,
 sea:/(?:^|[^a-z])sea(?!son|t|rch|l|m|r|food|sick)/, // seasick ≠ 바다 경치 (2026-12-08)
 // food ≠ seafood 안의 food (2026-12-08: "Anything but seafood"가 음식 전체를 뺐음). foodie는 괜찮음
 food:/(?:^|[^a-z])food/,
 nature:/(?:^|[^a-z])nature/,
 teen:/(?:^|[^a-z])teen(?:s|ager|agers|age)?(?![a-z])/, // fifteen·canteen은 아님 (2026-12-08)
 stroll:/stroll(?!er)/, // stroller(유모차)는 산책이 아님 (2026-12-08) // signature 안의 nature는 아님
 // my mom and me (2026-12-08). moment·mommy 등과 섞이지 않게 my·with 뒤에서만
 "my mom":/\b(?:my|with) (?:mom|mum|mother|dad|father)(?![a-z])/,
 art:/(?:^|[^a-z])art(?:s|e|sy|ist[a-z]*|works?)?(?![a-z])/,
 friend:/(?:^|[^a-z]|(?:girl|boy)(?=friends))friend(?!ly)/, // girlfriend·boyfriend는 커플. 여럿(girlfriends)은 친구들
 girlfriend:/girlfriend(?!s)/,boyfriend:/boyfriend(?!s)/,
 // 2026-12-08: cane ≠ hurricane, baby ≠ baby octopus(산낙지), father·mother ≠ grandfather·grandmother
 cane:/(?:^|[^a-z])canes?(?![a-z])/,
 baby:/(?:^|[^a-z])bab(?:y|ies)(?![a-z])(?! (?:octopus|squid|shrimp|clams?|crabs?))/,
 father:/(?:^|[^a-z])father(?![a-z])/,
 mother:/(?:^|[^a-z])mother(?![a-z])/,
 "아기":/아기(?!자기)/, // 아기 ≠ 아기자기 (2026-12-08: "유모차 끌고 아기랑"을 아이 동반으로 못 읽었음)
 // couple ≠ "a couple of hours", 남의 남편·아내(her husband, his wife)는 내 커플이 아님 (2026-12-08)
 couple:/couple(?!\s+(?:of|hours?|hrs?|days?|minutes?|mins?|more|places|spots|stops))/,
 // 朋友는 男朋友·女朋友 안에도 있음 → 그 앞이 男·女면 친구로 치지 않음. 我妈·我爸는 我妈妈 안에도 있어서 괜찮음 (2026-12-08 중국어)
 "朋友":/(?:^|[^男女])朋友/,
 // "관광"은 문화·예술. "관광지·관광 명소·관광객"은 종류를 말하지 않은 부탁이라 아님 (아래 ANY_PLACE, 2026-12-20)
 "관광":/관광(?! ?(?:지|명소|스[팟폿]|객|코스|안내))/};
function has(txt,arr){return arr.some(w=>EN_WORD[w]?EN_WORD[w].test(txt):txt.includes(w.toLowerCase()))}
// 노약자 말 말고 누구랑 왔는지(친구·커플·혼자·가족·아이) 말만 찾음. 배려와 같이 쓰려고 (splitComp)
function compWho(raw){
  const txt=stripNegComp(String(raw||"").toLowerCase());
  if(has(txt,KW.comp.family))return "family";
  for(const k of ["friends","couple","solo","fam"])if(has(txt,KW.comp[k]))return k;
  return null;
}
/* 가게 이름 속 말은 관심사로 치지 않음 (2026-12-03 사용자 요청: "좋아한다보다는 희망사항으로 봐줘")
   "미피카페 갔다가 조개구이 먹을거야" → 미피카페에 가고 싶다는 것(콕 집은 곳)이지 카페를 좋아한다는 게 아님
   → 맛집·카페 목록(FOOD)의 이름을 지운 글로 관심사를 읽음. 미피카페는 js/16c-custom-mood.js courseFoodCands가 콕 집은 곳으로 코스에 넣음
   - 코스 장소(PLACES) 이름은 지우지 않음: "다이소"·"올리브영"처럼 이름 자체가 쇼핑 관심사 단어인 곳이 있어서 */
function stripShopNames(txt){
  if(typeof FOOD==="undefined")return txt;
  let out=txt.replace(/바다 ?상점/g," "); // 띄어 쓴 "바다 상점"도 가게 이름 (바다 풍경이 아님)
  // 코스 장소 중 카페·식당 등(쇼핑 아닌 곳)도: "모모스커피" → 커피(카페) 관심사로 치지 않음. 첫 낱말("모모스커피 영도 로스터리" → "모모스커피")도
  const placeNames=typeof PLACES==="undefined"?[]:PLACES.filter(p=>!p.shop&&!p.out&&!(p.tags||[]).includes("beauty"))
    .flatMap(p=>Object.values(p.name).map(n=>String(n).split(/[(（]/)[0].trim())).flatMap(n=>[n,n.split(/\s+/)[0]]).filter(n=>!/^(카페|caf[eé]|カフェ|咖啡)$/i.test(n)); // "카페 아게"의 첫 단어 "카페"는 가게 이름이 아님 (2026-12-15)
  const names=[...new Set(FOOD.flatMap(f=>[f.n,f.n.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,"")]).concat(placeNames))]
    .map(n=>n.toLowerCase()).filter(n=>n.replace(/\s/g,"").length>1).sort((a,b)=>b.length-a.length);
  for(const n of names)out=out.split(n).join(" ");
  return out;
}
// 글에서 가게 이름 속에만 나온 관심사 (예: "미피카페" → cafe)
function shopNameOnlyInterests(raw){
  const low=(raw||"").toLowerCase(),rest=stripShopNames(low);
  return Object.keys(KW.interests).filter(k=>has(low,KW.interests[k])&&!has(rest,KW.interests[k]));
}
// 풍경 단어(sea·海·view)가 들어 있지만 풍경 뜻이 아닌 말 (해산물·해녀·김·후기 등)
const VIEW_NOT=["seafood","sea food","sea urchin","海鮮","海鲜","海産","海产","海老","海胆","海苔","海女","review","interview"];
// 카페를 몇 곳까지 넣을지 (2026-12-08 사용자 요청: "두 곳", "카페투어" 같은 말을 알아듣기). 코스 짤 때 js/09-engine.js planWith가 씀
// - "카페 두 곳", "two cafes", "カフェを2軒", "两家咖啡店" → 말한 수 (최대 5) / "카페투어", "카페 여러 곳", "cafe hopping" → 3 / 말이 없으면 1
// - "카페랑 맛집 두 곳", "카페에서 두 시간"은 카페 개수로 보지 않음
// - "카페투어는 싫어요", "카페 말고", "no cafes" → 0 (카페를 넣지 않음, 2026-12-08 사용자 요청). "미피카페는 빼고"는 그 가게만 빼는 말이라 아님
const CAFE_TOUR=3,CAFE_MAX=5;
const CAFE_NUM={"한두":2,"두세":3,"서너":4,"한":1,"두":2,"세":3,"네":4,"다섯":5,one:1,two:2,three:3,four:4,five:5,"a couple of":2,"一":1,"二":2,"两":2,"三":3,"四":4,"五":5};
const CAFE_COUNT_RE=[
 /(?:카페|커피숍|커피집)(?:를|을|는|은|만|로)?\s?(?:딱|총|최소)?\s?(한두|두세|서너|한|두|세|네|다섯|[1-9])\s?(?:곳|군데|개|집|번)/,
 /(?:^|[.,!?\n])\s*(한두|두세|서너|한|두|세|네|다섯|[1-9])\s?(?:곳|군데|개|집|번)의?\s?(?:카페|커피숍|커피집)/,
 /\b(one|two|three|four|five|a couple of|[1-9])\s(?:(?!and\b|or\b|people\b|hours?\b)[a-z]+\s)?(?:caf[eé]s?|coffee (?:shop|house)s?)(?![a-z])/,
 /カフェ[をにはで]?\s?([一二三四五1-9])\s?(?:軒|つ|か所|カ所|ヶ所|箇所|店)/,
 /([一二三四五1-9])\s?(?:軒|つ|か所|カ所|ヶ所|箇所|店)の?カフェ/,
 /([一二两三四五1-9])\s?(?:家|个|间)咖啡/,
 /咖啡[店馆厅]([一二两三四五1-9])\s?(?:家|个|间)/];
const CAFE_TOUR_RE=/(?:카페|커피)\s?(?:투어|탐방|순례|여러|위주)|여러\s?(?:곳|군데|개)?의?\s?카페|caf[eé][\s-]?(?:tour|hop|crawl)|coffee (?:tour|crawl)|(?:several|many|multiple)\s(?:[a-z]+\s)?(?:caf[eé]s|coffee shops)|カフェ\s?(?:巡り|めぐり|ツアー|はしご)|咖啡(?:店|馆|厅)?(?:巡礼|之旅|探店)|(?:多|几)家咖啡/;
const CAFE_TOUR_NO=/^[^.,!?\n。！？]{0,8}?(?:싫|말고|빼|별로|안\s?(?:좋|해|하|가)|관심\s?없|したくな|苦手)/;
const CAFE_NO=[
 /(?:카페|커피숍|커피집)\s?(?:투어|탐방|순례)?\s?(?:같은\s?(?:곳|데|건|거))?(?:에는|에|엔|는|은|를|을|가|도)?\s?(?:너무|좀|정말|진짜)?\s?(?:(?:가기|하기)?\s?싫(?!어하지\s?않)|말고|빼(?!놓|먹)|제외|별로|안\s?(?:가|갈|좋아|땡|해|할|넣)|관심\s?없|필요\s?없|(?:가고|하고)\s?싶지\s?않|원하지\s?않)/,
 /(?:\bno|\bwithout|\bskip|\bavoid|\bhate|\bnot into|\bnot interested in|(?:don['’]?t|do not) (?:want|like|need)(?: to (?:go to|go|visit|do))?)\s(?:any\s|the\s)?(?:caf[eé]s?|coffee shops?)(?![a-z])/,
 /カフェ(?:巡り|めぐり|ツアー)?[はがをに]?(?:あまり)?(?:嫌|苦手|行きたくな|したくな|なし|抜き|以外|いらな|興味な)/,
 /(?:不想|不要|不喜欢|不去)(?:去|逛)?咖啡[店馆厅]/,
 /(?:除了|除去|不包括|别去|別去|不用去|不必去)\s?咖啡[店馆館厅廳]?/]; // "除了咖啡厅" = 카페 빼고 (2026-12-08 중국어)
// 커피가 싫다·못 마신다는 말도 카페를 넣지 않음. 카페·디저트를 따로 말했으면 아님. "아직 못 마셨어요"·"커피 말고 차"도 아님
const COFFEE_NO=/커피(?:는|은|를|을|도|가)?\s?(?:너무|잘|전혀|아예|정말|진짜)?\s?(?:싫(?!어하지\s?않)|별로|(?:안|못)\s?(?:마시|마셔|마십|먹|좋아)|끊)|(?:(?:don['’]?t|do not|can['’]?t|cannot|never) (?:like|drink|have|want)|\bhate|\bno|\bnot into)\s(?:any\s)?coffee(?! (?:shop|house))|コーヒー[はがを]?(?:嫌|苦手|飲めな|飲めませ|飲みませ|飲まな)|(?:不喝|不喜欢喝?|不能喝|不想喝|讨厌)咖啡(?![店馆厅])/;
function cafeCount(raw){
  // 가게 이름 속 "카페"("미피카페 싫어요")는 지우고, 카페가 싫다는 말인지 먼저 봄
  const own=(s=>typeof avoidStrip==="function"?avoidStrip(s):s)(stripShopNames(String(raw||"").normalize("NFKC").toLowerCase()));
  if(CAFE_NO.some(re=>re.test(own)))return 0;
  if(COFFEE_NO.test(own)){
    const rest=own.replace(COFFEE_NO," ");
    if(!has(rest,KW.interests.cafe)&&!(typeof moodsOf==="function"&&moodsOf(rest).includes("dessert")))return 0;
  }
  const txt=String(raw||"").normalize("NFKC").toLowerCase();
  for(const re of CAFE_COUNT_RE){const m=re.exec(txt);if(m)return Math.min(CAFE_MAX,CAFE_NUM[m[1]]||+m[1]||1)}
  const m=CAFE_TOUR_RE.exec(txt);
  if(!m||CAFE_TOUR_NO.test(txt.slice(m.index+m[0].length))||/(?:\bno|\bnot|don['’]?t want|without|不想|不要)[^.,!?\n]{0,8}$/.test(txt.slice(0,m.index)))return 1;
  return CAFE_TOUR;
}
// 계단이 힘들다는 말 → 노약자 말처럼 배려를 켬 (2026-12-08: "계단은 힘들어요"인데 계단 많은 흰여울 등이 코스에 들어갔음)
// "계단"만으로는 켜지 않음: "계단 사진", "계단 상관없어요", "계단 안 힘들어요", "no problem with stairs"는 아님
const STAIR_HARD=[
 /계단(?:(?!사진|상관|문제|괜찮|안\s?힘)[^.,!?\n]){0,12}?(?:힘들(?!지\s?(?:는|도)?\s?않)|힘든|힘듭|힘드|어려(?!움\s?없)|어렵(?!지\s?않)|불편(?!하지\s?않)|못\s?(?:올|오르|내려|가|걷|걸|다녀|다니|타)|싫|무서|없는|없이|없으면|없었으면|적은|말고|빼|피하|피해)/,
 /\b(?:no|avoid|without|(?:can['’]?t|cannot|can not)\s(?:do|climb|use|manage|handle|take|go up)|(?:trouble|difficulty|struggle)\swith)\s(?:(?!problem|issue|worr)[^.,!?\n]){0,12}?\bstair/,
 /\bstairs?\b(?:(?!\bnot\b|n['’]t\b|\bno\b)[^.,!?\n]){0,15}?\b(?:hard|difficult|tough|tiring|painful|a problem|too much)\b/,
 /階段(?:(?!写真|問題|大丈夫)[^。、！？.,!?\n]){0,10}?(?:(?:つら|辛|きつ)(?!くな)|苦手(?!じゃな|ではな)|大変(?!じゃな|ではな)|難し(?!くな)|無理|(?:上|登|のぼ)れ(?:な|ませ)|避け|[のが]ない|なし)/,
 /(?:楼梯|台阶)(?:(?!不累|不困难|不吃力)[^。，！？.,!?\n]){0,6}?(?:累|困难|吃力|不方便|不了|不动)/,
 /(?:不想|不能|不要|没有|避开|无法|不喜欢|(?:^|[^不])怕|爬不了|爬不动)[^。，！？.,!?\n]{0,4}?(?:楼梯|台阶)/];
// 걷기·다리가 힘들다는 말 → 계단처럼 배려를 켬 (2026-12-08 제보: "걷기힘들다"고 했는데 흰여울·헤일르를 추천)
// KW.comp.care 의 "걷기 힘"은 띄어쓰기까지 같아야 잡혀서 "걷기힘들어요"·"걷기가 힘들어요"·"다리가 아파요"를 놓쳤음
// "다리"는 영도대교 뜻도 있어서 아프다·불편하다가 바로 붙을 때만 봄 ("영도 다리가 예뻐요"는 아님)
const WALK_HARD=[
 // 보행기·목발·무릎·고관절 수술 (2026-12-08: "My partner uses a walker", "I just had knee surgery"를 못 읽었음). Walker Hill 같은 이름은 아님
 /\b(?:uses?|using|with|on|needs?) (?:a |her |his |my )?(?:walkers?|rollators?|walking frames?|crutch(?:es)?|mobility scooters?)\b|\brollator|\bcrutches\b|\b(?:knee|hip|leg|ankle|foot|back) (?:surgery|operation|replacement|injury)\b|\b(?:broken|broke|sprained|twisted|injured|hurt|bad) (?:my |her |his |a |an )?(?:leg|ankle|foot|hip)\b/,
 /(?:걷|걸어\s?다니|돌아\s?다니)(?:기|는\s?(?:게|것|거|건))?\s?(?:가|이|도|는|를)?\s?(?:너무|좀|많이|오래|잘|조금)?\s?(?:힘들|힘드|힘든|힘듦|어려|어렵|불편|싫|무리)/,
 // 오래 걷기 싫다는 영어 (2026-12-08: "Please no long walks"를 못 읽었음)
 /\bno (?:long|much|lots of|a lot of) walk(?:s|ing)?\b|\b(?:not|don'?t want to|do not want to|can'?t|cannot) walk (?:too |that |very )?(?:much|far|long)\b|\b(?:minimal|less|little|limited) walking\b|\bnot (?:too )?much walking\b/,
 /(?:다리|발|발목|무릎|허리)\s?(?:가|도|이|는)?\s?(?:너무|좀|많이|조금)?\s?(?:아프|아파|아픈|불편|안\s?좋)/,
 /hard to walk|difficult to walk|trouble walking|(?:can['’]?t|cannot) walk (?:much|far|long|a lot)|walking (?:is|was) (?:so |very |really )?(?:hard|difficult|tough|painful)|(?:gets?|getting) tired (?:easily|quickly|fast)|\btires? (?:easily|quickly)|nothing (?:too )?(?:strenuous|tiring|physical)/,
 // 무릎·다리 (2026-12-08: "my knees are bad"를 못 읽었음). "back"은 "back by 3pm"이 있어서 넣지 않음
 /\b(?:bad|weak|sore|painful|injured|sprained|aching) (?:knees?|legs?|feet|foot|hips?|ankles?)\b|\b(?:knees?|legs?|feet|hips?|ankles?) (?:are|is) (?:really |very |a bit |quite |kind of )?(?:bad|weak|sore|hurting|aching|painful|not (?:good|great))|\b(?:knees?|legs?|feet|hips?|ankles?) (?:hurt|ache)s?\b/,
 /歩くのが(?:つら|辛|大変|難し|苦手)|足(?:が|も)?(?:痛|悪)|膝が痛|走路(?:很|有点|比较)?(?:困难|吃力|累|辛苦)|不能走(?:太)?(?:多|远|久)|腿(?:很|有点)?(?:疼|痛|不好)/];
// 나이로 말한 어르신 (2026-12-08: "my 70-year-old father"를 못 읽었음). 70살 이상만
const OLD_AGE=/(?:^|[^\d])(?:[7-9]\d|1[01]\d)\s?-?\s?(?:years?|yrs?)\s?-?\s?old|\bin (?:his|her|their|my|our) (?:late |mid |early )?[7-9]0s\b|\baged? [7-9]\d\b|(?:^|[^\d])[7-9]0\s?(?:대|代|多岁)|(?:^|[^\d])[7-9]\d\s?(?:세|살|歳|岁)|\b(?:both|aged?|i'?m|i am|he'?s|she'?s|he is|she is|we'?re|we are|they'?re|they are|turning|turned) (?:about |around |over |almost |nearly )?[7-9]\d\b(?! ?(?:hours?|hrs?|minutes?|mins?|dollars?|usd|won|people|persons|km|%|percent))/;
// 2026-12-08: "both 72", "I'm 75"처럼 숫자만 쓴 나이도 (앞에 both·I'm·we are 등이 있고 뒤에 hours·minutes 등이 없을 때만)
// 어르신이어도 활동적이라고 하면 노약자 말·나이만으로는 배려를 켜지 않음 (2026-12-08: "seniors but very active and love hiking"인데 계단 많은 곳을 다 뺐음)
// 단 휠체어·지팡이·유모차·임신이나 걷기·계단이 힘들다는 말이 있으면 그대로 켬
const CARE_ACTIVE=/\b(?:are|is|'re|'s|stay|still|both|very|quite|pretty|really) (?:very |quite |pretty |still |really )?(?:active|fit|energetic|sporty|healthy|mobile)\b|\b(?:walks?|hikes?|walking|hiking) (?:a lot|well|fine|far|long distances|every (?:day|week)|daily|often|regularly)\b|\b(?:loves?|likes?|enjoys?) (?:hiking|walking|to walk|to hike)\b|잘 ?걸|건강하|정정하|활동적|元気|很健康|身体很好|很能走/;
const CARE_STRONG=["휠체어","wheelchair","車椅子","轮椅","장애","disab","cane","지팡이","walking stick","杖","拐杖","stroller","유모차","ベビーカー","婴儿车","pregnan","임신","임산부","妊娠","妊婦","怀孕","孕妇"];
// 걷기가 괜찮다는 마디는 노약자 말을 찾기 전에 지움 (2026-12-08: "걷기 힘들지 않아요"가 KW.comp.care 의 "걷기 힘"에 걸려 배려가 켜졌음)
const CARE_NOT=/(?:걷|걸어|다리)[^.,!?\n]{0,10}?(?:(?:지|진)\s?(?:는|도)?\s?않|괜찮|문제\s?없)/g;
// 이미 먹었다·안 먹어도 된다는 말을 지움 → 음식 관심사를 찾을 때만 씀 (2026-12-08: "점심은 먹었어요"인데 음식이 골라졌음)
// - 무엇을 먹었는지도 같이 지움("점심으로 해산물 먹었어요"). 먹고 싶다·좋아한다는 말은 넘어가지 않음
// - "못 먹었어요", "haven't eaten", "没吃"처럼 아직 안 먹은 건 음식을 찾는 말로 봄. "먹었으면 좋겠어요"도 지우지 않음
function stripAte(txt){
  return txt.replace(/(?:안|못)\s?먹었/g,"음식").replace(/(?:haven['’]?t|have not|hasn['’]?t|not)\s(?:yet\s)?eaten/g,"food").replace(/没有?吃/g,"美食")
    .replace(/(?:(?!싶|좋아|추천|맛집)[^.,!?\n]){0,15}(?:먹었(?!으면)|먹고\s?(?:왔|나왔|내렸)|안\s?먹어도|먹지\s?않아도)/g," ")
    // 배에서 먹는다·먹고 나간다는 말 (2026-12-15: "점심은 배에서 먹고 나가요"인데 음식이 골라짐). "배에서 내려서 먹어요"는 그대로 음식
    .replace(/(?:(?:점심|저녁|아침|밥|식사)[은는을도]?\s?)?(?:배|크루즈|선내)(?:\s?안)?에서(?:(?!내[려리릴린]|나[가와]|싶|[.,!?\n]).){0,10}?(?:먹(?:고|을|어|는|기)|식사)/g," ")
    .replace(/(?:(?!싶|좋아|추천|맛집)[^.,!?\n]){0,15}먹고\s?(?:나가|나갈|내려|내리|내릴|하선)/g," ")
    .replace(/(?:(?:昼|夕|朝)?(?:食|ご飯|ごはん|ランチ)[はをも]?)?(?:船|クルーズ)(?:の中|内)?で[^。、！？.,!?\n]{0,6}?(?:食べ|済ま|食事)/g," ")
    .replace(/(?:(?:午|晚|早)[饭餐])?(?:在)?(?:船|邮轮)上[^。，！？.,!?\n]{0,4}?(?:吃|用餐)/g," ")
    .replace(/\b(?:eat|have (?:lunch|breakfast|brunch|dinner))\sbefore\s(?:(?:we|i)\s)?(?:get(?:ting)?\soff|leav(?:e|ing)|disembark(?:ing)?|go(?:ing)?\sashore)/g," ")
    .replace(/\b(?:(?:we|i)['’]?ll\s|(?:we|i) will\s|going to\s|gonna\s)?(?:eat|have|having|eating)\s(?:(?:our\s|a\s)?(?:lunch|dinner|breakfast|brunch|food)\s)?(?:on|aboard|back on)\s(?:the\s)?(?:ship|boat)\b|\beat(?:ing)? on board\b/g," ") // "we'll eat on the ship" (2026-12-08)
    .replace(/already\s(?:had|ate|eaten)(?:(?!\bbut\b|\band\b|want|like|love)[^.,!?\n]){0,25}|(?:have|['’]ve|had)\s(?:just\s)?eaten/g," ")
    .replace(/(?:(?!たい|好き)[^。、！？.,!?\n]){0,12}(?:食べました|食べた(?!い|く|こと)|食べてき(?:まし|た(?!い))|食事?[はを]?済ま?|食べなくて)/g," ")
    .replace(/(?:(?!想|喜欢|推荐)[^。，！？.,!?\n]){0,8}(?:吃过(?!桥)|吃了|吃饱|吃完|不用吃)/g," ");
}
/* 관심 없다·안 해도 된다는 관심사는 고르지 않음 (2026-12-08 제보: "카페는 관심 없어요", "No shopping please"가 오히려 카페·쇼핑으로 읽혔음, 4개 언어 모두)
   - 관심사 단어 바로 앞(20글자 안 끝부분)에 no·not interested in·skip·不用·不要·对…没兴趣 등이 있거나,
     바로 뒤 10글자 안에 관심 없·안 해도·말고·빼고·싫·興味がない·しなくていい·いらない·不感兴趣 등이 있으면 그 단어를 지우고 읽음
   - 뒤쪽은 랑·하고·와·과·and·쉼표를 넘어가지 않음 → "카페랑 바다 말고"에서 카페는 그대로 원함 */
const INT_NEG_BEFORE=/(?:(?:^|[\s,])(?:no|not|without|skip|avoid|(?:not|n't|never) (?:interested in|into|a fan of)|(?:don'?t|do not|doesn'?t|does not) (?:(?:really|much|particularly) )?(?:need|want|like|care (?:about|for))|no need (?:for|to)|other than|except(?: for)?|instead of|anything but|anywhere but|not (?:really )?(?:big on|fond of)|(?:seen|had|done|visited|been to) enough(?: of)?|tired of|sick of)(?: (?:the|any|much|more))?|不想去|不要去|不用去|不想看|不去|不用去?|不要去?|不想去?|不需要|不喜欢|除了|没兴趣|不喝|不吃|不去|别去?|別去?)\s*$/; // 不想去博物馆 (2026-12-08)
const INT_NEG_AFTER=/^(?:(?!랑|하고|와\s|과\s|\band\b|&)[^.,!?;\n。！？、，]){0,10}?(?:관심 ?없|흥미 ?없|싶지 ?않|싶진 ?않|원하지 ?않|안 ?가고 ?싶|안 ?갈|안 ?해도|안 ?가도|안 ?봐도|안 ?마셔도|필요 ?없|별로|싫|좋아하(?:지|진) ?않|말고|빼고|빼 ?줘|빼 ?주|제외|안 ?좋아|안 ?땡|\bnot (?:needed|necessary|interested)|興味が?(?:な|あり?ませ)|しなくて|しなくても|(?:は|も)?(?:要|い)らな|以外|[はが]?苦手|[はが]嫌|抜き|はいいです|は結構|不感兴趣|没兴趣|没有兴趣|不用了?|就不|算了)/;
// and 도 (2026-12-08: "Skip the cafes and the market"). 앞 낱말의 복수형 s·es 는 넘어감
/* "음식과 카페는 가고 싶지 않아", "카페랑 음식이랑 박물관 말고"처럼 과·와·랑·하고·쉼표로 묶어 부정하면 묶은 관심사 모두 뺌
   (2026-12-14 사용자 제보 "음식과 카페는 가고 싶지 않아 라고 챗봇에 물어보니까 둘다 빼주는게 아니라 하나만 빼주네",
    사용자 요청 "어디어디어디 가고 싶지 않다고 하면 다 빼줘" → 예전 규칙 "카페랑 바다 말고 시장이면 카페는 원함"은 없앰)
   따로 말한 것은 그대로 ("카페 가고 싶은데 바다는 가고 싶지 않아" → 카페는 원함) */
const INT_AND_L=/^\s*(?:이?랑|와|과|하고|및|,)\s*$/;
const INT_OR_R=/^(?:e?s)?\s*(?:or|nor|and)\s+(?:the |any |much )?$/,INT_OR_L=/^(?:이?나|이든|든지?|や|とか|か|或者?|还是|or)\s*$/;
// "My husband doesn't like museums but I do" → 다른 사람이 싫어해도 나는 좋아하면 관심사 (2026-12-08)
const INT_BUT_YES=/^(?:e?s)?\s*,?\s*but (?:i|we|she|he|my [a-z]+|the kids?) (?:do|does|really do|love|like|want|am|are)\b/;
function stripNegInterest(txt){
  const cut=[],all=[];
  for(const arr of Object.values(KW.interests))for(const w of arr){
    const re=EN_WORD[w]?new RegExp(EN_WORD[w].source,"g"):null,k=w.toLowerCase();
    const hits=[];
    if(re){let m;while((m=re.exec(txt))){const s=m.index+m[0].search(/[a-z]/);hits.push([s,m.index+m[0].length]);if(!m[0].length)re.lastIndex++}}
    else{let i=txt.indexOf(k);while(i>=0){hits.push([i,i+k.length]);i=txt.indexOf(k,i+1)}}
    for(const [a,b] of hits)((INT_NEG_BEFORE.test(txt.slice(Math.max(0,a-20),a))&&!INT_BUT_YES.test(txt.slice(b,b+30)))||INT_NEG_AFTER.test(txt.slice(b,b+14))?cut:all).push([a,b]);
  }
  // "or"·"이나"로 이어진 관심사도 같이 뺌 (2026-12-08: "I don't care about shopping or art"에서 art는 남았음)
  // 앞 부정("no X or Y")은 뒤로, 뒤 부정("카페나 박물관은 관심 없어요")은 앞으로 번짐. 쉼표는 넘어가지 않음 ("no shopping, sea views please")
  for(let more=true;more;){more=false;
    for(let i=all.length-1;i>=0;i--){const [a,b]=all[i];
      if(cut.some(([c,d])=>(d<=a&&INT_OR_R.test(txt.slice(d,a)))||(b<=c&&(INT_OR_L.test(txt.slice(b,c))||INT_AND_L.test(txt.slice(b,c)))))){cut.push(all.splice(i,1)[0]);more=true}}}
  let out=txt;
  for(const [a,b] of cut)out=out.slice(0,a)+" ".repeat(b-a)+out.slice(b);
  return out;
}
// 관심 없다고 한 관심사 (2026-12-08: "not into coffee"인데 코스에 카페 3곳). js/16c-custom-mood.js가 그 종류 장소를 코스에서 뺌
// 음식은 "음식·맛집·먹다·food"처럼 음식 전체를 말할 때만 (2026-12-08: "Skip the market"으로 식당까지 다 빠지면 안 됨)
const NEG_FOOD_WORDS=["음식","맛집","먹","식사","food"," eat","meal","restaurant","breakfast","brunch","lunch","dinner","hungry","グルメ","食事","美食","吃"];
// 체험도 "액티비티·체험" 전체를 말할 때만 (2026-12-08: "skip the zipline"으로 어촌체험까지 빠지면 안 됨. 짚라인은 다녀온 곳처럼 따로 빠짐)
const NEG_GENERIC={food:NEG_FOOD_WORDS,activity:["액티비티","체험","activity","activities","アクティビティ","体験","活动","体验"]};
function negInterests(raw){
  const txt=stripShopNames(String(raw||"").toLowerCase()),rest=stripNegInterest(txt);
  return Object.keys(KW.interests).filter(k=>{const w=NEG_GENERIC[k]||KW.interests[k];return has(txt,w)&&!has(rest,w)});
}
// 빼 달라고 한 장소 말 (2026-12-08: "Skip the cafes and the market" → 시장). js/16c-custom-mood.js가 다녀온 곳처럼 뺌
function negWantIds(raw){
  const txt=String(raw||"").toLowerCase(),keep=wantIds(stripNegInterest(txt));
  return wantIds(txt).filter(id=>!keep.includes(id)||(id==="samjin"&&noFishCake(raw)));
}
// 어묵·오뎅이 싫다·못 먹는다는 말인지 (2026-12-15 사용자 제보: "오뎅 싫고 떡볶이 먹고 싶어"에 삼진어묵이 들어감.
// 분식을 원하면 "분식은 안 먹는 것"이 지워져서 삼진어묵까지 살아났음). 같은 글에서 원한다고도 했으면 아님
// 싫다는 말은 음식 쪽과 같은 규칙으로 읽음 (js/16c-custom-mood.js MOOD_NEG_*, "오뎅이랑 순대 싫어"처럼 묶은 말은 KO_*)
function noFishCake(raw){
  const txt=koSick(raw).toLowerCase().replace(/[‘’]/g,"'");let no=false;
  for(const w of FISHCAKE_W)for(const [a,b] of kwHits(txt,w)){
    const after=txt.slice(b),cl=after.split(KO_CLAUSE_RE)[0],m=KO_NEG_RE.exec(cl);
    const listed=m&&cl.search(KO_LIST_RE)===0&&!KO_WANT_RE.test(cl.slice(0,m.index));
    if(!(listed||MOOD_NEG_BEFORE.test(" "+txt.slice(Math.max(0,a-24),a))||MOOD_NEG_AFTER.test(after.slice(0,16))||INT_NEG_AFTER.test(after.slice(0,14))))return false;
    no=true;
  }
  return no;
}
// 술 말 바로 앞이나 뒤(같은 구절 안)에 마시는 단위(잔·병·glass·杯 등)가 있음: "소주 한 잔", "한 잔 술", "a glass of wine", "ビールを一杯", "一杯啤酒"
// 술은 "기술·미술·예술·입술" 등을 빼려고 js/16c-custom-mood.js MOOD_KW.drink와 같은 앞 글자 검사
const ALC_CUP=(()=>{
  const alc="(?:(?:^|[^기미수예마학무외입요])술|소주|맥주|생맥|막걸리|와인|사케|하이볼|칵테일|위스키|양주|고량주|beers?|soju|wines?|sake|whiske?y|cocktails?|highballs?|ビール|焼酎|ワイン|お酒|日本酒|啤酒|烧酒|葡萄酒|白酒|红酒)";
  const unit="(?:잔|병|cups?|glass(?:es)?|pints?|shots?|bottles?|杯)";
  return new RegExp(`${alc}[^.!?,，。、\\n]{0,8}${unit}|${unit}[^.!?,，。、\\n]{0,8}${alc}`);
})();
/* 술이 아닌 음료 + 잔: "주스 한 잔", "아메리카노 두 잔", "a cup of tea", "一杯奶茶", "ジュースを一杯" → 카페 (2026-12-22 사용자 요청
   "잔 앞에 소주·맥주·술 같은 알코올이 있으면 음식, 그 외의 음료는 다 카페로")
   - 한국어는 "음료 + 잔" 순서만 봄 ("소주 한 잔 하고 차 타고"의 차는 음료가 아님). 영·중은 "잔 + 음료" 순서도 봄
   - 물은 뺌 ("국물 한 잔"), 그냥 "한잔"은 예전처럼 술 (js/16c-custom-mood.js MOOD_KW.drink)
   - SOFT_KO는 js/16c-custom-mood.js KW_NOT_BEFORE도 씀 ("주스 한잔"의 한잔은 술이 아님) */
const SOFT_KO="커피|라떼|아메리카노|에스프레소|카푸치노|모카|콜드브루|녹차|홍차|말차|밀크티|버블티|아이스티|차|티|음료수?|주스|쥬스|에이드|스무디|프라페|쉐이크|셰이크|우유|두유|코코아|핫초코|초코|요거트|요구르트|식혜|수정과|콜라|사이다|탄산수?";
const SOFT_CUP=(()=>{
  const other="\\b(?:coffees?|lattes?|americanos?|espressos?|cappuccinos?|mochas?|teas?|juices?|lemonades?|ades?|smoothies?|(?:milk ?)?shakes?|milk|cocoa|hot chocolate|sodas?|cokes?)\\b|コーヒー|珈琲|ラテ|紅茶|お茶|抹茶|緑茶|ジュース|スムージー|ミルク|ココア|咖啡|拿铁|奶茶|茶|果汁|奶昔|牛奶|可可|饮料";
  const end="[^.!?,，。、\\n]{0,6}";
  return new RegExp(`(?:${SOFT_KO}|${other})${end}(?:잔|cups?|glass(?:es)?|杯)|(?:cups?|glass(?:es)?|杯)${end}(?:${other})`);
})();
// 잔 규칙: AI 답·고른 가게(picks)까지 다 합친 뒤 마지막에 맞춤 (askAI)
// - 술 + 잔만 있으면 카페를 뺌. AI가 고른 카페 가게(picks)로 카페가 다시 붙던 것도 (2026-12-22 제보 "어묵은 싫어 소주 한 잔 원해")
//   글에 카페·커피 말이나 디저트 말이 따로 있으면 그대로
// - 술 아닌 음료 + 잔이면 카페를 넣고, 글에 다른 음식 말이 없으면 음식(그리고 AI가 붙인 술·음식 메뉴)은 뺌
function cupRule(raw,res){
  const low=String(raw||"").toLowerCase(),alc=ALC_CUP.test(low),soft=SOFT_CUP.test(low);
  if(!alc&&!soft)return;
  const m=state.aiMood&&state.aiMood.text===raw?state.aiMood:null;
  const isCafe=n=>{const f=FOOD.find(x=>x.n===n);return !!f&&typeof myIsCafeFood==="function"&&myIsCafeFood(f)};
  const moods=s=>typeof moodsOf==="function"?moodsOf(s):[];
  if(soft&&!res.a.interests.includes("cafe"))res.a.interests.push("cafe");
  if(alc&&!soft&&!has(low,KW.interests.cafe)&&!moods(raw).includes("dessert")){
    res.a.interests=res.a.interests.filter(k=>k!=="cafe");
    if(m){m.picks=(m.picks||[]).filter(n=>!isCafe(n));m.moods=(m.moods||[]).filter(k=>k!=="dessert")}
  }
  if(soft&&!alc){
    const rest=low.replace(new RegExp(SOFT_CUP.source,"g")," ");
    const food=parseLocal(rest).a.interests.includes("food")||moods(rest).some(k=>k!=="view"&&k!=="dessert"&&MOOD_FOOD.includes(k));
    if(!food){
      res.a.interests=res.a.interests.filter(k=>k!=="food");
      if(m){m.moods=(m.moods||[]).filter(k=>k==="view"||k==="dessert");m.picks=(m.picks||[]).filter(isCafe)}
    }
  }
}
/* "○○ 좋아해" → ○○에 맞는 테마(관심사) (2026-12-15 사용자 요청)
   - LIKE_KW: 위 KW.interests에 없는 말. 짧아서 다른 말에 섞이기 쉬운 말(산·꽃·옷)도 있어 좋아한다고 할 때만, 낱말 하나로 떨어져 있을 때만 봄
   - KW.interests 말도 좋아한다고 했으면, AI가 다른 테마만 답해도 더함 ("한식 좋아하고 박물관도 좋아해"에 AI가 음식만 답하는 경우)
   - 음식 이름(한식·회 등)은 js/16c-custom-mood.js moodMergeAI가 음식을 더함 */
const LIKE_KW={food:["족발","만두","파전","부침개","떡","과일","dumplings","餃子","饺子"],
 cafe:["라떼","아메리카노","에스프레소","홍차","녹차","말차","latte","espresso","紅茶","抹茶","奶茶"],
 photo:["셀카","스냅","인생샷","인증샷","selfies","自撮り","自拍"],
 view:["야경","해변","바닷가","전망","걷기","걷는","공원","숲","산","꽃","꽃구경","일출","힐링","night views","parks","forests","walking","夜景","公園","公园","花"],
 culture:["전시","전시회","미술","미술관","그림","갤러리","유적","유적지","공연","음악","건축","책","서점","exhibitions","galleries","paintings","architecture","music","美術","展示","美术","展览","音楽","音乐","建築","建筑"],
 activity:["스릴","레저","놀이기구","운동","스포츠","모험","서핑","수영","케이블카","sports","surfing","swimming","スポーツ","运动","運動","冒险"],
 beauty:["옷","패션","향수","액세서리","악세사리","clothes","fashion","perfume","ファッション","服","衣服","时尚","香水"]};
const LIKE_AFTER=/좋아|좋다|좋고|좋습|좋음|사랑해|사랑하|즐겨|최애|好き|大好/g,LIKE_BEFORE=/\b(?:like|love|enjoy|prefer)\b|喜欢|喜歡|喜爱/g;
// 한글 낱말 뒤에 붙어도 되는 말: 토씨, "보는·하는·찍는·구경"
const LIKE_TAIL=/^(?:들)?(?:이?랑|하고|와|과|이|가|은|는|을|를|도|만|거|것|걸)?(?:$|[^가-힣]|좋아|사랑|보[는기]|하[는기]|찍[는기]|타[는기]|구경|감상)/;
// 좋아한다는 말이 가리키는 부분만: 한국어·일본어는 그 말 앞, 영어·중국어는 그 말 뒤 (문장 안에서)
function likeSegs(txt){
  const out=[];
  for(const s of txt.split(/[.!?\n。！？]|\bbut\b|但是|는데|지만/)){
    let from=0;
    for(const m of s.matchAll(LIKE_AFTER)){
      const end=m.index+m[0].length;
      if(!/(?:안|못) ?$/.test(s.slice(0,m.index))&&!/^하(?:지|진) ?않/.test(s.slice(end))&&!/^(?:じゃ|では)な/.test(s.slice(end)))out.push(s.slice(from,m.index));
      from=end;
    }
    for(const m of s.matchAll(LIKE_BEFORE))if(!/(?:not|n['’]t|never|不|would|['’]d)(?: really)? ?$/.test(s.slice(0,m.index)))out.push(s.slice(m.index+m[0].length));
  }
  return out;
}
function likeThemes(raw){
  const txt=stripShopNames(String(raw||"").toLowerCase()),out=new Set(),segs=likeSegs(txt);if(!segs.length)return [];
  const said=parseLocal(String(raw)).a.interests;
  for(const seg of segs){
    const kept=" "+stripNegInterest(seg);
    for(const k of said)if(has(kept,KW.interests[k]))out.add(k);
    for(const [k,list] of Object.entries(LIKE_KW))for(const w of list){
      const ko=/[가-힣]/.test(w),en=/[a-z]/.test(w);
      for(let i=seg.indexOf(w);i>=0;i=seg.indexOf(w,i+1)){
        const before=seg.slice(0,i),after=seg.slice(i+w.length);
        if(ko&&(/[가-힣]$/.test(before)||!LIKE_TAIL.test(after)))continue;
        if(en&&(/[a-z]$/.test(before)||/^[a-z]/.test(after)))continue;
        if(INT_NEG_AFTER.test(after)||INT_NEG_BEFORE.test(before))continue;
        out.add(k);
      }
    }
  }
  return [...out];
}
/* "노을 맛집"·"사진 맛집"은 먹는 곳이 아니라 그게 좋은 곳 → "맛집"을 "명소"로 바꿔 읽음 (2026-12-15 사용자 제보: 노을 맛집인데 음식이 골라짐)
   맛집 바로 앞말이 먹을 수 없는 것(SPOT_THING)일 때만. "영도 맛집"·"현지인 맛집"·"해산물 맛집"·"노을 보고 맛집"은 그대로 음식. "리뷰 맛집"의 뷰는 아님 */
const SPOT_THING="노을|석양|일몰|일출|야경|풍경|경치|전망|바다|오션|사진|포토 ?(?:존|스[팟폿])?|인생 ?[샷컷]|인스타|감성|분위기|벚꽃|단풍|꽃구경|산책|드라이브|힐링|체험|액티비티|[짚집]라인|쇼핑|소품";
const SPOT_RE=new RegExp("((?:"+SPOT_THING+"|(?:^|[^리])뷰)(?:이|가|은|는)?\\s*(?:(?:찐|진짜|최고|숨은|대표|유명한?)\\s*)?)맛 ?집","g");
const spotWord=raw=>String(raw||"").replace(SPOT_RE,"$1명소");
function parseLocal(raw){
  let txt=spotWord(raw).toLowerCase();const out=blankA();
  const ship=CRUISES.find(c=>txt.includes(c.name.toLowerCase())||txt.includes((c.name.split(" ")[1]||c.name).toLowerCase()));
  CRUISES.forEach(c=>{txt=txt.split(c.name.toLowerCase()).join(" ")});
  txt=stripNegComp(txt); // "노약자 아이 없음" → 노약자·아이로 잡지 않음
  const itxt=stripNegInterest(stripShopNames(txt)); // 가게 이름 속 "카페" 등은 관심사로 안 침 (위 stripShopNames), 관심 없다는 관심사도 (위 stripNegInterest)
  const ftxt=(" "+stripAte(itxt)).replace(/[^a-z]eat/g," eat"); // "점심은 먹었어요"의 "먹"은 음식 관심사로 안 침
  for(const [k,arr] of Object.entries(KW.interests))if(has(k==="food"?ftxt:itxt,arr))out.interests.push(k);
  if(SOFT_CUP.test(itxt)&&!out.interests.includes("cafe"))out.interests.push("cafe"); // "주스 한 잔" → 카페 (위 SOFT_CUP)
  // 풍경(view) 단어 "sea"·"海"는 해산물(seafood·海鮮·海鲜) 안에도 들어 있어서, 해산물만 말해도 바다 풍경이 같이 골라졌음
  // (2026-12-04 사용자 요청: "음식이랑 풍경이 선택됐어, 풍경은 왜?") → 아래 단어를 빼고도 풍경 단어가 있을 때만 풍경
  if(out.interests.includes("view")&&!has(VIEW_NOT.reduce((s,w)=>s.split(w).join(" "),itxt),KW.interests.view))out.interests=out.interests.filter(k=>k!=="view");
  const ctxt=txt.replace(CARE_NOT," "); // 걷기 괜찮다는 마디를 지운 글 (위 CARE_NOT). 노약자 말을 찾을 때만 씀
  const active=CARE_ACTIVE.test(ctxt)&&!has(ctxt,CARE_STRONG); // 활동적인 어르신 (위 CARE_ACTIVE)
  if(STAIR_HARD.some(re=>re.test(txt))||WALK_HARD.some(re=>re.test(ctxt))||(OLD_AGE.test(txt)&&!active))out.comp="care";
  for(const [k,arr] of Object.entries(KW.comp))if(!out.comp&&(k==="care"?!active&&has(ctxt,arr):has(txt,arr)))out.comp=k;
  // 건강한 어르신과 왔으면 배려 없이 가족 (2026-12-08: "부모님 모시고 왔는데 두 분 다 건강하세요"가 누구랑을 못 골랐음)
  if(!out.comp&&active&&has(ctxt,KW.comp.care))out.comp="fam";
  if(out.comp==="care"&&has(txt,KW.comp.family))out.comp="both"; // 노약자와 아이가 함께면 둘 다
  for(const [k,arr] of Object.entries(KW.nat))if(!out.nat&&has(txt,arr))out.nat=k;
  out.want=wantIds(stripNegInterest(txt)).filter(id=>id!=="samjin"||!noFishCake(txt)); // "Skip the market"의 market은 콕 집은 곳이 아님 (2026-12-08), "어묵 싫어요"의 어묵도
  // 중국어 "韩国料理"의 韩国은 국적이 아님: 韩国·韓國은 "我是韩国人", "从韩国来"일 때만 국적 (한국어·영어로 쓴 국적은 그대로, 2026-12-08)
  // 빈 값이면 화면 언어로 채움 (fillDefaults)
  if(out.nat==="kr"){
    const low=String(raw||"").toLowerCase(),other=KW.nat.kr.filter(w=>!ZH_KR_WORD.test(w));
    if(ZH_KR_WORD.test(low)&&!ZH_KR_ME.test(low)&&!has(low,other))out.nat=null;
  }
  return {a:out,ship:ship?ship.id:null,note:""};
}
const ZH_KR_WORD=/韩国|韓國|韓国/,ZH_KR_ME=/(?:我是|我们是|我們是|来自|來自|从|從)韩国|(?:我是|我们是|我們是|来自|來自|从|從)韓國|韩国人|韓國人|韓国人/;
// 필수 아닌 항목(나라)만 기본값으로 채움. 날씨는 글에서 읽지 않고 기상청 예보로 정함(15-weather.js, 예보 없으면 맑음으로 계산). 필수(누구랑 comp·크루즈 ship·관심사 interests)는 비워 두고 추가 질문으로 물어봄
function fillDefaults(a){
  const byLang={ko:"kr",ja:"ja",zh:"zh",en:"us"};
  return {nat:a.nat||byLang[state.lang],comp:a.comp||null,care:!!a.care,interests:a.interests&&a.interests.length?a.interests:[],weather:null,want:a.want||[],hours:a.hours||null};
}
// 꼭 알아야 하는 것 = 질문 화면의 질문(QUESTIONS). 그중 글에서 못 알아낸 것만 골라냄 (순서 = 질문 순서)
function aiMissing(){return QUESTIONS.filter(k=>!qFilled(k))}
// Cloudflare 중계 서버 주소 (worker/ 폴더를 배포하면 나오는 https://yeongdo-ai.<계정>.workers.dev). 비워 두면 단어 찾기만 씀
const AI_PROXY="https://yeongdo-ai.yeongdoroot.workers.dev/";
// AI가 가게를 직접 고르게 넘기는 맛집 목록 (2026-12-03 사용자 요청: 메뉴마다 라벨링하지 않게)
// 이름 · 분류 · 소개만 넘김. AI는 "횟집이면 매운탕도 판다" 같은 상식으로 고름 → picks (js/16c-custom-mood.js가 씀)
function aiFoodList(){
  const one=s=>String(s||"").replace(/[\r\n|"]/g," ").trim();
  return FOOD.slice(0,80).map(f=>({n:one(f.n).slice(0,40),c:one(FT.ko.cat[f.c]||f.c).slice(0,20),d:one(f.d).slice(0,80)})).filter(f=>f.n);
}
async function askProxy(raw){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{
    const r=await fetch(AI_PROXY,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,
      body:JSON.stringify({text:raw.slice(0,500),lang:state.lang,ships:CRUISES.map(c=>({id:c.id,name:c.name})),foods:aiFoodList()})});
    return r.ok?await r.json():null;
  }catch(e){return null}finally{clearTimeout(tm)}
}
// "유명한 곳·가볼 만한 곳·관광지 추천"처럼 종류를 말하지 않은 부탁 (2026-12-20 사용자 제보: "영도에서 유명한 곳 알려줘"에 AI가 문화·예술을 골랐음)
// "유명한 카페·유명한 전시"처럼 종류가 붙은 말은 해당하지 않음. 이때 관심사는 글에 있는 말만 쓰고, 없으면 질문 화면에서 직접 고르게 함
const ANY_PLACE=new RegExp([
  "(?:유명한|유명|인기 ?있는|인기 ?많은|인기|가 ?볼 ?만한|갈 ?만한|볼 ?만한|구경할(?: ?만한)?|좋은|추천) ?(?:곳|데|장소|관광지|명소|여행지|스팟)","관광지|명소|가 ?볼 ?만한|핫플",
  "\\b(?:famous|popular|best|top|nice|good|must[- ](?:see|visit)|recommended) (?:places?|spots?|sights?|attractions?|things)\\b","\\b(?:sightseeing|tourist (?:spots?|attractions?|places?)|must[- ]sees?|places to (?:go|visit|see))\\b",
  "(?:有名な|人気の(?:ある)?|おすすめの?) ?(?:場所|所|ところ|スポット|観光地)","観光地|観光スポット|名所",
  "(?:有名|著名|热门|熱門|好玩|推荐|推薦)的?(?:地方|景点|景點)","景点|景點"].join("|"),"i");
async function askAI(){
  const raw=(state.aiText||"").trim();
  if(!raw||state.aiBusy)return;
  // "흰여울 빼고", "빨간등대는 갔었어"처럼 빼 달라는 장소 이름은 글에서 지우고 읽음 (js/16c-custom-mood.js)
  // → 그 이름(흰여울"문화"마을)으로 관심사·콕 집은 장소가 잡히지 않게
  const txt=spotWord(typeof avoidStrip==="function"?avoidStrip(raw):raw); // "노을 맛집" → "노을 명소" (AI에도 이렇게 보냄)
  state.aiBusy=true;state.aiMsg="";render();
  let res=null,j=null;
  // 글자(한글·영어·일본어·중국어 등)가 하나도 없고 숫자·기호뿐이면 AI에게 묻지 않음.
  // AI가 뜻 없는 글을 받으면 예시 답(노약자·음식)을 그대로 따라 하기 때문. 단어 찾기만 하고 빠진 건 질문으로 물어봄
  const hasWord=/\p{L}/u.test(raw);
  if(!hasWord)res=parseLocal(txt);
  // AI는 Cloudflare 중계 서버(worker/)의 Workers AI 하나만 씀. 프롬프트도 worker/src/index.js buildMessages 한 곳에만 있음
  // (2026-12-07 사용자 요청: claude.ai 아티팩트용 sampleFn 경로와 따로 놀던 프롬프트 복사본을 지움)
  if(AI_PROXY&&hasWord)j=await askProxy(txt);
  if(j&&typeof j==="object"){
    const ok=(v,list)=>list.includes(v)?v:null;
    res={a:{nat:ok(j.nat,AI_NAT),comp:ok(j.comp,AI_COMP),
      interests:Array.isArray(j.interests)?j.interests.filter(v=>AI_INTERESTS.includes(v)):[],weather:null},
      ship:ok(j.ship,CRUISES.map(c=>c.id)),note:typeof j.note==="string"?j.note.slice(0,200):"",
      moods:Array.isArray(j.moods)?j.moods:[], // 먹고 싶은 것(파스타·일식·국밥 등). 16c-custom-mood.js moodMergeAI가 검사해서 씀
      picks:Array.isArray(j.picks)?j.picks:[]}; // AI가 고른 맛집 이름. moodMergeAI가 목록에 있는 이름만 남김
    // AI가 놓친 건 단어 찾기 결과로 채움. 노약자·아이는 단어로 잡히면 AI 답에 더해 줌 (안전 쪽으로)
    const loc=parseLocal(txt);
    // AI가 뜻 없는 글("ㅋㅋㅋ", "ㅏㅓㅗ", "뷁" 등)을 받으면 중계 서버(worker/)의 예시 답(노약자+음식)을 그대로 따라 함.
    // 답이 예시와 같은데 글에 노약자·음식 단어가 없으면 그 답(동행·관심사·한마디)을 버리고 질문 화면에서 직접 고르게 함
    if(res.a.comp==="care"&&res.a.interests.length===1&&res.a.interests[0]==="food"&&!hasCare(loc.a.comp)&&!loc.a.interests.includes("food")){
      res.a.comp=null;res.a.interests=[];res.note="";res.moods=[];res.picks=[];
    }
    const lc=loc.a.comp,ac=res.a.comp;
    if(!res.a.nat)res.a.nat=loc.a.nat;
    if(!ac)res.a.comp=lc;
    // AI가 "가족"을 아이 동반(family)으로 착각한 경우: 아이 단어가 없으면 단어 찾기 결과(그냥 가족 fam / 노약자 care)로
    else if(ac==="family"&&(lc==="fam"||lc==="care"))res.a.comp=lc;
    else if(lc==="both"||(hasCare(lc)&&hasKids(ac))||(hasKids(lc)&&hasCare(ac)&&ac!==lc))res.a.comp="both";
    else if(hasCare(lc)&&!hasCare(ac))res.a.comp=lc;
    else if(hasKids(lc)&&!hasKids(ac)&&!hasCare(ac))res.a.comp=lc; // AI가 가족(fam)·커플 등으로 봤어도 아이가 보이면 아이 동반
    // AI가 노약자(care·both)라고 해도 글에 노약자 말(KW.comp.care)이 없으면 믿지 않음 (2026-12-02 사용자 요청)
    // 중계 서버(worker/)의 예시 답이 노약자라서, 애매한 글이면 AI가 예시를 따라 노약자를 고르는 일이 잦았음.
    // 그럴 땐 단어 찾기 결과를 씀 (아이 말이 있으면 family, 없으면 친구·가족 등, 아무것도 없으면 null → "누구랑" 질문으로 직접 고름)
    if(hasCare(res.a.comp)&&!hasCare(lc)){
      res.a.comp=lc||null;
      res.note=""; // 노약자를 가정하고 쓴 AI 한마디도 버림
    }
    // 아이 동반(family·both)도 글에 아이 말이 있을 때만 (김시은 95b4008). 노약자+아이(both)면 노약자만 남김, 아니면 단어 찾기 결과(없으면 질문으로)
    if(hasKids(res.a.comp)&&!(hasKids(loc.a.comp)||KID_HINT.test(stripNegComp(raw.toLowerCase())))){
      res.a.comp=res.a.comp==="both"?"care":(loc.a.comp&&!hasKids(loc.a.comp)?loc.a.comp:null);
      res.note=""; // 아이를 가정하고 쓴 AI 한마디도 버림
    }
    // AI가 쇼핑·뷰티(beauty)를 지어내면 영도 밖 백화점까지 코스에 들어감 ("비건 식당 알려줘" → beauty, 2026-12-03)
    // → 노약자처럼, 글에 쇼핑 말(KW.interests.beauty)이 있을 때만 받아들임
    if(res.a.interests.includes("beauty")&&!loc.a.interests.includes("beauty"))res.a.interests=res.a.interests.filter(k=>k!=="beauty");
    // AI도 "미피카페"를 보고 카페 관심사·디저트를 넣음 → 가게 이름 속에만 있는 관심사는 뺌 (희망사항으로 봄, stripShopNames)
    const nameOnly=shopNameOnlyInterests(txt);
    if(nameOnly.length){
      res.a.interests=res.a.interests.filter(k=>!nameOnly.includes(k));
      // 카페 이름만 말했으면 AI가 붙인 디저트도 뺌. 글에 디저트 말(케이크·빵 등)이 따로 있으면 그대로 (js/16c-custom-mood.js MOOD_KW)
      const dessertWord=typeof MOOD_KW!=="undefined"&&MOOD_KW.dessert.some(w=>kwHits(stripShopNames(txt.toLowerCase()),w).length);
      if(nameOnly.includes("cafe")&&!dessertWord)res.moods=res.moods.filter(k=>k!=="dessert");
    }
    // "노을 맛집"처럼 먹는 곳이 아닌 맛집만 말했으면 AI가 음식을 골라도 뺌 (spotWord)
    if(spotWord(raw)!==raw&&!loc.a.interests.includes("food")&&!moodsOf(txt).some(k=>k!=="view")){res.a.interests=res.a.interests.filter(k=>k!=="food");res.picks=[]}
    // "배에서 먹어요"·"먹고 왔어요"만 말했으면 AI가 음식을 골라도 뺌 (stripAte, 2026-12-15)
    {const low=txt.toLowerCase(),left=stripAte(low);
      if(left!==low&&!loc.a.interests.includes("food")&&!moodsOf(left).some(k=>k!=="view"&&k!=="dessert")){res.a.interests=res.a.interests.filter(k=>k!=="food");res.moods=res.moods.filter(k=>k==="view"||k==="dessert");res.picks=[]}}
    // 관심 없다고 한 관심사는 AI가 골라도 뺌 (2026-12-08: "not into coffee", "Anything but museums")
    {const ni=negInterests(txt);if(ni.length)res.a.interests=res.a.interests.filter(k=>!ni.includes(k))}
    // "소주 한 잔"처럼 술 옆의 잔·병·glass·杯는 카페가 아님 → AI가 카페·디저트를 넣어도 뺌 (2026-12-22 사용자 제보)
    // 글에 카페·커피 말(KW.interests.cafe)이나 디저트 말이 따로 있으면 그대로 ("커피 한 잔", "소주 한 잔 하고 카페도")
    if(ALC_CUP.test(txt.toLowerCase())&&!loc.a.interests.includes("cafe")&&!moodsOf(txt).includes("dessert")){
      res.a.interests=res.a.interests.filter(k=>k!=="cafe");res.moods=res.moods.filter(k=>k!=="dessert");
    }
    // 글에 그대로 쓴 관심사 말(KW.interests)은 AI가 빠뜨려도 더함 (2026-12-21 사용자 제보: "가족여행, 해산물, 카페, 관광"에 AI가 음식만 답해 카페·문화가 빠짐)
    for(const k of loc.a.interests)if(!res.a.interests.includes(k))res.a.interests.push(k);
    // 종류를 말하지 않은 부탁이면 AI가 짐작한 관심사는 버림. 음식·카페 말도 없으면 AI가 고른 메뉴·가게도 버림 (그걸로 음식·카페 관심사가 붙음)
    if(ANY_PLACE.test(txt)){
      const keep=res.a.interests.filter(k=>loc.a.interests.includes(k));
      if(keep.length<res.a.interests.length)res.note=""; // 지어낸 관심사로 쓴 AI 한마디도 버림
      res.a.interests=keep;
      if(!loc.a.interests.some(k=>k==="food"||k==="cafe")){res.moods=[];res.picks=[]}
    }
    if(!res.a.interests.length)res.a.interests=loc.a.interests;
    res.a.want=loc.a.want; // 콕 집은 장소는 AI 답과 상관없이 단어로 찾음
    if(!res.ship)res.ship=loc.ship;
  }
  if(!res){res=parseLocal(txt);state.aiMsg=t().ai_fail}
  // 원하는 코스 길이(분). "2~3시간" → 180. 못 찾으면 null (js/07b-ai-hours.js)
  res.a.hours=typeof parseHours==="function"?parseHours(raw):null;
  // AI가 읽은 먹고 싶은 것을 단어 찾기 결과에 더함 (js/16c-custom-mood.js). 음식·디저트를 말했으면 관심사에도 음식·카페를 넣음
  if(typeof moodMergeAI==="function")for(const k of moodMergeAI(raw,res.moods,res.picks))if(!res.a.interests.includes(k))res.a.interests.push(k);
  // 소품샵·기념품을 말했으면 바다상점을 콕 집은 곳으로 (js/16c-custom-mood.js souvAsk. 미피카페는 courseFoodCands가 넣음)
  if(typeof souvAsk==="function"&&souvAsk(raw))res.a.want=[...new Set([...(res.a.want||[]),...SOUV_PLACES])];
  // "○○ 좋아해" → ○○에 맞는 테마를 더함 (위 likeThemes)
  for(const k of likeThemes(txt))if(!res.a.interests.includes(k))res.a.interests.push(k);
  cupRule(raw,res);
  // 카페가 싫다고 했으면 카페 관심사도 뺌 (AI가 넣었어도)
  if(cafeCount(raw)===0)res.a.interests=res.a.interests.filter(k=>k!=="cafe");
  // 누구랑 + 배려로 나눔 (js/06-app.js splitComp). "휠체어 탄 친구랑" → 친구 + 배려, "부모님 모시고" → 가족(어른끼리) + 배려
  {const sp=splitComp(res.a.comp,compWho(txt));res.a.comp=sp.comp;res.a.care=sp.care}
  state.a=fillDefaults(res.a);
  state.ship=res.ship;
  state.aiNote=res.note||"";
  state.aiBusy=false;state.rating=0;state.fbSent=false;state.resTab="map";
  // 필수 내용이 다 있으면 바로 결과, 빠졌으면 빠진 질문만 이어서 물어봄
  const miss=aiMissing();
  state.aiFollow=miss.length?miss:null;
  state.screen=miss.length?"q":"result";
  render();
  // 글에서 노약자 동반을 알아챘으면, 질문에서 고를 때처럼 어떤 점을 배려하는지 팝업으로 알려 줌
  if(careOn())showCareInfo(null);
}
