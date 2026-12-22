// Karaçam Sanatoryumu: kat planı, odalar, kapılar, eşya yerleşimi.
import { Builder, rng, vnoise, fbm, NOW, PAST } from './build.js';
import * as P from './props.js';
const { decal, flatDecal } = P;

export const FY = { b: -3.6, 0: 0, 1: 4, 2: 8 }; // kat kotları
const H = 3.4, Z0 = 3.2, Z1 = 3.5; // koridor duvarının iki yüzü

// ad: ekranda görünen oda adı; rev: yankı tipi; fs: ayak sesi
export const ROOMS = {
  lobi: { ad: 'Giriş Holü', x0: 14, x1: 30, z0: -9, z1: -0.3, f: 0, h: 3.8, floor: 'checker', rev: 'hall', fs: 'stone', win: { n: [16.4, 19, 25, 27.6] } },
  k0: { ad: 'Zemin Kat Koridoru', x0: 0, x1: 46, z0: 0, z1: Z0, f: 0, floor: 'terrazzo', rev: 'hall', fs: 'stone', win: { n: [2.5, 6.5, 10.5, 33.5, 37.5, 41.5] } },
  arsiv: { ad: 'Arşiv', x0: 0, x1: 9.4, z0: Z1, z1: 12, f: 0, floor: 'concrete', low: 'plHigh', rev: 'room', fs: 'stone', win: { s: [2.2, 7] } },
  muayene: { ad: 'Muayene Odası', x0: 9.6, x1: 18.8, z0: Z1, z1: 9.5, f: 0, floor: 'terrazzo', rev: 'room', fs: 'stone', win: { s: [11.8, 16.4] } },
  stair: { ad: 'Merdiven Kulesi', x0: 19, x1: 25, z0: Z1, z1: 10.5, y: -3.6, h: 15, rev: 'hall', fs: 'stone', shaft: true },
  bashekim: { ad: 'Başhekim Odası', x0: 25.2, x1: 33, z0: Z1, z1: 11, f: 0, floor: 'parquet', low: 'panel', rev: 'room', fs: 'wood', win: { s: [27.4, 30.8] } },
  yemek: { ad: 'Yemekhane', x0: 33.2, x1: 46, z0: Z1, z1: 14, f: 0, floor: 'checker', rev: 'hall', fs: 'stone', win: { s: [35.4, 38.6, 41.6, 44.2] } },
  k1: { ad: 'Birinci Kat Koridoru', x0: 0, x1: 46, z0: 0, z1: Z0, f: 1, floor: 'terrazzo', rev: 'hall', fs: 'stone', win: { n: [2.5, 6.5, 10.5, 14.5, 18.5, 22.5, 26.5, 30.5, 34.5, 38.5, 42.5] } },
  kogus: { ad: 'Kadınlar Koğuşu', x0: 0, x1: 18.8, z0: Z1, z1: 12.5, f: 1, floor: 'terrazzo', rev: 'hall', fs: 'stone', win: { s: [2.2, 5.6, 9.4, 13.2, 16.6] } },
  isik: { ad: 'Işık Tedavi Odası', x0: 25.2, x1: 32, z0: Z1, z1: 10.5, f: 1, floor: 'checker', low: 'tile', dado: 1.8, rev: 'tile', fs: 'stone', win: { s: [28.6] } },
  banyo: { ad: 'Banyo', x0: 32.2, x1: 37.4, z0: Z1, z1: 10.5, f: 1, floor: 'tile', low: 'tile', high: 'tile', dado: 2.2, rev: 'tile', fs: 'wet', win: { s: [34.8] } },
  cocuk: { ad: 'Çocuk Koğuşu', x0: 37.6, x1: 46, z0: Z1, z1: 11.5, f: 1, floor: 'parquet', rev: 'room', fs: 'wood', win: { s: [39.8, 43.6] } },
  k2: { ad: 'İkinci Kat Koridoru', x0: 0, x1: 46, z0: 0, z1: Z0, f: 2, floor: 'terrazzo', rev: 'hall', fs: 'stone', win: { n: [2.5, 6.5, 10.5, 14.5, 18.5, 22.5] } },
  ameliyat: { ad: 'Ameliyathane', x0: 0, x1: 8.6, z0: Z1, z1: 11.5, f: 2, floor: 'tile', low: 'tile', dado: 2.4, rev: 'tile', fs: 'stone', win: { s: [4.3] } },
  rontgen: { ad: 'Röntgen Odası', x0: 8.8, x1: 14, z0: Z1, z1: 10.5, f: 2, floor: 'terrazzo', rev: 'room', fs: 'stone', win: {} },
  karanlik: { ad: 'Karanlık Oda', x0: 14.2, x1: 18.8, z0: Z1, z1: 8, f: 2, floor: 'concrete', low: 'plHigh', rev: 'room', fs: 'stone', win: {} },
  hemsire: { ad: 'Hemşire Odası', x0: 25.2, x1: 30.5, z0: Z1, z1: 9.5, f: 2, floor: 'parquet', rev: 'room', fs: 'wood', win: { s: [27.8] } },
  leyla: { ad: 'Müşahede Odası', x0: 30.7, x1: 37, z0: Z1, z1: 10, f: 2, floor: 'parquet', rev: 'room', fs: 'wood', win: { s: [33.8] } },
  veranda: { ad: 'Kür Verandası', x0: 26, x1: 46, z0: -5, z1: -0.3, f: 2, h: 3.2, floor: 'deck', open: true, rev: 'out', fs: 'wood' },
  kb: { ad: 'Bodrum Koridoru', x0: 2, x1: 46, z0: 0, z1: Z0, f: 'b', h: 2.9, floor: 'concrete', low: 'brick', high: 'brick', ceil: 'concrete', rev: 'tunnel', fs: 'wet', win: {} },
  morg: { ad: 'Morg', x0: 2, x1: 11, z0: Z1, z1: 11, f: 'b', h: 2.9, floor: 'tile', low: 'tile', dado: 2.0, ceil: 'concrete', high: 'concrete', rev: 'tile', fs: 'stone', win: {} },
  kazan: { ad: 'Kazan Dairesi', x0: 11.2, x1: 18.8, z0: Z1, z1: 13, f: 'b', h: 2.9, floor: 'concrete', low: 'brick', high: 'brick', ceil: 'concrete', rev: 'tunnel', fs: 'stone', win: {} },
  depo: { ad: 'Depo', x0: 25.2, x1: 31, z0: Z1, z1: 11, f: 'b', h: 2.9, floor: 'concrete', low: 'brick', high: 'brick', ceil: 'concrete', rev: 'room', fs: 'stone', win: {} },
  nefeslik: { ad: 'Nefeslik', x0: 31.2, x1: 46, z0: Z1, z1: 18, y: -6.6, h: 5.9, floor: 'terrazzo', low: 'tile', dado: 3.0, high: 'brick', ceil: 'concrete', rev: 'cathedral', fs: 'stone', win: {} },
};
for (const k in ROOMS) { const r = ROOMS[k]; r.id = k; if (r.y === undefined) r.y = FY[r.f]; r.h ??= H; }

// n: duvarın kuzey yüzü z'si, s: güney yüzü z'si (kuzey odası a, güney odası b)
export const DOORS = [
  { id: 'g1', kind: 'arch', a: 'lobi', b: 'k0', x: 17.4, w: 3.2, h: 2.9, n: -0.3, s: 0 },
  { id: 'g2', kind: 'arch', a: 'lobi', b: 'k0', x: 22, w: 3.6, h: 2.9, n: -0.3, s: 0 },
  { id: 'g3', kind: 'arch', a: 'lobi', b: 'k0', x: 26.6, w: 3.2, h: 2.9, n: -0.3, s: 0 },
  { id: 'd_arsiv', kind: 'door', a: 'k0', b: 'arsiv', x: 4.7, w: 1.05, sign: 's_arsiv', lock: 'key_arsiv', solid: true },
  { id: 'd_muayene', kind: 'door', a: 'k0', b: 'muayene', x: 14.2, w: 1.05, sign: 's_muayene' },
  { id: 's0', kind: 'arch', a: 'k0', b: 'stair', x: 22, w: 4.4, h: 2.7 },
  { id: 'd_bashekim', kind: 'door', a: 'k0', b: 'bashekim', x: 29, w: 1.05, sign: 's_bashekim', solid: true },
  { id: 'd_yemek', kind: 'double', a: 'k0', b: 'yemek', x: 39.6, w: 1.7, sign: 's_yemekhane', lock: 'later' },
  { id: 'd_kogus', kind: 'double', a: 'k1', b: 'kogus', x: 9.4, w: 1.7, sign: 's_kogus', lock: 'key_kogus' },
  { id: 's1', kind: 'arch', a: 'k1', b: 'stair', x: 22, w: 4.4, h: 2.7 },
  { id: 'd_isik', kind: 'door', a: 'k1', b: 'isik', x: 28.6, w: 1.05, sign: 's_isik' },
  { id: 'd_banyo', kind: 'door', a: 'k1', b: 'banyo', x: 34.8, w: 1.05, sign: 's_banyo' },
  { id: 'd_cocuk', kind: 'door', a: 'k1', b: 'cocuk', x: 41.8, w: 1.05, sign: 's_cocuk' },
  { id: 'd_ameliyat', kind: 'double', a: 'k2', b: 'ameliyat', x: 4.3, w: 1.7, sign: 's_ameliyat' },
  { id: 'd_rontgen', kind: 'door', a: 'k2', b: 'rontgen', x: 11.4, w: 1.05, sign: 's_rontgen', solid: true },
  { id: 'd_karanlik', kind: 'door', a: 'k2', b: 'karanlik', x: 16.5, w: 1.05, sign: 's_karanlik', solid: true },
  { id: 's2', kind: 'arch', a: 'k2', b: 'stair', x: 22, w: 4.4, h: 2.7 },
  { id: 'd_hemsire', kind: 'door', a: 'k2', b: 'hemsire', x: 27.8, w: 1.05, sign: 's_hemsire' },
  { id: 'd_leyla', kind: 'door', a: 'k2', b: 'leyla', x: 33.8, w: 1.05, sign: 's_musahede', solid: true, lock: 'key_leyla' },
  { id: 'd_veranda', kind: 'double', a: 'veranda', b: 'k2', x: 36.5, w: 1.9, n: -0.3, s: 0, sign: 's_veranda', signIn: true, lock: 'final' },
  { id: 'd_morg', kind: 'door', a: 'kb', b: 'morg', x: 6.5, w: 1.1, sign: 's_morg', solid: true, metal: true },
  { id: 'd_kazan', kind: 'door', a: 'kb', b: 'kazan', x: 15, w: 1.1, sign: 's_kazan', solid: true, metal: true },
  { id: 'sb', kind: 'arch', a: 'kb', b: 'stair', x: 22, w: 4.4, h: 2.5 },
  { id: 'd_depo', kind: 'door', a: 'kb', b: 'depo', x: 28, w: 1.1, sign: 's_depo', solid: true, metal: true },
  { id: 'd_nefeslik', kind: 'double', a: 'kb', b: 'nefeslik', x: 33, w: 1.7, sign: 's_nefeslik', solid: true, metal: true, lock: 'valves' },
];
for (const d of DOORS) { d.n ??= Z0; d.s ??= Z1; d.h ??= 2.15; d.y = ROOMS[d.a].y; }

