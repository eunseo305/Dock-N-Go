/* 🐦 영도 스탬프 투어 + 갈매기 엽서 (2026-12-10 사용자 요청)
   담당: ② 화면 · ③ AI·동선
   - 결과 화면 아래 버튼 줄 '후기' 자리에 '🛂 스탬프' 버튼 → 여권이 열림. "스탬프 모으기 시작"을 누르면 GPS를 켜고,
     영도 장소(코스 장소 + PLACES) STAMP_M(50m, 넓은 곳은 STAMP_WIDE 150m) 안에 들어가면 자동으로 스탬프가 찍힘. STAMP_N(3)곳이면 완료
   - 완료하면 "엽서 만들기": 배경 사진과 옷차림 사진을 따로 고름 (2026-12-15 사용자 요청, 둘 다 안 골라도 됨)
     옷차림 사진은 Worker /style 이 AI로 상의·하의·모자·안경·머리색만 읽고
     팀 캐릭터 갈매기 '도고'에 입힘 → 고른 배경 사진(없으면 마지막 스탬프 장소 사진)으로 엽서(휴대폰은 그 화면 비율 세로, PC는 1200×800 PNG)를 만들어 저장·공유
   - 사진은 이 기기에서 작게 줄여 AI가 읽는 데만 쓰고 저장하지 않음 (Worker도 저장 안 함). 엽서에는 손님 얼굴 대신 갈매기가 들어감
   - AI가 실패하거나 사진 없이 하면 기본 도고 → 아래 버튼으로 옷 색·모자·안경을 직접 바꿀 수 있음
   - 위치 시험: js/13c-myloc.js 의 MYLOC_TEST (myGeo)를 같이 씀
   - 도고 그림: 팀 캐릭터 디자인(밤 포스터 색 네이비 #0E1A2B · 골드 #C9A96A · 아이보리 #F4EFE6)과 같은 모양 */
const STAMP_N=3,STAMP_M=50,STAMP_SLACK=20; // 장소에서 약 50m. 휴대폰 위치가 부정확하면 STAMP_SLACK까지만 더 봐줌 (2026-12-14 사용자 요청: 150m → 50m)
// 마을·산책로·공원·다리처럼 넓은 곳은 좌표 한 점에서 50m로는 못 찍을 수 있어서 150m (2026-12-14 사용자 요청)
const STAMP_WIDE={huinnyeoul:150,taejongdae:150,trail:150,kkangkkangi:150,bridge:150};
const STAMP_T={
ko:{h:"영도 스탬프 투어",p:n=>`장소에 도착하면 회색 스탬프에 색이 입혀지며 찍혀요. ${n}곳을 모으면 나만의 갈매기 엽서를 드려요.`,start:"📍 스탬프 모으기 시작",on:m=>`위치를 확인하고 있어요 · 장소 ${m}m 안에 들어가면 찍혀요`,check:"지금 확인",got:n=>`📍 ${n} 스탬프를 찍었어요!`,none:"근처에 스탬프 장소가 없어요",fail:"위치를 확인할 수 없어요. 위치 권한을 켜 주세요",done:"🎉 스탬프를 다 모았어요!",make:"🐦 갈매기 엽서 만들기",empty:"아직",
  pcH:"갈매기 엽서 만들기",priv:"사진은 이 휴대폰 안에서 엽서를 만들고, AI에는 작게 줄인 사진을 스타일을 읽는 데만 보내요. 어디에도 저장하지 않아요.",busy:"AI가 스타일을 읽고 있어요…",aiFail:"AI가 사진을 읽지 못해서 기본 도고로 만들었어요. 아래에서 바꿀 수 있어요.",aiOk:"사진에서 읽은 스타일을 입혔어요. 아래에서 바꿀 수 있어요.",
  top:"상의",bot:"하의",bots:{none:"없음",pants:"긴바지",shorts:"반바지",skirt:"치마"},stripe:"줄무늬",hat:"모자",gl:"안경",hats:{captain:"선장 모자",cap:"야구 모자",beanie:"비니",bucket:"벙거지",none:"없음"},gls:{none:"없음",round:"동그란 안경",sun:"선글라스"},plain:"없음",save:"엽서 저장",share:"공유",close:"닫기",again:"사진 다시 고르기",alt:n=>`${n} 배경에 갈매기 도고가 있는 엽서`,stamps:"스탬프"},
en:{h:"Yeongdo Stamp Tour",p:n=>`When you arrive at a spot, its grey stamp fills with colour. Collect ${n} for your own seagull postcard.`,start:"📍 Start collecting stamps",on:m=>`Checking your location · stamps are added within ${m} m of a spot`,check:"Check now",got:n=>`📍 Stamp collected at ${n}!`,none:"No stamp spot nearby",fail:"Couldn't get your location. Please allow location access",done:"🎉 You collected every stamp!",make:"🐦 Make my seagull postcard",empty:"Not yet",
  pcH:"Make a seagull postcard",priv:"Your photo stays on this phone to make the postcard; only a small copy is sent to AI to read your style. Nothing is saved.",busy:"AI is reading your style…",aiFail:"AI couldn't read the photo, so here's the default Dogo. You can change it below.",aiOk:"Dogo is wearing your style. You can change it below.",
  top:"Top",bot:"Bottoms",bots:{none:"None",pants:"Trousers",shorts:"Shorts",skirt:"Skirt"},stripe:"Stripes",hat:"Hat",gl:"Glasses",hats:{captain:"Captain hat",cap:"Cap",beanie:"Beanie",bucket:"Bucket hat",none:"None"},gls:{none:"None",round:"Round glasses",sun:"Sunglasses"},plain:"None",save:"Save postcard",share:"Share",close:"Close",again:"Choose another photo",alt:n=>`Postcard of Dogo the seagull at ${n}`,stamps:"Stamps"},
ja:{h:"影島スタンプツアー",p:n=>`スポットに着くと灰色のスタンプに色がついて押されます。${n}か所集めるとカモメのポストカードがもらえます。`,start:"📍 スタンプ集めを始める",on:m=>`現在地を確認中・スポットから${m}m以内でスタンプ`,check:"今すぐ確認",got:n=>`📍 ${n}のスタンプを押しました！`,none:"近くにスタンプスポットがありません",fail:"現在地を取得できません。位置情報をオンにしてください",done:"🎉 スタンプを全部集めました！",make:"🐦 カモメのポストカードを作る",empty:"まだ",
  pcH:"カモメのポストカードを作る",priv:"写真はこのスマホの中でポストカードを作るのに使い、AIには小さくした写真をスタイルを読むためだけに送ります。どこにも保存しません。",busy:"AIがスタイルを読み取っています…",aiFail:"AIが写真を読み取れなかったので、基本のドゴで作りました。下で変更できます。",aiOk:"写真から読み取ったスタイルを着せました。下で変更できます。",
  top:"トップス",bot:"ボトムス",bots:{none:"なし",pants:"長ズボン",shorts:"ショートパンツ",skirt:"スカート"},stripe:"ボーダー",hat:"帽子",gl:"メガネ",hats:{captain:"船長帽",cap:"キャップ",beanie:"ニット帽",bucket:"バケットハット",none:"なし"},gls:{none:"なし",round:"丸メガネ",sun:"サングラス"},plain:"なし",save:"ポストカードを保存",share:"共有",close:"閉じる",again:"写真を選び直す",alt:n=>`${n}を背景にしたカモメのドゴのポストカード`,stamps:"スタンプ"},
zh:{h:"影岛集章之旅",p:n=>`到达地点后，灰色印章会染上颜色盖好。集满${n}个即可获得专属海鸥明信片。`,start:"📍 开始集章",on:m=>`正在确认位置 · 进入地点${m}米内自动盖章`,check:"立即确认",got:n=>`📍 已在${n}盖章！`,none:"附近没有集章地点",fail:"无法获取位置，请开启定位权限",done:"🎉 已集齐所有印章！",make:"🐦 制作海鸥明信片",empty:"未到",
  pcH:"制作海鸥明信片",priv:"照片只在这部手机上用来制作明信片，只把缩小的照片发给AI读取风格，不会保存在任何地方。",busy:"AI正在读取风格…",aiFail:"AI未能读取照片，先用默认的多高制作。可在下方修改。",aiOk:"已为多高穿上照片中的风格。可在下方修改。",
  top:"上衣",bot:"下装",bots:{none:"无",pants:"长裤",shorts:"短裤",skirt:"裙子"},stripe:"条纹",hat:"帽子",gl:"眼镜",hats:{captain:"船长帽",cap:"棒球帽",beanie:"毛线帽",bucket:"渔夫帽",none:"无"},gls:{none:"无",round:"圆框眼镜",sun:"墨镜"},plain:"无",save:"保存明信片",share:"分享",close:"关闭",again:"重新选择照片",alt:n=>`以${n}为背景的海鸥多高明信片`,stamps:"印章"}};
