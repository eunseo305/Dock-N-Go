/* 시간 채움 안내 팝업 (2026-12-03 사용자 요청)
   담당: ② 화면
   - 고른 관심사·먹고 싶은 것(질문 칸의 "파스타" 등)과 맞지 않는 곳을 엔진이 머무는 시간을 채우려고 넣었으면
     "동선 추천받기"를 누른 뒤 한 번 알려 줌. 맞는 곳이 0곳이면 그것도 알려 줌
     예: 4시간 + "파스타 먹고 싶어" → 그라치에(파스타) + 흰여울문화마을·삼진어묵 … (시간 채움)
   - 맞는 곳으로 보는 것:
     · 먹고 싶은 것을 말했으면(js/16c-custom-mood.js moodNow) 식당·카페는 그 음식에 맞을 때만 (그냥 '음식' 관심사로는 안 침)
     · AI가 고른 가게(picksNow), 콕 집어 말한 곳(state.a.want, wantBoost)
     · 그 밖에는 장소 태그가 고른 관심사와 겹치면
   - 같은 코스(배·날짜·동행·관심사·길이·질문 칸 글)면 다시 띄우지 않음 (state.fillKey). 경로를 직접 고친 뒤(state.route)엔 띄우지 않음
   - 여유 시간 팝업(js/12b-spare-popup.js)이 있으면 이 팝업을 닫은 뒤에 이어서 띄움
   - js/12b-spare-popup.js 와 js/16c-custom-mood.js 다음에 불러야 함 */

const FILLT={
  ko:{lateH:"문 여는 시간이 코스와 맞지 않아요",h:"시간을 채우려고 다른 곳도 넣었어요",
    hit:(w,n)=>`고르신 ${w}에 맞는 곳: ${n}`,none:w=>`고르신 ${w}에 맞는 곳을 이 코스에 넣지 못했어요.`,
    extra:n=>`머무는 시간을 채우려고 함께 넣은 곳: ${n}`,tip:"일정 탭의 경로 수정에서 빼거나 바꿀 수 있어요.",ok:"확인"},
  en:{lateH:"Some places aren't open during your course",h:"We added other stops to fill your time",
    hit:(w,n)=>`Matches your ${w}: ${n}`,none:w=>`We couldn't fit a place matching your ${w} into this route.`,
    extra:n=>`Added to fill your time: ${n}`,tip:"You can remove or swap them with Edit route in the Schedule tab.",ok:"OK"},
  ja:{lateH:"開店時間がコースに合いません",h:"時間を埋めるため他の場所も入れました",
    hit:(w,n)=>`お選びの${w}に合う場所：${n}`,none:w=>`お選びの${w}に合う場所をこのコースに入れられませんでした。`,
    extra:n=>`滞在時間を埋めるために入れた場所：${n}`,tip:"日程タブのルート編集で外したり変えたりできます。",ok:"OK"},
  zh:{lateH:"营业时间与路线不符",h:"为了填满时间，也加入了其他地点",
    hit:(w,n)=>`符合您选择的${w}：${n}`,none:w=>`没能把符合${w}的地点放进这条路线。`,
    extra:n=>`为了填满停留时间而加入的地点：${n}`,tip:"可以在行程标签的修改路线中删除或更换。",ok:"确定"}
};

