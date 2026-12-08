/* "AI 기항지 팀" 문구(한·영·일·중)와 대화 화면: 결과 화면의 "AI 팀" 버튼 + 대화 상자
   담당: ② 화면 (계산은 js/18-team.js) */

const TEAMT={
ko:{fab:"AI 팀",fabAria:"AI 팀에게 말하기",h:"AI 기항지 팀",sub:"여행 중에 생긴 일을 말해 주세요. 배 시간에 맞춰 남은 일정을 다시 짜 드려요.",here:"지금 어디예요?",atT:"크루즈터미널 (출발 전)",ph:"예: 비 오고 다리 아파요",send:"보내기",close:"닫기",busy:"팀이 의논하고 있어요…",
 chips:["비 오고 다리 아파요","배고파요","일찍 돌아가고 싶어요","몇 시까지 돌아가야 해요?"],
 who:{lead:"총괄",field:"현장 상황",food:"맛집·쉼터",guard:"귀항 지킴이"},byAI:"AI가 읽음",byWord:"단어로 읽음",
 read:l=>`이렇게 이해했어요: ${l.join(", ")}`,wx:{rain:"비가 와요",cold:"춥고 바람이 불어요",hot:"더워요",sun:"날씨가 괜찮아졌어요"},tired:"걷기 힘들어요",hurry:"일찍 돌아가기",need:{cafe:"쉴 곳",food:"먹을 곳"},rm:n=>`${n} 빼기`,add:n=>`${n} 넣기`,
 why:{user:"요청",rain:"비",cold:"추위·바람",hot:"한낮 더위",stairs:"계단",time:"시간 부족",hours:"영업시간",early:"일찍 복귀"},
 drop:l=>`빼는 게 좋은 곳: ${l}`,keep:"남은 일정에 피해야 할 곳은 없어요.",no:l=>`지금 넣기 어려운 곳: ${l}`,
 found:(n,w)=>`여기 어때요? ${n} · ${w}`,way:(m,n)=>`${m} 약 ${n}분`,moved:n=>`일정에 있는 ${n}부터 먼저 가요.`,none:"조건에 맞는 곳을 찾지 못했어요.",
 cut:l=>`시간을 맞추려고 함께 빼는 곳: ${l}`,ok:(e,b,s)=>`${e}에 터미널 도착. 기한 ${b}까지 ${s} 남아서 괜찮아요.`,over:(e,b)=>`바로 돌아가도 ${e}에 도착해요. 기한은 ${b}이에요. 지금 터미널로 출발하세요!`,
 ask:"이렇게 바꿀까요?",yes:"이렇게 바꿀게요",nope:"그대로 둘게요",isNew:"새로",gone:"빠지는 곳",term:"크루즈터미널",
 done:"일정과 지도를 바꿨어요.",see:"일정 보기",undo:"되돌리기",undone:"이전 일정으로 되돌렸어요.",kept:"일정을 그대로 뒀어요.",same:"지금 일정 그대로 가도 좋아요. 바꾸지 않을게요.",
 stale:"그사이 일정이나 시간이 바뀌었어요. 한 번 더 말해 주세요.",huh:"아직 잘 모르는 말이에요. 날씨, 몸 상태, 먹고 싶은 것, 빼거나 넣을 곳을 말해 주세요.",time:(l,b)=>`마지막 장소에서 늦어도 ${l}에는 출발해서 ${b}까지 터미널에 돌아와야 해요.`,empty:"지금 갈 만한 곳이 남지 않아서 일정을 바꾸지 않았어요.",sos:"다쳤거나 위급하면 바로 119에 전화하세요. 통역이 필요하면 관광통역안내 1330에서 도와줘요."},
en:{fab:"AI team",fabAria:"Talk to the AI team",h:"AI shore team",sub:"Tell us what's happening. We'll rework the rest of your day around your ship's schedule.",here:"Where are you now?",atT:"Cruise terminal (not left yet)",ph:"e.g. It's raining and my legs hurt",send:"Send",close:"Close",busy:"The team is working on it…",
 chips:["It's raining and my legs hurt","I'm hungry","I want to go back early","What time must I be back?"],
 who:{lead:"Lead",field:"Conditions",food:"Food & rest",guard:"Ship-time guard"},byAI:"read by AI",byWord:"read by keywords",
 read:l=>`Here's what I understood: ${l.join(", ")}`,wx:{rain:"it's raining",cold:"it's cold or windy",hot:"it's hot",sun:"the weather is better"},tired:"walking is hard",hurry:"go back early",need:{cafe:"a place to rest",food:"a place to eat"},rm:n=>`remove ${n}`,add:n=>`add ${n}`,
 why:{user:"your request",rain:"rain",cold:"cold/wind",hot:"midday heat",stairs:"stairs",time:"not enough time",hours:"opening hours",early:"earlier return"},
 drop:l=>`Better to skip: ${l}`,keep:"Nothing left in your plan needs avoiding.",no:l=>`Can't add right now: ${l}`,
 found:(n,w)=>`How about ${n}? ${w}`,way:(m,n)=>`${m}, about ${n} min`,moved:n=>`Go to ${n} first; it's already in your plan.`,none:"I couldn't find a place that fits.",
 cut:l=>`Also skipped to stay on time: ${l}`,ok:(e,b,s)=>`Back at the terminal at ${e}, ${s} before the ${b} deadline. You're fine.`,over:(e,b)=>`Even going straight back, you'd arrive at ${e}. The deadline is ${b}. Leave for the terminal now!`,
 ask:"Change it like this?",yes:"Yes, change it",nope:"Keep my plan",isNew:"New",gone:"Removed",term:"Cruise terminal",
 done:"Your schedule and map are updated.",see:"See schedule",undo:"Undo",undone:"Your previous plan is back.",kept:"Your plan is unchanged.",same:"Your current plan still works, so I'll leave it.",
 stale:"Your plan or the time has changed since then. Please tell me again.",huh:"I didn't get that. Tell me about the weather, how you feel, what you'd like to eat, or a place to add or remove.",time:(l,b)=>`Leave your last stop by ${l} at the latest, to be back at the terminal by ${b}.`,empty:"That leaves nowhere suitable to go, so I haven't changed your plan.",sos:"If you're hurt or it's an emergency, call 119 now. For interpretation, call the 1330 Korea Travel Helpline."},
ja:{fab:"AIチーム",fabAria:"AIチームに話す",h:"AI寄港地チーム",sub:"旅の途中のことを話してください。船の時間に合わせて残りの日程を組み直します。",here:"今どこですか？",atT:"クルーズターミナル（出発前）",ph:"例：雨が降って足が痛いです",send:"送信",close:"閉じる",busy:"チームが相談しています…",
 chips:["雨が降って足が痛いです","お腹がすきました","早く戻りたいです","何時までに戻ればいい？"],
 who:{lead:"まとめ役",field:"現地状況",food:"グルメ・休憩",guard:"帰船の見張り"},byAI:"AIが読み取り",byWord:"単語で読み取り",
 read:l=>`このように理解しました：${l.join("、")}`,wx:{rain:"雨が降っている",cold:"寒い・風が強い",hot:"暑い",sun:"天気が良くなった"},tired:"歩くのがつらい",hurry:"早めに戻る",need:{cafe:"休める場所",food:"食事の場所"},rm:n=>`${n}を外す`,add:n=>`${n}を入れる`,
 why:{user:"ご希望",rain:"雨",cold:"寒さ・風",hot:"日中の暑さ",stairs:"階段",time:"時間不足",hours:"営業時間",early:"早めの帰着"},
 drop:l=>`外した方が良い場所：${l}`,keep:"残りの日程に避けるべき場所はありません。",no:l=>`今は入れにくい場所：${l}`,
 found:(n,w)=>`${n}はいかがですか？${w}`,way:(m,n)=>`${m} 約${n}分`,moved:n=>`日程にある${n}へ先に行きます。`,none:"条件に合う場所が見つかりませんでした。",
 cut:l=>`時間に合わせて一緒に外す場所：${l}`,ok:(e,b,s)=>`${e}にターミナル着。期限${b}まで${s}あるので大丈夫です。`,over:(e,b)=>`すぐ戻っても${e}着です。期限は${b}です。今すぐターミナルへ出発してください！`,
 ask:"このように変えますか？",yes:"変更する",nope:"そのままにする",isNew:"新規",gone:"外す場所",term:"クルーズターミナル",
 done:"日程と地図を変更しました。",see:"日程を見る",undo:"元に戻す",undone:"前の日程に戻しました。",kept:"日程はそのままです。",same:"今の日程のままで大丈夫です。変更しません。",
 stale:"その間に日程か時間が変わりました。もう一度話してください。",huh:"うまく理解できませんでした。天気、体調、食べたいもの、外したい・入れたい場所を教えてください。",time:(l,b)=>`最後の場所を遅くとも${l}に出発し、${b}までにターミナルへ戻ってください。`,empty:"行ける場所が残らないため、日程は変更していません。",sos:"けがや緊急の場合はすぐ119に電話してください。通訳が必要なら観光通訳案内1330へ。"},
zh:{fab:"AI团队",fabAria:"告诉AI团队",h:"AI岸上团队",sub:"告诉我们旅途中的情况，我们会按开船时间重新安排剩余行程。",here:"您现在在哪里？",atT:"邮轮码头（尚未出发）",ph:"例：下雨了，腿很疼",send:"发送",close:"关闭",busy:"团队正在商量…",
 chips:["下雨了，腿很疼","我饿了","我想早点回去","最晚几点要回来？"],
 who:{lead:"总负责",field:"现场情况",food:"美食·休息",guard:"返船守护"},byAI:"AI读取",byWord:"关键词读取",
 read:l=>`我的理解：${l.join("、")}`,wx:{rain:"正在下雨",cold:"寒冷有风",hot:"很热",sun:"天气好转"},tired:"走路吃力",hurry:"提早返回",need:{cafe:"休息的地方",food:"吃饭的地方"},rm:n=>`去掉${n}`,add:n=>`加入${n}`,
 why:{user:"您的要求",rain:"下雨",cold:"寒冷·大风",hot:"中午炎热",stairs:"台阶",time:"时间不足",hours:"营业时间",early:"提早返回"},
 drop:l=>`建议去掉：${l}`,keep:"剩余行程中没有需要避开的地方。",no:l=>`现在不便加入：${l}`,
 found:(n,w)=>`${n}怎么样？${w}`,way:(m,n)=>`${m}约${n}分钟`,moved:n=>`先去行程中的${n}。`,none:"没有找到符合条件的地方。",
 cut:l=>`为了赶上时间一并去掉：${l}`,ok:(e,b,s)=>`${e}回到码头，距期限${b}还有${s}，没问题。`,over:(e,b)=>`即使马上返回也要${e}才到，期限是${b}。请现在就出发回码头！`,
 ask:"要这样修改吗？",yes:"就这样改",nope:"保持不变",isNew:"新增",gone:"去掉的地方",term:"邮轮码头",
 done:"行程和地图已更新。",see:"查看行程",undo:"撤销",undone:"已恢复之前的行程。",kept:"行程保持不变。",same:"目前的行程可以照常进行，不做修改。",
 stale:"行程或时间已有变化，请再说一次。",huh:"我没有听懂。请告诉我天气、身体状况、想吃的东西，或想加入、去掉的地方。",time:(l,b)=>`请最晚${l}离开最后一站，${b}前回到码头。`,empty:"这样就没有合适的地方可去了，行程没有修改。",sos:"如果受伤或有紧急情况，请立即拨打119。需要翻译请拨打旅游咨询热线1330。"}
};
const teamT=()=>TEAMT[state.lang]||TEAMT.en;

