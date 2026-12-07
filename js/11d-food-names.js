/* 맛집 이름·소개·영업시간 번역 (영·일·중)
   담당: ④ 데이터·운영
   - js/11-food.js 맛집 목록(FOOD)은 한국어 그대로 둠. 이름(f.n)은 무드·TOP10·AI·휴무·브레이크 계산이 열쇠로 쓰기 때문
   - 화면에 보일 때만 이 표로 바꿔 보여 줌. 표에 없는 가게(foods.json으로 새로 붙은 곳)는 한국어 그대로
   - 표기는 js/02-places.js·js/13e-toilet-names.js와 맞춤 (영도=影島/影岛, 흰여울=白瀬/白滩, 태종대=太宗台, 남항=南港)
   - 고유 이름은 영어는 로마자, 일본어는 가타카나를 기본으로 씀 [확인 필요: 가게 공식 외국어 표기]
   - 맛집 목록에서는 번역 이름 옆에 한국어 이름을 작게 같이 보여 줌 (직원에게 보여 주거나 간판을 찾을 때)
   - 새 가게를 js/11-food.js에 넣으면 여기에도 한 줄 넣어 주세요 */

// "한국어 이름": [[영어 이름, 영어 소개], [일본어 이름, 일본어 소개], [중국어 이름, 중국어 소개]]
const FOOD_NAME_T={
"카페 385":[["Café 385","Relaxing café with a sweeping beach view"],["カフェ385","海辺を一望できるのんびりカフェ"],["385咖啡","可一览海滩的悠闲咖啡馆"]],
"피아크 카페&베이커리":[["P.ARK Café & Bakery","Bakery café with harbour views"],["ピアク カフェ＆ベーカリー","港を望むベーカリーカフェ"],["P.ARK 咖啡&面包店","港口景观面包咖啡馆"]],
"그라치에":[["Grazie","Italian; potato gnocchi and squid-ink risotto are favourites"],["グラッチェ","イタリアン。ポテトニョッキとイカ墨リゾットが人気"],["Grazie","意大利餐厅，土豆团子和墨鱼汁烩饭很受欢迎"]],
"스페이스 원지":[["Space Wonji","High ceilings and great views"],["スペース ウォンジ","高い天井と眺めが魅力"],["Space Wonji","挑高空间与美景"]],
"몽작":[["Mongjak","Fresh meat and night views, good for families (book on NAVER)"],["モンジャク","新鮮なお肉と夜景、家族の食事に（NAVER予約制）"],["Mongjak","新鲜肉类与夜景，适合家庭聚餐（需在NAVER预约）"]],
"미피카페 부산":[["Miffy Café Busan","Miffy character café"],["ミッフィーカフェ 釜山","ミッフィーのキャラクターカフェ"],["米菲咖啡 釜山","米菲兔主题咖啡馆"]],
"재기돼지국밥":[["Jaegi Pork Rice Soup","Traditional pork rice soup, 55 years in Namhang Market"],["ジェギ テジクッパ","南港市場で55年続く伝統のテジクッパ"],["Jaegi 猪肉汤饭","南港市场经营55年的传统猪肉汤饭"]],
"모모스 로스터리 & 커피바":[["Momos Roastery & Coffee Bar","Busan's star roastery in a converted old warehouse"],["モモス ロースタリー＆コーヒーバー","釜山を代表するロースタリー。古い倉庫を改装"],["Momos 烘焙工坊&咖啡吧","釜山代表性烘焙咖啡店，由旧仓库改造"]],
"에테르":[["Ether","Sea-view café in Huinnyeoul Culture Village"],["エテル","白瀬文化村のオーシャンビューカフェ"],["Ether","白滩文化村的海景咖啡馆"]],
"오구카페":[["Ogu Café","Bakery café overlooking Namhang Bridge and the sea"],["オグカフェ","南港大橋と海が見えるベーカリーカフェ"],["Ogu咖啡","可眺望南港大桥与大海的面包咖啡馆"]],
"아르프":[["ARP","Vegan restaurant"],["アルプ","ヴィーガンレストラン"],["ARP","纯素餐厅"]],
"도날드즉석떡볶이":[["Donald Tteokbokki","Cook-at-your-table tteokbokki (spicy rice cakes) in seafood broth · cash only"],["ドナルド即席トッポッキ","海鮮だしの即席トッポッキ（現金のみ）"],["Donald 即席炒年糕","海鲜汤底即席炒年糕（仅收现金）"]],
"리스보아":[["Lisboa","Coffee and egg tarts with a sea view on Jeolyeong-ro"],["リスボア","絶影路で海を見ながらコーヒーとエッグタルト"],["Lisboa","在绝影路边看海边享用咖啡和蛋挞"]],
"선생조고매":[["Seonsaeng Jogomae","Sweet-potato drinks and desserts, 2F of the Jonaegi Sweet Potato History Museum"],["ソンセン チョゴメ","サツマイモのドリンクとデザート。チョネギサツマイモ歴史記念館2階"],["Seonsaeng Jogomae","红薯饮品与甜点，位于Jonaegi红薯历史纪念馆2楼"]],
"아델라베일리 부산":[["Adela Baily Busan","Restaurant on the 24th floor of Hotel Adela, overlooking Yeongdo Bridge"],["アデラベイリー 釜山","ホテルアデラ24階、影島大橋の眺め"],["Adela Baily 釜山","位于Adela酒店24楼，可眺望影岛大桥"]],
"영도해녀촌":[["Yeongdo Haenyeo Village","Seafood caught by haenyeo (women divers), and gimbap"],["影島海女村","海女が獲った海産物とキンパ"],["影岛海女村","海女捕捞的海鲜与紫菜包饭"]],
"아트센트":[["Artcent","Café in a converted old bathhouse in Cheonghak-dong"],["アートセント","青鶴洞の古い銭湯を改装したカフェ"],["Artcent","由青鹤洞旧澡堂改造的咖啡馆"]],
"제주복국":[["Jeju Bokguk","Pufferfish restaurant"],["済州フグ汁","フグ料理専門店"],["济州河豚汤","河豚料理专门店"]],
"청해수산":[["Cheonghae Susan","Famous for thick-cut raw fish; expect a queue"],["チョンヘ水産","厚切りの刺身で有名、行列あり"],["青海水产","以厚切生鱼片闻名，需要排队"]],
"태종대짬뽕":[["Taejongdae Jjamppong","Seafood jjamppong (spicy noodle soup) at the Taejongdae entrance"],["太宗台チャンポン","太宗台入口の海鮮チャンポン"],["太宗台炒码面","太宗台入口的海鲜炒码面"]],
"목장원":[["Mokjangwon","Dining complex with sea views"],["モクチャンウォン","海の景色を楽しめる複合レストラン"],["牧场园","可赏海景的综合餐饮空间"]],
"화목정따로국밥":[["Hwamokjeong Gukbap","Clean-tasting beef soup with rice on the side · floor seating"],["ファモクジョン タロクッパ","すっきりスープのタロクッパ（ご飯別添え）、座敷席"],["和睦亭汤饭","汤头清爽的汤饭（饭汤分开），席地而坐"]],
"선인장식당 영도본점":[["Seoninjang (Cactus) Restaurant","Korean beef & pork hamburg steak, chicken curry"],["ソニンジャン食堂 影島本店","韓牛・韓豚のハンバーグ、チキンカレー"],["仙人掌食堂 影岛总店","韩牛韩猪汉堡排、鸡肉咖喱"]],
"사카나":[["Sakana","Izakaya with aged sashimi; lunch sets"],["サカナ","熟成刺身の居酒屋、ランチセットあり"],["Sakana","熟成生鱼片居酒屋，有午餐套餐"]],
"빨간등대 영도본점":[["Red Lighthouse (Ppalgan Deungdae)","Seafood course meals facing Namhang harbour (2F)"],["パルガンドゥンデ（赤い灯台）影島本店","南港の海の前で海鮮コース（2階）"],["红灯塔 影岛总店","南港海边的海鲜套餐（2楼）"]],
"무명일기":[["Mumyeong Ilgi","Café in a converted old factory in Bongnae-dong"],["ムミョンイルギ","蓬莱洞の古い工場を改装したカフェ"],["无名日记","由蓬莱洞旧工厂改造的咖啡馆"]],
"토로":[["Toro","Back-alley Italian; dry-aged steak"],["トロ","路地裏のイタリアン、熟成ステーキ"],["Toro","巷弄里的意大利餐厅，熟成牛排"]],
"영도면옥":[["Yeongdo Myeonok","Kalguksu (knife-cut noodles), gukbap and cold noodles"],["影島麺屋","カルグクス・クッパ・冷麺"],["影岛面屋","刀切面、汤饭、冷面"]],
"신기커피영도":[["Shingi Coffee Yeongdo","Café in a converted old kindergarten (Shingi Forest) · no children"],["シンギコーヒー 影島","古い幼稚園を改装したカフェ（シンギの森）、ノーキッズゾーン"],["Shingi咖啡 影岛","由旧幼儿园改造的咖啡馆（Shingi森林），儿童禁入"]],
"금영돼지국밥":[["Geumyeong Pork Rice Soup","Traditional pork rice soup"],["クミョン テジクッパ","伝統のテジクッパ"],["Geumyeong 猪肉汤饭","传统猪肉汤饭"]],
"비엘르":[["Vieille","Dessert café with coastal views near Huinnyeoul"],["ビエル","白瀬近くの海岸の景色を楽しめるデザートカフェ"],["Vieille","白滩附近可赏海岸风景的甜点咖啡馆"]],
"라운지비":[["Lounge B","Café overlooking Busan Port"],["ラウンジB","釜山港を望むカフェ"],["Lounge B","可眺望釜山港的咖啡馆"]],
"작은시장횟집":[["Jageun Sijang Raw Fish","Local raw-fish restaurant near Huinnyeoul"],["チャグンシジャン刺身店","白瀬近くの地元の刺身店"],["小市场生鱼片店","白滩附近的本地生鱼片店"]],
"도요":[["Doyo","Cosy dessert café"],["ドヨ","居心地のよいデザートカフェ"],["Doyo","温馨的甜点咖啡馆"]],
"영도횟집":[["Yeongdo Raw Fish","Seafood restaurant in Namhang-dong"],["影島刺身店","南港洞の海鮮専門店"],["影岛生鱼片店","南港洞海鲜专门店"]],
"화복반점":[["Hwabok Banjeom","Chinese-Korean restaurant in Cheonghak-dong: jjamppong, jajangmyeon"],["ファボク飯店","青鶴洞の中華料理店、チャンポン・チャジャン麺"],["和福饭店","青鹤洞中餐馆，炒码面、炸酱面"]],
"백설대학":[["Baekseol Daehak","Snack bar in Dongsam-dong: chewy udon, fried-tofu gimbap, tteokbokki (queues at weekends; closes early when sold out)"],["ペクソルデハク","東三洞の粉食店。チョルうどん・油揚げキンパ・トッポッキ（週末は行列、売り切れ次第閉店）"],["白雪大学","东三洞小吃店，筋道乌冬、油豆腐紫菜包饭、炒年糕（周末需排队，售完提早打烊）"]],
"태종대암소한마당":[["Taejongdae Amso Hanmadang","Grilled Korean beef and yukhoe bibimbap in front of Taejongdae Park"],["太宗台アムソハンマダン","太宗台公園前の韓牛焼肉・ユッケビビンバ"],["太宗台韩牛烤肉","太宗台公园前的韩牛烤肉、生拌牛肉拌饭"]],
"또시아":[["Ttosia","Taiwanese-style Chinese: braised beef noodle soup, fried eggplant, mapo tofu"],["トシア","台湾風中華。紅焼牛肉麺・揚げナス・麻婆豆腐"],["Ttosia","台式中餐，红烧牛肉面、炸茄子、麻婆豆腐"]],
"청룡민물장어":[["Cheongryong Freshwater Eel","Eel and hagfish dishes, 3rd floor in the alley across from Daiso Yeongdo Dongsam"],["チョンリョン ウナギ","ウナギ・ヌタウナギ料理。ダイソー影島東三店向かいの路地の建物3階"],["青龙淡水鳗鱼","鳗鱼、盲鳗料理，大创影岛东三店对面小巷的楼3层"]]
};

