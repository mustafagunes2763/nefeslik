// Leyla: iskelet, prosedürel canlandırma ve yapay zekâ
import * as THREE from './three.module.min.js';
import { NOW, PAST } from './build.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, E = THREE.Euler;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

export class Rig {
  constructor(engine, data, phase, probe) {
    this.bones = data.bones; this.ix = {}; data.bones.forEach((b, i) => { this.ix[b.n] = i; b.off = new V3(...b.x).sub(b.p >= 0 ? new V3(...data.bones[b.p].x) : new V3()); b.rot = new E(0, 0, 0, 'YXZ'); b.add = new V3(); b.w = new M4(); b.inv = new M4().makeTranslation(-b.x[0], -b.x[1], -b.x[2]); b.scl = new V3(1, 1, 1); });
    this.uB = { value: Array.from({ length: 26 }, () => new M4()) }; this.group = new THREE.Group(); this.meshes = []; this.phase = phase;
    const mats = { skin: ['skin', 1.6, [1, 1, 1]], gown: ['linen', 1.7, phase === NOW ? [0.62, 0.58, 0.5] : [1, 0.98, 0.94]], hair: ['hair', 1.1, [1, 1, 1]] };
    for (const k in data.parts) {
      const p = data.parts[k], g = new THREE.BufferGeometry(), pos = dec(p.p, Int16Array), nr = dec(p.r, Int8Array), c = dec(p.c, Uint8Array), P = new Float32Array(p.n * 3), N = new Int8Array(p.n * 4), C = new Uint8Array(p.n * 4), [tex, us, tint] = mats[k];
      for (let i = 0; i < p.n; i++) for (let q = 0; q < 3; q++) { P[i * 3 + q] = pos[i * 3 + q] / 10000; N[i * 4 + q] = nr[i * 3 + q]; C[i * 4 + q] = Math.round(c[i] * 0.5 * tint[q]); }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.n * 2), 2));
      g.setAttribute('aBi', new THREE.BufferAttribute(dec(p.bi, Uint8Array), 4)); g.setAttribute('aBw', new THREE.BufferAttribute(dec(p.bw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(dec(p.i, p.big ? Uint32Array : Uint16Array), 1));
      const m = engine.worldMaterial(tex, { phase, defs: { SKIN: 1, NODIRT: 1 }, two: k !== 'skin', probe }); m.uniforms.uB = this.uB; m.uniforms.uUvSk = { value: us };
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.layers.set(phase === NOW ? 6 : 7); mesh.userData = { cre: true, ctr: new V3(), z: 0, depth: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uB: this.uB }, vertexShader: 'in vec3 position;in vec4 aBi;in vec4 aBw;uniform mat4 uB[26];uniform mat4 modelViewMatrix,projectionMatrix;void main(){mat4 m=uB[int(aBi.x+.5)]*aBw.x+uB[int(aBi.y+.5)]*aBw.y+uB[int(aBi.z+.5)]*aBw.z+uB[int(aBi.w+.5)]*aBw.w;gl_Position=projectionMatrix*modelViewMatrix*m*vec4(position,1.);}', fragmentShader: 'precision mediump float;out vec4 o;void main(){o=vec4(1.);}' }) };
      this.group.add(mesh); this.meshes.push(mesh); engine.creatures.push(mesh);
    }
    engine.scene.add(this.group); this.group.visible = false;
  }
  show(v) { this.group.visible = v; for (const m of this.meshes) m.visible = v; }
  b(n) { return this.bones[this.ix[n]]; }
  r(n, x, y = 0, z = 0) { this.b(n).rot.set(x, y, z); }
  solve(ground = true) { // ileri kinematik; en alçak ayak yere basar
    const t = this._t ||= new M4(), q = this._q ||= new Q(), o = this._o ||= new V3();
    const run = (lift) => { for (const b of this.bones) { o.copy(b.off).add(b.add); if (b.p < 0) o.y += lift; t.compose(o, q.setFromEuler(b.rot), b.scl); if (b.p >= 0) b.w.multiplyMatrices(this.bones[b.p].w, t); else b.w.copy(t); } };
    run(0); if (ground) { let m = 9; for (const n of ['ftL', 'ftR']) { const e = this.b(n).w.elements; m = Math.min(m, e[13]); } run(this.b('ftL').x[1] - m); }
    this.bones.forEach((b, i) => this.uB.value[i].multiplyMatrices(b.w, b.inv));
  }
  at(n, out = new V3()) { this.group.updateMatrixWorld(); return out.setFromMatrixPosition(this.b(n).w).applyMatrix4(this.group.matrixWorld); }
}

