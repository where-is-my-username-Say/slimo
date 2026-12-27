import numpy as np,soundfile as sf,sys
sys.path.insert(0,'/home/claude/lab/snd')
from kokoro_onnx import Kokoro
k=Kokoro('/tmp/voice/kokoro-v1.0.int8.onnx','/tmp/voice/voices-v1.0.bin')
try: import pyworld as W
except Exception: W=None
def blend(**v): return sum(k.get_voice_style(n)*a for n,a in v.items())
def say(t,v,s=.9,lang='en-us'): x,sr=k.create(t,voice=v,speed=s,lang=lang); return x.astype(float),sr
def f0(x,sr): f,t=W.harvest(x,sr,f0_floor=55,f0_ceil=420,frame_period=5); return f,t
def act(x,sr,shape,form=1.0):
    # shape(u, t, f): the new pitch from place in the line, seconds and old pitch. form <1: a bigger body.
    f,t=f0(x,sr); sp=W.cheaptrick(x,f,t,sr); ap=W.d4c(x,f,t,sr); u=t/t[-1]; g=np.where(f>0,shape(u,t,f),0)
    if form!=1:
        n=sp.shape[1]; q=np.clip(np.arange(n)/form,0,n-1); sp=np.array([np.interp(q,np.arange(n),r) for r in sp]).copy(order='C')
    return W.synthesize(g,sp,ap,sr,5.0)
