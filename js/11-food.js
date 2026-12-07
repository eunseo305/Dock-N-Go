/* 영도 맛집 목록, foods.json 불러오기, 맛집 화면
   담당: ④ 데이터·운영 */

/* ---------- 영도 맛집 목록 ----------
   출처: 부산어디?(busan-where.com) 영도구 맛집 목록 1~3페이지, 인기순, 2026-11-23 기준.
   58곳 중 주소와 위치가 확인된 36곳만 남김 (2026-11-24 검색). 좌표는 뽈레·한국관광공사 자료의 가게 위치.
   + 한국관광공사 TourAPI에만 있던 3곳(백설대학·태종대암소한마당·또시아)을 2026-12-03에 더해 39곳.
   + 2026-12-05 TourAPI에 새로 올라온 청룡민물장어를 2026-12-06에 더해 40곳.
   영업시간·휴무·브레이크타임은 검색으로 확인한 것만 넣고, 모르면 빈칸("").
   [이름, 분류, 소개, 네이버 평점, 리뷰 수, 인증 배지, 주소, [위도,경도], 영업시간, 휴무, 브레이크타임] */
let FOOD=[
["카페 385","cafe","해변을 한눈에 보며 여유롭게 쉬는 카페",null,null,null,"태종로 539",[35.08427,129.07629],"10:00~22:00","",""],
["피아크 카페&베이커리","cafe","하버뷰 베이커리카페",null,null,null,"해양로195번길 180 2층",[35.08639,129.07673],"10:00~22:00","연중무휴",""],
["그라치에","west","이탈리안, 감자뇨끼·오징어먹물리조또 인기",4.8,11447,["safe"],"청학동로 12 1층",[35.08902,129.06154],"11:30~21:30","연중무휴","15:00~17:00"],
["스페이스 원지","west","높은 층고와 뷰가 특징",4.5,1702,null,"봉래나루로 214",[35.09638,129.04470],"10:30~21:00","월요일","평일 15:00~17:00 (카페는 이용 가능)"],
["몽작","west","신선한 고기와 야경, 가족 식사 (네이버 예약제)",4.9,6960,["safe"],"남항서로 36",[35.08480,129.03611],"평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00","연중무휴",""],
["미피카페 부산","cafe","미피 캐릭터 카페",null,null,null,"와치로51번길 2",[35.08806,129.06094],"11:00~22:00","",""],
["재기돼지국밥","kr","남항시장에서 55년 된 전통 돼지국밥",null,null,null,"절영로49번길 25 1층",[35.08963,129.03987],"08:00~21:00","월요일",""],
["모모스 로스터리 & 커피바","cafe","부산 대표 로스터리, 옛 창고를 고친 매장",4.4,2091,null,"봉래나루로 160",[35.09603,129.04258],"08:00~18:00 (라스트오더 17:30)","",""],
["에테르","cafe","흰여울문화마을 바다뷰 카페",4.3,4499,null,"절영로 234",[35.07726,129.04649],"10:00~21:00","연중무휴",""],
["오구카페","cafe","남항대교와 바다가 보이는 베이커리 카페",4.6,4306,null,"남항서로 52",[35.08558,129.03483],"09:00~22:00","연중무휴",""],
["아르프","west","비건 메뉴 레스토랑",null,null,["bib"],"태종로99번길 35 1층",[35.09293,129.04256],"월~수 11:30~16:00, 금~일 11:30~20:00","목요일",""],
["도날드즉석떡볶이","snack","해물 육수 즉석떡볶이 (현금 결제)",4.6,3725,null,"꿈나무길 267",[35.08581,129.04294],"월~토 11:00~19:30","일요일",""],
["리스보아","cafe","절영로, 바다 보며 커피와 에그타르트",4.9,1891,null,"절영로 198",[35.07965,129.04396],"09:00~21:30 (금·토 23:00까지)","연중무휴",""],
["선생조고매","cafe","고구마 음료와 디저트, 조내기고구마역사기념관 2층",null,null,null,"벚꽃길 75",[35.08529,129.05833],"10:00~19:00 (라스트오더 18:30)","월요일 (공휴일이면 영업)",""],
["아델라베일리 부산","west","호텔아델라 24층, 영도대교 전망",4.6,802,null,"태종로 45 호텔아델라 24층",[35.09394,129.03737],"11:00~23:00","",""],
["영도해녀촌","sea","해녀가 잡은 해산물과 김밥",null,null,null,"중리남로 2-35 (중리 해녀문화전시관 옆)",[35.06723,129.06609],"매일 09:00~19:00 (여름은 마지막 주문 20:00)","연중무휴",""],
["아트센트","cafe","청학동 옛 목욕탕 건물을 고친 카페",4.8,1689,["safe"],"하나길 807",[35.09395,129.05617],"월~목 10:00~21:00, 금~일 09:00~21:00","연중무휴",""],
["제주복국","sea","복요리 전문점",null,null,["model","safe"],"절영로 481",[35.07104,129.06889],"평일 10:00~20:30, 주말 09:00~21:00","연중무휴","평일 15:00~17:00"],
["청해수산","sea","두껍게 썬 회로 유명, 웨이팅 있음",null,null,null,"태종로113번길 35",[35.09250,129.04380],"12:30~22:00 (라스트오더 21:00)","화요일",""],
["태종대짬뽕","cn","태종대 입구 해산물 짬뽕",4.7,8233,null,"태종로 805",[35.06459,129.08118],"10:00~21:30","수요일",""],
["목장원","kr","바다 풍경 복합외식공간",null,null,["safe"],"절영로 355",[35.07162,129.05735],"11:30~21:30","연중무휴 (부정기 휴무라는 안내도 있음)",""],
["화목정따로국밥","kr","국물 깔끔한 따로국밥, 좌식",4.5,456,null,"태종로73번길 22 1층",[35.09337,129.03946],"10:10~20:20 (라스트오더 14:50, 19:50)","둘째·넷째 일요일","15:20~17:00"],
["선인장식당 영도본점","west","한우·한돈 함박스테이크, 치킨카레",null,null,null,"와치로 13",[35.09009,129.05806],"11:00~21:00","월요일","15:00~17:00"],
["사카나","jp","숙성 사시미 이자카야, 런치세트",4.6,509,null,"동삼로28번길 20 1층",[35.07692,129.07260],"17:00~다음 날 01:00 (라스트오더 00:00)","일요일",""],
["빨간등대 영도본점","kr","남항 바다 앞 해산물 코스 (2층)",4.9,4582,null,"남항서로 40 2층",[35.08495,129.03573],"11:30~21:30","","15:00~17:00"],
["무명일기","cafe","봉래동 옛 공장을 고친 카페",4.5,1461,null,"봉래나루로 178",[35.09644,129.04349],"금~일 11:00~18:00","월~목요일",""],
["토로","west","골목 이탈리안, 숙성 스테이크",null,null,["safe"],"태종로750번길 46",[35.06917,129.07817],"11:30~22:00","연중무휴",""],
["영도면옥","kr","칼국수·국밥·냉면",4.8,4358,null,"해양로 211",[35.08771,129.07305],"11:00~20:30","연중무휴","15:00~17:00"],
["신기커피영도","cafe","옛 산새소리유치원을 고친 카페(신기숲), 노키즈존",null,null,null,"와치로 65",[35.08685,129.06027],"11:00~21:00","연중무휴",""],
["금영돼지국밥","kr","전통 돼지국밥",null,null,null,"와치로 213 절영아파트 상가",[35.07644,129.06577],"10:00~19:00","일요일",""],
["비엘르","cafe","흰여울 근처 해안 풍경 디저트 카페",null,null,null,"절영로 202-2",[35.07945,129.04437],"평일 10:00~20:00, 주말 09:00~20:00","연중무휴",""],
["라운지비","cafe","부산항 조망 카페",5.0,1044,null,"해양로111번길 33",[35.09575,129.06755],"10:00~22:00","연중무휴",""],
["작은시장횟집","sea","흰여울 근처 로컬 횟집",4.6,370,null,"작은시장1길 16",[35.08415,129.04162],"11:00~21:00","",""],
["도요","cafe","아늑한 디저트 카페",null,null,null,"청학동로 16 1층",[35.08899,129.06198],"11:00~21:00","",""],
["영도횟집","sea","남항동 해산물 전문점",null,null,null,"남항로19번길 33",[35.09091,129.03949],"11:30~22:00 (토 23:00까지)","월요일","화~금 14:00~16:00"],
["화복반점","cn","청학동 중식당, 짬뽕·짜장면",null,null,null,"일산봉로39번길 14",[35.08600,129.06473],"11:30~21:30","수요일","평일 15:00~16:30"],
// 아래 3곳: 한국관광공사 TourAPI(foods.json)에만 있던 가게. 평점·리뷰 수·영업시간은 네이버 지도 화면(2026-12-03 캡처) 기준
// 태종대암소한마당은 네이버에 별점이 없어(리뷰 1,589) 평점 칸을 비워 둠. 백설대학의 '착한가격업소'는 배지 종류에 없어 넣지 않음
["백설대학","snack","동삼동 분식집, 쫄우동·유부김밥·떡볶이 (주말 웨이팅, 재료 소진 시 일찍 마감)",4.06,1457,null,"동삼로28번길 6",[35.07641,129.07220],"11:30~21:00","일요일·월요일","14:20~16:00"],
["태종대암소한마당","kr","태종대공원 앞 한우 소고기구이·육회비빔밥",null,null,null,"태종로833번길 11 1층",[35.06236,129.08209],"08:30~21:00 (라스트오더 20:40)","월요일",""],
["또시아","cn","대만식 중식, 홍소우육면·가지튀김·마파두부",4.89,8498,["safe"],"절영로 6 1층",[35.09367,129.04033],"11:30~21:30 (점심 라스트오더 14:30)","화요일","15:00~17:00"],
// 청룡민물장어: 2026-12-05 TourAPI(foods.json)에 새로 올라온 가게. 주소·좌표는 TourAPI 그대로.
// 평점·리뷰 수·영업시간·층은 네이버 지도 화면(2026-12-06 사용자 전달) 기준. 같은 건물 다른 층에 삼거리횟집이 있음.
// 네이버에 요일별 영업시간이 매일 11:30~22:00으로만 나오고 휴무 표시가 없어 휴무 칸은 비워 둠
["청룡민물장어","sea","장어·먹장어 요리, 다이소 영도동삼점 맞은편 골목 건물 3층",4.91,604,null,"동삼로28번길 15 3층",[35.07690,129.07201],"11:30~22:00","",""]
].map(([n,c,d,r,rv,b,a,ll,h,off,bk],i)=>({i,n,c,d,r,rv,b:b||[],a:a||"",ll:ll||null,h:h||"",off:off||"",bk:bk||""}));
// 맛집 탭에 보일 분류: 돼지국밥(pork)은 따로 칸을 두지 않고 한식으로 (2026-12-03 사용자 요청)
// 재기·금영돼지국밥 데이터도 한식(kr)으로 바꿈. 혹시 남은 "pork"(예전 foods.json 등)도 한식 칸에 보이게 FCAT_MERGE는 둠
const FCAT_MERGE={pork:"kr"};
const fcatTab=c=>FCAT_MERGE[c]||c;
const FCAT_ORDER=["cafe","sea","kr","west","jp","cn","bakery","mil","snack","chick","bar"];
const FT={
ko:{h:n=>`영도 맛집 ${n}곳`,sub:"부산어디? 인기순 · ★ 네이버 평점",srcAdd:(n,d)=>` 여기에 한국관광공사 TourAPI(공공데이터포털, ${d} 업데이트)에만 있는 ${n}곳을 더했어요. 이 가게들은 평점·영업시간 정보가 없어요.`,all:"전체",near:"동선 근처",more:n=>`${n}곳 더 보기`,less:"접기",rev:"리뷰",add:"＋ 경로에 추가",inRoute:"✓ 경로에 있어요",addAria:n=>`${n} 경로에 추가`,ovP:(n,e,b)=>`${n}을(를) 넣으면 ${e}에 터미널에 돌아와요. 귀선 시간 ${b}보다 늦어요. 다시 뺄까요?`,undo:"네, 다시 뺄게요",
 src:"출처: 부산어디?(busan-where.com) 영도 맛집 목록(2026-11-23) 중 주소가 확인된 36곳과 한국관광공사 TourAPI의 4곳. 주소·영업시간·휴무는 2026-11-24·12-03·12-06에 검색한 정보라 바뀌었을 수 있어요. 가기 전에 네이버 지도에서 한 번 더 확인하세요. 번호는 가까운 동선 장소예요.",
 hr:{open:"영업",off:"휴무",bk:"브레이크",none:"영업시간 정보 없음",today:"이날 휴무"},
 cat:{cafe:"카페·디저트",sea:"해산물·회",kr:"한식",west:"양식",jp:"일식·초밥",cn:"중식",bakery:"베이커리",mil:"밀면",snack:"분식",chick:"치킨·피자",bar:"주점"},
 badge:{safe:"안심식당",model:"모범음식점",bib:"빕 구르망"}},
en:{h:n=>`${n} places to eat in Yeongdo`,sub:"Popularity order from Busan-where · ★ NAVER rating",srcAdd:(n,d)=>` Plus ${n} more places found only in Korea Tourism Organization TourAPI data (updated ${d}), which has no ratings or opening hours.`,all:"All",near:"Near your route",more:n=>`Show ${n} more`,less:"Show less",rev:"reviews",add:"＋ Add to route",inRoute:"✓ On your route",addAria:n=>`Add ${n} to route`,ovP:(n,e,b)=>`With ${n} added you get back to the terminal at ${e}, after the all-aboard time of ${b}. Take it out again?`,undo:"Yes, take it out",
 src:"Source: Busan-where (busan-where.com) Yeongdo restaurant list (23 Nov 2026), keeping the 36 places whose address we could confirm, plus 4 from Korea Tourism Organization TourAPI. Addresses, hours and closing days were looked up on 24 Nov, 3 Dec and 6 Dec 2026 and may change, so check NAVER Map before you go. The small Korean name next to each place is its sign name, handy for showing to staff or a taxi driver.",
 hr:{open:"Hours",off:"Closed",bk:"Break",none:"No opening-hours info",today:"Closed that day"},
 cat:{cafe:"Café & dessert",sea:"Seafood & sashimi",kr:"Korean",west:"Western",jp:"Japanese",cn:"Chinese",bakery:"Bakery",mil:"Milmyeon noodles",snack:"Street food",chick:"Chicken & pizza",bar:"Bar"},
 badge:{safe:"Safe restaurant",model:"Model restaurant",bib:"Bib Gourmand"}},
ja:{h:n=>`影島グルメ${n}店`,sub:"釜山オディ？人気順・★NAVER評価",srcAdd:(n,d)=>`さらに韓国観光公社 TourAPI（${d}更新）にのみ載っている${n}店を追加しました。これらの店には評価・営業時間の情報がありません。`,all:"すべて",near:"ルート近く",more:n=>`あと${n}店を見る`,less:"閉じる",rev:"件",add:"＋ ルートに追加",inRoute:"✓ ルートに入っています",addAria:n=>`${n}をルートに追加`,ovP:(n,e,b)=>`${n}を入れるとターミナルに${e}に戻ります。帰船時刻${b}より遅れます。外しますか？`,undo:"はい、外します",
 src:"出典：釜山オディ？(busan-where.com) 影島グルメ一覧(2026年11月23日)のうち住所を確認できた36店と、韓国観光公社 TourAPIの4店。住所・営業時間・定休日は2026年11月24日・12月3日・12月6日に調べた情報で、変わることがあります。行く前にNAVER地図で確認してください。店名の横の小さな韓国語は看板の表記です。店員さんやタクシーに見せるときに使えます。",
 hr:{open:"営業",off:"定休日",bk:"休憩",none:"営業時間の情報なし",today:"この日は定休日"},
 cat:{cafe:"カフェ・デザート",sea:"海鮮・刺身",kr:"韓国料理",west:"洋食",jp:"和食・寿司",cn:"中華",bakery:"ベーカリー",mil:"ミルミョン",snack:"粉食",chick:"チキン・ピザ",bar:"居酒屋"},
 badge:{safe:"安心食堂",model:"模範飲食店",bib:"ビブグルマン"}},
zh:{h:n=>`影岛美食${n}家`,sub:"釜山哪里？人气排序 · ★ NAVER评分",srcAdd:(n,d)=>`另外加入了仅在韩国观光公社 TourAPI（${d}更新）中的${n}家，这些店没有评分和营业时间信息。`,all:"全部",near:"路线附近",more:n=>`再看${n}家`,less:"收起",rev:"条评价",add:"＋ 加入路线",inRoute:"✓ 已在路线中",addAria:n=>`将${n}加入路线`,ovP:(n,e,b)=>`加入${n}后将在${e}回到码头，晚于返船时间${b}。要移除吗？`,undo:"是的，移除",
 src:"来源：釜山哪里？(busan-where.com) 影岛美食列表（2026年11月23日）中能确认地址的36家，以及韩国观光公社 TourAPI的4家。地址、营业时间和休息日为2026年11月24日、12月3日、12月6日查询的信息，可能有变，出发前请在NAVER地图再确认。店名旁边的小字韩语是招牌名称，可出示给店员或出租车司机。",
 hr:{open:"营业",off:"休息",bk:"休息时段",none:"无营业时间信息",today:"当天休息"},
 cat:{cafe:"咖啡·甜点",sea:"海鲜·生鱼片",kr:"韩餐",west:"西餐",jp:"日料·寿司",cn:"中餐",bakery:"面包店",mil:"小麦冷面",snack:"小吃",chick:"炸鸡·披萨",bar:"酒馆"},
 badge:{safe:"安心餐厅",model:"模范餐厅",bib:"必比登推介"}}};