const stT=()=>STAMP_T[state.lang]||STAMP_T.en;
/* 짧은 글 (2026-12-10 디자인 정리: 글이 많아 읽기 힘들다는 의견 → 한 화면에 한 줄씩만) */
const STAMP_S={
ko:{zoom:"엽서 크게 보기",lead:"장소에 가면 도장이 찍혀요",done:"도장을 다 모았어요!",pc:"배경과 옷차림 사진을 따로 고를 수 있어요",bg:"배경 사진",bgP:"안 고르면 스탬프 찍은 곳 사진",fit:"옷차림 사진",fitP:"위아래 옷이 다 나오면 좋아요",shoot:"찍기",pick:"앨범",rm:"사진 빼기",make:"엽서 만들기",priv:"사진은 저장하지 않아요",deco:"꾸미기",ready:"엽서가 완성됐어요",fail:"사진을 못 읽어서 기본 도고예요"},
en:{zoom:"View postcard larger",lead:"Visit a spot to get its stamp",done:"All stamps collected!",pc:"Choose a background and an outfit photo",bg:"Background photo",bgP:"Or we use your last stamp spot",fit:"Outfit photo",fitP:"Best with top and bottoms in view",shoot:"Camera",pick:"Album",rm:"Remove photo",make:"Make my postcard",priv:"Your photo is not saved",deco:"Style",ready:"Your postcard is ready",fail:"Couldn't read the photo, so here's classic Dogo"},
ja:{zoom:"ポストカードを大きく見る",lead:"スポットに行くとスタンプが押されます",done:"スタンプを全部集めました！",pc:"背景と服装の写真を別々に選べます",bg:"背景の写真",bgP:"選ばなければスタンプの場所の写真",fit:"服装の写真",fitP:"上下の服が写っていると◎",shoot:"撮る",pick:"アルバム",rm:"写真を外す",make:"ポストカードを作る",priv:"写真は保存しません",deco:"着せ替え",ready:"ポストカードができました",fail:"写真を読めなかったので基本のドゴです"},
zh:{zoom:"放大查看明信片",lead:"到达地点就能盖章",done:"印章集齐了！",pc:"背景和穿搭照片可以分别选择",bg:"背景照片",bgP:"不选则使用盖章地点的照片",fit:"穿搭照片",fitP:"最好拍到上衣和下装",shoot:"拍照",pick:"相册",rm:"移除照片",make:"制作明信片",priv:"照片不会被保存",deco:"换装",ready:"明信片做好了",fail:"未能读取照片，先用默认多高"}};
const stS=()=>STAMP_S[state.lang]||STAMP_S.en;

/* ---------- 스탬프 저장: 크루즈 날짜마다 따로. 장소 이름·사진 주소도 같이 적어 둠 (코스가 바뀌어도 엽서를 만들 수 있게) ---------- */
const stDay=()=>state.cdate||ymdOf(new Date());
let stampData=null,stampWatch=null,stampMsg="";
/* 시연용: 주소 끝 ?stamp=full 이면 스탬프 3곳을 다 찍은 여권으로 보여 줌 (2026-12-15 사용자 요청 "스탬프 다 모인 경우로")
   - 이 기기에 저장하지 않음 (주소에서 빼면 원래 기록 그대로). 손님 화면은 그대로 */
const STAMP_DEMO=["huinnyeoul","taejongdae","bridge"];
/* STAMP_DEMO_DAY ~ STAMP_DEMO_END: 이 날들(보는 사람 기기 날짜)에는 주소 없이도 모든 손님에게 다 찍힌 여권
   (2026-12-15 처음, 2026-12-17·2026-12-18 사용자 요청 "오늘 하루 스탬프 다 찍은 걸로", 2026-12-21 "12/22일 자정까지" → 12-21부터 12-22 끝(12-23 0시 전)까지, 2026-12-25 "오늘은 다 찍은 걸로" → 12-25 하루)
   - 그동안 GPS 스탬프는 쓰지 않음. 날이 지나면 저절로 원래대로. 끄려면 STAMP_DEMO_DAY를 "" 로. 하루만이면 STAMP_DEMO_END를 "" 로. ?stamp=0 은 그날에도 끔 */
const STAMP_DEMO_DAY="2026-12-25",STAMP_DEMO_END="";
const stampDemoOn=(search,now)=>{const q=String(search||"");
  if(/[?&]stamp=0(&|$)/.test(q))return false;
  return /[?&]stamp=full(&|$)/.test(q)||(!!STAMP_DEMO_DAY&&!!now&&ymdOf(now)>=STAMP_DEMO_DAY&&ymdOf(now)<=(STAMP_DEMO_END||STAMP_DEMO_DAY))};
const stampIsDemo=()=>{try{return stampDemoOn(location.search,new Date())}catch(e){return false}};
let stampDemoT=0;
function stampDemoData(now){
  const t=+now||Date.now(),c=stampCourse();
  // 코스가 있으면 테마별 칸(stampPick)을 다 찍은 것으로. 여기서 stampNeed·stampSlots를 부르면 stampLoad를 다시 불러 끝없이 돎
  const pick=c.length?stampPick(c,[],null,null).map(o=>o.x):STAMP_DEMO.map(id=>PLACES.find(p=>p.id===id)).filter(Boolean);
  const s=pick.map((p,i,a)=>({id:p.id,name:p.name,src:photoSrc(p),k:stampTheme(p),at:t-(a.length-i)*3600e3}));
  return {d:stDay(),on:true,s,demo:true};
}
/* 스탬프 개수: 코스 장소 수에 맞춤 (2026-12-15 사용자 요청 "시간이 없어서 장소 추천이 1개나 2개만 나오면 스탬프도 1개나 2개로")
   - 코스에서 스탬프를 찍을 수 있는 장소(영도 안·좌표 있음, 맛집 포함) 수, 최대 STAMP_N(3). 코스가 없으면 STAMP_N */
function stampCourse(){
  const r=typeof lastR!=="undefined"?lastR:null,seen=new Set();
  return (r&&r.sim&&!r.none?r.sim.stops.map(s=>s.p):[]).filter(p=>p&&!p.out&&stampLL(p)&&!seen.has(p.id)&&seen.add(p.id));
}
/* 스탬프 테마: 음식 1·카페 1·장소 1. 같은 테마가 2칸 이상이면 안 됨 (2026-12-21 사용자 요청)
   - 처음 칸: 코스 앞에서부터 테마마다 첫 곳 (코스에 없는 테마는 칸이 없음 → 1~3칸)
   - 진행 중에 코스에 새 장소가 들어오면(지난번 코스 d.known에 없던 곳)
     · 그 테마 칸이 없으면(예: 2칸일 때 없던 테마) 칸을 하나 늘려 넣음. 이미 찍은 칸은 그대로
     · 그 테마 칸이 안 찍혔으면 새 장소로 바꿈. 찍혔으면 그대로 (같은 테마가 2개가 되므로 넣지 않음)
   - 안 찍은 칸의 장소가 코스에서 빠지면 같은 테마의 다른 코스 장소로 (없으면 그 칸이 빠짐)
   - 테마: 음식(맛집 포함)·카페는 js/12g-reroll.js rerollKind로, 나머지(풍경·문화·액티비티·뷰티)는 모두 '장소' */
