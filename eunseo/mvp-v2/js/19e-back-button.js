/* 뒤로 가기 버튼 (2026-12-11 사용자 제보: "동선 추천 받고 지도·일정 등을 누른 뒤 뒤로 가기를 누르면
   이전 화면이 아니라 크롬 홈 화면으로 나가 버림" — 컴퓨터·휴대폰 둘 다)
   - 원인: 앱은 페이지 하나에서 화면(첫 화면·질문·결과)과 결과 탭(지도·일정·맛집·맞춤)만 바꿔 끼우는데,
     브라우저 방문 기록(history)을 하나도 남기지 않았음 → 뒤로 가기 = 앱에 들어오기 전 페이지
   - 고침: 화면·결과 탭이 바뀔 때마다 방문 기록을 한 칸 적고(pushState),
     뒤로 가기(popstate)를 누르면 그 칸의 화면·탭으로 돌아감. 첫 화면에서 뒤로 가기는 지금처럼 앱을 나감
   - 앱 안에서 첫 화면으로 돌아가면(처음으로·로고·질문의 뒤로 버튼) 새로 시작한 것으로 봄(gen을 바꿈)
     → 그 전 기록 칸은 뒤로 가기로 건너뜀. 답·배가 지워진 뒤에 예전 결과 화면을 그리지 않게
   - 새로고침·이어 보기(js/19d-resume.js)로 다시 연 경우도 예전 기록 칸은 건너뜀
   - 원본 파일은 고치지 않고 render(js/06-app.js)와 showTab(js/10-map.js)을 감쌈. js/10-map.js보다 뒤에 불러야 함
   - 서버로 보내는 것 없음: 기록은 브라우저 안에만 적힘 */
(function(){
  if(!window.history||typeof history.pushState!=="function")return;
  if(typeof render!=="function"||typeof showTab!=="function")return;

  let gen=Date.now();      // 이번 "한 번의 이용" 번호
  let restoring=false;     // 뒤로 가기로 화면을 되돌리는 중이면 기록을 새로 적지 않음
  // 질문은 한 화면에 아래로 쌓이는 방식(js/08-questions.js qRevealNext, render 없이 state.q만 늘림)이라 질문 화면 전체가 한 칸
  const keyOf=()=>state.screen==="result"?"result:"+state.resTab:state.screen==="q"?"q":"home";
  const mine=s=>!!(s&&s.ydBack===1);

  const snap=()=>({ydBack:1,gen,k:keyOf(),screen:state.screen,q:state.q,resTab:state.resTab});

  function record(){
    if(restoring)return;
    try{
      const cur=history.state,k=keyOf();
      if(mine(cur)&&cur.gen===gen&&cur.k===k)return;            // 그대로면 안 적음 (언어 바꾸기 등)
      // 앱 안에서 첫 화면으로 돌아옴 = 새로 시작 → 그 전 칸은 뒤로 가기로 건너뜀
      if(k==="home"&&mine(cur)&&cur.gen===gen&&cur.k!=="home")gen=Date.now();
      const s=snap();
      if(mine(cur))history.pushState(s,"");   // 앱 안에서 다음 칸 (새로 시작한 첫 칸 포함)
      else history.replaceState(s,"");         // 앱을 연 첫 칸 (그 앞은 앱 밖 페이지)
    }catch(e){}
  }

  addEventListener("popstate",e=>{
    /* 팝업이 떠 있으면 팝업만 닫음 (2026-12-11 사용자 요청: "팝업 떠 있으면 뒤로 가기로 팝업만 닫히게")
       - 앱의 팝업은 모두 .pmodal 이고 Esc 키로 스스로 닫힘(뒷정리·onDone 포함) → Esc 신호를 보냄
         스탬프 엽서처럼 팝업 위에 팝업이 있으면 맨 위 것만 닫힘 (js/20-stamp.js가 그렇게 처리)
       - 브라우저는 이미 한 칸 뒤로 갔으므로, 지금 화면 칸을 다시 적어 제자리로 (닫기보다 먼저 적어야
         팝업이 닫히며 화면을 다시 그릴 때 칸이 두 번 적히지 않음) */
    if(document.querySelector(".pmodal")){
      try{history.pushState(snap(),"")}catch(err){}
      document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
      return;
    }
    const s=e.state;
    if(!mine(s))return;
    if(s.gen!==gen){history.back();return}   // 새로 시작하기 전·새로고침 전 칸 → 건너뜀
    restoring=true;
    try{
      if(s.screen==="result"&&state.screen==="result"){
        if(s.resTab!==state.resTab)showTab(s.resTab);             // 같은 결과 화면 안에서 탭만 되돌림
      }else{
        state.screen=s.screen;state.q=s.q||0;
        if(s.screen==="result")state.resTab=s.resTab||"map";
        state.addAt=null;state.picking=null;
        render();
      }
    }catch(err){}
    restoring=false;
  });

  // 화면을 그릴 때마다
  const bkRender=render;
  render=function(){const out=bkRender.apply(this,arguments);record();return out};
  // 결과 탭을 누를 때 (init = 화면을 처음 그릴 때는 위 render가 적음)
  const bkShowTab=showTab;
  showTab=function(k,init){const out=bkShowTab.apply(this,arguments);if(!init)record();return out};
})();
