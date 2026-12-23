'use strict';
// Your own ship: four sizes, five things to make better on each, what they do on the water, cannons, damage and repairs. Pure rules:
// the browser and the Worker both run this file. How ships look: slimo-ship.js and slimo-fleet-ui.js. Loads after slimo-trade.js.
globalThis.SlimoFleet = (() => {
  const GU = globalThis.SlimoGuns, W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, clamp = (v, a, b) => v < a ? a : v > b ? b : v, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), MAX = 5;
  // 0 is the little boat with a slime on its nose. It is fast and cannot be sunk, but it carries only a few packages and has no cannons.
  const sizes = [
    { id: 'boat', name: 'Little boat', price: 0, level: 1, hull: 0, hold: 6, speed: 1, guns: 0, L: 2, text: 'Small, quick, and yours.' },
    { id: 'sloop', name: 'Sloop', price: 6000, level: 24, hull: 900, hold: 10, speed: 1.02, guns: 1, L: 5.4, text: 'One mast, one cannon on each side. Turns on a coin.' },
    { id: 'trader', name: 'Trader', price: 22000, level: 30, hull: 1700, hold: 20, speed: .98, guns: 2, L: 7.6, text: 'Two tall sails and a belly full of goods.' },
    { id: 'brig', name: 'Brig', price: 70000, level: 38, hull: 3200, hold: 32, speed: 1, guns: 4, L: 9.4, text: 'Made to fight, and made to come back.' },
    { id: 'galleon', name: 'Galleon', price: 210000, level: 48, hull: 6000, hold: 54, speed: .94, guns: 6, L: 12.2, text: 'A castle that swims.' }
  ];
  const parts = {
    hull: { name: 'Hull', text: 'Thicker planks, then iron over them.', step: .22 }, hold: { name: 'Hold', text: 'Room for more packages.', step: .15 }, sails: { name: 'Sails', text: 'More wind, more speed.', step: .045 },
    guns: { name: 'Cannons', text: 'More of them, and heavier balls.', step: .24 }, crew: { name: 'Crew', text: 'Load faster and mend the hull at sea.', step: .1 }
  }, partIds = Object.keys(parts), SHARE = [0, .16, .24, .36, .54, .8];
  const cost = (s, part, have) => have >= MAX ? 0 : Math.round(sizes[s].price * SHARE[have + 1] * ({ hull: 1, hold: .8, sails: .9, guns: 1.1, crew: .7 })[part] / 50) * 50;
  // The part of your save. s: which one you sail now. own: the sizes you bought. up: what you made better, for each size. hp: how whole it is, 0 to 1.
  const HUES = 8; function clean(raw) {
    const own = [0, ...[1, 2, 3, 4].filter(n => Array.isArray(raw?.own) && raw.own.includes(n))], up = {}; for (const n of own.slice(1)) { const q = raw?.up?.[n] || {}; up[n] = Object.fromEntries(partIds.map(k => [k, Math.floor(clamp(Number(q[k]) || 0, 0, MAX))])); } const s = own.includes(raw?.s) ? raw.s : 0; return { s, own, up, tro: (Number(raw?.tro) || 0) & 7, g: GU.list(raw?.g, GU.CELLS), d: GU.list(raw?.d, 4), gf: raw?.gf ? 1 : 0, hp: clamp(Number.isFinite(raw?.hp) ? raw.hp : 1, 0, 1), sail: Math.floor(clamp(Number(raw?.sail) || 0, 0, HUES - 1)), flag: Math.floor(clamp(Number(raw?.flag) || 0, 0, HUES - 1)) };
  }
  function stats(ship, s = ship?.s || 0) {
    const q = sizes[s], u = ship?.up?.[s] || {}, tro = ship?.tro || 0, k = id => (u[id] || 0) * parts[id].step, guns = q.guns ? Math.max(1, Math.round(q.guns * (.4 + .6 * (u.guns || 0) / MAX))) : 0;
    return { s, hull: Math.round(q.hull * (1 + k('hull')) * (tro & 4 ? 1.1 : 1)), hold: Math.round(q.hold * (1 + k('hold'))), speed: +(q.speed * (1 + k('sails')) * (tro & 2 && s ? 1.06 : 1)).toFixed(3), guns, ball: guns ? Math.round((58 + s * 16) * (1 + k('guns')) * (tro & 1 ? 1.1 : 1)) : 0, reload: +(3 * (1 - k('crew') * .8)).toFixed(2), mend: s ? .004 + .0022 * (u.crew || 0) : 0 };
  }
  const repair = ship => ship.s ? Math.round(sizes[ship.s].price * .12 * (1 - ship.hp) / 10) * 10 : 0;
  const ON = 13, OFF = 9, RANGE = 34, SHOT = 42; // ON: this far from every beach the big ship takes you up. Nearer than OFF you row.

  function extend(Realm) {
    return class extends Realm {
      prepare(p) { super.prepare(p); p.ship = null; p.out = false; p.hull = 1; p.head = 0; return p; }
      setHero(p, raw) { super.setHero(p, raw); this.rig(p, true); }
      rig(p, fresh) { const q = clean(p.hero.ship); p.ship = { ...stats(q), tro: q.tro, sail: q.sail, flag: q.flag, look: q.up[q.s] || {}, deck: q.d.slice(0, GU.SLOTS[q.s] || 0) }; if (fresh && !p.out) p.hull = q.hp; }
      open(x, z, d) { return W.sea.atSea(x, z) && W.sea.coast(x, z) < -d && !I.isleAt(x, z, d) && !(W.stacks || []).some(o => Math.abs(o.x - x) < 24 && Math.hypot(o.x - x, o.z - z) < o.r + d * .6); } // Rocks in the water are like a shore.
      sailing(p) { return !!(p.out && p.boat && p.ship?.s); }
      // Damage to the hull. The one who steers is safe as long as the ship floats.
      hurtShip(p, n, from, why = 'hit') {
        if (!this.sailing(p) || this.time < (p.whole || 0)) return false; const share = n / p.ship.hull; p.hull = Math.max(0, p.hull - share); p.lastHit = this.time; this.say('hull', p.x, p.z, { i: p.id, n: Math.round(n), k: +p.hull.toFixed(3), ...(from ? { a: +Math.atan2(from.x - p.x, from.z - p.z).toFixed(2) } : {}) }); if (this.random() < share * 2.4 && p.job && p.job.leg === 'sea' && p.job.left > 1) { p.job.left--; this.tell(p, { t: 'job', s: 'wet', left: p.job.left, hit: 1 }); }
        if (p.hull <= 0) this.sinkShip(p); else if (why !== 'quiet') this.tell(p, { t: 'ship', s: 'hp', hp: +p.hull.toFixed(3) }); return true;
      }
      // The ship breaks. You lose what was in it, not the ship: it is brought home, and mending it costs money.
      sinkShip(p) { const at = globalThis.SlimoTrade.places.port.at, to = W.nearestWalkable(at.x, at.z, 1); this.say('wreck', p.x, p.z, { i: p.id, s: p.ship.s, a: +(p.head || 0).toFixed(2) }); p.out = false; p.boat = false; p.hull = .15; p.whole = this.time + 6; if (p.job) this.quit(p, 'wreck'); this.tell(p, { t: 'ship', s: 'wreck', hp: p.hull }); this.after(2.6, () => { Object.assign(p, { x: to.x, z: to.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 2 }); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r || 0, name: 'The Harbour' }); }); }
      wound(p, amount, from, o) { if (this.sailing(p)) { if (p.hp > 0) this.hurtShip(p, amount * 1.1, from); return false; } return super.wound(p, amount, from, o); }
      targets(p) { return [...this.near(p.x, p.z, RANGE + 6)]; }
      // All cannons of one side, one after the other. The side is the one you look to.
      fireSide(p) {
        const q = p.ship; if (!this.sailing(p) || !q.guns || this.time < (p.gunsAt || 0)) return false; p.gunsAt = this.time + q.reload; const aim = p.aim ?? p.r ?? 0, e = Math.sin(aim - p.head) >= 0 ? 1 : -1, a = p.head + e * Math.PI / 2, list = this.targets(p).filter(m => !m.under && Math.abs(wrap(Math.atan2(m.x - p.x, m.z - p.z) - a)) < .95).sort((m, n) => far(m, p) - far(n, p)), L = sizes[q.s].L, to = [], codes = []; for (let i = 0; i < q.guns; i++) { const m = list[i % Math.max(1, Math.min(list.length, 3))], off = q.guns > 1 ? (i / (q.guns - 1) - .5) * L * 1.1 : 0, x0 = p.x + Math.sin(p.head) * off, z0 = p.z + Math.cos(p.head) * off, d = m ? Math.min(RANGE, far(m, { x: x0, z: z0 })) : RANGE * (.62 + this.random() * .3), b = m ? Math.atan2(m.x + (m.vx || 0) * .4 - x0, m.z + (m.vz || 0) * .4 - z0) : a + (this.random() - .5) * .16, x = x0 + Math.sin(b) * d, z = z0 + Math.cos(b) * d; const c = q.deck.length ? q.deck[i % q.deck.length] : 0; codes.push(c); to.push([+x.toFixed(1), +z.toFixed(1)]); this.after(i * .09 + d / SHOT, () => this.ball(p, x, z, q.ball, c)); }
        this.say('guns', p.x, p.z, { i: p.id, e, h: +p.head.toFixed(2), s: q.s, to, ...(codes.some(Boolean) ? { c: codes } : {}) }); return true;
      }
      ball(p, x, z, power, c = 0) {
        const q = GU.does(c), hits = []; power *= q.power; for (const m of this.near(x, z, 2.6)) if (this.strike(p, m, power, { x, z, push: 3, stun: q.stun || .15, heavy: true, el: 'Cannon', ...(q.slow ? { slow: q.slow } : {}), ...(q.freeze && m.rank !== 'boss' ? { freeze: q.freeze } : {}) })) hits.push(m); this.say('splash', x, z, { hit: hits.length, ...(c ? { c } : {}) }); if (!hits.length) return;
        if (q.burn) for (const m of hits) for (let i = 1; i < 4; i++) this.after(i * .7, () => { if (m.hp > 0 && this.strike(p, m, power * q.burn, { el: 'Ember' })) { this.say('gunscorch', m.x, m.z, {}); this.sunk(p, m); } });
        if (q.jumps) { const been = new Set(hits); let at = hits[0]; for (let i = 0; i < q.jumps; i++) { const next = this.near(at.x, at.z, 11).filter(m => !been.has(m) && !m.under && m.hp > 0).sort((a, b) => far(a, at) - far(b, at))[0]; if (!next) break; been.add(next); this.say('gunspark', at.x, at.z, { tx: +next.x.toFixed(1), tz: +next.z.toFixed(1) }); if (this.strike(p, next, power * .45, { x: at.x, z: at.z, stun: .2, heavy: true, el: 'Storm' })) hits.push(next); at = next; } }
        for (const m of hits) this.sunk(p, m);
      }
      // What you sink sometimes leaves a cannon behind. Once for each.
      sunk(p, m) { if (m.hp > 0 || m.gave) return; m.gave = true; const c = GU.drop(m, p.hero.level, this.random(), this.random()); if (c) this.tell(p, { t: 'ship', s: 'gun', c }); }
      press(p, name) { if (this.sailing(p) && ['slap', 'spit'].includes(name)) return this.fireSide(p); return super.press(p, name); }
      tickHero(p, dt) {
        super.tickHero(p, dt); const q = p.ship; if (!q) { this.rig(p, true); return; } const sea = p.boat && q.s > 0 && W.sea.atSea(p.x, p.z) && p.hull > 0; if (!sea) { if (p.out && this.alive(p) && p.hull > 0) this.tell(p, { t: 'ship', s: 'row' }); p.out = false; } else if (!p.out && this.open(p.x, p.z, ON) || p.out && !this.open(p.x, p.z, OFF)) { p.out = !p.out; this.tell(p, { t: 'ship', s: p.out ? 'aboard' : 'row' }); this.say('gust', p.x, p.z, { i: p.id, a: 0 }); }
        if (Math.hypot(p.vx || 0, p.vz || 0) > 1) p.head = Math.atan2(p.vx, p.vz); if (!p.out) return; p.pace = (p.pace || 1) * q.speed * (p.hull < .3 ? .84 : 1);
        if (q.mend && p.hull < 1 && this.time - (p.lastHit ?? -99) > 6) { p.hull = Math.min(1, p.hull + q.mend * dt); if (this.time > (p.mendAt || 0)) { p.mendAt = this.time + 3; this.tell(p, { t: 'ship', s: 'hp', hp: +p.hull.toFixed(3) }); } }
      }
      view(p) { const v = super.view(p), all = []; for (const q of this.players.values()) if (q.joined && this.sailing(q) && far(q, p) < 170) all.push([q.id, q.ship.s, Math.round(q.hull * 100), +(q.head || 0).toFixed(2), q.ship.look.sails || 0, q.ship.look.hull || 0, q.ship.guns, q.ship.sail, q.ship.flag, q.job?.leg === 'sea' ? q.job.left : 0, q.ship.tro, q.ship.deck.some(Boolean) ? q.ship.deck : 0]); if (all.length) v.sh = all; if (this.sailing(p)) v.gn = +clamp(((p.gunsAt || 0) - this.time) / p.ship.reload, 0, 1).toFixed(2); return v; }
    };
  }
  return Object.freeze({ MAX, sizes, parts, partIds, cost, clean, stats, repair, extend, RANGE, SHOT });
})();
