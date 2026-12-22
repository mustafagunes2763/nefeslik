// Işık haritası pişirici: saçılan ışık için yol izleme (path tracing)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
#include <stdatomic.h>
typedef struct{float x,y,z;}V; 
#define F static inline
F V v3(float a,float b,float c){V r={a,b,c};return r;} F V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} F V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);} F V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);} F float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} F V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} F V nrm(V a){float l=sqrtf(dot(a,a));return l>1e-12?mul(a,1/l):a;}
typedef struct{V a,e1,e2,n;float an,ap;int ph;}T;
typedef struct{float lo[3],hi[3];int l,n;}N; // n>0 yaprak
static T*tr;static N*nd;static int nn=0,nt,nc,nv,nl,nw,S;static int*ix;static float*cen;
static float*Tr,*Ph,*Ch,*Ve,*Vp,*Li,*Wi;
typedef struct{unsigned s;}R; F float rf(R*r){r->s^=r->s<<13;r->s^=r->s>>17;r->s^=r->s<<5;return (r->s>>8)*(1.f/16777216.f);}
static void bounds(int s,int e,N*q){for(int k=0;k<3;k++){q->lo[k]=1e9;q->hi[k]=-1e9;}for(int i=s;i<e;i++){float*p=Tr+ix[i]*9;for(int j=0;j<9;j++){int k=j%3;if(p[j]<q->lo[k])q->lo[k]=p[j];if(p[j]>q->hi[k])q->hi[k]=p[j];}}}
F float area(float*lo,float*hi){float a=hi[0]-lo[0],b=hi[1]-lo[1],c=hi[2]-lo[2];return a<0?0:a*b+b*c+c*a;}
static void build(int me,int s,int e){
  N*q=&nd[me];bounds(s,e,q);int n=e-s;q->n=0;
  if(n<=4){q->l=s;q->n=n;return;}
  float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int i=s;i<e;i++)for(int k=0;k<3;k++){float c=cen[ix[i]*3+k];if(c<cl[k])cl[k]=c;if(c>ch[k])ch[k]=c;}
  float best=1e30;int ba=-1,bb=0;enum{B=16};
  for(int a=0;a<3;a++){float w=ch[a]-cl[a];if(w<1e-6)continue;int cnt[B]={0};float lo[B][3],hi[B][3];for(int b=0;b<B;b++)for(int k=0;k<3;k++){lo[b][k]=1e9;hi[b][k]=-1e9;}
    for(int i=s;i<e;i++){int b=(cen[ix[i]*3+a]-cl[a])/w*B;if(b>=B)b=B-1;cnt[b]++;float*p=Tr+ix[i]*9;for(int j=0;j<9;j++){int k=j%3;if(p[j]<lo[b][k])lo[b][k]=p[j];if(p[j]>hi[b][k])hi[b][k]=p[j];}}
    float ra[B];int rc[B];float l2[3]={1e9,1e9,1e9},h2[3]={-1e9,-1e9,-1e9};int c=0;for(int b=B-1;b>0;b--){c+=cnt[b];for(int k=0;k<3;k++){l2[k]=fminf(l2[k],lo[b][k]);h2[k]=fmaxf(h2[k],hi[b][k]);}ra[b]=area(l2,h2);rc[b]=c;}
    for(int k=0;k<3;k++){l2[k]=1e9;h2[k]=-1e9;}c=0;for(int b=0;b<B-1;b++){c+=cnt[b];for(int k=0;k<3;k++){l2[k]=fminf(l2[k],lo[b][k]);h2[k]=fmaxf(h2[k],hi[b][k]);}float co=area(l2,h2)*c+ra[b+1]*rc[b+1];if(c&&rc[b+1]&&co<best){best=co;ba=a;bb=b;}}}
  int m;if(ba<0)m=(s+e)/2;else{float w=ch[ba]-cl[ba];int i=s,j=e-1;while(i<=j){int b=(cen[ix[i]*3+ba]-cl[ba])/w*B;if(b>=B)b=B-1;if(b<=bb)i++;else{int t=ix[i];ix[i]=ix[j];ix[j]=t;j--;}}m=i;if(m==s||m==e)m=(s+e)/2;}
  int l=nn;nn+=2;q->l=l;build(l,s,m);build(l+1,m,e);
}
F int box(const N*q,V o,V id,float tm,float*tn){float a=(q->lo[0]-o.x)*id.x,b=(q->hi[0]-o.x)*id.x,c=(q->lo[1]-o.y)*id.y,d=(q->hi[1]-o.y)*id.y,e=(q->lo[2]-o.z)*id.z,f=(q->hi[2]-o.z)*id.z;float t0=fmaxf(fmaxf(fminf(a,b),fminf(c,d)),fminf(e,f)),t1=fminf(fminf(fmaxf(a,b),fmaxf(c,d)),fmaxf(e,f));*tn=t0;return t1>=fmaxf(t0,0)&&t0<tm;}
// skip: atlanacak faz (1 veya 2)
static int hit(V o,V d,float tm,int skip,int any,float*ot,R*r){
  V id=v3(1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z));int st[64],sp=0,bi=-1;float tn;st[sp++]=0;
  while(sp){const N*q=&nd[st[--sp]];if(!box(q,o,id,tm,&tn))continue;
    if(q->n){for(int i=q->l;i<q->l+q->n;i++){const T*t=&tr[i];if((t->ph&3)==skip)continue;V p=cross(d,t->e2);float de=dot(t->e1,p);if(fabsf(de)<1e-12f)continue;float in=1/de;V s=sub(o,t->a);float u=dot(s,p)*in;if(u<0||u>1)continue;V qv=cross(s,t->e1);float v=dot(d,qv)*in;if(v<0||u+v>1)continue;float tt=dot(t->e2,qv)*in;if(tt>1e-4f&&tt<tm){if((t->ph&4)&&rf(r)<.45f)continue;tm=tt;bi=i;if(any)return i;}}}
    else{float a,b;int ha=box(&nd[q->l],o,id,tm,&a),hb=box(&nd[q->l+1],o,id,tm,&b);if(ha&&hb){if(a<b){st[sp++]=q->l+1;st[sp++]=q->l;}else{st[sp++]=q->l;st[sp++]=q->l+1;}}else if(ha)st[sp++]=q->l;else if(hb)st[sp++]=q->l+1;}}
  *ot=tm;return bi;}
