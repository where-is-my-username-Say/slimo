'use strict';
// Life on the sea and on the new islands: the boat, quicksand, sandstorms, the race, the chiefs, and the monsters of the
// Sunken Desert with their boss, the Sand Worm. Pure rules: the browser and the Worker both run this file. Where things lie is in
// slimo-isles.js. Loads after slimo-beasts.js and before slimo-realm.js. Pictures: slimo-sea.js and slimo-seas-view.js.
globalThis.SlimoSeas = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, GEAR = globalThis.SlimoGear, TAU = Math.PI * 2, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Bits of the story number (slimo-story.js) that belong to the sea: the boat is yours, then one for the boss of every island.
  const BOAT = 13, bossBit = id => 14 + Object.keys(bosses).indexOf(id), LANDS = [globalThis.SlimoCoral, globalThis.SlimoCandy, globalThis.SlimoCarnival, globalThis.SlimoClock, globalThis.SlimoSky, globalThis.SlimoDark, ...(globalThis.SlimoWilds?.lands || [])].filter(Boolean), all = key => Object.assign({}, ...LANDS.map(q => q[key])), bosses = { desert: 'sandworm', ...Object.fromEntries(LANDS.map(q => [q.id, q.boss])) };
  const K = (name, size, hp, atk, speed, move, range, every, color, extra = {}) => ({ name, size, hp, atk, speed, move, range, every, color, ...extra });
  const kinds = {
    skitter: K('Skitter', .9, 1.05, 1, 5.6, 'sting', 5.4, 2.6, 0xd9803a), jarling: K('Jarling', .86, 1.1, .95, 4.2, 'jars', 12, 3.3, 0xc8743c), glassman: K('Glass Golem', 1.06, 1.45, 1.1, 3.1, 'sunray', 11, 3.8, 0x9fe8e0, { shield: true }),
    dunefin: K('Dune Shark', .98, 1.15, 1.2, 5, 'breach', 12, 3.2, 0xc9a25c), carpet: K('Carpet Rascal', .84, .9, 1, 5.8, 'swoop', 11, 3.1, 0xa03fd0, { fly: true }), prickle: K('Prickle Pal', .96, 1.3, 1, 2.9, 'needles', 7.5, 3.1, 0x5fae5a),
    sunpriest: K('Sun Acolyte', .84, .95, 1.1, 3.8, 'sunspots', 12, 3.6, 0xffd75a), strider: K('Dune Strider', 1.14, 1.5, 1.15, 4.6, 'trample', 11, 4, 0xb98a5c), sandworm: K('The Sand Worm', 2.3, 1.3, 1.25, 4.4, 'boss', 4.4, 2, 0xe0a860), ...all('kinds')
  };
  const roster = { desert: ['skitter', 'jarling', 'glassman', 'dunefin', 'carpet', 'prickle', 'sunpriest', 'strider', 'skitter', 'dunefin', 'jarling', 'sandworm'], ...Object.fromEntries(LANDS.map(q => [q.id, q.roster])) }, native = Object.fromEntries(Object.entries(roster).map(([k, l]) => [k, [...new Set(l)]]));
  const moves = { sandworm: ['tailfall', 'sandspit', 'dive'], ...all('moves') };
  const trials = { sandworm: { share: .4, name: 'Jaws Of The Desert', beats: [[2, 3.2, 4.5], [1.8, 3.4, 4.1]], fake: [[2.65], [2.6]] }, ...all('trials') };
  const scripts = { sandworm: { gap: 1.8, list: [['tailfall', 'trial', 'dive', 'rest', 'sandspit', 'rest'], ['dive', 'gulp', 'trial', 'tailfall', 'rest', 'sandspit', 'rest'], ['dive', 'tide', 'trial', 'tailfall', 'sandspit', 'gulp', 'dive', 'rest']] }, ...all('scripts') }, LONG = { tailfall: 2.6, sandspit: 1.9, dive: 4.6, ...all('LONG') };
  const tier = { hp: 1850, def: 47, atk: 225, elite: 2.4, big: 2.81, cap: 95, xp: 104, coins: [23, 32] }, tiers = [tier, ...LANDS.map(q => q.tier)];
  const WANT = { sting: 3.6, jars: 8, sunray: 7.5, swoop: 6, needles: 5, sunspots: 8.5, trample: 7, breach: 2, ...all('WANT') }, WIND = { sting: .6, jars: .7, sunray: .95, swoop: .7, needles: .8, sunspots: .7, trample: .85, breach: .6, ...all('WIND') }, SHY = ['jars', 'sunray', 'sunspots', ...LANDS.flatMap(q => q.SHY)];
  const STORM = { every: 150, long: 38 }, ownBoat = st => (st >> BOAT & 1) === 1, beat = (st, id) => bossBit(id) < 29 && (st >> bossBit(id) & 1) === 1;

  function extend(Realm, { ranks }) {
    let Full = class extends Realm {
      constructor(...a) { super(...a); this.pits = []; this.stormAt = 95; this.stormUntil = 0; this.races = new Map(); }
      prepare(p) { super.prepare(p); p.boat = false; p.sink = 0; p.grip = 1; p.gloom = 0; p.swept = false; p.lost = 0; return p; }
      born(m) {
        const c = m.node?.chief; if (c) m.kind = c.kind; super.born(m); m.hide = m.jumps = 0; m.beam = null; if (c) { m.maxHp = m.hp = Math.round(m.maxHp * 2.4); m.atk *= 1.12; m.size *= 1.24; m.called = false; } return m;
      }
      flags(m) { return super.flags(m) | (m.hide > this.time ? 65536 : 0) | (m.beam ? 131072 : 0) | (m.node?.chief ? 262144 : 0) | (m.kind === 'sandworm' && m.deep ? 524288 : 0); }

      // ------------------------------------------------------------ the boat
      board(p, on) {
        if (on === p.boat || !this.alive(p)) return; const say = why => this.tell(p, { t: 'nope', why });
        if (on) { if (!ownBoat(this.st(p))) return say('You do not have a boat yet.'); if (p.trial || p.beam || p.leap) return; if (W.inTown(p.x, p.z)) return say('No boats inside the city walls.'); if (W.castle.along(p.x, p.z).s > 272 && W.castle.near(p.x, p.z)) return say('Not in the castle.'); if (this.time - (p.lastHit ?? -9) < 2) return say('Not while you are fighting.'); }
        else if (W.sea.atSea(p.x, p.z)) { const at = this.shoreNear(p); if (!at) return say('Too far from land. Swimming is not your thing.'); Object.assign(p, at); }
        p.boat = on; p.attack = ''; p.attackTime = 0; this.say('boat', p.x, p.z, { i: p.id, on: on ? 1 : 0 });
      }
      shoreNear(p) { for (let r = 1; r < 13; r += 1.5) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!W.sea.atSea(x, z) && W.isPositionWalkable(x, z, .9)) return { x, z, kx: 0, kz: 0 }; } return null; }
      // A boat has no arms: slapping, spitting and skills wait until you step out. Doing any of it on land puts the boat away.
      press(p, name) { if (p.boat && name !== 'emote') { if (name === 'jump' && !W.sea.atSea(p.x, p.z)) return super.press(p, name); if (name === 'dash') return p.swept ? false : this.tack(p); if (W.sea.atSea(p.x, p.z)) return false; this.board(p, false); } return super.press(p, name); }
      castSkill(p, key, to) { if (p.boat) { if (W.sea.atSea(p.x, p.z)) return { ok: false, why: 'Not from the boat.' }; this.board(p, false); } return super.castSkill(p, key, to); }
      tack(p) { if ((p.gustAt || 0) > this.time) return false; p.gustAt = this.time + 3; const a = Math.hypot(p.vx, p.vz) > 1.4 ? Math.atan2(p.vx, p.vz) : p.aim || p.r || 0; p.kx += Math.sin(a) * 21; p.kz += Math.cos(a) * 21; this.say('gust', p.x, p.z, { i: p.id, a: +a.toFixed(2) }); return true; }
      target(p) { return I.next(id => beat(this.st(p), W.isles.find(q => bosses[q.id] === id)?.id), id => bosses[id]); }
      tickBoat(p, dt) {
        if (!p.boat) { p.grip = 1; p.swept = false; p.lost = 0; p.gloom = Math.max(0, p.gloom - dt * .3); if (W.sea.atSea(p.x, p.z) && !p.leap && !p.beam) { const at = this.shoreNear(p); Object.assign(p, at || (p.x < -9000 && globalThis.SlimoFarzone?.on ? globalThis.SlimoFarzone.safe('B01') : W.spawn)); } return; }
        const sea = W.sea.atSea(p.x, p.z), to = this.target(p); this.drift(p, sea); if (p.moored && (p.ix || p.iz || !sea)) p.moored = false; if (sea) this.gale(p, to, dt); else { p.swept = false; p.lost = 0; p.gloom = Math.max(0, p.gloom - dt * .3); } const wind = !sea ? null : p.swept ? I.currentAt(p.x, p.z, to) : I.windAt(p.x, p.z, to), k = I.sail(p, dt, I.ground.slope?.(p.x, p.z), sea, wind, p.swept); p.pace = p.swept && sea ? k : (p.pace || 1) * k; if (W.inTown(p.x, p.z, 1) || W.castle.near(p.x, p.z) && W.castle.along(p.x, p.z).s > 276) this.board(p, false);
      }
      // Things drift in the sea ahead of a boat: a crate, a barrel, now and then a chest. Sail over one and it is yours. What they pay grows with you.
      drift(p, sea) {
        const list = p.flot ||= []; for (let i = list.length - 1; i >= 0; i--) { const f = list[i], d = far(p, f); if (d < 3.6) { list.splice(i, 1); const pay = Math.round((14 + p.hero.level * 4.5) * [1, 1.8, 6][f.k] * (.8 + this.random() * .4)); this.tell(p, { t: 'flot', s: 'got', id: f.id, coins: pay }); } else if (d > 130 || this.time > f.until) { list.splice(i, 1); this.tell(p, { t: 'flot', s: 'gone', id: f.id }); } }
        if (!sea || p.swept || list.length > 2 || Math.hypot(p.vx, p.vz) < 5 || this.time < (p.flotAt ??= this.time + 6)) return; p.flotAt = this.time + 16 + this.random() * 20; const a = Math.atan2(p.vx, p.vz) + (this.random() - .5) * 1.1, d = 34 + this.random() * 22, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!W.sea.atSea(x, z) || W.sea.coast(x, z) > -8 || I.isleAt(x, z, 8) || Math.max(Math.abs(x), Math.abs(z)) > I.EDGE - 20) return;
        const r = this.random(), f = { id: ++this.uid, x: +x.toFixed(1), z: +z.toFixed(1), k: r < .08 ? 2 : r < .40 ? 1 : 0, until: this.time + 90 }; list.push(f); this.tell(p, { t: 'flot', s: 'new', id: f.id, x: f.x, z: f.z, k: f.k });
      }
      // Far off the way, or drifting about for long without getting nearer, the sea only asks whether you are lost. Say yes and a storm
      // carries the boat to the next island and does not let go before. Say no, or nothing, and nothing happens for a good while.
      gale(p, to, dt) {
        if (p.x < -9000) { p.idle = p.lost = 0; } const open = W.isles.filter(q => q === to || beat(this.st(p), q.id)), d = far(p, to.landing), home = W.sea.ring(p.x, p.z) < 1.3; if (home || d < (p.nearest ?? 1e9) - 12) { p.nearest = d; p.idle = 0; } else p.idle = (p.idle || 0) + dt;
        const lost = !(p.x < -9000 || p.x < -300 && Math.abs(p.z) < 620 && globalThis.SlimoFarzone?.may(p.hero)) /* the way to the Farlands */ && !p.job && !p.ship?.s && !I.calm(p.x, p.z, W, open) || !p.job && !p.ship?.s && p.idle > 80 && !beat(this.st(p), to.id) && d > to.r; p.lost = lost && !p.swept ? p.lost + dt : 0; if (p.lost > 2.5 && this.time > (p.askAt || 0)) { p.askAt = this.time + 180; p.asked = this.time; this.tell(p, { t: 'tempest', s: 'ask', to: to.id }); }
        const want = p.swept ? 1 : 0; p.gloom += Math.sign(want - p.gloom) * Math.min(Math.abs(want - p.gloom), dt * .32);
        if (p.gloom > .35 && (p.boltAt || 0) < this.time) { p.boltAt = this.time + (p.swept ? .5 : 1.3) + this.random() * 1.5; const a = this.random() * TAU, r = 9 + this.random() * 34; this.say('seabolt', p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, { i: p.id }); }
      }

      answer(p, yes) { if (!(this.time - (p.asked ?? -99) < 40)) return; p.asked = -99; p.idle = 0; if (!yes || !p.boat || !W.sea.atSea(p.x, p.z)) return; p.swept = true; this.tell(p, { t: 'tempest', s: 'take', to: this.target(p).id }); }

      // ------------------------------------------------------------ dangers of the desert
      storming() { return this.time < this.stormUntil; }
      tickDesert(people) {
        if (this.time > this.stormAt) { this.stormAt = this.time + STORM.every * (.8 + this.random() * .5); this.stormUntil = this.time + STORM.long; const q = W.isles[0]; if (people.some(p => I.isleAt(p.x, p.z, 20)?.id === 'desert')) this.say('news', q.x, q.z, { text: 'A sandstorm is coming! Hide behind rocks.' }); }
      }
      // Quicksand pulls you to its middle and slows you. Jump to get out. Stay too long and it swallows you; one of them leads somewhere.
      tickPit(p, dt) {
        const q = I.isleAt(p.x, p.z); if (q?.id !== 'desert') { p.sink = 0; return; } if (p.vaultAt) this.leaveVault(p, q);
        const i = q.quick.findIndex(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r); if (i < 0 || p.boat || p.air > .25) { p.sink = Math.max(0, p.sink - dt * 2.4); } else {
          const [x, z, r] = q.quick[i], d = Math.hypot(p.x - x, p.z - z) || 1, k = 1 - d / r; p.pace = (p.pace || 1) * (.62 - .3 * k); p.kx -= (p.x - x) / d * (9 + 15 * k) * dt; p.kz -= (p.z - z) / d * (9 + 15 * k) * dt; p.sink = Math.min(1, p.sink + dt * (.16 + .34 * k)); if (p.sink >= 1) this.swallow(p, q, i, d);
        }
        // The storm hurts whoever stands in the open. Anything solid close by breaks the wind.
        if (this.storming() && !p.vaultAt && !q.base.inside(p.x, p.z, -2)) { const cover = W.coverNear(p.x, p.z, 3.4).some(c => c.height > 1.2 && Math.hypot(c.x - p.x, c.z - p.z) < c.r + 3); p.dust = cover ? 0 : (p.dust || 0) + dt; if (!cover) { p.kx += -8.5 * dt; p.kz += 5 * dt; p.pace = (p.pace || 1) * .86; } if (p.dust > 1.6) { p.dust = .6; const n = Math.max(1, Math.round(p.maxHp * .022)); if (p.hp > n + 1) { p.hp -= n; p.hit = .12; this.say('sting', p.x, p.z, { i: p.id }); } } } else p.dust = 0;
      }
      swallow(p, q, i, d) {
        p.sink = 0; if (i === 0 && q.vault) { this.say('swallow', p.x, p.z, { i: p.id }); Object.assign(p, { ...W.nearestWalkable(q.vault.x, q.vault.z - .5, .9), kx: 0, kz: 0, vx: 0, vz: 0, inv: 1.5, vaultAt: this.time }); this.tell(p, { t: 'moved', aim: q.base.yaw }); this.tell(p, { t: 'vault' }); this.say('arrive', p.x, p.z, { i: p.id }); return; }
        const [x, z, r] = q.quick[i], a = this.random() * TAU, at = W.nearestWalkable(x + Math.sin(a) * (r + 2), z + Math.cos(a) * (r + 2), .9); this.say('swallow', p.x, p.z, { i: p.id }); this.wound(p, p.maxHp * .22, { x, z }, { push: 0 }); Object.assign(p, { x: at.x, z: at.z, kx: 0, kz: 0, vy: 7, air: .05, inv: 1.2 }); this.say('spitout', at.x, at.z, { i: p.id });
      }
      // The crack in the back wall of the treasure room lets you out in front of the pyramid.
      leaveVault(p, q) { const b = q.base.world(0, -13.2); if (far(p, q.vault) > 14) { p.vaultAt = 0; return; } if (this.time - p.vaultAt < 1.5 || far(p, b) > 1.7) return; p.vaultAt = 0; Object.assign(p, { ...W.nearestWalkable(q.vault.way.x, q.vault.way.z, .9), kx: 0, kz: 0, inv: 1 }); this.tell(p, { t: 'moved', aim: q.base.yaw }); this.say('arrive', p.x, p.z, { i: p.id }); }
      // The race on the dunes: through the first gate, then every gate in order.
      tickRace(p) {
        const q = I.isleAt(p.x, p.z), run = this.races.get(p.id), T = q?.track; if (!T) { if (run) this.races.delete(p.id); return; } const at = i => { const g = T[i], dx = p.x - g.x, dz = p.z - g.z; return Math.abs(dx * Math.sin(g.yaw) + dz * Math.cos(g.yaw)) < 1.6 && Math.abs(dx * Math.cos(g.yaw) - dz * Math.sin(g.yaw)) < 4.2; };
        if (!run) { if (at(0) && (p.raceWait || 0) < this.time && Math.cos((p.r || 0) - T[0].yaw) > 0 && Math.hypot(p.vx, p.vz) > 3) { this.races.set(p.id, { at: this.time, n: 1 }); this.tell(p, { t: 'race', s: 'go', n: 1, of: T.length }); this.say('racego', T[0].x, T[0].z, { i: p.id }); } return; }
        if (this.time - run.at > 70 || far(p, T[run.n % T.length]) > 60) { this.races.delete(p.id); p.raceWait = this.time + 2; this.tell(p, { t: 'race', s: 'lost' }); return; } if (!at(run.n % T.length)) return; run.n++; this.say('racegate', p.x, p.z, { i: p.id, n: run.n - 1 }); this.tell(p, { t: 'race', s: 'gate', n: run.n, of: T.length }); if (run.n <= T.length) return;
        const time = this.time - run.at, medal = time < 21 ? 3 : time < 25 ? 2 : time < 31 ? 1 : 0; this.races.delete(p.id); p.raceWait = this.time + 3; this.say('racewin', p.x, p.z, { i: p.id, medal }); this.tell(p, { t: 'race', s: 'end', time: +time.toFixed(2), medal }); if (medal > (p.raceBest || 0)) { this.drop(p, p.x, p.z, 260 * (medal - (p.raceBest || 0)), 'boss'); p.raceBest = medal; if (medal === 3) this.giveGear(p, { x: p.x, z: p.z, zone: q.id }, q.tier, 'boss', 3); }
      }

      // ------------------------------------------------------------ monsters
      near(x, z, r) { return super.near(x, z, r).filter(m => !m.deep); }
      strike(p, m, power, o = {}) {
        if (m.deep) return 0; if (m.hide > this.time) { if (o.heavy) { m.hide = 0; m.stun = Math.max(m.stun, 1); this.say('jarcrack', m.x, m.z, { m: m.id }); } else { this.say('clang', m.x, m.z, { m: m.id, i: p.id }); power *= .15; o = { ...o, push: 0, stun: 0, lift: 0 }; } }
        const n = super.strike(p, m, power, o), c = m.node?.chief; if (n && m.kind === 'prickle' && o.slap && !o.heavy && m.hp > 0 && this.alive(p) && (p.pricked || 0) < this.time) { p.pricked = this.time + .8; const hurt = Math.round(m.atk * .12); if (p.hp > hurt + 1) { p.hp -= hurt; p.hit = .1; this.say('prick', p.x, p.z, { i: p.id }); } }
        if (n && c && !m.called && m.hp > 0 && m.hp < m.maxHp * .5) { m.called = true; m.rage = this.time + 14; this.say('phase', m.x, m.z, { m: m.id, phase: 1, name: c.name }); for (let i = 0; i < 3; i++) { const a = i * 2.1, at = W.nearestWalkable(m.x + Math.sin(a) * 4, m.z + Math.cos(a) * 4, 1); this.add(c.kind, at.x, at.z, m.tier, 'normal', m.node.zone, { summoned: m.id, state: 'chase', target: p.id }); } } return n;
      }
      slay(m, by) {
        const near = [...m.hitBy].filter(q => q[1] >= m.maxHp * .04).map(q => this.players.get(q[0])).filter(p => p?.joined), chief = m.node?.chief, land = m.node?.zone, isle = W.isles.find(q => q.id === land); super.slay(m, by); if (m.hp > 0) return;
        if (m.rank === 'boss' && isle && bosses[land] === m.kind) for (const p of near) { if (bossBit(land) < 29) p.hero.st = (p.hero.st || 0) | 1 << bossBit(land); this.tell(p, { t: 'isle', id: land }); }
        if (chief) for (const p of near) { this.drop(p, m.x, m.z, tiers[isle ? isle.tier - 6 : 0].coins[1] * 6, 'boss'); this.tell(p, { t: 'chief', name: chief.name }); }
      }
      // A piece of the monster's own set, always one you never had, and your game writes it into the Index.
      dropGear(p, m) {
        if (!GEAR.pieces[m.kind]) return super.dropGear(p, m); if (m.swarm) return; const found = p.hero.pieces ||= {}, item = GEAR.piece(this.random, m.kind, found, p.hero.level, m.rank); if (item) { found[m.kind] = (found[m.kind] || 0) | 1 << GEAR.pieces[m.kind].indexOf(item.b); const a = this.random() * TAU, at = W.nearestWalkable(m.x + Math.sin(a) * 1.4, m.z + Math.cos(a) * 1.4, .4); this.drops.push({ id: ++this.uid, to: p.id, x: at.x, z: at.z, coins: 0, gear: item, born: this.time, until: this.time + 90 }); if (m.rank === 'boss') this.tell(p, { t: 'special', b: item.b, r: item.r }); }
        if (m.rank === 'boss') for (let i = 0; i < 2; i++) this.giveGear(p, m, m.tier, 'boss', 2);
      }
      setHero(p, raw) { const old = p.hero?.pieces; super.setHero(p, raw); if (old) { const f = p.hero.pieces ||= {}; for (const [k, v] of Object.entries(old)) f[k] = (f[k] || 0) | v; } }

      // ------------------------------------------------------------ what the sets of the desert do
      setPower(p) {
        super.setPower(p); const f = p.gear.fxs, x = p.x + Math.sin(p.attackAim) * 2.4, z = p.z + Math.cos(p.attackAim) * 2.4, foe = this.near(p.x, p.z, 8).sort((a, b) => far(a, p) - far(b, p))[0], at = foe || { x, z };
        if (f.includes('tail')) { this.say('settail', at.x, at.z, { i: p.id }); this.after(.22, () => { if (this.alive(p)) this.blast(p, at.x, at.z, 2.8, 24, { push: 2, slow: 2.4, stun: .4, heavy: true, el: 'Poison' }); }); }
        if (f.includes('lightray')) { const a = p.attackAim, s = Math.sin(a), c = Math.cos(a); this.say('setray', p.x, p.z, { i: p.id, a: +a.toFixed(3), l: 13 }); for (const m of this.near(p.x, p.z, 13)) { const dx = m.x - p.x, dz = m.z - p.z, on = dx * s + dz * c; if (on > 0 && Math.abs(dx * c - dz * s) < 1.1 + m.size * .8) this.strike(p, m, 23, { push: 4, stun: .25, heavy: true, el: 'Light' }); } }
        if (f.includes('sharkbite')) { this.say('setshark', at.x, at.z, { i: p.id }); this.after(.3, () => { if (this.alive(p)) this.blast(p, at.x, at.z, 2.6, 27, { push: 3, lift: 8, stun: .5, heavy: true, el: 'Sand' }); }); }
        if (f.includes('sunfall')) { this.say('setsun', at.x, at.z, { i: p.id }); this.after(.45, () => { if (!this.alive(p)) return; const n = this.blast(p, at.x, at.z, 3.4, 20, { push: 5, stun: .2, heavy: true, el: 'Fire' }); this.mend(p, .012 * Math.min(4, n)); this.field({ kind: 'sun', owner: p.id, x: at.x, z: at.z, r: 2.8, time: 2.2, every: .5, power: 5, el: 'Fire' }); }); }
        if (f.includes('wormjaw')) { this.say('setjaw', at.x, at.z, { i: p.id }); for (const m of this.near(at.x, at.z, 6)) if (m.rank !== 'boss') { const d = far(m, at) || 1; m.kx += (at.x - m.x) / d * d * 4; m.kz += (at.z - m.z) / d * d * 4; } this.after(.5, () => { if (this.alive(p)) this.blast(p, at.x, at.z, 3.4, 40, { push: 1, lift: 7, stun: .7, heavy: true, el: 'Sand' }); }); }
      }
      wound(p, amount, from, o = {}) {
        const f = p.gear?.fxs || []; if (f.includes('claypot') && this.alive(p) && p.inv <= 0 && !p.leap && !this.safe(p) && (p.potAt || 0) <= this.time) { p.potAt = this.time + 9; p.inv = .45; this.say('setpot', p.x, p.z, { i: p.id }); return false; }
        const hit = super.wound(p, amount, from, o); if (hit && f.includes('thorns') && this.alive(p) && (p.thornAt || 0) <= this.time) { p.thornAt = this.time + 1.2; this.say('needles', p.x, p.z, { i: p.id }); for (let i = 0; i < 10; i++) this.shot(p, i / 10 * TAU, 15, 13, { life: .5, push: 3, stun: .12, look: 'prickle' }); } return hit;
      }
      startMove(p, name) { const ok = super.startMove(p, name); if (ok && name === 'dash' && p.gear?.fxs.includes('crackers') && this.out(p)) for (let i = 0; i < 3; i++) { const x = p.x, z = p.z; this.after(.1 * i, () => { const at = { x: p.x, z: p.z }; this.say('bombdrop', at.x, at.z, { t: .6, h: .6, ally: 1 }); this.after(.6, () => { if (!this.alive(p)) return; this.say('boom', at.x, at.z, { i: p.id, key: 'shell', r: 1.9 }); this.blast(p, at.x, at.z, 1.9, 15, { push: 6, lift: 3, stun: .25, el: 'Fire' }); }); }); } return ok; }
      resolve(p) { // The caravan runs you down.
        if (p.charged && p.attack === 'slap' && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime) { p.charged = false; p.ran = 0; this.say('setrun', p.x, p.z, { i: p.id, a: +p.attackAim.toFixed(2) }); this.blast(p, p.x + Math.sin(p.attackAim) * 2, p.z + Math.cos(p.attackAim) * 2, 3.6, 30, { push: 17, lift: 6, stun: .6, heavy: true, el: 'Force' }); } super.resolve(p);
      }
      hurt(m, x, z, r, k, o) { this.each(p => { if (p.air < 1 && Math.hypot(p.x - x, p.z - z) < r + .4) this.wound(p, m.atk * k, { x, z }, { push: 6, ...o }); }); }
      act(m, dt, people) {
        const k = kinds[m.kind]; if (!k || k.move === 'boss') return m.deep && m.state !== 'chase' ? (m.deep = false) : super.act(m, dt, people); if (m.hide > this.time) return;
        if (m.beam) return this.sunray(m, dt); if (m.under && m.state !== 'chase') m.under = false; if (m.under) return this.swim(m, dt, people); if (m.state !== 'chase' || m.wind > 0) return super.act(m, dt, people);
        const t = this.players.get(m.target); if (!t?.joined || !this.alive(t) || t.boat && W.sea.atSea(t.x, t.z) || t.x > 1700 && globalThis.SlimoTall?.apart(t, m) || far(m, m.node) > ranks[m.rank].leash || far(t, m) > ranks[m.rank].leash + 4) return super.act(m, dt, people);
        const d = far(t, m), face = Math.atan2(t.x - m.x, t.z - m.z), fast = m.rage > this.time ? 1.25 : 1; m.cool -= dt * fast; const want = WANT[k.move], shy = SHY.includes(k.move);
        if (k.move === 'breach') { if (m.cool <= 0 && d < 15) { m.under = true; m.digs = this.time + 3.2; m.jumps = 1 + (m.rank !== 'normal' ? 1 : 0); this.say('dig', m.x, m.z, { m: m.id }); return; } m.r += wrap(face - m.r) * Math.min(1, dt * 6); this.walk(m, t.x + Math.sin(this.time + m.id) * 5, t.z + Math.cos(this.time + m.id) * 5, m.speed * .7, dt); return; }
        if (d > want) this.walk(m, t.x, t.z, m.speed * fast, dt); else { m.r += wrap(face - m.r) * Math.min(1, dt * 8); if (shy && d < 5) this.walk(m, m.x * 2 - t.x, m.z * 2 - t.z, m.speed * .75, dt); } if (m.cool > 0 || d > k.range) return; m.plan = k.move; m.wind = WIND[k.move]; m.r = face; this.telegraph(m, face);
      }
      telegraph(m, face) {
        const k = kinds[m.kind]; if (!k || !(m.plan in WIND)) return super.telegraph(m, face); const t = this.players.get(m.target) || m;
        if (m.plan === 'sting') { m.aim2 = this.lead(t, .3); this.say('warn', m.aim2.x, m.aim2.z, { r: 1.7, t: m.wind }); } else if (m.plan === 'sunray') this.lane(m, 11, .5, m.wind, face); else if (m.plan === 'swoop') { this.lane(m, 12, 1.3, m.wind, face); } else if (m.plan === 'trample') this.lane(m, 14, m.size * 1.1 + .4, m.wind, face); else if (m.plan === 'needles') this.say('warn', m.x, m.z, { r: 2.2, t: m.wind, m: m.id, rays: 10 }); else if (m.plan === 'sunspots') this.say('chant', m.x, m.z, { m: m.id, r: 3 });
      }
      attack(m, t) {
        const k = kinds[m.kind], plan = m.plan; if (!k || !(plan in WIND)) return super.attack(m, t); m.cool = k.every * (.8 + this.random() * .5); const face = Math.atan2(t.x - m.x, t.z - m.z), big = m.rank !== 'normal', again = (wait, run) => this.after(wait, () => { if (m.hp > 0 && m.state === 'chase' && m.stun <= 0 && m.frozen <= 0) run(this.players.get(m.target) || t); });
        if (plan === 'sting') { // The tail comes down where you were going, and again where you are now.
          const hit = q => { this.say('tailhit', q.x, q.z, { m: m.id, r: 1.7 }); this.each(p => { if (p.air < 1 && far(p, q) < 2.1 && this.wound(p, m.atk * .8, m, { push: 4 })) { p.chill = Math.max(p.chill || 0, 1.8); p.chillAmount = .3; } }); }; hit(m.aim2 || t); for (let i = 1; i < (big ? 4 : 2); i++) again(.42 * i - .4, q => { const at = this.lead(q, .2); this.say('warn', at.x, at.z, { r: 1.7, t: .4 }); again(.4, () => hit(at)); });
        } else if (plan === 'jars') { for (let i = 0; i < (big ? 5 : 3); i++) { const a = this.random() * TAU, at = this.lead(t, .3 + i * .16), off = i ? 2.7 : 0, x = at.x + Math.sin(a) * off, z = at.z + Math.cos(a) * off; this.say('jarfly', m.x, m.z, { m: m.id, x2: +x.toFixed(2), z2: +z.toFixed(2), t: .8 + i * .14 }); this.burst(m, x, z, 1.9, .8 + i * .14, .8); } again(.35, () => { m.hide = this.time + 1.7; }); }
        else if (plan === 'sunray') { m.beam = { a: face - .5 * m.side, turn: m.side * (big ? .95 : .75), until: this.time + 1.35, hit: new Map() }; m.side *= -1; this.say('sunray', m.x, m.z, { m: m.id, t: 1.35 }); }
        else if (plan === 'swoop') { m.kx += Math.sin(m.r) * 86; m.kz += Math.cos(m.r) * 86; m.vy = 3; m.air = .5; m.swept = new Set(); for (const w of [.05, .12, .2, .3]) this.after(w, () => this.sweep(m)); const s = Math.sin(m.r), c = Math.cos(m.r), x = m.x, z = m.z; for (let i = 1; i < (big ? 6 : 4); i++) { const d = i * (big ? 2.2 : 2.9); this.burst(m, x + s * d, z + c * d, 1.8, .45 + i * .12, .85); this.say('bombdrop', x + s * d, z + c * d, { t: +(.45 + i * .12).toFixed(2), h: 2 }); } }
        else if (plan === 'needles') { const n = big ? 14 : 10; for (const j of [0, 1]) again(j * .4 + .01, () => { this.say('needles', m.x, m.z, { m: m.id }); for (let i = 0; i < n; i++) this.shot(m, (i + j * .5) / n * TAU, 11, m.atk * .7, { look: 'prickle', life: 1.05 }); }); }
        else if (plan === 'sunspots') { for (let i = 0; i < (big ? 6 : 4); i++) again(i * .42 + .01, q => { const at = this.lead(q, .25); this.burst(m, at.x, at.z, 2.2, .85, .9); this.say('sunspot', at.x, at.z, { t: .85, r: 2.2 }); }); }
        else if (plan === 'trample') { m.swept = new Set(); const s = Math.sin(m.r), c = Math.cos(m.r); for (let i = 0; i < 6; i++) this.after(i * .11 + .02, () => { if (m.hp <= 0 || m.stun > 0) return; m.kx += s * 17; m.kz += c * 17; this.sweep(m); this.say('hoof', m.x, m.z, { m: m.id }); }); again(.85, () => { m.stun = .9; this.say('puffed', m.x, m.z, { m: m.id }); }); }
      }
      // A narrow ray of gathered sunlight that turns towards you.
      sunray(m, dt) { const b = m.beam; if (this.time > b.until || m.stun > 0 || m.frozen > 0) { m.beam = null; m.cool = Math.max(m.cool, 1.4); return; } b.a += b.turn * dt; m.r = b.a; const s = Math.sin(b.a), c = Math.cos(b.a); this.each(p => { const dx = p.x - m.x, dz = p.z - m.z, on = dx * s + dz * c; if (p.air < 1 && on > 0 && on < 11 && Math.abs(dx * c - dz * s) < .95 && (b.hit.get(p.id) || 0) < this.time) { b.hit.set(p.id, this.time + .5); this.wound(p, m.atk * .75, m, { push: 3 }); } }); }
      // The shark swims under the sand, only its fin shows, and then jumps over you in a high arc.
      swim(m, dt, people) {
        const t = this.players.get(m.target); if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) this.breach(m); return; } if (!t?.joined || !this.alive(t) || W.inTown(t.x, t.z) || far(m, m.node) > ranks[m.rank].leash + 4) { m.under = false; m.cool = 2; return super.act(m, dt, people); }
        const a = this.time * 1.5 + m.id, d = far(m, t), go = this.time > m.digs - 1.4; this.walk(m, t.x + (go ? 0 : Math.sin(a) * 5), t.z + (go ? 0 : Math.cos(a) * 5), m.speed * 2, dt); if (go && d < 6 || this.time > m.digs) { m.r = Math.atan2(t.x - m.x, t.z - m.z); const at = this.lead(t, .55), l = Math.min(9, far(m, at)); m.land = { x: m.x + Math.sin(m.r) * l, z: m.z + Math.cos(m.r) * l, l }; m.wind = .5; this.say('warn', m.x, m.z, { r: 1.6, t: .5 }); this.say('warn', m.land.x, m.land.z, { r: 2.3, t: 1.15 }); }
      }
      breach(m) {
        m.under = false; m.vy = 5.8; m.air = .05; m.kx = Math.sin(m.r) * m.land.l * 7.4; m.kz = Math.cos(m.r) * m.land.l * 7.4; this.say('erupted', m.x, m.z, { r: 1.6, m: m.id }); this.hurt(m, m.x, m.z, 1.6, .8, { launch: 4 });
        this.after(.65, () => { if (m.hp <= 0) return; this.say('quake', m.x, m.z, { r: 2.3, m: m.id }); this.hurt(m, m.x, m.z, 2.3, 1.15, { launch: 4, stun: .2 }); if (--m.jumps > 0) { m.under = true; m.digs = this.time + 2.2; } else m.cool = 3; });
      }

      // ------------------------------------------------------------ the Sand Worm
      // It throws its long tail out of the sand and lets it fall on you, each time aimed anew.
      tailfall(m, t) { const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.1 + n * .7); for (let i = 0; i < n; i++) this.later1(m, .01 + i * .72, () => { const p = this.players.get(m.target) || t, a = Math.atan2(p.x - m.x, p.z - m.z) + (i % 2 ? .12 : -.12); m.r = a; this.say('wormtail', m.x, m.z, { m: m.id, a: +a.toFixed(3), l: 17, t: .85 }); this.strip(m, m.x, m.z, a, 17, 1.7, .85, 1.1); }); }
      // Sand in three waves, with a gap you can stand in.
      sandspit(m, t, face) { m.cool = Math.max(m.cool, 1.8); for (let j = 0; j < 3; j++) this.later1(m, .5 + j * .5, () => { const p = this.players.get(m.target) || t, a = Math.atan2(p.x - m.x, p.z - m.z), hole = Math.floor(this.random() * 5) + 1; m.r = a; this.say('spit', m.x, m.z, { m: m.id }); for (let i = 0; i < 8 + m.phase * 2; i++) if (i !== hole && i !== hole + 1) this.shot(m, a + (i - (7 + m.phase * 2) / 2) * .19, 11.5, m.atk * .7, { look: 'sandworm', life: 1.7 }); }); this.say('warn', m.x, m.z, { r: 3, t: .5, m: m.id }); }
      // Gone under the sand. A ridge runs after you, and where it stops the ground opens.
      dive(m, t) {
        const n = 2 + m.phase; m.cool = Math.max(m.cool, 1.4 + n * 1.35); this.say('wormdive', m.x, m.z, { m: m.id }); this.later1(m, .55, () => { m.deep = true; m.diveAt = 0; }); const up = i => this.later1(m, 1.35 + i * 1.3, () => { const p = this.players.get(m.target) || t, last = i === n - 1; this.say('warn', m.x, m.z, { r: 3.7, t: .55, m: m.id }); m.held = this.time + .75; this.later1(m, .55, () => { this.say('worm', m.x, m.z, { m: m.id, r: 3.7 }); this.hurt(m, m.x, m.z, 3.7, 1.25, { push: 9, launch: 6, stun: .25 }); m.r = Math.atan2(p.x - m.x, p.z - m.z); if (last) { m.deep = false; this.swell(m, m.x, m.z, 13, 8.5, .8, 3); } }); }); for (let i = 0; i < n; i++) up(i); this.after(1.35 + n * 1.3 + 1.2, () => { m.deep = false; });
      }
      boss(m, t, dt) { if (m.deep && m.kind === 'sandworm') { if (!(m.held > this.time)) { const d = far(m, t); if (d > .5) { const v = Math.min(d, 9.4 * dt); m.r = Math.atan2(t.x - m.x, t.z - m.z); m.x += Math.sin(m.r) * v; m.z += Math.cos(m.r) * v; } if ((m.diveAt || 0) < this.time) { m.diveAt = this.time + .09; this.say('ridge', m.x, m.z, { m: m.id }); } } m.beat -= dt; return; } super.boss(m, t, dt); }
      ring(m) { const q = W.isles.find(q => q.id === m.node?.zone); return q ? { x: q.arena.x, z: q.arena.z, r: q.arena.r } : super.ring(m); }

      // ------------------------------------------------------------ every step
      tickHero(p, dt) { super.tickHero(p, dt); if (!this.alive(p)) { p.boat = false; p.sink = 0; p.vaultAt = 0; p.swept = false; p.lost = p.gloom = 0; return; } this.tickPit(p, dt); this.tickRace(p); this.tickBoat(p, dt); if (p.gear?.fxs.includes('caravan')) { p.ran = Math.hypot(p.vx || 0, p.vz || 0) > 5 && !p.boat ? (p.ran || 0) + dt : p.attack ? p.ran || 0 : 0; if (p.ran > 3 && !p.charged && this.out(p)) { p.charged = true; this.say('charged', p.x, p.z, { i: p.id }); } } }
      tick(dt, now) { super.tick(dt, now); if (dt > 0) this.tickDesert([...this.players.values()].filter(p => p.joined)); }
      travel(p, to) { const was = p.boat; if (was) p.boat = false; const q = W.isles.find(q => q.id === to); if (!q) return super.travel(p, to); if (!(p.hero.isles || []).includes(to)) return this.tell(p, { t: 'nope', why: 'Sail there first.' }); if (!this.alive(p) || p.trial) return; if (this.time - (p.lastHit ?? -10) < 4) return this.tell(p, { t: 'nope', why: 'Not while you are fighting.' }); const at = W.nearestWalkable(q.landing.x, q.landing.z, 1); this.say('poof', p.x, p.z, {}); Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 1.5 }); p.r = p.aim = Math.atan2(q.x - at.x, q.z - at.z); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r, name: q.name }); }
      receive(p, m) { if (m.t === 'lost') { this.answer(p, m.yes === true); return true; } if (m.t === 'boat') { this.board(p, m.on === true); return true; } return super.receive(p, m); }
      view(p) { const v = super.view(p), sail = [...this.players.values()].filter(q => q.joined && q.boat && far(q, p) < 90).map(q => q.id); if (sail.length) v.bt = sail; if (p.sink > .01) v.sk = +p.sink.toFixed(2); if (this.storming()) v.sd = +Math.min(1, (this.stormUntil - this.time) / 3, (STORM.long - this.stormUntil + this.time) / 5 + .02).toFixed(2); v.gr = +(p.grip ?? 1).toFixed(2); if (p.gloom > .01) v.tp = +p.gloom.toFixed(2); if (p.swept) v.sw = 1; return v; }
    };
    for (const q of LANDS) if (q.extend) Full = q.extend(Full, { ranks, kinds }); return globalThis.SlimoWilds ? globalThis.SlimoWilds.extend(Full) : Full;
  }
  return Object.freeze({ BOAT, bossBit, bosses, kinds, roster, native, moves, trials, scripts, LONG, tier, tiers, extend, ownBoat, beat });
})();
