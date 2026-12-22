// Dünya gölgelendiricisi: pişmiş ışık + fener/kuvars + GGX + zaman çözülmesi
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
const float PI=3.14159265;
float ign(vec2 p,float f){p+=5.588238*mod(f,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
vec3 octD(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
`;

// fener / kuvars lambası: konum, yön, gölge haritası
export const SPOT = /* glsl */`
uniform vec3 uSpP,uSpD,uSpC; uniform vec4 uSpA; // x: dış cos, y: iç cos, z: kuvars (0/1), w: menzil
uniform mat4 uShM; uniform sampler2DShadow tSh; uniform float uFrame;
float shRaw(vec3 P){vec4 s=uShM*vec4(P,1.);if(s.w<=0.)return 0.;s.xyz/=s.w;if(any(lessThan(s.xy,vec2(0.)))||any(greaterThan(s.xy,vec2(1.))))return 1.;return texture(tSh,vec3(s.xy,s.z));}
float shadow(vec3 P,vec3 N,vec2 fc){vec3 L=uSpP-P;float d=length(L);P+=N*(.006+.0048*d)*(1.25-dot(N,L)/d)+L/d*(.007+.0022*d);vec4 s=uShM*vec4(P,1.);if(s.w<=0.)return 0.;s.xyz/=s.w;
 float r=0.,a=ign(fc,uFrame)*6.2832;float R=.0016+.0022/max(d,.6);
 for(int i=0;i<SHN;i++){float t=sqrt((float(i)+.5)/float(SHN)),b=a+float(i)*2.39996;r+=texture(tSh,vec3(s.xy+vec2(cos(b),sin(b))*t*R,s.z-.00002));}
 return r/float(SHN);}
float cone(vec3 P,out float d){vec3 v=P-uSpP;d=length(v);float c=dot(v/max(d,1e-4),uSpD);
 if(uSpA.z>.5)return smoothstep(uSpA.x,uSpA.y,c)*(1.-smoothstep(uSpA.w*.72,uSpA.w,d));
 float t=sqrt(max(0.,1.-c*c))/max(c,.05)/tan(acos(uSpA.x));if(c<.05)return 0.;
 float I=1.25*exp(-t*t*9.)+.36*exp(-pow(max(t-.12,0.)*1.9,2.)*2.)*smoothstep(1.,.72,t);I+=.025*smoothstep(.10,0.,abs(t-.70))+.03*smoothstep(.07,0.,abs(t-.40));I*=1.+.05*sin(t*37.)*smoothstep(.0,.3,t);return I*smoothstep(1.02,.80,t);}
`;

// pencereden ve verandadan görünen dış dünya: tipi, çamlar, dağlar, şafak
export const OUTSIDE = /* glsl */`
uniform float uTime,uBolt,uDawn,uStorm;
float n1(float x,float s){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash2(vec2(i,s)),hash2(vec2(i+1.,s)),f);}
float n2(vec2 p,float s){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);i+=s*17.;return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fb2(vec2 p,float s){return n2(p,s)*.5+n2(p*2.1+3.,s+1.)*.27+n2(p*4.3+9.,s+2.)*.15+n2(p*8.9,s+3.)*.08;}
float ridgeL(float a,float s,float f){return n1(a*f,s)*.5+n1(a*f*2.1,s+1.)*.25+n1(a*f*4.7,s+2.)*.13+n1(a*f*11.,s+3.)*.06;}
float pines(float a,float f,float s,out float id){float x=a*f,i=floor(x),r=-1.;id=0.;for(int k=-1;k<=1;k++){float c=i+float(k),g=smoothstep(.25,.6,n1(c*.13,s+20.)),h=(.35+.65*hash2(vec2(c,s)))*(.25+.9*g),u=abs(x-c-.5-.6*(hash2(vec2(c,s+3.))-.5));float t=h*(1.-u*(1.25+.6*hash2(vec2(c,s+7.))));t-=.07*h*fract(t/h*8.+hash2(vec2(c,s+9.)))*smoothstep(0.,.12,u);t+=(n2(vec2(x*9.,s+c),3.)-.5)*.16*h*smoothstep(0.,.2,u);if(t>r){r=t;id=c;}}return r;}
vec3 outside(vec3 d){
 float a=atan(d.x,-d.z)*2.2+20.,e=d.y/max(.12,length(d.xz));
 vec3 night=mix(vec3(.022,.034,.058),vec3(.006,.010,.020),smoothstep(0.,.9,e));float cl=fb2(vec2(a*.9+uTime*.02,e*3.4-uTime*.012),5.);night*=.6+1.1*cl;
 night+=uBolt*vec3(.75,.85,1.15)*(.35+.9*cl)*smoothstep(-.2,.5,e+.3);
 vec3 sd=normalize(vec3(.42,.205,-1.));float sun=max(0.,dot(normalize(d),sd));
 vec3 dawn=mix(vec3(1.25,.60,.30),vec3(.90,.46,.44),smoothstep(-.02,.16,e));dawn=mix(dawn,vec3(.40,.38,.58),smoothstep(.10,.34,e));dawn=mix(dawn,vec3(.10,.17,.36),smoothstep(.28,.85,e));
 float ck=smoothstep(.46,.78,fb2(vec2(a*1.1+uTime*.004,e*7.),8.))*smoothstep(.02,.2,e);dawn=mix(dawn,vec3(1.35,.62,.42)*(1.1-e),ck*.55);dawn+=vec3(1.3,.62,.25)*pow(sun,14.)*.8+vec3(2.6,1.7,.9)*pow(sun,120.)+vec3(9.,6.5,4.)*smoothstep(.99955,.99985,sun);
 vec3 c=mix(night,dawn,uDawn);
 for(int i=0;i<3;i++){float fi=float(i),h=(.27-.075*fi)*(.42+1.2*ridgeL(a+fi*7.,fi*9.,1.1+fi))-.02-.035*fi;float m=smoothstep(h+.003,h-.003,e);float dp=clamp((h-e)*(5.+2.*fi),0.,1.);
  float rk=fb2(vec2(a*(9.+5.*fi)+dp*2.5,e*(26.+10.*fi)+a*3.),fi*3.+1.),rv=abs(fb2(vec2(a*(7.+4.*fi)-e*9.,dp*3.),fi+30.)-.5)*2.;float sn=smoothstep(.30,.62,rk+.30*(1.-dp)-.35*rv);
  vec3 nm=mix(vec3(.007,.011,.019),vec3(.030,.043,.068),sn)*(1.-.18*fi)+uBolt*mix(vec3(.03,.04,.06),vec3(.20,.24,.32),sn)*(1.-.25*fi);
  float lit=smoothstep(.35,.75,fb2(vec2(a*(6.+3.*fi)+e*8.,e*6.),fi+50.)+.35*(1.-dp)-.1);vec3 sh=mix(vec3(.26,.25,.40),vec3(.13,.14,.24),fi*.5),lt=mix(vec3(1.15,.62,.50),vec3(.75,.42,.38),fi*.5);
  vec3 dm=mix(mix(vec3(.07,.065,.12),sh*.85,sn),lt*(.45+.75*sn),lit*(.95-.25*fi));dm=mix(dm,vec3(1.05,.62,.50),(.42-.16*fi)*exp(-dp*1.2)*.5+.30*(1.-fi*.4)*smoothstep(.3,1.,dp));
  c=mix(c,mix(nm,dm,uDawn),m);}
 c=mix(c,mix(night*1.2,vec3(1.0,.66,.58),uDawn),mix(.25,.42,uDawn)*smoothstep(.09,-.02,e)*smoothstep(-.16,-.04,e)*(.6+.6*fb2(vec2(a*2.+uTime*.01,e*14.),60.)));
 float gy=-.085;float g=smoothstep(gy+.012,gy-.03,e);float gn=fb2(vec2(a*3.,1./max(-e,.05)*1.4),2.);c=mix(c,mix(vec3(.026,.038,.058)+uBolt*vec3(.45,.5,.62),mix(vec3(.20,.21,.38),vec3(1.0,.62,.48),smoothstep(.45,.75,gn+.30*sun*sun)),uDawn)*(.75+.45*gn),g);
 for(int i=0;i<3;i++){float fi=float(i),f=fi<.5?22.:fi<1.5?11.5:5.4,id;float bs=-.055-.06*fi*(1.+.3*fi);float h=pines(a+fi*3.3,f,fi*5.,id)*(fi<.5?.062:fi<1.5?.115:.215)+bs;float m=smoothstep(h+.0025,h-.0025,e)*smoothstep(bs-.03-.03*fi,bs,e+.02);
  float sn=smoothstep(.52,.72,fb2(vec2(a*f*5.,e*(130.-30.*fi)),fi+11.));vec3 nt=mix(vec3(.006,.009,.014),vec3(.022,.031,.047),sn*.7)*(1.-.22*fi)+uBolt*mix(vec3(.02),vec3(.17,.2,.26),sn);vec3 dt=mix(mix(vec3(.15,.13,.20),vec3(.012,.016,.026),.45+.27*fi),mix(vec3(.55,.40,.46),vec3(.20,.19,.30),fi*.5),sn*.5);dt+=vec3(.5,.22,.1)*pow(sun,10.)*(1.-.3*fi);c=mix(c,mix(nt,dt,uDawn),m);}
 c=mix(c,mix(vec3(.026,.036,.054)+uBolt*vec3(.42,.48,.6),vec3(1.0,.66,.52),uDawn),mix(.34,.03,uDawn)*exp(-max(e+.05,0.)*5.)*max(uStorm,.3));
 float sf=0.;for(int i=0;i<4;i++){float fi=float(i),z=5.+fi*6.;vec2 q=vec2(a*z*.8+uTime*(1.3-.2*fi)*uStorm*2.+fi*3.,e*z+uTime*(1.1+.15*fi)*(.35+.65*uStorm)+.3*sin(uTime*.7+a*3.+fi));vec2 id=floor(q),f=fract(q)-.5;float r=hash2(id+fi*17.);f+=.55*(vec2(r,fract(r*17.))-.5);f.x-=f.y*.55*uStorm;sf+=smoothstep(.10,.0,length(f*vec2(1.,.62)))*step(.42,fract(r*7.3))*(.75-.13*fi);}
 c+=sf*mix(vec3(.045,.058,.08)+uBolt*vec3(.6,.7,.9),vec3(.5,.42,.40),uDawn)*(.12+.88*uStorm);
 return c;}
`;

export const VERT = /* glsl */`
in vec3 position; in vec3 normal; in vec2 uv; in vec4 aCol;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uUvS;
out vec3 vP,vN; out vec2 vUv; out vec4 vC;
#ifdef LM
in vec2 aLm; out vec2 vLm;
#endif
#ifdef VB
uniform sampler2D tVB; uniform ivec2 uVW; out vec3 vBa,vBb;
#endif
#ifdef SKIN
in vec4 aBi; in vec4 aBw; uniform mat4 uB[NB]; out vec3 vO;
#endif
#ifdef SWAY
uniform float uTime;
#endif
void main(){
 vec4 p=vec4(position,1.);vec3 n=normal;
 #ifdef SKIN
 vO=position;mat4 m=uB[int(aBi.x+.5)]*aBw.x+uB[int(aBi.y+.5)]*aBw.y+uB[int(aBi.z+.5)]*aBw.z+uB[int(aBi.w+.5)]*aBw.w;p=m*p;p/=p.w;n=mat3(m)*n;
 #endif
 vec4 w=modelMatrix*p;
 #ifdef SWAY
 float sw=smoothstep(2.,0.,uv.y);w.x+=.012*sin(uTime*.9+w.x*3.+w.y*1.7)*sw;w.z+=.016*sin(uTime*.7+w.x*2.3+w.y)*sw;
 #endif
 vP=w.xyz;vN=mat3(modelMatrix)*n;vUv=uv*uUvS;vC=aCol;
 #ifdef LM
 vLm=aLm;
 #endif
 #ifdef VB
 int i=(gl_VertexID+uVW.x)*2;ivec2 t=ivec2(i%uVW.y,i/uVW.y);vBa=texelFetch(tVB,t,0).rgb;vBb=texelFetch(tVB,t+ivec2(1,0),0).rgb;
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`;

export const DEPTH_FRAG = 'precision mediump float;void main(){}';

export const FRAG = /* glsl */`
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
in vec3 vP,vN; in vec2 vUv; in vec4 vC;
uniform vec3 cameraPosition; uniform mat4 viewMatrix;
uniform sampler2D tA,tB,tN,tNz; uniform vec2 uMet; uniform vec3 uTint;
uniform vec4 uRm; uniform vec3 uAuxC,uLampC,uSkyC,uFlC,uPastC; uniform float uLs[6];
uniform vec3 uBP[2],uBN[2],uBC[2]; uniform vec4 uPL[2]; uniform vec3 uPC[2]; uniform vec3 uProbe; uniform float uFade,uNear;
#ifdef LM
in vec2 vLm; uniform sampler2D tLA,tLB;
#endif
#ifdef VB
in vec3 vBa,vBb;
#endif
#ifdef SKIN
in vec3 vO; uniform float uMorph,uSunK;
#endif
#ifdef MIRROR
uniform sampler2D tMir; uniform mat4 uMirM; uniform float uMirOn;
#endif
float D_(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float V_(float nl,float nv,float a){float k=a*.5+.0001;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 ggx(vec3 N,vec3 V,vec3 L,float a,vec3 f0){vec3 H=normalize(V+L);float nl=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);return (f0+(1.-f0)*pow(1.-vh,5.))*D_(nh,a)*V_(nl,nv,a)*nl;}
void main(){
 vec3 Ng=normalize(vN);vec3 V=normalize(cameraPosition-vP);
 #ifdef SKIN
 if(dot(Ng,V)<-.15)Ng=-Ng;
 #else
 if(!gl_FrontFacing)Ng=-Ng;
 #endif
 float fd=distance(cameraPosition,vP);
 // --- kuvars etkisi ---
 float sd,cn=cone(vP,sd),sh=0.,q=0.,k=0.,edge=0.;
 float ndl=dot(Ng,(uSpP-vP)/max(sd,1e-3));
 #if defined(GAUZE)||defined(THIN)
 ndl=abs(ndl);
 #endif
 #ifdef PH_NOW
 if(cn>.001)sh=ndl>-.25||uSpA.z>.5?shadow(vP,uSpA.z>.5?vec3(0.):Ng,gl_FragCoord.xy):0.;
 #else
 if(cn>.001&&ndl>-.25)sh=shadow(vP,Ng,gl_FragCoord.xy);
 #endif
 if(uSpA.z>.5||uFade>.001){
  float nz=texture(tNz,vP.xz*.23+vP.y*vec2(.31,.17)).r*.62+texture(tNz,vP.xy*.9+vP.z*vec2(.77,.6)).g*.38;
  
  #ifdef PH_NOW
  q=cn*max(sh,.35);
  #else
  q=cn*sh*smoothstep(-.12,.12,ndl);
  #endif
  q=max(q,uNear*(1.-smoothstep(1.5,2.4,fd)));
  float z=q*1.55-.18+(nz-.5)*.75*(1.-smoothstep(.75,1.,q));z=max(z*step(.5,uSpA.z),uFade*1.7-.35+(nz-.5)*.8*(1.-smoothstep(.8,1.,uFade)));k=smoothstep(.44,.56,z);edge=smoothstep(.22,.5,z)*(1.-smoothstep(.5,.80,z));
 }
 #ifdef SKIN
 {float mz=texture(tNz,vO.xy*1.3+vO.z*.7).r*.7+texture(tNz,vO.zy*3.1).g*.3;float zz=uMorph*1.7-.35+(mz-.5)*.9*(1.-smoothstep(.8,1.,uMorph));k=smoothstep(.46,.54,zz);edge=smoothstep(.22,.5,zz)*(1.-smoothstep(.5,.78,zz))*step(.01,uMorph)*step(uMorph,.99);}
 #endif
 #ifdef PH_NOW
 if(k>.5)discard;
 #endif
 #ifdef PH_PAST
 if(k<.5)discard;k=1.;
 #endif
 // --- malzeme ---
 vec3 alb;float rough,met=mix(uMet.y,uMet.x,k),alpha=1.;vec3 N=Ng,emi=vec3(0.);
 #if defined(FLAT)
 alb=vC.rgb*uTint;rough=.5;
 #elif defined(ATLAS)
 vec4 t=texture(tA,vUv);alpha=t.a;if(alpha<.02)discard;alb=t.rgb*vC.rgb;rough=.72;
 #elif defined(SKIN)
 vec3 w=pow(abs(normalize(vN)),vec3(4.));w/=w.x+w.y+w.z;vec3 so=vO*uUvSk;
 vec4 a=texture(tA,so.zy)*w.x+texture(tA,so.xz)*w.y+texture(tA,so.xy)*w.z,b=texture(tB,so.zy)*w.x+texture(tB,so.xz)*w.y+texture(tB,so.xy)*w.z;
 vec4 nx=texture(tN,so.zy)*2.-1.,ny=texture(tN,so.xz)*2.-1.,nz2=texture(tN,so.xy)*2.-1.;
 vec4 c=mix(b,a,k);alb=c.rgb*c.rgb*vC.rgb;rough=c.a;vec2 n0=mix(nx.zw,nx.xy,k),n1_=mix(ny.zw,ny.xy,k),n2=mix(nz2.zw,nz2.xy,k);N=normalize(Ng+(vec3(0.,n0.y,n0.x)*w.x+vec3(n1_.x,0.,n1_.y)*w.y+vec3(n2,0.)*w.z)*.9);
 #else
 vec4 a=texture(tA,vUv),b=texture(tB,vUv),n4=texture(tN,vUv)*2.-1.;
 vec4 c=mix(b,a,k);alb=c.rgb*c.rgb*vC.rgb*uTint;rough=c.a;vec2 nm=mix(n4.zw,n4.xy,k);
 vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 du1=dFdx(vUv),du2=dFdy(vUv);vec3 p2=cross(dp2,Ng),p1=cross(Ng,dp1);vec3 T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);T*=im;B*=im;
 N=normalize(Ng+T*nm.x+B*nm.y);
 #endif
 #ifdef GAUZE
 float hole=texture(tNz,vUv*.12).r*.92+.35*texture(tNz,vUv*.51).g+.12*texture(tNz,vUv*1.9).b+.06*texture(tNz,vUv*5.3).a;alpha=.86;if(k<.5&&hole>.95)discard;
 #endif
 #ifdef FROST
 alb=vec3(.42,.47,.46)*mix(.55,1.,k);rough=.30;vec4 fz=texture(tNz,vP.xy*2.1+vP.z);N=normalize(Ng+.25*(fz.rgb-.5));met=0.;alb*=.6+.7*texture(tNz,vP.xy*.37+vP.z*.2).b;
 #endif
 #ifdef WATER
 vec2 wv=vP.xz*1.3;vec3 wn=texture(tNz,wv*.21+uTime*.006).rgb-texture(tNz,wv*.17-uTime*.005).rgb;alb=vC.rgb*vec3(.10,.10,.09);rough=.045;N=normalize(Ng+vec3(wn.x,0.,wn.y)*.05);met=0.;
 #ifdef PUDDLE
 float pe=smoothstep(1.,.72,vUv.y/uUvP+.35*(texture(tNz,vP.xz*.7).r-.5));alpha=pe*.8;alb=vec3(.02,.018,.015);if(k>.5)discard;
 #endif
 #endif
 #ifdef MIRROR
 alb=vec3(.085,.08,.07);rough=.35;
 #endif
 // --- pişmiş ışık ---
 float ao=1.,past=0.,dl=0.;vec3 E,Ld=vec3(0.,1.,0.);
 #if defined(LM)
 vec4 la=texture(tLA,vLm),lb=texture(tLB,vLm);vec4 l2=la*la;ao=l2.a;past=lb.x*lb.x*uLs[4];
 E=uSkyC*l2.x*uLs[0]+uFlC*l2.y*uLs[1]+uLampC*uRm.x*l2.z*uLs[2]+uAuxC*uRm.y*lb.y*lb.y*uLs[5];
 vec2 dd=lb.zw*2.-1.;float l3=dot(dd,dd);dl=clamp(sqrt(l3)*1.25,0.,1.);
 #ifndef ATLAS
 Ld=normalize(normalize(T)*dd.x+normalize(B)*dd.y+Ng*sqrt(max(.05,.75-l3)));
 #else
 Ld=Ng;
 #endif
 #elif defined(VB)
 vec3 ba=vBa*vBa,bb=vBb*vBb;ao=bb.x;past=bb.y*uLs[4];
 E=uSkyC*ba.x*uLs[0]+uFlC*ba.y*uLs[1]+uLampC*uRm.x*ba.z*uLs[2]+uAuxC*uRm.y*bb.z*uLs[5];Ld=normalize(Ng+vec3(0.,.35,0.));dl=.4;
 #else
 E=uProbe*(.65+.35*N.y);
 #ifdef SKIN
 {vec3 sd2=normalize(vec3(.42,.42,-1.));E+=uFlC*uSunK*(max(dot(N,sd2),0.)+.25*max(dot(N,normalize(sd2*vec3(1.,-1.,1.))),0.));}
 #endif
 past=.12*(.6+.4*N.y);Ld=normalize(Ng+vec3(0.,.8,0.));dl=.35;
 #endif
 vec3 Ep=uPastC*past*.92+uPastC*vec3(.6,.7,1.)*.012;
 E=mix(E+vec3(.0009,.0012,.0018)*ao,Ep,k);
 float dirT=(.42+.58*max(dot(N,Ld),0.))/(.42+.58*max(dot(Ng,Ld),.0));E*=mix(1.,dirT,.35+.65*dl);
 #ifndef NODIRT
 { // köşelerde biriken kir
  float dz=texture(tNz,vUv*.31).r;float di=smoothstep(.92,.35,ao+.35*(dz-.5))*(1.-k);alb*=mix(vec3(1.),vec3(.40,.34,.27),di*.85);rough=mix(rough,.9,di*.6);
 }
 #endif
 vec3 f0=mix(vec3(.04),alb,met),dif=alb*(1.-met);float ar=rough*rough;
 vec3 col=dif*E;
 col+=ggx(N,V,Ld,max(ar,.06),f0)*E*2.2*dl;
 col+=E*f0*(1.-rough*.6)*met*.6;
 #ifdef GAUZE
 col+=dif*E*.5;
 #endif
 // --- fener ---
 if(cn>.0005){vec3 L=(uSpP-vP)/max(sd,1e-3);
  #if defined(GAUZE)
  float nl=mix(max(dot(N,L),0.),max(-dot(N,L),0.)*.55,step(dot(Ng,L),0.));
  #elif defined(SKIN)
  float nl=max(0.,(dot(N,L)+.18)/1.18);
  #else
  float nl=max(dot(N,L),0.);
  #endif
  float at=cn*sh/(pow(sd,1.75)+1.1);vec3 I=uSpC*at;
  vec3 dd2=dif*nl*I;vec3 sp=ggx(N,V,L,max(ar,.012),f0)*I*PI*.55;
  #ifdef SKIN
  dd2+=dif*vec3(.9,.18,.10)*I*.16*smoothstep(-.3,.25,dot(N,L))*(1.-nl);
  #endif
  col+=(dd2+min(sp,vec3(6.)))*(uSpA.z>.5?mix(1.,.16,k):1.);
 }
 // --- fenerin yüzeyden seken ışığı ---
 for(int i=0;i<2;i++){vec3 d=uBP[i]-vP;float d2=dot(d,d);vec3 L=d/sqrt(d2+1e-4);col+=dif*uBC[i]*max(dot(N,L)*.8+.2,0.)*max(dot(uBN[i],-L)*.75+.25,0.)/(d2+.9)*mix(.6,1.,ao);}
 for(int i=0;i<2;i++){vec3 d=uPL[i].xyz-vP;float d2=dot(d,d);vec3 L=d/sqrt(d2+1e-4);vec3 I=uPC[i]/(d2+uPL[i].w);col+=(dif*max(dot(N,L)*.9+.1,0.)+ggx(N,V,L,max(ar,.05),f0))*I*mix(.35,1.,ao);}
 #ifdef EMIS
 float on=EMIS>1?uRm.y:uRm.x;emi=vC.rgb*mix(on,EMIS>1?1.:1.,k)*uTint;col=emi*(.35+.65*max(dot(Ng,V),0.))+alb*.02;rough=.4;
 #endif
 #ifdef FILM
 {vec4 t=texture(tA,vUv);col=t.rgb*vC.rgb*(dif*0.+E*.6+uAuxC*uRm.y*1.6*(vP.x>13.5&&vP.x<14.05?1.:.25))+col*.25;alpha=.93;}
 #endif
 #ifdef SNOW
 {vec3 g=floor(vP*260.);float gl=step(.992,hash(g+floor(V*7.)));col+=gl*(E*3.+uSpC*cn*sh/(sd*sd+.4)*.6);}
 #endif
 #ifdef GLASS
 {float fr=pow(1.-max(dot(N,V),0.),3.);vec3 L=(uSpP-vP)/max(sd,1e-3);vec3 sp=ggx(Ng,V,L,.02,vec3(.06))*uSpC*cn*sh/(sd*sd+.3)*2.;vec3 rm=pow(clamp(1.-max(dot(Ng,V),0.),0.,1.),1.6)*vC.rgb*(uSpC*cn*sh/(sd*sd+.6)*.22+uAuxC*uRm.y*.012+uSkyC*.05+uFlC*.02+uLampC*uRm.x*.05+uPastC*k*.06);col=min(sp,vec3(5.))+rm;alpha=.10+.55*fr;alpha=max(alpha,min(.9,dot(sp,vec3(.3))));}
 #endif
 #ifdef WINDOW
 {vec3 d=-V;vec2 u=vUv;float fz=texture(tNz,u*vec2(1.1,1.4)+vC.r*7.).r*.6+texture(tNz,u*4.+vC.r*3.).g*.4;float eg=max(abs(u.x-.5)*2.,abs(u.y-.42)*1.75);float fr=smoothstep(.62,1.15,eg+(fz-.5)*1.1)*(1.-uDawn*.4);
  vec3 nn=(texture(tNz,u*7.).rgb-.5)*fr*.5;vec3 o=outside(normalize(d+nn*.6));vec3 ice=(uSkyC*.55+uFlC*.16+vec3(.004,.006,.010))*(.45+.7*fz)+o*.25;
  col=mix(o,ice,fr*.85);vec3 L=(uSpP-vP)/max(sd,1e-3);col+=ggx(normalize(Ng+nn),V,L,mix(.02,.25,fr),vec3(.05))*uSpC*cn*sh/(sd*sd+.3)*2.+vec3(.6,.7,.8)*fr*uSpC*max(dot(Ng,L),0.)*cn*sh/(sd*sd+.3)*.22;col=mix(col,uPastC*vec3(.05,.045,.04)+o*.6,k);rough=mix(.05,.5,fr);N=Ng;alpha=1.;}
 #endif
 #ifdef MIRROR
 {vec4 m=uMirM*vec4(vP,1.);vec2 mu=m.xy/m.w;float gz=texture(tNz,vUv*vec2(1.3,1.7)).r;float gr=(.05*smoothstep(.35,.75,gz)+.60*smoothstep(.50,1.0,gz*.42+.66*pow(max(abs(vUv.x-.5),abs(vUv.y-.5))*2.,2.)))*(1.-.95*k);vec3 r=uMirOn>.5?textureLod(tMir,mu+(gz-.5)*.012*gr,0.).rgb:E*.2;col=r*vec3(.86,.9,.88)*(1.-.75*gr)+min(col,vec3(.6))*(.03+.75*gr);rough=.6;}
 #endif
 #ifdef DARKV
 col=vec3(0.);rough=1.;
 #endif
 // çözülme kenarı: mor-beyaz korlaşma
 if(edge>.001||uSpA.z>.5){float fl=.7+.3*sin(uTime*31.+vP.x*9.+vP.y*13.);col+=edge*vec3(.50,.34,1.25)*fl*.36*alpha;col+=alb*vec3(.13,.07,.42)*q*(1.-k)*uSpC.b*.05;}
 #ifdef SKIN
 col*=mix(vec3(1.),vec3(.95,.9,1.),k);
 #endif
 #ifdef STAINB
 alpha*=.85*(1.-k);
 #endif
 oC=vec4(max(col,0.),alpha);
 #ifdef BLEND
  #ifdef PUDDLE
  oN=vec4(octE(N)*.5+.5,rough,alpha);
  #else
  oN=vec4(0.);
  #endif
 #else
 oN=vec4(octE(N)*.5+.5,rough+met*0.,1.);
 #endif
}`;