export class Leyla {
  constructor(engine, world, tall, girl) {
    this.engine = engine; this.world = world; this.probe = { value: new V3() }; this.rig = new Rig(engine, tall, NOW, this.probe); this.girl = new Rig(engine, girl, PAST, this.probe);
    this.pos = new V3(0, -50, 0); this.yaw = 0; this.mode = 'off'; this.t = 0; this.ph = 0; this.speed = 0; this.bend = 0.25; this.reach = 0; this.mouth = 0; this.look = [0, 0]; this.crawl = 0; this.inh = 0; this.tw = [0, 0, 0]; this.twT = 0; this.stun = 0; this.lit = 0; this.path = null; this.susp = 0; this.breathT = 0; this.home = []; this.locked = []; this.hang = 0; this.kneel = 0; this.onEvent = () => {};
  }
  place(p, yaw = 0) { this.pos.set(p.x, p.y, p.z); this.yaw = yaw; this.path = null; this.speed = 0; }
  set(mode) { this.mode = mode; this.path = null; this.wait = 0; this.stT = 0; const on = mode !== 'off'; this.rig.show(on); this.girl.show(on); if (!on) this.pos.y = -50; }
  // duruş: yürüyüş, eğilme, uzanma, nefes
  pose(dt) {
    const g = this.rig, t = this.t, s = this.speed, run = cl((s - 1.4) / 2.2), amp = cl(s / 1.1) * mix(0.38, 0.72, run); this.ph += dt * (s > 0.05 ? mix(3.0, 2.55, run) * s / (0.55 + 0.55 * run) : 0); const p = this.ph, sn = Math.sin(p), cs = Math.cos(p);
    this.twT -= dt; if (this.twT < 0) { this.twT = 0.4 + Math.random() * (run > 0.3 ? 0.6 : 2.6); this.tw = [(Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9]; } for (let i = 0; i < 3; i++) this.tw[i] *= Math.exp(-dt * 7);
    const inh = this.inh, bd = this.bend + run * 0.22, kn = this.kneel, br = 1 + inh * 0.10 + 0.012 * Math.sin(t * 1.1);
    g.b('root').rot.set(bd * 0.42 + kn * 0.3, 0.10 * sn * amp, 0.06 * cs * amp + 0.02 * Math.sin(t * 0.6)); g.b('root').add.set(0.03 * cs * amp, 0, 0);
    g.r('sp1', bd * 0.38, -0.08 * sn * amp, 0.03 * Math.sin(t * 0.7)); g.r('sp2', bd * 0.46 - inh * 0.06, -0.08 * sn * amp, 0.05 * cs * amp); g.r('chest', bd * 0.40 - inh * 0.10, -0.10 * sn * amp, 0); g.b('chest').scl.set(br, 1, 1 + (br - 1) * 1.6);
    g.r('neck', -bd * 0.55 + this.look[1] * 0.5 - inh * 0.12, this.look[0] * 0.45 + this.tw[0] * 0.3, this.tw[2] * 0.4 + 0.10 * Math.sin(t * 0.43)); g.r('head', -bd * 0.75 + this.look[1] * 0.5 - inh * 0.22, this.look[0] * 0.55 + this.tw[1] * 0.5, this.tw[2] * 0.8 + 0.22 * Math.sin(t * 0.31 + 1)); g.r('jaw', 0.05 + this.mouth * 0.62 + inh * 0.40, 0, this.tw[0] * 0.1);
    for (const [k, d, q] of [['L', 1, p], ['R', -1, p + Math.PI]]) {
      const S = Math.sin(q), C = Math.cos(q); g.r('th' + k, -S * amp - bd * 0.42 - 0.08 - kn * 1.5, 0, d * 0.03); g.r('sh' + k, Math.max(0, C) * amp * 1.25 + 0.14 + bd * 0.25 + kn * 1.9, 0, 0); g.r('ft' + k, S * amp * 0.4 - 0.06 + bd * 0.12 - kn * 0.3, 0, 0);
      const rc = this.reach, arm = -S * -amp * 0.7; g.r('cl' + k, 0, 0, d * (0.05 + inh * 0.08)); g.r('ua' + k, mix(arm - bd * 0.95 + 0.1, -1.5 - 0.25 * Math.sin(t * 3 + d), rc), 0, d * mix(-0.06 - 0.03 * Math.sin(t * 0.8 + d), 0.05, rc)); g.r('fa' + k, mix(-0.12 - Math.max(0, -S) * amp * 0.8 - 0.08 * Math.sin(t * 0.5 + d * 2), -0.35 - 0.2 * Math.sin(t * 4.1 + d), rc), 0, d * -0.08); g.r('ha' + k, mix(0.15, -0.5, rc) + 0.12 * Math.sin(t * 1.3 + d), 0, d * 0.1); g.r('fi' + k, mix(0.28, -0.35, rc) + 0.18 * Math.sin(t * 1.7 + d * 1.5), 0, 0);
    }
    const sw = this._sw ||= [0, 0]; sw[0] = damp(sw[0], -bd * 0.9 + run * 0.4 + 0.05 * Math.sin(t * 1.3) + inh * 0.2, 5, dt); sw[1] = damp(sw[1], bd * 0.25 - inh * 0.30 + 0.04 * Math.sin(t * 1.7), 6, dt); const hx = g.b('root').rot.x + g.b('sp1').rot.x + g.b('sp2').rot.x + g.b('chest').rot.x + g.b('neck').rot.x + g.b('head').rot.x; g.r('hB', -hx * 0.75 + sw[0] * 0.15, 0, 0.05 * Math.sin(t * 0.9)); g.r('hF', -hx * 0.85 + sw[1] * 0.3, 0, 0.04 * Math.sin(t * 1.1));
    g.solve(true); g.group.position.copy(this.pos); g.group.rotation.set(this.hang ? Math.PI : 0, this.yaw + (this.hang ? Math.PI : 0), 0, 'YXZ'); if (this.hang) g.group.position.y = this.hang; g.group.updateMatrixWorld();
    const c = this.girl; c.r('root', 0.03, 0, 0.01 * Math.sin(t * 0.8)); c.r('chest', 0.05 - 0.012 * Math.sin(t * 1.5), 0, 0); c.r('neck', 0.14, this.girlLook || 0, 0); c.r('head', 0.22 + 0.03 * Math.sin(t * 0.5), (this.girlLook || 0) * 0.6, 0.05 * Math.sin(t * 0.4)); for (const [k, d] of [['L', 1], ['R', -1]]) { c.r('ua' + k, 0.04 * Math.sin(t * 0.7 + d), 0, d * -0.10); c.r('fa' + k, -0.18, 0, 0); } if (this.girlSit) { c.r('root', -0.25, 0, 0); for (const k of 'LR') { c.r('th' + k, -1.35, 0, 0); c.r('sh' + k, 1.2, 0, 0); } }
    c.solve(!this.girlSit); c.group.position.copy(this.girlPos || this.pos); c.group.rotation.set(0, this.girlYaw ?? this.yaw + Math.PI * (this.turned ? 1 : 0), 0); c.group.updateMatrixWorld();
  }
  turn(ty, k, dt) { let d = ty - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * (1 - Math.exp(-k * dt)); return Math.abs(d); }
  goTo(p, sp) { this.path = this.world.path(this.pos, p, this.locked); this.pi = 1; this.goal = sp; return !!this.path; }
  follow(dt) { // yol izle; kapıları kendi açar
    if (!this.path || this.pi >= this.path.length) { this.speed = damp(this.speed, 0, 8, dt); return true; }
    const n = this.path[this.pi], d = n.clone().sub(this.pos), h = Math.hypot(d.x, d.z); this.speed = damp(this.speed, this.goal, 3, dt);
    for (const dd of this.world.level.doors) if (dd.kind !== 'arch' && Math.abs(dd.y - this.pos.y) < 1 && this.world.doorOpen[dd.id] < 0.5 && Math.hypot(dd.x - this.pos.x, (dd.n + dd.s) / 2 - this.pos.z) < 1.15) { this.onEvent('door', dd.id); this.speed *= 0.3; }
    if (h < 0.14) { this.pos.y = n.y; this.pi++; return this.pi >= this.path.length; } const st = Math.min(h, this.speed * dt); this.turn(Math.atan2(d.x, d.z), 6, dt); this.pos.x += d.x / h * st; this.pos.z += d.z / h * st; this.pos.y += d.y * Math.min(1, st / h); return false;
  }
  update(dt, P) { // P: {pos, eye, noise, holding, alive, hard}
    if (this.mode === 'off') return; this.t += dt; const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dy = Math.abs(P.pos.y - this.pos.y), dist = Math.hypot(dx, dz, dy * 1.6), want = Math.atan2(dx, dz);
    // nefes: yalnızca alır, hiç vermez
    this.breathT -= dt; if (this.breathT < 0) { const near = cl(1 - dist / 9); this.breathT = mix(5.2, 2.4, near) + Math.random() * 1.2; if (this.mode === 'chase') this.breathT = 1.7; this.bd = this.mode === 'chase' ? 1.0 : mix(2.2, 1.6, near); this.bt = this.bd; if (this.mode !== 'girl') this.onEvent('inhale', this.bd); } this.bt = Math.max(0, (this.bt || 0) - dt); const bph = this.bt > 0 ? Math.sin(Math.PI * (1 - this.bt / this.bd)) : 0; this.inh = damp(this.inh, bph, 9, dt);
    // kuvars ışığı onu eski haline döndürür
    if (P.quartzOn && this.mode !== 'script' && this.mode !== 'girl') { this.lit = P.quartzHit ? this.lit + dt : Math.max(0, this.lit - dt * 0.7); if (this.lit > 0.55) { this.lit = 0; this.prev = this.mode; this.mode = 'girl'; this.stun = P.hard ? 4.5 : 6.5; this.speed = 0; this.turned = true; this.onEvent('girl'); } } else if (!P.quartzOn) this.lit = 0;
    const heard = P.noise > 0 && dist < P.noise * (this.mode === 'chase' ? 1.35 : 1), tch = this.world.layerOf(P.pos.y) === this.world.layerOf(this.pos.y);
    let mouth = 0, reach = 0, bend = 0.30; const lookAt = (k) => { let a = want - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); this.look[0] = damp(this.look[0], cl(a, -1.2, 1.2) * k, 5, dt); this.look[1] = damp(this.look[1], cl(((this.hy || this.pos.y + 2.1) - P.eye.y) / Math.max(0.6, dist), -0.7, 0.9) * k, 5, dt); };
    switch (this.mode) {
      case 'patrol': { lookAt(dist < 6 ? 0.6 : 0); this.wait -= dt; this.deaf = Math.max(0, (this.deaf || 0) - dt); if (heard && (this.deaf <= 0 || P.noise > 6)) this.susp += dt * (0.55 + 1.3 * (1 - dist / P.noise)) * (P.hard ? 1.35 : 0.85); else this.susp = Math.max(0, this.susp - dt * 0.22);
        if (this.susp > 0.45 && this.susp < 1 && this.mode === 'patrol' && !this.inv) { this.inv = true; this.goTo(P.pos, 1.15); this.onEvent('alert'); }
        if (this.susp >= 1) { this.mode = 'chase'; this.lost = 0; this.rp = 0; this.onEvent('chase'); break; }
        if (!this.path || this.follow(dt)) { if (this.wait <= 0) { this.inv = false; const h = this.home.length ? this.home : [this.pos]; let q = h[Math.floor(Math.random() * h.length)]; if (P.lure && Math.random() < P.lure) q = P.pos; this.goTo(q, 0.85); this.wait = 1.5 + Math.random() * 3; } else this.speed = damp(this.speed, 0, 6, dt); } break; }
      case 'sniff': { // yüz yüze: nefesini tutuyorsan seni bulamaz
        this.speed = damp(this.speed, 0, 8, dt); this.stT += dt; this.turn(want, 2.2, dt); lookAt(1); bend = 0.95; mouth = 0.55; if (P.noise > 0 && this.stT > 0.7) { this.susp += dt * (P.hard ? 2.4 : 1.5); if (this.susp > 1) { this.mode = 'chase'; this.lost = 0; this.rp = 0; this.onEvent('chase'); } } if (this.stT > (this.sniffT || 6)) { this.mode = 'leave'; this.susp = 0; this.wait = 0; this.path = null; this.inv = false; this.deaf = P.hard ? 4 : 7; this.cool = P.hard ? 9 : 16; const far = this.home.slice().sort((a, b) => b.distanceTo(P.pos) - a.distanceTo(P.pos))[0]; if (far) this.goTo(far, 1.35); this.onEvent('leave'); } break; }
      case 'chase': { mouth = 1; reach = cl(1.6 - dist * 0.35); bend = 0.42; lookAt(1); this.rp -= dt; const sees = heard || (dist < 2.6 && tch && !P.holding); if (sees) { this.lost = 0; this.last = P.pos.clone(); } else this.lost += dt; const sp = (P.hard ? 3.55 : 2.95) * (P.slow || 1);
        if (this.rp <= 0) { this.rp = 0.35; if (!this.goTo(this.last || P.pos, sp)) { this.lost += 0.35; } } this.follow(dt); if (dist < 1.15 && dy < 1.3 && P.alive) { if (sees || dist < 0.75) { this.onEvent('catch'); } } if (this.lost > 2.2) { this.mode = 'sniff'; this.stT = 0; this.susp = 0; this.sniffT = P.hard ? 6 : 4; this.onEvent('lost'); } break; }
      case 'girl': { this.speed = 0; this.stun -= dt * (P.quartzHit ? 0.55 : 1); if (this.stun <= 0) { this.mode = 'leave'; this.turned = false; this.susp = 0; const far = this.home.slice().sort((a, b) => b.distanceTo(P.pos) - a.distanceTo(P.pos))[0]; if (far) this.goTo(far, 1.5); this.onEvent('leave'); } break; }
      case 'leave': { bend = 0.5; if (this.follow(dt)) { this.mode = 'patrol'; this.wait = 2; this.path = null; } break; }
      case 'script': { if (this.script) this.script(dt, { dist, want, lookAt, turn: (y, k) => this.turn(y, k, dt), P }); mouth = this.sMouth || 0; reach = this.sReach || 0; bend = this.sBend ?? 0.3; break; }
    }
    this.cool = Math.max(0, (this.cool || 0) - dt); if (this.mode === 'patrol' && this.cool <= 0 && dist < 2.1 && tch && !this.path?.stair && this.world.los(new V3(this.pos.x, this.pos.y + 1.4, this.pos.z), P.eye)) { this.mode = 'sniff'; this.stT = 0; this.sniffT = P.hard ? 5.6 : 3.8; this.path = null; this.onEvent('sniff'); }
    { const ex = this.pos.x - P.pos.x, ez = this.pos.z - P.pos.z, h = Math.hypot(ex, ez); if (h < 0.78 && dy < 1 && this.mode !== 'chase' && P.alive) { const k = (0.78 - h) * Math.min(1, dt * 7), sx = h > 0.05 ? ex / h : Math.cos(this.yaw), sz = h > 0.05 ? ez / h : -Math.sin(this.yaw); this.pos.x += sx * k; this.pos.z += sz * k; this.world.push(this.pos, 0.2, this.pos.y + 0.4, this.pos.y + 1.5, (s) => !this.world.isDoor(s.id)); } }
    this.mouth = damp(this.mouth, mouth, 5, dt); this.reach = damp(this.reach, reach, 6, dt); this.bend = damp(this.bend, bend, 3.5, dt); this.kneel = damp(this.kneel, this.sKneel || 0, 3, dt); const mo = this.engine.U.uMorph; mo.value = this.forceMorph ?? damp(mo.value, this.mode === 'girl' ? 1 : cl(this.lit / 0.55) * 0.42, this.mode === 'girl' ? 5 : 3.2, dt); if (mo.value < 0.004) mo.value = 0; this.pose(dt); this.dist = dist; this.hy = this.head().y;
  }
  head() { return this.rig.at('head'); }
}
