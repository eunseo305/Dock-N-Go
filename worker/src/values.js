/* AI 답에 허용하는 값 (index.js의 프롬프트·clean()이 씀)
   페이지(js/07-ai.js)도 같은 값을 씀: 페이지는 KW(단어 찾기 목록)의 키에서 만들고,
   두 곳이 같은지는 tests/ai-values.mjs 가 확인함 → 여기 값을 바꾸면 페이지 KW·MOOD_KW도 같이 고쳐야 테스트가 통과함 */

export const NAT = ["ja", "zh", "tw", "us", "kr", "other"];
export const COMP = ["solo", "couple", "friends", "family", "care", "both", "fam"];
export const INTERESTS = ["food", "cafe", "photo", "view", "culture", "beauty", "activity"];
// 먹고 싶은 것 (페이지 js/16c-custom-mood.js MOOD_KW의 키 안에 있어야 함. 페이지에만 있는 raw(회)는 단어 찾기 전용)
export const MOODS = ["drink", "soju", "beer", "wine", "cocktail", "trad", "sea", "soup", "stew", "spicy", "meat", "noodle", "vegan", "cheap", "dessert", "view",
  "western", "italian", "japanese", "chinese", "korean", "snack", "chicken"];
