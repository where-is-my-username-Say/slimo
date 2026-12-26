import numpy as np,gzip,json,cv2,hashlib
from masks import *
from ftrace import *
W,H=1351,1201; h=np.fromfile('h.f32',np.float32).reshape(H,W); L=np.fromfile('layers.f32',np.float32).reshape(12,H,W)
co,ri,la,po,ma,ba,ch,ro,ra,gw,sh,fo=L
gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/40; gz=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/40; steep=np.hypot(gx,gz)
xx,zz=np.meshgrid(np.arange(W)*5.,np.arange(H)*5.); cx,cz=X(CITY[0]),Z(CITY[1])
c=np.ones((H,W),np.uint8); c[steep>.95]=3; c[(ma>0)]=2; c[(sh>.5)&(steep<.95)]=7; c[np.hypot(xx-cx,zz-cz)<CITY[2]]=11; c[(ro>-7)]=9; c[(ra>-6)]=10; c[(ch>-6)&(h<6)]=8; c[(la>0)]=5; c[(po>0)]=6; c[(ri>0)&(h<0)]=4; c[(co<0)]=0; c[(h<=0)&~np.isin(c,(4,5,6,8))]=0
q=np.round(h[::2,::2]*8).astype(np.int32); k=c[::2,::2]; assert q.shape==(601,676) and abs(q).max()<32000
d=np.diff(q,axis=1,prepend=0).astype(np.int16); raw=d.astype('<i2').tobytes()+k.tobytes(); z=gzip.compress(raw,9,mtime=0); open('farlands.bin','wb').write(z); print('bytes',len(z))
def at(a,x,zv): i=np.clip(np.round(x/5).astype(int),0,W-1); j=np.clip(np.round(zv/5).astype(int),0,H-1); return a[j,i]
ways=[]; bridges=[]
for kind,LST,w in (('road',ROADS,9),('rail',RAILS,8),('path',TRAILS,5)):
    for nme,p in LST:
        s=spline(p,8); wet=np.isin(at(c,s[:,0],s[:,1]),(0,4,5,6,8)); i=0; pts=[[int(round(a)),int(round(b))] for a,b in s[::2]]+[[int(round(s[-1][0])),int(round(s[-1][1]))]]
        while i<len(s):
            if wet[i]:
                j=i
                while j<len(s) and wet[j:j+4].any(): j+=1
                a=max(0,i-2); b=min(len(s)-1,j+2); ya,yb=float(at(h,*s[a])),float(at(h,*s[b])); bridges.append(dict(way=nme,kind=kind,a=[int(s[a][0]),int(s[a][1])],b=[int(s[b][0]),int(s[b][1])],ya=round(ya,2),yb=round(yb,2),over='abyss' if (at(c,s[i:j,0],s[i:j,1])==8).any() else 'water')); i=j
            i+=1
        ways.append(dict(id=nme,kind=kind,drawn=kind!='path',w=w,p=pts))
for b in bridges: print(b['way'],b['over'],round(np.hypot(b['a'][0]-b['b'][0],b['a'][1]-b['b'][1])),b['ya'],b['yb'])
seeds={k:[round(X(u)),round(Z(v)),u,v] for k,(u,v) in SEEDS.items()}
for k,(x,zv,u,v) in seeds.items(): print(k,int(at(c,np.array(x),np.array(zv))),round(float(at(h,np.array(x),np.array(zv))),1),end=' | ')
rv=[dict(id=a,w=[w0,w1],p=[[round(X(u)),round(Z(v))] for u,v in p]) for a,p,w0,w1 in RIVERS]
json.dump(dict(seeds=seeds,ways=ways,bridges=bridges,rivers=rv,city=[round(cx),round(cz),CITY[2]],rev=hashlib.sha256(raw).hexdigest()[:12]),open('data.json','w'),separators=(',',':'))
dry=~np.isin(c,(0,4,5,6,8)); print('\ndry %.4f'%dry.mean(),'dry+inland %.4f'%((c!=0).mean()))