(function injectTeamCSS(){
  const st=document.createElement("style");st.id="team-css";
  st.textContent=`
#teamFab .tf-ic{font-size:20px;line-height:1.2}
@media (min-width:720px){
#teamFab{position:fixed;left:calc(50% + 232px);top:50%;transform:translateY(-50%);width:80px;min-height:0;padding:9px 6px;border-radius:16px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12.5px;line-height:1.3;white-space:normal}
#teamFab .tf-s{display:none}
}
@media (max-width:719px){
#teamFab .tf-l{display:none}#teamFab .tf-ic{font-size:inherit}
.bar-inner:has(#teamFab){gap:8px;padding-top:8px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}
#actions .btn.teambar{flex:1 1 auto;min-height:44px;padding:8px 10px;font-size:14px;border-radius:13px;white-space:nowrap}
#actions #againBtn.teambar{background:#fff;color:var(--sea-deep);box-shadow:var(--shadow)}
}
@media (max-width:400px){.bar-inner:has(#teamFab){gap:5px;padding-left:10px;padding-right:10px}#actions .btn.teambar{padding:8px 6px;font-size:13px;letter-spacing:-.5px}}
.pm-box.teambox{gap:12px;height:min(85vh,700px);overflow:hidden}
.teambox h2{font-size:20px;margin:0}
.team-sub{margin:0}.team-sub[hidden]{display:none}
.team-hd{display:flex;justify-content:space-between;align-items:center}
.team-x{min-width:44px;min-height:44px;border:0;background:none;color:var(--muted);font-size:20px;cursor:pointer}
.team-here{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}
.team-here span{flex:none}
.team-here select{flex:1;min-width:0;min-height:44px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--paper);color:var(--ink);font:500 15px var(--body)}
.team-log{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px}
.team-log>*{flex:none}
.team-me{align-self:flex-end;max-width:85%;padding:10px 14px;border-radius:16px 16px 4px 16px;background:var(--sea);color:#fff}
.team-st{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;background:var(--tint);font-size:14.5px;line-height:1.5}
.team-st b{font-size:13px}.team-st b small{font-weight:500;color:var(--muted)}
.team-st.urgent{background:#fdecec;color:#a31515;font-weight:700}
.team-prop{border:2px solid var(--sea);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:14.5px}
.team-prop ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.team-prop li{display:flex;gap:8px;align-items:baseline}.team-prop time{font-weight:700;font-variant-numeric:tabular-nums}
.team-prop i{font-style:normal;font-size:12px;color:var(--muted);white-space:nowrap}.team-prop i.new{font-weight:700;color:var(--sea)}
.team-act{display:flex;gap:8px}.team-act .btn{flex:1;min-height:44px;font-size:15px;padding:8px 10px}
.team-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:none}
.team-chips button{flex:none;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:20px;background:var(--paper);color:var(--ink);font:500 14px var(--body);cursor:pointer}
.team-in{display:flex;gap:8px}
.team-in input{flex:1;min-width:0;min-height:48px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--paper);color:var(--ink);font:500 16px var(--body)}
.team-in .btn{flex:none;width:auto;min-height:48px;padding:0 18px}`;
  document.head.appendChild(st);
})();

