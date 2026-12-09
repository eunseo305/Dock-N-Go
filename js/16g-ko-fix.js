/* 한국어 "못 먹는 것" 읽기 고침 (2026-12-09 사용자 요청: "뭘 못 먹는다고 했는데 그걸 추천해 주는 걸 막는 용도로, 훈련의 일종으로")
   원본 파일(js/16c-custom-mood.js)은 건드리지 않고, 여기서 단어를 더하고 moodScan을 덧씌움.
   이 파일을 index.html에서 빼면 고치기 전으로 돌아감. 테스트: node tests/run-ko.mjs (tests/ko-cases.mjs)

   AI 없이 단어로 읽을 때(AI 무료 한도가 떨어진 날 등) 틀렸던 것:
   1. "해산물 먹으면 탈 나요" → 해산물을 **먹고 싶다**로 읽음 (탈 나요·배탈·두드러기·안 맞아요를 모름)
   2. "해산물이랑 고기 둘 다 못 먹어요" → 고기만 빼고 해산물은 **먹고 싶다**로 읽음
      ("못 먹어요"가 바로 앞 낱말에만 붙고 랑·하고·와·과·쉼표를 넘어가지 않았음)
      → 이제 "A랑 B 못 먹어요 / 빼고 / 말고 / 싫어요 / 알레르기"는 A·B 둘 다 안 먹는 것
        (2026-12-03에 정한 "고기랑 회 말고 → 고기는 원함"도 이제 둘 다 빼는 것으로 바뀜, 2026-12-09 사용자 확인: 이대로 둠)
      → 그 낱말에 따로 "먹고 싶어요·좋아요"가 붙어 있으면 그대로 원하는 것
   3. "날것은 못 먹어요" → 날것이 회인 줄 모름
   4. "술은 안 마시는데" → 안 마신다는 말을 모름 (안 먹·못 먹만 알았음)
   5. "면은 못 먹어요", "밀가루 못 먹어요" → 면·밀가루를 모름 */

/* ---------- 3. 날것 = 회 ---------- */
MOOD_KW.raw.push("날것","날 것","생것","날음식","날 음식");
/* ---------- 5. 면·밀가루 = 면 요리 (2026-12-09: "면은 못 먹어요"·"밀가루 못 먹어요"를 아예 못 읽었음) ----------
   한 글자 "면"은 먹으면·라면·면세점 속에 들어가므로 회와 같이 앞이 빈칸이고 뒤가 조사·빈칸일 때만 */
MOOD_KW.noodle.push(/(^|[\s,.])면(?=\s|$|[,.]|이|은|을|도|랑|이랑|하고|요리|류|으로)/,"밀가루","글루텐");

/* ---------- 1. "먹으면 탈 나요" → "못 먹어" ---------- */
// 먹으면/먹고 나면 + (배)탈·두드러기·체해요·안 맞아요·아파요·토해요·설사·가려워요
const KO_SICK_RE=/먹(?:으면|고 ?나면|기만 ?하면|으니까|었더니)\s?(?:배\s?)?(?:탈|두드러기|체해|체하|체했|안 ?맞|아파|아프|토해|토하|설사|가려|간지러|힘들)[가-힣]*/g;
// "해산물은 몸에 안 맞아요", "체질에 안 맞아요"
const KO_NOFIT_RE=/(?:몸에|체질에|체질상)\s?(?:잘\s?)?안 ?맞[가-힣]*/g;
// "술은 안 마시는데" → "안 먹" (원래 함수는 안 먹·못 먹만 앎. 4. 2026-12-09: 수제맥주가 대표인 스페이스 원지가 코스에 들어갔음)
const KO_NODRINK_RE=/(안|못)\s?마(?:시|셔|셨)/g;
const koSick=s=>String(s||"").replace(KO_SICK_RE," 못 먹어 ").replace(KO_NOFIT_RE," 못 먹어 ").replace(KO_NODRINK_RE,"$1 먹");

/* ---------- 2. "A랑 B 못 먹어요" → A도 안 먹는 것 ---------- */
// 한 덩어리(문장)를 나누는 말: 문장 끝, 는데·지만·근데·그런데
const KO_CLAUSE_RE=/[.!?\n。！？]|는데|지만|근데|그런데|그렇지만/;
// 안 먹는다는 말 (js/16c-custom-mood.js MOOD_NEG_AFTER의 한국어 쪽과 같게)
const KO_NEG_RE=/못 ?먹|안 ?먹|알레르기|알러지|싫|별로|빼고|빼 ?줘|빼 ?주|말고|제외/;
// 이어 주는 말: 이랑·랑·하고·와·과·및 + 빈칸, 또는 쉼표
const KO_LIST_RE=/(?:이랑|랑|하고|및)\s*|(?:와|과)\s+|\s*[,，、]\s*/;
// 그 낱말에 따로 원한다는 말이 붙어 있으면 그대로 둠
const KO_WANT_RE=/싶|좋아|좋고|원해|땡겨|당겨/;

const moodScanKoBase=moodScan;
moodScan=function(raw){
  const fixed=koSick(raw);
  const out=moodScanKoBase(fixed);
  const pos=new Set(out.pos),neg=new Set(out.neg);
  for(const clause of String(fixed).toLowerCase().split(KO_CLAUSE_RE)){
    const m=KO_NEG_RE.exec(clause||"");if(!m)continue;
    const items=clause.slice(0,m.index).split(KO_LIST_RE).filter(x=>x&&x.trim());
    if(items.length<2)continue;
    // 맨 끝 낱말은 원래 함수가 이미 안 먹는 것으로 읽음 → 그 앞 낱말들만
    for(const it of items.slice(0,-1)){
      if(KO_WANT_RE.test(it))continue;
      for(const k of moodScanKoBase(it).pos){
        if(MOOD_NO_NEG.includes(k))continue; // 바다 전망·저렴·술은 원하는 것에서만 뺌 (원래 규칙과 같게)
        pos.delete(k);neg.add(k);
      }
    }
  }
  return {...out,pos:[...pos],neg:[...neg]};
};
