// 화면이 꺼져 있을 때 온 알림을 띄우고, 누르면 호스트 주문 화면을 여는 서비스 워커
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// 받은 알림은 반드시 보여 준다. 그러지 않으면 아이폰이 알림을 막는다
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json().data ?? {};
  } catch {
    // 내용을 읽지 못해도 새 소식이 있다는 것은 알린다
  }
  event.waitUntil(self.registration.showNotification(data.title ?? "지도리 Bar", { body: data.body ?? "새 소식이 있어요.", tag: data.tag, icon: "/icon-192.png" }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).pathname === "/host");
      return open ? open.focus() : self.clients.openWindow("/host");
    }),
  );
});
