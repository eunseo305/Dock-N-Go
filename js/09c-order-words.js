/* 말한 순서대로 코스 짜기: "A 먹고 B", "A 먹은 다음 B", "A 다음 B", "A 다음에 B" → A를 B보다 먼저
   담당: ③ AI·동선
   2026-12-04 사용자 요청: "엄마랑 파스타 먹고 오션뷰가 보이는 카페 가고 싶어" (4시간) → 카페 → 파스타 순서로 나왔음
   - AI에게 물어본 글(state.aiText)을 이음말로 나눠 마디마다 무엇을 말했는지 봄
       · 이름을 콕 집은 곳: 장소 이름·짧은 이름(js/07-ai.js wantIds), 맛집 이름(FOOD, nameRe)
       · 종류만 말한 곳: 음식 말(파스타·해산물 등, js/16c-custom-mood.js moodsOf / 관심사 음식 단어) → 식당, 카페 말 → 카페
   - 코스 후보를 고를 때마다(js/09-engine.js planWith의 tryAdd) 말한 마디 순서로 다시 줄 세움
     말과 상관없는 장소는 제자리. 순서를 지키면 시간이 안 맞는 곳은 원래처럼 코스에 안 들어감
   - "먹고 싶어"의 "먹고"는 순서 말이 아님. 경로를 직접 고친 경우(state.route)는 손님이 고른 순서 그대로
   - 이음말 (2026-12-04 다른 언어도 추가)
       한국어: 먹고 · 먹은 다음(에) · 다음(에)
         (2026-12-06 사용자 요청: "감성카페 갔다가 파스타 먹으러" → 파스타 → 카페로 나왔음. "갔다가"가 이음말에 없었음)
         · 갔다가 · 들렀다가 · 봤다가 · 마셨다가 · 구경했다가 … (동사+었/았다가. "바다가"는 안 잡힘)
         · 가고 · 들르고 · 보고 · 마시고 · 구경하고 · 둘러보고 … ("가고 싶어"·"보고 싶어"는 빼고)
         · 가서 · 들러(서) · 〜고 나서 · 〜ㄴ 후(에)·뒤(에) ("후기"는 안 잡힘)
         · "하고·타고·사고"는 넣지 않음 ("친구하고", "배 타고 왔어요"처럼 순서가 아닌 말이 많음)
       English: then · and then · after that · afterwards · followed by  ("after X, Y"처럼 앞뒤가 뒤집히는 after는 안 씀)
       日本語: 食べてから · 〜てから · その後 · それから · 次に · 〜の後(に) · 〜た後(で)
       中文: 然后 · 之后 · 以后 · 接着 · 再去 · 后再  ("吃完海鲜再去咖啡厅" → 吃完海鲜 | 咖啡厅)

   붙이는 법: index.html 에서 16c-custom-mood.js 다음 줄 */

// 한국어 ("먹고 싶어"는 빼고) | English | 日本語 | 中文
const ORDER_SPLIT=new RegExp([
  /먹은\s*다음에?|먹고(?!\s*싶)|다음에?/.source,
  /고\s*나서|[은ㄴ한간본른신]\s*(?:후|뒤)에?(?=\s|$|,)/.source,
  /(?:갔|들렀|봤|먹었|마셨|놀았|찍었|구경했|산책했|걸었|했)다가/.source,
  /(?:가|들르|보|마시|구경하|산책하|둘러보|찍|놀|걷)고(?!\s*(?:싶|나서))(?=\s|$|,)/.source,
  /가서|들러서?/.source,
  /\band then\b|\bthen\b|\bafter that\b|\bafterwards?\b|\bfollowed by\b/.source,
  /食べてから|てから|その後|そのあと|それから|次に|の後に?|のあとに?|た後で?|たあとで?/.source,
  /然后|之后|以后|接着|再去|后再/.source
].join("|"));

// 지금 쓸 글: AI 버튼을 누른 그 글이 입력 칸에 그대로 있을 때만 (js/16c-custom-mood.js moodNow와 같은 기준)
function orderText(){
  const m=state.aiMood,t=(state.aiText||"").trim();
  return m&&m.text&&m.text===t?t:"";
}
let orderCache={text:null,segs:[]};
function orderSegs(){
  const raw=orderText();
  if(orderCache.text===raw)return orderCache.segs;
  const parts=raw?raw.toLowerCase().split(ORDER_SPLIT).map(s=>s.trim()).filter(Boolean):[];
  const segs=parts.length<2?[]:parts.map(s=>{
    const ms=typeof moodsOf==="function"?moodsOf(s):[];
    const has=(arr)=>arr.some(w=>(" "+s).includes(String(w).toLowerCase()));
    return {
      text:s,
      ids:typeof wantIds==="function"?[...wantIds(s)]:[],
      foods:typeof FOOD!=="undefined"?FOOD.filter(f=>[f.n,f.n.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,"")]
        .some(n=>n.replace(/\s/g,"").length>1&&nameRe(n.toLowerCase()).test(s))).map(f=>f.n):[],
      // 종류: 카페 말이 있으면 카페 마디, 음식 말이 있으면 식당 마디 (둘 다면 둘 다)
      cafe:has(KW.interests.cafe)||ms.includes("dessert"),
      food:has(KW.interests.food.filter(w=>w!=="먹"&&w!=="食"&&w!=="吃"))||ms.some(k=>k!=="dessert"&&k!=="view"&&k!=="cheap")
    };
  });
  orderCache={text:raw,segs};
  return segs;
}
// 장소가 어느 마디에서 말한 곳인지 (이름으로 말한 마디가 먼저, 없으면 종류로). 상관없으면 -1
function orderSegOf(p,segs){
  const byName=segs.findIndex(g=>g.ids.includes(p.id)||(p.moodKey&&g.foods.includes(p.moodKey)));
  if(byName>=0)return byName;
  const cafe=p.food?p.tags.includes("cafe"):(typeof MY_CAT!=="undefined"&&MY_CAT[p.id]==="cafe");
  const food=p.food?!cafe:(typeof MY_CAT!=="undefined"&&MY_CAT[p.id]==="food");
  if(!cafe&&!food)return -1;
  // 이름으로 콕 집은 곳이 있는 마디는 종류로는 맞추지 않음 ("조개구이 먹고 미피카페" → 다른 카페까지 끌려가지 않게)
  return segs.findIndex(g=>!g.ids.length&&!g.foods.length&&(cafe?g.cafe:g.food)&&!(g.cafe&&g.food));
}
// 말한 순서대로 다시 줄 세움: 말한 곳들이 있던 자리에, 마디 순서대로 다시 채움 (같은 마디끼리는 원래 순서)
function orderFix(list){
  if(state.route)return list;
  const segs=orderSegs();if(!segs.length)return list;
  const tagged=list.map((p,i)=>({p,i,g:orderSegOf(p,segs)}));
  const hit=tagged.filter(x=>x.g>=0);
  if(hit.length<2)return list;
  const sorted=[...hit].sort((a,b)=>a.g-b.g||a.i-b.i);
  const out=list.slice();
  hit.forEach((x,k)=>{out[x.i]=sorted[k].p});
  return out;
}
