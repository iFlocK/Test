// Service Worker: App-Hülle zwischenspeichern (Offline-Start) und Push-Nachrichten anzeigen.
const CACHE = "mh-shell-v5";
const SHELL = [
  "/", "/tokens.css", "/base.css", "/user.css", "/admin.css", "/common.js", "/motion.js", "/icons.js", "/app.js", "/triage.js", "/triage-data.js", "/admin/", "/admin/admin.js",
  "/hilfe.html", "/icons/icon.svg", "/icons/icon-192.png", "/icons/admin-icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: "reload" }))))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Netzwerk zuerst (immer aktuell), bei Funkloch aus dem Zwischenspeicher
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === "navigate") {
          return (await caches.match(url.pathname.startsWith("/admin") ? "/admin/" : "/")) || Response.error();
        }
        return Response.error();
      })
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "Neue Nachricht", body: event.data ? event.data.text() : "" }; }
  event.waitUntil(
    self.registration.showNotification(data.title || "Tickets", {
      body: data.body || "",
      icon: "/icons/admin-icon-192.png",
      badge: "/icons/admin-icon-192.png",
      tag: data.tag || "ticket",
      renotify: true,
      data: { url: data.url || "/admin/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      for (const c of list) {
        if (new URL(c.url).pathname.startsWith("/admin") && "focus" in c) {
          await c.focus();
          if ("navigate" in c) { try { await c.navigate(target); } catch { /* */ } }
          return;
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
