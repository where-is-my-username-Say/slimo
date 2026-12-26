# Reads how thick the woods stand on the owner's map (green trees against snow) for every 50 x 50 units. The result is THICK in slimo-farzone.js.
import numpy as np, cv2
im=cv2.cvtColor(cv2.imread('/mnt/user-data/uploads/2fa3aee4-image.jpg'),cv2.COLOR_BGR2RGB).astype(np.int16)
H,W=im.shape[:2];r,g,b=im[...,0],im[...,1],im[...,2];y=(r*3+g*6+b)//10
m=((g>r+7)&(b>r+5)&(abs(g-b)<20)&(y>45)&(y<150)&(b-r<50)).astype(np.float32)
k=W/1535.;u=lambda x:(59+x*1417/6750)*k; v=lambda z:(54+z*760/6000)*k
bl=cv2.GaussianBlur(m,(0,0),13)
D=np.zeros((120,135),np.float32)
for j in range(120):
  for i in range(135): D[j,i]=bl[int(min(H-1,v(j*50+25)))][int(min(W-1,u(i*50+25)))]
q=np.fromfile('/tmp/w1/kinds.raw',np.uint8).reshape(120,135,2);kind=q[...,0];wood=q[...,1].astype(np.float32)-128
land=np.isin(kind,[1,2,3,9,10]);print(np.percentile(D[land],[10,25,50,75,90,99]), np.percentile(D[land&(wood>20)],[10,50,90]))
np.save('/tmp/w1/D.npy',D);o=np.zeros((120,135,3),np.uint8);o[land]=(225,230,235);o[~land]=(40,70,95)
p=np.clip((D-.04)/.22,0,1);p[~land]=0
for c,t in enumerate((40,90,70)): o[...,c]=(o[...,c]*(1-p)+t*p).astype(np.uint8)
cv2.imwrite('/tmp/w1/D.png',cv2.resize(o[...,::-1],(1080,960),interpolation=0))
