/* ⏰ 남은 시간 맞춤 추천: "1시간 남았는데 뭐 하지?" → 지금 위치·승선 시각에 맞춰 다녀올 수 있는 곳을 골라 줌
   담당: ③ AI·동선 (2026-12-09 사용자 요청: AI 챗봇 기능 3번 "남은 시간 맞춤 추천")
   - 계산은 엔진이 함: 지금 있는 곳(js/18d-team-where.js) 다음 남은 일정 사이·뒤에 한 곳을 끼워 보고(teamEval),
     승선 기한(teamLimit)·영업시간·문 열 때까지 기다림(TEAM_WAIT_MAX)·날씨·계단(teamBlock)을 다 지키는 곳만 남김
   - 손님이 쓸 수 있는 시간을 말했으면("1시간", "30분") 그 시간 안에 다녀올 수 있는 곳만 (parseHours, js/07b-ai-hours.js)
   - 손님 관심사에 맞는 곳(score, js/09-engine.js) → 덜 걸리는 곳 순으로 3곳. 카드마다 "일정에 넣기" 버튼
     → 누르면 팀이 그곳을 넣은 일정을 제안함(teamBuild). "이렇게 바꿀게요"를 눌러야 바뀜
   - ✨ AI 가이드(js/18c-team-ask.js)는 이 목록 안에서만 어디가 왜 좋은지 말해 줌. AI가 안 되면 카드만 보여 줌
   붙이는 법: index.html 에서 18d-team-where.js 바로 아래 */
const SPARE_MAX=3;
// 남는 시간에 할 것을 묻는 말. 먹을 곳·카페·날씨 등 다른 말이 함께 있으면 팀이 원래대로 맡음 (teamAnswer의 got)
const TEAM_SPARE_Q=/뭐\s?(?:하지|할까|하면|할\s?수|해야|하고\s?놀)|뭘\s?(?:하지|할까|하면)|할\s?(?:만한|게|거)\s?(?:있|없|뭐|추천)|(?:갈|가\s?볼|볼|둘러\s?볼|놀)\s?만한|어디\s?(?:갈까|가지|가면|가 ?볼까|더)|(?:시간|남는 ?시간)\s?(?:보낼|때울|채울)|추천|심심|\bwhat (?:should|can|else (?:can|should)|to) (?:i|we)?\s?(?:do|see|visit)|\bwhat to do\b|things to do|anything (?:else )?to do|where (?:should|can|else) (?:i|we) go|\brecommend|\bsuggest|kill (?:some )?time|spare time|free time|何(?:を|か)?(?:しよう|しようか|したら|する|できる)|どこ(?:に|へ)?(?:行こう|行けば|行ったら)|おすすめ|暇|空き時間|做什么|干什么|去哪|推荐|有什么好玩|打发时间/i;
const SPARE_T={
 ko:{h:l=>`남은 시간에 다녀올 수 있는 곳 (터미널 복귀 기한 ${l})`,row:(at,x,b)=>`${at} 도착 · 일정 +${x} · 터미널 ${b}`,add:"일정에 넣기",none:(e,l)=>`지금 일정에 더 넣을 시간이 없어요. 터미널에 ${e} 도착, 기한은 ${l}이에요.`,noneCap:m=>`${m} 안에 다녀올 수 있는 곳을 찾지 못했어요.`,pick:n=>`${n} 넣기`},
 en:{h:l=>`Places you can fit in (back at the terminal by ${l})`,row:(at,x,b)=>`arrive ${at} · +${x} to your day · terminal ${b}`,add:"Add to plan",none:(e,l)=>`There's no time to add anything. You'll be back at the terminal at ${e}; the deadline is ${l}.`,noneCap:m=>`I couldn't find anywhere you can visit within ${m}.`,pick:n=>`add ${n}`},
 ja:{h:l=>`残り時間で行ける場所（ターミナル帰着 ${l}まで）`,row:(at,x,b)=>`${at}着・日程 +${x}・ターミナル ${b}`,add:"日程に入れる",none:(e,l)=>`今の日程にはもう入れる時間がありません。ターミナル着 ${e}、期限は${l}です。`,noneCap:m=>`${m}以内で行ける場所が見つかりませんでした。`,pick:n=>`${n}を追加`},
 zh:{h:l=>`剩余时间可以去的地方（${l}前回到码头）`,row:(at,x,b)=>`${at}到达 · 行程 +${x} · 回码头 ${b}`,add:"加入行程",none:(e,l)=>`现在的行程已经没有时间再加了。${e}回到码头，截止${l}。`,noneCap:m=>`没有找到${m}内能去的地方。`,pick:n=>`加入${n}`}
};
const spareT=()=>SPARE_T[state.lang]||SPARE_T.en;

/* 지금 일정에 한 곳을 더 넣을 수 있는 곳들. cap = 손님이 말한 쓸 수 있는 시간(분), 없으면 null
   → {list:[{p, at: 도착 시각, extra: 일정이 늘어나는 분, end: 터미널 도착}], base: 지금 일정의 터미널 도착, limit} */
