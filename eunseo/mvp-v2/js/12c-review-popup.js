/* 앱 후기 팝업: 탭에 들어가지 않아도 이 앱(도크 앤 고)에 대한 별점·한 줄 후기를 남길 수 있게 함
   담당: ② 화면
   - 결과 화면 아래 버튼 줄에 "⭐" 버튼: 누르면 언제든 팝업이 열림
   - 결과 화면을 REVIEW_DELAY 동안 보고 있으면 저절로 한 번 띄움
     · 후기를 보냈으면 다시 띄우지 않음
     · "나중에"를 눌렀으면 하루 뒤에 다시 띄움
     · 다른 팝업(여유 시간 등)이 열려 있으면 그게 닫힌 뒤에 띄움
   - 보내는 곳: saveReview (기기에 저장 + js/13d-stats.js가 서버로 보냄). 장소 칸은 "app"
     → 관리자 페이지(admin/admin.js) 후기 목록에 "📱 앱 후기"로 보임 */

const REVIEW_DELAY=90*1000;          // 결과 화면을 이만큼 보고 있으면 저절로 띄움
const REVIEW_LATER=24*60*60*1000;    // "나중에" 누른 뒤 다시 띄우기까지
const REVIEWT={
  ko:{btn:"⭐ 후기",h:"도크 앤 고, 어떠셨나요?",p:"별점을 눌러 주세요. 다음 관광객을 위한 앱을 만드는 데 쓰여요.",stars:"별점",star:n=>`${n}점`,text:"한 줄 후기 (선택)",send:"보내기",later:"나중에",thanks:"감사합니다! 후기가 잘 전달됐어요.",ok:"닫기"},
  en:{btn:"⭐ Review",h:"How was Dock & Go?",p:"Tap a star rating. It helps us improve the app for the next traveller.",stars:"Rating",star:n=>`${n} star${n>1?"s":""}`,text:"One-line review (optional)",send:"Send",later:"Later",thanks:"Thank you! Your review has been sent.",ok:"Close"},
  ja:{btn:"⭐ 感想",h:"ドック＆ゴーはいかがでしたか？",p:"星を選んでください。次の旅行者のためにアプリを良くするのに使います。",stars:"評価",star:n=>`${n}点`,text:"ひとこと感想（任意）",send:"送信",later:"あとで",thanks:"ありがとうございます！感想を受け取りました。",ok:"閉じる"},
  zh:{btn:"⭐ 评价",h:"Dock & Go 好用吗？",p:"请点选星级。您的评价将帮助我们为下一位游客改进应用。",stars:"评分",star:n=>`${n}星`,text:"一句话评价（可选）",send:"提交",later:"以后再说",thanks:"谢谢！评价已提交。",ok:"关闭"}
};

const reviewMark=()=>{try{return JSON.parse(localStorage.getItem("yd-app-review")||"null")}catch(e){return null}};
const reviewSetMark=v=>{try{localStorage.setItem("yd-app-review",JSON.stringify({v,ts:Date.now()}))}catch(e){}};
function reviewDue(){
  const m=reviewMark();
  if(!m)return true;
  if(m.v==="sent")return false;
  return Date.now()-m.ts>REVIEW_LATER;
}

function showReviewPopup(auto){
  if(document.querySelector(".pmodal"))return false;
  const P=REVIEWT[state.lang]||REVIEWT.en;
  let stars=0;
  const m=document.createElement("div");m.className="pmodal";
  m.innerHTML=`<div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="rv-t">
    <div class="qhead"><h2 id="rv-t">${esc(P.h)}</h2><p>${esc(P.p)}</p></div>
    <div class="rv-stars" role="radiogroup" aria-label="${esc(P.stars)}">
      ${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="false" aria-label="${esc(P.star(n))}" data-rv-star="${n}">★</button>`).join("")}
    </div>
    <textarea id="rv-text" maxlength="300" placeholder="${esc(P.text)}" aria-label="${esc(P.text)}"></textarea>
    <div class="pm-act"><button class="btn ghost" type="button" data-rv="later">${esc(P.later)}</button>
      <button class="btn" type="button" data-rv="send" disabled>${esc(P.send)}</button></div></div>`;
  document.body.appendChild(m);
  const prevOv=document.body.style.overflow;document.body.style.overflow="hidden";
  const close=()=>{document.removeEventListener("keydown",onKey);document.body.style.overflow=prevOv;m.remove()};
  // 직접 연 팝업을 그냥 닫으면 기록을 바꾸지 않음. 저절로 뜬 팝업을 닫으면 "나중에"로 봄
  const dismiss=()=>{if(auto)reviewSetMark("later");close()};
  const onKey=e=>{if(e.key==="Escape"){e.preventDefault();dismiss()}};
  document.addEventListener("keydown",onKey);
  const btns=[...m.querySelectorAll("[data-rv-star]")],sendBtn=m.querySelector('[data-rv="send"]');
  const paint=()=>btns.forEach((b,i)=>{b.classList.toggle("on",i<stars);b.setAttribute("aria-checked",String(i+1===stars))});
  btns.forEach(b=>b.onclick=()=>{stars=+b.dataset.rvStar;paint();sendBtn.disabled=false});
  m.querySelector('[data-rv="later"]').onclick=dismiss;
  m.onclick=e=>{if(e.target===m)dismiss()};
  sendBtn.onclick=()=>{
    if(!stars)return;
    saveReview({place:"app",stars,text:m.querySelector("#rv-text").value.trim().slice(0,300),ts:Date.now()});
    reviewSetMark("sent");
    m.querySelector(".pm-box").innerHTML=`<div class="qhead"><h2 id="rv-t">🙏 ${esc(P.thanks)}</h2></div>
      <div class="pm-act"><button class="btn" type="button" data-rv="ok">${esc(P.ok)}</button></div>`;
    const ok=m.querySelector('[data-rv="ok"]');ok.onclick=close;ok.focus();
  };
  btns[0].focus();
  return true;
}

{
  let reviewTimer=null;
  const tryAuto=()=>{
    reviewTimer=null;
    if(state.screen!=="result"||!reviewDue())return;
    // 다른 팝업이 열려 있으면 잠시 뒤 다시 봄
    if(!showReviewPopup(true))reviewTimer=setTimeout(tryAuto,15000);
  };
  // 결과 화면 A1 (spec-v2): 그린 뒤 후기 버튼을 붙임. 20-stamp(A11)가 이 버튼을 스탬프로 바꾸므로 그보다 먼저
  onResult({id:"review",order:10,after(s,a){
    const P=REVIEWT[state.lang]||REVIEWT.en;
    const b=document.createElement("button");
    b.className="btn ghost";b.type="button";b.id="reviewBtn";b.textContent=P.btn;
    b.onclick=()=>showReviewPopup(false);
    a.append(b); // 순서: 이전 · 처음부터 · 후기
    // 경로를 고칠 때마다 다시 그려지므로, 타이머는 처음 한 번만 걸어 둠
    if(!reviewTimer&&reviewDue())reviewTimer=setTimeout(tryAuto,REVIEW_DELAY);
  }});
}
