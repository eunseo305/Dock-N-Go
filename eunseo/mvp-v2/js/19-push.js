/* 🔔 알림 1단계 뼈대 (2026-12-09): 알림 켜기 · 테스트 알림 · 끄기
   - 결과 화면 "귀선 알림 받기" 버튼(js/19-return-alert.js) → 이 기기의 알림 상태와 할 일을 보여 주는 창
   - 켜기: 권한 묻기(누를 때만, 아이폰은 그때만 허락 창이 뜸) → 서비스 워커(sw.js) → 구독 → Worker POST /push/sub
   - 자동 (2026-12-10 사용자 요청 "알림 받기 안 눌러도"): 결과 화면이 뜨면 pnAuto
       권한 전이면 → 지금 누른 직후면 바로, 아니면 다음에 화면을 누를 때 허락 창을 띄움 (하루 한 번. 끄기를 누른 기기는 안 물음)
       허락돼 있으면 → 구독 + 출발 일정을 Worker POST /push/plan으로 보냄 → 앱을 닫아도 Worker Cron이 시각에 맞춰 알림
   - 테스트: Worker POST /push/test → 이 기기에만 정해진 문구로 바로 보냄
   - 아이폰은 홈 화면에 추가한 앱(iOS 16.4 이상)에서만 웹 푸시가 됨 → 사파리 탭이면 "홈 화면에 추가" 안내
   - 페이지를 열 때(pnBoot) 켜 둔 기기면 구독을 다시 보내 맞춤 (아이폰은 구독이 바뀌어도 알려 주지 않아서)
   - 출발 시각 알림 문구·시각 계산은 worker/src/push.js runDue */
