'use strict';
// Coral Deep: life under water. Holding your breath, streams that carry you, clams with pearls, eight monsters and the
// Lantern Fish. Pure rules, read by slimo-seas.js, which puts this layer on top of its own. Loads before slimo-seas.js.
globalThis.SlimoCoral = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), Q = W.isles.find(q => q.id === 'coral');
  const K = (name, size, hp, atk, speed, move, range, every, color, extra = {}) => ({ name, size, hp, atk, speed, move, range, every, color, ...extra });
  const kinds = {
    pincer: K('Boxer Crab', .98, 1.25, 1, 4.6, 'box', 5.5, 3, 0xe8543f), puffer: K('Puffer Pal', .9, 1.1, 1.1, 4.2, 'puff', 4.4, 3.4, 0xf2c94a, { fly: true }), jellybell: K('Jelly Bell', .92, .95, 1.05, 3.6, 'volt', 11, 3.7, 0xc98aff, { fly: true }),
    sockeel: K('Sock Eel', .94, 1.05, 1.2, 4.4, 'snap', 11, 3.1, 0x6fd06a), anchorite: K('Drowned Sailor', 1.02, 1.35, 1.1, 3.6, 'anchor', 11, 3.6, 0x7fa8b8), urchin: K('Pinball Urchin', .9, 1.3, 1, 3.4, 'pinball', 13, 4.2, 0x7a4fd0),
    seaknight: K('Sea Knight', 1.04, 1.3, 1.15, 4.8, 'joust', 13, 4, 0xffa24a, { shield: true, fly: true }), octodrum: K('Octo Drummer', 1.02, 1.4, 1.05, 3.3, 'drum', 7.5, 4.3, 0xff7fa8), lanternfish: K('The Lantern Fish', 2.35, 1.35, 1.25, 4.2, 'boss', 4.6, 2, 0x3a5a8c)
  };
  const roster = ['pincer', 'puffer', 'jellybell', 'sockeel', 'anchorite', 'urchin', 'seaknight', 'octodrum', 'pincer', 'jellybell', 'puffer', 'lanternfish'];
  const tier = { hp: 2600, def: 61, atk: 320, elite: 2.8, big: 3.33, cap: 105, xp: 150, coins: [31, 43] }, BREATH = 34, FILL = 2.6;
  const WANT = { box: 3.4, puff: 2.6, volt: 7.5, snap: 6.5, anchor: 7.5, pinball: 7, joust: 8, drum: 4.4 }, WIND = { box: .5, puff: .95, volt: .7, snap: .75, anchor: .75, pinball: .6, joust: .85, drum: .7 }, SHY = ['volt', 'snap', 'anchor'];
  const moves = { lanternfish: ['school', 'lights', 'bubbles'] }, LONG = { lights: 5, school: 3.4, bubbles: 3.6 };
  const trials = { lanternfish: { share: .4, name: 'Teeth In The Dark', beats: [[2, 3.6, 4.6], [1.7, 2.9, 4.6]], fake: [[2.8], [3.7]] } };
  const scripts = { lanternfish: { gap: 1.7, list: [['school', 'trial', 'lights', 'rest', 'bubbles', 'rest'], ['lights', 'gulp', 'trial', 'school', 'rest', 'bubbles', 'rest'], ['lights', 'bubbles', 'trial', 'gulp', 'school', 'laser', 'lights', 'rest']] } };

  // Every clam opens and shuts to its own slow beat. The page counts the same way.
  const open = (i, time) => { const t = (time + i * 1.7) % 6.4; return t < 3 ? Math.min(1, t * 2.4, (3 - t) * 6) : 0; }, H1 = p => I.depth(Q, p.x, p.z) > 30;
  const extend = Base => class extends Base {
    constructor(...a) { super(...a); this.clams = Q.clams.map((c, i) => ({ x: c[0], z: c[1], i })); }
    setHero(p, raw) { const old = p.hero?.pearls || 0; super.setHero(p, raw); if (old) p.hero.pearls = (p.hero.pearls || 0) | old; }
    prepare(p) { super.prepare(p); p.breath = 1; p.drown = 0; return p; }

    // ------------------------------------------------------------ breath, streams, pearls
    tickSea(p, dt) {
      if (Math.abs(p.x - Q.x) > Q.r + 30 || Math.abs(p.z - Q.z) > Q.r + 30) { p.breath = 1; return; } const wet = I.wet(p.x, p.z), vent = wet && Q.vents.some(v => Math.hypot(v[0] - p.x, v[1] - p.z) < 2.6); if (p.boat && H1(p)) this.board(p, false);
      if (!wet || vent) { if (vent && p.breath < .7 && !p.gulped) { p.gulped = true; this.say('gasp', p.x, p.z, { i: p.id }); } p.breath = Math.min(1, p.breath + dt / FILL * 1.4); p.drown = 0; if (p.breath >= 1) p.gulped = false; } else if (!p.trial) {
        p.breath = Math.max(0, p.breath - dt / BREATH * (p.gear?.fxs.includes('gills') ? .4 : 1)); if (p.breath < .25 && !p.short) { p.short = true; this.tell(p, { t: 'breath' }); } if (p.breath > .5) p.short = false;
        if (p.breath <= 0) { p.drown += dt; if (p.drown > 1) { p.drown = 0; const n = Math.max(1, Math.round(p.maxHp * .07)); p.hp > n + 1 ? p.hp -= n : this.wound(p, p.maxHp, { x: p.x, z: p.z }, { push: 0, pure: true }); p.hit = .14; this.say('drown', p.x, p.z, { i: p.id }); } } }
      if (wet && p.air < 2.6) { const f = I.flow(p.x, p.z); if (f) { p.kx += f.x * 92 * dt; p.kz += f.z * 92 * dt; if ((p.flowAt || 0) < this.time) { p.flowAt = this.time + 1.2; this.say('stream', p.x, p.z, { i: p.id }); } } }
      for (const c of this.clams) if (Math.hypot(c.x - p.x, c.z - p.z) < 2.2 && !(p.hero.pearls >> c.i & 1)) { const k = open(c.i, this.time); if (k > .5) { p.hero.pearls = (p.hero.pearls || 0) | 1 << c.i; this.say('pearl', c.x, c.z, { i: p.id }); this.drop(p, c.x + 2, c.z, 420, 'elite'); this.tell(p, { t: 'pearl', n: c.i, k: p.hero.pearls }); } }
      if (p.hero.pearls === 255 && Math.hypot(Q.king[0] - p.x, Q.king[1] - p.z) < 4.6) { p.hero.pearls = 511; this.say('kingclam', ...Q.king, { i: p.id }); this.tell(p, { t: 'pearl', n: 8, k: 511 }); for (let i = 0; i < 6; i++) this.drop(p, Q.king[0] + Math.sin(i) * 4, Q.king[1] + Math.cos(i) * 4, 900, 'boss'); this.giveGear(p, { x: Q.king[0], z: Q.king[1] + 4.5, zone: 'coral' }, 7, 'boss', 4); }
    }

    // ------------------------------------------------------------ the monsters
    flags(m) { return super.flags(m) | (m.kind === 'lanternfish' && m.deep ? 524288 : 0) | (m.puffed > this.time ? 65536 : 0) | (m.rolling ? 131072 : 0); }
    act(m, dt, people) {
      if (m.kind === 'sockeel' && m.state === 'chase' && !(m.wind > 0)) { // It moves from hole to hole and is only out to bite.
        const t = this.players.get(m.target); if (m.under) { if (!t?.joined || !this.alive(t) || far(m, m.node) > 26) { m.under = false; return super.act(m, dt, people); } const g = m.hole; if (far(m, g) > .6 && this.time < m.digs) { this.walk(m, g.x, g.z, m.speed * 2.6, dt); return; } m.under = false; m.cool = .25; m.r = Math.atan2(t.x - m.x, t.z - m.z); this.say('eelup', m.x, m.z, { m: m.id }); return; }
        if (t && m.moved && m.cool > 0) { m.moved = false; const a = Math.atan2(m.x - t.x, m.z - t.z) + (this.random() - .5) * 2.6, d = 5 + this.random() * 2.5; m.hole = W.nearestWalkable(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, 1); m.digs = this.time + 2.4; m.under = true; this.say('dig', m.x, m.z, { m: m.id }); return; }
      } return super.act(m, dt, people);
    }
    telegraph(m, face) {
      if (!(m.plan in WIND)) return super.telegraph(m, face); const big = m.rank !== 'normal';
      ({ box: () => this.lane(m, 3.6, 1.1, m.wind, face), puff: () => { m.puffed = this.time + m.wind + .3; this.say('warn', m.x, m.z, { r: 3.7, t: m.wind, m: m.id }); }, volt: () => this.say('chant', m.x, m.z, { m: m.id, r: 3 }), snap: () => this.lane(m, 10.5, .85, m.wind, face), anchor: () => this.lane(m, 11, .9, m.wind, face), pinball: () => { m.legs = big ? 6 : 4; this.lane(m, 9, m.size + .3, m.wind, face); }, joust: () => this.lane(m, 14, 1.25, m.wind, face), drum: () => this.say('chant', m.x, m.z, { m: m.id, r: 4 }) })[m.plan]();
    }
    attack(m, t) {
      const plan = m.plan; if (!(plan in WIND)) return super.attack(m, t); m.cool = kinds[m.kind].every * (.8 + this.random() * .5); const big = m.rank !== 'normal', face = Math.atan2(t.x - m.x, t.z - m.z), aim = m.r, again = (wait, run) => this.after(wait, () => { if (m.hp > 0 && m.state === 'chase' && m.stun <= 0 && m.frozen <= 0) run(this.players.get(m.target) || t); });
      if (plan === 'box') { // Left, right, and an uppercut.
        const n = big ? 5 : 3; for (let i = 0; i < n; i++) again(i * .36 + .01, q => { const last = i === n - 1; m.r = Math.atan2(q.x - m.x, q.z - m.z); m.kx += Math.sin(m.r) * 15; m.kz += Math.cos(m.r) * 15; this.say('punch', m.x, m.z, { m: m.id, a: +m.r.toFixed(2), s: i % 2 ? 1 : -1, up: last ? 1 : 0 }); this.after(.1, () => { if (m.hp > 0) this.hurt(m, m.x + Math.sin(m.r) * 1.7, m.z + Math.cos(m.r) * 1.7, last ? 1.7 : 1.35, last ? 1 : .55, last ? { push: 10, launch: 7, stun: .3 } : { push: 3 }); }); });
      } else if (plan === 'puff') { this.say('puffboom', m.x, m.z, { m: m.id, r: 3.7 }); this.hurt(m, m.x, m.z, 3.7, 1.1, { push: 15, launch: 4 }); const n = big ? 16 : 11; for (let i = 0; i < n; i++) this.shot(m, i / n * TAU, 8.5, m.atk * .65, { look: 'puffer', life: 1.3 }); again(.3, () => { m.stun = Math.max(m.stun, big ? .6 : 1); });
      } else if (plan === 'volt') { // Three bells ring round you, then a wire of lightning runs from each to the next.
        const n = big ? 4 : 3, at = this.lead(t, .35), a0 = this.random() * TAU, pts = Array.from({ length: n }, (_, i) => ({ x: at.x + Math.sin(a0 + i / n * TAU) * 3.4, z: at.z + Math.cos(a0 + i / n * TAU) * 3.4 })); this.say('volt', at.x, at.z, { m: m.id, p: pts.flatMap(p => [+p.x.toFixed(2), +p.z.toFixed(2)]), t: 1.05, l: .85 });
        again(.95, () => this.burst(m, at.x, at.z, 2, 1.25, .9)); // The middle is not safe for ever: jump the wire.
        for (const w of [1.05, 1.45, 1.8]) this.after(w, () => { if (m.hp <= 0) return; this.each(p => { if (p.air < 1.2 && pts.some((a, i) => { const b = pts[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x + dx * u - p.x, a.z + dz * u - p.z) < .85; })) this.wound(p, m.atk * .8, at, { push: 2, stun: .35 }); }); });
      } else if (plan === 'snap') { const go = (a, wait) => again(wait, () => { m.r = a; this.say('eelsnap', m.x, m.z, { m: m.id, a: +a.toFixed(3), l: 10.5 }); const s = Math.sin(a), c = Math.cos(a); this.each(p => { const dx = p.x - m.x, dz = p.z - m.z, on = dx * s + dz * c; if (p.air < 1.1 && on > 0 && on < 11 && Math.abs(dx * c - dz * s) < 1.2) this.wound(p, m.atk * 1.15, m, { push: 10, stun: .2 }); }); }); go(aim, .01); if (big) for (const i of [1, 2]) again(i * .75 - .4, q => { const a = Math.atan2(q.x - m.x, q.z - m.z); m.r = a; this.lane(m, 10.5, .85, .4, a); go(a, .4); }); again(big ? 1.9 : .55, () => { m.moved = true; });
      } else if (plan === 'anchor') { const s = Math.sin(aim), c = Math.cos(aim); this.say('anchor', m.x, m.z, { m: m.id, a: +aim.toFixed(3), l: 11 }); again(.28, () => this.each(p => { const dx = p.x - m.x, dz = p.z - m.z, on = dx * s + dz * c; if (p.air < 1.2 && on > 0 && on < 11.4 && Math.abs(dx * c - dz * s) < 1.3 && this.wound(p, m.atk * .8, m, { push: 0, stun: .4 })) { const k = Math.min(9, on - 1.6) * 7.6; p.kx -= s * k; p.kz -= c * k; } })); again(.75, () => { this.burst(m, m.x, m.z, 3, .55, 1.15); this.say('anchorup', m.x, m.z, { m: m.id, t: .55 }); });
      } else if (plan === 'pinball') { this.leg(m, aim);
      } else if (plan === 'joust') { const run = a => { m.swept = new Set(); m.r = a; this.say('joust', m.x, m.z, { m: m.id, a: +a.toFixed(2) }); for (let i = 0; i < 7; i++) this.after(i * .07 + .01, () => { if (m.hp <= 0 || m.stun > 0) return; m.kx += Math.sin(a) * 15; m.kz += Math.cos(a) * 15; this.sweep(m); if (i % 2) { this.say('bubblemine', m.x, m.z, { t: 1.3 }); const x = m.x, z = m.z; this.after(1.3, () => { if (m.hp > 0) this.hurt(m, x, z, 1.5, .6, { push: 3, launch: 7 }); }); } }); }; run(aim); for (let i = 1; i < (big ? 3 : 2); i++) again(i * 1.35 - .5, q => { const a = Math.atan2(q.x - m.x, q.z - m.z); m.r = a; this.lane(m, 14, 1.25, .5, a); again(.5, () => run(a)); });
      } else if (plan === 'drum') { // Boom, tss, boom, tss: arms fall in a cross, then in the gaps between; every second beat a ring runs out.
        const n = big ? 6 : 4; for (let i = 0; i < n; i++) again(i * .62 + .01, () => { m.r += .001; this.say('drum', m.x, m.z, { m: m.id, n: i }); for (let j = 0; j < 4; j++) this.strip(m, m.x, m.z, aim + (i % 2 ? Math.PI / 4 : 0) + j * Math.PI / 2, 6.4, .95, .5, .85); if (i % 2) this.after(.5, () => { if (m.hp > 0) this.swell(m, m.x, m.z, 9, 7.5, .7, 1); }); }); }
    }
    // One leg of the pinball: a straight roll, then a new aim. The last one leaves it dizzy.
    leg(m, a) { m.rolling = true; m.r = a; m.swept = new Set(); this.say('rollgo', m.x, m.z, { m: m.id }); for (let i = 0; i < 6; i++) this.after(i * .08 + .01, () => { if (m.hp <= 0 || m.stun > 0) { m.rolling = false; return; } m.kx += Math.sin(a) * 12; m.kz += Math.cos(a) * 12; this.sweep(m); }); this.after(.62, () => { const t = this.players.get(m.target); if (--m.legs <= 0 || m.hp <= 0 || m.stun > 0 || !t || !this.alive(t)) { m.rolling = false; if (m.hp > 0) m.stun = Math.max(m.stun, 1.1); return; } const b = Math.atan2(t.x - m.x, t.z - m.z); m.r = b; this.lane(m, 9, m.size + .3, .42, b); this.after(.42, () => { if (m.hp > 0 && m.stun <= 0) this.leg(m, b); else m.rolling = false; }); }); }

    // ------------------------------------------------------------ the Lantern Fish
    // Its young swim across the trench in rows. One row is missing: stand there.
    school(m, t, face) { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.3 + n * .95); for (let j = 0; j < n; j++) this.later1(m, j * .95 + .01, () => { const p = this.players.get(m.target) || t, a = face + j * 1.9, s = Math.sin(a), c = Math.cos(a), hole = Math.floor(this.random() * 5); for (let i = 0; i < 5; i++) { if (i === hole) continue; const o = (i - 2) * 3.3 + (hole - 2) * -.4; this.strip(m, p.x - s * 12 + c * o, p.z - c * 12 - s * o, a, 24, 1.35, 1, .95); this.say('school', p.x - s * 12 + c * o, p.z - c * 12 - s * o, { a: +a.toFixed(3), l: 24, t: 1 }); } }); }
    // Darkness. Two lights circle you. One of them has a fish behind it, and it blinks before it comes.
    lights(m, t) {
      const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.6 + n * 1.35); this.say('dark', m.x, m.z, { m: m.id, t: .8 + n * 1.35 }); this.later1(m, .5, () => { m.deep = true; m.lampA = m.r; });
      for (let i = 0; i < n; i++) this.later1(m, 1.25 + i * 1.35, () => { const p = this.players.get(m.target) || t, a = Math.atan2(p.x - m.x, p.z - m.z), x = m.x, z = m.z; m.r = a; m.held = this.time + 1.1; this.say('blink', m.x, m.z, { m: m.id }); this.strip(m, x, z, a, 17, 1.9, .62, 1.25); this.later1(m, .56, () => { this.say('lunge2', x, z, { m: m.id, a: +a.toFixed(3), l: 14 }); m.x = x + Math.sin(a) * 13; m.z = z + Math.cos(a) * 13; const h = this.ring(m), d = far(m, h); if (d > h.r - 2) { m.x = h.x + (m.x - h.x) / d * (h.r - 2); m.z = h.z + (m.z - h.z) / d * (h.r - 2); } m.lampA = Math.atan2(m.x - p.x, m.z - p.z); if (i === n - 1) this.later1(m, .35, () => { m.deep = false; this.swell(m, m.x, m.z, 13, 8.5, .8, 3); }); }); });
      this.after(1.6 + n * 1.35 + 1, () => { m.deep = false; });
    }
    boss(m, t, dt) { if (m.kind === 'lanternfish' && m.deep) { if (!(m.held > this.time)) { m.lampA += dt * 1.5; const x = t.x + Math.sin(m.lampA) * 7.5, z = t.z + Math.cos(m.lampA) * 7.5, k = Math.min(1, dt * 5); m.x += (x - m.x) * k; m.z += (z - m.z) * k; m.r = Math.atan2(t.x - m.x, t.z - m.z); } m.beat -= dt; return; } super.boss(m, t, dt); }
    // Bubbles in a slow turning star. They are easy to see and there are many.
    bubbles(m) { const n = 9 + m.phase * 3, arms = 3 + m.phase; m.cool = Math.max(m.cool, 1 + n * .22); m.rooted = this.time + n * .22; const way = this.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) this.later1(m, .35 + i * .2, () => { for (let j = 0; j < arms; j++) this.shot(m, m.r + j / arms * TAU + i * .27 * way, 6.6, m.atk * .7, { look: 'lanternfish', life: 2.5 }); if (i % 3 === 0) this.say('blub', m.x, m.z, { m: m.id }); }); this.say('chant', m.x, m.z, { m: m.id, r: 5 }); }

    // ------------------------------------------------------------ what the sets do
    setPower(p) {
      super.setPower(p); const f = p.gear.fxs, a = p.attackAim, s = Math.sin(a), c = Math.cos(a), foe = this.near(p.x, p.z, 9).sort((q, r) => far(q, p) - far(r, p))[0], at = foe || { x: p.x + s * 2.4, z: p.z + c * 2.4 };
      if (f.includes('glove')) { this.say('setglove', p.x, p.z, { i: p.id, a: +a.toFixed(3) }); this.after(.16, () => { if (!this.alive(p)) return; for (const m of this.near(p.x, p.z, 7.5)) { const dx = m.x - p.x, dz = m.z - p.z, on = dx * s + dz * c; if (on > -.5 && on < 7.5 && Math.abs(dx * c - dz * s) < 1.7 + m.size * .6) this.strike(p, m, 34, { push: 22, lift: 4, stun: .5, heavy: true, el: 'Force' }); } }); }
      if (f.includes('voltnet')) { const seen = new Set(), line = [[+p.x.toFixed(2), +p.z.toFixed(2)]]; let from = p; for (let i = 0; i < 6; i++) { const m = this.near(from.x, from.z, 7.5).filter(q => !seen.has(q.id)).sort((q, r) => far(q, from) - far(r, from))[0]; if (!m) break; seen.add(m.id); line.push([+m.x.toFixed(2), +m.z.toFixed(2)]); this.strike(p, m, 25 - i * 2, { push: 2, stun: .5, heavy: true, el: 'Storm' }); from = m; } this.say('setvolt', p.x, p.z, { i: p.id, p: line.flat() }); }
      if (f.includes('anchordrop')) { this.say('setanchor', at.x, at.z, { i: p.id }); this.after(.34, () => { if (!this.alive(p)) return; for (const m of this.near(at.x, at.z, 7)) if (m.rank !== 'boss') { m.kx += (at.x - m.x) * 4.6; m.kz += (at.z - m.z) * 4.6; } this.blast(p, at.x, at.z, 3.2, 30, { push: 0, lift: 4, stun: .7, heavy: true, el: 'Force' }); }); }
      if (f.includes('urchinball')) { const hit = new Set(); let from = { x: p.x, z: p.z }; const hop = n => { if (n > 5 || !this.alive(p)) return; const m = this.near(from.x, from.z, 10).filter(q => n > 3 || !hit.has(q.id)).sort((q, r) => far(q, from) - far(r, from))[0]; if (!m) return; hit.add(m.id); this.say('seturchin', from.x, from.z, { x2: +m.x.toFixed(2), z2: +m.z.toFixed(2), t: .2 }); this.after(.2, () => { if (m.hp > 0) this.strike(p, m, 15, { push: 6, lift: 3, stun: .2, heavy: true, el: 'Force' }); from = { x: m.x, z: m.z }; hop(n + 1); }); }; hop(0); }
      if (f.includes('drumroll')) for (const j of [0, 1]) this.after(j * .32 + .02, () => { if (!this.alive(p)) return; this.say('setdrum', p.x, p.z, { i: p.id, n: j }); this.blast(p, p.x, p.z, 4.6, 15 + j * 6, { push: 8 + j * 6, lift: 4, stun: .3, heavy: true, el: 'Force' }); });
      if (f.includes('deepjaw')) { this.say('setlantern', at.x, at.z, { i: p.id, a: +a.toFixed(3) }); for (const m of this.near(at.x, at.z, 7)) if (m.rank !== 'boss') m.stun = Math.max(m.stun, .6); this.after(.42, () => { if (this.alive(p)) this.blast(p, at.x, at.z, 3.5, 46, { push: 2, lift: 8, stun: .8, heavy: true, el: 'Dark' }); }); }
    }
    wound(p, amount, from, o = {}) {
      const f = p.gear?.fxs || []; if (f.includes('puffup') && this.alive(p) && p.inv <= 0 && !p.leap && !this.safe(p) && (p.puffAt || 0) <= this.time && !o.pure) { p.puffAt = this.time + 7; amount *= .4; this.say('setpuff', p.x, p.z, { i: p.id }); this.after(.12, () => { if (this.alive(p)) this.blast(p, p.x, p.z, 4, 24, { push: 20, lift: 5, stun: .5, heavy: true, el: 'Force' }); }); } return super.wound(p, amount, from, o);
    }
    startMove(p, name) {
      const ok = super.startMove(p, name), f = p.gear?.fxs || []; if (ok && name === 'dash' && f.includes('eeltrap') && this.out(p)) { const x = p.x, z = p.z; this.say('seteel', x, z, { i: p.id, t: .5 }); this.after(.5, () => { if (this.alive(p)) this.blast(p, x, z, 2.8, 28, { push: 3, lift: 8, stun: .6, heavy: true, el: 'Poison' }); }); }
      if (ok && name === 'slap' && f.includes('tideblade') && this.out(p) && p.hp > p.maxHp * .7) { this.say('settide', p.x, p.z, { i: p.id, a: +(p.attackAim ?? p.aim ?? 0).toFixed(3) }); this.shot(p, p.attackAim ?? p.aim ?? 0, 19, 11, { life: .62, push: 3, look: 'seaknight', pierce: true }); } return ok;
    }
    tickHero(p, dt) { super.tickHero(p, dt); if (this.alive(p)) this.tickSea(p, dt); else p.breath = 1; }
    view(p) { const v = super.view(p); if (p.breath < 1) v.ba = +p.breath.toFixed(2); return v; }
  };
  return Object.freeze({ id: 'coral', kinds, roster, tier, WANT, WIND, SHY, boss: 'lanternfish', moves, LONG, trials, scripts, extend, open });
})();
