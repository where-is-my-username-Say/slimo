import subprocess,glob,os,numpy as np
SR=32000;S='/home/claude/src/';C={}
O=S+'opengameart-sound-effect-11/';LV=S+'free-sfx-library/sounds/';OB=S+'ob/assets/sfx/';E='/home/claude/snd/esc/audio/';G=S+'game-sfx/public/sounds/'
def find(n):
    if n.startswith('ob:'): return OB+n[3:]+'.mp3'
    if n.startswith('e:'):
        g=glob.glob(E+n[2:]+'-*.wav')
        if g: return g[0]
        raise KeyError(n)
    for r,k in ((O,'o:'),(LV,'l:'),(G,'g:')):
        if n.startswith(k):
            q=n[2:]; f=[x for x in glob.glob(r+'**/'+glob.escape(q)+'.*',recursive=True) if x.lower().endswith(('.wav','.mp3','.ogg','.flac'))]
            if not f: raise KeyError(n)
            return sorted(f,key=lambda x:(x.endswith('.mp3'),x))[0]
    raise KeyError(n)
def raw(n,sr=SR):
    k=(n,sr)
    if k not in C: C[k]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',find(n),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
    return C[k].copy()
def info(n):
    try: x=raw(n)
    except KeyError: return n+' ??'
    if not len(x): return n+' empty'
    a=np.abs(x);pk=a.max();on=np.argmax(a>pk*.05)/SR;X=np.abs(np.fft.rfft(x))**2;fr=np.fft.rfftfreq(len(x),1/SR);c=(X*fr).sum()/X.sum();lo=X[fr<150].sum()/X.sum();hi=X[fr>4000].sum()/X.sum()
    m=max(1,len(x)//70);e=[(x[i:i+m]**2).mean()**.5 for i in range(0,len(x)-m,m)];b=''.join(' .:-=+*#%@'[min(9,int(9*v/max(e)+.5))] for v in e[:70])
    # noisiness (flatness)
    P=X[(fr>100)&(fr<10000)]+1e-12;k=max(1,len(P)//400);P=P[:len(P)//k*k].reshape(-1,k).mean(1);fl=np.exp(np.log(P).mean())/P.mean()
    return f'{n:46s} {len(x)/SR:6.2f}s on{on:5.2f} pk{pk:.2f} c{c:5.0f} lo{lo:.2f} hi{hi:.2f} fl{fl:.2f} {b}'
if __name__=='__main__':
    import sys
    for n in sys.stdin.read().split('\n'):
        if n.strip(): print(info(n.strip()) if not n.startswith('#') else n)
