// Kendiliğinden üretilir (araclar/surum.mjs). Elle değiştirme.
const SURUM = 'nefeslik-f8c729569f52';
const DOSYALAR = [
  "index.html",
  "manifest.json",
  "js/app.js",
  "js/atlas.js",
  "js/audio.js",
  "js/build.js",
  "js/creature.js",
  "js/game.js",
  "js/level.js",
  "js/main.js",
  "js/props.js",
  "js/render.js",
  "js/shaders.js",
  "js/text.js",
  "js/textures.js",
  "js/three.module.min.js",
  "js/ui.js",
  "js/world.js",
  "data/kiz.json",
  "data/leyla.json",
  "data/light.json",
  "data/lm_ao.webp",
  "data/lm_aux.webp",
  "data/lm_du.webp",
  "data/lm_dv.webp",
  "data/lm_flash.webp",
  "data/lm_lamp.webp",
  "data/lm_past.webp",
  "data/lm_sky.webp",
  "data/vb.png",
  "fonts/caveat.woff",
  "fonts/courier-prime-bold.woff",
  "fonts/courier-prime.woff",
  "fonts/oswald.woff",
  "icons/apple-touch-icon.png",
  "icons/favicon-48.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png"
];

addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(SURUM); let n = 0;
  const bildir = async () => { for (const k of await clients.matchAll({ includeUncontrolled: true })) k.postMessage({ tip: 'indir', n, t: DOSYALAR.length }); };
  const sira = DOSYALAR.slice(), isci = async () => {
    for (let f; (f = sira.shift());) {
      const r = await fetch(new Request(f + '?v=' + SURUM, { cache: 'reload' })); if (!r.ok) throw new Error(f + ' ' + r.status);
      await c.put(f, r); n++; await bildir();
    }
  };
  try { await Promise.all([isci(), isci(), isci()]); } catch (x) { await caches.delete(SURUM); throw x; }
})()));

addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('nefeslik-') && k !== SURUM) await caches.delete(k);
  await clients.claim();
})()));

addEventListener('message', (e) => { if (e.data === 'gec') skipWaiting(); });

addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(SURUM), r = e.request.mode === 'navigate' ? await c.match('index.html') : await c.match(e.request, { ignoreSearch: true });
    return r || fetch(e.request);
  })());
});
