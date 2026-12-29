import numpy as np
h=np.fromfile('h.f32',np.float32).reshape(560,614)
q=np.clip(np.round((h+24)*4),0,8191).astype(np.int32); q[h<-20]=0
p=np.zeros_like(q); p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]; p[0,1:]=q[0,:-1]; p[1:,0]=q[:-1,0]
d=(q-p).ravel().tolist()
A="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#%&()*+,-./:;<=>?@[]^_{|}~ "
o=[];i=0;n=len(d)
while i<n:
    if d[i]==0:
        j=i
        while j<n and d[j]==0 and j-i<4096: j+=1
        r=j-i
        if r>3: o.append(A[81]+A[r//80]+A[r%80]); i=j; continue
    v=d[i]
    if -40<=v<=40: o.append(A[v+40])
    else: u=v+8192; o.append(A[82]+A[u//6400]+A[u//80%80]+A[u%80])
    i+=1
s=''.join(o); print(len(s)); F='/home/claude/slimo/slimo-fjord.js'; t=open(F).read(); a=t.index("const TEXT = '")+14; b=t.index("';\n",a); open(F,'w').write(t[:a]+s+t[b:])
