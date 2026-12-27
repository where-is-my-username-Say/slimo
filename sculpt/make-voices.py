# The voices the owner marked bad (27 December 2026): the general, Santa, four of Dracula's lines, the people in the tavern. python3 voices.py out/
import importlib,os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); globals().update(vars(importlib.import_module('voice-kit')))
import subprocess
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
import importlib,os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(globals().get('__file__','.')))); srcx=importlib.import_module('sound-library')
OUT=sys.argv[1].rstrip('/')+'/'; SR=44100; R=np.random.default_rng(3); lerp=np.interp
def filt(x,kind,hz,o=2,sr=SR): return sosfilt(butter(o,hz,kind,fs=sr,output='sos'),x)
def trim(x,sr,a=.02): m=np.abs(x)>.02*np.abs(x).max(); i=max(0,np.argmax(m)-int(a*sr)); j=len(x)-np.argmax(m[::-1])+int(.08*sr); return x[i:j]
def up(x,sr): from math import gcd; g=gcd(SR,sr); return resample_poly(x,SR//g,sr//g)
def press(x,th=.03,k=.62):
    # a mouth close to the microphone: quiet ends of words come up
    x=x/np.abs(x).max(); e=np.sqrt(np.maximum(sosfilt(butter(2,14,'low',fs=SR,output='sos'),np.r_[x,np.zeros(600)]**2)[600:],1e-9)); return x*np.where(e>th,(th/e)**k,1)
def save(name,x,kb=80,p=.9):
    x=x/np.abs(x).max()*p; n=int(.004*SR); x[:n]*=np.linspace(0,1,n); m=int(.05*SR); x[-m:]*=np.linspace(1,0,m)
    subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-codec:a','libmp3lame','-b:a',str(kb)+'k',OUT+name+'.mp3'],input=(x*32000).astype('<i2').tobytes(),check=True); print(name,round(len(x)/SR,2))
def join(*p): return np.concatenate([q if isinstance(q,np.ndarray) else np.zeros(int(q*SR)) for q in p])
def hush(sec,a,b,rise,fall,g=1):   # sh and sss: breath between the teeth
    n=int(sec*SR); t=np.arange(n)/SR; x=filt(filt(R.standard_normal(n),'high',a,3),'low',b,2); e=np.clip(t/rise,0,1)**1.3*np.clip((sec-t)/fall,0,1)**1.2*(1+.10*np.sin(t*21)); return x/np.abs(x).max()*e*g
def ask(u,t,f,at=.62,by=1.55,base=1): return f*base*lerp(u,[0,at-.1,at,1],[1,1,1.05,by])
# --- the general: a hard man with a deep chest. Nothing cheerful in it.
GEN=blend(am_adam=.55,am_fenrir=.30,am_onyx=.15)
def gen(t,s,shape,form=.92): x,sr=say(t,GEN,s); return filt(press(up(trim(act(x,sr,shape,form),sr),sr)),'high',75)
flat=lambda f,m,k: m*(f/118)**k
g1a=gen("Beethoven's down...",1.08,lambda u,t,f:flat(f,128,.7)*lerp(u,[0,.6,1],[1,1.10,1.0]))
g1b=gen("to one percent!",1.12,lambda u,t,f:flat(f,160,.9)*lerp(u,[0,.3,.6,1],[1.02,1.28,1.18,.92]))
save('tale-g1',join(hush(.22,900,4200,.16,.05,.12),g1a,.10,g1b))
save('tale-g2',gen("Beethoven can still win.",.96,lambda u,t,f:flat(f,98,.35)*lerp(u,[0,.55,.75,1],[1.02,1.0,1.08,.78])))
save('tale-g3',gen("What are your orders?",1.06,lambda u,t,f:flat(f,99,.4)*lerp(u,[0,.55,1],[1.06,1.04,.80])))
save('tale-g4',gen("Understood.",.92,lambda u,t,f:flat(f,90,.3)*lerp(u,[0,.5,1],[1.03,.98,.76]),.9))
# --- Dracula, the same voice as before
def drac(t,s=.84,shape=None): x,sr=say(t,'bm_lewis',s,'en-gb'); x=act(x,sr,shape) if shape else x; return .3*filt(press(up(trim(x,sr),sr)),'high',60)/.3
q=lambda at,by: (lambda u,t,f: ask(u,t,f,at,by))
save('dracula-evening',join(drac('Good eevening.',.82),.55,drac('One coin?',.80,q(.45,1.75)),.42,drac('For a poor, old, vampire?',.82,q(.74,2.2))))
save('dracula-shh',join(hush(1.05,1700,6800,.10,.45,.5),.35,drac('I am listening.',.80),.4,drac('This is my favorite part.',.82)))
save('dracula-sun',join(hush(1.0,4300,11500,.05,.35,.42),.30,drac('Sun cream.',.84),.32,drac('Factor five thousand.',.84)))
cap=[drac('Good eevening.',.92),.18,drac('Welcome aboard.',.95),.75,drac('What?',.72,lambda u,t,f:f*lerp(u,[0,.35,1],[.86,.95,1.75])),.55,drac('Even a vampire needs a job.',.98)]; print('What? at',round(sum(len(q)/SR if isinstance(q,np.ndarray) else q for q in cap[:4]),2)); save('dracula-captain',join(*cap))
# --- Santa: a real man laughs, made bigger
SRC='o:evil-laughter/qubodupevillaughter'; HA=[(.61,.79),(.785,.955),(.945,1.09),(1.075,1.21),(1.21,1.34),(1.335,1.46)]
def ho(i,sec,a,b,form=.80,hold=.35):
    # One "ha" of his, held longer, with rounder lips and a bigger chest: "ho".
    x=srcx.raw(SRC,24000); x=x[int(HA[i][0]*24000):int(HA[i][1]*24000)].copy(order='C'); x=x/np.abs(x).max()*.8; f,t=f0(x,24000); sp=W.cheaptrick(x,f,t,24000); ap=W.d4c(x,f,t,24000); n=len(f); m=int(sec/.005); u=np.arange(m)/(m-1); w=np.interp(u,[0,.25,.25+hold,1],[0,.38,.55,1])*(n-1); w0=np.floor(w).astype(int); w1=np.minimum(n-1,w0+1); fr=(w-w0)[:,None]
    sp=sp[w0]**(1-fr)*sp[w1]**fr; ap=ap[w0]*(1-fr)+ap[w1]*fr; q=np.clip(np.arange(sp.shape[1])/form,0,sp.shape[1]-1); sp=np.array([np.interp(q,np.arange(sp.shape[1]),r) for r in sp]).copy(order='C'); g=np.where(u<.12,0,np.interp(u,[.12,.4,1],[a*1.04,a,b])*(1+.012*np.sin(u*sec*34)))
    y=W.synthesize(g,sp,np.clip(ap,0,.999).copy(order='C'),24000,5.0); y=up(y,24000); y=y/np.abs(y).max(); e=np.interp(np.arange(len(y))/len(y),[0,.10,.3,.6,1],[0,.55,1,.75,0]); return y*e
def line(name,*p): o=np.zeros(int(2.1*SR)); [o.__setitem__(slice(int(t*SR),int(t*SR)+len(y)),o[int(t*SR):int(t*SR)+len(y)]+y*v) for t,y,v in p]; r=fftconvolve(o,R.standard_normal(int(.25*SR))*np.exp(-np.arange(int(.25*SR))/SR*26))[:len(o)]; save(name,filt(o+.05*r/np.abs(r).max(),'low',7000),96)
line('santa-ho',(.03,ho(0,.44,128,108),1),(.66,ho(1,.46,120,100),.95),(1.42,ho(2,.54,112,86),.95))
line('santa-laugh',(.03,ho(0,.34,140,122),1),(.41,ho(1,.38,134,116),1),(.95,ho(2,.30,126,110),.9),(1.27,ho(3,.36,118,92),.9))
line('santa-huh',(.03,ho(1,.42,118,104),.9),(.51,ho(2,.48,110,92),.85),(1.46,ho(0,.50,104,176),1))
# --- the tavern: thirty people who really speak, near and far, all at once
T=['Two more over here, please.','And then the whole boat was gone, I tell you.','Did you see the rain last night?','He said he would be back by Sunday.','The fish is good today.','No, no, that is not how it happened.','Pass me the bread.','She sold the whole cargo in one morning.','My brother works down at the docks.','I have never seen a wave that big.','That is far too much for a hat.','Well, what did you expect?','So I told him, put it back where you found it.','They are building another ship.','Is anybody sitting here?']
V=['af_bella','am_michael','bf_emma','bm_george','af_nicole','am_adam','bf_isabella','am_eric','af_sarah','bm_daniel','am_liam','bm_fable']; n=int(11*SR); o=np.zeros(n)
for i in range(34):
    x,sr=say(T[(i*7)%15],V[i%12],R.uniform(.92,1.12)); x=up(trim(x,sr),sr); x=x/np.sqrt((x**2).mean()); d=R.uniform(.12,1); x=filt(x,'low',900+3800*(1-d)**1.5); a=R.integers(n); idx=(a+np.arange(len(x)))%n; o[idx]+=x*(1.05-d)**1.2
r=R.standard_normal(int(.9*SR))*np.exp(-np.arange(int(.9*SR))/SR*7); w=fftconvolve(np.r_[o,o],r)[n:2*n]; w/=np.sqrt((w**2).mean()); o/=np.sqrt((o**2).mean()); o=filt(.8*o+.9*filt(w,'low',2600),'high',170); e=resample_poly(np.r_[o,o],320,441)[:11*32000]; np.save('/home/claude/lab/snd/tavern.npy',e/np.abs(e).max()); print('tavern',len(e)/32000)
