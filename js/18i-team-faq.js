/* AI 기항지 팀: 앱 사용법 자주 묻는 질문(FAQ)에 정해진 짧은 답
   담당: ③ AI·동선 (2026-12-10 사용자 요청: 핵심만, 초보자도 알기 쉽게, AI 토큰을 쓰지 않게)
   - 아래 질문을 알아들으면 AI(/chat, /ask)를 부르지 않고 바로 답함. 일정은 바꾸지 않음
   - 답에 쓰는 버튼 이름은 실제 화면 글자와 같게 맞춤 (바뀌면 여기도 고쳐 주세요)
     · 언어: 화면 위 한·EN·日·中 (js/06-app.js renderLang)
     · 맛집 넣기: 🍜 맛집·장소 탭 "＋ 고르기" → "이 장소들로 일정 만들기" (js/16e-food-pick.js, 탭 이름은 js/16h-place-pick.js)
     · 머무는 시간: 🕒 일정 탭 "머무는 시간" 칸 (js/12-result.js)
     · 알림: 결과 화면 출발 시간 상자 "🔔 귀선 알림 받기" → "알림 켜기" (js/19-return-alert.js, js/19-push.js). 아이폰은 홈 화면에 추가한 앱에서만
     · 화장실: 🗺️ 지도 탭 "🚻 화장실 표시" → 가까운 5곳 (js/13b-toilets.js)
     · 처음부터: 화면 아래 "처음부터" 버튼 (js/12-result.js)
   - 원래 대화 처리(js/18b-team-chat.js teamSend)는 그대로 두고, 그 앞에서 이 말만 먼저 가로챔 */