// 코스 장소를 "맞는 곳"과 "시간 채움"으로 나눔. 관심사·먹고 싶은 것이 하나도 없으면 null
function fillSplit(r){
  const a=state.a||{},L=state.lang;
  const moods=typeof moodNow==="function"?moodNow():[];
  const foodM=typeof MOOD_FOOD!=="undefined"?moods.filter(k=>MOOD_FOOD.includes(k)):[];
  const cafeM=typeof MOOD_CAFE!=="undefined"?moods.filter(k=>MOOD_CAFE.includes(k)):[];
  const picks=typeof picksNow==="function"?picksNow():[];
  // 먹고 싶은 것을 말했으면 '음식'(카페) 관심사는 그 음식으로 대신 봄
  const ints=(a.interests||[]).filter(k=>!(k==="food"&&foodM.length)&&!(k==="cafe"&&cafeM.length));
  if(!ints.length&&!foodM.length&&!cafeM.length)return null;
  const want=a.want||[],hit=[],extra=[];
  for(const p of r.chosen){
    const key=p.moodKey||p.id,tags=p.tags||[];
    const isFood=tags.includes("food")||p.meal,isCafe=tags.includes("cafe");
    const ok=want.includes(p.id)||(p.wantBoost||0)>0||picks.includes(key)
      ||(foodM.length&&isFood&&moodHit(key,foodM).score>0)
      ||(cafeM.length&&isCafe&&moodHit(key,cafeM).score>0)
      ||tags.some(g=>ints.includes(g));
    (ok?hit:extra).push(p);
  }
  const what=fillWords([...new Set([...foodM,...cafeM])],ints,r.chosen);
  const nm=p=>p.name[L]||p.name.en||p.name.ko;
  return {hit:hit.map(nm),extra:extra.map(nm),what};
}

/* 안내 문구에 넣을 말: 손님이 AI 질문 칸에 실제로 쓴 말만 (2026-12-03 사용자 요청)
   "국밥이랑 에그타르트" → "국밥·에그타르트" (태그 이름 "국밥·해장·한식·디저트·빵"을 늘어놓지 않음)
   - 먹고 싶은 것은 16c의 MOOD_KW, 관심사는 07-ai.js의 KW.interests 단어 중 글에 나온 부분을 글에 나온 순서대로
   - 겹치는 말은 긴 것 하나만 ("에그타르트" 안의 "타르트"는 빼고, "국밥"이 국밥·한식 둘 다에 걸려도 한 번)
   - 글에서 못 찾은 것(질문 화면에서 고른 관심사)은 관심사 이름으로. 아무것도 못 찾으면 태그 이름으로 */
function fillWords(moods,ints,rChosen=[]){
  const m=state.aiMood,raw=m&&m.text&&m.text===(state.aiText||"").trim()?m.text:"";
  const low=raw.toLowerCase(),found=[];
  const scan=list=>{for(const w of list||[]){
    if(w instanceof RegExp){
      const re=new RegExp(w.source,w.flags.replace("g","")+"g");let x;
      while((x=re.exec(low))){const pre=(x[1]||"").length,post=(x[2]||"").length,s=x.index+pre,e=x.index+x[0].length-post;
        if(e>s)found.push([s,e]);if(!x[0].length)re.lastIndex++}
    }else{const k=String(w).toLowerCase().trim();if(!k)continue;let i=low.indexOf(k);while(i>=0){found.push([i,i+k.length]);i=low.indexOf(k,i+1)}}
  }};
  if(raw){
    for(const k of moods)scan(typeof MOOD_KW!=="undefined"?MOOD_KW[k]:null);
    for(const k of ints)scan(typeof KW!=="undefined"?KW.interests[k]:null);
    // 콕 집어 쓴 가게·장소 이름("미피카페")은 통째로 → 그 안의 "카페"만 떼어 보여 주지 않음 (긴 말이 먼저 차지)
    // 원한 곳만 (빼 달라는 "흰여울"은 안 넣음): 콕 집은 코스 장소(state.a.want, 짧은 이름 VISIT_ALIAS 포함) + 콕 집은 맛집(wantBoost)
    const names=[],A=typeof VISIT_ALIAS!=="undefined"?VISIT_ALIAS:{};
    for(const id of (state.a&&state.a.want)||[]){
      const p=PLACES.find(x=>x.id===id);
      if(p)for(const n of Object.values(p.name||{})){const k=String(n).split(/[(（]/)[0].trim();names.push(k,k.split(/\s+/)[0])} // 첫 낱말도 ("모모스커피 영도 로스터리" → "모모스커피")
      names.push(...(A[id]||[]));
    }
    for(const p of rChosen)if((p.wantBoost||0)>0&&p.moodKey)names.push(p.moodKey,p.moodKey.replace(/\s*(영도본점|영도점|본점|부산|영도)$/,""),...(A[p.moodKey]||[]));
    scan(names.filter(n=>n&&n.replace(/\s/g,"").length>1));
  }
  // 긴 말 먼저 차지, 겹치면 버림 → 글 순서로
  found.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])||a[0]-b[0]);
  const took=[];
  for(const f of found)if(!took.some(t=>f[0]<t[1]&&t[0]<f[1]))took.push(f);
  took.sort((a,b)=>a[0]-b[0]);
  // "회 먹"·"회먹"(MOOD_KW의 찾는 말) → "회"
  const words=[...new Set(took.map(([s,e])=>raw.slice(s,e).replace(/\s*(도 )?먹$/,"").trim()).filter(Boolean))];
  // 글에 안 나온 관심사(질문 화면에서 고른 것)는 이름으로 덧붙임
  const I=t().int||{};
  const inText=k=>raw&&typeof KW!=="undefined"&&(KW.interests[k]||[]).some(w=>low.includes(String(w).toLowerCase()));
  for(const k of ints)if(!inText(k)&&I[k])words.push(I[k]);
  if(words.length)return words.join("·");
  const T=typeof moodT==="function"?moodT():{};
  return moods.map(k=>T[k]).concat(ints.map(k=>I[k])).filter(Boolean).join("·");
}