// 영업시간·휴무·브레이크 글 번역: "한국어 글": [영어, 일본어, 중국어]
// 계산(휴무일 js/11b-food-off.js, 브레이크 js/11c-food-break.js)은 계속 한국어 원문을 읽음. 여기는 보여 주기만
const FOOD_HR_T={
// 영업시간
"평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00":["Weekdays 17:00~23:30, Sat 13:00~22:30, Sun 12:30~22:00","平日 17:00~23:30、土 13:00~22:30、日 12:30~22:00","工作日 17:00~23:30，周六 13:00~22:30，周日 12:30~22:00"],
"08:00~18:00 (라스트오더 17:30)":["08:00~18:00 (last order 17:30)","08:00~18:00（ラストオーダー 17:30）","08:00~18:00（最后点单 17:30）"],
"월~수 11:30~16:00, 금~일 11:30~20:00":["Mon–Wed 11:30~16:00, Fri–Sun 11:30~20:00","月〜水 11:30~16:00、金〜日 11:30~20:00","周一至周三 11:30~16:00，周五至周日 11:30~20:00"],
"월~토 11:00~19:30":["Mon–Sat 11:00~19:30","月〜土 11:00~19:30","周一至周六 11:00~19:30"],
"09:00~21:30 (금·토 23:00까지)":["09:00~21:30 (Fri & Sat until 23:00)","09:00~21:30（金・土は23:00まで）","09:00~21:30（周五、周六至23:00）"],
"10:00~19:00 (라스트오더 18:30)":["10:00~19:00 (last order 18:30)","10:00~19:00（ラストオーダー 18:30）","10:00~19:00（最后点单 18:30）"],
"월~목 10:00~21:00, 금~일 09:00~21:00":["Mon–Thu 10:00~21:00, Fri–Sun 09:00~21:00","月〜木 10:00~21:00、金〜日 09:00~21:00","周一至周四 10:00~21:00，周五至周日 09:00~21:00"],
"매일 09:00~19:00 (여름은 마지막 주문 20:00)":["Daily 09:00~19:00 (summer: last order 20:00)","毎日 09:00~19:00（夏はラストオーダー 20:00）","每天 09:00~19:00（夏季最后点单 20:00）"],
"평일 10:00~20:30, 주말 09:00~21:00":["Weekdays 10:00~20:30, weekends 09:00~21:00","平日 10:00~20:30、週末 09:00~21:00","工作日 10:00~20:30，周末 09:00~21:00"],
"12:30~22:00 (라스트오더 21:00)":["12:30~22:00 (last order 21:00)","12:30~22:00（ラストオーダー 21:00）","12:30~22:00（最后点单 21:00）"],
"10:10~20:20 (라스트오더 14:50, 19:50)":["10:10~20:20 (last orders 14:50 and 19:50)","10:10~20:20（ラストオーダー 14:50・19:50）","10:10~20:20（最后点单 14:50、19:50）"],
"17:00~다음 날 01:00 (라스트오더 00:00)":["17:00~01:00 next day (last order 00:00)","17:00~翌01:00（ラストオーダー 00:00）","17:00~次日01:00（最后点单 00:00）"],
"금~일 11:00~18:00":["Fri–Sun 11:00~18:00","金〜日 11:00~18:00","周五至周日 11:00~18:00"],
"평일 10:00~20:00, 주말 09:00~20:00":["Weekdays 10:00~20:00, weekends 09:00~20:00","平日 10:00~20:00、週末 09:00~20:00","工作日 10:00~20:00，周末 09:00~20:00"],
"11:30~22:00 (토 23:00까지)":["11:30~22:00 (Sat until 23:00)","11:30~22:00（土は23:00まで）","11:30~22:00（周六至23:00）"],
"08:30~21:00 (라스트오더 20:40)":["08:30~21:00 (last order 20:40)","08:30~21:00（ラストオーダー 20:40）","08:30~21:00（最后点单 20:40）"],
"11:30~21:30 (점심 라스트오더 14:30)":["11:30~21:30 (lunch last order 14:30)","11:30~21:30（ランチのラストオーダー 14:30）","11:30~21:30（午餐最后点单 14:30）"],
// 2026-12-07 구글 종합 리스트·사용자 전달 값으로 바뀐 글 (예전에는 js/11j·11l이 앱을 켤 때 만들어 넣었음)
"월~금 17:00~23:30, 토 12:30~22:30, 일 12:30~22:00":["Mon~Fri 17:00~23:30, Sat 12:30~22:30, Sun 12:30~22:00","月~金 17:00~23:30, 土 12:30~22:30, 日 12:30~22:00","周一~周五 17:00~23:30, 周六 12:30~22:30, 周日 12:30~22:00"],
"화~토 08:00~20:30, 일 08:00~19:30":["Tue~Sat 08:00~20:30, Sun 08:00~19:30","火~土 08:00~20:30, 日 08:00~19:30","周二~周六 08:00~20:30, 周日 08:00~19:30"],
"월~금 10:00~21:00, 토·일 09:00~21:00":["Mon~Fri 10:00~21:00, Sat·Sun 09:00~21:00","月~金 10:00~21:00, 土·日 09:00~21:00","周一~周五 10:00~21:00, 周六·周日 09:00~21:00"],
"월~토 11:00~19:00":["Mon~Sat 11:00~19:00","月~土 11:00~19:00","周一~周六 11:00~19:00"],
"화~금 10:00~19:00, 토·일 10:00~21:00":["Tue~Fri 10:00~19:00, Sat·Sun 10:00~21:00","火~金 10:00~19:00, 土·日 10:00~21:00","周二~周五 10:00~19:00, 周六·周日 10:00~21:00"],
"09:00~19:00 (라스트오더 18:30)":["09:00~19:00 (last order 18:30)","09:00~19:00（ラストオーダー 18:30）","09:00~19:00（最后点单 18:30）"],
"월~금 10:00~20:30, 토·일 09:00~20:30":["Mon~Fri 10:00~20:30, Sat·Sun 09:00~20:30","月~金 10:00~20:30, 土·日 09:00~20:30","周一~周五 10:00~20:30, 周六·周日 09:00~20:30"],
"17:00~다음 날 02:00":["17:00~next day 02:00","17:00~翌02:00","17:00~次日02:00"],
"토·일 12:00~18:00":["Sat·Sun 12:00~18:00","土·日 12:00~18:00","周六·周日 12:00~18:00"],
"월~금요일":["Mon~Fri","月~金曜日","周一~周五"],
"월~금 10:00~20:00, 토·일 09:00~20:00":["Mon~Fri 10:00~20:00, Sat·Sun 09:00~20:00","月~金 10:00~20:00, 土·日 09:00~20:00","周一~周五 10:00~20:00, 周六·周日 09:00~20:00"],
"10:30~21:00 (라스트오더 20:30)":["10:30~21:00 (last order 20:30)","10:30~21:00（ラストオーダー 20:30）","10:30~21:00（最后点单 20:30）"],
"09:00~21:00 (라스트오더 20:40)":["09:00~21:00 (last order 20:40)","09:00~21:00（ラストオーダー 20:40）","09:00~21:00（最后点单 20:40）"],
// 휴무 ("연중무휴"로 시작하면 "휴무" 머리말 없이 이 글만 보여 줌)
"연중무휴":["Open every day","年中無休","全年无休"],
"연중무휴 (부정기 휴무라는 안내도 있음)":["Open every day (some sources mention irregular closing days)","年中無休（不定休との案内もあり）","全年无休（也有不定期休息的说法）"],
"월요일":["Mondays","月曜日","周一"],
"화요일":["Tuesdays","火曜日","周二"],
"수요일":["Wednesdays","水曜日","周三"],
"목요일":["Thursdays","木曜日","周四"],
"일요일":["Sundays","日曜日","周日"],
"월요일 (공휴일이면 영업)":["Mondays (open on public holidays)","月曜日（祝日は営業）","周一（法定节假日照常营业）"],
"둘째·넷째 일요일":["2nd & 4th Sundays","第2・第4日曜日","每月第二、第四个周日"],
"월~목요일":["Mon–Thu","月〜木曜日","周一至周四"],
"일요일·월요일":["Sundays & Mondays","日曜日・月曜日","周日、周一"],
// 브레이크타임
"평일 15:00~17:00 (카페는 이용 가능)":["Weekdays 15:00~17:00 (café still open)","平日 15:00~17:00（カフェは利用可）","工作日 15:00~17:00（咖啡区照常营业）"],
"평일 15:00~17:00":["Weekdays 15:00~17:00","平日 15:00~17:00","工作日 15:00~17:00"],
"화~금 14:00~16:00":["Tue–Fri 14:00~16:00","火〜金 14:00~16:00","周二至周五 14:00~16:00"],
"평일 15:00~16:30":["Weekdays 15:00~16:30","平日 15:00~16:30","工作日 15:00~16:30"]
};

