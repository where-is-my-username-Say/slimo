'use strict';
// The Dark Isle: green shards that beep before they burst, black roses, bleeding, holes in the ground that lead somewhere, and the
// Great Hall, where two bosses fight at the same time. Pure rules, read by slimo-seas.js, which puts this layer on top of the others.
// The castle itself, its gates and who stands in which yard: slimo-story.js. Loads after slimo-sky.js.
globalThis.SlimoDark = (() => {
  const W = globalThis.SlimoWorld, C = W.castle, TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), Q = W.isles.find(q => q.id === 'dark'), HALL = 3, CUT = { most: 5, time: 5, part: .0055 }, FUSE = 1.6, BACK = 26;
  const K = (name, size, hp, atk, speed, move, range, every, color, extra = {}) => ({ name, size, hp, atk, speed, move, range, every, color, ...extra });
  const kinds = { butcher: K('The Royal Butcher', 1.7, 1.5, 1.25, 4.6, 'boss', 3.4, 1.8, 0xd86a5a) };
  // The watch of the castle: the hardest of every old land, in black.
  const roster = ['armor', 'bat', 'guard', 'cultist', 'wardog', 'glassknight', 'tombguard', 'bomber', 'armor', 'cultist', 'guard', 'champion'];
  const tier = { hp: 16500, def: 182, atk: 1120, elite: 3.5, big: 2.9, cap: 140, xp: 760, coins: [124, 164] };
  const moves = { butcher: ['cleaverfly', 'meathook', 'sausagelinks'] }, LONG = { cleaverfly: 2.6, meathook: 3, sausagelinks: 4 };
  const trials = { butcher: { share: .4, name: 'Chop, Chop, Chop', beats: [[1.7, 2.6, 3.4], [1.9, 2.6, 3.9]], fake: [[], [3.2]] } };
  const scripts = { butcher: { gap: 1.5, list: [['cleaverfly', 'meathook', 'rest', 'sausagelinks', 'trial', 'rest'], ['meathook', 'cleaverfly', 'sausagelinks', 'rest', 'trial', 'meathook', 'rest'], ['sausagelinks', 'cleaverfly', 'meathook', 'cleaverfly', 'rest', 'trial', 'sausagelinks', 'rest']] } };
  // Paths the page draws with the same numbers.
  const cleaverAt = (q, t) => { const u = t / q.t, d = Math.sin(u * Math.PI) * q.l; return { x: q.x + Math.sin(q.a) * d, z: q.z + Math.cos(q.a) * d, back: u > .5 }; }, linkAngle = (q, t, i) => q.a + q.v * t + i / q.n * TAU;

  const extend = Base => class extends Base {
    constructor(...a) { super(...a); this.shards = Q.shards.map(() => ({ fuse: 0, back: 0 })); this.tossAt = 0; }
    prepare(p) { super.prepare(p); p.cuts = 0; p.cutUntil = 0; p.cutAt = 0; p.holed = 0; p.holeFor = 0; return p; }
    duo() { return this.monsters.filter(m => m.hall === HALL && m.hp > 0); }
    inHall(p) { const s = C.stages[HALL - 1]; return far(p, s) < s.r + 2; }

    // ------------------------------------------------------------ bleeding: every cut more hurts more. Five seconds without a new one, and it closes.
    cut(p, n = 1) { if (!this.alive(p) || p.trial) return; if (!p.cuts) this.say('cut', p.x, p.z, { i: p.id }); p.cuts = Math.min(CUT.most, p.cuts + n); p.cutUntil = this.time + CUT.time; }
    tickCuts(p) {
      if (!p.cuts) return; if (p.cutUntil < this.time || this.safe(p)) { p.cuts = 0; return; } if (p.cutAt > this.time || p.trial) return; p.cutAt = this.time + .5; const n = Math.max(1, Math.round(p.maxHp * CUT.part * p.cuts)); p.lastHit = this.time;
      if (p.hp > n + 1) p.hp -= n; else this.wound(p, p.maxHp * 9, { x: p.x, z: p.z }, { push: 0, pure: true }); this.say('drip', p.x, p.z, { i: p.id, n: p.cuts });
    }
    wound(p, amount, from, o = {}) { const was = p.hp, hit = super.wound(p, amount, from, o); if (hit && !o.pure && p.hp < was && this.alive(p) && this.inHall(p) && this.duo().length) this.cut(p, 1); if (hit) this.oath(p); return hit; }

    // ------------------------------------------------------------ the island
    tickDark(p, dt) {
      if (Math.hypot(p.x - Q.x, p.z - Q.z) > Q.r * 1.1 || p.boat) return; const low = p.air < .5;
      if (low && (p.rosed || 0) < this.time && Q.thorns.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r)) { p.rosed = this.time + .7; this.wound(p, tier.atk * .28, { x: p.x, z: p.z }, { push: 0, stun: 0 }); this.cut(p, 1); this.say('prickle2', p.x, p.z, { i: p.id }); }
      Q.shards.forEach(([x, z], i) => { const s = this.shards[i]; if (s.fuse || s.back > this.time || Math.hypot(p.x - x, p.z - z) > 4.4) return; s.fuse = this.time + FUSE; this.say('shardbeep', x, z, { n: i, t: FUSE }); this.after(FUSE, () => { s.fuse = 0; s.back = this.time + BACK; this.say('shardboom', x, z, { n: i }); this.each(q => { const d = Math.hypot(q.x - x, q.z - z); if (d < 5 && q.air < 3) this.wound(q, tier.atk * 1.15 * (1 - d / 5 * .4), { x, z }, { push: 13, launch: 8, stun: .3 }); }); for (const m of this.near(x, z, 4.6)) this.strike(p, m, 90, { x, z, push: 14, lift: 6, stun: .8, heavy: true, el: 'Force' }); }); });
      // A hole in the ground: stand on it for a moment and you go in, like something much smaller would.
      if (p.holed < this.time && low) { const i = Q.holes.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.1); p.holeFor = i < 0 ? 0 : p.holeFor + dt; if (p.holeFor > .8) { p.holeFor = 0; p.holed = this.time + 2.5; const [x, z] = Q.holes[(i + 1) % Q.holes.length]; this.say('holein', p.x, p.z, { i: p.id }); const at = W.nearestWalkable(x, z, .8); Object.assign(p, { x: at.x, z: at.z, kx: 0, kz: 0, vx: 0, vz: 0, vy: 7, air: .05, inv: Math.max(p.inv || 0, .8) }); this.say('holeout', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.aim || 0 }); } }
    }
    tickHero(p, dt) { super.tickHero(p, dt); if (this.alive(p)) { this.tickCuts(p); this.tickDark(p, dt); } else p.cuts = 0; }

    // ------------------------------------------------------------ the Royal Butcher
    // It flies out, turns over at the wall, and it wants its hand back.
    cleaverfly(m, t) {
      const n = 1 + m.phase, T = 1.7; m.cool = Math.max(m.cool, n * 1.05 + .9); for (let j = 0; j < n; j++) this.later1(m, .35 + j * 1.05, () => { const p = this.players.get(m.target) || t, a0 = Math.atan2(p.x - m.x, p.z - m.z), arms = m.phase > 1 ? [-.42, .42] : [0]; m.r = a0; for (const o of arms) { const q = { x: m.x, z: m.z, a: a0 + o, l: 14, t: T }, hit = new Set(); this.say('cleaver', q.x, q.z, { m: m.id, a: +q.a.toFixed(3), l: q.l, t: T }); for (let k = 1; k < 34; k++) this.after(k * .05, () => { if (k === 17) hit.clear(); const at = cleaverAt(q, k * .05); this.each(p => { if (p.air < 1.3 && !hit.has(p.id) && Math.hypot(p.x - at.x, p.z - at.z) < 1.5) { hit.add(p.id); if (this.wound(p, m.atk * .9, at, { push: 7, stun: .15 })) this.cut(p, 1); } }); }); } });
    }
    // A chain with a hook. Whoever it finds comes along.
    meathook(m, t) {
      const n = 2 + m.phase; m.cool = Math.max(m.cool, n * .95 + .9); m.rooted = this.time + n * .95 + .3; for (let j = 0; j < n; j++) this.later1(m, .1 + j * .95, () => { const p = this.players.get(m.target) || t, at = this.lead(p, .3), a = Math.atan2(at.x - m.x, at.z - m.z), s = Math.sin(a), c = Math.cos(a), x = m.x, z = m.z; m.r = a; this.say('hook', x, z, { m: m.id, a: +a.toFixed(3), l: 17, t: .7 }); this.later1(m, .7, () => this.each(p => { const dx = p.x - x, dz = p.z - z, on = dx * s + dz * c; if (on < 0 || on > 17 || Math.abs(dx * c - dz * s) > 1.15 || p.air > 1.5) return; if (this.wound(p, m.atk * .75, m, { push: 0, stun: .45 })) { p.kx -= s * on * 6.2; p.kz -= c * on * 6.2; this.cut(p, 1); } })); });
    }
    // A string of sausages, as long as the hall is wide. Jump.
    sausagelinks(m, t, face) {
      const long = 3.6, n = m.phase > 1 ? 3 : 2, l = 11 + m.phase * 1.5, v = (this.random() < .5 ? -1 : 1) * (1.55 + m.phase * .25), hit = new Map(); m.cool = Math.max(m.cool, long + 1.2); m.rooted = this.time + long + .9; this.say('links', m.x, m.z, { m: m.id, a: +face.toFixed(3), v, l, n, t: long }); const f = { a: face, v, n }, x = m.x, z = m.z;
      for (let k = 0; k <= long * 20; k++) this.later1(m, .75 + k * .05, () => this.each(p => { const d = far(p, { x, z }); if (p.air > .85 || d < 1.6 || d > l + .5 || (hit.get(p.id) || 0) > this.time) return; const g = Math.atan2(p.x - x, p.z - z); for (let i = 0; i < n; i++) { const off = wrap(g - linkAngle(f, k * .05, i)); if (Math.abs(off) < .5 * Math.PI && Math.abs(Math.sin(off)) * d < .85) { hit.set(p.id, this.time + .55); this.wound(p, m.atk * .8, { x: p.x - Math.cos(g) * Math.sign(v), z: p.z + Math.sin(g) * Math.sign(v) }, { push: 8, launch: 4, stun: .2 }); break; } } }));
    }

    // ------------------------------------------------------------ what the four sets of the castle do
    setPower(p) {
      super.setPower(p); const f = p.gear.fxs, a = p.attackAim, s = Math.sin(a), c = Math.cos(a), foe = this.near(p.x, p.z, 9).sort((q, r) => far(q, p) - far(r, p))[0], at = foe ? { x: foe.x, z: foe.z } : { x: p.x + s * 2.4, z: p.z + c * 2.4 };
      if (f.includes('oldgarden')) { const R = 4.6; this.say('setvines', at.x, at.z, { i: p.id, r: R }); this.mend(p, .05); for (let k = 0; k < 5; k++) this.after(.25 + k * .38, () => { if (!this.alive(p)) return; for (const m of this.near(at.x, at.z, R)) { this.strike(p, m, 15, { push: 0, stun: .1, el: 'Slime' }); if (m.rank === 'boss') m.slow = Math.max(m.slow, .7); else m.rooted = Math.max(m.rooted || 0, this.time + .5); } if (far(p, at) < R) this.mend(p, .012); }); }
      if (f.includes('risingsun')) { this.say('setsun', p.x, p.z, { i: p.id, a: +a.toFixed(3) }); this.after(.16, () => { if (!this.alive(p)) return; for (const m of this.near(p.x, p.z, 6.4)) if (Math.cos(Math.atan2(m.x - p.x, m.z - p.z) - a) > -.12) this.strike(p, m, 62, { push: 15, lift: 7, stun: .6, heavy: true, el: 'Light' }); }); }
      if (f.includes('cleaverhome')) { const q = { x: p.x, z: p.z, a, l: 10, t: 1 }, hit = new Set(); this.say('setcleaver', q.x, q.z, { i: p.id, m: 0, a: +a.toFixed(3), l: q.l, t: 1 }); for (let k = 1; k < 20; k++) this.after(k * .05, () => { if (!this.alive(p)) return; if (k === 10) hit.clear(); const w = cleaverAt(q, k * .05); for (const m of this.near(w.x, w.z, 1.5)) if (!hit.has(m.id)) { hit.add(m.id); this.strike(p, m, 33, { push: 4, stun: .25, heavy: true, el: 'Blade' }); } }); }
    }
    oath(p) { if (!p.gear?.fxs?.includes('oathward') || p.hp <= 0 || p.hp >= p.maxHp * .5 || (p.oathAt || 0) > this.time || !this.out(p)) return; p.oathAt = this.time + 30; p.inv = Math.max(p.inv || 0, 3); p.cuts = 0; this.say('setward', p.x, p.z, { i: p.id, t: 3 }); this.after(3, () => { if (this.alive(p)) this.blast(p, p.x, p.z, 6.5, 70, { push: 22, lift: 8, stun: .8, heavy: true, el: 'Light' }); }); }

    // ------------------------------------------------------------ two at once
    tickDuo(dt) {
      const list = this.duo(), knight = list.find(m => m.kind === 'champion'), cook = list.find(m => m.kind === 'butcher'); if (!list.length) { this.tossAt = 0; return; } for (const m of list) if (m.fly) { const f = m.fly; f.t += dt; const u = Math.min(1, f.t / f.long); m.x = f.x + (f.x2 - f.x) * u; m.z = f.z + (f.z2 - f.z) * u; m.air = Math.sin(u * Math.PI) * 6.5; m.vy = 0; if (u >= 1) { m.fly = null; m.air = 0; } }
      if (!knight || !cook) return; if (!this.tossAt) this.tossAt = this.time + 16; if (this.time < this.tossAt || [knight, cook].some(m => m.trial || m.state !== 'chase' || m.wind > 0 || m.stun > 0 || m.rest > this.time)) return;
      const t = this.players.get(knight.target) || this.players.get(cook.target); if (!t || !this.alive(t) || t.trial) return; this.tossAt = this.time + 19; knight.rooted = cook.rooted = this.time + 2.9; knight.cool = Math.max(knight.cool, 3.2); cook.cool = Math.max(cook.cool, 3.2); knight.beat = Math.max(knight.beat, 3); cook.beat = Math.max(cook.beat, 3); this.say('tossready', knight.x, knight.z, { m: knight.id, b: cook.id, t: 1 });
      this.after(1, () => { if (knight.hp <= 0 || cook.hp <= 0 || knight.trial || cook.trial) return; const s = C.stages[HALL - 1], at = this.lead(t, .5), d = far(at, s), k = d > s.r - 3 ? (s.r - 3) / d : 1, x2 = s.x + (at.x - s.x) * k, z2 = s.z + (at.z - s.z) * k; cook.fly = { t: 0, long: 1.15, x: knight.x, z: knight.z, x2, z2 }; this.say('toss', knight.x, knight.z, { m: knight.id, b: cook.id, x2: +x2.toFixed(2), z2: +z2.toFixed(2), t: 1.15 }); this.burst(cook, x2, z2, 4.6, 1.15, 1.35); this.after(1.2, () => { if (cook.hp > 0) this.swell(cook, x2, z2, 15, 9, .7, 3.6); }); });
    }
    // The first to fall is not the end: the other one takes it personally.
    slay(m, by) {
      if (m.hall !== HALL) return super.slay(m, by); const other = this.duo().find(o => o !== m && o.hp > 0);
      if (other) { m.rank = 'elite'; m.swarm = true; /* what it carries comes at the end */ super.slay(m, by); m.rank = 'boss'; m.swarm = false; other.rage2 = true; other.atk *= 1.22; other.speed *= 1.16; other.hp = Math.min(other.maxHp, other.hp + other.maxHp * .14); this.say('duorage', other.x, other.z, { m: other.id, k: other.kind }); return; }
      const near = [...m.hitBy].filter(q => q[1] >= m.maxHp * .04).map(q => this.players.get(q[0])).filter(p => p?.joined), was = m.kind; m.kind = 'champion'; super.slay(m, by); m.kind = was; for (const p of near) { p.cuts = 0; this.tell(p, { t: 'gain', xp: Math.round(tier.xp * 12), kind: 'butcher', rank: 'boss', zone: 'dark' }); this.dropGear(p, { ...m, kind: 'butcher', rank: 'boss' }); }
    }
    act(m, dt, people) { if (m.fly) return; return super.act(m, dt, people); }
    flags(m) { return super.flags(m) | (m.rage2 ? 131072 : 0); }
    tick(dt, now) { super.tick(dt, now); if (dt > 0) this.tickDuo(dt); }
    view(p) { const v = super.view(p); if (p.cuts) v.cu = p.cuts; if (Math.hypot(p.x - Q.x, p.z - Q.z) < Q.r * 1.2) { let n = 0; this.shards.forEach((s, i) => { if (s.back > this.time) n |= 1 << i; }); if (n) v.sm = n; } return v; }
  };
  return ({ live: null, id: 'dark', kinds, roster, tier, WANT: {}, WIND: {}, SHY: [], boss: 'champion', moves, LONG, trials, scripts, extend, cleaverAt, linkAngle, CUT, FUSE, HALL });
})();
