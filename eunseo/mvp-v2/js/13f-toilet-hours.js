/* 공중화장실 개방시간 번역 (영어·일본어·중국어)
   담당: ③ AI·동선

   왜 필요한가
   - source/toilets.csv 의 개방시간_설명은 공공데이터 그대로 한국어라서
     "(평일)09:00~18:00", "24시간", "월요일미개방", "휴업중", "임시폐쇄"가 외국어 화면에도 그대로 나왔음.
     특히 문 닫은 화장실(휴업중·임시폐쇄)을 외국인이 알아볼 수 없었음.

   하는 일
   - js/13b-toilets.js 의 loadWc 를 감싸서, 불러온 화장실마다 open 값을 "지금 언어로 읽히는 값"으로 바꿈.
     한국어 화면에서는 원래 글 그대로. 목록·지도 말풍선(wcLabel) 모두 w.open 을 읽으므로 같이 바뀜.
   - 아래 표에 없는 말은 한국어 그대로 둠

   붙이는 법: index.html 에서 13e-toilet-names.js 다음 줄 */

const WC_HR_RULES=[
 [/24시간/g,"24 hours","24時間","24小时"],
 [/\(평일\)\s*/g,"Weekdays ","平日 ","工作日 "],
 [/\(주말\)\s*/g,"Weekends ","週末 ","周末 "],
 [/\(토\)\s*/g,"Sat ","土 ","周六 "],
 [/\s*\+\s*/g,", ","、","，"],
 [/\(월요일미개방\)/g," (closed Mondays)","（月曜は閉鎖）","（周一不开放）"],
 [/\(일요일미개방\)/g," (closed Sundays)","（日曜は閉鎖）","（周日不开放）"],
 [/\(공휴일제외\)/g," (except public holidays)","（祝日を除く）","（公休日除外）"],
 [/^휴업중$/,"⚠️ Closed (out of business)","⚠️ 休業中","⚠️ 停业中"],
 [/^임시폐쇄$/,"⚠️ Temporarily closed","⚠️ 一時閉鎖","⚠️ 临时关闭"],
 [/^영업시$/,"During business hours","営業時間内","营业时间内"]
];
const WC_HR_I={en:0,ja:1,zh:2};
function wcTrHours(s,L){
  const i=WC_HR_I[L];if(!s||i==null)return s;
  let t=String(s).trim();
  for(const r of WC_HR_RULES)t=t.replace(r[0],r[1+i]);
  return t;
}

(function hookToiletHours(){
  if(typeof loadWc!=="function")return;
  const orig=loadWc;
  loadWc=function(){
    return orig.apply(this,arguments).then(list=>{
      for(const w of list||[]){
        if(w.openKo!==undefined)continue; // 이미 바꿈
        const raw=w.open||"";
        Object.defineProperty(w,"openKo",{value:raw,enumerable:false});
        Object.defineProperty(w,"open",{get(){return state.lang==="ko"?raw:wcTrHours(raw,state.lang)},enumerable:true,configurable:true});
      }
      return list;
    });
  };
})();
