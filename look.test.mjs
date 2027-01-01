import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const c=vm.createContext({settings:{}});vm.runInContext(readFileSync(new URL('./slimo-look.js',import.meta.url),'utf8'),c);const L=c.SlimoLook;
const lum=h=>{const f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4;return [.2126,.7152,.0722].reduce((s,k,i)=>s+k*f(parseInt(h.slice(1+i*2,3+i*2),16)),0);},ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
test('every menu theme can be read: words on both plates, dark words on the main button',()=>{
  assert.equal(L.THEMES.length,11);
  for(const [name,a,b,w,m] of L.THEMES){assert.ok(ratio(w,a)>7&&ratio(w,b)>4.5,name+' words');assert.ok(ratio(m,a)>4.5,name+' button');}
});
test('a theme changes plates, words and brass, also inside drawn frames, and leaves health, rarity and black alone',()=>{
  const T=L.THEMES[2];
  for(const own of ['#131d20','#e2b866','#f8f3e7','#11191dc0','rgb(226, 184, 102)','rgba(19, 29, 32, 0.9)','fill=%23141c20'])assert.notEqual(L.recolour(own,T),own,own);
  assert.match(L.recolour('#11191dc0',T),/^#[\da-f]{6}c0$/);assert.match(L.recolour('rgba(19, 29, 32, 0.9)',T),/, 0\.9\)$/);
  for(const keep of ['#ff7a7a','#8ff5d6','#7cc7ff','#b7a4ff','#000','#000000','#ffffff','#2b1d00'])assert.equal(L.recolour(keep,T),keep,keep);
});
