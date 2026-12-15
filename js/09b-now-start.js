/* 출발 시간을 "지금"으로: 입항한 뒤에 앱을 켜면 지금 시각부터 코스를 짬
   담당: ③ AI·동선
   - 원래 출발 = 입항 1시간 뒤 (js/09-engine.js의 DEPART_AFTER)
   - 고른 크루즈 날짜(state.cdate, 없으면 오늘)에서 지금이 그보다 늦으면 → 지금 시각(5분 단위로 올림)부터
   - 날짜·시간은 크루즈 일정과 같은 기준(이 휴대폰 시계)으로 셈 (js/03-cruises.js의 setCruiseDate와 같게)
   - 출항 2시간 전을 이미 넘겼으면(배가 떠난 뒤 포함) 코스가 비고, 결과 화면에 "다녀올 시간이 부족해요"가 나옴 (js/12-result.js) */

// 고른 날짜 0시부터 지금까지 몇 분인지 (크루즈 arr·dep와 같은 단위)
function nowMinOfCruiseDay(){
  const base=state.cdate?new Date(state.cdate+"T00:00"):new Date(new Date().setHours(0,0,0,0));
  if(isNaN(base))return null;
  return Math.floor((Date.now()-base)/6e4);
}
// 출발 시간 정하기. {start: 분, now: 지금 기준이면 true}
function nowStart(c,start){
  const n=nowMinOfCruiseDay();
  // 배가 이미 떠난 뒤에도 지금 시각을 써서 "다녀올 시간이 부족해요"가 나오게 함
  if(n==null||n<=start)return {start,now:false};
  return {start:Math.ceil(n/5)*5,now:true};
}

const NOWT={ko:"지금 출발 (앱을 연 시각)",en:"Leave now (time you opened the app)",ja:"今から出発（アプリを開いた時刻）",zh:"现在出发（打开应用的时间）"};
// 손님이 말한 내리는 시각부터 짠 코스 (js/07b-ai-hours.js offAtNow)
const OFFT={ko:"터미널 출발 (말씀하신 시각)",en:"Leave terminal (time you told us)",ja:"ターミナル出発（ご入力の時刻）",zh:"从码头出发（您说的时间）"};
// 일정표·지도 목록의 첫 줄 이름
function startLabel(r){return r&&r.fromNow?(NOWT[state.lang]||NOWT.en):r&&r.fromOff?(OFFT[state.lang]||OFFT.en):t().disembark}
