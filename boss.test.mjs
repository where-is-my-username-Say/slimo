import test from 'node:test';import assert from 'node:assert/strict';
import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';import './slimo-meadow-combat.js';import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';import './slimo-bakery.js';import './slimo-legend.js';import './slimo-secrets.js';import './slimo-plays.js';import './slimo-fights.js';import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-ascend.js';import './slimo-beasts.js';import './slimo-realm.js';
const W=globalThis.SlimoWorld,B=globalThis.SlimoBoss,R=globalThis.SlimoRealm;
const dice=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
function arena(land='meadow',level=20,seed=7){
  const players=new Map(),r=new R.Realm(players,dice(seed)),p={id:1,joined:false,ready:true,name:'T',color:0,ranks:{},vx:0,vz:0,kx:0,kz:0,vy:0,air:0,hp:100,en:0,actions:{},attack:'',attackTime:0,duration:0,contactTime:0,dashTime:0,dash:0,stun:0,emote:0,emoteAge:0,aim:0,x:0,z:0,r:0};
  p.hero=R.cleanHero({level});r.prepare(p);p.joined=true;players.set(1,p);const a=W.land(land).arena,m=r.monsters.find(m=>m.rank==='boss'&&m.node.zone===land);Object.assign(p,W.nearestWalkable(a.x+6,a.z,1));p.inputAt=Date.now()+1e9;
  return{r,p,m,go(s,each){for(let t=0;t<s;t+=.05){p.inputAt=Date.now();each?.();r.tick(.05,Date.now());}}};
}
test('every boss of the lands and the castle has a rhythm, a counter and attacks that exist',()=>{
  for(const id of [...Object.values(R.roster).map(l=>l[R.KINDS]),'paladin','elf','champion','ratking','raid']){assert.ok(B.trials[id],id);assert.ok([.2,.3,.4].includes(B.trials[id].share));for(const b of B.trials[id].beats){assert.equal(b.length,3);assert.ok(b[0]>=1.6&&b[1]-b[0]>=.6&&b[2]-b[1]>=.6,id+b);}
    for(const list of B.scripts[id].list){assert.ok(list.includes('trial')&&list.includes('rest'),id);for(const k of list)assert.ok(['trial','rest','ring','charge'].includes(k)||typeof R.Realm.prototype[k]==='function',id+' '+k);}}
  // A fake never comes so close to a real blow that a right slap would count for it.
  for(const[id,t]of Object.entries(B.trials))(t.fake||[]).forEach((f,i)=>f.forEach(q=>assert.ok(t.beats[i].every(b=>Math.abs(b-q)>=.5),id+' '+q)));
});
test('the counter: three good slaps stagger the boss, one bad one costs its share once',()=>{
  for(const good of [true,false]){const{r,p,m,go}=arena();m.state='chase';m.target=1;p.hp=p.maxHp;assert.ok(r.dare(m,p));assert.ok(p.trial);const hp=m.hp,x=p.x;
    p.ix=1;go(1,()=>{});assert.equal(p.x,x,'you stand still');assert.equal(p.hp,p.maxHp);
    if(good){for(let n=0;n<3;n++){r.receive(p,{t:'counter',n,ok:true});go(.4);}assert.ok(m.hp<hp-m.maxHp*.08,'a big hit');assert.ok(m.stun>2);assert.equal(p.trial,null);assert.equal(p.hp,p.maxHp);}
    else{r.receive(p,{t:'counter',n:0,ok:true});r.receive(p,{t:'counter',n:1,ok:false});assert.equal(p.hp,p.maxHp-Math.round(p.maxHp*.2));r.receive(p,{t:'counter',n:2,ok:false});assert.equal(p.hp,p.maxHp-Math.round(p.maxHp*.2),'only once');}}
});
test('a counter nobody answers ends by itself, and one in the wrong order is ignored',()=>{const{r,p,m,go}=arena();m.state='chase';m.target=1;p.hp=p.maxHp;r.dare(m,p);r.receive(p,{t:'counter',n:2,ok:true});assert.equal(p.trial.n,0);go(7);assert.equal(p.trial,null);assert.equal(m.trial,0);});
test('a missed counter can end you when you are weak',()=>{const{r,p,m}=arena('obsidian');m.state='chase';m.target=1;p.hp=p.maxHp*.3;r.dare(m,p);r.receive(p,{t:'counter',n:0,ok:false});assert.equal(p.hp,0);assert.ok(p.respawnAt);});
test('beaten at a boss you wake at its checkpoint, elsewhere in the city',()=>{
  const{r,p,m,go}=arena(),c=W.checkpoints.find(c=>c.zone==='meadow');Object.assign(p,{x:c.x+1,z:c.z});go(.4);assert.equal(p.check,c.id);const a=W.zones[0].arena;Object.assign(p,{x:a.x,z:a.z,hp:1,inv:0});r.wound(p,1e6,m);assert.equal(p.hp,0);go(4);assert.ok(p.hp>0);assert.ok(Math.hypot(p.x-c.x,p.z-c.z)<4,'at the stone');
  Object.assign(p,{x:-200,z:104,hp:1,inv:0});r.wound(p,1e6,m);go(4);assert.ok(W.inTown(p.x,p.z),'another land: the city');
});
test('checkpoints stand free, close to the arena, outside of it',()=>{assert.equal(W.checkpoints.length,16);for(const c of W.checkpoints){assert.ok(W.isPositionWalkable(c.x+Math.sin(c.yaw)*1.9,c.z+Math.cos(c.yaw)*1.9,.9),c.name);if(c.castle)continue;const a=W.land(c.zone).arena,d=Math.hypot(c.x-a.x,c.z-a.z);assert.ok(d>a.r+1.5&&d<a.r+20,c.name+' '+d);}});
test('jumping clears a wave, standing does not',()=>{for(const air of [0,1.2]){const{r,p,m,go}=arena();p.hp=p.maxHp;m.state='idle';r.act=()=>{};Object.assign(p,{x:m.x+6,z:m.z});r.swell(m,m.x,m.z,14);go(1.2,()=>{p.air=air;p.vy=0;p.x=m.x+6;p.z=m.z;});assert.equal(p.hp<p.maxHp,air===0);}});
test('two minutes with every boss: all its attacks happen, nothing breaks, it always finds back',()=>{
  for(const land of Object.keys(R.roster).filter(q=>q!=='dark'))for(const share of [1,.5,.2]){const{r,p,m,go}=arena(land,60,share*100);let won=0;const seen=new Set(),say=r.say.bind(r);r.say=(t,...a)=>{seen.add(t);say(t,...a);};const a=W.land(land).arena;let t=0;
    go(80,()=>{t+=.05;p.hp=p.maxHp=1e7;if(!p.trial){p.x=a.x+Math.sin(t*.5)*6;p.z=a.z+Math.cos(t*.5)*6;}m.hp=m.maxHp*share*.99;if(p.trial&&r.time>p.trial.end-3)r.receive(p,{t:'counter',n:p.trial.n,ok:(won++,true)});assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.z)&&Number.isFinite(p.x));r.takeFx();r.takeMail();});
    assert.ok(won>=3,land+' counters '+won);assert.ok(seen.has('btired'),land);assert.ok(r.swells.length<9&&r.lasers.length<3&&r.snares.length<30);}
});
test('a view with all of it still packs into JSON and tells the page your checkpoint',()=>{const{r,p,m}=arena();p.check=1;m.veil=true;const v=JSON.parse(JSON.stringify(r.view(p)));assert.equal(v.ck,1);assert.ok(v.m.find(q=>q[0]===m.id)[8]&4096);});
test('a boss who beats you again and again gets careless, until you beat him',()=>{
  const{r,p,m,go}=arena('meadow',6);r.act=()=>{};const die=()=>{p.hp=1;p.respawnAt=0;p.inv=0;p.lastHit=0;m.state='chase';m.target=1;Object.assign(p,{x:m.x+2,z:m.z});for(let i=0;i<9&&p.hp>0;i++){p.inv=0;r.wound(p,50,m);}assert.equal(p.hp,0,'he hits');p.hp=p.maxHp;};
  die();assert.equal(r.ease(p,m.kind),0);die();assert.equal(r.ease(p,m.kind),1);assert.ok(r.takeMail().some(q=>q.msg.t==='ease'&&q.msg.kind===m.kind));for(let i=0;i<9;i++)die();assert.equal(r.ease(p,m.kind),4);assert.equal(r.ease(p,'other'),0);
  const hurt=()=>{let sum=0;p.respawnAt=0;for(let i=0;i<60;i++){p.hp=p.maxHp;p.inv=0;Object.assign(p,{x:m.x+2,z:m.z});const h=p.hp;r.wound(p,20,m);sum+=h-p.hp;}return sum;};const soft=hurt(),keep=p.lost;p.lost=null;const hard=hurt();assert.ok(soft<hard*.7&&soft>hard*.5,soft+' '+hard);p.lost=keep;m.hitBy.set(1,m.maxHp);r.slay(m,p);assert.equal(r.ease(p,m.kind),0);
});
