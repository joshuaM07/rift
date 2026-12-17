const cacheName = "rift-v28";
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const res = await fetch("/", { cache: "reload" });
      const css = (await res.clone().text()).match(/href="(\/assets\/[^"]+\.css)"/)?.[1];
      const script = (await res.clone().text()).match(
        /src="(\/assets\/[^"]+\.js)"/,
      )[1];
      await cache.addAll([
        script,
        ...(css ? [css] : []),
        "/sky.webp",
        "/hero.webp",
        "/rock.webp",
        "/horizons.webp",
        "/depths.webp",
        "/192.png",
        "/512.png",
        "/app.webmanifest",
      ]);
      await cache.put("/", res);
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("rift-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
self.onfetch = (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    u.origin === location.origin &&
    !u.pathname.startsWith("/r/") &&
    u.pathname !== "/new"
  )
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request)),
    );
};
self.onmessage = event => {if(event.data==="apply")self.skipWaiting()};
