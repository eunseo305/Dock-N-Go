/* ✨ AI 가이드: AI 기항지 팀 대화창에서 GPT·Claude·Gemini처럼 아무거나 물어보기
   담당: ③ AI·동선 (2026-12-09 사용자 요청: "관광객들이 AI를 GPT·클로드·제미나이처럼 활용할 수 있게")
   - 일정을 바꾸는 말(비·피곤·배고픔·빼기·넣기·일찍 복귀)은 지금처럼 팀(js/18-team.js)이 일정을 다시 짬
   - 그 밖의 말("영도는 어떤 곳이에요?", "'계산해 주세요'를 한국어로?", "이 메뉴 뭐예요?", "환전은 어디서?")은
     teamAnswer가 "free"를 돌려주고, 여기 teamFree가 AI 중계 서버(worker/)의 /ask 에 앞 대화와 함께 보내 답을 받음
   - 답은 글자가 오는 대로 바로 보여 줌(스트리밍). 서버가 꺼져 있거나 한도를 넘으면 예전 안내(T.huh)를 보여 줌
   - 손님 일정·배 시간·지금 시각·영도 장소·맛집 목록을 같이 보내서, 영도에 맞게·승선 시간을 지키게 답함
   붙이는 법: index.html 에서 18b-team-chat.js 바로 아래 */

const ASK_URL=TEAM_URL.replace(/chat$/,"ask");
const ASK_HISTORY=12; // 앞 대화 몇 개까지 같이 보낼지 (서버도 12개까지만 받음)
const ASK_WAIT=30000; // 첫 글자가 이만큼(ms) 안 오면 그만둠

TEAM_IC.ai="✨";
const ASK_T={
 ko:{who:"AI 가이드",sub:"여행 중에 생긴 일을 말해 주면 배 시간에 맞춰 일정을 다시 짜 드려요. 영도·한국에 대해 궁금한 건 무엇이든 물어보세요.",ph:"무엇이든 물어보세요 (예: 영도는 어떤 곳이에요?)",
  chips:["분위기 좋은 카페 추천해 주세요","기념품은 어디서 사요?","흰여울문화마을은 어떻게 가요?"]},
 en:{who:"AI guide",sub:"Tell us what's happening and we'll rework your day around your ship. Or ask anything about Yeongdo and Korea.",ph:"Ask anything (e.g. What is Yeongdo known for?)",
  chips:["Recommend a nice café","Where's a good souvenir shop?","How do I get to Huinnyeoul Village?"]},
 ja:{who:"AIガイド",sub:"旅行中のできごとを話すと、船の時間に合わせて日程を組み直します。影島や韓国について何でも聞いてください。",ph:"何でも聞いてください（例：影島はどんな所？）",
  chips:["おすすめのカフェを教えて","お土産はどこで買えますか？","白瀬文化村へはどう行きますか？"]},
 zh:{who:"AI向导",sub:"告诉我们旅途中发生的事，我们会按船的时间重新安排行程。关于影岛和韩国的任何问题都可以问。",ph:"随便问（例：影岛有什么特色？）",
  chips:["推荐一家咖啡馆","哪里可以买纪念品？","怎么去白滩文化村？"]}
};
// 대화창 문구에 AI 가이드를 더함: 이름·설명·입력칸 안내·추천 질문
for(const [l,a] of Object.entries(ASK_T))if(TEAMT[l]){
  const T=TEAMT[l];T.who.ai=a.who;T.sub=a.sub;T.ph=a.ph;T.chips=[...T.chips,...a.chips];
}

// 간단한 Markdown만 보여 줌: **굵게**, "- " 목록, 줄바꿈. 먼저 esc 해서 AI 글이 HTML로 들어가지 않게
function askHTML(txt){
  const lines=esc(String(txt||"")).replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").split("\n");
  let out="",ul=false;
  for(const ln of lines){
    const m=/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(ln);
    if(m){if(!ul){out+="<ul>";ul=true}out+=`<li>${m[1]}</li>`;continue}
    if(ul){out+="</ul>";ul=false}
    out+=ln.trim()?`<p>${ln}</p>`:"";
  }
  return out+(ul?"</ul>":"");
}
// 앞 대화 → [{role, content}]. 팀 답(여러 단계)은 한 덩어리로 합침
function askHistory(tm){
  const out=[];
  for(const m of tm.log){
    if(m.me){out.push({role:"user",content:m.me});continue}
    // 앞 답은 300자까지만 (AI 한도를 아낌, 2026-12-09)
    const txt=(m.steps||[]).map(s=>s.txt).filter(Boolean).join("\n").slice(0,300);
    if(!txt)continue;
    const last=out[out.length-1];
    if(last&&last.role==="assistant")last.content+="\n"+txt;else out.push({role:"assistant",content:txt});
  }
  return out.slice(-ASK_HISTORY);
}
/* 영업시간 목록 (2026-12-09 사용자 요청: "카페 몇 시에 열어요?" → 정보를 찾아서 알려 주기)
   영업시간을 물을 때만 보냄(글이 길어 AI 무료 한도를 많이 씀). 앱이 아는 시간만 넘기고, AI는 이 목록에 없는 시간은 모른다고 답함
   순서: 오늘 일정에 있는 곳 → 글에 이름이 나온 곳 → 나머지 (서버가 80개까지만 받음) */
