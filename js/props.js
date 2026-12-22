// Eşya kütüphanesi. Her fonksiyon yerel (0,0,0) zemininde, +z'ye bakacak şekilde kurar.
import { vnoise, fbm, NOW, PAST } from './build.js';

// Yazı/afiş atlası: 2048x2048 tuval üzerindeki bölgeler (atlas.js çizer)
export const ATLAS = {};
{
  const signs = ['arsiv', 'bashekim', 'muayene', 'yemekhane', 'kogus', 'isik', 'banyo', 'cocuk', 'ameliyat', 'rontgen', 'karanlik', 'hemsire', 'musahede', 'morg', 'kazan', 'depo', 'nefeslik', 'kabul', 'veranda', 'kat0', 'kat1', 'kat2', 'katb', 'sessiz'];
  signs.forEach((n, i) => { ATLAS['s_' + n] = [(i % 6) * 340, Math.floor(i / 6) * 90, 336, 84]; });
  ['tukurme', 'istirahat', 'mendil', 'ciger'].forEach((n, i) => { ATLAS['p_' + n] = [i * 390, 364, 384, 520]; });
  ['photo_bina', 'photo_ekip', 'photo_leyla'].forEach((n, i) => { ATLAS[n] = [1564, 364 + i * 176, 236, 172]; });
  ['doc1', 'doc2', 'doc3', 'doc4', 'doc5', 'doc6'].forEach((n, i) => { ATLAS[n] = [i * 190, 892, 184, 260]; });
  ATLAS.clock = [1150, 892, 256, 256]; ATLAS.takvim = [1412, 892, 180, 256]; ATLAS.dial = [1598, 892, 256, 128]; ATLAS.gauge = [1598, 1024, 128, 128]; ATLAS.label = [1730, 1024, 128, 64]; ATLAS.tag = [1730, 1092, 128, 60];
  ['w_alma', 'w_saymaya', 'w_alir', 'w_kardes'].forEach((n, i) => { ATLAS[n] = [i * 512, 1160, 508, 252]; });
  ['w_cizim1', 'w_cizim2', 'w_ok', 'w_41'].forEach((n, i) => { ATLAS[n] = [i * 256, 1416, 252, 252]; });
  ['st_leak1', 'st_leak2', 'st_ring', 'st_spot'].forEach((n, i) => { ATLAS[n] = [1024 + i * 256, 1416, 252, 252]; });
  ['x1', 'x2', 'x3'].forEach((n, i) => { ATLAS[n] = [i * 260, 1676, 256, 330]; });
  ATLAS.cabinet = [790, 1676, 256, 330]; ATLAS.book = [1050, 1676, 330, 330]; ATLAS.ledger = [1386, 1676, 440, 330]; ATLAS.env = [1830, 1676, 210, 130]; ATLAS.film = [1830, 1810, 210, 60];
  ATLAS.photo_anne = [1804, 364, 236, 300];
}
export const rectOf = (n) => { const [x, y, w, h] = ATLAS[n], S = 2048; return [(x + 1) / S, 1 - (y + h - 1) / S, (x + w - 1) / S, 1 - (y + 1) / S]; };
// resim dörtgeni: merkez, genişlik, yükseklik; +z'ye bakar
export function decal(b, name, x, y, z, w, h, opt = {}) {
  const [ax, ay, aw, ah] = ATLAS[name], S = 2048, p = 1;
  b.set({ mat: opt.mat || 'atlas', col: opt.col || [1, 1, 1] }, () => b.quad([x - w / 2, y - h / 2, z], [w, 0, 0], [0, h, 0], { uv: [(ax + p) / S, 1 - (ay + ah - p) / S, (ax + aw - p) / S, 1 - (ay + p) / S], vtx: true, seg: 0.5 }));
}
export const flatDecal = (b, name, x, y, z, w, h, ry = 0, opt) => b.at(x, y, z, { ry, rx: -Math.PI / 2 }, () => decal(b, name, 0, 0, 0, w, h, opt));
const T = (b, mat, col, fn) => b.set({ mat, col: col || [1, 1, 1] }, fn);

