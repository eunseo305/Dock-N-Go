/* ---------- 맛집 탭 → "맛집·장소" 탭: 예전 맞춤 탭에 있던 영도 장소도 고를 수 있게 ----------
   담당: ③ AI·동선 (2026-12-10 사용자 제보: "이전 맞춤에 있었던 액티비티 등이 들어가지 않았다")
   - 원인: 맞춤 탭을 맛집 탭으로 합치면서(js/16e-food-pick.js) 맛집 목록(FOOD)에 있는 가게만 보이게 됐음
     → 풍경·사진, 문화·예술, 액티비티, 쇼핑·뷰티 장소와 맛집 목록에 없는 음식·카페 장소를 고를 수 없었음
   - 분류 줄 끝에 풍경·사진 · 문화·예술 · 액티비티 · 쇼핑·뷰티 버튼 (state.foodCat = "p_view" …, 분류는 js/16-custom.js MY_CAT)
   - "전체" 버튼은 뺌 (2026-12-10 사용자 요청: 분류로 다 나눴으니까). 처음엔 분류 줄 첫 칸이 골라져 있음
   - 맛집 목록에 없는 음식·카페 장소는 맞는 맛집 분류 칸의 목록 끝에 섞어 넣음 (PP_FOOD_CAT)
     (처음엔 "📍 영도 장소" 칸으로 따로 붙였는데, "n곳 더 보기" 아래에 있어 헷갈려서 2026-12-22 한 목록으로 합침)
     감지해변 조개구이촌 → 해산물·회, 삼진어묵 → 분식, 모모스·헤일르 → 카페·디저트, 남항·봉래시장 → 전통시장(새 버튼)
     · 맛집 목록에 같은 가게가 있는 장소는 겹치지 않게 뺌 (ppInFood): 30m 안에 맛집 목록 가게가 있고 둘 다 식당·카페일 때
       지금은 피아크(3m)·모모스(4m)·해녀촌(27m). 조내기 고구마 역사공원 옆 카페(3m)처럼 관광지는 식당·카페가 아니라 안 합침
       (js/11-food.js foodInRoute와 같은 30m 기준. 2026-12-10 사용자 제보: 모모스가 카페 칸에 두 번 나옴 — 이름을 손으로 적던 목록에서 빠졌었음)
   - 장소 카드는 맛집 카드와 같은 모양(li.fd + "＋ 고르기" data-fpick) → 고르기·"이 장소들로 일정 만들기"는 js/16e-food-pick.js가 그대로 처리
   - 크루즈 날짜에 쉬는 장소는 "이날 휴무"로 고를 수 없음
   - 탭 이름 "🍜 맛집" → "🍜 맛집·장소" (js/10-map.js TABT)
   - 기존 파일은 고치지 않고 foodHTML을 감쌈. js/16e-food-pick.js보다 뒤에 불러야 함 */

TABT.ko.food="🍜 맛집·장소";TABT.en.food="🍜 Food & places";TABT.ja.food="🍜 グルメ・スポット";TABT.zh.food="🍜 美食·景点";

const PP_CATS=["view","culture","activity","beauty","market"];
// 맛집 목록(FOOD)에 같은 가게가 있는 장소인지: 둘 다 식당·카페이고 30m 안
const PP_SAME_M=30;
function ppInFood(p){
  const c=MY_CAT[p.id],ll=COORD[p.id];
  return (c==="food"||c==="cafe")&&!!ll&&FOOD.some(f=>f.ll&&distM(f.ll,ll)<PP_SAME_M);
}
// 맛집 목록에 없는 음식·카페 장소가 들어갈 칸 (맛집 분류 키, 또는 "market" = 전통시장 버튼)
const PP_FOOD_CAT={gamji:"sea",samjin:"snack",momos:"cafe",heilleu:"cafe",cafeage:"cafe",namhang:"market",bongnae:"market"};
const PP_MARKET={ko:"전통시장",en:"Markets",ja:"市場",zh:"传统市场"};
const ppCatName=(c,L)=>c==="market"?(PP_MARKET[L]||PP_MARKET.en):custT().cat[c];
// 탭 제목: "영도 맛집 n곳" → "영도 장소 n곳" (맛집 목록 + 새로 넣은 장소. 맛집 목록과 같은 곳(ppInFood)은 한 번만 셈)
const PP_H={ko:n=>`영도 장소 ${n}곳`,en:n=>`${n} places in Yeongdo`,ja:n=>`影島のスポット${n}か所`,zh:n=>`影岛${n}个地点`};
function ppTitle(){
  const n=FOOD.length+PLACES.filter(p=>MY_CAT[p.id]&&!ppInFood(p)).length;
  return (PP_H[state.lang]||PP_H.en)(n);
}

