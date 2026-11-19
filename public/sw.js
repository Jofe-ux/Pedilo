// Service worker de Pedilo: muestra avisos de pedidos nuevos aunque el panel esté cerrado.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* sin datos */ }
  event.waitUntil(
    self.registration.showNotification(data.title || "Nuevo pedido", {
      body: data.body || "Tienes un pedido nuevo en Pedilo.",
      tag: data.tag || "pedilo-order",
      data: { url: data.url || "/panel" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/panel";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) { c.navigate(url); return c.focus(); }
      }
      return self.clients.openWindow(url);
    }),
  );
});