const TEAM_FAQ=[
  {k:"lang",re:/언어\s*(?:를|을)?\s*(?:어떻게|바꾸|바꿔|변경|설정)|(?:영어|일본어|중국어|한국어)로\s*(?:바꿔|바꾸|변경)|(?:change|switch)\s+(?:the\s+)?language|言語.{0,4}(?:変|切り替|設定)|(?:切换|切換|更改|更换|换)语言|语言.{0,4}(?:切换|设置|更改)/i,
   a:{ko:"화면 위 한 · EN · 日 · 中 버튼을 누르면 언어가 바뀌어요.",
      en:"Tap 한 · EN · 日 · 中 at the top of the screen to change the language.",
      ja:"画面上の 한 · EN · 日 · 中 ボタンで言語を変えられます。",
      zh:"点屏幕上方的 한 · EN · 日 · 中 按钮即可切换语言。"}},
  {k:"food",re:/맛집\s*(?:을|를)?\s*(?:코스|경로|일정)에\s*(?:어떻게\s*)?(?:넣|추가)|맛집\s*추가|add\s+(?:a\s+)?(?:restaurant|food|caf[eé]|place to eat)s?\s+to\s+(?:my\s+|the\s+)?(?:route|course|plan|itinerary)|(?:お店|グルメ|飲食店|レストラン)を?(?:コース|ルート|日程)に(?:追加|入れ)|(?:美食|餐厅|餐廳|饭店).{0,3}(?:加入|加到|添加)/i,
   a:{ko:"🍜 맛집·장소 탭에서 ＋ 고르기로 담고, 이 장소들로 일정 만들기를 누르세요.",
      en:"In the 🍜 Food & places tab, tap ＋ Pick, then Build my schedule.",
      ja:"🍜 グルメ・スポットタブで ＋ 選ぶ を押し、この場所で日程を作る を押してください。",
      zh:"在 🍜 美食·景点 标签页点 ＋ 选择，再点 用这些地点生成行程。"}},
  {k:"stay",re:/(?:머무는|머물|체류)\s*시간|(?:change|edit|adjust)\s+(?:the\s+)?(?:time there|stay time|time i stay|time we stay)|滞在時間|停留时间|停留時間/i,
   a:{ko:"🕒 일정 탭에서 장소마다 있는 머무는 시간 칸에 분을 적으세요.",
      en:"In the 🕒 Schedule tab, type the minutes in the Time there box for each place.",
      ja:"🕒 日程タブで、各場所の 滞在時間 欄に分数を入力してください。",
      zh:"在 🕒 行程 标签页，在每个地点的 停留时间 栏填写分钟数。"}},
  {k:"push",re:/알림|notification|通知/i,
   a:{ko:"출발 시간 상자의 🔔 귀선 알림 받기 → 알림 켜기를 누르세요. 아이폰은 홈 화면에 추가한 앱에서만 돼요.",
      en:"Tap 🔔 Get return alerts in the departure time box → Turn on notifications. On iPhone, it only works in the Home Screen app.",
      ja:"出発時間の欄の 🔔 帰船通知を受け取る → 通知をオンにする を押してください。iPhoneはホーム画面に追加したアプリでのみ使えます。",
      zh:"点出发时间框里的 🔔 接收回船提醒 → 开启通知。iPhone 需从主屏幕上的应用打开才可使用。"}},
  {k:"wc",re:/화장실|toilet|restroom|bathroom|washroom|トイレ|お手洗い|厕所|廁所|洗手间|洗手間|卫生间|衛生間/i,
   a:{ko:"🗺️ 지도 탭에서 🚻 화장실 표시를 누르면 가까운 화장실 5곳이 보여요.",
      en:"In the 🗺️ Map tab, tap 🚻 Show restrooms to see the 5 nearest.",
      ja:"🗺️ 地図タブで 🚻 トイレ表示 を押すと、近いトイレ5か所が出ます。",
      zh:"在 🗺️ 地图 标签页点 🚻 显示厕所，可看到最近的5个厕所。"}},
  // AI가 "10%가 관례"라고 틀리게 답해서 정해진 답으로 (2026-12-17). "여행 팁"은 아님
  {k:"tip",re:/(?:^|[^가-힣])팁(?:을|은|도|이|문화)? ?(?:얼마나? ?)?(?:줘야|주어야|줘도|주나|주는|줄까|내야|내나|문화|얼마|필요)|봉사료|\btipping\b|\b(?:leave|pay) (?:a )?tips?\b|\btips? (?:required|expected|customary|needed|necessary)\b|\b(?:should|do|need|have|must|supposed)\b.{0,14}\btip\b(?! (?:for|on|about)\b)|チップ.{0,8}(?:必要|払|渡|いり|要|いくら|置|文化)|小[费費]/i,
   a:{ko:"한국에서는 팁을 주지 않아도 돼요. 식당·카페·택시 모두 표시된 금액만 내면 돼요.",
      en:"No need to tip in Korea. At restaurants, cafés and in taxis, just pay the price shown.",
      ja:"韓国ではチップは必要ありません。食堂・カフェ・タクシーは、表示された金額だけ払えば大丈夫です。",
      zh:"在韩国不需要给小费。餐厅、咖啡店和出租车，只付标示的金额就可以。"}},
  // 아래 세 개는 AI가 엉뚱하거나 확인 안 된 답을 해서 정해진 답으로 (2026-12-17 사용자 요청: 모르는 건 모른다고)
  // 영도대교 들어 올리기 ("영도대교 시간"·"영도대교 몇시"도 이 답. 가는 시간·귀항 시간을 묻는 말은 아님, 2026-12-18 제보): 2026-10-10부터 설비 점검으로 중단, 재개 일정 미정 (부산시설공단 발표, 2026-10-08 보도). 다시 시작하면 여기와 js/02-places.js bridge 설명을 고쳐 주세요
  {k:"lift",re:/^(?!.*(?:근처|주변|맛집|카페|넣|빼|들[렸러]|가는|가면|걸려|걸리|돌아가|돌아와|복귀|승선|터미널|\bnear|restaurant|caf[eé]|\bget to\b|how long|近く|附近|开车|開車|离开))(?=.*(?:영도 ?(?:대교|다리)|yeongdo ?bridge|影島大橋|影[岛島]大[桥橋])).*(?:들려|들리|들어|올라|올려|열[려리]|여[나는]|도개|시간|몇 ?시|\blift|\brais|\bopens?\b|\bgo(?:es)? up\b|\btimes?\b|開|跳|上が|时间|時間|何時|几点|幾點|开|升|抬)|도개 ?(?:행사|시간|교|는|은|언제|볼)|\bbridge[- ]lift/i,
   a:{ko:"영도대교는 배가 지나갈 수 있게 다리 한쪽을 들어 올리도록 1934년에 만든 다리예요.\n원래 매주 토요일 오후 2시에 들어 올리는 행사를 했지만, 2026년 10월 10일부터 설비 점검으로 중단됐어요. 걸어서 건너는 건 가능해요.\n다시 시작했는지는 부산시설공단 홈페이지에서 확인해 주세요.",
      en:"Yeongdo Bridge was built in 1934 so that one side could be raised to let ships pass.\nIt used to be raised every Saturday at 2 pm, but this has been suspended since October 10, 2026 for equipment checks. You can still walk across.\nTo see if it has started again, check the Busan Infrastructure Corporation website.",
      ja:"影島大橋は、船が通れるように片側を跳ね上げる橋として1934年に造られました。\n以前は毎週土曜日の午後2時に橋を上げていましたが、2026年10月10日から設備点検のため中止されています。歩いて渡ることはできます。\n再開したかどうかは、釜山施設公団のホームページでご確認ください。",
      zh:"影岛大桥建于1934年，桥的一侧可以升起，让船只通过。\n以前每周六下午2点会升桥，但从2026年10月10日起因设备检查暂停。仍然可以步行过桥。\n是否已经恢复，请查看釜山设施公团的官网。"}},
  // 영도 이름의 유래: AI가 "영주들이 사는 곳"이라고 지어내서 정해진 답으로 (2026-12-21)
  // 출처: 한국민족문화대백과 "영도"(encykorea.aks.ac.kr/Article/E0037296), 부산시 지명 유래. 영도대교·다른 장소의 이름을 묻는 말은 아님
  {k:"name",re:/왜 ?영도(?:라|로 ?불|예|에요|야|인|일|지|\?|$)|영도(?:는|가|를|란|라는)? ?(?:왜|어쩌다|어떻게) ?(?:영도|이름|그렇게 ?(?:불|부))|영도(?:의|라는|란)? ?(?:이름|지명)?(?:의|은|이|에)? ?(?:유래|어원|뜻|의미|담긴)|영도(?:가|는|란|라는 ?(?:게|건|말이|이름이))? ?무슨 ?(?:뜻|의미)|절영도|\bwhy\b.{0,20}\b(?:called|named)\b.{0,12}\byeongdo\b(?! bridge)|\bwhy\b.{0,12}\byeongdo\b(?! bridge).{0,8}\b(?:called|named)\b|\bwhat does (?:the (?:name|word) )?["'“]?yeongdo\b(?! bridge).{0,3} mean|\b(?:origin|meaning) of (?:the name )?["'“]?yeongdo\b(?! bridge)|\byeongdo(?:'s)? (?:name )?(?:origin|meaning)|(?:なぜ|どうして)影島(?!大橋)(?:と|って|という)|影島(?!大橋)(?:は|って)?(?:なぜ|どうして)影島|影島(?:という|の)?(?:名前|地名)?の?(?:由来|語源|意味)|(?:为什么|為什麼|为何)(?:叫|称为|叫做)?影[岛島](?![大]|有)|影[岛島](?:为什么|為什麼|为何)叫|影[岛島](?:这个|的)?(?:名字|地名|名称)?(?:的)?(?:由来|來歷|来历|含义|意思)/i,
   a:{ko:"영도의 옛 이름은 '절영도(絶影島)'예요. 이 섬에서 기르던 말이 그림자가 안 보일 만큼 빨리 달렸다는 이야기에서 온 이름이라고 전해져요.",
      en:"Yeongdo's old name was Jeoryeongdo (絶影島), the \"island of the cut-off shadow\". The story goes that horses raised here ran so fast that their shadows couldn't be seen.",
      ja:"影島の昔の名前は「絶影島（チョリョンド）」です。この島で育てられた馬が、影が見えないほど速く走ったという話から付いた名前と伝えられています。",
      zh:"影岛的旧名是“绝影岛（絶影島）”。相传岛上饲养的马跑得极快，快到看不见影子，因此得名。"}},
  {k:"money",re:/환전|\bcurrency exchange\b|\bmoney ?changer|\b(?:ex)?change (?:(?:some|my|our) )?(?:money|currency|cash|dollars|yen|yuan)\b|両替|[换換][钱錢]|[兑兌][换換](?!券)/i,
   a:{ko:"크루즈터미널에 환전소가 있는지는 확인되지 않았어요. 터미널 직원이나 관광통역안내 1330에 물어보세요.\n시내 은행에서 환전할 수 있고, 여권이 필요해요. 여는 날과 시간은 은행에 확인해 주세요.",
      en:"I can't confirm whether there's a currency exchange at the cruise terminal. Please ask the terminal staff or call the 1330 Korea Travel Helpline.\nYou can exchange money at banks in the city with your passport. Please check the bank's opening days and hours first.",
      ja:"クルーズターミナルに両替所があるかどうかは確認できていません。ターミナルの係員か、観光通訳案内1330にお尋ねください。\n市内の銀行で両替でき、パスポートが必要です。営業日と時間は銀行にご確認ください。",
      zh:"目前无法确认邮轮码头是否有货币兑换处，请询问码头工作人员或拨打旅游咨询热线1330。\n可以凭护照在市内银行换钱，营业日期和时间请先向银行确认。"}},
  {k:"taxi",re:/택시(?:는|를|은)? ?(?:어떻게|어디서|부르|불러|불를|잡|호출|앱|타려면)|어떻게 ?택시|\b(?:call|get|hail|book|order|find|catch) (?:a |an )?(?:taxi|cab)\b|\b(?:taxi|cab) app|タクシー(?:は|を|って)? ?(?:どう|どこで|呼|拾|つかま|アプリ)|(?:叫|打|拦|攔)(?:一?[辆輛])?(?:出租[车車]|[计計]程[车車]|的士)|(?:出租[车車]|[计計]程[车車])(?:怎么|怎麼|在哪)/i,
   a:{ko:"길에서 빈 택시에 손을 들거나, k.ride·Uber 같은 앱으로 부를 수 있어요.",
      en:"Wave down an empty taxi on the street, or call one with an app such as k.ride or Uber.\nAsk me something like \"How do I get to Huinnyeoul Village?\" and I'll also give you the Korean name to show the driver.",
      ja:"道で空車のタクシーに手を挙げるか、k.rideやUberなどのアプリで呼べます。\n「白瀬文化村へはどう行きますか？」のように聞くと、運転手さんに見せる韓国語の名前もご案内します。",
      zh:"可以在路边招手拦空车，也可以用 k.ride、Uber 等应用叫车。\n问我“怎么去白滩文化村？”这样的问题，我还会告诉您给司机看的韩语名称。"}},
  // 삼진어묵 대표 메뉴 (2026-12-18 제보: "삼진어묵에서 제일 유명한 어묵 말해줘" → 인기 밥집 3곳을 보여 줌, AI는 근거 없이 "어묵볶음"이라고 함)
  // 어묵고로케: 여러 소개 글(식신·엘르 등)에서 대표 메뉴로 꼽음. 공식 메뉴판·가격은 확인 못 해서 가게에서 확인하라고 함
  {k:"samjin",re:/^(?!.*(?:근처|주변|가는|가려|가요|가\?|어떻게 가|넣|빼|몇 ?시|열어|닫|\bnear|\bget to\b|\bhow (?:do|can) i go|近く|附近|怎么去|行き方))(?=.*(?:삼진|samjin|サムジン|三進|三进)).*(?:유명|대표|인기|맛있|추천|뭐 ?먹|뭘 ?먹|메뉴|시그니처|\bfamous|\bsignature|\bbest\b|\bpopular|\bmust|\bwhat (?:to|should i) (?:eat|get|try|buy)|有名|人気|おすすめ|名物|一番|招牌|出名|推荐|必吃|最好吃)/i,
   a:{ko:"삼진어묵 본점은 1953년부터 이어 온 어묵 가게예요. 어묵 속에 치즈·고추 등을 넣어 튀긴 '어묵고로케'가 가장 잘 알려져 있어요.\n지금 파는 메뉴와 가격은 가게에서 확인해 주세요.",
      en:"Samjin Eomuk's main store has been making fish cakes since 1953. It's best known for its fish cake croquettes (eomuk croquette), fried fish cake stuffed with things like cheese or chili.\nPlease check the current menu and prices at the shop.",
      ja:"サムジン練り物本店は1953年から続く練り物（かまぼこ）のお店です。チーズや唐辛子などを包んで揚げた「かまぼこコロッケ」が一番よく知られています。\n今のメニューと値段はお店でご確認ください。",
      zh:"三进鱼糕总店是从1953年经营至今的鱼糕店，最有名的是包着芝士、辣椒等馅料油炸的“鱼糕可乐饼”。\n现在的菜单和价格请在店里确认。"}},
  {k:"again",re:/처음부터|처음으로|다시\s*시작|start\s+(?:over|again)|restart|from the (?:beginning|start)|最初から|やり直|重新开始|重新開始|从头|從頭/i,
   a:{ko:"화면 아래 처음부터 버튼을 누르세요.",
      en:"Tap Start over at the bottom of the screen.",
      ja:"画面下の 最初から ボタンを押してください。",
      zh:"点屏幕下方的 重新开始 按钮。"}}
];

