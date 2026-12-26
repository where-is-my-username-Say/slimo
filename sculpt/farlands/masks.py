import cv2,numpy as np
from ftrace import *
S=4 # work at 4 px per map px in u; then warp to the world grid
K=1417/6750; KV=760/6000; D=10; NX,NZ=676,601
def X(u):return (u-59)/K
def Z(v):return (v-54)/KV
def g(p):return np.array([[X(u)/D*8,Z(v)/D*8] for u,v in p]) # 1/8 cell
fill=lambda m,p,val=1:cv2.fillPoly(m,[np.round(g(p)*4).astype(np.int32)],val,shift=2)
B=(NZ*8,NX*8)
def big():return np.zeros(B,np.uint8)
def down(m):return cv2.resize(m.astype(np.float32),(NX,NZ),interpolation=cv2.INTER_AREA)
def spline(p,step=6):
    p=np.array([[X(u),Z(v)] for u,v in p]); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1:i+3]; n=max(2,int(np.hypot(*(c-b))/step)); t=np.linspace(0,1,n,endpoint=False)[:,None]
        o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[p[-1:]])
def stroke(m,p,w0,w1):
    s=spline(p); n=len(s)
    for i,(x,z) in enumerate(s): cv2.circle(m,(int(x/D*8*16),int(z/D*8*16)),int((w0+(w1-w0)*i/n)/2/D*8*16),1,-1,shift=4)