F int vis(V a,V b,int skip,R*r){V d=sub(b,a);float l=sqrtf(dot(d,d)),t;return hit(a,mul(d,1/l),l-2e-3f,skip,1,&t,r)<0;}
// ışık aday ızgarası
#define GX 26
#define GY 11
#define GZ 16
#define MC 8
typedef struct{int n;short id[MC];float cdf[MC],p[MC];}C;
static C*gr[2][4]; // [dünya][grup: lamp,past,aux,window]
static float g0[3]={-2,-8,-10};
F int cell(V p){int x=(p.x-g0[0])/2,y=(p.y-g0[1])/2,z=(p.z-g0[2])/2;x=x<0?0:x>=GX?GX-1:x;y=y<0?0:y>=GY?GY-1:y;z=z<0?0:z>=GZ?GZ-1:z;return (y*GZ+z)*GX+x;}
static V lp(int i,R*r){float*l=Li+i*7;V d;do d=v3(rf(r)*2-1,rf(r)*2-1,rf(r)*2-1);while(dot(d,d)>1);return add(v3(l[0],l[1],l[2]),mul(d,l[5]));}
static V wp(int i,R*r){float*w=Wi+i*9;float a=rf(r),b=rf(r);return v3(w[0]+w[3]*a+w[6]*b,w[1]+w[4]*a+w[7]*b,w[2]+w[5]*a+w[8]*b);}
static void grids(void){R r={77777};for(int w=0;w<2;w++)for(int g=0;g<4;g++){gr[w][g]=calloc(GX*GY*GZ,sizeof(C));int cnt=g==3?nw:nl;
  for(int c=0;c<GX*GY*GZ;c++){int x=c%GX,z=(c/GX)%GZ,y=c/GX/GZ;V ce=v3(g0[0]+x*2+1,g0[1]+y*2+1,g0[2]+z*2+1);float ws[MC];int id[MC],n=0;
    for(int i=0;i<cnt;i++){if(g<3&&(int)Li[i*7+3]!=g)continue;V L=g==3?v3(Wi[i*9]+Wi[i*9+3]*.5f+Wi[i*9+6]*.5f,Wi[i*9+1]+Wi[i*9+7]*.5f,Wi[i*9+2]+Wi[i*9+8]*.5f):v3(Li[i*7],Li[i*7+1],Li[i*7+2]);V d=sub(L,ce);float d2=dot(d,d);float mx=g==3&&Wi[i*9+3]*Wi[i*9+3]>100?700:320;if(d2>mx)continue;int k=0;for(int q=0;q<40;q++){V p=v3(ce.x+(rf(&r)*2-1),ce.y+(rf(&r)*2-1),ce.z+(rf(&r)*2-1));if(vis(p,g==3?wp(i,&r):lp(i,&r),w?1:2,&r))k++;}if(!k)continue;float we=(g==3?3:Li[i*7+4])*(k/40.f+.05f)/(d2+2);
      if(n<MC){ws[n]=we;id[n++]=i;}else{int m=0;for(int q=1;q<MC;q++)if(ws[q]<ws[m])m=q;if(we>ws[m]){ws[m]=we;id[m]=i;}}}
    C*o=&gr[w][g][c];o->n=n;float s=0;for(int i=0;i<n;i++)s+=ws[i];float a=0;for(int i=0;i<n;i++){float p=.8f*ws[i]/s+.2f/n;a+=p;o->cdf[i]=a;o->p[i]=p;o->id[i]=id[i];}}}}
