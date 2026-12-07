/* "맞춤" 탭의 음식·카페·맛집 칸: 구글 맵 리뷰 수 TOP 5 (2026-12-02 사용자 요청)
   담당: ③ AI·동선
   - 출처: 음식 research/2026-12-02-영도-맛집-구글맵-TOP10.md (카페 뺀 식당 22곳 중 리뷰 수 순)
           카페 research/2026-12-02-영도-카페-구글맵-TOP5.md (카페 칸 15곳 중 리뷰 수 순)
     둘 다 구글 맵, 2026-12-02 확인 (네이버 지도는 크롬 확장이 막아서 구글 맵으로 확인함)
   - 순위 목록을 위에서부터 보면서, 맞춤 탭 규칙(js/16-custom.js의 myFoodOk)을 통과한 곳만 5곳까지 담음
     · 크루즈 날짜에 쉬는 가게는 빠지고 다음 순위가 들어옴
     · 영도해녀촌은 "음식" 칸의 "중리 해녀촌"과 같은 곳이라 원래 규칙대로 빠짐 (7위라서 TOP 5에는 영향 없음)
   - 음식 칸: 원래 코스 장소 + 음식 TOP 5 (노란색), 가나다 순
     카페 칸: 원래 카페 전부, 그중 카페 TOP 5는 파란색, 가나다 순
     맛집 칸: "음식 TOP 5"·"카페 TOP 5" 작은 제목으로 나눠 순위대로
     나머지 칸(풍경·사진, 문화·예술, 액티비티, 쇼핑·뷰티)도 가나다 순 (맛집 칸만 순위 순)
   - 기존 js/16-custom.js는 고치지 않고, 여기서 myItems·myCustomHTML을 감싸서 바꿈
   - 맛집 목록(FOOD)이 관광공사 자료로 바뀌어 이름이 하나도 맞지 않으면 원래 목록을 그대로 보여 줌 */

// [FOOD 이름, 구글 별점, 구글 리뷰 수] 리뷰 수 많은 순. 2026-12-07 맛집 표(js/11-food.js)의 구글 값과 맞춤 (금영돼지국밥 폐업으로 뺌)
const MY_TOP=[
  ["목장원",4.0,2151],
  ["태종대짬뽕",4.1,1859],
  ["제주복국",4.1,1390],
  ["재기돼지국밥",4.0,984],
  ["도날드즉석떡볶이",4.0,557],
  ["빨간등대 영도본점",4.7,503],
  ["영도해녀촌",3.7,317],
  ["그라치에",4.4,311],
  ["청해수산",4.4,275],
  ["토로",4.4,167],
  ["작은시장횟집",4.5,145],
  ["스페이스 원지",4.3,139],
  ["화복반점",4.3,130]
];
// [코스 장소 id 또는 FOOD 이름, 구글 별점, 구글 리뷰 수] 리뷰 수 많은 순. 2026-12-07 맛집 표의 구글 값과 맞춤
const MY_CAFE_TOP=[
  ["peak",4.2,2861],
  ["미피카페 부산",4.0,1455],
  ["momos",4.5,1091],
  ["카페 385",4.2,903],
  ["에테르",4.0,546],
  ["신기커피영도",4.1,517],
  ["리스보아",4.8,381],
  ["오구카페",4.1,328]
];
const MY_TOP_N=5; // 2026-12-02 사용자 요청으로 10 → 5

// 설명 끝에 구글 별점·리뷰 수를 붙인 복사본 (원래 장소는 건드리지 않음)
function myWithGoogle(p,star,cnt){
  const g=`Google ★${star.toFixed(1)} (${cnt.toLocaleString()})`,d={};
  for(const k in p.d)d[k]=[p.d[k],g].filter(Boolean).join(" · ");
  return {...p,d};
}

// 음식 TOP 5 (맛집 칸과 음식 칸에 똑같이 넣음)
function myTopItems(L){
  const out=[];
  for(const [n,star,cnt] of MY_TOP){
    if(out.length>=MY_TOP_N)break;
    const f=FOOD.find(x=>x.n===n);
    if(!f||!myFoodOk(f)||myIsCafeFood(f))continue;
    out.push(myWithGoogle(myFoodObj(f,L),star,cnt));
  }
  return out;
}