function foodNear(f,r){
  const ll=f.ll;if(!ll)return null;
  let best=null;r.sim.stops.forEach((st,i)=>{const d=distM(ll,COORD[st.p.id]);if(!best||d<best.d)best={d,i,p:st.p}});
  return best&&best.d<=800?{...best,walk:Math.max(2,Math.round(best.d*1.3/70))}:null;
}
function foodHTML(r){
  const L=state.lang,F=FT[L],zones=new Set(r.chosen.map(p=>p.zone).filter(z=>z==="E"||z==="W"));
  const cats=FCAT_ORDER.filter(c=>FOOD.some(f=>fcatTab(f.c)===c)).map(c=>[c,FOOD.filter(f=>fcatTab(f.c)===c).length]);
  const list=FOOD.filter(f=>state.foodCat==="all"||fcatTab(f.c)===state.foodCat).map(f=>({...f,nr:foodNear(f,r)}))
    .sort((a,b)=>(!!b.nr-!!a.nr)||((a.nr?.i??0)-(b.nr?.i??0))||((a.nr?.d??0)-(b.nr?.d??0))||(a.i-b.i));
  const LIMIT=8,shown=state.foodMore?list:list.slice(0,LIMIT);
  const nv=L==="ko"?"네이버 지도":"NAVER Map";
  // 이름·소개·영업시간은 화면 언어로 (js/11d-food-names.js). 외국어 화면에서는 한국어 이름을 작게 같이 보여 줌
  // 사진(js/11f-food-photo.js): 파일이 있으면 오른쪽 위에 작게, 없으면 사진 칸째 지움
  const item=f=>{const q=encodeURIComponent("부산 영도 "+f.n),fn=foodNameL(f,L),fd=foodDescL(f,L),fh=foodHoursText(f,L),ph=typeof foodPhotoSrc==="function"?foodPhotoSrc(f):null;return `<li class="fd">
    ${ph?`<span class="fph"><img src="${ph}" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>`:""}
    <span class="nm"><strong>${esc(fn)}</strong>${fn!==f.n?` <small class="fko" lang="ko">${esc(f.n)}</small>`:""}${f.nr?`<span class="nearb"><span class="num">${f.nr.i+1}</span>${esc(ADT[L].nearOf(f.nr.p.name[L].split(" (")[0].split("（")[0]))} · ${ADT[L].walkN(f.nr.walk)}</span>`:""}</span>
    <span class="meta"><span>${F.cat[fcatTab(f.c)]}</span>${f.r?`<span><span class="st">★ ${f.r.toFixed(1)}</span> (${F.rev} ${f.rv.toLocaleString()})</span>`:""}${f.b.map(b=>`<span class="fbadge">${F.badge[b]}</span>`).join("")}</span>
    ${fd?`<span class="ds">${esc(fd)}</span>`:""}
    ${f.a?`<span class="fad">${esc(f.a)}</span>`:""}
    ${`<span class="fhr">${fh?esc(fh):F.hr.none}</span>`}
    <span class="maps">${f.ll?(foodInRoute(f,r)?`<button type="button" class="fadd" disabled>${F.inRoute}</button>`:foodOffOn(f.off)?`<button type="button" class="fadd" disabled>${F.hr.today}</button>`:`<button type="button" class="fadd" data-fadd="${foodPid(f)}" aria-label="${esc(F.addAria(fn))}">${F.add}</button>`):""}<a href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${nv}</a></span></li>`};
  return `<h2 style="font-size:19px">${F.h(FOOD.length)}</h2><p class="muted">${F.sub}</p>
    <div class="fcats" role="group" aria-label="${esc(F.h(FOOD.length))}">${[["all",FOOD.length]].concat(cats).map(([c,n])=>`<button type="button" id="fcat-${c}" data-fc="${c}" aria-pressed="${state.foodCat===c}">${c==="all"?F.all:F.cat[c]} ${n}</button>`).join("")}</div>
    ${foodAdsHTML(r)}
    <ol class="flist">${shown.map(item).join("")}</ol>
    ${list.length>LIMIT?`<button type="button" class="fmore" id="foodMore">${state.foodMore?F.less:F.more(list.length-LIMIT)}</button>`:""}
    <p class="demo" style="text-align:left">${F.src}${foodAdded?F.srcAdd(foodAdded,foodUpdated):""}</p>`;
}
/* ---------- 맛집 탭 맨 위: 광고(제휴) 가게 (js/10-map.js ADS, 시연용 가상 가게) ----------
   - 지도의 노란 별과 같은 가게. 고른 분류(fc)에 맞는 것만, 코스에서 가까운 순
   - 처음부터 모두 펼쳐 보여 줌 (2026-12-04 사용자 요청: 가까운 3곳만 보이게 접었던 것을 다시 펼침.
     다시 접으려면 AD_FOOD_LIMIT를 3 등으로 → "n곳 더 보기" 버튼이 생김)
   - 가상 가게라 네이버 지도 링크·코스 넣기 대신 "지도에서 보기"(지도 탭으로 가서 그 별을 보여 줌) */
