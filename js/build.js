// Geometri kurucu: tüm bina bu sınıfla, belirlenimci (deterministic) olarak üretilir.
// Aynı kod hem tarayıcıda hem de ışık pişirme aracında çalışır; sıra değişirse data/ yeniden pişirilmelidir.
import { Matrix4, Vector3, Euler, Quaternion } from './three.module.min.js';

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.r = (lo, hi) => lo + (hi - lo) * f();
  f.i = (lo, hi) => Math.floor(f.r(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

export function vnoise(x, y = 0, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const h = (i, j, k) => {
    let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 ^ 1274126177)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const fbm = (x, y, z = 0, o = 4) => {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < o; i++) { s += a * vnoise(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; }
  return s / t;
};

const NOW = 1, PAST = 2;
export { NOW, PAST };

export class Builder {
  constructor() {
    this.chunks = new Map();
    this.charts = [];
    this.M = [new Matrix4()];
    this.room = 'x'; this.mat = 'plHigh'; this.phase = 0; this.dynId = ''; this.col = [1, 1, 1];
    this.solids = []; this.dyns = {}; this.lights = []; this.items = []; this.anchors = {};
    this.lmScale = 1;
    this.R = rng(1953);
  }
  get m() { return this.M[this.M.length - 1]; }
  // yerel dönüşüm: at(x,y,z, {ry,rx,rz}, fn)
  at(x, y, z, r, fn) {
    if (typeof r === 'function') { fn = r; r = 0; }
    if (typeof r === 'number') r = { ry: r };
    const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(r.rx || 0, r.ry || 0, r.rz || 0, 'YXZ')), new Vector3(1, 1, 1).multiplyScalar(r.s || 1));
    this.M.push(this.m.clone().multiply(m));
    fn(this);
    this.M.pop();
  }
  set(o, fn) {
    const keep = {};
    for (const k in o) { keep[k] = this[k]; this[k] = o[k]; }
    fn(this);
    Object.assign(this, keep);
  }
  now(fn) { this.set({ phase: NOW }, fn); }
  past(fn) { this.set({ phase: PAST }, fn); }
  // hareketli nesne: geometrisi pivot etrafında ayrı bir mesh olur
  dyn(id, x, y, z, ry, fn, extra = {}) {
    this.at(x, y, z, ry, () => {
      const inv = this.m.clone().invert();
      this.dyns[id] = { id, room: this.room, matrix: this.m.clone(), inv, ...extra };
      this.set({ dynId: id }, fn);
    });
  }
  chunk(kind) {
    const key = [this.room, this.mat, this.phase, kind, this.dynId].join('|');
    let c = this.chunks.get(key);
    if (!c) {
      c = { key, room: this.room, mat: this.mat, phase: this.phase, kind, dyn: this.dynId, pos: [], nor: [], uv: [], lm: [], col: [], idx: [] };
      this.chunks.set(key, c);
    }
    return c;
  }
  v(c, p, n, u, w, k = 1) {
    c.pos.push(p.x, p.y, p.z); c.nor.push(n.x, n.y, n.z); c.uv.push(u, w);
    c.col.push(this.col[0] * k, this.col[1] * k, this.col[2] * k);
    return c.pos.length / 3 - 1;
  }
  // o köşesinden du ve dv kenarlarıyla dörtgen; normal = du x dv
  quad(o, du, dv, opt = {}) {
    const m = this.m;
    const O = new Vector3(...o).applyMatrix4(m), U = new Vector3(...du).transformDirection(m), V = new Vector3(...dv).transformDirection(m);
    const sc = m.getMaxScaleOnAxis();
    const lu = Math.hypot(...du) * sc, lv = Math.hypot(...dv) * sc;
    if (lu < 1e-4 || lv < 1e-4) return;
    const N = new Vector3().crossVectors(U, V).normalize();
    const area = lu * lv;
    const lm = !this.dynId && !opt.vtx && area > (opt.min ?? 0.12) && lu > 0.12 && lv > 0.12;
    const us = opt.uvs || 1;
    const u0 = opt.uv ? opt.uv[0] : O.dot(U), v0 = opt.uv ? opt.uv[1] : O.dot(V);
    const u1 = opt.uv && opt.uv.length > 2 ? opt.uv[2] : u0 + lu, v1 = opt.uv && opt.uv.length > 2 ? opt.uv[3] : v0 + lv;
    const P = (a, b) => O.clone().addScaledVector(U, a * lu).addScaledVector(V, b * lv);
    if (lm) {
      const den = (opt.den || 14) * this.lmScale;
      const w = Math.max(3, Math.min(1000, Math.ceil(lu * den) + 1)), h = Math.max(3, Math.min(1000, Math.ceil(lv * den) + 1));
      const c = this.chunk('l');
      const ch = { o: O, U: U.clone().multiplyScalar(lu), V: V.clone().multiplyScalar(lv), N, w, h, x: 0, y: 0, phase: this.phase, room: this.room };
      this.charts.push(ch);
      const b = c.pos.length / 3;
      for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        this.v(c, P(a, d), N, (u0 + (u1 - u0) * a) * us, (v0 + (v1 - v0) * d) * us);
        c.lm.push(ch, a, d);
      }
      c.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    } else {
      const c = this.chunk('v');
      const seg = opt.seg || 0.45;
      const nu = Math.max(1, Math.min(8, Math.round(lu / seg))), nv = Math.max(1, Math.min(8, Math.round(lv / seg)));
      const b = c.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const a = i / nu, d = j / nv;
        this.v(c, P(a, d), N, (u0 + (u1 - u0) * a) * us, (v0 + (v1 - v0) * d) * us);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = b + j * (nu + 1) + i;
        c.idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    }
  }
  // merkez (x,y,z), boyut w,h,d; skip: atlanacak yüzler ('-y' gibi)
  box(x, y, z, w, h, d, opt = {}) {
    const a = x - w / 2, b = y - h / 2, c = z - d / 2, A = x + w / 2, B = y + h / 2, C = z + d / 2;
    const s = opt.skip || '';
    if (!s.includes('+z')) this.quad([a, b, C], [w, 0, 0], [0, h, 0], opt);
    if (!s.includes('-z')) this.quad([A, b, c], [-w, 0, 0], [0, h, 0], opt);
    if (!s.includes('+x')) this.quad([A, b, C], [0, 0, -d], [0, h, 0], opt);
    if (!s.includes('-x')) this.quad([a, b, c], [0, 0, d], [0, h, 0], opt);
    if (!s.includes('+y')) this.quad([a, B, C], [w, 0, 0], [0, 0, -d], opt);
    if (!s.includes('-y')) this.quad([a, b, c], [w, 0, 0], [0, 0, d], opt);
  }
  // pahlı kutu: kenarlar ışığı yakalar
  rbox(x, y, z, w, h, d, r = 0.012, opt = {}) {
    r = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    const hx = w / 2, hy = h / 2, hz = d / 2, ix = hx - r, iy = hy - r, iz = hz - r;
    const s = opt.skip || '';
    const F = (n, o, du, dv) => { if (!s.includes(n)) this.quad([o[0] + x, o[1] + y, o[2] + z], du, dv, opt); };
    F('+z', [-ix, -iy, hz], [2 * ix, 0, 0], [0, 2 * iy, 0]);
    F('-z', [ix, -iy, -hz], [-2 * ix, 0, 0], [0, 2 * iy, 0]);
    F('+x', [hx, -iy, iz], [0, 0, -2 * iz], [0, 2 * iy, 0]);
    F('-x', [-hx, -iy, -iz], [0, 0, 2 * iz], [0, 2 * iy, 0]);
    F('+y', [-ix, hy, iz], [2 * ix, 0, 0], [0, 0, -2 * iz]);
    F('-y', [-ix, -hy, -iz], [2 * ix, 0, 0], [0, 0, 2 * iz]);
    const c = this.chunk('v'), m = this.m;
    const face = (vs) => { // köşe listesi [konum, normal]; sarım yönü normale göre düzeltilir
      const L = Math.hypot(vs[vs.length - 1][0][0] - vs[0][0][0], vs[vs.length - 1][0][1] - vs[0][0][1], vs[vs.length - 1][0][2] - vs[0][0][2]);
      const uv = [[0, 0], [r * 1.4, 0], [r * 1.4, L], [0, L]];
      const id = vs.map(([p, n], i) => this.v(c, new Vector3(p[0] + x, p[1] + y, p[2] + z).applyMatrix4(m), new Vector3(...n).transformDirection(m), ...uv[i]));
      const P = vs.map(([p]) => new Vector3(...p)), g = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0]));
      const av = vs.reduce((q, [, n]) => q.add(new Vector3(...n)), new Vector3());
      const t = id.length === 4 ? [id[0], id[1], id[2], id[0], id[2], id[3]] : id;
      if (g.dot(av) < 0) t.reverse();
      c.idx.push(...t);
    };
    for (const sa of [1, -1]) for (const sb of [1, -1]) {
      const X = [sa, 0, 0], Y = [0, sa, 0], Y2 = [0, sb, 0], Z = [0, 0, sb];
      face([[[sa * ix, -iy, sb * hz], Z], [[sa * hx, -iy, sb * iz], X], [[sa * hx, iy, sb * iz], X], [[sa * ix, iy, sb * hz], Z]]);
      face([[[-ix, sa * iy, sb * hz], Z], [[-ix, sa * hy, sb * iz], Y], [[ix, sa * hy, sb * iz], Y], [[ix, sa * iy, sb * hz], Z]]);
      face([[[sa * hx, sb * iy, -iz], X], [[sa * ix, sb * hy, -iz], Y2], [[sa * ix, sb * hy, iz], Y2], [[sa * hx, sb * iy, iz], X]]);
      for (const sc of [1, -1]) face([[[sa * hx, sb * iy, sc * iz], X], [[sa * ix, sb * hy, sc * iz], Y2], [[sa * ix, sb * iy, sc * hz], [0, 0, sc]]]);
    }
  }
  // parametrik yüzey: f(u,v) -> [x,y,z]
  surf(f, nu, nv, opt = {}) {
    const c = this.chunk('v'), m = this.m, b = c.pos.length / 3, e = 1e-3;
    const A = new Vector3(), B = new Vector3(), N = new Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v);
      const u0 = opt.wrapU ? u - e : Math.max(0, u - e), u1 = opt.wrapU ? u + e : Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      A.set(...f(u1, v)).sub(B.set(...f(u0, v)));
      const B2 = new Vector3(...f(u, v1)).sub(B.set(...f(u, v0)));
      N.crossVectors(A, B2);
      if (N.lengthSq() < 1e-16) N.set(...(opt.pole || [0, v < 0.5 ? -1 : 1, 0])); else N.normalize();
      if (opt.flip) N.negate();
      const R = opt.rect; // atlas bölgesi: [u0,v0,u1,v1]
      this.v(c, new Vector3(...p).applyMatrix4(m), N.clone().transformDirection(m), R ? R[0] + (R[2] - R[0]) * u : u * (opt.su || 1), R ? R[1] + (R[3] - R[1]) * v : v * (opt.sv || 1), opt.shade ? opt.shade(u, v) : 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = b + j * (nu + 1) + i, q = [a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1];
      if (opt.flip) q.reverse();
      c.idx.push(...q);
    }
  }
  lathe(prof, seg = 20, opt = {}) { // prof: [[r,y],...] aşağıdan yukarı
    const n = prof.length - 1;
    const c = this.chunk('v'), m = this.m;
    for (let k = 0; k < n; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dl = Math.hypot(r1 - r0, y1 - y0) || 1;
      let nr0 = (y1 - y0) / dl, ny0 = -(r1 - r0) / dl, nr1 = nr0, ny1 = ny0;
      if (!opt.flat) {
        const mix = (a, b2) => { const d2 = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1; return [(b2[1] - a[1]) / d2, -(b2[0] - a[0]) / d2]; };
        const cmp = (o, q) => o[0] * q[0] + o[1] * q[1] > 0.55;
        if (k > 0) { const q = mix(prof[k - 1], prof[k]); if (cmp(q, [nr0, ny0])) { nr0 += q[0]; ny0 += q[1]; } }
        if (k < n - 1) { const q = mix(prof[k + 1], prof[k + 2]); if (cmp(q, [nr1, ny1])) { nr1 += q[0]; ny1 += q[1]; } }
      }
      const b = c.pos.length / 3;
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2, s = Math.sin(a), q = Math.cos(a);
        const sg = opt.flip ? -1 : 1;
        this.v(c, new Vector3(r0 * s, y0, r0 * q).applyMatrix4(m), new Vector3(nr0 * s * sg, ny0 * sg, nr0 * q * sg).transformDirection(m), i / seg * Math.max(r0, r1) * 6.28, y0);
        this.v(c, new Vector3(r1 * s, y1, r1 * q).applyMatrix4(m), new Vector3(nr1 * s * sg, ny1 * sg, nr1 * q * sg).transformDirection(m), i / seg * Math.max(r0, r1) * 6.28, y1 + (y1 === y0 ? Math.abs(r1 - r0) : 0));
      }
      for (let i = 0; i < seg; i++) {
        const a = b + i * 2;
        const t = [];
        if (r0 > 1e-5) t.push(a, a + 2, a + 3);
        if (r1 > 1e-5) t.push(a, a + 3, a + 1);
        if (opt.flip) t.reverse();
        c.idx.push(...t);
      }
    }
  }
  cyl(p, q, r, seg = 10, opt = {}) { // p'den q'ya silindir
    const a = new Vector3(...p), b = new Vector3(...q), d = b.clone().sub(a), L = d.length();
    const qn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    this.M.push(this.m.clone().multiply(new Matrix4().compose(a, qn, new Vector3(1, 1, 1))));
    const r1 = opt.r1 ?? r;
    const prof = opt.open ? [[r, 0], [r1, L]] : [[0, 0], [r, 0], [r1, L], [0, L]];
    this.lathe(prof, seg);
    this.M.pop();
  }
  tube(pts, r, seg = 8, opt = {}) { // yumuşak boru
    const P = pts.map((p) => new Vector3(...p));
    const path = [];
    const br = opt.bend ?? 0.08;
    for (let i = 0; i < P.length; i++) {
      if (i === 0 || i === P.length - 1) { path.push(P[i]); continue; }
      const a = P[i].clone().sub(P[i - 1]), b = P[i + 1].clone().sub(P[i]);
      const k = Math.min(br, a.length() * 0.45, b.length() * 0.45);
      const s = P[i].clone().addScaledVector(a.normalize(), -k), e = P[i].clone().addScaledVector(b.normalize(), k);
      const n = opt.bs || 4;
      for (let j = 0; j <= n; j++) { const t = j / n; path.push(s.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(e, t * t)); }
    }
    const c = this.chunk('v'), m = this.m, b0 = c.pos.length / 3;
    let up = new Vector3(0, 1, 0), dist = 0;
    for (let i = 0; i < path.length; i++) {
      const T = (path[i + 1] || path[i]).clone().sub(path[i - 1] || path[i]).normalize();
      if (Math.abs(T.dot(up)) > 0.95) up = Math.abs(T.x) < 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
      const S = new Vector3().crossVectors(T, up).normalize(), W = new Vector3().crossVectors(S, T);
      up = W.clone();
      if (i) dist += path[i].distanceTo(path[i - 1]);
      const rr = typeof r === 'function' ? r(i / (path.length - 1)) : r;
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * Math.PI * 2, n = S.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a));
        this.v(c, path[i].clone().addScaledVector(n, rr).applyMatrix4(m), n.transformDirection(m), k / seg * rr * 6.28, dist);
      }
    }
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = b0 + i * (seg + 1) + k, d = a + seg + 1;
      c.idx.push(a, d, d + 1, a, d + 1, a + 1);
    }
  }
  ball(x, y, z, r, seg = 12, sy = 1) {
    const pr = [], n = Math.max(4, seg >> 1);
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; pr.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]); }
    this.at(x, y, z, 0, () => this.lathe(pr, seg));
  }
  // çarpışma kutusu (yerel)
  solid(x, y, z, w, h, d, opt = {}) {
    const p = new Vector3(x, y, z).applyMatrix4(this.m), e = new Vector3(1, 0, 0).transformDirection(this.m);
    const s = { x: p.x, z: p.z, hx: w / 2, hz: d / 2, c: e.x, s: -e.z, y0: p.y - h / 2, y1: p.y + h / 2, ph: opt.ph ?? this.phase, id: opt.id || this.dynId || '', on: true, room: this.room, see: opt.see ?? false };
    this.solids.push(s);
    return s;
  }
  light(x, y, z, g, power, opt = {}) {
    const p = new Vector3(x, y, z).applyMatrix4(this.m);
    this.lights.push({ x: p.x, y: p.y, z: p.z, g, power, r: opt.r ?? 0.09, room: this.room, ...opt });
  }
  item(id, x, y, z, o = {}) {
    const p = new Vector3(x, y, z).applyMatrix4(this.m);
    this.items.push({ id, x: p.x, y: p.y, z: p.z, r: 0.35, room: this.room, on: true, ...o });
  }
  anchor(id, x, y, z, ry = 0) {
    const p = new Vector3(x, y, z).applyMatrix4(this.m), e = new Vector3(0, 0, 1).transformDirection(this.m);
    this.anchors[id] = { x: p.x, y: p.y, z: p.z, ry: Math.atan2(e.x, e.z) + ry, room: this.room };
  }
  // ışık haritası atlası: raf yerleşimi
  pack(size) {
    const order = this.charts.map((c, i) => i).sort((a, b) => this.charts[b].h - this.charts[a].h || this.charts[b].w - this.charts[a].w || a - b);
    let x = 0, y = 0, rowH = 0;
    for (const i of order) {
      const c = this.charts[i], w = c.w + 1, h = c.h + 1;
      if (x + w > size) { x = 0; y += rowH; rowH = 0; }
      c.x = x; c.y = y; x += w; rowH = Math.max(rowH, h);
    }
    this.atlasUsed = y + rowH;
    return this.atlasUsed <= size;
  }
}
