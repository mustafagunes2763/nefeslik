// Leyla: işaretli uzaklık alanı (SDF) ile yontma -> yüzey ağı -> deri ağırlıkları
import fs from 'fs';
import { rng, vnoise, fbm } from '../js/build.js';
const V=(x,y,z)=>[x,y,z], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=(a)=>Math.hypot(...a), nrm=(a)=>mul(a,1/(len(a)||1)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}, smax=(a,b,k)=>-smin(-a,-b,k), ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// kemikler: ad, ebeveyn, konum
export function skeleton(S){ // S: ölçüler
  const B=[],ix={}; const j=(n,p,x,y,z)=>{ix[n]=B.length;B.push({n,p:p?ix[p]:-1,x:[x,y,z]});};
  const {hip,ch,nk,hd,sw,ua,fa,ha,th,sh,ank,hw}=S;
  j('root',null,0,hip,0);j('sp1','root',0,mix(hip,ch,.28),-.005);j('sp2','sp1',0,mix(hip,ch,.64),-.02);j('chest','sp2',0,ch,-.03);j('neck','chest',0,nk,-.012);j('head','neck',0,hd,.012);j('jaw','head',0,hd+S.hs*.18,S.hs*.12);
  for(const [s,k] of [[1,'L'],[-1,'R']]){j('cl'+k,'chest',s*.045,nk-.05,0);j('ua'+k,'cl'+k,s*sw,nk-.075,-.012);j('fa'+k,'ua'+k,s*(sw+ua*.20),nk-.075-ua*.98,-.02);j('ha'+k,'fa'+k,s*(sw+ua*.20+fa*.13),nk-.075-ua*.98-fa*.99,.012);j('fi'+k,'ha'+k,s*(sw+ua*.20+fa*.13+ha*.08),nk-.075-ua*.98-fa*.99-ha*.95,.022);}
  for(const [s,k] of [[1,'L'],[-1,'R']]){j('th'+k,'root',s*hw,hip-.03,0);j('sh'+k,'th'+k,s*(hw+.012),hip-.03-th,.014);j('ft'+k,'sh'+k,s*(hw+.012),ank,-.018);}
  j('hB','head',0,hd+S.hs*.5,-S.hs*.36);j('hF','head',0,hd+S.hs*.75,S.hs*.35);j('hem','root',0,hip-.12,0);
  return {B,ix};
}
function body(S,o){
  const {B,ix}=skeleton(S), P=(n)=>B[ix[n]].x, pr=[]; // [f(p), kemik, k]
  const cone=(a,b,ra,rb,bn,k=.03)=>{const ab=sub(b,a),L2=dot(ab,ab);pr.push([(p)=>{const t=cl(dot(sub(p,a),ab)/L2,0,1);return len(sub(p,add(a,mul(ab,t))))-mix(ra,rb,t);},ix[bn],k]);};
  const ell=(c,r,bn,k=.03)=>pr.push([(p)=>{const q=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]],l=len(q);const g=len([q[0]/r[0],q[1]/r[1],q[2]/r[2]]);return l*(l-1)/(g||1e-6);},ix[bn],k]);
  const t=S.t, hs=S.hs, hd=S.hd;
  // gövde
  ell([0,S.hip+.01,0],[.115*t+.02,.085,.075*t+.01],'root',.06); ell([0,mix(S.hip,S.ch,.4),.0],[.075*t+.012,.13,.055*t+.012],'sp1',.06); ell([0,mix(S.hip,S.ch,.72),-.012],[.105*t+.01,.14,.078*t+.01],'sp2',.05); ell([0,S.ch-.01,-.022],[.128*t+.012,.15,.088*t+.012],'chest',.05); ell([0,S.nk-.075,-.018],[.12*t+.02,.05,.055],'chest',.05);
  cone([0,S.nk-.05,-.02],[0,hd+.02,.0],.038*t+.006,.034*t+.006,'neck',.035);
  if(o.thin){ for(const s of [-1,1]) cone([s*.018,S.nk-.05,.012],[s*.036,hd+.02,-.01],.008,.009,'neck',.018); for(let i=0;i<13;i++){const y=mix(S.hip+.02,S.nk,i/12),z=-.055-.028*Math.sin(i/12*3.1)-(i>5?.018:0);ell([0,y,z],[.011,.014,.014],i<4?'sp1':i<8?'sp2':i<12?'chest':'neck',.016);} for(const s of [-1,1]){cone([s*.02,S.nk-.062,.034],[s*(S.sw-.02),S.nk-.052,.0],.010,.012,'cl'+(s>0?'L':'R'),.014);cone([s*.05,S.ch+.09,-.092],[s*.085,S.ch-.04,-.10],.018,.012,'chest',.03);ell([s*.082,S.hip+.045,.052],[.022,.030,.02],'root',.03);} }
  for(const [s,k] of [[1,'L'],[-1,'R']]){ const U=P('ua'+k),E=P('fa'+k),W=P('ha'+k),Fi=P('fi'+k),r=S.ar;
    ell(add(U,[s*-.004,.002,0]),[r*1.75,r*1.7,r*1.7],'ua'+k,.045); cone(U,E,r*1.15,r*.92,'ua'+k,.03); ell(E,[r*1.18,r*1.35,r*1.25],'fa'+k,.022); cone(E,W,r*1.05,r*.66,'fa'+k,.024); ell(W,[r*.88,r*.8,r*.7],'ha'+k,.02);
    const dn=nrm(sub(Fi,W)), L=S.ha, side=[0,0,1]; const palm=add(W,mul(dn,L*.42)); ell(palm,[r*.62,L*.46,r*1.35],'ha'+k,.016);
    for(let i=0;i<4;i++){const z=(i-1.5)*r*.72, fl=S.fl*[.86,1,.96,.78][i], a=add(add(W,mul(dn,L*.82)),[0,0,z]), m=add(a,add(mul(dn,fl*.5),[s*.004,0,z*.22])), e=add(m,add(mul(dn,fl*.52),[s*-.016,0,z*.12])); cone(a,m,r*.30,r*.25,'fi'+k,.008); ell(m,[r*.31,r*.33,r*.30],'fi'+k,.006); cone(m,e,r*.25,r*.13,'fi'+k,.006);}
    const ta=add(W,add(mul(dn,L*.25),[0,0,r*1.0])), tb=add(ta,add(mul(dn,S.fl*.38),[s*-.012,0,S.fl*.28])), tc=add(tb,add(mul(dn,S.fl*.34),[s*-.01,0,S.fl*.06])); cone(ta,tb,r*.38,r*.3,'ha'+k,.012); cone(tb,tc,r*.29,r*.15,'fi'+k,.006);
    const T=P('th'+k),K=P('sh'+k),A=P('ft'+k),q=S.lr; ell(add(T,[s*.012,.0,0]),[q*1.55,q*1.6,q*1.5],'th'+k,.05); cone(T,K,q*1.38,q*.95,'th'+k,.04); ell(add(K,[0,0,.012]),[q*1.02,q*1.2,q*1.0],'sh'+k,.024); cone(K,A,q*.92,q*.56,'sh'+k,.028); ell(add(mix3(K,A,.27),[0,0,-.018]),[q*.85,q*2.4,q*.8],'sh'+k,.04);
    ell(A,[q*.62,q*.62,q*.66],'ft'+k,.02); cone(add(A,[0,-.03,-.02]),[A[0]+s*.012,.022,.105*S.ft],q*.58,q*.42,'ft'+k,.03); for(let i=0;i<5;i++) ell([A[0]+s*(.012+(i-1.8)*.0125*S.ft*-1*s*s),.012,(.135-.006*i)*S.ft],[.0075,.009,.017*S.ft],'ft'+k,.008); }
  // baş
  const H=(x,y,z)=>[x*hs,hd+y*hs,z*hs+.012]; const e2=(c,r,bn,k)=>ell(H(...c),r.map(v=>v*hs),bn,k*hs);
  e2([0,.62,-.05],[.36,.40,.44],'head',.12); e2([0,.34,.16],[.25,.36,.24],'head',.16); e2([0,.52,.30],[.24,.09,.09],'head',.12);
  for(const s of [-1,1]){ e2([s*.20,.33,.25],[.085,.06,.09],'head',.08); e2([s*.365,.42,-.02],[.03,.09,.055],'head',.03); }
  e2([0,.36,.40],[.045,.11,.06],'head',.06); e2([0,.29,.43],[.055,.035,.05],'head',.04);
  if(o.monster){ e2([0,-.16,.20],[.15,.075,.13],'jaw',.08); for(const s of [-1,1]) cone(H(s*.20,.22,.02),H(s*.10,-.15,.20),.045*hs,.045*hs,'jaw',.05*hs); e2([0,.175,.30],[.13,.05,.10],'head',.08); }
  else { e2([0,.04,.24],[.13,.09,.13],'jaw',.12); e2([0,.155,.375],[.085,.022,.04],'head',.03); e2([0,.12,.37],[.07,.022,.04],'jaw',.03); }
  const carve=[]; // oyulan boşluklar
  const cut=(c,r,k)=>{const C=H(...c),R=r.map(v=>v*hs);carve.push([(p)=>{const q=[(p[0]-C[0])/R[0],(p[1]-C[1])/R[1],(p[2]-C[2])/R[2]],l=len(q),g=len([q[0]/R[0],q[1]/R[1],q[2]/R[2]]);return l*(l-1)/(g||1e-6);},k*hs]);};
  if(o.monster){ for(const s of [-1,1]) cut([s*.125,.445,.40],[.085,.062,.10],.07); cut([0,.02,.30],[.105,.165,.24],.05); cut([0,.02,.1],[.07,.10,.2],.05);} else for(const s of [-1,1]) cut([s*.12,.42,.42],[.07,.035,.06],.05);
  const lids=o.monster?[]:[-1,1].map(s=>{const C=H(s*.12,.415,.325);return (p)=>len(sub(p,C))-.055*hs;});
  const teeth=[]; if(o.monster) for(let i=0;i<8;i++){const a=(i-3.5)*.26; teeth.push([H(Math.sin(a)*.115,.148,.30+Math.cos(a)*.085),.017*hs,.03*hs,ix.head]); teeth.push([H(Math.sin(a)*.10,-.095,.22+Math.cos(a)*.085),.015*hs,.026*hs,ix.jaw]);}
  const ribs=(p,d)=>{ if(!o.thin) return d; const y=p[1],z=p[2],x=Math.abs(p[0]); const m=ss(mix(S.hip,S.ch,.50),mix(S.hip,S.ch,.62),y)*(1-ss(S.nk-.10,S.nk-.06,y))*ss(.012,.045,x); if(m<=0) return d; const w=Math.sin((y+x*.34-z*.22)*6.2832/.036); return d-m*(.0042*w)+m*.001; };
  const f=(p)=>{let d=9;for(const [g,,k] of pr){d=smin(d,g(p),k);}d=ribs(p,d);for(const [g,k] of carve)d=smax(d,-g(p),k);for(const g of lids)d=smin(d,g(p),.012);for(const [c,rx,ry] of teeth){const q=[(p[0]-c[0])/rx,(p[1]-c[1])/ry,(p[2]-c[2])/rx];d=Math.min(d,(len(q)-1)*rx);}
    if(o.thin)d+=.0016*(fbm(p[0]*30,p[1]*9,p[2]*30,3)-.5);return d;};
  const inner=(p)=>{let d=9;for(const [g,,k] of pr)d=smin(d,g(p),k);return d;};
  const tint=(p)=>{ if(!carve.length)return 1;const d=inner(p);let t=1;carve.forEach(([g],i)=>{const near=1-ss(.004,.016,Math.abs(g(p)));const deep=ss(-.002,o.monster?-.030:-.02,d);const eye=i<2;t*=1-near*deep*(eye?.86:.97);});if(o.monster){const e=[-1,1].map(q=>len(sub(p,H(q*.125,.44,.36)))/(.17*hs));t*=1-.55*(1-ss(.55,1.35,Math.min(...e)));const m=len(sub(p,H(0,.03,.32)))/(.27*hs);t*=1-.35*(1-ss(.6,1.25,m));}for(const [c] of teeth)if(len(sub(p,c))<.034*hs)t=Math.max(t,.75);return t;};
  const w=(p)=>{const acc={};let mn=9;const ds=pr.map(([g,b])=>{const d=g(p);if(d<mn)mn=d;return [d,b];});for(const [d,b] of ds){const e=Math.exp(-(d-mn)/.016);if(e>.004)acc[b]=Math.max(acc[b]||0,e);}for(const [c,,,b] of teeth)if(len(sub(p,c))<.02*hs+.004){return [[b,1]];}return Object.entries(acc).map(([b,v])=>[+b,v]).sort((a,b)=>b[1]-a[1]).slice(0,4);};
  return {f,w,B,ix,pr,tint};
}
const mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function nets(f,lo,hi,h){ // surface nets (dar bant)
  const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/h)+1),[nx,ny,nz]=n,val=new Float32Array(nx*ny*nz).fill(9),I=(x,y,z)=>(z*ny+y)*nx+x;
  const st=4; for(let z=0;z<nz;z+=st)for(let y=0;y<ny;y+=st)for(let x=0;x<nx;x+=st){const c=[lo[0]+(x+st/2)*h,lo[1]+(y+st/2)*h,lo[2]+(z+st/2)*h],d=f(c);const R=h*st*1.35+.02;if(Math.abs(d)>R){for(let k=z;k<Math.min(nz,z+st);k++)for(let j=y;j<Math.min(ny,y+st);j++)for(let i=x;i<Math.min(nx,x+st);i++)val[I(i,j,k)]=d;}else for(let k=z;k<Math.min(nz,z+st);k++)for(let j=y;j<Math.min(ny,y+st);j++)for(let i=x;i<Math.min(nx,x+st);i++)val[I(i,j,k)]=f([lo[0]+i*h,lo[1]+j*h,lo[2]+k*h]);}
  const vid=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0,cx=0,cy=0,cz=0,c=0;const v=[];for(let k=0;k<8;k++){v[k]=val[I(x+(k&1),y+(k>>1&1),z+(k>>2))];if(v[k]<0)m|=1<<k;}if(m===0||m===255)continue;for(const [a,b] of [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);cx+=mix(a&1,b&1,t);cy+=mix(a>>1&1,b>>1&1,t);cz+=mix(a>>2,b>>2,t);c++;}vid[I(x,y,z)]=pos.length/3;pos.push(lo[0]+(x+cx/c)*h,lo[1]+(y+cy/c)*h,lo[2]+(z+cz/c)*h);}
  const q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c);};
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const s=val[I(x,y,z)]<0;if(s!==(val[I(x+1,y,z)]<0))q(vid[I(x,y-1,z-1)],vid[I(x,y,z-1)],vid[I(x,y,z)],vid[I(x,y-1,z)],s);if(s!==(val[I(x,y+1,z)]<0))q(vid[I(x-1,y,z-1)],vid[I(x-1,y,z)],vid[I(x,y,z)],vid[I(x,y,z-1)],s);if(s!==(val[I(x,y,z+1)]<0))q(vid[I(x-1,y-1,z)],vid[I(x,y-1,z)],vid[I(x,y,z)],vid[I(x-1,y,z)],s);}
  return {pos,idx};
}
function makeSkin(M,h,lo,hi){ const g=nets(M.f,lo,hi,h),n=g.pos.length/3,nor=[],bi=[],bw=[],col=[]; const e=.0016;
  for(let i=0;i<n;i++){let p=g.pos.slice(i*3,i*3+3);let N;for(let it=0;it<2;it++){N=nrm([M.f([p[0]+e,p[1],p[2]])-M.f([p[0]-e,p[1],p[2]]),M.f([p[0],p[1]+e,p[2]])-M.f([p[0],p[1]-e,p[2]]),M.f([p[0],p[1],p[2]+e])-M.f([p[0],p[1],p[2]-e])]);if(it===0)p=sub(p,mul(N,cl(M.f(p),-.004,.004)));}g.pos[i*3]=p[0];g.pos[i*3+1]=p[1];g.pos[i*3+2]=p[2];nor.push(...N);const w=M.w(p),s=w.reduce((a,b)=>a+b[1],0);for(let k=0;k<4;k++){bi.push(w[k]?w[k][0]:0);bw.push(w[k]?w[k][1]/s:0);}
    let ao=0;for(const d of [.012,.03,.06]){ao+=cl(M.f(add(p,mul(N,d)))/d,0,1)/3;}col.push(ao*M.tint(p));}
  return {...g,nor,bi,bw,col}; }