const STAMP_THEMES=["food","cafe","place"];
function stampTheme(p){
  if(!p)return "place";
  const k=typeof rerollKind==="function"?rerollKind(p):null;
  return k==="food"||k==="cafe"?k:"place";
}
// 찍은 기록의 테마: 찍을 때 적어 둔 k. 예전 기록은 장소를 찾아서
function stampThemeOf(x){
  if(x.k)return x.k;
  const f=q=>q&&q.id===x.id,r=typeof lastR!=="undefined"?lastR:null;
  return stampTheme((r&&r.chosen||[]).find(f)||PLACES.find(f)||(state.customPlaces||[]).find(f));
}
// 칸 정하기 (상태를 바꾸지 않음). course=코스 장소, stamps=찍은 기록, prev=지난번 칸 id, known=지난번 코스 id(없으면 처음)
// 돌려줌: [{x:장소나 찍은 기록, at:찍은 시각(안 찍었으면 0), t:테마}] 코스 순서 (코스에 없는 찍은 곳은 앞)
function stampPick(course,stamps,prev,known){
  const fresh=known?course.filter(p=>!known.includes(p.id)):[],out=[];
  for(const t of STAMP_THEMES){
    const got=stamps.find(x=>stampThemeOf(x)===t);
    if(got){out.push({x:got,at:got.at,t});continue}
    const inT=course.filter(p=>stampTheme(p)===t);
    const p=inT.find(q=>fresh.includes(q))||inT.find(q=>prev&&prev.includes(q.id))||inT[0];
    if(p)out.push({x:p,at:0,t});
  }
  const ix=o=>course.findIndex(p=>p.id===o.x.id);
  return out.sort((a,b)=>ix(a)-ix(b));
}
// 지금 칸. 지난번 칸·코스를 기억해 두어야 "새로 들어온 곳"을 알 수 있음 (결과 화면을 그릴 때마다 불림)
function stampSlots(){
  const d=stampLoad(),course=stampCourse();
  if(d.demo)return stampPick(course,d.s,null,null);
  const out=stampPick(course,d.s,d.slots||null,d.known||null);
  if(course.length){
    const sl=out.map(o=>o.x.id),ids=course.map(p=>p.id);
    if(String(sl)!==String(d.slots||"")||String(ids)!==String(d.known||"")){d.slots=sl;d.known=ids;stampSave()}
  }
  return out;
}
const stampNeed=()=>stampCourse().length?stampSlots().length:STAMP_N;
const stampGotN=()=>ppSlots().filter(o=>o.at).length; // 칸에 든 스탬프 수
function stampLoad(){
  if(stampIsDemo()){if(!stampDemoT)stampDemoT=Date.now();return stampData=stampDemoData(stampDemoT)}
  if(stampData&&stampData.d===stDay())return stampData;
  let v=null;try{v=JSON.parse(localStorage.getItem("yd-stamp")||"null")}catch(e){}
  stampData=v&&v.d===stDay()&&Array.isArray(v.s)?v:{d:stDay(),on:false,s:[]};
  return stampData;
}
function stampSave(){if(stampData&&stampData.demo)return;try{localStorage.setItem("yd-stamp",JSON.stringify(stampData))}catch(e){}}
// 다 모음: 코스가 있으면 칸이 모두 찍힘, 없으면 STAMP_N개
const stampDone=()=>stampCourse().length?stampSlots().every(o=>o.at):stampLoad().s.length>=STAMP_N;

// 스탬프를 찍을 수 있는 곳: 지금 코스 장소(맛집·내가 추가한 곳 포함) + 영도 관광지 목록
// (2026-12-14 사용자 요청 "임의로 사용자가 코스를 짜면 스탬프도 찍힐 수 있게": 내가 추가한 곳·다른 곳 버튼으로 들어온 가게도 찍힘. 영도 밖(out)은 그대로 뺌)
const stampLL=p=>p&&(COORD[p.id]||p.ll);
function stampSpots(){
  const out=new Map(),r=typeof lastR!=="undefined"?lastR:null;
  (r&&r.sim?r.sim.stops.map(s=>s.p):[]).concat(PLACES).forEach(p=>{if(p&&!p.out&&stampLL(p)&&!out.has(p.id))out.set(p.id,p)});
  return [...out.values()];
}
/* 헤일르·바다상점은 약 35m 떨어져 있어 휴대폰 위치(오차 20~30m)로는 구별할 수 없음
   → 저절로 찍지 않고, 근처에 가면 여권에 두 가게 버튼을 보여 주고 손님이 들른 가게만 눌러서 찍음 (2026-12-14 사용자 요청)
   짚라인·카페 아게도 같은 건물이라 똑같이 함 (2026-12-15). 묶음마다 따로 물어봄 (흰여울에서 카페 아게를 묻지 않게)
   stampData.nears = 묶음(STAMP_PAIRS 순서)마다 근처에 마지막으로 있었던 시각. 나중에 눌러도 그 시각으로 찍힘. near = 그중 마지막 */
const STAMP_PAIRS=[["heilleu","badashop"],["zipline","cafeage"]],STAMP_ASK=STAMP_PAIRS.flat();
const stampPairAt=(d,i)=>(d.nears&&d.nears[i])||(i===0&&!d.nears&&d.near)||0; // nears가 없는 예전 기록은 첫 묶음
function stampAskList(){
  const d=stampLoad();if(!d.near||stampDone())return [];
  const got=new Set(d.s.map(x=>x.id)),gotT=new Set(d.s.map(stampThemeOf)); // 이미 찍은 테마의 가게는 묻지 않음
  return STAMP_PAIRS.filter((g,i)=>stampPairAt(d,i)).flat().filter(id=>!got.has(id)).map(id=>PLACES.find(p=>p.id===id)).filter(p=>p&&!gotT.has(stampTheme(p)));
}
function stampPut(p,at){const d=stampLoad();d.s.push({id:p.id,name:p.name,src:photoSrc(p),k:stampTheme(p),at});stampSave();return p}
/* pick: 손님이 버튼으로 고른 가게 id (STAMP_ASK)
   위치 ll=[위도,경도], acc=정확도(m)에서 가장 가까운 안 찍은 장소에 스탬프. 찍었으면 그 장소, 아니면 null */
function stampAt(ll,acc,pick){
  const d=stampLoad();
  if(pick){const p=stampAskList().find(x=>x.id===pick);return p?stampPut(p,stampPairAt(d,STAMP_PAIRS.findIndex(g=>g.includes(pick)))):null}
  if(stampDone()||!ll)return null;
  const slack=Math.min(+acc||0,STAMP_SLACK),got=new Set(d.s.map(x=>x.id)),gotT=new Set(d.s.map(stampThemeOf));
  const near=stampSpots().map(p=>({p,m:distM(ll,stampLL(p))})).filter(({p,m})=>m<=(STAMP_WIDE[p.id]||STAMP_M)+slack);
  STAMP_PAIRS.forEach((g,i)=>{if(near.some(({p})=>g.includes(p.id))){d.nears={0:stampPairAt(d,0),...d.nears,[i]:Date.now()};d.near=Date.now();stampSave()}});
  /* 지금 가장 가까운 곳 하나만 찍음 (2026-12-14 사용자 요청: 헤일르에 있는데 바다상점·흰여울문화마을도 같이 찍히던 것)
     이미 찍은 곳이 옆에 있으면, 새 곳이 그보다 확실히 더 가까워야 찍음 → 휴대폰 위치가 몇 m 흔들려도 옆 가게가 안 찍히게.
     확실히 = 두 곳 사이 거리의 40%(최대 15m)만큼 더 가까움 */
  const clear=(x,y)=>got.has(y.p.id)?Math.min(15,distM(stampLL(x.p),stampLL(y.p))*.4):0;
  // 이미 찍은 테마(음식·카페·장소)의 곳은 찍지 않음 (테마마다 1개)
  const best=(near.find(x=>!got.has(x.p.id)&&!gotT.has(stampTheme(x.p))&&!STAMP_ASK.includes(x.p.id)&&near.every(y=>y===x||x.m+clear(x,y)<=y.m))||{}).p;
  return best?stampPut(best,Date.now()):null;
}
const stName=x=>{const n=x.name&&(x.name[state.lang]||x.name.en||x.name.ko)||x.id;return String(n).split(" (")[0].split("（")[0]};

/* ---------- 🛂 스탬프 여권: 결과 화면 아래 버튼 줄의 '후기' 자리에 '스탬프' 버튼 (2026-12-10 사용자 요청)
   누르면 여권 표지가 책처럼 천천히(2초) 열리고, 안쪽 페이지에 회색 도장 3칸(스탬프는 최대 3개). GPS로 도착하면 색이 입혀지며 찍히고 날짜·시각이 남음
   (앱 후기는 버튼만 빠지고, 결과 화면을 오래 보면 저절로 뜨는 후기 팝업은 그대로 - js/12c-review-popup.js) ---------- */
