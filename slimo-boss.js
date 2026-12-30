'use strict';
// Boss fights of 8.0. Every boss fights to its own rhythm: a few attacks it is known for, a moment out of breath, and the Triple
// Counter, three blows in slow motion that must be slapped back. Also the checkpoints close to every boss.
// Rules only: the browser and the Worker both run this file. Loads after slimo-story.js and before slimo-realm.js.
// Pictures: slimo-boss-ui.js.
globalThis.SlimoBoss = (() => {
  const W = globalThis.SlimoWorld, TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ------------------------------------------------------------ the Triple Counter
  // beats: when the three blows land, in seconds. fake: a blow that is pulled back; slapping at it is a mistake. One pattern is
  // taken each time, later phases come faster. share is what a miss costs, of all your health.
  const trials = {
    brigand: { share: .2, name: 'Three Knives', beats: [[1.7, 2.7, 3.7], [1.7, 2.5, 3.8], [1.8, 3, 3.7]] },
    abomination: { share: .2, name: 'Sludge Fists', beats: [[2, 3.4, 4.8], [1.9, 3.6, 4.6]] },
    necromancer: { share: .3, name: 'Howling Souls', beats: [[2, 3.3, 4.2], [1.8, 2.8, 4.5]], fake: [[2.7], [3.8]] },
    commander: { share: .3, name: 'Fire At Will', beats: [[1.8, 2.45, 3.9], [2.2, 3.4, 4.05], [1.7, 2.4, 3.1]] },
    mage: { share: .3, name: 'Star Trick', beats: [[1.9, 3.5, 4.4], [2.6, 3.4, 4.9]], fake: [[2.9], [1.8, 4.3]] },
    warlord: { share: .4, name: 'Hammer Of The Forge', beats: [[2.4, 3.9, 4.6], [2, 3.8, 5.2]], fake: [[3.3], [3.1]] },
    paladin: { share: .3, name: 'The Good Sword', beats: [[1.7, 2.6, 3.5], [2, 2.8, 4]] },
    elf: { share: .3, name: 'Thorn Waltz', beats: [[1.7, 2.35, 3], [1.8, 2.9, 3.5]], fake: [[], [2.4]] },
    champion: { share: .4, name: 'None Have Won', beats: [[1.9, 2.7, 4.1], [2.3, 3.6, 4.2]], fake: [[3.4], [1.7, 3]] },
    ratking: { share: .4, name: 'The Shadow Hand', beats: [[2.1, 3.5, 4.3], [1.9, 2.8, 4.7]], fake: [[2.9], [3.8]] },
    raid: { share: .2, name: 'Colossal Slaps', beats: [[2.1, 3.5, 4.9]] }, ...globalThis.SlimoSeas.trials, ...globalThis.SlimoFarboss?.trials, ...globalThis.SlimoCheese?.trials
  };
  // How far off a slap may be, in seconds. Hard bosses are strict.
  const windowOf = share => share < .25 ? .21 : share < .35 ? .18 : .155;

  // ------------------------------------------------------------ the rhythm: what a boss does one after the other, for each phase
  // 'trial' is the Triple Counter, 'rest' a moment out of breath in which it takes more damage. gap: seconds between two attacks.
  const scripts = {
    brigand: { gap: 1.5, list: [['knives', 'trial', 'dashes', 'rest', 'charge', 'knives', 'rest'], ['traps', 'dashes', 'trial', 'knives', 'rest', 'vanish', 'rest'], ['vanish', 'dashes', 'trial', 'traps', 'knives', 'vanish', 'dashes', 'rest']] },
    abomination: { gap: 2.1, list: [['puddles', 'trial', 'gulp', 'rest', 'tide', 'rest'], ['tide', 'puddles', 'trial', 'gulp', 'rest', 'charge', 'rest'], ['gulp', 'tide', 'trial', 'puddles', 'tide', 'charge', 'rest']] },
    necromancer: { gap: 1.9, list: [['raise', 'trial', 'scythe', 'rest', 'ghosts', 'rest'], ['ghosts', 'scythe', 'trial', 'raise', 'rest', 'rain', 'rest'], ['ghosts', 'rain', 'trial', 'scythe', 'scythe', 'raise', 'ghosts', 'rest']] },
    commander: { gap: 1.7, list: [['volley', 'trial', 'ranks', 'rest', 'charge', 'rest'], ['ranks', 'volley', 'trial', 'charge', 'rest', 'firewall', 'rest'], ['firewall', 'ranks', 'trial', 'charge', 'volley', 'firewall', 'rest']] },
    mage: { gap: 1.6, list: [['twin', 'trial', 'blink', 'rest', 'rain', 'rest'], ['laser', 'blink', 'trial', 'twin', 'rest', 'rain', 'rest'], ['laser', 'rain', 'trial', 'blink', 'twin', 'laser', 'blink', 'rest']] },
    warlord: { gap: 2.2, list: [['lanes', 'trial', 'anvil', 'rest', 'charge', 'rest'], ['whirl', 'lanes', 'trial', 'anvil', 'rest', 'rain', 'rest'], ['anvil', 'whirl', 'trial', 'lanes', 'anvil', 'anvil', 'rest']] },
    paladin: { gap: 1.7, list: [['charge', 'trial', 'cross', 'rest', 'ring', 'rest'], ['shine', 'cross', 'trial', 'charge', 'rest', 'lanes', 'rest'], ['shine', 'charge', 'trial', 'cross', 'shine', 'cross', 'rest']] },
    elf: { gap: 1.5, list: [['rain', 'trial', 'dashes', 'rest', 'twin', 'rest'], ['shine', 'knives', 'trial', 'rain', 'rest', 'dashes', 'rest'], ['shine', 'twin', 'trial', 'dashes', 'rain', 'shine', 'rest']] },
    champion: { gap: 1.8, list: [['charge', 'trial', 'anvil', 'rest', 'cross', 'rest'], ['whirl', 'anvil', 'trial', 'charge', 'rest', 'volley', 'rest'], ['whirl', 'cross', 'trial', 'anvil', 'charge', 'anvil', 'rest']] },
    ratking: { gap: 1.9, list: [['rain', 'trial', 'tide', 'rest', 'lanes', 'rest'], ['shine', 'lanes', 'trial', 'twin', 'rest', 'tide', 'rest'], ['shine', 'rain', 'trial', 'tide', 'twin', 'lanes', 'rest']] },
    raid: { gap: 2.4, list: [['puddles', 'trial', 'tide', 'rest', 'twin'], ['gulp', 'puddles', 'trial', 'twin', 'rest', 'tide'], ['gulp', 'tide', 'trial', 'rain', 'rest', 'twin', 'puddles']] }, ...globalThis.SlimoSeas.scripts, ...globalThis.SlimoFarboss?.scripts, ...globalThis.SlimoCheese?.scripts
  };
  // How long an attack takes before the next one may start.
  const LONG = { dashes: 3.2, traps: .9, vanish: 2.7, gulp: 2.3, tide: 2.2, scythe: 1.5, ghosts: 2.1, ranks: 2.8, firewall: 3, blink: 2.6, laser: 4.4, anvil: 1.9, whirl: 3.3, cross: 2.2, shine: 2, knives: 1.3, volley: 1.9, twin: 1.6, rain: 1.8, raise: 1, puddles: 1.8, lanes: 1.2, ring: 1, charge: 1.2, ...globalThis.SlimoSeas.LONG, ...globalThis.SlimoFarboss?.LONG, ...globalThis.SlimoCheese?.LONG };

  // ------------------------------------------------------------ checkpoints: one before every boss
  const checks = W.checkpoints, TOUCH = 4;

  function extend(Realm, { kinds, ranks }) {
    const grounded = p => p.air < .55;
    return class extends Realm {
      constructor(...a) { super(...a); this.swells = []; this.lasers = []; this.snares = []; }
      born(m) { super.born(m); Object.assign(m, { trial: 0, rest: 0, veil: false, open: 0, whirl: 0, step: 0, beat: 2.2, tries: 0 }); return m; }
      prepare(p) { super.prepare(p); p.trial = null; p.check = 0; p.trialAt = -99; return p; }
      flags(m) { return super.flags(m) | (m.veil ? 4096 : 0) | (m.rest > this.time ? 8192 : 0) | (m.open > this.time ? 16384 : 0) | (m.whirl > this.time ? 32768 : 0); }
      near(x, z, r) { return super.near(x, z, r).filter(m => !m.veil); }
      each(run) { for (const p of this.players.values()) if (p.joined && this.alive(p)) run(p); }

      // ---- the rhythm
      boss(m, t, dt) {
        const plan = scripts[m.kind]; if (!plan) return super.boss(m, t, dt); if (m.trial) return;
        const was = m.phase, trick = m.trick ?? 2; m.special = 1e6; super.boss(m, t, dt); if (m.state !== 'chase') return; // The old one still counts the phases, calls helpers and jumps after runaways.
        if (m.phase !== was) { m.step = 0; m.beat = 1.5; m.rest = 0; } if ((m.trick ?? 2) > trick) m.beat = Math.max(m.beat, 1.5);
        m.beat -= dt; if (m.beat > 0 || m.wind > 0) return; const list = plan.list[Math.min(m.phase, plan.list.length - 1)], pick = list[m.step % list.length], gap = plan.gap * (1 - m.phase * .13), face = Math.atan2(t.x - m.x, t.z - m.z);
        if (pick === 'trial') { if (!this.dare(m, t)) { m.beat = .35; if (++m.tries < 12) return; } m.tries = 0; m.step++; m.beat = gap + .8; return; }
        m.step++; if (pick === 'rest') { const long = 1.9 - m.phase * .25; m.rest = this.time + long; m.beat = long + .35; m.cool = Math.max(m.cool, long + .4); this.say('btired', m.x, m.z, { m: m.id, t: long }); return; }
        m.beat = gap + (LONG[pick] || 1); if (pick === 'ring' || pick === 'charge') { m.plan = pick; m.wind = pick === 'ring' ? .9 : .75; this.telegraph(m, face); } else this[pick](m, t, face);
      }
      act(m, dt, people) {
        if (m.rank === 'boss' && m.hp > 0) {
          if (m.trial) { const p = this.players.get(m.trial); if (p?.trial?.m !== m.id) m.trial = 0; else { m.r = Math.atan2(p.x - m.x, p.z - m.z); m.kx = m.kz = 0; } return; }
          if (m.rest > this.time || m.veil) { const p = this.players.get(m.target); if (p && this.alive(p)) return; m.rest = 0; m.veil = false; }
          if (m.whirl > this.time) { const p = this.players.get(m.target); if (p?.joined && this.alive(p)) { this.walk(m, p.x, p.z, m.speed * 1.35, dt); if (this.time >= m.cut) { m.cut = this.time + .3; this.each(q => { if (q.air < 1.1 && far(q, m) < m.size + 2.4 && (q.cutAt || 0) < this.time) { q.cutAt = this.time + .7; this.wound(q, m.atk * .8, m, { push: 13, launch: 3.5, stun: .15 }); } }); } return; } m.whirl = 0; }
        } super.act(m, dt, people);
      }
      // Out of breath or beaten back, a boss takes half as much again.
      strike(p, m, power, o = {}) { if (m.veil) return 0; const hit = super.strike(p, m, power, o); if (hit && m.hp > 1 && (m.open > this.time || m.rest > this.time)) { const more = Math.min(m.hp - 1, Math.round(hit * .5)); m.hp -= more; m.hitBy.set(p.id, (m.hitBy.get(p.id) || 0) + more); } return hit; }
      slay(m, by) { if (m.trial) this.dismiss(m); super.slay(m, by); if (m.rank === 'boss') { this.swells = this.swells.filter(q => q.m !== m.id); this.lasers = this.lasers.filter(q => q.m !== m.id); this.snares = this.snares.filter(q => q.m !== m.id); } }

      // ---- the Triple Counter
      dare(m, p) {
        const T = trials[m.kind]; if (!T || !p.joined || !this.alive(p) || p.trial || p.leap || p.beam || p.suplex || p.air > .3 || far(p, m) > 15 || this.safe(p) || this.time - p.trialAt < 11 || p.stun > .1) return false;
        const a = Math.atan2(m.x - p.x, m.z - p.z), n = Math.floor(this.random() * T.beats.length), k = 1 - m.phase * .07, gap = m.size + 5; let at = null;
        for (const turn of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2]) { const x = p.x + Math.sin(a + turn) * gap, z = p.z + Math.cos(a + turn) * gap; if (W.isPositionWalkable(x, z, Math.min(1.6, m.size))) { at = { x, z }; break; } } if (!at) return false;
        const round = v => +(v * k).toFixed(3), beats = T.beats[n].map(round), fakes = m.phase || T.share > .35 ? (T.fake?.[n] || []).map(round) : [];
        m.x = at.x; m.z = at.z; m.kx = m.kz = 0; m.wind = 0; m.air = m.vy = 0; m.trial = p.id; m.r = Math.atan2(p.x - m.x, p.z - m.z); this.shots = this.shots.filter(q => !q.foe || far(q, p) > 20);
        Object.assign(p, { vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, attack: '', attackTime: 0, dashTime: 0, waiting: null, queued: null, airMove: 0, airCharge: 0, inv: 30 }); p.trial = { m: m.id, n: 0, share: T.share, end: this.time + beats[2] + 2.2, x: p.x, z: p.z };
        this.say('trial', p.x, p.z, { i: p.id, m: m.id, k: m.kind, b: beats, f: fakes, s: T.share, a: +m.r.toFixed(3), bx: +m.x.toFixed(2), bz: +m.z.toFixed(2) }); return true;
      }
      // Your own game judges the slap, because only it knows what you saw. The world keeps count.
      counter(p, n, good) {
        const T = p.trial, m = T && this.monsters.find(m => m.id === T.m); if (!T || !m) { this.free(p); return; } if (n !== T.n) return;
        if (!good) return this.punish(p, m); T.n++; p.en = Math.min(100, p.en + 12); Object.assign(p, { stun: 0, attack: '', attackTime: 0 }); this.startMove(p, 'slap'); this.say('trialhit', p.x, p.z, { i: p.id, m: m.id, n }); if (T.n < 3) return;
        this.free(p, 1.4); m.trial = 0; m.beat = 4.6; m.stun = 3.6; m.open = this.time + 3.9; const a = Math.atan2(m.x - p.x, m.z - p.z), n1 = Math.min(m.hp - 1, Math.round(m.maxHp * (m.raid ? .02 : .085))); m.hp -= Math.max(0, n1); m.hitBy.set(p.id, (m.hitBy.get(p.id) || 0) + n1); m.kx = Math.sin(a) * 34; m.kz = Math.cos(a) * 34; m.vy = 6.5; p.en = 100; p.trialAt = this.time;
        this.say('trialwin', m.x, m.z, { i: p.id, m: m.id, n: n1, k: m.kind }); this.tell(p, { t: 'counter', kind: m.kind }); this.strike(p, m, 30, { push: 0, heavy: true, el: 'Force' });
      }
      punish(p, m) {
        const T = p.trial, n = Math.round(p.maxHp * T.share), a = Math.atan2(p.x - m.x, p.z - m.z); this.free(p, 0); m.trial = 0; m.beat = 2; m.cool = Math.max(m.cool, 1.2); p.trialAt = this.time; this.say('trialfail', p.x, p.z, { i: p.id, m: m.id, n, s: T.share });
        if (p.hp > n) { p.hp -= n; p.hit = .27; p.stun = .55; p.inv = .9; p.lastHit = this.time; p.vy = 5.5; p.air = .05; p.kx = Math.sin(a) * 17; p.kz = Math.cos(a) * 17; this.emit('hit', p.x, p.z, { i: p.id, j: 0, color: p.color, nx: Math.sin(a), nz: Math.cos(a), damage: n, source: 'mob', chain: 0, heavy: true, height: 0 }); }
        else { p.hp = 1; this.wound(p, 1e7, m, { push: 17, launch: 5.5, stun: .5 }); }
      }
      free(p, safe = .5) { p.trial = null; p.inv = safe; }
      dismiss(m) { const p = this.players.get(m.trial); m.trial = 0; if (p?.trial?.m === m.id) { this.free(p, 1); this.say('trialend', p.x, p.z, { i: p.id }); } }
      // While it lasts nothing else touches you and you stay where you are.
      hold1(p) { const T = p.trial, m = this.monsters.find(m => m.id === T.m); if (!m || m.hp <= 0 || !this.alive(p)) { this.free(p, 1); this.say('trialend', p.x, p.z, { i: p.id }); return; } p.inv = Math.max(p.inv, 1); p.x = T.x; p.z = T.z; p.vx = p.vz = p.kx = p.kz = 0; if (this.time > T.end) this.punish(p, m); }
      press(p, name) { return p.trial ? false : super.press(p, name); }
      castSkill(p, key, to) { return p.trial ? { ok: false } : super.castSkill(p, key, to); }
      resolve(p) { if (p.trial && p.attack === 'slap') { if (!p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime) p.struck = true; return; } super.resolve(p); }
      travel(p, to) { if (!p.trial) super.travel(p, to); }
      receive(p, q) { if (q.t !== 'counter') return super.receive(p, q); this.counter(p, q.n | 0, q.ok === true); return true; }

      // ---- the pieces attacks are made of
      later1(m, wait, run) { this.after(wait, () => { if (m.hp > 0 && !m.trial && m.state === 'chase') run(); }); }
      // A wave that rolls outwards over the ground. Jump over it.
      swell(m, x, z, to, speed = 8.5, hurt = .9, from = 1) { this.swells.push({ m: m.id, x, z, r: from, to, speed, hurt: m.atk * hurt, hit: new Set() }); this.say('bwave', x, z, { k: m.kind, v: speed, to, from }); }
      // A straight strip of ground, wherever it starts.
      strip(m, x, z, a, l, w, wait, hurt = 1) {
        this.say('lane', x, z, { a: +a.toFixed(3), o: 0, l, w, t: +wait.toFixed(2) }); this.later1(m, wait, () => { const s = Math.sin(a), c = Math.cos(a); this.say('bstrip', x, z, { k: m.kind, a: +a.toFixed(3), l, w }); this.each(p => { const dx = p.x - x, dz = p.z - z, on = dx * s + dz * c; if (p.air < 1 && on > -.4 && on < l && Math.abs(dx * c - dz * s) < w + .25) this.wound(p, m.atk * hurt, { x: p.x - s, z: p.z - c }, { push: 7, launch: 3.8 }); }); });
      }
      // A slice of a circle in front of the boss.
      slice(m, a, half, r, wait, hurt = 1.1) { m.r = a; this.say('bcone', m.x, m.z, { k: m.kind, m: m.id, a: +a.toFixed(3), h: half, r, t: wait }); m.wind = 0; this.later1(m, wait, () => { this.say('bcut', m.x, m.z, { k: m.kind, a: +a.toFixed(3), h: half, r }); this.each(p => { if (p.air < 1.1 && far(p, m) < r + .3 && Math.abs(wrap(Math.atan2(p.x - m.x, p.z - m.z) - a)) < half + .06) this.wound(p, m.atk * hurt, m, { push: 9, launch: 4 }); }); }); }

      // ---- the new attacks
      // Brigand: three leaps through you, each aimed anew. Traps that lie about. And gone, and then behind you.
      dashes(m, t) { for (let i = 0; i < 3; i++) this.later1(m, i * 1.02 + .01, () => { const q = this.players.get(m.target); if (q && this.alive(q)) this.lunge(m, q); }); }
      traps(m, t) { const n = 5 + m.phase, turn = this.random() * TAU; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, d = i % 2 ? 3.2 : 5.6, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (!W.isPositionWalkable(x, z, .6)) continue; const id = ++this.uid; this.snares.push({ id, m: m.id, x, z, on: this.time + .9, off: this.time + 11, hurt: m.atk * .55 }); this.say('btrap', x, z, { n: id, t: 11, fx: +m.x.toFixed(1), fz: +m.z.toFixed(1) }); } }
      vanish(m, t) {
        this.say('bsmoke', m.x, m.z, { k: m.kind, m: m.id }); m.veil = true; m.cool = Math.max(m.cool, 2.6); this.after(1.05, () => { if (m.hp <= 0 || !m.veil) return; const p = this.players.get(m.target); if (!p || !this.alive(p)) { m.veil = false; return; } const v = Math.hypot(p.vx || 0, p.vz || 0), back = v > 1.5 ? Math.atan2(p.vx, p.vz) : p.r || 0; let at = null;
          for (const turn of [Math.PI, 2.4, -2.4, 1.6, -1.6, 0]) { const x = p.x + Math.sin(back + turn) * (m.size + 1.7), z = p.z + Math.cos(back + turn) * (m.size + 1.7); if (W.isPositionWalkable(x, z, Math.min(1.5, m.size))) { at = { x, z }; break; } } if (at) Object.assign(m, at); m.veil = false; this.say('bappear', m.x, m.z, { k: m.kind, m: m.id }); this.slice(m, Math.atan2(p.x - m.x, p.z - m.z), 1.15, 5.4, .62, 1.15); });
      }
      // Abomination: breathes you in, then bursts. And a wave of goo over the whole arena.
      gulp(m) { this.say('bgulp', m.x, m.z, { m: m.id, k: m.kind, r: 13, t: 1.6 }); m.cool = Math.max(m.cool, 2.4); for (let i = 1; i < 32; i++) this.later1(m, i * .05, () => this.each(p => { const d = far(p, m); if (d < 13 && d > m.size + 1.2 && !p.trial) { const k = 1.15 * (p.air > .3 ? .5 : 1); p.kx += (m.x - p.x) / d * k; p.kz += (m.z - p.z) / d * k; } })); this.after(.75, () => { if (m.hp > 0 && !m.trial) this.burst(m, m.x, m.z, 5.6, .95, 1.25); }); }
      tide(m) { const n = 1 + m.phase; this.say('warn', m.x, m.z, { r: 3.2, t: .8, m: m.id }); m.cool = Math.max(m.cool, 1.6 + n * .7); for (let i = 0; i < n; i++) this.later1(m, .8 + i * .85, () => { this.say('quake', m.x, m.z, { r: 3.2, m: m.id }); this.swell(m, m.x, m.z, 16, 8.6, .95, 1.5); }); }
      // Necromancer: a great scythe, one way and back. Ghost lights that wind outwards.
      scythe(m, t, face) { this.slice(m, face, 1.3, 7.2, .85); this.later1(m, 1.05, () => { const p = this.players.get(m.target); if (p) this.slice(m, Math.atan2(p.x - m.x, p.z - m.z), .8, 8.4, .6, 1.1); }); m.cool = Math.max(m.cool, 1.9); }
      ghosts(m) { const turn = this.random() * TAU, way = this.random() < .5 ? -1 : 1, arms = 2 + (m.phase > 0), n = 11 + m.phase * 2; this.say('warn', m.x, m.z, { r: 2.6, t: .7, m: m.id, rays: arms }); m.cool = Math.max(m.cool, 2.4); for (let i = 0; i < n; i++) this.later1(m, .7 + i * .13, () => { for (let j = 0; j < arms; j++) this.shot(m, turn + way * i * .37 + j / arms * TAU, 7.6, m.atk * .7, { look: m.kind, life: 2.5 }); }); }
      // Commander: his men run in rows with one gap. And a wall of fire that crosses the arena with a hole in it.
      ranks(m, t, face) { const lanes = 6, w = 1.35; m.cool = Math.max(m.cool, 2.6); let gap = Math.floor(this.random() * lanes); for (let j = 0; j < 2; j++) { const a = face + (j ? Math.PI / 2 : 0), s = Math.sin(a), c = Math.cos(a), hole = gap; gap = (gap + 2 + Math.floor(this.random() * 3)) % lanes; this.later1(m, j * 1.35 + .01, () => { const p = this.players.get(m.target) || t; for (let i = 0; i < lanes; i++) { if (i === hole) continue; const o = (i - (lanes - 1) / 2) * w * 2.05; this.strip(m, p.x - s * 11 + c * o, p.z - c * 11 - s * o, a, 22, w, 1.05, .95); } }); } }
      firewall(m, t, face) { const s = Math.sin(face), c = Math.cos(face), n = 9, L = 2.7, hole = 1 + Math.floor(this.random() * (n - 3)), x0 = m.x, z0 = m.z; m.cool = Math.max(m.cool, 2.8); for (let i = 0; i < 7; i++) this.later1(m, i * .27 + .01, () => { const k = Math.max(0, Math.min(n - 2, hole + (i > 3 ? 1 : 0))); for (let j = 0; j < n; j++) { if (j === k || j === k + 1) continue; const o = (j - (n - 1) / 2) * L, d = 2.6 + i * 2.7; this.burst(m, x0 + s * d + c * o, z0 + c * d - s * o, 1.5, .8, .95); } }); }
      // Mage: here, there, and there, leaving something behind each time. And a slow wheel of light.
      blink(m, t) { m.cool = Math.max(m.cool, 2.6); for (let i = 0; i < 3; i++) this.later1(m, .05 + i * .72, () => { const p = this.players.get(m.target) || t, x = m.x, z = m.z, a0 = Math.atan2(m.x - p.x, m.z - p.z); this.say('bblink', x, z, { k: m.kind, m: m.id }); this.burst(m, x, z, 3, .75, 1); for (const turn of [1.9, -1.9, 2.6, -2.6, 1.2, -1.2, .6]) { const a = a0 + turn, q = { x: p.x + Math.sin(a) * 6.5, z: p.z + Math.cos(a) * 6.5 }, ring = this.ring(m); if (W.isPositionWalkable(q.x, q.z, 1.3) && (!ring || far(q, ring) < ring.r - 1.5)) { m.x = q.x; m.z = q.z; break; } } m.r = Math.atan2(p.x - m.x, p.z - m.z); this.say('bappear', m.x, m.z, { k: m.kind, m: m.id }); if (i === 2) this.later1(m, .35, () => { const f = Math.atan2(p.x - m.x, p.z - m.z); for (const o of [-.4, -.2, 0, .2, .4]) this.shot(m, f + o, 11, m.atk * .75, { look: m.kind, life: 1.8 }); }); }); }
      laser(m, t, face) { const arms = 2 + (m.phase > 1), way = this.random() < .5 ? -1 : 1, a = face + Math.PI / arms, spin = way * (.95 + m.phase * .12), long = 3; m.cool = Math.max(m.cool, 4.4); m.rooted = this.time + 4.2; this.lasers.push({ m: m.id, arms, a, spin, on: this.time + 1, off: this.time + 1 + long, len: 15, hurt: m.atk * .85, hit: new Map() }); this.say('blaser', m.x, m.z, { m: m.id, k: m.kind, a: +a.toFixed(3), spin: +spin.toFixed(3), arms, len: 15, w: 1, t: long }); }
      // Warlord: up, and down again where you are going, and the ground rolls away from it. And round and round with the hammer.
      anvil(m, t) { const p = this.lead(t, .55), d = Math.min(15, Math.hypot(p.x - m.x, p.z - m.z)), a = Math.atan2(p.x - m.x, p.z - m.z), x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d, r = 3.4 + m.size * .3; m.r = a; m.cool = Math.max(m.cool, 1.9); this.say('warn', x, z, { r, t: 1.1 }); this.say('bleap', m.x, m.z, { m: m.id, k: m.kind }); m.kx = Math.sin(a) * d * 7.1; m.kz = Math.cos(a) * d * 7.1; m.vy = 9.9; m.air = .02; this.later1(m, 1.1, () => { this.say('quake', m.x, m.z, { r, m: m.id }); this.say('bslam', m.x, m.z, { k: m.kind, r }); this.each(p => { if (p.air < .9 && far(p, m) < r + .4) this.wound(p, m.atk * 1.25, m, { push: 11, launch: 4.5, stun: .25 }); }); this.swell(m, m.x, m.z, 13, 9, .85, r * .8); if (m.phase > 1) this.later1(m, .6, () => this.swell(m, m.x, m.z, 13, 9, .85, 2)); }); }
      whirl(m) { this.say('warn', m.x, m.z, { r: m.size + 2.4, t: .8, m: m.id }); m.cool = Math.max(m.cool, 4); this.later1(m, .8, () => { m.whirl = this.time + 2.5; m.cut = 0; this.say('bwhirl', m.x, m.z, { m: m.id, k: m.kind, t: 2.5, r: m.size + 2.4 }); }); this.later1(m, 3.35, () => { m.rest = this.time + 1; this.say('btired', m.x, m.z, { m: m.id, t: 1 }); }); }
      // The knights: a cross of light, then the other cross. And light everywhere, except in a few small circles.
      cross(m, t, face) { m.cool = Math.max(m.cool, 2); for (const j of [0, 1]) this.later1(m, j * .95 + .01, () => { for (let i = 0; i < 4; i++) this.strip(m, m.x, m.z, face + j * Math.PI / 4 + i * Math.PI / 2, 14, 1.5, .9, 1); }); }
      shine(m, t) {
        const a = this.ring(m) || { x: m.x, z: m.z, r: 14 }, R = a.r + 1.5, spots = []; for (let i = 0; i < 3 - (m.phase > 1); i++) { let best = null; for (let k = 0; k < 12; k++) { const b = this.random() * TAU, d = Math.sqrt(this.random()) * (a.r - 3), q = { x: a.x + Math.sin(b) * d, z: a.z + Math.cos(b) * d }; if (!W.isPositionWalkable(q.x, q.z, 1.2) || far(q, t) > 10 || far(q, m) < m.size + 2.4 || spots.some(o => far(o, q) < 6)) continue; best = q; break; } if (best) spots.push(best); } if (!spots.length) spots.push({ ...W.nearestWalkable(t.x + 3, t.z, 1) });
        m.cool = Math.max(m.cool, 2.2); this.say('bshine', a.x, a.z, { k: m.kind, r: R, t: 1.7, s: spots.map(q => [+q.x.toFixed(1), +q.z.toFixed(1), 2.3]) }); this.later1(m, 1.7, () => { this.say('bflash', a.x, a.z, { k: m.kind, r: R }); this.each(p => { if (far(p, a) < R && !spots.some(q => far(p, q) < 2.6)) this.wound(p, m.atk * 1.2, m, { push: 6, launch: 4.5, stun: .2 }); }); });
      }

      // ---- what rolls, turns and lies about
      tickPieces(dt) {
        for (const q of this.swells) { const was = q.r; q.r += q.speed * dt; this.each(p => { const d = far(p, q); if (!q.hit.has(p.id) && d > was - .75 && d < q.r + .55) { if (grounded(p)) { if (this.wound(p, q.hurt, q, { push: 8, launch: 4 })) q.hit.add(p.id); } } }); } this.swells = this.swells.filter(q => q.r < q.to);
        for (const q of this.lasers) { const m = this.monsters.find(m => m.id === q.m); if (!m || m.hp <= 0 || m.trial) { q.off = 0; continue; } if (this.time < q.on) continue; q.a += q.spin * dt; this.each(p => { if (p.air > .9 || (q.hit.get(p.id) || 0) > this.time) return; const dx = p.x - m.x, dz = p.z - m.z; for (let i = 0; i < q.arms; i++) { const a = q.a + i / q.arms * TAU, s = Math.sin(a), c = Math.cos(a), on = dx * s + dz * c; if (on > .5 && on < q.len && Math.abs(dx * c - dz * s) < .75) { q.hit.set(p.id, this.time + .8); this.wound(p, q.hurt, m, { push: 6, launch: 3 }); break; } } }); } this.lasers = this.lasers.filter(q => this.time < q.off);
        for (const q of this.snares) { if (this.time < q.on) continue; this.each(p => { if (q.off > this.time && grounded(p) && !p.trial && far(p, q) < 1.15) { q.off = 0; this.say('bsnap', q.x, q.z, { n: q.id }); if (this.wound(p, q.hurt, q, { push: 0, stun: .9 })) { p.kx = p.kz = p.vx = p.vz = 0; } } }); } this.snares = this.snares.filter(q => { if (q.off > this.time) return true; if (q.off) this.say('bgone', q.x, q.z, { n: q.id }); return false; });
      }
      // The wheel of light only turns while its boss stands still.
      walk(m, x, z, speed, dt) { return m.rooted > this.time ? far(m, { x, z }) : super.walk(m, x, z, speed, dt); }

      // ---- checkpoints
      tickChecks(p) {
        if (p.trial || (p.checkAt || 0) > this.time) return; p.checkAt = this.time + .25; const c = checks.find(c => far(c, p) < TOUCH); if (!c) return; const fresh = p.check !== c.id; if (fresh) { p.check = c.id; this.say('bcheck', c.x, c.z, { i: p.id, n: c.id }); this.tell(p, { t: 'check', id: c.id, name: c.name }); } if (fresh && this.time - (p.lastHit ?? -9) > 2) p.hp = p.maxHp;
      }
      // Beaten in the land of your checkpoint you wake up there, not in the city.
      backTo(p) { const c = checks.find(c => c.id === p.check); if (!c) return null; const castle = W.castle.near(p.x, p.z, 6); return (c.castle ? castle : !castle && W.landAt(p.x, p.z).id === c.zone && !W.inTown(p.x, p.z)) ? c : null; }
      tick(dt, now) {
        const back = []; for (const p of this.players.values()) if (p.joined && p.respawnAt) { p.trial = null; if (this.time + Math.min(.05, dt) >= p.respawnAt) { const c = this.backTo(p); if (c) back.push([p, c]); } }
        super.tick(dt, now); for (const [p, c] of back) { if (p.respawnAt) continue; Object.assign(p, W.nearestWalkable(c.x + Math.sin(c.yaw) * 1.9, c.z + Math.cos(c.yaw) * 1.9, 1)); p.r = p.aim = c.yaw; p.inv = 1.5; for (const e of this.events) if (e.type === 'spawn' && e.i === p.id) { e.x = p.x; e.z = p.z; } this.tell(p, { t: 'moved', aim: c.yaw }); this.say('arrive', p.x, p.z, { i: p.id }); }
        if (dt > 0) this.tickPieces(Math.min(.05, dt));
      }
      tickHero(p, dt) { super.tickHero(p, dt); if (this.alive(p)) { if (p.trial) this.hold1(p); this.tickChecks(p); } }
      view(p) { const v = super.view(p); if (p.check) v.ck = p.check; return v; }
    };
  }
  return Object.freeze({ trials, scripts, LONG, windowOf, checks, TOUCH, extend });
})();
