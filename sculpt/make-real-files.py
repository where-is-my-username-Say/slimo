# The mp3 files the owner marked bad on 27 December 2026, made again from real recordings (CC0). python3 files.py out/
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
import importlib,os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(globals().get('__file__','.')))); srcx=importlib.import_module('sound-library')
SR=44100; OUT=sys.argv[1].rstrip('/')+'/'; R=np.random.default_rng(5)
raw=lambda n,a=0,b=None: srcx.raw(n,SR)[int(a*SR):int(b*SR) if b else None]
def filt(x,k,hz,o=2): return sosfilt(butter(o,hz,k,fs=SR,output='sos'),x)
lo=lambda x,hz,o=2: filt(x,'low',hz,o)
hi=lambda x,hz,o=2: filt(x,'high',hz,o)
def rs(x,p): n=int(len(x)/p); return np.interp(np.arange(n)*p,np.arange(len(x)),lo(x,SR*.45/p) if p>1.02 else x)
rms=lambda x: x/np.sqrt((x**2).mean()+1e-12)
pk=lambda x: x/np.abs(x).max()
def ends(x,a=.003,b=.1): x=x.copy(); n=int(a*SR); m=int(b*SR); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m)**1.5; return x
def put(o,x,t,v=1): i=int(t*SR); n=min(len(x),len(o)-i); o[i:i+n]+=x[:n]*v
def mix(sec,*p):
    o=np.zeros(int(sec*SR))
    for x,t,v in p: put(o,x,t,v)
    return o
def chain(parts,sec,f=.7):
    # recordings that go softly into each other, as long as wanted
    f=int(f*SR); x=None; i=0
    while x is None or len(x)<sec*SR:
        q=parts[i%len(parts)]; i+=1
        if x is None: x=q; continue
        w=np.linspace(0,np.pi/2,f); x=np.concatenate([x[:-f],x[-f:]*np.cos(w)+q[:f]*np.sin(w),q[f:]])
    return x
def loop(x,sec,f=.7): n=int(sec*SR); m=int(f*SR); a=np.linspace(0,np.pi/2,m); y=x[:n].copy(); y[:m]=y[:m]*np.sin(a)+x[n:n+m]*np.cos(a); return y
def level(x,w=.6):
    e=np.sqrt(np.maximum(lo(x**2,1/w,1),1e-9)); return x/np.maximum(e,np.median(e)*.4)
def save(name,x,kb=64,peak=.9):
    x=np.atleast_2d(x); x=x/np.abs(x).max()*1.15; x=np.tanh(x)/np.tanh(1.15)*peak; y=(x.T*32000).astype('<i2'); q=subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac',str(x.shape[0]),'-i','-','-codec:a','libmp3lame','-b:a',str(kb)+'k',OUT+name+'.mp3'],input=y.tobytes(),check=True); print(name,round(x.shape[1]/SR,2))