const AD_FOOD_LIMIT=Infinity;
function foodAdsHTML(r){
  if(!state.adsOn)return "";
  const L=state.lang,A=ADT[L],F=FT[L],stops=r.sim.stops.map((st,i)=>({p:st.p,i,ll:COORD[st.p.id]})).filter(s=>s.ll);
  const list=ADS.filter(a=>state.foodCat==="all"||a.fc===state.foodCat).map(a=>{
    let nr=null;stops.forEach(s=>{const d=distM(a.ll,s.ll);if(!nr||d<nr.d)nr={d,...s}});return {a,nr}
  }).sort((x,y)=>(x.nr?.d??1e9)-(y.nr?.d??1e9));
  if(!list.length)return "";
  const card=({a,nr})=>{const walk=nr?Math.max(1,Math.round(nr.d*1.3/70)):0,near=nr&&nr.d<=800;return `<li class="fd fdad">
    <span class="nm"><span class="adst" aria-hidden="true">★</span><strong>${esc(adName(a,L))}</strong>${L!=="ko"?` <small class="fko" lang="ko">${esc(a.name.ko)}</small>`:""}<span class="adlbl">${A.ad}</span>${near?`<span class="nearb"><span class="num">${nr.i+1}</span>${esc(A.nearOf(nr.p.name[L].split(" (")[0].split("（")[0]))} · ${A.walkN(walk)}</span>`:""}</span>
    <span class="meta"><span>${F.cat[a.fc]||A.cat[a.cat]}</span><span>${esc(L==="ko"?a.menu.ko:a.menu.en)} ₩${a.price}</span></span>
    <span class="adpromo">${A.promo[a.promo]}</span>
    <span class="maps"><button type="button" class="fadd" data-adgo="${a.id}">${A.onMap}</button></span></li>`};
  return `<section class="fads" aria-label="${esc(A.listH)}"><h3><span class="adst" aria-hidden="true">★</span>${A.listH}</h3>
    <ol class="flist">${(state.adMore?list:list.slice(0,AD_FOOD_LIMIT)).map(card).join("")}</ol>
    ${list.length>AD_FOOD_LIMIT?`<button type="button" class="fmore admore" id="adMore" aria-expanded="${!!state.adMore}">${state.adMore?F.less:F.more(list.length-AD_FOOD_LIMIT)}</button>`:""}<p class="demo" style="text-align:left;margin:4px 0 0">${A.sample}</p></section>`;
}
// "지도에서 보기": 지도 탭으로 가서 그 가게 별을 골라(이름 표시) 가운데로
function wireFoodAds(r){
  const m=document.getElementById("adMore"),sec=document.getElementById("foodSec");
  if(m&&sec)m.onclick=()=>{state.adMore=!state.adMore;sec.style.minHeight="";sec.innerHTML=foodHTML(r);wireFood(r);
    const nb=document.getElementById("adMore");nb?.focus({preventScroll:true});if(!state.adMore)sec.querySelector(".fads")?.scrollIntoView({block:"nearest"})};
  document.querySelectorAll("#foodSec [data-adgo]").forEach(b=>b.onclick=()=>{
    const a=ADS.find(v=>v.id===b.dataset.adgo);if(!a)return;
    state.adSel=a.id;showTab("map");refreshMap(r);
    document.querySelector(".mapbox")?.scrollIntoView({block:"center",behavior:"smooth"});
    // 지도를 다시 맞추는 동작(js/10-map.js naverMap의 fit, 300ms)이 끝난 뒤 별로 옮김
    setTimeout(()=>{if(typeof nmapObj!=="undefined"&&nmapObj&&state.adSel===a.id)nmapObj.panTo(new naver.maps.LatLng(...a.ll))},600);
  });
}
/* ---------- 매일 바뀌는 맛집 목록 불러오기 ----------
   foods.json: GitHub Actions가 매일 새벽 한국관광공사 TourAPI에서 영도 음식점을 받아 만들어 두는 파일
   (scripts/fetch-foods.mjs). 형태: {updated, items:[{id,name,cat,addr,lat,lng,tel}]}
   위의 기본 목록(FOOD, 부산어디? 36곳 + 관광공사 4곳)은 평점·영업시간·휴무·분류가 있어서 그대로 둡니다.
   foods.json에서는 기본 목록에 없는 가게만 뒤에 덧붙입니다 (2026-12-03: 23곳 모두 기본 목록에 있어 0곳).
   새 가게가 붙으면 평점·영업시간 없이 나오니, 확인해서 위 목록에 옮겨 적으면 좋음.
   예전에는 목록을 통째로 바꿔서 카페 14→3곳, 평점·영업시간이 모두 사라졌음.
   같은 가게인지: 이름에서 띄어쓰기·괄호·끝의 "점"/"본점"을 빼고 비교, 한쪽 이름이 다른 쪽을 포함해도 같은 가게로 봄 */