const PN_API=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://127.0.0.1:8788/":AI_PROXY;
const PN_ON="yd-push-on",PN_ID="yd-push-id",PN_OFF="yd-push-off",PN_ASKED="yd-push-asked";
const PN_T={
  ko:{bell:"알림",h:"🔔 알림",on:"알림 켜기",test:"테스트 알림 보내기",off:"알림 끄기",close:"닫기",
    isOn:"이 기기에서 알림이 켜져 있어요.",isOff:"크루즈 출발 시간이 다가오면 휴대폰 알림으로 알려 드려요.",
    iosHome:"아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요.<br>사파리 아래 <b>공유</b> 버튼 → <b>홈 화면에 추가</b>를 누른 뒤, 홈 화면의 <b>Dock &amp; Go</b>로 열어 주세요.",
    iosOld:"이 아이폰에서는 알림을 받을 수 없어요. iOS 16.4 이상으로 업데이트해 주세요.",
    none:"이 브라우저는 알림을 지원하지 않아요. 크롬이나 삼성 인터넷으로 열어 주세요.",
    denied:"알림이 막혀 있어요. 휴대폰 설정 → 알림에서 이 앱(사이트) 알림을 허용한 뒤 다시 눌러 주세요.",
    busy:"잠시만요…",sent:"보냈어요. 몇 초 안에 알림이 와요.",soon:"조금 뒤에 다시 눌러 주세요.",fail:"잘 안 됐어요. 인터넷 연결을 확인하고 다시 해 주세요.",offDone:"알림을 껐어요."},
  en:{bell:"Notifications",h:"🔔 Notifications",on:"Turn on notifications",test:"Send a test notification",off:"Turn off",close:"Close",
    isOn:"Notifications are on for this device.",isOff:"We'll send a phone notification when it's time to head back to your cruise.",
    iosHome:"On iPhone, notifications only work in the Home Screen app.<br>Tap <b>Share</b> at the bottom of Safari → <b>Add to Home Screen</b>, then open <b>Dock &amp; Go</b> from your Home Screen.",
    iosOld:"This iPhone can't receive notifications. Please update to iOS 16.4 or later.",
    none:"This browser doesn't support notifications. Please open the site in Chrome or Samsung Internet.",
    denied:"Notifications are blocked. Allow them for this app (site) in your phone's Settings → Notifications, then try again.",
    busy:"One moment…",sent:"Sent! It should arrive in a few seconds.",soon:"Please wait a moment and try again.",fail:"Something went wrong. Check your connection and try again.",offDone:"Notifications turned off."},
  ja:{bell:"通知",h:"🔔 通知",on:"通知をオンにする",test:"テスト通知を送る",off:"通知をオフ",close:"閉じる",
    isOn:"この端末で通知がオンになっています。",isOff:"クルーズの出発時間が近づくとスマホの通知でお知らせします。",
    iosHome:"iPhoneはホーム画面に追加したアプリでのみ通知を受け取れます。<br>Safari下の<b>共有</b>ボタン →<b>ホーム画面に追加</b>を押し、ホーム画面の<b>Dock &amp; Go</b>から開いてください。",
    iosOld:"このiPhoneでは通知を受け取れません。iOS 16.4以降にアップデートしてください。",
    none:"このブラウザは通知に対応していません。ChromeかSamsung Internetで開いてください。",
    denied:"通知がブロックされています。スマホの設定 → 通知でこのアプリ（サイト）を許可してから、もう一度押してください。",
    busy:"少々お待ちください…",sent:"送りました。数秒で通知が届きます。",soon:"少し待ってからもう一度押してください。",fail:"うまくいきませんでした。接続を確認してもう一度お試しください。",offDone:"通知をオフにしました。"},
  zh:{bell:"通知",h:"🔔 通知",on:"开启通知",test:"发送测试通知",off:"关闭通知",close:"关闭",
    isOn:"此设备已开启通知。",isOff:"邮轮出发时间快到时，我们会用手机通知提醒您。",
    iosHome:"iPhone 只有在添加到主屏幕的应用中才能接收通知。<br>点 Safari 底部的<b>分享</b>按钮 →<b>添加到主屏幕</b>，然后从主屏幕打开 <b>Dock &amp; Go</b>。",
    iosOld:"此 iPhone 无法接收通知。请更新到 iOS 16.4 或更高版本。",
    none:"此浏览器不支持通知。请用 Chrome 或三星浏览器打开。",
    denied:"通知已被阻止。请在手机设置 → 通知中允许此应用（网站），然后再试一次。",
    busy:"请稍候…",sent:"已发送，几秒内就会收到。",soon:"请稍后再试。",fail:"没有成功。请检查网络后再试。",offDone:"已关闭通知。"},
};
const pnT=()=>PN_T[state.lang]||PN_T.en;
const pnIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent||"")||(/Macintosh/.test(navigator.userAgent||"")&&navigator.maxTouchPoints>1);
const pnStandalone=()=>{try{return navigator.standalone===true||matchMedia("(display-mode: standalone)").matches}catch(e){return false}};
const pnSupported=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const pnB64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0));
function pnId(){
  let v="";try{v=localStorage.getItem(PN_ID)||""}catch(e){}
  if(!/^[a-z0-9_-]{8,40}$/i.test(v)){
    v=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36)).replace(/-/g,"").slice(0,32);
    try{localStorage.setItem(PN_ID,v)}catch(e){}
  }
  return v;
}
const pnIsOn=()=>{try{return localStorage.getItem(PN_ON)==="1"}catch(e){return false}};
const pnSetOn=v=>{try{v?localStorage.setItem(PN_ON,"1"):localStorage.removeItem(PN_ON)}catch(e){}};
async function pnPost(path,body){
  const r=await fetch(PN_API+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  let j={};try{j=await r.json()}catch(e){}
  return {ok:r.ok,status:r.status,j};
}

// 서비스 워커·공개 키는 창을 열 때 미리 받아 둠 → [알림 켜기]를 누른 뒤 네트워크를 기다리지 않고 바로 구독 (아이폰은 누른 직후가 안전)
let pnReg=null,pnKey=null;
async function pnPrepare(){
  if(!pnReg)pnReg=await navigator.serviceWorker.register("sw.js");
  if(!pnKey){const r=await fetch(PN_API+"push/key");if(!r.ok)throw new Error("key "+r.status);pnKey=(await r.json()).key}
  return pnReg;
}
// 구독을 만들거나(키가 바뀌었으면 새로) 지금 것을 Worker에 보냄. 권한이 이미 있어야 함
async function pnSync(){
  const reg=await pnPrepare();
  await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(sub&&sub.options&&sub.options.applicationServerKey){
    const a=new Uint8Array(sub.options.applicationServerKey),b=pnB64(pnKey);
    if(a.length!==b.length||a.some((x,i)=>x!==b[i])){await sub.unsubscribe().catch(()=>{});sub=null}
  }
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pnB64(pnKey)});
  const r=await pnPost("push/sub",{id:pnId(),sub:sub.toJSON(),l:state.lang});
  if(!r.ok)throw new Error("sub "+r.status);
  // sw.js의 pushsubscriptionchange가 쓸 값
  try{await (await caches.open("yd-push")).put("meta",new Response(JSON.stringify({id:pnId(),api:PN_API,l:state.lang,key:pnKey})))}catch(e){}
  pnSetOn(true);
}

