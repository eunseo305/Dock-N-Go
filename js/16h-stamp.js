/* 스탬프: 찍자마자 혜택 (2026-12-09 사용자 요청, 시연용)
   - 맛집 탭 광고(제휴) 가게 카드(js/11-food.js foodAdsHTML)에 "📷 QR 찍고 혜택 받기" 버튼
   - 누르면 ① QR 찍기 화면(시연: 버튼으로 찍은 것으로 함) → ② 쿠폰 화면(혜택·쿠폰 번호·시각, 직원에게 보여 주기)
     → 직원 확인을 누르면 "사용 완료"
   - 진짜 QR로도 됨: 가게 QR에 사이트 주소 + ?stamp=광고id (예: https://dockngo.vercel.app/?stamp=ad3)
     휴대폰 카메라로 찍어 사이트가 열리면 바로 쿠폰 화면
   - 찍은 기록은 이 휴대폰(localStorage "yd-stamps")에만 저장. 위치 정보는 쓰지 않음
     상인 대시보드에서 세려면 중계 서버(worker/) /log에 stamp 기록을 더해야 함 (아직 안 함)
   - 혜택 문구는 광고 가게의 promo(js/10-map.js ADT.promo) 그대로
   붙이는 법: index.html 에서 16e-food-pick.js 뒤, 14-start.js 바로 위 */

const STP_KEY="yd-stamps";
// QR 모양 그림 (시연용, 찍어도 아무 주소도 안 나옴)
const STP_QR='<svg class="stpqr" viewBox="-1 -1 23 23" width="120" height="120"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#0e2a33"><rect x="0" y="0" width="7" height="7"/><rect x="1" y="1" width="5" height="5" fill="#fff"/><rect x="2" y="2" width="3" height="3"/><rect x="14" y="0" width="7" height="7"/><rect x="15" y="1" width="5" height="5" fill="#fff"/><rect x="16" y="2" width="3" height="3"/><rect x="0" y="14" width="7" height="7"/><rect x="1" y="15" width="5" height="5" fill="#fff"/><rect x="2" y="16" width="3" height="3"/><path d="M8 0h1v1h-1zM9 0h1v1h-1zM11 0h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM11 1h1v1h-1zM12 1h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM11 5h1v1h-1zM9 6h1v1h-1zM11 6h1v1h-1zM12 6h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM11 7h1v1h-1zM1 8h1v1h-1zM4 8h1v1h-1zM9 8h1v1h-1zM11 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM16 8h1v1h-1zM0 9h1v1h-1zM9 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM17 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM20 10h1v1h-1zM2 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM12 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM0 12h1v1h-1zM1 12h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM13 15h1v1h-1zM15 15h1v1h-1zM16 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM9 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM11 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM18 18h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM17 19h1v1h-1zM20 19h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM16 20h1v1h-1zM20 20h1v1h-1z"/></g></svg>';
const STPT={
ko:{btn:"📷 QR 찍고 혜택 받기",got:"✓ 스탬프 받음 · 쿠폰 보기",used:"✓ 혜택 사용 완료",
  scanH:"가게 QR 찍기",scanP:"계산대에 있는 도크 앤 고 QR을 휴대폰 카메라로 찍어 주세요.",demo:"시연: 아래 버튼을 누르면 QR을 찍은 것으로 해요.",
  scanBtn:"QR 찍은 걸로 하기 (시연)",close:"닫기",okH:"스탬프 완료!",perk:"지금 받을 수 있는 혜택",code:"쿠폰 번호",at:"찍은 시각",
  show:"직원에게 이 화면을 보여 주세요.",staff:"직원 확인 (사용 완료)",doneH:"혜택을 받았어요",doneP:"맛있게 드세요! 배 시간도 잊지 마세요.",unknown:"이 QR의 가게를 찾지 못했어요."},
en:{btn:"📷 Scan QR for a perk",got:"✓ Stamped · view coupon",used:"✓ Perk used",
  scanH:"Scan the shop's QR",scanP:"Scan the Dock & Go QR code at the counter with your phone camera.",demo:"Demo: tap the button below to act as if you scanned it.",
  scanBtn:"Mark as scanned (demo)",close:"Close",okH:"Stamped!",perk:"Your perk right now",code:"Coupon no.",at:"Stamped at",
  show:"Show this screen to the staff.",staff:"Staff check (mark as used)",doneH:"Perk received",doneP:"Enjoy! And keep an eye on your ship time.",unknown:"We couldn't find the shop for this QR."},
ja:{btn:"📷 QRを読んで特典を受け取る",got:"✓ スタンプ済み・クーポンを見る",used:"✓ 特典使用済み",
  scanH:"お店のQRを読み取る",scanP:"レジにあるDock & GoのQRコードをスマホのカメラで読み取ってください。",demo:"デモ：下のボタンを押すと読み取ったことにします。",
  scanBtn:"読み取ったことにする（デモ）",close:"閉じる",okH:"スタンプ完了！",perk:"今すぐ使える特典",code:"クーポン番号",at:"読み取った時刻",
  show:"この画面をスタッフに見せてください。",staff:"スタッフ確認（使用済み）",doneH:"特典を受け取りました",doneP:"お楽しみください。出港時刻もお忘れなく。",unknown:"このQRのお店が見つかりませんでした。"},
zh:{btn:"📷 扫码领取优惠",got:"✓ 已盖章·查看优惠券",used:"✓ 优惠已使用",
  scanH:"扫描店铺二维码",scanP:"请用手机相机扫描收银台上的 Dock & Go 二维码。",demo:"演示：点击下方按钮即视为已扫码。",
  scanBtn:"视为已扫码（演示）",close:"关闭",okH:"盖章完成！",perk:"现在可享的优惠",code:"优惠券编号",at:"扫码时间",
  show:"请向店员出示此页面。",staff:"店员确认（已使用）",doneH:"已领取优惠",doneP:"祝您用餐愉快，别忘了登船时间。",unknown:"找不到此二维码对应的店铺。"}};
