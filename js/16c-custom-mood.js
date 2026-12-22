/* "맞춤" 탭 음식·카페 TOP 5를 손님이 말한 상황에 맞춰 바꿈 (2026-12-02 사용자 요청)
   담당: ③ AI·동선
   - 예: 질문 칸에 "소주 먹고 싶어요" → 맛집 칸이 "술 한잔"에 맞는 가게(횟집·이자카야·국밥 등)로 바뀜
   - 상황 태그: 아래 MOOD_TAG (가게 이름 또는 코스 장소 id → 태그)
     · 가게 소개·분류를 보고 붙인 것. 술 태그 중 아델라베일리·그라치에·토로는 사용자 확인, 나머지(횟집·국밥·고깃집·이자카야)는 업종으로 추정
     · 모르는 건 비워 둠
   - 상황 읽기: AI 버튼을 누를 때 질문 칸 글에서 단어로 찾음 (MOOD_KW). 결과는 state.aiMood
     질문 칸 글이 바뀌거나 "처음부터"를 누르면(글이 지워짐) 쓰지 않음
   - 순서: AI가 고른 가게(picks, js/07-ai.js) 먼저, 고른 순서대로 → 맞는 태그 수 많은 순 → 구글 리뷰 수(16b의 MY_TOP·MY_CAFE_TOP) → 네이버 리뷰 수
     맞는 곳이 하나도 없으면 원래 TOP 5 그대로
   - 영업일 규칙(myFoodOk)은 그대로 지킴
   - 다녀왔다고 한 곳·빼 달라는 곳은 코스와 TOP 5에서 뺌 (맨 아래)
   - 코스에도 상황에 맞는 맛집·카페(js/11-food.js)를 후보로 넣음 (맨 아래, plan을 감쌈)
   - js/16b-custom-top10.js 다음에 불러야 함 (myTopItems·myCafeTopItems·myCustomHTML을 감쌈) */

// 상황 태그
// 술: soju 소주 · beer 맥주(수제맥주 포함) · wine 와인 · cocktail 칵테일·위스키 · trad 전통주·증류주(화요·복분자·백세주 등)
//     그냥 "술·한잔"이라고 하면 다섯 다
// sea 해산물 · raw 회(사시미) — 2026-12-08: "회"를 해산물로만 읽어서 복국·짬뽕집이 횟집 대신 나왔음. 횟집·수산·해녀촌·사시미 이자카야에 붙임 · soup 국밥·해장 · spicy 매운 것 · meat 고기 · noodle 면 · vegan 비건 · cheap 가볍고 저렴
// dessert 디저트·빵 · view 바다·전망
// stew 매운탕·해물탕·지리 (생선·해물 탕. 김치찌개·된장찌개·전골은 한식 korean) (2026-12-03 사용자 요청: "얼큰한 매운탕"에 짬뽕집이 나옴)
//   횟집·복국집은 매운탕·지리를 같이 파는 게 보통이라 업종으로 추정해 붙임
// 메뉴·요리 종류 (2026-12-03 사용자 요청: "파스타, 국밥, 양식, 일식 같은 걸 치면 그런 식당이 나왔으면")
// western 양식 · italian 파스타·이탈리안 · japanese 일식 · chinese 중식 · korean 한식 · snack 분식 · chicken 치킨·피자
//   "돼지국밥"·"국밥"은 한식(korean)으로도 연결 (2026-12-03 사용자 요청: 돼지국밥 분류를 한식으로 합침). 국밥·해장(soup)도 그대로 붙음
//   이 태그는 아래 MOOD_TAG에 적지 않아도 맛집 목록의 분류(f.c: west·jp·cn·kr·snack·chick 등)에서 저절로 붙음 (moodTagsOf)
//   → 매일 바뀌는 foods.json(관광공사) 가게에도 똑같이 붙음
// 앞에 ~ 를 붙인 태그는 "곁들일 수는 있는" 약한 태그 (반 점). 예: 국밥·복국집의 ~soju, 횟집의 ~beer
// 앞에 + 를 붙인 태그는 "그게 대표인" 강한 태그 (1.5점). 예: 자체 수제맥주가 있는 스페이스 원지의 +beer (2026-12-02 사용자 요청)
// 2026-12-02 사용자 확인: 아델라베일리(맥주·와인·칵테일·위스키), 그라치에(와인만), 토로(와인·맥주),
//   스페이스 원지(소주·맥주·자체 수제맥주·화요·복분자·백세주·천년약속 등 전통주·증류주), 영도면옥(소주·맥주), 목장원(소주·맥주)
// 횟집·고깃집·국밥집·이자카야의 소주·맥주는 업종으로 추정
const MOOD_TAG={
  // 코스 장소 (음식·카페 칸)
  samjin:["sea","cheap","snack"],haenyeo:["sea","raw","view","soju","~beer"],namhang:["sea","cheap","korean","snack"],gamji:["sea","view","soju","~beer"],bongnae:["cheap","korean","snack"],
  dongsam:["sea"], // 어촌체험: 조개·해산물 잡기 (2026-12-08: "vegetarian"인데 코스에 들어갔음)
  peak:["view","dessert"],momos:[],heilleu:["view"],cafeage:["view","dessert"],
  // 맛집 목록 (js/11-food.js FOOD 이름)
  "카페 385":["view"],
  "피아크 카페&베이커리":["view","dessert"],
  "그라치에":["wine","italian"],
  "스페이스 원지":["view","soju","+beer","trad"],
  "몽작":["meat","view","soju","beer"],
  "미피카페 부산":["dessert"],
  "재기돼지국밥":["soup","cheap","~soju"],
  "모모스 로스터리 & 커피바":[],
  "에테르":["view"],
  "오구카페":["view","dessert"],
  "아르프":["vegan"],
  "도날드즉석떡볶이":["spicy","cheap"],
  "리스보아":["view","dessert"],
  "선생조고매":["dessert"],
  "아델라베일리 부산":["view","beer","wine","cocktail"],
  "영도해녀촌":["sea","raw","view","soju","~beer","~snack"],
  "아트센트":[],
  "제주복국":["sea","soup","stew","~soju"],
  "청해수산":["sea","raw","stew","soju","~beer"],
  "태종대짬뽕":["noodle","spicy","~sea"], // 해물 짬뽕이라 해산물은 약하게 (2026-12-08: "회 먹고 싶어요"에 횟집 대신 나왔음)
  "목장원":["view","soju","beer"],
  "화목정따로국밥":["soup","cheap","~soju"],
  "선인장식당 영도본점":["meat"],
  "사카나":["sea","raw","beer","~soju"],
  "빨간등대 영도본점":["sea","view","soju","~beer"],
  "무명일기":[],
  "토로":["meat","wine","beer","italian"],
  "영도면옥":["noodle","soup","cheap","soju","beer"],
  "신기커피영도":[],
  "금영돼지국밥":["soup","cheap","~soju"],
  "비엘르":["view","dessert"],
  "라운지비":["view"],
  "작은시장횟집":["sea","raw","stew","soju","~beer"],
  "도요":["dessert"],
  "영도횟집":["sea","raw","stew","soju","~beer"],
  "화복반점":["noodle","spicy"]
};
const MOOD_FOOD=["drink","soju","beer","wine","cocktail","trad","sea","raw","soup","stew","spicy","meat","noodle","vegan","cheap","view",
  "western","italian","japanese","chinese","korean","snack","chicken"];
// 맛집 분류(js/11-food.js FCAT_ORDER) → 저절로 붙는 태그
const MOOD_CAT={west:["western"],jp:["japanese"],cn:["chinese"],kr:["korean"],mil:["korean","noodle"],
  snack:["snack","cheap"],chick:["chicken"],sea:["sea"],bakery:["dessert"]};
// 소개 글에 이런 말이 있으면 이탈리안으로 봄 ("골목 이탈리안" 등)
const MOOD_ITALIAN_RE=/이탈리안|이태리|파스타|피자|리조또|뇨끼|italian|pasta|pizza|risotto/i;
const MOOD_CAFE=["dessert","view"];