// 지금 이 기기의 상태 → 창에 보여 줄 것
function pnState(){
  if(!pnSupported()){
    if(pnIOS())return pnStandalone()?"iosOld":"iosHome";
    return "none";
  }
  if(Notification.permission==="denied")return "denied";
  return Notification.permission==="granted"&&pnIsOn()?"on":"off";
}

function pnOpen(){
  if(document.querySelector(".pmodal"))return;
  const T=pnT();
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box pn-box" role="dialog" aria-modal="true" aria-labelledby="pn-h">
    <div class="qhead"><h2 id="pn-h">${esc(T.h)}</h2><div class="pn-cal-top"></div><p class="pn-msg"></p><p class="pn-note muted" aria-live="polite"></p></div>
    <div class="pm-act pn-act"></div>
    <div class="pn-cal-end"></div>
    <p class="pn-diag muted"></p></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove();document.getElementById("pnBell")?.focus()};
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();close()}};
  document.addEventListener("keydown",onKey);
  const msg=m.querySelector(".pn-msg"),note=m.querySelector(".pn-note"),act=m.querySelector(".pn-act"),diag=m.querySelector(".pn-diag");
  const calTop=m.querySelector(".pn-cal-top"),calEnd=m.querySelector(".pn-cal-end");
  let busy=false;
  const say=s=>{note.textContent=s||""};
  const render=()=>{
    const st=pnState(),T=pnT();
    msg.innerHTML=st==="on"?esc(T.isOn):st==="off"?esc(T.isOff):T[st]; // T[st]는 위에 적어 둔 문구(굵은 글씨 포함)
    const b=(k,cls)=>`<button class="btn ${cls||""}" type="button" data-pn="${k}">${esc(T[k])}</button>`;
    act.innerHTML=st==="on"?b("test")+b("off","ghost"):st==="off"||st==="denied"?b("on")+b("close","ghost"):b("close","ghost");
    // 📅 캘린더에 넣기 (js/19b-calendar.js): 웹 푸시가 안 되는 기기(아이폰 사파리 등)는 맨 위, 되는 기기는 맨 아래에 함께
    const cal=typeof calBlockHTML==="function"?calBlockHTML():"",noPush=st==="iosHome"||st==="iosOld"||st==="none";
    calTop.innerHTML=noPush?cal:"";calEnd.innerHTML=noPush?"":cal;
    // 시험할 때 두 기기를 비교하려고: 아이폰/안드로이드 · 홈 화면 앱 여부 · 권한
    diag.textContent=[pnIOS()?"iOS":/Android/.test(navigator.userAgent)?"Android":"PC",pnStandalone()?"app":"browser",
      "perm:"+("Notification" in window?Notification.permission:"-"),"push:"+(pnSupported()?"y":"n")].join(" · ");
  };
  // 켜기·테스트 전에 서비스 워커·키를 미리 받아 둠 (실패해도 버튼을 누를 때 다시 해 봄)
  if(pnSupported()&&Notification.permission!=="denied")pnPrepare().catch(()=>{});
  render();
  m.onclick=async e=>{
    if(e.target===m)return close();
    const k=e.target.closest("[data-pn]")?.dataset.pn;
    if(!k||busy)return;
    if(k==="close")return close();
    const T=pnT();busy=true;say(T.busy);
    try{
      if(k==="on"){
        // 권한 묻기는 누른 그 순간에 먼저 (중간에 다른 것을 기다리면 아이폰이 허락 창을 안 띄움)
        const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
        if(perm!=="granted"){say(perm==="denied"?T.denied:"");render();return}
        await pnSync();pnUnOff();pnPlanSend(true);say("");
      }else if(k==="test"){
        let r=await pnPost("push/test",{id:pnId(),l:state.lang});
        // 구독이 사라졌으면(앱을 지웠다 다시 추가 등) 다시 구독하고 한 번 더
        if(r.status===404||r.status===410){await pnSync();r=await pnPost("push/test",{id:pnId(),l:state.lang})}
        say(r.ok?T.sent:r.status===429?T.soon:T.fail);
      }else if(k==="off"){
        const reg=await navigator.serviceWorker.getRegistration();
        const sub=reg&&await reg.pushManager.getSubscription();
        if(sub)await sub.unsubscribe().catch(()=>{});
        await pnPost("push/off",{id:pnId()}).catch(()=>{});
        pnSetOn(false);pnPlanned=false;try{localStorage.setItem(PN_OFF,"1")}catch(e){}say(T.offDone);
      }
    }catch(err){say(T.fail);try{console.warn("[push]",err)}catch(x){}}
    finally{busy=false;if(k!=="test")render()}
  };
  m.querySelector("[data-pn]")?.focus();
}