// 카페 TOP 5 (맛집 칸과 카페 칸에 똑같이 넣음)
function myCafeTopItems(L){
  const out=[];
  for(const [k,star,cnt] of MY_CAFE_TOP){
    if(out.length>=MY_TOP_N)break;
    let p=PLACES.find(x=>x.id===k&&MY_CAT[x.id]==="cafe");
    if(!p){const f=FOOD.find(x=>x.n===k);if(!f||!myFoodOk(f)||!myIsCafeFood(f))continue;p=myFoodObj(f,L)}
    out.push(myWithGoogle(p,star,cnt));
  }
  return out;
}

// 가나다 순 (화면 언어의 이름으로)
function mySortName(list,L){
  const loc={ko:"ko",en:"en",ja:"ja",zh:"zh"}[L]||"en";
  return list.slice().sort((a,b)=>(a.name[L]||a.name.en).localeCompare(b.name[L]||b.name.en,loc));
}

// TOP 가게는 구글 숫자가 붙은 쪽으로 바꾸고, 겹치는 곳은 한 번만
function myMerge(base,top){
  const byId=new Map(top.map(p=>[p.id,p]));
  const out=base.map(p=>byId.get(p.id)||p);
  for(const p of top)if(!out.some(x=>x.id===p.id))out.push(p);
  return out;
}

const myItemsAll=myItems;
myItems=function(cat,L){
  if(cat==="eat"){
    const top=myTopItems(L).concat(myCafeTopItems(L));
    return top.length?top:myItemsAll(cat,L);
  }
  if(cat==="food")return mySortName(myMerge(myItemsAll(cat,L),myTopItems(L)),L);
  if(cat==="cafe")return mySortName(myMerge(myItemsAll(cat,L),myCafeTopItems(L)),L);
  return mySortName(myItemsAll(cat,L),L); // 풍경·사진·문화·예술·액티비티·쇼핑·뷰티도 가나다 순 (2026-12-02 사용자 요청)
};

// 음식 TOP 5는 노란색(mytop), 카페 TOP 5는 파란색(mytopc)으로 칠함
// 맛집 칸에는 "음식 TOP 5"·"카페 TOP 5" 작은 제목을 넣음 (기존 화면 함수의 결과에 이름표·제목만 덧붙임)
const myCustomHTMLAll=myCustomHTML;
myCustomHTML=function(r){
  let h=myCustomHTMLAll(r);
  const c=state.myCat,L=state.lang,M=custT();
  if(c!=="eat"&&c!=="food"&&c!=="cafe")return h;
  const food=c==="cafe"?[]:myTopItems(L),cafe=c==="food"?[]:myCafeTopItems(L);
  const tag=p=>`class="mypick" data-my="${p.id}"`;
  if(c==="eat"){
    const sub=(p,t)=>{h=h.replace(`<li><button type="button" ${tag(p)}`,`<li class="mysub">${esc(t)}</li><li><button type="button" ${tag(p)}`)};
    if(food[0])sub(food[0],`${M.cat.food} TOP 5`);
    if(cafe[0])sub(cafe[0],`${M.cat.cafe} TOP 5`);
  }
  for(const p of food)h=h.split(tag(p)).join(`class="mypick mytop" data-my="${p.id}"`);
  for(const p of cafe)h=h.split(tag(p)).join(`class="mypick mytopc" data-my="${p.id}"`);
  return h;
};
document.head.insertAdjacentHTML("beforeend",`<style>
.mypick.mytop{background:#fff6cc;border-color:#f2c94c}
.mypick.mytop[aria-pressed="true"]{background:#ffef9f;border-color:var(--sea)}
.mypick.mytopc{background:#e8f1ff;border-color:#8bb8f5}
.mypick.mytopc[aria-pressed="true"]{background:#d3e5ff;border-color:var(--sea)}
.mylist .mysub{font-size:12.5px;font-weight:700;color:var(--muted);margin:6px 2px -2px}
.mylist .mysub:first-child{margin-top:0}
</style>`);
