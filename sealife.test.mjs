import test from 'node:test';import assert from 'node:assert/strict';
await import('./slimo-isles.js');await import('./slimo-world.js');await import('./slimo-sealife.js');
const L=globalThis.SlimoSeaLife,W=globalThis.SlimoWorld,I=globalThis.SlimoIsles;
test('ships sail their round for an hour and never touch land or each other for long',()=>{
  const list=L.FLEET.map((_,i)=>L.make(i));let close=0;const far=list.map(()=>0);
  for(let t=0;t<3600;t+=.1)for(const s of list){L.step(s,.1,list.filter(o=>o!==s).map(o=>({x:o.x,z:o.z,r:8})));assert.ok(W.sea.atSea(s.x,s.z),s.id+' '+s.n+' at '+(s.x|0)+','+(s.z|0)+' after '+(t|0));assert.ok(!I.isleAt(s.x,s.z,2));assert.ok(Math.max(Math.abs(s.x),Math.abs(s.z))<I.EDGE);far[s.n]=Math.max(far[s.n],Math.hypot(s.x-L.make(s.n).x,s.z-L.make(s.n).z)*(Math.random()<.002?1:0));for(const o of list)if(o!==s&&Math.hypot(o.x-s.x,o.z-s.z)<5)close++;}
  assert.ok(close<600,'too close '+close);for(const s of list)if(!s.home)assert.ok(far[s.n]>250,s.id+' goes somewhere '+far[s.n]);
});
test('crates drift by when you sail, and sailing over one pays once',async()=>{
  const src=(await import('node:fs')).readFileSync(new URL('./slimo-seas.js',import.meta.url),'utf8');const body=src.slice(src.indexOf('drift(p, sea) {')+'drift(p, sea) {'.length);let depth=1,i=0;for(;depth;i++){if(body[i]==='{')depth++;if(body[i]==='}')depth--;}
  const run=new Function('W','I','far','p','sea',body.slice(0,i-1)),mail=[];let t=0;const self={get time(){return t;},uid:1,random:Math.random,tell:(p,m)=>mail.push(m)},p={x:0,z:470,vx:12,vz:0,hero:{level:20}};
  for(;t<400;t+=.05){p.x+=p.vx*.05;if(p.x>120)p.x=-120;const f=p.flot?.[0];if(f)Object.assign(p,{x:p.x+Math.sign(f.x-p.x)*.8,z:p.z+Math.sign(f.z-p.z)*.8});run.call(self,W,I,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),p,true);}
  const got=mail.filter(m=>m.s==='got'),made=mail.filter(m=>m.s==='new');assert.ok(got.length>3,'got '+got.length);assert.equal(new Set(got.map(m=>m.id)).size,got.length);for(const m of got)assert.ok(m.coins>10&&m.coins<900);assert.ok(made.every(m=>W.sea.atSea(m.x,m.z)));
});