const FOOD_LI={en:0,ja:1,zh:2};
// 가게 이름 (한국어 화면이거나 번역이 없으면 원래 이름)
function foodNameL(f,L){const r=FOOD_NAME_T[f&&f.n],i=FOOD_LI[L];return r&&i!=null?r[i][0]:(f?f.n:"")}
// 가게 소개
function foodDescL(f,L){const r=FOOD_NAME_T[f&&f.n],i=FOOD_LI[L];return r&&i!=null?r[i][1]:(f?f.d||"":"")}
// 영업시간·휴무·브레이크 글
function foodHrL(s,L){const r=FOOD_HR_T[s],i=FOOD_LI[L];return r&&i!=null?r[i]:(s||"")}
// 맛집 목록·코스의 "영업 … · 휴무 … · 브레이크 …" 한 줄 (값은 esc 하지 않은 글)
function foodHoursText(f,L){
  const H=(FT[L]||FT.en).hr;
  const off=f.off?(/^연중무휴/.test(f.off)?foodHrL(f.off,L):`${H.off} ${foodHrL(f.off,L)}`):"";
  return [f.h&&`${H.open} ${foodHrL(f.h,L)}`,off,f.bk&&`${H.bk} ${foodHrL(f.bk,L)}`].filter(Boolean).join(" · ");
}

// 예전에 저장해 둔 '내가 추가한 곳'(맛집)은 모든 언어 이름이 한국어로 저장돼 있어서, 불러올 때 번역 이름으로 바꿔 줌
(function fixSavedFoodNames(){
  if(!state||!Array.isArray(state.customPlaces))return;
  // 폐업·영업시간·브레이크도 맛집 표(js/11-food.js)의 최신 값으로 맞춤
  let changed=foodSyncSaved();
  state.customPlaces.forEach(p=>{
    if(!p.food||!p.name)return;const f=foodById(p.id);if(!f||!FOOD_NAME_T[f.n])return;
    Object.keys(FOOD_LI).forEach(L=>{const n=foodNameL(f,L);if(p.name[L]!==n){p.name[L]=n;changed=true}});
  });
  if(changed)saveCustom();
})();