const FOOD_API="foods.json";
let foodUpdated="",foodAdded=0,lastR=null;
const foodKey=n=>String(n||"").replace(/(.*?)|s/g,"").replace(/(본점|점)$/,"");
async function loadFoods(){
  try{
    const ctl=new AbortController();setTimeout(()=>ctl.abort(),5000);
    const res=await fetch(FOOD_API+"?v="+Date.now(),{signal:ctl.signal});if(!res.ok)return;
    const j=await res.json();const rows=Array.isArray(j)?j:(j&&j.items);if(!Array.isArray(rows))return;
    const keys=FOOD.map(f=>foodKey(f.n)).filter(Boolean);
    const known=k=>keys.some(x=>x===k||(Math.min(x.length,k.length)>=3&&(x.includes(k)||k.includes(x))));
    const extra=[];
    rows.forEach(x=>{const n=String(x.name||"").trim(),k=foodKey(n);if(!k||known(k))return;keys.push(k);
      const la=+x.lat,ln=+x.lng;
      extra.push({i:FOOD.length+extra.length,n,c:FCAT_ORDER.includes(x.cat)?x.cat:"kr",d:"",a:String(x.addr||""),h:"",off:"",bk:"",r:null,rv:null,b:[],
        ll:(la>35&&la<35.2&&ln>128.9&&ln<129.2)?[la,ln]:null})});
    FOOD=FOOD.concat(extra);foodAdded=extra.length;foodUpdated=String(j.updated||"").slice(0,10);
    if(extra.length&&state.screen==="result"&&lastR){const sec=document.getElementById("foodSec");if(sec){sec.innerHTML=foodHTML(lastR);wireFood(lastR)}}
  }catch(e){}
}
function wireFood(r){
  const sec=document.getElementById("foodSec");if(!sec)return;
  wireFoodAds(r);
  // 분류(돼지국밥·양식·일식 …)를 눌러도 화면이 움직이지 않게 다시 그림 (js/16-custom.js의 myRedrawStill과 같은 방식)
  // - 분류 줄(옆으로 미는 줄)의 가로 위치를 그대로 둠
  // - 목록이 짧아져도(예: 일식 1곳) 페이지가 줄어 위로 끌려가지 않게 높이를 유지하고 세로 위치도 되돌림
  sec.querySelectorAll("[data-fc]").forEach(b=>b.onclick=()=>{
    const y=window.scrollY,x=sec.querySelector(".fcats")?.scrollLeft||0;
    sec.style.minHeight=sec.offsetHeight+"px";
    state.foodCat=b.dataset.fc;state.foodMore=false;state.adMore=false;sec.innerHTML=foodHTML(r);wireFood(r);
    const row=sec.querySelector(".fcats");if(row)row.scrollLeft=x;
    window.scrollTo(0,y);
    document.getElementById("fcat-"+state.foodCat)?.focus({preventScroll:true});
  });
  const m=document.getElementById("foodMore");
  if(m)m.onclick=()=>{state.foodMore=!state.foodMore;sec.style.minHeight="";sec.innerHTML=foodHTML(r);wireFood(r);if(!state.foodMore)sec.scrollIntoView({block:"start"})};
  sec.querySelectorAll("[data-fadd]").forEach(b=>b.onclick=()=>{const f=FOOD.find(x=>x.ll&&foodPid(x)===b.dataset.fadd);if(f)addFoodToRoute(f,r)});
}
/* ---------- 맛집을 경로에 넣기 ----------
   맛집 목록의 "＋ 경로에 추가"를 누르면 그 가게를 '내가 추가한 곳'(state.customPlaces)으로 만들어 경로에 넣습니다.
   - 머무는 시간: 카페·베이커리 40분, 나머지 식당 60분 (식사로 침). 영업시간(f.h "10:00~22:00")이 있으면 열 때까지 기다리게 계산
   - 넣는 자리: 쇼핑보다 앞에서, 터미널에 가장 빨리 돌아오는 자리 (insertBest, js/09-engine.js)
   - 넣고 나서 귀선 시간을 넘기면 다시 뺄지 물어봄 */