def pad(L): k=SR//2; return np.concatenate([L[-k:],L,L[:k]])      # half a second of itself at both ends: the game loops inside
def st(name,L,Q,kb=112,peak=.85): save(name,np.stack([pad(L),pad(Q)]),kb,peak)
room=lambda x,sec,hz,v: x+pk(lo(hi(fftconvolve(x,R.standard_normal(int(sec*SR))*np.exp(-np.arange(int(sec*SR))/SR*6.9/sec)),90),hz))[:len(x)]*v*np.abs(x).max()
# ---- rain: three real rains each, different ones left and right
def rain(parts,sec): return loop(chain([rms(hi(p,140)) for p in parts],sec+1.5),sec)
r1=[raw('o:Rain OGG/3',a,b) for a,b in((1,12),(16,27))]; st('rain-soft',rain([r1[0]],9),rain([r1[1]],9),120,.7)
hv=lambda ns: rain([raw('e:'+n) for n in ns],9)
w1=rain([raw('o:Rain OGG/1',6,17)],9); w2=rain([raw('o:Rain OGG/1',14,25)],9)
st('rain-hard',hv(['1-50060-A','1-26222-A'])+.8*rms(lo(w1,1400)),hv(['1-26222-A','3-157149-A'])+.8*rms(lo(w2,1400)),128,.8)
# ---- the open sea: a rough sea without a beach
sea=lambda order: loop(chain([rms(raw(n)) for n in order],18,1.4),16,1.4)
st('sea-open',sea(['e:4-182613-A','e:4-182613-B','ob:bow']),sea(['e:4-182613-B','ob:bow','e:4-182613-A']),112,.8)
# ---- thunder: real strikes; the two sides hear the hills a little apart
def side(x,d,hz): y=np.zeros(len(x)); n=int(d*SR); y[n:]=x[:len(x)-n]; return .75*x+.45*lo(y,hz)
def two(name,x,d,kb=88): x=ends(x,.004,1.6); save(name,np.stack([side(x,d,900),side(x,d*1.7,700)]),kb,.95)
near=mix(6.5,(pk(hi(raw('e:3-144891-B',.84),45)),0,1),(pk(raw('e:5-156999-E',2.9)),.10,.55),(pk(ends(raw('e:5-156999-C',.1),.5,1.5)),1.2,.60)); two('thunder-near',near,.013)
two('thunder-far-1',lo(mix(8,(pk(ends(raw('e:5-156999-A',.7),.35,1)),0,.9),(pk(ends(raw('e:5-156999-D',.3),.8,1.4)),2.6,.6)),620),.021)
two('thunder-far-2',lo(mix(7,(pk(ends(raw('e:4-161519-A',.9),.3,1)),0,1),(pk(ends(raw('e:5-156999-B',1.2),.9,1.5)),2.2,.45)),420),.027)
# ---- the jet: a real turbine at full power, a real afterburner, a real sonic boom. Loops of six seconds, played from .6 on.
jl=lambda x: loop(x,6,.8)
def six(name,x,kb=80,peak=.9): x=jl(x); save(name,np.concatenate([x[-int(.6*SR):],x,x[:int(.7*SR)]]),kb,peak)
hot=chain([rms(level(raw('ob:jet_ab')))],8); big=chain([rms(level(raw('ob:jet_hi')))],8); rock=chain([rms(level(raw('ob:rocket',0,4.2)))],8); idle=chain([rms(level(raw('ob:jet_lo')))],8); N=7*SR
six('jet-roar',.75*big[:N]+.7*rms(lo(big,900))[:N]+.55*rock[:N],96)
six('jet-crackle',hot[:N]+.55*rock[SR//2:N+SR//2]+.35*rms(hi(chain([rms(raw('ob:jet_ab'))],8),300))[:N],96)
six('jet-whine',rms(hi(idle,700,3))[:N]+.12*big[:N],80,.8)
save('jet-light',ends(mix(1.7,(pk(raw('ob:ignite',0,1.7)),0,1),(pk(raw('ob:rocket',.2,1.7)),.06,.7)),.002,1.0),80,.95)
bo=raw('ob:boom',.27); two('jet-boom',mix(5.2,(pk(bo),0,1),(pk(raw('ob:distant')),.0,.55)),.017,96)
save('jet-servo',ends(lo(raw('l:50-cc0-sci-fi-sfx/loop_machine_01',.2,.75),2600),.08,.2),64,.5)
# ---- the film of the bomb
rk=[raw('l:75-cc0-breaking-falling-hit-sfx/bfh1_rock_'+n) for n in('breaking_01','breaking_02','breaking_03','falling_01','falling_03','falling_08')]
save('film-snap',ends(mix(1.6,(pk(raw('ob:arty1')),0,1),(pk(raw('ob:expl2')),.0,.8)),.001,.8),72,.8)
qk=mix(6.4,(pk(raw('o:earthquake-and-open-sesame/shake')),0,1),(pk(chain([rms(raw('o:as_r_quake'))],6.2,.5)),0,.75),(pk(rs(raw('o:earthquake-and-open-sesame/shake'),.62)),.2,.6))
for t in np.arange(.2,5,.23): put(qk,pk(rs(lo(rk[R.integers(3)],2600),R.uniform(.5,.75))),t+R.uniform(0,.15),R.uniform(.05,.16)*(1-t/6))
save('film-rattle',ends(qk*np.interp(np.arange(len(qk))/SR,[0,.25,3.5,6.4],[.5,1,.8,0]),.02,1.2),80)
db=np.zeros(int(7.5*SR))
for i in range(120): t=6.2*R.beta(1.05,2.6); put(db,pk(rs(lo(rk[R.integers(len(rk))],3200),R.uniform(.42,.9))),t,R.uniform(.08,.5)*(1-t/7)**1.3)
put(db,pk(ends(raw('ob:expl3',.3),.2,1.5)),0,.35); save('film-debris',ends(db,.002,.6),80)
hum=lo(chain([rms(raw('l:30-cc0-sfx-loops/machine_02')*1.)],2.4,.12),700)
save('film-doors',ends(room(mix(2.8,(pk(rs(raw('ob:clang2'),.55)),0,.7),(pk(hum[:int(1.7*SR)]*np.interp(np.arange(int(1.7*SR))/SR,[0,.2,1.4,1.7],[0,1,1,0])),.12,.45),(pk(ends(raw('ob:hiss',.4,1.9),.2,.6)),.1,.16),(pk(rs(raw('ob:clang1'),.5)),1.75,1),(pk(rs(raw('ob:thud'),.5)),1.75,.7)),.9,2200,.18),.002,.6),80)
save('film-clank',ends(room(mix(1.8,(pk(rs(raw('l:100-CC0-wood-metal-SFX/metal_slam_01'),.7)),0,.8),(pk(rs(raw('ob:clang1'),.72)),.12,1),(pk(rs(raw('ob:thud'),.6)),.13,.7)),.8,2400,.15),.002,.5),72)
hit=mix(8,(pk(raw('ob:blast')),0,1),(pk(raw('ob:expl3')),0,.8),(pk(rs(raw('ob:distant'),.6)),.05,.9),(pk(lo(ends(raw('e:5-156999-C',.1),.8,1.5),300)),1.6,.6),(pk(lo(ends(raw('e:5-156999-B',1.),.8,1.5),260)),3.6,.35)); hit*=np.interp(np.arange(len(hit))/SR,[0,2,5,8],[1,.85,.5,0])
fall=lo(raw('ob:jet_hi',0,2.6),1500); fall=ends(pk(fall)*np.linspace(.05,1,len(fall))**2,.3,.12); q=mix(11,(fall,0,.22),(hit,3.0,1)) # the hit comes three seconds in: slimo-cinema.js, HIT
save('atomic-fx',np.stack([side(q,.012,1500),side(q,.022,1100)]),120,.95)
