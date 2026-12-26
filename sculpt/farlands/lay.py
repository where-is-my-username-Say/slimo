# The layers of the map on a grid of 5 units: distances to coast, rivers, roads; masks. For land.c
import cv2,numpy as np
import masks; from masks import *
import masks as M
D=5; NX,NZ=1351,1201; F=2 # F: finer by 2 while drawing
sh=(NZ*F,NX*F)
def g(p): return np.array([[X(u)/D*F,Z(v)/D*F] for u,v in p])
def poly(m,p,val=1): cv2.fillPoly(m,[np.round(g(p)*16).astype(np.int32)],val,shift=4)
def strokes(L):
    m=np.zeros(sh,np.uint8)
    for a in L:
        s=spline(a[1]); w0,w1=(a[2],a[3]) if len(a)>3 else (0,0); n=len(s)
        for i,(x,z) in enumerate(s): cv2.circle(m,(int(x/D*F*16),int(z/D*F*16)),max(8,int((w0+(w1-w0)*i/n)/2/D*F*16)),1,-1,shift=4)
    return m
def sdf(m): # metres, plus inside
    a=cv2.distanceTransform(m,cv2.DIST_L2,5); b=cv2.distanceTransform(1-m,cv2.DIST_L2,5); return cv2.resize((a-b)*D/F,(NX,NZ),interpolation=cv2.INTER_AREA).astype(np.float32)
out=np.load('land.npy'); 
# the drawn tips of the peaks stand in the sea of the picture: the shore runs behind their feet
cut=np.zeros_like(out); cv2.fillPoly(cut,[np.int32([(375,54),(375,190),(388,186),(402,176),(424,170),(440,160),(462,163),(486,154),(508,158),(530,163),(552,157),(578,160),(598,166),(612,163),(612,54)])],1); fillin=np.zeros_like(out); cv2.fillPoly(fillin,[np.int32([(380,190),(388,186),(402,176),(424,170),(440,160),(462,163),(486,154),(508,158),(530,163),(552,157),(578,160),(598,166),(612,163),(640,200),(380,210)])],1); land=(((out>0)&(cut==0))|(fillin>0)).astype(np.uint8)
land[:,:63]=land[:,63:64]; land[:,1473:]=land[:,1472:1473]; land[:58]=land[58:59]; land[809:]=land[808:809]
l=cv2.GaussianBlur(land.astype(np.float32),(0,0),.9); mx,mz=np.meshgrid(np.arange(sh[1])*D/F,np.arange(sh[0])*D/F); l=cv2.remap(l,(59+mx*K).astype(np.float32),(54+mz*KV).astype(np.float32),cv2.INTER_CUBIC)
# a living coast: the pixels of the picture are 5 to 8 units wide
rng=np.random.default_rng(4); n=sum(cv2.resize(rng.random((sh[0]//k+2,sh[1]//k+2)).astype(np.float32),(sh[1],sh[0]),interpolation=cv2.INTER_CUBIC)*w for k,w in ((40,.5),(18,.3),(8,.2)))-.5
landm=((l+n*.42)>.5).astype(np.uint8)
lake=np.zeros(sh,np.uint8); poly(lake,LAKE); [poly(lake,p,0) for p in LAKEISLES]; pond=np.zeros(sh,np.uint8); [poly(pond,p) for p in PONDS]
riv=strokes(RIVERS)&landm; marsh=np.zeros(sh,np.uint8); [poly(marsh,p) for p in MARSH]; basin=np.zeros(sh,np.uint8); poly(basin,BASIN); forest=np.zeros(sh,np.uint8); [poly(forest,p) for p in FOREST]
ch=np.zeros(sh,np.uint8); s=spline(CHASM[0]); w=np.interp(np.linspace(0,1,len(s)),np.linspace(0,1,len(CHASM[1])),CHASM[1]); [cv2.circle(ch,(int(x/D*F*16),int(z/D*F*16)),int(q/2/D*F*16),1,-1,shift=4) for (x,z),q in zip(s,w)]
gw=strokes([('g',GLACIERWALL)])
road=strokes([(a,b,1,1) for a,b in ROADS]); road|=strokes([(a,b,1,1) for a,b in TRAILS]); rail=strokes([(a,b,1,1) for a,b in RAILS])
# which piece of land is ice shelf: no tie to the mainland or not drawn as ground
sx=((out==2)|False); shelf=np.zeros_like(out); 
for p in [[(59,54),(300,54),(230,110),(218,150),(150,165),(59,200)],[(59,210),(100,215),(100,250),(59,262)],[(290,54),(375,54),(330,95),(280,95)],[(1340,54),(1477,54),(1477,362),(1300,340),(1345,300),(1330,240),(1390,205)],[(1280,640),(1477,590),(1477,815),(1080,815),(1130,785)],[(672,54),(860,54),(860,125),(700,140)]]: cv2.fillPoly(shelf,[np.int32(p)],1)
shelf=cv2.remap(shelf.astype(np.float32),(59+mx*K).astype(np.float32),(54+mz*KV).astype(np.float32),cv2.INTER_LINEAR)
A=[sdf(landm),sdf(riv),sdf(lake),sdf(pond),sdf(marsh),sdf(basin),sdf(ch),sdf(road),sdf(rail),sdf(gw),cv2.resize(cv2.GaussianBlur(shelf,(0,0),6),(NX,NZ)).astype(np.float32),sdf(forest)]
np.concatenate([a.ravel() for a in A]).tofile('layers.f32')
pk=[(X(u),Z(v),h*4.6,b) for u,v,h,b in PEAKS]; rd=[]; by={(u,v):h*4.6 for u,v,h,b in PEAKS}
for a,b,c,d in RIDGES: rd.append((X(a),Z(b),by.get((a,b),150),X(c),Z(d),by.get((c,d),150)))
pads=[(X(u),Z(v),k) for k,(u,v) in SEEDS.items()]; PR=dict(M01=0,A02=20,A03=20,A05=20,A06=20,C04=0,C05=0,L02=0,U05=0,M02=0,M03=0,M04=0,M05=0,M06=0,B03=0,L06=0,A07=170,B05=0)
with open('pts.txt','w') as f:
    print(len(pk),file=f); [print(*q,file=f) for q in pk]; print(len(rd),file=f); [print(*q,file=f) for q in rd]; q=[(x,z,PR.get(k,85),dict(C01=54,C03=165,M07=70,C02=78,L03=16,L01=12).get(k,-1)) for x,z,k in pads if PR.get(k,85)]; print(len(q),file=f); [print(*a,file=f) for a in q]
    ways=[(9,.13,spline(p,5)) for _,p in ROADS]+[(8,.06,spline(p,5)) for _,p in RAILS]+[(5,.26,spline(p,5)) for _,p in TRAILS]; print(len(ways),file=f)
    for w,gr,s in ways: print(len(s),w,gr,file=f); [print(*a,file=f) for a in s]
water=lambda m:cv2.resize(m.astype(np.float32),(NX,NZ),interpolation=cv2.INTER_AREA)
tot=landm.mean(); inland=(landm&(riv|lake|pond)).mean(); np.save('water.npy',(landm&(riv|lake|pond)).astype(np.uint8)); print('ground incl. ice shelves %.3f, inland water %.3f, dry %.3f, shelf %.3f'%(tot,inland,tot-inland,(landm*(shelf>.5)).mean()))
np.save('landm.npy',landm)