// kumaş ve saç parametrik
function gown(M,S,o,R){ const G={pos:[],nor:[],idx:[],bi:[],bw:[],col:[]},nu=64,nv=54,ix=M.ix; const top=S.nk-.055,bot=o.hem; const ringR=(y,a)=>{ // gövdenin dışındaki yarıçapı bul
    const d=[Math.sin(a),0,Math.cos(a)*.86];let r=.02;const c=[0,y,-.012];for(let i=0;i<40;i++){const p=add(c,mul(d,r));const q=o.tor(p);if(q>.006)break;r+=Math.max(.003,-q*.8+.002);}return r;};
  const RR=[];for(let j=0;j<=nv;j++){const y=mix(top,bot,j/nv);RR.push(Array.from({length:nu},(_,i)=>ringR(Math.max(y,S.hip+.02),i/nu*6.28318)));}for(let it=0;it<5;it++){const c=RR.map(r=>r.slice());for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const l=(i+nu-1)%nu,q=(i+1)%nu;RR[j][i]=Math.max(c[j][i]*.985,(c[j-1][i]+c[j+1][i]+c[j][l]+c[j][q]+c[j][i]*2)/6+.0012);}}
  const P=[];for(let j=0;j<=nv;j++){const v=j/nv,y=mix(top,bot,v);for(let i=0;i<=nu;i++){const a=i/nu*6.28318;let r=RR[j][i%nu];const flare=ss(S.hip+.10,bot,y)*o.fl;const hang=ss(.25,.9,v);r=Math.max(r,(.09+.05*S.t)*hang);const fold=(Math.sin(a*9+v*2.2)*.5+Math.sin(a*15-v*3+1)*.3)*(.004+.016*hang*(1+o.fl*3));const wr=(vnoise(Math.sin(a)*4+9,y*16,Math.cos(a)*4)-.5)*.014;r+=.008+flare+fold+wr;let yy=y;if(o.torn&&v>.93)yy+=(vnoise(a*4,3)*.09)*(v-.93)/.07;if(v<.04)r=mix(.055+.04*Math.abs(Math.sin(a)),r,v/.04);P.push([Math.sin(a)*r,yy+(v<.1?.018*Math.cos(a*2)*(1-v*10)*-1:0),Math.cos(a)*r*.86-.012]);}}
  G.pos=P.flat();for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const at=(ii,jj)=>P[cl(jj,0,nv)*(nu+1)+((ii%nu)+nu)%nu];const N=nrm(cross(sub(at(i,j+1),at(i,j-1)),sub(at(i+1,j),at(i-1,j))));G.nor.push(...(N[0]*P[j*(nu+1)+i][0]+N[2]*P[j*(nu+1)+i][2]<0?mul(N,-1):N));const p=P[j*(nu+1)+i],y=p[1];
    const bs=[['chest',S.ch],['sp2',mix(S.hip,S.ch,.64)],['sp1',mix(S.hip,S.ch,.28)],['root',S.hip]].map(([n,b])=>[ix[n],Math.exp(-Math.pow((y-b)/.13,2))]);const lg=ss(S.hip+.0,S.hip-.22,y);const s=ss(-.05,.05,p[0]);if(lg>0){for(const q of bs)q[1]*=(1-lg);bs.push([ix.root,lg*.45],[ix.thL,lg*.55*s],[ix.thR,lg*.55*(1-s)]);}const m={};bs.forEach(([b,w])=>m[b]=(m[b]||0)+w);const w=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,4),t=w.reduce((a,b)=>a+b[1],0);for(let k=0;k<4;k++){G.bi.push(w[k]?+w[k][0]:0);G.bw.push(w[k]?w[k][1]/t:0);}G.col.push(1);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;G.idx.push(a,a+nu+1,a+1,a+1,a+nu+1,a+nu+2);}
  // kısa kollar
  for(const [s,k] of [[1,'L'],[-1,'R']]){const b=G.pos.length/3,U=M.B[ix['ua'+k]].x,E=M.B[ix['fa'+k]].x,mu=18,mv=8,d=nrm(sub(E,U)),T=nrm(cross(d,[0,0,1])),W=cross(d,T);for(let j=0;j<=mv;j++)for(let i=0;i<=mu;i++){const v=j/mv,a=i/mu*6.28318,r=S.ar*(2.3-.5*v)+(vnoise(a*2+s*5,v*4)-.5)*.014+.004*Math.sin(a*5+v*3)+(v<.15?.006:0);const c=add(U,mul(d,-.035+v*S.sl)),n=add(mul(T,Math.cos(a)),mul(W,Math.sin(a)));G.pos.push(...add(c,mul(n,r)));G.nor.push(...n);const t=ss(0,.4,v);G.bi.push(ix['ua'+k],ix['cl'+k],0,0);G.bw.push(mix(.5,1,t),1-mix(.5,1,t),0,0);G.col.push(1);}for(let j=0;j<mv;j++)for(let i=0;i<mu;i++){const a=b+j*(mu+1)+i;G.idx.push(a,a+mu+1,a+1,a+1,a+mu+1,a+mu+2);}}
  return G; }
