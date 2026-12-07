/* 관광지 별점. 이용 통계는 관리자 페이지(admin/)에서 봄
   담당: ④ 데이터·운영

   화면에 보이는 별점 = 구글 지도 값 (PLACE_GOOGLE, 2026-12-07 사용자 요청: 시연용 숫자를 "이용자 후기 평균"이라고 보여 주던 것 고침)
   - 출처·검색어·확인 필요한 곳: research/구글-별점-관광지22-2026-12-07.md
   - 구글에 별점이 없는 곳(동삼어촌체험마을·봉래시장)은 null → 결과 화면에 별점을 안 보여 줌
   - 아래 RATING·RCOUNT는 예전 시연용 숫자. 화면에는 안 쓰고, 추천 엔진(js/09-engine.js)의 점수 가중치로만 남아 있음 */

const RATING={museum:4.4,taejongdae:4.7,gamji:4.5,haenyeo:4.6,huinnyeoul:4.8,trail:4.3,kkangkkangi:4.1,bongnae:4.2,bridge:3.9,lotte:4.6,daiso:4.3,oliveyoung:4.5,samjin:4.5,namhang:4.2,momos:4.6,peak:4.5,heilleu:4.5,isongdo:4.4,arte:4.6,jonaegi:4.1,zipline:4.5,dongsam:4.3};
const RCOUNT={museum:86,taejongdae:212,gamji:97,haenyeo:64,huinnyeoul:175,trail:41,kkangkkangi:28,bongnae:52,bridge:39,lotte:143,daiso:58,oliveyoung:74,samjin:118,namhang:37,momos:96,peak:121,heilleu:44,isongdo:33,arte:109,jonaegi:19,zipline:57,dongsam:26};
// [별점, 리뷰 수] 구글 지도 검색 화면 값 (2026-12-07). null = 구글에 별점 없음
const PLACE_GOOGLE_DATE="2026-12-07";
const PLACE_GOOGLE={
 samjin:[4.3,1830],haenyeo:[3.4,341],namhang:[4.1,880],momos:[4.5,1091],peak:[4.2,2861],heilleu:[4.2,62],
 huinnyeoul:[4.4,9255],isongdo:[4.3,44],museum:[4.4,6071],arte:[4.8,3227],jonaegi:[4.2,32],
 daiso:[4.0,350],oliveyoung:[3.0,2],lotte:[4.3,14354],zipline:[4.4,180],taejongdae:[4.0,6231],
 dongsam:null,gamji:[4.0,503],bongnae:null,kkangkkangi:[3.8,311],trail:[4.4,1351],bridge:[4.4,914]};
// 화면에 보여 줄 별점: 구글 값만 (이 기기에 남긴 후기는 섞지 않음. 후기는 js/13d-stats.js가 서버로 보냄). 없으면 null
function placeRating(id){
  const g=PLACE_GOOGLE[id];
  return g?{avg:g[0].toFixed(1),n:g[1].toLocaleString("en-US")}:null;
}
const mapLinks=(p,L)=>{const nv=L==="ko"?"네이버 지도":"NAVER Map";const q=encodeURIComponent((p.out?"부산 ":"부산 영도 ")+p.name.ko.replace(/ \(.*\)/,""));return `<span class="maps"><a href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${nv}</a></span>`};