/* 맛집 대표 메뉴 (2026-12-18 사용자 요청: 확실한 곳만 챗봇 답에. AI는 가게를 헷갈리거나 지어냄)
   - 출처·확실도: research/대표메뉴-맛집39-2026-12-18.md ("높음"인 곳만. 삼진어묵은 위 samjin)
   - 열쇠 = js/11-food.js 가게 이름. 화면 이름은 js/11d-food-names.js FOOD_NAME_T에서 가져옴
   - n = 가게를 부르는 말(4개 언어), m = [한, 영, 일, 중] 대표 메뉴 (한국어는 "~예요/이에요"까지)
   - 메뉴가 바뀌면 여기 한 줄만 고쳐 주세요 */
const TEAM_MENU={
  "그라치에":{n:"그라치에|grazie|グラッチェ",m:["감자 뇨끼와 통오징어 먹물 리조또예요","potato gnocchi and squid-ink risotto with a whole squid","ポテトニョッキと、イカを丸ごとのせたイカ墨リゾット","土豆面疙瘩（gnocchi）和整只鱿鱼的墨鱼汁烩饭"]},
  "스페이스 원지":{n:"(?:스페이스 ?)?원지|space ?wonji|スペース ?ウォンジ",m:["문어샐러드예요","the octopus salad","タコのサラダ","章鱼沙拉"]},
  "몽작":{n:"몽작|mongjak|モンジャク",m:["특 한돈꽃삼겹(국내산 돼지 삼겹살)이에요","premium Korean pork belly (Handon kkot-samgyeop)","韓国産豚のサムギョプサル（特ハンドンコッサムギョプ）","韩国产五花肉（特级韩豚花五花）"]},
  "재기돼지국밥":{n:"재기 ?(?:돼지)?국밥|jaegi|ジェギ",m:["돼지국밥이에요. 순대를 곁들이는 손님이 많아요","pork rice soup (dwaeji gukbap); many people add sundae (Korean sausage)","テジクッパ（豚肉のスープご飯）です。スンデ（韓国の腸詰め）を一緒に頼む人も多いです","猪肉汤饭，很多客人会加点米肠"]},
  "아르프":{n:"아르프|\\barp\\b|アルプ",m:["고사리 파스타와 비건 버거예요","bracken (gosari) pasta and the vegan burger","ワラビのパスタとヴィーガンバーガー","蕨菜意面和纯素汉堡"]},
  "도날드즉석떡볶이":{n:"도날드|donald|ドナルド",m:["즉석떡볶이예요. 후식으로 뻥크림(뻥튀기에 아이스크림)도 많이 먹어요","cook-at-your-table tteokbokki; for dessert, try 'ppeong-cream' (ice cream between puffed rice crackers)","即席トッポッキです。デザートのポンクリーム（ポン菓子でアイスを挟んだもの）も人気です","现煮炒年糕，饭后还可以吃“爆米饼冰淇淋”"]},
  "제주복국":{n:"제주 ?복국|jeju ?bokguk|済州フグ|济州河豚",m:["까치복 코스(복어 요리)예요","the kkachibok (pufferfish) course","カチボク（フグ）のコース","喜鹊河豚套餐"]},
  "태종대짬뽕":{n:"태종대 ?짬뽕|taejongdae ?jjamppong|太宗台 ?チャンポン|太宗台 ?炒码面",m:["낙지를 통째로 올린 태종대짬뽕이에요","its namesake jjamppong, a spicy seafood noodle soup topped with a whole octopus","テナガダコを丸ごとのせた太宗台チャンポン","放了整只章鱼的太宗台炒码面"]},
  "선인장식당 영도본점":{n:"선인장 ?식당|seoninjang|cactus restaurant|ソニンジャン|仙人掌食堂",m:["한우·한돈으로 만든 수제 함박스테이크예요","handmade hamburg steak of Korean beef and pork","韓牛と韓国産豚の手作りハンバーグ","用韩牛和韩猪做的手工汉堡排"]},
  "화복반점":{n:"화복 ?반점|hwabok|ファボク|和福饭店",m:["짜장면이에요","jajangmyeon (black bean sauce noodles)","ジャジャン麺（黒みそ麺）","炸酱面"]},
  "백설대학":{n:"백설 ?대학|baekseol|ペクソル|白雪大学",m:["쫄우동과 유부김밥이에요","jjol-udon (chewy udon) and fried-tofu gimbap","チョルうどん（もちもちうどん）と油揚げキンパ","劲道乌冬和油豆腐紫菜包饭"]},
  "카페 385":{n:"카페 ?385|385 ?카페|caf[eé] ?385|カフェ ?385|385 ?咖啡",m:["영도할매빵(고구마·크림치즈 머핀)과 연탄빵이에요","Yeongdo halmae-ppang (a sweet potato and cream cheese muffin) and yeontan-ppang (briquette-shaped bread)","影島ハルメパン（サツマイモとクリームチーズのマフィン）と練炭パン","影岛奶奶面包（红薯奶油奶酪松饼）和煤球面包"]},
  "선생조고매":{n:"(?:선생 ?)?조고매|jogomae|チョゴメ",m:["고구마 모양의 영도 조고매빵과 꿀고매라떼예요","Jogomae bread (shaped like a sweet potato) and the honey sweet potato latte","サツマイモの形をしたチョゴメパンと、ハチミツさつまいもラテ","红薯造型的面包和蜂蜜红薯拿铁"]},
  "무명일기":{n:"무명 ?일기|mumyeong|ムミョンイルギ|无名日记",m:["한식 브런치 '영도소반'이에요","'Yeongdo Soban', a Korean-style brunch set","韓国式ブランチ「影島ソバン」","韩式早午餐“影岛小盘”"]}
};
{
  // 대표 메뉴를 묻는 말 (위 samjin과 같음). 근처·가는 길·영업시간·넣기·빼기는 원래대로
  const no="(?:근처|주변|가는|가려|어떻게 가|넣|빼|몇 ?시|열어|닫|\\bnear|\\bget to\\b|\\bhow (?:do|can) i go|近く|附近|怎么去|行き方)";
  const ask="(?:유명|대표|인기|맛있|추천|뭐 ?먹|뭘 ?먹|뭐 ?시켜|뭘 ?시켜|메뉴|시그니처|\\bfamous|\\bsignature|\\bbest\\b|\\bpopular|\\bmust|\\bwhat'?s good|\\bwhat (?:to|should i) (?:eat|get|try|buy|order)|\\border\\b|有名|人気|おすすめ|名物|一番|何を食べ|招牌|出名|推荐|必吃|好吃|吃什么)";
  const line={ko:(n,m)=>`${n}의 대표 메뉴는 ${m}.\n지금 파는 메뉴와 가격은 가게에서 확인해 주세요.`,
    en:(n,m)=>`${n} is best known for ${m}.\nPlease check the current menu and prices at the shop.`,
    ja:(n,m)=>`${n}の代表メニューは${m}です。\n今のメニューと値段はお店でご確認ください。`,
    zh:(n,m)=>`${n}的招牌菜是${m}。\n现在的菜单和价格请在店里确认。`};
  for(const [k,x] of Object.entries(TEAM_MENU)){
    const T=(typeof FOOD_NAME_T!=="undefined"&&FOOD_NAME_T[k])||[[k],[k],[k]],a={};
    ["ko","en","ja","zh"].forEach((l,i)=>a[l]=line[l](i?T[i-1][0]:k,x.m[i]));
    TEAM_FAQ.push({k,re:new RegExp(`^(?!.*${no})(?=.*(?:${x.n})).*${ask}`,"i"),a});
  }
}

// 2026-12-21 제보: "삼진 어묵 추천해 주지마"에 삼진어묵 설명(FAQ)으로 답했음
// → 가게 설명(samjin·TEAM_MENU)은 빼 달라는 말(js/16c-custom-mood.js EXCL_RE)이 있으면 하지 않고, 원래 대화(코스에서 빼기)로 넘김
function teamFaqFind(v){
  const hit=TEAM_FAQ.find(q=>q.re.test(v));
  if(hit&&(hit.k==="samjin"||TEAM_MENU[hit.k])&&typeof EXCL_RE!=="undefined"&&EXCL_RE.test(String(v).toLowerCase()))return null;
  return hit||null;
}
{
  const ts=teamSend;
  teamSend=async function(raw){
    const v=String(raw||"").trim(),tm=teamState();
    const hit=v&&!tm.busy&&lastR?teamFaqFind(v):null;
    if(!hit)return ts(raw);
    tm.prop=null;
    tm.log.push({me:v});
    tm.log.push({steps:[{who:"lead",txt:hit.a[state.lang]||hit.a.en}]});
    teamDraw();
  };
}