const stpT=()=>STPT[state.lang]||STPT.en;
function stpAll(){try{return JSON.parse(localStorage.getItem(STP_KEY)||"{}")||{}}catch(e){return {}}}
function stpSave(o){try{localStorage.setItem(STP_KEY,JSON.stringify(o))}catch(e){}}
// 쿠폰 번호: 가게 id + 찍은 시각으로 만든 짧은 번호 (시연용, 서버 확인 없음)
const stpCode=(id,at)=>"DG-"+id.toUpperCase()+"-"+String(Math.floor(at/1000)%100000).padStart(5,"0");
const stpTime=at=>{const d=new Date(at);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`};

// 광고 카드에 버튼 넣기 ("지도에서 보기" 버튼 뒤)
const stpBaseHTML=foodHTML;
foodHTML=function(r){
  const html=stpBaseHTML(r),T=stpT(),all=stpAll();
  return html.replace(/(<button type="button" class="fadd" data-adgo="([^"]+)">[^<]*<\/button>)/g,(m,btn,aid)=>{
    const s=all[aid],txt=s?(s.used?T.used:T.got):T.btn;
    return `${btn}<button type="button" class="fadd stpbtn${s?" on":""}" data-stamp="${esc(aid)}">${esc(txt)}</button>`;
  });
};
const stpBaseWire=wireFood;
wireFood=function(r){
  stpBaseWire(r);
  document.querySelectorAll("#foodSec [data-stamp]").forEach(b=>b.onclick=e=>{
    e.stopPropagation();const id=b.dataset.stamp;
    stpAll()[id]?stpCoupon(id,()=>stpRedraw(r,id)):stpScan(id,()=>stpRedraw(r,id));
  });
};
function stpRedraw(r,id){
  const sec=document.getElementById("foodSec");if(!sec)return;
  const y=window.scrollY;sec.innerHTML=foodHTML(r);wireFood(r);window.scrollTo(0,y);
  sec.querySelector(`[data-stamp="${id}"]`)?.focus({preventScroll:true});
}

// 팝업 틀 (js/12-result.js askModal과 같은 모양)
function stpModal(inner,wire,done){
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box stpbox" role="dialog" aria-modal="true" aria-labelledby="stp-h">${inner}</div>`;
  document.body.appendChild(m);
  const prev=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prev;m.remove();done&&done()};
  const onKey=e=>{if(e.key==="Escape")close()};
  document.addEventListener("keydown",onKey);
  m.onclick=e=>{if(e.target===m||e.target.closest("[data-stp-close]"))close()};
  wire&&wire(m,close);
  (m.querySelector(".btn:not(.ghost)")||m.querySelector("button"))?.focus();
}
const stpShop=id=>ADS.find(a=>a.id===id)||null;
const stpPerk=a=>(ADT[state.lang]||ADT.en).promo[a.promo];

