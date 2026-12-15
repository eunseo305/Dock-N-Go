/* ---------- 어떤 곳인지 (장소 종류) ----------
   일정 탭 카드와 지도 아래 코스 목록에서 이름 옆에 "카페", "전망대", "일식·초밥"처럼 종류를 작게 붙임
   (2026-12-03 사용자 요청: "사카나"만 적혀 있으면 뭔지 모름)
   - 관광지: 아래 PKIND 표 (장소를 js/02-places.js에 더하면 여기에도 더해 주세요. 없으면 종류 없이 이름만)
   - 맛집(경로에 넣은 가게): 맛집 분류 FT[L].cat (js/11-food.js). 돼지국밥은 맛집 탭처럼 한식으로
   - 지도에서 직접 고른 곳(맛집 아닌 custom)은 종류를 모르니 비워 둠 */
const PKIND={
  samjin:     {ko:"어묵 가게",en:"Fish cake shop",ja:"練り物店",zh:"鱼糕店"},
  haenyeo:    {ko:"해산물 식당·전시관",en:"Seafood & museum",ja:"海鮮・展示館",zh:"海鲜·展馆"},
  namhang:    {ko:"전통시장",en:"Market",ja:"市場",zh:"传统市场"},
  momos:      {ko:"카페",en:"Café",ja:"カフェ",zh:"咖啡馆"},
  peak:       {ko:"베이커리 카페",en:"Bakery café",ja:"ベーカリーカフェ",zh:"烘焙咖啡馆"},
  heilleu:    {ko:"카페",en:"Café",ja:"カフェ",zh:"咖啡馆"},
  cafeage:    {ko:"오션뷰 카페",en:"Ocean-view café",ja:"オーシャンビューカフェ",zh:"海景咖啡馆"},
  huinnyeoul: {ko:"문화마을",en:"Village",ja:"文化村",zh:"文化村"},
  isongdo:    {ko:"전망대",en:"Viewpoint",ja:"展望台",zh:"观景台"},
  museum:     {ko:"박물관",en:"Museum",ja:"博物館",zh:"博物馆"},
  arte:       {ko:"미디어아트 전시관",en:"Media art museum",ja:"メディアアート館",zh:"媒体艺术馆"},
  jonaegi:    {ko:"역사공원",en:"History park",ja:"歴史公園",zh:"历史公园"},
  daiso:      {ko:"생활용품점",en:"Variety store",ja:"生活雑貨店",zh:"生活用品店"},
  oliveyoung: {ko:"화장품 가게",en:"Beauty store",ja:"コスメ店",zh:"美妆店"},
  lotte:      {ko:"백화점",en:"Department store",ja:"百貨店",zh:"百货商店"},
  badashop:   {ko:"소품 가게",en:"Gift shop",ja:"雑貨店",zh:"杂货店"},
  zipline:    {ko:"짚라인",en:"Zipline",ja:"ジップライン",zh:"滑索"},
  taejongdae: {ko:"관광열차·등대",en:"Tour train & lighthouse",ja:"観光列車・灯台",zh:"观光小火车·灯塔"},
  dongsam:    {ko:"어촌 체험",en:"Fishing village activity",ja:"漁村体験",zh:"渔村体验"},
  gamji:      {ko:"조개구이",en:"Grilled shellfish",ja:"貝焼き",zh:"烤贝"},
  bongnae:    {ko:"전통시장",en:"Market",ja:"市場",zh:"传统市场"},
  kkangkkangi:{ko:"예술마을",en:"Art village",ja:"アート村",zh:"艺术村"},
  trail:      {ko:"해안 산책로",en:"Coastal walk",ja:"海岸散策路",zh:"海岸步道"},
  bridge:     {ko:"다리 (도개교)",en:"Drawbridge",ja:"跳ね橋",zh:"开合桥"}
};
// 경로에 넣은 맛집이면 그 가게(FOOD 한 줄), 아니면 null
function placeFood(p){return p&&p.food&&typeof foodById==="function"?foodById(p.id):null}
function placeKind(p,L){
  if(!p)return "";
  let k="";
  if(p.food){
    const f=placeFood(p),F=FT[L]||FT.en;
    k=f?(F.cat[typeof fcatTab==="function"?fcatTab(f.c):f.c]||""):"";
  }else if(PKIND[p.id])k=PKIND[p.id][L]||PKIND[p.id].en;
  // 이름에 이미 들어 있으면 겹치니 뺌 (이송도 "전망대", 태종대 오션 플라잉 (짚라인) 등)
  const nm=(p.name&&(p.name[L]||p.name.en)||"").toLowerCase();
  return k&&!nm.includes(k.toLowerCase())?k:"";
}
// 일정 카드의 설명 줄. 맛집은 분류 대신 가게 소개(js/11d-food-names.js)를 보여 줌
// (경로에 넣은 맛집의 p.d는 "분류 · ✓ 원하는 음식 · 휴무" 꼴 → 앞의 분류만 소개로 바꾸고 뒤는 그대로)
function placeDescLine(p,L){
  const d=(p.d&&(p.d[L]||p.d.en))||"";
  const f=placeFood(p);if(!f)return d;
  const F=FT[L]||FT.en,cat=F.cat[f.c]||"",desc=typeof foodDescL==="function"?foodDescL(f,L):f.d;
  const rest=cat&&d.startsWith(cat)?d.slice(cat.length).replace(/^\s*·\s*/,""):d;
  return [desc,rest].filter(Boolean).join(" · ");
}
