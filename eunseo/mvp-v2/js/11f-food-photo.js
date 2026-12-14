/* ---------- 🍽️ 맛집 사진 ----------
   사진 파일: img/food/<id>.jpg  (id는 아래 FOOD_PHOTO_ID 표, 사진 넣는 법은 img/food/README.md)
   - 파일 이름을 한글이 아닌 영어 id로 하는 이유: 맥에서 올린 한글 파일 이름은 글자가 쪼개져 저장돼(NFD) 사이트에서 사진을 못 찾는 일이 생김.
     번호(1.jpg)도 목록 순서가 바뀌면 다른 가게 사진이 떠서 쓰지 않음
   - 피아크·모모스·해녀촌처럼 관광지에도 있는 가게라도 맛집 사진은 img/food/ 사진을 씀 (2026-12-03 팀이 맛집용 사진을 따로 넣음)
   - 사진 파일이 없으면: 맛집 목록에는 사진 칸이 안 보이고, 경로 지도(📷 사진 켜기)에는 "사진 준비 중" 카드가 보임
   - foods.json(한국관광공사)으로 새로 붙은 가게는 id가 없어 사진도 없음. 목록(js/11-food.js)에 옮겨 적을 때 여기에도 id를 더해 주세요 */
const FOOD_PHOTO_ID={
  "카페 385":"cafe385",
  "피아크 카페&베이커리":"peak",
  "그라치에":"grazie",
  "스페이스 원지":"spacewonji",
  "몽작":"mongjak",
  "미피카페 부산":"miffy",
  "재기돼지국밥":"jaegi",
  "모모스 로스터리 & 커피바":"momos",
  "에테르":"ether",
  "오구카페":"ogu",
  "아르프":"arp",
  "도날드즉석떡볶이":"donald",
  "리스보아":"lisboa",
  "선생조고매":"jogomae",
  "아델라베일리 부산":"adela",
  "영도해녀촌":"haenyeo",
  "아트센트":"artscent",
  "제주복국":"jejubok",
  "청해수산":"cheonghae",
  "태종대짬뽕":"tjdjjamppong",
  "목장원":"mokjangwon",
  "화목정따로국밥":"hwamokjeong",
  "선인장식당 영도본점":"cactus",
  "사카나":"sakana",
  "빨간등대 영도본점":"redlighthouse",
  "무명일기":"mumyeong",
  "토로":"toro",
  "영도면옥":"myeonok",
  "신기커피영도":"singi",
  "금영돼지국밥":"geumyeong",
  "비엘르":"bielle",
  "라운지비":"loungeb",
  "작은시장횟집":"jageunsijang",
  "도요":"doyo",
  "영도횟집":"yeongdohoe",
  "화복반점":"hwabok",
  "백설대학":"baekseol",
  "태종대암소한마당":"amso",
  "또시아":"ddosia"
};
function foodPhotoSrc(f){
  const id=f&&FOOD_PHOTO_ID[f.n];
  return id?"img/food/"+id+".jpg":null;
}
// 경로에 넣은 맛집(state.customPlaces, id = foodPid)의 사진. 지도 사진 카드(js/10-map.js photoSrc)가 씀
function foodPhotoByPid(pid){
  const f=FOOD.find(x=>x.ll&&foodPid(x)===pid);
  return f?foodPhotoSrc(f):null;
}