const TEAM_IC={lead:"🧭",field:"🌦",food:"🍜",guard:"⏰"};
let teamBox=null,teamClose=null;
const teamRender=()=>renderResult(document.getElementById("screen"),document.getElementById("actions"));

async function teamSend(raw){
  raw=String(raw||"").trim();const tm=teamState();
  if(!raw||tm.busy||!lastR)return;
  tm.prop=null;tm.busy=true;tm.log.push({me:raw});teamDraw();
  const loc=teamRead(raw),ai=loc.sos?null:await teamAI(raw,lastR.chosen);
  tm.busy=false;
  if(state.team!==tm)return; // 기다리는 동안 처음으로 돌아갔거나 배를 바꿈
  try{teamAnswer(tm,teamMerge(loc,ai),!!ai)}
  catch(e){console.error("[team]",e);tm.log.push({steps:[{who:"lead",txt:teamT().huh}]})}
  teamDraw();
}

function teamPropHTML(p,T){
  const row=(at,name,mode,isNew)=>`<li><time>${hmD(at)}</time><span>${esc(name)}</span>${isNew?`<i class="new">${esc(T.isNew)}</i>`:""}<i>${esc(t().modes[mode])}</i></li>`;
  return `<div class="team-prop"><b>${esc(T.ask)}</b><ul>${p.rows.map(x=>row(x.at,x.name,x.mode,x.isNew)).join("")}${row(p.end,T.term,p.backMode)}</ul>
    ${p.gone.length?`<span class="muted">${esc(T.gone)}: <del>${esc(p.gone.join(", "))}</del></span>`:""}
    <div class="team-act"><button type="button" class="btn ghost" data-team="no">${esc(T.nope)}</button><button type="button" class="btn" data-team="yes">${esc(T.yes)}</button></div></div>`;
}
function teamDraw(){
  if(!teamBox)return;
  const tm=teamState(),T=teamT(),log=teamBox.querySelector(".team-log"),sel=teamBox.querySelector("select");
  if(tm.here!=="T"&&!lastR.chosen.some(p=>p.id===tm.here))tm.here="T";
  sel.innerHTML=`<option value="T">${esc(T.atT)}</option>`+lastR.chosen.map((p,i)=>`<option value="${p.id}">${i+1}. ${esc(teamName(p))}</option>`).join("");
  sel.value=tm.here;sel.disabled=tm.busy;
  log.innerHTML=tm.log.map((m,i)=>{
    if(m.me)return `<div class="team-me">${esc(m.me)}</div>`;
    return m.steps.map(s=>`<div class="team-st${m.urgent?" urgent":""}"><b>${TEAM_IC[s.who]} ${esc(T.who[s.who])}${s.tag?` <small>· ${esc(s.tag)}</small>`:""}</b><span>${esc(s.txt)}</span></div>`).join("")
      +(m.prop&&m.prop===tm.prop?teamPropHTML(m.prop,T):"")
      +(m.done&&i===tm.log.length-1?`<div class="team-act"><button type="button" class="btn ghost" data-team="undo">${esc(T.undo)}</button><button type="button" class="btn" data-team="see">${esc(T.see)}</button></div>`:"");
  }).join("")+(tm.busy?`<p class="muted">${esc(T.busy)}</p>`:"");
  teamBox.querySelectorAll("[data-say],[data-team=send]").forEach(b=>{b.disabled=tm.busy});
  // 팀이 의논한 답은 손님 말부터 차례로 읽게, 짧은 답은 맨 아래로
  const me=[...log.querySelectorAll(".team-me")].pop(),end=tm.log[tm.log.length-1];
  teamBox.querySelector(".team-sub").hidden=!!tm.log.length; // 대화가 시작되면 설명을 접어 자리를 넓힘
  log.scrollTop=me&&end?.steps?.length>1?me.offsetTop-log.offsetTop:log.scrollHeight;
}
function teamOpen(){
  if(teamBox||!lastR||document.querySelector(".pmodal"))return;
  const T=teamT(),m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box teambox" role="dialog" aria-modal="true" aria-labelledby="team-t">
    <div class="team-hd"><h2 id="team-t">${esc(T.h)}</h2><button type="button" class="team-x" data-team="close" aria-label="${esc(T.close)}">✕</button></div>
    <p class="muted team-sub">${esc(T.sub)}</p>
    <label class="team-here"><span>📍 ${esc(T.here)}</span><select></select></label>
    <div class="team-log" role="log" aria-live="polite" tabindex="0" aria-label="${esc(T.h)}"></div>
    <div class="team-chips">${T.chips.map(c=>`<button type="button" data-say="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <form class="team-in"><input maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="${esc(T.ph)}" aria-label="${esc(T.ph)}"><button class="btn" data-team="send">${esc(T.send)}</button></form></div>`;
  document.body.appendChild(m);teamBox=m;
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const onKey=e=>{if(e.key==="Escape")teamClose()};
  document.addEventListener("keydown",onKey);
  teamClose=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();teamBox=teamClose=null;document.getElementById("teamFab")?.focus({preventScroll:true})};
  const inp=m.querySelector("input"),tell=txt=>{teamState().log.push({steps:[{who:"lead",txt}]});teamDraw()};
  m.querySelector("select").onchange=e=>{const tm=teamState();tm.here=e.target.value;tm.prop=null;teamDraw()};
  m.querySelector("form").onsubmit=e=>{e.preventDefault();if(teamState().busy||!inp.value.trim())return;const v=inp.value;inp.value="";teamSend(v)};
  m.onclick=e=>{
    if(e.target===m)return teamClose();
    const s=e.target.closest("[data-say]");if(s)return void teamSend(s.dataset.say);
    const a=e.target.closest("[data-team]")?.dataset.team,tm=teamState(),T2=teamT();
    if(a==="close")teamClose();
    else if(a==="no"){tm.prop=null;tell(T2.kept)}
    else if(a==="yes"){
      const p=tm.prop;tm.prop=null;
      if(!p||!teamApply(p))return tell(T2.stale);
      teamRender();tm.log.push({steps:[{who:"lead",txt:T2.done}],done:true});teamDraw();
    }
    else if(a==="undo"){if(teamUndo()){teamRender();tell(T2.undone)}else tell(T2.stale)}
    else if(a==="see"){teamClose();state.resTab="tl";teamRender();document.getElementById("rtabs")?.scrollIntoView({block:"start"})}
  };
  teamDraw();inp.focus();
}
/* 버튼 자리 (위 CSS가 화면 폭으로 나눔)
   - 넓은 화면(720px 이상): 앱 오른쪽 빈 공간에 떠서 스크롤을 따라옴 (2026-12-08 사용자 요청)
   - 좁은 화면(휴대폰): 옆에 빈 공간이 없어서 맨 아래 버튼 줄 (이전 · 처음부터 · 후기 · AI 팀)
   2026-12-08 사용자 요청: 화면 위에 떠 있는 버튼이 지도와 내용을 가렸음 → 버튼 줄 안으로 옮김
   여행 중에 가장 자주 누를 버튼이라 휴대폰 버튼 줄에서는 AI 팀만 파란색, 처음부터는 흰색 */
{
  const rr=renderResult;
  renderResult=function(s,a){
    rr(s,a);
    const T=teamT(),b=document.createElement("button");
    b.type="button";b.id="teamFab";b.className="btn";b.innerHTML=`<span class="tf-ic" aria-hidden="true">💬</span><span class="tf-l">${esc(T.fabAria)}</span><span class="tf-s"> ${esc(T.fab)}</span>`;b.setAttribute("aria-label",T.fabAria);b.onclick=teamOpen;
    a.append(b);
    a.querySelectorAll(".btn").forEach(x=>x.classList.add("teambar"));
  };
  // 처음 화면으로 돌아가면 대화를 지움
  const rh=renderHome;
  renderHome=function(s,a){state.team=null;state.teamPin=null;rh(s,a)};
}