function showFillPopup(r,onDone){
  const f=fillSplit(r);
  const fill=!!(f&&f.extra.length&&f.what);
  // 말한 음식의 가게가 코스 시간에 문을 안 열어 못 넣었으면 그 안내도 이 팝업에 (js/16c-custom-mood.js moodLateInfo, 2026-12-07 사용자 요청)
  // 시간 채움 안내가 없어도 이 안내만으로 팝업을 띄움
  const late=typeof moodLateInfo==="function"?moodLateInfo(r):null;
  if(!fill&&!late){onDone();return}
  const P=FILLT[state.lang]||FILLT.en;
  const closedNote=(typeof halalNote==="function"&&halalNote())||(typeof moodClosedNote==="function"?moodClosedNote():"");
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="fill-t" aria-describedby="${late?"fill-late ":""}${fill?"fill-p":""}">
    <div class="qhead"><h2 id="fill-t">${fill?`🧭 ${esc(P.h)}`:`⏰ ${esc(P.lateH)}`}</h2>
    ${late?`<p id="fill-late">${esc(late.text)}</p>`:""}
    ${fill?`<p id="fill-p"><b>${esc(f.hit.length?P.hit(f.what,f.hit.join(", ")):P.none(f.what))}</b>${!f.hit.length&&closedNote?`<br>${esc(closedNote)}`:""}<br>${esc(P.extra(f.extra.join(", ")))}</p>`:""}
    <p class="muted">${esc(P.tip)}</p>
    ${late&&late.alt?`<button class="btn ghost late-alt" type="button" data-late-alt>${esc(moodLateAltLabel(late.alt))}</button>`:""}</div>
    <div class="pm-act"><button class="btn" type="button" data-fill="ok">${esc(P.ok)}</button></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const shut=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove()};
  const close=()=>{shut();onDone()};
  // 다른 코스 보기: 코스 길이 제한을 풀고(출항 2시간 전까지) 다시 짬. 새 코스로 다시 그리면 팝업 순서도 처음부터
  const alt=()=>{shut();state.a.hours=null;render()};
  const onKey=e=>{
    if(e.key==="Enter"&&document.activeElement?.closest?.("[data-late-alt]")){e.preventDefault();alt();return}
    if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();close()}
  };
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target.closest("[data-late-alt]"))return alt();if(e.target===m||e.target.closest("[data-fill]"))close()};
  m.querySelector('[data-fill="ok"]').focus();
}

// 12-result.js가 결과를 그린 뒤 부르는 여유 시간 팝업 앞에 끼움
const showSparePopupBase=showSparePopup;
showSparePopup=function(r){
  if(!r||r.none||r.custom||state.route||document.querySelector(".pmodal"))return showSparePopupBase(r);
  const a=state.a||{};
  const key=JSON.stringify([r.c.id,state.cdate,a.comp,a.care,a.interests,a.hours,a.want,state.aiText||""]);
  if(state.fillKey===key)return showSparePopupBase(r);
  state.fillKey=key;
  showFillPopup(r,()=>showSparePopupBase(r));
};
