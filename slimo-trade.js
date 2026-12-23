'use strict';
// Trade: orders from the trading house, the depots and the harbour, the wooden cart you pull yourself, packages that fall off when you
// go too fast round a corner, robbers on the road, and what it all pays. Pure rules: the browser and the Worker both run this file.
// Where things stand: slimo-world.js (W.trade). Pictures and buttons: slimo-trade-ui.js. Loads after slimo-seas.js.
globalThis.SlimoTrade = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, M = globalThis.SlimoMarket, G = globalThis.SlimoGiant, T = W.trade, TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const SLOT = 480, LONG = 3.3, REACH = 7.5, NEAR = 6.5, KEEP = 60, LOAD = 2.2; // LONG: from your hands to the axle. LOAD: how long the workers need.
  // What each place sells. The others want it.
  const GOODS = {
    city: [['bread', 'Warm bread', 0xd9a054], ['tools', 'New tools', 0x8a97a6], ['cloth', 'Rolls of cloth', 0xd8486a]], meadow: [['honey', 'Honey', 0xffb52e], ['flowers', 'Flowers', 0xff8fb4]], hollow: [['soup', 'Bog soup', 0x8fae4a], ['mushrooms', 'Mushrooms', 0xd05a4a]], lake: [['ice', 'Blocks of ice', 0xa8e4ff], ['fish', 'Frozen fish', 0x7fb0d0]],
    ruins: [['blankets', 'Blankets', 0xb8503c], ['maps', 'Old maps', 0xd8c08a]], crystals: [['lenses', 'Lenses', 0xb58cff], ['lamps', 'Glow lamps', 0x6fe0e8]], obsidian: [['coal', 'Coal', 0x4a4a55], ['nails', 'Iron nails', 0x9aa0aa]], desert: [['dates', 'Sweet dates', 0xa8642c], ['glass', 'Desert glass', 0x9fe8e0]], coral: [['pearls', 'Pearls', 0xf4e8f4], ['salt', 'Sea salt', 0xe8f4f8]],
    candy: [['sugar', 'Sugar', 0xffb0d8], ['toffee', 'Toffee', 0xc8782c]], carnival: [['masks', 'Masks', 0xb060e0], ['fireworks', 'Fireworks', 0xff5a5a]], clock: [['clocks', 'Clocks', 0xd9a24a], ['springs', 'Springs', 0xc0c8d4]], sky: [['feathers', 'Cloud feathers', 0xf0f6ff], ['silk', 'Sky silk', 0x9fc8ff]], dark: [['roses', 'Dark roses', 0xb0203c], ['candles', 'Black candles', 0x5a4a70]],
    saffra: [['carpets', 'Carpets', 0xb8384c], ['brass', 'Brass lamps', 0xe8b040], ['tiles', 'Blue tiles', 0x3f8fd0]], spice: [['saffron', 'Saffron', 0xf08a1c], ['pepper', 'Pepper', 0x6a4a3a]], wreck: [['rope', 'Good rope', 0xc8a878], ['biscuit', 'Ship biscuits', 0xd8a860]], salt: [['crystals2', 'Salt crystals', 0xd8ecf8], ['mirrors', 'Mirrors', 0xa8d0ec]], honey: [['wax', 'Candle wax', 0xf4e4b0], ['jelly', 'Royal jelly', 0xf0a020]],
    canyon: [['chilli', 'Dried chilli', 0xd83a2c], ['clay', 'Red clay', 0xb8603c]], bamboo: [['paper', 'Fine paper', 0xf6eedc], ['tea', 'Green tea', 0x7ab04a]], thunder: [['hides', 'Drum skins', 0xe0c090], ['grain', 'Golden grain', 0xe8c050]], temple: [['jade', 'Jade', 0x3fae7c], ['cocoabeans', 'Cocoa beans', 0x7a4a2c]]
  }, kindOf = id => { for (const [land, l] of Object.entries(GOODS)) for (const g of l) if (g[0] === id) return { id, name: g[1], color: g[2], land }; const g = M?.rareGoods.find(q => q[0] === id); return g ? { id, name: g[1], color: g[2], land: '', big: true } : null; }, allGoods = Object.values(GOODS).flat().map(g => g[0]);
  // Every place with a board. city: the trading house. port: the harbour. Then the depots of the lands, then those of the islands.
  const places = { city: { id: 'city', name: 'The Trading House', x: T.house.x, z: T.house.z, yaw: T.house.yaw, world: T.house.world, at: T.house.world(0, 5.2), board: T.house.world(-6.2, 3.4) }, port: { id: 'port', name: 'The Harbour', x: T.harbour.x, z: T.harbour.z, yaw: T.harbour.yaw, world: T.harbour.world, at: T.harbour.world(0, -8), board: T.harbour.world(3.4, -12.2) } };
  for (const d of T.depots) places[d.id] = { id: d.id, name: d.name, x: d.x, z: d.z, yaw: d.yaw, world: d.world, at: d.world(0, 2.6), board: d.world(-3.2, .8), level: W.land(d.zone).level }; for (const q of T.quays) places[q.id] = { id: q.id, name: q.depot.name, x: q.depot.x, z: q.depot.z, yaw: q.depot.yaw, world: q.depot.world, at: q.depot.world(0, 2.6), board: q.depot.world(-3.2, .8), level: W.land(q.id).level, isle: true, quay: { x: q.x, z: q.z, yaw: q.yaw } };
  // The other side of the sea: Saffra has a quay of its own; its lands are reached by road from there.
  for (const d of T.inland || []) places[d.id] = { id: d.id, name: d.name, x: d.x, z: d.z, yaw: d.yaw, world: d.world, at: d.id === 'saffra' ? d.world(0, 4) : d.world(0, 2.6), board: d.id === 'saffra' ? d.world(-6, 3) : d.world(-3.2, .8), level: W.land(d.zone)?.level || 57, ...(d.id === 'saffra' ? { isle: true, quay: d.quay, second: true } : { far: true }) };
  const lands = T.depots.map(d => d.id), isles = T.quays.map(q => q.id), farLands = (T.inland || []).filter(d => d.id !== 'saffra').map(d => d.id), SAFFRA = 56, seeded = n => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }, hash = s => { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }, slotAt = now => Math.floor(now / 1000 / SLOT);
  const trip = (a, b) => { const p = places[a], q = places[b]; if (p.far || q.far) return Math.max(60, far(p.at, q.at)) * 1.2; if (p.isle || q.isle) { const i = p.isle ? p : q, h = places.port.at; return far(i.quay, h); } return Math.max(40, far(p.at, q.at)) * 1.12; };
  // The orders on one board. The same for everyone who asks at the same time with the same level, so the world can check what you take.
  function orders(from, slot, level, open = [], hold = 6, rank = 0) {
    const p = places[from]; if (!p) return []; const r = seeded(hash(from + slot + ':' + level)), out = [], extra = rank >= 3 ? 1 : 0, want = M ? M.wanted(slot, allGoods) : '', make = (to, good, sea) => { const big = sea && hold > 6 ? [.3, .62, 1][out.length % 3] : 0, n = big ? Math.max(4, Math.round(hold * big * (.86 + r() * .14))) : 3 + Math.floor(r() * 4), fine = r() < .22, long = trip(from, to), each = (sea ? 26 + level * 8.4 : 8 + level * 3.1) * (.55 + .45 * long / (sea ? 420 : 125)) * (.92 + r() * .16) * (fine ? 1.6 : 1) * (n > 6 ? .8 + .4 / Math.sqrt(n) - .05 * Math.log(n / 6) : .8 + .4 / Math.sqrt(n)); const now = M ? M.price(good, slot) * (good === want ? M.WANTED : 1) : 1; out.push({ i: out.length, from, to, good, n, fine, sea, long: Math.round(long), pay: Math.max(2, Math.round(each * now)), slot, level, now: +now.toFixed(2), ...(good === want ? { want: 1 } : {}) }); }, pick = l => l[Math.floor(r() * l.length)];
    if (from === 'city') { const can = lands.filter(id => places[id].level <= level + 3); for (let i = 0; i < 3 + extra; i++) { const left = can.filter(id => !out.some(o => o.to === id)); make(pick(left.length ? left : can), pick(GOODS.city)[0], false); } }
    else if (from === 'saffra') { const can = farLands.filter(id => places[id].level <= level + 6); for (let i = 0; i < 2 + extra; i++) { const left = can.filter(id => !out.some(o => o.to === id)); if (left.length) make(pick(left), pick(GOODS.saffra)[0], false); } make('port', pick(GOODS.saffra)[0], true); if (can.length) make('port', pick(GOODS[pick(can)])[0], true); }
    else if (p.far) for (let i = 0; i < 2 + extra; i++) make('saffra', GOODS[from][(i + slot) % 2][0], false);
    else if (from === 'port') { const can = [...isles, 'saffra'].filter(id => open.includes(id) && places[id]); for (let i = 0; i < Math.min(3 + extra, can.length); i++) { const left = can.filter(id => !out.some(o => o.to === id)); make(pick(left), pick([...GOODS.city, ...GOODS.meadow, ...GOODS.crystals])[0], true); } }
    else if (p.isle) for (let i = 0; i < 2; i++) make('port', GOODS[from][(i + slot) % 2][0], true); else for (let i = 0; i < 2; i++) make('city', GOODS[from][(i + slot) % 2][0], false);
    // Sometimes one of them is not like the others.
    if (M && rank >= 1 && out.length && r() < (rank >= 5 ? .6 : .32)) { const o = out[Math.floor(r() * out.length)], list = Object.keys(M.rare).filter(k => !o.sea || k === 'glass' || k === 'guarded'), id = list[Math.floor(r() * list.length)], q = M.rare[id], all = o.pay * o.n; o.rare = id; if (q.goods) { o.good = pick(q.goods)[0]; delete o.want; o.fine = false; } if (id === 'heavy') { o.pay = Math.round(all * q.times); o.n = 1; } else o.pay = Math.round(o.pay * q.times); if (id === 'express') { o.base = Math.round(o.pay / q.times); o.limit = Math.round(24 + o.long / 4.3); } }
    return out;
  }
  const reaches = h => (h?.level || 1) >= SAFFRA || (h?.isles || []).includes('dark'), rankOf = h => M ? clamp(h?.trader | 0, 0, M.ranks.length - 1) : 0, paved = (x, z) => W.onWay(x, z) || !!G && (G.roadAt(x, z) < 5.6 || G.inCity(x, z));
  const FAST = 7.4; // How quickly a full corner may come before things start to slide: speed times turning.

  function extend(Realm) {
    return class extends Realm {
      prepare(p) { super.prepare(p); p.job = null; return p; }
      nope(p, why) { this.tell(p, { t: 'nope', why }); }
      jobs(p, s, more = {}) { this.tell(p, { t: 'job', s, ...more }); }
      openTo(p) { return (p.hero.isles || []).concat(reaches(p.hero) ? ['saffra'] : [], I.next && this.target ? [this.target(p)?.id].filter(Boolean) : []); }
      take(p, from, i, slot) {
        const at = places[from]; if (!at || !this.alive(p) || p.boat || p.trial || p.beam || p.leap) return; if (p.job) return this.nope(p, 'You already carry an order.'); if (far(p, at.board) > REACH + 3 && far(p, at.at) > REACH + 3) return this.nope(p, 'Go to the board first.');
        const now = slotAt(Date.now()); if (Math.abs(now - slot) > 1) return this.nope(p, 'That order is gone.'); const o = orders(from, slot, p.hero.level, this.openTo(p), p.ship?.hold || 6, rankOf(p.hero))[i]; if (!o) return this.nope(p, 'That order is gone.'); if (o.sea && !((this.st(p) >> 13) & 1)) return this.nope(p, 'You need a boat for that.');
        const c = at.world(from === 'city' ? 2.4 : 2.2, from === 'city' ? 7.4 : 5.2), port = from === 'port'; p.job = { o, left: o.n, total: o.n, leg: port ? 'sea' : 'road', double: false, x: port ? places.port.at.x : c.x, z: port ? places.port.at.z : c.z, yaw: at.yaw + Math.PI / 2, on: false, ready: this.time + LOAD, shake: 0, down: [], ambush: !port && (!at.isle || !o.sea) && o.long > 70 && (o.rare === 'guarded' || this.random() < .5) ? .35 + this.random() * .3 : 0, again: o.rare === 'guarded' ? 1 : 0, start: far(at.at, this.goal(o)), idle: 0 }; this.jobs(p, 'take', { o, sea: port });
        if (at.isle && o.sea) p.job.leg = 'back'; if (o.limit) p.job.till = this.time + LOAD + o.limit;
      }
      // Where this part of the way ends. leg: road (by land), sea (packages are in the boat), quay (choose), isle (pulling on the island), back (from the island's depot to its quay), port (choose at home), home (pulling to the trading house).
      goal(o, leg) { const to = places[o.to], from = places[o.from]; if (leg === 'sea') return o.to === 'port' ? places.port.at : to.quay; if (leg === 'back') return from.quay; if (leg === 'quay') return to.quay; if (leg === 'home') return places.city.at; if (leg === 'port') return places.port.at; return to.at; }
      hitch(p, on) {
        const j = p.job; if (!j || j.leg === 'sea' || j.leg === 'quay' || j.leg === 'port' || j.on === on) return; if (on) { if (!this.alive(p) || p.boat || this.time < j.ready) return; const h = this.handle(j); if (far(p, h) > 3.4 && far(p, j) > 3.6) return; const a = Math.atan2(h.x - j.x, h.z - j.z); j.yaw = a; p.attack = ''; p.attackTime = 0; } j.on = on; j.shake = Math.min(j.shake, .4); this.say('hitch', j.x, j.z, { i: p.id, on: on ? 1 : 0 });
      }
      handle(j) { return { x: j.x + Math.sin(j.yaw) * LONG * .8, z: j.z + Math.cos(j.yaw) * LONG * .8 }; }
      spill(p, why) { const j = p.job; if (!j || j.left < 1 || this.time < (j.safe || 0)) return; const k = Math.max(1, Math.round(j.total / 8)), n = Math.min(j.left, k); j.left -= n; j.safe = this.time + 1.1; const a = j.yaw + Math.PI / 2 * (this.random() < .5 ? 1 : -1) + (this.random() - .5), d = 1.6 + this.random() * 1.1, at = W.nearestWalkable(j.x + Math.sin(a) * d, j.z + Math.cos(a) * d, .4); if (j.o.rare !== 'glass') j.down.push({ id: ++this.uid, x: +at.x.toFixed(2), z: +at.z.toFixed(2), n, until: this.time + 50 }); this.jobs(p, 'spill', { why: j.o.rare === 'glass' ? 'broke' : why, left: j.left, x: j.x, z: j.z }); }
      quit(p, why = 'quit') { const j = p.job; if (!j) return; p.job = null; this.jobs(p, why, { o: j.o }); }
      // The workers count what arrived. Broken or lost ones are not paid. All of them there: a little extra.
      pay(p, double) {
        const j = p.job, o = j.o, whole = j.left === j.total, late = j.till && this.time > j.till, each = late ? o.base : o.pay, coins = Math.round(each * j.left * (double ? 2 : 1) * (whole ? 1.15 : 1) * (1 + (p.gear?.greed || 0) * .5) * (1 + (M ? M.bonus(rankOf(p.hero)) : 0))); p.job = null; this.jobs(p, 'paid', { o, n: j.left, of: j.total, coins, double: double ? 1 : 0, whole: whole ? 1 : 0, ...(late ? { late: 1 } : {}), x: +p.x.toFixed(1), z: +p.z.toFixed(1) }); this.say('deal', p.x, p.z, { i: p.id });
      }
      choose(p, pull) { const j = p.job; if (!j || j.leg !== 'quay' && j.leg !== 'port') return; if (!pull) return this.pay(p, false); const q = j.leg === 'quay' ? places[j.o.to].quay : null, c = q ? W.nearestWalkable(q.x + Math.sin(q.yaw) * 3, q.z + Math.cos(q.yaw) * 3, 1) : places.port.world(2.6, -9.5); Object.assign(j, { leg: q ? 'isle' : 'home', double: true, x: c.x, z: c.z, yaw: q ? q.yaw : places.port.yaw + Math.PI, on: false, ready: this.time + LOAD, shake: 0, ambush: q ? 0 : this.random() < .4 ? .5 : 0, start: far(c, q ? places[j.o.to].at : places.city.at) }); this.jobs(p, 'load', { x: c.x, z: c.z }); }
      tickJob(p, dt) {
        const j = p.job; if (!j) return; const o = j.o, goal = this.goal(o, j.leg);
        for (let i = j.down.length - 1; i >= 0; i--) { const d = j.down[i]; if (this.alive(p) && far(p, d) < 1.9 && !p.boat) { j.down.splice(i, 1); j.left += d.n || 1; this.jobs(p, 'pick', { left: j.left }); } else if (this.time > d.until) { j.down.splice(i, 1); this.jobs(p, 'gone', { left: j.left }); } } if (!j.left && !j.down.length) return this.quit(p, 'lost');
        if (j.leg === 'sea') { if (p.swept && !j.storm) { j.storm = true; if (this.random() < .6 && j.left > 1) { j.left--; this.jobs(p, 'wet', { left: j.left }); } } if (!p.swept) j.storm = false; const near = far(p, goal), ashore = !W.sea.atSea(p.x, p.z); if (near < (ashore ? 16 : 11)) { j.leg = o.to === 'port' ? 'port' : 'quay'; this.jobs(p, 'dock', { leg: j.leg, pay: o.pay * j.left }); } return; }
        if (j.leg === 'quay' || j.leg === 'port') { if (far(p, goal) > 34) j.leg = 'sea'; return; }
        // The cart follows its shaft. Where the shaft pulls, there it turns.
        if (j.on && (!this.alive(p) || p.boat || p.leap || p.beam || far(p, j) > LONG + 5)) this.hitch(p, false);
        if (j.on) {
          const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), v = Math.hypot(p.vx || 0, p.vz || 0), turn = Math.abs(wrap(yaw - j.yaw)) / Math.max(dt, .001); if (d > LONG) { j.x = p.x - dx / d * LONG; j.z = p.z - dz / d * LONG; } else if (d < LONG - .5) { j.x = p.x - dx / d * (LONG - .5); j.z = p.z - dz / d * (LONG - .5); } j.yaw = yaw;
          j.bend = (j.bend || 0) + (Math.min(12, turn * v) - (j.bend || 0)) * Math.min(1, dt * 5); const rough = v > 2.5 && !paved(j.x, j.z), up = (p.air || 0) > .3; if (up && !j.up) j.shake += .34; j.up = up; j.shake = clamp(j.shake + dt * (Math.max(0, j.bend - FAST) * .34 + (rough ? .10 : 0) - (rough ? .02 : .20)), 0, 1.2); if (j.shake > 1) { j.shake = .3; this.spill(p, 'turn'); }
          p.pace = (p.pace || 1) * (o.rare === 'heavy' ? .66 : .84 - Math.min(8, j.left) * .012); p.en = Math.max(p.en || 0, 0); j.idle = 0;
          if (j.ambush && far(j, goal) < j.start * (1 - j.ambush)) { j.ambush = j.again ? .8 : 0; j.again = 0; this.rob(p); }
        } else { j.shake = Math.max(0, j.shake - dt * .5); j.idle = far(p, j) > KEEP ? (j.idle || 0) + dt : 0; if (j.idle > 90) return this.quit(p, 'left'); }
        if (far(j, goal) < NEAR || j.on && far(p, goal) < 3.2) { if (j.leg === 'back') { j.leg = 'sea'; j.on = false; j.down = []; this.jobs(p, 'aboard', { left: j.left }); } else this.pay(p, j.double); }
      }
      // Robbers jump out of the bushes. They are after the packages: every hit costs one, but it lies there and you can pick it up again.
      rob(p) { const z = W.landAt(p.x, p.z), zone = W.land(z?.id) || W.zones[0], kinds = globalThis.SlimoRealm.roster[zone.id]; if (!kinds) return; this.jobs(p, 'rob', {}); for (let i = 0; i < 3; i++) this.after(.3 + i * .35, () => { if (!p.joined || !p.job) return; const a = p.job.yaw + (i - 1) * 1.1 + (this.random() - .5) * .4, at = W.nearestWalkable(p.x + Math.sin(a) * 11, p.z + Math.cos(a) * 11, 1); if (W.inTown(at.x, at.z, 3)) return; const m = { id: ++this.uid, summoned: -3, rob: p.id, kind: zone.id === 'meadow' ? 'bandit' : kinds[Math.floor(this.random() * 6)], node: { zone: zone.id, tier: zone.tier, rank: 'normal', x: at.x, z: at.z } }; this.born(m); m.maxHp = m.hp = Math.round(m.hp * .6); m.state = 'chase'; m.target = p.id; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); }); }
      wound(p, amount, from, o) { const hit = super.wound(p, amount, from, o), j = p.job; if (hit && j && j.leg !== 'sea' && far(p, j) < 7 && this.random() < (from?.rob ? .75 : .4)) this.spill(p, 'hit'); return hit; }
      // Slapping, spitting and skills need both hands, so you let go of the shaft first. A jump is fine, but the packages jump too.
      press(p, name) { if (p.job?.on && name !== 'jump' && name !== 'emote') { if (name === 'dash') return false; this.hitch(p, false); } return super.press(p, name); }
      castSkill(p, key, to) { if (p.job?.on) this.hitch(p, false); return super.castSkill(p, key, to); }
      travel(p, to) { if (p.job) return this.nope(p, 'Not while you carry an order.'); return super.travel(p, to); }
      board(p, on) { if (on && p.job?.on) this.hitch(p, false); return super.board(p, on); }
      tickHero(p, dt) { super.tickHero(p, dt); if (p.job) this.tickJob(p, dt); }
      receive(p, m) {
        if (m.t === 'order') { if (m.do === 'take') this.take(p, String(m.from), m.i | 0, m.slot | 0); else if (m.do === 'hitch') this.hitch(p, m.on === true); else if (m.do === 'choose') this.choose(p, m.pull === true); else if (m.do === 'quit') this.quit(p); return true; } return super.receive(p, m);
      }
      view(p) {
        const v = super.view(p), f = n => Math.round(n * 100) / 100, row = (q, j) => [q.id, f(j.x), f(j.z), f(j.yaw), j.left, j.on ? 1 : 0, j.o.good, this.time < j.ready ? 1 : 0], all = []; for (const q of this.players.values()) if (q.joined && q.job && !['sea', 'quay', 'port'].includes(q.job.leg) && far(q.job, p) < 80) all.push(row(q, q.job)); if (all.length) v.ct = all;
        const j = p.job; if (j) v.jb = { l: j.leg, n: j.left, of: j.total, k: f(j.shake), on: j.on ? 1 : 0, r: this.time >= j.ready ? 1 : 0, ...(j.till ? { tl: Math.max(0, Math.ceil(j.till - this.time)) } : {}), ...(j.down.length ? { d: j.down.map(d => [d.id, d.x, d.z]) } : {}) }; return v;
      }
    };
  }
  // The part of your save: how much you traded so far.
  const clean = raw => ({ done: Math.floor(clamp(raw?.done || 0, 0, 1e7)), packs: Math.floor(clamp(raw?.packs || 0, 0, 1e7)), whole: Math.floor(clamp(raw?.whole || 0, 0, 1e7)), coins: Math.floor(clamp(raw?.coins || 0, 0, 1e12)), ...(M ? M.clean(raw) : {}) });
  return Object.freeze({ SLOT, LONG, LOAD, GOODS, kindOf, places, lands, isles, farLands, allGoods, reaches, paved, orders, slotAt, trip, extend, clean });
})();