// 이미 경로에 있는지: 이 가게를 넣었거나, 같은 가게인 추천 장소(30m 안의 식당·카페, 예: 피아크·모모스·해녀촌)가 코스에 있으면
function foodInRoute(f,r){const id=foodPid(f);return r.chosen.some(p=>p.id===id||(!p.custom&&(p.tags.includes("food")||p.tags.includes("cafe"))&&COORD[p.id]&&distM(f.ll,COORD[p.id])<30))}
function foodPid(f){let h=0;for(const ch of f.n+"|"+(f.a||""))h=(h*31+ch.charCodeAt(0))|0;return "f"+(h>>>0).toString(36)}
/* 영업시간 글 → {open, close}(자정부터 분) 또는 {}(모름)
   2026-12-06 사용자 요청: "돈까스" → 사카나(일식, "17:00~다음 날 01:00")를 11:14에 가라고 나왔음.
   예전엔 "HH:MM~HH:MM"만 읽어서 "~다음 날 01:00"을 못 읽고 언제나 여는 곳으로 쳤음
   - "다음 날"·"익일"을 사이에 둬도 읽고, 자정을 넘기면 닫는 시각에 24시간을 더함 (17:00~다음 날 01:00 → 1020~1500)
   - 요일마다 다르면("평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00") 고른 크루즈 날짜의 요일 것을 씀
     (평일·주말·매일, "월~수"처럼 범위, "토"·"일요일"처럼 한 요일. 맞는 요일이 없으면 첫 시간)
   - 괄호 안 글(라스트오더 등)은 읽지 않음 */
