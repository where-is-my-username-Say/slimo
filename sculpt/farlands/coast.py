import cv2,numpy as np
from masks import *
sea=(cv2.imread('w.png',0)>0).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(sea,connectivity=4); sea=(l==l[400,120]).astype(np.uint8) # only the open sea
# the paper things on top of the map: sea or ice behind them is inferred
im=sea.copy()
def rect(u0,v0,u1,v1,val): im[v0:v1,u0:u1]=val
rect(59,690,264,815,1)                      # legend: open sea
im[54:97,408:676]=1; cv2.fillPoly(im,[np.int32([(676,97),(668,89),(676,78),(661,68),(655,54),(1130,54),(1130,97)])],0); # title: sea left of the ice edge at u 676, snow right of it
im[54:100,380:420]=1
for p in COASTFIX: cv2.fillPoly(im,[np.int32(p)],0)
im[60:470,640:662]=im[60:470,640:662]
# interior shadows of peaks and cliffs that were taken for water
land=1-im
# faces of ice cliffs belong to the ice above them: close thin cracks in the shelves
n,l,st,_=cv2.connectedComponentsWithStats(land,connectivity=4)
main=l[600,500]; kinds={}
land[:54]=land[815:]=0; land[:,:59]=land[:,1477:]=0
n,l,st,_=cv2.connectedComponentsWithStats(land,connectivity=4); main=l[600,500]
out=np.zeros_like(im)
for i in range(1,n):
    if st[i,4]<260: continue
    x,y,w,h,a=st[i]; edge=x<=60 or y<=55 or x+w>=1476 or y+h>=814
    out[l==i]=1 if (i==main) else 2; print(i,'main' if i==main else 'edge' if edge else 'isle',x,y,w,h,a)
cv2.imwrite('land.png',out*100); 
big1=cv2.resize((out>0).astype(np.float32)[54:814,59:1476],(NX*2,NZ*2),interpolation=cv2.INTER_CUBIC); np.save('land.npy',out)
o=cv2.imread('m.png'); c=cv2.findContours((out>0).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0]; cv2.drawContours(o,c,-1,(0,0,255),1)
f=lambda p:np.int32(np.round(np.array(p)))
for nme,p,a,b in RIVERS: cv2.polylines(o,[f(p)],False,(255,0,0),2)
for nme,p in ROADS: cv2.polylines(o,[f(p)],False,(0,140,255),2)
for nme,p in RAILS: cv2.polylines(o,[f(p)],False,(40,0,120),2)
for p in [LAKE,BASIN]+LAKEISLES+PONDS+MARSH: cv2.polylines(o,[f(p)],True,(255,0,255),1)
cv2.polylines(o,[f(CHASM[0])],False,(200,0,200),2)
for u,v,h,b in PEAKS: cv2.circle(o,(u,v),3,(0,0,255),-1); cv2.line(o,(u,v),(u,v-h),(0,0,255),1)
for k,(u,v) in SEEDS.items(): cv2.putText(o,k,(u,v),0,.35,(0,90,0),1)
cv2.ellipse(o,(CITY[0],CITY[1]),(int(CITY[2]*K),int(CITY[2]*KV)),0,0,360,(0,200,0),1)
cv2.imwrite('ov.jpg',cv2.resize(o,None,fx=1.3,fy=1.3)); print((out>0)[54:814,59:1476].mean(),(out==1)[54:814,59:1476].mean())
