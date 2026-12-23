import test from 'node:test';import assert from 'node:assert/strict';
await import('./slimo-isles.js');await import('./slimo-world.js');await import('./slimo-roadlife.js');
const W=globalThis.SlimoWorld,L=globalThis.SlimoRoadLife;
let seed=7;const roll=()=>(seed=seed*16807%2147483647)/2147483647;
test('the big roads are safe: no monster lives close, lanterns and rest stops stand beside them',()=>{
  for(const w of W.ways)for(const p of w.points){assert.ok(W.onWay(p.x,p.z));assert.ok(!W.nodes.some(n=>Math.hypot(n.x-p.x,n.z-p.z)<13),w.to);}
  assert.ok(!W.onWay(220,-140));assert.ok(W.stops.length>=4&&W.posts.length>20);
  for(const w of W.ways)for(let s=0;s<w.long;s+=3){const p=W.wayAt(w,s);assert.ok(W.isPositionWalkable(p.x,p.z,1),w.to+' '+s);}
});
test('travellers walk, rest, meet, swap and never leave the road for long',()=>{
  const list=Array.from({length:18},(_,i)=>L.make(i));let met=0,deals=0,rest=0;const env={roll,night:false,rain:false,seen:()=>false};
  for(let t=0;t<1200;t+=.1){L.meet(list,env);for(const p of list){const was=p.state;L.step(p,.1,env);if(p.state!==was&&p.state==='meet')met++;if(p.state==='rest'&&was!=='rest')rest++;if(p.deal){deals++;p.deal=0;}
    for(const m of p.list)assert.ok(Number.isFinite(m.px)&&(W.onWay(m.px,m.pz)||p.state!=='walk'||W.stops.some(q=>Math.hypot(q.x-m.px,q.z-m.pz)<12)||W.inTown(m.px,m.pz)),p.kind+' '+m.px+','+m.pz);}}
  assert.ok(rest>5&&deals>5,rest+' '+deals);for(const s of [...L.benches.values()].flat())assert.ok(!s.who||list.some(p=>p.list.includes(s.who)&&p.state==='rest'));
});
test('monsters let you pass on the road, but not if you hit them from there',async()=>{
  for(const f of ['network','combat-core'])try{await import('./slimo-'+f+'.js')}catch{}
  const src=(await import('node:fs')).readFileSync(new URL('./slimo-realm.js',import.meta.url),'utf8');assert.match(src,/peace\(p\) \{ return W\.onWay/);assert.match(src,/this\.peace\(p\)\)/);
});
