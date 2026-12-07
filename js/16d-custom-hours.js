/* ---------- "맞춤" 탭 장소 밑에 영업시간 한 줄 ----------
   담당: 황민수 (2026-12-07 사용자 요청: 맞춤 탭에도 영업시간 넣어줘)
   - 맛집(FOOD): 맛집 탭과 같은 글 "영업 … · 휴무 … · 브레이크 …" (foodHoursText, js/11d-food-names.js)
     → 값은 구글 종합 리스트(js/11l-food-google-list.js)·사용자 전달 값(js/11j-food-hours-update.js)
   - 코스 장소(PLACES) 중 맛집 목록에 같은 가게가 있는 곳(모모스·피아크)은 맛집 목록 글을 씀
   - 나머지 코스 장소는 js/02-places.js의 open·close로 "영업 09:00~19:00" (시간이 없으면 안 붙임)
   - 기존 화면 함수(myCustomHTML) 결과에서 설명 줄 바로 밑에 한 줄만 덧붙임. 원래 파일은 고치지 않음
   - 되돌리려면 index.html에서 이 파일 줄만 지우면 됨

   붙이는 법
   - index.html 에서 11l-food-google-list.js 바로 아래에 <script src="js/16d-custom-hours.js"></script> */

const MY_HRS_ALIAS={peak:"피아크 카페&베이커리",momos:"모모스 로스터리 & 커피바"};

// 장소 id → 영업시간 한 줄 (없으면 "")
function myHoursLine(id,L){
  if(typeof FOOD==="undefined"||typeof foodHoursText!=="function")return "";
  let f=typeof foodById==="function"?foodById(id):null;
  if(!f&&MY_HRS_ALIAS[id])f=FOOD.find(x=>x.n===MY_HRS_ALIAS[id]);
  if(f)return foodHoursText(f,L);
  const p=typeof PLACES!=="undefined"?PLACES.find(q=>q.id===id):null;
  if(!p||p.open==null||p.close==null)return "";
  const hm=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
  const H=(FT[L]||FT.en).hr;
  return `${H.open} ${hm(p.open)}~${hm(p.close)}`;
}

if(typeof myCustomHTML==="function"){
  const myCustomHTMLHrs=myCustomHTML;
  myCustomHTML=function(r){
    const h=myCustomHTMLHrs(r),L=state.lang;
    // 버튼마다: data-my="id" … <span class="mytxt"><b>이름</b><small>설명</small> 뒤에 영업시간 줄
    return h.replace(/(data-my="([^"]+)"[^>]*>\s*<span class="mybox">[\s\S]*?<\/span>\s*<span class="mytxt"><b>[\s\S]*?<\/b><small>[\s\S]*?<\/small>)/g,
      (all,head,id)=>{const t=myHoursLine(id,L);return t?`${head}<small class="myhrs">🕒 ${esc(t)}</small>`:head});
  };
  document.head.insertAdjacentHTML("beforeend",`<style>.mytxt .myhrs{font-size:12px;color:var(--muted)}</style>`);
}
