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