export function buildLevel() {
  const b = new Builder(), R = b.R; b.lmScale = 1.17;
  const floors = [], ramps = [], windows = [];
  const level = { b, floors, ramps, windows, rooms: ROOMS, doors: DOORS };
  const into = (room, fn) => { const r = ROOMS[room]; b.set({ room }, () => b.at(0, r.floorY ?? r.y, 0, () => fn(r))); };

  // --- duvarlar ---
  // side n: z=z0 düzlemi (+z'ye bakar), s: z=z1, w: x=x0, e: x=x1
  const wall = (r, side) => {
    const horiz = side === 'n' || side === 's', a = horiz ? r.x0 : r.z0, e = horiz ? r.x1 : r.z1, fix = { n: r.z0, s: r.z1, w: r.x0, e: r.x1 }[side];
    const holes = [];
    for (const d of DOORS) if (horiz && ((side === 's' && d.a === r.id) || (side === 'n' && d.b === r.id))) holes.push([d.x - d.w / 2, d.x + d.w / 2, d.y - r.y, d.y - r.y + d.h]);
    for (const c of (r.win?.[side] || [])) { const w = r.id === 'lobi' ? 1.3 : 1.5; holes.push([c - w / 2, c + w / 2, 0.95, 2.95, 'win']); }
    if (r.shaft && side === 's') for (const y of [-0.9 + 3.6, 2.9 + 3.6, 6.9 + 3.6]) holes.push([21.1, 22.9, y, y + 2.3, 'win']);
    const dado = r.dado ?? 1.5, low = r.low || 'plLow', high = r.high || 'plHigh';
    const xs = [a, e, ...holes.flatMap((h) => [h[0], h[1]])].sort((p, q) => p - q), ys = [0, r.h, ...(low !== high && !r.shaft ? [dado] : []), ...(r.shaft ? [3.6, 5.1, 7.6, 9.1, 11.6, 13.1, 1.5] : []), ...holes.flatMap((h) => [h[2], h[3]])].filter((y) => y <= r.h).sort((p, q) => p - q);
    const uq = (v) => v.filter((x, i) => !i || x - v[i - 1] > 1e-6);
    const X = uq(xs), Y = uq(ys);
    const quad = (s0, s1, y0, y1) => { // içeri bakan yüz
      const w = s1 - s0, h = y1 - y0;
      if (side === 'n') b.quad([s0, y0, fix], [w, 0, 0], [0, h, 0], { den: 15, min: 0.02 });
      if (side === 's') b.quad([s1, y0, fix], [-w, 0, 0], [0, h, 0], { den: 15, min: 0.02 });
      if (side === 'w') b.quad([fix, y0, s1], [0, 0, -w], [0, h, 0], { den: 15, min: 0.02 });
      if (side === 'e') b.quad([fix, y0, s0], [0, 0, w], [0, h, 0], { den: 15, min: 0.02 });
    };
    const isHole = (x, y) => holes.some((h) => x > h[0] && x < h[1] && y > h[2] && y < h[3]);
    const lowAt = (y) => r.shaft ? ((y + 100 * 4 - 3.6 + 0.0001) % 4 < 1.5 && y > 3.5) || y < 1.5 : y < dado;
    for (let i = 0; i < X.length - 1; i++) { // sütun sütun; aynı malzemeli hücreler dikeyde birleşir
      const mx = (X[i] + X[i + 1]) / 2;
      let j = 0;
      while (j < Y.length - 1) {
        const my = (Y[j] + Y[j + 1]) / 2;
        if (isHole(mx, my)) { j++; continue; }
        b.set({ mat: lowAt(my) ? low : high }, () => quad(X[i], X[i + 1], Y[j], Y[j + 1]));
        j++;
      }
    }
    // boya çizgisi ve süpürgelik
    if (!r.shaft && !r.open) for (let i = 0; i < X.length - 1; i++) {
      const mx = (X[i] + X[i + 1]) / 2, L = X[i + 1] - X[i];
      const strip = (y, h, t, mat, col) => { if (isHole(mx, y)) return; b.set({ mat, col }, () => { const p = horiz ? [mx, y, fix + (side === 'n' ? t / 2 : -t / 2)] : [fix + (side === 'w' ? t / 2 : -t / 2), y, mx]; b.box(...p, horiz ? L : t, h, horiz ? t : L, { vtx: true, skip: '-y', seg: 0.8 }); }); };
      if (low === 'plLow') strip(dado, 0.022, 0.004, 'plLow', [0.35, 0.3, 0.3]);
      if (low === 'tile') strip(dado, 0.03, 0.012, 'enamel', [0.2, 0.32, 0.3]);
      if (low === 'panel') strip(dado, 0.05, 0.03, 'wood', [0.5, 0.36, 0.3]);
      if (r.floor !== 'tile') strip(0.06, 0.12, 0.018, r.floor === 'parquet' ? 'wood' : 'terrazzo', r.floor === 'parquet' ? [0.5, 0.36, 0.3] : [0.45, 0.42, 0.42]);
    }
    // çarpışma: duvar, açıklıklar hariç (pencereler dolu sayılır)
    const dh = holes.filter((h) => h[4] !== 'win').sort((p, q) => p[0] - q[0]);
    const T = 0.3, seg = (s0, s1, y0 = 0, y1 = r.h) => { if (s1 - s0 < 0.01) return; const m = (s0 + s1) / 2, o = side === 'n' || side === 'w' ? -T / 2 : T / 2; b.solid(horiz ? m : fix + o, (y0 + y1) / 2, horiz ? fix + o : m, horiz ? s1 - s0 : T, y1 - y0, horiz ? T : s1 - s0, { ph: 0, id: 'wall' }); };
    if (r.shaft && side === 'n') { seg(a, 19.8); seg(24.2, e); for (const [y0, y1] of [[2.5, 3.6], [6.3, 7.6], [10.3, 11.6], [14.3, 15]]) seg(19.8, 24.2, y0, y1); }
    else { let p = a; for (const h of dh) { seg(p, h[0]); seg(h[0], h[1], h[3], r.h); if (h[2] > 0.1) seg(h[0], h[1], 0, h[2]); p = h[1]; } seg(p, e); }
  };
  const winUnit = (r, c, side, w = 1.5, y0 = 0.95, h = 2, idx = 0) => { // pencere: yerel, +z içeri bakar
    const z = side === 'n' ? r.z0 : r.z1, ry = side === 'n' ? 0 : Math.PI, D = 0.32;
    b.at(c, y0, z, ry, () => {
      const rev = r.low === 'tile' && r.high === 'tile' ? 'tile' : 'plHigh';
      b.set({ mat: rev }, () => { b.quad([-w / 2, 0, 0], [0, 0, -D], [0, h, 0], { den: 14, min: 0.02 }); b.quad([w / 2, 0, -D], [0, 0, D], [0, h, 0], { den: 14, min: 0.02 }); b.quad([-w / 2, h, -D], [0, 0, D], [w, 0, 0], { den: 14, min: 0.02 }); });
      b.set({ mat: 'terrazzo', col: [1.1, 1.08, 1.05] }, () => b.rbox(0, -0.012, -0.13, w + 0.12, 0.035, 0.38, 0.01));
      b.set({ mat: 'doorp', col: [0.95, 0.94, 0.9] }, () => {
        const zz = -0.22; for (const s of [-1, 1]) b.rbox(s * (w / 2 - 0.035), h / 2, zz, 0.07, h, 0.06, 0.008); b.rbox(0, h - 0.035, zz, w, 0.07, 0.06, 0.008); b.rbox(0, 0.045, zz, w, 0.07, 0.06, 0.008);
        b.rbox(0, h / 2, zz, 0.06, h - 0.1, 0.05, 0.008); b.rbox(0, h * 0.68, zz, w - 0.1, 0.055, 0.05, 0.008);
        for (const s of [-1, 1]) { b.rbox(s * w / 4, h * 0.34, zz, w / 2 - 0.1, 0.028, 0.032, 0.005); b.rbox(s * w / 4, h * 0.84, zz, 0.024, h * 0.3, 0.032, 0.005); }
      });
      b.set({ mat: 'window', col: [vnoise(c * 3.1, r.y), 1, 1] }, () => b.quad([-w / 2 + 0.05, 0.05, -0.23], [w - 0.1, 0, 0], [0, h - 0.1, 0], { vtx: true, seg: 9, uv: [0, 0, 1, 1] }));
      windows.push(winRect(b, w - 0.14, h - 0.14, 0.07, -0.25, r.id));
    });
  };
  const winRect = (bb, w, h, y, z, room) => { const m = bb.m, p = (x, yy, zz) => { const e = m.elements; return [e[0] * x + e[4] * yy + e[8] * zz + e[12], e[1] * x + e[5] * yy + e[9] * zz + e[13], e[2] * x + e[6] * yy + e[10] * zz + e[14]]; }; return { o: p(-w / 2, y, z), u: p(w / 2, y, z), v: p(-w / 2, y + h, z), room }; };

  for (const id in ROOMS) {
    const r = ROOMS[id];
    into(id, () => {
      const W = r.x1 - r.x0, D = r.z1 - r.z0;
      if (!r.shaft) {
        b.set({ mat: r.floor }, () => b.quad([r.x0, 0, r.z1], [W, 0, 0], [0, 0, -D], { den: 20 }));
        b.set({ mat: r.ceil || 'ceil' }, () => b.quad([r.x0, r.h, r.z0], [W, 0, 0], [0, 0, D], { den: 9 }));
        floors.push({ x0: r.x0 - 0.02, x1: r.x1 + 0.02, z0: r.z0 - 0.17, z1: r.z1 + 0.17, y: r.y, room: id });
      }
      for (const s of r.open ? ['s'] : ['n', 's', 'w', 'e']) wall(r, s);
      for (const s of ['n', 's']) (r.win?.[s] || []).forEach((c) => winUnit(r, c, s, id === 'lobi' ? 1.3 : 1.5));
      // tavan pervazı
      if (!r.shaft && !r.open && r.ceil !== 'concrete') b.set({ mat: 'ceil', col: [0.95, 0.93, 0.9] }, () => { const q = 0.07, y = r.h - q; b.box((r.x0 + r.x1) / 2, y + q / 2, r.z0 + q / 2, W, q, q, { vtx: true, skip: '+y-z', seg: 1 }); b.box((r.x0 + r.x1) / 2, y + q / 2, r.z1 - q / 2, W, q, q, { vtx: true, skip: '+y+z', seg: 1 }); b.box(r.x0 + q / 2, y + q / 2, (r.z0 + r.z1) / 2, q, q, D, { vtx: true, skip: '+y-x', seg: 1 }); b.box(r.x1 - q / 2, y + q / 2, (r.z0 + r.z1) / 2, q, q, D, { vtx: true, skip: '+y+x', seg: 1 }); });
    });
  }

  // --- kapılar ---
  for (const d of DOORS) into(d.a, (ra) => {
    const y0 = d.y - (ra.floorY ?? ra.y), T = d.s - d.n, x0 = d.x - d.w / 2, x1 = d.x + d.w / 2;
    b.at(0, y0, 0, () => {
      const rev = d.kind === 'arch' ? 'plHigh' : d.metal ? 'iron' : 'wood', col = d.kind === 'arch' ? [1, 1, 1] : d.metal ? [0.4, 0.42, 0.4] : [0.55, 0.42, 0.36];
      b.set({ mat: rev, col }, () => { b.quad([x0, 0, d.s], [0, 0, -T], [0, d.h, 0], { min: 0.02 }); b.quad([x1, 0, d.n], [0, 0, T], [0, d.h, 0], { min: 0.02 }); b.quad([x0, d.h, d.n], [d.w, 0, 0], [0, 0, T], { min: 0.02 }); });
      b.set({ mat: 'terrazzo', col: [0.7, 0.68, 0.66] }, () => b.quad([x0, 0.004, d.s], [d.w, 0, 0], [0, 0, -T], { min: 0.02 }));
      floors.push({ x0, x1, z0: d.n - 0.1, z1: d.s + 0.1, y: d.y, room: d.a });
      if (d.kind !== 'arch') b.set({ mat: d.metal ? 'iron' : 'wood', col: d.metal ? [0.4, 0.42, 0.4] : [0.55, 0.42, 0.36] }, () => { for (const [z, s] of [[d.n - 0.012, -1], [d.s + 0.012, 1]]) { for (const x of [x0 - 0.045, x1 + 0.045]) b.rbox(x, d.h / 2, z, 0.1, d.h, 0.03, 0.006); b.rbox(d.x, d.h + 0.05, z, d.w + 0.19, 0.1, 0.03, 0.006); void s; } });
      else b.set({ mat: 'plHigh', col: [0.9, 0.88, 0.84] }, () => { for (const z of [d.n - 0.015, d.s + 0.015]) { for (const x of [x0 - 0.07, x1 + 0.07]) b.rbox(x, d.h / 2, z, 0.15, d.h, 0.035, 0.01); b.rbox(d.x, d.h + 0.08, z, d.w + 0.29, 0.16, 0.035, 0.01); } });
      if (d.kind === 'arch') return;
      const o = { solid: d.solid, mat: d.metal ? 'iron' : d.solid ? 'wood' : undefined, col: d.metal ? [0.5, 0.55, 0.52] : d.solid ? [0.62, 0.48, 0.4] : undefined }, zc = d.a === 'veranda' ? d.n + 0.06 : d.s - 0.06;
      if (d.kind === 'door') b.dyn(d.id, x0 + 0.005, 0.005, zc, 0, () => P.doorLeaf(b, d.w - 0.01, d.h - 0.01, o), { door: d });
      else { b.dyn(d.id, x0 + 0.005, 0.005, zc, 0, () => P.doorLeaf(b, d.w / 2 - 0.008, d.h - 0.01, o), { door: d }); b.dyn(d.id + '_2', x1 - 0.005, 0.005, zc, 0, () => b.at(0, 0, 0, Math.PI, () => P.doorLeaf(b, d.w / 2 - 0.008, d.h - 0.01, o)), { door: d, second: true }); }
      b.solid(d.x, d.h / 2, zc, d.w, d.h, 0.08, { id: d.id, ph: 0 });
      b.item(d.id, d.x, 1.1, (d.n + d.s) / 2, { type: 'door', r: 0.6 });
      if (d.sign) { const z = d.signIn ? d.s + 0.022 : d.n - 0.022; b.at(d.x + d.w / 2 + 0.42, 1.72, z, d.signIn ? 0 : Math.PI, () => { b.set({ mat: 'enamel', col: [0.9, 0.9, 0.86] }, () => b.rbox(0, 0, -0.008, 0.5, 0.135, 0.012, 0.004)); decal(b, d.sign, 0, 0, 0.0, 0.48, 0.12); }); }
    });
  });

  // --- merdiven kulesi ---
  b.set({ room: 'stair' }, () => {
    const slab = (x0, x1, z0, z1, y, th = 0.2) => {
      b.set({ mat: 'terrazzo' }, () => { b.quad([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { den: 18 }); b.quad([x0, y - th, z1], [x1 - x0, 0, 0], [0, th, 0], { min: 0.05 }); b.quad([x1, y - th, z0], [x0 - x1, 0, 0], [0, th, 0], { min: 0.05 }); });
      b.set({ mat: 'ceil' }, () => b.quad([x0, y - th, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], { den: 9 }));
      floors.push({ x0, x1, z0: z0 - 0.02, z1: z1 + 0.02, y, room: 'stair' });
      b.solid((x0 + x1) / 2, y - th / 2 - 0.02, (z0 + z1) / 2, x1 - x0, th - 0.05, z1 - z0, { ph: 0, id: 'slab' });
    };
    const flight = (x0, x1, zs, ze, y0, y1) => {
      const n = 12, dz = (ze - zs) / n, dy = (y1 - y0) / n, dir = Math.sign(dz);
      b.set({ mat: 'terrazzo', col: [0.95, 0.93, 0.9] }, () => {
        for (let i = 0; i < n; i++) {
          const z = zs + dz * i, y = y0 + dy * i;
          if (dir > 0) b.quad([x1, y, z], [x0 - x1, 0, 0], [0, dy, 0], { den: 14, min: 0.02 }); else b.quad([x0, y, z], [x1 - x0, 0, 0], [0, dy, 0], { den: 14, min: 0.02 });
          const zc = z + dz / 2; b.quad([x0, y + dy, zc + Math.abs(dz) / 2 + (dir < 0 ? 0.02 : 0)], [x1 - x0, 0, 0], [0, 0, -Math.abs(dz) - 0.02], { den: 14, min: 0.02 });
          for (const [x, s] of [[x0, -1], [x1, 1]]) { const w = (ze - z) * dir; if (w > 0.05) b.quad(s < 0 ? [x, y - 0.12, Math.min(z, z + dz)] : [x, y - 0.12, Math.max(z, z + dz)], [0, 0, s < 0 ? Math.abs(dz) : -Math.abs(dz)], [0, dy + 0.12, 0], { vtx: true }); }
        }
      });
      const L = Math.hypot(ze - zs, y1 - y0), a = Math.atan2(y1 - y0, Math.abs(ze - zs));
      b.set({ mat: 'ceil' }, () => b.at((x0 + x1) / 2, (y0 + y1) / 2 - 0.16, (zs + ze) / 2, { rx: -a * dir }, () => b.quad([-(x1 - x0) / 2, 0, -L / 2], [x1 - x0, 0, 0], [0, 0, L], { den: 9 })));
      ramps.push({ x0, x1, z0: Math.min(zs, ze), z1: Math.max(zs, ze), zs, ze, y0, y1, room: 'stair' });
      const xr = x0 < 21 ? x1 : x0; // korkuluk boşluğa bakan yanda
      b.set({ mat: 'iron', col: [0.35, 0.36, 0.36] }, () => { for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), z = zs + (ze - zs) * t, y = y0 + (y1 - y0) * t; b.cyl([xr, y, z], [xr, y + 0.92, z], 0.008, 5, { open: true }); } });
      b.set({ mat: 'wood', col: [0.6, 0.42, 0.34] }, () => b.at(xr, (y0 + y1) / 2 + 0.95, (zs + ze) / 2, { rx: -a * dir }, () => b.rbox(0, 0, 0, 0.06, 0.05, L + 0.1, 0.018)));
      b.solid(xr, (y0 + y1) / 2 + 0.45, (zs + ze) / 2, 0.06, 1.0 + Math.abs(y1 - y0), Math.abs(ze - zs), { ph: 0, id: 'rail', see: true });
      b.set({ mat: 'plHigh' }, () => 0);
    };
    const rail = (x0, z0, x1, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.14); b.set({ mat: 'iron', col: [0.35, 0.36, 0.36] }, () => { for (let i = 0; i <= n; i++) { const t = i / n; b.cyl([x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, y + 0.92, z0 + (z1 - z0) * t], 0.008, 5, { open: true }); } }); b.set({ mat: 'wood', col: [0.6, 0.42, 0.34] }, () => b.at((x0 + x1) / 2, y + 0.95, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), () => b.rbox(0, 0, 0, 0.06, 0.05, L + 0.06, 0.018))); b.solid((x0 + x1) / 2, y + 0.5, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.06, 1, Math.abs(z1 - z0) + 0.06, { ph: 0, id: 'rail', see: true }); };
    const S = [-3.6, 0, 4, 8], A = [19, 21.4], C = [22.6, 25], za = 5.1, zb = 9;
    b.set({ mat: 'concrete' }, () => b.quad([19, -3.6, 10.5], [6, 0, 0], [0, 0, -7], { den: 14 })); floors.push({ x0: 19, x1: 25, z0: Z1 - 0.02, z1: 10.5, y: -3.6, room: 'stair' });
    b.set({ mat: 'ceil' }, () => b.quad([19, 11.4, Z1], [6, 0, 0], [0, 0, 7], { den: 9 }));
    for (let i = 0; i < 3; i++) {
      const y = S[i], m = (S[i] + S[i + 1]) / 2;
      flight(...A, za, zb, y, m); slab(19, 25, zb, 10.5, m); flight(...C, zb, za, m, S[i + 1]); slab(19, 25, Z1, za, S[i + 1]);
      rail(21.4, zb, 22.6, zb, m); rail(21.4, za, 22.6, za, S[i + 1]);
    }
    rail(19, za, 21.4, za, 8);
    // ızgara kapılar
    const gate = (id, xa, xb, y) => b.dyn(id, xa + 0.02, y, za - 0.03, 0, () => { const w = xb - xa - 0.04; b.set({ mat: 'iron', col: [0.3, 0.31, 0.31] }, () => { for (const yy of [0.08, 1.1, 2.3]) b.box(w / 2, yy, 0, w, 0.04, 0.02, { vtx: true }); for (let i = 0; i <= 15; i++) b.cyl([w * i / 15, 0.03, 0], [w * i / 15, 2.42, 0], i % 15 ? 0.008 : 0.018, 6); for (let i = 0; i < 15; i++) { const x = w * (i + 0.5) / 15; b.surf((u, v) => { const a = u * 6.283, c = v * 6.283, q = 0.06 + Math.cos(c) * 0.005; return [x + Math.sin(a) * q, 1.7 + Math.cos(a) * q, Math.sin(c) * 0.005]; }, 12, 4, { wrapU: true, flip: true }); } b.rbox(w - 0.12, 1.2, 0, 0.14, 0.2, 0.05, 0.01); }); b.set({ mat: 'metal', col: [0.7, 0.6, 0.35] }, () => b.rbox(w - 0.12, 1.2, -0.035, 0.07, 0.09, 0.03, 0.01)); b.solid(w / 2, 1.2, 0, w, 2.4, 0.06, { ph: 0, id, see: true }); b.item(id, w / 2 + 0.4, 1.2, 0, { type: 'gate', r: 0.8 }); });
    gate('gate1', ...A, 0); gate('gateb', ...C, 0); gate('gate2', ...A, 4);
    [['s_kat0', 0], ['s_kat1', 4], ['s_kat2', 8], ['s_katb', -3.6]].forEach(([n, y]) => b.at(19.004, y + 1.9, 4.3, Math.PI / 2, () => decal(b, n, 0, 0, 0.002, 0.9, 0.225)));
    windows.push; for (const y of [-0.9, 2.9, 6.9]) winUnit({ ...ROOMS.stair, id: 'stair' }, 22, 's', 1.8, y, 2.3);
    b.at(22, 11.4, 6.8, () => P.globe(b, 1.6, { power: 40, ppower: 60 })); b.at(22, 3.8, 4.3, () => P.globe(b, 0.5, { power: 22 })); b.at(22, 7.8, 4.3, () => P.globe(b, 0.5, { power: 22 })); b.at(22, -0.2, 4.3, () => P.globe(b, 0.45, { power: 22 }));
    b.at(20.2, -3.6, 4.4, () => P.debris(b, 40, 2, 1.4)); b.at(22, 0, 4.3, () => { P.debris(b, 50, 5, 1.2); b.now(() => P.papers(b, 5, 4, 1)); }); b.at(22, 6, 9.8, () => P.debris(b, 40, 5, 1)); b.at(22, 2, 9.8, () => P.debris(b, 40, 5, 1)); b.at(22, 4, 4.3, () => P.debris(b, 40, 5, 1.2)); b.at(22, 8, 4.3, () => P.debris(b, 40, 5, 1.2));
    b.at(24.6, -3.6, 7, 0.3, () => { P.crate(b, 0.6, 0.5, 0.5); b.at(0.02, 0.5, 0, 0.4, () => P.crate(b, 0.45, 0.4, 0.4)); });
  });

  // ---------------- oda içleri ----------------
  const corridorDress = (id, o) => into(id, (r) => {
    (r.win.n || []).forEach((x, i) => { b.at(x, 0, 0.14, () => P.radiator(b, 14)); if (o.curt?.includes(i)) b.at(x, 3.02, 0.05, () => P.curtain(b, 1.7, 2.1)); });
    (o.lamps || []).forEach((x) => b.at(x, r.h, 1.6, () => P.pendant(b, 0.75, { tilt: R.r(-0.08, 0.08), power: 24 })));
    for (let x = r.x0 + 2; x < r.x1 - 1; x += 4) b.at(x, 0, 1.6, () => { P.debris(b, 26, 4, 3.1, { g: 1 }); if (R.chance(0.6)) b.now(() => P.papers(b, R.i(1, 4), 3, 2.4)); });
    for (let i = 0; i < 9; i++) b.now(() => b.set({ col: [0.7, 0.6, 0.5] }, () => { const s = R.chance(0.5), x = R.r(r.x0 + 1, r.x1 - 1); if (DOORS.some((d) => (d.a === id || d.b === id) && Math.abs(d.x - x) < d.w / 2 + 0.9) || (!s && r.win.n?.some((w) => Math.abs(w - x) < 1.4))) return; b.at(x, r.h - 0.95, s ? Z0 : 0, s ? Math.PI : 0, () => decal(b, R.pick(['st_leak1', 'st_leak2']), 0, 0, 0.004, 1.1, 1.8, { mat: 'stain' })); }));
  });
  corridorDress('k0', { lamps: [4, 12, 32, 40], curt: [1, 4] });
  corridorDress('k1', { lamps: [4, 12, 20, 28, 37, 43], curt: [0, 3, 6, 9] });
  corridorDress('k2', { lamps: [4, 12, 20, 29, 37, 43], curt: [2, 5] });

  into('k0', () => {
    b.at(9, 0, 2.88, Math.PI, () => P.bench(b, 1.8)); b.at(34.6, 0, 2.88, Math.PI, () => P.bench(b, 1.8)); b.at(44.6, 0, 2.6, 0.5, () => P.gurney(b));
    b.dyn('wheel0', 11.6, 0, 1.2, 1.9, () => P.wheelchair(b)); b.at(8.9, 2.0, 3.196, Math.PI, () => decal(b, 'p_tukurme', 0, 0, 0.003, 0.6, 0.81)); b.at(31.8, 1.95, 3.196, Math.PI, () => decal(b, 'p_ciger', 0, 0, 0.003, 0.6, 0.81));
    b.at(0.004, 1.7, 1.6, Math.PI / 2, () => decal(b, 'p_istirahat', 0, 0, 0.002, 0.62, 0.84)); b.at(18.9, 2.55, 3.17, Math.PI, () => P.clock(b, 0.2)); b.anchor('clock0', 18.9, 2.55, 3.1);
    b.past(() => { b.set({ mat: 'wool', col: [0.75, 0.12, 0.1] }, () => b.quad([1, 0.006, 2.2], [44, 0, 0], [0, 0, -1.2], { den: 6 })); });
    b.anchor('k0w', 1.5, 0, 1.6); b.anchor('k0e', 44, 0, 1.6);
  });
  into('lobi', (r) => {
    for (const x of [18.4, 25.6]) { b.set({ mat: 'plHigh' }, () => { b.rbox(x, 1.9, -4.6, 0.5, 3.8, 0.5, 0.03); }); b.set({ mat: 'plLow' }, () => { b.rbox(x, 0.7, -4.6, 0.56, 1.4, 0.56, 0.02); b.rbox(x, 3.68, -4.6, 0.7, 0.24, 0.7, 0.03); }); b.solid(x, 1.9, -4.6, 0.58, 3.8, 0.58, { ph: 0 }); }
    // danışma bankosu
    b.at(16.6, 0, -4.8, Math.PI / 2, () => {
      b.set({ mat: 'wood', col: [0.6, 0.44, 0.36] }, () => { b.rbox(0, 0.53, 0.25, 3.6, 1.06, 0.06, 0.008); b.rbox(0, 1.09, 0.1, 3.8, 0.05, 0.55, 0.015); b.rbox(0, 0.76, -0.16, 3.5, 0.03, 0.5, 0.006); for (const s of [-1, 1]) b.rbox(s * 1.78, 0.53, 0, 0.05, 1.06, 0.5, 0.006); for (let i = 0; i < 6; i++) b.rbox(-1.5 + i * 0.6, 0.55, 0.285, 0.5, 0.8, 0.02, 0.01); b.rbox(0, 0.06, 0.29, 3.6, 0.12, 0.03, 0.006); });
      b.solid(0, 0.55, 0.05, 3.8, 1.1, 0.6);
      b.at(-0.55, 1.115, 0.12, 0.25, () => { b.set({ mat: 'leather', col: [0.45, 0.3, 0.25] }, () => b.rbox(0, 0.012, 0, 0.62, 0.02, 0.42, 0.004)); b.set({ mat: 'files', col: [0.9, 0.86, 0.72] }, () => b.rbox(0, 0.03, 0, 0.6, 0.025, 0.4, 0.004)); flatDecal(b, 'ledger', 0, 0.0445, 0, 0.58, 0.39); }); b.item('d_kayit', -0.55, 1.16, 0.12, { type: 'doc', r: 0.4 });
      b.at(0.75, 1.115, 0.1, 0.4, () => P.phone(b)); b.at(0.2, 1.115, 0.12, () => { b.set({ mat: 'metal', col: [0.85, 0.68, 0.35] }, () => b.lathe([[0.05, 0], [0.052, 0.012], [0.045, 0.014], [0.04, 0.035], [0.012, 0.05], [0.01, 0.06], [0, 0.062]], 18)); }); b.item('zil', 0.2, 1.16, 0.12, { type: 'use', r: 0.2 });
      b.at(1.35, 1.115, 0.1, 0, () => P.books(b, 3)); b.at(-1.3, 1.115, 0.1, 0, () => P.candle(b));
      b.at(-0.4, 0, -0.75, 2.8, () => P.chair(b));
    });
    b.at(14, 0, -4.8, Math.PI / 2, () => { // anahtar panosu ve göz göz dolap
      b.set({ mat: 'wood', col: [0.55, 0.42, 0.34] }, () => { b.rbox(-0.9, 1.6, 0.015, 1.1, 0.8, 0.03, 0.006); b.rbox(0.95, 1.15, 0.13, 1.6, 2.1, 0.26, 0.01); });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = -1.32 + i * 0.14, y = 1.86 - j * 0.24; b.set({ mat: 'metal', col: [0.75, 0.62, 0.35] }, () => b.tube([[x, y, 0.03], [x, y, 0.055], [x, y + 0.02, 0.06]], 0.003, 5, { bend: 0.006, bs: 2 })); if (R.chance(0.3)) b.set({ mat: 'metal', col: [0.6, 0.55, 0.45] }, () => { b.at(x, y - 0.035, 0.055, { rx: Math.PI / 2 }, () => b.surf((u, v) => { const a = u * 6.283, c = v * 6.283, q = 0.012 + Math.cos(c) * 0.002; return [Math.sin(a) * q, Math.sin(c) * 0.002, Math.cos(a) * q]; }, 10, 4, { wrapU: true })); b.box(x, y - 0.075, 0.055, 0.004, 0.055, 0.002, { vtx: true }); }); }
      b.item('pano', -0.9, 1.6, 0.05, { type: 'use', r: 0.6 });
      for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = 0.22 + i * 0.25 + 0.1, y = 0.3 + j * 0.32; b.set({ mat: 'dark' }, () => b.quad([x - 0.1, y - 0.12, 0.262], [0.21, 0, 0], [0, 0.26, 0], { vtx: true })); if (R.chance(0.5)) b.set({ mat: 'files', col: [0.8, 0.74, 0.6] }, () => b.box(x + R.r(-0.03, 0.03), y - 0.08 + R.r(0, 0.02), 0.262, 0.14, R.r(0.02, 0.09), 0.05, { vtx: true })); }
      b.solid(0.95, 1.15, 0.13, 1.6, 2.1, 0.26);
    });
    b.at(29.6, 0, -6.4, -Math.PI / 2, () => P.bench(b, 2)); b.at(29.6, 0, -3, -Math.PI / 2, () => P.bench(b, 2));
    b.at(27.8, 0, -8.55, 0, () => { b.set({ mat: 'wood', col: [0.5, 0.38, 0.32] }, () => { b.cyl([0, 0.05, 0], [0, 1.85, 0], 0.022, 10); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.tube([[Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28], [Math.sin(a) * 0.12, 0.1, Math.cos(a) * 0.12], [0, 0.3, 0]], 0.014, 6); b.tube([[0, 1.72, 0], [Math.sin(a) * 0.14, 1.72, Math.cos(a) * 0.14], [Math.sin(a) * 0.19, 1.86, Math.cos(a) * 0.19]], 0.01, 6); } }); b.set({ mat: 'wool', col: [0.24, 0.23, 0.25] }, () => { b.surf((u, v) => { const a = u * 6.283, q = 0.1 + 0.14 * Math.min(1, v * 3) + 0.05 * v + (vnoise(Math.sin(a) * 3 + 3, v * 5, Math.cos(a) * 3) - 0.5) * 0.08; return [Math.sin(a) * q * 1.15, 1.72 - v * 1.15, 0.13 + Math.cos(a) * q * 0.7]; }, 26, 22, { wrapU: true, flip: true, su: 2, sv: 1.5 }); b.surf((u, v) => { const a = u * 6.283, w = 0.17 * Math.sin(Math.min(1, v * 1.3 + 0.1) * 2.6); return [Math.sin(a) * (w + 0.02), 1.98 - v * 0.24, 0.02 + Math.cos(a) * (w + 0.02)]; }, 18, 8, { wrapU: true, flip: true }); }); b.solid(0, 0.9, 0.05, 0.5, 1.8, 0.5); });
    b.set({ mat: 'wool', col: [0.55, 0.13, 0.1] }, () => b.quad([20.6, 0.006, -1.2], [2.8, 0, 0], [0, 0, -5.4], { den: 12 }));
    // ana giriş kapısı (kar bastırmış)
    b.at(22, 0, -9, 0, () => {
      b.set({ mat: 'wood', col: [0.5, 0.37, 0.3] }, () => { b.rbox(0, 1.35, 0.03, 2.5, 2.7, 0.06, 0.01); for (const s of [-1, 1]) { b.rbox(s * 0.52, 1.18, 0.075, 0.98, 2.3, 0.05, 0.01); for (const y of [0.45, 1.25]) b.rbox(s * 0.52, y, 0.105, 0.72, 0.6, 0.025, 0.012); } });
      b.set({ mat: 'frost', col: [0.8, 0.9, 1] }, () => { for (const s of [-1, 1]) b.quad([s * 0.52 - 0.34, 1.68, 0.104], [0.68, 0, 0], [0, 0.5, 0], { vtx: true }); });
      b.set({ mat: 'metal', col: [0.8, 0.65, 0.35] }, () => { for (const s of [-1, 1]) b.cyl([s * 0.09, 1.0, 0.14], [s * 0.09, 1.35, 0.14], 0.012, 8); }); b.solid(0, 1.35, 0.06, 2.5, 2.7, 0.14, { ph: 0 }); b.item('giris', 0, 1.2, 0.12, { type: 'use', r: 0.9 });
      b.now(() => b.set({ mat: 'snow' }, () => b.surf((u, v) => { const x = (u - 0.5) * 2.6, z = 0.1 + v * 1.1; return [x, 0.002 + 0.2 * Math.exp(-v * 4) * (0.6 + fbm(x * 2, z * 2)) * Math.exp(-x * x * 0.6) - (v > 0.98 ? 0.01 : 0), z]; }, 30, 20, { flip: true })));
    });
    decal(b, 'photo_bina', 0, 0, 0, 0.0001, 0.0001);
    const fr = (x, y, z, ry, n, w, h) => b.at(x, y, z, ry, () => { b.set({ mat: 'wood', col: [0.4, 0.3, 0.26] }, () => { for (const s of [-1, 1]) { b.rbox(s * (w / 2 + 0.02), 0, 0.012, 0.045, h + 0.085, 0.028, 0.008); b.rbox(0, s * (h / 2 + 0.02), 0.012, w, 0.045, 0.028, 0.008); } }); decal(b, n, 0, 0, 0.008, w, h); });
    level.frame = fr;
    fr(29.996, 1.75, -4.7, -Math.PI / 2, 'photo_bina', 0.95, 0.7); fr(29.996, 1.75, -1.5, -Math.PI / 2, 'photo_ekip', 0.8, 0.6); b.item('levha', 29.9, 1.6, -4.7, { type: 'doc', r: 0.5 });
    b.at(19.7, 2.3, -0.3, Math.PI, () => 0); b.at(14.9, 0, -8.3, () => { b.set({ mat: 'enamel', col: [0.5, 0.25, 0.15] }, () => b.lathe([[0, 0], [0.16, 0], [0.22, 0.38], [0.24, 0.4], [0.2, 0.4], [0.19, 0.34], [0, 0.34]], 20)); b.set({ mat: 'wood', col: [0.5, 0.42, 0.3] }, () => { for (let i = 0; i < 7; i++) { const a = R.r(0, 6.28), l = R.r(0.5, 1.1); b.tube([[0, 0.3, 0], [Math.sin(a) * 0.08, 0.3 + l * 0.5, Math.cos(a) * 0.08], [Math.sin(a) * 0.32, 0.3 + l, Math.cos(a) * 0.32]], (t) => 0.009 * (1 - t * 0.7), 5, { bend: 0.3 }); } }); b.solid(0, 0.3, 0, 0.46, 0.6, 0.46); });
    b.at(18, r.h, -2.4, () => P.globe(b, 0.8, { power: 34 })); b.at(26, r.h, -2.4, () => P.globe(b, 0.8, { power: 34 })); b.at(22, r.h, -6.6, () => P.globe(b, 0.8, { power: 34, ppower: 60 }));
    b.at(22, 0, -5, () => { P.debris(b, 70, 14, 7); b.now(() => P.papers(b, 9, 8, 6)); });
    b.anchor('start', 22, 0, -7.2, 0); b.anchor('lobiOrta', 22, 0, -4);
  });
  into('arsiv', (r) => {
    for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) { const z = 5.6 + row * 1.72; if (row === 0 && k === 1) continue; b.at(1.5 + k * 1.3 + (row % 2) * 1.6, 0, z, row % 2 ? Math.PI : 0, () => P.shelfUnit(b, 1.26, 2.5, 0.4)); if (row % 2 === 0 && k < 2) b.at(6.0 + k * 1.3, 0, z, 0, () => P.shelfUnit(b, 1.26, 2.5, 0.4)); if (row % 2 === 1 && k === 2) b.at(7.6, 0, z, Math.PI, () => P.shelfUnit(b, 1.26, 2.5, 0.4)); }
    b.at(8.9, 0, 6.5, -Math.PI / 2, () => 0);
    b.at(0.35, 0, 4.3, Math.PI / 2, () => { b.set({ mat: 'wood', col: [0.6, 0.46, 0.36] }, () => { b.rbox(0, 0.65, 0, 1.0, 1.3, 0.5, 0.01); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) b.rbox(-0.36 + i * 0.24, 0.2 + j * 0.2, 0.255, 0.22, 0.17, 0.015, 0.006); }); b.set({ mat: 'metal', col: [0.75, 0.6, 0.35] }, () => { for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) b.ball(-0.36 + i * 0.24, 0.2 + j * 0.2, 0.272, 0.011, 6); }); b.solid(0, 0.65, 0, 1, 1.3, 0.5); });
    b.at(7.8, 0, 4.25, Math.PI, () => { P.table(b, 1.3, 0.65); b.at(-0.4, 0.763, 0.05, 0.3, () => P.books(b, 4)); b.now(() => b.at(0.2, 0.766, 0, () => P.papers(b, 4, 0.6, 0.3, 0.002))); });
    // dosya: en arkada, sandığın üstünde
    b.at(5.6, 0, 11.6, 0, () => { P.crate(b, 0.9, 0.62, 0.5); });
    b.dyn('dosya', 5.6, 0.622, 11.55, 0.25, () => { b.set({ mat: 'files', col: [0.72, 0.58, 0.4] }, () => b.rbox(0, 0.015, 0, 0.26, 0.03, 0.34, 0.004)); flatDecal(b, 'env', 0, 0.0312, 0.02, 0.2, 0.12); b.item('dosya', 0, 0.05, 0, { type: 'pick', r: 0.35 }); });
    b.at(4.7, r.h, 5.0, () => P.pendant(b, 0.7, { power: 20 })); b.at(4.7, r.h, 9.4, () => P.pendant(b, 0.7, { power: 20 }));
    b.at(4.7, 0, 7.5, () => { P.debris(b, 60, 9, 8); b.now(() => P.papers(b, 34, 8.6, 7.6)); });
    b.anchor('arsivArka', 4.7, 0, 11.2, Math.PI);
  });
  into('muayene', (r) => {
    b.at(11, 0, 8.6, 0, () => P.cabinet(b, 1.0, 1.9, 0.42)); b.at(18.45, 0, 6.8, -Math.PI / 2, () => { P.sink(b); P.mirror(b); b.at(0, 0, -0.33, () => 0); }); b.item('ayna0', 18.6, 1.5, 6.8, { type: 'use', r: 0.45 });
    b.at(10.35, 0, 6.2, Math.PI / 2, () => { P.table(b, 1.3, 0.7); b.at(0.3, 0.763, 0, 0.3, () => P.books(b, 2)); b.now(() => b.at(-0.1, 0.766, 0, () => P.papers(b, 3, 0.5, 0.3, 0.002))); }); b.at(11.1, 0, 6.2, -1.3, () => P.chair(b));
    b.at(16.7, 0, 8.3, Math.PI / 2, () => { b.set({ mat: 'enamel' }, () => { for (const x of [-0.27, 0.27]) for (const z of [-0.8, 0.8]) b.cyl([x, 0, z], [x, 0.66, z], 0.018, 8, { open: true }); b.rbox(0, 0.66, 0, 0.62, 0.05, 1.85, 0.01); }); b.set({ mat: 'leather', col: [0.4, 0.36, 0.34] }, () => { b.rbox(0, 0.72, 0.15, 0.6, 0.08, 1.5, 0.03); b.at(0, 0.76, -0.75, { rx: 0.35 }, () => b.rbox(0, 0, 0, 0.6, 0.08, 0.4, 0.03)); }); b.solid(0, 0.4, 0, 0.64, 0.8, 1.87); b.past(() => P.coveredBody(b, 0.6, 1.8, 0.76, 7)); });
    b.at(9.604, 1.75, 4.9, Math.PI / 2, () => decal(b, 'p_ciger', 0, 0, 0.002, 0.62, 0.84)); b.at(18.796, 1.7, 5.2, -Math.PI / 2, () => decal(b, 'p_mendil', 0, 0, 0.002, 0.6, 0.81));
    b.at(14.2, r.h, 6.4, () => P.pendant(b, 0.8, { power: 26 })); b.at(14.2, 0, 6.5, () => { P.debris(b, 50, 8.6, 5.5); b.now(() => P.papers(b, 6, 6, 4)); });
    b.at(12.6, 0, 4.0, 0, () => { b.set({ mat: 'enamel', col: [0.9, 0.93, 0.9] }, () => { b.rbox(0, 0.05, 0, 0.36, 0.1, 0.5, 0.02); b.rbox(0, 0.75, -0.2, 0.07, 1.3, 0.05, 0.01); b.rbox(0.05, 1.42, -0.18, 0.44, 0.07, 0.05, 0.01); }); b.set({ mat: 'metal', col: [0.8, 0.8, 0.8] }, () => { b.cyl([0.12, 1.42, -0.17], [0.16, 1.42, -0.17], 0.045, 10); b.cyl([0, 1.4, -0.2], [0, 2.0, -0.2], 0.008, 6); }); b.solid(0, 0.7, -0.05, 0.4, 1.4, 0.5); });
  });
  into('bashekim', (r) => {
    const fr = level.frame;
    b.set({ mat: 'wool', col: [0.5, 0.14, 0.11] }, () => b.quad([27, 0.006, 9.6], [4.2, 0, 0], [0, 0, -3.6], { den: 12 }));
    b.at(29.1, 0, 8.6, Math.PI, () => {
      P.desk(b, 1.8, 0.85); b.at(-0.55, 0.784, 0, -0.4, () => P.phone(b)); b.item('telefon', -0.55, 0.88, 0, { type: 'use', r: 0.3 }); b.at(0.65, 0.784, -0.1, 0.2, () => P.books(b, 4)); b.at(0.05, 0.785, 0.05, 0.05, () => { b.set({ mat: 'leather', col: [0.3, 0.36, 0.3] }, () => b.rbox(0, 0.003, 0, 0.6, 0.006, 0.42, 0.002)); }); b.at(0.3, 0.784, -0.28, () => P.candle(b, 0.07));
      b.dyn('cekmece', 0.7, 0.63, 0.24, 0, () => { b.set({ mat: 'wood', col: [0.6, 0.45, 0.36] }, () => { b.rbox(0, 0, 0.16, 0.32, 0.17, 0.02, 0.006); b.box(0, -0.07, 0, 0.29, 0.01, 0.32, { vtx: true }); for (const s of [-1, 1]) b.box(s * 0.145, -0.02, 0, 0.01, 0.1, 0.32, { vtx: true }); b.box(0, -0.02, -0.155, 0.29, 0.1, 0.01, { vtx: true }); }); b.set({ mat: 'metal', col: [0.75, 0.6, 0.35] }, () => { b.ball(0, 0, 0.185, 0.015, 8); }); b.item('cekmece', 0, 0, 0.16, { type: 'use', r: 0.3 }); });
      b.dyn('key_arsiv', 0.7, 0.572, 0.24, 0.6, () => { b.set({ mat: 'metal', col: [0.75, 0.62, 0.35] }, () => { b.at(0, 0.004, 0, () => b.surf((u, v) => { const a = u * 6.283, c = v * 6.283, q = 0.02 + Math.cos(c) * 0.004; return [Math.sin(a) * q - 0.05, Math.sin(c) * 0.004, Math.cos(a) * q]; }, 14, 5, { wrapU: true })); b.cyl([-0.03, 0.004, 0], [0.05, 0.004, 0], 0.004, 6); b.box(0.04, 0.004, 0.012, 0.016, 0.005, 0.02, { vtx: true }); }); flatDecal(b, 'tag', -0.1, 0.003, 0.03, 0.07, 0.033, 0.4); b.item('key_arsiv', 0, 0.02, 0, { type: 'pick', r: 0.25, on: false }); });
    });
    b.at(29.1, 0, 9.65, Math.PI, () => P.armchair(b)); b.at(27.6, 0, 6.6, 0.4, () => P.armchair(b)); b.at(30.9, 0, 6.5, -0.5, () => P.chair(b));
    for (const z of [4.6, 5.86]) b.at(25.42, 0, z, Math.PI / 2, () => { b.set({ mat: 'wood', col: [0.5, 0.36, 0.3] }, () => { for (const s of [-1, 1]) b.rbox(s * 0.61, 1.2, 0, 0.035, 2.4, 0.34, 0.006); b.box(0, 1.2, -0.16, 1.2, 2.4, 0.02, {}); for (let i = 0; i <= 6; i++) b.rbox(0, 0.05 + i * 0.385, 0, 1.2, 0.03, 0.33, 0.006); }); for (let i = 0; i < 6; i++) { let x = -0.57; while (x < 0.54) { const t = R.r(0.02, 0.055), hh = R.r(0.19, 0.3); if (!R.chance(0.13)) b.set({ mat: 'leather', col: R.pick([[0.6, 0.25, 0.2], [0.3, 0.36, 0.42], [0.55, 0.45, 0.32], [0.26, 0.32, 0.25], [0.45, 0.2, 0.18]]) }, () => b.at(x + t / 2, 0.066 + i * 0.385, 0.03, { rz: R.chance(0.1) ? -0.2 : 0 }, () => b.rbox(0, hh / 2, 0, t - 0.003, hh, R.r(0.16, 0.22), 0.005, { skip: '-y-z' }))); x += t; } } b.solid(0, 1.2, 0, 1.25, 2.4, 0.36); });
    b.at(32.6, 0, 4.4, -Math.PI / 2, () => P.stove(b));
    b.at(32.62, 0, 9.4, -Math.PI / 2, () => { // kasa
      b.set({ mat: 'iron', col: [0.3, 0.36, 0.33] }, () => { b.rbox(0, 0.55, 0, 0.75, 1.1, 0.62, 0.02); });
      b.dyn('kasa', -0.33, 0.55, 0.315, 0, () => { b.set({ mat: 'iron', col: [0.36, 0.42, 0.38] }, () => b.rbox(0.33, 0, 0.02, 0.64, 0.98, 0.05, 0.012)); b.set({ mat: 'metal', col: [0.8, 0.65, 0.38] }, () => { b.at(0.33, 0.16, 0.045, { rx: Math.PI / 2 }, () => b.lathe([[0.055, 0], [0.055, 0.012], [0.035, 0.016], [0.03, 0.035], [0, 0.037]], 20)); b.at(0.5, -0.08, 0.05, () => { P.valveWheel(b, 0.06, [2, 1.7, 1]); }); }); b.item('kasa', 0.33, 0.1, 0.06, { type: 'use', r: 0.5 }); });
      b.set({ mat: 'dark' }, () => b.quad([-0.31, 0.08, 0.312], [0.62, 0, 0], [0, 0.94, 0], { vtx: true })); b.solid(0, 0.55, 0, 0.77, 1.1, 0.66);
    });
    fr(29.1, 1.95, 10.996, Math.PI, 'photo_leyla', 0.7, 0.51); b.item('portre', 29.1, 1.9, 10.95, { type: 'doc', r: 0.45 }); fr(32.996, 1.8, 6.9, -Math.PI / 2, 'photo_ekip', 0.7, 0.51);
    for (const x of [27.4, 30.8]) b.at(x, 3.05, 10.93, Math.PI, () => { for (const s of [-1, 1]) b.at(s * 0.72, 0, 0, () => P.curtain(b, 0.6, 2.85)); b.set({ mat: 'metal', col: [0.7, 0.55, 0.3] }, () => b.cyl([-1.1, 0.02, 0], [1.1, 0.02, 0], 0.012, 8)); });
    b.at(29.1, r.h, 7.2, () => P.globe(b, 0.75, { power: 30 })); b.at(29, 0, 7, () => { P.debris(b, 40, 7, 6.5); b.now(() => P.papers(b, 12, 6, 6)); });
    b.at(26.6, 1.9, 3.504, 0, () => decal(b, 'takvim', 0, 0, 0.002, 0.3, 0.427)); b.anchor('bashekimIc', 29, 0, 6);
  });
  into('yemek', (r) => {
    for (const x of [35.6, 39.6, 43.6]) for (const z of [7.4, 11.2]) b.at(x, 0, z, Math.PI / 2, () => {
      P.table(b, 2.9, 0.85, { col: [0.8, 0.7, 0.6] });
      for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) if (R.chance(0.72)) b.at(i * 0.92 + R.r(-0.1, 0.1), 0, s * R.r(0.62, 0.9), (s > 0 ? Math.PI : 0) + R.r(-0.4, 0.4), () => P.chair(b, { col: [0.6, 0.5, 0.42] }));
      for (let i = 0; i < 6; i++) if (R.chance(0.7)) b.at(-1.15 + i * 0.46, 0.763, R.r(-0.22, 0.22), () => b.set({ mat: 'enamel', col: [0.95, 0.96, 1] }, () => b.lathe([[0.04, 0], [0.05, 0.004], [0.095, 0.035], [0.1, 0.036], [0.092, 0.033], [0.05, 0.01], [0, 0.009]], 16)));
    });
    b.at(39.6, 0, 13.55, Math.PI, () => { b.set({ mat: 'wood', col: [0.6, 0.48, 0.4] }, () => { b.rbox(0, 0.45, 0, 3.4, 0.9, 0.6, 0.01); b.rbox(0, 0.92, 0, 3.6, 0.04, 0.72, 0.012); }); b.set({ mat: 'metal', col: [0.75, 0.75, 0.75] }, () => { for (const x of [-1.1, -0.4, 0.5]) b.at(x, 0.94, 0, () => b.lathe([[0.17, 0], [0.18, 0.02], [0.18, 0.3], [0.19, 0.31], [0.19, 0.33], [0.05, 0.36], [0.02, 0.36], [0.02, 0.38], [0, 0.385]], 22)); }); b.solid(0, 0.5, 0, 3.6, 1, 0.72); });
    for (const x of [36.4, 42.8]) for (const z of [6.4, 11.4]) b.at(x, r.h, z, () => P.pendant(b, 0.9, { power: 26 }));
    b.at(33.204, 1.8, 9, Math.PI / 2, () => decal(b, 'p_istirahat', 0, 0, 0.002, 0.7, 0.95)); b.at(39.6, 0, 9, () => { P.debris(b, 90, 12, 10); b.now(() => P.papers(b, 6, 10, 8)); }); b.anchor('yemekOrta', 41.6, 0, 9.3);
  });
  into('k1', () => {
    b.at(16.2, 0, 2.88, Math.PI, () => P.bench(b, 1.8)); b.at(26, 0, 2.88, Math.PI, () => P.bench(b, 1.6)); b.at(1.2, 0, 1.4, 0.2, () => P.gurney(b, {})); b.dyn('wheel1', 44.6, 0, 1.5, -1.4, () => P.wheelchair(b));
    // göçük: yalnızca şimdiki zamanda var
    b.now(() => {
      const heap = (x, z) => 0.22 * Math.abs(fbm(x * 3.1, z * 3.1, 4, 3) - 0.5) * Math.exp(-Math.pow((x - 31.7) / 1.1, 2)) + 1.5 * Math.exp(-Math.pow((x - 31.7) / 0.75, 2)) * (0.75 + 0.5 * fbm(x * 1.7, z * 1.7)) + 0.12 * fbm(x * 6, z * 6) * Math.exp(-Math.pow((x - 31.7) / 1.1, 2));
      b.set({ mat: 'rubble' }, () => b.surf((u, v) => { const x = 29.9 + u * 3.6, z = 0.02 + v * 3.16; return [x, heap(x, z) - 0.06 + 0.10 * (fbm(x * 13, z * 13, 2, 3) - 0.5) * Math.min(1, heap(x, z) * 4), z]; }, 90, 78, { su: 3.6, sv: 3.2, flip: true }));
      for (let i = 0; i < 420; i++) { const x = 31.7 + (R() + R() - 1) * 1.8, z = R.r(0.1, 3.1), s = (i < 70 ? R.r(0.18, 0.42) : R.r(0.04, 0.16)) * Math.exp(-Math.pow((x - 31.7) / 1.6, 2)); b.set({ mat: R.chance(0.3) ? 'brick' : R.chance(0.5) ? 'rubble' : 'ceil' }, () => b.at(x, Math.max(0.03, heap(x, z) - 0.02), z, { ry: R.r(0, 6), rx: R.r(-0.7, 0.7), rz: R.r(-0.7, 0.7) }, () => P.rock(b, s * R.r(0.8, 1.6), s * R.r(0.25, 0.7), s, R))); }
      for (const [x, z, y, rx, rz] of [[31.3, 0.9, 1.9, 0.2, 0.55], [32.0, 1.9, 1.8, -0.3, -0.7], [31.6, 2.6, 2.1, 0.5, 0.35], [31.8, 1.3, 2.4, 0.1, 1.1]]) b.at(x, y, z, { rx, rz, ry: R.r(0, 1) }, () => b.set({ mat: 'wood', col: [0.8, 0.68, 0.55] }, () => b.rbox(0, 0, 0, 0.12, 2.9, 0.16, 0.012)));
      for (let i = 0; i < 9; i++) b.set({ mat: 'iron', col: [0.6, 0.4, 0.3] }, () => { const x = R.r(31, 32.4), z = R.r(0.3, 2.9), y = R.r(1.2, 2.6); b.tube([[x, y - 0.5, z], [x + R.r(-0.3, 0.3), y, z + R.r(-0.2, 0.2)], [x + R.r(-0.7, 0.7), y + 0.35, z + R.r(-0.5, 0.5)]], 0.008, 5, { bend: 0.2 }); });
      b.solid(31.7, 1.5, 1.6, 1.8, 3, 3.2, { ph: NOW, id: 'gocuk' });
      b.set({ mat: 'dark' }, () => b.surf((u, v) => { const a = u * 6.283, q = (0.9 + 0.35 * vnoise(Math.sin(a) * 2 + 5, Math.cos(a) * 2)) * v; return [31.7 + Math.sin(a) * q, 3.392, 1.6 + Math.cos(a) * q * 1.2]; }, 26, 3, { wrapU: true }));
    });
    b.item('gocuk', 31, 1.3, 1.6, { type: 'look', r: 0.9 });
    b.at(24.6, 1.95, 3.196, Math.PI, () => decal(b, 'p_mendil', 0, 0, 0.003, 0.6, 0.81)); b.at(0.004, 1.75, 1.6, Math.PI / 2, () => b.past(() => decal(b, 'w_saymaya', 0, 0, 0.003, 2, 1)));
    b.anchor('k1w', 1.8, 0, 1.6); b.anchor('k1e', 44, 0, 1.6); b.past(() => b.set({ mat: 'wool', col: [0.12, 0.3, 0.22] }, () => b.quad([1, 0.006, 2.2], [44, 0, 0], [0, 0, -1.2], { den: 6 })));
  });
  into('kogus', (r) => {
    const xs = [1.3, 4.0, 6.7, 12.1, 14.8, 17.5]; let n = 0;
    for (const [z, ry] of [[4.65, 0], [11.35, Math.PI]]) for (const x of xs) {
      n++; const k = n;
      b.at(x, 0, z, ry, () => { P.bed(b, { body: k !== 12, rolled: k % 5 === 2, nowBlanket: k % 3 === 0 }); b.at(-0.76, 0, -0.75, () => P.nightstand(b)); b.set({ mat: 'enamel', col: [0.95, 0.95, 0.9] }, () => b.rbox(0, 1.06, -1.005, 0.16, 0.1, 0.008, 0.003)); });
      if (k === 12) { b.anchor('yatak12', x, 0.5, z, 0); b.item('yatak12', x, 0.8, z, { type: 'use', r: 0.7 }); }
    }
    b.past(() => b.at(16.2, 0, 10.9, 0.2, () => { b.set({ mat: 'enamel' }, () => { for (const x of [-0.2, 0.2]) for (const z of [-0.32, 0.32]) b.cyl([x, 0, z], [x, 0.85, z], 0.01, 6); for (const y of [0.55, 0.85]) { for (const x of [-0.2, 0.2]) b.cyl([x, y, -0.32], [x, y, 0.32], 0.008, 6); for (const z of [-0.32, 0.32]) b.cyl([-0.2, y, z], [0.2, y, z], 0.008, 6); } for (let i = 0; i < 7; i++) for (const x of [-0.2, 0.2]) b.cyl([x, 0.55, -0.28 + i * 0.093], [x, 0.85, -0.28 + i * 0.093], 0.004, 5); }); b.set({ mat: 'linen' }, () => b.rbox(0, 0.6, 0, 0.38, 0.08, 0.62, 0.03)); }));
    b.at(9.4, 0, 8, 0, () => P.stove(b)); r.win.s.forEach((x, i) => { b.at(x, 0, 12.36, Math.PI, () => P.radiator(b, 12)); if (i % 2 === 0) b.at(x, 3.05, 12.42, Math.PI, () => { for (const s of [-1, 1]) b.at(s * 0.62, 0, 0, () => P.curtain(b, 0.6, 2.2)); }); });
    for (const x of [4.7, 14.1]) b.at(x, r.h, 8, () => P.pendant(b, 0.85, { power: 34, ppower: 60 }));
    for (const [x, z] of [[5.35, 4.4], [13.45, 11.5], [2.65, 11.5]]) b.at(x, 0, z, 0, () => b.set({ mat: 'metal', col: [0.8, 0.8, 0.8] }, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09; b.cyl([0, 0.08, 0], [Math.sin(a) * 0.22, 0.02, Math.cos(a) * 0.22], 0.009, 6); } b.cyl([0, 0.05, 0], [0, 1.8, 0], 0.01, 7); b.tube([[-0.12, 1.74, 0], [-0.12, 1.8, 0], [0.12, 1.8, 0], [0.12, 1.74, 0]], 0.005, 5, { bend: 0.03 }); }));
    b.at(9.4, 0, 8, () => { P.debris(b, 150, 18, 8.6); b.now(() => P.papers(b, 10, 16, 6)); });
    b.now(() => b.set({ col: [0.8, 0.7, 0.6] }, () => { for (const x of [3, 10.8, 15.6]) b.at(x, 0.005, 8 + R.r(-1.5, 1.5), 0, () => flatDecal(b, 'st_ring', 0, 0, 0, 1.6, 1.4, 0.4, { mat: 'stain' })); }));
    b.at(0.004, 1.9, 8, Math.PI / 2, () => b.past(() => decal(b, 'w_alir', 0, 0, 0.003, 2.6, 1.3))); b.anchor('kogusOrta', 9.4, 0, 6.2); b.anchor('kogusUc', 1.4, 0, 8);
  });
  into('isik', (r) => {
    b.at(28.6, 0, 7.2, 0, () => { // tavana uzanan dev kuvars lambası
      b.set({ mat: 'iron', col: [0.55, 0.58, 0.55] }, () => { b.lathe([[0.42, 0], [0.42, 0.05], [0.2, 0.1], [0.06, 0.18], [0.05, 0.3], [0.05, 1.55], [0.08, 1.58]], 24); }); b.set({ mat: 'metal', col: [0.85, 0.82, 0.75] }, () => { b.at(0, 1.75, 0, () => { b.lathe([[0.1, -0.18], [0.3, -0.08], [0.36, 0.06], [0.3, 0.2], [0.12, 0.3], [0, 0.32]], 26); }); b.cyl([0, 1.5, 0], [0, 1.72, 0], 0.03, 8); });
      b.set({ mat: 'emisx', col: [0.25, 0.2, 0.5] }, () => b.cyl([-0.12, 1.58, 0], [0.12, 1.58, 0], 0.025, 8)); b.light(0, 1.5, 0, 'past', 60, { r: 0.12 }); b.solid(0, 0.9, 0, 0.8, 1.8, 0.8);
    });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.52; b.at(28.6 + Math.sin(a) * 2.05, 0, 7.2 + Math.cos(a) * 2.0, a + Math.PI, () => { b.set({ mat: 'wood', col: [0.75, 0.62, 0.5] }, () => { b.rbox(0, 0.36, 0, 0.5, 0.04, 1.2, 0.01); b.at(0, 0.52, -0.66, { rx: -0.9 }, () => b.rbox(0, 0, 0, 0.5, 0.03, 0.5, 0.01)); for (const x of [-0.21, 0.21]) for (const z of [-0.5, 0.5]) b.rbox(x, 0.17, z, 0.04, 0.34, 0.04, 0.006); }); b.past(() => i % 2 && P.coveredBody(b, 0.5, 1.45, 0.4, i * 7, true)); b.solid(0, 0.3, 0, 0.5, 0.6, 1.3); }); }
    b.at(26, 0, 4.4, Math.PI / 2, () => { // araba üstünde taşınabilir lamba
      b.set({ mat: 'metal', col: [0.75, 0.77, 0.77] }, () => { for (const x of [-0.36, 0.36]) for (const z of [-0.2, 0.2]) b.cyl([x, 0.06, z], [x, 0.86, z], 0.011, 7); for (const y of [0.3, 0.82]) b.rbox(0, y, 0, 0.76, 0.015, 0.44, 0.005); }); b.solid(0, 0.45, 0, 0.8, 0.9, 0.48);
      b.dyn('kuvars', 0.02, 0.83, 0, 0.5, () => { P0lamp(b); b.item('kuvars', 0, 0.12, 0, { type: 'pick', r: 0.45 }); }); b.at(-0.28, 0.83, 0.05, 0.2, () => { b.set({ mat: 'files', col: [0.9, 0.85, 0.7] }, () => b.rbox(0, 0.006, 0, 0.16, 0.012, 0.22, 0.002)); flatDecal(b, 'doc3', 0, 0.0125, 0, 0.155, 0.21); b.item('d_kuvars', 0, 0.04, 0, { type: 'doc', r: 0.2 }); });
    });
    b.at(31.7, 0, 5.2, -Math.PI / 2, () => P.cabinet(b, 0.95, 1.85, 0.4, { fill: 6 })); b.at(31.996, 1.95, 8, -Math.PI / 2, () => b.past(() => decal(b, 'w_alma', 0, 0, 0.004, 2.6, 1.3))); b.item('yazi1', 31.95, 1.9, 8, { type: 'none', r: 0.6 });
    b.at(28.6, r.h, 5, () => P.pendant(b, 0.6, { power: 26 })); b.at(28.6, 0, 7, () => P.debris(b, 60, 6, 6)); b.anchor('isikIc', 28.6, 0, 4.6);
  });
  into('banyo', (r) => {
    b.at(33.0, 0, 8.6, 0, () => { P.bathtub(b); b.dyn('su', 0, 0.5, 0, 0, () => b.set({ mat: 'water', col: [0.1, 0.12, 0.08] }, () => b.surf((u, v) => { const a = u * 6.283, p = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e); return [p(Math.sin(a), 0.75) * 0.345 * v, 0, p(Math.cos(a), 0.6) * (0.345 + 0.46) * v]; }, 30, 3, { wrapU: true }))); }); b.at(36.5, 0, 8.6, 0, () => P.bathtub(b)); b.item('kuvet', 33.0, 0.6, 8.6, { type: 'use', r: 0.7 });
    for (const z of [4.6, 5.7, 6.8]) b.at(37.1, 0, z, -Math.PI / 2, () => { P.sink(b); b.at(0, 0, -0.29, () => P.mirror(b, 0.46, 0.62)); });
    b.set({ mat: 'puddle' }, () => b.surf((u, v) => { const a = u * 6.283, q = v * (1.1 + 0.7 * vnoise(Math.sin(a) * 2 + 3, Math.cos(a) * 2)); return [34.6 + Math.sin(a) * q, 0.004, 7 + Math.cos(a) * q * 1.4]; }, 36, 4, { wrapU: true }));
    P.pipeRun(b, [[32.3, 2.7, 3.6], [32.3, 2.7, 9.4], [32.3, 0.9, 9.4], [32.75, 0.7, 9.4]], 0.022, [0.8, 0.65, 0.45]); b.at(34.8, r.h, 6.6, () => P.pendant(b, 0.6, { power: 26 })); b.at(34.8, 0, 7, () => P.debris(b, 40, 5, 6)); b.anchor('banyoIc', 34.8, 0, 5.4);
  });
  into('cocuk', (r) => {
    for (const [i, [x, z, ry]] of [[38.6, 5.0, 0], [38.6, 7.4, 0], [38.6, 9.8, 0], [45.2, 7.4, Math.PI], [45.2, 9.8, Math.PI]].entries()) b.at(x, 0, z, ry ? -Math.PI / 2 : Math.PI / 2, () => P.bed(b, { child: true, body: i !== 2, rolled: i === 1 }));
    b.at(42, 0, 8.4, 0, () => { b.set({ mat: 'wood', col: [0.8, 0.45, 0.35] }, () => { b.rbox(0, 0.5, 0, 1.1, 0.03, 0.7, 0.01); for (const x of [-0.48, 0.48]) for (const z of [-0.28, 0.28]) b.rbox(x, 0.25, z, 0.045, 0.5, 0.045, 0.008); }); b.solid(0, 0.26, 0, 1.1, 0.52, 0.7);
      for (const [x, z, ry] of [[-0.35, 0.6, 3.3], [0.4, 0.65, 2.9], [0.8, -0.2, -1.4]]) b.at(x, 0, z, { ry, s: 0.62 }, () => P.chair(b, { col: [0.7, 0.35, 0.3], free: true }));
      b.dyn('muzik', 0.1, 0.516, 0.02, 0.3, () => { b.set({ mat: 'wood', col: [0.55, 0.3, 0.22] }, () => { b.rbox(0, 0.045, 0, 0.2, 0.09, 0.14, 0.008); b.at(0, 0.09, -0.07, { rx: -1.25 }, () => b.rbox(0, 0.006, 0.07, 0.2, 0.012, 0.14, 0.004)); }); b.set({ mat: 'metal', col: [0.85, 0.68, 0.35] }, () => { b.at(0.02, 0.095, 0.01, { rz: 1.57 }, () => b.cyl([0, -0.05, 0], [0, 0.05, 0], 0.018, 14)); b.tube([[0.1, 0.045, 0], [0.13, 0.045, 0], [0.13, 0.075, 0]], 0.004, 5, { bend: 0.01, bs: 2 }); b.ball(0.13, 0.08, 0, 0.008, 6); }); b.item('muzik', 0, 0.08, 0, { type: 'use', r: 0.35 }); });
      b.set({ mat: 'wood' }, () => { for (let i = 0; i < 7; i++) b.set({ col: R.pick([[0.8, 0.2, 0.15], [0.2, 0.35, 0.6], [0.8, 0.65, 0.2], [0.3, 0.5, 0.25]]) }, () => b.at(R.r(-1.4, 1.2), 0.035, R.r(0.9, 1.9), R.r(0, 3), () => b.rbox(0, 0, 0, 0.07, 0.07, 0.07, 0.005))); });
    });
    b.dyn('top', 40.5, 0.13, 6.2, 0, () => b.set({ mat: 'leather', col: [0.9, 0.3, 0.25] }, () => b.ball(0, 0, 0, 0.13, 20)));
    b.at(44.6, 0, 4.6, -2.2, () => { b.set({ mat: 'wood', col: [0.85, 0.7, 0.55] }, () => { for (const s of [-1, 1]) { b.surf((u, v) => { const a = (u - 0.5) * 1.6; return [s * 0.14 + (v - 0.5) * 0.03, 0.55 - Math.cos(a) * 0.55 + 0.02, Math.sin(a) * 0.55]; }, 12, 1, { flip: true }); b.rbox(s * 0.1, 0.24, 0.2, 0.035, 0.36, 0.04, 0.008); b.rbox(s * 0.1, 0.24, -0.2, 0.035, 0.36, 0.04, 0.008); } b.rbox(0, 0.48, 0, 0.2, 0.16, 0.56, 0.05); b.at(0, 0.7, 0.32, { rx: 0.6 }, () => b.rbox(0, 0, 0, 0.1, 0.4, 0.14, 0.04)); b.at(0, 0.88, 0.44, { rx: 1.4 }, () => b.rbox(0, 0, 0, 0.09, 0.28, 0.12, 0.04)); }); b.solid(0, 0.4, 0, 0.4, 0.8, 1); });
    b.at(37.604, 1.6, 6.2, Math.PI / 2, () => decal(b, 'w_cizim1', 0, 0, 0.002, 0.5, 0.5)); b.at(37.604, 1.7, 8.6, Math.PI / 2, () => decal(b, 'w_cizim2', 0, 0, 0.002, 0.5, 0.5)); b.at(45.996, 1.8, 6, -Math.PI / 2, () => b.past(() => decal(b, 'w_kardes', 0, 0, 0.003, 2, 1)));
    b.at(41.8, r.h, 7.4, () => P.globe(b, 0.7, { power: 32 })); b.at(41.8, 0, 7.4, () => { P.debris(b, 60, 7.6, 7.4); b.now(() => P.papers(b, 8, 6, 6)); }); for (const x of [39.8, 43.6]) b.at(x, 3.05, 11.42, Math.PI, () => { for (const s of [-1, 1]) b.at(s * 0.62, 0, 0, () => P.curtain(b, 0.55, 2.2)); });
    b.anchor('cocukIc', 41.8, 0, 5); b.anchor('cocukKose', 44.8, 0, 10.8);
  });
  into('k2', () => {
    b.at(14, 0, 2.88, Math.PI, () => P.bench(b, 1.6)); b.at(8.2, 0, 2.5, 1.45, () => P.gurney(b, { body: true })); b.at(44.4, 0, 2.2, 2.2, () => { P.shelfUnit(b, 1.2, 1.9, 0.4, { n: 4 }); }); b.at(1, 0, 0.9, 0.6, () => { P.crate(b, 0.8, 0.6, 0.6); });
    b.at(45.996, 1.75, 1.6, -Math.PI / 2, () => b.past(() => decal(b, 'w_41', 0, 0, 0.003, 1.4, 1.4))); b.past(() => b.set({ mat: 'wool', col: [0.12, 0.18, 0.36] }, () => b.quad([1, 0.006, 2.2], [44, 0, 0], [0, 0, -1.2], { den: 6 }))); b.anchor('k2w', 2.4, 0, 1.6); b.anchor('k2e', 43, 0, 1.6);
  });
  into('ameliyat', (r) => {
    b.at(4.3, 0, 7.6, 0, () => P.opTable(b)); b.at(4.3, r.h, 7.6, () => P.opLamp(b));
    b.at(8.35, 0, 6.2, -Math.PI / 2, () => P.cabinet(b, 1.1, 1.95, 0.42)); b.at(8.35, 0, 8.6, -Math.PI / 2, () => P.cabinet(b, 1.1, 1.95, 0.42, { broken: true })); b.at(0.3, 0, 5, Math.PI / 2, () => P.sink(b)); b.at(0.3, 0, 5.9, Math.PI / 2, () => P.sink(b));
    b.at(3.0, 0, 7.2, 0.2, () => { b.set({ mat: 'metal', col: [0.8, 0.82, 0.82] }, () => { for (const x of [-0.24, 0.24]) for (const z of [-0.32, 0.32]) b.cyl([x, 0, z], [x, 0.88, z], 0.01, 7); b.rbox(0, 0.88, 0, 0.52, 0.014, 0.7, 0.004); b.rbox(0, 0.35, 0, 0.52, 0.014, 0.7, 0.004); for (let i = 0; i < 9; i++) b.at(-0.16 + (i % 5) * 0.08, 0.895, -0.18 + Math.floor(i / 5) * 0.24, R.r(-0.2, 0.2), () => { b.cyl([0, 0, -0.08], [0, 0, 0.03], 0.0035, 5); b.surf((u, v) => [(u - 0.5) * 0.012 * (1.2 - v), 0.001, 0.03 + v * 0.05], 1, 3, { flip: true }); }); }); b.solid(0, 0.45, 0, 0.54, 0.9, 0.72); });
    b.at(3.15, 0.89, 7.0, 0.5, () => b.dyn('film2', 0, 0, 0, 0, () => { flatDecal(b, 'x2', 0, 0.006, 0, 0.22, 0.28, 0, { col: [0.9, 1, 1.1] }); b.item('film2', 0, 0.03, 0, { type: 'pick', r: 0.35 }); }));
    b.at(5.6, 0, 9.9, 0, () => b.set({ mat: 'iron', col: [0.3, 0.42, 0.4] }, () => { for (const x of [0, 0.28]) b.at(x, 0, 0, () => b.lathe([[0, 0.02], [0.11, 0.02], [0.115, 0.06], [0.115, 1.1], [0.08, 1.22], [0.03, 1.27], [0.03, 1.36], [0, 1.36]], 18)); b.solid(0.14, 0.7, 0, 0.55, 1.4, 0.26); }));
    b.at(4.3, 0, 7.5, () => P.debris(b, 60, 8, 7)); b.now(() => { flatDecal(b, 'st_spot', 4.6, 0.005, 8.4, 1.5, 1.5, 0.3, { mat: 'stain', col: [0.35, 0.05, 0.03] }); }); b.anchor('ameliyatIc', 4.3, 0, 5); b.anchor('ameliyatTavan', 4.3, 3.3, 10.4);
  });
  into('rontgen', (r) => {
    b.at(9.6, 0, 9.3, 0.0, () => { // röntgen cihazı
      b.set({ mat: 'enamel', col: [0.75, 0.8, 0.76] }, () => { b.rbox(0, 0.06, 0, 0.7, 0.12, 0.9, 0.02); b.rbox(0, 1.1, -0.3, 0.14, 2.1, 0.12, 0.02); b.rbox(0, 1.45, 0.0, 0.3, 0.28, 0.6, 0.04); b.rbox(1.35, 1.3, 0, 0.05, 0.7, 0.6, 0.02); b.rbox(1.35, 0.5, 0, 0.1, 1.0, 0.12, 0.02); b.rbox(1.35, 0.04, 0, 0.6, 0.08, 0.6, 0.02); }); b.set({ mat: 'metal', col: [0.7, 0.7, 0.72] }, () => { b.at(0.2, 1.45, 0, { rz: -1.571 }, () => b.lathe([[0.1, 0], [0.1, 0.18], [0.06, 0.26], [0, 0.26]], 18)); b.tube([[0, 1.55, -0.2], [0, 2.4, -0.2], [0, 2.7, 0.3], [0, 3.35, 0.3]], 0.02, 8); }); b.solid(0, 1, 0, 0.7, 2, 0.9); b.solid(1.35, 0.8, 0, 0.6, 1.6, 0.6); });
    // ışıklı film panosu
    b.at(13.99, 1.6, 7, -Math.PI / 2, () => { b.set({ mat: 'enamel', col: [0.6, 0.64, 0.62] }, () => { for (const s of [-1, 1]) { b.rbox(0, s * 0.27, 0.05, 1.4, 0.05, 0.11, 0.008); b.rbox(s * 0.68, 0, 0.05, 0.05, 0.55, 0.11, 0.008); } for (const x of [-0.22, 0.22]) b.rbox(x, 0, 0.1, 0.02, 0.5, 0.015, 0.003); }); b.set({ mat: 'emisx', col: [0.8, 0.95, 1] }, () => b.quad([-0.66, -0.25, 0.085], [1.32, 0, 0], [0, 0.5, 0], { vtx: true })); b.item('pano_film', 0, 0, 0.12, { type: 'use', r: 0.7 }); for (const x of [-0.44, 0, 0.44]) b.light(x, 0, 0.16, 'aux', 5, { r: 0.12 }); for (let i = 0; i < 3; i++) b.dyn('slot' + i, -0.44 + i * 0.44, 0, 0.095, 0, () => decal(b, 'x' + (i + 1), 0, 0, 0, 0.38, 0.46, { mat: 'film' }), { hidden: true }); });
    b.at(12.6, 0, 4.1, Math.PI, () => 0); b.at(9.4, 0, 5.2, Math.PI / 2, () => { P.desk(b, 1.3, 0.65); b.at(-0.3, 0.784, 0, 0.3, () => P.books(b, 3)); b.dyn('film1', 0.2, 0.787, 0.05, 0.4, () => { flatDecal(b, 'x1', 0, 0.004, 0, 0.22, 0.28, 0, { col: [0.9, 1, 1.1] }); b.item('film1', 0, 0.03, 0, { type: 'pick', r: 0.35 }); }); }); b.at(10.2, 0, 5.3, -1.9, () => P.chair(b));
    b.at(11.4, r.h, 6.5, () => P.pendant(b, 0.8, { power: 24 })); b.at(11.4, 0, 7, () => { P.debris(b, 40, 5, 6.5); b.now(() => P.papers(b, 7, 4, 5)); });
  });
  into('karanlik', (r) => {
    b.at(18.4, 0, 5.8, -Math.PI / 2, () => { P.table(b, 2.4, 0.65); for (let i = 0; i < 3; i++) b.at(-0.75 + i * 0.6, 0.764, 0, () => { b.set({ mat: 'enamel', col: [0.85, 0.3, 0.25] }, () => { for (const s of [-1, 1]) { b.rbox(0, 0.035, s * 0.19, 0.46, 0.07, 0.012, 0.004); b.rbox(s * 0.23, 0.035, 0, 0.012, 0.07, 0.38, 0.004); } b.box(0, 0.004, 0, 0.45, 0.008, 0.37, { vtx: true }); }); b.set({ mat: 'water', col: [0.08, 0.05, 0.03] }, () => b.quad([-0.22, 0.04, 0.18], [0.44, 0, 0], [0, 0, -0.36], { vtx: true })); }); b.dyn('film3', 0.42, 0.82, 0.03, 0.3, () => { flatDecal(b, 'x3', 0, 0, 0, 0.22, 0.28, 0, { col: [0.9, 1, 1.1] }); b.item('film3', 0, 0.03, 0, { type: 'pick', r: 0.35 }); }); });
    b.at(14.45, 0, 5.2, Math.PI / 2, () => P.shelfUnit(b, 1.2, 2.2, 0.36, { n: 5 })); for (let i = 0; i < 9; i++) b.at(14.45, 0.55 + (i % 3) * 0.41, 6.4 + (i * 0.17) % 1, () => 0);
    b.set({ mat: 'iron', col: [0.5, 0.5, 0.5] }, () => b.tube([[14.3, 2.1, 7], [16.5, 2.02, 7], [18.7, 2.1, 7]], 0.002, 4)); for (let i = 0; i < 7; i++) b.at(15.0 + i * 0.5, 1.88, 7, { ry: R.r(-0.5, 0.5), rz: R.r(-0.06, 0.06) }, () => { b.set({ mat: 'wood', col: [0.9, 0.75, 0.55] }, () => b.box(0, 0.15, 0, 0.012, 0.05, 0.012, { vtx: true })); decal(b, 'x' + (1 + i % 3), 0, 0, 0.001, 0.21, 0.27, { mat: 'film' }); b.at(0, 0, 0, Math.PI, () => decal(b, 'x' + (1 + i % 3), 0, 0, 0.001, 0.21, 0.27, { mat: 'film' })); });
    b.at(16.5, r.h, 5.8, () => { P.pendant(b, 0.7, { power: 0.001, ecol: [1, 0.06, 0.02], col: [0.4, 0.1, 0.08] }); b.light(0, -0.85, 0, 'aux', 16, { r: 0.05, down: true }); });
    b.at(16.5, 0, 5.8, () => P.debris(b, 26, 4, 4));
  });
  into('hemsire', (r) => {
    b.at(25.75, 0, 8.4, 0, () => P.bed(b, { body: false, nowBlanket: true })); b.at(30.1, 0, 7.6, -Math.PI / 2, () => { P.desk(b, 1.3, 0.62); b.at(0.4, 0.784, -0.05, -0.2, () => { b.set({ mat: 'wood', col: [0.55, 0.38, 0.28] }, () => b.rbox(0, 0.13, 0, 0.42, 0.26, 0.2, 0.03)); b.set({ mat: 'wool', col: [0.8, 0.7, 0.5] }, () => b.quad([-0.18, 0.05, 0.102], [0.2, 0, 0], [0, 0.17, 0], { vtx: true })); decal(b, 'dial', 0.115, 0.15, 0.103, 0.15, 0.08); b.set({ mat: 'metal', col: [0.8, 0.7, 0.5] }, () => { for (const x of [0.07, 0.16]) b.at(x, 0.065, 0.1, { rx: 1.571 }, () => b.cyl([0, 0, 0], [0, 0.02, 0], 0.018, 12)); }); b.item('radyo', 0, 0.13, 0.1, { type: 'use', r: 0.3 }); }); b.at(-0.2, 0.785, 0.02, 0.15, () => { b.set({ mat: 'leather', col: [0.35, 0.22, 0.2] }, () => b.rbox(0, 0.012, 0, 0.3, 0.02, 0.21, 0.004)); flatDecal(b, 'book', 0, 0.0232, 0, 0.29, 0.2); b.item('d_gunluk', 0, 0.05, 0, { type: 'doc', r: 0.3 }); }); b.at(-0.5, 0.784, -0.1, () => { b.set({ mat: 'glass', col: [0.95, 0.95, 0.9] }, () => b.lathe([[0.018, 0], [0.026, 0.01], [0.02, 0.04], [0.027, 0.085]], 14)); b.set({ mat: 'enamel', col: [0.95, 0.9, 0.9] }, () => b.lathe([[0.02, 0], [0.055, 0.008], [0.057, 0.01], [0.02, 0.004]], 16)); }); });
    b.at(29.4, 0, 7.4, 1.8, () => P.chair(b)); b.at(25.5, 0, 5.4, Math.PI / 2, () => { b.set({ mat: 'wood', col: [0.55, 0.42, 0.34] }, () => { b.rbox(0, 1, 0, 1.1, 2, 0.55, 0.012); for (const s of [-1, 1]) b.rbox(s * 0.27, 1.02, 0.285, 0.51, 1.84, 0.02, 0.008); }); b.set({ mat: 'metal', col: [0.75, 0.6, 0.35] }, () => { for (const s of [-1, 1]) b.ball(s * 0.05, 1.0, 0.305, 0.014, 8); }); b.solid(0, 1, 0, 1.1, 2, 0.6); }); b.at(29.7, 0, 4.2, -0.6, () => P.stove(b));
    b.at(30.496, 1.75, 5.6, -Math.PI / 2, () => decal(b, 'takvim', 0, 0, 0.002, 0.32, 0.455)); level.frame(30.496, 1.8, 7.6, -Math.PI / 2, 'photo_ekip', 0.45, 0.33);
    b.at(30.49, 2.1, 6.6, -Math.PI / 2, () => { b.at(0, 0, 0.005, { rx: Math.PI / 2 }, () => { b.set({ mat: 'enamel', col: [0.05, 0.12, 0.6] }, () => b.lathe([[0.055, 0], [0.05, 0.012], [0, 0.014]], 20)); b.set({ mat: 'enamel' }, () => b.lathe([[0.034, 0.013], [0.03, 0.016], [0, 0.0165]], 18)); b.set({ mat: 'enamel', col: [0.2, 0.5, 0.9] }, () => b.lathe([[0.022, 0.0165], [0.018, 0.018], [0, 0.0185]], 16)); b.set({ mat: 'dark' }, () => b.lathe([[0.01, 0.0185], [0.008, 0.0195], [0, 0.02]], 12)); }); });
    b.at(27.8, r.h, 6.5, () => P.globe(b, 0.7, { power: 28 })); b.at(27.8, 0, 6.5, () => P.debris(b, 24, 5, 5)); b.at(27.8, 3.05, 9.42, Math.PI, () => { for (const s of [-1, 1]) b.at(s * 0.6, 0, 0, () => P.curtain(b, 0.55, 2.3)); }); b.anchor('hemsireIc', 28.4, 0, 5.4);
    b.dyn('key_leyla', 29.95, 0.79, 6.95, 0.3, () => { b.set({ mat: 'metal', col: [0.7, 0.7, 0.7] }, () => { b.surf((u, v) => { const a = u * 6.283, c = v * 6.283, q = 0.017 + Math.cos(c) * 0.003; return [Math.sin(a) * q - 0.045, Math.sin(c) * 0.003 + 0.003, Math.cos(a) * q]; }, 14, 5, { wrapU: true }); b.cyl([-0.028, 0.003, 0], [0.04, 0.003, 0], 0.003, 6); b.box(0.032, 0.003, 0.009, 0.012, 0.004, 0.016, { vtx: true }); }); b.item('key_leyla', 0, 0.02, 0, { type: 'pick', r: 0.25 }); });
  });
  into('leyla', (r) => {
    b.at(33.8, 0, 8.6, Math.PI, () => { P.bed(b, { child: true, body: false }); b.set({ mat: 'metal', col: [0.8, 0.8, 0.8] }, () => { for (const x of [-0.42, 0.42]) for (const z of [-0.78, 0.2]) b.cyl([x, 0, z], [x, 1.9, z], 0.009, 6); for (const x of [-0.42, 0.42]) b.cyl([x, 1.9, -0.78], [x, 1.9, 0.2], 0.007, 6); for (const z of [-0.78, 0.2]) b.cyl([-0.42, 1.9, z], [0.42, 1.9, z], 0.007, 6); }); b.set({ mat: 'gauze', col: [0.75, 0.72, 0.66] }, () => { const f = (s) => (u, v) => { const t = v, x = s * (0.43 + 0.05 * (1 - t) * vnoise(u * 9, t * 3)), z = -0.78 + u * 0.98; return [x + Math.sin(u * 40) * 0.012, 0.75 + t * 1.15, z]; }; for (const s of [-1, 1]) for (const fl of [false, true]) b.surf(f(s), 26, 10, { flip: fl }); }); b.item('yatakL', 0, 0.7, 0, { type: 'use', r: 0.6 }); });
    b.at(31.4, 0, 8.8, 0, () => P.nightstand(b)); b.at(31.4, 0.79, 8.75, 0.3, () => { b.set({ mat: 'files', col: [0.92, 0.86, 0.72] }, () => b.rbox(0, 0.004, 0, 0.16, 0.007, 0.22, 0.002)); flatDecal(b, 'doc5', 0, 0.0082, 0, 0.155, 0.215); b.item('d_leyla', 0, 0.03, 0, { type: 'doc', r: 0.3 }); });
    b.set({ mat: 'iron', col: [0.35, 0.35, 0.35] }, () => { for (let i = 0; i <= 11; i++) b.cyl([33.05 + i * 0.136, 0.9, 9.97], [33.05 + i * 0.136, 3.0, 9.97], 0.011, 7); for (const y of [1.1, 2.0, 2.8]) b.box(33.8, y, 9.97, 1.6, 0.03, 0.012, { vtx: true }); });
    for (let i = 0; i < 26; i++) b.at(30.704, R.r(0.5, 3.1), R.r(3.9, 9.6), { ry: Math.PI / 2, rz: 0 }, () => decal(b, 'w_ok', 0, 0, 0.002 + i * 0.00005, 0.5, 0.5)); for (let i = 0; i < 20; i++) b.at(36.996, R.r(0.5, 3.1), R.r(3.9, 9.6), { ry: -Math.PI / 2 }, () => decal(b, 'w_ok', 0, 0, 0.002 + i * 0.00005, 0.5, 0.5));
    b.at(35.8, 0, 5.2, -2.3, () => { b.at(0, 0, 0, { s: 0.7 }, () => P.chair(b, { col: [0.7, 0.4, 0.35] })); b.set({ mat: 'linen', col: [0.9, 0.8, 0.72] }, () => { b.at(0, 0.33, 0, () => { b.ball(0, 0.12, 0, 0.055, 12, 1.4); b.ball(0, 0.25, 0.01, 0.05, 14); for (const s of [-1, 1]) { b.cyl([s * 0.05, 0.16, 0], [s * 0.1, 0.05, 0.05], 0.016, 7); b.cyl([s * 0.03, 0.05, 0], [s * 0.035, 0.03, 0.13], 0.018, 7); } }); }); b.set({ mat: 'wool', col: [0.12, 0.08, 0.06] }, () => b.at(0, 0.6, -0.01, () => b.surf((u, v) => { const a = u * 6.283, q = 0.056 * Math.sin(Math.min(1, v + 0.05) * 1.9), cut = Math.cos(a) > 0.3 ? 0.5 : 1; return [Math.sin(a) * q, 0.04 - v * 0.12 * cut, Math.cos(a) * q]; }, 16, 6, { wrapU: true, flip: true }))); });
    b.at(33.8, r.h, 6.4, () => P.globe(b, 0.6, { power: 28 })); b.at(33.8, 0, 6.5, () => { P.debris(b, 40, 6, 6); b.now(() => P.papers(b, 9, 5, 4)); }); b.anchor('leylaIc', 33.8, 0, 5.2);
  });
  into('veranda', (r) => {
    b.set({ mat: 'wood', col: [0.9, 0.85, 0.78] }, () => { for (let x = 26.1; x <= 46; x += 3.316) { b.rbox(x, 1.6, -4.85, 0.16, 3.2, 0.16, 0.012); b.at(x, 2.75, -4.55, { rx: 0.785 }, () => b.rbox(0, 0, 0, 0.09, 0.85, 0.09, 0.01)); } b.rbox(36, 3.08, -4.85, 20, 0.2, 0.2, 0.012); b.rbox(36, 1.02, -4.85, 20, 0.06, 0.12, 0.012); for (let x = 26.3; x < 45.9; x += 0.16) b.rbox(x, 0.55, -4.85, 0.035, 0.88, 0.035, 0.006); });
    b.solid(36, 0.6, -4.9, 20, 1.2, 0.2, { ph: 0, see: true }); b.solid(25.9, 1.6, -2.6, 0.2, 3.2, 4.8, { ph: 0 }); b.solid(46.1, 1.6, -2.6, 0.2, 3.2, 4.8, { ph: 0 });
    b.set({ mat: 'wood', col: [0.8, 0.75, 0.7] }, () => { b.quad([26, 0, -0.3], [0, 0, -4.7], [0, 3.2, 0], {}); b.quad([46, 0, -5], [0, 0, 4.7], [0, 3.2, 0], {}); });
    for (let i = 0; i < 9; i++) b.at(27.6 + i * 2.1, 0, -2.6, Math.PI + R.r(-0.05, 0.05), () => P.deckChair(b, { blanket: i % 2 === 0 || i === 5 }));
    b.set({ mat: 'snow' }, () => b.surf((u, v) => { const x = 26 + u * 20, z = -5 + v * 1.9; return [x, 0.16 * Math.pow(1 - v, 1.6) * (0.5 + fbm(x * 1.1, z)) + 0.002 - (v > 0.97 ? 0.01 : 0), z]; }, 120, 14, { flip: true })); b.set({ mat: 'snow' }, () => b.surf((u, v) => { const x = 26 + u * 20, a = v * Math.PI; return [x, 1.05 + Math.sin(a) * 0.05 * (0.7 + 0.5 * vnoise(x * 3)), -4.85 - Math.cos(a) * 0.075]; }, 100, 6, { flip: true }));
    windows.push({ o: [26, 8.3, -4.9], u: [46, 8.3, -4.9], v: [26, 11.0, -4.9], room: 'veranda' }); for (const x of [29.4, 36, 42.6]) b.at(x, r.h, -2.4, () => P.pendant(b, 0.45, { power: 24 }));
    b.anchor('verandaIc', 36.5, 0, -1.1, Math.PI); b.anchor('verandaKoltuk', 40.2, 0, -2.6);
  });
  into('kb', (r) => {
    P.pipeRun(b, [[2.05, 2.55, 0.25], [45.95, 2.55, 0.25]], 0.09, [0.6, 0.56, 0.5], 2.2); P.pipeRun(b, [[2.05, 2.62, 0.52], [18, 2.62, 0.52], [18, 2.62, 1.1], [45.95, 2.62, 1.1]], 0.05, [0.65, 0.4, 0.3], 1.9); P.pipeRun(b, [[2.05, 2.3, 0.16], [45.95, 2.3, 0.16]], 0.035, [0.75, 0.7, 0.6], 2.6);
    for (const x of [9, 19, 31]) P.pipeRun(b, [[x, 2.3, 0.16], [x, 0, 0.16]], 0.035, [0.7, 0.65, 0.55], 1.1);
    for (const x of [6, 14, 26, 38]) b.at(x, r.h, 1.9, () => P.pendant(b, 0.45, { power: 18, tilt: R.r(-0.1, 0.1) }));
    for (let x = 4; x < 45; x += 3) b.at(x, 0, 1.7, () => P.debris(b, 20, 3, 2.8, { g: 0.6 })); for (let i = 0; i < 9; i++) b.set({ mat: 'puddle' }, () => { const x = 4 + i * 4.9 + R.r(-1, 1), z = R.r(1.2, 2.4), sd = R.r(0, 9), k = R.r(0.5, 1); b.surf((u, v) => { const a = u * 6.283, q = v * k * (0.6 + 0.8 * vnoise(Math.sin(a) * 1.7 + sd, Math.cos(a) * 1.7)); return [x + Math.sin(a) * q * 1.6, 0.004, z + Math.cos(a) * q * 0.8]; }, 30, 3, { wrapU: true }); });
    b.at(43.4, 0, 2.6, 0.1, () => { P.crate(b, 0.9, 0.7, 0.7); b.at(0.1, 0.7, 0, 0.3, () => P.crate(b, 0.6, 0.45, 0.5)); }); b.dyn('wheelb', 40.6, 0, 1.3, -1.2, () => P.wheelchair(b));
    b.at(2.0, 1.25, 1.7, Math.PI / 2, () => { P.pipeRun(b, [[0, 1.3, 0.12], [0, -1.25, 0.12]], 0.05, [0.6, 0.5, 0.4], 0.8); b.dyn('vana1', 0, 0, 0.26, 0, () => { P.valveWheel(b, 0.15); b.item('vana1', 0, 0, 0, { type: 'use', r: 0.45 }); }); });
    b.anchor('kbw', 3.4, 0, 1.6); b.anchor('kbe', 42, 0, 1.6); b.at(45.996, 1.5, 1.6, -Math.PI / 2, () => b.past(() => decal(b, 'w_alma', 0, 0, 0.003, 2, 1)));
  });
  into('morg', (r) => {
    b.at(2.0, 0, 7.4, Math.PI / 2, () => { // çekmeceler
      b.set({ mat: 'metal', col: [0.62, 0.65, 0.65] }, () => { b.rbox(0, 1.12, 0.02, 4.3, 2.2, 0.06, 0.01); });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = -1.7 + i * 0.85, y = 0.42 + j * 0.7; const door = () => { b.set({ mat: 'metal', col: [0.72, 0.75, 0.75] }, () => { b.rbox(0, 0, 0.03, 0.78, 0.62, 0.05, 0.015); b.tube([[-0.12, -0.12, 0.05], [-0.12, -0.12, 0.09], [0.12, -0.12, 0.09], [0.12, -0.12, 0.05]], 0.01, 7, { bend: 0.02 }); }); decal(b, 'label', 0, 0.14, 0.057, 0.16, 0.08); }; if (i === 3 && j === 1) b.dyn('cekmeceM', x, y, 0.05, 0, () => { door(); b.set({ mat: 'metal', col: [0.7, 0.72, 0.72] }, () => b.box(0, -0.22, -0.98, 0.66, 0.02, 1.95, { vtx: true })); b.past(() => b.at(0, 0, -1, () => P.coveredBody(b, 0.62, 1.8, -0.2, 3))); b.item('cekmeceM', 0, 0, 0.08, { type: 'use', r: 0.4 }); }); else b.at(x, y, 0.05, () => door()); }
      b.solid(0, 1.1, 0, 4.3, 2.2, 0.2);
    });
    b.at(7, 0, 7.6, Math.PI / 2, () => { b.set({ mat: 'enamel', col: [0.9, 0.92, 0.9] }, () => { b.lathe([[0.3, 0], [0.26, 0.05], [0.16, 0.1], [0.16, 0.72], [0.24, 0.8]], 18); b.rbox(0, 0.84, 0, 0.8, 0.07, 2.1, 0.03); }); b.past(() => P.coveredBody(b, 0.66, 1.9, 0.89, 21)); b.solid(0, 0.45, 0, 0.82, 0.9, 2.1); }); b.at(10.6, 0, 6, -Math.PI / 2, () => { P.sink(b); }); b.at(10.6, 0, 8.6, -Math.PI / 2, () => P.cabinet(b, 1.0, 1.85, 0.4));
    b.at(7, r.h, 7.6, () => P.pendant(b, 0.55, { power: 26 })); b.at(6.5, 0, 7, () => P.debris(b, 40, 8, 7)); b.set({ mat: 'metal', col: [0.4, 0.4, 0.4] }, () => b.at(7, 0.004, 5.9, () => { b.lathe([[0.12, 0], [0.12, 0.004], [0, 0.004]], 16); })); b.anchor('morgIc', 6.5, 0, 5);
  });
  into('kazan', (r) => {
    for (const [i, x] of [13.1, 16.9].entries()) b.at(x, 0, 10.6, 0, () => {
      b.set({ mat: 'brick' }, () => { b.rbox(0, 0.25, 0, 1.9, 0.5, 3.8, 0.02); }); b.set({ mat: 'iron', col: [0.36, 0.36, 0.36] }, () => { b.at(0, 1.3, 1.85, { rx: -Math.PI / 2 }, () => b.lathe([[0, 0], [0.7, 0], [0.88, 0.06], [0.88, 3.6], [0.7, 3.7], [0, 3.72]], 30)); for (const z of [-1.2, 0, 1.2]) b.at(0, 1.3, z, { rx: -Math.PI / 2 }, () => b.lathe([[0.88, -0.03], [0.905, -0.03], [0.905, 0.03], [0.88, 0.03]], 30)); b.rbox(0, 1.05, -1.9, 0.62, 0.5, 0.08, 0.02); b.rbox(0, 1.75, -1.89, 0.3, 0.2, 0.05, 0.02); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; b.ball(Math.sin(a) * 0.78, 1.3 + Math.cos(a) * 0.78, -1.87, 0.022, 6); } });
      b.set({ mat: 'emisx', col: i ? [1, 0.32, 0.06] : [0.02, 0.01, 0.005] }, () => { for (let k = 0; k < 4; k++) b.box(0, 0.92 + k * 0.08, -1.945, 0.46, 0.022, 0.012, { vtx: true }); }); if (i) b.light(0, 1.05, -2.1, 'aux', 26, { r: 0.18 }); b.solid(0, 1.1, 0, 1.9, 2.3, 3.8);
      b.at(0.35, 1.95, -1.9, 0, () => { b.set({ mat: 'metal', col: [0.8, 0.65, 0.35] }, () => b.at(0, 0, -0.02, { rx: -Math.PI / 2 }, () => b.lathe([[0.1, 0], [0.1, 0.05], [0.085, 0.05]], 20))); b.at(0, 0, -0.06, Math.PI, () => decal(b, 'gauge', 0, 0, 0, 0.17, 0.17)); }); P.pipeRun(b, [[0, 2.15, 0.6], [0, 2.6, 0.6], [i ? -1.5 : 1.5, 2.6, 0.6], [i ? -1.5 : 1.5, 2.6, -7]], 0.08, [0.6, 0.55, 0.5]);
    });
    b.at(18.8, 1.25, 6, -Math.PI / 2, () => { P.pipeRun(b, [[0, 1.4, 0.14], [0, -1.25, 0.14]], 0.05, [0.6, 0.5, 0.4], 0.8); b.dyn('vana2', 0, 0, 0.28, 0, () => { P.valveWheel(b, 0.15); b.item('vana2', 0, 0, 0, { type: 'use', r: 0.45 }); }); });
    b.set({ mat: 'coal' }, () => { b.surf((u, v) => { const x = 11.25 + u * 1.9, z = 4.2 + v * 2.6; return [x, 0.75 * Math.exp(-Math.pow(u * 1.5, 2) - Math.pow((v - 0.5) * 2.4, 2)) * (0.8 + 0.4 * fbm(x * 5, z * 5)) - 0.03, z]; }, 34, 40, { su: 1.9, sv: 2.6, flip: true }); for (let i = 0; i < 70; i++) { const x = 11.35 + Math.abs(R() - R()) * 2.1, z = R.r(4, 7), s = R.r(0.04, 0.13); b.at(x, 0.75 * Math.exp(-Math.pow((x - 11.25) / 1.9 * 1.5, 2) - Math.pow(((z - 4.2) / 2.6 - 0.5) * 2.4, 2)) * 0.95, z, { ry: R.r(0, 6), rx: R.r(0, 6) }, () => P.rock(b, s, s * 0.8, s, R)); } }); b.solid(11.9, 0.3, 5.5, 1.2, 0.7, 2.2);
    b.at(15, r.h, 6, () => P.pendant(b, 0.45, { power: 20 })); b.at(15, 0, 6, () => P.debris(b, 30, 6, 4)); b.anchor('kazanIc', 15, 0, 5);
  });
  into('depo', (r) => {
    b.at(25.6, 0, 5.2, Math.PI / 2, () => P.shelfUnit(b, 1.5, 2.3, 0.45, { n: 5 })); b.at(25.6, 0, 7, Math.PI / 2, () => P.shelfUnit(b, 1.5, 2.3, 0.45, { n: 5 }));
    for (const [x, z, w, h, d, ry] of [[29.9, 10.2, 0.9, 0.8, 0.8, 0.1], [28.8, 10.3, 0.8, 0.6, 0.7, -0.15], [30.3, 9.1, 0.7, 0.55, 0.7, 0.3]]) b.at(x, 0, z, ry, () => { P.crate(b, w, h, d); if (h > 0.7) b.at(0.05, h, 0, 0.35, () => P.crate(b, 0.6, 0.45, 0.5)); });
    b.at(30.4, 0, 5.6, -Math.PI / 2, () => { P.table(b, 1.6, 0.6); for (let i = 0; i < 22; i++) b.at(R.r(-0.7, 0.7), 0.764, R.r(-0.22, 0.22), R.r(0, 6), () => P.vial(b, 0.022, R.r(0.1, 0.17))); }); for (const [x, z] of [[27, 10.4], [26.3, 10.2]]) b.at(x, 0, z, () => { b.set({ mat: 'iron', col: [0.55, 0.3, 0.2] }, () => b.lathe([[0, 0], [0.29, 0], [0.3, 0.02], [0.29, 0.3], [0.305, 0.31], [0.29, 0.33], [0.29, 0.58], [0.305, 0.59], [0.29, 0.6], [0.3, 0.88], [0.27, 0.88], [0.27, 0.86], [0, 0.86]], 24)); b.solid(0, 0.44, 0, 0.6, 0.88, 0.6); });
    b.at(31.0, 1.25, 8.2, -Math.PI / 2, () => { P.pipeRun(b, [[0, 1.4, 0.14], [0, -1.25, 0.14]], 0.05, [0.6, 0.5, 0.4], 0.8); b.dyn('vana3', 0, 0, 0.28, 0, () => { P.valveWheel(b, 0.15); b.item('vana3', 0, 0, 0, { type: 'use', r: 0.45 }); }); });
    b.at(28, r.h, 7, () => P.pendant(b, 0.5, { power: 22 })); b.at(28, 0, 7, () => P.debris(b, 40, 5, 6)); b.anchor('depoIc', 28, 0, 5);
  });
  into('nefeslik', (r) => {
    // giriş sahanlığı ve merdiven
    b.at(0, 3, 0, () => { b.set({ mat: 'terrazzo' }, () => { b.quad([31.2, 0, 6.1], [4.0, 0, 0], [0, 0, -2.6], { den: 16 }); b.quad([31.2, -0.25, 6.1], [4, 0, 0], [0, 0.25, 0], { min: 0.05 }); b.quad([35.2, -0.25, 6.1], [0, 0, -2.6], [0, 0.25, 0], { min: 0.05 }); }); b.set({ mat: 'concrete' }, () => b.quad([31.2, -0.25, 3.5], [4, 0, 0], [0, 0, 2.6], { den: 9 })); floors.push({ x0: 31.2, x1: 35.2, z0: 3.4, z1: 6.1, y: -3.6, room: 'nefeslik' }); b.solid(33.2, -0.15, 4.8, 4, 0.2, 2.6, { ph: 0, id: 'slab' });
      b.set({ mat: 'iron', col: [0.35, 0.36, 0.36] }, () => { for (let x = 32.8; x <= 35.2; x += 0.15) b.cyl([x, 0, 6.05], [x, 0.95, 6.05], 0.008, 5, { open: true }); for (let z = 3.6; z <= 6.05; z += 0.15) b.cyl([35.15, 0, z], [35.15, 0.95, z], 0.008, 5, { open: true }); b.cyl([32.7, 0.96, 6.05], [35.15, 0.96, 6.05], 0.02, 8); b.cyl([35.15, 0.96, 3.5], [35.15, 0.96, 6.05], 0.02, 8); b.cyl([32.7, 0.96, 6.05], [32.7, 0, 6.05], 0.02, 8); }); b.solid(33.95, 0.5, 6.08, 2.5, 1, 0.08, { ph: 0, see: true }); b.solid(35.18, 0.5, 4.8, 0.08, 1, 2.6, { ph: 0, see: true }); });
    b.set({ mat: 'terrazzo', col: [0.95, 0.93, 0.9] }, () => { const n = 18; for (let i = 0; i < n; i++) { const z = 6.1 + i * 0.3, y = 3 - (i + 1) * (3 / n); b.quad([31.2, y, z + 0.3], [1.5, 0, 0], [0, 0, -0.32], { min: 0.02 }); b.quad([32.7, y, z + 0.3], [-1.5, 0, 0], [0, 0, 0], { min: 9 }); b.quad([31.2, y, z], [1.5, 0, 0], [0, 3 / n, 0], { min: 0.02 }); b.quad([32.7, 0, z + 0.3], [0, 0, -0.3], [0, y, 0], { vtx: true }); } });
    ramps.push({ x0: 31.2, x1: 32.7, z0: 6.1, z1: 11.5, zs: 6.1, ze: 11.5, y0: -3.6, y1: -6.6, room: 'nefeslik' }); b.set({ mat: 'iron', col: [0.35, 0.36, 0.36] }, () => { for (let i = 0; i <= 36; i++) b.cyl([32.68, 3 - i / 12, 6.1 + i * 0.15], [32.68, 3.95 - i / 12, 6.1 + i * 0.15], 0.008, 5, { open: true }); b.cyl([32.68, 3.96, 6.1], [32.68, 0.96, 11.5], 0.02, 8); }); b.solid(32.69, 1.7, 8.8, 0.06, 3.6, 5.4, { ph: 0, see: true, id: 'rail' });
    // nefes makinesi
    b.at(40.4, 0, 14.2, 0, () => {
      b.set({ mat: 'iron', col: [0.34, 0.38, 0.36] }, () => { b.rbox(0, 0.3, 0, 4.6, 0.6, 2.6, 0.03); for (const s of [-1, 1]) { b.rbox(s * 2.1, 1.7, 0, 0.18, 2.4, 0.3, 0.02); } b.rbox(0, 2.95, 0, 4.6, 0.22, 0.4, 0.02); });
      b.dyn('koruk', 0, 0.62, 0, 0, () => b.set({ mat: 'leather', col: [0.55, 0.42, 0.36] }, () => b.surf((u, v) => { const a = u * 6.283, z = v * 18, q = 0.85 + 0.12 * (Math.abs((z % 1) - 0.5) * 2 - 0.5), p = (k) => Math.sign(k) * Math.pow(Math.abs(k), 0.6); return [p(Math.sin(a)) * q * 1.15, v * 1.5, p(Math.cos(a)) * q * 0.9]; }, 40, 72, { wrapU: true })), { anim: true });
      b.dyn('koruk_ust', 0, 2.12, 0, 0, () => { b.set({ mat: 'wood', col: [0.5, 0.38, 0.3] }, () => b.rbox(0, 0.05, 0, 2.3, 0.1, 1.9, 0.02)); b.set({ mat: 'metal', col: [0.8, 0.65, 0.38] }, () => { b.cyl([0, 0.1, 0], [0, 0.95, 0], 0.05, 14); }); });
      for (let i = 0; i < 13; i++) { const x = -1.9 + i * 0.316, hh = 2.0 + 1.5 * Math.pow(Math.abs(i - 6) / 6, 1.3); b.at(x, 0.6, 1.0, () => { b.set({ mat: 'metal', col: [0.8, 0.66, 0.4] }, () => { b.lathe([[0.03, 0], [0.09, 0.25], [0.09, hh], [0.075, hh], [0.075, hh - 0.1]], 16); }); b.set({ mat: 'dark' }, () => b.at(0, 0.36, 0.088, () => b.quad([-0.04, 0, 0], [0.08, 0, 0], [0, 0.06, 0], { vtx: true }))); }); }
      for (const s of [-1, 1]) b.at(s * 1.65, 0.6, -0.75, () => { b.set({ mat: 'metal', col: [0.75, 0.6, 0.35] }, () => { b.lathe([[0.26, 0], [0.26, 0.08], [0.2, 0.1]], 22); b.lathe([[0.2, 1.3], [0.26, 1.32], [0.26, 1.4], [0.05, 1.5], [0.04, 1.6]], 22); }); b.set({ mat: 'glass', col: [0.75, 0.9, 1] }, () => b.lathe([[0.2, 0.08], [0.2, 1.32]], 26)); b.set({ mat: 'emisx', col: [0.35, 0.6, 1] }, () => b.lathe([[0, 0.12], [0.07, 0.2], [0.05, 0.6], [0.09, 0.9], [0.04, 1.2], [0, 1.28]], 14)); b.light(0, 0.7, -0.32, 'aux', 20, { r: 0.12 }); P.pipeRun(b, [[0, 1.6, 0], [0, 2.7, 0], [s * 1.4, 3.4, 0.3], [s * 1.4, 5.8, 0.3]], 0.05, [1.4, 1.1, 0.7]); });
      b.solid(0, 1.6, 0.05, 4.7, 3.2, 2.7);
      b.dyn('kol', 2.55, 1.05, -0.9, 0, () => { b.set({ mat: 'iron', col: [0.6, 0.1, 0.07] }, () => { b.cyl([0, 0, 0], [0, 0.6, 0], 0.016, 8); b.ball(0, 0.63, 0, 0.035, 10); }); b.item('kol', 0, 0.45, 0, { type: 'use', r: 0.5 }); }); b.set({ mat: 'iron', col: [0.35, 0.38, 0.36] }, () => b.rbox(2.55, 0.52, -0.9, 0.2, 1.04, 0.3, 0.02)); b.solid(2.55, 0.6, -0.9, 0.26, 1.2, 0.36);
    });
    // tüp rafları: kırk nefes ve yüzlercesi
    const rack = (x, z, ry, w, lit) => b.at(x, 0, z, ry, () => { b.set({ mat: 'wood', col: [0.45, 0.34, 0.28] }, () => { for (const s of [-1, 1]) b.rbox(s * w / 2, 1.5, 0, 0.05, 3, 0.3, 0.008); for (let j = 0; j < 8; j++) b.rbox(0, 0.15 + j * 0.38, 0, w, 0.025, 0.28, 0.005); }); for (let j = 0; j < 7; j++) for (let i = 0; i < Math.floor(w / 0.12); i++) if (R.chance(0.8)) b.at(-w / 2 + 0.1 + i * 0.12, 0.164 + j * 0.38, R.r(-0.03, 0.05), R.r(0, 6), () => P.vial(b, 0.03, 0.2, lit && R.chance(0.05))); b.solid(0, 1.5, 0, w, 3, 0.32); });
    rack(37.4, 3.75, 0, 3.6, true); rack(41.4, 3.75, 0, 3.6, true); rack(44.6, 3.75, 0, 2.2, false); rack(45.75, 7, -Math.PI / 2, 4, true); rack(45.75, 11.4, -Math.PI / 2, 4, true); rack(33.2, 17.75, Math.PI, 3.4, true); rack(31.45, 14.2, Math.PI / 2, 4, false);
    b.at(37.6, 0, 9.2, 2.7, () => { b.set({ mat: 'wood', col: [0.5, 0.37, 0.3] }, () => { b.rbox(0, 0.03, 0, 0.5, 0.06, 0.45, 0.01); b.rbox(0, 0.55, 0, 0.12, 1.0, 0.12, 0.02); b.at(0, 1.1, 0, { rx: 0.4 }, () => b.rbox(0, 0, 0, 0.7, 0.03, 0.5, 0.008)); }); b.at(0, 1.12, 0.01, { rx: 0.4 }, () => { b.set({ mat: 'leather', col: [0.3, 0.2, 0.18] }, () => b.rbox(0, 0.012, 0, 0.62, 0.02, 0.44, 0.004)); b.set({ mat: 'files', col: [0.9, 0.85, 0.7] }, () => b.rbox(0, 0.03, 0, 0.6, 0.02, 0.42, 0.004)); flatDecal(b, 'ledger', 0, 0.0415, 0, 0.59, 0.41); }); b.solid(0, 0.6, 0, 0.5, 1.2, 0.45); b.item('d_defter', 0, 1.2, 0, { type: 'doc', r: 0.5 }); });
    b.at(43.2, 0, 8.4, -2.5, () => { b.set({ mat: 'wood', col: [0.45, 0.33, 0.27] }, () => { for (const s of [-1, 1]) { b.rbox(s * 0.42, 1.0, 0, 0.06, 2.0, 0.06, 0.01); b.rbox(s * 0.42, 0.04, 0, 0.08, 0.08, 0.5, 0.01); } b.rbox(0, 1.05, -0.02, 0.76, 1.7, 0.03, 0.006); for (const y of [0.2, 1.9]) b.rbox(0, y, 0, 0.8, 0.07, 0.05, 0.01); }); b.set({ mat: 'mirror' }, () => b.quad([-0.36, 0.25, 0.0], [0.72, 0, 0], [0, 1.6, 0], { vtx: true, uv: [0, 0, 1, 1] })); b.solid(0, 1, 0, 0.9, 2, 0.3); b.item('ayna', 0, 1.3, 0.05, { type: 'use', r: 0.7 }); });
    b.at(38.6, r.h, 8, () => P.globe(b, 1.6, { power: 40, ppower: 90 })); b.at(42.4, r.h, 12, () => P.globe(b, 1.6, { power: 40, ppower: 90 })); b.at(38.6, 0, 11, () => { P.debris(b, 60, 12, 12); b.now(() => P.papers(b, 16, 9, 8)); });
    for (let i = 0; i < 40; i++) b.now(() => b.set({ mat: 'glass', col: [0.8, 0.92, 1] }, () => b.at(R.r(36, 44), 0.004, R.r(6, 11.5), { ry: R.r(0, 6), rx: R.r(-0.1, 0.1) }, () => b.surf((u, v) => [(u - 0.5) * 0.05 * (1 - v * 0.7), 0.002, v * 0.06], 1, 1, { flip: true }))));
    b.anchor('nefeslikUst', 33, 3, 4.6, 0); b.anchor('nefeslikOrta', 40, 0, 9.6); b.anchor('makine', 40.4, 0, 12);
  });

  // --- kayıp nefesler: yalnızca kuvars ışığında var olan yedi tüp ---
  const V = [['v1', 'muayene', 10.35, 0.766, 5.75, 'Halime'], ['v2', 'isik', 30.9, 0.0, 9.9, 'Cemil'], ['v3', 'banyo', 36.5, 0.2, 8.9, 'Nadire'], ['v4', 'cocuk', 38.6, 0.72, 9.9, 'Küçük Yusuf'], ['v5', 'kogus', 0.54, 0.785, 11.95, 'Sabiha'], ['v6', 'karanlik', 14.5, 0.0, 7.6, 'İlyas'], ['v7', 'morg', 10.55, 1.0, 6.0, 'Adsız kız']];
  for (const [id, room, x, y, z] of V) into(room, () => b.past(() => b.dyn(id, x, y, z, 0.3, () => { P.vial(b, 0.036, 0.22, true); b.item(id, 0, 0.12, 0, { type: 'vial', r: 0.35, ph: PAST }); }, { vial: true })));
  into('yemek', () => { // Leyla'nın yeri
    b.at(39.25, 0.763, 12.3, 0.4, () => { b.set({ mat: 'enamel', col: [0.95, 0.96, 1] }, () => b.lathe([[0.04, 0], [0.05, 0.004], [0.095, 0.035], [0.1, 0.036], [0.092, 0.033], [0.05, 0.01], [0, 0.009]], 18)); b.set({ mat: 'metal', col: [0.8, 0.8, 0.8] }, () => { b.cyl([0.14, 0.004, -0.06], [0.14, 0.004, 0.09], 0.004, 6); b.ball(0.14, 0.006, -0.08, 0.016, 8, 0.4); }); });
    b.dyn('key_bodrum', 39.5, 0.768, 12.05, 1.1, () => { b.set({ mat: 'iron', col: [0.8, 0.7, 0.6] }, () => { b.surf((u, v) => { const a = u * 6.283, c = v * 6.283, q = 0.024 + Math.cos(c) * 0.005; return [Math.sin(a) * q - 0.06, Math.sin(c) * 0.005 + 0.004, Math.cos(a) * q]; }, 16, 6, { wrapU: true }); b.cyl([-0.036, 0.005, 0], [0.07, 0.005, 0], 0.005, 7); b.box(0.055, 0.005, 0.014, 0.02, 0.006, 0.026, { vtx: true }); }); b.item('key_bodrum', 0, 0.03, 0, { type: 'pick', r: 0.35 }); });
  });
  level.vials = V.map((v) => ({ id: v[0], room: v[1], name: v[5] }));
  return level;
}

function P0lamp(b) { // taşınabilir kuvars lambası
  b.set({ mat: 'metal', col: [0.8, 0.78, 0.7] }, () => { b.at(0, 0.13, 0, { rx: Math.PI / 2 }, () => { b.lathe([[0, -0.1], [0.05, -0.095], [0.07, -0.06], [0.07, 0.03], [0.1, 0.09], [0.105, 0.1], [0.095, 0.1]], 24); b.lathe([[0.095, 0.1], [0.06, 0.03], [0, 0.0]], 24, { flip: true }); }); b.tube([[0, 0.19, -0.07], [0, 0.26, -0.05], [0, 0.26, 0.04], [0, 0.2, 0.04]], 0.009, 8, { bend: 0.03 }); });
  b.set({ mat: 'wood', col: [0.35, 0.25, 0.2] }, () => b.rbox(0, 0.03, -0.01, 0.14, 0.06, 0.16, 0.01)); b.set({ mat: 'emisx', col: [0.4, 0.3, 0.8] }, () => b.cyl([-0.03, 0.13, 0.05], [0.03, 0.13, 0.05], 0.012, 8));
}
export { rng, NOW, PAST };