function hair(M,S,o,R){ const G={pos:[],nor:[],idx:[],bi:[],bw:[],col:[]},hs=S.hs,hd=S.hd,C=[0,hd+.62*hs,-.05*hs+.012],ix=M.ix;
  for(let s=0;s<o.n;s++){ const part=R()<.5?-1:1; let a,el; const front=s<o.n*o.front; if(front){a=R.r(-1,1)*1.05;if(o.part&&Math.abs(a)<o.part&&R()<.86)a=Math.sign(a)*R.r(o.part,1.1);el=R.r(.75,1.35);}else{a=Math.PI+R.r(-1.95,1.95);el=R.r(-.05,1.45);}
    const dir=nrm([Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)]);let p=add(C,[dir[0]*.37*hs,dir[1]*.41*hs,dir[2]*.45*hs]);let v=nrm(add(mul(sub([0,0,0],[0,1,0]),.35),add(mul([dir[0],0,dir[2]],.6),[part*.25*(front?1:.2),0,front?.12:-.12])));
    const seg=16,L=(front?o.lf:o.lb)*R.r(.7,1.08),dl=L/seg,w0=R.r(.007,.017)*(hs/.3),cur=R.r(0,9);const pts=[p];for(let i=0;i<seg;i++){const g=ss(0,.35,i/seg);v=nrm(add(mul(v,1-g*.55),[(vnoise(cur+i*.4,s)-.5)*.35,-(.35+g),(vnoise(cur+i*.4,s+50)-.5)*.35]));let q=add(p,mul(v,dl));for(let it=0;it<4;it++){const d=M.f(q),q2=o.gown?o.gown(q):9;const need=.008+.010*R();if(d<need){const e=.003;const N=nrm([M.f(add(q,[e,0,0]))-d,M.f(add(q,[0,e,0]))-d,M.f(add(q,[0,0,e]))-d]);q=add(q,mul(N,need-d));}else if(q2<.01){q[2]+=(q[2]>0?1:-1)*(.012-q2);}else break;}if(o.face&&front){const m=[0,hd+.05*hs,.36*hs];if(Math.abs(q[0])<.17*hs&&q[1]<hd+.60*hs&&q[1]>hd-.25*hs)q[0]+=(q[0]>=0?1:-1)*.05*hs*(o.part?1:.4);}v=nrm(sub(q,p));p=q;pts.push(p);}
    const b=G.pos.length/3;for(let i=0;i<=seg;i++){const t=i/seg,T=nrm(sub(pts[Math.min(seg,i+1)],pts[Math.max(0,i-1)])),out=nrm(sub(pts[i],[0,pts[i][1],pts[i][1]<hd?-.02:C[2]]));let side=nrm(cross(T,out));const w=w0*(1-t*.75)*(i===0?.7:1);for(const k of [-1,0,1]){const lift=k===0?.004:0;G.pos.push(...add(pts[i],add(mul(side,k*w),mul(out,lift))));G.nor.push(...nrm(add(out,mul(side,k*.75))));const down=ss(.18,.95,t);const hb=front?ix.hF:ix.hB;G.bi.push(ix.head,hb,0,0);G.bw.push(1-down,down,0,0);G.col.push(.55+.45*ss(0,.3,t));}}
    for(let i=0;i<seg;i++)for(let k=0;k<2;k++){const a2=b+i*3+k;G.idx.push(a2,a2+3,a2+1,a2+1,a2+3,a2+4);} }
  return G; }
