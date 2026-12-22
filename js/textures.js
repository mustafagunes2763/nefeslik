// Prosedürel PBR dokular: her malzeme GPU'da iki halde üretilir — geçmiş (temiz) ve şimdi (çürümüş).
// Çıktı: T0 = geçmiş renk(√)+pürüz, T1 = şimdiki renk(√)+pürüz, T2 = geçmiş normal.xy + şimdiki normal.xy
import * as THREE from './three.module.min.js';

const LIB = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
uniform float uPx;
#define ss smoothstep
uint hu(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float h1(ivec2 i,int s){return float(hu(uvec3(uint(i.x+4096),uint(i.y+4096),uint(s)))>>8)/16777216.;}
vec2 h2(ivec2 i,int s){uint a=hu(uvec3(uint(i.x+4096),uint(i.y+4096),uint(s)));return vec2(float(a&65535u),float(a>>16u))/65536.;}
ivec2 md(ivec2 i,ivec2 p){return ((i%p)+p)%p;}
float gn(vec2 p,vec2 f,int s){vec2 q=p*f;ivec2 P=ivec2(f+.5),i=ivec2(floor(q));vec2 t=q-floor(q),u=t*t*t*(t*(t*6.-15.)+10.);
 #define G(a,b) dot(vec2(cos(6.2832*h1(md(i+ivec2(a,b),P),s)),sin(6.2832*h1(md(i+ivec2(a,b),P),s))),t-vec2(a,b))
 return 1.5*mix(mix(G(0,0),G(1,0),u.x),mix(G(0,1),G(1,1),u.x),u.y);}
float fb(vec2 p,vec2 f,int o,int s){float r=0.,a=.5,t=0.;for(int i=0;i<o;i++){r+=a*gn(p,f,s+i*17);t+=a;a*=.52;f*=2.;}return r/t*1.25;}
float fb(vec2 p,float f,int o,int s){return fb(p,vec2(f),o,s);}
float n01(vec2 p,float f,int o,int s){return clamp(fb(p,f,o,s)*.5+.5,0.,1.);}
vec4 vor(vec2 p,vec2 f,int s){vec2 q=p*f;ivec2 P=ivec2(f+.5),i=ivec2(floor(q));vec2 t=q-floor(q);float a=9.,b=9.;ivec2 id=ivec2(0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=ivec2(x,y);ivec2 m=md(i+c,P);vec2 d=vec2(c)+.1+.8*h2(m,s)-t;float l=dot(d,d);if(l<a){b=a;a=l;id=m;}else if(l<b)b=l;}
 return vec4(sqrt(a),sqrt(b),h2(id,s+5));}
float ridge(vec2 p,float f,int o,int s,float w){return 1.-ss(0.,w,abs(fb(p,f,o,s)));}
vec2 warp(vec2 p,float f,float a,int s){return p+a*vec2(fb(p,f,3,s),fb(p,f,3,s+50));}
struct S{vec3 a;float r;float h;};
const vec3 RUST1=vec3(.23,.085,.03),RUST2=vec3(.40,.17,.06),PLAS=vec3(.47,.42,.35),MOLD=vec3(.05,.058,.045);
vec3 rust(vec2 p,int s){float n=n01(p,22.,5,s);return mix(RUST1,RUST2,n)*(.55+.8*n01(p,90.,3,s+3));}
void dirt(inout S n,vec2 p,float k,int s){float d=ss(-.25,.7,fb(p,3.,6,s)+.35*fb(p,31.,3,s+4));n.a*=mix(vec3(1),vec3(.52,.46,.37),d*k);n.r=mix(n.r,max(n.r,.62),d*k);}
`;

// her gövde: void mat(vec2 p, out S A, out S B)  (A: geçmiş, B: şimdi)
const PAINT = (c, r, under, f0, thr, gloss) => /* glsl */`
void mat(vec2 p,out S A,out S B){
 float mic=fb(p,96.,2,1),lum=fb(p,5.,4,2);
 A.a=${c}*(1.+.05*lum+.03*mic);A.r=${r}+.06*mic;A.h=.10*mic+.35*fb(p,14.,3,3);
 vec2 q=warp(p,9.,.012,70);
 float f=fb(q,${f0},6,11)+.33*fb(p,24.,4,12);
 float m=ss(${thr},${thr}+.022,f),e=ss(${thr}-.13,${thr},f)*(1.-m),m2=ss(${thr}+.26,${thr}+.30,f);
 float gr=fb(p,140.,2,21);
 vec3 un=mix(${under},PLAS*(1.+.16*gr+.2*fb(p,7.,4,22)),ss(.35,.65,n01(p,6.,4,23)+m2*.5));
 vec3 deep=vec3(.30,.26,.22)*(1.+.3*gr);
 float cr=ridge(warp(p,5.,.03,33),3.,5,31,.012)*ss(-.1,.35,fb(p,3.,3,34));
 vec3 col=A.a*mix(vec3(1),vec3(.80,.70,.50),ss(-.3,.6,fb(p,vec2(6.,2.),5,41)));
 float st=ss(.12,.62,fb(p,vec2(19.,1.),5,43)+.28*fb(p,vec2(60.,3.),3,44));col*=mix(vec3(1),vec3(.62,.52,.36),st*.65);
 float mo=ss(.05,.5,fb(p,4.,5,51))*ss(.1,.55,fb(p,46.,3,52)+.3*fb(p,130.,2,53));
 col=mix(col,MOLD,mo*.75);col*=1.+.10*e;
 B.a=mix(col,un,m);B.a=mix(B.a,deep,m2);B.a*=1.-.75*cr;
 B.a*=1.-.35*ss(${thr}+.05,${thr}+.02,f)*m;
 B.r=mix(${gloss}+.12*mic+.2*st,.86,m);
 B.h=A.h+e*e*.95*(1.+.6*fb(p,30.,2,61))-m*(.75-.22*gr)-m2*1.3-cr*1.1;
}`;
const TILE = (N, c1, c2, rp, wall) => /* glsl */`
void mat(vec2 p,out S A,out S B){
 vec2 g=p*${N}.;ivec2 i=md(ivec2(floor(g)),ivec2(${N}));vec2 t=fract(g);float id=h1(i,3),id2=h1(i,4);
 vec2 d=min(t,1.-t);float e=min(d.x,d.y),w=${wall ? '.018' : '.012'};float gr=1.-ss(w,w+.014,e),bev=ss(w,w+.075,e);
 vec2 pv=p+h2(i,9)*.5;
 float vein=ridge(warp(pv,3.,.09,8),4.,5,7,.06)*ss(-.2,.5,fb(pv,5.,3,6)),cl=fb(pv,4.,5,5);
 vec3 a=((i.x+i.y)%2==0?${c1}:${c2});
 ${wall ? 'a*=.95+.09*id;' : 'float lgt=ss(.2,.5,a.g);a=mix(a+vec3(.16,.15,.14)*vein*(1.-lgt)*.8+cl*.018,a*(1.+.09*cl)-vec3(.16,.17,.18)*vein,lgt);a*=.93+.14*id;'}
 vec2 tilt=(h2(i,12)-.5);
 A.a=mix(a,vec3(.56,.54,.5)${wall ? '' : '*.6'},gr);A.r=mix(${rp}+.03*id,.75,gr);A.h=-gr*.9+(bev-1.)*.35+dot(t-.5,tilt)*${wall ? '.55' : '.22'}+.012*fb(p,30.,2,2);
 float miss=${wall ? 'step(.972,id2)' : '0.'};
 vec4 cv=vor(p,vec2(150.),15);float craze=(1.-ss(.0,.09,cv.y-cv.x))*ss(.3,.8,h1(i,16))*${wall ? '.55' : '.15'};
 float ck=step(${wall ? '.93' : '.88'},h1(i,17));vec4 kv=vor(warp(p,14.,.01,20),vec2(26.),19);float crk=ck*(1.-ss(0.,.045,kv.y-kv.x));
 float chip=ss(.42,.5,fb(p,40.,3,23)*.5+.5*(1.-ss(0.,.14,min(e,.5)))+.12*fb(p,9.,3,24));
 float grime=ss(-.2,.75,fb(p,3.,6,26)+.4*(1.-ss(0.,.18,e)));
 float drip=ss(.2,.7,fb(p,vec2(23.,1.),4,28));
 vec3 b=a*mix(vec3(1),vec3(.68,.60,.46),grime*.75)*mix(vec3(1),vec3(.62,.44,.26),drip*${wall ? '.55' : '.0'});
 b*=1.-.35*craze;b=mix(b,vec3(.10,.085,.07),crk*.85);b=mix(b,vec3(.50,.45,.40),chip*.8);
 vec3 gc=mix(vec3(.17,.145,.11),vec3(.32,.29,.24),n01(p,50.,3,30));
 float mor=fb(p,60.,4,31);vec3 mc=vec3(.40,.36,.31)*(1.+.3*mor);
 b=mix(mix(b,gc,gr),mc,miss);
 float dust=ss(-.1,.6,fb(p,5.,5,33))*${wall ? '.15' : '.75'};b=mix(b,vec3(.33,.30,.26),dust*.55);
 B.a=b;B.r=mix(mix(${rp}+.05+.35*grime+.5*dust*(1.-.3*fb(p,60.,2,35)),.9,gr),.92,miss);B.r=mix(B.r,.85,chip);
 B.h=mix(A.h-crk*.8-chip*.8-craze*.05,-3.2+1.1*mor+.5*fb(p,14.,3,37),miss);
}`;
const MATS = {
  plHigh: PAINT('vec3(.74,.68,.55)', '.60', 'vec3(.52,.55,.50)', '3.', '.27', '.66'),
  plLow: PAINT('vec3(.155,.30,.25)', '.24', 'vec3(.50,.46,.34)', '6.', '.25', '.36'),
  ceil: /* glsl */`void mat(vec2 p,out S A,out S B){float m1=fb(p,80.,3,1);A.a=vec3(.80,.78,.72)*(1.+.04*fb(p,4.,3,2));A.r=.8;A.h=.12*m1;
 vec2 q=warp(p,7.,.02,3);float f=fb(q,3.,6,5)+.25*fb(p,20.,4,6);vec4 v=vor(warp(p,20.,.012,8),vec2(22.),7);float fl=v.y-v.x;
 float zone=ss(-.12,.2,f);float gone=step(.45,v.z+.6*ss(.05,.45,f))*zone;float ed=(1.-ss(0.,.16,fl))*zone;
 float rg=fb(p,2.,4,11);float ring=ss(.10,0.,abs(rg-.22))*.8+ss(.05,0.,abs(rg-.33))+ss(.2,.5,rg)*.5;
 vec3 c=A.a*mix(vec3(1),vec3(.62,.47,.28),clamp(ring,0.,1.)*.8);float mo=ss(.1,.5,fb(p,5.,5,13))*ss(.1,.6,fb(p,60.,3,14));c=mix(c,MOLD*1.3,mo*.65);
 vec3 u=vec3(.43,.40,.36)*(1.+.2*fb(p,130.,2,15)+.2*fb(p,9.,3,16));B.a=mix(c*(1.-.35*ed),u,gone);B.r=.88;B.h=.12*m1+(1.-gone)*zone*(.4+(1.-ss(0.,.5,fl))*1.9*(.4+v.w))-gone*.6;}`,
  terrazzo: /* glsl */`vec3 chip(float r){return r<.32?vec3(.60,.55,.46):r<.55?vec3(.40,.36,.31):r<.7?vec3(.13,.12,.12):r<.84?vec3(.34,.17,.11):vec3(.70,.67,.62);}
 void mat(vec2 p,out S A,out S B){vec3 c=vec3(.44,.41,.36)*(1.+.08*fb(p,60.,3,1));float k=0.;
 vec4 v=vor(p,vec2(110.),3);k=ss(.10,.2,v.y-v.x)*step(v.z,.75);c=mix(c,chip(v.w)*(.85+.3*v.z),k);v=vor(p,vec2(52.),5);k=ss(.08,.14,v.y-v.x)*step(v.z,.62);c=mix(c,chip(v.w)*(.85+.4*v.z),k);v=vor(p,vec2(27.),7);k=ss(.08,.12,v.y-v.x)*step(v.z,.30);c=mix(c,chip(v.w)*(.85+.4*v.z),k);
 vec2 g=abs(fract(p*2.+.5)-.5)/2.;float ln=1.-ss(.0014,.0022,min(g.x,g.y));c=mix(c,vec3(.42,.32,.16),ln);
 A.a=c;A.r=.15+.05*n01(p,9.,3,9);A.h=ln*.03+.02*fb(p,20.,2,10);
 float d=n01(p,4.,6,12),wear=ss(.35,.75,d);float cr=ridge(warp(p,6.,.03,15),2.,5,14,.0065)*ss(-.1,.3,fb(p,2.,3,16));
 float dust=ss(.25,.8,d+.25*fb(p,34.,3,17));float wt=ss(.25,.5,fb(p,3.,5,18));
 vec3 b=c*mix(vec3(.72,.68,.6),vec3(1),wear*.4);b=mix(b,vec3(.31,.28,.24),dust*.6);b*=1.-.35*ss(.1,.6,fb(p,7.,5,20));b=mix(b,vec3(.04),cr*.85);b*=1.-.35*wt;
 float sc=ridge(p,31.,2,25,.02)*.12;B.a=b+sc*.05;B.r=mix(mix(.34,.80,dust),.10,wt*.75)+.06*fb(p,50.,2,22);B.h=A.h-cr*1.1+dust*.10*fb(p,120.,2,23);}`,
  checker: TILE(8, 'vec3(.62,.57,.48)', 'vec3(.05,.047,.05)', '.13', false),
  tile: TILE(13, 'vec3(.74,.75,.71)', 'vec3(.74,.75,.71)', '.09', true),
  concrete: /* glsl */`void mat(vec2 p,out S A,out S B){float y=p.y*8.;float bd=fract(y);float id=h1(ivec2(int(floor(y)),0),2);float sm=1.-ss(0.,.03,min(bd,1.-bd));float gn1=fb(p,vec2(9.,130.),3,3+int(id*20.));
 float n=fb(p,5.,6,5),mi=fb(p,150.,2,6);vec4 v=vor(p,vec2(40.),7);float pit=(1.-ss(.06,.16,v.x))*step(.78,v.z);A.a=vec3(.40,.385,.36)*(1.+.12*n+.06*mi+.05*gn1)*(.95+.1*id);A.r=.82;A.h=.35*n+.12*mi+sm*.7+.18*gn1-pit*1.8;A.a*=1.-pit*.4;
 float w=ss(.05,.4,fb(p,3.,5,9));float st=ss(.1,.7,fb(p,vec2(17.,1.),4,10));B.a=A.a*mix(vec3(1),vec3(.45,.42,.38),w)*mix(vec3(1),vec3(.7,.5,.33),st*.6);float cr=ridge(warp(p,5.,.04,12),3.,5,11,.008);B.a*=1.-.7*cr;float ef=ss(.3,.6,fb(p,9.,5,13));B.a=mix(B.a,vec3(.5,.49,.46),ef*.35);B.r=mix(.86,.22,w*ss(.2,.5,w));B.h=A.h-cr*1.2;}`,
  wood: /* glsl */`void mat(vec2 p,out S A,out S B){vec2 q=p+vec2(.02*fb(p,vec2(5.,2.),3,1),0.);float rg=fb(q,vec2(14.,1.),4,2);float g=.5+.5*sin(rg*22.+q.x*150.796);float fi=fb(p,vec2(220.,6.),3,3),po=ss(.35,.6,fb(p,vec2(180.,9.),2,4));
 vec3 c=mix(vec3(.185,.125,.082),vec3(.33,.235,.158),g*.55+.45*n01(p,4.,3,5));c*=1.+.16*fi;c*=1.-.45*po;A.a=c;A.r=.26+.12*po+.04*fi;A.h=-po*.22+.05*fi;
 float d=ss(-.2,.6,fb(p,5.,6,7));float sc=ridge(warp(p,3.,.05,8),9.,2,9,.010)*ss(.0,.4,fb(p,4.,3,10));float ch=ss(.38,.46,fb(p,8.,5,11)+.22*fb(p,vec2(90.,7.),2,12));
 B.a=mix(c*vec3(.95,.9,.86),vec3(.27,.23,.185)*(1.+.3*fi),d*.6);B.a=mix(B.a,vec3(.42,.31,.2)*(1.+.25*fi),ch*.6);B.a=mix(B.a,vec3(.45,.36,.26),sc*.5);B.r=mix(.45,.78,d);B.r=mix(B.r,.85,ch);B.h=A.h*1.8-ch*.3-sc*.25+.1*fb(p,vec2(120.,3.),2,13);}`,
  doorp: /* glsl */`void mat(vec2 p,out S A,out S B){float fi=fb(p,vec2(150.,5.),3,3),br=fb(p,vec2(60.,3.),3,4);A.a=vec3(.74,.71,.62)*(1.+.03*br);A.r=.33+.05*br;A.h=.09*br+.03*fi;
 float f=fb(p,vec2(26.,4.),5,6)+.5*fb(p,5.,4,7);float m=ss(.36,.385,f),e=ss(.2,.36,f)*(1.-m);float cr=ridge(p+.01*fb(p,30.,2,8),1.,1,9,.0)+(1.-ss(0.,.05,abs(fb(p,vec2(48.,5.),3,10))))*ss(-.1,.4,fb(p,6.,3,11));cr=clamp(cr,0.,1.)*.6;
 vec3 wd=mix(vec3(.25,.16,.09),vec3(.40,.29,.19),.5+.5*fi);float d=ss(-.3,.6,fb(p,4.,6,13));vec3 c=A.a*mix(vec3(1),vec3(.72,.60,.42),d*.8);c*=1.-.45*cr;B.a=mix(c,wd,m);B.r=mix(.5+.2*d,.86,m);B.h=A.h+e*.5-m*.45-cr*.35+m*.15*fi;}`,
  panel: /* glsl */`void mat(vec2 p,out S A,out S B){vec2 g=vec2(fract(p.x*4.),fract(p.y*1.3334))-.5;vec2 d=abs(g*vec2(.5,1.5));vec2 b=d-vec2(.175,.62);float s=length(max(b,0.))+min(max(b.x,b.y),0.);float mo=ss(.028,.012,s)*ss(-.022,-.008,s),in1=ss(0.,-.03,s);
 vec2 q=p+vec2(.02*fb(p,vec2(5.,2.),3,1),0.);float gr=.5+.5*sin(fb(q,vec2(14.,1.),4,2)*20.+q.x*113.1),fi=fb(p,vec2(200.,6.),3,3);vec3 c=mix(vec3(.120,.078,.050),vec3(.225,.150,.096),gr*.5+.5*n01(p,3.,3,5))*(1.+.15*fi);A.a=c;A.r=.24+.05*fi;A.h=mo*7.-in1*3.+.05*fi;
 float d2=ss(-.2,.6,fb(p,5.,6,7)),ch=ss(.4,.47,fb(p,7.,5,11));B.a=mix(c*.9,vec3(.21,.175,.14),d2*.55);B.a=mix(B.a,vec3(.36,.26,.17),ch*.6);B.r=mix(.42,.76,d2);B.h=A.h-ch*.4+.12*fi;}`,
  enamel: /* glsl */`void mat(vec2 p,out S A,out S B){float o=fb(p,26.,2,1);A.a=vec3(.80,.80,.75)*(1.+.02*o);A.r=.17+.03*o;A.h=.07*o;float f=fb(warp(p,18.,.008,2),7.,5,3)+.30*fb(p,40.,3,4);float m=ss(.40,.415,f),halo=ss(.22,.42,f)*(1.-m);float d=ss(-.25,.7,fb(p,3.,6,6));
 float dr=ss(.15,.7,fb(p,vec2(31.,2.),4,7));vec3 c=A.a*mix(vec3(1),vec3(.78,.68,.50),d*.7);c=mix(c,vec3(.45,.21,.08),halo*halo*.75);c=mix(c,vec3(.50,.27,.12),dr*.35);vec3 r=mix(rust(p,20),vec3(.045,.04,.04),ss(.46,.62,f));B.a=mix(c,r,m);B.r=mix(.26+.3*d+.25*halo,.85,m);B.h=A.h-m*.38+halo*.05+m*.2*fb(p,120.,2,9);}`,
  iron: /* glsl */`void mat(vec2 p,out S A,out S B){float o=fb(p,50.,3,1);A.a=vec3(.50,.51,.49)*(1.+.05*o);A.r=.38+.06*o;A.h=.22*o;float f=fb(warp(p,12.,.01,2),6.,5,3)+.35*fb(p,38.,3,4);float m=ss(-.02,.10,f),e=ss(-.14,-.02,f)*(1.-m);vec3 r=rust(p,20);float fl=ss(.2,.5,fb(p,60.,3,8));r=mix(r,r*.4,fl*.6);
 vec3 c=A.a*mix(vec3(.85,.8,.74),vec3(.6,.45,.33),e);B.a=mix(c,r,m);B.r=mix(.52,.88,m)+.05*o;B.h=A.h+e*.25-m*.25+m*.55*fb(p,70.,3,9);}`,
  linen: /* glsl */`void mat(vec2 p,out S A,out S B){float x=sin(p.x*1005.31),y=sin(p.y*1005.31);float w=x*y;float sl=fb(p,vec2(4.,120.),2,1)+fb(p,vec2(120.,4.),2,2);float fo=fb(p,3.,4,3);A.a=vec3(.80,.79,.75)*(1.+.03*w+.03*sl);A.r=.88;A.h=.07*w+.05*sl+1.1*fo;
 float s1=fb(p,2.,5,5),rg=ss(.05,0.,abs(s1-.2))+.6*ss(.2,.4,s1);float s2=fb(p,3.,5,6),rg2=ss(.04,0.,abs(s2-.28))+.5*ss(.28,.5,s2);vec3 c=A.a*vec3(.80,.74,.62);c*=mix(vec3(1),vec3(.60,.43,.24),clamp(rg,0.,1.)*.75);c*=mix(vec3(1),vec3(.45,.27,.17),clamp(rg2,0.,1.)*.6);float mo=ss(.15,.5,fb(p,7.,5,8))*ss(.1,.5,fb(p,60.,2,9));c=mix(c,MOLD*1.5,mo*.5);B.a=c;B.r=.93;B.h=A.h+.8*fb(p,8.,3,11);}`,
  gauze: /* glsl */`void mat(vec2 p,out S A,out S B){float x=sin(p.x*804.25),y=sin(p.y*804.25);A.a=vec3(.80,.79,.75)*(1.+.05*x*y);A.r=.9;A.h=.08*x*y;float s=ss(-.2,.6,fb(p,vec2(4.,2.),5,3));B.a=A.a*mix(vec3(.8,.72,.58),vec3(.48,.38,.26),s);B.r=.93;B.h=A.h;}`,
  wool: /* glsl */`void mat(vec2 p,out S A,out S B){float w=sin((p.x+p.y)*603.19)*.5+sin((p.x-p.y)*603.19)*.5;float f=fb(p,170.,2,1),f2=fb(p,40.,3,2);A.a=vec3(.52,.50,.47)*(1.+.12*w+.18*f+.06*f2);A.r=.96;A.h=.16*w+.25*f+.3*f2;float d=ss(-.3,.6,fb(p,4.,6,4));B.a=A.a*mix(vec3(.82,.76,.66),vec3(.48,.42,.34),d);float mo=ss(.25,.5,fb(p,6.,5,6));B.a=mix(B.a,vec3(.16,.15,.12),mo*.4);B.r=.97;B.h=A.h*1.3;}`,
  files: /* glsl */`void mat(vec2 p,out S A,out S B){float l=fb(p,vec2(5.,190.),2,1),g=fb(p,60.,3,2);A.a=vec3(.62,.56,.44)*(1.+.10*l+.05*g);A.r=.8;A.h=.12*l+.05*g;float d=ss(-.3,.6,fb(p,6.,5,3));B.a=A.a*mix(vec3(.92,.84,.7),vec3(.5,.41,.29),d);float s=ss(.25,.5,fb(p,3.,4,5));B.a*=1.-.35*s;B.r=.88;B.h=A.h+.25*fb(p,20.,3,6);}`,
  parquet: /* glsl */`void mat(vec2 p,out S A,out S B){vec2 q=p*24.;ivec2 c=ivec2(floor(q));int t=((c.x-c.y)%8+8)%8;vec2 l;ivec2 o;bool hz=t<4;if(hz){o=ivec2(c.x-t,c.y);l=q-vec2(o);}else{o=ivec2(c.x,c.y-(7-t));l=(q-vec2(o)).yx;}o=md(o,ivec2(24));float id=h1(o,hz?3:4),id2=h1(o,5);
 vec2 d=min(l,vec2(4.,1.)-l);float e=min(d.x,d.y);float gp=1.-ss(.012,.035,e);vec2 gq=vec2(l.y*.6+id*7.,l.x*.25+id2*5.);vec2 pp=vec2(fract(gq.x*.13),fract(gq.y*.13));float gr=.5+.5*sin(fb(pp,vec2(12.,2.),4,6)*15.+gq.x*24.),fi=fb(pp,vec2(150.,8.),3,7);
 vec3 a=mix(vec3(.21,.138,.086),vec3(.37,.255,.165),gr*.5+.5*id)*(.8+.4*id2)*(1.+.14*fi);A.a=mix(a,vec3(.05,.03,.02),gp);A.r=.24+.06*fi+.3*gp;A.h=-gp*.5+(id-.5)*.12+.04*fi;
 float dd=ss(-.15,.6,fb(p,4.,6,9)),sw=(id-.5)*.7;float w=ss(.1,.45,fb(p,3.,5,11));B.a=mix(a*.85,vec3(.24,.205,.165)*(1.+.25*fi),dd*.62);B.a*=1.-.5*w;B.a=mix(B.a,vec3(.03,.022,.016),gp);B.r=mix(.42,.8,dd)-.12*w;B.h=-gp*1.1+sw+.14*fi+dot(l/vec2(4.,1.)-.5,h2(o,13)-.5)*.6;}`,
  deck: /* glsl */`void mat(vec2 p,out S A,out S B){float x=p.x*16.;int c=int(floor(x));float t=fract(x),id=h1(ivec2(c,0),3);float y=fract(p.y+id);float gp=1.-ss(.03,.06,min(t,1.-t));gp=max(gp,1.-ss(.001,.003,min(y,1.-y)));vec2 q=vec2(fract(p.x+id*.37),fract(p.y+id*.7));float gr=.5+.5*sin(fb(q,vec2(9.,1.),4,4)*18.+p.x*402.1),fi=fb(q,vec2(230.,7.),3,5);
 vec3 a=mix(vec3(.34,.2,.11),vec3(.50,.33,.19),gr*.6+.4*id)*(1.+.12*fi);A.a=mix(a,vec3(.03),gp);A.r=.42;A.h=-gp*2.5+.1*fi;float d=ss(-.3,.5,fb(p,4.,5,7));B.a=mix(mix(a*.7,vec3(.27,.25,.225)*(1.+.3*fi),d*.8),vec3(.015),gp);B.r=mix(.6,.85,d);B.h=-gp*3.+.3*fi+(id-.5)*.8;}`,
  leather: /* glsl */`void mat(vec2 p,out S A,out S B){vec4 v=vor(warp(p,40.,.004,1),vec2(170.),2);float c=ss(0.,.3,v.y-v.x);A.a=vec3(.20,.095,.05)*(.8+.25*c+.1*fb(p,8.,3,3));A.r=.36+.1*(1.-c);A.h=.12*c+.4*fb(p,9.,3,4);float cr=ridge(warp(p,8.,.02,5),11.,4,6,.03)*ss(-.3,.3,fb(p,4.,3,7));float d=ss(-.2,.6,fb(p,5.,5,8));B.a=mix(A.a,vec3(.25,.20,.15),d*.5);B.a=mix(B.a,vec3(.36,.24,.15),cr*.55);B.r=.55+.25*d;B.h=A.h-cr*.6;}`,
  metal: /* glsl */`void mat(vec2 p,out S A,out S B){float b=fb(p,vec2(4.,240.),3,1),o=fb(p,12.,4,2);A.a=vec3(.72,.71,.68)*(1.+.04*b);A.r=.24+.05*b;A.h=.02*b;float t=ss(-.1,.6,fb(p,6.,6,4)+.3*fb(p,50.,3,5));float sp=ss(.42,.55,fb(p,28.,4,6));B.a=mix(A.a*.85,vec3(.30,.255,.20),t*.75);B.a=mix(B.a,vec3(.16,.10,.06),sp*.7);B.r=mix(.34,.68,t)+.1*sp;B.h=.05*b-.12*sp+.04*o;}`,
  brick: /* glsl */`void mat(vec2 p,out S A,out S B){float ry=p.y*26.;int r=int(floor(ry));float rx=p.x*8.+.5*float(r%2);ivec2 i=md(ivec2(int(floor(rx)),r),ivec2(8,26));vec2 t=vec2(fract(rx),fract(ry));vec2 wp=.012*vec2(fb(p,60.,3,1),fb(p,60.,3,2));t+=wp*vec2(1.,3.);vec2 d=min(t,1.-t)*vec2(.25,.077);float e=min(d.x,d.y);float m=1.-ss(.0045,.0085,e);float id=h1(i,3),id2=h1(i,4),g=fb(p,110.,3,5),n=fb(p,14.,4,6);
 vec3 a=mix(vec3(.27,.105,.06),vec3(.40,.19,.11),id)*(.75+.5*id2)*(1.+.18*g+.12*n);vec3 mo=vec3(.42,.39,.34)*(1.+.12*g);A.a=mix(a,mo,m);A.r=.86;A.h=-m*2.4+.35*g+.4*n+(id-.5)*.8;float ef=ss(.05,.55,fb(p,5.,6,8)),so=ss(-.1,.6,fb(p,3.,5,9)),w=ss(.1,.5,fb(p,vec2(7.,2.),5,10));float ch=ss(.35,.5,fb(p,22.,4,12));B.a=mix(A.a,vec3(.5,.47,.43),ef*.4);B.a*=1.-.6*so;B.a*=1.-.35*w;B.r=mix(.9,.35,w*ss(.3,.8,w));B.h=A.h-ch*1.6-m*1.2;}`,
  rubble: /* glsl */`void mat(vec2 p,out S A,out S B){float n=fb(p,8.,6,1),g=fb(p,120.,3,2);vec4 v=vor(p,vec2(34.),3);float st=ss(.05,.12,v.y-v.x)*step(v.z,.5);B.a=mix(vec3(.44,.41,.37),vec3(.55,.52,.47),st*v.w)*(1.+.2*n+.16*g);B.r=.93;B.h=1.6*n+.45*g+st*.8;A=B;}`,
  coal: /* glsl */`void mat(vec2 p,out S A,out S B){vec4 v=vor(p,vec2(46.),3),u=vor(p,vec2(17.),4);B.a=vec3(.022,.022,.025)*(1.+v.z);B.r=.28+.4*v.w;B.h=dot(fract(p*46.)-.5,v.zw-.5)*2.5+2.*u.x+.2*fb(p,90.,2,5);A=B;}`,
  snow: /* glsl */`void mat(vec2 p,out S A,out S B){float n=fb(p,6.,5,1),g=fb(p,170.,2,2);B.a=vec3(.86,.89,.94)*(1.+.03*g);B.r=.72;B.h=1.8*n+.35*g;A=B;}`,
  skin: /* glsl */`void mat(vec2 p,out S A,out S B){vec4 v=vor(warp(p,30.,.004,1),vec2(150.),2);float c=ss(0.,.25,v.y-v.x),n=fb(p,5.,5,3);float ve=ridge(warp(p,4.,.05,4),4.,4,5,.035)*ss(-.1,.4,fb(p,3.,3,6)),ve2=ridge(warp(p,7.,.04,14),9.,3,15,.05);
 A.a=vec3(.62,.44,.35)*(1.+.08*n);A.r=.48;A.h=.10*c+.1*n;vec3 b=vec3(.275,.262,.245)*(1.+.22*n);b*=.82+.30*fb(p,14.,4,21);b=mix(b,vec3(.085,.09,.15),ve*.75+ve2*.42);b=mix(b,vec3(.22,.11,.105),ss(.1,.6,fb(p,6.,5,8))*.45);b*=1.-.45*ss(.35,.5,fb(p,26.,4,9));B.a=b*(.9+.12*c);B.r=.40-.12*ss(0.,.5,fb(p,8.,4,10));B.h=.14*c+.3*fb(p,24.,4,11)+ve*.3;}`,
  hair: /* glsl */`void mat(vec2 p,out S A,out S B){float s=fb(p,vec2(210.,2.),3,1),l=fb(p,vec2(34.,2.),3,2);B.a=vec3(.020,.016,.014)*(1.+.7*s+.5*l);B.r=.32+.1*s;B.h=.8*s+2.*l;A.a=vec3(.055,.03,.018)*(1.+.7*s+.5*l);A.r=.38;A.h=B.h;}`,
};
export const TEX_NAMES = Object.keys(MATS);

export async function makeTextures(renderer, size, onStep) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const out = {};
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let n = 0;
  for (const k of TEX_NAMES) {
    const small = ['coal', 'snow', 'gauze', 'files', 'rubble', 'hair'].includes(k) ? size / 2 : size;
    const rt = new THREE.WebGLRenderTarget(small, small, { count: 3, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso });
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uPx: { value: 1 / small } },
      vertexShader: 'in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: LIB + MATS[k] + /* glsl */`
void main(){S A,B,A1,B1,A2,B2;vec2 p=vUv;mat(p,A,B);mat(fract(p+vec2(uPx,0.)),A1,B1);mat(fract(p+vec2(0.,uPx)),A2,B2);
 float k=.001/(uPx*2.);vec3 na=normalize(vec3((A.h-A1.h)*k,(A.h-A2.h)*k,1.)),nb=normalize(vec3((B.h-B1.h)*k,(B.h-B2.h)*k,1.));
 o0=vec4(sqrt(clamp(A.a,0.,1.)),clamp(A.r,.05,1.));o1=vec4(sqrt(clamp(B.a,0.,1.)),clamp(B.r,.05,1.));o2=vec4(na.xy*.5+.5,nb.xy*.5+.5);}`,
    });
    quad.material = m;
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
    m.dispose();
    out[k] = rt.textures;
    onStep?.(++n / TEX_NAMES.length);
    await new Promise((r) => setTimeout(r));
  }
  return out;
}

// genel amaçlı döşenebilir gürültü (çözülme kenarı, toz, kar)
export function noiseTexture() {
  const N = 128, d = new Uint8Array(N * N * 4), h = (x, y, s, f) => { x = ((x % f) + f) % f; y = ((y % f) + f) % f; let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, f, s) => { x = x / N * f; y = y / N * f; const i = Math.floor(x), j = Math.floor(y), q = (t) => t * t * (3 - 2 * t), u = q(x - i), v = q(y - j); return (h(i, j, s, f) * (1 - u) + h(i + 1, j, s, f) * u) * (1 - v) + (h(i, j + 1, s, f) * (1 - u) + h(i + 1, j + 1, s, f) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) { let s = 0, a = 0.5, f = 4; for (let o = 0; o < 5; o++) { s += a * vn(x, y, f, c * 9 + o); a *= 0.55; f *= 2; } d[(y * N + x) * 4 + c] = Math.min(255, Math.max(0, ((s / 1.06 - 0.5) * 1.7 + 0.5) * 255)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
