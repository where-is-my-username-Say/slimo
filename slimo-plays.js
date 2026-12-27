'use strict';
// Everything there is to do besides hunting: one activity per land, camps, lost slimes, calls for help, falling stars, and
// what the ground itself does in each land. Rules only, no drawing: the browser and the Worker both run this file.
// Loads after slimo-secrets.js and before slimo-realm.js. Pictures: slimo-plays-ui.js.
globalThis.SlimoPlays = (() => {
  const W = globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), whole = (v, top) => Math.max(0, Math.min(top, Math.floor(Number.isFinite(v) ? v : 0)));
  const LANDS = ['meadow', 'hollow', 'lake', 'ruins', 'crystals', 'obsidian'], zone = id => W.zones.find(z => z.id === id), area = (id, name) => zone(id).areas.find(a => a.name === name);
  const COLORS = { meadow: 0x7be06a, hollow: 0xc8e04a, lake: 0x7fd8ff, ruins: 0xff6a4c, crystals: 0xc58bff, obsidian: 0xffb03c };
  const dice = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // The closest free spot with room around it. Never in town, a base or an arena.
  const roomy = (x, z, r = 1.2) => { const p = W.nearestWalkable(x, z, r); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; }, quiet = (q, pad = 0) => W.zones.every(z => far(z.base, q) > z.base.r + 6 + pad && far(z.arena, q) > z.arena.r + 6 + pad) && !W.inTown(q.x, q.z, 12);

  // ------------------------------------------------------------ one activity per land
  const track = (() => { // Twelve gates round the frozen lake and its shore.
    const c = area('lake', 'Mirror Lake'), out = []; for (let i = 0; i < 12; i++) { const a = -.9 + i * Math.PI * 2 / 12, d = i % 3 === 1 ? 10 : i % 3 === 2 ? 21 : 16; out.push(roomy(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, 1.1)); } return out;
  })();
  const rails = (() => { // From the old mine back towards the middle of the land.
    const mine = area('obsidian', 'Old Mine'), s = W.spurs.filter(s => s.to === 'obsidian').sort((a, b) => far(a.points.at(-1), mine) - far(b.points.at(-1), mine))[0]; const end = s.points[0], road = W.roads.find(r => r.to === 'obsidian').points, k = road.reduce((b, p, i) => far(p, end) < far(road[b], end) ? i : b, 0); return [...s.points.slice().reverse(), ...road.slice(k + 2, k + 22)].map(p => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2) }));
  })();
  const lengths = rails.map((p, i) => i ? far(p, rails[i - 1]) : 0).reduce((l, d) => [...l, (l.at(-1) || 0) + d], []), railLength = lengths.at(-1);
  function onRails(d) { let i = 1; while (i < rails.length - 1 && lengths[i] < d) i++; const a = rails[i - 1], b = rails[i], k = Math.max(0, Math.min(1, (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1))); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: Math.atan2(b.x - a.x, b.z - a.z) }; }
  const glade = area('meadow', 'Lantern Glade'), moon = area('crystals', 'The Moon Gate'), siege = area('ruins', 'Siege Line'), round = (c, n, d, turn = 0) => Array.from({ length: n }, (_, i) => roomy(c.x + Math.sin(turn + i / n * 6.283) * d, c.z + Math.cos(turn + i / n * 6.283) * d, .8));
  const water = (() => { // A dry spot with real water in front of it, near the first boardwalk.
    let best = null; for (const p of W.ponds) { if (p.z < 100 || p.z > 210 || p.r < 3) continue; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, q = { x: p.x + Math.sin(a) * (p.r + 1.5), z: p.z + Math.cos(a) * (p.r + 1.5) }; if (!W.isPositionWalkable(q.x, q.z, 1) || !quiet(q)) continue; const road = W.roadDistance(q.x, q.z), score = Math.abs(road - 6) + Math.hypot(q.x, q.z - 150) * .25 - p.r * .6; if (!best || score < best.score) best = { ...roomy(q.x, q.z, 1), score, aim: { x: p.x, z: p.z } }; } } return best;
  })();
  const beside = (q, dx, dz) => roomy(q.x + dx, q.z + dz, .9);
  const plays = {
    lanterns: { land: 'meadow', name: 'Lantern Song', at: { x: glade.x, z: glade.z }, go: 'Play the Lantern Song', text: 'Watch the lanterns light up, then slap them in the same order.', short: 'Three rounds', posts: round(glade, 5, 5.2, .3) },
    fishing: { land: 'hollow', name: 'Swamp Fishing', at: water, go: 'Cast a line', text: 'Wait for the splash, then pull at once.', short: 'Catch 3 things', water: water.aim },
    race: { land: 'lake', name: 'Ice Dash', at: track[0], go: 'Start the Ice Dash', text: 'Slide through all twelve gates as fast as you can.', short: 'Bronze: under 50 seconds', track, medals: [50, 38, 30] },
    range: { land: 'ruins', name: 'Target Practice', at: roomy(siege.x, siege.z, 1.5), go: 'Start Target Practice', text: 'Targets pop up around you. Spit at them or slap them.', short: 'Hit 12 in 45 seconds', need: 12, time: 45 },
    stars: { land: 'crystals', name: 'Star Hop', at: { ...roomy(moon.x, moon.z, 1) }, go: 'Start Star Hop', text: 'Step on the glowing pad, bounce up and touch the star above it.', short: 'Grab 10 in 60 seconds', need: 10, time: 60, pads: round(moon, 5, 6.4, .6) },
    cart: { land: 'obsidian', name: 'The Last Cart', at: beside(rails[0], 1.8, 1.2), go: 'Push the cart', text: 'Stay next to the cart. It only rolls while you are close and no monster is.', short: 'Bring it home', rails, length: railLength }
  }, playIds = Object.keys(plays);
  const playPay = (id, level, first) => ({ coins: Math.round((first ? 120 : 30) + level * (first ? 22 : 7)) * (globalThis.SlimoPace?.coins || 1) });
  const fishes = [['boot', 'An old boot', 'It smells like adventure.', 2], ['minnow', 'Mud Minnow', 'Small, but very proud.', 5], ['lily', 'Lily Carp', 'It wears a leaf as a hat.', 4], ['gulper', 'Gulper', 'It tried to eat the hook. And the rod.', 3], ['moonfish', 'Moonfish', 'It glows. It also hums.', 1.2], ['king', 'Golden Catfish', 'The oldest thing in the swamp. It winked at you.', .35]];

  // ------------------------------------------------------------ things to find on the way. Always in the same places.
  const spread = (seed, per, want, gap, test) => LANDS.flatMap((id, n) => { const q = zone(id), r = dice(seed + n * 101), out = []; for (let tries = 0; out.length < per && tries < 6000; tries++) { const a = r() * 6.283, d = Math.sqrt(r()) * q.r * .96, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, loose = tries > 3000; if (!W.isPositionWalkable(x, z, want) || Math.hypot(x / W.x, z / W.z) > .93 || !quiet({ x, z }) || out.some(o => Math.hypot(o.x - x, o.z - z) < gap * (loose ? .5 : 1)) || !test(x, z, loose)) continue; out.push({ x: +x.toFixed(2), z: +z.toFixed(2), zone: id, tier: q.tier }); } return out; }).map((o, i) => ({ id: i + 1, ...o }));
  const inPlay = (x, z, d) => playIds.some(k => far(plays[k].at, { x, z }) < d) || rails.some(p => Math.hypot(p.x - x, p.z - z) < 5);
  // Camps stand beside a road, with the fire where you can see it.
  const camps = spread(4101, 3, 2.6, 34, (x, z, loose) => { const d = W.roadDistance(x, z); return d > 7 && d < (loose ? 30 : 15) && !inPlay(x, z, 18) && !W.nodes.some(n => Math.hypot(n.x - x, n.z - z) < (loose ? 5 : 9)) && !W.ponds.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 5); });
  // How a camp fights. This is what makes the lands feel different: a gang, big single ones, a pack, a patrol, twins, a hammer line.
  const crews = { meadow: { name: 'Bandit camp', n: 4, size: 1, hp: .8, boss: 'elite' }, hollow: { name: 'Slime pit', n: 2, size: 1.35, hp: 2.1, boss: 'elite' }, lake: { name: 'Ghost circle', n: 7, size: .8, hp: .5, boss: 'normal' }, ruins: { name: 'War camp', n: 6, size: 1, hp: .75, boss: 'elite' }, crystals: { name: 'Mage ritual', n: 3, size: 1, hp: .9, boss: 'elite', twin: true }, obsidian: { name: 'Hammer crew', n: 4, size: 1.15, hp: 1.2, boss: 'elite' } };
  const lost = spread(7207, 5, 1, 17, (x, z, loose) => { const d = W.roadDistance(x, z); return d > 10 && (loose || d > 14) && !inPlay(x, z, 13) && camps.every(c => Math.hypot(c.x - x, c.z - z) > 13) && W.chests.every(c => Math.hypot(c.x - x, c.z - z) > 6); });
  const NAMES = ['Pip', 'Mopsy', 'Bean', 'Tuft', 'Wobble', 'Ollie', 'Squidge', 'Nub', 'Dollop', 'Fig', 'Snowdrop', 'Chilly', 'Mitten', 'Frostbit', 'Icy', 'Rusty', 'Pepper', 'Brick', 'Tango', 'Sandy', 'Glimmer', 'Prism', 'Twinkle', 'Opal', 'Hum', 'Cinder', 'Toast', 'Ember', 'Smudge', 'Coal'];
  const list = (v, top) => [...new Set((Array.isArray(v) ? v : []).filter(n => Number.isInteger(n) && n >= 1 && n <= top))].sort((a, b) => a - b);
  // What a save may contain.
  function clean(raw) {
    const o = raw && typeof raw === 'object' ? raw : {}, out = { lost: list(o.lost, lost.length), camps: whole(o.camps, 1e6), cleared: list(o.cleared, camps.length), calls: whole(o.calls, 1e6), best: {}, fish: {}, homes: whole(o.homes, 4) };
    for (const id of playIds) if (Number.isFinite(o.best?.[id]) && o.best[id] > 0) out.best[id] = Math.min(9999, Math.round(o.best[id] * 10) / 10); for (const [id] of fishes) if (whole(o.fish?.[id], 1e6)) out.fish[id] = whole(o.fish[id], 1e6); return out;
  }
  // Rewards for lost slimes: when 5, 12, 20 and all 30 are home.
  const homes = [5, 12, 20, 30], homePay = n => ({ coins: 400 * 3 ** n * (globalThis.SlimoPace?.coins || 1) });
  // What you did, as a list with check marks: per land, and where to go for the next one.
  function log(hero, kinds = {}, bossOf = {}) {
    const h = clean(hero.plays), secrets = hero.found || {}, out = LANDS.map(id => {
      const z = zone(id), play = playIds.find(k => plays[k].land === id), mine = lost.filter(s => s.zone === id), camp = camps.filter(c => c.zone === id), shrine = W.shrines.filter(s => s.zone === id), boss = bossOf[id];
      const row = (name, n, of, spots, note = '') => ({ name, n, of, done: n >= of, note, spot: spots[0] || null });
      return { id, name: z.name, level: z.level, rows: [row(plays[play].name, h.best[play] ? 1 : 0, 1, [plays[play].at], plays[play].short), row('Lost slimes', mine.filter(s => h.lost.includes(s.id)).length, mine.length, mine.filter(s => !h.lost.includes(s.id)), 'Pop the bubble with a slap'), row('Monster camps', camp.filter(c => h.cleared.includes(c.id)).length, camp.length, camp.filter(c => !h.cleared.includes(c.id)), crews[id].name + ', good loot'), ...(shrine.length ? [row('Hidden shrines', shrine.filter(s => secrets.shrines?.includes(s.id)).length, shrine.length, [], 'Nobody knows where')] : []), row(kinds[boss]?.name || 'The boss', hero.bosses?.[boss] ? 1 : 0, 1, [z.arena], 'The boss of this land')] };
    }); const all = out.flatMap(l => l.rows); return { lands: out, done: all.filter(r => r.done).length, of: all.length };
  }

  // ------------------------------------------------------------ the world, with all of this in it
  function extend(Realm, { tiers, roster, kinds, KINDS }) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.camps = camps.map(c => ({ ...c, back: 0, left: 0, live: false })); this.campAt = 0; this.runs = new Map(); this.gifts = []; this.call = null; this.giftAt = 20; }
      prepare(p) { super.prepare(p); Object.assign(p, { lawAt: this.time + 8, line: null, padAt: 0 }); return p; }
      out(p) { return this.alive(p) && !W.inTown(p.x, p.z); }
      add(kind, x, z, tier, rank, land, more = {}) { const at = W.nearestWalkable(x, z, 1), m = { id: ++this.uid, summoned: -9, kind, node: { zone: land, tier, rank, x: at.x, z: at.z } }; this.born(m); Object.assign(m, more); this.monsters.push(m); return m; }

      // ---- camps: a fire, a crew and their loot
      tickCamps(people) {
        if (this.time < this.campAt) return; this.campAt = this.time + .8;
        for (const c of this.camps) {
          const near = Math.min(...people.map(p => far(p, c)), 999); if (c.live) { const alive = this.monsters.filter(m => m.camp === c.id && m.hp > 0).length; c.left = alive; if (!alive) { if (near < 60) this.campDone(c); else c.live = false; } else if (near > 75) { this.monsters = this.monsters.filter(m => m.camp !== c.id); c.live = false; } continue; }
          if (c.back > this.time || near > 52) continue; const k = crews[c.zone], list = roster[c.zone], n = k.n; c.live = true; c.left = n;
          for (let i = 0; i < n; i++) { const head = i === 0 || k.twin && i === 1, a = i / n * 6.283 + c.id, m = this.add(list[(i + c.id) % Math.min(KINDS, 7)], c.x + Math.sin(a) * 3.4, c.z + Math.cos(a) * 3.4, c.tier, head ? k.boss : 'normal', c.zone, { camp: c.id }); m.size *= k.size; m.maxHp = m.hp = Math.round(m.hp * k.hp); }
        }
      }
      campDone(c) {
        c.live = false; c.left = 0; c.back = this.time + 540; this.say('campdone', c.x, c.z, { c: c.id }); const t = tiers[c.tier];
        for (const p of this.players.values()) if (this.alive(p) && far(p, c) < 40) { this.drop(p, c.x, c.z, Math.round(t.coins[1] * 12 * (1 + p.gear.greed)), 'boss'); this.giveGear(p, c, c.tier, 'elite', 1); this.mend(p, .4); this.tell(p, { t: 'camp', id: c.id }); }
      }

      // ---- calls for help and falling stars, between the swarms and golden slimes
      tickEvents(people) {
        if (this.call) { const c = this.call, left = this.monsters.filter(m => m.call === c.id && m.hp > 0).length; if (left !== c.left) { c.left = left; } if (!left) { this.call = null; this.say('saved', c.x, c.z, {}); for (const p of this.players.values()) if (this.alive(p) && !p.jet && far(p, c) < 40) { this.drop(p, c.x, c.z, Math.round(tiers[c.tier].coins[1] * 14), 'boss'); this.mend(p, .5); this.tell(p, { t: 'saved' }); } } else if (this.time > c.until) { this.call = null; this.monsters = this.monsters.filter(m => m.call !== c.id); this.say('news', c.x, c.z, { text: 'The little slime got away by itself.' }); } }
        const luck = this.time >= this.nextEvent ? this.random() : 0; if (luck > .22 && luck < .78 && !this.swarm && !this.runs.size) {
          const list = people.filter(p => this.alive(p) && W.wildAt(p.x, p.z, .95)), p = list[Math.floor(this.random() * list.length)]; if (p) {
            const q = W.zoneAt(p.x, p.z), boss = this.monsters.some(m => m.rank === 'boss' && m.hp > 0 && m.state === 'chase'), a = this.random() * 6.283, d = this.random() < .5 ? 16 : 24, at = W.nearestWalkable(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 1.4);
            if (!boss && quiet(at, -4)) { this.nextEvent = this.time + 75 + this.random() * 50; if (d > 20) { this.gifts.push({ id: ++this.uid, kind: 'star', x: at.x, z: at.z, until: this.time + 45, tier: q.tier }); this.say('fall', at.x, at.z, {}); this.say('news', at.x, at.z, { text: 'A star fell down! Find it!', gold: 1 }); return; }
              const id = ++this.uid; this.call = { id, x: at.x, z: at.z, tier: q.tier, until: this.time + 60, left: 3 }; this.say('news', at.x, at.z, { text: 'Help! Over here!' }); for (let i = 0; i < 3; i++) { const b = i * 2.09 + a, m = this.add(roster[q.id][(i + id) % KINDS], at.x + Math.sin(b) * 3, at.z + Math.cos(b) * 3, q.tier, 'normal', q.id, { call: id }); m.maxHp = m.hp = Math.round(m.hp * .8); } return; }
          }
        }
        const was = this.nextEvent; super.tickEvents(people); if (this.nextEvent > was && this.nextEvent - this.time > 110) this.nextEvent = this.time + 85 + this.random() * 40;
      }

      // ---- what each land does by itself
      tickLand(p) {
        if (this.time < p.lawAt) return; p.lawAt = this.time + 6 + this.random() * 6; const q = W.wildAt(p.x, p.z, .97); if (!q || this.runs.size || !quiet(p, -3) || this.monsters.some(m => m.rank === 'boss' && m.hp > 0 && m.state === 'chase' && far(m, p) < 40)) return;
        const spot = (d, e) => { const a = this.random() * 6.283, r = d + this.random() * e; return W.nearestWalkable(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, .8); }, hit = tiers[q.tier].atk;
        if (q.id === 'meadow' || q.id === 'hollow') { if (this.gifts.filter(g => far(g, p) < 30).length < 3) { const at = spot(5, 7); this.gifts.push({ id: ++this.uid, kind: q.id === 'meadow' ? 'bloom' : 'bubble', x: at.x, z: at.z, until: this.time + 26, tier: q.tier }); } }
        else if (q.id === 'lake') { const a = this.random() * 6.283; this.say('gust', p.x, p.z, { a: +a.toFixed(2) }); for (let i = 1; i < 7; i++) this.after(i * .14, () => { if (this.out(p) && !(p.dashTime > 0)) { p.kx += Math.sin(a) * 1.5; p.kz += Math.cos(a) * 1.5; } for (const m of this.near(p.x, p.z, 16)) if (m.rank !== 'boss') { m.kx += Math.sin(a) * 2; m.kz += Math.cos(a) * 2; } }); }
        else if (q.id === 'ruins') for (let i = 0; i < 3; i++) { const at = spot(i ? 4 : 1.5, 4); this.land(at, 2.3, 1.25 + i * .3, 'shell', hit * .55, 4); }
        else if (q.id === 'obsidian') for (let i = 0; i < 2; i++) { const at = spot(2.5, 4); this.land(at, 2, 1.1 + i * .4, 'geyser', hit * .3, 9); }
      }
      // A warned circle that hits everyone: you, and the monsters too.
      land(at, r, wait, look, hurt, up) { this.say('warn', at.x, at.z, { r, t: +wait.toFixed(2) }); this.after(wait, () => { this.say(look, at.x, at.z, { r }); for (const p of this.players.values()) if (this.alive(p) && p.air < 1 && Math.hypot(p.x - at.x, p.z - at.z) < r + .4) { if (this.wound(p, hurt, at, { push: 4, launch: up }) && look === 'geyser') p.vy = Math.max(p.vy, up); } for (const m of this.near(at.x, at.z, r)) if (m.rank === 'normal') { m.hp = Math.max(1, m.hp - m.maxHp * .34); m.vy = 6; m.stun = Math.max(m.stun, .9); m.wind = 0; } }); }
      tickGifts(people) {
        if (!this.gifts.length) return; this.gifts = this.gifts.filter(g => {
          if (g.until < this.time) return false; const p = people.find(p => this.alive(p) && far(p, g) < (g.kind === 'star' ? 1.8 : 1.5) && (p.air || 0) < 1.6); if (!p) return true;
          if (g.kind === 'bloom') { this.mend(p, .22); this.say('bloomed', g.x, g.z, { i: p.id }); } if (g.kind === 'bubble') { p.vy = 10; p.air = Math.max(.05, p.air); this.mend(p, .08); this.say('popped', g.x, g.z, { i: p.id }); }
          if (g.kind === 'star') { this.say('starred', g.x, g.z, { i: p.id }); for (const q of people) if (far(q, g) < 30) { this.drop(q, g.x, g.z, tiers[g.tier].coins[1] * 12, 'boss'); this.tell(q, { t: 'star' }); } } return false;
        });
      }

      // ---- activities. One of each kind at a time.
      begin(p, id) {
        const q = plays[id]; if (!q || far(p, q.at) > 9 || !this.alive(p)) return; if (id === 'fishing') { if (!p.line) { p.line = { at: this.time + 1.8 + this.random() * 4, until: 0 }; this.say('cast1', p.x, p.z, { i: p.id }); this.tell(p, { t: 'fish', s: 'wait' }); } return; }
        if (this.runs.has(id)) return this.tell(p, { t: 'nope', why: 'Someone is playing that right now.' }); if (this.monsters.some(m => m.rank === 'boss' && m.hp > 0 && m.state === 'chase' && far(m, p) < 40)) return this.tell(p, { t: 'nope', why: 'Not while a boss is after you.' });
        const r = { id, owner: p.id, start: this.time + (id === 'lanterns' || id === 'cart' ? 1 : 3), n: 0, miss: 0 }; if (id === 'lanterns') { r.round = 0; this.song(r); } if (id === 'stars') { r.stars = []; r.until = r.start + q.time; } if (id === 'range') { r.until = r.start + q.time; r.next = r.start; } if (id === 'race') r.until = r.start + 90; if (id === 'cart') { r.d = 0; r.wave = 0; r.idle = 0; r.until = this.time + 300; }
        if (id !== 'cart') this.monsters = this.monsters.filter(m => { if (m.rank === 'boss' || m.run || far(m, q.at) > 30 && m.target !== p.id) return true; if (m.hp > 0) this.say('poof', m.x, m.z, {}); if (m.summoned > 0 || m.camp || m.call || m.swarm || m.totem) return false; m.hp = 0; m.deadAt = this.time + 60; m.state = 'dead'; return true; });
        this.runs.set(id, r); this.tell(p, { t: 'play', id, s: 'start', wait: +(r.start - this.time).toFixed(1) });
      }
      finish(r, won, score = 0) { this.runs.delete(r.id); this.monsters = this.monsters.filter(m => m.run !== r.id); const p = this.players.get(r.owner); if (p) { p.slide = false; this.tell(p, { t: 'play', id: r.id, s: won ? 'won' : 'lost', score: +score.toFixed(1) }); this.say(won ? 'playwon' : 'playlost', p.x, p.z, { i: p.id }); } }
      song(r) { r.round++; r.seq = Array.from({ length: r.round + 2 }, () => Math.floor(this.random() * 5)); this.sing(r); }
      sing(r) { r.n = 0; r.open = this.time + 1 + r.seq.length * .62; r.seq.forEach((k, i) => this.after(.9 + i * .62, () => { if (this.runs.get(r.id) === r) { const q = plays.lanterns.posts[k]; this.say('lantern', q.x, q.z, { n: k }); } })); }
      slapLantern(p) {
        const r = this.runs.get('lanterns'); if (!r || r.owner !== p.id || this.time < r.open) return; const at = { x: p.x + Math.sin(p.attackAim) * 1.4, z: p.z + Math.cos(p.attackAim) * 1.4 }, k = plays.lanterns.posts.map((q, i) => [far(q, at), i]).sort((a, b) => a[0] - b[0])[0]; if (k[0] > 2.3) return; const q = plays.lanterns.posts[k[1]];
        if (r.seq[r.n] !== k[1]) { r.miss++; this.say('lanternbad', q.x, q.z, { n: k[1] }); if (r.miss >= 4) return this.finish(r, false); this.tell(p, { t: 'play', id: r.id, s: 'again' }); r.open = 1e9; return this.after(.7, () => { if (this.runs.get(r.id) === r) this.sing(r); }); }
        this.say('lantern', q.x, q.z, { n: k[1], i: p.id }); r.n++; if (r.n < r.seq.length) return; if (r.round >= 3) return this.finish(r, true, r.miss ? 1 : 2); r.open = 1e9; this.after(.8, () => { if (this.runs.get(r.id) === r) this.song(r); });
      }
      // Nothing can hurt you in the middle of a game. The cart is a fight, so there it can.
      wound(p, amount, from, o) { for (const r of this.runs.values()) if (r.owner === p.id && r.id !== 'cart') return false; return super.wound(p, amount, from, o); }
      tickRuns(dt) {
        for (const r of [...this.runs.values()]) {
          const p = this.players.get(r.owner), q = plays[r.id]; if (!p?.joined || !this.alive(p) || W.inTown(p.x, p.z)) { this.finish(r, false); continue; } if (far(p, r.id === 'cart' ? onRails(r.d) : q.at) > (r.id === 'cart' ? 45 : r.id === 'race' ? 60 : 24) || r.until && this.time > r.until) { this.finish(r, false, r.n); continue; } if (this.time < r.start) continue;
          if (r.id === 'race') { p.slide = true; const g = track[r.n]; if (g && far(p, g) < 3.1) { r.n++; this.say('gate', g.x, g.z, { i: p.id, n: r.n }); if (r.n >= track.length) this.finish(r, true, this.time - r.start); } }
          if (r.id === 'range') { if (this.time >= r.next && this.monsters.filter(m => m.run === 'range').length < 3) { r.next = this.time + .75; const a = this.random() * 6.283, d = 5.5 + this.random() * 8, at = W.nearestWalkable(q.at.x + Math.sin(a) * d, q.at.z + Math.cos(a) * d, .9), m = this.add('target', at.x, at.z, 1, 'normal', 'ruins', { run: 'range' }); m.maxHp = m.hp = 1; m.def = 0; m.r = Math.atan2(p.x - m.x, p.z - m.z); this.say('mborn', m.x, m.z, { m: m.id }); } if (r.n >= q.need) this.finish(r, true, this.time - r.start); }
          if (r.id === 'stars') {
            while (r.stars.length < 3) { const k = Math.floor(this.random() * 5), b = q.pads[k], a = this.random() * 6.283; r.stars.push({ id: ++this.uid, x: b.x + Math.sin(a) * 1.7, z: b.z + Math.cos(a) * 1.7, y: 2.6 + this.random() * 2.2 }); }
            r.stars = r.stars.filter(s => { if (Math.hypot(p.x - s.x, p.z - s.z) > 2.3 || Math.abs((p.air || 0) + .8 - s.y) > 1.9) return true; r.n++; this.say('stargot', s.x, s.z, { i: p.id, y: +s.y.toFixed(1), n: r.n }); return false; }); if (r.n >= q.need) this.finish(r, true, this.time - r.start);
          }
          if (r.id === 'cart') {
            const c = onRails(r.d), foes = this.monsters.some(m => m.run === 'cart' && m.hp > 0 && far(m, c) < 11), close = far(p, c) < 6.5; r.go = close && !foes; if (r.go) { r.d += 2.5 * dt; r.idle = 0; } else if (!close) r.idle += dt; const part = r.d / railLength;
            if (r.wave < 4 && part > .12 + r.wave * .22) { const w = r.wave++; this.say('news', c.x, c.z, { text: w === 3 ? 'The last wave! Hold on!' : 'They want the cart!' }); for (let i = 0; i < 2 + w; i++) { const a = c.r + (i / (2 + w)) * 6.283, m = this.add(roster.obsidian[(i + w) % 6], c.x + Math.sin(a) * 8, c.z + Math.cos(a) * 8, 5, w === 3 && !i ? 'elite' : 'normal', 'obsidian', { run: 'cart' }); m.maxHp = m.hp = Math.round(m.hp * .6); m.state = 'chase'; m.target = p.id; this.say('mborn', m.x, m.z, { m: m.id }); } }
            if (r.d >= railLength - 1) this.finish(r, true, this.time - r.start); else if (r.idle > 45) this.finish(r, false);
          }
        }
      }
      tickLine(p) {
        const l = p.line; if (!l) return; if (!this.alive(p) || far(p, plays.fishing.at) > 9) { p.line = null; this.tell(p, { t: 'fish', s: 'gone' }); return; }
        if (!l.until && this.time >= l.at) { l.until = this.time + 1.15; this.say('bite1', plays.fishing.water.x, plays.fishing.water.z, { i: p.id }); this.tell(p, { t: 'fish', s: 'bite' }); } else if (l.until && this.time > l.until) { p.line = null; this.tell(p, { t: 'fish', s: 'away' }); }
      }
      pull(p) { const l = p.line; if (!l) return; p.line = null; if (!l.until) return this.tell(p, { t: 'fish', s: 'early' }); let total = fishes.reduce((n, f) => n + f[3], 0) * this.random(), k = fishes[1]; for (const f of fishes) { total -= f[3]; if (total <= 0) { k = f; break; } } this.tell(p, { t: 'fish', s: 'got', f: k[0] }); this.say('splash1', plays.fishing.water.x, plays.fishing.water.z, { i: p.id }); this.drop(p, p.x + 1, p.z, 4 + Math.round(fishes.length * 4 / k[3]), 'normal'); }

      slay(m, by) {
        if (m.run === 'range') { const r = this.runs.get('range'); if (r) { r.n++; this.say('targethit', m.x, m.z, { i: by.id, n: r.n }); } this.monsters = this.monsters.filter(o => o !== m); return; }
        super.slay(m, by);
      }
      act(m, dt, people) {
        if (m.kind === 'target') return; super.act(m, dt, people);
      }
      dropGear(p, m) { if (m.run === 'cart') return; super.dropGear(p, m); }

      // ---- slapping things that are not monsters
      resolve(p) {
        const type = p.attack, due = type && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; super.resolve(p); if (!due || type === 'spit' || !this.alive(p)) return; this.slapLantern(p);
        this.pop(p, p, 3.6);
      }
      // A bubble pops at the first touch of anything you do.
      pop(p, at, r) { for (const s of lost) if (Math.abs(s.x - at.x) < r && Math.abs(s.z - at.z) < r && far(s, at) < r && (p.popAt?.[s.id] ?? -9) < this.time - 1) { (p.popAt ||= {})[s.id] = this.time; this.tell(p, { t: 'lost', id: s.id }); } }
      tickHero(p, dt) { super.tickHero(p, dt); if (!this.alive(p)) return; if (p.slide) p.pace = (p.pace || 1) * 1.42; const q = !W.inTown(p.x, p.z) && W.landAt(p.x, p.z), run = this.runs.get('stars');
        if (q?.id === 'crystals' && p.air > 0 && p.vy < 3 && !p.leap && !p.stun && !p.attack) p.vy += 7.5 * dt; // The moon holds on to you a little.
        if (run && run.owner === p.id && !(p.air > 0) && p.stun <= 0 && this.time > p.padAt) for (const b of plays.stars.pads) if (far(b, p) < 2.1) { p.padAt = this.time + .4; p.vy = 12; p.air = .05; this.say('pad', b.x, b.z, { i: p.id }); break; }
        if (this.out(p) && (p.airMove || p.dashTime > 0 || p.leap || p.beam)) this.pop(p, p, p.dashTime > 0 ? 1.9 : 3);
        this.tickLine(p); if (this.out(p)) this.tickLand(p); }
      tick(dt, now) { super.tick(dt, now); if (!(dt > 0)) return; const people = [...this.players.values()].filter(p => p.joined); this.tickCamps(people.filter(p => this.out(p))); this.tickGifts(people); this.tickRuns(dt); for (const q of this.bullets) { const p = this.players.get(q.owner); if (p?.joined) this.pop(p, q, 1.7); } }
      peace(p) { return p.truce > this.time || super.peace(p); }
      // Whoever plays an island game is left alone, as long as they stand in its ring.
      truce(p, on) { if (!on || !globalThis.SlimoGames?.near(p, 20)) { p.truce = 0; return; } if (!(p.truce > this.time)) for (const m of this.monsters) if (m.target === p.id && m.rank !== 'boss' && m.state !== 'return') { m.state = 'return'; m.wind = 0; m.target = 0; } p.truce = this.time + 5; }
      receive(p, m) { if (m.t !== 'play') return super.receive(p, m); if (m.do === 'truce') { this.truce(p, m.on === true); return true; } if (m.do === 'play') this.begin(p, String(m.id)); else if (m.do === 'pull') this.pull(p); else if (m.do === 'free') this.pop(p, p, 4.5); else if (m.do === 'stop') { const r = [...this.runs.values()].find(r => r.owner === p.id); if (r) this.finish(r, false); } return true; }
      view(p) {
        const v = super.view(p), f = n => Math.round(n * 100) / 100, near = o => Math.abs(o.x - p.x) < 64 && Math.abs(o.z - p.z) < 64, r = [...this.runs.values()].find(r => r.owner === p.id) || [...this.runs.values()].find(r => near(plays[r.id].at));
        v.cp = this.camps.filter(near).map(c => [c.id, c.back > this.time ? 0 : 1]); v.gf = this.gifts.filter(near).map(g => [g.id, g.kind, f(g.x), f(g.z)]); if (this.call && near(this.call)) v.ca = [f(this.call.x), f(this.call.z), this.call.left];
        if (r) { v.rn = { id: r.id, mine: r.owner === p.id ? 1 : 0, n: r.n, wait: f(Math.max(0, r.start - this.time)), left: r.until ? Math.max(0, Math.ceil(r.until - this.time)) : 0, t: f(Math.max(0, this.time - r.start)) }; if (r.id === 'lanterns') Object.assign(v.rn, { round: r.round, of: r.seq.length, open: this.time >= r.open ? 1 : 0 }); if (r.id === 'stars') v.rn.stars = r.stars.map(s => [s.id, f(s.x), f(s.z), f(s.y)]); if (r.id === 'cart') { v.rn.d = f(r.d); v.rn.go = r.go ? 1 : 0; } } return v;
      }
    };
  }
  return Object.freeze({ LANDS, COLORS, plays, playIds, playPay, fishes, track, rails, railLength, onRails, camps, crews, lost, NAMES, homes, homePay, log, clean, extend });
})();
