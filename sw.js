/* 서비스 워커: 크루즈 귀항 알림을 띄우는 데만 씀 (js/19-return-alert.js)
   - 안드로이드 크롬은 페이지에서 new Notification을 막아서, 알림은 서비스 워커(showNotification)로 띄움
   - fetch는 가로채지 않음 → 파일을 저장(캐시)하지 않아서 사이트가 갱신되면 바로 새 파일을 씀
   - 웹 푸시 (2026-12-09): 탭을 닫아도 Worker(worker/src/push.js)가 정해진 시각에 푸시를 보내면 여기서 알림을 띄움
     푸시로 띄운 단계는 캐시 "yd-ra"에 적어 둠 → 페이지(raSyncFired)가 읽고 같은 단계를 다시 띄우지 않음 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil((async () => {
    // 아이폰은 푸시를 받으면 꼭 알림을 띄워야 함 (안 띄우면 푸시가 끊김) → 무엇보다 먼저
    await self.registration.showNotification(d.t || "Dock & Go", {
      body: d.b || "", tag: "yd-return", renotify: true, vibrate: [200], icon: "img/icon-192.png", // 덜 위협적으로 (js/19-return-alert.js RA_VIB와 같게)
    });
    if (!d.k) return;
    try { await (await caches.open("yd-ra")).put("ra-fired?k=" + encodeURIComponent(d.k), new Response("1")); } catch (x) {}
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) c.postMessage({ type: "yd-ra-fired", k: d.k });
  })());
});
// 알림을 누르면 열려 있는 사이트 탭으로 (없으면 새로 염)
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => "focus" in c);
    return w ? w.focus() : self.clients.openWindow("./");
  }));
});
