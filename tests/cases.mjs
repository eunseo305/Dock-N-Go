// 회귀 테스트 목록: 예전에 제보돼서 고친 것들이 다시 망가지지 않았는지 확인
// - text: 손님이 "AI에게 말로 물어보기"에 쓴 글. 테스트에서는 AI 서버를 부르지 않으므로 AI가 실패했을 때의 길(단어 찾기)로 읽힘
// - check(r): r.a(읽은 답), r.stops(코스), r.plan(엔진 결과), r.run(코드 실행)을 보고 틀리면 문자열(이유)을 돌려줌. 맞으면 아무것도 안 돌려줌
// - 새 제보를 고쳤으면 여기에 한 줄 더 넣기 (출처: 커밋 번호나 날짜)
// - known: 아직 안 고친 알려진 버그. 틀려도 ⚠로만 보여 주고 전체 결과는 실패로 치지 않음. 고치면 known 줄을 지우기
//
// 모든 경우에 자동으로 확인하는 것 (run.mjs): 승선 마감 전에 터미널로 돌아오는지, 문 열기 전에 도착하는 곳이 없는지

const names = (r) => r.stops.map((s) => s.name);
const has = (r, re) => r.stops.some((s) => re.test(s.name));
const idx = (r, re) => r.stops.findIndex((s) => re.test(s.name));

// AI 기항지 팀 테스트 준비: 흰여울 → 이송도 → 남항시장 → 깡깡이 일정. say(말, 지금 있는 곳) = 팀 회의 결과
const TEAM_SET = `setCruiseDate("2027-01-01");state.ship=CRUISES[0].id;state.a={...blankA(),comp:"friends",interests:["view"]};
  const IDS=["huinnyeoul","isongdo","namhang","kkangkkangi"];state.route=IDS.slice();lastR=plan();
  const say=(txt,here)=>{const tm=teamState();tm.here=here;teamAnswer(tm,teamRead(txt),false);return tm.log.at(-1)};`;