// 질문 칸 글에서 찾을 말 (소문자로 비교). 다른 낱말 속에 들어가기 쉬운 한 글자(술·회)는 정규식으로 (예술·기술, 기회 등은 빼려고)
const MOOD_KW={
  drink:[/(^|[^기미수예마학무외입요])술/,"한잔","한 잔","안주","이자카야","drink","alcohol","izakaya",/\bpubs?\b/,/\bbars?\b(?! ?b)/,"お酒","飲み","居酒屋","喝酒","喝一杯"],
  soju:["소주","soju","焼酎","烧酒"],
  beer:["맥주","생맥","치맥","수제맥주","beer","ビール","啤酒","精酿"],
  trad:["전통주","증류주",/화요(?!일)/,"복분자","백세주","천년약속","막걸리","traditional liquor","korean liquor","makgeolli","伝統酒","マッコリ","传统酒","米酒"],
  wine:["와인","wine","ワイン","葡萄酒","红酒"],
  cocktail:["칵테일","위스키","하이볼","cocktail","whisky","whiskey","highball","カクテル","ウイスキー","ハイボール","鸡尾酒","威士忌"],
  sea:["해산물","횟집","생선","조개","갑각류","새우","seafood","pescatarian","pescetarian","clam","shellfish","shell fish","shrimp","crab","oyster","貝","甲殻類","海鮮","海鲜","贝类","甲壳类","虾"], // 조개류·갑각류 (2026-12-08: "allergic to shellfish"를 못 읽었음)
  raw:["횟집","사시미","물회","모둠회","생선회","회 먹","회먹",/(^|[\s,.])회(\s|$|[,.]|랑|를|에|나|는|가|도 먹)/,"sashimi","raw fish","刺身","生鱼片","生魚片",
    // 초밥·스시는 일식이면서 회로도 읽음: 맛집 목록에 초밥집이 없어서(사카나는 17시 여는 이자카야) 회를 파는 곳으로 대신 추천 (2026-12-22 사용자 요청)
    "초밥","스시","sushi","寿司","壽司"],
  soup:["국밥","해장","국물","뜨끈","soup","hangover","gukbap","スープ","クッパ","二日酔い","汤饭","解酒","热汤"],
  stew:["매운탕","해물탕","알탕","대구탕","생선탕","지리탕","복지리","대구지리","fish stew","seafood stew","maeuntang","メウンタン","炖鱼","辣鱼汤","鱼汤"],
  spicy:["매운","맵게","얼큰","칼칼","spicy","辛い","激辛","辣"],
  meat:["고기","삼겹","갈비","스테이크","meat","bbq","barbecue","steak","焼肉","肉","烤肉","牛排"],
  noodle:["국수","짬뽕","짜장","냉면","칼국수","밀면","면 요리","면요리","noodle","ramen","麺","ラーメン","面条","拉面","炸酱面"],
  vegan:["비건","채식","vegan","vegetarian","plant-based","ヴィーガン","ベジタリアン","素食","纯素"],
  cheap:["저렴","가성비","간단히","가볍게","cheap","budget","affordable","安い","手軽","便宜","实惠"],
  dessert:["디저트","케이크","베이커리","빵","달달","dessert","cake","bakery","pastry","sweets","スイーツ","ケーキ","甜点","蛋糕","面包"],
  view:["바다","전망","오션뷰","바다뷰","경치","ocean","sea view","views","海が見え","景色","海景","景观"],
  western:["양식","서양","경양식","western","洋食","西餐","西式"],
  italian:["파스타","스파게티","이탈리안","이태리","리조또","뇨끼","피자","pasta","spaghetti","italian","risotto","pizza","パスタ","イタリアン","ピザ","意面","意大利","披萨"],
  japanese:["일식","일본 음식","일본음식","초밥","스시","오마카세","돈카츠","돈까스",/(^|[^쫄])우동/,"라멘","japanese","sushi","omakase","tonkatsu","udon","ramen","和食","寿司","日本料理","日料","日餐"],
  chinese:["중식","중국집","중국 음식","중국음식","중화","짜장","짬뽕","탕수육","마라","chinese","jjajang","jjamppong","中華","中国料理","中餐","中国菜","炸酱面"],
  korean:["한식","한정식","돼지국밥","국밥","백반","밥집","집밥","korean food","korean cuisine","korean meal","韓国料理","韓食","韩餐","韩国菜","韩食"],
  snack:["분식","떡볶이","김밥","순대","어묵","tteokbokki","street food","fish cake","トッポッキ","粉食","屋台","炒年糕","小吃","鱼糕"],
  chicken:["치킨","통닭","피자","chicken","pizza","チキン","ピザ","炸鸡","披萨"]
};
// 일식 "우동"은 "쫄우동"(분식) 속에서는 안 잡히게 (2026-12-07: AI 없이 "스시"를 말하면 쫄우동 파는 분식집 백설대학이 일식집으로 잡혔음. tests/cases.mjs "할머니랑 스시")
//   쫄우동은 면(noodle)으로는 그대로 잡힘 (아래 MOOD_KW_MORE.noodle "우동")
// 메뉴 이름 더 (2026-12-03 사용자 요청: 중계 서버를 다시 배포하기 전에도 웬만한 메뉴는 알아듣게)
// 한 낱말이 여러 태그에 들어갈 수 있음 (예: 아귀찜 → 회·해산물 + 매운 것, 복국 → 회·해산물 + 국밥)
// 다른 말 속에 들어가기 쉬운 짧은 말(게·굴·전·뷰 등)은 넣지 않거나 정규식으로
const MOOD_KW_MORE={
  drink:["술집","포차","호프","bar ","バー","酒吧","喝点酒","喝點酒","喝两杯","喝兩杯","喝几杯","喝幾杯","小酌","喝一点","喝一點"],
  beer:["호프","펍"],
  wine:["와인바"],
  sea:["복요리","해물","조개구이","조개","장어","꼼장어","아귀","아구","대게","꽃게","게장","새우","오징어","낙지","문어","전복","멍게","해삼","성게","굴국밥","석화",
    "갈치","고등어","생선구이","복어","복국","해녀","회덮밥","해물파전","해물찜",/\bfish(?!ing|erm[ae]n|ery|eries)/,"crab","shrimp","octopus",
    "abalone",/\beels?\b/,"oyster","カニ","エビ","タコ","アワビ","ウナギ","牡蠣","螃蟹","虾","章鱼","鲍鱼","鳗鱼","生蚝",
    // 2026-12-08 제보: 「想吃海鲜」 해산물 말 점검 → 번체·일본어 표기 추가
    "海產","海产","海産","魚介","蝦","章魚","鮑魚","鰻魚","生蠔"],
  soup:["복국","곰탕","설렁탕","갈비탕","해장국","순대국","순댓국","돼지국밥","따로국밥","수육","따끈","따뜻한 국","시원한 국","warm soup","hot soup","ramyeon soup","温かい","热乎"],
  stew:["동태탕","꽃게탕","아귀탕","연포탕","해물찜","아귀찜","아구찜"],
  spicy:["매콤","화끈","얼얼","땡초","불닭","마라","아귀찜","아구찜","해물찜","hot and spicy","ピリ辛","麻辣"],
  meat:["한우","한돈","소고기","돼지고기","목살","항정","불고기","함박","바베큐","beef","pork","牛肉","猪肉","豚肉","ステーキ"],
  noodle:["우동","라면","쫄면","비빔면","잔치국수","수제비","소바","메밀","온면","noodles","udon","soba","うどん","そば","乌冬","荞麦",/(^|[\s,.])면(?=\s|$|[,.]|이|은|을|도|랑|이랑|하고|요리|류|으로)/,"밀가루","글루텐"],
  western:["함박","카레","브런치","버거","햄버거","샐러드","샌드위치","오므라이스","curry","brunch","burger","salad","sandwich","カレー","ハンバーグ","ハンバーガー","咖喱","汉堡","沙拉"],
  japanese:["텐동","규동","사케동","카츠","돈카츠","오코노미","타코야키","야키토리","이자카야","사시미","izakaya","居酒屋","天丼","牛丼","刺身"],
  korean:["비빔밥","정식","쌈밥","보쌈","떡국","한상","반찬","찌개","전골","bibimbap","jjigae","stew","hot pot","hotpot","ビビンバ","チゲ","鍋","拌饭","火锅","韩国传统","韓國傳統","传统料理","傳統料理","韩国料理","韓國料理","韩式","韓式","韓餐"],
  snack:["튀김","라볶이","핫도그","호떡","씨앗호떡","비빔당면","꼬치","오뎅","ssiat hotteok","hotteok","ホットク","糖饼"],
  dessert:["에그타르트","타르트","마카롱","쿠키","아이스크림","빙수","젤라또","와플","크로플","스콘","도넛","휘낭시에","푸딩","달콤","단 거","단것","케잌","고구마","egg tart","ice cream","waffle","donut","bingsu","エッグタルト","かき氷","アイス","蛋挞","冰淇淋","刨冰"],
  cheap:["싸게","혼밥","빨리","후딱","한 끼","quick",/\bfast\b/,"さっと","快餐"],
  vegan:["베지","veggie","野菜だけ","不吃肉"],
  view:[/(^|[^리])뷰/,"해변","해안","조망","풍경","야경","노을","석양","창가","루프탑","rooftop","sunset","night view","夜景","夕日","日落"]
};
// 날것: 중국어 生的(发生的·学生的·人生的 등은 아님)·生食 (2026-12-08), 한국어 날것·생것 (2026-12-09)
// 면: 한 글자 "면"은 먹으면·라면·면세점 속에 들어가므로 앞이 빈칸이고 뒤가 조사·빈칸일 때만 (위 noodle 끝, 2026-12-09)
MOOD_KW_MORE.raw=[/(?:^|[^发發学學先医醫产產卫衛天出人陌卖賣])生的/,"生食","生鱼","生魚","날것","날 것","생것","날음식","날 음식"];
for(const [k,list] of Object.entries(MOOD_KW_MORE))MOOD_KW[k].push(...list);

/* 안 먹는다는 말 (2026-12-03): "안 매운 거", "회 말고", "짬뽕 빼고", "해산물 못 먹어요", "no seafood"
   - 낱말 바로 앞에 안·덜·no·not·without·不 가 있거나, 바로 뒤 6글자 안에 말고·빼고·싫·못 먹·안 먹·알레르기·지 않 등이 있으면 "안 먹는 것"
     (뒤쪽은 랑·하고·와·과·and·쉼표를 넘어가지 않음 → "고기랑 회 말고"에서 고기는 그대로 원함)
   - "순한 거", "안 매운", "맵지 않은", "mild" → 매운 것은 안 먹는 것
   - 같은 걸 한 번은 원한다고, 한 번은 싫다고 하면 원하는 쪽으로 봄
   - 안 먹는 것에 해당하는 가게(약한 ~ 태그 말고)는 TOP 5와 코스에서 뺌. 바다 전망·저렴은 빼지 않음 */
