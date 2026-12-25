import subprocess,glob,os,numpy as np
SR=32000; D='/home/claude/lab/snd/'
P={}
for f in glob.glob(D+'game-sound-effects/package/public/sounds/*/*.mp3'):
    n=os.path.basename(f)[:-4]; d=f.split('/')[-2]
    P[n if n not in P else d+'/'+n]=f; P[d+'/'+n]=f
for f in glob.glob(D+'_fastmotion_sfx/package/sounds/**/*.flac',recursive=True): P[os.path.basename(f)[:-5]]=f
C={}
def raw(n):
    if n not in C: C[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',P[n],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(np.float64)
    return C[n].copy()
def info(n):
    x=raw(n); a=np.abs(x); pk=a.max(); on=np.argmax(a>pk*.05)/SR; end=(len(a)-np.argmax(a[::-1]>pk*.03))/SR
    X=np.abs(np.fft.rfft(x*1.0))**2; fr=np.fft.rfftfreq(len(x),1/SR); c=(X*fr).sum()/X.sum(); lo=X[fr<150].sum()/X.sum()
    m=SR//50; e=[ (x[i:i+m]**2).mean()**.5 for i in range(0,len(x)-m,m)]; 
    bars=''.join(' .:-=+*#%@'[min(9,int(9*v/max(e)+.5))] for v in e[:70])
    return f"{n:26s} on{on:5.2f} end{end:5.2f} pk{pk:.2f} at{np.argmax(a)/SR:.2f} c{c:5.0f} lo{lo:.2f} {bars}"
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]:
        for k in sorted(k for k in P if '/' not in k and k.startswith(n)): print(info(k))