// 머리글 🔔 버튼 (언어 버튼 옆)
function pnBell(){
  const bar=document.getElementById("langBar");
  if(!bar||document.getElementById("pnBell"))return;
  const b=document.createElement("button");
  b.id="pnBell";b.type="button";b.className="pn-bell";b.textContent="🔔";
  b.setAttribute("aria-label",pnT().bell);b.title=pnT().bell;
  b.onclick=pnOpen;
  bar.insertAdjacentElement("afterend",b);
}

/* ---------- 자동: 허락 받기 + 출발 일정 보내기 ---------- */
const pnUnOff=()=>{try{localStorage.removeItem(PN_OFF)}catch(e){}};
const pnWasOff=()=>{try{return localStorage.getItem(PN_OFF)==="1"}catch(e){return false}};
let pnPlanned=false,pnPlanLast="";
// 출발 일정(js/19-return-alert.js raPushInfo)을 Worker에 보냄. 같은 일정은 다시 안 보냄(force면 보냄)
async function pnPlanSend(force){
  const p=typeof raPushInfo==="function"?raPushInfo():null;
  if(!p||!pnIsOn())return;
  const key=JSON.stringify(p);
  if(!force&&key===pnPlanLast)return;
  pnPlanLast=key;
  try{
    const body={id:pnId(),l:state.lang,...p};
    let r=await pnPost("push/plan",body);
    if(r.status===404){await pnSync();r=await pnPost("push/plan",body)} // 서버에 구독이 없으면 다시 구독
    pnPlanned=r.ok;
    if(!r.ok)pnPlanLast="";
  }catch(e){pnPlanLast="";pnPlanned=false}
}
// 허락 창 (누른 직후에만 불러야 아이폰·크롬이 띄움)
async function pnAsk(){
  try{localStorage.setItem(PN_ASKED,ymdOf(new Date()))}catch(e){}
  try{
    const perm=await Notification.requestPermission();
    if(perm==="granted"){await pnSync();pnPlanSend(true)}
  }catch(e){}
}
let pnWaitTap=false;
function pnAuto(){
  if(!pnSupported()||pnWasOff())return;
  const perm=Notification.permission;
  if(perm==="granted"){
    (pnIsOn()?Promise.resolve():pnSync()).then(()=>pnPlanSend()).catch(()=>{});
    return;
  }
  if(perm!=="default"||pnWaitTap)return;
  try{if(localStorage.getItem(PN_ASKED)===ymdOf(new Date()))return}catch(e){}
  if(navigator.userActivation&&navigator.userActivation.isActive){pnAsk();return}
  pnWaitTap=true;
  const once=()=>{document.removeEventListener("click",once,true);pnWaitTap=false;if(Notification.permission==="default")pnAsk()};
  document.addEventListener("click",once,true);
}

// 페이지를 열 때: 켜 둔 기기면 구독을 다시 보내 맞춤 (권한은 이미 있으니 누르지 않아도 됨)
// 머리글 🔔는 뺌 (2026-12-10 사용자 요청): 결과 화면 출발 상자의 "귀선 알림 받기" 버튼으로 엶 (js/19-return-alert.js)
function pnBoot(){
  if(!pnSupported()||!pnIsOn())return;
  if(Notification.permission!=="granted"){pnSetOn(false);return}
  pnSync().catch(()=>{});
}
pnBoot();