const STAMP_PP={
ko:{tab:"🛂 스탬프",cover:"스탬프 여권",passport:"PASSPORT",close:"여권 닫기",here:"📍 여기서 스탬프 찍기",ask:"어느 가게에 들렀어요?",ask1:"여기도 들렀어요?",page:"영도 스탬프 투어"},
en:{tab:"🛂 Stamps",cover:"Stamp Passport",passport:"PASSPORT",close:"Close passport",here:"📍 Stamp here",ask:"Which shop did you visit?",ask1:"Did you visit this one too?",page:"Yeongdo Stamp Tour"},
ja:{tab:"🛂 スタンプ",cover:"スタンプパスポート",passport:"PASSPORT",close:"パスポートを閉じる",here:"📍 ここでスタンプを押す",ask:"どちらのお店に行きましたか？",ask1:"こちらにも行きましたか？",page:"影島スタンプツアー"},
zh:{tab:"🛂 印章",cover:"集章护照",passport:"PASSPORT",close:"合上护照",here:"📍 在这里盖章",ask:"您去了哪家店？",ask1:"这家也去了吗？",page:"影岛集章之旅"}};
const ppT=()=>STAMP_PP[state.lang]||STAMP_PP.en;
// 크리스마스 장식이 켜져 있으면(<html data-xmas>, css/xmas.css) 여권 속 도고는 산타 모자
const ppXmas=()=>{try{return document.documentElement.hasAttribute("data-xmas")===true}catch(e){return false}};
const ppDogo=()=>ppXmas()?{...DOGO,hat:"santa"}:DOGO;
const PP_INK=["#B23A48","#1F4766","#2E7D5B","#7A5C26","#6A3D8F"],PP_TILT=[-12,8,-5,10,-8],PP_GREY="#9A958C";
let ppNewId=""; // 방금 찍힌 장소 (회색 → 색이 입혀지며 찍히는 움직임을 한 번만)
const pp2=n=>String(n).padStart(2,"0");
const ppWhen=at=>{const d=new Date(at);return {day:`${pp2(d.getMonth()+1)}.${pp2(d.getDate())}`,time:`${pp2(d.getHours())}:${pp2(d.getMinutes())}`}};
/* 도장 그림: 둥근 테두리 + 위쪽 둥글게 장소 이름 + 작은 배 + 찍은 날짜·시각 + 아래 YEONGDO
   at이 없으면(아직 안 찍은 곳) 회색 도장, 날짜·시각 자리는 '· · ·' */
