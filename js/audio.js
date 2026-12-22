// Bütün sesler anlık sentezlenir: hiçbir ses dosyası yok.
// Telefonda takılmasın diye: tek yankı motoru çalışır, susan katmanlar durur, biten sesler sökülür, zamanlama hep biraz ileriye yapılır.
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TOUCH = navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches;

export class Sound {
  constructor() { this.on = false; this.vol = 0.9; this.loops = {}; this.src = new Set(); this.cam = null; this.light = 0; this.touch = TOUCH; }
  start() {
    if (this.on) { this.c.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = new C({ latencyHint: TOUCH ? 0.09 : 0.045 }); } catch { c = new C(); } this.c = c; this.on = true; c.resume?.();
    // çıkış: gümbürtü süzgeci > sıkıştırıcı > ses düzeyi > yumuşak tavan
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = TOUCH ? 70 : 28; hp.Q.value = 0.6;
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -18; cp.knee.value = 14; cp.ratio.value = 3; cp.attack.value = 0.006; cp.release.value = 0.28;
    this.master = c.createGain(); this.master.gain.value = this.vol * 0.56; const sh = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const v = (i / 1024 - 1) * 2, a = Math.abs(v); cv[i] = Math.sign(v) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } sh.curve = cv;
    this.dry = c.createGain(); this.dry.connect(hp); hp.connect(cp); cp.connect(this.master); this.master.connect(sh); sh.connect(c.destination);
    // gürültüler: döngü sonu başıyla kaynaştırılır, tıklamaz
    const sr = c.sampleRate, F = 6000, n = Math.floor(sr * 5) + F; this.le = (n - F) / sr; const mk = () => c.createBuffer(1, n, sr); this.white = mk(); this.pink = mk(); this.brown = mk(); const w = this.white.getChannelData(0), p = this.pink.getChannelData(0), bd = this.brown.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0, br = 0;
    for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; w[i] = x; b0 = 0.997 * b0 + 0.0299 * x; b1 = 0.985 * b1 + 0.0325 * x; b2 = 0.95 * b2 + 0.0484 * x; p[i] = (b0 + b1 + b2 + x * 0.05) * 1.1; br = (br + 0.02 * x) / 1.02; bd[i] = br * 3.4; }
    for (const a of [p, bd, w]) for (let i = 0; i < F; i++) { const t = i / F; a[i] = a[i] * Math.sqrt(t) + a[n - F + i] * Math.sqrt(1 - t); }
    // oda yankıları: hepsi hazır durur, yalnız bulunduğun odanınki bağlıdır
    this.rev = {}; this.send = c.createGain(); const T = { hall: [1.9, 0.5, 2600], room: [0.6, 0.3, 3200], tile: [1.2, 0.5, 4200], tunnel: [2.2, 0.55, 1500], cathedral: [3.2, 0.65, 2000], out: [0.3, 0.06, 2400] };
    for (const k in T) { const [len, g, lp] = T[k], L = Math.floor(sr * len), b = c.createBuffer(2, L, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, a = 0, e = 0; for (let i = 0; i < L; i++) { if (i % 64 === 0) { const t = i / L; a = 1 - Math.exp(-6.283 * lp * (1 - t * 0.75) / sr); e = Math.pow(1 - t, 3.2); } y += a * ((Math.random() * 2 - 1) - y); d[i] = y * e * (i < 400 ? i / 400 : 1); } for (let q = 0; q < 6; q++) { const at = Math.floor(R(0.006, 0.055) * sr), h = R(-0.35, 0.35), W = Math.floor(sr / lp / 2); for (let j = -W; j <= W; j++) d[at + j] += h * (0.5 + 0.5 * Math.cos(Math.PI * j / W)); } } const v = c.createConvolver(); v.buffer = b; const gn = c.createGain(); gn.gain.value = 0; v.connect(gn); this.rev[k] = { cv: v, g: gn, v: g, on: false }; }
    this.define(); this.room('hall');
  }
  get now() { return this.c.currentTime + 0.025; } // geç kalan zarf "çıt" sesi yapar
  setVol(v) { this.vol = v; if (this.on) this.master.gain.setTargetAtTime(v * 0.56, this.c.currentTime, 0.05); }
  room(k) {
    if (!this.on || this.rk === k || !this.rev[k]) return; this.rk = k; const t = this.c.currentTime, wire = (r, on) => { if (r.on === on) return; r.on = on; if (on) { this.send.connect(r.cv); r.g.connect(this.dry); } else { this.send.disconnect(r.cv); r.g.disconnect(); } };
    if (this.light < 1) wire(this.rev[k], true); for (const q in this.rev) if (this.rev[q].on) this.rev[q].g.gain.setTargetAtTime(q === k ? this.rev[q].v : 0, t, 0.18);
    clearTimeout(this.rT); this.rT = setTimeout(() => { for (const q in this.rev) if (q !== this.rk || this.light) wire(this.rev[q], false); }, 1100);
  }
  // konum: kamera uzayında yön, uzaklık, arkada ve başka katta boğulma
  place(s, first) {
    const cam = this.cam; let x = 0, y = 0, z = -1, d = 1; if (cam) { const p = cam.position, q = cam.quaternion, vx = s.p.x - p.x, vy = s.p.y - p.y, vz = s.p.z - p.z, qx = -q.x, qy = -q.y, qz = -q.z, qw = q.w, tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx); x = vx + qw * tx + qy * tz - qz * ty; y = vy + qw * ty + qz * tx - qx * tz; z = vz + qw * tz + qx * ty - qy * tx; d = Math.hypot(vx, vy, vz); s.fl = Math.abs(vy) > 3 ? 1 : 0; }
    const g = s.ref / (s.ref + 1.35 * (Math.max(d, s.ref) - s.ref)), back = d > 0.3 && z > 0 ? z / d : 0, f = clamp(15000 * Math.exp(-d / 15) * (1 - 0.5 * back) * (s.fl ? 0.4 : 1), 500, 15000), pan = clamp(x / Math.max(0.6, Math.hypot(x, z)), -1, 1) * 0.86, t = this.c.currentTime;
    const set = (a, v, k, e) => { if (first) a.value = v; else if (Math.abs(v - s[k]) > e) a.setTargetAtTime(v, t, 0.04); else return; s[k] = v; };
    set(s.d.gain, g, 'vg', 0.01 * g); set(s.lp.frequency, f, 'vf', 0.06 * f); if (s.sd) set(s.sd.gain, s.rev * Math.pow(g, 0.65), 'vr', 0.02);
    if (s.h) { const u = Math.max(d, 0.2); for (const [k, v] of [['positionX', x / u], ['positionY', y / u], ['positionZ', z / u]]) if (first || Math.abs(v - s[k]) > 0.02) { s.pn[k].value = v; s[k] = v; } } else set(s.pn.pan, pan, 'vp', 0.015);
  }
  listener(cam) {
    if (!this.on) return; this.cam = cam; const t = this.c.currentTime; if (t - (this.lT ?? -1) < 0.03) return; this.lT = t;
    for (const s of this.src) { if (t > s.end + 0.4) { s.kill(); this.src.delete(s); } else if (s.p) this.place(s); }
  }
  // çıkış düğümü: konumlu ya da düz. hr: kulaklıkta yönü en iyi veren, pahalı yöntem (yalnız bilgisayarda, Leyla için)
  out(pos, gain = 1, rev = 0.5, ref = 1.6, hr = false) {
    const c = this.c, g = c.createGain(); g.gain.value = gain; const s = { g, p: pos ? { x: pos.x, y: pos.y, z: pos.z } : null, ref, rev, end: this.now + 0.3 }, all = [g];
    if (rev > 0 && this.light < 1) { s.sd = c.createGain(); s.sd.gain.value = rev; s.sd.connect(this.send); all.push(s.sd); }
    if (pos) { s.lp = c.createBiquadFilter(); s.lp.type = 'lowpass'; s.lp.Q.value = 0.4; s.d = c.createGain(); s.h = hr && !TOUCH && this.light < 1; if (s.h) { s.pn = c.createPanner(); s.h = !!s.pn.positionX; } if (s.h) { s.pn.panningModel = 'HRTF'; s.pn.rolloffFactor = 0; } else s.pn = c.createStereoPanner ? c.createStereoPanner() : { pan: { value: 0, setTargetAtTime() {} } }; g.connect(s.lp); s.lp.connect(s.d); if (s.pn.connect) { s.d.connect(s.pn); s.pn.connect(this.dry); all.push(s.pn); } else s.d.connect(this.dry); if (s.sd) s.lp.connect(s.sd); all.push(s.lp, s.d); this.place(s, true); } else { g.connect(this.dry); if (s.sd) g.connect(s.sd); }
    s.kill = () => { for (const n of all) n.disconnect(); }; g.src = s; this.src.add(s); return g;
  }
  hold(o, t) { if (o?.src && t > o.src.end) o.src.end = t; }
  get busy() { return this.src.size > (TOUCH ? 9 : 18) - 4 * this.light; }
  noise(buf, t, d, o, { f = 1000, q = 1, type = 'bandpass', f2, a = 0.006, g = 1, rate = 1, curve = 'exp' } = {}) { const c = this.c, s = c.createBufferSource(); t = Math.max(t, this.now); s.buffer = buf; s.loop = true; s.loopEnd = this.le; s.playbackRate.value = rate; const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (f2) b.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); const e = c.createGain(); a = Math.min(a, d * 0.4); e.gain.value = 0; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); if (curve === 'exp') e.gain.exponentialRampToValueAtTime(0.0001, t + d); else { e.gain.setValueAtTime(g, t + Math.max(a, d * 0.6)); e.gain.linearRampToValueAtTime(0, t + d); } s.connect(b); b.connect(e); e.connect(o); s.start(t, Math.random() * 4); s.stop(t + d + 0.03); s.onended = () => { s.disconnect(); b.disconnect(); e.disconnect(); }; this.hold(o, t + d); return { s, b, e }; }
  tone(t, d, o, { f = 200, f2, type = 'sine', g = 0.3, a = 0.005, lp } = {}) { const c = this.c, s = c.createOscillator(); t = Math.max(t, this.now); s.type = type; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + d); const e = c.createGain(); e.gain.value = 0; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + d); let b; s.connect(e); if (lp) { b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; e.connect(b); b.connect(o); } else e.connect(o); s.start(t); s.stop(t + d + 0.03); s.onended = () => { s.disconnect(); e.disconnect(); b?.disconnect(); }; this.hold(o, t + d); return { s, e }; }
  // derin vuruş: küçük hoparlörde de duyulsun diye üst katı da çalar
  thump(t, d, o, f, g) { this.tone(t, d, o, { f, f2: f * 0.6, g: g * (TOUCH ? 0.5 : 0.85), a: 0.008 }); this.tone(t, d * 0.7, o, { f: f * 2.1, f2: f * 1.3, g: g * (TOUCH ? 0.6 : 0.28), a: 0.006 }); }

  // --- sürekli katmanlar: yalnız duyulurken yaşar ---
  define() {
    const c = this.c, layer = (build) => () => { const g = c.createGain(); g.gain.value = 0; const run = [], nodes = [g], l = { g, v: 0, q: 0 }, osc = (f, a, to, type = 'sine') => { const o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.value = f; k.gain.value = a; o.connect(k); k.connect(to); o.start(); run.push(o); nodes.push(k); return { o, k }; }, buf = (b, to) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = this.le; s.connect(to); s.start(0, Math.random() * 4); run.push(s); }, filt = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); nodes.push(b); return b; }; l.rev = !!build({ g, osc, buf, filt, l }); g.connect(this.dry); if (l.rev) g.connect(this.send); l.stop = () => { for (const r of run) { r.stop(); r.disconnect(); } for (const n of nodes) n.disconnect(); }; return l; };
    this.def = {
      wind: layer(({ g, osc, buf, filt }) => { const l = filt('lowpass', 1100, 0.5, g), b = filt('bandpass', 380, 1.1, l); osc(0.07, 150, b.frequency); osc(0.19, 70, b.frequency); buf(this.pink, b); }),
      howl: layer(({ g, osc, buf, filt }) => { const b = filt('bandpass', 700, 12, g); osc(0.11, 180, b.frequency); osc(0.043, 140, b.frequency); buf(this.pink, b); }),
      low: layer(({ g, buf, filt }) => { buf(this.brown, filt('lowpass', TOUCH ? 170 : 110, 0.7, g)); }),
      fire: layer(({ g, buf, filt }) => { buf(this.brown, filt('lowpass', 340, 0.7, g)); }),
      buzz: layer(({ g, osc }) => { osc(100, 0.7, g); osc(200, 0.22, g); osc(300, 0.06, g); }),
      quartz: layer(({ g, osc }) => { for (const [f, a] of [[622, 0.05], [933, 0.035], [1244.6, 0.02], [97, 0.14]]) { const { k } = osc(f, a, g); osc(R(3, 6), a * 0.45, k.gain); } return true; }),
      drone: layer(({ g, osc, filt, l }) => { const b = l.b = filt('lowpass', 170, 0.6, g); for (const [f, a] of TOUCH ? [[82.4, 0.2], [83.1, 0.2], [123.8, 0.12]] : [[41.2, 0.26], [41.5, 0.26], [61.9, 0.16], [87.3, 0.07]]) osc(f, a, b, 'triangle'); return true; }),
      strings: layer(({ g, osc, filt }) => { const b = filt('lowpass', 1150, 0.5, g); for (const f of this.light ? [311.1, 329.6, 349.2] : [311.1, 329.6, 349.2, 622.3, 659.3]) { const { o } = osc(f, f > 500 ? 0.035 : 0.06, b, 'sawtooth'); osc(R(4.5, 6.5), f * 0.007, o.frequency); } return true; }),
    };
  }
  lev(name, v, k = 0.6) {
    if (!this.on || !this.def[name]) return; let l = this.loops[name]; const t = this.c.currentTime; if (v < 0.0008) v = 0;
    if (!l) { if (!v) return; l = this.loops[name] = this.def[name](); }
    if (v !== l.v && (v === 0 || Math.abs(v - l.v) > Math.max(0.0015, 0.05 * l.v))) { l.v = v; l.g.gain.setTargetAtTime(v, t, k); l.q = v ? 0 : t + k * 7 + 0.2; }
    if (l.q && t > l.q) { l.stop(); delete this.loops[name]; }
  }
  update(dt, s) { // s: {out, wind, tension, chase, fire, near, buzz, wet, pos}
    if (!this.on) return; const t = this.c.currentTime; const w = s.wind; this.lev('wind', 0.006 + 0.022 * w + 0.055 * w * w); this.lev('howl', 0.022 * w + 0.02 * w * w); this.lev('low', 0.05); this.lev('fire', 0.2 * s.fire); this.lev('drone', 0.02 + 0.25 * s.tension, 0.8); this.lev('strings', 0.27 * s.chase, s.chase > 0.5 ? 0.15 : 0.9); this.lev('buzz', 0.007 * (s.buzz || 0), 0.12);
    const dr = this.loops.drone, df = 150 + 330 * s.tension; if (dr && Math.abs(df - (dr.f || 0)) > 12) { dr.f = df; dr.b.frequency.setTargetAtTime(df, t, 0.6); }
    this.hbT = (this.hbT || 0) - dt; const hb = Math.max(s.tension, s.chase); if (hb > 0.22 && this.hbT < 0) { this.hbT = 1.05 - 0.62 * hb; const o = this.out(null, 0.5 * hb + 0.12, 0), n = this.now; this.thump(n, 0.17, o, 60, 0.9); this.thump(n + 0.17, 0.2, o, 52, 0.65); }
    this.crT = (this.crT ?? 8) - dt; if (this.crT < 0) { this.crT = R(9, 28); if (s.pos && !this.busy) { const a = R(0, 6.28), d = R(5, 13), p = { x: s.pos.x + Math.cos(a) * d, y: s.pos.y + R(-1, 4), z: s.pos.z + Math.sin(a) * d }; [() => this.creak(p, 0.35), () => this.knock(p), () => this.creak(p, 0.25, 1.5), () => this.drip(p), () => this.scrape(p)][Math.floor(R(0, 5))](); } }
    if (s.wet) { this.drT = (this.drT || 0) - dt; if (this.drT < 0) { this.drT = R(0.6, 2.8); if (!this.busy) { const a = R(0, 6.28), d = R(1.5, 8); this.drip({ x: s.pos.x + Math.cos(a) * d, y: s.pos.y - 1.4, z: s.pos.z + Math.sin(a) * d }); } } }
    this.watch(dt);
  }
  // cihaz sese yetişemiyorsa (tarayıcı sayıyorsa) yankıyı ve pahalı katmanları bırak
  watch(dt) { this.wT = (this.wT ?? 6) - dt; if (this.wT > 0 || this.light > 1) return; this.wT = 5; let n; try { n = this.c.playbackStats?.underrunEvents; } catch { /* yok */ } if (!(n >= 0)) return; const k = n - (this.un ?? n); this.un = n; this.uk = k > 2 ? (this.uk || 0) + 1 : 0; if (this.uk > 1) { this.uk = 0; this.light++; const r = this.rk; this.rk = null; this.room(r); } }

  // --- tek seferlik sesler ---
  step(k, v = 1, p = null) {
    if (!this.on) return; const t = this.now, o = this.out(p, 1.7 * v, 0.3), r = R(0.88, 1.12);
    if (k === 'wood') { this.tone(t, 0.1, o, { f: 122 * r, f2: 66, g: 0.75 }); this.tone(t, 0.12, o, { f: 214 * r, f2: 168 * r, g: 0.22 }); this.noise(this.pink, t, 0.09, o, { f: 420 * r, q: 0.8, g: 0.8 }); this.noise(this.pink, t + 0.07, 0.06, o, { f: 620 * r, q: 0.8, g: 0.3 }); if (Math.random() < 0.07 && !this.busy) this.creak(p, 0.1 * v, 1.6); }
    else if (k === 'wet') { this.noise(this.pink, t, 0.15, o, { f: 620 * r, f2: 1500, q: 0.8, g: 0.6 }); this.noise(this.pink, t, 0.08, o, { f: 260, q: 0.7, g: 0.9 }); this.tone(t + 0.05, 0.05, o, { f: 780 * r, f2: 1350 * r, g: 0.06 }); }
    else if (k === 'snow') { for (let i = 0; i < 4; i++) this.noise(this.pink, t + i * 0.028, 0.06, o, { f: R(900, 2100), q: 1.1, a: 0.012, g: 0.42 }); }
    else { this.tone(t, 0.07, o, { f: 138 * r, f2: 78, g: 0.6 }); this.noise(this.pink, t, 0.06, o, { f: 760 * r, q: 0.6, g: 0.75 }); this.noise(this.pink, t + 0.065, 0.06, o, { f: 1250 * r, q: 0.7, a: 0.012, g: 0.28 }); }
  }
  creak(p, g = 0.6, r = 1) {
    if (!this.on) return; const c = this.c, t = this.now, d = R(0.8, 1.6) / Math.sqrt(r), o = this.out(p, g * 1.5, 0.6), s = c.createOscillator(), n = 10; s.type = 'sawtooth'; const f0 = R(125, 215) * r; s.frequency.setValueAtTime(f0, t); const e = c.createGain(); e.gain.value = 0; e.gain.setValueAtTime(0, t); for (let i = 1; i <= n; i++) { const u = i / n; s.frequency.linearRampToValueAtTime(f0 * (1 + 0.55 * u + R(-0.16, 0.16)), t + d * u); e.gain.linearRampToValueAtTime(i === n ? 0 : 0.42 * Math.sin(Math.PI * u) * R(0.45, 1), t + d * u); }
    const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; l.Q.value = 0.4; s.connect(l); l.connect(e); const N = [s, l, e]; for (const [f, q, a] of [[430 * r, 4, 1], [860 * r, 5, 0.55], [1450 * r, 5, 0.2]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * R(0.9, 1.1); b.Q.value = q; const k = c.createGain(); k.gain.value = a; e.connect(b); b.connect(k); k.connect(o); N.push(b, k); } s.start(t); s.stop(t + d + 0.02); s.onended = () => N.forEach((x) => x.disconnect()); this.hold(o, t + d);
  }
  door(p, open) { if (!this.on) return; const t = this.now, o = this.out(p, 1.9, 0.5); this.noise(this.pink, t, 0.035, o, { f: 1700, q: 1.5, a: 0.003, g: 0.9 }); this.tone(t, 0.06, o, { f: 390, f2: 230, g: 0.3, type: 'triangle' }); this.tone(t + 0.07, 0.05, o, { f: 260, f2: 180, g: 0.2, type: 'triangle' }); if (open) this.creak(p, 0.7); else setTimeout(() => this.slam(p, 0.4), 480); }
  slam(p, g = 1) { if (!this.on) return; const t = this.now, o = this.out(p, 1.9 * g, 1); this.thump(t, 0.5, o, 88, 1); this.noise(this.brown, t, 0.6, o, { type: 'lowpass', f: 900, f2: 90, q: 0.5, g: 1.5 }); this.noise(this.pink, t, 0.08, o, { f: 1100, q: 0.6, g: 1 }); for (let i = 0; i < 4; i++) this.tone(t + 0.07 + i * R(0.04, 0.07), 0.07, o, { f: R(500, 1300), g: 0.1 / (i + 1), type: 'triangle' }); }
  lockd(p) { if (!this.on) return; const t = this.now, o = this.out(p, 3, 0.4); for (let i = 0; i < 4; i++) { const u = t + i * 0.085 + R(0, 0.012); this.noise(this.pink, u, 0.045, o, { f: R(900, 1700), q: 2.2, a: 0.003, g: 0.75 }); this.tone(u, 0.06, o, { f: R(180, 260), g: 0.32, type: 'triangle' }); } }
  key(p) { if (!this.on) return; const t = this.now, o = this.out(p, 0.8, 0.4); for (let i = 0; i < 6; i++) this.tone(t + i * R(0.03, 0.07), 0.26, o, { f: R(2100, 4600), g: 0.13 }); }
  paper() { if (!this.on) return; const t = this.now, o = this.out(null, 0.9, 0.12); for (let i = 0; i < 6; i++) this.noise(this.pink, t + i * 0.042 + R(0, 0.02), R(0.05, 0.11), o, { f: R(1300, 3200), q: 0.8, a: 0.015, g: R(0.15, 0.5) }); }
  click(g = 0.5) { if (!this.on) return; const t = this.now, o = this.out(null, g * 2.6, 0.1); this.noise(this.pink, t, 0.022, o, { f: 1900, q: 1.4, a: 0.002, g: 1 }); this.tone(t, 0.03, o, { f: 620, f2: 420, g: 0.25, type: 'triangle', a: 0.002 }); this.noise(this.pink, t + 0.045, 0.018, o, { f: 1400, q: 1.4, a: 0.002, g: 0.5 }); }
  knock(p) { if (!this.on) return; let t = this.now; const o = this.out(p, 1.3, 0.9), n = Math.floor(R(1, 4)); for (let i = 0; i < n; i++) { this.thump(t, 0.16, o, R(82, 125), 0.8); this.noise(this.pink, t, 0.04, o, { f: 520, q: 0.8, g: 0.35 }); t += R(0.28, 0.5); } }
  scrape(p) { if (!this.on) return; const t = this.now, o = this.out(p, 0.8, 0.9); this.noise(this.pink, t, R(0.9, 1.9), o, { f: R(260, 480), f2: R(220, 700), q: 3, a: 0.35, g: 0.8, curve: 'lin' }); }
  drip(p) { if (!this.on) return; const t = this.now, o = this.out(p, 1.0, 1), f = R(850, 1500); this.tone(t, 0.06, o, { f, f2: f * 1.7, g: 0.3 }); this.tone(t + 0.05, 0.11, o, { f: f * 0.7, f2: f * 1.2, g: 0.1 }); }
  thunder(near = 1) { if (!this.on) return; const t = this.now, o = this.out(null, 0.62 * near, 0.6), d = R(4, 7); if (near > 0.8) this.noise(this.pink, t, 0.5, o, { f: 900, f2: 160, q: 0.4, a: 0.02, g: 1.1 }); const n = this.noise(this.brown, t, d, o, { type: 'lowpass', f: 420, f2: 70, q: 0.4, a: 0.08, g: 1.4 }); const e = n.e.gain; e.cancelScheduledValues(t + 0.09); for (let i = 1; i < 9; i++) e.linearRampToValueAtTime(R(0.25, 1.2) * (1 - i / 9), t + i * d / 10); e.linearRampToValueAtTime(0, t + d); this.tone(t, 2.4, o, { f: 56, f2: 36, g: 0.55, a: 0.12 }); }
  // nefes: into=true içeri çekme (Leyla), false: verme (serbest kalanlar)
  breath(p, d, into, g = 1, o0 = {}) {
    if (!this.on) return; const c = this.c, t = this.now, soft = !!o0.soft, o = this.out(p, g * (soft ? 1.2 : 1.75), soft ? 0.3 : 0.75, 2.2, into && !soft), e = c.createGain(), N = [e]; e.gain.value = 0; e.gain.setValueAtTime(0.0001, t); if (into) { e.gain.linearRampToValueAtTime(0.35, t + d * 0.35); e.gain.linearRampToValueAtTime(1, t + d * 0.86); e.gain.linearRampToValueAtTime(0.0001, t + d); } else { e.gain.linearRampToValueAtTime(1, t + d * 0.14); e.gain.exponentialRampToValueAtTime(0.001, t + d); } e.connect(o); const pc = o0.pitch || 1, s = c.createBufferSource(); s.buffer = this.pink; s.loop = true; s.loopEnd = this.le; s.start(t, Math.random() * 4); s.stop(t + d + 0.05); N.push(s);
    for (const [f, q, a] of soft ? [[400, 2.2, 1], [980, 3.5, 0.6], [1900, 4, 0.22]] : [[430, 3, 1], [1100, 4.5, 0.75], [2250, 5, 0.38], [3800, 2, 0.08]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * pc * (into ? 0.8 : 1.1), t); b.frequency.linearRampToValueAtTime(f * pc * (into ? 1.4 : 0.72), t + d); const k = c.createGain(); k.gain.value = a; s.connect(b); b.connect(k); k.connect(e); N.push(b, k); }
    if (into && !soft) { const w = c.createOscillator(); w.type = 'triangle'; w.frequency.setValueAtTime(148 * pc, t); w.frequency.linearRampToValueAtTime(236 * pc, t + d * 0.9); const m = c.createGain(); m.gain.value = 0.055; const l = c.createOscillator(); l.frequency.value = 11; const lg = c.createGain(); lg.gain.value = 0.03; l.connect(lg); lg.connect(m.gain); w.connect(m); m.connect(e); w.start(t); w.stop(t + d); l.start(t); l.stop(t + d); N.push(w, m, l, lg); }
    s.onended = () => N.forEach((x) => x.disconnect()); this.hold(o, t + d);
  }
  gasp() { this.breath(null, 0.5, true, 0.5, { soft: 1, pitch: 1.1 }); setTimeout(() => this.breath(null, 0.7, false, 0.4, { soft: 1, pitch: 1 }), 520); }
  sting(k = 1) { if (!this.on) return; const t = this.now, o = this.out(null, 1.05 * k, 0.7); for (const f of [98, 103.8, 146.8, 155.6, 622, 659, 698, 1318]) this.tone(t, R(1.2, 2.6), o, { f: f * R(0.995, 1.005), f2: f * R(0.94, 1.03), type: 'sawtooth', g: 0.11, a: 0.012, lp: 2000 }); this.noise(this.pink, t, 0.6, o, { f: 1500, f2: 220, q: 0.6, a: 0.01, g: 1 }); this.thump(t, 1.4, o, 66, 0.8); }
  swell(d = 3, g = 0.5) { if (!this.on) return; const t = this.now, c = this.c, o = this.out(null, g, 0.8), e = c.createGain(), b = c.createBiquadFilter(), N = [e, b]; b.type = 'lowpass'; b.Q.value = 0.5; b.frequency.setValueAtTime(260, t); b.frequency.exponentialRampToValueAtTime(1500, t + d); e.gain.value = 0; e.gain.setValueAtTime(0.001, t); e.gain.exponentialRampToValueAtTime(1.3, t + d * 0.93); e.gain.linearRampToValueAtTime(0, t + d); b.connect(e); e.connect(o); let s; for (const f of [110, 116.5, 233, 246.9, 466]) { s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.97, t); s.frequency.linearRampToValueAtTime(f * 1.03, t + d); const k = c.createGain(); k.gain.value = 0.08; s.connect(k); k.connect(b); s.start(t); s.stop(t + d); N.push(s, k); } s.onended = () => N.forEach((x) => x.disconnect()); this.hold(o, t + d); }
  glass(p) { if (!this.on) return; const t = this.now, o = this.out(p, 2, 0.7); this.noise(this.white, t, 0.1, o, { f: 3600, q: 0.6, g: 0.55 }); for (let i = 0; i < 12; i++) this.tone(t + R(0, 0.35), R(0.08, 0.4), o, { f: R(1900, 6200), g: R(0.03, 0.12) }); }
  phone(p) { if (!this.on) return; const t = this.now, o = this.out(p, 1.7, 0.7); for (let i = 0; i < 34; i++) { this.tone(t + i * 0.045, 0.1, o, { f: i % 2 ? 1180 : 1420, g: 0.2, type: 'triangle' }); if (!this.light) this.tone(t + i * 0.045, 0.12, o, { f: i % 2 ? 2960 : 3560, g: 0.05 }); } }
  tick(p, g = 0.4) { if (!this.on) return; const t = this.now, o = this.out(p, g * 2.2, 0.5); this.noise(this.pink, t, 0.02, o, { f: 2100, q: 3, a: 0.002, g: 1.1 }); this.tone(t, 0.035, o, { f: 1050, g: 0.18, a: 0.002 }); }
  groan(p, g = 0.8) { if (!this.on) return; const t = this.now, o = this.out(p, g, 1), d = R(2.5, 4.5); for (const f of [58, 87, 131]) this.tone(t, d, o, { f: f * R(0.95, 1.05), f2: f * R(0.6, 0.85), type: 'triangle', g: 0.34, a: 0.6, lp: 420 }); this.noise(this.brown, t, d, o, { type: 'lowpass', f: 300, g: 0.7, a: 0.5 }); }
  steam(p, d = 1.6) { if (!this.on) return; const t = this.now, o = this.out(p, 0.5, 0.5); this.noise(this.pink, t, d, o, { f: 3000, f2: 1600, q: 0.5, a: 0.08, g: 1.2 }); }
  // ninni: hicaz makamında özgün ezgi, müzik kutusu tınısıyla
  lullaby(p, { slow = 1, g = 0.5, pad = false, n = 99 } = {}) { if (!this.on) return 0; const A = 440, N = [0, 1, 4, 5, 7, 8, 10, 12], S = [[0, 2], [1, 1], [2, 2], [3, 1], [2, 1], [1, 1], [0, 1], [0, 3], [3, 2], [4, 1], [5, 1], [4, 1], [3, 1], [2, 1], [3, 1], [1, 1], [0, 3], [4, 2], [7, 1], [6, 1], [5, 1], [4, 1], [5, 1], [4, 1], [3, 1], [4, 3], [3, 1], [2, 1], [1, 1], [2, 2], [1, 1], [0, 4]], o = this.out(p, g, 0.9, 3); let t = this.now + 0.03; S.slice(0, n).forEach(([i, l], k) => { const f = A * Math.pow(2, N[i] / 12), d = 0.42 * slow * l; for (const [m, a, q] of [[1, 0.3, 1.8], [2.76, 0.08, 0.7], [5.4, 0.025, 0.3]]) this.tone(t, q * slow, o, { f: f * m * R(0.998, 1.002), g: a, a: 0.003 }); if (k % 3 === 0) this.tone(t, 2.2 * slow, o, { f: f / 2, g: 0.09 }); if (pad) for (const r of [0.25, 0.5, 0.75]) this.tone(t, d * 3.4, o, { f: f * r, g: 0.05, a: d, type: 'triangle' }); t += d; }); return (t - this.c.currentTime) * 1000; }
  radio(p, d = 9) { if (!this.on) return; const t = this.now, o = this.out(p, 0.24, 0.4), n = this.noise(this.pink, t, d, o, { f: 1100, q: 0.9, a: 0.4, g: 0.8, curve: 'lin' }), b = n.b.frequency; for (let i = 1; i < 14; i++) b.linearRampToValueAtTime(R(600, 1900), t + i * d / 14); this.tone(t, d, o, { f: 520, f2: 1300, g: 0.07, a: 0.5 }); }
}
