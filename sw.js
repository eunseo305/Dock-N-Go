/* 서비스 워커: 크루즈 귀항 알림을 띄우는 데만 씀 (js/19-return-alert.js)
   - 안드로이드 크롬은 페이지에서 new Notification을 막아서, 알림은 서비스 워커(showNotification)로 띄움
   - fetch는 가로채지 않음 → 파일을 저장(캐시)하지 않아서 사이트가 갱신되면 바로 새 파일을 씀
   - 푸시 서버는 없음. 알림은 사이트가 열려 있을 때 페이지가 띄움 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// 알림을 누르면 열려 있는 사이트 탭으로 (없으면 새로 염)
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => "focus" in c);
    return w ? w.focus() : self.clients.openWindow("./");
  }));
});