const enc=(parts,M,name)=>{ const out={bones:M.B.map(b=>({n:b.n,p:b.p,x:b.x.map(v=>+v.toFixed(4))})),parts:{}};let tot=0;
  for(const [k,g] of Object.entries(parts)){const n=g.pos.length/3;tot+=g.idx.length/3;const p=new Int16Array(n*3),r=new Int8Array(n*3),bi=new Uint8Array(n*4),bw=new Uint8Array(n*4),c=new Uint8Array(n);for(let i=0;i<n*3;i++){p[i]=Math.round(cl(g.pos[i],-3.2,3.2)*10000);r[i]=Math.round(cl(g.nor[i],-1,1)*127);}for(let i=0;i<n*4;i++){bi[i]=g.bi[i];bw[i]=Math.round(g.bw[i]*255);}for(let i=0;i<n;i++)c[i]=Math.round(cl(g.col[i],0,1)*255);const b64=(a)=>Buffer.from(a.buffer).toString('base64');out.parts[k]={n,p:b64(p),r:b64(r),bi:b64(bi),bw:b64(bw),c:b64(c),i:b64(n>65535?new Uint32Array(g.idx):new Uint16Array(g.idx)),big:n>65535};}
  fs.writeFileSync('../data/'+name+'.json',JSON.stringify(out));console.log(name,tot,'üçgen',(fs.statSync('../data/'+name+'.json').size/1e6).toFixed(2)+'MB'); };
