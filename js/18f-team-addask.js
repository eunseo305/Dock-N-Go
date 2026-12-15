/* 📌 "○○ 가고 싶어" → 그곳 정보(영업시간·소개·도착 시각)를 먼저 알려 주고 "일정에 추가할까요?"라고 물어봄
   담당: ③ AI·동선 (2026-12-09 사용자 요청: "모모스커피 가고싶어 하면 영업시간이랑 정보 알려주고 추가할까요? 라는 형식으로")
   - 한 곳만 말하고 다른 부탁(날씨·피곤·빼기 등)이 없을 때만. 그 밖에는 팀이 원래대로 일정 전체를 제안함
   - 넣을 수 있는지는 엔진이 계산함(teamBuild). 다른 곳을 빼야 넣을 수 있으면 무엇이 빠지는지 같이 물어봄
   - "추가할게요"를 누르면 바로 일정에 넣음(teamApply, js/18b-team-chat.js 의 data-team="yes"). 되돌리기도 그대로
   - 이미 일정에 있거나, 문을 닫았거나, 날씨·계단 때문에 어려우면 정보와 이유만 알려 줌 (AI를 부르지 않음)
   붙이는 법: index.html 에서 18e-team-spare.js 바로 아래 */
const ADD_T={
 ko:{hr:"영업",off:"휴무",no:"영업시간 정보 없음",today:"이날 휴무",when:(at,e,l)=>`넣으면 ${at} 도착 · 터미널 ${e} 도착 (기한 ${l})`,ask:"일정에 추가할까요?",askGone:g=>`${g}을(를) 빼야 넣을 수 있어요. 추가할까요?`,have:at=>`이미 일정에 있어요 (${at} 도착).`,yes:"추가할게요",nope:"괜찮아요",why:{rain:"비가 와서 지금은 권하지 않아요.",cold:"춥고 바람이 불어서 지금은 권하지 않아요.",hot:"한낮 더위 때문에 지금은 권하지 않아요.",stairs:"계단이 많아서 지금은 권하지 않아요.",hours:"그 시간에는 문을 닫아서 넣을 수 없어요.",time:"배 시간 안에 다녀올 수 없어서 넣을 수 없어요.",user:"말씀하신 조건에 맞지 않아서 넣지 않았어요."}},
 en:{hr:"Hours",off:"Closed",no:"No opening-hours info",today:"closed that day",when:(at,e,l)=>`If added: arrive ${at} · back at the terminal ${e} (deadline ${l})`,ask:"Add it to your plan?",askGone:g=>`To fit it in, ${g} would be dropped. Add it?`,have:at=>`It's already in your plan (arrive ${at}).`,yes:"Add it",nope:"No thanks",why:{rain:"It's raining, so I wouldn't go now.",cold:"It's cold and windy, so I wouldn't go now.",hot:"It's the midday heat, so I wouldn't go now.",stairs:"There are a lot of stairs, so I wouldn't go now.",hours:"It's closed at that time, so it can't be added.",time:"There isn't enough time before your ship, so it can't be added.",user:"It doesn't match what you told us, so I didn't add it."}},
 ja:{hr:"営業",off:"休み",no:"営業時間の情報なし",today:"この日は休み",when:(at,e,l)=>`入れると${at}着・ターミナル${e}着（期限${l}）`,ask:"日程に追加しますか？",askGone:g=>`${g}を外せば入れられます。追加しますか？`,have:at=>`すでに日程に入っています（${at}着）。`,yes:"追加する",nope:"やめておく",why:{rain:"雨なので今はおすすめしません。",cold:"寒くて風が強いので今はおすすめしません。",hot:"日中の暑さのため今はおすすめしません。",stairs:"階段が多いので今はおすすめしません。",hours:"その時間は閉まっているため入れられません。",time:"船の時間までに行って戻れないため入れられません。",user:"お聞きした条件に合わないため入れませんでした。"}},
 zh:{hr:"营业",off:"休息",no:"暂无营业时间信息",today:"当天休息",when:(at,e,l)=>`加入后${at}到达 · ${e}回到码头（期限${l}）`,ask:"要加入行程吗？",askGone:g=>`需要去掉${g}才能加入。要加入吗？`,have:at=>`已经在行程里了（${at}到达）。`,yes:"加入",nope:"不用了",why:{rain:"正在下雨，现在不推荐。",cold:"又冷风又大，现在不推荐。",hot:"正午太热，现在不推荐。",stairs:"台阶很多，现在不推荐。",hours:"那个时间不营业，无法加入。",time:"来不及在开船前往返，无法加入。",user:"不符合您说的条件，所以没有加入。"}}
};
const addT=()=>ADD_T[state.lang]||ADD_T.en;
const ADD_DAY={ko:"일월화수목금토",ja:"日月火水木金土",zh:"日一二三四五六",en:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]};

