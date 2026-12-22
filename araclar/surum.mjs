// sw.js üretir: dosya listesi ve içerikten hesaplanan sürüm. Oyunda bir şey değişince çalıştır: node araclar/surum.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const kok = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), al = (d, r) => fs.readdirSync(path.join(kok, d)).filter((f) => r.test(f)).sort().map((f) => d + '/' + f);
const dosyalar = ['index.html', 'manifest.json', ...al('js', /\.js$/), ...al('data', /\.(json|png|webp)$/), ...al('fonts', /\.woff$/), ...al('icons', /\.png$/)];
const h = crypto.createHash('sha256'); for (const f of dosyalar) h.update(f).update(fs.readFileSync(path.join(kok, f))); const surum = h.digest('hex').slice(0, 12);
fs.writeFileSync(path.join(kok, 'sw.js'), `// Kendiliğinden üretilir (araclar/surum.mjs). Elle değiştirme.
const SURUM = 'nefeslik-${surum}';
const DOSYALAR = ${JSON.stringify(dosyalar, null, 2)};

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
`); console.log(surum, dosyalar.length, 'dosya', (dosyalar.reduce((a, f) => a + fs.statSync(path.join(kok, f)).size, 0) / 1e6).toFixed(1) + ' MB');
