/* 혼잡 분산: 크루즈 승객이 많은 날에는 손님들이 한곳에 몰리지 않게 코스를 나눠서 추천
   담당: ③ AI·동선 (2026-12-14 사용자 요청: "크루즈에서 내린 사람이 많으면 혼잡하지 않게 추천")
   - 켜지는 날: 그날 영도에 머무는 배들의 승객 정원 합이 "혼잡"(crowdOf high, 3000명 이상)일 때만. 그 밖의 날은 예전과 똑같이 추천
   - 나누는 방법
     1) 기기마다 장소 점수를 조금씩 다르게 (같은 답을 골라도 코스가 갈림). 같은 기기·같은 날짜면 늘 같은 값
     2) 동쪽부터 / 서쪽부터 도는 손님을 반씩 나눔 (점수가 같은 코스끼리만. js/09-engine.js planWith)
     3) 같은 날 앱 이용자가 코스에 많이 넣은 곳은 점수를 내림 (Worker /crowd, 이용자 CROWD_MIN명부터. 못 받으면 1·2만)
     4) 관심사만 고른 경우 맛집·카페 후보를 넓힘 (js/16c-custom-mood.js courseFoodCands)
   - 깎는 점수는 CROWD_MAX까지만 → 관심사에 맞는 곳이 안 맞는 곳보다 밀리지 않음
   - 손님이 콕 집어 말한 곳(want·wantBoost)과 말한 음식(crowdAsked)은 깎지 않음. 못 먹는 것을 말한 손님에게는 이 기능을 끔. 휴무·계단·날씨·영업시간·복귀 시각 규칙은 그대로
   - 현장의 실제 인원을 재는 것은 아님: 승객 정원과 우리 앱 이용자의 코스로만 어림함 */
const CROWD_MAX=3,CROWD_JIT=1.5,CROWD_MIN=5;
const CROWDT={
  ko:"오늘은 크루즈 승객이 많은 날이라, 한곳에 몰리지 않도록 손님마다 코스를 나눠서 추천해요.",
  en:"Many cruise passengers are here today, so we spread visitors across different routes to avoid crowding.",
  ja:"本日はクルーズのお客様が多い日のため、一か所に集中しないようコースを分けておすすめしています。",
  zh:"今天邮轮乘客较多，为避免扎堆，我们会为不同游客推荐不同路线。"};

// 못 먹는 것·싫은 것을 말한 손님(negNow)에게는 끔: 후보를 넓히면 해물 육수 떡볶이처럼 순위가 낮아 안 나오던 가게가 나올 수 있음 (안전이 먼저)
const crowdOn=()=>!negNow().length&&crowdOf(CRUISES.reduce((n,c)=>n+(c.pax||0),0))==="high";
const crowdRnd=k=>seeded(`${statsSid}|${state.cdate}|${k}`)();

// 같은 날 앱 이용자가 코스에 넣은 곳: {total: 이용자 수, n: {장소 id 또는 맛집 이름: 이용자 수}}
// 결과를 한 번 본 뒤에는 그때 쓴 값(crowdLock)을 계속 씀 → 보고 있는 코스가 갑자기 바뀌지 않게. 다시 열어 이어 볼 때도 같이 되살림 (js/19d-resume.js)
const crowdData={};let crowdLock=null;
function crowdCounts(){
  const d=state.cdate;
  if(state.screen!=="result")return crowdData[d]||null;
  if(!crowdLock||crowdLock.d!==d)crowdLock={d,v:crowdData[d]||null};
  return crowdLock.v;
}
async function crowdLoad(d){
  if(!STATS_ON||!crowdOn()||d in crowdData)return;
  crowdData[d]=null;
  try{
    const res=await fetch(STATS_URL.replace(/\/log$/,"/crowd")+"?d="+d);
    const j=res.ok?await res.json():null;
    if(j&&j.total>=CROWD_MIN&&j.n)crowdData[d]=j;
  }catch(e){}
}
// 장소 점수에서 깎을 값 (0~CROWD_MAX)
function crowdCut(p){
  const k=p.food?p.name.ko:p.id,c=crowdCounts(); // 맛집은 이용 기록에 가게 이름으로 남음 (js/13d-stats.js)
  const share=c?Math.min(1,(+c.n[k]||0)/c.total):0;
  return Math.min(CROWD_MAX,crowdRnd(k)*CROWD_JIT+share*CROWD_MAX);
}
// 코스 방향: 손님 절반은 서쪽부터 (점수가 같으면 앞에 있는 순서가 뽑힘)
function crowdOrders(orders){
  const w=o=>o[0]==="W"?0:1;
  return crowdOn()&&crowdRnd("dir")<.5?orders.slice().sort((a,b)=>w(a)-w(b)):orders;
}
function crowdNote(r){return r.none||r.custom||!crowdOn()?"":CROWDT[state.lang]||CROWDT.en}

// 손님이 먹고 싶은 것(회·국밥 등)을 말했거나 AI가 가게를 골랐으면 음식·카페 쪽은 나누지 않음 → 말한 음식이 먼저
const crowdAsked=p=>(p.food||p.meal||(p.tags||[]).some(g=>g==="food"||g==="cafe"))&&(moodNow().length>0||picksNow().length>0);

{
  const crowdBaseScore=score;
  score=function(p){
    const s=crowdBaseScore(p);
    if(s<=0||!crowdOn()||state.a.want?.includes(p.id)||p.wantBoost>0||crowdAsked(p))return s;
    return Math.max(.1,s-crowdCut(p)); // 깎여도 후보에서 빠지지는 않게
  };
  const crowdBaseDate=setCruiseDate;
  setCruiseDate=function(ds){crowdBaseDate(ds);crowdLoad(ds)};
  const crowdBaseHome=renderHome;
  renderHome=function(s,a){crowdLock=null;crowdBaseHome(s,a)};
}
