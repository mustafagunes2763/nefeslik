# Pişirilen ışığı 8 bit görüntülere çevirir
import numpy as np, cv2, json, sys
S=2048
lm=np.fromfile('out/lm.f32',np.float32).reshape(S,S,8); vb=np.fromfile('out/vb.f32',np.float32).reshape(-1,8)
names=['sky','flash','lamp','ao','past','aux','du','dv']; scale=[]
used=int(np.nonzero(lm.sum(2).sum(1))[0].max())+2; H=min(S,(used+7)//8*8)
out={}
for k,n in enumerate(names):
    a=lm[...,k]; b=vb[:,k]
    if k==3: s=1.0
    elif k>=6: s=None
    else:
        v=np.concatenate([a[a>0],b[b>0]]); s=float(np.percentile(v,99.85)) if v.size else 1.0
    if s is None: enc=lambda x: np.clip(x*0.5+0.5,0,1)
    else: enc=(lambda s: (lambda x: np.sqrt(np.clip(x/s,0,1))))(s)
    scale.append(s or 1.0)
    img=(enc(a)*255+0.5).astype(np.uint8)[:H]
    cv2.imwrite(f'../data/lm_{n}.webp',img,[cv2.IMWRITE_WEBP_QUALITY,int(sys.argv[1]) if len(sys.argv)>1 else 86])
    out[n]=(enc(b)*255+0.5).astype(np.uint8)
n=vb.shape[0]; W=1400; h=(n*2+W-1)//W
im=np.zeros((h*W,3),np.uint8); im[0:n*2:2]=np.stack([out['sky'],out['flash'],out['lamp']],1); im[1:n*2:2]=np.stack([out['ao'],out['past'],out['aux']],1)
cv2.imwrite('../data/vb.png',im.reshape(h,W,3)[:,:,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
acc={}
for r,a,b in json.load(open('out/rooms.json')):
    s=vb[a:b][:,[0,1,2,4,5]]; q=acc.setdefault(r,[np.zeros(5),0]); q[0]+=s.sum(0); q[1]+=b-a
rooms={r:[round(float(x),4) for x in q[0]/max(1,q[1])] for r,q in acc.items()}
json.dump({'rooms':rooms,'scale':[round(x,5) for x in scale],'size':S,'h':H,'nv':n,'vw':W,'vh':h},open('../data/light.json','w')); print(scale,H)
