/* AI 기항지 팀: "다른 추천 코스 받고 싶어요"라고 하면 바꾸는 방법을 안내함
   담당: ③ AI·동선 (2026-12-10 사용자 요청)
   - AI(/chat)를 부르지 않고 바로 답함 → AI 무료 한도를 아낌. 일정은 바꾸지 않음
   - 원래 대화 처리(js/18b-team-chat.js teamSend)는 그대로 두고, 그 앞에서 이 말만 먼저 가로챔 */

const TEAM_OTHER_RE=new RegExp([
  // 한국어: 다른 (추천) 코스/일정/동선/경로, 코스 다시·새로 (짜/추천), 다시 추천
  // "비 오니까 일정 바꿔 줘"처럼 이유가 있는 말은 원래대로 팀이 다시 짜야 하므로 "일정 바꿔"는 넣지 않음
  "다른\\s*(?:추천\\s*)?(?:코스|일정|동선|경로|루트)",
  "코스\\s*(?:를|을)?\\s*(?:다시|새로)",
  "다시\\s*추천",
  // 영어
  "(?:another|different|other|new)\\s+(?:recommended\\s+)?(?:course|route|plan|itinerary|tour)",
  "(?:recommend|suggest)\\s+(?:a\\s+|the\\s+)?(?:course|route|plan|itinerary)\\s+again",
  // 일본어
  "(?:別|他|ほか|違う|ちがう)の?(?:おすすめ)?(?:コース|ルート|プラン|日程)",
  // 중국어
  "(?:换|換)(?:一|个|個|一个|一個|一条|一條)?(?:路线|路線|行程|方案)",
  "(?:其他|别的|別的|另一|另外)(?:的)?(?:推荐|推薦)?(?:路线|路線|行程|方案)"
].join("|"),"i");

const TEAM_OTHER_T={
  ko:"관심사를 바꾸거나 일정 또는 맛집·장소 탭에 가서 일정을 변경할 수 있어요.",
  en:"You can change your interests, or go to the Schedule or Food & places tab to change your plan.",
  ja:"興味を変えるか、日程タブまたはグルメ・スポットタブで日程を変更できます。",
  zh:"您可以更改兴趣，或到行程、美食·景点标签页修改行程。"
};

{
  const ts=teamSend;
  teamSend=async function(raw){
    const v=String(raw||"").trim(),tm=teamState();
    if(!v||tm.busy||!lastR||!TEAM_OTHER_RE.test(v))return ts(raw);
    tm.prop=null;
    tm.log.push({me:v});
    tm.log.push({steps:[{who:"lead",txt:TEAM_OTHER_T[state.lang]||TEAM_OTHER_T.en}]});
    teamDraw();
  };
}