// "I don't eat meat", "can't have seafood"처럼 낱말 앞에 "안 먹는다"가 오는 영어도 (2026-12-03: 전엔 고기를 원한다고 읽었음)
const MOOD_NEG_BEFORE=/(?:(?:^|[\s,])(?:안|덜|no|not|without|non|(?:don'?t|do not|doesn'?t|does not|can'?t|cannot|never|avoid)(?: (?:really|much|usually|particularly))?(?: eat| have| like| want| drink)?|hate|dislike|other than|except(?: for)?|instead of|anything but|allergic to|not a fan of)|不吃|不要|不能吃|不想吃|没有|不喜欢|不爱吃|不爱|讨厌|除了|不)\s*$/;
const MOOD_NEG_AFTER=/^(?:(?!랑|하고|와\s|과\s|\band\b|&)[^.,!?;\n。！？、，]){0,6}?(?:말고|빼고|빼 ?줘|빼 ?주|제외|싫|별로|못 ?먹|안 ?먹|안 ?좋아|알레르기|알러지|지 ?않|지 ?말|없이|\bfree\b|allerg|[はが]?苦手|抜き|ダメ|食べられ(?:な|ま)|食べな|食べませ|嫌い|は嫌|が嫌|以外|じゃなく|不吃|不能吃|不要|不喜欢|讨厌|过敏)/;
/* 채식 (2026-12-03 사용자 요청: "vegetarian"이라고 했는데 어묵·해산물 식당이 코스에 나옴)
   - 비건·채식(vegan)을 원하면 아래 태그는 "안 먹는 것"으로 봄 → 그런 가게·코스 장소(해녀촌·어묵·횟집·고깃집·국밥집 등)는 코스와 TOP 5에서 빠짐
   - 같은 글에서 따로 원한다고 한 것은 남김 (예: "채식인데 해산물은 먹어요" → 회·해산물은 그대로) */
const VEGAN_NEG=["sea","raw","meat","stew","soup","chicken"];
const MOOD_MILD=/(순한|안 ?매운|덜 ?매운|맵지 ?않|안 ?맵|mild|not spicy|non-spicy|辛くない|辛くな|不辣|不吃辣|不能吃辣)/;
// 이건 "안 먹는 것"이라고 해도 가게를 빼지는 않음 (원하는 것으로 읽지만 않음): 바다 전망·저렴, 술 ("술 말고 밥" → 소주도 파는 국밥집까지 빼면 안 되니까)
const MOOD_NO_NEG=["view","cheap","drink","soju","beer","wine","cocktail","trad"];
// 바로 앞에 이 말이 있으면 그 낱말로 치지 않음: "커피 한잔"은 술이 아님, "fish cake"는 케이크가 아님
// 정규식의 뒤보기 문법은 오래된 아이폰(iOS 16.3 이하)이 못 읽어 이 파일 전체가 멈추므로 쓰지 않음 (2026-12-08, tests/cases.mjs가 확인)
// "한잔" 앞의 술 아닌 음료 말은 js/07-ai.js SOFT_KO와 같게 (2026-12-22: "주스 한 잔"·"아메리카노 한 잔"도 술로 읽었음)
const KW_SOFT_CUP=new RegExp(`(?:${SOFT_KO}|coffee|tea|juice)\\s?$`);
const KW_NOT_BEFORE={"한잔":KW_SOFT_CUP,"한 잔":KW_SOFT_CUP,cake:/fish ?$/};
function kwHits(txt,w){
  const out=[];
  if(w instanceof RegExp){const re=new RegExp(w.source,w.flags.includes("g")?w.flags:w.flags+"g");let m;while((m=re.exec(txt))){out.push([m.index,m.index+m[0].length,(m[1]||"").length]);if(!m[0].length)re.lastIndex++}}
  else{const k=w.toLowerCase();let i=txt.indexOf(k);while(i>=0){if(!KW_NOT_BEFORE[k]?.test(txt.slice(Math.max(0,i-10),i)))out.push([i,i+k.length]);i=txt.indexOf(k,i+1)}}
  return out;
}
// 글 → {pos: 원하는 것, neg: 안 먹는 것}
/* 알레르기 (2026-12-08 사용자 제보: 영어로 생선 알레르기가 있다고 했는데 삼진어묵을 추천함)
   - "allergic to all fish", "allergy to fish and shrimp", "생선이랑 새우 알레르기", "魚アレルギー", "对鱼过敏"에서 알레르기가 걸린 말만 떼어 그 안의 음식을 찾음
   - 안전 문제라 같은 글에서 원한다고 읽힌 것보다 먼저. "알레르기 없어요", "not allergic"은 아님 */
const ALLERGY_RE=/allergic(?: reactions?)?|allerg(?:y|ies)|intoleran(?:t|ces?)|makes? me (?:sick|ill)|알레르기|알러지|アレルギー|过敏|過敏/g;
const ALLERGY_NO_BEFORE=/(?:\bno|\bnot|\bwithout|n't have(?: any| an| a)?|没有|沒有|不)\s?(?:(?:any|food|known|fish|seafood|shellfish)\s){0,2}$/;
const ALLERGY_NO_AFTER=/^\s?(?:같은\s?(?:건|거)|는|은|가|이|도|は|が|も)?\s?(?:전혀\s?)?(?:없|아니|な[いし]|無|ありませ)/;
const ALLERGY_END=/[.!?;。！？\n]|\bbut\b|\bso\b|,?\s(?:and\s)?(?:i|we|my|he|she|they|want|love|like|would|need|looking|prefer|please)\b/;
const ALLERGY_START=/[.!?;。！？\n]|\b(?:have|has|had|got|with|i'm|am|is|are|love|like|want|but|my|our)\b|좋아[가-힣]*|싶[가-힣]*|는데|지만|원해[가-힣]*|왔[가-힣]*|好き[ぁ-ん]*|たい[ぁ-ん]*|对|對|，/g;
const FISH_RE=/fish|생선|魚|鱼/;
// 글에서 알레르기가 걸린 말들 ("allergic to fish and shrimp" → " fish and shrimp "). 배 말풍선 안내(js/18b-team-chat.js)도 씀
function allergyParts(raw){
  const txt=String(raw||"").toLowerCase().replace(/[‘’]/g,"'"),out=[];
  for(const m of txt.matchAll(ALLERGY_RE)){
    const before=txt.slice(0,m.index),after=txt.slice(m.index+m[0].length);
    if(ALLERGY_NO_BEFORE.test(before)||ALLERGY_NO_AFTER.test(after))continue;
    const to=/^\s?(?:to\b|of\b|[:：-])/.exec(after);
    let part;
    if(to)part=after.slice(to[0].length).split(ALLERGY_END)[0];
    else{let s=0;for(const x of before.matchAll(ALLERGY_START))s=x.index+x[0].length;part=before.slice(s)}
    out.push(" "+part+" ");
  }
  return out;
}
function allergyTags(raw){
  const out=new Set();
  for(const part of allergyParts(raw)){
    for(const [k,list] of Object.entries(MOOD_KW))if(!MOOD_NO_NEG.includes(k)&&list.some(w=>kwHits(part,w).length))out.add(k);
    if(FISH_RE.test(part))out.add("sea");
  }
  if(out.has("sea")||out.has("raw")){out.add("sea");out.add("raw");out.add("stew")} // 생선·해산물이면 회와 매운탕·해물탕도
  return [...out];
}
// 이 가게·장소에 알레르기 음식(태그 k)이 들어가는지. 안전 쪽으로: 약한 태그(~해산물: 해물 짬뽕)와 소개 글의 "해물 육수"도 봄
function allergyHit(key,k){
  if(k==="halal")return halalBlock(key);
  // 생선 알레르기면 분식집·시장도 (떡볶이·김밥에 어묵을 넣는 곳이 많음, 2026-12-08 사용자 요청)
  if(moodTagsOf(key).some(x=>{const t=x.replace(/^[~+]/,"");return t===k||(k==="sea"&&t==="snack")}))return true;
  const f=FOOD.find(x=>x.n===key);
  return !!f&&moodScan(f.n+" "+(f.d||"")).pos.includes(k);
}
// 일본어·중국어로 생선을 안 먹는다는 말 (MOOD_KW.sea에 魚·鱼 한 글자를 넣으면 钓鱼(낚시)·生鱼片(회)까지 잡혀서 따로)
const NO_FISH_RE=/魚(?:介)?[はがをも]?(?:食べられ|食べな|食べませ|苦手|嫌い|ダメ|抜き)|(?:不吃|不能吃|不想吃|不喜欢吃?|不爱吃|不要)鱼(?!糕)/;
// "못 먹는다"는 말 (싫다·말고 같은 취향 말과 구분)
const CANT_EAT_RE=/못 ?먹(?!었)|먹으면 ?(?:안 ?[되돼]|탈)|탈 ?나|can(?:'t|not| not) (?:eat|have)|unable to eat|食べられ(?:な|ま)|食べれ(?:な|ま)|不能吃|吃不了|不可以吃/;
function moodScanWords(raw){
  const txt=" "+(raw||"").toLowerCase().replace(/[‘’]/g,"'").replace(/\bnot allergic to|(?:알레르기|알러지)(?:는|은|가)?\s?없/g,x=>" ".repeat(x.length))+" ",pos=new Set(),neg=new Set();let noDrink=false; // 휴대폰이 넣는 둥근 따옴표(can’t)도 can't로
  const hits=[];
  for(const [k,list] of Object.entries(MOOD_KW))for(const w of list)for(const [a,b,pre] of kwHits(txt,w))hits.push([k,a,b,pre||0]); // pre = 정규식이 낱말 앞에서 같이 잡은 글자 수 ((^|[s,.])회 의 빈칸)
  for(const [k,a,b,pre] of hits){
    // 더 긴 낱말 속에 든 짧은 낱말은 그 긴 낱말을 따름 (2026-12-08: "allergic to shellfish"의 "fish"를 해산물을 원한다고 읽었음)
    if(hits.some(([k2,a2,b2])=>k2===k&&a2<=a&&b2>=b&&b2-a2>b-a))continue;
    const no=MOOD_NEG_BEFORE.test(txt.slice(Math.max(0,a-24),a+pre))||MOOD_NEG_AFTER.test(txt.slice(b,b+16));
    if(!no)pos.add(k);else if(!MOOD_NO_NEG.includes(k))neg.add(k); // MOOD_NO_NEG는 원하는 것에서만 뺌
    else if(k==="drink"||MOOD_DRINKS.includes(k))noDrink=true;
  }
  if(MOOD_MILD.test(txt)){neg.add("spicy");if(!/얼큰|칼칼|매콤|맵게|spicy|辛い|辣/.test(txt.replace(MOOD_MILD," ")))pos.delete("spicy")}
  for(const k of pos)neg.delete(k);
  if(NO_FISH_RE.test(txt)&&!pos.has("sea"))neg.add("sea");
  // 해산물을 못 먹는다·안 먹는다고 하면 "알레르기"라는 말이 없어도 알레르기처럼 해물 육수·어묵이 든 곳까지 뺌 (2026-12-14 사용자 요청: "새우 못 먹어요"에 해물 육수 떡볶이가 남음)
  // avoid = 조금이라도 들어가면 빼는 것. cant = 그중 취향이 아니라 "못 먹는" 것 (팀 대화가 다음 말까지 기억함, js/18-team.js)
  const noSea=neg.has("sea")?["sea"]:[];
  const allergy=allergyTags(raw),avoid=[...new Set([...allergy,...noSea,...(halalAsk(raw)?["halal"]:[])])],cant=CANT_EAT_RE.test(txt)?noSea:[];
  for(const k of allergy){pos.delete(k);neg.add(k)}
  if(pos.has("vegan"))for(const k of VEGAN_NEG)if(!pos.has(k))neg.add(k);
  // 술을 안 마신다는 말 (2026-12-08: "We don't drink alcohol"인데 술집이 코스에). 국밥집의 소주처럼 곁들이는 곳은 빼지 않고, 술이 대표인 곳만 뺌 (barOf)
  if(pos.has("drink")||MOOD_DRINKS.some(k=>pos.has(k)))noDrink=false;
  return {pos:[...pos],neg:[...neg],noDrink,allergy,avoid,cant};
}
/* 한국어 "못 먹는 것" 읽기 (2026-12-09 사용자 요청: "뭘 못 먹는다고 했는데 그걸 추천해 주는 걸 막는 용도로")
   - "해산물 먹으면 탈 나요", "몸에 안 맞아요" → "못 먹어"로 바꿔서 읽음. "술은 안 마시는데" → "안 먹"
   - "해산물이랑 고기 둘 다 못 먹어요" → 해산물도 안 먹는 것 (못 먹어요·빼고·말고·싫어요·알레르기가 랑·하고·와·과·쉼표를 넘어감)
     그 낱말에 따로 "먹고 싶어요·좋아요"가 붙어 있으면 그대로 원하는 것
     (2026-12-03에 정한 "고기랑 회 말고 → 고기는 원함"도 둘 다 빼는 것으로 바뀜, 2026-12-09 사용자 확인)
   테스트: node tests/run-ko.mjs (tests/ko-cases.mjs) */
// 먹으면/먹고 나면 + (배)탈·두드러기·체해요·안 맞아요·아파요·토해요·설사·가려워요
const KO_SICK_RE=/먹(?:으면|고 ?나면|기만 ?하면|으니까|었더니)\s?(?:배\s?)?(?:탈|두드러기|체해|체하|체했|안 ?맞|아파|아프|토해|토하|설사|가려|간지러|힘들)[가-힣]*/g;
// "해산물은 몸에 안 맞아요", "체질에 안 맞아요"
const KO_NOFIT_RE=/(?:몸에|체질에|체질상)\s?(?:잘\s?)?안 ?맞[가-힣]*/g;
// "술은 안 마시는데" → "안 먹" (2026-12-09: 수제맥주가 대표인 스페이스 원지가 코스에 들어갔음)
const KO_NODRINK_RE=/(안|못)\s?마(?:시|셔|셨)/g;
const koSick=s=>String(s||"").replace(KO_SICK_RE," 못 먹어 ").replace(KO_NOFIT_RE," 못 먹어 ").replace(KO_NODRINK_RE,"$1 먹");
// 한 덩어리(문장)를 나누는 말: 문장 끝, 는데·지만·근데·그런데
const KO_CLAUSE_RE=/[.!?\n。！？]|는데|지만|근데|그런데|그렇지만/;
// 안 먹는다는 말 (위 MOOD_NEG_AFTER의 한국어 쪽과 같게)
const KO_NEG_RE=/못 ?먹|안 ?먹|알레르기|알러지|싫|별로|빼고|빼 ?줘|빼 ?주|말고|제외/;
// 이어 주는 말: 이랑·랑·하고·와·과·및 + 빈칸, 또는 쉼표
const KO_LIST_RE=/(?:이랑|랑|하고|및)\s*|(?:와|과)\s+|\s*[,，、]\s*/;
// 그 낱말에 따로 원한다는 말이 붙어 있으면 그대로 둠
const KO_WANT_RE=/싶|좋아|좋고|원해|땡겨|당겨/;
function moodScan(raw){
  const fixed=koSick(raw);
  const out=moodScanWords(fixed);
  const pos=new Set(out.pos),neg=new Set(out.neg);
  for(const clause of String(fixed).toLowerCase().split(KO_CLAUSE_RE)){
    const m=KO_NEG_RE.exec(clause||"");if(!m)continue;
    const items=clause.slice(0,m.index).split(KO_LIST_RE).filter(x=>x&&x.trim());
    if(items.length<2)continue;
    // 맨 끝 낱말은 moodScanWords가 이미 안 먹는 것으로 읽음 → 그 앞 낱말들만
    for(const it of items.slice(0,-1)){
      if(KO_WANT_RE.test(it))continue;
      for(const k of moodScanWords(it).pos){
        if(MOOD_NO_NEG.includes(k))continue; // 바다 전망·저렴·술은 원하는 것에서만 뺌 (위 규칙과 같게)
        pos.delete(k);neg.add(k);
      }
    }
  }
  return {...out,pos:[...pos],neg:[...neg]};
}
const MOODT={
  ko:{drink:"술 한잔",soju:"소주",beer:"맥주",wine:"와인",cocktail:"칵테일·위스키",trad:"전통주·증류주",sea:"해산물",raw:"회",soup:"국밥·해장",
    stew:"매운탕·해물탕",spicy:"매운 것",meat:"고기",noodle:"면",vegan:"비건",cheap:"가볍고 저렴",dessert:"디저트·빵",view:"바다 전망",
    western:"양식",italian:"파스타·이탈리안",japanese:"일식",chinese:"중식",korean:"한식",snack:"분식",chicken:"치킨·피자",ai:"AI 추천",
    fit:l=>`${l}에 맞춘 곳`},
  en:{drink:"Drinks",soju:"Soju",beer:"Beer",wine:"Wine",cocktail:"Cocktails & whisky",trad:"Korean traditional liquor",
    sea:"Seafood",raw:"Sashimi",soup:"Hot soup",stew:"Spicy fish stew",spicy:"Spicy",meat:"Meat",noodle:"Noodles",
    vegan:"Vegan",cheap:"Cheap & quick",dessert:"Desserts",view:"Sea view",western:"Western",italian:"Pasta & Italian",
    japanese:"Japanese",chinese:"Chinese",korean:"Korean",snack:"Street food",chicken:"Chicken & pizza",ai:"AI pick",
    fit:l=>`Picks for: ${l}`},
  ja:{drink:"お酒",soju:"焼酎",beer:"ビール",wine:"ワイン",cocktail:"カクテル・ウイスキー",trad:"韓国の伝統酒",sea:"海鮮",raw:"刺身",soup:"スープ・クッパ",
    stew:"メウンタン",spicy:"辛いもの",meat:"肉",noodle:"麺",vegan:"ヴィーガン",cheap:"手軽",dessert:"スイーツ",view:"海の眺め",western:"洋食",
    italian:"パスタ・イタリアン",japanese:"和食",chinese:"中華",korean:"韓国料理",snack:"粉食",chicken:"チキン・ピザ",ai:"AIおすすめ",
    fit:l=>`${l}に合うお店`},
  zh:{drink:"喝一杯",soju:"烧酒",beer:"啤酒",wine:"葡萄酒",cocktail:"鸡尾酒·威士忌",trad:"韩国传统酒",sea:"海鲜",raw:"生鱼片",soup:"热汤",
    stew:"辣鱼汤",spicy:"辣",meat:"肉",noodle:"面食",vegan:"素食",cheap:"实惠",dessert:"甜点",view:"海景",western:"西餐",
    italian:"意面·意大利菜",japanese:"日料",chinese:"中餐",korean:"韩餐",snack:"小吃",chicken:"炸鸡·披萨",ai:"AI推荐",fit:l=>`适合${l}的店`}
};
const moodT=()=>MOODT[state.lang]||MOODT.en;

function moodsOf(raw){
  const ms=moodScan(raw).pos;
  // "맥주 한잔"처럼 술 종류를 말했으면 그냥 "술"(drink)은 빼고 그 종류로만
  return MOOD_DRINKS.some(k=>ms.includes(k))?ms.filter(k=>k!=="drink"):ms;
}
// 지금 쓸 상황: AI 버튼을 누른 그 글이 질문 칸에 그대로 있을 때만
function moodNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()?m.moods:[];
}
// 이미 먹은 메뉴 (2026-12-08: "점심으로 국밥 먹었어요"인데 국밥을 먹고 싶다고 읽었음)
// 먹었다는 말(js/07-ai.js stripAte)을 지우면 안 나오는 태그. 바다 전망·저렴·채식은 먹은 메뉴가 아니므로 그대로 둠
function moodsAte(raw){
  const left=moodScan(stripAte(String(raw||"").toLowerCase())).pos;
  return moodScan(raw).pos.filter(k=>!["view","cheap","vegan"].includes(k)&&!left.includes(k));
}
// AI 버튼을 누를 때 상황을 읽어 둠 (06-app.js가 그릴 때 aiBtn.onclick=askAI 로 연결하므로 그 전에 바꿔 둠)
const askAIBase=askAI;
askAI=function(){
  const raw=(state.aiText||"").trim();
  // 빼 달라는·다녀온 장소 이름은 지우고 먹고 싶은 것을 읽음 (2026-12-14: "흰여울, 태종대, 해녀촌은 가고 싶지 않아"의 해녀촌을 해산물로 읽어 음식을 원한다고 했음)
  const mr=avoidStrip(raw).replace(/바다 ?상점/g,"상점"),ate=moodsAte(mr); // 가게 이름 "바다상점"의 바다는 바다 전망이 아님
  // visited: 다녀온 곳 + 빼 달라고 한 장소 말("Skip the market" → 시장, js/07-ai.js negWantIds)
  // noDrink: 술을 안 마신다는 말 (moodScan). wheel: 휠체어 (아래 NO_WHEEL)
  const sc=moodScan(raw);
  state.aiMood={text:raw,moods:moodsOf(mr).filter(k=>!ate.includes(k)),ate,neg:sc.neg,allergy:sc.allergy,avoid:sc.avoid,visited:[...new Set([...visitedOf(raw),...negWantIds(raw)])],noInt:negInterests(raw),
    noDrink:sc.noDrink,wheel:WHEEL_RE.test(stripNegComp(raw.toLowerCase())),
    indoor:INDOOR_RE.test(raw.toLowerCase()),height:HEIGHT_RE.test(raw.toLowerCase()),sunset:SUNSET_RE.test(stripNegInterest(raw.toLowerCase())),stops:typeof parseStopMax==="function"?parseStopMax(raw):null,backBy:typeof parseBackBy==="function"?parseBackBy(raw):null,offAt:typeof parseOffAt==="function"?parseOffAt(raw):null,bigKid:kidsBig(raw), // 실내만·돌아올 시각 (2026-12-08)
    cafe:cafeCount(raw)}; // 카페를 몇 곳까지 (js/07-ai.js). 코스 짜는 중에는 "카페 385"가 PLACES에 들어와 "카페"를 가게 이름으로 지우므로 여기서 미리 읽음
  return askAIBase();
};

// AI(07-ai.js)가 읽은 먹고 싶은 것을 단어 찾기 결과에 더함 (2026-12-03 사용자 요청: "AI가 알아서 해줘야지")
// → "dumplings", "うどん", "뜨끈한 거" 같은 단어 목록에 없는 말도 AI가 가장 가까운 태그로 바꿔 줌
// AI가 맛집 목록에서 직접 고른 가게(picks)도 받아 둠 → 아래 moodRank·score에서 맨 앞에 둠 (2026-12-03 사용자 요청: 메뉴마다 라벨링하지 않게)
//   태그가 없는 메뉴("매운탕", "아귀찜" 등)도 AI가 가게 종류·소개를 보고 고름
//   목록에 없는 이름(AI가 지어낸 이름)은 버림. 최대 5곳
// 돌려주는 값: 관심사에 더할 것 (음식 태그나 AI가 고른 식당이 있으면 food, 디저트·카페면 cafe)
function moodMergeAI(raw,ai,picks){
  const m=state.aiMood;
  if(!m||m.text!==raw)return [];
  // AI만 채식이라고 읽은 경우 ("I only eat plants" 등)도 고기·해산물 가게를 뺌 (단어로 원한다고 한 것은 남김)
  if(Array.isArray(ai)&&ai.includes("vegan")&&!m.moods.includes("vegan")){
    m.neg=[...new Set([...(m.neg||[]),...VEGAN_NEG.filter(k=>!m.moods.includes(k))])];
  }
  // AI가 안 먹는다고 한 것까지 원하는 것으로 읽었으면 버림 ("짬뽕 말고" → chinese를 넣는 경우)
  let aiMoods=(Array.isArray(ai)?ai:[]).filter(k=>MOOD_KW[k]&&!(m.neg||[]).includes(k)&&!(m.ate||[]).includes(k));
  // AI가 "커피 한잔"을 술(drink)로 읽는 일이 있음 (2026-12-08 AI 채점) → 커피·차 말만 있고 술 말이 없으면 AI의 술은 버림
  if((/커피|coffee|カフェ|コーヒー|咖啡|라떼|latte|차 ?한|tea|お茶|茶/i.test(raw)||SOFT_CUP.test(String(raw||"").toLowerCase()))&&!m.moods.some(k=>k==="drink"||MOOD_DRINKS.includes(k)))
    aiMoods=aiMoods.filter(k=>k!=="drink"&&!MOOD_DRINKS.includes(k));
  let ms=[...new Set([...m.moods,...aiMoods])];
  if(MOOD_DRINKS.some(k=>ms.includes(k)))ms=ms.filter(k=>k!=="drink");
  m.moods=ms;
  const names=new Set(FOOD.map(f=>f.n));
  m.picks=[...new Set((Array.isArray(picks)?picks:[]).map(x=>String(x||"").trim()).filter(x=>names.has(x)))].slice(0,5);
  // 손님이 이름을 직접 쓴 가게("미피카페")는 가고 싶은 곳일 뿐 → 그 가게로 관심사(카페·음식)를 더하지 않음 (2026-12-03 사용자 요청)
  // (가게는 courseFoodCands가 콕 집은 곳으로 코스에 넣음)
  const low=String(raw||"").toLowerCase();
  const pf=m.picks.map(n=>FOOD.find(f=>f.n===n)).filter(f=>f&&![f.n,f.n.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,"")].some(n=>n.length>1&&low.includes(n.toLowerCase())));
  const out=[];
  if(ms.some(k=>k!=="view"&&k!=="dessert"&&MOOD_FOOD.includes(k))||pf.some(f=>!myIsCafeFood(f)))out.push("food");
  if(ms.includes("dessert")||pf.some(f=>myIsCafeFood(f)))out.push("cafe");
  return out;
}
/* 할랄·무슬림 (2026-12-15 점검, 사용자 승인: 보통 손님처럼 식당을 추천했음)
   - 할랄인지 확인된 식당 정보가 앱에 없음 → 식당·시장·어묵집은 추천하지 않고 결과 화면에 안내 (halalNote). 카페는 그대로
   - 확인된 할랄 식당이 생기면 HALAL_OK에 맛집 이름(js/11-food.js)이나 장소 id를 넣으면 그곳은 추천함 */
const HALAL_OK=[];
const HALAL_RE=/할랄|하랄|무슬림|이슬람교|\bhalal\b|\bmuslims?\b|\bmoslems?\b|ハラル|ハラール|ムスリム|イスラム教|清真(?!寺)|穆斯林/;
const HALAL_NOT=/(?:할랄|무슬림|이슬람교도?)(?:이|가|은|는)?\s?(?:아니|아닌|안 ?해도|필요 ?없|상관 ?없)|(?:not|n['’]t|no need for|non)[\s-](?:a |be |need |necessarily )*(?:halal|muslims?)|(?:ハラル|ハラール|ムスリム)(?:では|じゃ)(?:な|あり)|不是(?:穆斯林|清真)|(?:不用|不需要|不必)(?:是)?清真/g;
const halalAsk=raw=>HALAL_RE.test(String(raw||"").toLowerCase().replace(HALAL_NOT," "));
const halalNow=()=>{const m=state.aiMood;return !!(m&&m.text&&m.text===(state.aiText||"").trim()&&(m.avoid||[]).includes("halal"))};
// key = 맛집 이름 또는 장소 id
function halalBlock(key){
  if(HALAL_OK.includes(key))return false;
  const f=FOOD.find(x=>x.n===key);
  if(f)return !myIsCafeFood(f);
  const p=PLACES.find(x=>x.id===key);
  return !!p&&(!!p.meal||p.id==="samjin");
}
const halalNamed=key=>!!state.a.want?.includes(key)||wantFoodsNow().some(f=>f.n===key);
const HALAL_T={ko:"할랄로 확인된 식당 정보가 없어서 식당은 추천하지 않았어요. 식사는 배에서 하시거나, 가게에 재료를 직접 확인해 주세요.",
  en:"We have no confirmed halal restaurants, so we didn't recommend any. Please eat on the ship, or check the ingredients with the restaurant.",
  ja:"ハラルと確認できたお店の情報がないため、食堂はおすすめしていません。お食事は船でとるか、お店に材料をご確認ください。",
  zh:"我们没有已确认的清真餐厅信息，所以没有推荐餐厅。请在船上用餐，或直接向店家确认食材。"};
const HALAL_FOOD={ko:"식당",en:"restaurants",ja:"食堂",zh:"餐厅"};
const halalText=()=>HALAL_T[state.lang]||HALAL_T.en;
const halalNote=()=>halalNow()&&!state.route?halalText():"";
// 지금 쓸 "안 먹는 것"
function negNow(){
  const m=state.aiMood;
  if(!(m&&m.text&&m.text===(state.aiText||"").trim()&&Array.isArray(m.neg)))return [];
  return m.neg;
}
// 이 가게가 안 먹는다는 것에 해당하는지 (약한 ~ 태그는 보지 않음)
function moodNegOf(key){
  const neg=negNow();
  if(neg.length&&(state.aiMood.avoid||state.aiMood.allergy||[]).some(k=>allergyHit(key,k)))return true; // 알레르기·못 먹는 해산물은 조금이라도 들어가면 뺌
  if(halalNow()&&halalBlock(key)&&!halalNamed(key))return true; // 할랄: 확인된 식당이 없음. 이름을 말한 식당은 남김
  return !!neg.length&&moodTagsOf(key).some(t=>t[0]!=="~"&&neg.includes(t.replace(/^\+/,"")));
}
// 지금 쓸 AI 추천 가게: AI 버튼을 누른 그 글이 질문 칸에 그대로 있을 때만
function picksNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()&&Array.isArray(m.picks)?m.picks:[];
}
// 가게 태그 = 손으로 적은 MOOD_TAG + 분류(MOOD_CAT)에서 저절로 붙는 것 + 이름·소개 글에서 저절로 붙는 것
// 이름·소개 글 (2026-12-03 사용자 요청: "각각 식당의 설명으로 라벨링"): 손님 글을 읽는 것과 같은 단어 목록(MOOD_KW)으로 읽음
//   예: "칼국수·국밥·냉면" → 면·국밥, "바다 보며 커피와 에그타르트" → 바다 전망·디저트, "OO횟집"(관광공사 목록) → 회·해산물
//   잘못 붙는 건 MOOD_TAG_NOT에 적어 뺌. 그냥 "술"(drink)·저렴(cheap)은 소개 글로는 붙이지 않음
const MOOD_TAG_NOT={
  "그라치에":["sea"],                  // "오징어먹물리조또"의 오징어
  "선인장식당 영도본점":["chicken"],    // "치킨카레"는 치킨집이 아님
  "도날드즉석떡볶이":["sea"]            // "해물 육수" 떡볶이 → 해산물 집은 아님
};
const MOOD_DESC_SKIP=["drink","cheap"];
const moodDescCache=new Map();
function moodDescTags(f){
  const k=`${f.n}|${f.d||""}`;
  if(!moodDescCache.has(k))moodDescCache.set(k,moodScan(`${f.n} ${f.d||""}`).pos.filter(t=>!MOOD_DESC_SKIP.includes(t)));
  return moodDescCache.get(k);
}
function moodTagsOf(key){
  const tags=(MOOD_TAG[key]||[]).slice(),f=typeof FOOD!=="undefined"?FOOD.find(x=>x.n===key):null;
  if(f){
    const not=MOOD_TAG_NOT[key]||[],add=t=>{if(!not.includes(t)&&!tags.some(x=>x.replace(/^[~+]/,"")===t))tags.push(t)};
    for(const t of MOOD_CAT[f.c]||[])add(t);
    if(MOOD_ITALIAN_RE.test(`${f.n} ${f.d||""}`))add("italian");
    for(const t of moodDescTags(f))add(t);
  }
  return tags;
}
// 상황과 맞는 태그와 점수 (상황 하나당 보통 태그 1점, ~ 태그 0.5점, + 태그 1.5점). 그냥 "술"은 소주·맥주·와인·칵테일 중 아무거나
// 꾸미는 말(매운·저렴·바다 전망)은 메뉴(매운탕·면·회 등)와 같이 말했으면 반만 침
//   → "얼큰한 매운탕"에서 '매운'만 맞는 짬뽕집이 '매운탕'이 맞는 횟집보다 앞서지 않게 (2026-12-03)
const MOOD_DRINKS=["soju","beer","wine","cocktail","trad"];
const MOOD_MOD=["spicy","cheap","view"];
function moodHit(key,moods){
  const tags=moodTagsOf(key),hit=[];let score=0;
  const modW=moods.some(m=>!MOOD_MOD.includes(m))?.5:1;
  for(const m of moods){
    const want=m==="drink"?MOOD_DRINKS:[m];let best=0;
    for(const t of tags){const w=t[0]==="~"?.5:t[0]==="+"?1.5:1,k=w===1?t:t.slice(1);if(want.includes(k))best=Math.max(best,w)}
    if(best){hit.push(m);score+=best*(MOOD_MOD.includes(m)?modW:1)}
  }
  return {hit,score};
}
const myLabelMoods=(p,hit)=>{
  if(!hit.length)return p;
  const T=moodT(),lbl=hit.map(k=>T[k]).join("·"),d={};
  for(const k in p.d)d[k]=[p.d[k],`✓ ${lbl}`].filter(Boolean).join(" · ");
  return {...p,d};
};
// 후보들(key: 이름 또는 id, obj: 화면용 장소)을 상황에 맞춰 줄 세움. AI가 고른 가게가 먼저 (고른 순서대로)
// AI가 골랐는데 맞는 태그가 없으면 "✓ AI 추천"으로 표시
function moodRank(cands,moods,topList){
  const rankOf=k=>{const i=topList.findIndex(x=>x[0]===k);return i<0?1e9:i};
  const picks=picksNow(),pickOf=k=>{const i=picks.indexOf(k);return i<0?1e9:i};
  return cands.filter(c=>!isVisited(c.key)&&!moodNegOf(c.key)).map(c=>{const h=moodHit(c.key,moods),pick=pickOf(c.key);
      return {...c,...h,pick,hit:h.hit.length||pick===1e9?h.hit:["ai"]}})
    .filter(c=>c.hit.length)
    .sort((a,b)=>a.pick-b.pick||b.score-a.score||rankOf(a.key)-rankOf(b.key)||(b.rv||0)-(a.rv||0))
    .slice(0,MY_TOP_N);
}
function moodWithScore(c,topList){
  const g=topList.find(x=>x[0]===c.key);
  return myLabelMoods(g?myWithGoogle(c.obj,g[1],g[2]):c.obj,c.hit);
}

// 원래 TOP 5 (16b와 같은 규칙)에서 다녀온 곳만 빼고 다음 순위로 채움
function myTopPlain(list,L,cafe){
  const out=[];
  for(const [k,star,cnt] of list){
    if(out.length>=MY_TOP_N)break;
    if(isVisited(k)||moodNegOf(k))continue;
    let p=cafe?PLACES.find(x=>x.id===k&&MY_CAT[x.id]==="cafe"):null;
    if(!p){const f=FOOD.find(x=>x.n===k);if(!f||!myFoodOk(f)||myIsCafeFood(f)!==cafe)continue;p=myFoodObj(f,L)}
    out.push(myWithGoogle(p,star,cnt));
  }
  return out;
}

const myTopItemsBase=myTopItems;
myTopItems=function(L){
  const moods=moodNow().filter(k=>MOOD_FOOD.includes(k));
  if(!moods.length&&!picksNow().length)return visitedNow().length||negNow().length||halalNow()?myTopPlain(MY_TOP,L,false):myTopItemsBase(L);
  const cands=FOOD.filter(f=>myFoodOk(f)&&!myIsCafeFood(f)).map(f=>({key:f.n,obj:myFoodObj(f,L),rv:f.rv}))
    .concat(PLACES.filter(p=>MY_CAT[p.id]==="food").map(p=>({key:p.id,obj:p,rv:0})));
  const top=moodRank(cands,moods,MY_TOP);
  // 맞는 가게가 그날 휴무뿐이면 (예: 비건 = 아르프, 목요일 휴무) 다른 가게로 몰래 바꾸지 않고 "이날 휴무"로 보여 줌 (2026-12-03)
  const closed=top.length>=MY_TOP_N?[]:moodClosedRank(moods).slice(0,MY_TOP_N-top.length);
  if(!top.length&&!closed.length)return myTopPlain(MY_TOP,L,false);
  return top.map(c=>moodWithScore(c,MY_TOP)).concat(closed.map(c=>moodClosedObj(c,L)));
};
/* 손님이 말한 음식에 맞는데 그날(크루즈 날짜, 없으면 오늘) 휴무인 가게 (2026-12-03 사용자 요청: "비건 집 알려달라고 했는데 안 알려줘")
   - 비건 가게는 아르프 한 곳뿐이고 목요일 휴무라, 목요일엔 TOP 5가 비건과 상관없는 가게로 바뀌어 아무 설명 없이 나왔음
   - 이제 맞춤 탭 TOP 5 끝에 "이날 휴무"로 보여 주고(고를 수는 없음), 결과 화면 위에 안내 한 줄 (moodClosedNote, 12-result.js)
   - 코스에는 넣지 않음 (courseFoodCands가 휴무 가게를 빼는 건 그대로) */
function moodClosedRank(moods){
  const cands=FOOD.filter(f=>f.ll&&!myIsCafeFood(f)&&foodOffOn(f.off)&&!Object.values(MY_SAME).some(w=>f.n.includes(w)))
    .map(f=>({key:f.n,f,rv:f.rv}));
  // AI 추천("ai")만으로 걸린 곳은 빼고, 말한 음식 태그가 실제로 맞는 곳만
  return moodRank(cands,moods,MY_TOP).filter(c=>c.hit.some(k=>k!=="ai"));
}
function moodClosedObj(c,L){
  const p=myLabelMoods(myFoodObj(c.f,L),c.hit),F=FT[L]||FT.en,d={};
  for(const k in p.d)d[k]=`${p.d[k]} · ${(FT[k]||F).hr.today}`;
  return {...p,d,closedDay:true};
}
// 결과 화면 안내: 말한 음식에 맞는 가게가 그날 모두 휴무면 → "비건에 맞는 아르프은(는) 이날 휴무라 코스에 넣지 못했어요"
function moodClosedNote(){
  if(halalNow())return ""; // 휴무 때문이 아님 (halalNote가 안내)
  const moods=moodNow().filter(k=>MOOD_FOOD.includes(k));
  if(!moods.length)return "";
  const open=FOOD.filter(f=>myFoodOk(f)&&!myIsCafeFood(f)).map(f=>({key:f.n,f,rv:f.rv}))
    .concat(PLACES.filter(p=>MY_CAT[p.id]==="food").map(p=>({key:p.id,rv:0})));
  if(moodRank(open,moods,MY_TOP).some(c=>c.hit.some(k=>k!=="ai")))return "";
  const closed=moodClosedRank(moods);
  if(!closed.length)return "";
  const L=state.lang,T=moodT(),what=[...new Set(closed.flatMap(c=>c.hit))].map(k=>T[k]).join("·");
  const names=closed.slice(0,3).map(c=>foodNameL(c.f,L)).join(", ");
  return ({ko:`${what}에 맞는 ${names}은(는) 이날 휴무라 코스에 넣지 못했어요. 다른 날이라면 들러 보세요.`,
    en:`${names} (${what}) is closed that day, so it isn't in your course.`,
    ja:`${what}の${names}はこの日定休日のため、コースに入れられませんでした。`,
    zh:`适合${what}的${names}当天休息，所以没能放进路线。`})[L]||"";
}
/* 결과 화면 안내: 말한 음식에 맞는 가게가 코스 시간에 문을 안 열어서 못 넣었을 때 (2026-12-06 사용자 요청)
   "돈까스" → 맞는 곳은 17시에 여는 사카나뿐인데 4시간 코스면 코스가 끝난 뒤에야 엶 → 말없이 빠지지 않게
   2026-12-07 사용자 요청: "할머니랑 스시 먹으러 갈거야" → 스시가 일식+회로 읽혀서, 회·해산물집이 코스에 들어가면
   스시집(사카나, 17시 오픈)이 빠진 이유를 말하지 않았음. 이유와 함께 알려 주고 다른 코스도 고를 수 있게
   - 말한 음식마다 따로 봄: 그 음식에 맞는 곳이 코스에 하나도 없을 때만 (회는 들어갔어도 일식이 없으면 일식은 안내)
   - 열고 나서 1시간(식사)도 코스 안에 못 머무는 곳만
   - alt: 코스 길이를 정해서(state.a.hours) 못 넣은 거면, 출항 2시간 전까지 늘렸을 때 그 가게가 들어가는지 미리 짜 봄
     → 들어가면 안내 팝업(js/12e-fill-popup.js)에 "그 가게까지 가는 코스 보기" 버튼 */
function moodLateInfo(r){
  if(!r||r.custom||state.route||!r.chosen)return null;
  const moods=moodNow().filter(k=>MOOD_FOOD.includes(k));
  if(!moods.length)return null;
  // 코스에 그 음식에 맞는 곳이 이미 있는 음식은 빼고 봄
  const miss=moods.filter(m=>!r.chosen.some(p=>moodHit(p.moodKey||p.id,[m]).hit.length));
  if(!miss.length)return null;
  const cands=FOOD.filter(f=>f.ll&&myFoodOk(f)&&!myIsCafeFood(f)&&!isVisited(f.n)&&!moodNegOf(f.n)).map(f=>({key:f.n,f,rv:f.rv}));
  const end=Math.min(r.allAboard,state.a.hours?r.start+state.a.hours:r.allAboard);
  const late=moodRank(cands,miss,MY_TOP).filter(c=>c.hit.some(k=>k!=="ai")&&(()=>{const h=foodHours(c.f.h);return h.open!=null&&h.open+60>end})());
  if(!late.length)return null;
  const L=state.lang,T=moodT(),what=[...new Set(late.flatMap(c=>c.hit).filter(k=>k!=="ai"))].map(k=>T[k]).join("·");
  const op={ko:t=>`${t} 오픈`,en:t=>`opens ${t}`,ja:t=>`${t}開店`,zh:t=>`${t}开门`}[L]||(t=>t);
  const names=late.slice(0,3).map(c=>`${foodNameL(c.f,L)}(${op(hm(foodHours(c.f.h).open))})`).join(", ");
  const span=`${hm(r.start)}~${hm(end)}`;
  const text=({ko:`${what}에 맞는 ${names}은(는) 이번 코스 시간(${span})에는 문을 열지 않아 넣지 못했어요. 대신 이 시간에 열려 있는 곳으로 코스를 짰어요.`,
    en:`${names}, for ${what}, isn't open during this course (${span}), so we planned the course with places that are open then.`,
    ja:`${what}の${names}は今回のコースの時間（${span}）に開いていないため入れられませんでした。代わりにこの時間に開いている所でコースを組みました。`,
    zh:`适合${what}的${names}在这次路线时间（${span}）内不营业，所以没能放进去。我们改用这段时间营业的地方安排了路线。`})[L]||"";
  // 다른 코스: 코스 길이를 정했을 때만, 늘리면 그 가게가 들어가는지 미리 짜 봄 (저장되는 '내가 추가한 곳'은 원래대로 돌려 둠)
  let alt=null;
  if(state.a.hours){
    const h0=state.a.hours,keep=state.customPlaces.slice();
    try{
      state.a.hours=null;const r2=plan();
      const hit=late.find(c=>r2.chosen.some(p=>p.id===foodPid(c.f)));
      if(hit){const st=r2.sim.stops.find(s=>s.p.id===foodPid(hit.f));alt={name:foodNameL(hit.f,L),at:st?st.at:null,back:r2.sim.end}}
    }finally{state.a.hours=h0;if(state.customPlaces.length!==keep.length){state.customPlaces=keep;saveCustom()}}
  }
  return {text,alt};
}
function moodLateNote(r){const i=moodLateInfo(r);return i?i.text:""}
// "그 가게까지 가는 코스 보기" 버튼 글
function moodLateAltLabel(alt){
  const L=state.lang,at=alt.at!=null?hm(alt.at):"",bk=hm(alt.back);
  return ({ko:`${alt.name}까지 가는 코스 보기 (${at} 도착 · ${bk} 터미널 복귀)`,
    en:`Show a course with ${alt.name} (arrive ${at} · back at terminal ${bk})`,
    ja:`${alt.name}まで行くコースを見る（${at}着・${bk}ターミナル帰着）`,
    zh:`查看包含${alt.name}的路线（${at}到达 · ${bk}回到码头）`})[L]||"";
}

const myCafeTopItemsBase=myCafeTopItems;
myCafeTopItems=function(L){
  const moods=moodNow().filter(k=>MOOD_CAFE.includes(k));
  if(!moods.length&&!picksNow().length)return visitedNow().length||negNow().length?myTopPlain(MY_CAFE_TOP,L,true):myCafeTopItemsBase(L);
  const cands=PLACES.filter(p=>MY_CAT[p.id]==="cafe").map(p=>({key:p.id,obj:p,rv:0}))
    .concat(FOOD.filter(f=>myFoodOk(f)&&myIsCafeFood(f)).map(f=>({key:f.n,obj:myFoodObj(f,L),rv:f.rv})));
  const top=moodRank(cands,moods,MY_CAFE_TOP);
  return top.length?top.map(c=>moodWithScore(c,MY_CAFE_TOP)):myTopPlain(MY_CAFE_TOP,L,true);
};

// 맛집 칸 작은 제목 "음식 TOP 5" → "음식 · 술 한잔에 맞춘 곳"
const myCustomHTMLMood=myCustomHTML;
myCustomHTML=function(r){
  let h=myCustomHTMLMood(r);
  if(state.myCat!=="eat")return h;
  const M=custT(),T=moodT(),moods=moodNow();
  const swap=(cat,list,items)=>{
    const ms=moods.filter(k=>list.includes(k));
    if(!ms.length||!items.some(p=>/✓ /.test(p.d[state.lang]||p.d.en||"")))return;
    h=h.replace(`>${esc(`${M.cat[cat]} TOP 5`)}<`,`>${esc(`${M.cat[cat]} · ${T.fit(ms.map(k=>T[k]).join("·"))}`)}<`);
  };
  const foodTop=myTopItems(state.lang);
  swap("food",MOOD_FOOD,foodTop);
  swap("cafe",MOOD_CAFE,myCafeTopItems(state.lang));
  // 그날 휴무인 가게는 고를 수 없게 (16-custom.js가 aria-disabled 버튼은 눌러도 넘어감)
  for(const p of foodTop)if(p.closedDay)h=h.split(`data-my="${p.id}" aria-pressed="false"`).join(`data-my="${p.id}" aria-pressed="false" aria-disabled="true" style="opacity:.55;cursor:not-allowed"`);
  return h;
};

/* ---------- 다녀온 곳·빼 달라는 곳은 추천하지 않음 (2026-12-02 사용자 요청) ----------
   - 질문 칸에 "빨간등대 갔었어요", "태종대는 어제 다녀왔어요", "흰여울 문화마을은 빼고"처럼 쓰면 그곳을 코스와 맞춤 탭 TOP 5에서 뺌
   - 빼 달라는 장소 이름은 글에서 지운 뒤 관심사를 읽음 (흰여울"문화"마을 → 문화 관심사로 잡히지 않게, 07-ai.js)
     (맞춤 탭의 전체 목록에는 남겨 둠. 손님이 또 가고 싶으면 직접 고를 수 있게)
   - 글을 마디(쉼표·마침표·"는데"·"지만" 등)로 나눠, "갔었/다녀왔/가 봤/먹었/visited/行った/去过" 같은 말이 있는
     마디에 나온 장소 이름만 다녀온 곳으로 봄. "안 가 봤어요", "아직", "never" 같은 말이 있으면 다녀온 걸로 보지 않음
   - 장소 이름: 코스 장소(4개 언어, 괄호 앞), 맛집 이름(지점 이름 뺀 것도), 아래 VISIT_ALIAS
     긴 이름부터 찾고 찾은 부분은 지워서 "태종대짬뽕"을 "태종대"로 또 잡지 않음 */
const VISIT_ALIAS={
  taejongdae:["태종대","다누비","영도등대","taejongdae","太宗台"],huinnyeoul:["흰여울","huinnyeoul","huinyeoul","heenyeoul","hinnyeoul","white yeoul","whiteyeoul","白瀬","白滩"], // 영어 다른 철자 (2026-12-08)
  haenyeo:["해녀촌","해녀문화전시관"],gamji:["감지해변","조개구이"],museum:["해양박물관","maritime museum"],
  arte:["아르떼","arte museum"],zipline:["짚라인","zipline","zip line","ジップライン","滑索"],kkangkkangi:["깡깡이"],
  peak:["피아크","p.ark"],momos:["모모스","momos"],heilleu:["헤일르"],cafeage:["카페아게","아게 카페","아게카페","스릴온더","스릴 온 더","thrill on the mug"],bridge:["영도대교"],
  "아델라베일리 부산":["아델라","adela"],"빨간등대 영도본점":["빨간등대"],"선인장식당 영도본점":["선인장식당"],
  // 장소 이름이 "삼진어묵 본점", "올리브영 부산영도점"처럼 길어서 손님이 쓰는 짧은 이름을 더함 (2026-12-03 제보)
  samjin:["삼진어묵","삼진 어묵","samjin","サムジン","三進","三进鱼糕","三进"],oliveyoung:["올리브영","올영","olive young","oliveyoung"],daiso:["다이소","daiso"],
  badashop:["바다상점","바다 상점"],lotte:["롯데백화점","롯데 백화점","lotte department"],isongdo:["이송도"],
  jonaegi:["조내기","고구마 역사공원","고구마역사공원"],dongsam:["동삼어촌"],namhang:["남항 시장"],bongnae:["봉래 시장"]
};
// 2026-12-08: "already did Taejongdae", "we did Taejongdae yesterday"도 다녀온 곳으로 (영어 did·saw·toured는 yesterday·already·before 등이 같은 마디에 있을 때만)
// 2026-12-03 짝팀 요청: "방문한 경험이 있으니"도 다녀온 곳으로 (방문한·방문 경험·경험이 있). "가 본 적 없어요"는 다녀온 게 아님 (적 없·경험이 없 → VISIT_NOT)
const VISIT_RE=/(갔(었|어|다|던|는데|고|지|음|습)|가 ?봤|가 ?본|다녀 ?왔|다녀 ?옴|다녀 ?온|들렀|들렸|먹어 ?봤|먹었|방문했|방문한|방문 ?경험|경험이 ?있|been to|went to|visited|already (went|been|ate|did|done|saw|seen|toured|explored)|(?:we|i)(?:'ve| have) (?:already )?(?:done|seen|explored)|\b(?:did|saw|toured)\b(?=[^.,!?;\n]{0,40}\b(?:yesterday|already|last (?:time|year|week|trip)|before|earlier)\b)|行った|行って(き|来)|行きました|訪れ|訪問し|去过|去了|来过)/;
const VISIT_NOT=/(안 ?가|안 ?갔|못 ?가|못 ?갔|아직|적 ?없|경험이 ?없|never|haven't|have not|not been|行ってない|行っていな|行ってませ|行っていませ|行ったことがない|行ったことがありませ|没去|没有去|还没)/;
// "흰여울 빼고", "태종대 말고", "skip Taejongdae"처럼 빼 달라는 말 (2026-12-02 사용자 요청). 이런 마디의 장소도 똑같이 뺌
// 2026-12-04 데모데이 피드백: "흰여울문화마을은 가고 싶지 않다"가 빼 달라는 말로 안 읽혀 오히려 코스에 들어갔음
//   → 가고 싶지 않·싫다/싫음·별로·관심 없·안 땡겨·안 가도·don't want 등 추가
// 2026-12-21 제보: "삼진 어묵 추천해 주지마"가 빼 달라는 말로 안 읽혀 코스에 들어가고 챗봇이 가게를 설명했음
//   → 추천하지 마·추천 안 해도·넣지 마 / don't recommend·suggest·include / 勧めないで·おすすめしないで·入れないで / 别推荐·不用推荐 추가
const EXCL_RE=/(추천\s*(?:해\s*|하\s*)?(?:주\s*)?(?:지\s*(?:마|말)|지\s*않|안\s*해)|추천\s*말|넣지\s*(?:마|말)|(?:don'?t|do not|never|no need to)\s+(?:recommend|suggest|include|add)|(?:勧|薦|すす)めないで|(?:おすすめ|オススメ|お勧め|お薦め)(?:は|も)?しないで|入れないで|紹介しないで|别推荐|不用推荐|不必推荐|别安排|빼고|빼 ?줘|빼 ?주|빼 ?달|제외|말고|싫|별로|관심 ?없|흥미 ?없|안 ?땡|안 ?갈|안 ?가고 ?싶|안 ?가도|가고 ?싶지 ?않|가고 ?싶진 ?않|원하지 ?않|skip|except|without|exclude|not interested|no interest|don'?t want|do not want|not into|以外|抜き|行きたくない|行かなくて|行かない|は(?:いい|要ら|いら)な|はいいです|は結構|除外|除了|不要|不想去|不去|不用去|不必去|别去|不用了)/;
// 장소 이름을 띄어쓰기와 상관없이 찾는 정규식 ("흰여울 문화마을" = "흰여울문화마을")
const nameRe=n=>new RegExp([...n.replace(/\s+/g,"")].map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s*"),"g");
function visitNameList(){
  const out=[],add=(key,n)=>{n=(n||"").split(/[(（]/)[0].trim().toLowerCase();if(n.replace(/\s/g,"").length>1)out.push([n,key,nameRe(n)])};
  for(const p of PLACES)for(const n of Object.values(p.name))add(p.id,n);
  for(const f of FOOD){add(f.n,f.n);add(f.n,f.n.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,""))}
  for(const [k,list] of Object.entries(VISIT_ALIAS))list.forEach(n=>add(k,n));
  return out.sort((a,b)=>b[0].replace(/\s/g,"").length-a[0].replace(/\s/g,"").length);
}
// 다녀왔다/빼 달라는 말이 가리키는 쪽
// - 한국어·일본어는 말이 장소 뒤에 옴 ("흰여울 빼고", "太宗台以外") → 마디 처음부터 그 말(마지막 것)까지
// - 영어는 말이 장소 앞에 옴 ("skip Taejongdae") → 그 말(첫 것)부터 마디 끝까지
// - 중국어는 앞에도 뒤에도 옴 ("除了太宗台", "去过太宗台", "太宗台去过了", "白滩不用去") → 마디 전체
function avoidArea(s,RE){
  const g=new RegExp(RE.source,RE.flags.replace("g","")+"g");let m,first=null,last=null;
  while((m=g.exec(s))){if(!first)first=m;last=m;if(!m[0].length)g.lastIndex++}
  if(!first)return "";
  if(/[가-힣぀-ヿ]|以外/.test(first[0]))return s.slice(0,last.index+last[0].length);
  // 중국어는 "去过太宗台"도 "太宗台去过了"도 써서 (2026-12-08 제보: 장소가 앞에 오면 못 찾았음) 마디 전체에서 찾음
  if(/[一-鿿]/.test(first[0]))return s;
  return s.slice(first.index);
}
// "가봐서", "가 봐서", "이미 가봄", "먹어봐서"도 다녀왔다는 말 (2026-12-03 제보) → 위 VISIT_RE가 읽는 말로 바꿈
// "다녀와서"는 "다녀와서 밥 먹자"처럼 앞으로 할 일에도 써서 바꾸지 않음
const avoidNorm=raw=>String(raw||"")
  .replace(/가 ?봐 ?서/g,"가 봤어서")
  .replace(/가 ?봄/g,"가 봤음")
  .replace(/먹어 ?봐 ?서/g,"먹어 봤어서");
// 이름을 쉼표·and로 나열하면 마디가 그 자리에서 끊겨 앞 이름을 놓쳤음
//   "삼진어묵, 올리브영은 가 봤으니" → 삼진어묵만 따로 떨어짐 / "visited Samjin and Olive Young" → Olive Young만 따로 떨어짐
// - 쉼표 앞 조각이 장소 이름(+ 랑·하고·도 같은 토씨)뿐이면 뒤 조각과 붙임 (한국어·일본어는 말이 이름 뒤에 옴)
// - and 뒤 조각이 장소 이름뿐이면 앞 조각과 붙임 (영어는 말이 이름 앞에 옴)
// - "태종대 좋아요, 흰여울 빼고"처럼 이름 말고 다른 말이 있으면 붙이지 않음 (태종대까지 빠지지 않게)
const avoidOnlyNames=s=>{
  let t=String(s||"").toLowerCase();
  for(const [,,re] of visitNameList()){re.lastIndex=0;t=t.replace(re," ")}
  return /\S/.test(s)&&!t.replace(/이랑|랑|하고|그리고|및|와|과|도|은|는|&|\band\b|\bthe\b|\s/g,"").length;
};
const avoidJoinLists=txt=>{
  const bits=txt.split(/([,，、])/);let out="";
  for(let i=0;i<bits.length;i++){
    const b=bits[i];
    out+=/^[,，、]$/.test(b)&&avoidOnlyNames(bits[i-1])?" ":b;
  }
  return out.replace(/\band\b(?=([^,.!?;]*))/gi,(m,after)=>avoidOnlyNames(after)?"&":m);
};
// 함께 빼는 곳: 앞 장소를 빼 달라거나 다녀왔다고 하면 뒤 장소도 뺌 (2026-12-14 사용자 요청 "태종대 말하면 짚라인도 같이 빼줘")
// 손님이 뒤 장소 이름을 직접 말했으면("태종대는 빼고 짚라인은 탈래요") 그 말을 따름. 처음 코스 추천(visitedOf)에만 씀
const AVOID_WITH={taejongdae:["zipline"]};
// 글을 마디로 나눠, 다녀왔다/빼 달라는 마디에 나온 장소 → {ids: 뺄 장소, names: 글에서 찾은 이름 정규식}
function avoidScan(raw){
  raw=avoidJoinLists(avoidNorm(raw));
  const ids=new Set(),res=[];
  // "미피카페는 경험이 있으니 카페 385 넣어줘": 있으니·있어서 같은 이음말에서도 끊음 → 뒤쪽 카페 385까지 다녀온 곳으로 빼지 않게 (2026-12-03)
  for(let part of (raw||"").toLowerCase().split(/[.,!?;\n。！？、，]|는데|지만|그리고|으니까|니까|으니|어서|아서|해서|므로|\band\b|\bbut\b|けど|但是/)){
    // "갔다가", "갔다 와서", "들렀다가"는 앞으로 할 일(가서 ~하고)이지 다녀온 게 아님 (2026-12-03 사용자 요청:
    // "미피카페 갔다가 조개구이 먹을거"에서 미피카페·조개구이를 다녀온 곳으로 보고 빼 버렸음)
    const vpart=part.replace(/(갔|들렀|들렸|다녀왔)다 ?(가|와|오|올)/g," ");
    const visit=VISIT_RE.test(vpart)&&!VISIT_NOT.test(vpart),excl=EXCL_RE.test(part);
    if(!visit&&!excl)continue;
    // 마디 전체가 아니라 그 말이 가리키는 쪽에서만 장소를 찾음 (2026-12-03: "흰여울 빼고 태종대 넣어줘"에서 태종대까지 빠졌음)
    let area=(visit?avoidArea(vpart,VISIT_RE):"")+" | "+(excl?avoidArea(part,EXCL_RE):"");
    for(const [n,key,re] of visitNameList()){re.lastIndex=0;if(re.test(area)){ids.add(key);res.push(re);area=area.replace(re," ")}}
  }
  return {ids:[...ids],res};
}
// 처음 코스를 짤 때 뺄 곳 (함께 빼는 곳 AVOID_WITH 포함). AI 기항지 팀 채팅(js/18-team.js)은 avoidScan을 그대로 씀
function visitedOf(raw){
  const ids=avoidScan(raw).ids,low=(raw||"").toLowerCase();
  const said=id=>visitNameList().some(([n,key,re])=>{re.lastIndex=0;return key===id&&re.test(low)});
  for(const id of [...ids])for(const w of AVOID_WITH[id]||[])if(!ids.includes(w)&&!said(w))ids.push(w);
  return ids;
}
// 빼 달라는 장소 이름을 글에서 지움 (07-ai.js askAI가 관심사·콕 집은 장소를 읽기 전에 부름)
function avoidStrip(raw){
  let out=raw||"";
  for(const re of avoidScan(raw).res){const r=new RegExp(re.source,"gi");out=out.replace(r," ")}
  return out;
}
function visitedNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()&&m.visited?m.visited:[];
}
const isVisited=key=>visitedNow().includes(key);
// 관심 없다고 한 관심사 (js/07-ai.js negInterests). 그 종류가 대표(첫 태그)인 장소는 코스에서 뺌
// (2026-12-08: "not into coffee"인데 카페 3곳, "Anything but museums"인데 박물관). 해녀촌(음식·문화·풍경)처럼 대표가 다른 곳은 그대로
function noIntNow(){
  const m=state.aiMood;
  return m&&m.text&&m.text===(state.aiText||"").trim()&&m.noInt?m.noInt:[];
}
const isNoInt=p=>!!(p.tags&&p.tags[0]&&noIntNow().includes(p.tags[0]));
// 지금 글의 값 하나 (aiMood가 그 글로 만든 것일 때만)
const moodFlag=k=>{const m=state.aiMood;return !!(m&&m.text&&m.text===(state.aiText||"").trim()&&m[k])};
// 술이 대표인 곳: 분류가 bar, 술 태그에 +(대표)가 있음, 또는 술 종류 태그가 셋 이상 (2026-12-08: "We don't drink alcohol"인데 스페이스 원지)
// 국밥집·횟집의 소주처럼 곁들이는 곳은 아님
function barOf(key){
  const f=typeof FOOD!=="undefined"&&FOOD.find(x=>x.n===key);if(!f)return false;
  const tg=moodTagsOf(key),dr=tg.filter(t=>t[0]!=="~"&&MOOD_DRINKS.includes(t.replace(/^\+/,"")));
  return f.c==="bar"||dr.some(t=>t[0]==="+")||dr.length>=3;
}
// 휠체어로 가기 어려운 곳 (2026-12-08: "Wheelchair accessible places only"인데 짚라인). 노약자 배려(계단)와 별도
const WHEEL_RE=/wheelchair|휠체어|車椅子|车椅|轮椅|輪椅/;
const NO_WHEEL=["zipline","dongsam"];
// 높은 곳이 무섭다는 말 → 짚라인 빼기 (2026-12-08: "No heights, I'm afraid of heights"인데 짚라인)
const HEIGHT_RE=/\b(?:afraid|scared|fear|terrified) of heights\b|\bno heights\b|\bacrophobi|고소공포|높은 ?(?:곳|데)(?:이|가|을|를|는)? ?(?:무서|싫|못)|高所恐怖|高い所が(?:苦手|怖)|恐高/;
// 노을을 보고 싶다는 말 → 노을 명소인 카페 아게를 다른 카페보다 먼저 (2026-12-15 사용자 요청)
const SUNSET_RE=/노을|석양|일몰|해 ?지는|sunset|夕日|夕焼け|夕陽|日落|夕阳|晚霞/;
// 실내를 원한다는 말 (2026-12-08: "We prefer indoor activities, it's too cold"인데 짚라인·어촌체험). 야외(ENV out) 장소를 뺌
// "not indoor", "실내 말고"처럼 아니라는 말이 붙으면 보지 않음
// (오래된 아이폰 때문에 뒤보기 정규식은 쓰지 않고 앞 글자를 따로 봄)
const INDOOR_RE={test(t){
  const re=/\b(?:indoors?|inside)\b|실내(?! ?말고| ?빼고| ?싫| ?별로)|室内(?!不)|屋内(?!は(?:嫌|苦手|いや))/g;let m;
  while((m=re.exec(t)))if(!/(?:\bnot|\bno|없는)\s*$/.test(t.slice(Math.max(0,m.index-6),m.index)))return true;
  return false;
}};
// 코스: 다녀온 곳·빼 달라는 곳은 점수를 -1로 (09-engine.js의 score는 -1이면 아예 뺌). "콕 집어 말한 곳(want)"이어도 뺌
const scoreBase=score;
score=function(p){
  if(isVisited(p.id)||(p.moodKey&&isVisited(p.moodKey)))return -1;
  if(moodNegOf(p.moodKey||p.id))return -1; // 안 먹는다고 한 음식의 가게 ("회 말고" → 횟집)
  if(isNoInt(p)&&!(p.wantBoost>=8)&&!state.a.want?.includes(p.id))return -1; // 관심 없다고 한 종류 ("not into coffee" → 카페). 이름을 말한 곳은 남김
  if(moodFlag("noDrink")&&barOf(p.moodKey||p.id)&&!(p.wantBoost>=8))return -1; // 술 안 마심 → 술집
  if(moodFlag("wheel")&&NO_WHEEL.includes(p.id))return -1; // 휠체어 → 짚라인·어촌체험
  if(moodFlag("height")&&p.id==="zipline"&&!(p.wantBoost>=8))return -1; // 높은 곳 무서움 → 짚라인
  if(moodFlag("indoor")&&(ENV[p.id]||"out")==="out"&&!p.food&&!(p.wantBoost>=8)&&!state.a.want?.includes(p.id))return -1; // 실내만 → 야외 장소
  const s=scoreBase(p);
  if(s<0)return s;
  // 질문 칸 상황(소주·회·디저트 등)과 맞는 곳은 크게 올림 (맛집 후보·코스 장소 모두)
  // 맛집 목록에서 온 후보는 +4 더: 식사 자리가 코스에 한 번뿐이라, 안 그러면 같은 태그의 코스 장소(해녀촌 등)가 늘 그 자리를 가져감
  const moods=moodNow().filter(k=>MOOD_FOOD.includes(k)||MOOD_CAFE.includes(k));
  const mh=moods.length?moodHit(p.moodKey||p.id,moods).score:0;
  // AI가 고른 가게는 앞에 고른 가게일수록 더 올림 (1등 +10, 2등 +9 …)
  const pk=picksNow().indexOf(p.moodKey||p.id),pb=pk<0?0:10-pk;
  return s+mh*3+pb+(p.courseFood&&(mh||pb)?4:0)+(p.wantBoost||0)+(p.id==="cafeage"&&moodFlag("sunset")?12:0); // 노을 → 카페 아게 먼저 (SUNSET_RE)
};

/* ---------- 코스에도 맛집 목록(js/11-food.js)을 넣음 (2026-12-02 사용자 요청: "뭘 검색해도 영도 22곳밖에 안 나와") ----------
   - 원래 코스는 PLACES 22곳에서만 골랐음. 이제 아래 맛집·카페를 코스 후보에 더해서 엔진(09-engine.js plan)이 같이 고름
     · 질문 칸에 상황(소주·맥주·회·국밥·디저트 등)을 말했으면: 그 상황에 맞는 맛집 3곳 + 카페 2곳 (맞춤 탭 TOP 5와 같은 순위)
     · 상황은 없고 관심사가 음식·카페면: 구글 리뷰 수 TOP 맛집 3곳 / 카페 2곳
     · 질문 칸에 맛집 이름을 콕 집어 말했으면("빨간등대 가고 싶어요") 그 가게도 (코스 장소의 want처럼 +8)
   - 쉬는 날·다녀온 곳·빼 달라는 곳은 넣지 않음. 영업시간·브레이크타임은 엔진이 원래대로 지킴
   - 구역(E/W)과 순서(seq)는 가장 가까운 코스 장소를 따라감 → 동쪽·서쪽 한 방향 코스 규칙이 그대로 맞음
   - 코스에 뽑힌 가게만 '내가 추가한 곳'(state.customPlaces)에 저장 → 일정 탭에서 고치거나 지도에 그릴 때도 찾을 수 있게
   - 사용자가 일정을 직접 고친 경우(state.route)에는 건드리지 않음 */
const COURSE_FOOD_N=3,COURSE_CAFE_N=2;
function courseFoodObj(f,boost,hit){
  const id=foodPid(f),cafe=myIsCafeFood(f),LS=Object.keys(FT);
  COORD[id]=f.ll;ENV[id]="in";
  // 가장 가까운 코스 장소의 구역·순서를 따름 (영도 밖 쇼핑은 빼고)
  let near=null;
  for(const p of PLACES){if(p.zone!=="E"&&p.zone!=="W"||!COORD[p.id])continue;const d=km(id,p.id);if(!near||d<near.d)near={d,p}}
  const h=foodHours(f.h); // "17:00~다음 날 01:00"처럼 자정을 넘기는 곳, 요일마다 다른 곳도 foodHours(js/11-food.js)가 읽음
  const T=moodT(),lbl=hit&&hit.length?`✓ ${hit.map(k=>T[k]).join("·")}`:"";
  // 미피카페는 카페이면서 쇼핑(beauty) (2026-12-21 사용자 요청 "미피카페는 쇼핑과 카페 두 군데로")
  return {id,moodKey:f.n,zone:near?near.p.zone:"W",seq:near?near.p.seq+0.05:0,dwell:cafe?40:60,tags:[cafe?"cafe":"food",...(SOUV_SHOPS.includes(f.n)?["beauty"]:[])],
    stairs:false,meal:!cafe,indoor:true,custom:true,food:true,courseFood:true,ll:f.ll.slice(),wantBoost:boost||0,
    name:Object.fromEntries(LS.map(k=>[k,foodNameL(f,k)])),
    d:Object.fromEntries(LS.map(k=>[k,[FT[k].cat[f.c]||"",foodDescL(f,k),lbl].filter(Boolean).join(" · ")])),...h};
}
// 소품샵·기념품을 말하면 코스에 넣을 가게 (2026-12-08 사용자 요청). 맛집 목록(js/11-food.js)의 이름으로 적음
// 코스 장소(js/02-places.js)는 SOUV_PLACES에 id로 → js/07-ai.js askAI가 콕 집은 곳(want)으로 넣음
const SOUV_SHOPS=["미피카페 부산"],SOUV_PLACES=["badashop"];
const SOUV_RE=/소품|기념품|굿즈|선물\s?(?:가게|샵|사고|살|사러)|souvenir|gift shop|lifestyle (?:store|shop)|お土産|おみやげ|雑貨|グッズ|ギフトショップ|纪念品|紀念品|伴手礼|文创|杂货|雜貨|礼品店|禮品店|生活用品店/; // lifestyle store·ギフトショップ·杂货店·礼品店: 2026-12-21 사용자 요청 (쇼핑 관심사에도 넣음, js/07-ai.js)
const SOUV_NO_AFTER=/^[^.,!?\n。！？、，]{0,8}?(?:싫|말고|빼고|빼 ?줘|필요 ?없|관심 ?없|안 ?사|안 ?가|별로|샀|いらな|いりませ|買いました|不要|买了|买过)/;
const SOUV_NO_BEFORE=/(?:\bno|\bnot|without|(?:don['’]?t|do not) (?:want|need)|already bought|不要|不想买?|不买)\s?(?:any |to buy )?$/;
// 글이 소품샵·기념품을 원한다는 말인지 (필요 없다·이미 샀다는 아님)
function souvAsk(raw){
  const s=String(raw||"").toLowerCase(),x=SOUV_RE.exec(s);
  return !!x&&!SOUV_NO_AFTER.test(s.slice(x.index+x[0].length))&&!SOUV_NO_BEFORE.test(s.slice(0,x.index));
}
function souvFoods(){
  return souvSide()==="miffy"?FOOD.filter(f=>SOUV_SHOPS.includes(f.n)):[];
}
/* 소품샵 → 바다상점과 미피카페 중 한 곳만 (2026-12-21 사용자 요청 "소품샵이라는 키워드가 들어왔을 때 선호도는 쇼핑으로 넣고
   바다상점이나 미피카페 두 군데 중 하나로, 다른 곳 버튼 누르면 두 군데 돌아가면서"). 예전(2026-12-08): 두 곳 다 넣음
   - 처음 코스는 손님(기기)·날짜마다 정해짐(crowdRnd). "다른 곳"은 js/12g-reroll.js rerollPlan이 번갈아 넣음
   - 카페가 싫다고 했거나 미피카페에 갈 수 없는 날이면 바다상점. 두 곳 중 하나라도 이름을 말했으면 하지 않음(null) → 말한 곳은 그대로 넣음
   "badashop" | "miffy" | null(소품샵을 말하지 않음) */
function souvText(){const m=state.aiMood;return m&&m.text&&m.text===(state.aiText||"").trim()?m.text:""}
function souvNamed(){
  const raw=String(state.aiText||"").toLowerCase();
  return (typeof wantIds==="function"&&wantIds(raw).some(id=>SOUV_PLACES.includes(id)))||wantFoodsNow().some(f=>SOUV_SHOPS.includes(f.n));
}
function souvMiffyOk(){
  const m=state.aiMood,f=FOOD.find(x=>SOUV_SHOPS.includes(x.n));
  return !!f&&!(m&&m.cafe===0)&&myFoodOk(f)&&!isVisited(f.n)&&!moodNegOf(f.n);
}
function souvSide(){
  const t=souvText();
  if(!t||!souvAsk(t)||souvNamed())return null;
  if(!souvMiffyOk())return "badashop";
  return crowdRnd("souv")<.5?"badashop":"miffy";
}
function courseFoodCands(){
  if(state.route)return [];
  const moods=moodNow(),ints=state.a.interests||[],out=new Map();
  const ok=f=>f.ll&&myFoodOk(f)&&!isVisited(f.n)&&!moodNegOf(f.n);
  // 관심 없다고 한 종류(카페 등)는 넣지 않음. 단 이름을 콕 집어 말한 가게(boost 8)는 넣음 ("카페투어는 싫고 미피카페만")
  const add=(f,boost,hit)=>{if(f&&ok(f)&&!out.has(f.n)&&(boost>=8||!noIntNow().includes(myIsCafeFood(f)?"cafe":"food")))out.set(f.n,courseFoodObj(f,boost,hit))};
  const pick=(cafe,moodList,top,n)=>{
    const ms=moods.filter(k=>moodList.includes(k));
    const cands=FOOD.filter(f=>ok(f)&&myIsCafeFood(f)===cafe).map(f=>({key:f.n,f,rv:f.rv}));
    if(ms.length||cands.some(c=>picksNow().includes(c.key))){for(const c of moodRank(cands,ms,top).slice(0,n))add(c.f,0,c.hit);return}
    if(!ints.includes(cafe?"cafe":"food"))return;
    // 크루즈 승객이 많은 날은 후보를 두 배로 넓혀 손님을 나눔 (js/09d-crowd.js)
    const m=typeof crowdOn==="function"&&crowdOn()?n*2:n;
    let k=0;for(const [name] of top){if(k>=m)break;const f=FOOD.find(x=>x.n===name);if(f&&ok(f)&&myIsCafeFood(f)===cafe){add(f,0,null);k++}}
  };
  pick(false,MOOD_FOOD,MY_TOP,COURSE_FOOD_N);
  pick(true,MOOD_CAFE,MY_CAFE_TOP,COURSE_CAFE_N);
  // 콕 집어 말한 맛집
  for(const f of [...wantFoodsNow(),...souvFoods()]){if(out.has(f.n))out.get(f.n).wantBoost=8;else add(f,8,null)}
  return [...out.values()];
}
// 손님이 이름을 콕 집어 말한 맛집·카페 (빼 달라는 이름은 지운 글에서 찾음). 예: "미피카페 가기로 했어" → 미피카페 부산
function wantFoodsNow(){
  const m=state.aiMood,raw=m&&m.text&&m.text===(state.aiText||"").trim()?avoidStrip(m.text).toLowerCase():"";
  if(!raw)return [];
  return FOOD.filter(f=>[f.n,f.n.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,""),...(VISIT_ALIAS[f.n]||[])]
    .some(n=>n.replace(/\s/g,"").length>1&&nameRe(n.toLowerCase()).test(raw)));
}
/* 결과 화면 안내: 콕 집어 말한 곳이 시간이 모자라 코스에서 빠졌을 때 (2026-12-04 사용자 요청)
   "아빠랑 조개구이 먹고 미피카페 가기로 했어" + 남은 시간 2시간 → 조개구이촌만 들어가고 미피카페는 말없이 빠졌었음
   - 그날 갈 수 없는 곳(휴무·날씨·계단 등으로 뺀 곳, 다녀온 곳, 빼 달라고 한 곳)은 여기서 말하지 않음 → 시간 때문에 빠진 곳만
   - 경로를 직접 고친 경우(state.route)는 손님이 고른 대로라 안내하지 않음 */
function wantMissNote(r){
  if(!r||r.custom||state.route)return "";
  const L=state.lang,ids=new Set(r.chosen.map(p=>p.id)),miss=[];
  for(const id of state.a.want||[]){
    if(SOUV_PLACES.includes(id)&&souvSide())continue; // 소품샵으로 넣은 바다상점은 미피카페와 번갈아 들어감 (souvSide)
    const p=PLACES.find(x=>x.id===id);
    if(p&&!ids.has(id)&&score(p)>0)miss.push(p.name[L].split(" (")[0].split("（")[0]);
  }
  for(const f of wantFoodsNow())
    if(f.ll&&myFoodOk(f)&&!isVisited(f.n)&&!moodNegOf(f.n)&&!ids.has(foodPid(f)))miss.push(foodNameL(f,L));
  if(!miss.length)return "";
  const n=[...new Set(miss)].join(", ");
  return ({ko:`말씀하신 ${n}은(는) 남은 시간 안에 다 넣지 못해 이번 코스에서 빠졌어요.`,
    en:`We couldn't fit ${n} into the time you have, so it's not in this course.`,
    ja:`ご希望の${n}は、残りの時間に収まらずコースに入れられませんでした。`,
    zh:`您提到的${n}在剩余时间内放不下，所以没有放进这条路线。`})[L]||"";
}
// 소품샵으로 미피카페 차례면 바다상점을, 바다상점 차례면 미피카페를 처음 코스에 넣지 않음 (위 souvSide. "다른 곳"에서는 번갈아 넣음)
let souvPlanOn=false;
{
  const souvScore=score;
  score=function(p){
    if(souvPlanOn&&SOUV_PLACES.includes(p.id)&&souvSide()==="miffy")return -1;
    return souvScore(p);
  };
}
const planBase=plan;
plan=function(){
  let extra=courseFoodCands();
  if(souvSide()==="badashop")extra=extra.filter(p=>!SOUV_SHOPS.includes(p.moodKey));
  if(!extra.length){souvPlanOn=true;try{return planBase()}finally{souvPlanOn=false}}
  PLACES.push(...extra);
  let r;
  souvPlanOn=true;
  try{r=planBase()}finally{souvPlanOn=false;for(const p of extra){const i=PLACES.indexOf(p);if(i>=0)PLACES.splice(i,1)}}
  // 코스에 뽑힌 가게만 저장
  let saved=false;
  for(const p of r.chosen)if(p.courseFood&&!state.customPlaces.some(q=>q.id===p.id)){state.customPlaces.push(p);saved=true}
  if(saved)saveCustom();
  return r;
};