// ① QR 찍기 화면 (시연)
function stpScan(id,done){
  const a=stpShop(id),T=stpT();if(!a)return;
  stpModal(`<div class="qhead"><h2 id="stp-h">${esc(T.scanH)}</h2><p class="muted">${esc(T.scanP)}</p></div>
    <div class="stpcam" aria-hidden="true">${STP_QR}<b>${esc(adName(a,state.lang))}</b></div>
    <p class="muted stpdemo">${esc(T.demo)}</p>
    <div class="pm-act"><button class="btn ghost" type="button" data-stp-close>${esc(T.close)}</button><button class="btn" type="button" data-stp-scan>${esc(T.scanBtn)}</button></div>`,
    (m,close)=>{m.querySelector("[data-stp-scan]").onclick=()=>{
      const all=stpAll(),at=Date.now();all[id]={at,code:stpCode(id,at),used:false};stpSave(all);
      close();stpCoupon(id,done);
    }},null);
}
// ② 쿠폰 화면
function stpCoupon(id,done){
  const a=stpShop(id),T=stpT(),s=stpAll()[id];
  if(!a||!s){if(!a)stpModal(`<div class="qhead"><h2 id="stp-h">${esc(T.unknown)}</h2></div><div class="pm-act"><button class="btn" type="button" data-stp-close>${esc(T.close)}</button></div>`,null,done);return}
  const head=s.used?`<h2 id="stp-h">✓ ${esc(T.doneH)}</h2><p class="muted">${esc(T.doneP)}</p>`:`<h2 id="stp-h">✓ ${esc(T.okH)}</h2><p class="muted">${esc(T.show)}</p>`;
  stpModal(`<div class="qhead">${head}</div>
    <div class="stpcoupon${s.used?" used":""}">
      <span class="stpshop">${esc(adName(a,state.lang))}</span>
      <span class="muted">${esc(T.perk)}</span>
      <strong class="stpperk">${esc(stpPerk(a))}</strong>
      <span class="stpmeta">${esc(T.code)} <b>${esc(s.code)}</b> · ${esc(T.at)} ${esc(stpTime(s.at))}</span>
    </div>
    <div class="pm-act"><button class="btn ghost" type="button" data-stp-close>${esc(T.close)}</button>${s.used?"":`<button class="btn" type="button" data-stp-use>${esc(T.staff)}</button>`}</div>`,
    (m,close)=>{const u=m.querySelector("[data-stp-use]");if(u)u.onclick=()=>{
      const all=stpAll();if(all[id])all[id].used=true;stpSave(all);close();stpCoupon(id,null);
    }},done);
}

// 진짜 QR: 사이트 주소?stamp=광고id 로 열리면 찍은 것으로 하고 쿠폰을 보여 줌
(function(){
  const id=(location.search.match(/[?&]stamp=([a-z0-9]+)/i)||[])[1];
  if(!id)return;
  addEventListener("load",()=>setTimeout(()=>{
    if(stpShop(id)){const all=stpAll();if(!all[id]){const at=Date.now();all[id]={at,code:stpCode(id,at),used:false};stpSave(all)}}
    stpCoupon(id,()=>{if(lastR&&document.getElementById("foodSec"))stpRedraw(lastR,id)});
  },1200));
})();
