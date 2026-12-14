// 브라우저 없이 앱 JS(js/*.js)를 Node에서 불러오는 환경
// - index.html과 같은 순서로 스크립트를 불러옴 (모든 파일이 이름을 함께 쓰므로 순서가 중요)
// - document·window 등은 "무엇을 불러도 조용히 넘어가는" 가짜 객체. 화면은 그리지 않고 계산(단어 찾기·추천 엔진)만 확인
// - 네트워크(fetch)는 막음: AI 서버·통계 전송이 나가지 않음. cruises.json 등은 파일에서 직접 읽어 넣음
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url);

// 무엇을 읽거나 불러도 다시 자기 자신을 돌려주는 가짜 객체 (DOM 대용)
function stub(name = "stub") {
  const fn = function () { return proxy; };
  const proxy = new Proxy(fn, {
    get(_, k) {
      if (k === Symbol.toPrimitive) return () => "";
      if (k === Symbol.iterator) return function* () {};
      if (k === "then") return undefined; // Promise로 오해받지 않게
      if (k === "length") return 0;
      if (k === "toString" || k === "valueOf") return () => "";
      return proxy;
    },
    set() { return true; },
    apply() { return proxy; },
    construct() { return proxy; },
    has() { return true; },
  });
  return proxy;
}

// fetch: 진짜 네트워크를 쓰고 싶을 때만 넘김. 안 넘기면 막힘 (AI 서버를 부르지 않아 AI 한도를 쓰지 않음)
export function loadApp({ date = "2027-01-01T09:00:00+09:00", fetch: realFetch = null } = {}) {
  const store = new Map([["yd-sid", process.env.YD_SID || "test"]]); // 기기 번호 고정: 코스가 기기마다 달라서 (js/09d-crowd.js). 다른 손님으로 시험: YD_SID=아무글자
  const errors = [];
  const RealDate = Date;
  const fixed = new RealDate(date).getTime();
  // "오늘"을 고정: 크루즈 날짜·영업시간 계산이 날마다 달라지지 않게
  class FixedDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(fixed); }
    static now() { return fixed; }
  }
  const sandbox = {
    console,
    Date: FixedDate,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    queueMicrotask,
    document: stub("document"),
    navigator: { language: "ko-KR", languages: ["ko-KR"], geolocation: null, userAgent: "node-test" },
    location: { search: "", hostname: "localhost", href: "http://localhost/", protocol: "http:", origin: "http://localhost" },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    fetch: realFetch || (() => Promise.reject(new Error("테스트에서는 네트워크를 쓰지 않음"))),
    addEventListener() {}, removeEventListener() {},
    innerWidth: 400, innerHeight: 800, scrollY: 0, scrollTo() {},
    AbortController, URL, URLSearchParams, TextEncoder, Intl, Math, JSON, Promise,
    HTMLElement: function () {}, Element: function () {}, Node: function () {},
    IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
    ResizeObserver: function () { return { observe() {}, disconnect() {} }; },
    MutationObserver: function () { return { observe() {}, disconnect() {} }; },
    naver: undefined,
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);

  const html = readFileSync(new URL("index.html", ROOT), "utf8");
  const files = [...html.matchAll(/<script src="(js\/[^"?]+)(?:\?[^"]*)?"><\/script>/g)].map((m) => m[1]);
  for (const f of files) {
    const code = readFileSync(new URL(f, ROOT), "utf8");
    try { vm.runInContext(code, ctx, { filename: f }); }
    catch (e) { errors.push(`${f}: ${e && e.message}`); }
  }
  const run = (code) => vm.runInContext(code, ctx);

  // 크루즈 일정: cruises.json을 직접 넣음 (앱의 loadCruises와 같은 모양으로)
  const cruises = JSON.parse(readFileSync(new URL("cruises.json", ROOT), "utf8"));
  ctx.__cruises = cruises;
  run(`ALLC=__cruises.map(r=>({name:String(r.name||"").trim(),a:parseIso(r.arrive),d:parseIso(r.depart),pax:+r.pax||2000}))
        .filter(c=>c.name&&c.a&&c.d&&c.d>c.a).sort((x,y)=>x.a-y.a);`);
  return { ctx, run, files, errors };
}
