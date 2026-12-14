/* 📍 근처 카페·밥집: "근처 카페 찾아줘", "가까운 밥집 추천해줘" → 지금 있는 곳에서 가까운 순 5곳
   담당: ③ AI·동선 (2026-12-09 사용자 요청: "근처 카페나 밥집을 찾아 달라고 하면 가장 가까운 순으로 top 5 추천")
   - 기준 위치: GPS(js/18d-team-where.js 가 찾은 좌표 tm.hereLL), 없으면 일정에서 지금 있는 곳(tm.here)
   - 후보: 팀이 쓰는 후보(teamCands, js/18-team.js) = 안 먹는다는 음식·알레르기·날씨·계단·휴무일을 이미 뺀 곳.
     "근처 국밥집"처럼 음식을 말했으면 그 음식이 있는 곳만
   - 도착할 때 문을 닫았거나, 들렀다 터미널로 돌아오면 승선 기한(teamLimit)을 넘는 곳은 뺌. 아직 안 열었으면 여는 시각을 같이 보여 줌
   - 일정에 이미 있는 곳은 뺌. 같은 가게가 장소·맛집 목록에 다 있으면 한 번만
   - 카드마다 "일정에 넣기" → 정보 + "추가할까요?" (js/18e-team-spare.js teamSpareAdd → js/18f-team-addask.js)
   - AI를 부르지 않음 (AI 무료 한도를 쓰지 않고 바로 답함)
   붙이는 법: index.html 에서 18f-team-addask.js 바로 아래 */
const NEAR_MAX=5;
// 가까운 곳을 찾는 말 (카페·먹을 곳 말과 함께 있을 때만 씀: teamRead 의 need)
const TEAM_NEAR_Q=/근처|가까운|가까이|주변|이 ?근방|찾아|어디 ?(?:있|없|가)|추천|\bnear(?:by| me| here)?\b|\bclosest\b|\bnearest\b|around here|close by|\bfind\b|recommend|\bany (?:good )?(?:caf|restaurant|place)|近く|近い|周辺|この辺|探して|おすすめ|附近|周边|最近的|旁边|找|推荐/i;
const NEAR_T={
 ko:{h:(k,w)=>`${w}에서 가까운 ${k} ${NEAR_MAX}곳이에요`,kind:{cafe:"카페",food:"밥집"},none:k=>`지금 갈 수 있는 가까운 ${k}을(를) 찾지 못했어요.`,open:"영업 중",opens:t=>`${t}에 열어요`,hr:"영업",me:"지금 위치"},
 en:{h:(k,w)=>`${NEAR_MAX} ${k} closest to ${w}`,kind:{cafe:"cafés",food:"places to eat"},none:k=>`I couldn't find any ${k} nearby that you can visit now.`,open:"open",opens:t=>`opens ${t}`,hr:"Hours",me:"you"},
 ja:{h:(k,w)=>`${w}から近い${k}${NEAR_MAX}軒です`,kind:{cafe:"カフェ",food:"ごはん屋さん"},none:k=>`今行ける近くの${k}が見つかりませんでした。`,open:"営業中",opens:t=>`${t}開店`,hr:"営業",me:"現在地"},
 zh:{h:(k,w)=>`离${w}最近的${NEAR_MAX}家${k}`,kind:{cafe:"咖啡店",food:"餐厅"},none:k=>`没有找到现在能去的附近${k}。`,open:"营业中",opens:t=>`${t}开门`,hr:"营业",me:"您"}
};
const nearT=()=>NEAR_T[state.lang]||NEAR_T.en;
const nearDist=m=>m<1000?`${Math.round(m/10)*10}m`:`${(m/1000).toFixed(1)}km`;

// 기준이 되는 지금 시각(분): 크루즈 날 지금, 아니면 일정에서 지금 있는 곳을 떠나는 시각
function nearNow(tm){
  const r=lastR,now=typeof nowMinOfCruiseDay==="function"?nowMinOfCruiseDay():null;
  if(now!=null&&now>=r.start&&now<r.allAboard)return now;
  const s=r.sim.stops.find(x=>x.p.id===tm.here);
  return s?s.at+s.dw:r.start;
}
// kind = cafe · food → {list:[{p, min: 가는 시간, mode, m: 거리(m), at: 도착 시각}], where: 기준 위치 이름}
function teamNearFind(tm,req,kind){
  const T=teamT(),r=lastR,ll=tm.hereLL||null; // GPS 좌표 (일정 밖이어도, js/18d-team-where.js)
  const from=ll?"ME":tm.here;
  const here=tm.here!=="T"&&r.chosen.find(p=>p.id===tm.here);
  const where=ll?nearT().me:here?teamName(here):(typeof TERM_NAME!=="undefined"&&TERM_NAME[state.lang])||T.term; // GPS면 "지금 위치에서"
  const opt={wx:tm.wx,tired:tm.tired,mob:tm.mob,remove:req.remove||[],noCafe:!!tm.noCafe,dropCafe:false,allergy:teamAvoid(tm,req),noKinds:req.noKinds||[],neg:req.neg||[]};
  if(ll)COORD.ME=ll;
  try{
    const used=new Set(r.chosen.map(p=>p.id)),base=nearNow(tm),limit=teamLimit(),list=[];
    for(const p of teamCands(kind,req,opt,from,used)){
      if(list.length>=NEAR_MAX)break;
      if(list.some(x=>distM(COORD[x.p.id],COORD[p.id])<40))continue; // 같은 가게가 두 목록에
      const lg=leg(from,p.id),at=Math.max(base+lg.min,p.open||0);
      if((p.close&&at+20>p.close)||at+(p.dwell||40)+leg(p.id,"T").min>limit)continue;
      list.push({p,min:lg.min,mode:lg.mode,m:distM(COORD[from],COORD[p.id]),at,opens:p.open&&base+lg.min<p.open?p.open:null});
    }
    return {list,where};
  }finally{if(ll)delete COORD.ME}
}
// 근처 카페·밥집을 찾는 말이면 카드 5장을 대화에 남김 (teamAnswer 가 부름)
function teamNearLog(tm,req){
  const N=nearT(),L=state.lang,kind=req.need==="cafe"?"cafe":"food",k=N.kind[kind];
  const {list,where}=teamNearFind(tm,req,kind);
  const hrOf=p=>{const f=p.food&&foodById(p.id);return f?foodHoursText(f,L):p.open!=null&&p.close!=null?`${N.hr} ${hmD(p.open)}~${hmD(p.close)}`:""};
  tm.log.push({steps:[{who:"lead",txt:list.length?N.h(k,where):N.none(k)}],
    spare:list.map(x=>({id:x.p.id,name:teamName(x.p),
      row:[`${t().modes[x.mode]} ${x.min}${t().min} (${nearDist(x.m)})`,x.opens?N.opens(hmD(x.opens)):N.open,hrOf(x.p)].filter(Boolean).join(" · "),
      d:(x.p.d&&(x.p.d[L]||x.p.d.en))||""}))});
}
