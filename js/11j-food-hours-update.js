/* ---------- 맛집 영업시간 고침 (사용자가 직접 확인한 값) ----------
   담당: 황민수 (2026-12-07 사용자 요청)
   - 영도해녀촌: 09:00~19:00, 라스트오더 18:30 (구글 지도에 영업시간 없음 → 사용자 전달)
   - 라운지비: 10:30~21:00, 라스트오더 20:30 (구글 지도에 영업시간 없음 → 사용자 전달)
     출처 기록: research/구글-맛집40-종합-2026-12-07.md, research/구글-영업시간-맛집40-2026-12-07.md
   - 라스트오더는 다른 가게처럼 괄호 안에 적음 → 화면에만 보이고, 일정 계산은 닫는 시각 기준
     (js/11-food.js foodHours는 괄호 안 글을 읽지 않음)
   - 영·일·중 화면용 번역도 여기서 더함 (js/11d-food-names.js FOOD_HR_T)
   - 원래 파일은 고치지 않음. 되돌리려면 index.html에서 이 파일 줄만 지우면 됨
   - 다른 가게를 고칠 때는 FOOD_HOURS_FIX에 한 줄 더하고, 새 영업시간 글이면 FOOD_HOURS_FIX_T에 번역도 더함

   붙이는 법
   - index.html 에서 11i-food-closed.js 바로 아래에 <script src="js/11j-food-hours-update.js"></script> */

// 가게 이름: 새 영업시간 글 (휴무·브레이크는 그대로 둠)
const FOOD_HOURS_FIX={
  "영도해녀촌":"09:00~19:00 (라스트오더 18:30)",
  "라운지비":"10:30~21:00 (라스트오더 20:30)"
};
// 새 영업시간 글의 [영어, 일본어, 중국어]
const FOOD_HOURS_FIX_T={
  "09:00~19:00 (라스트오더 18:30)":["09:00~19:00 (last order 18:30)","09:00~19:00（ラストオーダー 18:30）","09:00~19:00（最后点单 18:30）"],
  "10:30~21:00 (라스트오더 20:30)":["10:30~21:00 (last order 20:30)","10:30~21:00（ラストオーダー 20:30）","10:30~21:00（最后点单 20:30）"]
};

(function(){
  if(typeof FOOD==="undefined")return;
  for(const f of FOOD)if(FOOD_HOURS_FIX[f.n])f.h=FOOD_HOURS_FIX[f.n];
  if(typeof FOOD_HR_T!=="undefined")for(const k in FOOD_HOURS_FIX_T)if(!FOOD_HR_T[k])FOOD_HR_T[k]=FOOD_HOURS_FIX_T[k];
  // 이 기기에 저장된 '내가 추가한 곳'의 영업시간도 새 값으로
  if(typeof state==="undefined"||!Array.isArray(state.customPlaces)||typeof foodPid!=="function"||typeof foodHours!=="function")return;
  let changed=false;
  for(const f of FOOD){
    if(!FOOD_HOURS_FIX[f.n]||!f.ll)continue;
    const p=state.customPlaces.find(q=>q.id===foodPid(f));
    if(p){Object.assign(p,foodHours(f.h));changed=true}
  }
  if(changed&&typeof saveCustom==="function")saveCustom();
})();
