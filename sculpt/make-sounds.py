# The game's sounds: real recordings (all CC0) and a few struck notes, layered. Writes sounds.bin. python3 mix.py
import json,struct,sys,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
import importlib,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); raw,P,SR=(getattr(importlib.import_module('sound-sources'),k) for k in ('raw','P','SR'))
np.random.seed(7); R=np.random.RandomState(7)
def filt(x,kind,hz,o=2): return sosfilt(butter(o,min(hz,SR*.49),kind,fs=SR,output='sos'),x)
def pitch(x,p):
    if abs(p-1)<1e-6: return x
    if p>1: x=filt(x,'low',SR*.47/p,4)
    n=int(len(x)/p); return np.interp(np.arange(n)*p,np.arange(len(x)),x)
def L(n,g=1,p=1,at=0,s=None,d=None,hp=0,lp=0,rev=0,out=None,inn=0,k=0):
    x=raw(n); 
    if s is None:
        a=np.abs(x); on=np.argmax(a>a.max()*.06); s=max(0,on/SR-.003)
    x=x[int(s*SR):]; 
    if d: x=x[:int(d*SR)]
    x=x/max(1e-6,np.abs(x).max())
    if rev: x=x[::-1]
    f=int((out if out is not None else (.03 if d else .01))*SR); f=min(f,len(x)); x=x.copy(); x[len(x)-f:]*=np.linspace(1,0,f)**1.5
    if inn: f=min(int(inn*SR),len(x)); x[:f]*=np.linspace(0,1,f)**1.5
    if k: x*=np.exp(-np.arange(len(x))/SR*k)
    x=pitch(x,p)
    if hp: x=filt(x,'high',hp)
    if lp: x=filt(x,'low',lp)
    return at,x*g
def modes(hz,d,parts,g=1,at=0,hit=.0,vib=0):
    t=np.arange(int(d*SR))/SR; x=np.zeros_like(t); v=1+vib*np.sin(t*33)*(t>.1)
    for m,a,k in parts:
        if hz*m<SR*.46: x+=a*np.sin(2*np.pi*hz*m*t*v+m)*np.exp(-t*k)
    if hit: n=R.randn(len(t))*np.exp(-t*260); x+=filt(n,'low',5200)*hit
    a=int(.002*SR); x[:a]*=np.linspace(0,1,a); f=int(.04*SR); x[-f:]*=np.linspace(1,0,f); return at,x*g/max(np.abs(x).max(),1e-6)
kal=lambda hz,g=1,at=0,d=.9: modes(hz,d,[(1,1,5.5),(2.0,.22,8),(5.4,.16,26),(9.1,.07,45)],g,at,.10)   # a thumb piano: warm, soft, wooden
mar=lambda hz,g=1,at=0,d=.6: modes(hz,d,[(1,1,8.5),(3.93,.30,24),(9.2,.10,60)],g,at,.16)
bel=lambda hz,g=1,at=0,d=2.4: modes(hz,d,[(.5,.35,1.2),(1,1,1.7),(1.19,.5,2.3),(1.5,.35,2.8),(2,.6,2.9),(2.74,.28,4.5),(3.76,.2,7),(5.4,.12,12)],g,at,.12)
def pad(hz,g=1,at=0,d=1.4):
    t=np.arange(int(d*SR))/SR; x=sum(np.sin(2*np.pi*hz*m*(1+q)*t+m*q*900)*a for m,a in((1,1),(2,.4),(3,.16),(4,.06)) for q in(-.0025,0,.003)); e=np.minimum(1,t/.09)*np.minimum(1,(d-t)/(.6*d))**1.4; return at,x*e*g/3
def thump(a,b,d,g=1,at=0,k=7):
    t=np.arange(int(d*SR))/SR; f=b+(a-b)*np.exp(-t*22); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*k); f=int(.01*SR); x[-f:]*=np.linspace(1,0,f); return at,x*g
def mixd(ls,drive=0,room=0,big=0,tail=None):
    n=max(int(a*SR)+len(x) for a,x in ls); y=np.zeros(n)
    for a,x in ls: i=int(a*SR); y[i:i+len(x)]+=x
    y=filt(y,'high',34)
    for amt,sec,lp in((room,.32,4200),(big,1.5,3000)):
        if amt:
            m=int(sec*SR); t=np.arange(m)/SR; ir=R.randn(m)*np.exp(-t*6.9/sec); ir=filt(filt(ir,'low',lp),'high',160); ir[:int(.008*SR)]=0; ir/=np.sqrt((ir**2).sum()); w=fftconvolve(y,ir); y=np.concatenate([y,np.zeros(m-1)])+w*amt
    y/=max(np.abs(y).max(),1e-6)
    if drive: y=np.tanh(y*(1+drive))/np.tanh(1+drive)
    a=np.abs(y); e=len(y)-np.argmax(a[::-1]>.007); y=y[:e+int(.01*SR)]
    if tail: y=y[:int(tail*SR)]
    f=min(len(y),int(.02*SR)); y[-f:]*=np.linspace(1,0,f); return y