F int pick(C*c,R*r,float*p){if(!c->n)return -1;float u=rf(r);int i=0;while(i<c->n-1&&u>c->cdf[i])i++;*p=c->p[i];return c->id[i];}
static V sunN,sunS;
F float direct(int g,int w,int skip,V x,V n,R*r,V*dir){ // R=E/pi, lamba: P/(d^2) ölçekli
  float p;int i=pick(&gr[w][g][cell(x)],r,&p);if(i<0)return 0;
  if(g==3){float*W=Wi+i*9;V q=wp(i,r),d=sub(q,x);float d2=dot(d,d);d=mul(d,1/sqrtf(d2));float c=dot(n,d);if(c<=0)return 0;V wn=cross(v3(W[3],W[4],W[5]),v3(W[6],W[7],W[8]));float A=sqrtf(dot(wn,wn));wn=mul(wn,1/A);float cw=fabsf(dot(wn,d));if(!vis(x,q,skip,r))return 0;*dir=d;return c*cw*A/(3.14159f*(d2+.01f))*(d.y>0?.75f+.5f*d.y:.75f+.3f*d.y)/p;}
  float*L=Li+i*7;V q=lp(i,r),d=sub(q,x);float d2=dot(d,d);d=mul(d,1/sqrtf(d2));float c=dot(n,d);if(c<=0)return 0;float sh=1;if(L[6]>0){float k=d.y;sh=k>.28f?1:k>.1f?(k-.1f)/.18f:0;if(sh<=0)return 0;}if(!vis(x,q,skip,r))return 0;*dir=d;return L[4]*c*sh/(39.5f*(d2+.02f))/p;}
