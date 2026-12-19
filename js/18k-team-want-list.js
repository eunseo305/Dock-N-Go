/* 🧭 챗봇: "국밥 먹고 싶어", "카페 가고 싶어", "체험하고 싶어", "배고파요"처럼 종류만 말하면
   코스에 바로 넣지 않고, 먼저 가까운 순 가게·장소 목록을 보여 줌
   담당: ③ AI·동선 (2026-12-18 사용자 요청: "국밥집이나 다른 곳을 추천해 달라고 하면 코스에 추가하는 게 아니라
         일단 국밥집이 뭐뭐 있는지 선택할 수 있게 알려주면 좋겠어. 국밥집 말고 다른 곳들도")
   - 사용자 결정 (2026-12-18): 순서 버튼 없이 바로 가까운 순, "배고파요"처럼 종류 없이 배고프다고 해도 목록
   - 목록은 "추천해 줘"와 똑같음 (js/18j-team-rec.js recShow): 영업시간·브레이크·승선 기한 안에 다녀올 수 있는 곳만,
     카드의 "일정에 넣기"를 눌러야 일정에 들어감
   - 그대로 두는 것 (원래 팀 대화 teamAnswer, js/18-team.js)
     · 가게·체험 이름을 콕 집어 말함 (삼진어묵 가고 싶어, 짚라인 타고 싶어) → 정보 + "일정에 추가할까요?"
     · 빼기·넣기·출항 시각·SOS·영업시간 질문·알레르기를 함께 말함 (js/18j-team-rec.js recOf와 같은 기준)
     · 지금 바로 터미널로 가도 승선 기한에 늦음 → 고를 시간이 없으니 원래대로 급한 안내
   - 원래 파일(js/18j-team-rec.js)은 그대로 두고 recOf만 감쌈
   - WANT_LIST: 이 기능 켜기·끄기. 테스트(tests/cases.mjs)가 원래 팀 대화의 코스 넣기 규칙을 확인할 때만 끔
   붙이는 법: index.html 에서 18j-team-rec.js 바로 다음 줄 */
var WANT_LIST=true;
{
  const wantBaseRecOf=recOf;
  // 지금 있는 곳에서 바로 터미널로 가도 승선 기한을 넘는지 (못 따지면 false)
  // nearNow는 승선 마감이 지난 시각을 버리므로, 크루즈 날 지금 시각을 먼저 봄
  const wantLate=()=>{
    try{
      const tm=teamState(),from=tm.here&&COORD[tm.here]?tm.here:"T";
      const now=typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;
      const base=now!=null&&now>=lastR.start?now:nearNow(tm);
      return base+(from==="T"?0:leg(from,"T").min)>teamLimit();
    }catch(e){return false}
  };
  recOf=function(req){
    const rc=wantBaseRecOf(req);
    if(rc||!WANT_LIST)return rc;
    if(!req||!String(req.raw||""))return null;
    if(req.sos||req.hoursQ||req.ask||req.dep||req.add?.length||req.remove?.length||req.allergyRaw||req.names?.length||req.play?.ids?.length)return null;
    const kind=req.need==="food"?"food":req.need==="cafe"?"cafe":req.play?"play":null;
    if(!kind||!lastR||wantLate())return null;
    return {kind,order:"near"};
  };
}
