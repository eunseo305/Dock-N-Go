/* "AI 기항지 팀" 문구(한·영·일·중)와 대화 화면: 결과 화면에 떠 있는 작은 배(AI 팀 부르기) + 대화 상자
   담당: ② 화면 (계산은 js/18-team.js) */

const TEAMT={
ko:{fabAria:"AI 팀에게 말하기",tip:"AI 챗봇",warn:"AI 챗봇은 잘못된 정보를 줄 수 있어요. 배 시간·영업시간 같은 중요한 정보는 한 번 더 확인해 주세요.",h:"AI 기항지 팀",sub:"여행 중에 생긴 일을 말해 주세요. 배 시간에 맞춰 남은 일정을 다시 짜 드려요.",here:"지금 어디예요?",atT:"크루즈터미널 (출발 전)",ph:"예: 비 오고 다리 아파요",send:"보내기",close:"닫기",busy:"팀이 의논하고 있어요…",
 chips:["근처 맛집 추천해 주세요","오늘 날씨 어때요?","사진 찍기 좋은 곳은 어디예요?","몇 시까지 돌아가야 해요?"],
 who:{lead:"총괄",field:"현장 상황",food:"맛집·쉼터",guard:"귀항 지킴이"},byAI:"AI가 읽음",byWord:"단어로 읽음",
 read:l=>`이렇게 이해했어요: ${l.join(", ")}`,wx:{rain:"비가 와요",cold:"춥고 바람이 불어요",hot:"더워요",sun:"날씨가 괜찮아졌어요"},tired:"걷기 힘들어요",hurry:"일찍 돌아가기",need:{cafe:"쉴 곳",food:"먹을 곳"},rm:n=>`${n} 빼기`,add:n=>`${n} 넣기`,
 why:{user:"요청",rain:"비",cold:"추위·바람",hot:"한낮 더위",stairs:"계단",hard:"몸에 무리",time:"시간 부족",hours:"영업시간",early:"일찍 복귀"},
 drop:l=>`빼는 게 좋은 곳: ${l}`,keep:"남은 일정에 피해야 할 곳은 없어요.",no:l=>`지금 넣기 어려운 곳: ${l}`,
 found:(n,w)=>`여기 어때요? ${n} · ${w}`,way:(m,n)=>`${m} 약 ${n}분`,moved:n=>`일정에 있는 ${n}부터 먼저 가요.`,none:"조건에 맞는 곳을 찾지 못했어요.",
 cut:l=>`시간을 맞추려고 함께 빼는 곳: ${l}`,ok:(e,b,s)=>`터미널 ${e} 도착 (기한 ${b}, ${s} 여유)`,over:(e,b)=>`바로 돌아가도 ${e}에 도착해요. 기한은 ${b}이에요. 지금 터미널로 출발하세요!`,
 ask:"이렇게 바꿀까요?",yes:"이렇게 바꿀게요",nope:"그대로 둘게요",isNew:"새로",gone:"빠지는 곳",term:"크루즈터미널",
 done:"일정과 지도를 바꿨어요.",see:"일정 보기",undo:"되돌리기",undone:"이전 일정으로 되돌렸어요.",kept:"일정을 그대로 뒀어요.",same:"지금 일정 그대로 가도 좋아요. 바꾸지 않을게요.",
 stale:"그사이 일정이나 시간이 바뀌었어요. 한 번 더 말해 주세요.",huh:"아직 잘 모르는 말이에요. 날씨, 몸 상태, 먹고 싶은 것, 빼거나 넣을 곳을 말해 주세요.",time:(l,b)=>`마지막 장소에서 늦어도 ${l}에는 출발해서 ${b}까지 터미널에 돌아와야 해요.`,empty:"지금 갈 만한 곳이 남지 않아서 일정을 바꾸지 않았어요.",sos:"다쳤거나 위급하면 바로 119에 전화하세요. 통역이 필요하면 관광통역안내 1330에서 도와줘요."},
en:{fabAria:"Talk to the AI team",tip:"AI chatbot",warn:"The AI chatbot can give wrong information. Please double-check important details such as ship times and opening hours.",h:"AI shore team",sub:"Tell us what's happening. We'll rework the rest of your day around your ship's schedule.",here:"Where are you now?",atT:"Cruise terminal (not left yet)",ph:"e.g. It's raining and my legs hurt",send:"Send",close:"Close",busy:"The team is working on it…",
 chips:["Recommend a restaurant nearby","How's the weather today?","Where are the best photo spots?","What time must I be back?"],
 who:{lead:"Lead",field:"Conditions",food:"Food & rest",guard:"Ship-time guard"},byAI:"read by AI",byWord:"read by keywords",
 read:l=>`Here's what I understood: ${l.join(", ")}`,wx:{rain:"it's raining",cold:"it's cold or windy",hot:"it's hot",sun:"the weather is better"},tired:"walking is hard",hurry:"go back early",need:{cafe:"a place to rest",food:"a place to eat"},rm:n=>`remove ${n}`,add:n=>`add ${n}`,
 why:{user:"your request",rain:"rain",cold:"cold/wind",hot:"midday heat",stairs:"stairs",hard:"physically demanding",time:"not enough time",hours:"opening hours",early:"earlier return"},
 drop:l=>`Better to skip: ${l}`,keep:"Nothing left in your plan needs avoiding.",no:l=>`Can't add right now: ${l}`,
 found:(n,w)=>`How about ${n}? ${w}`,way:(m,n)=>`${m}, about ${n} min`,moved:n=>`Go to ${n} first; it's already in your plan.`,none:"I couldn't find a place that fits.",
 cut:l=>`Also skipped to stay on time: ${l}`,ok:(e,b,s)=>`Back at the terminal at ${e} (deadline ${b}, ${s} to spare)`,over:(e,b)=>`Even going straight back, you'd arrive at ${e}. The deadline is ${b}. Leave for the terminal now!`,
 ask:"Change it like this?",yes:"Yes, change it",nope:"Keep my plan",isNew:"New",gone:"Removed",term:"Cruise terminal",
 done:"Your schedule and map are updated.",see:"See schedule",undo:"Undo",undone:"Your previous plan is back.",kept:"Your plan is unchanged.",same:"Your current plan still works, so I'll leave it.",
 stale:"Your plan or the time has changed since then. Please tell me again.",huh:"I didn't get that. Tell me about the weather, how you feel, what you'd like to eat, or a place to add or remove.",time:(l,b)=>`Leave your last stop by ${l} at the latest, to be back at the terminal by ${b}.`,empty:"That leaves nowhere suitable to go, so I haven't changed your plan.",sos:"If you're hurt or it's an emergency, call 119 now. For interpretation, call the 1330 Korea Travel Helpline."},
ja:{fabAria:"AIチームに話す",tip:"AIチャットボット",warn:"AIチャットボットは誤った情報を伝えることがあります。船の時間や営業時間など、大切な情報はもう一度ご確認ください。",h:"AI寄港地チーム",sub:"旅の途中のことを話してください。船の時間に合わせて残りの日程を組み直します。",here:"今どこですか？",atT:"クルーズターミナル（出発前）",ph:"例：雨が降って足が痛いです",send:"送信",close:"閉じる",busy:"チームが相談しています…",
 chips:["近くのおいしいお店を教えて","今日の天気は？","写真スポットはどこですか？","何時までに戻ればいい？"],
 who:{lead:"まとめ役",field:"現地状況",food:"グルメ・休憩",guard:"帰船の見張り"},byAI:"AIが読み取り",byWord:"単語で読み取り",
 read:l=>`このように理解しました：${l.join("、")}`,wx:{rain:"雨が降っている",cold:"寒い・風が強い",hot:"暑い",sun:"天気が良くなった"},tired:"歩くのがつらい",hurry:"早めに戻る",need:{cafe:"休める場所",food:"食事の場所"},rm:n=>`${n}を外す`,add:n=>`${n}を入れる`,
 why:{user:"ご希望",rain:"雨",cold:"寒さ・風",hot:"日中の暑さ",stairs:"階段",hard:"体への負担",time:"時間不足",hours:"営業時間",early:"早めの帰着"},
 drop:l=>`外した方が良い場所：${l}`,keep:"残りの日程に避けるべき場所はありません。",no:l=>`今は入れにくい場所：${l}`,
 found:(n,w)=>`${n}はいかがですか？${w}`,way:(m,n)=>`${m} 約${n}分`,moved:n=>`日程にある${n}へ先に行きます。`,none:"条件に合う場所が見つかりませんでした。",
 cut:l=>`時間に合わせて一緒に外す場所：${l}`,ok:(e,b,s)=>`ターミナル${e}着（期限${b}、余裕${s}）`,over:(e,b)=>`すぐ戻っても${e}着です。期限は${b}です。今すぐターミナルへ出発してください！`,
 ask:"このように変えますか？",yes:"変更する",nope:"そのままにする",isNew:"新規",gone:"外す場所",term:"クルーズターミナル",
 done:"日程と地図を変更しました。",see:"日程を見る",undo:"元に戻す",undone:"前の日程に戻しました。",kept:"日程はそのままです。",same:"今の日程のままで大丈夫です。変更しません。",
 stale:"その間に日程か時間が変わりました。もう一度話してください。",huh:"うまく理解できませんでした。天気、体調、食べたいもの、外したい・入れたい場所を教えてください。",time:(l,b)=>`最後の場所を遅くとも${l}に出発し、${b}までにターミナルへ戻ってください。`,empty:"行ける場所が残らないため、日程は変更していません。",sos:"けがや緊急の場合はすぐ119に電話してください。通訳が必要なら観光通訳案内1330へ。"},
zh:{fabAria:"告诉AI团队",tip:"AI聊天助手",warn:"AI聊天助手可能会提供错误信息。开船时间、营业时间等重要信息请再确认一次。",h:"AI岸上团队",sub:"告诉我们旅途中的情况，我们会按开船时间重新安排剩余行程。",here:"您现在在哪里？",atT:"邮轮码头（尚未出发）",ph:"例：下雨了，腿很疼",send:"发送",close:"关闭",busy:"团队正在商量…",
 chips:["推荐附近的美食","今天天气怎么样？","哪里适合拍照？","最晚几点要回来？"],
 who:{lead:"总负责",field:"现场情况",food:"美食·休息",guard:"返船守护"},byAI:"AI读取",byWord:"关键词读取",
 read:l=>`我的理解：${l.join("、")}`,wx:{rain:"正在下雨",cold:"寒冷有风",hot:"很热",sun:"天气好转"},tired:"走路吃力",hurry:"提早返回",need:{cafe:"休息的地方",food:"吃饭的地方"},rm:n=>`去掉${n}`,add:n=>`加入${n}`,
 why:{user:"您的要求",rain:"下雨",cold:"寒冷·大风",hot:"中午炎热",stairs:"台阶",hard:"体力负担大",time:"时间不足",hours:"营业时间",early:"提早返回"},
 drop:l=>`建议去掉：${l}`,keep:"剩余行程中没有需要避开的地方。",no:l=>`现在不便加入：${l}`,
 found:(n,w)=>`${n}怎么样？${w}`,way:(m,n)=>`${m}约${n}分钟`,moved:n=>`先去行程中的${n}。`,none:"没有找到符合条件的地方。",
 cut:l=>`为了赶上时间一并去掉：${l}`,ok:(e,b,s)=>`${e}回到码头（期限${b}，还剩${s}）`,over:(e,b)=>`即使马上返回也要${e}才到，期限是${b}。请现在就出发回码头！`,
 ask:"要这样修改吗？",yes:"就这样改",nope:"保持不变",isNew:"新增",gone:"去掉的地方",term:"邮轮码头",
 done:"行程和地图已更新。",see:"查看行程",undo:"撤销",undone:"已恢复之前的行程。",kept:"行程保持不变。",same:"目前的行程可以照常进行，不做修改。",
 stale:"行程或时间已有变化，请再说一次。",huh:"我没有听懂。请告诉我天气、身体状况、想吃的东西，或想加入、去掉的地方。",time:(l,b)=>`请最晚${l}离开最后一站，${b}前回到码头。`,empty:"这样就没有合适的地方可去了，行程没有修改。",sos:"如果受伤或有紧急情况，请立即拨打119。需要翻译请拨打旅游咨询热线1330。"}
};
const teamT=()=>TEAMT[state.lang]||TEAMT.en;

