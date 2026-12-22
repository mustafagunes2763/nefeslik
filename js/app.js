// Uygulama olarak yükleme, çevrimdışı önbellek, tam ekran
import { $ } from './ui.js';
export const framed = (() => { try { return self !== top; } catch { return true; } })();
const mm = (m) => matchMedia(`(display-mode:${m})`).matches;
const fsMode = mm('fullscreen');
export const installed = !framed && (fsMode || mm('standalone') || navigator.standalone === true);
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), root = document.documentElement;

// --- tam ekran ---
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, fsReq = root.requestFullscreen || root.webkitRequestFullscreen;
export const canFull = !!fsReq && (document.fullscreenEnabled || document.webkitFullscreenEnabled) !== false && !(installed && fsMode);
export async function full(on, touch) { // yalnızca tıklama içinden çağrılır
  try {
    if (!on) return void (await (document.exitFullscreen || document.webkitExitFullscreen).call(document));
    if (!canFull || fsEl()) return; await fsReq.call(root, { navigationUI: 'hide' });
    if (touch) await screen.orientation?.lock?.('landscape'); else await navigator.keyboard?.lock?.(['Escape']); // Esc oyunu duraklatsın, tam ekrandan çıkarmasın
  } catch { /* izin verilmeyen yerde oyun pencerede sürer */ }
}

// --- ekran uyanık kalsın ---
let wl = null; export async function awake() { try { if (!wl || wl.released) wl = await navigator.wakeLock?.request('screen'); } catch { /* desteklenmiyorsa geç */ } }

export function setupApp(G, ui, menu) {
  const fb = $('mFull'), ib = $('mInst'), ub = $('mUpd'), off = $('mOff');
  fb.hidden = !canFull; fb.onclick = () => full(!fsEl(), ui.touch); const lab = () => { fb.textContent = fsEl() ? 'Tam ekrandan çık' : 'Tam ekran'; }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, lab); lab();
  if (framed) return;
  // --- yükleme ---
  ib.hidden = installed && !window.kurulum; addEventListener('appinstalled', () => { window.kurulum = null; ib.hidden = true; off.textContent = 'Yüklendi. Ana ekrandaki simgeden aç.'; navigator.storage?.persist?.(); });
  ib.onclick = async () => { const p = window.kurulum; if (p) { window.kurulum = null; p.prompt(); const r = await p.userChoice.catch(() => 0); if (r?.outcome === 'accepted') ib.hidden = true; return; } $('kurY').innerHTML = (ios ? ['Safari’de alttaki <b>Paylaş</b> düğmesine dokun.', '<b>Ana Ekrana Ekle</b>’yi seç, sonra <b>Ekle</b>.', 'Simgeden bir kez internet açıkken başlat. Sonrası internetsiz de çalışır.'] : ['Tarayıcının menüsünü (⋮) aç.', '<b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b> seçeneğine dokun, <b>Yükle</b>’yi seç.', 'Ana ekrandaki simgeden aç. Oyun tam ekran başlar.']).map((s) => `<li>${s}</li>`).join(''); ui.screen('kur'); $('kur').querySelector('.back').onclick = menu; };
  // --- geri tuşu oyunu kapatmasın ---
  const guard = () => history.pushState({ oyun: 1 }, ''); G.guard = () => { if (!history.state?.oyun) guard(); };
  addEventListener('popstate', () => { if (G.state === 'menu' || G.state === 'over') { if (document.querySelector('.scr.on')?.id !== 'menu' && G.state === 'menu') { guard(); menu(); } return; } guard(); if (G.state === 'play') G.pause(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.state !== 'menu') awake(); });
  // --- çevrimdışı ---
  const sw = navigator.serviceWorker; if (!sw || !isSecureContext) return; const ready = () => { off.textContent = 'İnternetsiz oynamaya hazır.'; if (installed) navigator.storage?.persist?.(); }, upd = (w) => { ub.hidden = false; ub.onclick = () => { ub.disabled = true; ub.textContent = 'Güncelleniyor'; sw.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('gec'); }; };
  sw.addEventListener('message', (e) => { const d = e.data; if (d?.tip === 'indir' && !sw.controller) off.textContent = `İnternetsiz oynamak için indiriliyor: %${Math.round(100 * d.n / d.t)}`; });
  if (sw.controller) ready();
  sw.register('sw.js').then((r) => { if (r.waiting && sw.controller) upd(r.waiting); const watch = (w) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) upd(w); if (w.state === 'activated') ready(); if (w.state === 'redundant' && !sw.controller) off.textContent = 'İnternetsiz kopya indirilemedi. Bağlantın varken yeniden aç.'; }); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); if (r.active) ready(); const bak = () => { if (sw.controller && navigator.onLine !== false) r.update().catch(() => { /* çevrimdışı */ }); }; bak(); let son = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - son > 36e5) { son = Date.now(); bak(); } }); }).catch(() => { /* çevrimiçi oynanır */ });
}
