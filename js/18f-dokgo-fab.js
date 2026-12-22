/* AI 챗봇 버튼(#teamFab) 그림을 크루즈 배 → 마스코트 '독고' 얼굴로 바꿈 (2026-12-14 사용자 요청)
   - 원래 배 그림 코드(js/18b-team-chat.js의 SHIP_SVG)는 그대로 두고, 버튼이 만들어지면 그림만 갈아 끼움
   - 끌어서 옮기기·"AI" 꼬리표·말풍선·크리스마스 모자는 그대로
   - 되돌리려면 index.html에서 이 파일을 불러오는 줄만 지우면 됨 */
(function(){
  const FACE_SRC="img/dokgo-face.png";

  const st=document.createElement("style");
  st.textContent=`
.teamship .ts-face{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;pointer-events:none;-webkit-user-drag:none;
  transform-origin:50% 85%;animation:dokgoBob 14s ease-in-out infinite}
@keyframes dokgoBob{0%,18%,100%{transform:none}3%,9%,15%{transform:translateY(-1px) rotate(-6deg)}6%,12%{transform:translateY(1px) rotate(6deg)}}
@media (prefers-reduced-motion:reduce){.teamship .ts-face{animation:none}}`;
  document.head.appendChild(st);

  // 버튼 안의 배 그림(svg)을 독고 얼굴 사진으로 바꿈
  function swap(b){
    if(!b||b.querySelector(".ts-face"))return;
    const svg=b.querySelector("svg");
    if(!svg)return;
    const img=document.createElement("img");
    img.className="ts-face";img.src=FACE_SRC;img.alt="";img.setAttribute("aria-hidden","true");img.draggable=false;
    svg.replaceWith(img);
  }

  // 버튼은 필요할 때 나중에 만들어지므로, 생기는 순간을 지켜봄
  swap(document.getElementById("teamFab"));
  new MutationObserver(()=>swap(document.getElementById("teamFab")))
    .observe(document.body,{childList:true,subtree:true});
})();

/* 화면 맨 아래 도고 인스타그램 링크(index.html .dg-foot) 글자를 언어에 맞춤 (2026-12-22 피드백: 다른 언어에서도 한국어로 나옴)
   - 마스코트 이름은 AI 챗봇 창 제목(js/18b-team-chat.js h)과 같게
   - 언어를 바꾸면 renderLang(js/06-app.js)이 <html lang>을 바꾸므로 그걸 보고 다시 씀 */
const DG_FOOT_T={
  ko:{name:"도고",aria:"도고 인스타그램 @dock.go_6 (새 창)"},
  en:{name:"Dogo",aria:"Dogo on Instagram @dock.go_6 (opens in a new window)"},
  ja:{name:"ドゴ",aria:"ドゴのInstagram @dock.go_6（新しいウィンドウで開きます）"},
  zh:{name:"多高",aria:"多高的 Instagram @dock.go_6（在新窗口打开）"}
};
(function(){
  function fill(){
    const a=document.querySelector(".dg-foot a"),s=a&&a.querySelector("span");
    if(!s)return;
    const P=DG_FOOT_T[state.lang]||DG_FOOT_T.en;
    a.setAttribute("aria-label",P.aria);
    s.innerHTML=`${esc(P.name)} Instagram <b>@dock.go_6</b>`;
  }
  fill();
  new MutationObserver(fill).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();
