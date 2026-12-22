// Çarpışma, zemin, ışın, oda/kapı görünürlüğü ve yol bulma
import * as THREE from './three.module.min.js';
import { ROOMS, DOORS, FY } from './level.js';
import { NOW, PAST } from './build.js';

const CELL = 2;
export class World {
  constructor(level) {
    this.level = level; this.solids = level.b.solids; this.floors = level.floors; this.ramps = level.ramps; this.items = level.b.items; this.grid = new Map();
    for (const s of this.solids) { const ex = Math.abs(s.hx * s.c) + Math.abs(s.hz * s.s), ez = Math.abs(s.hx * s.s) + Math.abs(s.hz * s.c); s.bx0 = s.x - ex; s.bx1 = s.x + ex; s.bz0 = s.z - ez; s.bz1 = s.z + ez; for (let i = Math.floor((s.bx0 - 0.6) / CELL); i <= Math.floor((s.bx1 + 0.6) / CELL); i++) for (let j = Math.floor((s.bz0 - 0.6) / CELL); j <= Math.floor((s.bz1 + 0.6) / CELL); j++) { const k = i * 1000 + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(s); } }
    this.doorOpen = {}; for (const d of DOORS) this.doorOpen[d.id] = d.kind === 'arch' ? 1 : 0;
    this.buildNav();
  }
  near(x, z) { return this.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || []; }
  solidsOf(id) { return this.solids.filter((s) => s.id === id); }
  // daireyi kutulardan dışarı iter
  push(p, r, y0, y1, fn) {
    for (let it = 0; it < 3; it++) { let hit = false;
      for (const s of this.near(p.x, p.z)) { if (!s.on || s.y1 <= y0 || s.y0 >= y1 || s.ph === PAST) continue; if (fn && !fn(s)) continue;
        const dx = p.x - s.x, dz = p.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, cx = Math.max(-s.hx, Math.min(s.hx, lx)), cz = Math.max(-s.hz, Math.min(s.hz, lz)); let nx = lx - cx, nz = lz - cz; const d = Math.hypot(nx, nz); if (d >= r) continue; let k;
        if (d < 1e-5) { const ax = s.hx - Math.abs(lx), az = s.hz - Math.abs(lz); if (ax < az) { nx = Math.sign(lx) || 1; nz = 0; k = ax + r; } else { nx = 0; nz = Math.sign(lz) || 1; k = az + r; } } else { nx /= d; nz /= d; k = r - d; }
        p.x += (nx * s.c + nz * s.s) * k; p.z += (-nx * s.s + nz * s.c) * k; hit = true; }
      if (!hit) break; }
  }
  ground(x, z, y) { let g = -99, room = null;
    for (const f of this.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && f.y <= y + 0.5 && f.y > g) { g = f.y; room = f.room; }
    for (const r of this.ramps) if (x >= r.x0 - 0.05 && x <= r.x1 + 0.05 && z >= r.z0 && z <= r.z1) { const t = (z - r.zs) / (r.ze - r.zs), h = r.y0 + (r.y1 - r.y0) * t; if (h <= y + 0.5 && h > g) { g = h; room = r.room; } }
    return { y: g, room }; }
  roomAt(p) { for (const k in ROOMS) { const r = ROOMS[k]; if (p.x >= r.x0 - 0.16 && p.x <= r.x1 + 0.16 && p.z >= r.z0 - 0.16 && p.z <= r.z1 + 0.16 && p.y >= r.y - 0.4 && p.y <= r.y + r.h + 0.4) return k; } return null; }
  // ışın: {d, n, s}
  ray(o, d, max, opt = {}) {
    let best = max, bs = null; const n = new THREE.Vector3(), step = CELL * 0.9, seen = new Set();
    for (let t = 0; t <= Math.min(best, max) + step; t += step) for (const s of this.near(o.x + d.x * t, o.z + d.z * t)) { if (seen.has(s)) continue; seen.add(s); if (!s.on || s.ph === PAST || (opt.see && s.see) || (opt.fn && !opt.fn(s))) continue;
      const dx = o.x - s.x, dz = o.z - s.z, L = [dx * s.c - dz * s.s, o.y, dx * s.s + dz * s.c], D = [d.x * s.c - d.z * s.s, d.y, d.x * s.s + d.z * s.c], lo = [-s.hx, s.y0, -s.hz], hi = [s.hx, s.y1, s.hz]; let t0 = 0, t1 = best, ax = -1, sg = 0;
      for (let k = 0; k < 3; k++) { if (Math.abs(D[k]) < 1e-8) { if (L[k] < lo[k] || L[k] > hi[k]) { t1 = -1; break; } continue; } let a = (lo[k] - L[k]) / D[k], b = (hi[k] - L[k]) / D[k], q = -1; if (a > b) { [a, b] = [b, a]; q = 1; } if (a > t0) { t0 = a; ax = k; sg = q; } t1 = Math.min(t1, b); if (t0 > t1) break; }
      if (t0 <= t1 && t0 < best && ax >= 0) { best = t0; bs = s; const v = [0, 0, 0]; v[ax] = sg; n.set(v[0] * s.c + v[2] * s.s, v[1], -v[0] * s.s + v[2] * s.c); } }
    if (Math.abs(d.y) > 1e-4 && !opt.noFloor) { const r = ROOMS[opt.room]; if (r) { const f = d.y < 0 ? (r.y - o.y) / d.y : (r.y + r.h - o.y) / d.y; if (f > 0 && f < best) { best = f; bs = { floor: d.y < 0 }; n.set(0, d.y < 0 ? 1 : -1, 0); } } }
    return { d: best, n, s: bs };
  }
  los(a, b, opt) { const d = b.clone().sub(a), l = d.length(); if (l < 0.05) return true; return this.ray(a, d.multiplyScalar(1 / l), l - 0.02, { see: true, noFloor: true, ...opt }).s === null; }