const ASK_HOURS_MAX=80;
const ASK_DAY={ko:"일월화수목금토",ja:"日月火水木金土",zh:"日一二三四五六",en:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]};
function askHours(raw){
  const L=state.lang,r=lastR,inPlan=new Set((r?.chosen||[]).map(p=>p.id));
  let named=new Set();try{named=new Set(teamNames(raw).map(x=>x.id))}catch(e){}
  const day=i=>(ASK_DAY[L]||ASK_DAY.en)[i];
  const H=(FT[L]||FT.en).hr;
  const rows=[];
  for(const p of PLACES){
    if(p.out)continue;
    const hr=p.open!=null&&p.close!=null?`${hmD(p.open)}~${hmD(p.close)}`:"?";
    const off=(p.closed||[]).length?` · ${H.off} ${p.closed.map(day).join(",")}`+(typeof foodCruiseDate==="function"&&p.closed.includes(foodCruiseDate().getDay())?` · ${H.today}`:""):"";
    rows.push({id:p.id,txt:`${teamName(p)}: ${hr}${off}`});
  }
  for(const f of FOOD){
    const offToday=typeof foodOffOn==="function"&&foodOffOn(f.off)?` · ${H.today}`:""; // 크루즈 날짜에 쉬는 가게 (js/11b-food-off.js)
    rows.push({id:foodPid(f),txt:`${foodNameL(f,L)} (${(FT[L]||FT.en).cat[f.c]||f.c}): ${foodHoursText(f,L)||"?"}${offToday}`});
  }
  const rank=x=>inPlan.has(x.id)?0:named.has(x.id)?1:2;
  return rows.sort((a,b)=>rank(a)-rank(b)).slice(0,ASK_HOURS_MAX).map(x=>(inPlan.has(x.id)?"* ":"")+x.txt);
}
// AI에게 함께 보내는 손님 상황 (글만. 서버가 길이를 다시 자름)
function askCtx(tm,raw){
  const L=state.lang,r=lastR,ctx={};
  try{
    const now=typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;
    if(now!=null&&now>=0&&now<2880)ctx.now=hmD(now);
    if(r){
      ctx.ship=r.c?.name||"";ctx.back=hmD(teamLimit());ctx.dep=r.c?hmD(r.c.dep):"";
      ctx.plan=(r.sim?.stops||[]).map(x=>`${hmD(x.at)} ${teamName(x.p)} (${t().modes[x.lg.mode]} ${x.lg.min}${t().min})`); // 괄호 = 앞 장소에서 오는 방법·시간
      if(typeof teamWxCtx==="function")ctx.weather=teamWxCtx(); // 예보 (js/18j-team-info.js)
      const here=tm.here!=="T"&&r.chosen.find(p=>p.id===tm.here);
      ctx.here=tm.hereOff?.said||(here?teamName(here):teamT().atT);
    }
    ctx.places=PLACES.filter(p=>!p.out).map(teamName).filter(Boolean);
    if(state.cdate){const d=new Date(state.cdate+"T00:00");if(!isNaN(d))ctx.today=`${state.cdate} (${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]})`}
    if(tm.spareAsk)ctx.spare=tm.spareAsk; // ⏰ 남은 시간에 다녀올 수 있는 곳 (js/18e-team-spare.js)
    if(typeof TEAM_HOURS_Q!=="undefined"&&TEAM_HOURS_Q.test(raw||""))ctx.hours=askHours(raw); // 영업시간 질문일 때만
    ctx.foods=FOOD.slice(0,50).map(f=>`${foodNameL(f,L)} | ${(FT[L]||FT.en||FT.ko).cat[f.c]||f.c}`);
  }catch(e){console.warn("[ask] 상황을 다 모으지 못함",e)}
  return ctx;
}
// 조각 하나의 글. 숫자만 든 조각은 response가 글자가 아니라 숫자(17)로 와서 "17:30"이 ":30"이 됐음 → 원래 글자(choices)를 먼저 씀 ("00"이 0이 되지 않게, 2026-12-17)
function askChunk(j){
  const c=j?.choices?.[0]?.delta?.content;if(typeof c==="string")return c;
  return typeof j?.response==="string"||typeof j?.response==="number"?String(j.response):"";
}
// Workers AI 스트림(SSE: data: {"response":"글"} … data: [DONE])을 읽으며 onText(지금까지 글)를 부름
async function askStream(body,onText){
  const ctl=new AbortController();let tmr=setTimeout(()=>ctl.abort(),ASK_WAIT);
  try{
    const r=await fetch(ASK_URL,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,body:JSON.stringify(body)});
    if(!r.ok||!r.body){console.warn("[ask] AI 가이드 답을 못 받음:",r.status);return null}
    const rd=r.body.getReader(),dec=new TextDecoder();let buf="",txt="";
    for(;;){
      const {done,value}=await rd.read();if(done)break;
      clearTimeout(tmr);tmr=setTimeout(()=>ctl.abort(),ASK_WAIT); // 글이 오는 동안은 기다림
      buf+=dec.decode(value,{stream:true});
      const lines=buf.split("\n");buf=lines.pop();
      for(const ln of lines){
        const d=ln.replace(/^data:\s?/,"").trim();
        if(!ln.startsWith("data:")||!d||d==="[DONE]")continue;
        try{const j=JSON.parse(d);const c=askChunk(j);if(c){txt+=c;onText(txt)}}catch(e){}
      }
    }
    return txt.trim()||null;
  }catch(e){console.warn("[ask] AI 가이드에 연결하지 못함:",e&&e.name==="AbortError"?"답 없음":e&&e.message||e);return null}
  finally{clearTimeout(tmr)}
}
async function teamFree(tm,raw){
  const spare=!!tm.spareAsk; // ⏰ 남은 시간 추천: AI가 안 되면 카드만 남기고 "모르는 말" 안내는 하지 않음
  const T=teamT(),st={who:"ai",txt:"",html:'<span class="ask-dots" aria-label="…"><i></i><i></i><i></i></span>'};
  // 남은 시간 추천이면 AI 설명을 카드 위(같은 덩어리)에 넣음 (js/18e-team-spare.js)
  const host=spare?[...tm.log].reverse().find(m=>m.spare):null;
  if(host)host.steps.push(st);else tm.log.push({steps:[st]});
  tm.busy=true;tm.streaming=true;teamDraw();
  let drawT=0;
  const txt=await askStream({messages:askHistory(tm),lang:state.lang,ctx:askCtx(tm,raw)},t=>{
    st.txt=t;st.html=askHTML(t);
    if(!drawT)drawT=requestAnimationFrame(()=>{drawT=0;if(state.team===tm)teamDraw()}); // 글자마다 다시 그리지 않게 한 화면에 한 번
  });
  if(drawT)cancelAnimationFrame(drawT);
  tm.busy=false;tm.streaming=false;tm.spareAsk=null;
  if(state.team!==tm)return; // 기다리는 동안 처음으로 돌아갔거나 배를 바꿈
  if(txt){st.txt=txt;st.html=askHTML(txt)}
  else if(spare){if(host)host.steps=host.steps.filter(x=>x!==st);else{const i=tm.log.findIndex(m=>m.steps?.includes(st));if(i>=0)tm.log.splice(i,1)}}
  else{st.who="lead";st.txt=typeof infoOffline==="function"?infoOffline(raw):T.huh;st.html=null} // AI 가이드가 안 되면 앱이 아는 것만 (js/18j-team-info.js)
  teamDraw();
}

(function injectAskCSS(){
  const s=document.createElement("style");
  s.textContent=`.team-st.ai{background:var(--paper);border:1px solid var(--line)}
.team-st.ai span p{margin:0 0 6px}.team-st.ai span p:last-child{margin-bottom:0}
.team-st.ai span ul{margin:2px 0 6px;padding-left:20px}.team-st.ai span li{margin:2px 0}
.ask-dots{display:inline-flex;gap:4px;padding:6px 0}.ask-dots i{width:6px;height:6px;border-radius:50%;background:var(--muted);animation:askDot 1s infinite ease-in-out}
.ask-dots i:nth-child(2){animation-delay:.15s}.ask-dots i:nth-child(3){animation-delay:.3s}
@keyframes askDot{0%,80%,100%{opacity:.25}40%{opacity:1}}
@media (prefers-reduced-motion:reduce){.ask-dots i{animation:none;opacity:.6}}`;
  document.head.appendChild(s);
})();