// 고른 분류(foodCat)에 보여 줄 장소
function ppList(cat){
  cat=String(cat);
  if(cat==="p_market")return PLACES.filter(p=>PP_FOOD_CAT[p.id]==="market");
  if(cat.startsWith("p_")){const c=cat.slice(2);return PLACES.filter(p=>MY_CAT[p.id]===c)}
  return PLACES.filter(p=>PP_FOOD_CAT[p.id]===cat&&!ppInFood(p));
}
// 분류 줄에 있는 칸 (맛집 분류 → 장소 분류 순). 고른 칸이 없으면(처음 "all" 등) 첫 칸으로
function ppCatKeys(){
  return FCAT_ORDER.filter(c=>FOOD.some(f=>fcatTab(f.c)===c)).concat(PP_CATS.map(c=>"p_"+c));
}
function ppItem(p,L){
  const F=FT[L]||FT.en,P=fpickT(),nm=p.name[L]||p.name.en,k=typeof placeKind==="function"?placeKind(p,L):"";
  const rt=typeof placeRating==="function"?placeRating(p.id):null,ds=p.d&&(p.d[L]||p.d.en)||"";
  const on=state.myPick.includes(p.id),off=!!p.closed&&p.closed.includes(cruiseDow());
  const q=encodeURIComponent((p.out?"부산 ":"부산 영도 ")+p.name.ko.replace(/ \(.*\)/,"")),nv=L==="ko"?"네이버 지도":"NAVER Map";
  return `<li class="fd ppl">
    <span class="nm"><strong>${esc(nm)}</strong></span>
    <span class="meta">${k?`<span>${esc(k)}</span>`:""}${rt?`<span><span class="st">★ ${rt.avg}</span> (${F.rev} ${rt.n})</span>`:""}</span>
    ${ds?`<span class="ds">${esc(ds)}</span>`:""}
    <span class="maps">${off?`<button type="button" class="fadd" disabled>${F.hr.today}</button>`
      :`<button type="button" class="fadd fpick" data-fpick="${p.id}" aria-pressed="${on}" aria-label="${esc(P.aria(nm))}">${on?P.on:P.pick}</button>`}<a href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${nv}</a></span></li>`;
}

const ppBaseHTML=foodHTML;
foodHTML=function(r){
  // "전체" 칸은 없으니, 고른 칸이 분류 줄에 없으면 첫 칸으로
  const keys=ppCatKeys();
  if(!keys.includes(state.foodCat)){state.foodCat=keys[0];state.foodMore=false}
  let html=ppBaseHTML(r);
  const L=state.lang,cat=state.foodCat;
  // 제목(그리고 분류 줄 이름표)의 "영도 맛집 n곳"을 바꿈
  const oldH=esc((FT[L]||FT.en).h(FOOD.length));
  html=html.split(oldH).join(esc(ppTitle()));
  // "전체" 버튼 빼기
  html=html.replace(/<button type="button" id="fcat-all"[^>]*>[^<]*<\/button>/,"");
  // 장소를 붙인 맛집 칸(해산물·회, 분식, 카페·디저트)은 버튼 숫자에 장소 수를 더함
  html=html.replace(/(data-fc="([a-z]+)" aria-pressed="(?:true|false)">[^<]*?)(\d+)(<\/button>)/g,(m,a,c,n,b)=>a+(+n+ppList(c).length)+b);
  // 분류 줄 끝에 장소 분류 버튼
  const btns=PP_CATS.map(c=>`<button type="button" id="fcat-p_${c}" data-fc="p_${c}" aria-pressed="${cat==="p_"+c}">${esc(ppCatName(c,L))} ${ppList("p_"+c).length}</button>`).join("");
  html=html.replace(/(<div class="fcats"[^>]*>[\s\S]*?)(<\/div>)/,(m,a,b)=>a+btns+b);
  const list=ppList(cat);
  if(!list.length)return html;
  // 본문 맛집 목록 = 마지막 <ol class="flist"> (앞에 광고 칸 목록이 있을 수 있음)
  const at=html.lastIndexOf('<ol class="flist">'),end=html.indexOf("</ol>",at);
  if(String(cat).startsWith("p_")){
    // 장소 분류: 비어 있는 맛집 목록 자리에 제목 + 장소 카드
    const sec=`<h3 class="pphead" style="margin:16px 0 6px;font-size:16px">${esc(ppCatName(cat.slice(2),L))}</h3><ol class="flist">${list.map(p=>ppItem(p,L)).join("")}</ol>`;
    return html.slice(0,at)+sec+html.slice(end+5);
  }
  // 맛집 분류(해산물·회, 분식, 카페·디저트, 전통시장): 장소 카드를 맛집 목록 끝에 섞어서 한 목록으로
  // (2026-12-22 사용자 요청: 따로 붙은 "📍 영도 장소" 칸이 "n곳 더 보기" 아래에 있어서 헷갈림)
  // 처음 LIMIT(8)곳만 보이고, 남는 수는 "n곳 더 보기"에 장소까지 합쳐서 셈 (js/11-food.js foodHTML)
  const LIMIT=8,F=FT[L]||FT.en,n=FOOD.filter(f=>fcatTab(f.c)===cat).length,total=n+list.length;
  const add=state.foodMore?list:list.slice(0,Math.max(0,LIMIT-n));
  html=html.slice(0,end)+add.map(p=>ppItem(p,L)).join("")+html.slice(end);
  const more=total>LIMIT?`<button type="button" class="fmore" id="foodMore">${state.foodMore?F.less:F.more(total-LIMIT)}</button>`:"";
  if(/<button type="button" class="fmore" id="foodMore">[^<]*<\/button>/.test(html))
    html=html.replace(/<button type="button" class="fmore" id="foodMore">[^<]*<\/button>/,more);
  else{const e2=html.indexOf("</ol>",html.lastIndexOf('<ol class="flist">'))+5;html=html.slice(0,e2)+more+html.slice(e2)}
  return html;
};
