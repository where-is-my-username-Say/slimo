'use strict';
// Things worth looking for: eight hidden shrines with odd blessings, four cracked walls with treasure behind them, and
// chests that grow legs. Rules only, no drawing: the browser and the Worker both run this file. Where everything stands is
// decided in slimo-world.js. Loads after slimo-legend.js and before slimo-realm.js.
globalThis.SlimoSecrets = (() => {
  const W = globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), whole = (v, top) => Math.max(0, Math.min(top, Math.floor(Number.isFinite(v) ? v : 0)));
  const BLESS = 120, AGAIN = 45, HITS = 3, REBUILD = 600;
  // One blessing per shrine, in the order of SlimoWorld.shrines.
  const quirks = {
    giant: { name: 'Big Jelly', color: 0x7fe08a, text: 'You are huge and hit 25% harder.' }, bounce: { name: 'Boing Boing', color: 0xff9ad0, text: 'You bounce. You cannot not bounce.' }, hens: { name: 'Hen Parade', color: 0xfff0c0, text: 'Five hens follow you and heal you a little.' }, tiny: { name: 'Pocket Slime', color: 0x9fe8ff, text: 'Small, and 18% faster.' },
    twin: { name: 'Tiny Twin', color: 0xc9a4ff, text: 'A little you fights beside you.' }, disco: { name: 'Disco Fever', color: 0xff5fd0, text: 'You leave a rainbow. Some monsters have to dance.' }, coins: { name: 'Coin Belly', color: 0xffd45c, text: 'Coins fly to you from far away. 20% more of them.' }, hot: { name: 'Hot Feet', color: 0xff7a3c, text: 'The ground burns where you run.' }
  }, quirkIds = Object.keys(quirks);
  const shrineOf = id => W.shrines.find(s => s.id === id), quirkOf = id => quirkIds[(id - 1) % quirkIds.length];
  // Found shrines and opened walls of a save.
  const cleanFound = raw => ({ shrines: [...new Set((Array.isArray(raw?.shrines) ? raw.shrines : []).filter(id => !!shrineOf(id)))].sort((a, b) => a - b), walls: [...new Set((Array.isArray(raw?.walls) ? raw.walls : []).filter(id => W.secrets.some(s => s.id === id)))].sort((a, b) => a - b), mimics: whole(raw?.mimics, 1e6) });
  const firstPay = level => (80 + whole(level, 60) * 25) * (globalThis.SlimoPace?.coins || 1);

  function extend(Realm, { tiers, roster, kinds }) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.cracks = W.secrets.map(s => ({ ...s, hits: 0, back: 0 })); this.dens = W.dens.map(d => ({ ...d, back: 0 })); this.denAt = 0; }
      prepare(p) { super.prepare(p); Object.assign(p, { quirk: '', quirkUntil: 0, shrineAt: 0, wasUp: false, stepAt: 0 }); return p; }
      has5(p, id) { return p.quirk === id && p.quirkUntil > this.time; }
      // ---- shrines
      pray(p, id) {
        const s = shrineOf(id); if (!s || !this.alive(p) || far(p, s) > 5) return; if (p.shrineAt > this.time && p.quirk === quirkOf(id)) return this.tell(p, { t: 'nope', why: 'The shrine is still looking at you.' });
        p.quirk = quirkOf(id); p.quirkUntil = this.time + BLESS; p.shrineAt = this.time + AGAIN; this.clones = this.clones.filter(c => c.owner !== p.id || !c.twin); this.say('bless', s.x, s.z, { i: p.id, n: id }); this.tell(p, { t: 'shrine', id, quirk: p.quirk, time: BLESS });
        if (p.quirk === 'twin') { const at = W.nearestWalkable(p.x + 1, p.z + 1, .5); this.clones.push({ id: ++this.uid, owner: p.id, i: 0, n: 1, x: at.x, z: at.z, r: p.r || 0, until: this.time + BLESS, next: this.time + 1, power: 12, twin: true }); }
      }
      strike(p, m, power, o = {}) {
        const n = super.strike(p, m, power * (this.has5(p, 'giant') ? 1.25 : 1), o); if (n && m.hp > 0 && m.rank !== 'boss' && this.has5(p, 'disco') && !o.pal && this.random() < .12) { m.stun = Math.max(m.stun, 1.4); m.wind = 0; this.say('dance', m.x, m.z, { m: m.id }); } return n;
      }
      drop(p, x, z, coins, rank) { super.drop(p, x, z, this.has5(p, 'coins') ? Math.round(coins * 1.2) : coins, rank); }
      tickHero(p, dt) {
        super.tickHero(p, dt); const on = p.quirk && p.quirkUntil > this.time; if (p.quirk && !on) { p.quirk = ''; this.tell(p, { t: 'shrine', over: 1 }); } if (!on || !this.alive(p)) { p.wasUp = p.air > 0; return; } const out = !W.inTown(p.x, p.z), speed = Math.hypot(p.vx || 0, p.vz || 0);
        if (p.quirk === 'tiny' && out) p.pace = (p.pace || 1) * 1.18; if (p.quirk === 'hens' && out && p.hp < p.maxHp) this.mend(p, .012 * dt, true);
        if (p.quirk === 'bounce' && p.wasUp && !(p.air > 0) && speed > 1 && p.stun <= 0 && !p.attack && !(p.dashTime > 0)) { p.vy = 7.4; p.air = .02; this.say('boing', p.x, p.z, { i: p.id }); } p.wasUp = p.air > 0;
        if (p.quirk === 'hot' && out && speed > 2.5 && !(p.air > .5) && this.time >= p.stepAt) { p.stepAt = this.time + .3; this.fields.push({ id: ++this.uid, owner: p.id, kind: 'fire', x: p.x, z: p.z, r: 1.2, time: 1.8, age: 0, beat: .3, every: .6, power: 6, el: 'Fire' }); }
      }
      mend(p, share, quiet) { if (quiet) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * share); return; } return super.mend(p, share); }
      tickDrops(dt) { const bellies = [...this.players.values()].filter(p => this.alive(p) && this.has5(p, 'coins')); for (const p of bellies) for (const d of this.drops) if (d.to === p.id && d.coins) { const gap = far(p, d); if (gap < 24 && gap > 4) { d.x += (p.x - d.x) / gap * 16 * dt; d.z += (p.z - d.z) / gap * 16 * dt; } } super.tickDrops(dt); }
      // ---- cracked walls: three slaps
      resolve(p) {
        const type = p.attack, due = type && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; super.resolve(p); if (!due || type === 'spit' || !this.alive(p)) return;
        for (const c of this.cracks) { if (c.back > this.time) continue; const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d > c.r + 2.6) continue; const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - p.attackAim), Math.cos(Math.atan2(dx, dz) - p.attackAim)); if (type === 'slap' && Math.abs(off) > 1.1) continue; this.crack(c, p); }
      }
      crack(c, p) {
        c.hits++; this.say('crack', c.x, c.z, { i: p.id, n: c.hits, w: c.id }); if (c.hits < HITS) return; c.hits = 0; c.back = this.time + REBUILD; this.say('crumble', c.x, c.z, { i: p.id, w: c.id }); const t = tiers[c.tier], s = Math.sin(c.yaw), k = Math.cos(c.yaw), at = W.nearestWalkable(c.x + s * (c.r + 1.3), c.z + k * (c.r + 1.3), .6);
        for (const q of this.players.values()) if (this.alive(q) && far(q, c) < 12) { this.drop(q, at.x, at.z, t.coins[1] * 16, 'boss'); this.giveGear(q, at, c.tier, 'boss', 2); this.tell(q, { t: 'secret', id: c.id }); }
      }
      // ---- runaway chests
      tickDens() {
        if (this.time < this.denAt) return; this.denAt = this.time + 1; const people = [...this.players.values()].filter(p => this.alive(p) && !W.inTown(p.x, p.z));
        for (const d of this.dens) { if (d.back > this.time || this.monsters.some(m => m.den === d.id)) continue; const least = Math.min(...people.map(p => far(p, d)), 999); if (least > 48 || least < 16) continue; const m = { id: ++this.uid, summoned: -6, den: d.id, kind: 'mimic', gone: 1e9, node: { zone: d.zone, tier: d.tier, rank: 'normal', x: d.x, z: d.z } }; this.born(m); Object.assign(m, { awake: false, r: d.yaw, loot: 1.5 }); m.maxHp = m.hp = Math.round(m.hp * 1.5); this.monsters.push(m); }
      }
      act(m, dt, people) {
        if (m.kind !== 'mimic') return super.act(m, dt, people); const p = people.filter(q => this.alive(q)).sort((a, b) => far(a, m) - far(b, m))[0], d = p ? far(p, m) : 99;
        if (!m.awake) { m.state = 'idle'; if (d < 5.5 || m.hp < m.maxHp) { m.awake = true; m.state = 'chase'; m.gone = this.time + 26; this.say('mimic', m.x, m.z, { m: m.id }); } return; }
        if (this.time > m.gone) { this.say('poof', m.x, m.z, {}); this.say('news', m.x, m.z, { text: 'The chest ran off with its treasure.' }); this.denDone(m); this.monsters = this.monsters.filter(o => o !== m); return; } super.act(m, dt, people);
      }
      denDone(m) { const d = this.dens.find(d => d.id === m.den); if (d) d.back = this.time + 240; }
      slay(m, by) {
        if (m.kind === 'mimic') { this.denDone(m); for (const [id, n] of m.hitBy) { const p = this.players.get(id); if (!p?.joined || n < m.maxHp * .04) continue; this.drop(p, m.x, m.z, tiers[m.tier].coins[1] * 12, 'boss'); this.giveGear(p, m, m.tier, 'elite', 1); this.tell(p, { t: 'mimic' }); } this.say('chest', m.x, m.z, {}); }
        super.slay(m, by);
      }
      dropGear(p, m) { if (m.kind !== 'mimic') super.dropGear(p, m); }
      tick(dt, now) { super.tick(dt, now); if (dt > 0) this.tickDens(); }
      receive(p, m) { if (m.t === 'shrine') { this.pray(p, Number(m.id)); return true; } return super.receive(p, m); }
      view(p) {
        const v = super.view(p), near = o => Math.abs(o.x - p.x) < 64 && Math.abs(o.z - p.z) < 64; v.q = [...this.players.values()].filter(q => q.quirk && q.quirkUntil > this.time && near(q)).map(q => [q.id, quirkIds.indexOf(q.quirk), Math.ceil(q.quirkUntil - this.time)]);
        v.w = this.cracks.filter(near).map(c => [c.id, c.back > this.time ? HITS : c.hits]); v.y = this.monsters.filter(m => m.kind === 'mimic' && m.awake && near(m)).map(m => m.id); return v;
      }
    };
  }
  return Object.freeze({ BLESS, HITS, REBUILD, quirks, quirkIds, quirkOf, shrineOf, cleanFound, firstPay, extend });
})();
