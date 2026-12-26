import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';import './slimo-meadow-combat.js';import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';import './slimo-bakery.js';import './slimo-legend.js';import './slimo-secrets.js';import './slimo-plays.js';import './slimo-fights.js';import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-ascend.js';import './slimo-beasts.js';import './slimo-auto.js'; import './slimo-realm.js';import './slimo-solo.js';
const W=globalThis.SlimoWorld,A=globalThis.SlimoAscend,R=globalThis.SlimoRealm,dice=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
const fused=R.treeIds.filter(id=>R.branches[R.tree[id].branch].needs),parents={titan:['blade','heart'],gale:['storm','slime'],legend:['titan','gale']};
function field(skills={},n=5,rank='normal'){
  const players=new Map(),r=new R.Realm(players,dice(11)),p={id:1,ready:true,name:'T',color:0,ranks:{},actions:{},vx:0,vz:0,kx:0,kz:0,vy:0,air:0,en:0,attack:'',attackTime:0,duration:0,contactTime:0,dashTime:0,dash:0,stun:0,emote:0,emoteAge:0,aim:0,x:0,z:0,r:0,hp:1};p.hero=R.cleanHero({level:40});p.hero.skills=skills;r.prepare(p);p.joined=true;p.inputAt=Date.now()+1e6;players.set(1,p);
  const at=W.nearestWalkable(222,-108,8);Object.assign(p,at);r.camps=[];r.tickLand=()=>{};r.tickEvents=()=>{};const pool=r.monsters.filter(m=>m.node.zone==='meadow'&&m.rank===rank).slice(0,n);r.monsters=pool;const put=()=>pool.forEach((m,i)=>{const a=(i-(n-1)/2)*.35;Object.assign(m,{x:p.x+Math.sin(a)*4,z:p.z+Math.cos(a)*4,state:'chase',target:1,stun:Math.max(m.stun,.2),wind:0});});pool.forEach(m=>{m.maxHp=m.hp=1e6;});put();for(const m of pool)m.node={...m.node,x:m.x,z:m.z};p.aim=0;
  return{r,p,pool,go(s,each){for(let t=0;t<s;t+=.05){p.inputAt=Date.now();each?.();r.tick(.05,Date.now());}}};
}
test('77 skills, five ranks each, every rank says something and is at least as strong',()=>{
  assert.equal(R.LEVELS,250);assert.equal(R.treeIds.length,77);assert.equal(R.MAX_RANK,5);const icons=readFileSync('slimo-land.js','utf8');
  for(const id of R.treeIds){const n=R.tree[id];assert.equal(n.levels.length,5,id);for(const L of n.levels)assert.ok(L.text?.length>1,id);assert.match(icons,new RegExp('\\b'+n.icon+": '"),id+' icon');if(n.active){const sum=L=>(L.power||L.share*100||L.shield*100||1)*(L.n||L.jumps||1)*(L.time||1)/(L.every||1);for(let i=1;i<5;i++)assert.ok(sum(n.levels[i])>sum(n.levels[i-1]),id+' '+i);}}
  let last=0;for(let l=1;l<60;l++){assert.ok(R.xpFor(l)>last,'level '+l);last=R.xpFor(l);}
});
test('fused trees open only with enough points in both parents, and a made-up build cannot skip that',()=>{
  const h={level:60,skills:{}},put=(b,n)=>{for(let i=0;i<n;i++){const id=R.treeIds.find(id=>R.tree[id].branch===b&&!R.blocked(h,id));assert.ok(id,b);h.skills[id]=(h.skills[id]||0)+1;}};
  assert.match(R.blocked(h,'fist'),/Titan opens with 8 points in Blade/);put('blade',8);assert.match(R.blocked(h,'fist'),/Heart/);put('heart',8);assert.equal(R.blocked(h,'fist'),'');assert.notEqual(R.blocked(h,'gust'),'');put('storm',8);put('slime',8);assert.notEqual(R.blocked(h,'starfall'),'');put('titan',6);put('gale',6);assert.equal(R.blocked(h,'starfall'),'');for(const[id,n]of[['starfall',5],['crown',1],['timestop',2],['halo',1],['dawn',5]])for(let i=0;i<n;i++){assert.equal(R.blocked(h,id),'',id);h.skills[id]=(h.skills[id]||0)+1;}assert.ok(R.points(h)>=0);assert.ok(h.skills.dawn>=1,'the last skill can be reached at level 60');
  assert.deepEqual(R.cleanHero(h).skills,h.skills);assert.deepEqual(R.cleanHero({level:60,skills:{starfall:5,dawn:5,fist:5}}).skills,{});
  assert.deepEqual(R.cleanHero({level:30,skills:{spin:3,edge:3,lasso:3}}).skills,{spin:3,edge:3,lasso:3},'old saves stay as they are');
});
test('all skills behind a gate hurt what they should, at every rank, and end',()=>{
  for(const id of fused.filter(id=>R.tree[id].active))for(let rank=1;rank<=5;rank++){const{r,p,pool,go}=field({[id]:rank}),hp=pool.map(m=>m.hp),x=p.x;const got=r.useSkill(p,id,pool[2]);assert.ok(got.ok,id);let beat=0;go(12,()=>{p.hp=p.maxHp;if(id==='shadetwin'&&++beat%12===0)r.strike(p,pool[1+beat%24/12],10,{basic:true});for(const m of pool){m.wind=0;m.cool=9;}});
    const hurt=pool.filter((m,i)=>m.hp<hp[i]).length;assert.ok(hurt>=(['cyclone','dawn','aegis','shadetwin','seedpod','sharkbite','snowroll','waterjet','iceslide'].includes(id)?1:rank>1?2:1),id+' rank '+rank+' hurt '+hurt);assert.ok(!p.gale&&!p.dawn&&!p.aegis&&!p.leap&&!r.twisters.length&&!r.plots.length&&!r.balls.length&&!p.twin&&!p.dusk&&!p.bees,id+' ends');assert.ok(W.isPositionWalkable(p.x,p.z,.3),id);assert.ok(Number.isFinite(p.x));void x;}
});
test('they work on bosses, with nobody there, and do nothing in town',()=>{
  for(const id of fused.filter(id=>R.tree[id].active)){const{r,p,pool,go}=field({[id]:3},1,'boss'),hp=pool[0].hp;pool[0].veil=false;assert.ok(r.useSkill(p,id,pool[0]).ok);go(9,()=>{p.hp=p.maxHp;const m=pool[0];if(p.twin)r.strike(p,m,1,{basic:true});m.state='chase';m.target=1;m.strayed=0;m.beat=9;m.cool=9;m.trick=9;if(!p.leap){m.x=p.x;m.z=p.z+4;}});assert.ok(pool[0].hp<hp,id);
    const e=field({[id]:3},0);assert.ok(e.r.useSkill(e.p,id,null).ok);e.go(9);const t=field({[id]:2},3);Object.assign(t.p,{x:0,z:18});t.r.useSkill(t.p,id,null);t.go(8);assert.ok(t.pool.every(m=>m.hp===m.maxHp),id+' town');}
});
test('the living wall halves blows and hits back, stopped monsters do not act, the gust sends shots home',()=>{
  const plain=field({}),walled=field({aegis:1});for(const f of [plain,walled]){f.r.random=()=>.5;f.p.hp=f.p.maxHp;}walled.r.useSkill(walled.p,'aegis',null);const lose=f=>{const h=f.p.hp;f.p.inv=0;f.r.wound(f.p,60,f.pool[0]);return h-f.p.hp;};const a=lose(plain),b=lose(walled);assert.ok(b<=a*.52+1,a+' '+b);assert.ok(walled.pool.some(m=>m.hp<m.maxHp));
  const s=field({timestop:1});s.r.useSkill(s.p,'timestop',null);assert.ok(s.pool.every(m=>m.frozen>2));
  const g=field({gust:1},0);g.r.shot({id:99,x:g.p.x,z:g.p.z+5},Math.PI,8,10,{});g.r.useSkill(g.p,'gust',{x:g.p.x,z:g.p.z+5});g.go(.3);assert.ok(g.r.shots.every(q=>!q.foe&&q.vz>0));
});
test('the passives: more health, more damage when hurt, every tenth hit, sparks, echo, stars, bolts',()=>{
  assert.ok(field({stone:5}).p.maxHp>field({}).p.maxHp*1.18);assert.ok(field({crown:5}).r.might(field({crown:5}).p)>field({}).r.might(field({}).p)*1.15);const w=field({wrath:5});w.p.hp=w.p.maxHp;const full=w.r.might(w.p);w.p.hp=1;assert.ok(w.r.might(w.p)>full*1.5);
  const seen=(f,type,run)=>{const got=[];const say=f.r.say.bind(f.r);f.r.say=(t,...a)=>{got.push(t);say(t,...a);};run();return got.includes(type);};
  const g=field({giant:1});assert.ok(seen(g,'agiant',()=>{for(let i=0;i<10;i++)g.r.strike(g.p,g.pool[0],10,{basic:true});}));const c=field({conduct:5});assert.ok(seen(c,'bolt',()=>{for(let i=0;i<20;i++){c.pool[0].slow=2;c.r.strike(c.p,c.pool[0],10,{basic:true});}}));
  const t=field({thunderclap:5,spin:1});assert.ok(seen(t,'sky',()=>{t.r.useSkill(t.p,'spin',null);t.go(1);}));let echo=0;for(let i=0;i<60;i++){const e=field({echo:5,spin:1});e.r.random=dice(i*977+5);e.r.useSkill(e.p,'spin',null);if(e.p.cool.spin-e.r.time<1)echo++;}assert.ok(echo>8&&echo<40,'echo '+echo);
  const h=field({halo:1});h.p.en=90;h.r.startMove(h.p,'slap');let star=false;h.go(.6,()=>{star||=h.r.shots.some(q=>q.look==='star');});assert.ok(star);
});
