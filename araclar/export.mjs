// Sahneyi pişirici için ikili dosyaya yazar
import fs from 'fs';
import { buildLevel } from '../js/level.js';
export const ALB = { plHigh:[.42,.68], plLow:[.24,.3], ceil:[.5,.78], terrazzo:[.3,.5], checker:[.28,.42], tile:[.5,.74], concrete:[.28,.34], wood:[.2,.26], doorp:[.42,.62], panel:[.16,.2], enamel:[.5,.76], iron:[.18,.25], linen:[.45,.8], wool:[.3,.4], files:[.4,.5], parquet:[.2,.28], deck:[.24,.32], leather:[.16,.2], metal:[.4,.55], brick:[.22,.28], rubble:[.35,.35], coal:[.04,.04], gauze:[.45,.75], frost:[.5,.6], mirror:[.5,.6], dark:[.01,.01], snow:[.85,.85], water:[.04,.04] };
const SKIP = new Set(['glass','window','emis','emisx','stain','atlas','film','puddle']);
export const NOBAKE = new Set(['glass','window','emis','emisx','dark']);
export const MOV = /^(wheel|top$|v\d|film|key_|kuvars|dosya|muzik|slot|gate|koruk|key|su$)/;
const L = buildLevel(), b = L.b;
const SIZE = +process.argv[2] || 2048;
if (!b.pack(SIZE)) throw 'atlas sığmadı';
const lum = (c) => c[0]*.3+c[1]*.59+c[2]*.11;
const tri = [], ph = [], vert = [], vph = [];
let nv = 0; const ranges = [];
for (const c of b.chunks.values()) {
  const n = c.pos.length/3;
  if (c.kind==='v' && !NOBAKE.has(c.mat)) { for (let i=0;i<n;i++){ vert.push(c.pos[i*3],c.pos[i*3+1],c.pos[i*3+2],c.nor[i*3],c.nor[i*3+1],c.nor[i*3+2]); vph.push(c.phase);} ranges.push([c.room, nv, nv + n]); nv += n; }
  if (SKIP.has(c.mat) || MOV.test(c.dyn) || b.dyns[c.dyn]?.hidden) continue;
  const a = ALB[c.mat]; if(!a) throw c.mat;
  for (let i=0;i<c.idx.length;i+=3){ let l=0; for(let k=0;k<3;k++){ const j=c.idx[i+k]; tri.push(c.pos[j*3],c.pos[j*3+1],c.pos[j*3+2]); l+=lum([c.col[j*3],c.col[j*3+1],c.col[j*3+2]])/3; }
    ph.push(c.phase | (c.mat==='gauze'?4:0), Math.min(.9,a[0]*l), Math.min(.9,a[1]*l)); }
}
const f32 = (a)=>Buffer.from(new Float32Array(a).buffer);
const ch=[]; for(const c of b.charts) ch.push(c.o.x,c.o.y,c.o.z,c.U.x,c.U.y,c.U.z,c.V.x,c.V.y,c.V.z,c.N.x,c.N.y,c.N.z,c.w,c.h,c.x,c.y,c.phase);
const G={lamp:0,past:1,aux:2}; const li=[]; for(const l of b.lights) li.push(l.x,l.y,l.z,G[l.g],l.power,l.r,l.down?1:0);
const wi=[]; for(const w of L.windows){ const u=w.u.map((v,i)=>v-w.o[i]), v=w.v.map((q,i)=>q-w.o[i]); wi.push(...w.o,...u,...v); }
const hd = Buffer.from(new Int32Array([tri.length/9, b.charts.length, nv, b.lights.length, L.windows.length, SIZE]).buffer);
fs.writeFileSync('out/scene.bin', Buffer.concat([hd,f32(tri),f32(ph),f32(ch),f32(vert),f32(vph),f32(li),f32(wi)]));
console.log({tris:tri.length/9,charts:b.charts.length,nv,lights:b.lights.length,win:L.windows.length,used:b.atlasUsed});
fs.writeFileSync('out/rooms.json', JSON.stringify(ranges));