/* ---------- 알레르기 안내 (2026-12-08 사용자 요청: 배 챗봇이 말풍선으로 이야기해 주기) ----------
   - 결과 화면에서 배가 말풍선으로 말함. 안전 안내라 저절로 사라지지 않고 ✕를 눌러야 닫힘. 닫아도 배를 누르면 대화창에 남아 있음
   - 말풍선은 짧은 한 문장만(short, 2026-12-08 사용자 요청: 너무 큼). 자세한 안내와 직원에게 보여 줄 한국어 문장은 누르면 대화창에서
   - 앱이 가게를 걸러 내는 음식(태그)만 "뺐어요"라고 하고, 땅콩·우유처럼 못 거르는 건 물어보라고만 함 */
const ALLERGY_NAME={sea:["생선·해산물","fish & seafood","魚・海鮮","鱼和海鲜"],meat:["고기","meat","肉","肉类"],chicken:["닭고기","chicken","鶏肉","鸡肉"]};
// 앱이 가게를 못 거르는 음식 [찾는 말, 이름]
const ALLERGY_FOOD=[
 [/peanut|땅콩|ピーナッツ|落花生|花生/,["땅콩","peanuts","ピーナッツ","花生"]],
 [/\bnuts?\b|walnut|almond|cashew|견과|호두|아몬드|ナッツ|くるみ|坚果|核桃/,["견과류","nuts","ナッツ類","坚果"]],
 [/milk|dairy|lactose|cheese|우유|유제품|치즈|牛乳|乳製品|牛奶|乳制品/,["우유·유제품","milk & dairy","牛乳・乳製品","牛奶和乳制品"]],
 [/\beggs?\b|달걀|계란|卵|たまご|鸡蛋/,["달걀","eggs","卵","鸡蛋"]],
 [/buckwheat|메밀|そば|蕎麦|荞麦/,["메밀","buckwheat","そば","荞麦"]],
 [/\bwheat|gluten|flour|밀가루|글루텐|小麦|グルテン|麸质|面粉/,["밀가루","wheat & gluten","小麦","小麦"]],
 [/\bsoy|콩|대두|大豆|黄豆/,["콩","soy","大豆","大豆"]],
 [/sesame|참깨|ごま|芝麻/,["참깨","sesame","ごま","芝麻"]]];