export function bed(b, o = {}) {
  const R = b.R, w = o.child ? 0.72 : 0.88, L = o.child ? 1.45 : 1.98, hh = o.child ? 0.95 : 1.12, fh = o.child ? 0.95 : 0.86, y = 0.5;
  T(b, 'enamel', o.child ? [0.92, 0.95, 1] : [1, 1, 1], () => {
    for (const [z, H] of [[-L / 2, hh], [L / 2, fh]]) {
      b.tube([[-w / 2, 0, z], [-w / 2, H, z], [w / 2, H, z], [w / 2, 0, z]], 0.017, 8, { bend: 0.1 });
      for (let i = 1; i < 6; i++) b.cyl([-w / 2 + w * i / 6, y - 0.05, z], [-w / 2 + w * i / 6, H, z], 0.007, 6, { open: true });
      b.cyl([-w / 2, y - 0.05, z], [w / 2, y - 0.05, z], 0.012, 6, { open: true });
    }
    for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.01), y - 0.04, 0, 0.012, 0.05, L, { vtx: true }); }
    if (o.child) for (const s of [-1, 1]) { b.cyl([s * w / 2, 0.92, -L / 2], [s * w / 2, 0.92, L / 2], 0.01, 6, { open: true }); for (let i = 1; i < 11; i++) b.cyl([s * w / 2, y, -L / 2 + L * i / 11], [s * w / 2, 0.92, -L / 2 + L * i / 11], 0.005, 5, { open: true }); }
  });
  T(b, 'iron', [1, 1, 1], () => { for (let i = 0; i < 9; i++) b.box(0, y - 0.03, -L / 2 + L * (i + 0.5) / 9, w - 0.03, 0.006, 0.03, { vtx: true, skip: '+x-x' }); });
  const seed = R.r(0, 99);
  const matt = (sag) => (u, v) => {
    const a = Math.PI * 2 * u, e = 0.32, cs = Math.cos(a), sn = Math.sin(a), k = v < 0.12 ? v / 0.12 : v > 0.88 ? (1 - v) / 0.12 : 1;
    const q = Math.pow(Math.max(0, k), 0.35);
    const x = Math.sign(cs) * Math.pow(Math.abs(cs), e) * (w / 2 - 0.02) * (0.94 + 0.06 * q);
    const yy = Math.sign(sn) * Math.pow(Math.abs(sn), e) * 0.075 * q;
    const z = (v - 0.5) * (L - 0.06);
    return [x, y + 0.07 + yy + (vnoise(x * 6 + seed, z * 5) - 0.5) * 0.03 - sag * Math.exp(-x * x * 9 - z * z * 1.4), -z];
  };
  if (o.now !== false) b.now(() => {
    if (o.rolled) T(b, 'linen', [0.62, 0.56, 0.46], () => b.surf((u, v) => { const a = u * 13, r = 0.07 + a * 0.012 + vnoise(a * 2, v * 4) * 0.012; return [(v - 0.5) * (w - 0.08), y + 0.24 + Math.sin(a) * r, -L / 2 + 0.32 + Math.cos(a) * r]; }, 70, 6, { su: 3 }));
    else T(b, 'linen', [0.72, 0.66, 0.55], () => b.surf(matt(0.05), 28, 18, { wrapU: true, su: 1, sv: 1 }));
    if (o.nowBlanket) T(b, 'wool', [0.5, 0.5, 0.52], () => blanketHeap(b, w, y + 0.15, seed));
  });
  if (o.past !== false) b.past(() => {
    T(b, 'linen', [1, 1, 1], () => { b.surf(matt(0), 28, 14, { wrapU: true }); pillow(b, 0, y + 0.19, -L / 2 + 0.24, w * 0.72, 0.36, seed); });
    if (o.body) coveredBody(b, w, L, y + 0.14, seed, o.child); else T(b, 'wool', [0.85, 0.85, 0.9], () => sheetFlat(b, w, L, y + 0.155, seed));
  });
  b.solid(0, 0.45, 0, w + 0.06, 0.9, L + 0.06);
}
function pillow(b, x, y, z, w, d, seed) {
  b.at(x, y, z, 0, () => b.surf((u, v) => {
    const a = Math.PI * 2 * u, t = (v - 0.5) * Math.PI, c = Math.cos(t), p = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e);
    const X = p(Math.cos(a), 0.55) * p(c, 0.5), Z = p(Math.sin(a), 0.55) * p(c, 0.5), Y = Math.sin(t);
    const k = 1 - 0.55 * Math.pow(Math.max(Math.abs(X), Math.abs(Z)), 4);
    return [X * w / 2, Y * 0.065 * k + (vnoise(X * 4 + seed, Z * 4) - 0.5) * 0.02, -Z * d / 2];
  }, 22, 12, { wrapU: true, su: 1, sv: 0.6 }));
}
function sheetFlat(b, w, L, y, seed) {
  b.surf((u, v) => {
    const s = (u - 0.5) * (w + 0.5), z = -L / 2 + 0.52 + v * (L - 0.56), ex = Math.abs(s) - w / 2;
    let x = s, yy = y + (fbm(s * 5 + seed, z * 4) - 0.5) * 0.03;
    if (ex > 0) { x = Math.sign(s) * (w / 2 + 0.012 + 0.02 * vnoise(z * 7, seed)); yy = y - ex; }
    if (v < 0.03) yy += 0.012;
    return [x, yy, z];
  }, 22, 24, { flip: true });
}
function blanketHeap(b, w, y, seed) {
  b.surf((u, v) => { const x = (u - 0.5) * w * 0.98, z = 0.1 + v * 0.8, d = Math.hypot(u - 0.5, v - 0.5) * 2; return [x, y + Math.max(0, 1 - d) * 0.14 * (0.4 + fbm(x * 7 + seed, z * 7) * 1.4) + fbm(x * 14, z * 14 + seed) * 0.05, z]; }, 26, 26, { flip: true });
}
// çarşaf altındaki beden: yalnızca kuvars ışığında görünür
export function coveredBody(b, w, L, y, seed, child) {
  const s = child ? 0.72 : 1, g = (x, m, q) => Math.exp(-((x - m) * (x - m)) / (q * q));
  T(b, 'linen', [0.97, 0.97, 1], () => b.surf((u, v) => {
    const t = (u - 0.5) * (w + 0.56), z = -L / 2 + 0.1 + v * (L - 0.02), ex = Math.abs(t) - w / 2, x = Math.max(-w / 2, Math.min(w / 2, t)) / s, zz = (z + L / 2) / s;
    let h = 0.2 * g(zz, 0.27, 0.11) * g(x, 0, 0.1) + 0.155 * g(zz, 0.62, 0.2) * g(x, 0, 0.21) + 0.12 * g(zz, 0.98, 0.22) * g(x, 0, 0.18)
      + 0.1 * (g(zz, 1.35, 0.32)) * (g(x, 0.1, 0.07) + g(x, -0.1, 0.07)) + 0.17 * g(zz, 1.74, 0.07) * (g(x, 0.09, 0.05) + g(x, -0.1, 0.05))
      + 0.06 * g(zz, 0.75, 0.35) * (g(x, 0.27, 0.05) + g(x, -0.27, 0.05));
    h *= s;
    const wr = (fbm(x * 9 + seed + zz * 2, zz * 3.2, 0, 3) - 0.5) * 0.045 * (1 - Math.min(1, h * 3)) + (fbm(x * 3 + seed, zz * 13, 1, 3) - 0.5) * 0.02;
    let X = t, Y = y + 0.02 + h + wr;
    if (ex > 0) { X = Math.sign(t) * (w / 2 + 0.018 + 0.03 * vnoise(z * 9 + seed, ex * 3)); Y = y + 0.01 - ex; }
    return [X, Y, z];
  }, 44, 60, { flip: true, su: 1.4, sv: 2 }));
}
export function nightstand(b) {
  T(b, 'enamel', [0.95, 0.96, 0.94], () => {
    b.rbox(0, 0.4, 0, 0.42, 0.7, 0.36, 0.012); b.rbox(0, 0.765, 0, 0.46, 0.025, 0.4, 0.008);
    b.rbox(0, 0.64, 0.184, 0.37, 0.15, 0.012, 0.005); b.rbox(0, 0.32, 0.184, 0.37, 0.44, 0.012, 0.005);
  });
  T(b, 'metal', [0.8, 0.8, 0.8], () => { b.cyl([-0.05, 0.64, 0.205], [0.05, 0.64, 0.205], 0.006, 6); b.ball(0.14, 0.36, 0.2, 0.013, 8); });
  b.solid(0, 0.4, 0, 0.46, 0.8, 0.4);
}
export function radiator(b, n = 12) {
  T(b, 'iron', [0.92, 0.9, 0.82], () => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.06;
      for (const z of [-0.05, 0.05]) b.rbox(x, 0.42, z, 0.05, 0.56, 0.05, 0.02, { vtx: true });
      b.rbox(x, 0.71, 0, 0.056, 0.06, 0.17, 0.02); b.rbox(x, 0.14, 0, 0.056, 0.06, 0.17, 0.02);
    }
    for (const s of [-1, 1]) b.box(s * (n / 2 - 1) * 0.06, 0.055, 0, 0.04, 0.11, 0.12, { vtx: true });
    b.tube([[n * 0.03, 0.14, 0], [n * 0.03 + 0.1, 0.14, 0], [n * 0.03 + 0.1, 0, 0]], 0.014, 7);
  });
  b.solid(0, 0.4, 0, n * 0.06, 0.8, 0.2);
}
export function pendant(b, drop, o = {}) { // tavandan sarkan emaye lamba; yerel y=0 tavan
  T(b, 'iron', [0.3, 0.3, 0.3], () => { b.cyl([0, 0, 0], [0, -0.03, 0], 0.05, 12); b.cyl([0, 0, 0], [0, -drop, 0], 0.005, 5, { open: true }); });
  b.at(0, -drop, 0, { rz: o.tilt || 0 }, () => {
    T(b, 'enamel', o.col || [0.32, 0.45, 0.4], () => b.lathe([[0.2, -0.13], [0.16, -0.09], [0.09, -0.045], [0.045, -0.02], [0.03, 0.02], [0, 0.025]], 22));
    T(b, 'enamel', [1, 1, 1], () => b.lathe([[0.198, -0.13], [0.158, -0.092], [0.088, -0.048], [0, -0.04]], 22, { flip: true }));
    T(b, 'emis', o.ecol || [1, 0.72, 0.42], () => b.ball(0, -0.1, 0, 0.034, 10, 1.25));
    b.light(0, -0.15, 0, 'lamp', o.power ?? 26, { r: 0.05, down: true });
    if (o.past !== false) b.light(0, -0.15, 0, 'past', o.ppower ?? 42, { r: 0.05, down: true });
  });
}
export function globe(b, drop, o = {}) { // opal küre
  T(b, 'metal', [0.75, 0.6, 0.35], () => { b.cyl([0, 0, 0], [0, -0.03, 0], 0.06, 12); b.cyl([0, 0, 0], [0, -drop + 0.1, 0], 0.008, 6, { open: true }); b.cyl([0, -drop + 0.13, 0], [0, -drop + 0.09, 0], 0.05, 12); });
  T(b, 'emis', o.ecol || [1, 0.78, 0.5], () => b.ball(0, -drop, 0, 0.125, 18));
  if (o.now !== false) b.light(0, -drop, 0, 'lamp', o.power ?? 26, { r: 0.13 });
  b.light(0, -drop, 0, 'past', o.ppower ?? 46, { r: 0.13 });
}
export function chair(b, o = {}) {
  T(b, 'wood', o.col || [0.62, 0.5, 0.42], () => {
    for (const x of [-0.19, 0.19]) { b.rbox(x, 0.225, 0.19, 0.036, 0.45, 0.036, 0.008); b.rbox(x, 0.45, -0.19, 0.036, 0.9, 0.036, 0.008); b.rbox(x, 0.2, 0, 0.022, 0.03, 0.36, 0.006); }
    b.rbox(0, 0.455, 0.005, 0.43, 0.028, 0.43, 0.01);
    for (const y of [0.62, 0.74, 0.85]) b.rbox(0, y, -0.19, 0.36, y > 0.8 ? 0.09 : 0.045, 0.018, 0.006);
  });
  if (!o.free) b.solid(0, 0.45, 0, 0.42, 0.9, 0.42);
}
export function armchair(b) {
  T(b, 'leather', [1, 1, 1], () => {
    b.rbox(0, 0.32, 0.02, 0.6, 0.2, 0.6, 0.06); b.at(0, 0.62, -0.3, { rx: -0.2 }, () => b.rbox(0, 0.05, 0, 0.66, 0.7, 0.14, 0.06));
    for (const s of [-1, 1]) b.rbox(s * 0.36, 0.42, 0, 0.14, 0.34, 0.68, 0.06);
  });
  T(b, 'wood', [0.5, 0.4, 0.35], () => { for (const x of [-0.34, 0.34]) for (const z of [-0.28, 0.3]) b.cyl([x, 0, z], [x, 0.22, z], 0.018, 8, { r1: 0.028 }); });
  b.solid(0, 0.5, 0, 0.84, 1, 0.76);
}
export function desk(b, w = 1.5, d = 0.75, o = {}) {
  T(b, 'wood', o.col || [0.6, 0.45, 0.36], () => {
    b.rbox(0, 0.765, 0, w, 0.035, d, 0.01);
    for (const s of [-1, 1]) {
      b.rbox(s * (w / 2 - 0.2), 0.42, 0, 0.36, 0.66, d - 0.08, 0.008);
      for (let i = 0; i < 3; i++) b.rbox(s * (w / 2 - 0.2), 0.63 - i * 0.2, d / 2 - 0.035, 0.32, 0.17, 0.016, 0.006);
      b.rbox(s * (w / 2 - 0.2), 0.045, 0, 0.32, 0.09, d - 0.14, 0.004);
    }
    b.rbox(0, 0.5, -d / 2 + 0.06, w - 0.7, 0.46, 0.02, 0.004);
  });
  T(b, 'metal', [0.75, 0.6, 0.35], () => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.tube([[s * (w / 2 - 0.2) - 0.045, 0.63 - i * 0.2, d / 2 - 0.028], [s * (w / 2 - 0.2) - 0.045, 0.62 - i * 0.2, d / 2 - 0.004], [s * (w / 2 - 0.2) + 0.045, 0.62 - i * 0.2, d / 2 - 0.004], [s * (w / 2 - 0.2) + 0.045, 0.63 - i * 0.2, d / 2 - 0.028]], 0.005, 6, { bend: 0.01, bs: 2 }); });
  b.solid(0, 0.4, 0, w, 0.8, d);
}
export function table(b, w = 1.6, d = 0.8, o = {}) {
  T(b, o.mat || 'wood', o.col || [0.75, 0.62, 0.5], () => {
    b.rbox(0, 0.745, 0, w, 0.035, d, 0.008); b.box(0, 0.68, 0, w - 0.1, 0.09, d - 0.1, { vtx: true, skip: '+y-y' });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.rbox(x * (w / 2 - 0.07), 0.36, z * (d / 2 - 0.07), 0.055, 0.73, 0.055, 0.008);
  });
  b.solid(0, 0.4, 0, w, 0.8, d);
}
export function bench(b, w = 1.8) {
  T(b, 'wood', [0.7, 0.55, 0.42], () => {
    for (let i = 0; i < 4; i++) b.rbox(0, 0.44, -0.15 + i * 0.1, w, 0.028, 0.085, 0.008);
    for (let i = 0; i < 3; i++) b.at(0, 0.58 + i * 0.12, -0.22 - i * 0.02, { rx: -0.16 }, () => b.rbox(0, 0, 0, w, 0.085, 0.022, 0.008));
  });
  T(b, 'iron', [0.5, 0.5, 0.5], () => { for (const s of [-1, 1]) { const x = s * (w / 2 - 0.15); b.tube([[x, 0, 0.17], [x, 0.42, 0.15], [x, 0.42, -0.2], [x, 0.9, -0.29]], 0.014, 7); b.tube([[x, 0, -0.27], [x, 0.42, -0.2]], 0.014, 7); } });
  b.solid(0, 0.45, -0.04, w, 0.9, 0.46);
}
export function cabinet(b, w = 0.9, h = 1.9, d = 0.42, o = {}) { // camlı ilaç dolabı
  T(b, o.mat || 'enamel', o.col || [0.93, 0.95, 0.93], () => {
    b.box(0, h / 2, -d / 2 + 0.01, w, h, 0.02, {}); for (const s of [-1, 1]) b.rbox(s * (w / 2 - 0.012), h / 2, 0, 0.024, h, d, 0.004);
    b.rbox(0, h - 0.015, 0, w, 0.03, d + 0.02, 0.006); b.rbox(0, 0.06, 0, w, 0.12, d, 0.006); b.rbox(0, 0.72, 0, w - 0.04, 0.03, d - 0.02, 0.004);
    for (const s of [-1, 1]) { b.rbox(s * w / 4, 0.42, d / 2 - 0.01, w / 2 - 0.02, 0.56, 0.02, 0.006); for (const [px, py, pw, ph] of [[0, 0.76, w / 2 - 0.02, 0.05], [0, h - 0.06, w / 2 - 0.02, 0.05]]) b.rbox(s * w / 4 + px, py, d / 2 - 0.01, pw, ph, 0.02, 0.004); for (const q of [-1, 1]) b.rbox(s * w / 4 + q * (w / 4 - 0.03), (h + 0.7) / 2, d / 2 - 0.01, 0.04, h - 0.82, 0.02, 0.004); }
  });
  T(b, 'metal', [0.8, 0.8, 0.8], () => { for (const s of [-1, 1]) b.cyl([s * 0.03, 1.05, d / 2 + 0.018], [s * 0.03, 1.17, d / 2 + 0.018], 0.005, 6); });
  const ys = [1.02, 1.32, 1.6].filter((y) => y < h - 0.12);
  T(b, 'enamel', [0.8, 0.85, 0.85], () => { for (const y of ys) b.box(0, y, 0, w - 0.05, 0.012, d - 0.06, { vtx: true }); });
  T(b, 'glass', [0.8, 0.92, 0.9], () => { for (const s of [-1, 1]) if (!(o.broken && s > 0)) b.quad([s * w / 4 - w / 4 + 0.03, 0.8, d / 2 - 0.004], [w / 2 - 0.08, 0, 0], [0, h - 0.9, 0], { vtx: true, seg: 9 }); });
  for (const y of [0.735, ...ys]) for (let i = 0; i < (o.fill ?? 7); i++) if (b.R.chance(0.75)) bottle(b, -w / 2 + 0.08 + (w - 0.16) * (i + 0.5) / 7 + b.R.r(-0.02, 0.02), y + 0.006, b.R.r(-0.08, 0.1), b.R);
  b.solid(0, h / 2, 0, w, h, d, { see: true });
}
export function bottle(b, x, y, z, R, big = 1) {
  const r = R.r(0.018, 0.034) * big, h = R.r(0.08, 0.17) * big, c = R.pick([[0.45, 0.22, 0.06], [0.42, 0.2, 0.05], [0.6, 0.8, 0.75], [0.2, 0.32, 0.2], [0.75, 0.85, 0.85]]);
  b.at(x, y, z, R.r(0, 6), () => {
    T(b, 'glass', c, () => b.lathe([[0, 0], [r, 0.002], [r, h * 0.62], [r * 0.4, h * 0.78], [r * 0.36, h * 0.95], [r * 0.5, h * 0.96], [r * 0.5, h]], 10));
    T(b, 'wood', [0.5, 0.4, 0.3], () => b.cyl([0, h, 0], [0, h + 0.012, 0], r * 0.42, 7));
    T(b, 'linen', [0.85, 0.78, 0.6], () => b.surf((u, v) => { const a = (u - 0.5) * 2.4; return [Math.sin(a) * r * 1.03, h * (0.14 + v * 0.36), Math.cos(a) * r * 1.03]; }, 6, 1));
  });
}
export function shelfUnit(b, w = 1.2, h = 2.4, d = 0.4, o = {}) { // arşiv rafı
  const R = b.R, n = o.n || 6;
  T(b, 'iron', [0.55, 0.6, 0.55], () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * w / 2, h / 2, z * d / 2, 0.035, h, 0.035, { vtx: true });
    for (let i = 0; i <= n; i++) b.box(0, 0.12 + (h - 0.16) * i / n, 0, w, 0.018, d, {});
  });
  for (let i = 0; i < n; i++) {
    const y = 0.13 + (h - 0.16) * i / n, H = (h - 0.16) / n;
    let x = -w / 2 + 0.04;
    while (x < w / 2 - 0.1) {
      const t = R.r(0.03, 0.09), hh = Math.min(H - 0.05, R.r(0.24, 0.33)), dd = R.r(0.24, 0.32), gap = R.chance(0.1);
      if (gap) { x += R.r(0.05, 0.25); continue; }
      const lean = R.chance(0.12) ? R.r(-0.25, 0.1) : 0;
      T(b, 'files', R.pick([[0.62, 0.52, 0.38], [0.5, 0.42, 0.3], [0.42, 0.36, 0.3], [0.36, 0.42, 0.4], [0.55, 0.3, 0.24], [0.7, 0.62, 0.48]]), () => b.at(x + t / 2, y, 0.02 + R.r(-0.03, 0.03), { rz: lean }, () => { b.box(0, hh / 2, 0, t - 0.004, hh, dd, { vtx: true, seg: 9, skip: '-y-z', uvs: 1 }); }));
      x += t + 0.002;
    }
  }
  b.solid(0, h / 2, 0, w + 0.04, h, d + 0.04);
}
export function wheelchair(b) {
  T(b, 'iron', [0.45, 0.45, 0.45], () => {
    for (const s of [-1, 1]) {
      b.at(s * 0.3, 0.3, -0.1, { rz: Math.PI / 2 }, () => {
        b.surf((u, v) => { const a = u * 6.2832, c = v * 6.2832, r = 0.29 + Math.cos(c) * 0.014; return [Math.sin(c) * 0.014, Math.sin(a) * r, Math.cos(a) * r]; }, 28, 6, { wrapU: true });
      });
      b.at(s * 0.3, 0.3, -0.1, 0, () => { b.surf((u, v) => { const a = u * 6.2832, c = v * 6.2832, r = 0.29 + Math.cos(c) * 0.014; return [Math.sin(c) * 0.014, Math.sin(a) * r, Math.cos(a) * r]; }, 28, 6, { wrapU: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.cyl([0, 0, 0], [0, Math.sin(a) * 0.29, Math.cos(a) * 0.29], 0.003, 4, { open: true }); } b.cyl([-0.04, 0, 0], [0.04, 0, 0], 0.025, 8); });
      b.at(s * 0.22, 0.09, 0.4, 0, () => b.surf((u, v) => { const a = u * 6.2832, c = v * 6.2832, r = 0.075 + Math.cos(c) * 0.012; return [Math.sin(c) * 0.012, Math.sin(a) * r, Math.cos(a) * r]; }, 14, 6, { wrapU: true }));
      b.tube([[s * 0.24, 0.45, 0.32], [s * 0.24, 0.45, -0.22], [s * 0.24, 0.98, -0.3], [s * 0.24, 1, -0.44]], 0.012, 7);
      b.tube([[s * 0.24, 0.45, 0.32], [s * 0.22, 0.17, 0.4]], 0.01, 6); b.tube([[s * 0.24, 0.45, -0.22], [s * 0.26, 0.3, -0.1], [s * 0.24, 0.45, 0.1]], 0.01, 6);
    }
  });
  T(b, 'wood', [0.6, 0.48, 0.4], () => { for (const s of [-1, 1]) { b.rbox(s * 0.25, 0.68, 0.02, 0.05, 0.025, 0.4, 0.008); b.cyl([s * 0.25, 0.45, 0.18], [s * 0.25, 0.67, 0.18], 0.009, 6); } });
  T(b, 'leather', [0.6, 0.55, 0.5], () => {
    b.surf((u, v) => [(u - 0.5) * 0.46, 0.455 - Math.sin(u * Math.PI) * 0.03, 0.3 - v * 0.52], 8, 6); b.surf((u, v) => [(u - 0.5) * 0.46, 0.5 + v * 0.42, -0.225 - v * 0.07 - Math.sin(u * Math.PI) * 0.03], 8, 6);
    b.surf((u, v) => [(0.5 - u) * 0.46, 0.5 + v * 0.42, -0.232 - v * 0.07 - Math.sin(u * Math.PI) * 0.03], 8, 6);
    b.rbox(0, 0.14, 0.48, 0.36, 0.015, 0.18, 0.005);
  });
}
export function gurney(b, o = {}) {
  T(b, 'metal', [0.8, 0.82, 0.82], () => {
    for (const x of [-0.27, 0.27]) for (const z of [-0.75, 0.75]) { b.cyl([x, 0.12, z], [x, 0.82, z], 0.014, 7, { open: true }); }
    for (const x of [-0.27, 0.27]) { b.cyl([x, 0.82, -0.95], [x, 0.82, 0.95], 0.014, 7); b.cyl([x, 0.3, -0.75], [x, 0.3, 0.75], 0.01, 6); }
    for (const z of [-0.95, 0.95]) b.cyl([-0.27, 0.82, z], [0.27, 0.82, z], 0.014, 7);
    b.rbox(0, 0.3, 0, 0.52, 0.012, 1.48, 0.004); b.rbox(0, 0.83, 0, 0.54, 0.015, 1.86, 0.004);
  });
  T(b, 'iron', [0.3, 0.3, 0.3], () => { for (const x of [-0.27, 0.27]) for (const z of [-0.75, 0.75]) b.at(x, 0.06, z, b.R.r(0, 3), () => { b.at(0, 0, 0, { rz: 1.5708 }, () => b.cyl([0, -0.012, 0], [0, 0.012, 0], 0.055, 12)); }); });
  if (o.body) coveredBody(b, 0.56, 1.9, 0.84, b.R.r(0, 50));
  else T(b, 'leather', [0.5, 0.5, 0.55], () => b.rbox(0, 0.87, 0, 0.52, 0.06, 1.84, 0.02));
  b.solid(0, 0.45, 0, 0.6, 0.9, 1.96);
}
export function sink(b) {
  T(b, 'enamel', [1, 1, 1], () => {
    b.at(0, 0.82, 0.02, 0, () => b.surf((u, v) => {
      const a = u * 6.2832, e = 0.5, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), e), pr = [[0.1, -0.24], [0.2, -0.16], [0.27, -0.03], [0.28, 0.01], [0.255, 0.015], [0.235, -0.01], [0.17, -0.11], [0.02, -0.13]];
      const t = v * (pr.length - 1), i = Math.min(pr.length - 2, Math.floor(t)), f = t - i, r = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * f, y = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * f;
      return [p(Math.sin(a)) * r, y, p(Math.cos(a)) * r * 0.78];
    }, 28, 21, { wrapU: true }));
    b.rbox(0, 0.9, -0.2, 0.56, 0.14, 0.03, 0.01); b.lathe([[0.1, 0], [0.08, 0.05], [0.07, 0.5], [0.1, 0.62]], 14);
  });
  T(b, 'metal', [0.8, 0.8, 0.8], () => { for (const s of [-1, 1]) { b.tube([[s * 0.12, 0.95, -0.19], [s * 0.12, 1.0, -0.19], [s * 0.12, 1.0, -0.1], [s * 0.12, 0.96, -0.1]], 0.011, 7, { bend: 0.03 }); b.rbox(s * 0.12, 1.03, -0.19, 0.05, 0.012, 0.012, 0.004); } });
  b.solid(0, 0.5, 0, 0.56, 1, 0.46);
}
export function mirror(b, w = 0.5, h = 0.7, y = 1.55) {
  T(b, 'wood', [0.5, 0.4, 0.35], () => { b.rbox(0, y, 0.01, w + 0.06, h + 0.06, 0.02, 0.006); });
  T(b, 'mirror', [1, 1, 1], () => b.quad([-w / 2, y - h / 2, 0.022], [w, 0, 0], [0, h, 0], { vtx: true, uv: [0, 0, 1, 1] }));
}
export function bathtub(b) {
  T(b, 'enamel', [1, 1, 1], () => {
    b.at(0, 0, 0, 0, () => b.surf((u, v) => {
      const a = u * 6.2832, p = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e), pr = [[0.22, 0.12], [0.3, 0.16], [0.36, 0.35], [0.38, 0.58], [0.41, 0.6], [0.4, 0.625], [0.36, 0.61], [0.34, 0.5], [0.3, 0.25], [0.2, 0.19], [0.02, 0.18]];
      const t = v * (pr.length - 1), i = Math.min(pr.length - 2, Math.floor(t)), f = t - i, r = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * f, y = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * f;
      return [p(Math.sin(a), 0.75) * r, y, p(Math.cos(a), 0.6) * (r + 0.46)];
    }, 36, 30, { wrapU: true }));
  });
  T(b, 'iron', [0.5, 0.45, 0.35], () => { for (const x of [-0.24, 0.24]) for (const z of [-0.55, 0.55]) b.cyl([x * 1.1, 0, z], [x, 0.16, z], 0.02, 8, { r1: 0.04 }); });
  b.solid(0, 0.32, 0, 0.84, 0.64, 1.78);
}
export function opTable(b) {
  T(b, 'metal', [0.75, 0.77, 0.77], () => {
    b.lathe([[0.3, 0], [0.3, 0.04], [0.1, 0.08], [0.07, 0.12], [0.07, 0.72], [0.12, 0.78]], 18); b.rbox(0, 0.83, 0, 0.52, 0.04, 1.9, 0.01);
    for (const s of [-1, 1]) b.cyl([s * 0.28, 0.83, -0.9], [s * 0.28, 0.83, 0.9], 0.01, 6); b.rbox(0.2, 0.5, 0.1, 0.14, 0.1, 0.1, 0.02); b.cyl([0.27, 0.5, 0.1], [0.38, 0.5, 0.1], 0.01, 6); b.cyl([0.38, 0.44, 0.1], [0.38, 0.56, 0.1], 0.012, 6);
  });
  T(b, 'leather', [0.32, 0.3, 0.3], () => { b.rbox(0, 0.885, 0.12, 0.5, 0.06, 1.1, 0.02); b.at(0, 0.885, -0.7, { rx: 0.16 }, () => b.rbox(0, 0.02, 0, 0.42, 0.06, 0.4, 0.02)); b.rbox(0, 0.885, 0.85, 0.44, 0.06, 0.28, 0.02); });
  b.solid(0, 0.45, 0, 0.62, 0.9, 1.95);
}
export function opLamp(b, o = {}) { // çok ampullü ameliyat lambası, y=0 tavan
  T(b, 'enamel', [0.9, 0.93, 0.9], () => {
    b.cyl([0, 0, 0], [0, -0.05, 0], 0.12, 16); b.cyl([0, 0, 0], [0, -1.0, 0], 0.028, 10, { open: true }); b.lathe([[0.55, -1.32], [0.54, -1.25], [0.42, -1.1], [0.2, -1.0], [0, -0.98]], 30);
    b.lathe([[0.55, -1.32], [0.5, -1.3], [0.4, -1.2], [0, -1.17]], 30, { flip: true });
  });
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * 6.2832, r = i === 6 ? 0 : 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r;
    T(b, 'metal', [0.9, 0.9, 0.9], () => b.at(x, -1.27, z, 0, () => b.lathe([[0.1, -0.03], [0.095, 0], [0.05, 0.06], [0, 0.07]], 16, { flip: true })));
    T(b, 'emis', [1, 0.95, 0.85], () => b.ball(x, -1.27, z, 0.03, 8));
  }
  b.light(0, -1.36, 0, 'lamp', o.power ?? 60, { r: 0.35, down: true }); b.light(0, -1.36, 0, 'past', 80, { r: 0.35, down: true });
}
export function clock(b, r = 0.2) {
  T(b, 'wood', [0.45, 0.35, 0.3], () => b.at(0, 0, 0, { rx: Math.PI / 2 }, () => b.lathe([[r + 0.03, 0], [r + 0.03, 0.03], [r + 0.012, 0.05], [r, 0.03]], 30)));
  decal(b, 'clock', 0, 0, 0.032, r * 2, r * 2);
}
export function phone(b) {
  T(b, 'metal', [0.05, 0.05, 0.055], () => {
    b.surf((u, v) => { const a = u * 6.2832, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.5), r = [0.11, 0.115, 0.1, 0.07, 0.05, 0][Math.round(v * 5)], y = [0, 0.02, 0.05, 0.1, 0.115, 0.115][Math.round(v * 5)]; return [p(Math.sin(a)) * r, y, p(Math.cos(a)) * r * 0.85]; }, 20, 5, { wrapU: true });
    b.tube([[-0.11, 0.135, 0], [-0.09, 0.16, 0], [0.09, 0.16, 0], [0.11, 0.135, 0]], 0.015, 8, { bend: 0.04 }); for (const s of [-1, 1]) b.cyl([s * 0.11, 0.15, 0], [s * 0.115, 0.115, 0], 0.025, 12, { r1: 0.03 });
  });
  T(b, 'metal', [0.7, 0.68, 0.6], () => b.at(0, 0.06, 0.085, { rx: 1.0 }, () => b.lathe([[0.045, 0], [0.045, 0.012], [0.02, 0.014], [0, 0.012]], 18)));
}
export function books(b, n, R = b.R) {
  let y = 0;
  for (let i = 0; i < n; i++) { const t = R.r(0.018, 0.05), w = R.r(0.13, 0.2), d = R.r(0.19, 0.27); T(b, 'leather', R.pick([[0.6, 0.25, 0.2], [0.35, 0.4, 0.45], [0.6, 0.5, 0.35], [0.3, 0.36, 0.28]]), () => b.at(R.r(-0.02, 0.02), y, R.r(-0.02, 0.02), R.r(-0.3, 0.3), () => { b.box(0, t / 2, 0, w, t, d, { vtx: true, skip: '-y' }); T(b, 'files', [0.85, 0.8, 0.66], () => b.box(0.003, t / 2, 0, w, t * 0.8, d - 0.012, { vtx: true, skip: '+y-y' })); })); y += t; }
  return y;
}
export function candle(b, h = 0.09) {
  T(b, 'metal', [0.7, 0.55, 0.3], () => b.lathe([[0, 0], [0.05, 0.002], [0.055, 0.012], [0.02, 0.012], [0.018, 0.03]], 16)); T(b, 'linen', [1, 0.95, 0.82], () => b.lathe([[0.013, 0.02], [0.012, h], [0.006, h + 0.003], [0, h - 0.002]], 10));
}
export function papers(b, n, w, d, y = 0.004) { // yere saçılmış kâğıtlar
  const R = b.R;
  for (let i = 0; i < n; i++) b.at(R.r(-w / 2, w / 2), y + i * 0.0006, R.r(-d / 2, d / 2), R.r(0, 6.28), () => {
    const c = R.r(0.006, 0.03), q = R.r(0, 6);
    b.set({ mat: 'atlas', col: [0.85, 0.8, 0.7] }, () => b.surf((u, v) => [(u - 0.5) * 0.2, c * Math.pow(Math.max(0, vnoise(u * 2 + q, v * 2) - 0.25), 1.4), (0.5 - v) * 0.28], 4, 4, { rect: rectOf('doc' + R.i(1, 6)) }));
  });
}
export function debris(b, n, w, d, o = {}) { // sıva dökülmesi
  const R = b.R;
  b.now(() => {
    for (let i = 0; i < n; i++) {
      const s = (o.s || 0.035) * Math.pow(R.r(0.25, 1.3), 1.5), g = o.g ?? 0, x = (R.r(-1, 1) + R.r(-g, g)) * w / 2 / (1 + g), z = (R.r(-1, 1) + R.r(-g, g)) * d / 2 / (1 + g);
      T(b, R.chance(0.5) ? 'rubble' : 'ceil', [0.9, 0.88, 0.84], () => b.at(x, s * 0.22, z, { ry: R.r(0, 6), rx: R.r(-0.3, 0.3), rz: R.r(-0.3, 0.3) }, () => rock(b, s * R.r(0.7, 1.4), s * R.r(0.18, 0.5), s * R.r(0.6, 1.1), R)));
    }
  });
}
export function rock(b, w, h, d, R) { // düzensiz çokyüzlü parça
  const P = []; for (const y of [-1, 1]) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push([x * w * R.r(0.3, 0.6), y * h * R.r(0.35, 0.6), z * d * R.r(0.3, 0.6)]);
  const f = (a, c, e, g) => { // yüzü dışa çevir
    const A = P[a], C = P[c], E = P[e], G = P[g], u1 = C.map((v, k) => v - A[k]), v1 = G.map((v, k) => v - A[k]);
    const n = [u1[1] * v1[2] - u1[2] * v1[1], u1[2] * v1[0] - u1[0] * v1[2], u1[0] * v1[1] - u1[1] * v1[0]], q = [0, 1, 2].map((k) => A[k] + C[k] + E[k] + G[k]);
    b.surf((u, v) => [0, 1, 2].map((k) => A[k] * (1 - u) * (1 - v) + C[k] * u * (1 - v) + E[k] * u * v + G[k] * (1 - u) * v), 1, 1, { su: w * 2, sv: d * 2, flip: n[0] * q[0] + n[1] * q[1] + n[2] * q[2] < 0 });
  };
  f(4, 7, 6, 5); f(0, 1, 2, 3); f(3, 2, 6, 7); f(1, 0, 4, 5); f(2, 1, 5, 6); f(0, 3, 7, 4);
}
export function curtain(b, w, h, o = {}) { // üstte asılı, yırtık perde (şimdi) / temiz (geçmiş)
  const sd = b.R.r(0, 50), F = (tear) => (u, v) => { const fo = Math.sin(u * w * 34 + sd) * 0.022 * (0.5 + 0.5 * v) + (vnoise(u * 9 + sd, v * 3) - 0.5) * 0.05 * (1 - v); return [(u - 0.5) * w * (1 - tear * (1 - v) * 0.15 * vnoise(sd, v * 4)), v * h - h, fo]; };
  const two = (f, col, nu) => T(b, 'gauze', col, () => { b.surf(f, nu, 12, { su: w, sv: h }); b.surf((u, v) => { const p = f(u, v); return [p[0], p[1], p[2] - 0.004]; }, nu, 12, { su: w, sv: h, flip: true }); });
  if (!o.pastOnly) b.now(() => two(F(1), [0.72, 0.66, 0.54], Math.ceil(w * 30)));
  b.past(() => two(F(0), [1, 1, 1], Math.ceil(w * 30)));
}
export function vial(b, r = 0.03, h = 0.16, glow = false) { // kuvars nefes tüpü
  T(b, 'glass', [0.85, 0.95, 1], () => b.lathe([[0, 0], [r * 0.8, 0.002], [r, 0.02], [r, h * 0.7], [r * 0.35, h * 0.86], [r * 0.3, h]], 12));
  T(b, 'metal', [0.7, 0.55, 0.3], () => b.lathe([[r * 0.42, h * 0.95], [r * 0.42, h + 0.015], [0, h + 0.02]], 10));
  if (glow) T(b, 'emisx', [0.5, 0.75, 1], () => b.ball(0, h * 0.42, 0, r * 0.55, 8, 1.7));
}
export function stove(b) { // döküm soba
  T(b, 'iron', [0.28, 0.27, 0.26], () => {
    b.lathe([[0.22, 0.14], [0.24, 0.18], [0.2, 0.24], [0.21, 0.78], [0.25, 0.82], [0.25, 0.86], [0.1, 0.9], [0, 0.9]], 20); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.cyl([Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22], [Math.sin(a) * 0.17, 0.17, Math.cos(a) * 0.17], 0.018, 7); }
    b.rbox(0, 0.42, 0.2, 0.2, 0.18, 0.03, 0.01); b.tube([[0, 0.88, -0.08], [0, 2.4, -0.08], [0, 2.4, -0.6]], 0.06, 12, { bend: 0.09 });
  });
  b.solid(0, 0.45, 0, 0.5, 0.9, 0.5);
}
export function pipeRun(b, pts, r = 0.05, col = [0.6, 0.55, 0.5], flange = 1.6) {
  T(b, 'iron', col, () => {
    b.tube(pts, r, 10, { bend: r * 2.2 });
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.floor(L / flange); for (let k = 1; k <= n; k++) { const t = k / (n + 1), u = 0.02 / L, q = (s) => a.map((v, j) => v + (c[j] - v) * s); b.cyl(q(t - u), q(t + u), r * 1.45, 12); } }
  });
}
export function valveWheel(b, r = 0.14, col = [0.7, 0.12, 0.08]) {
  T(b, 'iron', col, () => { b.surf((u, v) => { const a = u * 6.2832, c = v * 6.2832, q = r + Math.cos(c) * 0.012; return [Math.sin(a) * q, Math.cos(a) * q, Math.sin(c) * 0.012]; }, 26, 7, { wrapU: true, flip: true }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.cyl([0, 0, 0], [Math.sin(a) * r, Math.cos(a) * r, 0], 0.008, 6, { open: true }); } b.cyl([0, 0, -0.05], [0, 0, 0.02], 0.022, 9); });
}
export function crate(b, w, h, d) {
  T(b, 'wood', [0.95, 0.85, 0.7], () => { const n = Math.max(2, Math.round(h / 0.13)); for (let i = 0; i < n; i++) { const y = h * (i + 0.5) / n, t = h / n - 0.012; b.rbox(0, y, d / 2, w, t, 0.018, 0.004); b.rbox(0, y, -d / 2, w, t, 0.018, 0.004); b.rbox(w / 2, y, 0, 0.018, t, d, 0.004); b.rbox(-w / 2, y, 0, 0.018, t, d, 0.004); } b.box(0, h - 0.01, 0, w, 0.02, d, { vtx: true }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (w / 2 - 0.03), h / 2, z * (d / 2 + 0.012), 0.06, h, 0.014, { vtx: true }); });
  b.solid(0, h / 2, 0, w, h, d);
}
export function deckChair(b, o = {}) { // kür şezlongu
  T(b, 'wood', [0.85, 0.72, 0.56], () => {
    for (const s of [-1, 1]) { b.tube([[s * 0.3, 0.32, 0.85], [s * 0.3, 0.36, -0.2], [s * 0.3, 0.95, -0.78]], 0.02, 7, { bend: 0.05 }); b.rbox(s * 0.3, 0.16, 0.7, 0.035, 0.32, 0.035, 0.008); b.rbox(s * 0.3, 0.17, -0.25, 0.035, 0.36, 0.035, 0.008); b.rbox(s * 0.33, 0.56, 0, 0.05, 0.022, 0.55, 0.006); b.rbox(s * 0.32, 0.45, 0.22, 0.03, 0.22, 0.03, 0.006); }
    for (let i = 0; i < 9; i++) b.rbox(0, 0.33 + 0.004 * (8 - i), 0.8 - i * 0.12, 0.58, 0.014, 0.07, 0.004);
    for (let i = 0; i < 6; i++) b.at(0, 0.42 + i * 0.1, -0.28 - i * 0.097, { rx: -0.77 }, () => b.rbox(0, 0, 0, 0.58, 0.07, 0.014, 0.004));
  });
  if (o.blanket) T(b, 'wool', [0.7, 0.68, 0.7], () => b.surf((u, v) => { const x = (u - 0.5) * 0.66, z = 0.86 - v * 1.05; return [x * 1.05, 0.37 + 0.02 * vnoise(x * 9, z * 9) + (Math.abs(x) > 0.29 ? -0.16 * (Math.abs(x) - 0.29) / 0.04 * 0.6 : 0.01), z]; }, 16, 22));
  b.solid(0, 0.4, 0, 0.7, 0.8, 1.7);
}
export function doorLeaf(b, w, h, o = {}) { // pivot x=0 (menteşe), kanat +x yönünde
  const t = 0.042, c = o.col || [0.8, 0.8, 0.76], M = o.mat || 'doorp';
  T(b, M, c, () => {
    if (o.solid) { b.rbox(w / 2, h / 2, 0, w - 0.01, h - 0.012, t, 0.004); }
    else {
      const gy = 1.18, gh = h - gy - 0.16;
      b.rbox(w / 2, gy / 2, 0, w - 0.01, gy, t, 0.004); b.rbox(w / 2, h - 0.08, 0, w - 0.01, 0.15, t, 0.004);
      for (const x of [0.065, w - 0.065]) b.rbox(x, gy + gh / 2, 0, 0.12, gh + 0.01, t, 0.004); b.rbox(w / 2, gy + gh / 2, 0, 0.03, gh, t * 0.8, 0.003); b.rbox(w / 2, gy + gh * 0.5, 0, w - 0.2, 0.03, t * 0.8, 0.003);
    }
    for (const s of [-1, 1]) for (const [y0, y1] of o.solid ? [[0.14, 0.95], [1.12, h - 0.16]] : [[0.14, 1.05]]) { const H = y1 - y0; for (const [x, y, ww, hh] of [[w / 2, y0, w - 0.26, 0.022], [w / 2, y1, w - 0.26, 0.022], [0.14, y0 + H / 2, 0.022, H], [w - 0.14, y0 + H / 2, 0.022, H]]) b.rbox(x, y, s * (t / 2 + 0.004), ww, hh, 0.012, 0.004); }
  });
  if (!o.solid) T(b, 'frost', [0.85, 0.92, 0.9], () => { const gy = 1.19, gh = h - gy - 0.16; for (const s of [-1, 1]) b.quad(s > 0 ? [0.12, gy, 0.004] : [w - 0.12, gy, -0.004], [s * (w - 0.24), 0, 0], [0, gh, 0], { vtx: true, seg: 0.6 }); });
  T(b, 'metal', [0.78, 0.62, 0.34], () => { for (const s of [-1, 1]) { b.rbox(w - 0.065, 1.02, s * (t / 2 + 0.004), 0.045, 0.22, 0.007, 0.003); b.tube([[w - 0.065, 1.06, s * t / 2], [w - 0.065, 1.06, s * (t / 2 + 0.05)], [w - 0.19, 1.05, s * (t / 2 + 0.05)]], 0.009, 8, { bend: 0.03 }); } for (const y of [0.25, h - 0.25]) b.cyl([0, y - 0.05, t / 2], [0, y + 0.05, t / 2], 0.01, 7); });
}
export { NOW, PAST };