  // açık kapılardan görünen odalar
  visible(cam, room) {
    const out = new Set([room]), fr = this._fr ||= new THREE.Frustum(), bx = this._bx ||= new THREE.Box3(), m = this._m ||= new THREE.Matrix4(); fr.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const go = (r, dep) => { for (const d of DOORS) { if (d.a !== r && d.b !== r) continue; const o = d.a === r ? d.b : d.a; if (out.has(o) || this.doorOpen[d.id] < 0.02) continue; if (o === d.a ? cam.position.z < d.n - 0.05 : cam.position.z > d.s + 0.05) continue; bx.min.set(d.x - d.w / 2, d.y, d.n - 0.1); bx.max.set(d.x + d.w / 2, d.y + d.h, d.s + 0.1); const nearD = bx.distanceToPoint(cam.position) < 0.6; if (!nearD && !fr.intersectsBox(bx)) continue; out.add(o); if (dep < 4) go(o, dep + 1); } };
    go(room, 0); return out;
  }

  // --- yol bulma: katman x ızgara, merdivenler bağlantı ---
  buildNav() {
    const S = this.S = 0.32, nx = this.nx = Math.ceil(47 / S), nz = this.nz = Math.ceil(29 / S); this.layers = [-6.6, -3.6, 0, 4, 8]; this.walk = this.layers.map((y) => { const g = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * S - 0.5, z = (j + 0.5) * S - 10, f = this.ground(x, z, y - 0.1); if (Math.abs(f.y - y) > 0.05) continue; let ok = 1; const p = { x, z }, q = { x, z }; this.push(q, 0.24, y + 0.35, y + 1.5, (s) => !this.isDoor(s.id) && s.id !== 'gocuk'); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.07) ok = 0; g[j * nx + i] = ok; } return g; });
    this.links = []; const L = (la, a, lb, b, pts) => { this.links.push({ la, a: this.cell(...a), lb, b: this.cell(...b), pts }); this.links.push({ la: lb, a: this.cell(...b), lb: la, b: this.cell(...a), pts: pts.slice().reverse() }); };
    for (let i = 0; i < 3; i++) { const y0 = [-3.6, 0, 4][i], y1 = y0 === -3.6 ? 0 : y0 + 4, m = (y0 + y1) / 2; L(i + 1, [20.2, 4.5], i + 2, [23.8, 4.5], [[20.2, y0, 4.9], [20.2, m, 9.4], [23.8, m, 9.4], [23.8, y1, 4.9]]); }
    L(1, [32, 5.7], 0, [32, 11.9], [[31.95, -3.6, 6.0], [31.95, -6.6, 11.6]]);
  }
  isDoor(id) { return id && (id.startsWith('d_') || id.startsWith('gate')); }
  cell(x, z) { return Math.floor((z + 10) / this.S) * this.nx + Math.floor((x + 0.5) / this.S); }
  pos(c, la) { return new THREE.Vector3((c % this.nx + 0.5) * this.S - 0.5, this.layers[la], (Math.floor(c / this.nx) + 0.5) * this.S - 10); }
  layerOf(y) { let b = 0, d = 9; this.layers.forEach((l, i) => { const q = Math.abs(l - y); if (q < d) { d = q; b = i; } }); return b; }
  snap(x, z, la) { let c = this.cell(x, z), g = this.walk[la]; if (g[c]) return c; for (let r = 1; r < 7; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = c + j * this.nx + i; if (g[k]) return k; } return -1; }
  blocked(c, la, lock) { // kilitli kapı hücreleri
    if (!lock.length) return false; const x = (c % this.nx + 0.5) * this.S - 0.5, z = (Math.floor(c / this.nx) + 0.5) * this.S - 10, y = this.layers[la]; for (const s of lock) if (Math.abs(s.y0 - y) < 1 && x > s.bx0 - 0.1 && x < s.bx1 + 0.1 && z > s.bz0 - 0.25 && z < s.bz1 + 0.25) return true; return false; }
  path(a, b, locked = []) {
    const la = this.layerOf(a.y), lb = this.layerOf(b.y), N = this.nx * this.nz, s = this.snap(a.x, a.z, la), e = this.snap(b.x, b.z, lb); if (s < 0 || e < 0) return null; const lock = this.solids.filter((q) => q.on && locked.includes(q.id));
    const st = la * N + s, en = lb * N + e, G = new Map([[st, 0]]), P = new Map(), H = [[0, st]], ex = e % this.nx, ez = Math.floor(e / this.nx), h = (k) => { const l = Math.floor(k / N), c = k % N; return Math.hypot(c % this.nx - ex, Math.floor(c / this.nx) - ez) + Math.abs(l - lb) * 20; }; let it = 0; const pop = () => { const t = H[0], q = H.pop(); if (H.length) { H[0] = q; let i = 0; for (;;) { let l = i * 2 + 1; if (l >= H.length) break; if (l + 1 < H.length && H[l + 1][0] < H[l][0]) l++; if (H[l][0] >= H[i][0]) break; [H[i], H[l]] = [H[l], H[i]]; i = l; } } return t; }, add = (f, k) => { H.push([f, k]); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[i], H[p]] = [H[p], H[i]]; i = p; } };
    const done = new Set(); while (H.length && it++ < 40000) { const [, k] = pop(); if (k === en) break; if (done.has(k)) continue; done.add(k); const l = Math.floor(k / N), c = k % N, g = G.get(k), W = this.walk[l]; const rel = (n, w) => { const v = g + w; if (v < (G.get(n) ?? 1e9)) { G.set(n, v); P.set(n, k); add(v + h(n), n); } };
      for (const [i, j, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]]) { const q = c + i + j * this.nx; if (q < 0 || q >= N || !W[q]) continue; if (i && j && (!W[c + i] || !W[c + j * this.nx])) continue; if (this.blocked(q, l, lock)) continue; rel(l * N + q, w); }
      for (const L of this.links) if (L.la === l && Math.abs((L.a % this.nx) - (c % this.nx)) <= 1 && Math.abs(Math.floor(L.a / this.nx) - Math.floor(c / this.nx)) <= 1) rel(L.lb * N + L.b, 24); }
    if (!P.has(en) && st !== en) return null; const ks = [en]; let k = en; while (k !== st) { k = P.get(k); ks.push(k); } ks.reverse(); const out = []; let len = 0;
    for (let i = 0; i < ks.length; i++) { const l = Math.floor(ks[i] / N), pl = i ? Math.floor(ks[i - 1] / N) : l; if (l !== pl) { const L = this.links.find((q) => q.la === pl && q.lb === l); for (const p of L.pts) out.push(new THREE.Vector3(...p)); } out.push(this.pos(ks[i] % N, l)); }
    // sadeleştir: görüş varsa ara noktaları at
    const sm = [out[0]]; let i = 0; while (i < out.length - 1) { let j = Math.min(out.length - 1, i + 14); while (j > i + 1 && !this.clear(out[i], out[j])) j--; sm.push(out[j]); i = j; } for (let q = 1; q < sm.length; q++) len += sm[q].distanceTo(sm[q - 1]); sm.len = len; return sm;
  }
  clear(a, b) { if (Math.abs(a.y - b.y) > 0.05) return false; const la = this.layerOf(a.y), W = this.walk[la], n = Math.ceil(a.distanceTo(b) / 0.16); for (let i = 1; i < n; i++) { const t = i / n; if (!W[this.cell(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)]) return false; } return true; }
}
export { ROOMS, DOORS, FY, NOW, PAST };
