'use strict';
// "Save your chicken!" The story, as its owner wrote it: what the six lost minds were, what each of them leaves you, the
// key, the tool that mixes two spits, the castle with its four bosses, and both endings.
// Rules and words only: the browser and the Worker both run this file. Loads after slimo-fights.js, before slimo-realm.js.
// Pictures: slimo-story-ui.js and slimo-castle.js. The films: slimo-cinema.js.
globalThis.SlimoStory = (() => {
  const W = globalThis.SlimoWorld, C = W.castle, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // The six who lost their minds, in order. Beating one gives the mind back.
  const minds = [
    { id: 'brigand', land: 'meadow', level: 3, who: 'He was the leader of a village.', says: ['Where... where am I?', 'I remember! I had a village. And a hat!', 'Take this key. It opens... something. I forgot what.'], item: 'key' },
    { id: 'abomination', land: 'hollow', level: 6, who: 'A slime who worked as a soldier.', says: ['Soldier reporting! Why am I so wet?', 'Something ate my thoughts. All of them!', 'Take my fire. A soldier shares.'], item: 'fire' },
    { id: 'necromancer', land: 'lake', level: 8, who: 'A magician. He did shows for small slimes.', says: ['Ta-daa! Oh. No. Where are the children?', 'I only did card tricks, I promise!', 'Here, my best trick: ice. Use it well.'], item: 'ice' },
    { id: 'commander', land: 'ruins', level: 11, who: 'He was the main commander of the city.', says: ['At ease. AT EASE! That means me.', 'I used to protect the city. I am sorry.', 'Half a tool. It can mix two spits. The other half is gone.'], item: 'half' },
    { id: 'mage', land: 'crystals', level: 16, who: 'The main teacher of the magic school.', says: ['Class is... who are you? Where is my class?', 'My head! There was a song in it about numbers.', 'The other half. Put the two together and nothing can stop you.'], item: 'half2' },
    { id: 'warlord', land: 'obsidian', level: 21, who: 'He led the dark city before its new boss came.', says: ['It was MY castle. MY chair!', 'Then HE came. I never saw his face. Only his shadow.', 'Take the black aura. Mix it in. And kick him out.'], item: 'aura' }
  ], items = {
    key: { name: 'Mysterious key', text: 'It must fit a door somewhere.' }, fire: { name: 'Fire spit', text: 'Your spit sets enemies on fire.' }, ice: { name: 'Ice spit', text: 'Your spit slows enemies down.' },
    half: { name: 'Half of a tool', text: 'It could mix fire and ice.' }, half2: { name: 'The other half', text: 'Two halves. Now they need a workbench.' }, tool: { name: 'The spit mixer', text: 'Every spit is fire and ice at once.' }, aura: { name: 'Black aura', text: 'The last thing the mixer needs.' }, boatkey: { name: 'A key that smells of salt', text: 'The warlord hid something on the west shore.' }, final: { name: 'The final spit', text: 'Fire, ice and the black aura in one.' }
  };
  // The castle: its bosses, one for each yard.
  const hall = [
    { id: 'paladin', stage: 'door', who: 'A knight everybody knew to be good.', hello: 'FIGHT. SURVIVE. Nobody passes.', says: ['Oh no. Did I hit you? I never hit anyone!', 'Go. He has something with feathers up there.'] },
    { id: 'elf', stage: 'yard', who: 'The kindest elf slime of the old city.', hello: 'Pretty... things... must... fight!', says: ['My flowers! Who stepped on my flowers? Was it me?', 'The next one is the strongest knight of all. Be careful.'] },
    { id: 'champion', pair: 'butcher', stage: 'hall', who: 'The strongest knight there ever was, and the man who made the best sausages in the city.', hello: 'NONE. HAVE. WON.', hello2: 'You look TENDER.', says: ['You... won? Against both of us?', 'My friend here only wants his shop back. It smelled of sausages.', 'He never touched your chicken. It is a very nice chicken.', 'The one behind that door is huge. We only ever saw his shadow.'] },
    { id: 'ratking', stage: 'throne', who: '', hello: '', says: [] } // Nobody fights in the last room.
  ];
  const BIT = { tool: 10, final: 11, end: 12 }, lands = minds.map(m => m.land), HOUSE = 23, whole = v => Number.isInteger(v) && v > 0;
  // The story part of a save.
  function clean(raw) { const o = raw && typeof raw === 'object' ? raw : {}; return { boat: !!o.boat, seen: [...new Set(Array.isArray(o.seen) ? o.seen.filter(s => typeof s === 'string' && /^[a-z0-9]{1,16}$/.test(s)) : [])].slice(-240), tool: !!o.tool, final: !!o.final && !!o.tool, house: !!o.house, end: ['home', 'stay'].includes(o.end) ? o.end : '' }; }
  // What is done, as one number, for the world. Bits 0 to 5: the minds. 6 to 9: the castle. Then the tool, the final spit, the end.
  function mask(hero) { const b = hero.bosses || {}, s = clean(hero.story); let n = 0; minds.forEach((m, i) => { if (b[m.id] > 0) n |= 1 << i; }); hall.forEach((h, i) => { if (b[h.id] > 0) n |= 64 << i; }); if (s.tool && (n & 24) === 24) n |= 1 << BIT.tool; if (s.final && (n & 63) === 63 && n >> BIT.tool & 1) n |= 1 << BIT.final; if (s.end) n |= 1 << BIT.end; if (s.boat && n >> 5 & 1) n |= 1 << 13; for (const [i, id] of Object.values(globalThis.SlimoSeas?.bosses || {}).entries()) if (b[id] > 0 && i < 15) n |= 1 << 14 + i; /* the last island comes after everything and opens nothing, and a number has no more bits */ return n; }
  const has = (st, bit) => (st >> bit & 1) === 1, freed = (st, land) => has(st, lands.indexOf(land)), spits = st => has(st, BIT.final) ? 'final' : has(st, BIT.tool) ? 'both' : has(st, 1) && has(st, 2) ? 'turns' : has(st, 1) ? 'fire' : has(st, 2) ? 'ice' : '';
  // How deep into the castle you may go: 0 stops you at the black fog.
  const depth = st => !has(st, BIT.final) ? 0 : !has(st, 6) ? 1 : !has(st, 7) ? 2 : !has(st, 8) ? 3 : 4;
  // The next thing to do. ready is false while you should first get stronger.
  function next(hero) {
    const st = mask(hero), s = clean(hero.story), L = hero.level || 1; for (const [i, m] of minds.entries()) { if (i === 5 && has(st, 3) && has(st, 4) && !s.tool) break; if (!has(st, i)) return { k: 'mind', i, id: m.id, land: m.land, level: m.level, ready: L >= m.level }; }
    if (!s.tool) return { k: 'bench', ready: true }; if (!s.final) return { k: 'mix', ready: true }; for (const [i, h] of hall.entries()) if (!has(st, 6 + i)) return { k: 'castle', i, id: h.id, level: 55 + i, ready: L >= 55 + i }; return s.end ? { k: 'done', ready: false } : { k: 'end', ready: true };
  }
  const kinds = M => ({ paladin: M('Knight of the Door', 1.5, 1.25, 1.1, 5.2, 'boss', 3.2, 1.9, 0xc8d4ea), elf: M('The Lost Elf', 1.2, 1.2, 1.1, 5.8, 'boss', 3, 1.7, 0x7fe0a0), champion: M('The Strongest Knight', 1.75, 1.9, 1.35, 5.8, 'boss', 3.6, 1.5, 0xffc93c), ratking: M('The Dark Lord', 2.6, 1.4, 1.2, 4.4, 'boss', 4.2, 1.9, 0x3a1c58), ratling: M('Just a rat', .55, .8, 1, 8.4, 'boss', 1.8, 1, 0xb9a89c) });
  const moves = { paladin: ['charge', 'lanes', 'ring'], elf: ['rain', 'twin', 'knives'], champion: ['charge', 'lanes', 'volley'], ratking: ['rain', 'lanes', 'twin'], ratling: ['charge', 'knives', 'puddles'] };

  function extend(Realm, { tiers }) {
    return class extends Realm {
      constructor(...a) { super(...a); this.helpers = new Map(); this.hallAt = 0; }
      prepare(p) { super.prepare(p); p.turn = 0; return p; }
      st(p) { return p.hero.st || 0; }
      ring(m) { if (m.hall) { const s = C.stages[m.hall - 1]; return { x: s.x, z: s.z, r: s.r }; } return super.ring(m); }
      // ---- the castle
      tickHall(people) {
        if (this.time < this.hallAt) return; this.hallAt = this.time + .5; for (const [i, s] of C.stages.entries()) {
          const here = people.filter(p => this.alive(p) && far(p, s) < s.r + 16), want = here.some(p => depth(this.st(p)) >= i + 1 && !has(this.st(p), 6 + i)) || i < 3 && (this.backAt?.[i] || 0) < this.time && here.some(p => has(this.st(p), 9) && far(p, s) < s.r) /* once the chicken is safe they fight again, for fun */, m = this.monsters.find(m => m.hall === i + 1 && m.hp > 0);
          if (m && !here.length && m.state !== 'chase') { this.monsters = this.monsters.filter(o => o !== m && o.summoned !== m.id); continue; } if (m || !want) continue;
if (i === 3) { for (const p of here) if (depth(this.st(p)) >= 4 && !has(this.st(p), 9) && far(p, s) < s.r - 2.5) { p.hero.st = this.st(p) | 64 << 3; p.inv = Math.max(p.inv || 0, 4); this.tell(p, { t: 'story', s: 'squish' }); for (let k = 0; k < 3; k++) this.giveGear(p, { x: p.x, z: p.z, zone: 'dark' }, 12, 'boss', 3); } continue; }
          const add = (id, part, dt, hard) => { const at = C.at(s.s + part, dt), b = this.add(id, at.x, at.z, 12, 'boss', 'dark', { hall: i + 1 }); b.r = C.yaw + Math.PI; b.maxHp = b.hp = Math.round(b.hp * hard); b.atk *= [.9, .95, .85][i]; return b; }, b = add(hall[i].id, hall[i].pair ? 5 : 0, hall[i].pair ? -5.5 : 0, [1.05, 1.1, 1.25][i]), b2 = hall[i].pair && add(hall[i].pair, 5, 5.5, 1.45); this.say('hallboss', s.x, s.z, { n: i, m: b.id, ...(b2 ? { b: b2.id } : {}) });
        }
      }
      // A gate holds you until its time has come. You can always walk back out.
      tickGate(p) {
        const q = C.along(p.x, p.z); if (q.s < 272 || q.s > 440 || Math.abs(q.t) > 24) return; const d = depth(this.st(p)), stop = d > 3 ? 999 : C.gates[d]; if (q.s <= stop - 1.2 || q.s > stop + 30) return; const at = C.at(stop - 1.25, Math.max(-3.2, Math.min(3.2, q.t))); p.x = at.x; p.z = at.z; p.kx *= .2; p.kz *= .2; if ((p.gateAt || 0) < this.time) { p.gateAt = this.time + 3; this.tell(p, { t: 'story', s: 'gate', n: d }); }
      }
      strike(p, m, power, o = {}) { const hit = super.strike(p, m, power, o); if (hit && o.spit && m.hp > 0) this.soak(p, m, power, o.heavy); return hit; }
      slay(m, by) { const mind = [...minds, ...hall].find(q => q.id === m.kind); const near = mind && m.rank === 'boss' && !m.raid ? [...m.hitBy].filter(q => q[1] >= m.maxHp * .04).map(q => this.players.get(q[0])).filter(p => p?.joined) : []; super.slay(m, by); if (m.hall) (this.backAt ||= {})[m.hall - 1] = this.time + 120; const n = hall.findIndex(h => h.id === mind?.id); if (n >= 0) for (const p of near) p.hero.st = this.st(p) | 64 << n; for (const p of near) this.tell(p, { t: 'story', s: 'mind', id: mind.id, x: +m.x.toFixed(1), z: +m.z.toFixed(1) }); }
      // ---- what your spit carries
      spawnBullet(p, angle, damage, extra = {}) { if (p.joined && !W.inTown(p.x, p.z) && !W.insideRing(p.x, p.z)) { const s = spits(this.st(p)); if (s) { const fire = s === 'fire' || s === 'both' || s === 'final' || s === 'turns' && p.turn++ % 2 === 0, ice = s === 'ice' || s === 'both' || s === 'final' || s === 'turns' && !fire; p.wet = { fire, ice, dark: s === 'final' }; const n = this.bullets.length, r = super.spawnBullet(p, angle, damage * (s === 'final' ? 1.25 : 1), extra); for (const q of this.bullets.slice(n)) { q.wet = p.wet; q.fire = fire ? 2 : 0; q.frost = ice ? 2 : 0; } return r; } } return super.spawnBullet(p, angle, damage, extra); }
      soak(p, m, power, heavy) {
        const w = p.wet || {}; if (!spits(this.st(p))) return; if (w.ice) { if (heavy && m.rank === 'normal') m.frozen = Math.max(m.frozen, 1.1); m.slow = Math.max(m.slow, m.rank === 'boss' ? 1.2 : 2.4); this.say('icespit', m.x, m.z, { m: m.id }); }
        if (w.fire) { this.say('firespit', m.x, m.z, { m: m.id }); for (const t of [.5, 1, 1.5]) this.after(t, () => { if (m.hp > 0 && p.joined) this.strike(p, m, power * .22, { el: 'Fire', push: 0 }); }); }
        if (w.dark) { this.say('darkspit', m.x, m.z, { m: m.id, r: heavy ? 4 : 2.8 }); for (const o of this.near(m.x, m.z, heavy ? 4 : 2.8)) if (o !== m) this.strike(p, o, power * .5, { el: 'Void', push: 5, stun: .2 }); }
      }
      // ---- after the end: the slimes you freed walk with you and clear the lands
      tickFriends(p, dt) {
        if (!has(this.st(p), BIT.end) || !this.out(p) || C.near(p.x, p.z)) { this.helpers.delete(p.id); return; } let list = this.helpers.get(p.id); if (!list) this.helpers.set(p.id, list = [0, 1, 2].map(i => { const at = W.nearestWalkable(p.x + Math.sin(i * 2.1) * 3, p.z + Math.cos(i * 2.1) * 3, .5); return { id: i, x: at.x, z: at.z, r: 0, next: 0, hit: 0 }; }));
        const foes = this.near(p.x, p.z, 17).filter(m => m.rank !== 'boss' && m.hp > 0 && m.kind !== 'golden' && m.kind !== 'mimic' && m.kind !== 'target'); for (const f of list) {
          if (far(f, p) > 34) { const at = W.nearestWalkable(p.x - Math.sin(p.r) * 3 + f.id - 1, p.z - Math.cos(p.r) * 3, .5); f.x = at.x; f.z = at.z; } const m = foes.slice().sort((a, b) => far(a, f) - far(b, f))[f.id % Math.max(1, Math.min(foes.length, 2))], a0 = f.id * 2.09 + this.time * .1, goal = m || { x: p.x + Math.sin(a0) * 3.2, z: p.z + Math.cos(a0) * 3.2 }, d = far(goal, f), reach = m ? m.size + .9 : .8; f.r = d > .3 ? Math.atan2(goal.x - f.x, goal.z - f.z) : f.r;
          if (d > reach) { const v = Math.min(d - reach * .9, (m ? 8 : Math.min(9, 3 + d)) * dt), x = f.x + Math.sin(f.r) * v, z = f.z + Math.cos(f.r) * v, at = W.isPositionWalkable(x, z, .5) ? { x, z } : W.nearestWalkable(x, z, .5); f.x = at.x; f.z = at.z; } else if (m && this.time > f.next) { f.next = this.time + 1.1; f.hit = this.time; this.say('friendhit', m.x, m.z, { f: f.id, i: p.id }); this.strike(p, m, 12, { push: 4, stun: .15, friend: true }); }
        }
      }
      tickHero(p, dt) { super.tickHero(p, dt); if (this.alive(p)) { this.tickGate(p); this.tickFriends(p, dt); } }
      tick(dt, now) { super.tick(dt, now); if (dt > 0) { const people = [...this.players.values()].filter(p => p.joined); this.tickHall(people); for (const id of this.helpers.keys()) if (!this.players.has(id)) this.helpers.delete(id); } }
      view(p) { const v = super.view(p), f = n => Math.round(n * 100) / 100, list = [...this.helpers].flatMap(([id, l]) => l.filter(q => far(q, p) < 60).map(q => [id * 10 + q.id, f(q.x), f(q.z), f(q.r), this.time - q.hit < .3 ? 1 : 0])); if (list.length) v.fr = list; return v; }
      // Both endings take you home, whatever is going on.
      receive(p, m) { if (m.t !== 'story') return super.receive(p, m); if (m.do === 'home' && has(this.st(p), 9) && this.alive(p)) { p.lastHit = -99; super.travel(p, 'town'); } return true; }
      travel(p, to) { if (to === 'castle') { if (depth(this.st(p)) < 1 || !(p.hero.isles || []).includes('dark') || this.time - (p.lastHit ?? -10) < 4) return this.tell(p, { t: 'nope', why: depth(this.st(p)) < 1 || !(p.hero.isles || []).includes('dark') ? 'The black fog still closes the castle.' : 'Not while you are fighting.' }); const at = C.at(270); Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, r: C.yaw }); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: C.yaw }); return; } super.travel(p, to); }
    };
  }
  return Object.freeze({ minds, hall, items, lands, BIT, HOUSE, clean, mask, has, freed, spits, depth, next, kinds, moves, extend });
})();
