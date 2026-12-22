// Görüntü motoru: sahne kurulumu, gölge haritası, ayna, hacimsel ışık, SSR, TAA, bloom, film
import * as THREE from './three.module.min.js';
import { COMMON, SPOT, OUTSIDE, VERT, FRAG } from './shaders.js';
import { makeTextures, noiseTexture } from './textures.js';
import { drawAtlas } from './atlas.js';
import { NOW, PAST } from './build.js';

export const QUALITY = {
  low: { px: 0.62, maxPx: 900, sh: 1024, shn: 4, vol: 9, ssr: 0, ao: 0, tex: 512, dust: 500, mir: 384 },
  mid: { px: 0.85, maxPx: 1500, sh: 1024, shn: 6, vol: 14, ssr: 16, ao: 5, tex: 512, dust: 900, mir: 512 },
  high: { px: 1, maxPx: 2300, sh: 2048, shn: 8, vol: 22, ssr: 28, ao: 8, tex: 1024, dust: 1600, mir: 768 },
};
const V3 = THREE.Vector3;
const UV = { linen: 3, gauze: 3, wool: 2.2, leather: 2.5, enamel: 1.2, metal: 1.2, iron: 1.5, files: 2, doorp: 1.1, frost: 1.2 };
const DEF = { atlas: 'ATLAS BLEND NODIRT', stain: 'ATLAS BLEND STAINB NODIRT', film: 'FILM FLAT BLEND NODIRT', glass: 'GLASS FLAT BLEND NODIRT', window: 'WINDOW FLAT NODIRT', frost: 'FROST NODIRT', gauze: 'GAUZE SWAY NODIRT', water: 'WATER FLAT NODIRT', puddle: 'WATER PUDDLE FLAT BLEND NODIRT', emis: 'EMIS=1 FLAT NODIRT', emisx: 'EMIS=2 FLAT NODIRT', snow: 'SNOW NODIRT', mirror: 'MIRROR FLAT NODIRT', dark: 'DARKV FLAT NODIRT' };
const NOBAKE = new Set(['glass', 'window', 'emis', 'emisx', 'dark']);
const NOCAST = new Set(['atlas', 'stain', 'film', 'glass', 'window', 'puddle', 'water', 'emis', 'emisx', 'dark', 'gauze', 'mirror']);
const TWO = new Set(['gauze', 'film', 'glass', 'linen', 'wool', 'leather']);
const loadImg = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('yüklenemedi: ' + u)); i.src = u; });