F float sunny(int skip,V x,V n,R*r,V*dir){V s=rf(r)<.5f?sunN:sunS;s=nrm(add(s,mul(v3(rf(r)-.5f,rf(r)-.5f,rf(r)-.5f),.035f)));float c=dot(n,s),t;if(c<=0)return 0;if(hit(x,s,1e4,skip,1,&t,r)>=0)return 0;*dir=s;return 2*c;}
F V cosd(V n,R*r){float a=6.28318f*rf(r),u=rf(r),q=sqrtf(u);V t=fabsf(n.y)<.9f?nrm(cross(n,v3(0,1,0))):v3(1,0,0),b=cross(n,t);return nrm(add(add(mul(t,cosf(a)*q),mul(b,sinf(a)*q)),mul(n,sqrtf(1-u))));}
static float LS[8]; // yön ağırlıkları
static void sample(V p,V n,int ph,int spp,R*r,float*o,V U,V W,float ju,float jv){
  double a[8]={0};V D=v3(0,0,0);double dl=0;
  for(int w=0;w<2;w++){int skip=w?1:2;if(ph==2)skip=1;if(ph==1)skip=2;int ww=skip==1?1:0;int m=w?(spp*3+3)/4:spp;if(m<1)m=1;
    for(int s=0;s<m;s++){V x=add(p,add(mul(U,(rf(r)-.5f)*ju),mul(W,(rf(r)-.5f)*jv)));V nn2=n,fd=n;float T_=1;x=add(x,mul(n,3e-3f));
      for(int b=0;b<4;b++){V d;float k;
        if(!w){k=direct(3,ww,skip,x,nn2,r,&d);if(k>0){a[0]+=T_*k/m;V q=b?fd:d;D=add(D,mul(q,T_*k));dl+=T_*k;}
          k=sunny(skip,x,nn2,r,&d);if(k>0){a[1]+=T_*k/m;V q=b?fd:d;D=add(D,mul(q,T_*k*.05f));dl+=T_*k*.05f;}
          k=direct(0,ww,skip,x,nn2,r,&d);if(k>0){a[2]+=T_*k/m;V q=b?fd:d;D=add(D,mul(q,T_*k));dl+=T_*k;}
          k=direct(2,ww,skip,x,nn2,r,&d);if(k>0){a[5]+=T_*k/m;V q=b?fd:d;D=add(D,mul(q,T_*k));dl+=T_*k;}}
        else{k=direct(1,ww,skip,x,nn2,r,&d);if(k>0)a[4]+=T_*k/m;}
        V di=cosd(nn2,r);if(!b)fd=di;float t;int h=hit(x,di,1e4,skip,0,&t,r);if(!b&&!w)a[3]+=(h<0?1:fminf(1,t/1.1f))/m;if(h<0)break;T*q=&tr[h];T_*=w?q->ap:q->an;if(b==2&&T_<.02f)break;x=add(x,mul(di,t));nn2=dot(q->n,di)>0?mul(q->n,-1):q->n;x=add(x,mul(nn2,2e-3f));}}}
  for(int i=0;i<6;i++)o[i]=a[i];if(dl>0){D=mul(D,1/dl);}o[6]=dot(D,U);o[7]=dot(D,W);}