export const CASES = [
  // ---------- 글 읽기 (누구랑·관심사·콕 집은 곳) ----------
  {
    name: "해산물만 말하면 풍경은 고르지 않음",
    src: "js/07-ai.js VIEW_NOT (2026-12-04)",
    text: "해산물 좋아해요",
    check: (r) => {
      if (!r.a.interests.includes("food")) return `관심사에 음식이 없음: ${r.a.interests}`;
      if (r.a.interests.includes("view")) return `풍경이 같이 골라짐: ${r.a.interests}`;
    },
  },
  {
    name: "아빠랑 → 가족",
    src: "js/07-ai.js KW.comp.fam (2026-12-04)",
    text: "아빠랑 왔어요",
    check: (r) => { if (r.a.comp !== "fam") return `동행이 ${r.a.comp}`; },
  },
  {
    name: "부모님 + 못 걸어요 → 노약자 배려",
    src: "worker 예시 문답과 같은 글",
    text: "부모님이랑 왔어요. 해산물 좋아하고 많이 못 걸어요.",
    check: (r) => { if (!r.a.care) return `배려가 꺼져 있음 (동행 ${r.a.comp})`; },
  },
  {
    name: "노약자·아이 없다고 하면 배려 안 함",
    src: "js/07-ai.js stripNegComp (2026-12-02)",
    text: "노약자 아이 없음 친구랑 왔어요",
    check: (r) => {
      if (r.a.comp !== "friends") return `동행이 ${r.a.comp}`;
      if (r.a.care) return "배려가 켜짐";
    },
  },
  {
    name: "가게 이름 속 '카페'는 관심사가 아님",
    src: "js/07-ai.js stripShopNames (2026-12-03)",
    text: "미피카페 갔다가 조개구이 먹을거야",
    check: (r) => { if (r.a.interests.includes("cafe")) return `카페 관심사가 골라짐: ${r.a.interests}`; },
  },
  {
    name: "태종대짬뽕을 말해도 태종대를 콕 집지 않음",
    src: "js/07-ai.js wantIds (2026-12-03)",
    text: "태종대짬뽕 먹고 싶어",
    check: (r) => { if (r.a.want.includes("taejongdae")) return `콕 집은 곳: ${r.a.want}`; },
  },
  {
    name: "'태종대 넣어줘' → 태종대를 콕 집음",
    src: "js/07-ai.js wantIds VISIT_ALIAS (2026-12-03)",
    text: "태종대 넣어줘",
    check: (r) => {
      if (!r.a.want.includes("taejongdae")) return `콕 집은 곳: ${r.a.want}`;
      if (!has(r, /태종대/)) return `코스에 태종대가 없음: ${names(r)}`;
    },
  },
  {
    name: "시장 → 시장이 코스에 들어감",
    src: "js/07-ai.js WANT",
    text: "시장 구경하고 싶어요",
    check: (r) => { if (!has(r, /시장/)) return `코스에 시장이 없음: ${names(r)}`; },
  },
  {
    name: "'흰여울 빼고' → 흰여울이 코스에 없음",
    src: "js/16c-custom-mood.js avoidStrip",
    text: "사진 찍고 풍경 보고 싶은데 흰여울 빼고",
    // 흰여울문화마을만 봄. 이름에 "(흰여울)"이 붙은 카페 헤일르는 마을이 아니라서 남을 수 있음
    check: (r) => { if (r.stops.some((s) => s.id === "huinnyeoul")) return `흰여울문화마을이 들어감: ${names(r)}`; },
  },

  // ---------- 코스 (순서·영업시간·안전) ----------
  {
    name: "'카페 갔다가 파스타' → 카페가 먼저",
    src: "커밋 9da4b79",
    text: "감성카페 갔다가 파스타 먹을래",
    check: (r) => {
      const cafe = r.stops.findIndex((s) => s.cafe), pasta = r.stops.findIndex((s) => s.italian);
      if (cafe < 0 || pasta < 0) return `카페(${cafe})나 파스타집(${pasta})이 코스에 없음: ${names(r)}`;
      if (cafe > pasta) return `파스타가 먼저: ${names(r)}`;
    },
  },
  {
    name: "할머니랑 스시, 4시간 → 17시에 여는 사카나는 넣지 않고 이유를 알려 줌",
    src: "커밋 b0062c7, 쫄우동 착각은 2026-12-07 테스트로 발견해 고침",
    text: "할머니랑 스시 먹으러 갈거야",
    hours: 240,
    check: (r) => {
      if (has(r, /사카나/)) return `사카나가 코스에 있음: ${names(r)}`;
      const note = r.run("(moodLateInfo(plan())||{}).text||''");
      if (!/사카나/.test(note)) return `못 넣은 이유 안내가 없음: "${note}"`;
    },
  },
  {
    name: "노약자 동반 → 계단 많은 곳 빼기",
    src: "js/08-questions.js 노약자 안내 팝업",
    text: "할머니 모시고 왔어요. 바다 경치 보고 싶어요",
    check: (r) => {
      const st = r.stops.filter((s) => s.stairs);
      if (st.length) return `계단 많은 곳이 들어감: ${st.map((s) => s.name)}`;
    },
  },
  {
    name: "비 오는 날 → 야외 위험한 곳 빼기",
    src: "js/09-engine.js WX_BLOCK.rain",
    text: "친구랑 왔어요. 사진이랑 풍경 좋아해요",
    weather: "rain",
    check: (r) => {
      const bad = r.stops.filter((s) => r.run(`WX_BLOCK.rain.includes(${JSON.stringify(s.id)})`));
      if (bad.length) return `비 올 때 빼는 곳이 들어감: ${bad.map((s) => s.name)}`;
    },
  },

  // ---------- 음식 단어 ----------
  {
    name: "분식집 백설대학('쫄우동')은 일식집이 아님, 면 요리로는 잡힘",
    src: "2026-12-07 테스트로 발견 (js/16c-custom-mood.js MOOD_KW.japanese)",
    code: `JSON.stringify({jp:moodTagsOf("백설대학").includes("japanese"),noodle:moodTagsOf("백설대학").includes("noodle")})`,
    expect: `{"jp":false,"noodle":true}`,
  },
  {
    name: "손님이 '우동'이라고 하면 일식",
    src: "2026-12-07",
    code: `JSON.stringify(moodScan("우동 먹고 싶어요").pos.includes("japanese"))`,
    expect: `true`,
  },
  {
    name: "손님이 '쫄우동'이라고 하면 일식이 아니라 면",
    src: "2026-12-07",
    code: `JSON.stringify((p=>({jp:p.includes("japanese"),noodle:p.includes("noodle")}))(moodScan("쫄우동 먹고 싶어요").pos))`,
    expect: `{"jp":false,"noodle":true}`,
  },

  // ---------- 영업시간 읽기 ----------
  {
    name: "영업시간 '17:00~다음 날 01:00' → 17:00~25:00",
    src: "커밋 b0062c7, js/11h-food-hours-fix.js",
    code: `JSON.stringify(foodHours("17:00~다음 날 01:00 (라스트오더 00:00)"))`,
    expect: `{"open":1020,"close":1500}`,
  },
  {
    name: "요일마다 다른 영업시간 → 토요일 것",
    src: "커밋 b0062c7 (c9ddbd1에서 덮어쓰기 막음)",
    code: `JSON.stringify(foodHours("평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00", new Date("2027-01-02T00:00")))`,
    expect: `{"open":780,"close":1350}`,
  },
  {
    name: "요일마다 다른 영업시간 → 수요일 것",
    src: "커밋 b0062c7",
    code: `JSON.stringify(foodHours("평일 17:00~23:30, 토 13:00~22:30, 일 12:30~22:00", new Date("2027-01-06T00:00")))`,
    expect: `{"open":1020,"close":1410}`,
  },

  // ---------- 화면 ----------
  {
    name: "지도 탭 스크롤: 지도가 줄어드는 도중에도 고정 판단이 바뀌지 않음 (떨림 방지)",
    src: "2026-12-08 사용자 제보 '스크롤 내릴 때 렉 걸리는 것처럼' (js/12d-map-sticky.js)",
    code: `JSON.stringify([...new Set([320,300,260,230].map(h=>mapStickyRoom({barTop:620,top:60,boxH:100+h,areaH:h,fullH:320,subH:50})))])`,
    expect: `[180]`,
  },

  {
    name: "AI 팀 배: 넓은 화면에서는 앱을 가리지 않고, 휴대폰에서는 화면 밖으로 나가지 않음",
    src: "2026-12-08 사용자 제보 'AI 팀 버튼이 지도와 내용을 가림' (js/18b-team-chat.js shipPos)",
    code: `JSON.stringify([320,390,560,600,768,1536].flatMap(vw=>["l","r"].map(side=>{
      const w=Math.min(440,vw),appL=(vw-w)/2,appR=appL+w,p=shipPos({side,y:1},{vw,appL,appR,y0:72,y1:500});
      const clear=p.left>=appR||p.left+SHIP_SIZE<=appL;
      return p.left>=0&&p.left+SHIP_SIZE<=vw&&p.top===500&&(!p.out||clear)&&(vw<600||clear)})).every(Boolean))`,
    expect: "true",
  },

  // ---------- AI 기항지 팀 (js/18-team.js) ----------
  {
    name: "팀: '비 오고 다리 아파요' → 야외·계단은 빼고 쉴 곳을 넣고 기한 안에 복귀, 다녀온 곳은 그대로",
    src: "2026-12-08 사용자 요청",
    code: `(()=>{${TEAM_SET}
      const p=say("비 오고 다리 아파요","huinnyeoul").prop;if(!p)return "제안 없음";
      if(!teamApply(p))return "적용 실패";
      const r=plan(),ids=r.chosen.map(x=>x.id);
      if(ids[0]!=="huinnyeoul")return "다녀온 곳이 바뀜 "+ids;
      if(r.chosen.slice(1).some(x=>teamEnv(x)==="out"||x.stairs))return "야외·계단이 남음 "+ids;
      if(!p.rows[0].isNew)return "쉴 곳이 바로 다음이 아님";
      if(r.sim.end!==p.end)return "제안한 시각과 일정 시각이 다름 "+p.end+" "+r.sim.end;
      if(r.over)return "기한을 넘김";
      teamUndo();return plan().chosen.map(x=>x.id).join()===IDS.join()?"ok":"되돌리기 실패"})()`,
    expect: "ok",
  },
  {
    name: "팀: 크루즈 당일 여행 중이면 지금 있는 곳에서 지금 떠나는 것으로 계산",
    src: "2026-12-08 (엔진은 다녀온 곳까지 지금부터 다시 도는 것으로 계산함)",
    code: `(()=>{${TEAM_SET}
      nowMinOfCruiseDay=()=>15*60;lastR=plan();
      const b=say("다리 아파요","huinnyeoul");if(!b.prop||!teamApply(b.prop))return "제안 없음";
      const s=plan().sim.stops;
      return s[0].at+s[0].dw===900&&s[1].at>=900&&s[1].at<960?"ok":JSON.stringify(s.map(x=>[x.p.id,x.at,x.dw]))})()`,
    expect: "ok",
  },
  {
    name: "팀: 바로 돌아가도 늦는 시각이면 새 장소를 권하지 않고 복귀시킴",
    src: "2026-12-08",
    code: `(()=>{${TEAM_SET}
      nowMinOfCruiseDay=()=>lastR.allAboard+10;
      const b=say("배고파요","huinnyeoul");return JSON.stringify([!!b.urgent,b.prop.ids.join()])})()`,
    expect: `[true,"huinnyeoul"]`,
  },
  {
    name: "팀: '일찍 돌아가고 싶어요' → 1시간 이상 당김",
    src: "2026-12-08",
    code: `(()=>{${TEAM_SET} const e=lastR.sim.end,b=say("일찍 돌아가고 싶어요","huinnyeoul");return String(b.prop.end<=e-60)})()`,
    expect: "true",
  },
  {
    name: "팀: '배고파요'만 말하면 AI가 지어낸 음식 종류(한식)를 쓰지 않음, 음식을 말했으면 씀",
    src: "2026-12-08 운영 사이트 확인 중 발견 (js/18-team.js teamDishOk)",
    code: `(()=>{const m=(t,dish,moods)=>teamMerge(teamRead(t),{need:"food",dish,moods},t).moods.join();
      return JSON.stringify([m("배고파요",null,["korean"]),m("배고파요","배고파요",["korean"]),m("배고파요","비빔밥",["korean"]),m("I'm hungry","hungry",["korean"]),
        m("お腹がすきました","お腹がすきました",["korean"]),m("我饿了","饿了",["korean"]),m("뜨끈한 거 먹고 싶어","뜨끈한 거",["soup"]).includes("soup")])})()`,
    expect: `["","","","","","",true]`,
  },
  {
    name: "팀: 식당을 넣을 때 일정을 가장 적게 뺌 (한 곳만 빼면 되는데 여러 곳을 빼지 않음)",
    src: "2026-12-08 운영 사이트 확인 중 발견 ('배고파요' → 해녀촌·태종대 등을 뺌)",
    code: `(()=>{${TEAM_SET}
      state.route=["isongdo","huinnyeoul","heilleu","samjin","arte","taejongdae"];lastR=plan();
      const all=lastR.chosen,trip=teamTrip(lastR,-1),opt={},req=teamRead("배고파요"),p=say("배고파요","T").prop;
      if(!p)return "제안 없음";
      // 새로 넣을 수 있는 식당마다 한 곳 덜 빼는 방법이 남아 있으면 틀림
      const n=p.gone.length,c=teamCands("food",req,opt,"T",new Set(all.map(x=>x.id))).slice(0,12);
      for(let b=0;b<64;b++){
        const keep=all.filter((_,i)=>!(b>>i&1));if(all.length-keep.length>=n)continue;
        for(const f of c){const e=teamEval([],[f,...keep],trip,opt);if(e.end<=lastR.allAboard&&!e.bad.length&&e.wait[f.id]<=TEAM_WAIT_MAX)return n+"곳을 뺐지만 "+(all.length-keep.length)+"곳만 빼도 됨"}
      }
      return "ok"})()`,
    expect: "ok",
  },
  {
    name: "팀: 말 읽기 (비싸다≠비, 영도 다리≠다리 아픔, 비 그침, 빼기, 넣기, 지금 있는 곳)",
    src: "2026-12-08",
    code: `JSON.stringify([teamRead("여기 너무 비싸요").wx,teamRead("준비 오래 걸려요").wx,teamRead("영도 다리 보여요").tired,teamRead("비 그쳤어요").wx,
      teamRead("태종대 빼줘").remove,teamRead("태종대 넣어줘").add,teamRead("흰여울마을인데 비 와요").here,teamRead("It's raining and my legs hurt").tired])`,
    expect: `[null,null,false,"sun",["taejongdae"],["taejongdae"],"huinnyeoul",true]`,
  },
  {
    name: "팀: 예시 버튼 문구를 4개 언어 모두 단어 찾기만으로 읽음",
    src: "2026-12-08",
    code: `JSON.stringify(Object.keys(TEAMT).filter(L=>{const [a,b,c,d]=TEAMT[L].chips.map(teamRead);return !(a.wx==="rain"&&a.tired&&b.need==="food"&&c.hurry&&d.ask&&!d.hurry)}))`,
    expect: `[]`,
  },
];