// 장소·가게 정보 → [이름, 영업시간 줄, 소개]
function addInfo(id){
  const L=state.lang,A=addT(),f=typeof foodById==="function"?foodById(id):null,p=findPlace(id);
  const name=p?teamName(p):f?foodNameL(f,L):id;
  let hr="";
  if(f)hr=foodHoursText(f,L)+(typeof foodOffOn==="function"&&foodOffOn(f.off)?` · ${A.today}`:"");
  else if(p&&p.open!=null&&p.close!=null){
    const day=i=>(ADD_DAY[L]||ADD_DAY.en)[i],cl=p.closed||[];
    hr=`${A.hr} ${hmD(p.open)}~${hmD(p.close)}`+(cl.length?` · ${A.off} ${cl.map(day).join(",")}`:"")
      +(cl.length&&typeof foodCruiseDate==="function"&&cl.includes(foodCruiseDate().getDay())?` · ${A.today}`:"");
  }
  const d=f?(typeof foodDescL==="function"?foodDescL(f,L):f.d):p&&p.d?(p.d[L]||p.d.en||""):"";
  return [name,hr||A.no,d];
}
// 한 곳만 넣어 달라는 말이면 정보 + "추가할까요?"로 답하고 true. 아니면 false (팀이 원래대로)
function teamAddAsk(tm,req){
  if(req.add.length!==1||req.wx||req.tired||req.play||(req.sights||[]).length||req.remove.length||req.hurry||req.dep||req.mob
    ||req.noCafe||req.noKinds.length||req.allergy?.length||req.neg.length)return false;
  const id=req.add[0],A=addT(),[name,hr,d]=addInfo(id);
  // 이름 속 "커피"·"어묵"으로 읽힌 카페·먹을 곳 찾기는 그 가게로 충분함
  const r2={...req,need:null,moods:[]};
  const head=`📌 ${name}\n🕘 ${hr}`+(d?`\n${d}`:"");
  const inPlan=lastR.sim.stops.find(s=>s.p.id===id);
  if(inPlan){tm.log.push({steps:[{who:"lead",txt:`${head}\n${A.have(hmD(inPlan.at))}`}]});return true}
  const b=teamBuild(r2,tm.here),row=b.prop?.rows.find(x=>x.isNew);
  if(!b.prop||!row){
    // 못 넣는 이유: 팀이 말한 이유(날씨·영업시간·시간) 중 그곳 이야기
    const p=findPlace(id)||(foodById(id)&&myFoodObj(foodById(id),state.lang));
    const why=p&&(teamBlock(p,{wx:tm.wx,tired:tm.tired,mob:tm.mob,remove:[],allergy:teamAvoid(tm,req),noKinds:[],neg:[]})||(teamClosed(p)?"hours":null))||"time";
    tm.log.push({steps:[{who:"lead",txt:`${head}\n${A.why[why]||A.why.time}`}]});
    return true;
  }
  tm.prop=b.prop;
  const q=b.prop.gone.length?A.askGone(b.prop.gone.join(", ")):A.ask;
  tm.log.push({steps:[{who:"lead",txt:`${head}\n${A.when(hmD(row.at),hmD(b.prop.end),hmD(teamLimit()))}\n${q}`}],prop:b.prop,ask:true});
  return true;
}
// "추가할까요?" 버튼 (일정표 카드 대신). 누르면 js/18b-team-chat.js 의 yes·no 처리를 그대로 씀
function addAskHTML(){
  const A=addT();
  return `<div class="team-act"><button type="button" class="btn ghost" data-team="no">${esc(A.nope)}</button><button type="button" class="btn" data-team="yes">${esc(A.yes)}</button></div>`;
}
