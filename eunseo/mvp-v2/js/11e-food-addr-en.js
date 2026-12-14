/* 맛집 주소 영문 표기 (영·일·중 화면)
   담당: ③ AI·동선

   - 결과 화면 맛집 탭에서 한국어 주소(.fad)는 택시 기사에게 보여 주기 좋으니 그대로 두고, 그 밑에 영문 주소를 작게 더함
     "태종로99번길 35 1층" → "35 Taejong-ro 99beon-gil, 1F" (일본어·중국어 화면도 영문)
   - 도로 이름 표기는 국어의 로마자 표기법으로 옮긴 것. [확인 필요: 도로명주소 안내시스템(juso.go.kr)의 공식 영문 도로명과 같은지]
   - 표에 없는 도로·덧붙임 글이면 영문 줄을 그리지 않음
   - 가게 이름·소개·영업시간 번역은 js/11d-food-names.js (팀원 작업)

   붙이는 법: index.html 에서 11d-food-names.js 다음 줄 */

const FOOD_ROAD={"태종로":"Taejong-ro","해양로":"Haeyang-ro","청학동로":"Cheonghakdong-ro","봉래나루로":"Bongnaenaru-ro",
 "남항서로":"Namhangseo-ro","와치로":"Wachi-ro","절영로":"Jeoryeong-ro","꿈나무길":"Kkumnamu-gil","벚꽃길":"Beotkkot-gil",
 "중리남로":"Jungninam-ro","하나길":"Hana-gil","동삼로":"Dongsam-ro","작은시장1길":"Jageunsijang 1-gil","남항로":"Namhang-ro","일산봉로":"Ilsanbong-ro"};
const FOOD_ADDR_REST={"":"","1층":"1F","2층":"2F","3층":"3F","호텔아델라 24층":"Hotel Adela 24F",
 "(중리 해녀문화전시관 옆)":"(next to Jungni Haenyeo Culture Hall)","절영아파트 상가":"Jeoryeong Apt. shops"};
function foodAddrEn(a){
  const m=/^(.+?)(?:(\d+)번길)?\s+(\d+(?:-\d+)?)\s*(.*)$/.exec(String(a||"").trim());
  if(!m)return "";
  const road=FOOD_ROAD[m[1]],rest=FOOD_ADDR_REST[m[4].trim()];
  if(!road||rest==null)return "";
  return `${m[3]} ${road}${m[2]?` ${m[2]}beon-gil`:""}${rest?`, ${rest}`:""}`;
}

(function hookFoodAddrEn(){
  const orig=foodHTML;
  foodHTML=function(r){
    const html=orig(r);
    if(state.lang==="ko")return html;
    const t=document.createElement("template");t.innerHTML=html;
    t.content.querySelectorAll("li.fd .fad").forEach(ad=>{
      const en=foodAddrEn(ad.textContent);if(!en)return;
      ad.lang="ko";
      const s=document.createElement("small");s.className="fad-en";s.textContent=en;ad.after(s);
    });
    return t.innerHTML;
  };
  const st=document.createElement("style");
  st.textContent=`.fd .fad-en{display:block;font-size:12px;opacity:.6}`;
  document.head.appendChild(st);
})();