function ppInkSVG(x,i,at){
  const c=at?PP_INK[i%PP_INK.length]:PP_GREY,nm=esc(stName(x)),w=at?ppWhen(at):{day:"· · ·",time:""};
  const fit=[...stName(x)].length>8?` textLength="118" lengthAdjust="spacingAndGlyphs"`:"";
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="${c}"><circle cx="60" cy="60" r="55" stroke-width="3.5"/><circle cx="60" cy="60" r="42" stroke-width="1.5"/></g>
<defs><path id="ppA${i}" d="M14 60 A46 46 0 0 1 106 60"/><path id="ppB${i}" d="M20 64 A40 40 0 0 0 100 64"/></defs>
<text font-size="11.5" font-weight="700" fill="${c}" text-anchor="middle"><textPath href="#ppA${i}" startOffset="50%"${fit}>${nm}</textPath></text>
<text font-size="8.5" letter-spacing="2" fill="${c}" text-anchor="middle"><textPath href="#ppB${i}" startOffset="50%">★ YEONGDO · BUSAN ★</textPath></text>
<path d="M47 41 h26 l-4 6 H51 Z M51 41 v-5 h17 v5 M56 36 v-3 h7 v3" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
<text x="60" y="65" font-size="12" font-weight="700" fill="${c}" text-anchor="middle">${w.day}</text>
${w.time?`<text x="60" y="83" font-size="15" font-weight="800" fill="${c}" text-anchor="middle">${w.time}</text>`:""}</svg>`;
}
/* 여권 칸: stampNeed()칸 (코스 장소가 1·2곳이면 1·2칸, 2026-12-15). 원래 딱 STAMP_N(3)칸. 스탬프는 최대 3개만 찍음 (2026-12-10 사용자 요청)
   처음엔 코스 앞쪽 장소 3곳이 회색 도장으로 놓임 (코스가 짧으면 이름 없는 회색 도장)
   그 장소에서 찍으면 그 칸에 색이 입혀지고, 코스 밖·뒤쪽 장소에서 찍으면 뒤에서부터 빈 회색 칸을 그 장소 도장으로 바꿈 */
function ppSlots(){
  // 코스가 있으면 테마별 칸 (stampSlots, 2026-12-21). 아래는 코스가 없을 때
  if(stampCourse().length)return stampSlots().map(o=>({x:o.at?o.x:{id:o.x.id,name:o.x.name},at:o.at}));
  const d=stampLoad(),n=stampNeed(),base=stampCourse().slice(0,n).map(p=>({x:{id:p.id,name:p.name},at:0}));
  while(base.length<n)base.push({x:{id:"yd",name:{ko:"YEONGDO",en:"YEONGDO",ja:"YEONGDO",zh:"YEONGDO"}},at:0});
  d.s.slice(0,n).forEach(x=>{
    let k=base.findIndex(o=>o.x.id===x.id);
    if(k<0)for(let j=base.length-1;j>=0;j--)if(!base[j].at){k=j;break}
    if(k>=0)base[k]={x,at:x.at};
  });
  return base;
}
// 헤일르·바다상점, 짚라인·카페 아게: 들른 곳을 누르는 버튼 (STAMP_ASK)
function ppAskHTML(L){
  return `<div class="pp-ask" role="group" aria-labelledby="ppAskH"><b id="ppAskH">${L.length>1?ppT().ask:ppT().ask1}</b><div>${L.map(p=>`<button type="button" data-ask="${p.id}">${esc(stName(p))}</button>`).join("")}</div></div>`;
}
function ppPageHTML(){
  const T=stT(),P=ppT(),d=stampLoad(),n=stampNeed(),done=stampDone();
  const cells=ppSlots().map(({x,at},i)=>{const w=at?ppWhen(at):null,real=x.id!=="yd";
    return `<li class="pp-slot${at?" on":""}${at&&x.id===ppNewId?" new":""}" style="--tilt:${PP_TILT[i%PP_TILT.length]}deg"><span class="pp-ink">${ppInkSVG(x,i,at)}</span>
      <span class="pp-nm">${real?esc(stName(x)):""}<small>${w?`${w.day} ${w.time}`:T.empty}</small></span></li>`}).join("");
  ppNewId="";
  const ask=d.on?stampAskList():[];
  const act=done?`<button type="button" class="btn pp-make" id="stMake">${T.make}</button>`
    :d.on?`<button type="button" class="btn pp-here" id="stCheck">${P.here}</button>${ask.length?"":`<span class="pp-on">${T.on(STAMP_M)}</span>`}`
    :`<button type="button" class="btn pp-here" id="stStart">${T.start}</button>`;
  return `<div class="pp-top"><span>${P.passport}</span><span>${Math.min(stampGotN(),n)}/${n}</span></div>
    <h2 id="ppH">${P.page}</h2><p class="pp-lead">${done?"🎉 "+stS().done:stS().lead}</p>
    <ol class="pp-grid pp-n${n}" aria-label="${esc(T.stamps)}">${cells}</ol>
    <div class="pp-act">${ask.length?ppAskHTML(ask):""}${act}</div><p class="pp-msg" role="status">${esc(stampMsg)}</p>
    <span class="pp-dogo" aria-hidden="true">${gullSVG(ppDogo(),{size:52})}</span>`;
}
function stampRefresh(){const pg=document.getElementById("ppPage");if(pg){pg.innerHTML=ppPageHTML();stampWire()}}
function stampWire(){
  const g=id=>document.getElementById(id);
  if(g("stStart"))g("stStart").onclick=()=>{stampLoad().on=true;stampSave();stampMsg="";stampRefresh();stampGps(true)};
  if(g("stCheck"))g("stCheck").onclick=()=>stampGps(true);
  document.querySelectorAll("#ppPage [data-ask]").forEach(b=>b.onclick=()=>stampGot(stampAt(null,0,b.dataset.ask)));
  if(g("stMake"))g("stMake").onclick=()=>pcOpen(g("stMake"));
}
// 여권 열기: 표지(네이비·금색 도고)가 왼쪽으로 넘어가며 안쪽 스탬프 페이지가 보임
function ppOpen(opener){
  if(document.querySelector(".pp-modal"))return;
  const P=ppT();
  const m=document.createElement("div");m.className="pmodal pp-modal";
  m.innerHTML=`<div class="pp-book" role="dialog" aria-modal="true" aria-labelledby="ppH">
    <div class="pp-page" id="ppPage">${ppPageHTML()}</div>
    <div class="pp-cover" aria-hidden="true"><div class="pp-cv-in"><span class="pp-cv-t">${P.passport}</span>
      <span class="pp-cv-dogo">${gullSVG(ppDogo(),{size:110})}</span><span class="pp-cv-b">DOCK &amp; GO</span><span class="pp-cv-s">${esc(P.cover)} · YEONGDO</span></div></div>
    <button type="button" class="pp-x" id="ppX" aria-label="${esc(P.close)}">✕</button></div>`;
  document.body.appendChild(m);stampWire();
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();if(opener&&opener.focus)opener.focus()};
  const onKey=e=>{if(e.key==="Escape"&&!document.querySelector(".pc-modal"))close()};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target===m)close()};
  m.querySelector("#ppX").onclick=close;
  setTimeout(()=>m.querySelector(".pp-book").classList.add("open"),120); // 표지가 잠깐 보인 뒤 넘어감
  setTimeout(()=>{const f=m.querySelector("#ppPage .btn");if(f)f.focus({preventScroll:true})},2100); // 표지가 다 넘어간 뒤
}
function stampGot(p){
  if(p){stampMsg=stT().got(stopShort(p));ppNewId=p.id;try{navigator.vibrate&&navigator.vibrate([60,40,120])}catch(e){}}
  if(stampDone())stampStop();
  stampRefresh();ppBtnRefresh();
}
// 위치 받기: 한 번 확인(once=true, 결과를 글로 알려 줌) + 계속 지켜보기(새 스탬프만 알려 줌)
function stampOnPos(pos,tell){
  const had=stampAskList().length,was=stampLoad().near,p=stampAt([pos.coords.latitude,pos.coords.longitude],pos.coords.accuracy),ask=stampAskList().length;
  if(!p){if(tell)stampMsg=ask&&stampLoad().near!==was?"":stT().none;else if(ask===had)return} // 두 가게 버튼이 새로 나올 때는 화면을 다시 그림
  stampGot(p);
}
function stampGps(tell){
  const geo=typeof myGeo==="function"?myGeo():navigator.geolocation;
  if(!geo){stampMsg=stT().fail;stampRefresh();return}
  const bad=()=>{if(tell){stampMsg=stT().fail;stampRefresh()}};
  try{geo.getCurrentPosition(p=>stampOnPos(p,tell),bad,{enableHighAccuracy:true,timeout:15e3,maximumAge:3e4})}catch(e){bad()}
  if(stampWatch===null&&!stampDone()){try{stampWatch=geo.watchPosition(p=>stampOnPos(p,false),()=>{},{enableHighAccuracy:true,maximumAge:3e4})}catch(e){}}
}
// 아래 버튼 줄의 스탬프 버튼 글자 (찍은 수)
const ppBtnText=()=>`${ppT().tab} <small>${Math.min(stampGotN(),stampNeed())}/${stampNeed()}${stampAskList().length>1?" ❓":""}</small>`;
function ppBtnRefresh(){const b=document.getElementById("stampBtn");if(b)b.innerHTML=ppBtnText()}
function stampStop(){if(stampWatch!==null){try{(typeof myGeo==="function"?myGeo():navigator.geolocation).clearWatch(stampWatch)}catch(e){}stampWatch=null}}

/* ---------- 갈매기 도고 그림 (스타일을 입힐 수 있게) ----------
   st = {top:상의 색 "#rrggbb"|"", stripe:상의 줄무늬, bottom:"none|pants|shorts|skirt", bottomC:하의 색, hat:"captain|cap|beanie|bucket|none", hatC:모자 색, glasses:"none|round|sun", hair:머리색|""} */
const DOGO={top:"",stripe:false,bottom:"none",bottomC:"#1F4766",hat:"captain",hatC:"#0E1A2B",glasses:"none",hair:""};
const ST_HATS=["captain","cap","beanie","bucket","none"],ST_GLS=["none","round","sun"],ST_BOTS=["none","pants","shorts","skirt"];
const ST_COLORS=["#0E1A2B","#1F4766","#3B82C4","#2E7D5B","#C0392B","#E67E22","#F2C94C","#F2A7C3","#7E57C2","#6D4C41","#9E9E9E","#FFFFFF","#111111"];
const hexOk=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v.trim());
// AI 답이나 손님 선택을 믿지 않고 정해진 값만 남김
function cleanStyle(j){
  j=j&&typeof j==="object"?j:{};
  return {top:hexOk(j.top)?j.top.trim().toUpperCase():"",stripe:j.stripe===true,
    bottom:ST_BOTS.includes(j.bottom)?j.bottom:"none",bottomC:hexOk(j.bottomC)?j.bottomC.trim().toUpperCase():"#1F4766",
    hat:ST_HATS.includes(j.hat)||j.hat==="santa"?j.hat:"captain",hatC:hexOk(j.hatC)?j.hatC.trim().toUpperCase():"#0E1A2B",
    glasses:ST_GLS.includes(j.glasses)?j.glasses:"none",hair:hexOk(j.hair)?j.hair.trim().toUpperCase():""};
}
function gullSVG(st,o){
  st=cleanStyle(st);o=o||{};
  const N="#0E1A2B",G="#C9A96A",W="#FFFFFF",hc=st.hatC,sz=o.size?` width="${o.size}" height="${o.size}"`:"";
  const BODY="M100 54 C142 54 158 92 156 130 C154 178 132 198 100 198 C68 198 46 178 44 130 C42 92 58 54 100 54 Z"; // 2026-12-15 사용자 요청: 상의·하의가 나뉘어 보이게 몸을 살짝 길게
  const ln=`stroke="${N}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const WST="M51 164 Q100 173 149 164"; // 허리선
  let shirt="";
  if(st.top){
    // 상의는 허리선(WST)에서 끝남 → 하의가 없어도 한 벌처럼 보이지 않음
    const tn=parseInt(st.top.slice(1),16),lite=(tn>>16)*.3+(tn>>8&255)*.59+(tn&255)*.11>190; // 밝은 옷이면 남색 줄, 아니면 흰 줄 (흰 옷에 흰 줄이 안 보이지 않게)
    const stripes=st.stripe?[143,155].map(y=>`<rect x="30" y="${y}" width="140" height="5" fill="${lite?"#1F4766":W}" opacity=".8"/>`).join(""):"";
    // 2026-12-18 사용자 요청: 윗옷 경계선을 굵게 → 흰·밝은 옷도 몸통과 나뉘어 보임 (몸통 안쪽만 보이게 잘라서 두께 7의 절반쯤만 그려짐)
    const SH="M30 136 Q100 124 170 136 V164 H149 Q100 173 51 164 H30 Z";
    shirt=`<clipPath id="dgClip"><path d="${BODY}"/></clipPath><g clip-path="url(#dgClip)"><path d="${SH}" fill="${st.top}"/>${stripes}<path d="${SH}" fill="none" stroke="${N}" stroke-width="7" stroke-linejoin="round"/></g><path d="M50 136 Q100 124 150 136 ${WST}" fill="none" ${ln}/>`;
  }
  // 하의: 몸 아래쪽을 덮고 다리가 나옴 → 발이 조금 내려감. 허리선 위는 상의
  const bc=st.bottomC,hasB=st.bottom!=="none",FT=hasB?207:198;
  const legs=st.bottom==="shorts"||st.bottom==="skirt"?`<path d="M88 192 V206 M112 192 V206" fill="none" stroke="${N}" stroke-width="8.5"/><path d="M88 192 V206 M112 192 V206" fill="none" stroke="${G}" stroke-width="4"/>`:"";
  const BOT={none:"",
    pants:`<path d="${WST} C148 180 138 190 130 195 L128 206 H104 L101.5 193 H98.5 L96 206 H72 L70 195 C62 190 52 180 51 164 Z" fill="${bc}" ${ln}/>`,
    shorts:`<path d="${WST} C149 177 143 186 137 191 L135 198 H104 L101.5 190 H98.5 L96 198 H65 L63 191 C57 186 51 177 51 164 Z" fill="${bc}" ${ln}/>`,
    skirt:`<path d="${WST} L160 194 Q100 208 40 194 Z" fill="${bc}" ${ln}/><path d="M78 172 L71 197 M100 173 V200 M122 172 L129 197" fill="none" stroke="${N}" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>`};
  const HAT={
    captain:`<path d="M78 58 Q76 34 100 32 Q124 34 122 58 Z" fill="${hc}" ${ln}/><path d="M70 60 Q100 51 130 60 Q100 65 70 60 Z" fill="${G}" ${ln}/><circle cx="100" cy="45" r="4.5" fill="none" stroke="${G}" stroke-width="2.4"/>`,
    cap:`<path d="M118 58 Q142 55 152 64 Q134 69 118 63 Z" fill="${hc}" ${ln}/><path d="M72 62 Q72 32 100 32 Q128 32 128 62 Z" fill="${hc}" ${ln}/><circle cx="100" cy="32" r="3.2" fill="${hc}" ${ln}/>`,
    beanie:`<circle cx="100" cy="24" r="7.5" fill="${hc}" ${ln}/><path d="M72 62 Q70 28 100 28 Q130 28 128 62 Z" fill="${hc}" ${ln}/><rect x="69" y="54" width="62" height="11" rx="5" fill="${hc}" ${ln}/>`,
    bucket:`<path d="M80 58 L84 36 Q100 30 116 36 L120 58 Z" fill="${hc}" ${ln}/><path d="M62 62 Q100 50 138 62 Q100 72 62 62 Z" fill="${hc}" ${ln}/>`,
    // 산타 모자: 크리스마스 장식(css/xmas.css)이 켜졌을 때 여권 속 도고만 씀 (엽서 모자 고르기에는 없음)
    santa:`<path d="M76 58 Q84 26 110 26 Q136 28 150 50 L141 56 Q131 42 120 41 Q127 49 125 58 Z" fill="#D32F2F" ${ln}/><rect x="69" y="53" width="62" height="12" rx="6" fill="#FFFFFF" ${ln}/><circle cx="148" cy="53" r="7" fill="#FFFFFF" ${ln}/>`,
    none:st.hair?`<path d="M88 60 Q90 40 100 50 Q104 36 112 58 Z" fill="${st.hair}" ${ln}/>`:`<path d="M96 56 Q100 44 106 54" fill="none" ${ln}/>`};
  const GL={none:"",
    round:`<g fill="#FFFFFF" fill-opacity=".18" stroke="${N}" stroke-width="3"><circle cx="82" cy="104" r="12.5"/><circle cx="118" cy="104" r="12.5"/></g><path d="M94.5 103 Q100 99 105.5 103" fill="none" stroke="${N}" stroke-width="3"/>`,
    sun:`<g fill="#1B1F2A" stroke="${N}" stroke-width="2.6"><ellipse cx="81" cy="104" rx="14" ry="11.5"/><ellipse cx="119" cy="104" rx="14" ry="11.5"/></g><path d="M95 102 Q100 98 105 102" fill="none" stroke="${N}" stroke-width="3"/><path d="M74 99 l6 -3 M112 99 l6 -3" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`};
  const eyes=st.glasses==="sun"?"":`<ellipse cx="82" cy="104" rx="7" ry="8.5" fill="${N}"/><ellipse cx="118" cy="104" rx="7" ry="8.5" fill="${N}"/><circle cx="84.5" cy="100.5" r="2.6" fill="#FFFFFF"/><circle cx="120.5" cy="100.5" r="2.6" fill="#FFFFFF"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 12 204 204"${sz} aria-hidden="true">
${legs}<ellipse cx="88" cy="${FT}" rx="8" ry="4.5" fill="${G}" ${ln}/><ellipse cx="112" cy="${FT}" rx="8" ry="4.5" fill="${G}" ${ln}/>
<path d="M48 128 Q32 138 44 154 Q54 150 56 138 Z" fill="${W}" ${ln}/><path d="M152 122 Q170 104 164 90 Q150 98 146 114 Z" fill="${W}" ${ln}/>
<path d="${BODY}" fill="${W}"/>${shirt}<path d="${BODY}" fill="none" ${ln}/>${BOT[st.bottom]}
<g transform="rotate(-8 100 56)">${HAT[st.hat]}</g>
<ellipse cx="70" cy="121" rx="8" ry="5" fill="#F2A7A0" opacity=".6"/><ellipse cx="130" cy="121" rx="8" ry="5" fill="#F2A7A0" opacity=".6"/>
${eyes}${GL[st.glasses]}
<path d="M91 114 Q100 109 109 114 Q105 125 100 125 Q95 125 91 114 Z" fill="${G}" ${ln}/>
<path d="M90 140 L90 152 L100 146 Z M110 140 L110 152 L100 146 Z" fill="${G}" ${ln}/><circle cx="100" cy="146" r="2.6" fill="${G}"/>
</svg>`;
}

