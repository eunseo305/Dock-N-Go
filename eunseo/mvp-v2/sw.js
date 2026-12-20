/* 서비스 워커: 🔔 웹 푸시 알림을 띄우는 데만 씀 (js/19-push.js, worker/src/push.js)
   - fetch는 가로채지 않음 → 파일을 저장(캐시)하지 않아서 사이트가 갱신되면 바로 새 파일을 씀
   - 아이폰은 푸시를 받으면 꼭 알림을 띄워야 함 (안 띄우면 구독이 끊길 수 있음) → 무엇보다 먼저, 내용이 깨져도 띄움
   - 아이폰은 actions·image·vibrate를 대부분 무시함 → title·body·icon·tag만 씀 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || "Dock & Go", {
    body: d.b || "", icon: "img/icon-192.png", tag: d.tag || "yd", renotify: true, data: { url: d.url || "./" },
  }));
});

// 알림을 누르면 열려 있는 앱으로 (없으면 새로 염). 같은 사이트 주소만 엶
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let url = new URL("./", self.registration.scope).href;
  try {
    const u = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope);
    if (u.origin === self.location.origin) url = u.href;
  } catch (x) {}
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => "focus" in c);
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});

// 브라우저가 구독을 바꾸면(키 만료 등) 새 구독을 Worker에 다시 알림. 기기 번호·Worker 주소는 페이지가 캐시 "yd-push"에 적어 둠
// (크롬·파이어폭스만 보냄. 아이폰은 이 이벤트가 없어서 페이지를 열 때 js/19-push.js pnBoot가 다시 맞춤)
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    const m = await (await caches.open("yd-push")).match("meta");
    const meta = m ? await m.json() : null;
    if (!meta || !meta.id || !meta.api) return;
    let sub = e.newSubscription;
    if (!sub) {
      let key = e.oldSubscription && e.oldSubscription.options && e.oldSubscription.options.applicationServerKey;
      if (!key) key = meta.key;
      if (!key) return;
      sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    await fetch(meta.api + "push/sub", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: meta.id, sub: sub.toJSON(), l: meta.l }),
    });
  })().catch(() => {}));
});
