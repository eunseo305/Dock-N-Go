/* 다녀온 곳 읽기 보완 (js/16c-custom-mood.js 의 "다녀온 곳·빼 달라는 곳은 추천하지 않음")
   담당: ③ AI·동선

   고친 문제 (2026-12-03 사용자 제보: "삼진어묵이랑 올리브영 가봐서 다른곳 추천해줘"라고 했는데 둘 다 다시 추천됨)
   1) 장소 이름을 짧게 부르면 못 찾았음
      - 장소 이름이 "삼진어묵 본점", "올리브영 부산영도점"처럼 길어서, 손님이 쓰는 "삼진어묵", "올리브영"과 맞지 않았음
      - 아래 VISIT_ALIAS_ADD 로 흔히 부르는 짧은 이름을 더함 (16c 의 VISIT_ALIAS 표에 끼워 넣음)
   2) "가봐서", "가 봐서", "이미 가봄"을 다녀왔다는 말로 못 읽었음 (16c 는 "가봤", "가본"만 읽음)
      - 글을 읽기 전에 "가봐서" → "가 봤어서", "가봄" → "가 봤음", "먹어봐서" → "먹어 봤어서"로 바꿔서 16c 에 넘김
      - "다녀와서"는 "다녀와서 밥 먹자"처럼 앞으로 할 일에도 써서 바꾸지 않음

   붙이는 법: index.html 에서 16c-custom-mood.js 다음 줄 */

const VISIT_ALIAS_ADD={
  samjin:["삼진어묵","삼진 어묵","samjin"],
  oliveyoung:["올리브영","올영","olive young","oliveyoung"],
  daiso:["다이소","daiso"],
  badashop:["바다상점","바다 상점"],
  lotte:["롯데백화점","롯데 백화점","lotte department"],
  isongdo:["이송도"],
  jonaegi:["조내기","고구마 역사공원","고구마역사공원"],
  dongsam:["동삼어촌"],
  namhang:["남항 시장"],
  bongnae:["봉래 시장"]
};

(function addVisitFix(){
  if(typeof VISIT_ALIAS!=="object"||typeof avoidScan!=="function")return;
  // 1) 짧은 이름 더하기 (같은 이름이 이미 있으면 그대로)
  for(const [k,list] of Object.entries(VISIT_ALIAS_ADD)){
    const cur=VISIT_ALIAS[k]||(VISIT_ALIAS[k]=[]);
    for(const n of list)if(!cur.includes(n))cur.push(n);
  }
  // 2) "가봐서·가봄·먹어봐서"를 16c 가 읽는 말로 바꿔서 넘김
  const norm=raw=>String(raw||"")
    .replace(/가 ?봐 ?서/g,"가 봤어서")
    .replace(/가 ?봄/g,"가 봤음")
    .replace(/먹어 ?봐 ?서/g,"먹어 봤어서");
  // 3) 이름을 쉼표·and로 나열하면 16c 가 그 자리에서 마디를 끊어서 앞 이름을 놓쳤음
  //    "삼진어묵, 올리브영은 가 봤으니" → 삼진어묵만 따로 떨어짐
  //    "visited Samjin and Olive Young" → Olive Young만 따로 떨어짐
  //    - 쉼표 앞 조각이 장소 이름(+ 랑·하고·도 같은 토씨)뿐이면 뒤 조각과 붙임 (한국어·일본어는 말이 이름 뒤에 옴)
  //    - and 뒤 조각이 장소 이름뿐이면 앞 조각과 붙임 (영어는 말이 이름 앞에 옴)
  //    - "태종대 좋아요, 흰여울 빼고"처럼 이름 말고 다른 말이 있으면 붙이지 않음 (태종대까지 빠지지 않게)
  const onlyNames=s=>{
    let t=String(s||"").toLowerCase();
    for(const [,,re] of visitNameList()){re.lastIndex=0;t=t.replace(re," ")}
    return /\S/.test(s)&&!t.replace(/이랑|랑|하고|그리고|및|와|과|도|은|는|&|\band\b|\bthe\b|\s/g,"").length;
  };
  const joinLists=txt=>{
    const bits=txt.split(/([,，、])/);let out="";
    for(let i=0;i<bits.length;i++){
      const b=bits[i];
      out+=/^[,，、]$/.test(b)&&onlyNames(bits[i-1])?" ":b;
    }
    return out.replace(/\band\b(?=([^,.!?;]*))/gi,(m,after)=>onlyNames(after)?"&":m);
  };
  const orig=avoidScan;
  avoidScan=function(raw){return orig(joinLists(norm(raw)))};
})();
