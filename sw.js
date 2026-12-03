const CACHE = "aetheris-shell-1.0.1";
const SHELL = [
  "./",
  "./index.html",
  "./mark.svg",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./clock-worker.js",
  "./vault-worker.js",
  "./images/aetheris-landscape.jpg",
  "./audio/al-fatihah.mp3",
  "./fonts/fonts.css",
  ...[
    "cairo-400",
    "cairo-500",
    "cairo-600",
    "cairo-700",
    "cairo-800",
    "ibm-plex-sans-arabic-400",
    "ibm-plex-sans-arabic-500",
    "ibm-plex-sans-arabic-600",
    "jetbrains-mono-400",
    "jetbrains-mono-500",
  ].map((name) => `./fonts/${name}.ttf`),
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith("aetheris-shell-") && n !== CACHE)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  if (
    event.request.method !== "GET" ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put("./index.html", response.clone());
          }
          return response;
        })
        .catch(() => caches.match("./index.html", { ignoreVary: true })),
    );
    return;
  }
  event.respondWith(
    (async () => {
      // These immutable, same-origin assets do not vary by the font request's Origin header.
      const cached = await caches.match(event.request, { ignoreVary: true });
      if (!cached) return fetch(event.request);
      const range = event.request.headers.get("Range");
      if (range && event.request.url.endsWith(".mp3")) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(range);
        if (!match) return cached;
        const bytes = await cached.arrayBuffer();
        const start = Number(match[1]),
          end = Math.min(
            match[2] ? Number(match[2]) : bytes.byteLength - 1,
            bytes.byteLength - 1,
          );
        if (start > end)
          return new Response(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${bytes.byteLength}` },
          });
        return new Response(bytes.slice(start, end + 1), {
          status: 206,
          headers: {
            "Content-Type": "audio/mpeg",
            "Accept-Ranges": "bytes",
            "Content-Range": `bytes ${start}-${end}/${bytes.byteLength}`,
            "Content-Length": String(end - start + 1),
          },
        });
      }
      return cached;
    })(),
  );
});