def loud(y):
    # how strong the ear finds it: the ear hears little below 150 Hz, most around 2-4 kHz
    X=np.fft.rfft(np.pad(y,(0,SR//4))); f=np.fft.rfftfreq(len(y)+SR//4,1/SR)+1; w=(12194**2*f**4)/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2)); z=np.fft.irfft(X*np.sqrt(w)); m=int(.06*SR); return np.sqrt(np.convolve(z**2,np.ones(m)/m,'same').max())
c={}
def cue(name,vol,n,fn,**k): c[name]=(vol,[mixd(fn(i),**k) for i in range(n)])
r=lambda i,a=.94,b=1.08,n=4: a+(b-a)*((i*.618+.1)%1)
ph=lambda i:'impactPunch_heavy_%03d'%(i%5); pm=lambda i:'impactPunch_medium_%03d'%(i%5); sh=lambda i:'impactSoft_heavy_%03d'%(i%5); sm=lambda i:'impactSoft_medium_%03d'%(i%5); sq=lambda i:'squish-%d'%((3,4,5)[i%3]); pl=lambda i:'impactPlank_medium_%03d'%(i%5); mi=lambda i:'impactMining_%03d'%(i%5); gr=lambda i:'footstep_grass_%03d'%(i%5); ex=lambda i:'explosionCrunch_%03d'%(i%4)
# ---- fighting with your hands
cue('slap',.34,4,lambda i:[L(('swish-medium','swish-soft','whoosh-fast-soft','whoosh-fast-medium')[i],1,r(i,.85,1.05)),L('cloth%d'%(i+1),.12,1.2,.02,d=.12,hp=500)])
cue('slap!',.55,3,lambda i:[L(('whoosh-fast-hard','whoosh-medium-hard','whoosh-fast-medium')[i],1,(.82,1.15,.72)[i]),L('swish-hard',.45,.7,.05),L('cloth2',.15,.9,.02,d=.2,hp=300)])
cue('smack',.95,6,lambda i:[L('slap-1',.80,r(i,.92,1.22),hp=260,k=9),L(pm(i),.85,r(i,.95,1.15)),L('click-clap-firm',.30,r(i,.7,1)),L(sq(i),.30,r(i,.85,1.1),.012,d=.16,lp=5200),thump(190,78,.12,.5,0,26)],drive=.9,room=.10)
cue('smack!',1.25,4,lambda i:[L('slap-1',.80,r(i,.70,.86),hp=180,k=6),L(ph(i),1.0,.92),L('impact-heavy-hard',.55,.9),L('ground_slam-3',.38,1.05,.004,k=5),L(sq(i),.30,.74,.02,d=.25,lp=4200),thump(170,46,.34,.8,0,10)],drive=1.5,room=.16)
cue('tap',.42,4,lambda i:[L(pm(i),.8,1.2),L(sq(i),.4,1.2,.004,d=.12,lp=4000),L('click-clap-soft',.3,.9)],room=.06)
cue('hit',.7,4,lambda i:[L(pm(i+1),1,.98),L('slap-1',.35,1.3,hp=400,k=16),L(sq(i),.4,1,.01,d=.16,lp=4500)],drive=.5,room=.08)
cue('bite',.6,3,lambda i:[L('eat-4',.8,(.9,1,1.1)[i],s=.12,d=.14,out=.05),L('chop_food-1',.6,.8),L(sq(i),.5,.8,.02,d=.18)],drive=.6)
cue('chargeSpit',.34,3,lambda i:[L('zip-in-soft',.7,(.95,1.05,1.15)[i]),L('bubbles-3',.55,(1,1.15,.9)[i],.06),L('breath-2',.20,1.2,.1,hp=900)])
cue('spit',.72,5,lambda i:[L('pop-large-out',.9,r(i,.78,.98)),L('breath-1',.32,r(i,1.1,1.4),d=.20,hp=700),L('squish-5',.42,r(i,1.1,1.35),.004,d=.14),L('whoosh-fast-soft',.55,1.25,.03)],drive=.5)
cue('splat',.82,5,lambda i:[L(('squish-3','squish-4','squish-5','squish-1','squish-3')[i],.95,r(i,.70,.92)),L('splash-1',.38,(.8,.9,1,.85,.75)[i],d=.2),L(sm(i),.7,1.1),L('drop_003',.25,.8,.07),L('footstep_snow_00%d'%i,.25,1.1,.01)],drive=.8,room=.07)
cue('dash',.52,4,lambda i:[L(('whoosh-fast-medium','whoosh-fast-hard','whoosh-fast-soft','whoosh-medium-medium')[i],1,(.92,.88,.8,1.25)[i]),L('cloth4',.22,1.1,.0,hp=300),L(gr(i),.35,1,.0)])
cue('jump',.40,4,lambda i:[L('pop-large-in',.55,r(i,.55,.7)),L('zip-out-soft',.55,r(i,.95,1.2),.01),L(sq(i),.32,r(i,1.05,1.3),d=.14),L(gr(i),.35,1.1)])
cue('landing',.55,5,lambda i:[L(sh(i),.85,1.1),L(sq(i),.45,r(i,.75,.95),.01,d=.2,lp=4200),L(gr(i),.5,.9),L(gr(i+2),.25,.8,.03)])
c['bounce']=c['landing']
cue('perfect',.80,3,lambda i:[L('impactBell_heavy_001',.55,(1.5,1.6,1.42)[i],d=.9,out=.5),L('drawKnife1',.35,1.2,.0),L('click-clap-firm',.7,.9),L(pm(i),.7,1),L('shimmer-short-bright',.40,1,.04)],drive=.5,room=.14)
cue('return',.7,3,lambda i:[L('impactBell_heavy_002',.55,(1.35,1.5,1.25)[i]),L('whoosh-fast-hard',.8,1.1,.0),L(pm(i),.7,1.1)],drive=.4,room=.1); c['reflect']=c['return']
cue('chargeNova',.46,2,lambda i:[L('reverse-whoosh-medium-strong',.9,(1.1,1.0)[i]),L('forceField_001',.5,.9),L('bubbles-2',.22,.8,.08)])
cue('nova',1.15,3,lambda i:[L('boom-hit-strong',.95,1.05),L(ex(i),.55,1.0,d=.7,out=.5),L('whoosh-medium-hard',.55,.9),L('impact-deep-hard',.8),L(sq(i),.35,.6),thump(150,38,.6,.8,0,6)],drive=1.4,room=.2)
cue('wave',.7,2,lambda i:[L('whoosh-medium-hard',.9,(.95,.82)[i]),L('boom-hit-medium',.8,1.1,.05)],drive=.5,room=.12)
cue('ko',1.15,3,lambda i:[L(ph(i),1,.72),L('slap-1',.55,.62,k=5),L('cinematic-slam-big',.75,1.05,d=1.4,out=.9),L('impact-heavy-hard',.5,.7),thump(140,36,.7,.7,0,5)],drive=1.2,room=.2)
# ---- big hits
cue('bonk',.72,3,lambda i:[L('impactWood_heavy_00%d'%i,.9,(.9,1,.82)[i]),L('drum-1',.55,1.1,k=5),L(pl(i),.4)],drive=.5,room=.1)
cue('smash',1.0,5,lambda i:[L('ground_slam-%d'%(i+1),.75,r(i,.85,1)),L('impact-deep-firm',.8,.95),L(mi(i),.75,.9),L(pl(i),.4,.85,.03),L('impactPlank_medium_%03d'%((i+2)%5),.22,1.1,.11),L('leaves-3',.10,.8,.05,d=.4)],drive=1.1,room=.16)
cue('kapow',1.05,4,lambda i:[L(ph(i),.95,.86),L('ground_slam-2',.55,(.9,1,.82,1.08)[i]),L('slap-1',.45,.75,k=8),L('impactMetal_heavy_00%d'%i,.35,.9),L('whoosh-fast-hard',.4,.8),thump(200,42,.45,.7,0,8)],drive=1.6,room=.18)
cue('boom',1.05,4,lambda i:[L('ground_slam-4',.6,.9),L(ex(i),.65,r(i,.82,1),d=.8,out=.6),L('impact-deep-hard',.9,.9),thump(130,34,.7,.85,0,5.5)],drive=1.3,room=.16)
cue('low',.75,2,lambda i:[L('drum-5',.9,(1,.9)[i]),L('bass-rumble-short',.6,1.1),L('impact-deep-soft',.7,.9),thump(90,42,.6,.5,0,5)],room=.12)
cue('thump',.65,4,lambda i:[L(sh(i),1,.9),L(gr(i),.4,.8),L('impact-heavy-soft',.5,.9)]); 
cue('stomp',.95,3,lambda i:[L(sh(i),1,.72),L('impact-deep-soft',.8,.9),L(mi(i),.5,.8),L(gr(i),.3,.7)],drive=.7,room=.12)
cue('step',.20,5,lambda i:[L(gr(i),.6,1.0),L(sq(i),.5,r(i,1.2,1.5),.0,d=.09,lp=3600),L(sm(i),.4,1.3)])
cue('cannon',1.05,3,lambda i:[L('gunshot-3',.75,(.62,.58,.68)[i],d=.55,out=.4),L(ex(i),.6,.85,d=.6,out=.5),thump(140,34,.8,.95,0,4.6),L('impactPlank_medium_001',.2,.8,.12)],drive=1.5,room=.12,big=.10)
cue('blast',1.35,2,lambda i:[L('cinematic-slam-massive',1,.9),L('explosionCrunch_003',.8,(.62,.7)[i]),L('explosionCrunch_002',.35,.6,.03),L('cinematic-thunder-massive',.7,.8,.15,lp=1400),thump(110,26,1.5,1,0,2.2),L('ground_slam-2',.5,.7)],drive=1.8,tail=4.2)
cue('implode',.8,1,lambda i:[L('reverse-whoosh-medium-strong',.9,.70,.02),L('riser-1s-strong',.45,1.15,0,s=.25,d=.72),L('bass-rumble-short',.4,1.5)],tail=.76)
cue('meteor',1.1,3,lambda i:[L('whoosh-fast-hard',.6,.55),L(ex(i),.8,.72),L('cinematic-slam-big',.8,.9,.05,d=1.3,out=.9),L(mi(i),.5,.7,.06),L('campfire-3',.10,1,.1,d=.8,hp=900,out=.6),thump(120,30,.9,.9,.05,4)],drive=1.4,room=.15)
cue('spike',.68,3,lambda i:[L('drawKnife3',.6,(.9,1,1.12)[i]),L(mi(i),.8,1.2),L('impact-medium-hard',.6,.9),L('chop',.4,.8,.02)],drive=.7,room=.08)
# ---- air
cue('whoosh',.50,6,lambda i:[L(('whoosh-fast-medium','whoosh-medium-medium','whoosh-fast-hard','whoosh-medium-soft','whoosh-medium-hard','whoosh-fast-soft')[i],1,(.8,1,.72,1.05,.9,.7)[i],inn=.02)])
cue('swoosh',.42,4,lambda i:[L(('swish-medium','whoosh-fast-soft','swish-hard','whoosh-fast-medium')[i],1,(.62,.85,.6,1.05)[i]),L('swish-soft',.4,.7,.03)])
c['swing']=c['swoosh']
cue('slice',.55,3,lambda i:[L('knifeSlice',.7,(1,1.12,.92)[i],s=.12),L('swish-hard',.7,.95),L('drawKnife1',.25,1.1,.02)])
cue('flap',.42,3,lambda i:[L('wing_flap-2',1,(.8,.9,.72)[i],0,d=.24),L('wing_flap-2',.8,(.85,.95,.78)[i],.21,d=.24),L('wing_flap-2',.55,(.9,1,.84)[i],.42,d=.22)])
cue('puff',.42,3,lambda i:[L('appear-poof',1,(.9,1,1.12)[i]),L('breath-1',.2,.8)])
cue('laser',.6,3,lambda i:[L('laserLarge_00%d'%i,.8,.85,lp=5200),L('forceField_000',.5,1.2),L('zip-out-hard',.4,.9)],drive=.4,room=.1)
def crack(i,p): s=(.42,1.55,2.6,3.3)[i]; return L('electric-1',.8,p,s=s,d=.26,out=.18,inn=.002)
cue('zap',.62,4,lambda i:[crack(i,1.1),L('whip-1',.42,1.4,d=.2,out=.12),L('impact-medium-hard',.7,1.1),L('click-clap-firm',.4)],drive=.8,room=.08)
cue('bolt',1.05,3,lambda i:[crack(i,.9),L('whip-1',.6,.85,d=.35,out=.25),L('explosionCrunch_002',.5,1.0,d=.7,out=.6),L('cinematic-thunder-big',.8,1.1,.03,d=1.5,out=1.2),thump(150,40,.5,.6,0,7)],drive=1.2)
cue('freeze',.62,3,lambda i:[L('ice-4',.6,(1.3,1.5,1.15)[i],hp=350,d=.6,out=.4),L('impactGlass_light_00%d'%i,.45,1),L('shimmer-short-sparkle',.6,(1,.9,1.1)[i],.03),L('impactGlass_medium_00%d'%i,.3,1.3,.08)],room=.16)
# ---- soft and wet
cue('pop',.5,6,lambda i:[L(('pop-2','pop-large-out','pop-medium-out','pop-5','pop-large-bubble','pop-4')[i],1,(.8,1.05,.8,.9,1.1,.8)[i]),L('pop-small-bubble',.2,1,.03)])
cue('squish',.46,5,lambda i:[L('squish-%d'%(i+1),.9,(1,.95,.8,.85,.9)[i],lp=5600),L(sm(i),.4,1.2)])
cue('boing',.42,3,lambda i:[L('move-spring',.9,(.9,1.02,.8)[i]),L('pop-large-in',.45,.7),L(sq(i),.2,1,d=.12)])
cue('splash',.62,5,lambda i:[L(('splash-2','splash-5','splash-4','splash-2','splash-5')[i],.85,(.8,.85,.9,.68,.72)[i],lp=7000),L('props-splash',.6,(.9,1,1.1,.8,.85)[i],.02),L('drip-2',.18,1,.25,s=0,d=.25)],room=.08)
cue('spout',.6,2,lambda i:[L('hiss-1',.35,.6,lp=3200,inn=.05),L('splash-5',.7,(.6,.55)[i],.1),L('water_flow-1',.35,.9,.15,s=.6,d=1,out=.7),L('breath-1',.4,.6)],room=.08)
cue('hole',.62,2,lambda i:[L('portal-4',.8,(.8,.7)[i]),L('zip-in-medium',.4,.6),L('bass-sub-drop-short',.7,1.3,d=.8,out=.6)],room=.18)
cue('slow',.5,1,lambda i:[L('move-zoom-out',.9,.55),L('forceField_001',.5,.7),L('time-clock',.35,.7,.1,d=.12)],room=.2)
# ---- notes. All from one scale (C, with the soft sixth), so two at once never clash.
N=dict(C3=130.81,G3=196,A3=220,C4=261.63,D4=293.66,E4=329.63,G4=392,A4=440,C5=523.25,D5=587.33,E5=659.25,G5=783.99,A5=880,C6=1046.5,D6=1174.7,E6=1318.5,G6=1568)
def run(ns,gap=.085,k=kal,g=.8,d=.9,at=0): return [k(N[n],g*(1 if i==len(ns)-1 else .75),at+i*gap,d) for i,n in enumerate(ns)]
cue('ui',.20,4,lambda i:[L(('click-tap-medium','click-tap-soft','click-tap-medium','click-tap-soft')[i],.8,(1,1.15,1.06,1.22)[i]),L('drop_002',.28,(1.3,1.36,1.24,1.42)[i])])
cue('back',.20,3,lambda i:[L('click-tap-soft',.8,(.72,.76,.68)[i]),L('drop_004',.3,(.9,.95,.86)[i])])
cue('tick',.24,3,lambda i:[L('impactWood_light_00%d'%i,.8,1.1),L('click-tap-medium',.4,1)])
cue('beep',.40,1,lambda i:[mar(N['G5'],.9),L('impactWood_light_000',.35,1.1)])
cue('ping',.36,3,lambda i:[mar(N[('E5','G5','A5')[i]],.8,.0,.5),L('pop-medium-bubble',.6,1.1)])
cue('coin',.46,4,lambda i:[L('handleCoins2',.6,(1,1.08,.94,1.02)[i],s=.05,d=(.09,.1,.2,.14)[i],out=.05),L('money-coin-drop',.75,(1,1.1,.95,1.04)[i],.03,d=.5,out=.3)])
cue('heal',.55,2,lambda i:run((('C5','E5','G5'),('D5','G5','A5'))[i],.09,kal,.6,1)+[L('shimmer-medium-soft',.6,1,.05),pad(N['C4'],.3,0,.9),L('bubbles-2',.16,1.2,.03,d=.3)],room=.2)
cue('charged',.42,2,lambda i:run((('G5','C6'),('A5','D6'))[i],.07,kal,.7,.7)+[L('shimmer-short-bright',.45,1,.05)],room=.18)
cue('ready',.46,1,lambda i:run(('G4','C5','G5'),.075,kal,.8,1)+[L('shimmer-medium-soft',.4,1,.12),pad(N['C4'],.25,.05,.9)],room=.2)
cue('upgrade',.68,2,lambda i:run((('C5','E5','G5'),('D5','G5','A5'))[i],.075,mar,.8,.7)+[L('shimmer-medium-bright',.35,1,.13),L('impactWood_light_001',.3,.9)],room=.18)
cue('levelup',.90,1,lambda i:run(('C4','G4','C5','E5','G5'),.085,mar,.75,.9)+[kal(N['C6'],.7,.45,1.6),kal(N['E5'],.45,.45,1.6),pad(N['C4'],.5,.40,1.7),pad(N['G4'],.35,.40,1.7),pad(N['E4'],.3,.4,1.7),L('drum-3',.7,1,.43),L('shimmer-long-bright',.5,1,.45),L('drum-2',.35,1.1,0)],big=.12)
cue('victory',.90,1,lambda i:run(('G4','C5','E5'),.12,mar,.7,.8)+[mar(N['G5'],.8,.36,1),mar(N['E5'],.6,.54,.6),kal(N['C6'],.8,.70,1.7),pad(N['C4'],.55,.66,1.9),pad(N['E4'],.4,.66,1.9),pad(N['G4'],.4,.66,1.9),L('drum-3',.8,1,.68),L('drum-2',.45,1,0),L('drum-2',.4,1.1,.36),L('shimmer-long-soft',.45,1,.72)],big=.14)
cue('defeat',.62,1,lambda i:[kal(N['A4'],.8,0,1),kal(N['G4'],.7,.22,1),kal(N['E4'],.7,.44,1.2),kal(N['C4'],.8,.72,1.8),pad(N['A3'],.6,.66,1.9),pad(N['C4'],.35,.66,1.9),L('drum-5',.6,1,.7)],big=.16)
cue('draw',.5,1,lambda i:[mar(N['G4'],.8),mar(N['G4'],.6,.22),L('drum-2',.4,1,.22)],room=.2)
cue('lowHealth',.55,1,lambda i:[L('heartbeat-1',1,1.15,s=.30,d=.5,out=.2),thump(80,48,.2,.6,.0,14),thump(74,44,.24,.45,.26,13)])
cue('spawn',.50,2,lambda i:[L('appear-poof',.7,(1,1.1)[i]),L('reverse-whoosh-short-soft',.4,1.2),L('shimmer-short-bright',.45,1,.12)]+run(('C5','G5'),.08,kal,.45,.8,.12),room=.14)
cue('combo',.50,3,lambda i:[mar(N[('C5','E5','G5')[i]],.8),L(pm(i),.6,1.1),L('click-clap-medium',.4)])
cue('start',.75,1,lambda i:[L('drum-3',.9),L('boom-hit-soft',.7),L('whoosh-medium-medium',.35,1),pad(N['C4'],.4,0,1.1),pad(N['G4'],.35,0,1.1),mar(N['C5'],.6,0),mar(N['G5'],.6,.09)],room=.15)
cue('chestopen',.68,1,lambda i:[L('creak2',.40,.9,0,s=.5,d=.2),L('unlock-3',.55,.95,0,s=.3,d=.3),L('doorOpen_1',.35,.8,.1,d=.4),L('money-coins-pour',.45,1,.28,d=.9,out=.5),L('shimmer-long-bright',.55,1,.32)]+run(('G4','C5','E5','G5','C6'),.075,kal,.55,1.2,.30),big=.10)
cue('bell',.6,1,lambda i:[bel(N['G4'],.9),L('impactBell_heavy_000',.30,.75,d=.8,out=.6)],big=.12)
cue('core',.55,1,lambda i:[L('forceField_001',.8,.75),L('riser-1s-soft',.5,1.2,.0,s=.3,d=.8),pad(N['C4'],.4,.1,.9),pad(N['G4'],.3,.25,.8)],room=.2)
cue('pull',.5,1,lambda i:[L('zip-in-medium',.7,.6),L('bubbles-2',.4,.9),L('forceField_003',.5,1.2)],room=.12)
cue('membrane',.6,1,lambda i:[L('pop-large-bubble',.8,.7),L('squish-3',.7,.8),L('impact-heavy-soft',.6)],room=.12)
cue('fuse',.66,1,lambda i:[L('impact-deep-soft',.7),L('squish-1',.3,.8),L('shimmer-long-bright',.55,1,.1),pad(N['C4'],.45,.05,1.7),pad(N['E4'],.3,.05,1.7),pad(N['G4'],.35,.05,1.7)]+run(('C5','G5','E6'),.10,kal,.6,1.4,.08),big=.12)
# ---- voices and places
cue('roar',1.1,4,lambda i:[L(('roar-4','roar-1','roar-3','roar-5')[i],.95,(.68,.66,.78,.62)[i],d=(.73,1.0,1.25,.67)[i],out=.35),L(('roar-5','roar-2','roar-4','roar-1')[i],.55,(.5,.7,.52,.55)[i],.03,d=.8,out=.4),L('bass-rumble-short',.45,1.1)],drive=1.2,big=.14)
cue('cluck',.42,6,lambda i:[(L('chicken-1',1,(1,1.1)[i%2],s=.16,d=.14,out=.04),L('chicken-1',1,1.05,s=.36+.0,d=.2,out=.05),L('chicken-2',.9,1.05,s=.18,d=.55,out=.08),L('chicken-1',1,.95,s=.86,d=.16,out=.04),L('chicken-2',.9,1.1,s=.66,d=.16,out=.04),L('chicken-1',1,1.15,s=.16,d=.13,out=.04))[i]]+([L('chicken-1',.8,1.2,.17,s=.16,d=.13,out=.04)] if i in(0,5) else []),room=.05)
cue('giggle',.40,3,lambda i:[L('laugh-1',1,(1.75,1.9,1.62)[i],s=(.22,.9,.22)[i],d=(.62,.72,1.3)[i],out=.1,hp=260)],room=.05)
cue('squeak',.34,2,lambda i:[L('creak3',.9,(2.1,2.4)[i]),L(sq(i),.3,1.4,d=.1)])
cue('creak',.44,4,lambda i:[L(('creak1','creak2','creak3','creak2')[i],1,(.8,.85,.7,.78)[i],s=(.3,0,0,.48)[i],d=(.22,.12,.25,.24)[i],out=.05)],room=.12)
cue('snore',.34,1,lambda i:[L('snore-2',1,.95,s=2.45,d=1.2,inn=.2,out=.4,lp=2600)])
cue('tweet',.30,4,lambda i:[L(('bird-3','bird-5','bird-2','bird-4')[i],1,1.05,s=(.08,.5,.24,.06)[i],d=(.34,.4,.4,.4)[i],inn=.03,out=.12,hp=1100)],room=.14)
cue('hoot',.36,1,lambda i:[L('owl-2',1,1,s=.42,d=1.5,inn=.08,out=.4,hp=180)],room=.2)
cue('gull',.34,3,lambda i:[L(('seagull-4','seagull-5','seagull-2')[i],1,(.95,.92,.95)[i],s=(.05,.05,.7)[i],d=(.7,.8,.5)[i],inn=.04,out=.2,hp=700)],room=.1)
cue('rustle',.22,3,lambda i:[L(('leaves-1','leaves-3','leaves-4')[i],1,.95,s=(.05,.06,.0)[i],d=(.5,.5,.6)[i],inn=.04,out=.3)])
cue('clang',.52,4,lambda i:[L('hammer-%d'%(1,3,4,5)[i],.7,(.95,.9,.95,.88)[i]),L('clang-%d'%(i%3+1),.38,(1.25,1.1,1.3,1.15)[i],d=.8,out=.6,hp=260)],room=.1)
_=__import__('importlib').util
old=importlib.import_module("sound-synth").old
c['chirp']=(.30,[mixd([(0,old['chirp'])],room=.25)])
# ---- films: the same thing, closer and in a bigger room
cue('film-roar',1.25,1,lambda i:[L('roar-3',1,.62,d=2.0,out=.9),L('roar-1',.7,.5,.05,d=1.6,out=.8),L('roar-2',.5,.6,0,d=1.6,out=.8),L('bass-rumble-medium',.6,1,0,d=2,out=.8)],drive=1.4,big=.30)
cue('film-boom',1.25,1,lambda i:[L('cinematic-slam-massive',1),L('explosionCrunch_003',.55,.7),L('cinematic-drum-massive',.7),thump(100,28,1.2,.8,0,3)],drive=1.2,big=.16)
cue('film-smash',1.15,1,lambda i:[L('cinematic-slam-big',.9),L('ground_slam-3',.6,.85),L('impactMining_003',.7,.8),L('impactPlank_medium_004',.45,.9,.05),L('impactPlank_medium_001',.3,1,.16),L('impactPlank_medium_002',.2,1.1,.29)],drive=1,big=.18)
cue('film-dash',.75,1,lambda i:[L('whoosh-slow-hard',.8,1.35),L('whoosh-fast-hard',.6,.8,.12),L('cloth3',.25,1,.1)],big=.12)
cue('film-low',.95,1,lambda i:[L('drum-5',1,.8),L('bass-rumble-medium',.8,1,0,d=2.2,out=1),L('boom-hit-soft',.8,.8)],big=.25)
cue('film-charged',.55,1,lambda i:[L('shimmer-long-soft',.8,1),pad(N['C4'],.4,0,1.8),pad(N['G4'],.35,.1,1.8),pad(N['E5'],.2,.2,1.7)]+run(('G4','C5','E5'),.16,kal,.5,1.6,.05),big=.25)
cue('film-creak',.55,2,lambda i:[L(('doorOpen_2','doorOpen_1')[i],.55,.85),L(('creak2','creak1')[i],.7,.75)],big=.10)
cue('film-tick',.42,2,lambda i:[L('time-clock',.9,(1,.9)[i],s=0,d=.3,out=.1),L('impactWood_light_002',.4,.9)],big=.22)
cue('film-slice',.8,1,lambda i:[L('knifeSlice',.7,.9,s=.12),L('drawKnife1',.55,.9,.03),L('whoosh-fast-hard',.6,.9),L('impactBell_heavy_002',.18,2,.08)],big=.2)
cue('film-sweep',.34,2,lambda i:[L(('whoosh-slow-soft','whoosh-slow-medium')[i],1,.62),L('move-zoom-out',.3,.6,.1)],big=.2)
cue('film-step',.30,5,lambda i:[L(gr(i),.6,.95),L(sq(i),.6,r(i,1.0,1.25),.0,d=.12,lp=3600),L(sm(i),.5,1.2)],room=.12)
cue('film-bonk',.8,1,lambda i:[L('impactWood_heavy_001',.9,.8),L('drum-1',.6,.9),L('impact-heavy-hard',.5,.8)],big=.12)
# ---- the world around you, as loops without a seam. Their strength is set by the loudness of the mix in slimo-soundscape.js.
AMB=dict(wind=.124,leaves=.155,water=.173,rain=.286,chatter=.168,crickets=.111,frogs=.058); amb={}
def loop(x,sec):
    n=int(sec*SR); m=int(.6*SR); a=np.linspace(0,np.pi/2,m); y=x[:n].copy(); y[:m]=y[:m]*np.sin(a)+x[n:n+m]*np.cos(a); return y
def scatter(names,sec,n,lo,hi,k=dict()):
    N=int(sec*SR); y=np.zeros(N)
    for i in range(n):
        _,x=L(names[i%len(names)],.5+R.rand()*.5,lo+R.rand()*(hi-lo),out=.05,**k); j=int((i+R.rand()*.8)/n*N); q=(j+np.arange(len(x)))%N; y[q]+=x
    return y
amb['wind']=loop(filt(raw('wind-4'),'low',2600)[int(5.5*SR):],8)
amb['rain']=loop(raw('rain-1')[SR*2:],8)
amb['water']=loop(raw('water_flow-2'),7.5)
amb['chatter']=loop(filt(raw('crowd-1'),'low',2300)[SR*4:],9)
amb['leaves']=scatter(['leaves-1','leaves-3','leaves-4','leaves-5'],8,16,.75,1.05,dict(lp=7000,inn=.2))
amb['crickets']=scatter(['crickets-3'],7,17,.93,1.1)
amb['frogs']=scatter(['frog-1','frog-2','frog-3','frog-4'],10,12,.72,1.0)
raw0=raw
exec(open(__file__.replace('make-sounds','sound-real')).read())   # what the owner asked to have changed
def bed(names,sec,**k):
    # Recordings that go into each other softly, then a loop without a seam.
    f=int(.8*SR); x=None
    while x is None or len(x)<(sec+2)*SR:
        for n,a,b in names:
            q=raw(n)[int(a*SR):int(b*SR)]; q=q/np.sqrt((q**2).mean())
            if k.get('hp'): q=filt(q,'high',k['hp'],3)
            if k.get('lp'): q=filt(q,'low',k['lp'])
            if x is None: x=q; continue
            w=np.linspace(0,np.pi/2,f); x=np.concatenate([x[:-f],x[-f:]*np.cos(w)+q[:f]*np.sin(w),q[f:]])
    return loop(x,sec)
amb['leaves']=bed([('e:1-29532-A',0,5)],8,lp=5200,hp=180)
amb['frogs']=bed([('e:5-187201-A',0,5),('e:5-187201-B',0,5)],8,hp=420,lp=6000)
AMB['water']*=.45
amb['chatter']=np.load('tavern.npy')
if __name__=='__main__':
    ref=.16; cues={}; data=[]; pos=0; rep=[]
    IDX=[-1,-1,-1,-1,2,4,6,8]*2; ST=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
    def adpcm(y):
        s=np.round(y*32000).astype(int); m=0; ix=max(0,min(88,next((k for k,v in enumerate(ST) if v>abs(s[:64]).max()/3),88))); ix0=ix; out=bytearray(); dec=[]; lo=None
        for v in s:
            st=ST[ix]; d=v-m; b=8 if d<0 else 0; d=abs(d); q=st>>3
            if d>=st: b|=4; d-=st; q+=st
            st2=st>>1
            if d>=st2: b|=2; d-=st2; q+=st2
            st3=st>>2
            if d>=st3: b|=1; q+=st3
            m=max(-32768,min(32767,m-q if b&8 else m+q)); ix=max(0,min(88,ix+IDX[b])); dec.append(m)
            if lo is None: lo=b
            else: out.append(lo|b<<4); lo=None
        if lo is not None: out.append(lo)
        dd=np.array(dec)-s; return bytes(out),ix0,10*np.log10((s.astype(float)**2).sum()/max(1,(dd.astype(float)**2).sum()))
    from scipy.io import wavfile; import os; os.makedirs('out',exist_ok=True); seen={}
    for k,(vol,vs) in c.items():
        if id(vs) in seen: cues[k]=cues[seen[id(vs)]]; continue
        seen[id(vs)]=k; row=[]
        for i,y in enumerate(vs):
            y=y/np.abs(y).max()*.94; g=vol*ref/loud(y); b,ix,snr=adpcm(y); row.append([pos,len(y),ix,round(min(1.25,g),3)]); data.append(b); pos+=len(b); wavfile.write(f'out/{k.replace("!","H")}{i}.wav',SR,(y*32000).astype(np.int16)); rep.append((k,i,len(y)/SR,g,snr))
        cues[k]=row
    for k,y in amb.items():
        y=y/np.sqrt((y**2).mean())*AMB[k]; hi=np.abs(y).max(); y=np.where(np.abs(y)>.62,np.sign(y)*(.62+.33*np.tanh((np.abs(y)-.62)/.33)),y); b,ix,snr=adpcm(y); cues['amb-'+k]=[[pos,len(y),ix,1]]; data.append(b); pos+=len(b); wavfile.write(f'out/amb-{k}.wav',SR,(y*32000).astype(np.int16)); rep.append(('amb-'+k,round(hi,2),len(y)/SR,1,snr))
    head=json.dumps({'rate':SR,'cues':cues},separators=(',',':')).encode(); head+=b' '*((-len(head))%4)
    open('/home/claude/slimo/sounds.bin','wb').write(struct.pack('<I',len(head))+head+b''.join(data)); print(len(c),'cues',len(rep),'takes',round(sum(r[2] for r in rep),1),'s',(pos+len(head))//1024,'KB')
    for r in rep:
        if r[3]>1.15 or r[4]<16 or r[2]>2.5: print('look',r[0],r[1],'%.2fs gain %.2f snr %.0f'%r[2:])
