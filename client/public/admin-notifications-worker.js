// A push contains category names only. Recheck the live staff session and
// device preferences before anything can appear on a locked screen.
const browserAlertRoutes = {
  mail: "/crm",
  text: "/crm/texts",
  dm: "/crm/team",
  activity: "/crm/team?work=activity",
};
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let data;
      try {
        data = event.data?.json();
      } catch {
        return;
      }
      if (
        !data ||
        !/^[a-f\d-]{36}$/i.test(data.device) ||
        !Array.isArray(data.kinds)
      )
        return;
      const response = await fetch(
        "/api/crm/browser-notifications/status?id=" +
          encodeURIComponent(data.device),
        {
          credentials: "same-origin",
          cache: "no-store",
        },
      ).catch(() => null);
      if (!response?.ok) return;
      const settings = await response.json();
      if (!settings.enabled) return;
      const kinds = data.kinds.filter(
        (kind) =>
          Object.hasOwn(browserAlertRoutes, kind) &&
          settings.kinds.includes(kind),
      );
      if (!kinds.length) return;
      const labels = {
        mail: "New mail",
        text: "New text message",
        dm: "New direct message",
        activity: "New team activity",
      };
      await self.registration.showNotification("New Dawn Franchising", {
        body: kinds.length === 1 ? labels[kinds[0]] : "New workspace messages",
        icon: "/admin-icons/icon-192.png",
        badge: "/admin-icons/icon-192.png",
        tag: "new-dawn-" + kinds.join("-"),
        data: {
          path: kinds.length === 1 ? browserAlertRoutes[kinds[0]] : "/crm",
        },
      });
    })(),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const route = Object.values(browserAlertRoutes).includes(
    event.notification.data?.path,
  )
    ? event.notification.data.path
    : "/crm";
  event.waitUntil(
    (async () => {
      const target = new URL(route, self.location.origin).href;
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const existing = clients.find((client) => client.url === target);
      if (existing) await existing.focus();
      else await self.clients.openWindow(target);
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "clear-workspace-notifications")
    event.waitUntil(
      self.registration
        .getNotifications()
        .then((items) => items.forEach((n) => n.close())),
    );
});
