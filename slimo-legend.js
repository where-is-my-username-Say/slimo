'use strict';
// What makes every hero different: mutations, boss souls, pets and the hit streak. Also cursed totems, the raid slime,
// bounties, townsfolk errands and the rules for online scores. Rules only, no drawing: the browser and the Worker both
// run this file. Loads after slimo-gear.js and before slimo-realm.js, which adds extend() on top of its own world class.
globalThis.SlimoLegend = (() => {
  const W = globalThis.SlimoWorld, clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a)), whole = (v, top = 1e9) => Math.floor(clamp(v, 0, top)), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // ------------------------------------------------------------ hit streak: hits in a row without being hurt
  // mult is for coins. Speed grows more slowly, or nobody could steer any more.
  const STREAK = [{ at: 0, mult: 1, pace: 1, haste: 1 }, { at: 10, mult: 1.25, pace: 1.04, haste: .95 }, { at: 25, mult: 1.5, pace: 1.08, haste: .9 }, { at: 50, mult: 2, pace: 1.14, haste: .83 }], STREAK_WAIT = 8;
  const streakTier = (hits, half = false) => { const n = half ? hits * 2 : hits; let t = 0; while (t < STREAK.length - 1 && n >= STREAK[t + 1].at) t++; return t; };

  // ------------------------------------------------------------ mutations: one of three at level 5, 10, 15, 20, 25 and 30
  const MUT = (level, move, name, icon, text) => ({ level, move, name, icon, text });
  const mutations = {
    split: MUT(5, 'Slap', 'Split-Core', 'minis', 'Every 4th slap leaves a decoy of you. Monsters chase it, then it bursts.'), echo: MUT(5, 'Slap', 'Aftershock', 'trail', 'Your third slap sends a shock wave far ahead.'), grip: MUT(5, 'Slap', 'Sticky Grip', 'lasso', 'Slaps pull nearby monsters towards you.'),
    volt: MUT(10, 'Dodge', 'Voltaic Membrane', 'bolt', 'A perfect dodge leaves a trail of lightning.'), ghost: MUT(10, 'Dodge', 'Ghost Skin', 'ghost', 'Dodging leaves a ghost behind that explodes.'), spring: MUT(10, 'Dodge', 'Spring Heels', 'jet', 'Dodge recharges a third faster and knocks over whoever you pass.'),
    gel: MUT(15, 'Spit', 'Artillery Gel', 'meteor', 'A charged spit leaves a burning puddle.'), scatter: MUT(15, 'Spit', 'Scatter Spit', 'rain', 'You spit three globs at once.'), rubber: MUT(15, 'Spit', 'Rubber Goo', 'star', 'Spit jumps on to two more monsters.'),
    cold: MUT(20, 'Nova', 'Cold Core', 'ice', 'Nova freezes everyone it touches.'), pull: MUT(20, 'Nova', 'Gravity Core', 'gulp', 'Nova drags monsters in from far away before it bursts.'), warm: MUT(20, 'Nova', 'Warm Core', 'heart', 'Nova heals you and friends close by for 20%.'),
    belly: MUT(25, 'Dive', 'Meteor Belly', 'bomb', 'Diving from the air sets the ground on fire.'), rebound: MUT(25, 'Dive', 'Rebound', 'pogo', 'After a dive your dodge is ready and your next slap hits harder.'), crater: MUT(25, 'Dive', 'Crater', 'weight', 'A dive stuns everyone near you for longer.'),
    second: MUT(30, 'Body', 'Second Skin', 'shield', 'Below 30% health you grow a shield. Once every 40 s.'), storm: MUT(30, 'Body', 'Storm Heart', 'zap', 'From streak ×1.5 on, your slaps throw lightning.'), twin: MUT(30, 'Body', 'Twin Soul', 'parade', 'One skill in five is ready again at once.')
  }, mutIds = Object.keys(mutations), MUT_LEVELS = [5, 10, 15, 20, 25, 30];
  const choices = level => mutIds.filter(id => mutations[id].level === level), owed = (muts, level) => MUT_LEVELS.filter(l => l <= level && !muts?.[l]);
  function cleanMuts(raw, level) { const out = {}; for (const l of MUT_LEVELS) if (l <= level && typeof raw?.[l] === 'string' && Object.hasOwn(mutations, raw[l]) && mutations[raw[l]].level === l) out[l] = raw[l]; return out; }
  const swapCost = level => level * 100;

  // ------------------------------------------------------------ boss souls: beat a boss to own its soul, wear one at a time
  const souls = {
    brigand: { name: 'Soul of Shadows', color: 0x5fbf6a, text: 'Every 5th slap throws five knives.' }, abomination: { name: 'Soul of Sludge', color: 0x9fce4a, text: 'Monsters you beat burst and hurt the others.' }, necromancer: { name: 'Soul of Bones', color: 0xa07af0, text: 'Every 6th monster you beat comes back as your helper.' },
    commander: { name: 'Soul of War', color: 0xf04a3c, text: 'Your hit streak grows twice as fast.' }, mage: { name: 'Soul of Sparks', color: 0xd78aff, text: 'Every skill also fires six sparks.' }, warlord: { name: 'Soul of Iron', color: 0xffa05a, text: 'When something hurts you, fire bursts out of you.' }
  };
  // ------------------------------------------------------------ pets: one floats beside you, fetches coins and helps now and then
  const pets = {
    puff: { name: 'Puffling', color: 0xffd0e4, every: 12, text: 'Heals you a little every 12 s.', how: 'Finish 10 goals', need: w => [w.done || 0, 10] }, spark: { name: 'Sparkbug', color: 0xffe04a, every: 5, text: 'Zaps a monster every 5 s.', how: 'Beat 100 monsters', need: w => [w.kills || 0, 100] },
    piggy: { name: 'Coin Piglet', color: 0xff9ab0, every: 0, text: '+15% coins from monsters.', how: 'Open 10 treasure chests', need: w => [w.counts?.chests || 0, 10] }, pebble: { name: 'Pebble', color: 0xa9b4c0, every: 20, text: 'Blocks one hit every 20 s.', how: 'Survive a cursed totem', need: w => [w.counts?.totems || 0, 1] },
    owl: { name: 'Snow Owl', color: 0xe4f4ff, every: 8, text: 'Slows monsters near you every 8 s.', how: 'Beat the Necromancer', need: w => [w.bosses?.necromancer || 0, 1] }, ember: { name: 'Baby Dragon', color: 0xff6a3c, every: 5, text: 'Breathes a fireball every 5 s.', how: 'Beat the Ironclad Warlord', need: w => [w.bosses?.warlord || 0, 1] },
    boo: { name: 'Little Boo', color: 0xc8b4ff, every: 9, text: 'Scares a monster stiff every 9 s.', how: 'Use 25 combo finishers', need: w => [w.counts?.finishers || 0, 25] }, star: { name: 'Starlet', color: 0x7fe9ff, every: 10, text: 'Takes 1 s off every skill every 10 s.', how: 'Reach level 20', need: w => [w.level || 1, 20] }
  }, petIds = Object.keys(pets), hasPet = (w, id) => { const n = pets[id]?.need(w || {}); return !!n && n[0] >= n[1]; };

  // ------------------------------------------------------------ cursed totems and their elites
  const TOTEM = { r: 17.5, time: 45, back: 300, loot: 3 }, affixes = { vampiric: { name: 'Vampiric', color: 0xff3f6a }, swift: { name: 'Swift', color: 0x6fe0ff }, explosive: { name: 'Explosive', color: 0xffa02c } }, affixIds = Object.keys(affixes);
  const RAID = { every: 1200, stay: 480 };

  // ------------------------------------------------------------ bounties and errands
  const BOUNTY_TIME = 4 * 3600e3, dice = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // Three contracts, the same for everyone of your level until the board changes. R is slimo-realm.js.
  function contracts(now, level, R) {
    const at = Math.floor(now / BOUNTY_TIME), roll = dice((at * 7919 + level * 131) >>> 0); for (let i = 0; i < 5; i++) roll(); const open = W.zones.filter(z => z.level <= level + 1), z = open[Math.max(0, open.length - 1 - (roll() < .35 ? 1 : 0))], boss = open.filter(q => q.level + 2 <= level).pop() || W.zones[0], t = R.tiers[z.tier], pay = (n, tier = t) => Math.round(tier.coins[1] * n / 5) * 5 * (globalThis.SlimoPace?.coins || 1);
    return { at, list: [{ k: 'hunt', t: R.roster[z.id][Math.floor(roll() * R.KINDS)], n: 8, coins: pay(12) }, { k: 'rush', t: R.roster[boss.id][R.KINDS], n: 1, s: 120, coins: pay(26, R.tiers[boss.tier]) }, { k: 'combo', n: 4, coins: pay(10) }] };
  }
  // Six slimes of the town who need a hand, once a day each.
  const errands = (() => {
    const free = (x, z) => W.nearestWalkable(x, z, .9), door = n => { const h = W.houses[n - 1], p = h.world(h.doorX + .4, h.d / 2 + 1.5); return free(p.x, p.z); }, yard = i => { const q = W.blocks[i % W.blocks.length], g = q.gardens[0] || q; return free(g.x + 2.4, g.z + 2.4); }, post = i => { const l = W.lamps.filter(l => W.inTown(l.x, l.z, -8)); const p = l[i * 7 % l.length]; return free(p.x + 1, p.z + 1); };
    const gate = g => free(g.x * .9, g.z * .9);
    return [
      { id: 'gloop', name: 'Granny Gloop', color: 0xd9a0e8, hat: 'bow', at: door(4), what: 'hen', ask: 'My three hens ran off! Can you catch them?', thanks: 'Oh, my feathered babies!', title: 'Catch the hens', spots: [yard(0), yard(2), yard(4)] },
      { id: 'pip', name: 'Postie Pip', color: 0x7fb8ff, hat: 'cap', at: door(12), what: 'letter', ask: 'So many letters, so few legs. Three doors, please?', thanks: 'Neither rain nor goo!', title: 'Deliver the letters', spots: [door(2), door(17), door(27)] },
      { id: 'lou', name: 'Lamp Lou', color: 0xffd76a, hat: 'top', at: door(23), what: 'flame', ask: 'Four lamps need new wicks. I am afraid of ladders.', thanks: 'Now that is a proper glow.', title: 'Tend the lamps', spots: [post(1), post(2), post(3), post(5)] },
      { id: 'dot', name: 'Little Dot', color: 0xff9a9a, hat: 'sprout', at: door(9), what: 'balloon', ask: 'My balloon flew away. It is red. And round.', thanks: 'You are my hero!', title: 'Find the balloon', spots: [free(60, -62)] },
      { id: 'rolf', name: 'Guard Rolf', color: 0xa8b8c8, hat: 'none', at: free(6.4, 62), what: 'flag', ask: 'Walk my round for me? All four gates.', thanks: 'All quiet? Good. My feet thank you.', title: 'Check the four gates', spots: W.gates.map(gate) },
      { id: 'basil', name: 'Chef Basil', color: 0x9fe08a, hat: 'cone', at: door(19), what: '', ask: 'Monsters scare my guests away. Beat ten of them, anywhere.', thanks: 'Dinner is on me. Well, half of it.', title: 'Beat 10 monsters', kills: 10 }
    ];
  })(), errandPay = level => ({ coins: (60 + level * 14) * (globalThis.SlimoPace?.coins || 1) });

  // ------------------------------------------------------------ what a save and an online score may contain
  const boards = { gauntlet: { name: 'Gauntlet', most: true }, ...Object.fromEntries(Object.keys(souls).map(id => [id, { most: false }])) };
  function cleanScore(board, value) { if (!Object.hasOwn(boards, board) || !Number.isFinite(value)) return null; if (board === 'gauntlet') return value >= 1 && value <= 400 ? Math.floor(value) : null; return value >= 8 && value <= 3600 ? Math.round(value * 10) / 10 : null; }
  const better = (board, a, b) => b === null || b === undefined || (boards[board].most ? a > b : a < b);
  // The parts of a saved hero that belong to this file.
  function cleanWorld(w) {
    const level = whole(w.level, 250) || 1, out = { muts: cleanMuts(w.muts, level), cores: whole(w.cores, 9999), counts: {}, times: {}, soul: '', pet: '' };
    for (const k of ['chests', 'totems', 'finishers', 'fused', 'raids', 'bounties', 'errands']) if (whole(w.counts?.[k])) out.counts[k] = whole(w.counts[k]); for (const id of Object.keys(souls)) { const t = cleanScore(id, w.times?.[id]); if (t) out.times[id] = t; }
    if (Object.hasOwn(souls, String(w.soul)) && w.bosses?.[w.soul] > 0) out.soul = w.soul; if (Object.hasOwn(pets, String(w.pet)) && hasPet(w, w.pet)) out.pet = w.pet;
    if (w.board && Number.isSafeInteger(w.board.at) && Array.isArray(w.board.list)) out.board = { at: w.board.at, level: whole(w.board.level, 250) || 1, list: [0, 1, 2].map(i => ({ h: whole(w.board.list[i]?.h, 99), paid: w.board.list[i]?.paid === true })) };
    if (w.folk && typeof w.folk.day === 'string' && w.folk.day.length < 16) { const known = id => errands.some(e => e.id === id), now = w.folk.now; out.folk = { day: w.folk.day, done: [...new Set((Array.isArray(w.folk.done) ? w.folk.done : []).filter(known))], now: now && known(now.id) ? { id: now.id, got: [...new Set((Array.isArray(now.got) ? now.got : []).filter(n => Number.isInteger(n) && n >= 0 && n < 8))], h: whole(now.h, 99) } : null }; }
    if (globalThis.SlimoJet && w.jk) out.jk = globalThis.SlimoJet.cleanKit(w.jk); if (globalThis.SlimoTale) { const t = globalThis.SlimoTale.clean(w.tale); if (t) out.tale = t; } if (globalThis.SlimoAuto) { const a = globalThis.SlimoAuto.clean(w.auto, level); if (a) out.auto = a; const off = globalThis.SlimoAuto.cleanOff(w.noauto); if (off.length) out.noauto = off; } if (globalThis.SlimoFishing) { out.fish = globalThis.SlimoFishing.clean(w.fish); const n = globalThis.SlimoFishing.levelOf(out.fish.xp).level; if (n) out.angler = n; } if (globalThis.SlimoGames) { out.games = globalThis.SlimoGames.clean(w.games); if (out.games.friends.length) out.friends = out.games.friends.length; } if (globalThis.SlimoFleet) out.ship = globalThis.SlimoFleet.clean(w.ship); if (globalThis.SlimoTrade) out.trade = globalThis.SlimoTrade.clean(w.trade); if (globalThis.SlimoRecipes) out.finds = globalThis.SlimoRecipes.clean(w.finds); if (globalThis.SlimoSecrets) out.found = globalThis.SlimoSecrets.cleanFound(w.found); if (globalThis.SlimoPlays) out.plays = globalThis.SlimoPlays.clean(w.plays); if (globalThis.SlimoStory) out.story = globalThis.SlimoStory.clean(w.story);
    return out;
  }
  // How far a save has come, to see at a glance which of two is ahead.
  const progress = s => (s?.world?.level || 1) * 1e6 + Math.min(999999, (s?.world?.kills || 0) * 10 + (s?.coins || 0) / 100);

  // ------------------------------------------------------------ the world, with all of this in it
  function extend(Realm, { tiers, ranks, kinds, roster, KINDS, GEAR, COMBO_WINDOW }) {
    return class extends Realm {
      constructor(players, random) { super(players, random); this.totems = W.totems.map(t => ({ ...t, back: 0, fight: null })); this.raids = false; this.raidSlot = undefined; this.records = []; this.paying = null; this.bursting = 0; }
      prepare(p) { super.prepare(p); Object.assign(p, { streak: 0, streakAt: -9, streakHit: -9, tier: 0, pace: 1, slaps: 0, bones: 0, petAt: this.time + 3, skinAt: 0, ironAt: 0, trailUntil: 0, trailAt: 0, dashSeen: null }); p.duel ||= 0; return p; }
      mut(p, id) { return p.hero.muts?.[mutations[id].level] === id; }
      born(m) { super.born(m); m.fightAt = 0; return m; }
      // ---- the streak
      warm(p) { const t = streakTier(p.streak, p.hero.soul === 'commander'); if (t > p.tier) this.say('streak', p.x, p.z, { i: p.id, tier: t }); p.tier = t; }
      cool(p) { if (p.streak > 9 || p.tier) this.tell(p, { t: 'streak', lost: p.streak }); p.streak = p.tier = 0; }
      drop(p, x, z, coins, rank) { const m = this.paying; if (m) coins = Math.round(coins * STREAK[p.tier || 0].mult * (m.loot || 1) * (p.hero.pet === 'piggy' ? 1.15 : 1)); super.drop(p, x, z, coins, rank); }
      strike(p, m, power, o = {}) {
        if (m.rank === 'boss' && m.hp > 0 && (m.hp >= m.maxHp || !m.fightAt)) m.fightAt = this.time || .001;
        const n = super.strike(p, m, power, o); if (!n) return n;
        if (!o.pal && this.time - p.streakHit > .1) { p.streak++; p.streakHit = this.time; this.warm(p); } p.streakAt = this.time; return n;
      }
      wound(p, amount, from, o) {
        if (p.hero?.pet === 'pebble' && this.alive(p) && !this.safe(p) && p.inv <= 0 && p.petAt <= this.time) { p.petAt = this.time + pets.pebble.every; p.inv = .25; this.say('block', p.x, p.z, { i: p.id }); this.say('pet', p.x, p.z, { i: p.id }); return false; }
        const hp = p.hp, hit = super.wound(p, amount, from, o); if (!hit || p.hp >= hp && !p.respawnAt) return hit; this.cool(p);
        if (from?.affix === 'vampiric' && from.hp > 0) { from.hp = Math.min(from.maxHp, from.hp + from.maxHp * .08); this.say('leech', from.x, from.z, { m: from.id }); } if (!this.alive(p)) return hit;
        if (this.mut(p, 'second') && p.hp < p.maxHp * .3 && p.skinAt <= this.time) { p.skinAt = this.time + 40; p.ward = p.maxHp * .3; p.wardUntil = this.time + 6; p.wardL = { power: 30, r: 4 }; this.say('skin', p.x, p.z, { i: p.id }); }
        if (p.hero.soul === 'warlord' && p.ironAt <= this.time) { p.ironAt = this.time + 4; this.say('quake', p.x, p.z, { r: 4, ally: 1 }); this.blast(p, p.x, p.z, 4, 24, { push: 9, stun: .3, el: 'Fire' }); } return hit;
      }
      // ---- moves
      startMove(p, name) {
        const x = p.x, z = p.z, air = p.airMove, ok = super.startMove(p, name); if (!ok) return ok; const out = !W.inTown(p.x, p.z), L = STREAK[p.tier || 0];
        if (out && name !== 'jump' && name !== 'dash' && !p.airMove && p.attack && L.haste < 1) { p.attackTime *= L.haste; p.duration *= L.haste; p.contactTime *= L.haste; }
        if (!out) return ok;
        if (name === 'dash') { p.dashSeen = new Set(); if (this.mut(p, 'spring')) p.dash *= .66; if (this.mut(p, 'ghost')) { this.say('ghost', x, z, { i: p.id, t: .7 }); this.after(.7, () => { if (this.alive(p)) { this.say('puff', x, z, { i: p.id, r: 3.2 }); this.blast(p, x, z, 3.2, 26, { push: 8, stun: .25, el: 'Void' }); } }); } }
        if (name === 'nova' && this.mut(p, 'pull')) { this.say('gulp', p.x, p.z, { i: p.id, r: 12 }); for (const m of this.near(p.x, p.z, 12)) { const d = far(m, p); if (d > 2.4 && m.rank !== 'boss') { m.kx += (p.x - m.x) / d * d * 2.9; m.kz += (p.z - m.z) / d * d * 2.9; m.stun = Math.max(m.stun, .4); } } } return ok;
      }
      emit(type, x, z, data = {}) {
        super.emit(type, x, z, data);
        if (type === 'ko' && data.j > 0 && data.j !== data.i) { const a = this.players.get(data.j), b = this.players.get(data.i); if (a) a.duel = (a.duel || 0) + 1; if (b) b.duel = 0; this.rosterDirty = true; }
        const p = this.players.get(data.i); if (!p?.hero || W.inTown(x, z)) return;
        if (type === 'perfect') { if (this.mut(p, 'volt')) { p.trailUntil = this.time + .9; p.trailAt = 0; } }
        if (type === 'airSlam' && !this.quiet) { if (this.mut(p, 'belly')) this.fields.push({ id: ++this.uid, owner: p.id, kind: 'fire', x, z, r: 3.2, time: 5, age: 0, beat: .3, every: .5, power: 9, el: 'Fire' }); if (this.mut(p, 'rebound')) { p.dash = 0; p.counterUntil = this.time + 2; } if (this.mut(p, 'crater')) for (const m of this.near(x, z, 5)) this.strike(p, m, 6, { stun: 1.4, push: 2, heavy: true }); }
      }
      resolve(p) {
        const type = p.attack, due = type && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime, combo = p.combo; super.resolve(p); if (!due || W.inTown(p.x, p.z)) return; const s = Math.sin(p.attackAim), c = Math.cos(p.attackAim);
        if (type === 'spit' && this.mut(p, 'scatter')) for (const a of [-.2, .2]) this.spawnBullet(p, p.attackAim + a, 7, { charged: false });
        if (type === 'nova') { if (this.mut(p, 'cold')) for (const m of this.near(p.x, p.z, 7)) this.strike(p, m, 6, { freeze: 1.8, el: 'Ice' }); if (this.mut(p, 'warm')) for (const q of this.players.values()) if (this.alive(q) && far(q, p) < 9) { this.mend(q, .2); this.say('warm', q.x, q.z, { i: q.id }); } }
        if (type !== 'slap') return; p.slaps++;
        if (p.slaps % 4 === 0 && this.mut(p, 'split')) { const at = W.nearestWalkable(p.x - s * 1.6, p.z - c * 1.6, .5); this.clones.push({ id: ++this.uid, owner: p.id, i: 0, n: 1, x: at.x, z: at.z, r: p.r || 0, until: this.time + 4, next: this.time + .5, power: 8, decoy: true }); }
        if (combo === 2 && this.mut(p, 'echo')) for (const [i, d] of [4.6, 7.4, 10.2].entries()) this.after(.1 + i * .1, () => { if (!this.alive(p)) return; const x = p.x + s * d, z = p.z + c * d; this.say('quake', x, z, { r: 2, ally: 1 }); this.blast(p, x, z, 2.2, 15, { push: 5, lift: 4, stun: .25 }); });
        if (this.mut(p, 'grip')) for (const m of this.near(p.x, p.z, 7.5)) { const d = far(m, p); if (d > 3 && m.rank !== 'boss' && Math.abs(Math.atan2(Math.sin(Math.atan2(m.x - p.x, m.z - p.z) - p.attackAim), Math.cos(Math.atan2(m.x - p.x, m.z - p.z) - p.attackAim))) < 1.3) { m.kx -= (m.x - p.x) / d * 16; m.kz -= (m.z - p.z) / d * 16; } }
        if (p.hero.soul === 'brigand' && p.slaps % 5 === 0) for (let i = -2; i <= 2; i++) this.shot(p, p.attackAim + i * .2, 19, 12, { life: .8, look: 'brigand' });
        if (this.mut(p, 'storm') && p.tier >= 2) this.bolts(p, 2, 10);
      }
      bolts(p, n, power, at = p, skip) { const path = [[+at.x.toFixed(2), +at.z.toFixed(2)]]; for (const m of this.near(at.x, at.z, 7.5).filter(m => m !== skip).sort((a, b) => far(a, at) - far(b, at)).slice(0, n)) { path.push([+m.x.toFixed(2), +m.z.toFixed(2)]); this.strike(p, m, power, { stun: .15, el: 'Storm' }); } if (path.length > 1) this.say('bolt', at.x, at.z, { i: p.id, path }); }
      tickBullets(dt) {
        const mine = this.bullets.map(q => ({ q, seen: q.seen?.size || 0 })); super.tickBullets(dt);
        for (const { q, seen } of mine) { const p = this.players.get(q.owner); if (!p?.hero || !this.alive(p) || W.inTown(q.x, q.z)) continue; const hit = (q.seen?.size || 0) > seen, m = hit && this.monsters.find(m => m.id === [...q.seen].pop());
          if (q.charged && !q.puddle && (hit || q.life <= 0) && this.mut(p, 'gel')) { q.puddle = true; this.fields.push({ id: ++this.uid, owner: p.id, kind: 'fire', x: q.x, z: q.z, r: 2.6, time: 4, age: 0, beat: .2, every: .5, power: 8, el: 'Fire' }); }
          if (hit && !q.jumped && this.mut(p, 'rubber')) { q.jumped = true; this.bolts(p, 2, 8, { x: q.x, z: q.z }, m); } }
      }
      castSkill(p, key, to) {
        const r = super.castSkill(p, key, to); if (!r.ok) return r; if (W.inTown(p.x, p.z)) return r;
        if (p.hero.soul === 'mage') for (let i = 0; i < 6; i++) this.shot(p, p.aim + i / 6 * 6.283, 13, 11, { life: .9, look: 'mage' });
        if (this.mut(p, 'twin') && this.random() < .2) { p.cool[key] = this.time + .5; this.tell(p, { t: 'cool', key, wait: .5 }); this.say('twin', p.x, p.z, { i: p.id }); } return r;
      }
      tickHero(p, dt) {
        super.tickHero(p, dt); if (!this.alive(p)) { if (p.streak) this.cool(p); p.pace = 1; return; } const out = !W.inTown(p.x, p.z);
        if (p.streak && this.time - p.streakAt > STREAK_WAIT) this.cool(p); p.pace = out ? STREAK[p.tier].pace + (p.gear.pace || 0) + globalThis.SlimoBakery.taste(p.hero, 'pace') : 1;
        if (p.trailUntil > this.time && this.time >= p.trailAt) { p.trailAt = this.time + .08; this.fields.push({ id: ++this.uid, owner: p.id, kind: 'volt', x: p.x, z: p.z, r: 1.7, time: 2.6, age: 0, beat: .1, every: .45, power: 11, el: 'Storm' }); }
        if (p.dashTime > 0 && out && this.mut(p, 'spring')) for (const m of this.near(p.x, p.z, 2)) if (!p.dashSeen?.has(m.id)) { p.dashSeen?.add(m.id); this.strike(p, m, 14, { push: 11, lift: 4, stun: .35 }); } if (out) this.tickPet(p);
      }
      tickPet(p) {
        const id = p.hero.pet, pet = pets[id]; if (!pet?.every || id === 'pebble' || p.petAt > this.time) return; const prey = this.near(p.x, p.z, 10).sort((a, b) => far(a, p) - far(b, p))[0], done = () => { p.petAt = this.time + pet.every; this.say('pet', p.x, p.z, { i: p.id }); };
        if (id === 'puff') { if (p.hp < p.maxHp * .95) { this.mend(p, .06); done(); } } else if (id === 'star') { let any = false; for (const k of Object.keys(p.cool)) if (p.cool[k] > this.time) { any = true; p.cool[k] -= 1; this.tell(p, { t: 'cool', key: k, wait: Math.max(0, +(p.cool[k] - this.time).toFixed(2)) }); } if (any) done(); }
        else if (prey && prey.state !== 'idle') { if (id === 'spark') { this.say('sky', prey.x, prey.z, { i: p.id }); this.strike(p, prey, 16, { el: 'Storm', pal: true, stun: .2 }); } if (id === 'ember') this.shot(p, Math.atan2(prey.x - p.x, prey.z - p.z), 17, 20, { life: .9, look: 'ball', pal: true, push: 5 }); if (id === 'owl') for (const m of this.near(p.x, p.z, 6)) this.strike(p, m, 3, { slow: 2.5, el: 'Ice', pal: true }); if (id === 'boo') this.strike(p, prey, 5, { stun: 1.6, el: 'Void', pal: true }); done(); }
      }
      // ---- helpers that stay behind
      tickClones(dt) { const ends = this.clones.filter(c => c.decoy && c.until <= this.time + dt * .5); super.tickClones(dt); for (const c of ends) { const p = this.players.get(c.owner); c.until = 0; if (this.alive(p) && !W.inTown(c.x, c.z)) { this.say('puff', c.x, c.z, { i: p.id, r: 3 }); this.blast(p, c.x, c.z, 3, 24, { push: 8, stun: .2, el: 'Buddy' }); } } }
      slay(m, by) {
        const won = m.rank === 'boss' && m.fightAt ? +(this.time - m.fightAt).toFixed(1) : 0; if (won && !m.raid && !m.summoned) { const who = [...m.hitBy].filter(([id, n]) => n >= m.maxHp * .04 && this.players.get(id)?.joined).map(([id]) => id); for (const id of who) this.tell(this.players.get(id), { t: 'bosstime', kind: m.kind, time: won, n: who.length }); this.records.push({ ids: who, kind: m.kind, time: won }); if (this.records.length > 40) this.records.shift(); }
        if (m.raid) this.raidDone(m); this.paying = m; super.slay(m, by); this.paying = null; if (m.rank === 'boss' && !m.raid) m.fightAt = 0;
        if (m.affix === 'explosive') this.boom(m); if (m.totem) this.totemLeft(m, by); if (!by.hero || m.raid) return;
        if (by.hero.soul === 'abomination' && this.bursting < 2) { this.bursting++; this.say('puff', m.x, m.z, { i: by.id, r: 3, el: 'Toxic' }); this.blast(by, m.x, m.z, 3.2, 15, { push: 3, el: 'Toxic' }); this.bursting--; }
        if (by.hero.soul === 'necromancer' && ++by.bones % 6 === 0) { const at = W.nearestWalkable(m.x, m.z, .5), n = this.clones.filter(c => c.owner === by.id).length; if (n < 6) this.clones.push({ id: ++this.uid, owner: by.id, i: n, n: n + 1, x: at.x, z: at.z, r: 0, until: this.time + 15, next: this.time + .6, power: 13, bone: true }); }
      }
      boom(m) { const x = m.x, z = m.z, atk = m.atk; this.say('warn', x, z, { r: 3.6, t: 1 }); this.after(1, () => { this.say('quake', x, z, { r: 3.6 }); for (const p of this.players.values()) if (this.alive(p) && p.air < 1 && Math.hypot(p.x - x, p.z - z) < 4) this.wound(p, atk * 1.1, { x, z }, { push: 9, launch: 4 }); }); }
      dropGear(p, m) { if (m.loot) { this.giveGear(p, m, m.tier, 'elite', 1); return; } super.dropGear(p, m); }
      attack(m, t) { super.attack(m, t); if (m.affix === 'swift') m.cool *= .6; }
      act(m, dt, people) {
        if (m.kind === 'golden') { if (this.time >= (m.coinAt || 0) && m.state === 'chase' && people.some(p => this.alive(p) && far(p, m) < 16)) { m.coinAt = this.time + .55; for (const p of people) if (this.alive(p) && far(p, m) < 45) this.drops.push({ id: ++this.uid, to: p.id, x: m.x, z: m.z, coins: Math.max(1, Math.round(tiers[m.tier].coins[1] * .5)) * (globalThis.SlimoPace?.coins || 1), until: this.time + 18, born: this.time }); if (this.drops.length > 200) this.drops.splice(0, this.drops.length - 200); } }
        if (m.raid && this.time > m.gone) { this.say('news', m.x, m.z, { text: 'It got away', sub: 'The Colossal Slime wandered off', all: 1 }); this.monsters = this.monsters.filter(o => o !== m && o.summoned !== m.id); return; } super.act(m, dt, people);
      }
      // ---- cursed totems
      touch(p, id) {
        const t = this.totems.find(t => t.id === id); if (!t || !this.alive(p) || far(p, t) > 5) return; if (t.fight) return; if (t.back > this.time) return this.tell(p, { t: 'nope', why: 'The totem is asleep. Come back later.' });
        const team = [...this.players.values()].filter(q => this.alive(q) && far(q, t) < TOTEM.r - 1), n = Math.min(6, 2 + team.length), turn = this.random() * 6.28; t.fight = { until: this.time + TOTEM.time, team: new Set(team.map(q => q.id)), left: n, total: n }; this.say('curse', t.x, t.z, { i: p.id, r: TOTEM.r });
        for (let i = 0; i < n; i++) this.after(.8 + i * .35, () => {
          if (!t.fight) return; const a = turn + i / n * 6.28, at = W.nearestWalkable(t.x + Math.sin(a) * 9, t.z + Math.cos(a) * 9, 1.2), affix = affixIds[(i + t.id + Math.floor(turn * 10)) % 3], list = roster[t.zone], near = affix === 'vampiric' ? list.slice(0, KINDS).filter(k => ['bite', 'slam', 'charge', 'leap'].includes(kinds[k].move)) : list.slice(0, KINDS);
          const m = { id: ++this.uid, summoned: -4, totem: t.id, kind: near[Math.floor(this.random() * near.length)], node: { zone: t.zone, tier: t.tier, rank: 'elite', x: at.x, z: at.z } }; this.born(m); Object.assign(m, { affix, loot: TOTEM.loot, state: 'chase', target: p.id }); m.maxHp = m.hp = Math.round(m.hp * .75); if (affix === 'swift') m.speed *= 1.45; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); });
      }
      totemLeft(m, by) { const t = this.totems.find(t => t.id === m.totem); if (!t?.fight) return; if (--t.fight.left > 0) return; const team = t.fight.team; t.fight = null; t.back = this.time + TOTEM.back; this.say('cursed', t.x, t.z, { won: 1, r: TOTEM.r }); for (const id of team) { const p = this.players.get(id); if (!this.alive(p)) continue; this.drop(p, t.x, t.z, tiers[t.tier].coins[1] * 14, 'boss'); this.giveGear(p, t, t.tier, 'boss', 2); this.tell(p, { t: 'totem', won: 1 }); } }
      tickTotems() {
        for (const t of this.totems) { const f = t.fight; if (!f) continue; let here = 0;
          for (const id of f.team) { const p = this.players.get(id); if (!this.alive(p)) continue; here++; const d = far(p, t), edge = TOTEM.r - .9; if (d > edge) { p.x = t.x + (p.x - t.x) / d * edge; p.z = t.z + (p.z - t.z) / d * edge; p.kx *= .3; p.kz *= .3; } }
          for (const m of this.monsters) if (m.totem === t.id && m.hp > 0) { const d = far(m, t), edge = TOTEM.r - 1.5; if (d > edge) { m.x = t.x + (m.x - t.x) / d * edge; m.z = t.z + (m.z - t.z) / d * edge; } if (m.state === 'return') m.state = 'idle'; }
          if (here && this.time < f.until) continue; t.fight = null; t.back = this.time + 45; this.monsters = this.monsters.filter(m => m.totem !== t.id); this.say('cursed', t.x, t.z, { won: 0, r: TOTEM.r }); for (const id of f.team) { const p = this.players.get(id); if (p) this.tell(p, { t: 'totem', lost: 1 }); } }
      }
      travel(p, to) { if (this.totems.some(t => t.fight?.team.has(p.id))) return this.tell(p, { t: 'nope', why: 'The curse holds you here.' }); super.travel(p, to); }
      // ---- the raid: every 20 minutes by the clock
      tickRaid() {
        if (!this.raids) return; const slot = Math.floor(this.now / (RAID.every * 1000)), was = this.raidSlot; this.raidSlot = slot; if (was === undefined || slot === was || this.monsters.some(m => m.raid)) return; this.raid(slot);
      }
      raid(slot = 0) {
        const people = [...this.players.values()].filter(p => p.joined); if (!people.length) return null; const gate = W.gates[slot % W.gates.length], k = (Math.hypot(gate.x, gate.z) + 26) / Math.hypot(gate.x, gate.z), at = W.nearestWalkable(gate.x * k, gate.z * k, 2.5), zone = W.landAt(at.x, at.z), mean = people.reduce((n, p) => n + p.hero.level, 0) / people.length, tier = W.zones.filter(z => z.level <= mean).reduce((n, z) => Math.max(n, z.tier), 1);
        const m = { id: ++this.uid, summoned: -3, kind: 'raid', raid: true, node: { zone: zone.id, tier, rank: 'boss', x: at.x, z: at.z } }; this.born(m); m.maxHp = m.hp = Math.round(tiers[tier].hp * 15 * (3 + 2.5 * people.length)); m.gone = this.time + RAID.stay; this.monsters.push(m); this.say('news', m.x, m.z, { text: 'Raid boss!', sub: 'A Colossal Slime is at the ' + gate.name + '. Look for the beam of light', all: 1, gold: 1 }); return m;
      }
      raidDone(m) {
        const all = [...m.hitBy].filter(([id]) => this.players.get(id)?.joined), sum = all.reduce((n, [, d]) => n + d, 0) || 1; m.hitBy.clear();
        for (const [id, d] of all) { const p = this.players.get(id), share = d / sum; if (share < .01) continue; const good = Math.min(1, share * all.length); this.tell(p, { t: 'raid', share: Math.round(share * 100) }); this.tell(p, { t: 'gain', xp: Math.round(tiers[m.tier].xp * (30 + 40 * good)), kind: 'raid', rank: 'boss', zone: m.node.zone }); this.drop(p, m.x, m.z, Math.round(tiers[m.tier].coins[1] * (30 + 50 * good)), 'boss'); this.giveGear(p, m, m.tier, 'boss', 2); if (good > .3) this.dropSpecial(p, m); if (good > .6) this.giveGear(p, m, m.tier, 'boss', 3); }
        this.say('news', m.x, m.z, { text: 'Raid won!', sub: 'The Colossal Slime is beaten', all: 1, gold: 1 });
      }
      tick(dt, now) { super.tick(dt, now); if (!(dt > 0)) return; this.tickTotems(); this.tickRaid(); }
      receive(p, m) { if (m.t === 'totem') { this.touch(p, Number(m.id)); return true; } return super.receive(p, m); }
      view(p) {
        const v = super.view(p), f = n => Math.round(n * 100) / 100, near = o => Math.abs(o.x - p.x) < 64 && Math.abs(o.z - p.z) < 64; v.k = [p.streak, p.tier, +p.pace.toFixed(2)];
        v.o = this.totems.filter(near).map(t => [t.id, t.fight ? 1 : t.back > this.time ? 2 : 0, t.fight ? Math.ceil(t.fight.until - this.time) : 0, t.fight?.left || 0, t.fight?.team.has(p.id) ? 1 : 0]); v.x = this.monsters.filter(m => m.affix && m.hp > 0 && near(m)).map(m => [m.id, affixIds.indexOf(m.affix)]);
        v.g = this.monsters.filter(m => m.hp > 0 && (m.kind === 'golden' || m.raid)).map(m => [f(m.x), f(m.z), m.raid ? 1 : 0, m.raid ? Math.round(m.hp / m.maxHp * 1000) : 0]); return v;
      }
    };
  }
  return Object.freeze({ STREAK, STREAK_WAIT, streakTier, mutations, mutIds, MUT_LEVELS, choices, owed, cleanMuts, swapCost, souls, pets, petIds, hasPet, TOTEM, affixes, affixIds, RAID, BOUNTY_TIME, contracts, errands, errandPay, boards, cleanScore, better, cleanWorld, progress, extend });
})();
