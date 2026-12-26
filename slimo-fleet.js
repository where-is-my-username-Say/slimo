'use strict';
// Your own ship: four sizes, five things to make better on each, what they do on the water, cannons and damage. Pure rules:
// the browser and the Worker both run this file. How ships look: slimo-ship.js and slimo-fleet-ui.js. Loads after slimo-trade.js.
globalThis.SlimoFleet = (() => {
  const GU = globalThis.SlimoGuns, W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, clamp = (v, a, b) => v < a ? a : v > b ? b : v, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), MAX = 5;
  // 0 is the little boat with a slime on its nose. It is fast and cannot be sunk, but it carries only a few packages and has no cannons.
  // pays: what the goods of one trip are worth, for a short one with half a load and for a long one with a full hold.
  // L and B: half its length and half its width in metres. They are as big as real ones: a slime at the wheel looks small, and that is the point.
  const TA = globalThis.SlimoTall, sizes = [
    { id: 'boat', name: 'Little boat', price: 0, level: 1, hull: 0, hold: 12, pays: [300, 1100], speed: 1, guns: 0, L: 2, B: 1, text: 'Small, quick, and yours.' },
    { id: 'sloop', name: 'Sloop', price: 6000, level: 24, hull: 900, hold: 40, pays: [1000, 5200], speed: 1.4, guns: 2, L: 31.8, B: 10.05, text: 'One tall mast, two cannons on each side. Turns on a coin.' },
    { id: 'trader', name: 'Trader', price: 22000, level: 30, hull: 1700, hold: 100, pays: [4200, 9200], speed: 1.32, guns: 3, L: 39.6, B: 12.6, text: 'Two tall sails and a belly full of goods.' },
    { id: 'brig', name: 'Brig', price: 70000, level: 38, hull: 3200, hold: 200, pays: [10000, 19000], speed: 1.38, guns: 5, L: 47.4, B: 14.7, text: 'Made to fight, and made to come back.' },
    { id: 'galleon', name: 'Galleon', price: 210000, level: 48, hull: 6000, hold: 450, pays: [20000, 42000], speed: 1.28, guns: 7, L: 58.2, B: 18.9, text: 'A castle that swims.' },
    { id: 'clipper', name: 'Clipper', price: 480000, level: 52, hull: 8200, hold: 700, pays: [35000, 68000], speed: 1.5, guns: 8, L: 72, B: 18.6, text: 'Four masts, and more sail than sense. Nothing this long is this fast.' },
    { id: 'warship', name: 'Man-of-war', price: 1100000, level: 56, hull: 13000, hold: 950, pays: [58000, 112000], speed: 1.24, guns: 10, L: 81, B: 24.6, text: 'Two rows of cannons. Other ships remember that they are needed at home.' },
    { id: 'ark', name: 'Sea Palace', price: 2600000, level: 60, hull: 20000, hold: 1600, pays: [100000, 190000], speed: 1.16, guns: 12, L: 90, B: 28.2, text: 'A small city with sails. There is a garden house on the roof.' }
  ];
  const parts = {
    hull: { name: 'Hull', text: 'Thicker planks, then iron over them.', step: .22 }, hold: { name: 'Hold', text: 'Room for more packages.', step: .15 }, sails: { name: 'Sails', text: 'More wind, more speed.', step: .045 },
    guns: { name: 'Cannons', text: 'More of them, and heavier balls.', step: .24 }, crew: { name: 'Crew', text: 'Load faster and mend the hull at sea.', step: .1 }
  }, partIds = Object.keys(parts), SHARE = [0, .16, .24, .36, .54, .8];
  const cost = (s, part, have) => have >= MAX ? 0 : Math.round(sizes[s].price * SHARE[have + 1] * ({ hull: 1, hold: .8, sails: .9, guns: 1.1, crew: .7 })[part] / 50) * 50;
  // The part of your save. s: which one you sail now. own: the sizes you bought. up: what you made better, for each size. hp: how whole it is, 0 to 1.
  const HUES = 8; function clean(raw) {
    const own = [0, ...sizes.map((_, n) => n).slice(1).filter(n => Array.isArray(raw?.own) && raw.own.includes(n))], up = {}; for (const n of own.slice(1)) { const q = raw?.up?.[n] || {}; up[n] = Object.fromEntries(partIds.map(k => [k, Math.floor(clamp(Number(q[k]) || 0, 0, MAX))])); } const s = own.includes(raw?.s) ? raw.s : 0; return { s, own, up, tro: (Number(raw?.tro) || 0) & 7, g: GU.list(raw?.g, GU.CELLS), d: GU.list(raw?.d, 4), gf: raw?.gf ? 1 : 0, hp: clamp(Number.isFinite(raw?.hp) ? raw.hp : 1, 0, 1), sail: Math.floor(clamp(Number(raw?.sail) || 0, 0, HUES - 1)), flag: Math.floor(clamp(Number(raw?.flag) || 0, 0, HUES - 1)) };
  }
  const SPLIT = [0, .56, .67, .8, .86, .74, .66, .58]; // More cannons than before, so each ball does a little less.
  function stats(ship, s = ship?.s || 0) {
    const q = sizes[s], u = ship?.up?.[s] || {}, tro = ship?.tro || 0, k = id => (u[id] || 0) * parts[id].step, guns = q.guns ? Math.ceil(q.guns * (.55 + .45 * (u.guns || 0) / MAX)) : 0;
    return { s, hull: Math.round(q.hull * (1 + k('hull')) * (tro & 4 ? 1.1 : 1)), hold: Math.round(q.hold * (1 + k('hold'))), speed: +(q.speed * (1 + k('sails')) * (tro & 2 && s ? 1.06 : 1)).toFixed(3), guns, ball: guns ? Math.round((58 + s * 16) * SPLIT[s] * (1 + k('guns')) * (tro & 1 ? 1.1 : 1)) : 0, reload: +(3 * (1 - k('crew') * .8)).toFixed(2), mend: s ? .004 + .0022 * (u.crew || 0) : 0 };
  }
  const CRASH = 7, RANGE = 62, SHOT = 74, FREE = 6, COME = 14, REST = .035; // REST: how much is mended in a second while the ship lies still.
  // Out: this far from every beach the crew brings the ship to you. Near: closer than this it drops anchor and you row. It stays where you left it.
  const outFrom = s => sizes[s].L * .8 + 10, near = s => sizes[s].B + 5, S = Math.sin, C = Math.cos, FZ = globalThis.SlimoFarzone, docks = () => FZ?.on ? [...W.trade.docks || [], FZ.DOCK] : W.trade.docks || [], lair = p => p.moor?.dock || (p.hero?.tale && globalThis.SlimoTale?.broken({ s: p.hero.tale }) ? 'saffra' : 'port') /* where a ship waits that nobody left anywhere else */, berth = (d, s) => d.berth(sizes[s].L, sizes[s].B), plank = (d, s) => d.world(d.side * (d.half - 1.1), Math.min(d.long - 3, d.from(sizes[s].L, sizes[s].B) + sizes[s].L * .9));

  function extend(Realm) {
    return class extends Realm {
      // ---- On board. Whoever walks about on a ship stands at a place of that ship and goes where it goes: aboard { of: who holds the ship, x, z, y } in the
      // metres of its deck. The holder is the one it listens to. While the holder walks about too, the ship lies still at hold { x, z, yaw }.
      // Coming along is free for everybody. Steering somebody else's ship needs that player's yes: then the ship is lent, and comes back.
      shipAt(p) { return p.hold || { x: p.x, z: p.z, yaw: p.head || 0 }; }
      ownerOf(h) { return h?.lent ? this.players.get(h.lent) || null : h; }
      ridersOf(h) { return [...this.players.values()].filter(q => q !== h && q.aboard?.of === h.id); }
      deckSpot(p) { const h = this.players.get(p.aboard?.of); if (!h || !this.sailing(h)) return null; const s = this.shipAt(h), a = p.aboard, c = C(s.yaw), n = S(s.yaw); return { x: s.x + (a.x * c + a.z * n) * 2, z: s.z + (a.z * c - a.x * n) * 2 }; }
      stand(p, of, x = 0, z = 0) { p.aboard = { of, x, z, y: 0, air: 0 }; Object.assign(p, { boat: false, moored: false, swept: false, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0 }); }
      walkDeck(p) { if (!this.sailing(p) || p.hold) return false; p.hold = { x: p.x, z: p.z, yaw: p.head }; const w = p.moored; this.stand(p, p.id, 0, -.6 * sizes[p.ship.s].L / 2); p.moored = w; p.keel = null; return true; }
      takeHelm(p) { if (!p.hold || p.aboard?.of !== p.id) return false; Object.assign(p, { x: p.hold.x, z: p.hold.z, head: p.hold.yaw, hold: null, aboard: null, boat: true, moored: false, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, attack: '', attackTime: 0, keel: sizes[p.ship.s] }); this.tell(p, { t: 'moved', aim: p.head, ship: 1 }); return true; }
      // From the deck into the little boat beside the ship.
      overboard(p) { const h = this.players.get(p.aboard?.of), s = h && this.sailing(h) ? this.shipAt(h) : { x: p.x, z: p.z, yaw: 0 }, B = h?.ship ? sizes[h.ship.s].B + 5 : 0, e = p.id % 2 ? 1 : -1, n = (p.id % 5) * 4 - 8; p.aboard = null; { const m = p.moor; if (p.ship?.s && m && !m.dock && far(m, s) < 170 && p.hull > 0 && this.clear(m, p) && this.alive(p)) { const K = sizes[p.ship.s]; Object.assign(p, { x: m.x, z: m.z, head: m.yaw, moor: null, out: true, boat: true, keel: K, free: this.time + FREE, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0 }); this.tell(p, { t: 'ship', s: 'aboard' }); this.tell(p, { t: 'moved', aim: p.head, ship: 1 }); return; } } /* his own ship lies near by: back onto that */ let x = s.x + e * B * C(s.yaw) + n * S(s.yaw), z = s.z - e * B * S(s.yaw) + n * C(s.yaw); if (!W.sea.atSea(x, z) || I.isleAt(x, z, 1)) { x = p.x; z = p.z; } Object.assign(p, { x, z, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, boat: W.sea.atSea(x, z) }); this.tell(p, { t: 'moved', aim: p.r || 0, ship: 1 }); }
      // Room for his ship there: no other hull so near that they would lie in one another.
      clear(at, p) { const L = sizes[p.ship.s].L; return !this.hulls().some(h => h.who !== p.id && Math.hypot(h.x - at.x, h.z - at.z) < (h.L + L) * .8 && Math.abs((h.x - at.x) * C(h.yaw) - (h.z - at.z) * S(h.yaw)) < h.B + sizes[p.ship.s].B + 4); }
      come(p, of) {
        const h = this.players.get(of); if (!h || h === p || !this.sailing(h) || !this.alive(p) || p.lent || p.hold || p.aboard || p.trial || p.beam || p.leap) return false; if (p.job && p.job.leg !== 'sea') { this.tell(p, { t: 'nope', why: 'Bring your cargo to its place first.' }); return false; }
        const s = this.shipAt(h), K = sizes[h.ship.s], dx = p.x - s.x, dz = p.z - s.z, a = dx * C(s.yaw) - dz * S(s.yaw), b = dx * S(s.yaw) + dz * C(s.yaw); const wide = COME + (p.out ? sizes[p.ship.s].L : 0); if (Math.abs(a) - K.B > wide || Math.abs(b) - K.L > wide) return false; if (p.out) { p.moor = { x: p.x, z: p.z, yaw: p.head }; p.out = false; p.keel = null; } /* his own ship waits where it is */
        this.stand(p, h.id, clamp(a, -K.B * .5, K.B * .5) / 2, clamp(b, -K.L * .5, K.L * .4) / 2); this.tell(p, { t: 'ship', s: 'guest', of: h.id }); const o = this.ownerOf(h); for (const q of new Set([h, o])) if (q) this.tell(q, { t: 'ship', s: 'came', name: p.name }); return true;
      }
      ask(p) { const h = this.players.get(p.aboard?.of), o = this.ownerOf(h); if (!o || o === p || h === p || this.time < (p.askedAt || 0)) return false; p.askedAt = this.time + 6; p.wants = this.time + 40; this.tell(o, { t: 'ship', s: 'ask', who: p.id, name: p.name }); this.tell(p, { t: 'ship', s: 'asked', name: o.name }); return true; }
      // The owner says yes: the ship goes over to the guest, with everything it is and everybody on it.
      lend(o, id, yes) {
        const g = this.players.get(id); if (!g || !(g.wants > this.time)) return false; g.wants = 0; if (!yes) { this.tell(g, { t: 'ship', s: 'no', name: o.name }); return false; } if (o.lentTo) this.giveBack(this.players.get(o.lentTo)); if (!this.sailing(o) || g.aboard?.of !== o.id || !this.alive(g)) return false;
        const s = this.shipAt(o), K = sizes[o.ship.s]; g.own = { ship: g.ship, hull: g.hull, moor: g.moor }; Object.assign(g, { lent: o.id, ship: o.ship, hull: o.hull, moor: null, out: true, boat: true, aboard: null, hold: null, x: s.x, z: s.z, head: s.yaw, keel: K, moored: false, free: this.time + FREE, vx: 0, vz: 0, kx: 0, kz: 0, vy: 0, air: 0, attack: '', attackTime: 0 });
        const at = o.aboard; for (const q of this.players.values()) if (q.aboard?.of === o.id) q.aboard.of = g.id; if (at) o.aboard.of = g.id; else this.stand(o, g.id, 1.2, -.6 * K.L / 2); Object.assign(o, { out: false, hold: null, boat: false, keel: null, lentTo: g.id }); this.tell(g, { t: 'ship', s: 'yours', name: o.name }); this.tell(g, { t: 'moved', aim: s.yaw, ship: 1 }); this.tell(o, { t: 'ship', s: 'lent', name: g.name }); return true;
      }
      // Back to its owner, who stands on deck. Whoever steered stands there too.
      giveBack(g, why = '') {
        if (!g?.lent) return null; const o = this.players.get(g.lent), s = this.shipAt(g), was = g.own, there = this.sailing(g); if (o && o.lentTo === g.id) { o.lentTo = null; o.hull = g.hull; if (there) { if (o.aboard?.of !== g.id) this.stand(o, g.id); for (const q of this.players.values()) if (q.aboard?.of === g.id) q.aboard.of = o.id; Object.assign(o, { out: true, boat: false, hold: s, moor: null, keel: null }); } else { o.moor = null; o.aboard = null; o.boat = W.sea.atSea(o.x, o.z); } this.tell(o, { t: 'ship', s: 'back', name: g.name, why }); }
        Object.assign(g, { lent: 0, own: null, ship: was.ship, hull: was.hull, moor: was.moor, out: false, keel: null, hold: null }); if (o && there) { this.stand(g, o.id, 0, -.6 * sizes[o.ship.s].L / 2); this.tell(g, { t: 'ship', s: 'over', name: o.name, why }); } else g.boat = W.sea.atSea(g.x, g.z); return o || null;
      }
      // Once in every step: who is on board stands where his place on deck is now.
      carryAll() {
        for (const p of this.players.values()) { if (!p.joined) continue; if (p.lent && (!this.players.get(p.lent)?.joined || !this.sailing(p))) this.giveBack(p); if (p.lentTo && !this.players.get(p.lentTo)?.joined) { const s = p.seenAt; p.lentTo = null; if (s && p.aboard) { const id = p.aboard.of; for (const q of this.players.values()) if (q.aboard?.of === id) q.aboard.of = p.id; Object.assign(p, { out: true, boat: false, hold: { ...s }, keel: null }); } } }
        for (const p of this.players.values()) { if (!p.joined || !p.aboard) continue; const h = this.players.get(p.aboard.of); if (!h?.joined || !this.sailing(h)) { if (p.lentTo && h?.lent !== p.id) p.lentTo = null; this.overboard(p); continue; } if (p.lentTo) p.seenAt = this.shipAt(h); const q = this.deckSpot(p); p.x = q.x; p.z = q.z; p.vx = p.vz = p.kx = p.kz = p.vy = 0; p.air = p.aboard.air; p.lost = 0; }
      }
      contain(p) { if (p.aboard) return; return super.contain(p); }
      tickBoat(p, dt) { if (p.aboard) { p.grip = 1; p.swept = false; p.lost = 0; p.gloom = Math.max(0, (p.gloom || 0) - dt * .3); return; } return super.tickBoat(p, dt); }
      board(p, on) { if (p.aboard) return; return super.board(p, on); }
      travel(p, to) { if (!(p.aboard || p.lent) || !this.alive(p) || p.job || this.time - (p.lastHit ?? -10) < 4) return super.travel(p, to); if (p.lent) this.giveBack(p); if (p.hold) { const s = p.hold; p.hold = null; p.out = false; p.aboard = null; p.moor = this.open(s.x, s.z, 3) ? s : null; } if (p.lentTo) this.giveBack(this.players.get(p.lentTo)) && this.leaveAt(p); p.aboard = null; if (W.sea.atSea(p.x, p.z)) p.boat = true; return super.travel(p, to); }
      leaveAt(p) { if (!p.hold) return; const s = p.hold; p.hold = null; p.out = false; p.moor = this.open(s.x, s.z, 3) ? s : null; }
      onShip(p, m) {
        const num = (v, a) => Number.isFinite(v) ? clamp(v, -a, a) : 0; switch (m.do) {
          case 'climb': this.climb(p); break; case 'tie': this.tieUp(p); break; case 'deck': this.walkDeck(p); break; case 'helm': if (p.lentTo) this.giveBack(this.players.get(p.lentTo)); this.takeHelm(p); break;
          case 'at': if (p.aboard) { const K = sizes[this.players.get(p.aboard.of)?.ship?.s || 0]; Object.assign(p.aboard, { x: num(m.x, K.B / 2), z: num(m.z, K.L / 2), y: num(m.y, 30), air: Math.max(0, num(m.a, 6)) }); } break;
          case 'come': this.come(p, m.of | 0); break; case 'off': if (p.aboard && p.aboard.of !== p.id && !p.lentTo) this.overboard(p); break; case 'ask': if (!p.aboard) this.come(p, m.of | 0); this.ask(p); break; case 'lend': this.lend(p, m.to | 0, m.yes === true); break; case 'back': this.giveBack(p); break; default: return false; } return true;
      }
      receive(p, m) { if (m.t === 'ship' && this.onShip(p, m)) return true; if (m.t === 'ship' && (m.do === 'climb' || m.do === 'tie')) { if (m.do === 'climb') this.climb(p); else this.tieUp(p); return true; } return super.receive(p, m); }
      prepare(p) { super.prepare(p); p.ship = null; p.out = false; p.hull = 1; p.head = 0; p.moor = null; p.keel = null; p.hold = p.aboard = p.own = null; p.lent = p.lentTo = 0; return p; }
      setHero(p, raw) { super.setHero(p, raw); this.rig(p, true); }
      rig(p, fresh) { if (p.lent) return; const q = clean(p.hero.ship); if (p.ship && p.ship.s !== q.s && !p.out) p.moor = null; /* a new ship waits at the harbour */ p.ship = { ...stats(q), tro: q.tro, sail: q.sail, flag: q.flag, look: q.up[q.s] || {}, deck: q.d.slice(0, GU.SLOTS[q.s] || 0) }; if (fresh && !p.out) p.hull = 1; /* It always starts whole. */ }
      open(x, z, d) { return W.sea.atSea(x, z) && W.sea.coast(x, z) < -d && !I.isleAt(x, z, d) && !(W.stacks || []).some(o => Math.abs(o.x - x) < 24 && Math.hypot(o.x - x, o.z - z) < o.r + d * .6); }
      // Shallow water, without the rocks that stand in it: a hull hits those.
      deepAt(x, z, d) { return W.sea.atSea(x, z) && W.sea.coast(x, z) < -d && !I.isleAt(x, z, d); }
      // The ship ran into something: the hull suffers, and what stands on deck and in the hold breaks. How much, says the speed.
      crash(p, v) {
        const k = clamp((v - CRASH) / 24, 0, 1), j = p.job, had = j?.leg === 'sea' ? j.left : 0, n = had ? Math.min(had, Math.max(1, Math.round(j.total * (.06 + .24 * k)))) : 0; p.bumpAt = this.time + 1.6; if (n) { j.left -= n; this.tell(p, { t: 'job', s: 'crash', n, left: j.left }); } this.say('crash', p.x, p.z, { i: p.id, k: +k.toFixed(2), a: +(p.bumpA ?? p.head).toFixed(2), n, s: p.ship.s }); this.hurtShip(p, p.ship.hull * (.03 + .11 * k), null, 'crash');
      }
      // Where a ship lies that nobody steers: at a pier, or where you left it.
      lies(p) { if (!p.ship?.s || p.out || p.lentTo || p.lent) return null; if (!p.moor || p.moor.dock) { const d = docks().find(d => d.id === lair(p)); return d ? berth(d, p.ship.s) : null; } return p.moor; }
      // Everything on the water that is as hard as wood, for the rule that keeps hulls apart (slimo-isles.js).
      hulls() { const list = []; for (const p of this.players.values()) { if (!p.joined || !p.ship?.s) continue; const q = sizes[p.ship.s]; if (p.out) list.push({ ...this.shipAt(p), L: q.L, B: q.B, who: p.id }); else if (!p.lentTo) { if (p.moor && !p.moor.dock) list.push({ ...p.moor, L: q.L, B: q.B, who: p.id }); } } for (const s of this.traffic || []) list.push({ x: s.x, z: s.z, yaw: s.yaw, ...s.size }); return list; }
      // Traders and fishermen. They really are there: everybody sees the same ones, and nobody sails through them.
      tickTraffic(dt) {
        const L = globalThis.SlimoSeaLife; if (!L) return; this.traffic ||= L.FLEET.map((q, i) => { const s = L.make(i), k = sizes.find(o => o.id === q.id) || { L: 8.4, B: 3.2 }; s.size = { L: k.L, B: k.B }; return s; }); const out = [...this.players.values()].filter(p => p.joined && (p.boat || p.hold)); if (!out.length) return;
        for (const s of this.traffic) { const avoid = out.map(p => ({ x: p.x, z: p.z, r: p.out ? sizes[p.ship.s].L : 5 })); for (const o of this.traffic) if (o !== s && Math.abs(o.x - s.x) < 110 && Math.abs(o.z - s.z) < 110) avoid.push({ x: o.x, z: o.z, r: o.size.L }); L.step(s, dt, avoid.map(o => ({ ...o, r: o.r + s.size.L * .8 }))); }
      }
      tick(dt, ...rest) { if (dt > 0) { this.tickTraffic(dt); if (TA) for (const p of this.players.values()) this.tickSurge(p, dt); }
        // When you play alone, this room and the picture live in the same page and share the list of hulls. The list of the room names
        // your own ship too, so it must be gone again after the step, or the picture pushes your ship off itself.
        const was = I.setHulls(this.hulls()); try { const r = super.tick(dt, ...rest); this.carryAll(); return r; } finally { I.setHulls(was); } }
      // The wave of the last island. It gets up behind whoever comes near in anything smaller than the biggest ship, throws it as high as a
      // church tower, and nothing is left of it when it comes down. The biggest one is lifted, and goes on.
      tickSurge(p, dt) {
        const w = TA.WAVE, q = p.surge; if (!q) { if (p.x < 1300 || !p.joined) return; const near = p.boat && this.alive(p) && TA.inWave(p.x, p.z); if (!near) { if (!p.boat || !TA.inWave(p.x, p.z)) p.rode = false; return; } if (p.rode || p.hull <= 0 && p.out) return; const a = Math.atan2(TA.x - p.x, TA.z - p.z), safe = !!p.out && p.keel?.id === w.ship; p.surge = { t: 0, a, safe, hit: false }; this.say('surge', p.x, p.z, { i: p.id, a: +a.toFixed(3), s: safe ? 1 : 0, l: p.out ? p.keel?.L || 30 : 4 }); return; }
        q.t += dt; if (!this.alive(p) && !q.hit || !p.boat && !q.hit) { p.surge = null; this.say('surgeend', p.x, p.z, { i: p.id }); return; }
        if (!q.hit) { if (q.t < w.rise) return; q.hit = true; q.x = p.x; q.z = p.z; this.say('surgehit', p.x, p.z, { i: p.id, a: +q.a.toFixed(3), s: q.safe ? 1 : 0 }); if (q.safe) { p.rode = true; p.surge = null; } else { if (p.aboard) p.aboard = null; p.inv = Math.max(p.inv || 0, w.fly + 3); } return; }
        const t = q.t - w.rise, to = TA.flight(q, Math.min(t, w.fly)); Object.assign(p, { x: to.x, z: to.z, vx: 0, vz: 0, kx: 0, kz: 0 }); if (t < w.fly) return; p.surge = null; p.rode = false;
        if (p.out) this.sinkShip(p); else { const at = globalThis.SlimoTrade.places.port.at, home = W.nearestWalkable(at.x, at.z, 1); this.say('wreck', p.x, p.z, { i: p.id, s: 0, a: +(p.head || 0).toFixed(2) }); p.boat = false; this.tell(p, { t: 'ship', s: 'wreck', hp: p.hull ?? 1, wave: 1 }); this.after(2.6, () => { Object.assign(p, { x: home.x, z: home.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 2 }); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r || 0, name: 'The Harbour' }); }); }
      }
      // Up the rope ladder, or over the plank: from the little boat beside it, or from the pier where it lies.
      climb(p) {
        const q = this.lies(p); if (!q || !this.alive(p) || p.hull <= 0 || p.trial || p.beam || p.leap) return false; if (p.job && p.job.leg !== 'sea') { this.tell(p, { t: 'nope', why: p.job.leg === 'load' ? 'The wagons are still rolling in.' : p.job.leg === 'unload' ? 'The wagons are still rolling out.' : p.job.leg === 'back' ? 'Pull your cargo up the ramp first.' : 'Bring your cargo to its place first.' }); return false; } const dock = !p.moor || p.moor.dock ? docks().find(d => d.id === lair(p)) : null, size = sizes[p.ship.s], dx = p.x - q.x, dz = p.z - q.z, over = Math.abs(dx * C(q.yaw) - dz * S(q.yaw)) - size.B, along = Math.abs(dx * S(q.yaw) + dz * C(q.yaw)) - size.L;
        if (p.boat ? Math.hypot(q.x - p.x, q.z - p.z) > size.L + 12 : !dock || over > 8 || along > 3) return false; let h = q.yaw; if (!this.open(q.x + S(h) * size.L * .9, q.z + C(h) * size.L * .9, 8)) h += Math.PI; Object.assign(p, { x: q.x, z: q.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, boat: true, out: true, head: h, moor: null, keel: size, free: this.time + FREE, attack: '', attackTime: 0 }); this.tell(p, { t: 'ship', s: 'aboard', by: dock ? 'pier' : 'rope' }); this.tell(p, { t: 'moved', aim: h, ship: 1 }); this.say('gust', p.x, p.z, { i: p.id, a: 0 }); return true;
      }
      // The pier you could tie it to right now.
      pier(p) { const s = this.shipAt(p); return this.sailing(p) && this.time > (p.free || 0) ? docks().find(d => { const q = berth(d, p.ship.s); return Math.hypot(q.x - s.x, q.z - s.z) < sizes[p.ship.s].L + 34; }) || null : null; }
      tieUp(p) { const d = this.pier(p); if (!d || this.time - (p.lastHit ?? -9) < 2) return false; if (p.lent) { const o = this.giveBack(p); return o ? this.tieUp(o) : false; } const q = plank(d, p.ship.s); this.ridersOf(p).forEach((r, i) => { const at = W.nearestWalkable(q.x + (i % 3) * 1.6 + 1.6, q.z + Math.floor(i / 3) * 1.6, 1); r.aboard = null; Object.assign(r, { x: at.x, z: at.z, boat: false, vx: 0, vz: 0, air: 0, vy: 0 }); this.tell(r, { t: 'moved', aim: r.r || 0, ship: 1 }); }); p.hold = p.aboard = null; p.out = false; p.keel = null; p.boat = false; p.moor = { dock: d.id }; Object.assign(p, { x: q.x, z: q.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0 }); this.tell(p, { t: 'ship', s: 'tied', d: d.id }); this.tell(p, { t: 'moved', aim: p.r || 0, ship: 1 }); this.say('boat', p.x, p.z, { i: p.id, on: 0 }); return true; }
      // Drops anchor here. You sit in the little boat beside it, on the side of the land.
      anchor(p) {
        if (p.lent) { const o = this.giveBack(p, 'shallow'); if (o) return; }
        const q = sizes[p.ship.s]; p.out = false; p.keel = null; p.moor = { x: p.x, z: p.z, yaw: p.head }; let best = null, least = 1e9; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, u = S(a) * (q.B + 3.4), v = C(a) * (q.L + 3.4), x = p.x + u * C(p.head) + v * S(p.head), z = p.z + v * C(p.head) - u * S(p.head); if (!this.open(x, z, 1.5) || I.floorAt(x, z).d > -2) continue; let land = Math.max(W.sea.coast(x, z), I.isleAt(x, z, 60) ? I.depth(I.isleAt(x, z, 60), x, z) : -99); land = -land; if (land < least) { least = land; best = { x, z }; } }
        if (best) Object.assign(p, best, { vx: 0, vz: 0, kx: 0, kz: 0 }); this.tell(p, { t: 'ship', s: 'row' }); this.tell(p, { t: 'moved', aim: p.r || 0, ship: 1 });
      } // Rocks in the water are like a shore.
      sailing(p) { return !!(p.out && (p.boat || p.hold) && p.ship?.s); }
      // Damage to the hull. The one who steers is safe as long as the ship floats.
      hurtShip(p, n, from, why = 'hit') {
        if (!this.sailing(p) || this.time < (p.whole || 0)) return false; const share = n / p.ship.hull, at = this.shipAt(p); p.hull = Math.max(0, p.hull - share); p.lastHit = this.time; this.say('hull', at.x, at.z, { i: p.id, n: Math.round(n), k: +p.hull.toFixed(3), ...(from ? { a: +Math.atan2(from.x - p.x, from.z - p.z).toFixed(2) } : {}) }); if (why !== 'crash' && this.random() < share * 2.4 && p.job && p.job.leg === 'sea' && p.job.left > 1) { const n = Math.min(p.job.left - 1, Math.max(1, Math.round(p.job.total * .03))); p.job.left -= n; this.tell(p, { t: 'job', s: 'wet', n, left: p.job.left, hit: 1 }); }
        if (p.hull <= 0) this.sinkShip(p); else if (why !== 'quiet') this.tell(p, { t: 'ship', s: 'hp', hp: +p.hull.toFixed(3) }); return true;
      }
      // The ship breaks. You lose what was in it, never the ship: it waits in the harbour as good as new, and costs nothing.
      sinkShip(p) { if (p.lent) { const o = this.giveBack(p); if (o) { o.hull = 0; return this.sinkShip(o); } } { const s = this.shipAt(p); p.hold = p.aboard = null; p.x = s.x; p.z = s.z; } const at = globalThis.SlimoTrade.places.port.at, to = W.nearestWalkable(at.x, at.z, 1); this.say('wreck', p.x, p.z, { i: p.id, s: p.ship.s, a: +(p.head || 0).toFixed(2) }); p.out = false; p.boat = false; p.hull = 1; p.whole = this.time + 6; if (p.job) this.quit(p, 'wreck'); this.tell(p, { t: 'ship', s: 'wreck', hp: p.hull }); this.after(2.6, () => { Object.assign(p, { x: to.x, z: to.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 2 }); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r || 0, name: 'The Harbour' }); }); }
      wound(p, amount, from, o) { if (p.aboard) { const h = this.players.get(p.aboard.of); if (h && this.sailing(h) && p.hp > 0) this.hurtShip(h, amount * 1.1, from); return false; } if (this.sailing(p)) { if (p.hp > 0) this.hurtShip(p, amount * 1.1, from); return false; } return super.wound(p, amount, from, o); }
      targets(p) { return [...this.near(p.x, p.z, RANGE + 6)]; }
      // All cannons of one side, one after the other. The side is the one you look to.
      fireSide(p) {
        const q = p.ship; if (!this.sailing(p) || !q.guns || this.time < (p.gunsAt || 0)) return false; p.gunsAt = this.time + q.reload; const aim = p.aim ?? p.r ?? 0, e = Math.sin(aim - p.head) >= 0 ? 1 : -1, a = p.head + e * Math.PI / 2, list = this.targets(p).filter(m => !m.under && Math.abs(wrap(Math.atan2(m.x - p.x, m.z - p.z) - a)) < .95).sort((m, n) => far(m, p) - far(n, p)), L = sizes[q.s].L, to = [], codes = []; for (let i = 0; i < q.guns; i++) { const m = list[i % Math.max(1, Math.min(list.length, 3))], off = q.guns > 1 ? (i / (q.guns - 1) - .5) * L * 1.1 : 0, x0 = p.x + Math.sin(p.head) * off, z0 = p.z + Math.cos(p.head) * off, d = m ? Math.min(RANGE, far(m, { x: x0, z: z0 })) : RANGE * (.62 + this.random() * .3), b = m ? Math.atan2(m.x + (m.vx || 0) * .4 - x0, m.z + (m.vz || 0) * .4 - z0) : a + (this.random() - .5) * .16, x = x0 + Math.sin(b) * d, z = z0 + Math.cos(b) * d; const c = q.deck.length ? q.deck[i % q.deck.length] : 0; codes.push(c); to.push([+x.toFixed(1), +z.toFixed(1)]); this.after(i * .09 + d / SHOT, () => this.ball(p, x, z, q.ball, c)); }
        this.say('guns', p.x, p.z, { i: p.id, e, h: +p.head.toFixed(2), s: q.s, to, ...(codes.some(Boolean) ? { c: codes } : {}) }); return true;
      }
      ball(p, x, z, power, c = 0) {
        const q = GU.does(c), hits = []; power *= q.power; for (const m of this.near(x, z, 3.6)) if (this.strike(p, m, power, { x, z, push: 3, stun: q.stun || .15, heavy: true, el: 'Cannon', ...(q.slow ? { slow: q.slow } : {}), ...(q.freeze && m.rank !== 'boss' ? { freeze: q.freeze } : {}) })) hits.push(m); this.say('splash', x, z, { hit: hits.length, ...(c ? { c } : {}) }); if (!hits.length) return;
        if (q.burn) for (const m of hits) for (let i = 1; i < 4; i++) this.after(i * .7, () => { if (m.hp > 0 && this.strike(p, m, power * q.burn, { el: 'Ember' })) { this.say('gunscorch', m.x, m.z, {}); this.sunk(p, m); } });
        if (q.jumps) { const been = new Set(hits); let at = hits[0]; for (let i = 0; i < q.jumps; i++) { const next = this.near(at.x, at.z, 11).filter(m => !been.has(m) && !m.under && m.hp > 0).sort((a, b) => far(a, at) - far(b, at))[0]; if (!next) break; been.add(next); this.say('gunspark', at.x, at.z, { tx: +next.x.toFixed(1), tz: +next.z.toFixed(1) }); if (this.strike(p, next, power * .45, { x: at.x, z: at.z, stun: .2, heavy: true, el: 'Storm' })) hits.push(next); at = next; } }
        for (const m of hits) this.sunk(p, m);
      }
      // What you sink sometimes leaves a cannon behind. Once for each.
      sunk(p, m) { if (m.hp > 0 || m.gave) return; m.gave = true; const c = GU.drop(m, p.hero.level, this.random(), this.random()); if (c) this.tell(p, { t: 'ship', s: 'gun', c }); }
      press(p, name) { if (p.aboard && ['jump', 'dash'].includes(name)) return false; if (this.sailing(p) && !p.hold && ['slap', 'spit'].includes(name)) return this.fireSide(p); return super.press(p, name); }
      tickHero(p, dt) {
        super.tickHero(p, dt); const q = p.ship; if (!q) { this.rig(p, true); return; } if (p.hold && p.out) { p.keel = null; p.grip = 1; p.bump = 0; if (q.mend && p.hull < 1 && this.time - (p.lastHit ?? -99) > 6) p.hull = Math.min(1, p.hull + q.mend * dt); return; } if (p.aboard) { p.keel = null; p.bump = 0; return; } const sea = p.boat && q.s > 0 && W.sea.atSea(p.x, p.z) && p.hull > 0, K = sizes[q.s];
        if (!sea) { if (p.out && this.alive(p) && p.hull > 0) { p.moor = this.open(p.x, p.z, 3) ? { x: p.x, z: p.z, yaw: p.head } : null; this.tell(p, { t: 'ship', s: 'row' }); } else if (p.out) p.moor = null; p.out = false; }
        else if (!p.out) { if (this.open(p.x, p.z, outFrom(q.s)) && this.clear(p, p)) { p.out = true; p.moor = null; p.free = this.time + 1; this.tell(p, { t: 'ship', s: 'aboard' }); this.say('gust', p.x, p.z, { i: p.id, a: 0 }); } }
        else if (this.time > (p.free || 0) && (!this.deepAt(p.x, p.z, near(q.s)) || !this.deepAt(p.x + S(p.head) * K.L * .9, p.z + C(p.head) * K.L * .9, 3))) this.anchor(p);
        if (!p.out && q.s && p.hull < 1) { p.hull = Math.min(1, p.hull + REST * dt); if (p.hull >= 1 || this.time > (p.mendAt || 0)) { p.mendAt = this.time + 2; this.tell(p, { t: 'ship', s: 'hp', hp: +p.hull.toFixed(3) }); } } // At anchor, at the pier, or while you walk on land: soon as good as new.
        p.keel = p.out ? K : null;
        I.bow(p, dt); if (!p.out) { p.bump = 0; return; } if (p.bump) { if (p.bump > CRASH && this.time > (p.free || 0) && this.time > (p.bumpAt || 0)) this.crash(p, p.bump); p.bump = 0; if (!p.out) return; }
        // Close to a beach the crew takes in sail, so nobody runs a ship aground at full speed.
        const ahead = K.L + 26, shoal = (x, z) => { const q = I.isleAt(x, z, 60); return Math.max(W.sea.coast(x, z), q ? I.depth(q, x, z) : -99); }; if (!((this.shoalAt = (this.shoalAt || 0) + 1) % 4) || p.slack === undefined) p.slack = clamp((-shoal(p.x + S(p.head) * ahead, p.z + C(p.head) * ahead) - 2) / 34, .34, 1);
        p.pace = p.slack * (p.pace || 1) * q.speed * (p.hull < .3 ? .84 : 1);
        if (q.mend && p.hull < 1 && this.time - (p.lastHit ?? -99) > 6) { p.hull = Math.min(1, p.hull + q.mend * dt); if (this.time > (p.mendAt || 0)) { p.mendAt = this.time + 3; this.tell(p, { t: 'ship', s: 'hp', hp: +p.hull.toFixed(3) }); } }
      }
      view(p) { const v = super.view(p), all = []; for (const q of this.players.values()) if (q.joined && this.sailing(q) && far(q, p) < 320) all.push([q.id, q.ship.s, Math.round(q.hull * 100), +((q.hold ? q.hold.yaw : q.head) || 0).toFixed(q.hold ? 3 : 2), q.ship.look.sails || 0, q.ship.look.hull || 0, q.ship.guns, q.ship.sail, q.ship.flag, this.ownerOf(q)?.job ? this.stowed(this.ownerOf(q)) : 0, q.ship.tro, q.ship.deck.some(Boolean) ? q.ship.deck : 0, q.moored ? 1 : 0, q.hold ? [+q.hold.x.toFixed(2), +q.hold.z.toFixed(2)] : 0, q.lent || 0]); if (all.length) v.sh = all; const on = []; for (const q of this.players.values()) if (q.joined && q.aboard && far(q, p) < 320) on.push([q.id, q.aboard.of, +q.aboard.x.toFixed(2), +q.aboard.z.toFixed(2), +q.aboard.y.toFixed(2), +q.aboard.air.toFixed(2)]); if (on.length) v.ab = on; const lie = []; for (const q of this.players.values()) if (q.joined && q.ship?.s && !q.out && (q === p || q.moor && !q.moor.dock)) { const a = this.lies(q); if (a && far(a, p) < 320) lie.push([q.id, q.ship.s, +a.x.toFixed(1), +a.z.toFixed(1), +a.yaw.toFixed(2), q.ship.look.sails || 0, q.ship.look.hull || 0, q.ship.guns, q.ship.sail, q.ship.flag, q.ship.tro, q.ship.deck.some(Boolean) ? q.ship.deck : 0, Math.round(q.hull * 100), q.job ? this.stowed(q) : 0]); } if (lie.length) v.an = lie; const tie = this.pier(p); if (tie) v.pr = tie.id; if (this.traffic && (this.time - (p.tfAt ?? -9) > .3)) { const t = []; this.traffic.forEach((s, n) => { if (far(s, p) < 380) t.push([n, +s.x.toFixed(1), +s.z.toFixed(1), +s.yaw.toFixed(3), +s.v.toFixed(1)]); }); if (t.length) { p.tfAt = this.time; v.tf = t; } } if (this.sailing(p)) v.gn = +clamp(((p.gunsAt || 0) - this.time) / p.ship.reload, 0, 1).toFixed(2); return v; }
    };
  }
  return Object.freeze({ docks, berth, plank, MAX, sizes, parts, partIds, cost, clean, stats, extend, RANGE, SHOT });
})();
