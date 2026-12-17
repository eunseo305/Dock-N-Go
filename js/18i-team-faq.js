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
  // 영도대교 들어 올리기: 2026-10-10부터 설비 점검으로 중단, 재개 일정 미정 (부산시설공단 발표, 2026-10-08 보도). 다시 시작하면 여기와 js/02-places.js bridge 설명을 고쳐 주세요
  {k:"lift",re:/^(?!.*(?:근처|주변|맛집|카페|넣|빼|들[렸러]|\bnear|restaurant|caf[eé]|近く|附近|开车|開車|离开))(?=.*(?:영도 ?(?:대교|다리)|yeongdo ?bridge|影島大橋|影[岛島]大[桥橋])).*(?:들려|들리|들어|올라|올려|열[려리]|여[나는]|도개|\blift|\brais|\bopens?\b|\bgo(?:es)? up\b|開|跳|上が|开|升|抬)|도개 ?(?:행사|시간|교|는|은|언제|볼)|\bbridge[- ]lift/i,
   a:{ko:"영도대교는 배가 지나갈 수 있게 다리 한쪽을 들어 올리도록 1934년에 만든 다리예요.\n원래 매주 토요일 오후 2시에 들어 올리는 행사를 했지만, 2026년 10월 10일부터 설비 점검으로 중단됐어요. 걸어서 건너는 건 가능해요.\n다시 시작했는지는 부산시설공단 홈페이지에서 확인해 주세요.",
      en:"Yeongdo Bridge was built in 1934 so that one side could be raised to let ships pass.\nIt used to be raised every Saturday at 2 pm, but this has been suspended since October 10, 2026 for equipment checks. You can still walk across.\nTo see if it has started again, check the Busan Infrastructure Corporation website.",
      ja:"影島大橋は、船が通れるように片側を跳ね上げる橋として1934年に造られました。\n以前は毎週土曜日の午後2時に橋を上げていましたが、2026年10月10日から設備点検のため中止されています。歩いて渡ることはできます。\n再開したかどうかは、釜山施設公団のホームページでご確認ください。",
      zh:"影岛大桥建于1934年，桥的一侧可以升起，让船只通过。\n以前每周六下午2点会升桥，但从2026年10月10日起因设备检查暂停。仍然可以步行过桥。\n是否已经恢复，请查看釜山设施公团的官网。"}},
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
  {k:"again",re:/처음부터|처음으로|다시\s*시작|start\s+(?:over|again)|restart|from the (?:beginning|start)|最初から|やり直|重新开始|重新開始|从头|從頭/i,
   a:{ko:"화면 아래 처음부터 버튼을 누르세요.",
      en:"Tap Start over at the bottom of the screen.",
      ja:"画面下の 最初から ボタンを押してください。",
      zh:"点屏幕下方的 重新开始 按钮。"}}
];

{
  const ts=teamSend;
  teamSend=async function(raw){
    const v=String(raw||"").trim(),tm=teamState();
    const hit=v&&!tm.busy&&lastR?TEAM_FAQ.find(q=>q.re.test(v)):null;
    if(!hit)return ts(raw);
    tm.prop=null;
    tm.log.push({me:v});
    tm.log.push({steps:[{who:"lead",txt:hit.a[state.lang]||hit.a.en}]});
    teamDraw();
  };
}