function foodHours(h,date){
  const TM=/(\d{1,2}):(\d{2})\s*~\s*(?:다음\s*날|익일)?\s*(\d{1,2}):(\d{2})/;
  const D={"일":0,"월":1,"화":2,"수":3,"목":4,"금":5,"토":6};
  const segs=(h||"").split("(")[0].split(",").map(s=>s.trim()).filter(s=>TM.test(s));
  if(!segs.length)return {};
  const dow=(date||(typeof foodCruiseDate==="function"?foodCruiseDate():new Date())).getDay();
  const daysOf=s=>{
    const pre=s.slice(0,s.search(/\d/));
    if(pre.includes("평일"))return [1,2,3,4,5];
    if(pre.includes("주말"))return [0,6];
    const r=/([일월화수목금토])\s*~\s*([일월화수목금토])/.exec(pre);
    if(r){const out=[];for(let d=D[r[1]];;d=(d+1)%7){out.push(d);if(d===D[r[2]])break}return out}
    const one=pre.match(/[일월화수목금토]/g);
    return one?one.map(w=>D[w]):null; // null = 요일 말 없음 → 매일
  };
  const seg=segs.find(s=>{const d=daysOf(s);return d&&d.includes(dow)})||segs.find(s=>!daysOf(s))||segs[0];
  const m=TM.exec(seg),open=+m[1]*60+ +m[2];let close=+m[3]*60+ +m[4];
  if(close<=open)close+=1440;
  return {open,close};
}
function foodPlace(f){
  const id=foodPid(f);let p=state.customPlaces.find(q=>q.id===id);
  if(!p){
    const LS=Object.keys(FT),cafe=f.c==="cafe"||f.c==="bakery";
    p={id,zone:"C",seq:0,dwell:cafe?40:60,tags:[],stairs:false,meal:!cafe,custom:true,food:true,ll:f.ll.slice(),
      name:Object.fromEntries(LS.map(k=>[k,foodNameL(f,k)])),d:Object.fromEntries(LS.map(k=>[k,FT[k].cat[f.c]||""])),...foodHours(f.h)};
    state.customPlaces.push(p);saveCustom();
  }else{
    // 예전에 저장해 둔 곳도 영업시간은 새로 읽음 (크루즈 날짜가 바뀌었거나, 예전 계산으로 시간이 빠져 있던 곳)
    Object.assign(p,foodHours(f.h));
  }
  COORD[id]=p.ll;return p;
}
function addFoodToRoute(f,r){
  if(foodInRoute(f,r)||foodOffOn(f.off))return; // 크루즈 날짜에 쉬는 가게는 넣지 않음 (js/11b-food-off.js)
  const p=foodPlace(f),ids=r.chosen.map(q=>q.id);
  const shopAt=r.chosen.findIndex(q=>q.shop),wasOver=!!r.over;
  state.route=insertBest(ids,p.id,r.start,shopAt<0?ids.length:shopAt);
  state.addAt=null;state.resTab="tl";
  const s=document.getElementById("screen"),a=document.getElementById("actions");
  renderResult(s,a);
  const show=()=>{const li=document.querySelector(`#tab-tl li.stop[data-id="${p.id}"]`);if(li){li.scrollIntoView({block:"center"});li.setAttribute("tabindex","-1");li.focus({preventScroll:true})}};
  show();
  const r2=lastR;if(!r2.over||wasOver)return;
  const F=FT[state.lang]||FT.en,E=EDT[state.lang]||EDT.en;
  askModal({title:E.ovT,body:F.ovP(foodNameL(f,state.lang),hmD(r2.sim.end),hmD(r2.allAboard)),no:E.ovKeep,yes:F.undo},yes=>{
    if(yes){state.route=state.route.filter(id=>id!==p.id);state.resTab="food";renderResult(s,a);document.querySelector(`[data-fadd="${p.id}"]`)?.focus()}
    else show();
  });
}
