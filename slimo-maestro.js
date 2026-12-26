'use strict';
// The last boss: a man at a piano, alone on an island in the far south. Everything he does falls on the beat of his song. In the first bar he
// plays you what is coming and the ground turns red in that rhythm, in the second bar it comes down in the same rhythm. Who slaps him on the
// beat hits harder. Three movements, each faster. You can fight him whenever you like: he waits for whoever steps on the stage.
// Pure rules, the browser and the Worker both run this file. Loads after slimo-tall-lands.js, before slimo-seas.js. What it looks and
// sounds like: slimo-maestro-ui.js. His body: sculpt/make-maestro.mjs. The song: music-boss-maestro.mp3, three parts of 32 bars.
globalThis.SlimoMaestro = (() => {
  const { K, add, S, C, TAU, far, r2, r3, wrap } = globalThis.SlimoWilds, W = globalThis.SlimoWorld, KIND = 'maestro', HP = 100000000, LEVEL = 125;
  const Q = W.isles.find(q => q.id === KIND) || null, A = Q?.arena;
  // How long a beat is in each movement. A phrase is two bars of four. The song begins LEAD seconds after he has seen you.
  const BEAT = [60 / 108, 60 / 120, 60 / 140], PHRASE = 8, LEAD = 3.4, NEAR = .15, AGAIN = 6, STAGE = 26, FATE = [4.5, 5, 5.5, 6];
  const plan = [
    ['fate', 'keys', 'fate', 'staff', 'pianos', 'silence', 'bow'],
    ['fate', 'baton', 'keys', 'pianos', 'waves', 'fate', 'silence', 'bow'],
    ['fate', 'keys', 'baton', 'pianos', 'staff', 'fate', 'waves', 'silence', 'bow']
  ];
  const beatOf = (m, time) => (time - m.song.t0) / m.song.P;
  const laneOf = (x, z, n) => { const s = S(A.yaw), c = C(A.yaw), off = (x - A.x) * c - (z - A.z) * s; return Math.floor((off + STAGE) / (STAGE * 2) * n); };

  // The last percent (slimo-tale.js). Whatever would take him below one million stops there, once for everybody whose tale has not begun. Nobody hurts
  // anybody any more, everyone sees the film, and when all have seen it, or it must be over, he counts as beaten, exactly once and with everything that
  // belongs to it. Whoever has the tale behind him fights to the end as ever.
  const TALE = globalThis.SlimoTale, FILM = 130;
  const extend = Base => class extends Base {
    mqEnds(m) { if (!TALE?.S.open || m.last || m.ended) return false; const list = [...m.hitBy].filter(([id, n]) => n >= m.maxHp * .04).map(([id]) => this.players.get(id)).filter(p => p?.joined && Math.hypot(p.x - A.x, p.z - A.z) < STAGE + 34); return list.some(p => !p.hero.tale) ? list : false; }
    mqLast(m, by, list) {
      m.hp = TALE.LAST; m.last = { by: by?.id ?? by, wait: new Set(list.filter(p => !p.hero.tale).map(p => p.id)), until: this.time + FILM }; m.song = null; m.state = 'idle'; m.stun = m.wind = 0; m.kx = m.kz = 0; m.still = m.last.until; this.movers = this.movers.filter(q => q.m !== m); this.swells = (this.swells || []).filter(q => q.m !== m.id); for (const p of list) p.inv = Math.max(p.inv || 0, FILM); this.say('mqlast', m.x, m.z, { m: m.id, i: m.last.by, p: [...m.last.wait] }); }
    // Someone has seen it, or did not want to.
    mqSeen(p) { for (const m of this.monsters) if (m.last?.wait.delete(p.id)) { p.inv = Math.min(p.inv || 0, 3); p.hero.tale = 1; } }
    mqSettle(m) { const by = this.players.get(m.last.by) || [...m.hitBy.keys()].map(id => this.players.get(id)).find(p => p?.joined); for (const p of this.players.values()) if (m.hitBy.has(p.id)) p.inv = Math.min(p.inv || 0, 3); m.last = null; m.ended = true; if (by) this.slay(m, by); else { m.hp = 0; m.deadAt = this.time; m.state = 'dead'; m.hitBy.clear(); } }
    born(m) { super.born(m); if (m.kind !== KIND) return m; Object.assign(m, { last: null, ended: false, maxHp: HP, hp: HP, song: null, g: 0, r: A.yaw, lone: 0, still: 0, quiet: true, trial: 0, grooves: new Map() }); return m; }
    receive(p, q) { if (q.t === 'taleseen') { this.mqSeen(p); return true; } return super.receive(p, q); }
    suit(m) { if (m.kind !== KIND) super.suit(m); } // His health is what it is, whoever comes.
    mqHere(p, more = 0) { return p.joined && this.alive(p) && !p.boat && Math.hypot(p.x - A.x, p.z - A.z) < STAGE + more; }
    // ------------------------------------------------------------ him
    act(m, dt, people) {
      if (m.kind !== KIND) return super.act(m, dt, people); if (m.last) return;
      const here = people.filter(p => this.mqHere(p, m.song ? 9 : -1));
      if (!m.song) { m.state = 'idle'; m.wind = 0; const seat = m.node; m.x += (seat.x - m.x) * Math.min(1, dt * 3); m.z += (seat.z - m.z) * Math.min(1, dt * 3); m.r = A.yaw + Math.PI; if (!here.length) m.quiet = true; else if (m.quiet && this.time > (m.wait || 0)) this.mqBegin(m, here[0]); return; }
      if (!here.length) { m.lone += dt; if (m.lone > 4) this.mqLeave(m); return; } m.lone = 0;
      let p = this.players.get(m.target); if (!p || !here.includes(p)) { p = here.sort((a, b) => far(a, m) - far(b, m))[0]; m.target = p.id; } m.state = 'chase';
      const beat = beatOf(m, this.time); if (beat >= m.song.next) this.mqPhrase(m, p, m.song.next);
      const part = m.hp > HP * .66 ? 0 : m.hp > HP * .33 ? 1 : 2; if (part > m.phase && !m.song.turn) m.song.turn = part;
      if (m.rest > this.time || this.time < m.song.t0) return; const face = Math.atan2(p.x - m.x, p.z - m.z); if (m.still <= this.time) m.r += wrap(face - m.r) * Math.min(1, dt * 7);
      // He walks. He does not run after anybody.
      if (m.still <= this.time && far(p, m) > 5.5 && Math.hypot(m.x - A.x, m.z - A.z) < STAGE - 5) this.walk(m, p.x, p.z, 2.5 + m.phase * .7, dt); else if (Math.hypot(m.x - A.x, m.z - A.z) >= STAGE - 5) this.walk(m, A.x, A.z, 2.5, dt);
    }
    mqBegin(m, p) { m.quiet = false; m.target = p.id; m.state = 'chase'; m.phase = 0; m.lone = 0; m.song = { id: ++this.uid, t0: this.time + LEAD, P: BEAT[0], next: 0, n: 0, turn: 0 }; m.still = this.time + LEAD; m.r = Math.atan2(p.x - m.x, p.z - m.z); m.grooves.clear(); this.say('mqstart', m.x, m.z, { m: m.id, i: p.id, t: LEAD }); this.say('mqsong', m.x, m.z, { m: m.id, p: 0, t: LEAD }); }
    mqLeave(m) { const id = m.id; this.say('mqstop', m.x, m.z, { m: id }); this.born(m); m.id = id; m.wait = this.time + 1; }
    // Runs at a beat of this song, and not when he is dead, gone or in the next movement.
    mqOn(m, beat, run) { const s = m.song; this.after(Math.max(.001, s.t0 + beat * s.P - this.time), () => { if (m.hp > 0 && m.song === s) { this.mqAt = beat; run(this.players.get(m.target) || m); } }); }
    // Seconds until so many beats after the one that is being played: counted from the song, so that small delays do not add up.
    mqIn(m, beats) { return Math.max(.02, m.song.t0 + (this.mqAt + beats) * m.song.P - this.time); }
    mqPhrase(m, p, at) {
      const s = m.song; if (s.turn) { // The next movement. He turns the page, the song starts again, faster.
        m.phase = s.turn; m.song = { id: ++this.uid, t0: s.t0 + (at + 4) * s.P, P: BEAT[m.phase], next: 0, n: 0, turn: 0 }; m.still = m.song.t0; this.say('mqpage', m.x, m.z, { m: m.id, p: m.phase }); this.say('mqsong', m.x, m.z, { m: m.id, p: m.phase, t: r3(m.song.t0 - this.time) }); return; }
      this.say('mqtick', m.x, m.z, { m: m.id, b: r3(beatOf(m, this.time)), p: m.phase }); const list = plan[m.phase], pick = list[s.n % list.length]; s.n++; s.next = at + (pick === 'silence' ? 12 : pick === 'bow' ? 8 : PHRASE); this['mq_' + pick](m, at, p); }
    // ------------------------------------------------------------ what he plays
    // A place on the ground: red for a whole bar, then it comes down. wait: in beats.
    mqDrop(m, at, wait, r, hurt, k) { const s = m.song, t = this.mqIn(m, wait); this.say('mqfall', r2(at.x), r2(at.z), { r, t: r3(t), k, p: r3(s.P) }); this.after(t, () => { if (m.hp > 0 && m.song === s) this.each(p => { if (p.air < 1.6 && Math.hypot(p.x - at.x, p.z - at.z) < r + .35) this.wound(p, m.atk * hurt, at, { push: 9, launch: 4.5 }); }); }); }
    mqAhead(p, t, m) { const v = Math.hypot(p.vx || 0, p.vz || 0), k = v > 1 ? t : 0; let x = p.x + (p.vx || 0) * k, z = p.z + (p.vz || 0) * k; const d = Math.hypot(x - A.x, z - A.z); if (d > STAGE - 1) { x = A.x + (x - A.x) / d * (STAGE - 1); z = A.z + (z - A.z) / d * (STAGE - 1); } void m; return { x, z }; }
    // Da, da, da, DUM. Three small ones where you go, and one that is as big as half the stage.
    mq_fate(m, at) { const n = m.phase > 1 ? 2 : 1, off = at + 0; for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) this.mqOn(m, off + FATE[i] - 4 + j * 2, p => { const big = i === 3; if (big && j < n - 1) return; this.mqDrop(m, big ? { x: p.x, z: p.z } : this.mqAhead(p, .22 + i * .1, m), 4, big ? 8.2 : 2.9, big ? 1.5 : .8, big ? 'dum' : 'da'); if (big) this.mqOn(m, off + FATE[3] + j * 2, () => this.swell(m, m.x, m.z, 30, 9.5, .7, 2)); }); }
    // The stage is a keyboard. What lights up goes down.
    mq_keys(m, at) { const N = 12, hits = m.phase ? [4, 5, 6, 7] : [4, 6], s = m.song, from = Math.floor(this.random() * 2); m.still = this.time + PHRASE * s.P; hits.forEach((b, i) => { const set = []; for (let k = 0; k < N; k++) if ((k + i + from) % 2 === 0) set.push(k); this.mqOn(m, at + b - 4, () => this.say('mqkeys', A.x, A.z, { a: r3(A.yaw), n: N, k: set, t: r3(this.mqIn(m, 4)) })); this.mqOn(m, at + b, () => this.each(p => { if (p.air < .9 && this.mqHere(p, 2) && set.includes(laneOf(p.x, p.z, N))) this.wound(p, m.atk * .9, { x: p.x - .1, z: p.z }, { push: 4, launch: 6 }); })); }); }
    // Notes, in rings, one ring a beat. Every ring stands a little to the side of the last one.
    mq_staff(m, at) { const n = 11 + m.phase * 2, turn = this.random() * TAU, side = this.random() < .5 ? -1 : 1; m.still = this.time + PHRASE * m.song.P; for (let b = 0; b < 8; b++) this.mqOn(m, at + b, () => { for (let i = 0; i < n; i++) this.mover(m, { k: 'mqnote', a: turn + i / n * TAU + side * b * .17, v: 8.5 + m.phase * 1.2, T: 2.9, r: .62, h: 1.15, hurt: .6, push: 6 }); }); }
    // Grand pianos. From above.
    mq_pianos(m, at) { const list = m.phase > 1 ? [4, 5, 6, 7] : m.phase ? [4, 5.5, 7] : [4, 6]; list.forEach((b, i) => this.mqOn(m, at + b - 4, p => this.mqDrop(m, i % 2 ? this.mqAhead(p, .5, m) : { x: p.x, z: p.z }, 4, 4.6, 1.35, 'piano'))); }
    // Four beats, as every conductor beats them: down, left, right, up.
    mq_baton(m, at) { const s = m.song; m.still = this.time + PHRASE * s.P; let face = 0; this.mqOn(m, at, p => { face = Math.atan2(p.x - m.x, p.z - m.z); }); [[0, .95], [PI2, .95], [-PI2, .95], [Math.PI, 1.9]].forEach(([turn, w], i) => { this.mqOn(m, at + i + .01, () => this.say('mqarc', r2(m.x), r2(m.z), { m: m.id, a: r3(face + turn), w, l: 15, t: r3(this.mqIn(m, 3.99)) })); this.mqOn(m, at + 4 + i, () => { const a = face + turn; m.r = a; this.each(p => { const d = far(p, m); if (p.air < 1.4 && d < 15.4 && (d < 1.4 || Math.abs(wrap(Math.atan2(p.x - m.x, p.z - m.z) - a)) < w + .3 / d)) this.wound(p, m.atk, m, { push: 13, launch: 4 }); }); }); }); }
    // The hall shakes. Jump when it reaches you.
    mq_waves(m, at) { m.still = this.time + PHRASE * m.song.P; for (const b of [0, 2, 4, 6]) this.mqOn(m, at + b, () => { this.say('quake', m.x, m.z, { r: 3.4, m: m.id }); this.swell(m, m.x, m.z, 32, 9 + m.phase, .85, 1.6); }); if (m.phase) for (const b of [1, 3, 5]) this.mqOn(m, at + b, p => this.mqDrop(m, { x: p.x, z: p.z }, 3, 2.8, .8, 'da')); }
    // Nothing. All lights out, only a few spots stay. Then everything at once, everywhere but there.
    mq_silence(m, at) {
      const s = m.song, spots = [], n = 3 - (m.phase > 1 ? 1 : 0), turn = this.random() * TAU; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, d = 9 + this.random() * 8; spots.push({ x: r2(A.x + S(a) * d), z: r2(A.z + C(a) * d) }); } m.still = this.time + 12 * s.P;
      this.mqOn(m, at + .01, () => this.say('mqhush', A.x, A.z, { m: m.id, s: spots.flatMap(q => [q.x, q.z]), r: 4.2, t: r3(this.mqIn(m, 7.99)), p: r3(s.P) }));
      this.mqOn(m, at + 8, () => { this.each(p => { if (!this.mqHere(p, 6) || spots.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 4.2 + .3)) return; this.wound(p, m.atk * 2.3, m, { push: 20, launch: 8, stun: .3 }); }); });
    }
    // And that has cost him something. He bows, and for eight beats he is yours.
    mq_bow(m) { const long = 8 * m.song.P; m.rest = m.open = this.time + long; m.still = m.rest; this.say('btired', m.x, m.z, { m: m.id, t: r2(long) }); }
    boss(m, t, dt) { if (m.kind !== KIND) super.boss(m, t, dt); }
    // ------------------------------------------------------------ slapping on the beat
    strike(p, m, power, o = {}) {
      if (m.kind !== KIND) return super.strike(p, m, power, o); if (m.last) return 0; if (!m.song) { if (this.time < (m.wait || 0)) return 0; m.quiet = true; this.mqBegin(m, p); return 0; }
      if (o.basic && this.time >= m.song.t0) { const age = p.attack === 'slap' ? Math.max(0, p.duration - p.attackTime) : 0 /* what counts is when you pressed, not when it lands */, b = beatOf(m, this.time - age), off = Math.abs(b - Math.round(b)) * m.song.P, g = m.grooves.get(p.id) || { n: 0, at: -9 }, ok = off < NEAR; if (g.at !== Math.round(b)) { g.n = ok ? Math.min(8, g.n + 1) : Math.max(0, g.n - 2); g.at = ok ? Math.round(b) : -9; m.grooves.set(p.id, g); this.say('mqbeat', m.x, m.z, { i: p.id, n: g.n, ok }); } power *= ok ? 1.8 + g.n * .2 : 1.2; } else power *= .4; // Tricks do not impress him. Rhythm does.
      return super.strike(p, m, power, o);
    }
    slay(m, by) { if (m.kind === KIND && m.last) { m.hp = TALE.LAST; return; } if (m.kind === KIND) { const list = this.mqEnds(m); if (list) return this.mqLast(m, by, list); } if (m.kind === KIND) { m.song = null; this.movers = this.movers.filter(q => q.m !== m); this.say('mqend', m.x, m.z, { m: m.id, i: by.id }); } super.slay(m, by); }
    tickMonsters(dt) { // He is back on his chair a few seconds later. To play again: leave the stage and come back, or slap him.
      for (const m of this.monsters) if (m.kind === KIND && m.hp > 0) { if (m.last) { m.hp = TALE.LAST; if (this.time > m.last.until || ![...m.last.wait].some(id => this.players.get(id)?.joined)) this.mqSettle(m); } else if (TALE && m.hp <= TALE.LAST) { const list = this.mqEnds(m); if (list) this.mqLast(m, [...m.hitBy.keys()].at(-1), list); } }
      for (const m of this.monsters) if (m.kind === KIND && m.hp <= 0 && this.time - m.deadAt > AGAIN) { const id = m.id; this.born(m); m.id = id; m.quiet = false; m.wait = this.time + 1.5; this.say('mborn', m.x, m.z, { m: m.id }); } super.tickMonsters(dt); }
  };
  const PI2 = Math.PI / 2;
  if (Q) add({
    id: KIND, boss: KIND, extend, tier: { hp: 2600000, def: 760, atk: 5200, elite: 3.5, big: 3.7, cap: 104, xp: 9000, coins: [900, 1200] },
    kinds: { [KIND]: K('Ludwig van Beethoven', 1.62, 1, 1, 2.5, 'boss', 5, 2, 0xd8c8a8) }, roster: Array(12).fill(KIND), SHY: [], WANT: {}, WIND: {}, TELL: {}, GO: {}, ARMOUR: {}, BOSS: {}, FX: {
      // The set of his clothes: every third hit, da da da DUM.
      fifth: (R, p, at) => { [0, .14, .28, .52].forEach((t, i) => R.after(.04 + t, () => { if (!R.alive(p)) return; const big = i === 3, r = big ? 5.4 : 2.4; R.say('mqfall', r2(at.x), r2(at.z), { r, t: .02, k: big ? 'dum' : 'da', i: p.id, p: .3 }); for (const m of R.near(at.x, at.z, r)) R.strike(p, m, big ? 58 : 13, { push: big ? 14 : 2, lift: big ? 7 : 2, stun: big ? .6 : .1, heavy: big, el: 'Force' }); })); }
    },
    moves: { [KIND]: ['fate'] }, LONG: {}, trials: {}, scripts: {}
  });
  return Object.freeze({ KIND, HP, LEVEL, BEAT, LEAD, NEAR, PHRASE, STAGE, FATE, plan, arena: A, isle: Q, laneOf });
})();