const ALLERGY_NOT_FOOD=/pollen|hay ?fever|dust|\bcats?\b|\bdogs?\b|penicillin|medicine|drug|꽃가루|먼지|고양이|강아지|약물|花粉|ほこり|猫|犬|薬|灰尘|尘螨|狗|药/;
const ALLERGY_T={
ko:{left:(a,l)=>`⚠️ ${a} 알레르기를 말씀해 주셨네요. ${l} 위주의 가게는 뺐지만, 모든 재료를 알 수는 없어요. 주문 전에 가게에 꼭 물어보세요!`,ask:a=>`⚠️ ${a} 알레르기를 말씀해 주셨네요. 어느 가게에서 쓰는지는 저도 알 수 없어요. 주문 전에 가게에 꼭 물어보세요!`,food:"음식",it:"그 음식",show:"",short:a=>`⚠️ ${a} 알레르기! 재료를 다 알 수는 없으니 주문 전에 꼭 물어보세요.`,more:"자세히 보기"},
en:{left:(a,l)=>`⚠️ Allergy noted: ${a}. I left out places known for ${l}, but I can't check every ingredient. Please ask the staff before you order!`,ask:a=>`⚠️ Allergy noted: ${a}. I can't tell which places use it, so please ask the staff before you order!`,food:"food",it:"it",show:"Show this to the staff",short:a=>`⚠️ Allergy: ${a}. I can't check it all, so ask before you order!`,more:"Show staff in Korean"},
ja:{left:(a,l)=>`⚠️ ${a}のアレルギーですね。${l}が中心のお店は外しましたが、すべての材料は確認できません。ご注文の前に必ずお店の人に確認してください！`,ask:a=>`⚠️ ${a}のアレルギーですね。どのお店で使われているかは分かりません。ご注文の前に必ずお店の人に確認してください！`,food:"食べ物",it:"その食材",show:"お店の人に見せてください",short:a=>`⚠️ ${a}アレルギー：材料をすべては確認できません。注文前にお店で確認を！`,more:"韓国語で見せる"},
zh:{left:(a,l)=>`⚠️ 已了解您的过敏情况：${a}。我已排除以${l}为主的店，但无法确认所有食材。点餐前请务必询问店员！`,ask:a=>`⚠️ 已了解您的过敏情况：${a}。我无法确认哪些店会使用，点餐前请务必询问店员！`,food:"食物",it:"此",show:"请给店员看这句话",short:a=>`⚠️ ${a}过敏：我无法确认所有食材，点餐前请先问店员！`,more:"给店员看韩语"}};
// 글 → {txt: 안내, short: 말풍선에 쓰는 짧은 안내, card: 직원에게 보여 줄 한국어(한국어 화면은 ""), left: 가게를 뺐는지}. 음식 알레르기 말이 없으면 null
function allergyNote(raw){
  const parts=allergyParts(raw).filter(p=>!ALLERGY_NOT_FOOD.test(p));if(!parts.length)return null;
  const L=ALLERGY_T[state.lang]?state.lang:"en",T=ALLERGY_T[L],i=["ko","en","ja","zh"].indexOf(L);
  const cut=allergyTags(raw).map(k=>ALLERGY_NAME[k]).filter(Boolean),all=[...cut,...ALLERGY_FOOD.filter(([re])=>parts.some(p=>re.test(p))).map(x=>x[1])];
  const nm=(l,j)=>l.map(x=>x[j]).join(j>1?"、":", "),a=all.length?nm(all,i):T.food;
  return {txt:cut.length?T.left(a,cut.length===all.length?T.it:nm(cut,i)):T.ask(a),left:!!cut.length,short:T.short(a),
    card:L==="ko"?"":all.length?nm(all,0)+" 알레르기가 있어요. 육수나 양념에도 들어가나요?":"음식 알레르기가 있어요. 재료를 알려 주실 수 있나요?"};
}
// 질문 칸에 쓴 글의 알레르기 안내 (AI 버튼을 누른 그 글이 그대로 있을 때만)
function allergyNow(){const m=state.aiMood;return m&&m.text&&m.text===(state.aiText||"").trim()?allergyNote(m.text):null}
const allergyCard=c=>c?`<span class="ts-card"><small>${esc((ALLERGY_T[state.lang]||ALLERGY_T.en).show)}</small><b lang="ko">${esc(c)}</b></span>`:"";