static float*lm,*vb;static int SPP,VSPP;static atomic_int job;static int*order;
static void*work(void*q){int me=(long)q;R r={(unsigned)(me*7919+12345)};(void)me;
  for(;;){int j=atomic_fetch_add(&job,1);if(j>=nc+(nv+255)/256)break;if(j%200==0){fprintf(stderr,"%d/%d\n",j,nc+(nv+255)/256);}
    if(j<nc){float*c=Ch+j*17;V o=v3(c[0],c[1],c[2]),U=v3(c[3],c[4],c[5]),W=v3(c[6],c[7],c[8]),n=v3(c[9],c[10],c[11]);int w=c[12],h=c[13],X=c[14],Y=c[15];float lu=sqrtf(dot(U,U)),lv=sqrtf(dot(W,W));V u=mul(U,1/lu),v=mul(W,1/lv);
      float*t=malloc(w*h*8*4);
      for(int y=0;y<h;y++)for(int x=0;x<w;x++){float a=(float)x/(w-1),b=(float)y/(h-1);float ea=.02f/lu,eb=.02f/lv;a=fminf(fmaxf(a,ea),1-ea);b=fminf(fmaxf(b,eb),1-eb);V p=add(add(o,mul(U,a)),mul(W,b));float ju=fminf(lu/(w-1),2*fminf(a,1-a)*lu),jv=fminf(lv/(h-1),2*fminf(b,1-b)*lv);sample(p,n,(int)c[16],SPP,&r,t+(y*w+x)*8,u,v,ju,jv);}
      // kenar koruyan yumuşatma
      static __thread float*t2=0;t2=realloc(t2,w*h*8*4);
      for(int it=0;it<3;it++){int st=1<<it;for(int y=0;y<h;y++)for(int x=0;x<w;x++)for(int k=0;k<8;k++){float c0=t[(y*w+x)*8+k],s=0,ws=0;float sg=(k>=6?.5f:(.10f/(1+it*.6f)+.0f))*(k>=6?1:(fabsf(c0)+.012f))*(k==3?.6f:(SPP<40?3.2f:1.5f));for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){int xx=x+dx*st,yy=y+dy*st;if(xx<0||yy<0||xx>=w||yy>=h)continue;float q=t[(yy*w+xx)*8+k],d=(q-c0)/sg,wt=expf(-.5f*(dx*dx+dy*dy)*.5f-.5f*d*d);s+=q*wt;ws+=wt;}t2[(y*w+x)*8+k]=s/ws;}memcpy(t,t2,w*h*32);}
      for(int y=-1;y<=h;y++)for(int x=-1;x<=w;x++){int xx=X+x,yy=Y+y;if(xx<0||yy<0||xx>=S||yy>=S)continue;if((x<0||y<0||x>=w||y>=h)&&0)continue;int sx=x<0?0:x>=w?w-1:x,sy=y<0?0:y>=h?h-1:y;if(x<0||y<0)continue;memcpy(lm+((size_t)yy*S+xx)*8,t+(sy*w+sx)*8,32);}
      free(t);
    }else{int s=(j-nc)*256,e=s+256;if(e>nv)e=nv;for(int i=s;i<e;i++){float*q=Ve+i*6;V n=nrm(v3(q[3],q[4],q[5])),p=add(v3(q[0],q[1],q[2]),mul(n,.004f));V u=fabsf(n.y)<.9f?nrm(cross(v3(0,1,0),n)):v3(1,0,0),w=cross(n,u);sample(p,n,(int)Vp[i],VSPP,&r,vb+i*8,u,w,.01f,.01f);}}}
  return 0;}
int main(int c,char**v){SPP=atoi(v[1]);VSPP=atoi(v[2]);FILE*f=fopen("out/scene.bin","rb");int h[6];fread(h,4,6,f);nt=h[0];nc=h[1];nv=h[2];nl=h[3];nw=h[4];S=h[5];
#define RD(p,n) p=malloc((size_t)(n)*4);if(fread(p,4,n,f)!=(size_t)(n))return 1;
  RD(Tr,nt*9)RD(Ph,nt*3)RD(Ch,nc*17)RD(Ve,nv*6)RD(Vp,nv)RD(Li,nl*7)RD(Wi,nw*9)
  cen=malloc(nt*12);ix=malloc(nt*4);for(int i=0;i<nt;i++){ix[i]=i;for(int k=0;k<3;k++)cen[i*3+k]=(Tr[i*9+k]+Tr[i*9+3+k]+Tr[i*9+6+k])/3;}
  nd=malloc(sizeof(N)*nt*2);nn=1;build(0,0,nt);tr=malloc(sizeof(T)*nt);for(int i=0;i<nt;i++){float*p=Tr+ix[i]*9;T*t=&tr[i];t->a=v3(p[0],p[1],p[2]);t->e1=sub(v3(p[3],p[4],p[5]),t->a);t->e2=sub(v3(p[6],p[7],p[8]),t->a);t->n=nrm(cross(t->e1,t->e2));t->ph=Ph[ix[i]*3];t->an=Ph[ix[i]*3+1];t->ap=Ph[ix[i]*3+2];}
  fprintf(stderr,"bvh %d\n",nn);sunN=nrm(v3(.42f,.62f,-1));sunS=nrm(v3(-.38f,.7f,1));grids();fprintf(stderr,"grids\n");
  lm=calloc((size_t)S*S*8,4);vb=calloc((size_t)nv*8,4);pthread_t t[8];int nth=c>3?atoi(v[3]):2;for(long i=0;i<nth;i++)pthread_create(t+i,0,work,(void*)i);for(int i=0;i<nth;i++)pthread_join(t[i],0);
  f=fopen("out/lm.f32","wb");fwrite(lm,32,(size_t)S*S,f);fclose(f);f=fopen("out/vb.f32","wb");fwrite(vb,32,nv,f);fclose(f);return 0;}
