/* 영도 날씨 칸 접기·펴기
   담당: ③ AI·동선

   하는 일
   - 15-weather.js 가 결과 화면에 끼워 넣은 날씨 칸(.wxauto)을 누르면 펴지는 상자(<details>)로 바꿈.
     접힘: 제목·날짜 + 날씨 아이콘 + 최고/최저 기온 + ▾
     펼침: 최고·최저, 강수량(강수확률), 바람 칸 + 동선 안내 + 출처
   - 처음엔 접혀 있음. 날씨가 늦게 도착해 화면을 다시 그려도 펼친 상태는 그대로 둠.
   - 예보를 불러오는 중·실패·예보 없음일 때는 접을 내용이 없어서 그대로 둠.

   붙이는 법
   - index.html 에서 15-weather.js 다음 줄에 <script src="js/15b-weather-fold.js"></script>
     (15-weather.js 가 감싼 renderResult 를 한 번 더 감싸므로 그보다 뒤에 있어야 함) */

let wxFoldOpen=false;
const WXF_MORE={ko:"자세히",en:"Details",ja:"詳しく",zh:"详情"};

(function injectWxFoldCSS(){
  if(document.getElementById("wx-fold-css"))return;
  const st=document.createElement("style");st.id="wx-fold-css";
  st.textContent=`
.wxf>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.wxf>summary::-webkit-details-marker{display:none}
.wxf>summary:focus-visible{outline:2px solid var(--sea,#0d4a5c);outline-offset:4px;border-radius:8px}
.wxf>summary>b{font-size:14.5px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.wxf-t{font-size:15px;font-variant-numeric:tabular-nums;flex-shrink:0}
.wxf-more{margin-left:auto;flex-shrink:0;display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--sea,#0d4a5c);font-weight:600}
@media (max-width:380px){.wxf-more span{display:none}}
.wxf-more i{font-style:normal;display:inline-block;transition:transform .2s}
.wxf[open] .wxf-more i{transform:rotate(180deg)}
.wxf-body{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.wxf-body>small{font-size:11.5px;opacity:.6}`;
  document.head.appendChild(st);
})();

(function hookWeatherFold(){
  const origRender=renderResult;
  renderResult=function(s,a){
    origRender(s,a);
    const box=s.querySelector(".wxauto");
    // 예보 칸(.wxa-grid)이 있을 때만 접음
    if(!box||!box.querySelector(".wxa-grid")||box.querySelector(".wxf"))return;
    const hd=box.querySelector(".wxa-hd");
    const info=wxSummary();
    const deg=v=>v==null?"–":Math.round(v)+"°";

    const det=document.createElement("details");
    det.className="wxf";det.open=wxFoldOpen;
    const sum=document.createElement("summary");
    // 한 줄: 제목·날짜 + 아이콘·최고/최저 + 자세히 ▾
    const title=hd&&hd.querySelector("b");
    if(title)sum.appendChild(title);
    sum.insertAdjacentHTML("beforeend",
      `<strong class="wxf-t">${WX_ICON[info.cat]||""} ${deg(info.tMax)} / ${deg(info.tMin)}</strong>`+
      `<span class="wxf-more"><span>${WXF_MORE[state.lang]||WXF_MORE.en}</span> <i aria-hidden="true">▾</i></span>`);
    const body=document.createElement("div");body.className="wxf-body";
    // "지금 ○° (관측)" 문구는 줄이 길어지지 않게 펼친 쪽 맨 위로 옮김
    const now=hd&&hd.querySelector(".wxa-now");
    if(now)body.appendChild(now);
    if(hd)hd.remove();
    while(box.firstChild)body.appendChild(box.firstChild);
    det.append(sum,body);
    box.appendChild(det);
    det.addEventListener("toggle",()=>{wxFoldOpen=det.open});
  };
})();

/* ---------- 날씨 칸 밑 "터미널로 출발 / 터미널 도착 기한" 상자 줄이기 ----------
   12-result.js 의 .alert 상자에서 출발·도착 시간 줄, 출항 안내, 여유 시간은 숨김.
   배를 놓칠 수 있다는 경고(.over: 기한 초과·시간 부족)는 있을 때만 남김.
   경고가 없으면 상자를 통째로 숨김. (도착 기한은 여유 시간 팝업 12b-spare-popup.js 에는 그대로 나옴) */
(function hookHideTerminalBox(){
  const origRender=renderResult;
  renderResult=function(s,a){
    origRender(s,a);
    const box=s.querySelector(".alert");
    if(!box)return;
    const warn=box.querySelector(".over");
    // hidden 속성은 CSS 의 display:flex / block 에 밀리므로 style 로 직접 숨김
    if(!warn){box.style.display="none";return}
    for(const el of box.children)if(!el.classList.contains("over"))el.style.display="none";
    warn.style.marginTop="0";
  };
})();
