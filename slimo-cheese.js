'use strict';
// The Cheese Machine: the first big boss, on the meadow outside the west gate, for heroes of about level 5. Somebody in a black cloak built it out of what he
// took from the market, and he drives it. It has four coats of health: at each quarter something falls off for good, and at the end it wants one last slap.
// Rules only: the browser and the Worker both run this file. Loads after slimo-farboss.js and before slimo-boss.js, which plays its attacks in order.
// Pictures: slimo-cheese-ui.js. Body: sculpt/make-cheese.mjs. How it moves: slimo-cheese-moves.js.
globalThis.SlimoCheese = (() => {
  const KIND = 'cheesemachine', S = Math.sin, C = Math.cos, TAU = Math.PI * 2, hyp = Math.hypot, r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3);
  const AT = { x: -124, z: -20, r: 14 }, BOSS = { name: 'The Cheese Machine', level: 5, hp: 3600, atk: 13, def: 4, tier: 1 }, WAKE = 34, FROM = 3, AGAIN = 90, LAST = 7;
  const kinds = { [KIND]: { name: BOSS.name, size: 1.9, hp: 1, atk: 1, speed: 3.0, move: 'boss', range: 4.6, every: 2.2, color: 0xf6c445 } }, moves = { [KIND]: ['rollover'] };
  const LONG = { rollover: 2.9, cheeserain: 2.4, wheelsoff: 2.4, steamblow: 2.4, wobble: 3.4, potthrow: 2.0 }, trials = { [KIND]: { share: .15, name: 'Three Hot Pans', beats: [[1.9, 3.1, 4.3], [2.0, 3.2, 4.3]] } };
  const scripts = { [KIND]: { gap: 1.9, list: [['rollover', 'rest', 'cheeserain', 'trial', 'rollover', 'rest'], ['steamblow', 'rollover', 'rest', 'cheeserain', 'trial', 'potthrow', 'rest'], ['wobble', 'wheelsoff', 'rest', 'potthrow', 'trial', 'rollover', 'rest', 'cheeserain', 'steamblow', 'rest']] } };
  // How many parts are gone: 0 to 3 while it fights, 4 when it only waits for the last slap.
  const partsOf = m => m.last ? 4 : Math.min(3, Math.floor((1 - m.hp / m.maxHp) * 4 + 1e-6));
  function extend(Base) {
    return class extends Base {
      constructor(...a) { super(...a); this.cheeseBack = 0; this.cheeseAt = 0; }
      born(m) { super.born(m); if (m.kind === KIND) Object.assign(m, { maxHp: BOSS.hp, hp: BOSS.hp, atk: BOSS.atk, def: BOSS.def, off: 0, last: 0 }); return m; }
      ring(m) { return m.kind === KIND ? { x: AT.x, z: AT.z, r: AT.r } : super.ring(m); }
      boss(m, t, dt) { const was = m.phase; super.boss(m, t, dt); if (m.kind === KIND && m.phase !== was) this.monsters = this.monsters.filter(o => o.summoned !== m.id); } // It is alone. Whoever drives it has no friends.
      suit(m) { if (m.kind !== KIND) super.suit(m); }
      flags(m) { return super.flags(m) | (m.kind === KIND ? m.off << 21 : 0); }
      tickMonsters(dt) {
        if (this.time > this.cheeseAt) { this.cheeseAt = this.time + .5; if (this.cheeseBack < this.time && !this.monsters.some(m => m.kind === KIND && m.hp > 0) && [...this.players.values()].some(p => p.joined && !p.jet && (p.hero?.level || 1) >= FROM && hyp(p.x - AT.x, p.z - AT.z) < WAKE)) { const m = { id: ++this.uid, summoned: -8, kind: KIND, node: { zone: 'meadow', tier: BOSS.tier, rank: 'boss', x: AT.x, z: AT.z } }; this.born(m); m.r = Math.PI / 2; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); } }
        super.tickMonsters(dt); }
      act(m, dt, people) {
        if (m.kind !== KIND) return super.act(m, dt, people);
        if (m.last) { m.kx = m.kz = 0; m.stun = 0; if (this.time - m.last > LAST) { m.last = 0; m.hp = Math.round(m.maxHp * .05); this.say('chagain', m.x, m.z, { m: m.id }); } return; }
        if (m.state !== 'chase' && m.hp >= m.maxHp) m.off = 0; super.act(m, dt, people); }
      strike(p, m, power, o = {}) {
        if (m.kind !== KIND) return super.strike(p, m, power, o); if (m.last && this.time - m.last < .55) return 0;
        if (!m.last && m.hp <= 1) { this.slay(m, p); return 1; } /* a counter or a skill has left it with its last bit */ const n = super.strike(p, m, power, o); if (m.hp > 0) this.shed4(m); return n; }
      // It never dies from an ordinary blow: it stops, shakes, and waits for the slap that ends it.
      slay(m, by) {
        if (m.kind !== KIND) return super.slay(m, by); if (!m.last) { m.hp = 1; m.last = this.time; m.off = 4; m.wind = 0; m.whirl = 0; m.rooted = this.time + LAST; m.kx = m.kz = 0; this.movers = this.movers.filter(q => q.m !== m); this.say('chlast', m.x, m.z, { m: m.id, t: LAST }); return; }
        this.cheeseBack = this.time + AGAIN; this.movers = this.movers.filter(q => q.m !== m); this.say('chend', m.x, m.z, { m: m.id, i: by.id, a: r3(Math.atan2(m.x - by.x, m.z - by.z)) }); for (const [id, n] of m.hitBy) { const p = this.players.get(id); if (p?.joined && n >= m.maxHp * .04) { this.giveGear(p, { x: m.x, z: m.z, zone: 'meadow' }, BOSS.tier, 'boss', 3); this.tell(p, { t: 'cheese' }); } } super.slay(m, by); }
      shed4(m) { const n = partsOf(m); if (n <= m.off) return; m.off = n; m.stun = Math.max(m.stun || 0, .6); m.beat = Math.max(m.beat || 0, 1.6); this.say('chpart', m.x, m.z, { m: m.id, n }); }
      chWho(m, t) { const p = this.players.get(m.target); return p && this.alive(p) ? p : t; }
      chIn(x, z, l = AT.r - 1.6) { const d = hyp(x - AT.x, z - AT.z); return d <= l ? { x, z } : { x: AT.x + (x - AT.x) / d * l, z: AT.z + (z - AT.z) / d * l }; }
      // It backs up, whistles, and rolls over everything in a straight line. Then it needs a moment.
      rollover(m, t) { const n = m.phase > 1 ? 2 : 1, one = 1.9; m.cool = Math.max(m.cool, n * one + 1); for (let i = 0; i < n; i++) this.later1(m, .05 + i * one, () => { const p = this.chWho(m, t), a = this.face(m, p), L = Math.max(7, hyp(p.x - m.x, p.z - m.z) + 4), end = this.chIn(m.x + S(a) * L, m.z + C(a) * L), long = Math.max(3, hyp(end.x - m.x, end.z - m.z)); m.rooted = this.time + 1.75; this.say('chroll', m.x, m.z, { m: m.id, a: r3(a), l: r2(long), t: 1.0, go: .62 }); this.line(m, a, long + 1.4, 1.7, 1.0, 1.05, { k: 'none9' }); const x0 = m.x, z0 = m.z; for (let j = 1; j <= 12; j++) this.later1(m, 1.0 + j * .052, () => { m.x = x0 + (end.x - x0) * j / 12; m.z = z0 + (end.z - z0) * j / 12; m.kx = m.kz = 0; m.r = a; }); }); this.later1(m, n * one + .1, () => { m.open = Math.max(m.open || 0, this.time + 1.3); this.say('btired', m.x, m.z, { m: m.id, t: 1.3 }); }); }
      // The ladle throws. One comes to you, the others beside you.
      cheeserain(m, t) { const n = 3 + m.phase; m.cool = Math.max(m.cool, .6 + n * .42); m.rooted = this.time + .4 + n * .42; for (let i = 0; i < n; i++) this.later1(m, .25 + i * .42, () => { const p = this.chWho(m, t); this.face(m, p); const a = this.random() * TAU, d = i % 2 ? 2.4 + this.random() * 2.6 : 0, L = i % 2 ? p : this.lead(p, .3), at = this.chIn(L.x + S(a) * d, L.z + C(a) * d); this.say('chthrow', m.x, m.z, { m: m.id }); this.lob(m, at, { k: 'cheese4', t: 1.15, h: 6, r: 1.9, hurt: .75, s: 1.1, y: 3 }); }); }
      // Its own wheels come off and roll about. They come back by themselves.
      wheelsoff(m, t) { const n = 2 + m.phase; m.cool = Math.max(m.cool, 2); this.say('chwheel', m.x, m.z, { m: m.id, t: 2.2 }); for (let i = 0; i < n; i++) this.later1(m, .45 + i * .24, () => { const p = this.chWho(m, t), a = Math.atan2(p.x - m.x, p.z - m.z) + (i - (n - 1) / 2) * .42; this.mover(m, { k: 'wheel4', a, p: 'snake', v: 7.4, T: 2.1, r: .75, A: 1.1, s: i % 2 ? 1 : -1, turn: 2.8, h: 1.3, hurt: .65, push: 9 }); }); }
      // Too much steam. It goes out in front.
      steamblow(m, t) { const p = this.chWho(m, t); this.face(m, p); m.rooted = this.time + 2.1; m.cool = Math.max(m.cool, 2.4); this.say('chsteam', m.x, m.z, { m: m.id, t: 1.05 }); this.sector(m, m.r, 8.5, .55, 1.05, .8, { k: 'steam', push: 14 }); }
      // Pots, one after the other, right at you.
      potthrow(m, t) { const n = 4; m.cool = Math.max(m.cool, 1.9); for (let i = 0; i < n; i++) this.later1(m, .3 + i * .34, () => { const p = this.chWho(m, t), a = this.face(m, this.lead(p, .2)); this.say('chthrow', m.x, m.z, { m: m.id }); this.mover(m, { k: 'pot4', a, v: 11.5, T: 1.35, r: .55, h: 1.5, hurt: .6, push: 6 }); }); }
      // It has lost its balance and spins, and then it stands there dizzy.
      wobble(m) { const long = 2.6; m.whirl = this.time + long; m.cut = this.time + .8; m.cool = Math.max(m.cool, long); this.say('chspin', m.x, m.z, { m: m.id, t: long }); this.later1(m, long + .1, () => { m.open = Math.max(m.open || 0, this.time + 2); this.say('btired', m.x, m.z, { m: m.id, t: 2 }); }); }
    };
  }
  return Object.freeze({ KIND, AT, BOSS, FROM, LAST, kinds, moves, LONG, trials, scripts, partsOf, extend });
})();