const R=rng(41);
{ const S={hip:1.30,ch:1.90,nk:2.13,hd:2.215,hs:.255,sw:.165,ua:.52,fa:.56,ha:.105,fl:.155,ar:.0225,th:.60,sh:.55,ank:.085,hw:.075,lr:.036,ft:1.15,t:.88,sl:.16};
  const M=body(S,{thin:true,monster:true}); const t0=Date.now(); const sk=makeSkin(M,+process.argv[2]||.0085,[-.52,-.01,-.26],[.52,2.56,.30]); console.log('ağ',Date.now()-t0,'ms');
  const tor=(p)=>M.f(p); const gw=gown(M,S,{hem:.86,fl:.035,torn:true,tor},R); const hr=hair(M,S,{n:420,front:.34,lf:.62,lb:1.0,face:true,part:.36},R); enc({skin:sk,gown:gw,hair:hr},M,'leyla'); }
{ const S={hip:.66,ch:.90,nk:1.025,hd:1.07,hs:.225,sw:.115,ua:.20,fa:.185,ha:.06,fl:.058,ar:.0215,th:.30,sh:.25,ank:.055,hw:.055,lr:.037,ft:.78,t:.82,sl:.12};
  const M=body(S,{thin:false,monster:false}); const sk=makeSkin(M,.0075,[-.34,-.01,-.2],[.34,1.32,.22]); const tor=(p)=>M.f(p);
  const gw=gown(M,S,{hem:.27,fl:.055,torn:false,tor},R); const hr=hair(M,S,{n:360,front:.12,lf:.16,lb:.36,face:true},R); enc({skin:sk,gown:gw,hair:hr},M,'kiz'); }
