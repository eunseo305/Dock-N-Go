/* 장소 좌표와 이동시간 계산 (도보·택시·버스)
   담당: ③ AI·동선 */

// 장소 좌표 (위도, 경도). 도보·택시·버스 이동시간 계산과 지도에 써요
// T = 부산항 영도 크루즈터미널
const COORD={T:[35.0808,129.0792],
 // 음식
 samjin:[35.0932,129.0429],haenyeo:[35.0670,129.0660],namhang:[35.0889,129.0422],
 // 카페
 momos:[35.0960,129.0426],peak:[35.0864,129.0767],heilleu:[35.0780,129.0450],cafeage:[35.0620,129.0792],
 // 풍경·사진
 huinnyeoul:[35.0774,129.0457],isongdo:[35.0755,129.0480],
 // 문화·예술
 museum:[35.0787,129.0803],arte:[35.0865,129.0759],jonaegi:[35.0853,129.0583],
 // 쇼핑·뷰티
 daiso:[35.0913,129.0415],oliveyoung:[35.0932,129.0436],lotte:[35.0971,129.0364],badashop:[35.0782,129.0453],
 // 액티비티
 zipline:[35.0620,129.0792],taejongdae:[35.0596,129.0800],dongsam:[35.0693,129.0807],
 // 예비 장소
 gamji:[35.0605,129.0782],bongnae:[35.0912,129.0430],kkangkkangi:[35.0918,129.0360],trail:[35.0748,129.0466],bridge:[35.0950,129.0355]};
function km(a,b){const R=6371,r=Math.PI/180,[la1,lo1]=COORD[a],[la2,lo2]=COORD[b];const dl=(la2-la1)*r,dn=(lo2-lo1)*r;
  const h=Math.sin(dl/2)**2+Math.cos(la1*r)*Math.cos(la2*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))*1.35}
/* 실제 길 거리 (route-dist.json — scripts/fetch-routes.mjs 가 routes.json 과 함께 만듦)
   { walk:{쌍 키:미터}, car:{쌍 키:미터} }. 쌍 키는 routes.json 과 같음(두 점 "위도,경도" 소수 4자리를 정렬해 "|"로 이음).
   추천 전에 다 받아 둬야 해서 앱이 열리자마자 받기 시작하고, 결과 화면은 받을 때까지 기다림(js/06-app.js render).
   RDIST: undefined = 아직 받는 중, null = 못 받음(그때는 예전처럼 직선거리로 계산)
   값은 [미터, 초] (초 = TMAP 예상 시간, 없으면 null). 예전 파일처럼 미터 숫자 하나여도 읽음 */
/* 버스 시간 (bus-times.json — scripts/compute-bus.mjs 가 부산버스정보시스템 노선으로 계산)
   { t:{쌍 키:[분, "노선 번호", 정거장 수] 또는 0} }. 분 = 정류장까지 걷기 + 기다림 + 버스 + 내려서 걷기.
   0 = 바로 가는 버스 없음. 키가 없으면(새 장소·내 위치) 예전처럼 어림셈. route-dist.json 과 같이 받음 */
let RDIST,BUST=null,rdistP=null;
const getJson=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
function loadDist(){return rdistP||(rdistP=Promise.all([getJson("route-dist.json?v=4"),getJson("bus-times.json?v=2")]).then(([d,b])=>{BUST=b?.t||null;return RDIST=d}))}
loadDist();
// 실제 길 {km, min}. min = TMAP 예상 시간(분), 없으면 null.
// 경로가 없거나 직선보다 5배 넘게 돌아가면(엉뚱한 길) null → 직선거리로 (지도 legPath와 같은 기준)
function realLeg(a,b,kind){
  const A=COORD[a],B=COORD[b];if(!RDIST||!A||!B)return null;
  const pk=([la,ln])=>la.toFixed(4)+","+ln.toFixed(4),ka=pk(A),kb=pk(B);
  const v=RDIST[kind]?.[ka<kb?ka+"|"+kb:kb+"|"+ka];if(v==null)return null;
  const [m,sec]=Array.isArray(v)?v:[v,null];
  return m&&m<=km(a,b)/1.35*1000*5?{km:m/1000,min:sec!=null?sec/60:null}:null;
}
function realKm(a,b,kind){return realLeg(a,b,kind)?.km??null}
// 버스: [분, 노선 번호, 정거장 수], 바로 가는 버스 없음 = 0, 계산해 둔 게 없음 = undefined
function busLeg(a,b){
  const A=COORD[a],B=COORD[b];if(!BUST||!A||!B)return undefined;
  const pk=([la,ln])=>la.toFixed(4)+","+ln.toFixed(4),ka=pk(A),kb=pk(B);
  return BUST[ka<kb?ka+"|"+kb:kb+"|"+ka];
}
function leg(a,b){
  const {comp,weather}=state.a;
  const slow=careOn();
  // 도보는 보행자 길, 택시·버스는 자동차 길. 없으면 직선거리×1.35
  const rw=realLeg(a,b,"walk"),rc=realLeg(a,b,"car");
  const dWalk=rw?.km??km(a,b),d=rc?.km??km(a,b);
  // 시간: TMAP 예상 시간이 있으면 그걸 쓰고, 없으면 거리 ÷ 속도 (도보 시속 4.2km, 택시 22km, 버스 15km)
  // 천천히 다녀야 하는 분은 걷는 시간을 4.2/3.2배로 늘림. 택시 잡는 시간·버스 기다리는 시간은 넣지 않음
  const walkRaw=rw?.min!=null?rw.min:dWalk/4.2*60;
  const walk=Math.max(2,Math.round(slow?walkRaw*4.2/3.2:walkRaw));
  const taxiRaw=rc?.min!=null?rc.min:d/22*60;
  const taxi=Math.max(3,Math.round(taxiRaw));
  // 버스: 부산버스정보시스템으로 계산해 둔 시간(걷기·기다림 포함, bus-times.json). 바로 가는 버스가 없으면 null.
  // 계산해 둔 게 없는 구간만 예전 어림셈(택시 시간 × 22/15). 1.2km 안쪽은 버스 안 탐
  const bl=busLeg(a,b);
  const bus=d<1.2?null:bl===undefined?Math.round(taxiRaw*22/15):bl?bl[0]:null;
  const busNo=d>=1.2&&bl?bl[1]:null;
  const lim=(slow||weather==="rain"||weather==="hot")?10:15;
  let mode,why;
  if(walk<=lim){mode="walk";why="near"}
  else if(weather==="rain"){mode="taxi";why="rain"}
  else if(slow||hasKids(comp)){mode="taxi";why="comfort"}
  // 택시와 5분 이내 차이면 저렴한 버스 (약 1.2~3.9km). 더 멀면 택시
  else if(bus!==null&&bus-taxi<=5){mode="bus";why="cheap"}
  else{mode="taxi";why="fast"}
  return {d,walk,taxi,bus,busNo,mode,why,min:{walk,taxi,bus}[mode]};
}
