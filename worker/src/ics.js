/* 📅 캘린더 파일 (GET /ics?l=ko&d=2027-01-01&lv=1000&ab=1080&dp=1200&s=배이름)  2026-12-10 다시 만듦
   - 아이폰 사파리는 페이지 안의 data: 캘린더 파일을 열지 않음 → 이 주소가 text/calendar로 내려 주면 "캘린더에 추가" 창이 뜸
   - 페이지 js/19b-calendar.js calHref가 아이폰일 때 이 주소를 만듦 (안드로이드·PC는 페이지가 직접 만든 파일)
   - 문구는 받지 않고 여기서 만듦 → 아무 일정이나 만들어 주는 주소가 되지 않게. 문구는 페이지 CAL_T와 같게 맞춤
   - 시각(lv·ab·dp)은 크루즈 날짜 0시부터 분, 한국 시간. 알림: 출발 30분 전 + 출발 시각 */
const ICS_TEXT = {
  ko: { t: s => `🚢 크루즈 터미널로 출발 (${s})`, d: (ab, dep) => `터미널 도착 기한 ${ab} · 출항 ${dep}. 늦을 것 같으면 바로 택시를 타세요.`, loc: "부산항국제크루즈터미널 (영도)" },
  en: { t: s => `🚢 Head back to the cruise terminal (${s})`, d: (ab, dep) => `Be at the terminal by ${ab} · Departs ${dep}. If you're running late, take a taxi right away.`, loc: "Busan Port International Cruise Terminal (Yeongdo)" },
  ja: { t: s => `🚢 クルーズターミナルへ出発（${s}）`, d: (ab, dep) => `ターミナル到着期限${ab}・出港${dep}。遅れそうならすぐタクシーに乗ってください。`, loc: "釜山港国際クルーズターミナル（影島）" },
  zh: { t: s => `🚢 出发回邮轮码头（${s}）`, d: (ab, dep) => `最晚抵达码头时间${ab}·离港${dep}。如果可能迟到，请马上打车。`, loc: "釜山港国际邮轮码头（影岛）" },
};
const ICS_SOON = 30; // 출발 몇 분 전에 먼저 알릴지 (페이지 CAL_SOON과 같음)
const icsUtc = (ds, min) => new Date(Date.UTC(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10), 0, min - 9 * 60)).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
const icsEsc = x => String(x).replace(/\\/g, "\\\\").replace(/[;,]/g, m => "\\" + m).replace(/\r?\n/g, "\\n");
const icsHm = m => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// 한 줄 75바이트 넘으면 접기 (다음 줄은 빈칸으로 시작)
function icsFold(line) {
  const out = []; let cur = "", n = 0;
  for (const ch of line) {
    const c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur); return out.join("\r\n ");
}
// URLSearchParams → {ds, text} 또는 null(잘못된 값)
export function buildIcs(params, now = Date.now()) {
  const g = k => params.get(k) || "";
  const ds = g("d"), T = ICS_TEXT[g("l")] || ICS_TEXT.en;
  const mins = ["lv", "ab", "dp"].map(k => /^\d{1,4}$/.test(g(k)) ? +g(k) : NaN);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds) || mins.some(m => !(m >= 0 && m < 2880))) return null;
  const [lv, ab, dp] = mins;
  if (!(lv <= ab && ab <= dp)) return null;
  // 배 이름: 글자·숫자·빈칸·.-':만 40자까지 (주소·기호를 넣어 다른 내용으로 쓰지 못하게). ':'는 DEMO CRUISE 17:00 때문
  const ship = g("s").replace(/[^\p{L}\p{N} .'\-:]/gu, "").trim().slice(0, 40) || "Cruise";
  const title = T.t(ship);
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dock and Go//Yeongdo//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:yd-return-${ds}-${lv}@yeongdoroot`, `DTSTAMP:${new Date(now).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${icsUtc(ds, lv)}`, `DTEND:${icsUtc(ds, Math.max(ab, lv + 5))}`,
    `SUMMARY:${icsEsc(title)}`, `DESCRIPTION:${icsEsc(T.d(icsHm(ab), icsHm(dp)))}`, `LOCATION:${icsEsc(T.loc)}`];
  for (const tr of [`-PT${ICS_SOON}M`, "PT0M"]) L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:${tr}`, "END:VALARM");
  L.push("END:VEVENT", "END:VCALENDAR");
  return { ds, text: L.map(icsFold).join("\r\n") + "\r\n" };
}
export function icsResponse(url) {
  const ics = buildIcs(new URL(url).searchParams);
  if (!ics) return new Response("Bad request", { status: 400 });
  return new Response(ics.text, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: 아이폰이 파일로 저장하지 않고 바로 "캘린더에 추가" 창을 띄움
      "Content-Disposition": `inline; filename="dock-and-go-${ics.ds}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
