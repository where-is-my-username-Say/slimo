# The owner listened to all 192 sounds on 27 December 2026 and marked 76 bad. What stands here takes the place of the old mix in make-sounds.py.
# Rule learned from his notes: one clean recording, hardly touched. No shimmer or thumb piano ("crystal"), no stones that ring, no wet layer under a hit
# ("water balloon"), no bass that slides down ("bow"). l: o: g: ob: e: name CC0 libraries, see sound-library.py.
import importlib,os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(globals().get('__file__','.')))); srcx=importlib.import_module('sound-library')
def raw(n):
    if n[:2] in('l:','o:','g:','e:') or n[:3]=='ob:': return srcx.raw(n)
    return raw0(n)
WS='l:40-cc0-water-splash-slime-sfx/'; MUD='l:25-CC0-mud-sfx/mud_'; BF='l:75-cc0-breaking-falling-hit-sfx/bfh1_'; PU='o:qubodupPunch/qubodupPunch0'
low1=lambda g,hz=52,d=.3,k=11: modes(hz,d,[(1,1,k)],g)
# hits
cue('smack',.95,6,lambda i:[L('g:slap-1',1,r(i,.92,1.18),hp=160),L(PU+'%d'%(i%5+1),.75,r(i,.95,1.2))],drive=.5)
cue('smack!',1.2,4,lambda i:[L('g:slap-1',1,r(i,.72,.84),hp=110),L(PU+'%d'%((1,4,5,3)[i]),1,.82),L('impact-heavy-hard',.45,.9),low1(.5)],drive=.9,room=.10)
cue('tap',.36,4,lambda i:[L('impactSoft_medium_00%d'%i,.8,1.15),L('foley-fabric-touch',.6,r(i,.95,1.15))])
cue('hit',.75,4,lambda i:[L(PU+'%d'%((2,4,1,5)[i]),1,r(i,.9,1.05)),L('impactPunch_heavy_00%d'%i,.55,1)],drive=.4)
cue('bonk',.72,3,lambda i:[L('impactWood_heavy_00%d'%i,1,(.92,1,.85)[i]),L('l:100-cc0-sfx-2/sfx100v2_wood_hit_0%d'%(i+1),.5,.9)],room=.06)
cue('smash',1.0,5,lambda i:[L('ground_slam-%d'%(i+1),1,r(i,.85,1)),L(BF+'breaking_0%d'%((3,2,3,2,3)[i]),.45,r(i,.7,.85),.01,lp=5200),L('l:100-CC0-wood-metal-SFX/wood_falling_0%d'%(i+1),.22,.9,.12),low1(.5)],drive=.7,room=.12)
cue('kapow',1.05,4,lambda i:[L(PU+'%d'%((1,5,4,3)[i]),1,.78),L('ground_slam-2',.6,(.9,1,.82,1.05)[i]),L('g:slap-1',.4,.8,hp=200),low1(.6,50,.4,8)],drive=1.0,room=.12)
cue('ko',1.15,3,lambda i:[L(PU+'%d'%((1,4,5)[i]),1,.66),L('cinematic-slam-big',.6,1,d=1.1,out=.8),L('impactSoft_heavy_00%d'%i,.6,.75,.30)],drive=.7,room=.14)
cue('low',.75,2,lambda i:[L('drum-5',1,(.9,.8)[i]),modes((41,37)[i],1.1,[(1,1,3),(2,.25,5)],.6)],room=.16)
cue('bite',.62,3,lambda i:[L('chop_food-1',1,(.85,.95,.78)[i]),L(BF+'wood_breaking_03',.35,(.8,.9,.75)[i],.0,lp=6000),L(PU+'2',.35,1.3)])
# skills
cue('splat',.72,5,lambda i:[L(WS+('slime_04','slime_16','splash_09','splash_10','slime_16')[i],1,(.9,.85,.9,.85,1.05)[i],lp=6000),L(sm(i),.45,1.1)])
crk=lambda i,p,g=1,at=0: L('electric-1',g,p,at,s=(.42,1.55,2.6,3.3)[i],d=.28,out=.2,inn=.002)
cue('bolt',1.05,3,lambda i:[crk(i,1,1),crk((i+1)%4,.8,.7,.06),L('whip-1',.6,1,d=.3,out=.2),L('e:3-144891-B',.75,1.15,.02,s=.86,d=1.7,out=1.3,hp=120)],drive=.7)
cue('meteor',1.15,3,lambda i:[L(('ob:expl3','ob:expl1','ob:arty2')[i],1,(.8,.8,.85)[i],d=1.9,out=1.3),L(BF+'rock_breaking_01',.55,.55,.02),L(BF+'rock_falling_0%d'%((1,3,8)[i]),.25,.6,.35),L('g:campfire-3',.16,.9,.05,d=1.4,hp=500,out=1)],drive=.9)
cue('spike',.70,3,lambda i:[L(BF+'rock_breaking_01',1,(.62,.7,.56)[i],d=.8,out=.5,lp=5200),L('ground_slam-%d'%(i+1),.7,1.2),L(MUD+'19',.3,.8,.02)],drive=.4)
cue('laser',.6,3,lambda i:[L('laserLarge_00%d'%i,1,(1,.94,1.05)[i]),L('l:weapons/laser_strong_fire',.8,(1,.92,1.08)[i]),L('l:weapons/electrobolt_strong',.35,1.1,hp=500,d=.5,out=.35)],drive=.3)
cue('hole',.70,2,lambda i:[L('reverse-whoosh-long-strong' if 'reverse-whoosh-long-strong' in P else 'reverse-whoosh-medium-strong',.8,(.60,.54)[i],lp=1500),L('ob:distant',.9,(.62,.56)[i],.35,d=1.7,out=1.3,inn=.25,lp=500),L('wind-4',.35,.5,0,s=4,d=1.6,inn=.4,out=.9,lp=900)],room=.10)
cue('slow',.5,1,lambda i:[L('whoosh-slow-medium',1,.48,lp=2200),L('drum-5',.55,.62,.05),L('heartbeat-1',.6,.7,.42,s=.30,d=.5,out=.2)],room=.12)
cue('puff',.36,3,lambda i:[L('l:100-cc0-sfx-2/sfx100v2_air_03',.7,(.62,.7,.56)[i],lp=4200),L('foley-fabric-touch',.7,(.8,.9,.72)[i]),L('whoosh-fast-soft',.5,.8,lp=3000)])
# how a slime moves: round, soft drops of a thick thing, nothing sharp, no feet
cue('jump',.36,4,lambda i:[L(MUD+'11',1,(1.15,1.28,1.05,1.36)[i],lp=2600),L('whoosh-fast-soft',.35,(1,1.1,.92,1.2)[i],.02)])
cue('landing',.50,5,lambda i:[L(MUD+('18','19','18','19','18')[i],.8,(1,.9,1.1,1.0,.92)[i],lp=1900),L(sh(i),.8,1)]); c['bounce']=c['landing']
cue('step',.16,5,lambda i:[L((MUD+'11',WS+'slime_16',WS+'splash_09',MUD+'11',WS+'slime_16')[i],1,(1.5,1.3,1.35,1.7,1.5)[i],lp=2400),L(sm(i),.35,1.2)])
cue('stomp',.95,3,lambda i:[L('o:qubodupImpact/qubodupImpactStone',.8,(.55,.6,.5)[i],lp=2600),L('ground_slam-4',.8,(.8,.86,.75)[i]),L(sh(i),.7,.65),low1(.7,44,.5,7)],drive=.5,room=.08)
cue('squish',.38,5,lambda i:[L(MUD+('18','11','19','18','11')[i],1,(1.25,.9,1.2,1.4,1.05)[i],lp=1700)])
cue('flap',.40,3,lambda i:[L('cloth%d'%(i+1),1,(.55,.6,.5)[i],0,d=.22,lp=1800,out=.1),L('whoosh-fast-soft',.8,.62,0,lp=1200),L('cloth%d'%(i+2),.8,(.58,.63,.53)[i],.27,d=.22,lp=1800,out=.1),L('whoosh-fast-soft',.65,.66,.27,lp=1200)])
cue('splash',.66,5,lambda i:[L(('ob:splash','e:3-164593-A','ob:splash','e:3-164594-A','ob:splash')[i],1,(1,1,.82,.9,1.15)[i],d=(1.5,.7,1.5,.8,1.3)[i],out=.4)])
cue('spout',.6,2,lambda i:[L('ob:splash',.9,(.62,.7)[i],.12),L('ob:hiss',.55,(.8,.9)[i],0,d=1.5,inn=.12,out=.9,lp=5000),L('l:'+'40-cc0-water-splash-slime-sfx/splash_09',.6,.6)])
# buttons and prizes: wood bars, drums, a soft chord
cue('tick',.20,3,lambda i:[L('ob:click',.8,(.9,1,.95)[i],lp=6500)])
cue('coin',.42,4,lambda i:[L(('l:80-CC0-RPG-SFX/item_coins_01','l:80-CC0-RPG-SFX/item_coins_03','l:80-CC0-RPG-SFX/item_coins_02','l:80-CC0-RPG-SFX/item_coins_01')[i],1,(1,.95,1,.9)[i],lp=9000)])
cue('heal',.50,2,lambda i:[pad(N['C4'],.8,0,1.2),pad(N[('E4','F4')[i]] if 'F4' in N or i==0 else N['E4'],.7,.08,1.2),pad(N['G4'],.7,.16,1.2),L('breath-1',.22,.8,.05,lp=2500)],room=.1)
cue('charged',.36,2,lambda i:[mar(N[('G4','A4')[i]],.8,0,.35),mar(N[('C5','D5')[i]],.9,.08,.5)])
cue('ready',.48,1,lambda i:[L('drum-3',.9,1),L('drum-2',.5,1,.16),pad(N['C4'],.5,.0,.9),pad(N['G4'],.4,.0,.9)],room=.1)
cue('upgrade',.60,2,lambda i:[L('drum-2',.7,1),mar(N[('C4','D4')[i]] if ('D4' in N or i==0) else N['C4'],.7,0,.4),mar(N['G4'],.8,.08,.5),pad(N['C4'],.45,.05,.6)])
cue('levelup',.85,1,lambda i:[L('drum-2',.5,1),mar(N['G4'],.7,0,.5),mar(N['C5'],.75,.11,.5),mar(N['G5'],.85,.24,.9),L('drum-3',.9,1,.24),pad(N['C4'],.6,.22,1.2),pad(N['G4'],.45,.22,1.2),pad(N['E4'],.4,.22,1.2)],big=.08)
cue('bell',.6,1,lambda i:[L('ob:bell2',1,.92),L('ob:bell1',.7,.92,1.15)],big=.05)
cue('pull',.42,1,lambda i:[L('whoosh-fast-soft',.8,.7,lp=3500),pad(N['C4'],.5,.05,.5)])
cue('membrane',.46,1,lambda i:[L(MUD+'11',.8,.9,lp=1500),pad(N['G4'],.55,.02,.6)])
# town and beasts
cue('cluck',.42,6,lambda i:[(L('chicken-1',1,(1,1.1)[i%2],s=.16,d=.14,out=.04),L('chicken-1',1,1.05,s=.36,d=.2,out=.05),L('chicken-2',.9,1.05,s=.18,d=.55,out=.08),L('chicken-1',1,.93,s=.16,d=.14,out=.04),L('chicken-2',.9,1.1,s=.66,d=.16,out=.04),L('chicken-1',1,1.15,s=.16,d=.13,out=.04))[i]]+([L('chicken-1',.8,1.2,.17,s=.16,d=.13,out=.04)] if i in(0,5) else []),room=.05)
cue('cheep',.26,6,lambda i:[L('o:bird-chirping-sounds/birdchirping071414',g,p*(.70,.74,.67,.72,.76,.69)[i],at,s=2.074,d=.112,inn=.006,out=.03,hp=2400) for g,p,at in ((1,1,0),(.85,1.06,.21),(.95,.97,.40))[:(3,2,2,3,1,1)[i]]],room=.05)   # Pip, the chick
cue('creak',.40,4,lambda i:[L(('e:5-191497-A','e:2-91912-B','e:5-191497-A','e:2-91912-B')[i],1,(.9,.85,.8,.95)[i],s=(.05,.40,3.0,2.05)[i],d=(.75,.45,.8,.75)[i],inn=.04,out=.3,lp=2600)])
# films
cue('film-charged',.50,1,lambda i:[pad(N['C4'],.7,0,2.2),pad(N['G4'],.6,.15,2.1),pad(N['E4'],.45,.35,2.0),L('riser-2s-soft',.35,.9,lp=2200)],big=.12)
cue('film-sweep',.28,2,lambda i:[L(('whoosh-slow-soft','whoosh-slow-medium')[i],1,(.75,.7)[i],inn=.15,lp=3200)])
cue('film-step',.24,5,lambda i:[L((MUD+'11',WS+'slime_16',MUD+'18',MUD+'11',WS+'splash_09')[i],1,(1.3,1.15,1.35,1.5,1.2)[i],lp=2400),L(sm(i),.4,1.1)],room=.08)
# the jet and the war ships
cue('jet-gun',.85,4,lambda i:[L(('ob:gun_big','l:weapons/machinegun_fire','ob:gun_big','ob:autocan')[i],1,(1.1,1.15,1.2,1.1)[i],d=.20,out=.12),L('gunshot-3',.35,.9,d=.14,out=.1)],drive=.8)
cue('jet-missile',1.0,2,lambda i:[L('ob:ignite',.8,(1,.93)[i],d=2.6,out=1.8),L('ob:rocket',.9,(1.05,.98)[i],.05,s=.2,d=2.6,inn=.05,out=2.0),L('ob:launch',.5,1,d=1.6,out=1.0)],drive=.5)
cue('jet-blast',1.35,3,lambda i:[L(('ob:blast','ob:expl3','ob:cannon1')[i],1,(1,.9,.85)[i],d=3.6,out=2.4),L('ob:expl1',.7,(.9,1,.95)[i]),L('ob:expl2',.35,.8),L(BF+'rock_falling_03',.12,.6,.5)],drive=.9,tail=3.8)
cue('jet-rail',1.25,2,lambda i:[crk(i,1.2,1),crk(i+1,.9,.8,.05),L('ob:arty2',1,1.1,.01,d=1.8,out=1.2),L('l:weapons/electrobolt_strong',.6,.8,hp=150)],drive=.9,tail=2.2)
cue('jet-barrier',1.15,1,lambda i:[L('ob:boom',1,1,s=.28,d=3.4,out=2.4),L('ob:distant',.5,1,d=2.2,out=1.6)],drive=.6)
cue('jet-empty',.30,2,lambda i:[L('ob:click',.9,(.62,.7)[i]),L('o:residue-sfx/emptyclip',.6,1)])
cue('ship-gun',1.1,3,lambda i:[L(('ob:cannon1','ob:cannon2','ob:arty2')[i],1,(1,.95,.9)[i],d=2.0,out=1.3)],drive=.7,tail=2.1)
cue('ship-clank',.8,3,lambda i:[L('ob:clang%d'%((1,2,1)[i]),1,(.62,.58,.54)[i]),L('l:100-CC0-wood-metal-SFX/metal_slam_01',.7,(.62,.7,.56)[i]),L('ob:thud',.5,.6)],big=.08)
cue('armour',.42,3,lambda i:[L(('ob:ping1','ob:ricochet','ob:ping2')[i],1,(.9,1,.85)[i]),L('impactMetal_heavy_00%d'%i,.4,.9)])
