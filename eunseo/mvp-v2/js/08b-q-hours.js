/* 질문으로 시작하기: "몇 시간 머무를 예정인가요?" 질문 (3~8시간)
   담당: ② 화면

   하는 일
   - 질문 순서에 머무는 시간(hours)을 크루즈 바로 뒤에 끼워 넣음: 누구랑 → 크루즈 → 머무는 시간 → 관심사
   - 고른 값은 분으로 state.a.hours 에 넣음 (3시간 → 180).
     "AI에게 말로 물어보기"에서 "3시간 코스"를 알아들을 때(js/07b-ai-hours.js)와 같은 값이라
     동선 계산(js/09-engine.js)이 터미널 출발부터 복귀까지 그 시간 안에 코스를 끝냄.
     출항 2시간 전 복귀 규칙이 먼저라서, 배 시간이 더 짧으면 배 시간 안에서만 짬.
   - AI 글에서 시간을 못 알아냈으면 "머무는 시간만 더 알려 주세요"로 다시 물어봄 (js/07-ai.js 의 aiMissing 이 QUESTIONS 를 봄)

   붙이는 법
   - index.html 에서 08-questions.js 다음 줄에 <script src="js/08b-q-hours.js"></script>
     (08-questions.js 의 qBody·qApply 를 감싸므로 그보다 뒤에 있어야 함) */

const HOUR_OPTS=[3,4,5,6,7,8];
const QH_T={
  ko:{q:"몇 시간 머무를 예정인가요?",sub:"터미널을 나섰다가 다시 돌아올 때까지의 시간이에요.",opt:h=>`${h}시간`,hl:"시간",follow:"머무는 시간"},
  en:{q:"How many hours will you spend ashore?",sub:"From leaving the terminal until you're back.",opt:h=>`${h} hours`,hl:"hours",follow:"how long you'll stay"},
  ja:{q:"何時間滞在する予定ですか？",sub:"ターミナルを出てから戻るまでの時間です。",opt:h=>`${h}時間`,hl:"時間",follow:"滞在時間"},
  zh:{q:"您打算停留几个小时？",sub:"从离开码头到返回码头的时间。",opt:h=>`${h}小时`,hl:"小时",follow:"停留时间"}};

(function addHoursQuestion(){
  // 질문 순서: 크루즈 바로 뒤
  if(!QUESTIONS.includes("hours")){
    const i=QUESTIONS.indexOf("ship");
    QUESTIONS.splice(i<0?QUESTIONS.length:i+1,0,"hours");
  }
  // 제목 앞 아이콘 (시계)
  QI.hours='<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 3h5"/>';
  // 제목에서 파랗게 칠할 단어, AI 추가 질문 안내에 쓸 이름
  for(const L of Object.keys(QH_T)){
    if(QHL[L])QHL[L].hours=QH_T[L].hl;
    if(QFOLLOW[L])QFOLLOW[L].name.hours=QH_T[L].follow;
  }

  const origBody=qBody;
  qBody=function(key){
    if(key!=="hours")return origBody(key);
    const H=QH_T[state.lang]||QH_T.en;
    const opts=`<div class="options three">${HOUR_OPTS.map(h=>
      `<button type="button" class="opt" id="hours-${h}" data-v="${h*60}" aria-pressed="${state.a.hours===h*60}"><span>${H.opt(h)}</span></button>`).join("")}</div>`;
    return {title:H.q,sub:H.sub,opts};
  };

  const origApply=qApply;
  qApply=function(blk,key,v){
    if(key!=="hours")return origApply(blk,key,v);
    // 글자 "180"이 아니라 숫자 180으로 넣음 (엔진이 출발 시각에 더하므로)
    state.a.hours=+v;
    blk.querySelectorAll("[data-v]").forEach(o=>o.setAttribute("aria-pressed",state.a.hours===+o.dataset.v));
  };
})();