export class Engine {
  constructor(canvas, q = 'high') {
    this.q = { ...QUALITY[q] }; this.qname = q;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false });
    r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);
    r.setOpaqueSort((a, b) => a.object.userData.z - b.object.userData.z);
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(68, 1, 0.04, 90); this.shCam = new THREE.PerspectiveCamera(60, 1, 0.12, 16);
    this.frame = 0; this.scale = 1; this.time = 0; this.rooms = {}; this.dyn = {}; this.creatures = []; this.mirrors = []; this.mirM = [];
    const v = (x) => ({ value: x });
    this.U = {
      uSpP: v(new V3()), uSpD: v(new V3(0, 0, 1)), uSpC: v(new V3()), uSpA: v(new THREE.Vector4(0.8, 0.9, 0, 9)), uShM: v(new THREE.Matrix4()), tSh: v(null), uFrame: v(0),
      uTime: v(0), uBolt: v(0), uDawn: v(0), uStorm: v(1), tNz: v(null), tVB: v(null), tLA: v(null), tLB: v(null), uLs: v([1, 1, 1, 1, 1, 1]),
      uLampC: v(new V3(1.0, 0.62, 0.30)), uSkyC: v(new V3(0.22, 0.34, 0.60)), uFlC: v(new V3()), uPastC: v(new V3(1.5, 0.98, 0.56)),
      uBP: v([new V3(), new V3()]), uBN: v([new V3(0, 1, 0), new V3(0, 1, 0)]), uBC: v([new V3(), new V3()]), uPL: v([new THREE.Vector4(0, -99, 0, 1), new THREE.Vector4(0, -99, 0, 1)]), uPC: v([new V3(), new V3()]),
      uFade: v(0), tMir: v(null), uMirM: v(new THREE.Matrix4()), uMirOn: v(0), uUvSk: v(1.6), uUvP: v(0.5), uMorph: v(0), uSunK: v(0), uNear: v(0),
    };
    this.probe = v(new V3()); this.view = { exposure: 1, fade: 0, vign: 1, grain: 1, inhale: 0, tint: new V3(1, 1, 1), white: 0, fog: new THREE.Vector4(0.004, 0.006, 0.0095, 0.012), blur: 0, sat: 1 };
    this.flashMoon = 0.03;
  }

  async load(level, onP) {
    const { r, U } = this;
    this.level = level;
    onP(0.02, 'Işık haritaları açılıyor');
    const meta = this.meta = await (await fetch('data/light.json')).json();
    const names = ['sky', 'flash', 'lamp', 'ao', 'past', 'aux', 'du', 'dv'];
    let n = 0; const imgs = await Promise.all([...names.map((k) => 'data/lm_' + k + '.webp'), 'data/vb.png'].map((u) => loadImg(u).then((i) => { onP(0.02 + 0.2 * ++n / 9, 'Işık haritaları açılıyor'); return i; })));
    const tx = imgs.map((i, k) => { const t = new THREE.Texture(i); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; if (k === 8) t.premultiplyAlpha = false; return t; });
    const packed = (a) => { const rt = new THREE.WebGLRenderTarget(meta.size, meta.h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); this.blit(rt, 'uniform sampler2D a,b,c,d;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(texelFetch(a,p,0).r,texelFetch(b,p,0).r,texelFetch(c,p,0).r,texelFetch(d,p,0).r);}', { a: a[0], b: a[1], c: a[2], d: a[3] }); return rt.texture; };
    U.tLA.value = packed(tx.slice(0, 4)); U.tLB.value = packed(tx.slice(4, 8)); tx.slice(0, 8).forEach((t) => t.dispose());
    U.tVB.value = tx[8]; U.uLs.value = [meta.scale[0], meta.scale[1], meta.scale[2], 1, meta.scale[4], meta.scale[5]];
    U.tNz.value = noiseTexture();
    this.tex = await makeTextures(r, this.q.tex, (p) => onP(0.22 + 0.4 * p, 'Duvarlar çürütülüyor'));
    const at = new THREE.CanvasTexture(drawAtlas()); at.anisotropy = 8; at.generateMipmaps = true; at.minFilter = THREE.LinearMipmapLinearFilter; at.premultiplyAlpha = false; this.atlasTex = at;
    onP(0.66, 'Odalar diziliyor'); await new Promise((q) => setTimeout(q));
    this.buildMeshes(level); this.buildTargets(); this.buildPost(); this.buildDust(); this.buildSky();
    onP(0.8, 'Gölgelendiriciler derleniyor');
  }

  worldMaterial(mat, o = {}) {
    const { U, q } = this, tex = this.tex[{ frost: 'enamel', carpet: 'wool' }[mat] || mat] || this.tex.enamel;
    const room = o.room || { rm: { value: new THREE.Vector4(0, 1, 0, 0) }, aux: { value: new V3(1, 0.4, 0.1) } };
    const defs = { SHN: q.shn, NB: 26 };
    for (const d of (DEF[mat] || '').split(' ').filter(Boolean)) { const [k, v] = d.split('='); defs[k] = v || 1; }
    if (o.kind === 'l') defs.LM = 1; else if (o.kind === 'v' && !NOBAKE.has(mat)) defs.VB = 1;
    if (o.phase === NOW) defs.PH_NOW = 1; if (o.phase === PAST) defs.PH_PAST = 1;
    Object.assign(defs, o.defs || {});
    const atl = mat === 'atlas' || mat === 'stain' || mat === 'film';
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, defines: defs, side: o.two || TWO.has(mat) ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: 'precision highp float;precision highp int;precision highp sampler2D;\n' + VERT.replace('vC=aCol;', 'vC=aCol*2.;'),
      fragmentShader: COMMON + SPOT + (defs.WINDOW ? OUTSIDE : 'uniform float uTime;') + 'uniform float uUvSk,uUvP;\n' + FRAG,
      uniforms: { ...U, tA: { value: atl ? this.atlasTex : tex[0] }, tB: { value: atl ? this.atlasTex : tex[1] }, tN: { value: tex[2] }, uMet: { value: new THREE.Vector2(mat === 'metal' ? 1 : 0, mat === 'metal' ? 0.8 : 0) }, uTint: { value: o.tint || new V3(1, 1, 1) }, uUvS: { value: atl || ['window', 'mirror', 'glass'].includes(mat) ? 1 : 0.5 * (UV[mat] || 1) }, uVW: { value: new THREE.Vector2(o.off || 0, this.meta.vw) }, uRm: room.rm, uAuxC: room.aux, uProbe: o.probe || this.probe },
    });
    m.uniforms.uVW.value = [o.off || 0, this.meta.vw];
    if (defs.BLEND) { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; if (atl || mat === 'puddle') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; } }
    if (mat === 'emis' && o.tintRef) m.uniforms.uTint = o.tintRef;
    return m;
  }

  buildMeshes(level) {
    const b = level.b, meta = this.meta; b.pack(meta.size);
    for (const id in level.rooms) this.rooms[id] = { id, rm: { value: new THREE.Vector4(0, 1, 0, 0) }, aux: { value: new V3(1, 0.4, 0.1) }, vis: true, meshes: [], probe: { value: new V3() } };
    const aux = { rontgen: [0.55, 0.8, 1.0], karanlik: [1, 0.035, 0.012], kazan: [1, 0.36, 0.08], nefeslik: [0.28, 0.55, 1.1] };
    for (const k in aux) this.rooms[k].aux.value.set(...aux[k]);
    let off = 0;
    for (const c of b.chunks.values()) {
      const n = c.pos.length / 3, bake = c.kind === 'v' && !NOBAKE.has(c.mat), my = off; if (bake) off += n;
      const g = new THREE.BufferGeometry(), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), pos = new Float32Array(c.pos), d = c.dyn && b.dyns[c.dyn];
      const nr = c.nor; if (d) { const v = new V3(), nm = new THREE.Matrix3().setFromMatrix4(d.inv); for (let i = 0; i < n; i++) { v.fromArray(pos, i * 3).applyMatrix4(d.inv).toArray(pos, i * 3); v.fromArray(nr, i * 3).applyMatrix3(nm).normalize().toArray(nr, i * 3); } }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { nor[i * 4 + k] = Math.round(nr[i * 3 + k] * 127); col[i * 4 + k] = Math.min(255, Math.round(c.col[i * 3 + k] * 127.5)); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.uv), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true));
      if (c.kind === 'l') { const lm = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { const ch = c.lm[i * 3], a = c.lm[i * 3 + 1], e = c.lm[i * 3 + 2]; lm[i * 2] = Math.round((ch.x + 0.5 + a * (ch.w - 1)) / meta.size * 65535); lm[i * 2 + 1] = Math.round((ch.y + 0.5 + e * (ch.h - 1)) / meta.h * 65535); } g.setAttribute('aLm', new THREE.BufferAttribute(lm, 2, true)); }
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(c.idx) : new Uint16Array(c.idx), 1)); g.computeBoundingSphere();
      const room = this.rooms[c.room], m = new THREE.Mesh(g, this.worldMaterial(c.mat, { kind: c.kind, phase: c.phase, room, off: my, probe: room.probe }));
      const nc = NOCAST.has(c.mat) ? 3 : 0; m.layers.set(nc + c.phase); m.userData = { room: c.room, mat: c.mat, phase: c.phase, ctr: g.boundingSphere.center.clone(), z: 0 }; if (c.mat === 'glass') m.renderOrder = 3; else if (c.mat === 'puddle') m.renderOrder = 1; else m.renderOrder = 0;
      if (c.mat === 'mirror') { this.splitMirrors(c, pos, nr); this.mirM.push(m); }
      if (d) { let G = this.dyn[c.dyn]; if (!G) { G = this.dyn[c.dyn] = new THREE.Group(); d.matrix.decompose(G.position, G.quaternion, G.scale); G.userData = { room: c.room, rest: { p: G.position.clone(), q: G.quaternion.clone() }, def: d }; G.visible = !d.hidden; this.scene.add(G); room.meshes.push(G); } G.add(m); m.userData.dyn = c.dyn; }
      else { m.matrixAutoUpdate = false; this.scene.add(m); room.meshes.push(m); }
      c.pos = c.nor = c.uv = c.col = c.idx = c.lm = null;
    }
    this.level.b.chunks.clear();
    const pr = meta.rooms || {}; for (const k in this.rooms) this.rooms[k].avg = pr[k] || [0.02, 0.02, 0.1, 0.1, 0.05];
  }
  splitMirrors(c, pos, nr) { // her ayna düzlemi ayrı yansıma adayı
    const n = pos.length / 3; let i = 0; const seen = new Set();
    for (; i < n; i++) { const p = new V3().fromArray(pos, i * 3), N = new V3().fromArray(nr, i * 3), k = [N.x.toFixed(1), N.z.toFixed(1), N.dot(p).toFixed(1), Math.round((p.x + p.z) / 0.95)].join(); if (seen.has(k)) continue; seen.add(k); this.mirrors.push({ p: p.addScaledVector(new V3(N.z, 0, -N.x), 0), n: N, room: c.room }); }
  }

  rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o }); }
  buildTargets() {
    const q = this.q; if (!this.shRT) { this.shRT = new THREE.WebGLRenderTarget(q.sh, q.sh, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = this.shRT.depthTexture = new THREE.DepthTexture(q.sh, q.sh, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.U.tSh.value = d; this.mirRT = this.rt(q.mir, q.mir, { depthBuffer: true }); this.U.tMir.value = this.mirRT.texture; this.adRT = [this.rt(1, 1), this.rt(1, 1)]; this.depthMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: 'in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision mediump float;out vec4 o;void main(){o=vec4(1.);}' }); }
    this.resize();
  }
  resize(w = innerWidth, h = innerHeight) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr); this.cw = w; this.ch = h;
    let s = this.q.px * this.scale; const big = Math.max(W, H) * s; if (big > this.q.maxPx) s *= this.q.maxPx / big;
    const iw = Math.max(160, Math.round(W * s)), ih = Math.max(90, Math.round(H * s)), ow = Math.min(W, Math.round(iw * 1.5)), oh = Math.round(ow * H / W);
    if (this.iw === iw && this.ih === ih && this.ow === ow) return; this.iw = iw; this.ih = ih; this.ow = ow; this.oh = oh;
    for (const t of this.targets || []) { t.depthTexture?.dispose(); t.dispose(); }
    this.main = this.rt(iw, ih, { count: 2, depthBuffer: true }); this.main.textures[1].type = THREE.UnsignedByteType; this.main.textures[1].minFilter = this.main.textures[1].magFilter = THREE.NearestFilter; this.main.depthTexture = new THREE.DepthTexture(iw, ih, THREE.UnsignedIntType);
    this.vol = this.rt(iw / 2, ih / 2); this.comp = this.rt(iw, ih); this.hist = [this.rt(iw, ih), this.rt(iw, ih)]; this.bl = []; let bw = iw / 2, bh = ih / 2; for (let i = 0; i < 6; i++) { this.bl.push(this.rt(bw, bh)); bw /= 2; bh /= 2; }
    this.targets = [this.main, this.vol, this.comp, ...this.hist, ...this.bl]; this.fresh = true;
    this.r.setSize(ow, oh, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  pass(frag, uniforms, o = {}) {
    if (!this.fsq) { this.fsq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.fsq.frustumCulled = false; this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsq); this.fsCam = new THREE.Camera(); }
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;in vec2 vUv;layout(location=0) out vec4 o;\n' + frag, uniforms, defines: { SHN: this.q.shn }, ...o });
    return m;
  }
  run(m, rt) { this.fsq.material = m; this.r.setRenderTarget(rt); this.r.render(this.fsScene, this.fsCam); }
  blit(rt, frag, tex) { const u = {}; for (const k in tex) u[k] = { value: tex[k] }; const m = this.pass(frag, u); this.run(m, rt); this.r.setRenderTarget(null); m.dispose(); }

  buildPost() {
    const { U, q } = this, v = (x) => ({ value: x }); const strip = (s) => s.replace(/precision highp [^;]+;/g, '');
    const P = this.P = { tC: v(null), tG: v(null), tD: v(null), tV: v(null), uIV: v(new THREE.Matrix4()), uIP: v(new THREE.Matrix4()), uPr: v(new THREE.Matrix4()), uVw: v(new THREE.Matrix4()), uPV: v(new THREE.Matrix4()), uCam: v(new V3()), uRes: v(new THREE.Vector2()), uFog: v(this.view.fog), uVolC: v(new V3(1, 1, 1)), uIn: v(0) };
    const rec = 'uniform sampler2D tD;uniform mat4 uIV,uIP;uniform vec3 uCam;vec3 vpos(vec2 u,float z){vec4 p=uIP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}\n';
    this.mVol = this.pass(strip(COMMON) + SPOT + rec + `uniform sampler2D tNz;uniform float uTime;uniform vec4 uFog;
void main(){float z=texture(tD,vUv).r;vec3 vp=vpos(vUv,z);vec3 wd=mat3(uIV)*vp;float L=min(length(vp),13.);wd=normalize(wd);float j=ign(gl_FragCoord.xy,uFrame);vec3 s=vec3(0.);float pt=0.;
 for(int i=0;i<${q.vol};i++){float t=(float(i)+j)/float(${q.vol});t=t*t*L;float dt=t-pt;pt=t;vec3 P=uCam+wd*t;float d;float c=cone(P,d);if(c<.002)continue;float sh=shRaw(P);if(sh<.01)continue;float n=texture(tNz,P.xz*.35+vec2(uTime*.012,P.y*.4)).r*.7+texture(tNz,P.xy*.9-uTime*.01).g*.5;float ph=.35+.9*pow(max(dot(wd,normalize(P-uSpP)),0.),6.);
  s+=c*sh*(.25+1.1*n*n)*ph*dt*smoothstep(.15,1.6,d)/(d*d*.35+.9);}
 o=vec4(s*uSpC*(uSpA.z>.5?.0013:.0013)*(1.+uFog.w*6.),1.);}`, { ...U, ...P });
    this.mComp = this.pass(strip(COMMON) + rec + `uniform sampler2D tC,tG,tV;uniform mat4 uPr,uVw;uniform vec2 uRes;uniform float uFrame;uniform vec4 uFog;uniform float uBolt;
void main(){vec4 c=texture(tC,vUv);float z=texture(tD,vUv).r;vec3 col=c.rgb;vec3 vp=vpos(vUv,z);float dist=length(vp);
 if(z<1.){vec4 g=texture(tG,vUv);vec3 N=normalize(mat3(uVw)*octD(g.xy*2.-1.));float ro=g.z;
 ${q.ao ? `{float a=ign(gl_FragCoord.xy,uFrame)*6.2832,oc=0.;float R=.34;for(int i=0;i<${q.ao};i++){float r=(float(i)+.6)/float(${q.ao}),t=a+float(i)*2.4;vec2 of=vec2(cos(t),sin(t))*r*R*uPr[1][1]*.5/max(-vp.z,.25)*vec2(uRes.y/uRes.x,1.);vec2 u=vUv+of;vec3 q=vpos(u,texture(tD,u).r)-vp;float l=length(q);oc+=max(0.,dot(N,q/l)-.12)*smoothstep(R*1.5,R*.3,l);}col*=1.-min(.8,oc/float(${q.ao})*1.5);}` : ''}
 ${q.ssr ? `if(ro<.72){vec3 V=normalize(vp);float j=ign(gl_FragCoord.xy+17.,uFrame),j2=ign(gl_FragCoord.yx+3.,uFrame);vec3 h=normalize(vec3(j,j2,fract(j*7.3+j2*3.1))-.5);vec3 R=normalize(reflect(V,normalize(N+h*ro*ro*.38)));if(dot(R,N)>0.){float st=.06+.012*dist,t=st*(.3+j);vec3 hit=vec3(0.);float ok=0.;vec2 hu=vec2(0.);
  for(int i=0;i<${q.ssr};i++){vec3 p=vp+N*.012+R*t;if(p.z>-.05)break;vec4 s=uPr*vec4(p,1.);vec2 u=s.xy/s.w*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float sz=vpos(u,texture(tD,u).r).z;float df=sz-p.z;if(df>0.&&df<st*2.6+.12){float a=t-st,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;vec3 pm=vp+N*.012+R*m;vec4 sm=uPr*vec4(pm,1.);vec2 um=sm.xy/sm.w*.5+.5;if(vpos(um,texture(tD,um).r).z>pm.z){b=m;hu=um;}else a=m;}if(hu.x==0.)hu=u;ok=1.;break;}st*=1.22;t+=st;}
  if(ok>0.){vec2 e=smoothstep(vec2(0.),vec2(.12),hu)*smoothstep(vec2(1.),vec2(.88),hu);float F=.04+.96*pow(1.-max(dot(-V,N),0.),5.);F=mix(F,.05,ro*ro);vec3 rc=min(texture(tC,hu).rgb,vec3(6.));float w=e.x*e.y*pow(1.-ro/.72,1.2)*(.35+.65*(1.-ro));col+=rc*F*w*2.1;}}}` : ''}
 }
 float f=z<1.?1.-exp(-min(dist,60.)*uFog.w):0.;col=mix(col,uFog.rgb*(1.+uBolt*4.),f);col+=texture(tV,vUv).rgb;o=vec4(col,1.);}`, { ...U, ...P });
    this.mTaa = this.pass(rec + `uniform sampler2D tC,tH;uniform mat4 uPV;uniform vec2 uRes;uniform float uNew,uJx,uJy;
vec3 T(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 I(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)));}
void main(){vec2 px=1./uRes;vec3 c=T(texture(tC,vUv).rgb),mn=c,mx=c,av=c,m2=c*c;float zc=1.;vec2 zo=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=vec2(x,y)*px;float z=texture(tD,vUv+q).r;if(z<zc){zc=z;zo=q;}if(x==0&&y==0)continue;vec3 s=T(texture(tC,vUv+q).rgb);av+=s;m2+=s*s;mn=min(mn,s);mx=max(mx,s);}
 av/=9.;vec3 sd=sqrt(max(m2/9.-av*av,0.));mn=max(mn,av-sd*1.35);mx=min(mx,av+sd*1.35);
 vec3 vp=vpos(vUv+zo,zc);vec4 w=uIV*vec4(vp,1.);vec4 p=uPV*w;vec2 u=p.xy/p.w*.5+.5-zo;vec2 mv=(u-vUv)*uRes;
 vec3 h=T(max(texture(tH,u).rgb,0.));vec3 hc=clamp(h,mn,mx);float k=.075+.10*clamp(length(mv)*.08,0.,1.);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))||uNew>.5)k=1.;k=max(k,min(.5,length(h-hc)*.6));vec3 r=mix(hc,c,k);if(any(isnan(r))||any(isinf(r)))r=vec3(0.);o=vec4(I(r),1.);}`, { ...P, tH: v(null), uNew: v(1), uJx: v(0), uJy: v(0) });
    this.mDn = this.pass('uniform sampler2D tC;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=texture(tC,vUv).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture(tC,vUv+q*uPx).rgb;}c/=8.;if(uTh>0.)c=min(c,vec3(12.));o=vec4(c,1.);}', { tC: v(null), uPx: v(new THREE.Vector2()), uTh: v(0) });
    this.mUp = this.pass('uniform sampler2D tC;uniform vec2 uPx;uniform float uK;void main(){vec3 c=vec3(0.);c+=texture(tC,vUv+vec2(-2.,0.)*uPx).rgb+texture(tC,vUv+vec2(2.,0.)*uPx).rgb+texture(tC,vUv+vec2(0.,2.)*uPx).rgb+texture(tC,vUv+vec2(0.,-2.)*uPx).rgb;c+=2.*(texture(tC,vUv+vec2(-1.,1.)*uPx).rgb+texture(tC,vUv+vec2(1.,1.)*uPx).rgb+texture(tC,vUv+vec2(1.,-1.)*uPx).rgb+texture(tC,vUv+vec2(-1.,-1.)*uPx).rgb);o=vec4(c/12.*uK,1.);}', { tC: v(null), uPx: v(new THREE.Vector2()), uK: v(1) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.mAd = this.pass('uniform sampler2D tC,tH;uniform float uK;void main(){float s=0.;for(int y=0;y<5;y++)for(int x=0;x<7;x++){vec3 c=texture(tC,(vec2(x,y)+.5)/vec2(7.,5.)).rgb;s+=log(max(dot(c,vec3(.25,.6,.15)),2e-4));}s=exp(s/35.);float p=texture(tH,vec2(.5)).r;if(isnan(p)||uK>=1.)p=s;o=vec4(mix(p,s,uK));}', { tC: v(null), tH: v(null), uK: v(0.03) });
    this.mFin = this.pass(`uniform sampler2D tC,tB,tE;uniform vec2 uRes;uniform float uShp,uTime,uExp,uVg,uGr,uFd,uIn,uWh,uBlr,uSat;uniform vec3 uTnt;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 agx(vec3 c){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=A*max(c,1e-7);c=clamp((log2(c)+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
 c=pow(max(c,0.),vec3(1.12));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.12*uSat);return clamp(B*c,0.,1.);}
void main(){vec2 u=vUv,d=u-.5;float r2=dot(d,d);u=.5+d*(1.+.035*r2-uIn*(.10*r2+.012*sin(uTime*2.1)));vec2 px=1./uRes;
 float ca=(.0016+.010*uIn)*r2*4.;vec3 c;c.r=texture(tC,u+d*ca).r;c.g=texture(tC,u).g;c.b=texture(tC,u-d*ca).b;
 vec3 nb=texture(tC,u+vec2(px.x,0.)).rgb+texture(tC,u-vec2(px.x,0.)).rgb+texture(tC,u+vec2(0.,px.y)).rgb+texture(tC,u-vec2(0.,px.y)).rgb;c=max(c+(c-nb*.25)*uShp,0.);
 vec3 bl=texture(tB,u).rgb;if(uBlr>0.)c=mix(c,bl*1.1,min(1.,uBlr*(.35+r2*2.4)));c=mix(c,bl,.055)+bl*.030;
 float ad=texture(tE,vec2(.5)).r;float ex=uExp*clamp(.055/(ad+.018),.75,2.3);c*=ex;
 float vg=1.-smoothstep(.10,.78,r2*1.45)*.80*uVg;c*=vg;c*=uTnt;c=mix(c,vec3(1.35,1.42,1.5),uWh);c=agx(c*1.7);
 float gl=dot(c,vec3(.3,.6,.1));vec2 gp=gl_FragCoord.xy;float g=h(gp+fract(uTime*7.13)*613.)+h(gp*.71+fract(uTime*3.77)*917.)-1.;c+=g*uGr*(.024*(1.-gl)*(.25+smoothstep(.0,.25,gl))+.0045);
 c=pow(max(c,0.),vec3(1.0));c*=1.-uFd;o=vec4(c,1.);}`, { tC: v(null), tB: v(null), tE: v(null), uRes: P.uRes, uTime: U.uTime, uShp: v({ low: 0.5, mid: 0.34, high: 0.26 }[this.qname] || 0.3), uExp: v(1), uVg: v(1), uGr: v(1), uFd: v(0), uIn: v(0), uWh: v(0), uBlr: v(0), uSat: v(1), uTnt: v(new V3(1, 1, 1)) });
  }

  buildDust() { // fener ışığında uçuşan tozlar — onun nefesine doğru sürüklenir
    const n = this.q.dust, g = new THREE.InstancedBufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const v = (x) => ({ value: x }); this.D = { uFlow: v(new V3()), uOff: v(new V3()), uBox: v(new V3(7, 3.4, 7)), uSnow: v(0), uAmb: v(new V3(0.01, 0.012, 0.018)), uC: v(new V3()) };
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, defines: { SHN: 4 }, uniforms: { ...this.U, ...this.D }, vertexShader: COMMON + SPOT + `in vec3 position;in vec4 aS;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uOff,uBox,uC,uAmb;uniform float uTime,uSnow;uniform vec3 uFlow;out vec3 vL;out vec2 vQ;
void main(){vec3 p=aS.xyz*uBox+uOff*(.6+.8*aS.w);p.x+=.13*sin(uTime*.31+aS.w*40.);p.y+=.10*sin(uTime*.23+aS.x*50.);p.z+=.13*cos(uTime*.27+aS.y*60.);p=mod(p-uC+uBox*.5,uBox)-uBox*.5+uC;
 float d,c=cone(p,d);float sh=c>.002?shRaw(p):0.;vec3 vp=(viewMatrix*vec4(p,1.)).xyz;float sz=mix(.0011+.0016*aS.w*aS.w,.006+.008*aS.w,uSnow);float fz=max(0.,-vp.z);float mn=fz*.00085;float k=min(1.,sz*sz/(mn*mn+1e-9));sz=max(sz,mn);
 vL=(uSpC*c*sh/(d*d+.5)*(uSpA.z>.5?.10:.055)+uAmb)*k*smoothstep(.12,.5,fz);vec3 e=abs(p-uC)/(uBox*.5);vL*=smoothstep(1.,.75,max(e.x,e.z));vQ=position.xy;gl_Position=projectionMatrix*vec4(vp+vec3(position.xy*sz,0.),1.);}`, fragmentShader: 'precision highp float;in vec3 vL;in vec2 vQ;layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;void main(){float a=smoothstep(1.,.1,length(vQ));oC=vec4(vL*a,0.);oN=vec4(0.);}' });
    this.dust = new THREE.Mesh(g, m); this.dust.frustumCulled = false; this.dust.renderOrder = 9; this.dust.layers.set(3); this.dust.userData = { z: 0, ctr: new V3() }; this.scene.add(this.dust);
  }
  buildSky() { // yalnızca verandada görünür
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: { ...this.U }, vertexShader: 'in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=vec4(p.xy,p.w*.99999,p.w);}', fragmentShader: COMMON + OUTSIDE + 'in vec3 vD;layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;void main(){oC=vec4(outside(normalize(vD)),1.);oN=vec4(.5,.5,1.,1.);}' });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), m); this.sky.frustumCulled = false; this.sky.visible = false; this.sky.layers.set(3); this.sky.userData = { z: 1e6, ctr: new V3(), keep: true }; this.scene.add(this.sky);
  }

  puff(p, v, k = 1) { // soğukta görünen nefes
    if (!this.pf) { this.pf = []; for (let i = 0; i < 10; i++) { const u = { uA: { value: 1 }, uSd: { value: i * 7.3 }, uSz: { value: 0.1 }, uCl: { value: new V3(1, 1, 1) } }; const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...u, tNz: this.U.tNz }, vertexShader: 'in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;uniform float uSz;out vec2 q;void main(){q=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*uSz;gl_Position=projectionMatrix*p;}', fragmentShader: 'precision highp float;in vec2 q;uniform sampler2D tNz;uniform float uA,uSd;uniform vec3 uCl;layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;void main(){float n=texture(tNz,q*.16+uSd).r*.6+texture(tNz,q*.4-uSd*.3+uA*.12).g*.4;float a=smoothstep(1.,.1,length(q)+(n-.5)*.9)*smoothstep(.28,.72,n)*uA;oC=vec4(uCl*(.7+.6*n),a);oN=vec4(0.);}' }); const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.frustumCulled = false; me.layers.set(3); me.renderOrder = 8; me.visible = false; me.userData = { z: 0, u }; this.scene.add(me); this.pf.push(me); } }
    const o = this.pf.find((q) => !q.visible) || this.pf[0]; o.visible = true; o.position.copy(p); o.userData.v = v.clone(); o.userData.t = 0; o.userData.k = k; const c = this.U.uSkyC.value; o.userData.u.uCl.value.set(c.x * 0.55 + 0.03, c.y * 0.6 + 0.035, c.z * 0.62 + 0.045);
  }
  puffTick(dt) { for (const o of this.pf || []) if (o.visible) { const d = o.userData; d.t += dt; const t = d.t / 3.6; if (t > 1) { o.visible = false; continue; } o.position.addScaledVector(d.v, dt * Math.exp(-d.t * 1.1)); o.position.y += dt * 0.03; d.u.uSz.value = (0.05 + 0.34 * Math.sqrt(t)) * d.k; d.u.uA.value = Math.min(1, t * 9) * Math.pow(1 - t, 1.4) * 0.62; } }

  setVisible(set) { for (const k in this.rooms) { const v = set.has(k); if (this.rooms[k].vis !== v) { this.rooms[k].vis = v; } for (const m of this.rooms[k].meshes) m.visible = v && !m.userData.off && !(m.userData.def?.hidden); } this.sky.visible = set.has('veranda'); }

  renderMirror() {
    const cam = this.cam, U = this.U; U.uMirOn.value = 0; let best = null, bd = 6.5; const cp = cam.position, dir = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
    for (const m of this.mirrors) { if (!this.rooms[m.room].vis) continue; const v = m.p.clone().sub(cp), d = v.length(); if (d < bd && v.dot(m.n) < -0.02 && v.normalize().dot(dir) > 0.35) { bd = d; best = m; } }
    if (!best) return;
    const n = best.n, refl = (p) => p.clone().addScaledVector(n, -2 * (p.clone().sub(best.p).dot(n))), rv = (q) => q.clone().addScaledVector(n, -2 * q.dot(n));
    const vc = this.mc ||= new THREE.PerspectiveCamera(); vc.position.copy(refl(cp)); vc.up.copy(rv(new V3(0, 1, 0).applyQuaternion(cam.quaternion))); vc.lookAt(vc.position.clone().add(rv(dir))); vc.projectionMatrix.copy(this.pm0); vc.updateMatrixWorld(); vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, best.p).applyMatrix4(vc.matrixWorldInverse), cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = vc.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(q)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - 0.003; e[14] = cl.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.pm0).multiply(vc.matrixWorldInverse);
    vc.layers.mask = this.cam.layers.mask; this.r.setRenderTarget(this.mirRT); this.r.clear(); this.dust.visible = false; for (const m of this.mirM) m.visible = false; this.r.render(this.scene, vc); this.dust.visible = true; for (const m of this.mirM) m.visible = true; U.uMirOn.value = 1;
  }

  render(dt) {
    this.puffTick(dt); const { r, U, P, cam, view } = this; this.time += dt; this.frame++; U.uTime.value = this.time; U.uFrame.value = this.frame % 64; r.info.reset();
    U.uFlC.value.set(0.75, 0.88, 1.15).multiplyScalar(U.uBolt.value * 3.2 + this.flashMoon); if (this.sun) U.uFlC.value.x += 1.7 * this.sun, U.uFlC.value.y += 0.95 * this.sun, U.uFlC.value.z += 0.55 * this.sun;
    cam.updateMatrixWorld(); const cp = cam.position, quartz = U.uSpA.value.z > 0.5 || U.uFade.value > 0;
    this.scene.traverse((o) => { if (o.isMesh && o.userData.ctr && !o.userData.keep) { const c = o.userData.dyn || o.userData.cre ? o.getWorldPosition(new V3()) : o.userData.ctr; o.userData.z = c.distanceToSquared(cp); } });
    // gölge haritası
    const sc = this.shCam, A = U.uSpA.value; sc.position.copy(U.uSpP.value); sc.up.set(0, 1, 0); if (Math.abs(U.uSpD.value.y) > 0.98) sc.up.set(1, 0, 0); sc.lookAt(sc.position.clone().add(U.uSpD.value)); sc.fov = Math.min(110, 2 * Math.acos(A.x) * 57.2958 + 3); sc.updateProjectionMatrix(); sc.updateMatrixWorld();
    U.uShM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
    r.setRenderTarget(this.shRT); r.clear(); const on = U.uSpC.value.lengthSq() > 1e-6;
    if (on) { sc.layers.set(0); sc.layers.enable(quartz ? PAST : NOW); this.scene.overrideMaterial = this.depthMat; r.render(this.scene, sc); this.scene.overrideMaterial = null;
      if (this.creatures.length) { sc.layers.set(U.uMorph.value > 0.5 ? 7 : 6); const sw = []; for (const c of this.creatures) if (c.visible) { sw.push([c, c.material]); c.material = c.userData.depth; } if (sw.length) r.render(this.scene, sc); for (const [c, m] of sw) c.material = m; } }
    // ana geçiş
    this.pm0 = cam.projectionMatrix.clone(); cam.layers.set(0); for (const l of [1, 3, 4, 6]) cam.layers.enable(l); if (quartz) for (const l of [2, 5]) cam.layers.enable(l); if (U.uMorph.value > 0.01) cam.layers.enable(7);
    if (this.mirrorOn !== false) this.renderMirror();
    const hal = (i, b) => { let f = 1, s = 0; while (i > 0) { f /= b; s += f * (i % b); i = Math.floor(i / b); } return s; }, ji = this.frame % 16 + 1, jx = (hal(ji, 2) - 0.5) / this.iw * 2, jy = (hal(ji, 3) - 0.5) / this.ih * 2;
    cam.projectionMatrix.elements[8] += jx; cam.projectionMatrix.elements[9] += jy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.setRenderTarget(this.main); r.clear(); r.render(this.scene, cam);
    P.uIV.value.copy(cam.matrixWorld); P.uIP.value.copy(cam.projectionMatrixInverse); P.uPr.value.copy(cam.projectionMatrix); P.uVw.value.copy(cam.matrixWorldInverse); P.uCam.value.copy(cp); P.uRes.value.set(this.iw, this.ih); P.tD.value = this.main.depthTexture; P.tG.value = this.main.textures[1];
    if (on) this.run(this.mVol, this.vol); else { r.setRenderTarget(this.vol); r.clear(); }
    P.tC.value = this.main.textures[0]; P.tV.value = this.vol.texture; this.run(this.mComp, this.comp);
    const [a, b] = this.hist; P.tC.value = this.comp.texture; this.mTaa.uniforms.tH.value = b.texture; this.mTaa.uniforms.uNew.value = this.fresh ? 1 : 0; this.run(this.mTaa, a); this.hist = [b, a];
    cam.projectionMatrix.copy(this.pm0); cam.projectionMatrixInverse.copy(this.pm0).invert(); P.uPV.value.copy(this.pm0).multiply(cam.matrixWorldInverse);
    let src = a; const D = this.mDn.uniforms, Q = this.mUp.uniforms; this.bl.forEach((t, i) => { D.tC.value = src.texture; D.uPx.value.set(0.5 / t.width, 0.5 / t.height); D.uTh.value = i ? 0 : 1; this.run(this.mDn, t); src = t; });
    const ad = this.mAd.uniforms; ad.tC.value = this.bl[4].texture; ad.tH.value = this.adRT[1].texture; ad.uK.value = this.fresh ? 1 : Math.min(1, dt * 1.4); this.run(this.mAd, this.adRT[0]); this.adRT.reverse();
    for (let i = this.bl.length - 1; i > 0; i--) { Q.tC.value = this.bl[i].texture; Q.uPx.value.set(0.5 / this.bl[i].width, 0.5 / this.bl[i].height); Q.uK.value = 0.85; this.run(this.mUp, this.bl[i - 1]); }
    const F = this.mFin.uniforms; F.tC.value = a.texture; F.tB.value = this.bl[0].texture; F.tE.value = this.adRT[1].texture; F.uExp.value = view.exposure; F.uVg.value = view.vign; F.uGr.value = view.grain; F.uFd.value = view.fade; F.uIn.value = view.inhale; F.uWh.value = view.white; F.uBlr.value = view.blur; F.uSat.value = view.sat; F.uTnt.value.copy(view.tint); this.run(this.mFin, null);
    this.fresh = false;
  }
}
export { THREE };
