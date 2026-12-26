import cv2,numpy as np
m=cv2.imread('m.png'); b,g,r=[m[...,i].astype(int) for i in range(3)]
lum=(r+g+b)/3
w=((b-r>28)&(lum<150)&(g-r>12))|((b-r>34)&(lum<172)&(g-r>22))
w=w.astype(np.uint8); w[:54]=0; w[815:]=0; w[:,:59]=0; w[:,1477:]=0
w=cv2.morphologyEx(w,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
n,l,st,_=cv2.connectedComponentsWithStats(w,connectivity=4)
keep=np.zeros_like(w)
for i in range(1,n):
    if st[i,4]>900: keep[l==i]=1; print(i,st[i])
o=m.copy(); o[keep>0]=(o[keep>0]*.4+np.array([200,60,255])*.6)
cv2.imwrite('seg.png',cv2.resize(o[50:820,55:1480],None,fx=1.35,fy=1.35)); cv2.imwrite('w.png',keep*255)
