'use strict';
// The bosses of the Farlands. Domna stands beside the Uralis Ironworks: a blast furnace in the shape of a doll that has another doll in it. At two thirds and at one third of her
// health the shell breaks and falls off, and what comes out is smaller, faster and hotter. Rules only: the browser and the Worker both run this file (farboss.test.mjs).
// Loads after slimo-farzone.js and slimo-wilds.js, before slimo-boss.js, which plays her attacks in order. Her body: sculpt/make-domna.mjs, how she moves:
// slimo-farboss-moves.js, what her attacks look like: slimo-farboss-ui.js.
globalThis.SlimoFarboss = (() => {
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, hyp = Math.hypot, r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), wrap = a => Math.atan2(S(a), C(a)), Z = () => globalThis.SlimoFarzone;
  // X, Z: where the middle of her place is (numbers of the Farlands). r: how far it reaches. hp and atk are what they are, whoever comes.
  const LIST = { domna: { name: 'Domna, Mother Furnace', X: 2154, Z: 3980, r: 27, level: 160, hp: 60000000, atk: 7600, def: 700, tier: 24, shells: [1, .80, .62], tone: 0xffa040, near: 'U01', door: 1.57, say: 'A furnace that walks. She has another one inside, and that one too' } }, IDS = Object.keys(LIST), AGAIN = 90, WAKE = 58, SHED = 2.4;
  // Woods keep clear of these places (slimo-farzone.js asks).
  const clearing = (X, Zz) => { let d = 1e9; for (const q of Object.values(LIST)) d = Math.min(d, hyp(X - q.X, Zz - q.Z) - q.r); return d; };
  const kinds = { domna: { name: 'Domna, Mother Furnace', size: 2.35, hp: 1, atk: 1, speed: 3.1, move: 'boss', range: 5.4, every: 2, color: 0xe07a34 } };
  const moves = { domna: ['ovenbreath'] }, LONG = { ladlepour: 3.0, ovenbreath: 2.9, dollspin: 3.6, littledolls: 2.6, steampress: 3.6, oretrain: 4.0, coalrain: 3.6 };
  const trials = { domna: { share: .4, name: 'The Steam Press', beats: [[1.9, 3.1, 4.3], [1.7, 2.5, 4.2]], fake: [[2.5], [3.4]] } };
  const scripts = { domna: { gap: 1.35, list: [['steampress', 'ladlepour', 'trial', 'ovenbreath', 'rest', 'littledolls', 'coalrain', 'rest'], ['dollspin', 'ladlepour', 'oretrain', 'trial', 'coalrain', 'rest', 'steampress', 'littledolls', 'rest'], ['dollspin', 'oretrain', 'coalrain', 'trial', 'steampress', 'rest', 'ladlepour', 'dollspin', 'ovenbreath', 'rest']] } };

  function extend(Base) {
    return class extends Base {
      constructor(...a) { super(...a); this.farBack = {}; }
      born(m) { super.born(m); const q = LIST[m.kind]; if (!q) return m; Object.assign(m, { maxHp: q.hp, hp: q.hp, atk: q.atk, def: q.def, layer: 0, shedAt: 0, full: m.size }); return m; }
      ring(m) { const q = LIST[m.kind]; if (!q) return super.ring(m); const w = Z().world(q.X, q.Z); return { x: w.x, z: w.z, r: q.r }; }
      suit(m) { if (!LIST[m.kind]) super.suit(m); }
      flags(m) { return super.flags(m) | (m.layer ? m.layer << 21 : 0) | (m.shedAt > this.time ? 1 << 23 : 0); }
      // Whoever comes near finds her at home, unless somebody has just beaten her.
      tickMonsters(dt) {
        const F = Z(); if (F?.on && this.time > (this.farBossAt || 0)) { this.farBossAt = this.time + .5; for (const id of IDS) { const q = LIST[id], w = F.world(q.X, q.Z); if ((this.farBack[id] || 0) > this.time || this.monsters.some(m => m.kind === id && m.hp > 0)) continue; if (![...this.players.values()].some(p => p.joined && !p.jet && hyp(p.x - w.x, p.z - w.z) < WAKE)) continue; const m = { id: ++this.uid, summoned: -8, kind: id, node: { zone: 'crown', tier: q.tier, rank: 'boss', x: w.x, z: w.z } }; this.born(m); m.r = Math.PI; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); } }
        super.tickMonsters(dt); }
      boss(m, t, dt) {
        const q = LIST[m.kind]; if (!q) return super.boss(m, t, dt); if (m.shedAt > this.time) return; const left = m.hp / m.maxHp, want = left < .3334 ? 2 : left < .6667 ? 1 : 0; if (want > m.layer && !m.trial) return this.shed(m, m.layer + 1); if (m.breath) { m.beat -= dt; } super.boss(m, t, dt); }
      // The shell breaks. For a moment nobody can do anything about it, then the next one is there.
      shed(m, n) { const q = LIST[m.kind]; m.layer = m.phase = n; m.shedAt = this.time + SHED; m.step = 0; m.beat = SHED + 1.1; m.rest = 0; m.wind = 0; m.breath = null; m.whirl = 0; m.cool = Math.max(m.cool, SHED + 1); m.kx = m.kz = 0; m.rooted = this.time + SHED; this.movers = this.movers.filter(o => o.m !== m); this.say('shed', m.x, m.z, { m: m.id, k: m.kind, n, t: SHED });
        this.each(p => { const d = hyp(p.x - m.x, p.z - m.z) || 1; if (d < 11) { p.kx += (p.x - m.x) / d * 26; p.kz += (p.z - m.z) / d * 26; } }); this.after(SHED, () => { if (m.hp <= 0) return; m.size = m.full * q.shells[n]; m.speed = kinds[m.kind].speed * (1 + n * .28); this.say('shedout', m.x, m.z, { m: m.id, n }); this.swell(m, m.x, m.z, 24, 10, .8, 2); }); }
      act(m, dt, people) { if (LIST[m.kind] && m.shedAt > this.time) { m.kx = m.kz = 0; return; } if (LIST[m.kind] && m.layer && m.state !== 'chase') { m.layer = m.phase = 0; m.size = m.full; m.speed = kinds[m.kind].speed; } /* everybody ran away: she puts herself together again */ super.act(m, dt, people); }
      strike(p, m, power, o = {}) { const q = LIST[m.kind]; if (!q) return super.strike(p, m, power, o); if (m.shedAt > this.time) return 0; const floor = m.maxHp * (m.layer === 0 ? .6666 : m.layer === 1 ? .3333 : 0) - 1, was = m.hp, n = super.strike(p, m, power, o); if (floor > 0 && m.hp > 0 && m.hp < floor) m.hp = Math.min(was, Math.round(floor)); /* one shell after the other: no blow goes through two */ return n; }
      slay(m, by) { if (LIST[m.kind]) { const q = LIST[m.kind]; if (m.layer < 2) { m.hp = Math.max(1, Math.round(m.maxHp * (m.layer ? .3333 : .6666) - 1)); return; } this.farBack[m.kind] = this.time + AGAIN; this.movers = this.movers.filter(o => o.m !== m); this.say('farbossend', m.x, m.z, { m: m.id, k: m.kind, i: by.id }); for (const [id, n] of m.hitBy) { const p = this.players.get(id); if (p?.joined && n >= m.maxHp * .04) { for (let i = 0; i < 2; i++) this.giveGear(p, { x: m.x, z: m.z, zone: 'crown' }, q.tier, 'boss', 4); this.tell(p, { t: 'farboss', k: m.kind }); } } } super.slay(m, by); }
      fbWho(m, t) { const p = this.players.get(m.target); return p && this.alive(p) ? p : t; }
      fbIn(m, x, z) { const q = LIST[m.kind], w = Z().world(q.X, q.Z), d = hyp(x - w.x, z - w.z), l = q.r - 2; return d <= l ? { x, z } : { x: w.x + (x - w.x) / d * l, z: w.z + (z - w.z) / d * l }; }
      // ---- Domna
      // The ladle swings, and what was in it comes down. It stays hot for a while.
      ladlepour(m, t) { const n = 4 + m.phase * 2; m.cool = Math.max(m.cool, 2.6); m.rooted = this.time + 1.4; for (let i = 0; i < n; i++) this.later1(m, .35 + i * .2, () => { const p = this.fbWho(m, t), a = this.random() * TAU, d = i % 3 ? 2 + this.random() * 5 : 0, L = this.lead(p, i % 3 ? 0 : .5), at = this.fbIn(m, L.x + S(a) * d, L.z + C(a) * d); this.lob(m, at, { k: 'slag', t: 1.05, h: 7, r: 2.5, hurt: .95, s: 1.3, pool: { k: 'slag', r: 2.3, time: 6 + m.phase, hurt: .34 } }); }); }
      // The door opens.
      ovenbreath(m, t) { const p = this.fbWho(m, t); this.face(m, p); m.rooted = this.time + 2.9; this.sector(m, m.r, 13, .50, .85, .5, { k: 'fire', push: 6 }); this.later1(m, .86, () => { this.breathe(m, { k: 'fire', l: 13, w: .40, t: 1.9 + m.phase * .3, turn: .62 + m.phase * .12, hurt: .6, push: 7 }); }); }
      // Round and round, towards you. Sparks fly off her.
      dollspin(m, t) { const long = 3 + m.phase * .4; m.whirl = this.time + long; m.cut = this.time + .35; m.cool = Math.max(m.cool, long); this.say('dspin', m.x, m.z, { m: m.id, t: r2(long) }); void t; const n = 5 + m.phase * 2; for (let i = 0; i < n; i++) this.later1(m, .4 + i * (long - .5) / n, () => { const a = this.random() * TAU; for (let j = 0; j < 3; j++) this.mover(m, { k: 'spark9', a: a + j / 3 * TAU, v: 12, T: 1.5, r: .7, h: 1.2, hurt: .6, push: 6 }); }); this.later1(m, long + .1, () => { m.open = Math.max(m.open || 0, this.time + 1.5); this.say('btired', m.x, m.z, { m: m.id, t: 1.5 }); }); }
      // She has more of them. They roll, and where they stop they burst.
      littledolls(m, t) { const n = 3 + m.phase * 2; m.cool = Math.max(m.cool, 2); for (let i = 0; i < n; i++) this.later1(m, .3 + i * .16, () => { const p = this.fbWho(m, t), a = Math.atan2(p.x - m.x, p.z - m.z) + (i - (n - 1) / 2) * .34; this.mover(m, { k: 'doll9', a, p: 'snake', v: 7.6 + m.phase, T: 2.1, r: .95, A: 1.6, s: i % 2 ? 1 : -1, turn: 3.4, h: 1.5, hurt: .8, push: 10, end: at => { this.burstSoft(m, r2(at.x), r2(at.z), 3.1, .55, 1); this.after(.56, () => this.say('dburst', r2(at.x), r2(at.z), { r: 3.1 })); } }); }); }
      // Down comes the press, again and again. What runs away from it over the ground can be jumped.
      steampress(m, t) { const beats = [.75, 1.5, 2.1, 2.7].slice(0, 2 + m.phase); m.cool = Math.max(m.cool, 3.2); m.rooted = this.time + beats.at(-1) + .5; for (const [i, b] of beats.entries()) this.later1(m, b - .7, () => { const p = this.fbWho(m, t), a = this.face(m, p), at = { x: r2(m.x + S(a) * 4.2), z: r2(m.z + C(a) * 4.2) }; this.say('dpress', at.x, at.z, { m: m.id, a: r3(a), t: .7, n: i, r: 4 }); this.burstSoft(m, at.x, at.z, 4, .7, 1.35); this.later1(m, .7, () => { this.swell(m, at.x, at.z, 26, 9.5 + m.phase, .85, 2.4); if (m.phase) for (let j = -1; j <= 1; j++) this.line(m, a + j * .5, 17, .9, .62, .8, { k: 'split9', x: at.x, z: at.z }); }); }); }
      // The ore comes, and it does not stop for anybody. One wagon is missing: that is where you go.
      oretrain(m, t) { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.2 + n * .9); this.say('dbell', m.x, m.z, { m: m.id, n }); for (let i = 0; i < n; i++) this.later1(m, .7 + i * 1.05, () => { const p = this.fbWho(m, t), a = this.random() * TAU; this.wall(m, { k: 'wagon9', a, x: r2(p.x - S(a) * 17), z: r2(p.z - C(a) * 17), n: 7, w: 2.1, v: 12, T: 3, h: 1.6, hurt: 1.1 }); }); }
      // Everything that is in the chimneys, all at once.
      coalrain(m, t) { const n = 10 + m.phase * 5; m.cool = Math.max(m.cool, 1 + n * .16); this.say('dchimney', m.x, m.z, { m: m.id, t: r2(.5 + n * .17) }); for (let i = 0; i < n; i++) this.later1(m, .5 + i * .17, () => { const p = this.fbWho(m, t), a = this.random() * TAU, L = i % 3 ? { x: p.x + S(a) * (1.5 + this.random() * 6.5), z: p.z + C(a) * (1.5 + this.random() * 6.5) } : this.lead(p, .8), at = this.fbIn(m, L.x, L.z); this.rise(m, r2(at.x), r2(at.z), 2.1, 1, 1, { k: 'coal9', h: 9 }); }); }
    };
  }
  const NAMES = Object.fromEntries(IDS.map(id => [id, LIST[id].name]));
  return Object.freeze({ LIST, IDS, NAMES, kinds, moves, LONG, trials, scripts, clearing, extend, AGAIN, SHED });
})();
