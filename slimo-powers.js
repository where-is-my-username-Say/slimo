'use strict';
// The solo roguelike: what every power does, how powers fuse, which enemies
// show up and how they grow. Pure data and rules, no drawing. Online fights
// use the older skill list in slimo-game.js and never read this file.
globalThis.SlimoPowers = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const P = (name, group, tag, color, icon, levels) => ({ name, group, tag, color, icon, levels, solo: true, animations: ['', '', ''] });
  const groups = ['Spit', 'Slap', 'Dodge', 'Nova', 'Swarm', 'Body'];

  // tag is the element or theme used for matching, fusing and the card colour chip.
  const powers = {
    // ---------------------------------------------------------------- spit
    molten: P('Molten Split', 'Spit', 'Fire', 0xff7a3c, 'fork', [
      { shards: 5, damage: 6, blast: 12, text: 'Spit bursts into 5 homing magma shards. Enemies that die burning explode.' },
      { shards: 7, damage: 8, blast: 18, text: '7 homing shards and bigger death explosions.' },
      { shards: 9, damage: 10, blast: 26, text: '9 homing shards. One death can set off the whole crowd.' }]),
    gatling: P('Goo Gatling', 'Spit', 'Spit', 0x95f7c5, 'burst', [
      { extra: 2, damage: 10, text: 'Every spit fires 3 globs, and every glob hits.' },
      { extra: 4, damage: 11, text: 'Every spit fires 5 globs.' },
      { extra: 6, damage: 12, text: 'Every spit fires 7 globs.' }]),
    pinball: P('Pinball Wizard', 'Spit', 'Spit', 0xe5b0ff, 'ricochet', [
      { bounces: 3, gain: .25, text: 'Globs bounce off walls and enemies 3 times, +25% damage per bounce.' },
      { bounces: 5, gain: .3, text: '5 bounces, +30% damage per bounce.' },
      { bounces: 8, gain: .35, text: '8 bounces, +35% damage per bounce.' }]),
    hole: P('Black Hole Spit', 'Spit', 'Void', 0xb58cff, 'echo', [
      { every: 3, radius: 4.6, damage: 30, text: 'Every 3rd spit opens a black hole that drags enemies in, then bursts.' },
      { every: 2, radius: 5.4, damage: 46, text: 'Every 2nd spit. Wider pull, bigger burst.' },
      { every: 1, radius: 6.2, damage: 66, text: 'Every single spit. Nothing gets away.' }]),
    moons: P('Moon Globs', 'Spit', 'Orbit', 0xa8deff, 'bubble', [
      { max: 3, damage: 10, text: 'Moons circle you and cut enemies. Your 3rd slap throws them, and each spit adds one back.' },
      { max: 5, damage: 12, text: 'Up to 5 moons.' },
      { max: 8, damage: 15, text: 'Up to 8 moons. You are the weapon.' }]),
    // ---------------------------------------------------------------- slap
    thunder: P('Thunder Palm', 'Slap', 'Storm', 0x8fd8ff, 'bolt', [
      { jumps: 3, damage: 10, text: 'Slaps fire chain lightning that jumps to 3 more enemies.' },
      { jumps: 5, damage: 13, text: 'Lightning jumps 5 times and hits harder.' },
      { jumps: 8, damage: 17, text: 'Lightning jumps 8 times. It can come back to the same target.' }]),
    quake: P('Quake Fist', 'Slap', 'Force', 0xe7a783, 'anchor', [
      { spikes: 5, damage: 18, text: 'Your 3rd slap rips a line of rock spikes across the arena.' },
      { spikes: 7, damage: 25, text: 'A longer, stronger line of spikes.' },
      { spikes: 8, damage: 32, rows: 3, text: 'Three lines of spikes at once.' }]),
    cyclone: P('Cyclone Arms', 'Slap', 'Force', 0x91f6df, 'stretch', [
      { blades: 2, damage: 9, text: 'Slaps spin all the way round you and throw 2 wind blades.' },
      { blades: 4, damage: 11, text: 'Each spin throws 4 blades that cut through everyone.' },
      { blades: 6, damage: 14, text: 'Each spin throws 6 blades.' }]),
    glacier: P('Glacier Palm', 'Slap', 'Ice', 0x87eaff, 'ice', [
      { need: 3, time: 1.1, shatter: 30, text: 'Slaps chill. 3 chills freeze solid, and hitting a frozen enemy shatters it.' },
      { need: 2, time: 1.3, shatter: 45, text: 'Freezes after 2 chills. Bigger shatter.' },
      { need: 2, time: 1.6, shatter: 65, text: 'Longer freeze. Shatters throw ice at everyone near.' }]),
    phantom: P('Phantom Hands', 'Slap', 'Orbit', 0xdfacff, 'hand', [
      { hands: 2, damage: 8, text: '2 ghost fists copy every slap on the nearest enemies, from any distance.' },
      { hands: 3, damage: 10, text: '3 ghost fists.' },
      { hands: 5, damage: 12, text: '5 ghost fists.' }]),
    overdrive: P('Overdrive', 'Slap', 'Speed', 0xf5adcb, 'beat', [
      { step: .05, cap: .5, text: 'Every hit makes you attack 5% faster, up to +50%. Stop hitting and it fades.' },
      { step: .07, cap: .9, text: '+7% per hit, up to +90%.' },
      { step: .1, cap: 1.5, text: '+10% per hit, up to +150%.' }]),
    // ---------------------------------------------------------------- dodge
    comet: P('Comet Dash', 'Dodge', 'Fire', 0xffae5c, 'dash', [
      { radius: 3, damage: 20, text: 'Every dodge ends in an explosion.' },
      { radius: 3.6, damage: 32, text: 'A wider, stronger explosion that sets enemies on fire.' },
      { radius: 4.2, damage: 46, text: 'You explode when you leave and when you land.' }]),
    lava: P('Lava Wake', 'Dodge', 'Fire', 0xff5a2e, 'flame', [
      { life: 4, dps: 12, text: 'Dodging leaves a wall of lava that burns 12 a second for 4 s.' },
      { life: 5, dps: 18, text: 'Lasts 5 s and burns 18 a second.' },
      { life: 6, dps: 26, text: 'Lasts 6 s and burns 26 a second.' }]),
    slice: P('Phantom Slice', 'Dodge', 'Speed', 0xc9c6ff, 'ghost', [
      { damage: 22, text: 'Dodge straight through enemies to cut them. Each cut gives the dodge back.' },
      { damage: 34, text: 'Deeper cuts.' },
      { damage: 50, text: 'Deeper cuts that also strike once more after you pass.' }]),
    bullet: P('Bullet Time', 'Dodge', 'Speed', 0xff9cbc, 'counter', [
      { time: 2, rate: .35, text: 'A perfect dodge slows every enemy to a crawl for 2 s.' },
      { time: 3, rate: .28, text: 'Slows them for 3 s.' },
      { time: 4, rate: .2, text: 'Slows them for 4 s, almost to a stop.' }]),
    decoy: P('Goo Double', 'Dodge', 'Swarm', 0x8bf4be, 'mirror', [
      { fuse: 1.6, damage: 30, text: 'Dodging leaves a copy of you. Enemies chase it until it blows up.' },
      { fuse: 1.6, damage: 48, text: 'A much bigger bang.' },
      { fuse: 1.5, damage: 70, text: 'The bang also throws out 3 exploding slimelings.' }]),
    // ---------------------------------------------------------------- nova
    meteors: P('Meteor Shower', 'Nova', 'Fire', 0xffca67, 'star', [
      { count: 7, damage: 22, text: 'Nova calls down 7 meteors that hunt enemies.' },
      { count: 12, damage: 26, text: '12 meteors.' },
      { count: 18, damage: 30, text: '18 meteors. Bring an umbrella.' }]),
    reactor: P('Nova Reactor', 'Nova', 'Force', 0xffd383, 'sun', [
      { charge: 7, pulses: 1, text: 'Nova charges itself and fires a second wave.' },
      { charge: 11, pulses: 2, text: 'Charges faster and fires 3 waves.' },
      { charge: 16, pulses: 3, text: 'Charges very fast and fires 4 waves.' }]),
    storm: P('Storm Cloud', 'Nova', 'Storm', 0x9fb8ff, 'spark', [
      { every: 1.9, damage: 16, text: 'A storm cloud follows you and zaps the nearest enemy every 1.9 s.' },
      { every: 1.3, damage: 19, text: 'Zaps every 1.3 s.' },
      { every: .8, damage: 22, text: 'Zaps every 0.8 s.' }]),
    // ---------------------------------------------------------------- swarm
    brood: P('Slime Family', 'Swarm', 'Swarm', 0xb4f06a, 'snack', [
      { count: 2, hp: 30, damage: 6, text: '2 little slimes fight for you and come back when beaten.' },
      { count: 3, hp: 45, damage: 8, text: '3 little slimes, tougher and stronger.' },
      { count: 5, hp: 60, damage: 10, text: '5 little slimes. They spread your fire, ice, storm and toxic.' }]),
    hive: P('Pop Hive', 'Swarm', 'Swarm', 0xd9f25c, 'burst', [
      { per: 36, damage: 20, text: 'Every 36 damage you deal hatches a slimeling that runs at enemies and explodes.' },
      { per: 26, damage: 26, text: 'Hatches every 26 damage.' },
      { per: 18, damage: 34, text: 'Hatches every 18 damage.' }]),
    turret: P('Goo Turret', 'Swarm', 'Swarm', 0x7fe0c0, 'target', [
      { max: 1, life: 8, damage: 9, text: 'Jumping plants a turret that shoots at enemies for 8 s.' },
      { max: 2, life: 9, damage: 12, text: '2 turrets. Their shots trigger your spit powers.' },
      { max: 3, life: 11, damage: 15, text: '3 turrets, faster and for longer.' }]),
    // ---------------------------------------------------------------- body
    vampire: P('Blood Slime', 'Body', 'Blood', 0xff5b78, 'cross', [
      { steal: .12, shield: 25, text: 'Heal 12% of all damage you deal. Extra healing becomes a shield, up to 25.' },
      { steal: .2, shield: 45, text: 'Heal 20%. Shield up to 45.' },
      { steal: .3, shield: 70, text: 'Heal 30%. Shield up to 70.' }]),
    plague: P('Plague Goo', 'Body', 'Toxic', 0xa8e03c, 'bubble', [
      { stacks: 1, tick: 1.1, text: 'Every hit poisons, and poison stacks without limit. It spreads when an enemy dies.' },
      { stacks: 2, tick: 1.2, text: 'Every hit adds 2 stacks.' },
      { stacks: 3, tick: 1.4, text: 'Every hit adds 3 stacks.' }]),
    kaiju: P('Kaiju', 'Body', 'Force', 0xffb96b, 'crown', [
      { size: .3, hp: 50, damage: 22, text: 'Grow huge with +50 health. Every landing is an earthquake. You cannot be knocked around.' },
      { size: .5, hp: 100, damage: 34, text: 'Bigger still, +100 health, stronger quakes.' },
      { size: .75, hp: 160, damage: 48, text: 'Monster size, +160 health, and your slaps reach much farther.' }]),
    glass: P('Glass Cannon', 'Body', 'Blood', 0xffe0f0, 'shield', [
      { damage: .6, hp: -.25, text: '+60% damage from everything. 25% less health.' },
      { damage: 1.1, hp: -.35, text: '+110% damage. 35% less health.' },
      { damage: 1.8, hp: -.45, text: '+180% damage. 45% less health.' }]),
    urchin: P('Urchin', 'Body', 'Force', 0xffd697, 'spark', [
      { spikes: 10, damage: 6, text: 'Getting hit fires 10 spikes in every direction.' },
      { spikes: 14, damage: 8, text: '14 spikes, and perfect dodges fire them too.' },
      { spikes: 20, damage: 10, text: '20 spikes that home in.' }]),
    phoenix: P('Phoenix Goo', 'Body', 'Fire', 0xffb03c, 'flame', [
      { hp: .35, damage: 30, text: 'Once per fight, rise from defeat with 35% health in a ring of fire.' },
      { hp: .6, damage: 45, text: 'Rise with 60% health.' },
      { hp: 1, damage: 70, text: 'Rise with full health.' }]),
    twice: P('Double Trouble', 'Body', 'Luck', 0xf9a9e9, 'star', [
      { chance: .25, text: 'Every power has a 25% chance to go off twice.' },
      { chance: .42, text: '42% chance to go off twice.' },
      { chance: .65, text: '65% chance to go off twice.' }])
  };

  // Own both halves and the fusion can appear as a gold card. One rank each.
  const F = (name, needs, color, icon, text) => ({ name, group: 'Fusion', tag: 'Fusion', needs, color, icon, solo: true, fusion: true, animations: ['', '', ''], levels: [0, 1, 2].map(() => ({ text })) });
  const fusions = {
    volcano: F('Volcano Season', ['molten', 'gatling'], 0xffb13c, 'sun', 'Magma shards split again when they hit. Then those split too.'),
    thousand: F('Thousand Volts', ['thunder', 'phantom'], 0xbfe6ff, 'bolt', 'Every ghost fist fires its own chain lightning.'),
    meteorbody: F('Meteor Body', ['comet', 'slice'], 0xffc861, 'dash', 'Every enemy you cut through explodes. Dodge has almost no cooldown.'),
    lord: F('Vampire Lord', ['vampire', 'glass'], 0xff6f92, 'crown', 'Your shield adds to your damage: up to double at full shield.'),
    endless: F('Endless Swarm', ['brood', 'hive'], 0xd6ff7a, 'burst', 'Slimelings that explode hatch another almost half the time. Your family doubles.'),
    zero: F('Absolute Zero', ['glacier', 'storm'], 0xc4f7ff, 'ice', 'Lightning freezes, and shattering one enemy freezes everyone near it.'),
    bonfire: F('Toxic Bonfire', ['plague', 'molten'], 0xd3f04a, 'flame', 'Fire sets poison off again and again without using it up.'),
    horizon: F('Event Horizon', ['hole', 'meteors'], 0xcaa6ff, 'echo', 'Every black hole pulls 4 meteors down on top of itself.'),
    tesla: F('Tesla Halo', ['moons', 'storm'], 0xa9d2ff, 'target', 'Your moons zap everything near them.'),
    timelord: F('Time Lord', ['bullet', 'overdrive'], 0xffb9d6, 'counter', 'While time is slowed you attack at full Overdrive and Nova fills itself.'),
    king: F('King Slime', ['kaiju', 'quake'], 0xffd45c, 'crown', 'Landings and slams throw rock spikes out in every direction.'),
    hydra: F('Hydra Spit', ['pinball', 'gatling'], 0xc9ffb0, 'fork', 'Every bounce splits the glob in two.')
  };
  const all = { ...powers, ...fusions };
  const ids = Object.keys(powers), fusionIds = Object.keys(fusions);

  // ---------------------------------------------------------------- elements
  // Any two elements on one enemy react. Order does not matter.
  const reactions = {
    'Fire+Ice': { name: 'STEAM!', color: 0xffd9c9 }, 'Fire+Storm': { name: 'OVERLOAD!', color: 0xffb3e6 },
    'Ice+Storm': { name: 'DEEP FREEZE!', color: 0xb9f3ff }, 'Fire+Toxic': { name: 'COMBUST!', color: 0xe7ff5c }, 'Storm+Toxic': { name: 'OUTBREAK!', color: 0xc8ff7a }
  };
  const elements = { Fire: 0xff7a3c, Ice: 0x87eaff, Storm: 0x8fd8ff, Toxic: 0xa8e03c };
  const reactionFor = (a, b) => reactions[[a, b].sort().join('+')] || null;

  // ---------------------------------------------------------------- drafting
  function seeded(seed) { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; }
  const rank = (ranks, id) => ranks?.[id] || 0;
  const readyFusions = ranks => fusionIds.filter(id => !rank(ranks, id) && fusions[id].needs.every(n => rank(ranks, n)));
  // Which owned powers this one works with, best first.
  function links(id, ranks) {
    const it = all[id], found = [];
    if (it.fusion) return it.needs;
    for (const f of fusionIds) { const n = fusions[f].needs; if (n.includes(id)) { const other = n.find(x => x !== id); if (rank(ranks, other)) found.push(other); } }
    for (const own of ids) if (own !== id && rank(ranks, own) && !found.includes(own) && elements[it.tag] && elements[all[own].tag] && reactionFor(it.tag, all[own].tag)) found.push(own);
    return found;
  }
  // What the card promises: a fusion, a reaction, or nothing.
  function hint(id, ranks) {
    const it = all[id];
    if (it.fusion) return 'Fusion of ' + it.needs.map(n => all[n].name).join(' and ');
    for (const f of fusionIds) { const n = fusions[f].needs; if (n.includes(id) && !rank(ranks, f)) { const other = n.find(x => x !== id); if (rank(ranks, other)) return rank(ranks, id) ? 'Fusion ready: ' + fusions[f].name : 'With ' + all[other].name + ': unlocks ' + fusions[f].name; } }
    const pal = links(id, ranks).find(n => elements[all[n].tag]);
    if (pal && elements[it.tag]) return 'Reacts with ' + all[pal].name;
    return '';
  }
  // Three cards: a fusion when one is ready, something that fits the build, and something new.
  function offer(ranks, seed, count = 3) {
    const rng = seeded(seed), shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const open = shuffle(ids.filter(id => rank(ranks, id) < 3)), cards = [], add = id => { if (id && cards.length < count && !cards.includes(id)) cards.push(id); };
    add(shuffle(readyFusions(ranks))[0]);
    const owned = open.filter(id => rank(ranks, id)), fresh = open.filter(id => !rank(ranks, id));
    const fits = fresh.filter(id => links(id, ranks).length);
    if (fits.length && rng() < .8) add(fits[0]);
    if (owned.length) add(owned[0]);
    for (const id of [...fresh, ...owned]) { if (cards.length >= count) break; if (!cards.some(c => all[c].group === all[id].group)) add(id); }
    for (const id of open) add(id);
    return cards;
  }
  function clean(raw, limit, extra = []) {
    const out = {}; let left = limit;
    for (const id of [...extra, ...ids, ...fusionIds]) { const r = Number.isInteger(raw?.[id]) ? clamp(raw[id], 0, Math.min(3, left)) : 0; if (r) { out[id] = all[id]?.fusion ? 1 : r; left -= out[id]; } }
    return out;
  }
  const kits = {
    volcano: { name: 'Volcano', ranks: { molten: 3, gatling: 2, comet: 2, volcano: 1 } }, thunder: { name: 'Thunder god', ranks: { thunder: 3, phantom: 3, storm: 2, thousand: 1 } },
    swarm: { name: 'Swarm', ranks: { brood: 3, hive: 3, plague: 2, endless: 1 } }, vampire: { name: 'Vampire', ranks: { vampire: 3, glass: 2, cyclone: 2, lord: 1 } },
    titan: { name: 'King Kaiju', ranks: { kaiju: 3, quake: 3, urchin: 2, king: 1 } }
  };

  // ---------------------------------------------------------------- enemies
  const mobs = {
    gob: { name: 'Gob', hp: 15, size: .5, speed: 4.5, damage: 5, range: 1.5, every: 1.7, color: 3 },
    spitter: { name: 'Spitter', hp: 13, size: .48, speed: 3.4, damage: 5, range: 8, every: 2.9, color: 5 },
    bomber: { name: 'Bomber', hp: 11, size: .52, speed: 5.5, damage: 11, range: 1.7, every: 9, color: 8 },
    brute: { name: 'Brute', hp: 52, size: .86, speed: 2.7, damage: 12, range: 2.3, every: 3.2, color: 9 },
    healer: { name: 'Nurse', hp: 20, size: .5, speed: 3.6, damage: 0, range: 5, every: 1, color: 4 }
  };
  const elites = {
    armored: { name: 'Armored', text: 'Break its shell first', color: 0xffe0ba }, volatile: { name: 'Volatile', text: 'Drops bombs', color: 0xff7a3c },
    frenzied: { name: 'Frenzied', text: 'Moves and hits faster', color: 0xff5b78 }, vampiric: { name: 'Vampiric', text: 'Heals when it hits you', color: 0xd0405c },
    splitting: { name: 'Splitting', text: 'Breaks into small slimes', color: 0xb4f06a }, stormy: { name: 'Stormy', text: 'Calls lightning on you', color: 0x8fd8ff },
    magnetic: { name: 'Magnetic', text: 'Drags you in', color: 0xb58cff }, toxic: { name: 'Toxic', text: 'Leaves poison behind', color: 0xa8e03c }
  };
  const eliteIds = Object.keys(elites);
  // Modifiers a Gauntlet rival carries: one from wave 3, two from 8, three from 13, four from 20.
  function elitesFor(wave, seed) {
    const n = wave < 3 ? 0 : wave < 8 ? 1 : wave < 13 ? 2 : wave < 20 ? 3 : 4, rng = seeded((seed ^ Math.imul(wave, 7919)) >>> 0), pool = [...eliteIds];
    return Array.from({ length: n }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  // Who fights beside the rival: how many at the start, how many at once, and how fast more arrive.
  function squad(wave, boss = false) {
    const start = Math.min(9, Math.floor(1 + wave * .55)) - (boss ? 1 : 0), cap = Math.min(14, 2 + Math.floor(wave * .75));
    return { start: Math.max(wave < 2 ? 1 : 0, start), cap, every: Math.max(2.2, 8.5 - wave * .38), batch: 1 + Math.floor(wave / 6), hp: 1.17 ** (wave - 1), damage: (.3 + wave * .066) * 1.03 ** Math.max(0, wave - 10),
      kinds: ['gob', ...(wave >= 2 ? ['gob', 'spitter'] : []), ...(wave >= 4 ? ['bomber'] : []), ...(wave >= 6 ? ['brute'] : []), ...(wave >= 8 ? ['healer', 'bomber'] : []), ...(wave >= 12 ? ['brute', 'spitter'] : [])] };
  }
  // Champion Road: each rival brings friends and, later on, modifiers of their own.
  const roadElites = { skates: ['frenzied'], brrr: ['armored'], cinder: ['volatile'], boulder: ['armored'], smokey: ['splitting'], hex: ['stormy'], shade: ['vampiric', 'frenzied'], eclipse: ['magnetic', 'stormy'] };
  function roadSquad(index, boss) { const q = squad(1 + index * .85, boss); return index ? { ...q, start: Math.min(5, q.start), cap: Math.min(8, q.cap) } : { ...q, start: 0, cap: 0 }; }
  const roadHealth = (index, boss) => index ? boss ? 1.85 + index * .12 : 1.35 + index * .09 : 1; // Powers hit hard, so rivals last longer.
  return Object.freeze({ roadHealth, roadElites, roadSquad, powers, fusions, all, ids, fusionIds, groups, reactions, elements, reactionFor, readyFusions, links, hint, offer, clean, kits, mobs, elites, eliteIds, elitesFor, squad, seeded });
})();