/* ---------- 엽서 만들기 창 ---------- */
let pcStyle=null,pcNote="",pcBusy=false,pcPng="",pcDrawN=0,pcBg="",pcDeco=false; // pcBg: 손님이 고른 배경 사진(이 기기 안에서만 씀)
let pcFit=null,pcFitUrl="",pcFitRead=null; // pcFit: 옷차림 사진 파일(AI가 읽는 데만 씀, 엽서에는 안 들어감) · pcFitRead: 지금 pcStyle을 읽어 온 파일
function pcSetBg(f){if(pcBg)try{URL.revokeObjectURL(pcBg)}catch(e){}pcBg=f?URL.createObjectURL(f):""}
function pcSetFit(f){if(pcFitUrl)try{URL.revokeObjectURL(pcFitUrl)}catch(e){}pcFit=f||null;pcFitUrl=f?URL.createObjectURL(f):""}
const pcLast=()=>{const ss=stampLoad().s;return ss[ss.length-1]||{id:"T",name:TERM_NAME,src:""}};
function pcOpen(opener){
  const T=stT();
  const m=document.createElement("div");m.className="pmodal pc-modal";
  m.innerHTML=`<div class="pm-box pc-box" role="dialog" aria-modal="true" aria-labelledby="pcH"><div id="pcIn"></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();if(opener&&opener.focus)opener.focus()};
  const onKey=e=>{if(e.key!=="Escape")return;if(pcBigClose())return;close()};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target===m)close()};
  const box=m.querySelector("#pcIn");
  // ① 고르기: 배경 사진 칸 + 옷차림 사진 칸 (각각 찍기·앨범, 둘 다 안 골라도 됨) → 엽서 만들기
  const slot=(k,h,p,cam,thumb,on)=>{const S=stS();return `<div class="pc-slot" role="group" aria-label="${esc(h)}">
      <span class="pc-th">${thumb}${on?`<button type="button" class="pc-rm" data-rm="${k}" aria-label="${esc(h)} · ${esc(S.rm)}">✕</button>`:""}</span>
      <div class="pc-sb"><b>${esc(h)}</b><small>${esc(p)}</small><span class="pc-two">
        <label class="btn ghost pc-file">📷 ${esc(S.shoot)}<input type="file" accept="image/*" capture="${cam}" data-up="${k}"></label>
        <label class="btn ghost pc-file">🖼 ${esc(S.pick)}<input type="file" accept="image/*" data-up="${k}"></label></span></div></div>`};
  const pickView=()=>{
    const S=stS(),bg=pcBg||pcLast().src;
    box.innerHTML=`<button type="button" class="pc-x" id="pcClose" aria-label="${esc(T.close)}">✕</button>
      ${pcBusy?`<div class="pc-hero" aria-hidden="true"><span class="pc-ring">${gullSVG(DOGO,{size:104})}</span></div>`:""}
      <h2 id="pcH">${T.pcH}</h2><p class="pc-one">${pcBusy?esc(T.busy):esc(S.pc)}</p>
      ${pcBusy?`<div class="pc-spin" role="status" aria-label="${esc(T.busy)}"></div>`:`<div class="pc-pick">
        ${slot("bg",S.bg,S.bgP,"environment",bg?`<img src="${esc(bg)}" alt="">`:"🏞",!!pcBg)}
        ${slot("fit",S.fit,S.fitP,"user",pcFitUrl?`<img src="${esc(pcFitUrl)}" alt="">`:gullSVG(DOGO,{size:76}),!!pcFit)}
        <button type="button" class="btn pc-main" id="pcMake">${esc(S.make)}</button></div>
      <p class="pc-priv">🔒 ${esc(S.priv)}</p>`}`;
    box.querySelector("#pcClose").onclick=close;
    if(pcBusy)return;
    const set=(k,f)=>{(k==="bg"?pcSetBg:pcSetFit)(f);pickView()};
    box.querySelectorAll("[data-up]").forEach(i=>i.onchange=()=>{const f=i.files&&i.files[0];if(f)set(i.dataset.up,f)});
    box.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>set(b.dataset.rm,null));
    box.querySelector("#pcMake").onclick=async()=>{
      // 옷차림 사진이 그대로면 AI를 다시 부르지 않고, 손님이 꾸민 것도 그대로 둠 (배경만 바꾼 경우)
      if(!pcStyle||pcFit!==pcFitRead){
        let st=null;
        if(pcFit){pcBusy=true;pickView();st=await pcReadStyle(pcFit);pcBusy=false}
        pcNote=pcFit&&!st?stS().fail:"";pcFitRead=st?pcFit:null;pcStyle=st||{...DOGO};pcDeco=false;
      }
      if(!pcFit)pcNote="";
      cardView()};
  };
  // 색 동그라미들 / 고르기 한 줄 (colK를 주면 아래에 그 색 줄도: 하의 색·모자 색)
  const sws=(k,lab)=>ST_COLORS.map(c=>`<button type="button" class="pc-sw" data-k="${k}" data-v="${c}" style="background:${c}" aria-pressed="${pcStyle[k]===c}" aria-label="${esc(lab)} ${c}"></button>`).join("");
  const seg=(k,list,lab,colK)=>`<div class="pc-seg" role="group" aria-label="${esc(lab)}"><span class="pc-lab">${lab}</span><span class="pc-row" data-row="${k}">${list.map(([v,txt])=>`<button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(pcStyle[k])===String(v)}">${esc(txt)}</button>`).join("")}</span>${colK?`<span class="pc-row" data-row="${colK}">${sws(colK,lab)}</span>`:""}</div>`;
  // ② 완성: 엽서가 주인공 → 아래에 저장(금색)·공유·꾸미기 한 줄. 꾸미기는 눌러야 펼쳐짐
  const cardView=async()=>{
    const S=stS(),last=pcLast(),pb=m.querySelector(".pc-box"),top0=pb.scrollTop,oldIm=box.querySelector("#pcImg"),rowX={};
    box.querySelectorAll(".pc-row").forEach(r=>{rowX[r.dataset.row]=r.scrollLeft});
    box.innerHTML=`<button type="button" class="pc-x" id="pcClose" aria-label="${esc(T.close)}">✕</button>
      <h2 id="pcH" class="pc-h2">${esc(S.ready)}</h2>${pcNote?`<p class="pc-one pc-note" role="status">${esc(pcNote)}</p>`:""}
      <div class="pc-prev"><button type="button" class="pc-zoom" id="pcZoom" aria-label="${esc(S.zoom)}"><img id="pcImg" alt="${esc(T.alt(stName(last)))}"></button></div>
      <div class="pc-act2">
        <a class="btn pc-main" id="pcSave" download="dock-and-go-postcard.png" href="#">${T.save}</a>
        ${navigator.share?`<button type="button" class="btn ghost" id="pcShare">${T.share}</button>`:""}
        <button type="button" class="btn ghost" id="pcDeco" aria-expanded="${pcDeco}">✨ ${esc(S.deco)}</button></div>
      <div class="pc-deco" id="pcDecoBox"${pcDeco?"":" hidden"}>
        <div class="pc-seg" role="group" aria-label="${esc(T.top)}"><span class="pc-lab">${T.top}</span><span class="pc-row" data-row="top">
          <button type="button" class="chip" data-k="top" data-v="" aria-pressed="${!pcStyle.top}">${T.plain}</button>
          <button type="button" class="chip" data-k="stripe" data-v="${!pcStyle.stripe}" aria-pressed="${pcStyle.stripe}">${T.stripe}</button>${sws("top",T.top)}</span></div>
        ${seg("bottom",ST_BOTS.map(b=>[b,T.bots[b]]),T.bot,pcStyle.bottom!=="none"&&"bottomC")}
        ${seg("hat",ST_HATS.map(h=>[h,T.hats[h]]),T.hat,pcStyle.hat!=="none"&&"hatC")}
        ${seg("glasses",ST_GLS.map(g=>[g,T.gls[g]]),T.gl)}</div>
      <button type="button" class="pc-link" id="pcAgain">${T.again}</button>`;
    box.querySelector("#pcClose").onclick=close;
    // 꾸밀 때마다 화면을 다시 그리므로: 새 그림이 나올 때까지 전 엽서를 그대로 두고, 스크롤 자리도 지킴
    if(oldIm&&oldIm.getAttribute("src"))box.querySelector("#pcImg").replaceWith(oldIm);
    box.querySelectorAll(".pc-row").forEach(r=>{r.scrollLeft=rowX[r.dataset.row]||0});
    box.querySelector("#pcAgain").onclick=()=>{m.querySelector(".pc-box").classList.remove("deco");pickView()};
    box.querySelector("#pcZoom").onclick=e=>{if(pcPng)pcBigOpen(pcPng,T.alt(stName(last)),e.currentTarget)};
    const pbox=pb;pbox.classList.toggle("deco",pcDeco);if(oldIm)pbox.scrollTop=top0;
    box.querySelector("#pcDeco").onclick=()=>{pcDeco=!pcDeco;pbox.classList.toggle("deco",pcDeco);const d=box.querySelector("#pcDecoBox"),b=box.querySelector("#pcDeco");d.hidden=!pcDeco;b.setAttribute("aria-expanded",String(pcDeco));if(pcDeco)d.scrollIntoView({block:"nearest",behavior:"smooth"})};
    box.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.k,v=b.dataset.v;
      pcStyle={...pcStyle,[k]:k==="stripe"?v==="true":v};
      cardView();
    });
    const sh=box.querySelector("#pcShare");
    if(sh)sh.onclick=async()=>{try{const b=await(await fetch(pcPng)).blob(),f=new File([b],"dock-and-go-postcard.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:"Dock & Go"});else await navigator.share({title:"Dock & Go",text:T.alt(stName(last))})}catch(e){}};
    // 버튼을 빨리 여러 번 누르면 그림이 늦게 끝난 예전 것으로 덮이지 않게, 마지막으로 시작한 그림만 씀
    const my=++pcDrawN;
    try{const png=await pcDraw(pcStyle,pcBg?{...last,src:pcBg}:last);if(my!==pcDrawN)return;pcPng=png;const im=box.querySelector("#pcImg"),sv=box.querySelector("#pcSave");if(im)im.src=png;if(sv)sv.href=png}catch(e){}
  };
  if(pcStyle)cardView();else pickView();
}

/* 완성된 엽서를 누르면 화면 가득 크게 (2026-12-15 사용자 요청 "만든 갈매기 엽서 사진 누르면 커지면 좋겠어")
   아무 데나 누르거나 ✕·Esc로 닫으면 엽서 창으로 돌아감 */
function pcBigOpen(src,alt,opener){
  pcBigClose();
  const b=document.createElement("div");b.className="pc-big";b.setAttribute("role","dialog");b.setAttribute("aria-modal","true");b.setAttribute("aria-label",alt);
  b.innerHTML=`<img src="${src}" alt="${esc(alt)}"><button type="button" class="pc-x pc-big-x" aria-label="${esc(stT().close)}">✕</button>`;
  b._opener=opener;b.onclick=()=>pcBigClose();
  document.body.appendChild(b);b.querySelector("button").focus();
}
function pcBigClose(){const b=document.querySelector(".pc-big");if(!b)return false;const o=b._opener;b.remove();if(o&&o.focus)o.focus();return true}

/* 옷 색을 사진의 실제 색으로 맞춤 (2026-12-15 사용자 제보 "하의 색이 자꾸 틀려")
   AI는 색을 '빨강 #FF0000 · 파랑 #0000FF'처럼 뭉뚱그려 답함 → 그 색과 비슷한 점들을 사진의 옷 자리(상의: 위쪽, 하의: 아래쪽)에서 찾아
   가장 많이 모인 색의 평균으로 바꿈. 비슷한 색이 거의 없으면 AI 답 그대로. d: RGBA 점들, w·h: 크기, y0~y1: 볼 높이(0~1) */
function pcSnap(d,w,h,hex,y0,y1){
  if(!hexOk(hex))return hex;
  const hsv=(r,g,b)=>{const M=Math.max(r,g,b),c=M-Math.min(r,g,b);return [c?60*(M===r?((g-b)/c+6)%6:M===g?(b-r)/c+2:(r-g)/c+4):0,c/255,M/255]};
  const n=parseInt(hex.slice(1),16),R=n>>16,G=n>>8&255,B=n&255,[H,C,V]=hsv(R,G,B),bins=new Map(),warm=H<50||H>330;let seen=0;
  for(let y=Math.floor(h*y0);y<h*y1;y++)for(let x=Math.floor(w*.2);x<w*.8;x++){
    const i=(y*w+x)*4,r=d[i],g=d[i+1],b=d[i+2],[ph,pc,pv]=hsv(r,g,b);seen++;
    let k;
    if(C>.25){ // 색이 있는 옷: 색상(hue)이 비슷한 점. 어두운 옷은 색이 옅어도 됨
      const dh=Math.min(Math.abs(ph-H),360-Math.abs(ph-H));
      if(dh>(warm?24:42)||pc<(warm?C*.5:.08)||pc<pv*.18)continue; // 빨강·주황 쪽은 살색과 헷갈려서 더 엄격하게
      k=(1-dh/60)*Math.min(1,.3+pc/Math.min(C,.5))*(1-.5*Math.abs(pv-V));
    }else{ // 흰색·회색·검정·베이지: 밝기와 색이 모두 가까운 점
      const ds=Math.hypot(r-R,g-G,b-B)/255;if(ds>.26)continue;k=(1-ds/.3)**2;
    }
    k*=1-Math.abs(x/w-.5); // 사람은 보통 가운데
    const key=(r>>5)<<6|(g>>5)<<3|b>>5,o=bins.get(key)||[0,0,0,0,0];
    o[0]+=k;o[1]+=r*k;o[2]+=g*k;o[3]+=b*k;o[4]++;bins.set(key,o);
  }
  const top=[...bins.values()].sort((a,b)=>b[0]-a[0])[0];
  if(!top||top[4]<seen*.01)return hex;
  return "#"+[1,2,3].map(i=>Math.round(top[i]/top[0]).toString(16).padStart(2,"0")).join("").toUpperCase();
}
/* 사진 → 긴 변 384px JPEG로 줄여서 Worker /style 로 보냄. 실패하면 null (기본 도고) */
async function pcReadStyle(file){
  try{
    const url=URL.createObjectURL(file),img=await pcImgLoad(url);
    const k=Math.min(1,384/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement("canvas");
    c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    const data=c.toDataURL("image/jpeg",.8);
    if(typeof AI_PROXY!=="string"||!AI_PROXY)return null;
    const ask=async()=>{
      const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),25e3);
      try{
        const res=await fetch(AI_PROXY+"style",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({img:data}),signal:ctl.signal});
        const j=res.ok?await res.json():null;return j&&j.style?cleanStyle(j.style):null;
      }catch(e){return null}finally{clearTimeout(tm)}};
    let st=await ask();if(!st)return null;
    if(!st.top&&st.bottom!=="none"){const again=await ask();if(again&&again.top)st=again} // AI가 가끔 상의 색을 빠뜨림 → 한 번만 더
    try{const px=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      if(st.top)st.top=pcSnap(px,c.width,c.height,st.top,st.bottom==="none"?.35:.2,st.bottom==="none"?1:.6);
      if(st.bottom!=="none")st.bottomC=pcSnap(px,c.width,c.height,st.bottomC,.45,.95)}catch(e){}
    if(st.top&&st.bottom==="none")st.bottom="pants"; // 사진에 하의가 안 나왔으면 기본 남색 바지 (꾸미기에서 바꿀 수 있음)
    return st;
  }catch(e){return null}
}
const pcImgLoad=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});

/* 엽서 그리기 (1200×800): 마지막 스탬프 장소 사진 + 포스터 틀(네이비·골드) + 옷 입은 도고 + 스탬프 3개 → PNG 주소 */
/* 휴대폰이면 그 기종의 화면 비율(세로)로, PC면 1200×800 가로 (2026-12-10 사용자 요청 '휴대폰 기종에 맞춰서 화면비율')
   예: 아이폰 15(393×852) → 1080×2341, 갤럭시 S24(360×780) → 1080×2340, 아이폰 SE(375×667) → 1080×1921 */
/* 2026-12-15 사용자 요청 "엽서 휴대폰으로 봤을때도 컴퓨터로 보는 것처럼 비율 맞춰서" → 휴대폰도 PC와 같은 1200×800 가로
   (세로 엽서 그리기(P)는 남겨 둠. 다시 쓰려면 여기서 P:true 크기를 돌려주면 됨) */
function pcSize(){return {W:1200,H:800,P:false}}
async function pcDraw(st,last){
  const {W,H,P}=pcSize(),c=document.createElement("canvas");c.width=W;c.height=H;
  const g=c.getContext("2d"),N="#0E1A2B",G="#C9A96A",IV="#F4EFE6";
  g.fillStyle=IV;g.fillRect(0,0,W,H);
  const X=24,Y=24,PW=W-48,PH=H-48;
  let ph=null;try{if(last.src)ph=await pcImgLoad(last.src)}catch(e){}
  if(ph){const k=Math.max(PW/ph.naturalWidth,PH/ph.naturalHeight),w=ph.naturalWidth*k,h=ph.naturalHeight*k;
    g.save();g.beginPath();g.rect(X,Y,PW,PH);g.clip();g.drawImage(ph,X+(PW-w)/2,Y+(PH-h)/2,w,h);g.restore()}
  else{const sk=g.createLinearGradient(0,Y,0,Y+PH*.62);sk.addColorStop(0,"#9EC3DD");sk.addColorStop(1,"#F3EBDD");g.fillStyle=sk;g.fillRect(X,Y,PW,PH*.62);
    g.fillStyle="#1F4766";g.fillRect(X,Y+PH*.62,PW,PH*.38);g.fillStyle="#FFF4DC";g.beginPath();g.arc(W-260,170,58,0,7);g.fill()}
  const top=g.createLinearGradient(0,Y,0,Y+170);top.addColorStop(0,"rgba(14,26,43,.6)");top.addColorStop(1,"rgba(14,26,43,0)");g.fillStyle=top;g.fillRect(X,Y,PW,170);
  const BH=P?620:360; // 세로 엽서는 도고가 글 위에 서므로 아래 어두운 부분을 더 높게
  const bot=g.createLinearGradient(0,H-BH,0,H-Y);bot.addColorStop(0,"rgba(14,26,43,0)");bot.addColorStop(1,"rgba(14,26,43,.88)");g.fillStyle=bot;g.fillRect(X,H-BH,PW,BH-Y);
  g.strokeStyle="rgba(201,169,106,.85)";g.lineWidth=1.5;g.strokeRect(44,44,W-88,H-88);
  g.textBaseline="alphabetic";
  /* 2026-12-15 사용자 요청 "완성된 엽서에 적힌 글씨중에 날짜 빼고 지워줘" → YEONGDO · BUSAN·장소 이름·영어 문구·스탬프 수 글씨는 빼고 왼쪽 아래 날짜만
     로고는 "우리 로고는 롤백해줘" → 처음 엽서의 DOCK & GO 글자 로고를 왼쪽 위에 그대로 둠 (앱 머리글 로고 그림은 안 씀) */
  g.fillStyle=IV;g.font='500 30px Georgia,"Times New Roman",serif';pcText(g,"DOCK",80,108,6);
  let x=80+g.measureText("DOCK").width+6*4+16;g.fillStyle=G;g.font='italic 30px Georgia,serif';g.fillText("&",x,108);
  x+=g.measureText("&").width+16;g.fillStyle=IV;g.font='500 30px Georgia,"Times New Roman",serif';pcText(g,"GO",x,108,6);
  const d=stampLoad();g.fillStyle=IV;g.font='500 26px "Noto Sans KR",sans-serif';g.fillText(stDay().replace(/-/g,". "),80,H-108);
  // 스탬프 3개 (작은 금색 도장)
  for(let i=0,n=stampNeed();i<n;i++){const cx=96+i*46,cy=H-74;g.beginPath();g.arc(cx,cy,17,0,7);g.strokeStyle=G;g.lineWidth=2;g.stroke();
    if(d.s[i]){g.fillStyle=G;g.beginPath();g.arc(cx,cy,11,0,7);g.fill();g.strokeStyle=N;g.lineWidth=2.6;g.beginPath();g.moveTo(cx-5,cy);g.lineTo(cx-1,cy+4);g.lineTo(cx+6,cy-4);g.stroke()}}
  // 도고 (그림자 + 그림)
  // 가로: 오른쪽 아래 / 세로(휴대폰): 글 바로 위 오른쪽에 크게 (글과 겹치지 않게)
  const DS=P?460:400,DX=W-DS-(P?40:50),DY=P?H-300-DS:H-480,FY=DY+DS-(st.bottom&&st.bottom!=="none"?(P?8:14):(P?14:34)); // 하의를 입으면 발이 조금 내려감
  g.fillStyle="rgba(14,26,43,.35)";g.beginPath();g.ellipse(DX+DS/2,FY,DS*.3,16,0,0,7);g.fill();
  const svg=new Blob([gullSVG(st,{size:DS})],{type:"image/svg+xml"}),su=URL.createObjectURL(svg);
  try{const gi=await pcImgLoad(su);g.drawImage(gi,DX,DY,DS,DS)}finally{URL.revokeObjectURL(su)}
  return c.toDataURL("image/png");
}
// 글자 사이 띄우기 (canvas letterSpacing을 못 쓰는 브라우저도 있어서 한 글자씩)
function pcText(g,s,x,y,sp,right){
  const chars=[...s],w=chars.reduce((a,ch)=>a+g.measureText(ch).width+sp,-sp);
  const al=g.textAlign;g.textAlign="left";let cx=right?x-w:x;
  chars.forEach(ch=>{g.fillText(ch,cx,y);cx+=g.measureText(ch).width+sp});g.textAlign=al;
}

/* 결과 화면 아래 버튼 줄: '후기' 버튼 자리에 '스탬프' 버튼 (후기 버튼이 없으면 맨 끝에) */
onResult({id:"stamp-btn",order:110,after(s,a){
    try{
      if(a&&a.querySelector&&lastR&&!lastR.none){
        const b=document.createElement("button");b.type="button";b.className="btn ghost pp-tab";b.id="stampBtn";b.innerHTML=ppBtnText();
        b.onclick=()=>ppOpen(b);
        const rv=a.querySelector("#reviewBtn");if(rv)rv.replaceWith(b);else a.append(b);
        if(stampLoad().on&&!stampDone()&&stampWatch===null)stampGps(false); // 전에 켜 둔 손님은 다시 열면 바로 지켜봄
      }
    }catch(e){}
}});