(function injectTeamCSS(){
  const st=document.createElement("style");st.id="team-css";
  st.textContent=`
.teamship{position:fixed;z-index:41;width:38px;height:38px;min-height:0;padding:0;border:2px solid #fff;border-radius:50%;background:linear-gradient(180deg,#e4f2ff,#a9d3ff);box-shadow:0 3px 10px rgba(11,35,80,.28);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;transition:left .25s ease,top .25s ease,transform .25s ease,opacity .25s ease}
.teamship[hidden]{display:none}
.teamship::before{content:"";position:absolute;inset:-6px;border-radius:50%}
.teamship:focus-visible{outline:3px solid var(--sea);outline-offset:2px}
.teamship svg{display:block;width:100%;height:100%;border-radius:50%;pointer-events:none}
.teamship .ts-boat{transform-origin:24px 30px;animation:tsBob 14s ease-in-out infinite}
.teamship .ts-ai{position:absolute;right:-6px;top:-6px;padding:0 4px;border-radius:8px;background:var(--sea);color:#fff;font:800 9px/1.45 var(--body);pointer-events:none}
.teamship.drag{cursor:grabbing;transition:none;box-shadow:0 8px 20px rgba(11,35,80,.35)}
.teamship.peek{opacity:.75;transform:translateX(60%)}
.teamship.left.peek{transform:translateX(-60%)}
.ts-tip{position:absolute;bottom:calc(100% + 14px);right:-2px;width:max-content;padding:6px 11px;border-radius:12px;background:var(--sea-deep);color:#fff;font:600 13px/1.45 var(--body);text-align:left;box-shadow:0 4px 14px rgba(11,35,80,.3);transition:opacity .2s ease}
.ts-tip::after{content:"";position:absolute;top:calc(100% - 5px);right:16px;width:10px;height:10px;background:inherit;transform:rotate(45deg)}
.teamship.tipr .ts-tip{right:auto;left:-2px}.teamship.tipr .ts-tip::after{right:auto;left:16px}
.teamship.peek .ts-tip{opacity:0}
.ts-say{position:fixed;z-index:42;box-sizing:border-box;padding:9px 34px 9px 12px;border:1.5px solid #f0b429;border-radius:14px;background:#fffbea;color:#3d2c00;font:500 13px/1.45 var(--body);box-shadow:0 4px 14px rgba(11,35,80,.22)}
.ts-say::after{content:"";position:absolute;bottom:11px;right:-8px;width:11px;height:11px;border:solid #f0b429;border-width:1.5px 1.5px 0 0;background:#fffbea;transform:rotate(45deg)}
.ts-say.tor::after{right:auto;left:-8px;transform:rotate(225deg)}
.ts-say:lang(ja),.ts-say:lang(zh),.team-st:lang(ja),.team-st:lang(zh){word-break:normal;line-break:strict}
.ts-card b,.team-st .ts-card b{font-size:16px;word-break:keep-all}
.ts-say button{border:0;background:none;color:inherit;font:inherit;cursor:pointer}
.ts-say .say-more{display:block;min-height:32px;padding:4px 0 2px;color:var(--sea);font-weight:700;text-decoration:underline;text-align:left}
.ts-say .say-x{position:absolute;top:0;right:0;width:36px;height:36px;padding:0;font-size:15px;line-height:36px}
.ts-say .say-x::before{content:"";position:absolute;inset:-6px -6px 0 0}
.ts-card{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:10px;background:#fff;color:#0b2350;border:1px solid #e6d9ae}
.ts-card small{font-size:12px;color:#5d6b80}.ts-card b{line-height:1.45}
@keyframes tsBob{0%,18%,100%{transform:none}3%,9%,15%{transform:translateY(-2px) rotate(-7deg)}6%,12%{transform:translateY(1px) rotate(7deg)}}
@media (prefers-reduced-motion:reduce){.teamship,.teamship .ts-boat{animation:none;transition:none}}
.pm-box.teambox{gap:12px;height:min(85vh,700px);overflow:hidden}
.teambox h2{font-size:20px;margin:0}
.team-warn{margin:0;flex:none;font-size:12px;line-height:1.45;text-align:center;color:var(--muted)}
.team-sub{margin:0}.team-sub[hidden]{display:none}
.team-hd{display:flex;justify-content:space-between;align-items:center}
.team-x{min-width:44px;min-height:44px;border:0;background:none;color:var(--muted);font-size:20px;cursor:pointer}
.team-cond{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;color:var(--muted)}
.team-cond[hidden]{display:none}
.team-cond button{border:1px solid var(--sea);background:#eef5fe;color:var(--sea);border-radius:999px;padding:4px 10px;font:600 13px var(--body);cursor:pointer;min-height:30px}
.team-log{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px}
.team-log>*{flex:none}
.team-me{align-self:flex-end;max-width:85%;padding:10px 14px;border-radius:16px 16px 4px 16px;background:var(--sea);color:#fff}
.team-st{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;background:var(--tint);font-size:14.5px;line-height:1.5}
.team-st b{font-size:13px}.team-st b small{font-weight:500;color:var(--muted)}
.team-st:not(.ai) span{white-space:pre-line}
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

// 손님이 말한 출항 시각 (js/18-team.js teamDepart·teamLimit). got = "이렇게 이해했어요" 목록에 들어갈 말
const TEAM_DEP_T={
 ko:{got:t=>`출항 ${t}`,ask:"배가 몇 시에 떠나는지 다시 알려 주세요. 예: \"배 오후 3시 반에 떠요\"",later:(s,c)=>`말씀하신 출항 ${s}보다 일정표의 출항 ${c}이 더 빨라요. 안전하게 ${c} 기준으로 맞출게요.`},
 en:{got:t=>`ship leaves at ${t}`,ask:"What time does your ship leave? Please tell me again, e.g. \"The ship leaves at 3:30pm\".",later:(s,c)=>`The schedule says your ship leaves at ${c}, earlier than ${s}. To be safe, I'll plan for ${c}.`},
 ja:{got:t=>`出港 ${t}`,ask:"船が何時に出港するか、もう一度教えてください。例：「船は午後3時半に出ます」",later:(s,c)=>`お聞きした出港${s}より、予定表の出港${c}の方が早いです。安全のため${c}に合わせます。`},
 zh:{got:t=>`开船 ${t}`,ask:"请再告诉我一次船几点开，例如：「船下午三点半开」",later:(s,c)=>`船期表上的开船时间${c}比您说的${s}更早，为了安全按${c}安排。`}
};
// 휠체어·계단(mob)과 거절한 종류(kind) 이름 (js/18-team.js TEAM_MOB·teamNoKinds)
const TEAM_MOB_T={
 ko:{mob:"휠체어·계단이 어려워요",kind:{cafe:"카페",culture:"박물관·문화",beauty:"쇼핑",activity:"체험",photo:"사진 찍을 곳",view:"바다 풍경"}},
 en:{mob:"wheelchair / stairs are hard",kind:{cafe:"cafés",culture:"museums & culture",beauty:"shopping",activity:"activities",photo:"photo spots",view:"sea views"}},
 ja:{mob:"車椅子・階段が難しい",kind:{cafe:"カフェ",culture:"博物館・文化",beauty:"買い物",activity:"体験",photo:"写真スポット",view:"海の景色"}},
 zh:{mob:"轮椅·不能爬楼梯",kind:{cafe:"咖啡厅",culture:"博物馆·文化",beauty:"购物",activity:"体验",photo:"拍照的地方",view:"海景"}}
};
// 지금 적용 중인 조건 줄 (2026-12-08 제보: 앞 말의 "비"가 다음 말에도 계속 적용되는데 화면에 안 보였음)
// 날씨·걷기 힘듦·휠체어·출항 시각은 일부러 다음 말에도 기억함 → 대화창 위에 보여 주고 하나씩 끌 수 있게
const TEAM_COND_T={
 ko:{h:"지금 적용 중인 조건",off:n=>`'${n}' 조건을 껐어요. 다음에 말씀하실 때부터 빼고 계산해요.`,aria:n=>`${n} 조건 끄기`},
 en:{h:"Now applying",off:n=>`Turned off "${n}". I'll leave it out from your next message.`,aria:n=>`Turn off ${n}`},
 ja:{h:"いま反映中の条件",off:n=>`「${n}」をオフにしました。次のメッセージから外して計算します。`,aria:n=>`${n}をオフにする`},
 zh:{h:"当前条件",off:n=>`已关闭「${n}」，从您下一句话开始不再考虑。`,aria:n=>`关闭${n}`}
};
// [[키, 이름]]: wx·tired·mob·dep
function teamConds(){
  const tm=teamState(),T=teamT(),MT=TEAM_MOB_T[state.lang]||TEAM_MOB_T.en,DT=TEAM_DEP_T[state.lang]||TEAM_DEP_T.en;
  return [tm.wx&&["wx",T.wx[tm.wx]],tm.tired&&["tired",T.tired],tm.mob&&["mob",MT.mob],tm.dep!=null&&["dep",DT.got(hmD(tm.dep))]].filter(Boolean);
}
const TEAM_IC={lead:"🧭",field:"🌦",food:"🍜",guard:"⏰"};
let teamBox=null,teamClose=null;
const teamRender=()=>renderResult(document.getElementById("screen"),document.getElementById("actions"));

async function teamSend(raw){
  raw=String(raw||"").trim();const tm=teamState();
  if(!raw||tm.busy||!lastR)return;
  tm.prop=null;tm.busy=true;tm.log.push({me:raw});teamDraw();
  // 영업시간 질문은 일정 읽기 AI(/chat)를 부르지 않음: 답은 ✨ AI 가이드가 함 → AI 무료 한도를 아낌 (2026-12-09 사용자 요청)
  // 날씨·코스·가는 길 같은 질문(loc.info)도 부르지 않음 (js/18j-team-info.js)
  const loc=teamRead(raw);
  // 📍 지금 있는 곳을 다시 찾음 (js/18d-team-where.js). AI 읽기와 같이 기다림
  const [ai]=await Promise.all([loc.sos||loc.hoursQ||loc.info||loc.saidOnly?null:teamAI(raw,lastR.chosen),typeof teamWhere==="function"?teamWhere(tm):null]);
  tm.busy=false;
  if(state.team!==tm)return; // 기다리는 동안 처음으로 돌아갔거나 배를 바꿈
  if(loc.said&&typeof whereSaid==="function")whereSaid(tm,loc.said); // "흰여울마을인데 맛집 추천해줘": 추천보다 먼저 위치를 바꿈 (js/18d-team-where.js)
  let free=false;
  try{free=teamAnswer(tm,teamMerge(loc,ai,raw),!!ai)==="free"}
  catch(e){console.error("[team]",e);tm.log.push({steps:[{who:"lead",txt:teamT().huh}]})}
  teamDraw();
  if(free)await teamFree(tm,raw); // ✨ AI 가이드 (js/18c-team-ask.js)
}

function teamPropHTML(p,T){
  const row=(at,name,mode,isNew)=>`<li><time>${hmD(at)}</time><span>${esc(name)}</span>${isNew?`<i class="new">${esc(T.isNew)}</i>`:""}<i>${esc(t().modes[mode])}</i></li>`;
  return `<div class="team-prop"><b>${esc(T.ask)}</b><ul>${p.rows.map(x=>row(x.at,x.name,x.mode,x.isNew)).join("")}${row(p.end,T.term,p.backMode)}</ul>
    ${p.gone.length?`<span class="muted">${esc(T.gone)}: <del>${esc(p.gone.join(", "))}</del></span>`:""}
    <div class="team-act"><button type="button" class="btn ghost" data-team="no">${esc(T.nope)}</button><button type="button" class="btn" data-team="yes">${esc(T.yes)}</button></div></div>`;
}
function teamDraw(){
  if(!teamBox)return;
  const tm=teamState(),T=teamT(),log=teamBox.querySelector(".team-log");
  if(tm.here!=="T"&&!lastR.chosen.some(p=>p.id===tm.here))tm.here="T";
  // 지금 있는 곳은 묻지 않고 알아서 찾아 한 줄로 보여 줌 (js/18d-team-where.js, 2026-12-09 사용자 요청)
  const wh=teamBox.querySelector(".team-where");if(wh&&typeof whereLine==="function")wh.innerHTML=whereLine(tm);
  const CT=TEAM_COND_T[state.lang]||TEAM_COND_T.en,conds=teamConds(),cbox=teamBox.querySelector(".team-cond");
  cbox.hidden=!conds.length;
  cbox.innerHTML=conds.length?`<span>${esc(CT.h)}:</span>`+conds.map(([k,n])=>`<button type="button" data-cond="${k}" aria-label="${esc(CT.aria(n))}"${tm.busy?" disabled":""}>${esc(n)} ✕</button>`).join(""):"";
  log.innerHTML=tm.log.map((m,i)=>{
    if(m.me)return `<div class="team-me">${esc(m.me)}</div>`;
    // 파트 이름(총괄·현장 상황·맛집·쉼터·귀항 지킴이)은 보이지 않음: 짧은 답 하나로 (2026-12-09 사용자 요청). AI 가이드 답만 표시
    return m.steps.map(s=>`<div class="team-st${m.urgent?" urgent":""}${s.who==="ai"?" ai":""}">${s.who==="ai"?`<b>${TEAM_IC.ai} ${esc(T.who.ai)}</b>`:""}<span>${s.html!=null?s.html:esc(s.txt)}</span>${allergyCard(s.card)}</div>`).join("")
      +(typeof spareCardsHTML==="function"?spareCardsHTML(m):"") // ⏰ 남은 시간에 다녀올 곳 카드 (js/18e-team-spare.js)
      +(m.prop&&m.prop===tm.prop?(m.ask&&typeof addAskHTML==="function"?addAskHTML():teamPropHTML(m.prop,T)):"") // 한 곳 넣기는 "추가할까요?" 버튼만 (js/18f-team-addask.js)
      +(m.done&&i===tm.log.length-1?`<div class="team-act"><button type="button" class="btn ghost" data-team="undo">${esc(T.undo)}</button><button type="button" class="btn" data-team="see">${esc(T.see)}</button></div>`:"");
  }).join("")+(tm.busy&&!tm.streaming?`<p class="muted">${esc(T.busy)}</p>`:""); // ✨ AI 가이드가 답을 쓰는 동안은 그 글이 보이므로 숨김 (js/18c-team-ask.js)
  teamBox.querySelectorAll("[data-say],[data-team=send]").forEach(b=>{b.disabled=tm.busy});
  // 팀이 의논한 답은 손님 말부터 차례로 읽게, 짧은 답은 맨 아래로
  const me=[...log.querySelectorAll(".team-me")].pop(),end=tm.log[tm.log.length-1];
  teamBox.querySelector(".team-sub").hidden=!!tm.log.length; // 대화가 시작되면 설명을 접어 자리를 넓힘
  log.scrollTop=me&&(end?.steps?.length>1||end?.spare?.length)?me.offsetTop-log.offsetTop:log.scrollHeight; // 남은 시간 카드도 손님 말부터
}
function teamOpen(){
  if(teamBox||!lastR||document.querySelector(".pmodal"))return;
  const T=teamT(),m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box teambox" role="dialog" aria-modal="true" aria-labelledby="team-t">
    <div class="team-hd"><h2 id="team-t">${esc(T.h)}</h2><button type="button" class="team-x" data-team="close" aria-label="${esc(T.close)}">✕</button></div>
    <p class="muted team-sub">${esc(T.sub)}</p>
    <p class="team-where" aria-live="polite"></p>
    <div class="team-cond" hidden></div>
    <div class="team-log" role="log" aria-live="polite" tabindex="0" aria-label="${esc(T.h)}"></div>
    <div class="team-chips">${T.chips.map(c=>`<button type="button" data-say="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <form class="team-in"><input maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="${esc(T.ph)}" aria-label="${esc(T.ph)}"><button class="btn" data-team="send">${esc(T.send)}</button></form>
    <p class="team-warn">${esc(T.warn)}</p></div>`;
  document.body.appendChild(m);teamBox=m;shipSayOff();
  // 배가 말풍선으로 한 알레르기 안내를 대화창에도 남김 (한 번만)
  const tm0=teamState(),al=allergyNow();
  if(al&&tm0.alSaid!==state.aiMood.text){tm0.alSaid=state.aiMood.text;tm0.log.push({steps:[{who:"food",txt:al.txt,card:al.card}]})}
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const onKey=e=>{if(e.key==="Escape")teamClose()};
  document.addEventListener("keydown",onKey);
  teamClose=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();teamBox=teamClose=null;shipTip();document.getElementById("teamFab")?.focus({preventScroll:true})};
  const inp=m.querySelector("input"),tell=txt=>{teamState().log.push({steps:[{who:"lead",txt}]});teamDraw()};
  if(typeof teamWhere==="function")teamWhere(teamState()).then(()=>{if(teamBox===m)teamDraw()}); // 📍 지금 있는 곳 찾기
  m.querySelector("form").onsubmit=e=>{e.preventDefault();if(teamState().busy||!inp.value.trim())return;const v=inp.value;inp.value="";teamSend(v)};
  m.onclick=e=>{
    if(e.target===m)return teamClose();
    const s=e.target.closest("[data-say]");if(s)return void teamSend(s.dataset.say);
    const sp=e.target.closest("[data-spare]");if(sp&&typeof teamSpareAdd==="function")return void teamSpareAdd(sp.dataset.spare); // ⏰ 일정에 넣기
    const cd=e.target.closest("[data-cond]");
    if(cd){
      const tm=teamState(),k=cd.dataset.cond,n=(teamConds().find(x=>x[0]===k)||[])[1]||"";
      if(k==="dep")tm.dep=null;else tm[k]=k==="wx"?null:false;
      tm.prop=null;return tell((TEAM_COND_T[state.lang]||TEAM_COND_T.en).off(n));
    }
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
/* ---------- 떠 있는 작은 배 (2026-12-08 사용자 요청: AI 팀을 작은 아이콘으로, 움직이게) ----------
   - 스크롤해도 따라옴. 휴대폰에서는 내리는 동안 가장자리로 반쯤 숨었다가 멈추면 나옴 (지도·내용을 덜 가리게)
   - 넓은 화면에서는 앱 바깥 빈 공간에 떠서 아무것도 가리지 않음
   - 끌어서 왼쪽·오른쪽, 위아래로 옮길 수 있고(키보드는 화살표) 이 기기에서 자리를 기억함
   - 가끔(14초마다 잠깐) 파도를 타듯 흔들림. 버튼 위에 말풍선으로 무슨 버튼인지 늘 알려 줌 */
const SHIP_SIZE=38,SHIP_GAP=8;
const SHIP_SVG=`<svg viewBox="0 0 48 48" aria-hidden="true"><g class="ts-boat"><path d="M19 13.5h5v6h-5z" fill="#1d6fe8"/><path d="M19 13.5h5v2h-5z" fill="#0b2350"/><path d="M14 25l3-6h14l4 6z" fill="#fff" stroke="#0b2350" stroke-width="1.5" stroke-linejoin="round"/><path d="M18.5 22.3h12" stroke="#0b2350" stroke-width="1.6" stroke-dasharray="2 1.8"/><path d="M8 25h33l-5 9H13z" fill="#1d6fe8" stroke="#0b2350" stroke-width="1.5" stroke-linejoin="round"/></g><path d="M0 34q4-4 8 0t8 0 8 0 8 0 8 0 8 0v14H0z" fill="#3b9bf5"/><path d="M0 39q4-3 8 0t8 0 8 0 8 0 8 0 8 0v9H0z" fill="#1d6fe8" opacity=".55"/></svg>`;
let shipEl=null,shipPeekT=null;
// 자리: side = l·r, y = 움직일 수 있는 높이에서의 비율(0 위 ~ 1 아래)
let shipAt=(()=>{try{const v=JSON.parse(localStorage.getItem("yd-ship")||"null");if(v&&/^[lr]$/.test(v.side)&&v.y>=0&&v.y<=1)return {side:v.side,y:v.y}}catch(e){}return {side:"r",y:.9}})();
// 배의 화면 좌표. vw = 화면 폭, appL·appR = 앱 왼쪽·오른쪽 끝, y0·y1 = 움직일 수 있는 위·아래 끝. out = 앱 바깥에 자리가 있음
function shipPos(at,{vw,appL,appR,y0,y1}){
  const out=Math.min(appL,vw-appR)>=SHIP_SIZE+SHIP_GAP*2;
  const left=at.side==="r"?(out?appR+SHIP_GAP:vw-SHIP_SIZE-SHIP_GAP):(out?appL-SHIP_GAP-SHIP_SIZE:SHIP_GAP);
  return {left,top:Math.round(y0+(Math.max(y0,y1)-y0)*at.y),out};
}
function shipArea(){
  const a=document.querySelector(".app").getBoundingClientRect(),bar=document.querySelector(".bar").getBoundingClientRect();
  return {vw:document.documentElement.clientWidth,appL:a.left,appR:a.right,y0:72,y1:bar.top-SHIP_SIZE-SHIP_GAP};
}
function shipPlace(){
  if(!shipEl||shipEl.hidden)return;
  const ar=shipArea(),p=shipPos(shipAt,ar);
  shipEl.style.left=p.left+"px";shipEl.style.top=p.top+"px";
  shipEl.classList.toggle("left",shipAt.side==="l");
  // 말풍선: 앱 바깥에 자리가 넉넉하면 바깥쪽으로, 아니면 화면 안쪽으로
  const roomy=p.out&&Math.min(ar.appL,ar.vw-ar.appR)>260;
  shipEl.classList.toggle("tipr",(shipAt.side==="r")===roomy);
  shipEl._out=p.out;
  shipSayPlace();
}
function shipSave(){try{localStorage.setItem("yd-ship",JSON.stringify(shipAt))}catch(e){}}
function shipTipOff(){shipEl?.querySelector(".ts-tip")?.remove()}
// 버튼 위 말풍선("AI 챗봇"). 결과 화면에서는 늘 보이고, 대화창이나 알레르기 안내가 떠 있을 때만 숨김
// (2026-12-18 제보: 기기마다 처음 한 번 7초만 나와서 없어진 것처럼 보였음)
function shipTip(){
  shipTipOff();
  if(!shipEl||shipEl.hidden||teamBox||sayEl)return;
  shipEl.insertAdjacentHTML("beforeend",`<span class="ts-tip" aria-hidden="true">${esc(teamT().tip)}</span>`);
}
/* 배가 하는 말 (알레르기 안내). 배 옆에 붙고, 배를 옮기면 따라옴 */
const SAY_W=220;
let sayEl=null,sayOk=null; // sayOk = 손님이 ✕를 누른 글
// p = 배 자리(shipPos), h = 말풍선 높이. 앱 바깥에 자리가 넉넉하면 바깥쪽, 아니면 화면 안쪽. 화면 밖으로 나가지 않게
function sayPos(p,side,ar,h){
  const gap=12,room=side==="r"?ar.vw-(p.left+SHIP_SIZE):p.left,outer=p.out&&room>=SAY_W+gap+8;
  const right=(side==="r")===outer; // 배의 오른쪽에 둠
  const width=Math.min(SAY_W,(right?ar.vw-(p.left+SHIP_SIZE):p.left)-gap-8);
  return {width,right,left:right?p.left+SHIP_SIZE+gap:p.left-gap-width,top:Math.max(8,p.top+SHIP_SIZE-h)};
}
function shipSayPlace(){
  if(!sayEl||!shipEl)return;
  const ar=shipArea(),p=shipPos(shipAt,ar),w=sayPos(p,shipAt.side,ar,0);
  sayEl.style.width=w.width+"px";
  const s=sayPos(p,shipAt.side,ar,sayEl.offsetHeight);
  sayEl.style.left=s.left+"px";sayEl.style.top=s.top+"px";sayEl.classList.toggle("tor",s.right);
}
function shipSayHide(){sayEl?.remove();sayEl=null}
function shipSayOff(){if(sayEl)sayOk=state.aiMood?.text||null;shipSayHide()}
// 안내할 알레르기가 있고 아직 ✕를 안 눌렀으면 말풍선을 띄움. 띄웠으면 true
function shipSay(){
  shipSayHide();
  const n=allergyNow();if(!n||teamBox||sayOk===state.aiMood.text)return false;
  shipTipOff();shipEl.classList.remove("peek");
  sayEl=document.createElement("div");sayEl.className="ts-say";sayEl.id="shipSay";sayEl.setAttribute("role","status");sayEl.lang=state.lang;
  sayEl.innerHTML=`<span>${esc(n.short)}</span><button type="button" class="say-more">${esc((ALLERGY_T[state.lang]||ALLERGY_T.en).more)}</button><button type="button" class="say-x" aria-label="${esc(teamT().close)}">✕</button>`;
  sayEl.querySelector(".say-x").onclick=()=>{shipSayOff();shipTip();shipEl.focus({preventScroll:true})};
  sayEl.querySelector(".say-more").onclick=()=>teamOpen(); // 대화창에 자세한 안내와 한국어 문장이 있음 (열면 말풍선은 닫힘)
  document.body.appendChild(sayEl);shipSayPlace();
  return true;
}
function shipMake(){
  const b=shipEl=document.createElement("button");
  b.type="button";b.id="teamFab";b.className="teamship";b.hidden=true;
  b.innerHTML=SHIP_SVG+'<span class="ts-ai" aria-hidden="true">AI</span>';
  let d=null,moved=false;
  b.onpointerdown=e=>{if(e.button>0)return;const r=b.getBoundingClientRect();moved=false;d={x:e.clientX,y:e.clientY,l:r.left,t:r.top};b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{
    if(!d)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!moved&&Math.hypot(dx,dy)<7)return; // 살짝 흔들린 손가락은 누르기로 봄
    if(!moved){moved=true;if(sayEl)sayEl.style.visibility="hidden";b.classList.remove("peek");b.classList.add("drag")}
    const ar=shipArea();
    b.style.left=Math.min(ar.vw-SHIP_SIZE,Math.max(0,d.l+dx))+"px";
    b.style.top=Math.min(ar.y1,Math.max(ar.y0,d.t+dy))+"px";
  };
  b.onpointerup=b.onpointercancel=()=>{
    if(!d)return;d=null;if(!moved)return;
    // 놓으면 가까운 쪽 가장자리로
    const ar=shipArea(),r=b.getBoundingClientRect();
    shipAt={side:r.left+SHIP_SIZE/2<ar.vw/2?"l":"r",y:Math.min(1,Math.max(0,(r.top-ar.y0)/Math.max(1,ar.y1-ar.y0)))};
    b.classList.remove("drag");shipSave();shipPlace();if(sayEl)sayEl.style.visibility="";
  };
  b.onclick=e=>{if(moved&&e.detail){moved=false;return}shipTipOff();b.classList.remove("peek");teamOpen()}; // 끌어 옮긴 뒤에는 열지 않음
  b.onkeydown=e=>{
    const k={ArrowUp:-.1,ArrowDown:.1}[e.key];
    if(k)shipAt={...shipAt,y:Math.min(1,Math.max(0,shipAt.y+k))};
    else if(e.key==="ArrowLeft"||e.key==="ArrowRight")shipAt={...shipAt,side:e.key==="ArrowLeft"?"l":"r"};
    else return;
    e.preventDefault();shipSave();shipPlace();
  };
  document.body.appendChild(b);
  addEventListener("resize",shipPlace);
  // 스크롤 막대가 생기거나 없어져 폭이 바뀔 때도 (창 크기는 그대로라 resize가 안 옴)
  if(typeof ResizeObserver==="function")new ResizeObserver(()=>{if(!d)shipPlace()}).observe(document.documentElement);
  addEventListener("scroll",()=>{
    if(b.hidden||b._out||d||teamBox||sayEl)return;
    b.classList.add("peek");clearTimeout(shipPeekT);shipPeekT=setTimeout(()=>b.classList.remove("peek"),450);
  },{passive:true});
}
{
  const hide=()=>{if(shipEl){shipTipOff();shipSayHide();shipEl.hidden=true}};
  onResult({id:"team-ship",order:90,after(){
    if(!shipEl)shipMake();
    shipEl.setAttribute("aria-label",teamT().fabAria);shipEl.title=teamT().fabAria;
    shipEl.hidden=false;shipPlace();if(!shipSay())shipTip();
  }});
  onQuestions({id:"team-hide",order:10,before:hide});
  // 처음 화면으로 돌아가면 대화를 지움
  onHome({id:"team-reset",order:10,before(){hide();sayOk=null;state.team=null;state.teamPin=null}});
}