// ok = 이 조건에 맞는 곳만 (js/18j-team-info.js "기념품 어디서 사?"). 없으면 모두
function teamSpareFind(tm,cap,ok){
  const r=lastR,k=r.chosen.findIndex(p=>p.id===tm.here),done=r.chosen.slice(0,k+1),left=r.chosen.slice(k+1);
  const opt={wx:tm.wx,tired:tm.tired,mob:tm.mob,remove:[],noCafe:!!tm.noCafe,dropCafe:!!tm.noCafe,allergy:teamAvoid(tm),noKinds:[],neg:[]};
  const trip=teamTrip(r,k),ev=v=>teamEval(done,v,trip,opt),limit=teamLimit(),base=ev(left).end;
  const used=new Set(r.chosen.map(p=>p.id)),list=[];
  for(const p of PLACES){
    if(ok&&!ok(p)||used.has(p.id)||p.out||!COORD[p.id]||(typeof isVisited==="function"&&isVisited(p.id))||teamBlock(p,opt)||(careOn()&&careNo(p))||teamClosed(p))continue;
    let best=null;
    for(let i=0;i<=left.length;i++){
      const e=ev([...left.slice(0,i),p,...left.slice(i)]);
      if(e.end>limit||e.bad.length||(e.wait[p.id]||0)>TEAM_WAIT_MAX)continue;
      if(!best||e.end<best.end)best={p,end:e.end,at:e.sim.stops.find(s=>s.p.id===p.id).at};
    }
    if(best&&(cap==null||best.end-base<=cap))list.push({...best,extra:Math.max(0,best.end-base)});
  }
  list.sort((a,b)=>score(b.p)-score(a.p)||a.extra-b.extra);
  return {list:list.slice(0,SPARE_MAX),base,limit};
}
// 남은 시간을 물으면: 카드를 대화에 남기고, AI 가이드가 이어서 설명하게 표시 (teamAnswer가 "free"를 돌려줌)
function teamSpareLog(tm,raw){
  const S=spareT(),L=state.lang;
  const cap=typeof parseHours==="function"?parseHours(raw):null;
  const {list,base,limit}=teamSpareFind(tm,cap);
  const dur=m=>fmtDur(m,L).trim()||"0"+t().min;
  const txt=list.length?S.h(hmD(limit)):cap!=null&&base<=limit?S.noneCap(dur(cap)):S.none(hmD(base),hmD(limit));
  tm.log.push({steps:[{who:"guard",txt}],spare:list.map(x=>({id:x.p.id,name:teamName(x.p),row:S.row(hmD(x.at),dur(x.extra),hmD(x.end)),d:(x.p.d&&(x.p.d[L]||x.p.d.en))||""}))});
  // AI 가이드에게 넘길 목록 (js/18c-team-ask.js askCtx). AI가 안 되면 카드만 남김
  tm.spareAsk=list.map(x=>`${teamName(x.p)} | ${S.row(hmD(x.at),dur(x.extra),hmD(x.end))} | ${(x.p.d&&(x.p.d.en||x.p.d[L]))||""}`);
}
function spareCardsHTML(m){
  const S=spareT();
  return m.spare?.length?`<div class="team-spare">${m.spare.map(x=>`<div class="sp-card"><div><b>${esc(x.name)}</b><span class="muted">${esc(x.row)}</span>${x.d?`<small>${esc(x.d)}</small>`:""}</div><button type="button" data-spare="${esc(x.id)}"${teamState().busy?" disabled":""}>${esc(S.add)}</button></div>`).join("")}</div>`:"";
}
// "일정에 넣기": 그곳을 넣은 일정을 팀이 제안함 (손님이 "○○ 넣어줘"라고 한 것과 같게)
// 2026-12-09: 정보 + "추가할까요?" 형식으로 이어짐 (js/18f-team-addask.js). 맛집(근처 카페·밥집 카드, js/18g-team-near.js)도
function teamSpareAdd(id){
  const tm=teamState();if(tm.busy||!lastR)return;
  const p=findPlace(id),f=typeof foodById==="function"?foodById(id):null;if(!p&&!f)return;
  const name=typeof addInfo==="function"?addInfo(id)[0]:p?teamName(p):foodNameL(f,state.lang);
  tm.log.push({me:spareT().pick(name)});
  const req={...teamRead(""),add:[id]};
  if(!(typeof teamAddAsk==="function"&&teamAddAsk(tm,req))){
    const b=teamBuild(req,tm.here);
    tm.prop=b.prop;
    tm.log.push({steps:teamShort(b.steps),prop:b.prop}); // 짧은 답 하나로 (js/18-team.js teamShort)
  }
  teamDraw();
}

(function injectSpareCSS(){
  const s=document.createElement("style");
  s.textContent=`.team-spare{display:flex;flex-direction:column;gap:8px}
.sp-card{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--paper);font-size:14.5px}
.sp-card>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.sp-card .muted{font-size:13px}.sp-card small{color:var(--muted);font-size:12.5px;line-height:1.4}
.sp-card button{flex:none;min-height:40px;padding:0 12px;border:1px solid var(--sea);border-radius:20px;background:#eef5fe;color:var(--sea);font:700 13.5px var(--body);cursor:pointer}
.sp-card button:disabled{opacity:.5;cursor:default}`;
  document.head.appendChild(s);
})();
