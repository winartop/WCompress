// Offline-first lewat cache cadangan. VERSION hanya perlu dinaikkan bila daftar FILES berubah.
const VERSION = "kompres-v19";
const FILES = ["./", "index.html", "css/style.css", "src/boot.js", "src/i18n.js", "src/app.js", "src/core.js", "src/canvas.js", "src/pool.js", "src/worker.js", "manifest.webmanifest", "img/logo.png", "img/icon-192.png", "img/icon-512.png", "vendor/fflate.js", "vendor/pdf-lib.min.js", "vendor/pako-shim.js", "vendor/UPNG.js", "vendor/mozjpeg/mozjpeg_enc.js", "vendor/mozjpeg/mozjpeg_enc.wasm"];

addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => clients.claim())));
// Jaringan dulu (selalu versi terbaru saat online), cache hanya sebagai cadangan saat offline.
addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(r, copy)); return res; }).catch(() => caches.match(r)));
});
