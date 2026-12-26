import numpy as np,cv2,sys
W,H=1351,1201; h=np.fromfile('h.f32',np.float32).reshape(H,W); L=np.fromfile('layers.f32',np.float32).reshape(12,H,W)
gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/40; gz=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/40; n=1/np.sqrt(gx**2+gz**2+1); li=np.clip((gx*.62+gz*.5+.62)*n,0,1.4)
snow=np.array([240,236,228.]); rock=np.array([126,120,116.]); ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
c=snow*np.ones((H,W,1)); r=ss(.66,.44,n)[...,None]; c=c*(1-r)+rock*r
m=(ss(-30,30,L[4])*(h>0)*ss(5,3,h))[...,None]; c=c*(1-.75*m)+np.array([70,120,120])*.75*m
f=(ss(-10,20,L[11])*(n>.85)*(np.random.default_rng(1).random((H,W))>.45))[...,None]; c=c*(1-.6*f)+np.array([78,92,66])*.6*f
c*= (.35+.75*li)[...,None]
ro=(L[7]>-6)&(h>0); c[ro]=[110,165,205]; ra=(L[8]>-6)&(h>0); c[ra]=[50,60,90]
w=h<=0; d=np.clip(-h/40,0,1)[...,None]; sea=np.array([150,135,85])*(1-d)+np.array([95,65,35])*d; c=np.where(w[...,None],sea,c); lk=(L[2]>0); c[lk]=np.array([215,190,140]); ab=(L[6]>-20)&(h<8); c[ab]=np.array([70,48,34])
np.save('col.npy',c.astype(np.float32)); cv2.imwrite('top.jpg',c.clip(0,255)); print('land %.3f'%(h>0).mean())
