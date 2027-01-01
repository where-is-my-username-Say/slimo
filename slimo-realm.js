'use strict';
// The living world: monsters, skills, combos, loot and bosses on top of the player engine.
// Pure state and rules. It never touches the page or Three.js, so the same class runs in your browser when
// you host, in the Worker, and in the tests. Needs slimo-combat-core.js first.
globalThis.SlimoRealm = (() => {
  const GEAR = globalThis.SlimoGear, LEGEND = globalThis.SlimoLegend, SECRETS = globalThis.SlimoSecrets, BEASTS = globalThis.SlimoBeasts, PLAYS = globalThis.SlimoPlays, FIGHTS = globalThis.SlimoFights, STORY = globalThis.SlimoStory, SEAS = globalThis.SlimoSeas;
  const W = globalThis.SlimoWorld, { MeadowCombat, segmentCircle, BUFFER } = globalThis.SlimoCombatCore;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0)), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ------------------------------------------------------------ the skill tree: damage, health, magic and slime tricks, seven nodes each
  // Every point also gives a little damage or health for good, whatever you spend it on.
  const branches = {
    blade: { name: 'Blade', color: 0xff5a4a, might: .025, life: 0, each: '+2.5% damage', text: 'Hit harder.' }, heart: { name: 'Heart', color: 0x7be05a, might: 0, life: 12, each: '+12 health', text: 'Live longer.' },
    storm: { name: 'Storm', color: 0x6fb4ff, might: .015, life: 4, each: '+1.5% damage, +4 health', text: 'Call down the sky.' }, slime: { name: 'Slime', color: 0xffb03c, might: .01, life: 7, each: '+1% damage, +7 health', text: 'Goo tricks.' }, ...globalThis.SlimoAscend.branches, ...globalThis.SlimoFarhand?.branches
  };
  // Rows from the root up, and how many points the branch needs before each row opens.
  const AUTO = globalThis.SlimoAuto, ROW_NEEDS = [0, 1, 3, 6, 9], ASC = globalThis.SlimoAscend, FAR = globalThis.SlimoFarhand, MAX_RANK = ASC.RANKS;
  const node = (branch, row, col, after, name, icon, levels, extra = {}) => ({ branch, row, col, after, name, icon, levels, color: branches[branch].color, ...extra });
  const A = (branch, row, col, after, name, icon, cooldown, range, levels) => node(branch, row, col, after, name, icon, levels, { cooldown, range, active: true, world: true });
  const tree = {
    spin: A('blade', 0, 0, [], 'Whirl Slash', 'spin', 5, 0, [{ power: 24, r: 4.4, n: 1, text: 'Spin round and cut everyone near you.' }, { power: 20, r: 4.7, n: 2, text: 'Two spins.' }, { power: 20, r: 5, n: 3, text: 'Three spins.' }]),
    edge: node('blade', 1, -1, ['spin'], 'Sharp Edge', 'sword', [{ text: '+8% damage.' }, { text: '+16% damage.' }, { text: '+24% damage.' }]),
    eye: node('blade', 1, 1, ['spin'], 'Killer Eye', 'star', [{ text: '+5% chance of a critical hit.' }, { text: '+10%.' }, { text: '+15%.' }]),
    wave: A('blade', 2, -1, ['edge'], 'Sword Wave', 'wave', 7, 0, [{ power: 56, n: 1, text: 'Send a flying blade of light through everything in front of you.' }, { power: 52, n: 3, text: '3 blades.' }, { power: 52, n: 5, text: '5 blades.' }]),
    blades: A('blade', 2, 1, ['eye'], 'Blade Dance', 'blades', 16, 0, [{ power: 9, n: 3, time: 8, text: '3 swords circle you for 8 s and cut whoever comes close.' }, { power: 10, n: 4, time: 9, text: '4 swords for 9 s.' }, { power: 11, n: 6, time: 10, text: '6 swords for 10 s.' }]),
    doom: node('blade', 3, 0, ['wave', 'blades'], 'Finish Them', 'skull', [{ text: '+20% damage to enemies below 40% health.' }, { text: '+40%.' }, { text: '+60%.' }]),
    titansword: A('blade', 4, 0, ['doom'], 'Sky Sword', 'bigsword', 26, 14, [{ power: 190, r: 5.5, text: 'A sword as big as a house falls from the sky.' }, { power: 240, r: 6.2, text: 'A bigger sword.' }, { power: 300, r: 7, text: 'A sword as big as a castle.' }]),

    drain: A('heart', 0, 0, [], 'Life Drain', 'drain', 7, 11, [{ power: 32, n: 2, heal: .05, text: 'Pull life out of 2 enemies. Heals 5% of your health for each.' }, { power: 38, n: 3, heal: .06, text: '3 enemies, 6% each.' }, { power: 46, n: 5, heal: .07, text: '5 enemies, 7% each.' }]),
    bigheart: node('heart', 1, -1, ['drain'], 'Big Heart', 'heart', [{ text: '+30 health.' }, { text: '+60 health.' }, { text: '+100 health.' }]),
    skin: node('heart', 1, 1, ['drain'], 'Thick Skin', 'shield', [{ text: 'Take 6% less damage.' }, { text: '12% less.' }, { text: '18% less.' }]),
    bubble: A('heart', 2, -1, ['bigheart'], 'Goo Shield', 'shell', 14, 0, [{ shield: .25, power: 40, r: 4.5, time: 6, text: 'A shield worth 25% of your health. It bursts when it ends and hurts everyone close.' }, { shield: .35, power: 55, r: 5, time: 6, text: '35% of your health, bigger burst.' }, { shield: .5, power: 75, r: 5.5, time: 7, text: 'Half your health.' }]),
    garden: A('heart', 2, 1, ['skin'], 'Rose Garden', 'rose', 16, 0, [{ power: 10, heal: .05, r: 4.6, time: 6, text: 'Roses grow around you for 6 s. They heal you and friends 5% a second and prick enemies.' }, { power: 13, heal: .065, r: 5.2, time: 6, text: '6.5% a second.' }, { power: 17, heal: .08, r: 5.8, time: 7, text: '8% a second for 7 s.' }]),
    gasp: node('heart', 3, 0, ['bubble', 'garden'], 'Second Life', 'ghost', [{ life: .3, wait: 90, text: 'Get back up once every 90 s.' }, { life: .45, wait: 70, text: 'Every 70 s, with more health.' }, { life: .7, wait: 50, text: 'Every 50 s, with 70% health.' }]),
    heartnova: A('heart', 4, 0, ['gasp'], 'Heart Nova', 'nova', 28, 0, [{ share: .4, heal: .4, r: 8, text: 'Heals 40% and hits everyone around you. The more health you have, the harder it hits.' }, { share: .55, heal: .5, r: 9, text: 'Heals 50%, hits harder.' }, { share: .75, heal: .7, r: 10, text: 'Heals 70%. Nobody is left standing.' }]),

    chain: A('storm', 0, 0, [], 'Chain Lightning', 'bolt', 5, 12, [{ power: 28, jumps: 3, text: 'Lightning jumps between 3 enemies.' }, { power: 32, jumps: 5, text: '5 enemies.' }, { power: 37, jumps: 8, text: '8 enemies.' }]),
    focus: node('storm', 1, -1, ['chain'], 'Deep Focus', 'burst', [{ text: 'Skills hit 10% harder.' }, { text: '20% harder.' }, { text: '30% harder.' }]),
    quick: node('storm', 1, 1, ['chain'], 'Quick Mind', 'clock', [{ text: 'Skills recharge 6% faster.' }, { text: '12% faster.' }, { text: '18% faster.' }]),
    frost: A('storm', 2, -1, ['focus'], 'Frost Spikes', 'ice', 9, 0, [{ power: 86, n: 6, freeze: 1.2, text: 'A line of ice bursts out of the ground and freezes enemies.' }, { power: 108, n: 8, freeze: 1.5, text: 'Longer line, longer freeze.' }, { power: 137, n: 10, freeze: 1.9, text: 'Winter is here.' }]),
    meteor: A('storm', 2, 1, ['quick'], 'Meteor', 'meteor', 10, 14, [{ power: 133, r: 4, n: 1, text: 'Drop a burning rock on your enemies.' }, { power: 119, r: 4.2, n: 2, text: '2 rocks.' }, { power: 108, r: 4.5, n: 4, text: '4 rocks.' }]),
    static: node('storm', 3, 0, ['frost', 'meteor'], 'Live Wire', 'zap', [{ power: 14, odds: .15, text: 'Your hits have a 15% chance to call lightning.' }, { power: 18, odds: .22, text: '22% chance.' }, { power: 24, odds: .3, text: '30% chance.' }]),
    tempest: A('storm', 4, 0, ['static'], 'Thunder God', 'tempest', 32, 0, [{ power: 65, time: 6, every: .4, text: 'For 6 s lightning strikes everyone around you.' }, { power: 80, time: 7, every: .35, text: '7 s, stronger and faster.' }, { power: 99, time: 8, every: .3, text: '8 s. Run, monsters.' }]),

    lasso: A('slime', 0, 0, [], 'Goo Lasso', 'lasso', 5, 11, [{ power: 56, n: 1, text: 'Grab an enemy and yank it to you.' }, { power: 68, n: 3, text: 'Grabs 3 enemies.' }, { power: 88, n: 5, text: 'Grabs 5 enemies.' }]),
    sticky: node('slime', 1, -1, ['lasso'], 'Sticky Hands', 'hand', [{ text: 'Your hits slow enemies, and slowed enemies take 8% more damage.' }, { text: '16% more.' }, { text: '24% more.' }]),
    spirit: node('slime', 1, 1, ['lasso'], 'Team Spirit', 'flag', [{ text: 'Your little slimes hit 25% harder.' }, { text: '50% harder.' }, { text: '75% harder.' }]),
    wreck: A('slime', 2, -1, ['sticky'], 'Wrecking Roll', 'roll', 9, 0, [{ power: 56, time: 1.4, text: 'Curl into a ball and roll through everyone. You steer.' }, { power: 70, time: 1.7, text: 'Rolls longer.' }, { power: 88, time: 2, text: 'Strike!' }]),
    minime: A('slime', 2, 1, ['spirit'], 'Mini Me', 'minis', 14, 0, [{ power: 24, n: 2, time: 12, text: 'Call 2 little slimes that bite for 12 s.' }, { power: 29, n: 3, time: 13, text: '3 little slimes.' }, { power: 35, n: 5, time: 14, text: '5 little slimes.' }]),
    helping: node('slime', 3, 0, ['wreck', 'minime'], 'Second Helping', 'drop', [{ text: 'Each enemy you beat heals you by 4%.' }, { text: '8%.' }, { text: '12%.' }]),
    mega: A('slime', 4, 0, ['helping'], 'Mega Slime', 'mega', 36, 0, [{ power: 53, time: 7, mult: 1.5, text: 'Grow huge for 7 s. Every step shakes the ground and your hits do 50% more damage.' }, { power: 67, time: 8.5, mult: 1.7, text: '8.5 s, 70% more damage.' }, { power: 86, time: 10, mult: 2, text: '10 s, double damage.' }]), ...ASC.nodes(node, A), ...globalThis.SlimoFarhand?.nodes(node, A)
  };
  for (const [id, levels] of Object.entries(ASC.more)) tree[id].levels.push(...levels);
  const treeIds = Object.keys(tree), skills = Object.fromEntries(Object.entries(tree).filter(([, n]) => n.active)), skillIds = Object.keys(skills);
  // First skill, then second, inside 2.5 s.
  const GRACE = .1; // Seconds after a hit in which Dodge and Jump still answer.
  const COMBO_WINDOW = 2.5, combos = {
    'lasso>spin': { name: 'Reel and Reap', power: 66, r: 5.5, coins: 2, color: 0xff7a5a }, 'frost>titansword': { name: 'Shatter', power: 110, r: 7, coins: 3, color: 0x9fe8ff }, 'frost>spin': { name: 'Ice Breaker', power: 70, r: 6, coins: 2, color: 0x9fe8ff },
    'chain>meteor': { name: 'Star Storm', power: 72, r: 6, coins: 2, color: 0xffa03c }, 'lasso>meteor': { name: 'Bullseye', power: 72, r: 5.5, coins: 2, color: 0xffa03c }, 'drain>wave': { name: 'Blood Moon', power: 66, r: 6, coins: 2, color: 0xff4a6a },
    'bubble>heartnova': { name: 'Love Bomb', power: 100, r: 8, coins: 3, color: 0xff8fb8 }, 'wreck>wave': { name: 'Rolling Thunder', power: 66, r: 6, coins: 2, color: 0xffd23c }, 'minime>blades': { name: 'Tiny Knights', power: 60, r: 6, coins: 2, color: 0xffd23c },
    'garden>drain': { name: 'Thorn Harvest', power: 62, r: 6, coins: 2, color: 0xff6f9f }, 'mega>tempest': { name: 'Slimepocalypse', power: 130, r: 9, coins: 4, color: 0xffe03c }, ...ASC.combos
  };

  // ------------------------------------------------------------ monsters
  const M = (name, size, hp, atk, speed, move, range, every, color) => ({ name, size, hp, atk, speed, move, range, every, color });
  const kinds = {
    sprout: M('Sproutling', .62, .9, .8, 4.2, 'bite', 1.9, 1.9, 0x8fd45f), shroom: M('Shroomy', .7, 1, 1, 3.6, 'bite', 1.9, 2.1, 0xe4584f), puff: M('Puffball', .6, .85, .9, 3.4, 'shot', 10, 2.8, 0xf2d9a0),
    wisp: M('Lantern Wisp', .6, .85, 1, 4.4, 'shot', 11, 2.5, 0xffb84a), thorn: M('Thornback', .8, 1.15, 1.1, 3.9, 'slam', 2.3, 2.9, 0x7c6a4c), hopper: M('Night Hopper', .66, .95, 1, 5.4, 'bite', 2, 1.8, 0x7d6bd0),
    crab: M('Mud Crab', .78, 1.2, 1, 3.7, 'slam', 2.2, 2.8, 0xff7d5c), bubbler: M('Bubbler', .66, .9, 1, 3.5, 'shot', 11, 2.6, 0x6fd6e8), frog: M('Mudfrog', .74, 1, 1.1, 5, 'bite', 2.1, 2, 0x6fa35a),
    golem: M('Canyon Golem', 1, 1.35, 1.2, 3, 'slam', 2.8, 3, 0xb7a57c), bat: M('Dust Bat', .58, .85, .95, 6, 'bite', 1.9, 1.7, 0x7a5c8c), idol: M('Cursed Idol', .8, 1, 1.1, 3.2, 'shot', 12, 2.6, 0xd8b45c),
    crawler: M('Shard Crawler', .82, 1.1, 1.1, 5, 'bite', 2.1, 1.9, 0x9f7bff), prism: M('Prism', .7, .9, 1.15, 3.8, 'shot', 12, 2.2, 0x7fe9ff), geode: M('Geode', 1, 1.4, 1.2, 3, 'slam', 2.8, 3, 0x8a6fd8),
    imp: M('Lava Imp', .68, .9, 1.1, 6, 'bite', 2, 1.6, 0xff5a2e), cinder: M('Cinderling', .7, .95, 1.2, 4, 'shot', 12, 2.2, 0xffa03c), brute: M('Obsidian Brute', 1.1, 1.45, 1.3, 3.3, 'slam', 3, 2.9, 0x4a4256),
    ladybug: M('Ladybully', .74, 1.1, 1, 4.6, 'charge', 7, 3, 0xe8404a), bee: M('Grumblebee', .54, .75, .9, 5.6, 'shot', 10, 2.2, 0xffcc3c),
    pumpkin: M('Pumpkin Jack', .8, 1.2, 1.1, 3.6, 'leap', 8, 3, 0xff8a2c), ghost: M('Boo', .64, .8, 1, 5.2, 'bite', 2, 1.7, 0xdfe6ff),
    snail: M('Sir Snail', .78, 1.5, .9, 2.8, 'slam', 2.4, 2.8, 0xc98f6a), jelly: M('Zap Jelly', .66, .9, 1, 3.8, 'ring', 6, 3.2, 0xff8fd8),
    scarab: M('Scarab', .7, 1.05, 1.05, 5.2, 'charge', 8, 2.8, 0x2fa89a), mummy: M('Mummy', .84, 1.3, 1.15, 3.4, 'bite', 2.2, 1.9, 0xe9dcb8),
    yeti: M('Frost Yeti', .98, 1.35, 1.2, 4.2, 'leap', 8, 3, 0xdff2ff), mole: M('Drill Mole', .74, 1, 1.15, 5.4, 'charge', 9, 2.7, 0x8a6a7c),
    hound: M('Magma Hound', .82, 1.05, 1.15, 6.4, 'leap', 9, 2.4, 0x6a2a2c), skull: M('Hot Head', .68, .9, 1.1, 4.4, 'fan', 12, 2.5, 0xfff0d8),
    golden: M('Golden Slime', .7, 3.2, 0, 6.6, 'flee', 0, 9, 0xffc72c),
    bandit: M('Bandit', .7, 1.05, 1, 4.8, 'bite', 2, 1.9, 0x5f9a58), archer: M('Bandit Archer', .66, .85, .95, 4.2, 'shot', 12, 2.5, 0x8fae4a),
    sludge: M('Sludge', .8, 1.25, 1, 3.4, 'leap', 7, 2.9, 0x7a9a3a), rat: M('Sewer Rat', .66, .85, 1, 6, 'bite', 1.9, 1.6, 0x8d7f76),
    skeleton: M('Skeleton', .72, .95, 1.05, 4.6, 'bite', 2.1, 1.8, 0xf2ecdc), cultist: M('Cultist', .7, .9, 1.1, 3.9, 'fan', 11, 2.6, 0x6a4a9c),
    soldier: M('Renegade', .74, 1.15, 1.1, 4.8, 'charge', 8, 2.8, 0xc23b30), guard: M('Shield Guard', .86, 1.5, 1.1, 3.3, 'slam', 2.5, 2.8, 0x9c3a38),
    apprentice: M('Apprentice', .68, .85, 1.15, 4.2, 'ring', 6.5, 3, 0x6a5fd0), armor: M('Haunted Armour', .9, 1.45, 1.2, 3.4, 'slam', 2.7, 2.9, 0x8f9cc4),
    smith: M('Forge Smith', .92, 1.35, 1.25, 3.6, 'slam', 2.8, 2.8, 0xc9794a), drone: M('Spark Drone', .6, .85, 1.1, 5.2, 'shot', 12, 2.1, 0xd8a24a),
    brigand: M('Shadow Brigand', 1.6, .85, .9, 4.6, 'boss', 3.2, 2, 0x3f7f4a), abomination: M('Sewer Abomination', 2.1, 1, .9, 3.2, 'boss', 3.6, 2, 0x7fae3a), necromancer: M('Necromancer', 1.7, .95, 1.05, 3.6, 'boss', 3.4, 2, 0x7a4fc0),
    commander: M('Renegade Commander', 1.8, 1.05, 1.05, 4, 'boss', 3.5, 2, 0xd0342c), mage: M('Corrupted Mage', 1.7, 1, 1.15, 4, 'boss', 3.4, 2, 0x9a5fe8), warlord: M('Ironclad Warlord', 2.2, 1.15, 1.25, 3.3, 'boss', 4, 2, 0x8a8f9c),
    'frost-soldier': M('Snow Guard', .74, 1.1, 1.05, 4.7, 'shot', 14, 2.3, 0x9fd8ff), 'frost-officer': M('Snow Officer', .80, 1.7, 1.15, 5.0, 'charge', 8, 2.7, 0xb02a38), mimic: M('Runaway Chest', .62, 1, 0, 7.5, 'flee', 0, 9, 0xc98a3c), raid: M('Colossal Slime', 4.2, 1, .8, 2.6, 'boss', 5.5, 2.2, 0x56c98f), ...BEASTS.list, target: M('Target', .7, 1, 0, 0, 'none', 0, 9, 0xff5a4a), ...STORY.kinds(M), ...SEAS.kinds, ...globalThis.SlimoFarboss?.kinds, ...globalThis.SlimoCheese?.kinds, ...globalThis.SlimoWinter?.kinds(M)
  };
  const kindIds = Object.keys(kinds), roster = { // Eleven kinds live in each land: seven here, four from slimo-beasts.js, and its boss last. The first two guard the base.
    meadow: ['bandit', 'archer', 'sprout', 'bee', 'ladybug', 'shroom', 'puff', 'brigand'], hollow: ['sludge', 'rat', 'frog', 'crab', 'snail', 'jelly', 'bubbler', 'abomination'], lake: ['skeleton', 'cultist', 'yeti', 'ghost', 'wisp', 'mummy', 'pumpkin', 'necromancer'],
    ruins: ['soldier', 'guard', 'scarab', 'golem', 'bat', 'mole', 'thorn', 'commander'], crystals: ['apprentice', 'armor', 'crawler', 'prism', 'geode', 'idol', 'hopper', 'mage'], obsidian: ['smith', 'drone', 'imp', 'cinder', 'brute', 'hound', 'skull', 'warlord'] },
    // The first move of each boss is its own. It learns the others as the fight goes on.
    moves = { brigand: ['knives', 'charge', 'ring'], abomination: ['puddles', 'ring', 'charge'], necromancer: ['raise', 'ring', 'rain'], commander: ['volley', 'charge', 'ring'], mage: ['twin', 'rain', 'charge'], warlord: ['lanes', 'charge', 'rain'], raid: ['puddles', 'twin', 'rain'], ...STORY.moves, ...SEAS.moves, ...globalThis.SlimoFarboss?.moves, ...globalThis.SlimoCheese?.moves }, KINDS = 11;
  for (const land of Object.keys(roster)) roster[land].splice(7, 0, ...BEASTS.of(land)); Object.assign(roster, SEAS.roster);
  // Health and defence per tier. cap is the most one hit may take, so nothing ever dies in one blow.
  const tiers = [null, { hp: 76, def: 3, atk: 10, elite: 1.05, big: 1.27, cap: 45, xp: 9, coins: [1, 3] }, { hp: 235, def: 8, atk: 33, elite: 1.3, big: 1.72, cap: 55, xp: 20, coins: [3, 5] }, { hp: 480, def: 15, atk: 54, elite: 1.7, big: 2.08, cap: 65, xp: 38, coins: [6, 9] }, { hp: 740, def: 24, atk: 88, elite: 1.9, big: 2.6, cap: 75, xp: 62, coins: [10, 14] }, { hp: 1150, def: 35, atk: 122, elite: 2.2, big: 2.74, cap: 85, xp: 92, coins: [16, 23] }, ...SEAS.tiers, ...(globalThis.SlimoGiant?.tiers || []), ...(globalThis.SlimoTall?.tiers || [])]; if (globalThis.SlimoWinter) for (const q of globalThis.SlimoWinter.POSTS) { q.tier = tiers.length; tiers.push(globalThis.SlimoWinter.tiers[q.i]); GEAR.span?.(q.tier, globalThis.SlimoWinter.SPAN[q.i]); }
  const ranks = { normal: { hp: 1, atk: 1, size: 1, xp: 1, coins: 1, cap: 4, aggro: 9, leash: 22, back: 12 }, elite: { hp: 3.3, atk: 1.35, size: 1.4, xp: 4.5, coins: 3.5, cap: 15, aggro: 11, leash: 24, back: 40 }, boss: { hp: 26, atk: 1.5, size: 1.18, xp: 26, coins: 18, cap: 58, aggro: 13, leash: 27, back: 75 } };
  const rankIds = Object.keys(ranks), SWARM = Object.freeze({ each: 3, prize: 34 }); // Swarms give coins and nothing else: three times each, and a big pile at the end.

  // ------------------------------------------------------------ hero: what your save brings into the world
  const apart = (a, b) => a.x > 1700 && !!globalThis.SlimoTall?.apart(a, b); // A cliff of the last island is in between.
  const LEVELS = 250, relics = {
    power: { name: 'Titan Tooth', text: '+6% damage', cost: 140, icon: 'burst' }, vigor: { name: 'Heart Jelly', text: '+20 health', cost: 120, icon: 'cross' }, shell: { name: 'Pebble Skin', text: '5% less damage taken', cost: 140, icon: 'shield' },
    luck: { name: 'Four-leaf Goo', text: '+4% chance of a critical hit', cost: 160, icon: 'star' }, haste: { name: 'Clockwork Core', text: 'Skills recharge 5% faster', cost: 180, icon: 'beat' }, greed: { name: 'Golden Magnet', text: '+10% coins', cost: 200, icon: 'spark' }
  };
  const BAKERY = globalThis.SlimoBakery, treats = BAKERY.food, taste = BAKERY.taste, TREAT_TIME = BAKERY.TIME, treatCost = level => BAKERY.cost('bun', level); // Food and drink: slimo-bakery.js.
  const RELIC_MAX = 5, relicCost = (id, owned) => Math.round(relics[id].cost * (owned + 1) ** 1.55 / 10) * 10, xpFor = level => Math.round(level <= 36 ? 52 * level ** 1.42 : 52 * 36 ** 1.42 + (level - 36) * 160 + Math.max(0, level - 120) * 440);
  const age = { titan: 1, gale: 1, shadow: 1, winter: 1, wild: 1, tide: 1, legend: 2, guns: 3, heavy: 3, rail: 3 }, order = [...treeIds].sort((a, b) => (age[tree[a].branch] || 0) - (age[tree[b].branch] || 0) || tree[a].row - tree[b].row); // A tree comes after the two that open it.
  const extra = hero => Math.floor(Math.min(30, hero.angler || 0) / 3) + Math.min(15, hero.friends || 0);
  function cleanHero(raw) {
    const level = Math.round(clamp(raw?.level, 1, LEVELS)), hero = { level, skills: {}, relics: {}, look: {}, gear: GEAR.cleanSet(raw?.gear, level) }; if (globalThis.SlimoJet?.owns(raw)) { hero.jet = true; hero.jk = globalThis.SlimoJet.cleanKit(raw.jk); if (raw.fl && globalThis.SlimoFarzone?.may(hero)) hero.fl = globalThis.SlimoFarzone.clean(raw.fl); } if (globalThis.SlimoTale) { const n = typeof raw?.tale === 'number' ? Math.floor(clamp(raw.tale, 0, 5)) : globalThis.SlimoTale.step(raw?.tale); if (n) hero.tale = n; } /* also when you have only just come in */ if (raw?.angler) hero.angler = Math.floor(clamp(raw.angler, 0, 30)); if (raw?.friends) hero.friends = Math.floor(clamp(raw.friends, 0, 15)); let left = level + extra(hero); const autos = AUTO?.clean(raw?.auto, level); if (autos) for (const [i, v] of autos.entries()) if (v !== null) { if (left < AUTO.COST) autos[i] = null; else left -= AUTO.COST; } // Fishing gives points too, and so does every island that is your friend: slimo-fishing.js, slimo-games.js.
    // Points are spent row by row, so a made-up build keeps only what the tree allows.
    for (const id of order) { const want = Math.floor(clamp(raw?.skills?.[id], 0, MAX_RANK)); for (let i = 0; i < want && left > 0 && !blocked(hero, id); i++) { hero.skills[id] = (hero.skills[id] || 0) + 1; left--; } }
    if (FAR) { const arm = FAR.clean(raw?.arm, hero); if (arm) hero.arm = arm; }
    if (autos) { const list = AUTO.clean(autos, level, id => !!skills[id] && hero.skills[id] > 0); if (list) hero.auto = list; if (AUTO.all(hero.auto)) { const off = AUTO.cleanOff(raw?.noauto, id => !!skills[id]); if (off.length) hero.noauto = off; } }
    for (const id of Object.keys(relics)) { const r = Math.floor(clamp(raw?.relics?.[id], 0, RELIC_MAX)); if (r) hero.relics[id] = r; }
    if (BAKERY.is('meal', raw?.meal)) hero.meal = raw.meal; if (BAKERY.is('drink', raw?.drink)) hero.drink = raw.drink; { const n = Math.floor(clamp(raw?.cakes, 0, BAKERY.CAKES)); if (n) hero.cakes = n; } hero.muts = LEGEND.cleanMuts(raw?.muts, level); if (Object.hasOwn(LEGEND.souls, String(raw?.soul))) hero.soul = String(raw.soul); if (Object.hasOwn(LEGEND.pets, String(raw?.pet))) hero.pet = String(raw.pet); if (raw?.chick) { const n = Math.floor(clamp(Number(raw.chick) || 0, 0, 99)); if (n % 10 > 0 && n % 10 < 5) hero.chick = n; /* the tens are her hat */ } { const n = Math.floor(clamp(Number(raw?.title) || 0, 0, 60)); if (n && globalThis.SlimoDeeds?.titleOf(n)) hero.title = n; } if (typeof raw?.yard === 'string' && /^[0-9a-z.-]{5,40}$/.test(raw.yard)) hero.yard = raw.yard; /* what friends see of your yard: slimo-coop.js */ /* how old your Pip is: slimo-chick.js */
    for (const [slot, id] of Object.entries(raw?.look || {}).slice(0, 10)) if (/^[a-z]{2,8}$/.test(slot) && (/^[a-z0-9]{1,16}$/.test(id) || Number.isInteger(id) && id >= 0 && id < 12)) hero.look[slot] = id;
    hero.luck = GEAR.cleanLuck(raw?.luck); if (raw?.st) hero.st = Math.floor(clamp(raw.st, 0, 1073741823)); if (Array.isArray(raw?.isles)) hero.isles = W.isles.map(q => q.id).filter(id => raw.isles.includes(id)); if (raw?.pieces) hero.pieces = GEAR.cleanFound(raw.pieces); if (raw?.pearls) hero.pearls = Math.floor(clamp(raw.pearls, 0, 511)); if (raw?.ship && globalThis.SlimoFleet) hero.ship = globalThis.SlimoFleet.clean(raw.ship); if (raw?.trader && globalThis.SlimoMarket) hero.trader = Math.floor(clamp(raw.trader, 0, globalThis.SlimoMarket.ranks.length - 1)) || 0; if (raw?.fair) hero.fair = Math.floor(clamp(raw.fair, 0, 1048575));
    return hero;
  }
  // Damage and health that come from points alone.
  const gift = (hero, what) => treeIds.reduce((n, id) => n + (hero.skills[id] || 0) * branches[tree[id].branch][what], 0);
  const spent = (hero, branch) => treeIds.reduce((n, id) => n + (!branch || tree[id].branch === branch ? hero.skills[id] || 0 : 0), branch || !AUTO ? 0 : AUTO.spent(hero.auto)), points = hero => Math.max(0, hero.level + extra(hero) - spent(hero));
  // Why this node cannot take a point now. Empty when it can. Points left are checked by the caller.
  function blocked(hero, id) {
    const n = tree[id], r = hero.skills[id] || 0; if (!n) return 'No such skill.'; if (r >= MAX_RANK) return 'Fully learned.'; if (FAR?.branches[n.branch]) { const w = FAR.why(hero, tree); if (w) return w; }
    const shut = ASC.missing(hero, n.branch, spent)[0]; if (shut) return branches[n.branch].name + ' opens with ' + shut[2] + ' points in ' + branches[shut[0]].name + ' (' + shut[1] + ' now).';
    if (n.after.length && !n.after.some(a => hero.skills[a])) return 'Learn ' + n.after.map(a => tree[a].name).join(' or ') + ' first.';
    const own = treeIds.reduce((k, o) => k + (tree[o].branch === n.branch && tree[o].row < n.row ? hero.skills[o] || 0 : 0), 0), need = ROW_NEEDS[n.row]; return own < need ? 'Put ' + (need - own) + ' more point' + (need - own > 1 ? 's' : '') + ' in ' + branches[n.branch].name + ' first.' : '';
  }
  // Finishers this skill makes possible with what you already know.
  const comboWith = (id, hero) => Object.entries(combos).filter(([pair]) => { const [a, b] = pair.split('>'); return a === id && hero.skills[b] || b === id && hero.skills[a]; }).map(([pair, c]) => ({ pair: pair.split('>'), ...c }));
  // Damage = (power x combo) - 65% of defence, within 8% either way, never below 1.
  // How much health is left, in thousandths. The big ones get four digits more: a thousandth of 100 million is a hundred thousand.
  const shown = m => m.maxHp > 5000 ? Math.max(.0001, Math.round(m.hp / m.maxHp * 1e7) / 1e4) : Math.max(1, Math.round(m.hp / m.maxHp * 1000));
  const finalDamage = (power, combo, defense, roll = .5) => Math.max(1, Math.round(Math.max(1, Math.round(power * combo - defense * .65)) * (.92 + roll * .16)));

  const GROW = { most: 8, hp: .06, atk: .045 };
  // 1 for somebody new, 0 from level 20 on.
  const EASY = 20, young = h => Math.max(0, Math.min(1, (EASY - h.level) / (EASY - 1)));
  class Realm extends MeadowCombat {
    constructor(players = new Map(), random = Math.random) {
      super(players); this.random = random; this.monsters = []; this.shots = []; this.fields = []; this.later = []; this.drops = []; this.mail = []; this.fx = []; this.uid = 1000; this.clones = []; this.chests = W.chests.map(c => ({ ...c, back: 0 })); this.nextEvent = 70; this.swarm = null;
      for (const node of W.nodes) { const m = { id: node.id, node }; this.born(m); this.monsters.push(m); }
    }
    // -------------------------------------------------------- setup
    born(m) {
      const n = m.node, list = roster[n.zone], kind = m.kind || (n.rank === 'boss' ? list[KINDS] : list[n.kind]), k = kinds[kind], t = tiers[n.tier], r = ranks[n.rank];
      const spot = W.nearestWalkable(n.x, n.z, Math.min(1.6, k.size * r.size));
      Object.assign(m, { kind, tier: n.tier, rank: n.rank, size: k.size * r.size, g: 0, maxHp: Math.round(t.hp * k.hp * r.hp * (n.rank === 'boss' ? t.big || 1 : n.rank === 'elite' ? t.elite || 1 : 1)), def: t.def * (n.rank === 'normal' ? 1 : 1.25), atk: t.atk * k.atk * r.atk * (n.rank === 'boss' ? t.fury || 1 : 1), speed: k.speed * (n.rank === 'elite' ? 1.08 : 1),
        x: spot.x, z: spot.z, r: this.random() * 6.28, kx: 0, kz: 0, air: 0, vy: 0, state: 'idle', target: 0, wind: 0, plan: '', cool: 1 + this.random() * 2, stun: 0, frozen: 0, slow: 0, flash: 0, hitBy: new Map(), phase: 0, special: 5, roam: null, stuck: 0, side: this.random() < .5 ? -1 : 1, deadAt: 0 });
      m.hp = m.maxHp; this.suit(m); return m;
    }
    // Monsters keep up with a hero who stays: up to 8 levels over their land they gain health and strength, less than you gain.
    over(m) { const land = W.land(m.node?.zone); if (!land) return 0; let top = 0; for (const p of this.players.values()) if (p.joined && p.hero?.level > top) top = p.hero.level; return clamp(top - land.level - 1, 0, GROW.most); }
    suit(m) { const g = this.over(m); if (g === (m.g || 0)) return; const k = v => 1 + v * GROW.hp, a = v => 1 + v * GROW.atk, was = m.g || 0, part = m.hp / m.maxHp; m.maxHp = Math.max(1, Math.round(m.maxHp * k(g) / k(was))); m.hp = Math.max(1, Math.round(m.maxHp * part)); m.atk *= a(g) / a(was); m.g = g; }
    prepare(p) { super.prepare(p); p.hero ||= cleanHero(null); p.cool = {}; p.flow = { n: 0, until: 0, last: '', at: -9 }; p.leap = p.beam = p.waiting = p.queued = null; p.finishers = new Map(); p.grace = 0; p.mega = p.gasp = p.ward = p.wardUntil = p.storm = 0; p.blades = null; this.fit(p); p.hp = p.maxHp; return p; }
    fit(p) { const full = p.maxHp ? p.hp / p.maxHp : 1; p.maxHp = Math.round((1 + taste(p.hero, 'life') + ASC.lifeShare(p.hero)) * (100 + (globalThis.SlimoWorld.stat(p, 'colossus', 'hp') || 0) + (p.hero.level - 1) * 9 + ASC.HEARTS[p.hero.skills.bigheart || 0] + gift(p.hero, 'life') + (p.hero.relics.vigor || 0) * 20 + (p.gear = GEAR.total(p.hero.gear)).life)); p.hp = Math.min(p.maxHp, p.maxHp * full); }
    setHero(p, raw) { const up = raw?.level > p.hero.level; p.hero = cleanHero(raw); this.fit(p); if (up) { p.hp = p.maxHp; this.say('levelup', p.x, p.z, { i: p.id, level: p.hero.level }); } this.rosterDirty = true; }
    say(type, x, z, data = {}) { this.fx.push({ id: ++this.serial, type, x: +x.toFixed(2), z: +z.toFixed(2), ...data }); if (this.fx.length > 260) this.fx.shift(); }
    tell(p, msg) { this.mail.push({ to: p.id, msg }); }
    might(p) { return (1 + taste(p.hero, 'might')) * ((1 + .11 * (p.hero.level - 1) + p.gear.attack * .011) * (1 + p.gear.might + ASC.mightShare(p.hero) + gift(p.hero, 'might') + .08 * this.has(p, 'edge')) + .06 * (p.hero.relics.power || 0)); }
    alives() { return this.monsters.filter(m => m.hp > 0); }
    near(x, z, r) { return this.monsters.filter(m => m.hp > 0 && m.state !== 'return' && Math.hypot(m.x - x, m.z - z) < r + m.size * .8); }
    regen(p, dt) { if (this.time - (p.lastHit ?? -10) > 5 || this.safe(p)) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * (this.safe(p) ? .2 : .07) * dt); }
    has(p, id) { return p.hero.skills[id] || 0; }
    novaAllowed(p) { return W.insideRing(p.x, p.z) || !W.inTown(p.x, p.z); }
    safe(p) { return W.inTown(p.x, p.z) && !W.insideRing(p.x, p.z); }
    // On one of the big roads, and you have not hit anybody for a moment: monsters leave you alone.
    peace(p) { return W.onWay(p.x, p.z) && this.time - (p.lastHit ?? -10) > 3.5; }

    // -------------------------------------------------------- hurting monsters
    strike(p, m, power, o = {}) { if (apart(p, m)) return 0;
      if (m.hp <= 0 || m.state === 'return' || !this.alive(p) || W.inTown(p.x, p.z)) return 0;
      const flow = p.flow, chain = this.time < flow.until ? flow.n : 0, crit = this.random() < .05 + .04 * (p.hero.relics.luck || 0) + .05 * this.has(p, 'eye') + p.gear.crit + taste(p.hero, 'crit'), held = (this.lastCrit = crit, 0) || m.slow > 0 || m.frozen > 0 || m.stun > 0;
      const g = this.has(p, 'sticky'); if (o.basic) { if (g && o.slap) o = { ...o, slow: 1.2 }; if (p.mega > this.time) power *= skills.mega.levels[(this.has(p, 'mega') || 1) - 1].mult; }
      else power *= 1 + .1 * this.has(p, 'focus'); if (m.rank !== 'boss' && !(m.summoned > 0)) power *= 1 + .3 * young(p.hero); /* The first twenty levels are friendlier. Bosses and what they call never are. */ if (held) power *= 1 + .08 * g; if (o.pal) power *= 1 + .25 * this.has(p, 'spirit'); if (m.hp < m.maxHp * .4) power *= 1 + .2 * this.has(p, 'doom') + p.gear.reap;
      let n = finalDamage(power * this.might(p) * (crit ? 1.6 : 1) * (m.frozen > 0 ? 1.2 : 1), 1 + chain * .06, m.def, this.random());
      n = Math.min(n, Math.max(1, Math.floor(m.maxHp / (m.rank === 'boss' ? tiers[m.tier].cap || ranks.boss.cap : m.rank === 'elite' ? Math.min(24, 12 + m.tier) : m.tier > 5 ? 5 : 4)))); m.hp -= n; m.flash = .15; m.hitBy.set(p.id, (m.hitBy.get(p.id) || 0) + n);
      if (m.state !== 'chase' || !this.alive(this.players.get(m.target))) { m.state = 'chase'; m.target = p.id; }
      const hold = m.rank === 'boss' ? .12 : m.rank === 'elite' ? .5 : 1, push = (o.push || 0) * hold;
      if (push) { const dx = m.x - (o.x ?? p.x), dz = m.z - (o.z ?? p.z), d = Math.hypot(dx, dz) || 1; m.kx += dx / d * push; m.kz += dz / d * push; }
      if (o.lift && m.rank !== 'boss' && m.air <= 0) m.vy = o.lift * hold;
      if (o.stun && m.rank !== 'boss') { m.stun = Math.max(m.stun, o.stun * hold); if (m.rank === 'normal') m.wind = 0; }
      if (o.freeze) { if (m.rank === 'boss') m.slow = Math.max(m.slow, o.freeze); else { m.frozen = Math.max(m.frozen, o.freeze * hold); m.wind = 0; } }
      if (o.slow) m.slow = Math.max(m.slow, o.slow);
      if (!o.pal) p.lastHit = this.time; p.en = clamp(p.en + (o.basic ? 11 : 3), 0, 100);
      this.say('mhit', m.x, m.z, { i: p.id, m: m.id, n, crit, heavy: !!o.heavy, ...(o.heavy && o.basic ? { chop: 1 } : {}), el: o.el || '', y: +(m.air + Math.min(4.2, m.size) * 1.5).toFixed(2) });
      const wire = tree.static.levels[this.has(p, 'static') - 1]; if (wire && o.basic && m.hp > 0 && this.random() < wire.odds) this.after(.08, () => { if (this.alive(p) && m.hp > 0) { this.say('sky', m.x, m.z, { i: p.id }); this.blast(p, m.x, m.z, 2.4, wire.power, { push: 2, stun: .2, el: 'Storm' }); } });
      if (m.hp <= 0) this.slay(m, p); return n;
    }
    link(p) { const f = p.flow; f.n = this.time < f.until ? Math.min(6, f.n + 1) : 1; f.until = this.time + COMBO_WINDOW; }
    blast(p, x, z, r, power, o = {}) { let n = 0; for (const m of this.near(x, z, r)) if (this.strike(p, m, power, { x, z, push: 7, ...o })) n++; return n; }
    slay(m, by) {
      const t = tiers[m.tier], r = ranks[m.rank]; m.hp = 0; m.deadAt = this.time; m.state = 'dead'; this.say('mdie', m.x, m.z, { m: m.id, i: by.id, kind: m.kind, size: +m.size.toFixed(2), rank: m.rank });
      for (const [id, n] of m.hitBy) {
        const p = this.players.get(id); if (!p?.joined || n < m.maxHp * .04 || far(p, m) > 60) continue; // Everyone who helped gets full credit and their own coins.
        const eat = this.has(p, 'helping'); if (eat && this.alive(p)) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .04 * eat * (m.rank === 'normal' ? 1 : 2));
        const afloat = (p.hero.st >> 13) & 1 ? .45 : 1; // Whoever has a ship earns a living with it: monsters are as strong as before and carry less money.
        const greed = 1 + .1 * (p.hero.relics.greed || 0) + p.gear.greed + taste(p.hero, 'coins'), bonus = this.time < (p.bonusUntil || 0) ? 1.5 : 1;
        if (m.kind === 'golden') { for (let i = 0; i < 5; i++) this.drop(p, m.x, m.z, Math.round(t.coins[1] * 5 * afloat), 'elite'); this.giveGear(p, m, m.tier, 'elite', 2); }
        this.tell(p, { t: 'gain', xp: Math.round(t.xp * r.xp * (1 + taste(p.hero, 'xp'))), kind: m.kind, rank: m.rank, zone: m.node.zone }); this.drop(p, m.x, m.z, Math.round((t.coins[0] + this.random() * (t.coins[1] - t.coins[0])) * r.coins * greed * bonus * afloat * (m.swarm ? SWARM.each : 1)), m.swarm ? 'elite' : m.rank); this.dropGear(p, m);
      }
      if (m.swarm) this.swarmLeft(m); m.hitBy.clear(); if (m.summoned) this.monsters = this.monsters.filter(o => o !== m); if (m.rank === 'boss') for (const o of this.monsters) if (o.summoned === m.id) o.hp = Math.min(o.hp, 1);
    }
    // Gear lies on the ground in the colour of its rarity until its owner walks over it. A hero without a sword finds one soon.
    dropGear(p, m) {
      if (m.swarm) return; // A swarm pays in coins only.
      p.slain = (p.slain || 0) + 1; const first = p.slain === 2 && !p.hero.gear.weapon ? 'weapon' : p.slain === 5 && !p.hero.gear.armor ? 'armor' : ''; if (!first && this.random() >= GEAR.DROP[m.rank]) return;
      if (m.rank === 'boss') this.dropSpecial(p, m);
      for (let i = 0; i < (m.rank === 'boss' ? 2 : 1); i++) { const item = first || m.rank === 'boss' || !m.kind ? GEAR.roll(this.random, m.tier, p.hero.level, m.rank, first, m.node?.zone, first ? 0 : 3) : GEAR.rollKind(this.random, m.kind, m.tier, p.hero.level, m.rank), a = this.random() * 6.28, at = W.nearestWalkable(m.x + Math.sin(a) * 1.2, m.z + Math.cos(a) * 1.2, .4); this.drops.push({ id: ++this.uid, to: p.id, x: at.x, z: at.z, coins: 0, gear: item, born: this.time, until: this.time + 60 }); }
    }
    dropSpecial(p, m) {
      if (!GEAR.bossItems[m.kind]) return; const luck = p.hero.luck ||= {}, item = GEAR.special(this.random, m.kind, m.tier, p.hero.level, luck[m.kind] || 0); luck[m.kind] = item ? 0 : Math.min(GEAR.SURE - 1, (luck[m.kind] || 0) + 1); this.tell(p, { t: 'luck', kind: m.kind, n: luck[m.kind] }); if (!item) return;
      const a = this.random() * 6.28, at = W.nearestWalkable(m.x + Math.sin(a) * 1.8, m.z + Math.cos(a) * 1.8, .4); this.drops.push({ id: ++this.uid, to: p.id, x: at.x, z: at.z, coins: 0, gear: item, born: this.time, until: this.time + 90 }); this.tell(p, { t: 'special', b: item.b, r: item.r });
    }
    giveGear(p, at, tier, source, least = 0) { const land = at.zone || at.node?.zone || W.landAt(at.x, at.z)?.id, make = () => GEAR.roll(this.random, tier, p.hero.level, source, '', land); let item = make(); for (let i = 0; i < 30 && item.r < least; i++) item = make(); const a = this.random() * 6.28, spot = W.nearestWalkable(at.x + Math.sin(a) * 1.3, at.z + Math.cos(a) * 1.3, .4); this.drops.push({ id: ++this.uid, to: p.id, x: spot.x, z: spot.z, coins: 0, gear: item, born: this.time, until: this.time + 60 }); }
    // -------------------------------------------------------- treasure and surprises
    // Chests open when you touch them and come back after a while. Everyone close by gets their own loot.
    tickChests(people) {
      for (const c of this.chests) { if (c.back > this.time) continue; const by = people.find(p => this.alive(p) && far(p, c) < 2.5); if (!by) continue; c.back = this.time + 240 + this.random() * 120; this.say('chest', c.x, c.z, { c: c.id, i: by.id }); const t = tiers[c.tier];
        for (const p of people) if (this.alive(p) && far(p, c) < 16) { this.drop(p, c.x, c.z, Math.round(t.coins[1] * (4 + this.random() * 2) * (1 + p.gear.greed)), 'elite'); if (this.random() < .5) this.giveGear(p, c, c.tier, 'elite'); this.mend(p, .25); this.tell(p, { t: 'chest', tier: c.tier }); } }
    }
    // Every few minutes something happens near whoever is out exploring: a golden slime to chase, or a swarm to survive.
    tickEvents(people) {
      if (this.time < this.nextEvent) return; const out = people.filter(p => this.alive(p) && W.wildAt(p.x, p.z, .95) && !W.onWay(p.x, p.z) && this.time - (p.lastHit ?? -9) < 25), p = out[Math.floor(this.random() * out.length)]; if (!p || this.swarm) { this.nextEvent = this.time + 6; return; }
      const zone = W.zoneAt(p.x, p.z), boss = this.monsters.find(m => m.rank === 'boss' && m.node.zone === zone.id); if (boss?.state === 'chase') { this.nextEvent = this.time + 10; return; } this.nextEvent = this.time + 120 + this.random() * 80;
      if (this.random() < .5) { const a = this.random() * 6.28, at = W.nearestWalkable(p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9, 1), m = { id: ++this.uid, summoned: -1, kind: 'golden', node: { zone: zone.id, tier: zone.tier, rank: 'normal', x: at.x, z: at.z } }; this.born(m); m.gone = this.time + 32; this.monsters.push(m); this.say('news', m.x, m.z, { text: 'A golden slime! Catch it!', gold: 1 }); }
      else { const n = 9; this.swarm = { zone: zone.id, left: n, total: n, x: p.x, z: p.z, until: this.time + 75 }; this.say('news', p.x, p.z, { text: 'Monster swarm! Beat all ' + n + '.' }); for (let i = 0; i < n; i++) this.after(.6 + i * .7, () => { const s = this.swarm; if (!s || !p.joined) return; const a = i * 2.4, at = W.nearestWalkable(p.x + Math.sin(a) * 8, p.z + Math.cos(a) * 8, 1); if (W.inTown(at.x, at.z, 2)) { this.swarmLeft({ x: at.x, z: at.z, hitBy: new Map() }); return; } const m = { id: ++this.uid, summoned: -2, swarm: s, kind: roster[zone.id][i % KINDS], node: { zone: zone.id, tier: zone.tier, rank: i === n - 1 ? 'elite' : 'normal', x: at.x, z: at.z } }; this.born(m); m.maxHp = m.hp = Math.round(m.hp * .7); m.state = 'chase'; m.target = p.id; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); }); }
    }
    swarmLeft(m) { const s = this.swarm; if (!s || m.swarm && m.swarm !== s) return; s.left--; this.say('swarm', m.x, m.z, { left: s.left, total: s.total }); if (s.left > 0) return; this.swarm = null; for (const p of this.players.values()) if (this.alive(p) && far(p, m) < 40) { const tier = W.land(s.zone).tier; this.drop(p, m.x, m.z, Math.round(tiers[tier].coins[1] * SWARM.prize * ((p.hero.st >> 13) & 1 ? .45 : 1) * (1 + .1 * (p.hero.relics.greed || 0) + p.gear.greed)), 'boss'); this.tell(p, { t: 'swarm' }); } this.say('news', m.x, m.z, { text: 'Swarm beaten! It rains coins!', gold: 1 }); }
    travel(p, to) {
      if (!this.alive(p)) return; if (this.time - (p.lastHit ?? -10) < 4) return this.tell(p, { t: 'nope', why: 'Not while you are fighting.' }); const zone = W.zones.find(z => z.id === to), road = zone && W.roads.find(r => r.to === to), far1 = zone && road.points.filter(q => Math.hypot(q.x - zone.x, q.z - zone.z) > zone.r * .82).pop(), at = zone ? W.nearestWalkable(far1.x, far1.z, 1) : W.spawn;
      this.say('poof', p.x, p.z, {}); Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, inv: 1.5 }); p.r = p.aim = zone ? Math.atan2(zone.x - at.x, zone.z - at.z) : Math.PI; this.clones = this.clones.filter(c => c.owner !== p.id); this.say('arrive', p.x, p.z, { i: p.id }); this.tell(p, { t: 'moved', aim: p.r, name: zone?.name || W.town.name });
    }
    drop(p, x, z, coins, rank = 'normal') { if (coins < 1) return; coins *= (globalThis.SlimoPace?.coins || 1); const piles = rank === 'boss' ? 9 : rank === 'elite' ? 4 : 1; for (let i = 0; i < piles; i++) { const a = this.random() * 6.28, d = piles > 1 ? 1 + this.random() * 2.4 : .4, at = W.nearestWalkable(x + Math.sin(a) * d, z + Math.cos(a) * d, .3); this.drops.push({ id: ++this.uid, to: p.id, x: at.x, z: at.z, coins: Math.max(1, Math.round(coins / piles)), until: this.time + 40, born: this.time }); } if (this.drops.length > 160) this.drops.splice(0, this.drops.length - 160); }

    // -------------------------------------------------------- hurting players
    wound(p, amount, from, o = {}) { if (from && apart(p, from)) return false; if (from?.rank && from.rank !== 'boss' && !(from.summoned > 0)) amount *= 1 - .4 * young(p.hero);
      if (!this.alive(p) || this.safe(p)) return false;
      if (p.inv > 0 || p.leap) { if (p.dashTime > 0 && .268 - p.dashTime < .154 && p.counterUntil <= this.time) { p.counterUntil = this.time + 1.65; this.emit('perfect', p.x, p.z, { i: p.id, color: p.color }); } return false; }
      if (!o.pure && p.gear.block && this.random() < p.gear.block) { p.inv = .25; this.say('block', p.x, p.z, { i: p.id }); return false; }
      const iron = p.ward > 0 && p.wardUntil > this.time, tough = (1 - .06 * this.has(p, 'skin')) * (p.mega > this.time ? .7 : 1) * (p.beam?.kind === 'roll' ? .5 : 1);
      const n = o.pure ? Math.round(amount) : Math.max(1, Math.round(amount * (.92 + this.random() * .16) * (1 - .05 * (p.hero.relics.shell || 0)) * tough * (1 - GEAR.soak(p.gear.defence, p.hero.level)) * (1 - p.gear.guard) * (1 - taste(p.hero, 'guard')))), dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz) || 1, push = iron ? 0 : o.push ?? 4;
      let left = n; if (iron) { const soak = Math.min(p.ward, n); p.ward -= soak; left = n - soak; this.say('ward', p.x, p.z, { i: p.id, n: Math.round(soak) }); if (p.ward <= 0) this.popWard(p); }
      p.hp = Math.max(0, p.hp - left); p.hit = .27; p.stun = Math.max(p.stun, iron ? 0 : o.stun ?? .08); p.kx += dx / d * push; p.kz += dz / d * push; p.lastHit = this.time; p.grace = this.time + GRACE; if (o.launch && !iron) { p.vy = o.launch; p.air = Math.max(.04, p.air); } p.en = clamp(p.en + 5, 0, 100);
      this.emit('hit', p.x, p.z, { i: p.id, j: 0, color: p.color, nx: dx / d, nz: dz / d, damage: n, source: 'mob', chain: 0, heavy: !!o.launch, height: p.air || 0 });
      const last = tree.gasp.levels[this.has(p, 'gasp') - 1]; if (p.hp <= 0 && last && p.gasp <= this.time) { p.gasp = this.time + last.wait; p.hp = p.maxHp * last.life; p.inv = 1.4; this.blast(p, p.x, p.z, 4.5, 20, { push: 14, stun: .6, heavy: true }); this.say('gasp', p.x, p.z, { i: p.id }); }
      if (p.hp <= 0 && p.hero.cakes > 0) { p.hero.cakes--; p.hp = p.maxHp * .6; p.inv = 2; p.stun = 0; this.blast(p, p.x, p.z, 4, 12, { push: 12, stun: .6, heavy: true }); this.say('gasp', p.x, p.z, { i: p.id }); this.tell(p, { t: 'cake' }); } // The cupcake in your pocket.
      if (p.hp <= 0) { p.respawnAt = this.time + 3.6; p.attack = ''; p.attackTime = 0; p.beam = null; this.emit('ko', p.x, p.z, { i: p.id, j: 0, color: p.color, nx: dx / d, nz: dz / d, source: 'nova', height: p.air || 0 }); }
      return true;
    }

    // -------------------------------------------------------- basic moves against monsters
    emit(type, x, z, data = {}) {
      super.emit(type, x, z, data);
      if (type === 'airSlam' && !this.quiet) { const p = this.players.get(data.i); if (p && this.alive(p)) { this.link(p); this.blast(p, x, z, data.radius || 3, 14 + (data.charge || 0) * 18, { push: 8, lift: 5, stun: .5, heavy: true, basic: true }); } }
    }
    resolve(p) {
      const type = p.attack, due = type && !p.struck && p.duration - p.attackTime + 1e-6 >= p.contactTime; super.resolve(p); if (!due || type === 'spit' || W.inTown(p.x, p.z)) return;
      const third = p.combo === 2, r = (type === 'nova' ? 6.6 : [3.26, 3.45, 3.83][p.combo] + p.gear.reach) + (p.mega > this.time ? 2.4 : 0); let landed = 0;
      for (const m of this.near(p.x, p.z, r)) {
        if (m.air > 1.9 || type === 'slap' && Math.abs(wrap(Math.atan2(m.x - p.x, m.z - p.z) - p.attackAim)) > (third ? 1.15 : 1.02)) continue;
        if (!landed) this.link(p);
        if (this.strike(p, m, type === 'nova' ? 30 : [11, 13, 20][p.combo] + (p.counterUntil > this.time ? 7 : 0), { push: (type === 'nova' || third ? 11 : 5) * (p.gear.fxs.includes('push') ? 2 : 1), slow: p.gear.fxs.includes('frost') ? 1.6 : undefined, lift: type === 'nova' || third ? 5 : 0, stun: third || type === 'nova' ? .5 : .16, heavy: third || type === 'nova', basic: true, slap: type === 'slap' })) { landed++; if (p.gear.fxs.includes('poison') && type === 'slap' && (m.venom || 0) <= this.time) { m.venom = this.time + 2.4; for (const t of [.6, 1.2, 1.8, 2.4]) this.after(t, () => { if (this.alive(p) && m.hp > 0) this.strike(p, m, 4, { el: 'Poison' }); }); } if (p.gear.fxs.includes('burn') && type === 'slap') for (const t of [.45, .9, 1.35]) this.after(t, () => { if (this.alive(p) && m.hp > 0) this.strike(p, m, 3.5, { el: 'Fire' }); }); }
      }
      if (landed && type === 'slap' && p.gear.fxs.includes('leech')) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .01 * Math.min(3, landed));
      if (landed && third && type === 'slap' && p.gear.fxs.includes('cannon')) this.shot(p, p.attackAim, 20, 34, { life: 1, pierce: true, wide: .7, push: 16, lift: 5, stun: .5, heavy: true, look: 'ball' });
      if (landed && type === 'slap' && third) this.setPower(p);
      if (landed && third && type === 'slap' && p.gear.fxs.includes('storm')) { const path = [[+p.x.toFixed(2), +p.z.toFixed(2)]]; for (const m of this.near(p.x, p.z, 8).sort((a, b) => far(a, p) - far(b, p)).slice(0, 3)) { path.push([+m.x.toFixed(2), +m.z.toFixed(2)]); this.strike(p, m, 13, { stun: .2, el: 'Storm' }); } this.say('bolt', p.x, p.z, { i: p.id, path }); }
    }
    // What the land sets do on every third slap. Each one hits where the sword landed.
    setPower(p) {
      const f = p.gear.fxs, x = p.x + Math.sin(p.attackAim) * 2, z = p.z + Math.cos(p.attackAim) * 2;
      if (f.includes('roots')) { this.say('roots', x, z, { i: p.id, r: 4 }); for (const m of this.near(x, z, 4)) this.strike(p, m, 9, { stun: 1.1, slow: 2.4, el: 'Roots' }); }
      if (f.includes('shatter')) { this.say('icenova', x, z, { i: p.id, r: 4 }); for (const m of this.near(x, z, 4)) this.strike(p, m, 11, { freeze: .9, push: 3, el: 'Frost' }); }
      if (f.includes('quake')) { this.say('erupt', x, z, { i: p.id, r: 4.4 }); for (const m of this.near(x, z, 4.4)) { this.strike(p, m, 15, { push: 8, lift: 4, stun: .3, el: 'Fire' }); for (const t of [.5, 1]) this.after(t, () => { if (this.alive(p) && m.hp > 0) this.strike(p, m, 4, { el: 'Fire' }); }); } }
      // The boss sets.
      if (f.includes('knives')) for (let i = -2; i <= 2; i++) this.shot(p, p.attackAim + i * .17, 22, 12, { life: .65, push: 3, stun: .1, look: 'brigand' });
      if (f.includes('sludge')) this.field({ kind: 'acid', owner: p.id, x, z, r: 3, time: 3.2, every: .5, power: 7, slow: 1, el: 'Poison' });
      if (f.includes('souls')) { const list = this.near(p.x, p.z, 13).sort((a, b) => far(a, p) - far(b, p)).slice(0, 3); for (const m of list) { this.shot(p, Math.atan2(m.x - p.x, m.z - p.z), 17, 15, { life: .9, push: 2, stun: .15, look: 'necromancer' }); this.mend(p, .008); } }
      if (f.includes('volley')) for (let i = 0; i < 3; i++) { const d = 2.4 + i * 1.9, vx = p.x + Math.sin(p.attackAim) * d, vz = p.z + Math.cos(p.attackAim) * d, t = .22 + i * .13; this.say('warn', vx, vz, { r: 2.1, t, ally: 2 }); this.after(t, () => { if (!this.alive(p)) return; this.blast(p, vx, vz, 2.1, 16, { push: 7, lift: 3, stun: .3, el: 'Fire' }); this.say('boom', vx, vz, { i: p.id, key: 'shell', r: 2.1 }); }); }
      if (f.includes('voidburst')) for (let i = 0; i < 10; i++) this.shot(p, i / 10 * 6.283, 15, 13, { life: .6, push: 4, stun: .12, look: 'mage' });
      if (f.includes('lane')) { const a = p.attackAim, hit = new Set(); for (let i = 0; i < 6; i++) { const qx = p.x + Math.sin(a) * (1.8 + i * 1.5), qz = p.z + Math.cos(a) * (1.8 + i * 1.5); this.after(.05 * i, () => { if (!this.alive(p)) return; this.say('split', qx, qz, { i: p.id, a: +a.toFixed(2), n: i }); for (const m of this.near(qx, qz, 1.8)) if (!hit.has(m.id)) { hit.add(m.id); this.strike(p, m, 22, { push: 6, lift: 4, stun: .4, heavy: true, el: 'Fire' }); } }); } }
      if (f.includes('court') && this.clones.filter(c => c.owner === p.id).length < 4) { const at = W.nearestWalkable(x, z, .5); this.clones.push({ id: ++this.uid, owner: p.id, x: at.x, z: at.z, r: p.r, i: this.uid % 4, n: 4, next: this.time + .3, until: this.time + 6, power: 11, kx: 0, kz: 0 }); }
      if (f.includes('stars')) { const list = this.near(p.x, p.z, 13).sort((a, b) => far(a, p) - far(b, p)); for (let i = 0; i < 3; i++) { const m = list[i % Math.max(1, list.length)], a = m ? Math.atan2(m.x - p.x, m.z - p.z) + (list.length > i ? 0 : (i - 1) * .25) : p.attackAim + (i - 1) * .4; this.shot(p, a, 21, 13, { life: .8, push: 3, stun: .12, look: 'star' }); } }
    }
    tickBullets(dt) {
      const before = new Map(this.bullets.map(q => [q, { x: q.x, z: q.z }]));
      for (const q of this.bullets) if (q.charged && !W.inTown(q.x, q.z)) { const m = this.near(q.x, q.z, 16).sort((a, b) => far(a, q) - far(b, q))[0]; if (m) { const a = Math.atan2(q.vx, q.vz), v = Math.hypot(q.vx, q.vz), t = a + clamp(wrap(Math.atan2(m.x - q.x, m.z - q.z) - a), -4 * dt, 4 * dt); q.vx = Math.sin(t) * v; q.vz = Math.cos(t) * v; } }
      super.tickBullets(dt);
      for (const [q, from] of before) {
        const p = this.players.get(q.owner); if (!this.alive(p) || q.spent) continue; q.seen ||= new Set();
        for (const m of this.monsters) { if (m.hp <= 0 || q.seen.has(m.id) || Math.abs(m.air + m.size * .6 - (q.y ?? .83)) > (m.size > 6 ? m.size * .7 : 1.6) || segmentCircle(from.x, from.z, q.x, q.z, m.x, m.z, m.size * .9 + .35) === Infinity) continue; q.seen.add(m.id); this.link(p); this.strike(p, m, (q.damage || 11) * (q.charged ? 1.9 : 1), { push: 4, stun: .12, basic: true, heavy: q.charged, spit: true }); this.emit('splat', m.x, m.z, { i: p.id, color: q.color }); if (!q.charged) { q.life = 0; q.spent = true; break; } }
      }
      this.bullets = this.bullets.filter(q => q.life > 0);
    }

    // Getting hit does not eat your dodge: for a tenth of a second afterwards Dodge and Jump still work.
    startMove(p, name) {
      if (p.leap || p.beam) return false;
      if ((name === 'dash' || name === 'jump') && this.time <= (p.grace || 0) && p.hp > 0) { p.stun = 0; if (name === 'jump' && p.air < .6) { p.air = 0; p.vy = 0; } }
      return super.startMove(p, name);
    }
    retry(p) {
      super.retry(p); const q = p.waiting; if (!q) return;
      if (q.until + 1e-6 < this.time || !this.alive(p) || this.useSkill(p, q.key, q.to, true).ok) p.waiting = null;
    }

    // -------------------------------------------------------- skills
    // Pressed a moment too early, a skill waits like any other move.
    useSkill(p, key, to, again) {
      const r = this.castSkill(p, key, to); if (r.ok) p.waiting = null; else if (!again && !r.why && this.active(p) && (p.cool[key] || 0) - this.time < BUFFER) p.waiting = { key, to, until: this.time + BUFFER }; return r;
    }
    // Auto skills: used by themselves while you fight. Fighting means that a monster is after you, or that you hit it. Never a monster that does
    // not know about you, never in town, and never in the middle of a slap: that one is finished first. One after the other, so each can be seen.
    tickAuto(p) {
      if (this.time < (p.autoAt || 0)) return; p.autoAt = this.time + .1; if (!this.alive(p) || !this.active(p) || p.boat || p.waiting || p.leap || p.beam || p.dashTime > 0 || W.inTown(p.x, p.z)) { p.autoFrom = 0; return; }
      const foes = this.near(p.x, p.z, 16).filter(m => m.hp > 0 && m.state !== 'return' && (m.state === 'chase' || m.hitBy?.has(p.id))).sort((a, b) => far(a, p) - far(b, p)), m = foes[0]; if (!m) { p.autoFrom = 0; return; } const d = far(m, p);
      if (p.autoOf !== p.hero) { p.autoOf = p.hero; p.autoList = AUTO.list(p.hero, skills); } const key = AUTO.next(p.autoList, id => !FAR?.refuse(p, id, tree) && (p.cool[id] || 0) <= this.time && d <= Math.max(skills[id].range || 0, 5.5) + (m.size || 1) * .5); if (!key) { p.autoFrom = 0; return; } p.autoFrom ||= this.time; if (p.attack && this.time - p.autoFrom < .7) return;
      const r = this.castSkill(p, key, { x: m.x, z: m.z }); if (r.ok) { p.autoFrom = 0; p.autoAt = this.time + .55; } else p.autoAt = this.time + .25;
    }
    castSkill(p, key, to) {
      const it = skills[key], rank = p.hero.skills[key]; if (!it || !rank) return { ok: false, why: 'You have not learned that yet.' }; { const no = FAR?.refuse(p, key, tree); if (no) return { ok: false, why: no }; }
      if (!this.active(p) || p.stun > .05 || p.leap || p.beam || p.suplex) return { ok: false, why: '' };
      if ((p.cool[key] || 0) > this.time) return { ok: false, why: '' };
      const L = it.levels[rank - 1], aim = p.aim || 0, reach = it.range || 0; let tx = Number.isFinite(to?.x) ? to.x : p.x + Math.sin(aim) * reach * .7, tz = Number.isFinite(to?.z) ? to.z : p.z + Math.cos(aim) * reach * .7, d = Math.hypot(tx - p.x, tz - p.z);
      if (d > reach && reach) { tx = p.x + (tx - p.x) / d * reach; tz = p.z + (tz - p.z) / d * reach; d = reach; } const face = d > .6 ? Math.atan2(tx - p.x, tz - p.z) : aim;
      const wait = it.cooldown * (1 - .05 * (p.hero.relics.haste || 0)) * (1 - .06 * this.has(p, 'quick')) * (1 - p.gear.haste) * (1 - taste(p.hero, 'haste')); p.cool[key] = this.time + wait; p.attack = ''; p.attackTime = 0; p.r = p.aim = face;
      const f = p.flow, pair = this.time - f.at <= COMBO_WINDOW + .3 ? combos[f.last + '>' + key] : null; this.link(p); f.last = key; f.at = this.time; if (pair) this.arm(p, key, pair, face);
      this.say('cast', p.x, p.z, { i: p.id, key, rank, aim: +face.toFixed(3), tx: +tx.toFixed(2), tz: +tz.toFixed(2), r: L.r || 0 }); this[key](p, L, { x: tx, z: tz, aim: face }); this.tell(p, { t: 'cool', key, wait: +(p.cool[key] - this.time).toFixed(2) }); return { ok: true };
    }
    // A finisher belongs to its own skill, so using a third skill cannot cancel it. If the skill hits nobody, the
    // finisher still goes off on the nearest enemy, or in front of you.
    arm(p, key, pair, face) {
      const f = { key, ...pair }; p.finishers.set(key, f);
      this.after({ drain: .1, wave: .95, spin: 1.1, blades: .1, tempest: .1, heartnova: .6, titansword: 1.1, meteor: 1.1, ...ASC.WAIT, ...FAR?.WAIT }[key] ?? 1.2, () => {
        if (p.finishers.get(key) !== f) return; if (!this.alive(p)) { p.finishers.delete(key); return; }
        const m = this.near(p.x, p.z, 9).sort((a, b) => far(a, p) - far(b, p))[0]; this.impact(p, key, m ? m.x : p.x + Math.sin(face) * 3, m ? m.z : p.z + Math.cos(face) * 3);
      });
    }
    // Where a skill lands. A waiting combo finisher goes off here.
    impact(p, key, x, z) {
      const f = p.finishers.get(key); if (!f) return; p.finishers.delete(key); if (p.flow.last === key) p.flow.last = '';
      const n = this.blast(p, x, z, f.r, f.power, { push: 13, lift: 6, stun: .7, heavy: true }); this.say('combo', x, z, { i: p.id, key, name: f.name, r: f.r, color: f.color, hit: n });
      if (n) { p.bonusUntil = this.time + 3; const tier = this.near(x, z, f.r + 2)[0]?.tier || 1; this.drop(p, x, z, Math.round(tiers[tier].coins[0] * f.coins)); this.tell(p, { t: 'combo', name: f.name }); }
    }
    lasso(p, L, to) {
      const sx = Math.sin(to.aim), cz = Math.cos(to.aim), line = this.near(p.x, p.z, 11.5).map(m => ({ m, along: (m.x - p.x) * sx + (m.z - p.z) * cz, off: Math.abs((m.x - p.x) * cz - (m.z - p.z) * sx) })).filter(q => q.along > 0 && q.off < 1.5 + q.m.size * .7).sort((a, b) => a.along - b.along).slice(0, L.n), ends = line.map(q => [+q.m.x.toFixed(2), +q.m.z.toFixed(2)]);
      this.say('lasso', p.x, p.z, { i: p.id, ends: ends.length ? ends : [[+(p.x + sx * 9).toFixed(2), +(p.z + cz * 9).toFixed(2)]] });
      for (const { m } of line) { const d = far(m, p) || 1; if (this.strike(p, m, L.power, { stun: .7, slow: 2, heavy: true, el: 'Sticky' }) && m.hp > 0 && m.rank !== 'boss') { const v = Math.max(0, d - 2.2) * 7.4; m.kx = (p.x - m.x) / d * v; m.kz = (p.z - m.z) / d * v; } }
      if (line[0]?.m.rank === 'boss') { const m = line[0].m, d = far(m, p) || 1, end = W.nearestWalkable(m.x + (p.x - m.x) / d * (m.size + 1.6), m.z + (p.z - m.z) / d * (m.size + 1.6), .9); p.leap = { x0: p.x, z0: p.z, x1: end.x, z1: end.z, t: 0, time: .28, high: .8 }; } // Too heavy to pull, so it pulls you.
    }
    wreck(p, L) { p.beam = { kind: 'roll', t: 0, time: L.time, power: L.power, seen: new Map(), first: true }; }
    mega(p, L) { p.mega = this.time + L.time; p.stomp = this.time + .4; p.megaLevel = L; this.blast(p, p.x, p.z, 4.5, L.power * 1.5, { push: 14, lift: 4, stun: .6, heavy: true, el: 'Force' }); this.say('boom', p.x, p.z, { i: p.id, key: 'mega', r: 4.5 }); }
    minime(p, L) { this.clones = this.clones.filter(c => c.owner !== p.id); for (let i = 0; i < L.n; i++) { const a = p.r + (i - (L.n - 1) / 2) * .8, at = W.nearestWalkable(p.x + Math.sin(a) * 1.8, p.z + Math.cos(a) * 1.8, .5); this.clones.push({ id: ++this.uid, owner: p.id, x: at.x, z: at.z, r: p.r, i, n: L.n, next: this.time + .4 + i * .15, until: this.time + L.time, power: L.power, kx: 0, kz: 0 }); } }
    spin(p, L) { for (let i = 0; i < L.n; i++) this.after(.02 + i * .3, () => { if (!this.alive(p)) return; this.say('whirl', p.x, p.z, { i: p.id, r: L.r }); this.blast(p, p.x, p.z, L.r, L.power, { push: i === L.n - 1 ? 11 : 1, lift: i === L.n - 1 ? 4 : 0, stun: .25, heavy: i === L.n - 1, el: 'Blade' }); if (i === L.n - 1) this.impact(p, 'spin', p.x, p.z); }); }
    wave(p, L, to) { let first = true; for (let i = 0; i < L.n; i++) this.shot(p, to.aim + (i - (L.n - 1) / 2) * .24, 19, L.power, { life: .85, pierce: true, wide: .95, push: 8, stun: .2, heavy: true, look: 'wave', hit: m => { if (first) { first = false; this.impact(p, 'wave', m.x, m.z); } } }); }
    blades(p, L) { p.blades = { until: this.time + L.time, n: L.n, power: L.power, seen: new Map() }; this.impact(p, 'blades', p.x, p.z); }
    titansword(p, L, to) { const m = this.near(to.x, to.z, 5).sort((a, b) => b.hp - a.hp)[0], x = m ? m.x : to.x, z = m ? m.z : to.z; this.say('bigsword', x, z, { i: p.id, r: L.r, t: .8 }); this.after(.8, () => { if (!this.alive(p)) return; this.blast(p, x, z, L.r, L.power, { push: 16, lift: 8, stun: 1, heavy: true, el: 'Blade' }); this.say('boom', x, z, { i: p.id, key: 'titansword', r: L.r }); this.impact(p, 'titansword', x, z); }); }
    drain(p, L, to) {
      const list = this.near(p.x, p.z, 11.5).sort((a, b) => far(a, to) - far(b, to)).slice(0, L.n); this.say('drain', p.x, p.z, { i: p.id, ends: list.map(m => [+m.x.toFixed(2), +m.z.toFixed(2)]) }); if (!list.length) p.cool.drain = Math.min(p.cool.drain, this.time + 2);
      for (const m of list) if (this.strike(p, m, L.power, { slow: 1.6, stun: .3, heavy: true, el: 'Heart' })) this.mend(p, L.heal); if (list[0]) this.impact(p, 'drain', list[0].x, list[0].z);
    }
    mend(p, share) { if (this.alive(p)) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * share); }
    bubble(p, L) { p.ward = p.maxHp * L.shield; p.wardUntil = this.time + L.time; p.wardL = L; this.say('iron', p.x, p.z, { i: p.id, t: L.time }); this.impact(p, 'bubble', p.x, p.z); }
    popWard(p) { const L = p.wardL; p.ward = 0; p.wardUntil = 0; if (!L || !this.alive(p)) return; p.wardL = null; this.blast(p, p.x, p.z, L.r, L.power, { push: 14, lift: 5, stun: .5, heavy: true, el: 'Heart' }); this.say('boom', p.x, p.z, { i: p.id, key: 'bubble', r: L.r }); }
    garden(p, L) { this.field({ kind: 'garden', owner: p.id, x: p.x, z: p.z, r: L.r, time: L.time, every: .5, power: L.power, slow: 1, heal: L.heal, el: 'Heart' }); }
    heartnova(p, L) { this.say('heartnova', p.x, p.z, { i: p.id, r: L.r }); this.mend(p, L.heal); this.after(.35, () => { if (!this.alive(p)) return; this.blast(p, p.x, p.z, L.r, p.maxHp * L.share / this.might(p) ** .5, { push: 18, lift: 7, stun: .9, heavy: true, el: 'Heart' }); this.say('boom', p.x, p.z, { i: p.id, key: 'heartnova', r: L.r }); this.impact(p, 'heartnova', p.x, p.z); }); }
    chain(p, L, to) {
      let at = p, spot = to; const path = [[+p.x.toFixed(2), +p.z.toFixed(2)]], used = new Set(); for (let j = 0; j < L.jumps; j++) { const m = this.near(spot.x, spot.z, j ? 7.5 : 7).filter(q => !used.has(q.id)).sort((a, b) => far(a, spot) - far(b, spot))[0]; if (!m) break; used.add(m.id); at = spot = { x: m.x, z: m.z }; path.push([+m.x.toFixed(2), +m.z.toFixed(2)]); this.after(.06 * j, () => { this.strike(p, m, L.power, { push: 3, stun: .3, heavy: !j, el: 'Storm' }); if (!j) this.impact(p, 'chain', m.x, m.z); }); }
      if (path.length < 2) path.push([+to.x.toFixed(2), +to.z.toFixed(2)]); this.say('bolt', p.x, p.z, { i: p.id, path }); void at;
    }
    frost(p, L, to) { const s = Math.sin(to.aim), c = Math.cos(to.aim), hit = new Set(); let first = true; for (let i = 0; i < L.n; i++) { const x = p.x + s * (1.8 + i * 1.5), z = p.z + c * (1.8 + i * 1.5); this.after(.05 * i, () => { if (!this.alive(p)) return; this.say('ice', x, z, { i: p.id, a: +to.aim.toFixed(2), n: i }); for (const m of this.near(x, z, 1.9)) { if (hit.has(m.id)) continue; hit.add(m.id); this.strike(p, m, L.power, { lift: 3, freeze: L.freeze, heavy: true, el: 'Ice' }); if (first) { first = false; this.impact(p, 'frost', m.x, m.z); } } }); } }
    meteor(p, L, to) { const list = this.near(to.x, to.z, 11).sort((a, b) => far(a, to) - far(b, to)); for (let i = 0; i < L.n; i++) { const m = list[i % Math.max(1, list.length)], again = m ? Math.floor(i / list.length) : i, a = i * 2.4, d = again ? 2.6 : 0, x = (m || to).x + Math.sin(a) * d, z = (m || to).z + Math.cos(a) * d, start = .02 + i * .2; this.after(start, () => { if (!this.alive(p)) return; this.say('rock9', x, z, { i: p.id, a: +(to.aim || 0).toFixed(2), r: L.r, t: .8, n: i }); this.after(.8, () => { if (!this.alive(p)) return; this.blast(p, x, z, L.r, L.power, { push: 10, lift: 6, stun: .7, heavy: true, el: 'Fire' }); this.say('boom', x, z, { i: p.id, key: 'meteor', r: L.r }); if (!i) this.impact(p, 'meteor', x, z); }); }); } }
    tempest(p, L) { p.storm = this.time + L.time; p.stormL = L; p.stormNext = this.time; this.impact(p, 'tempest', p.x, p.z); }
    after(t, run) { if (this.later.length < 120) this.later.push({ at: this.time + t, run }); }
    field(f) { this.fields.push({ id: ++this.uid, age: 0, beat: 0, ...f }); if (this.fields.length > 40) this.fields.shift(); }
    shot(from, aim, speed, power, o = {}) { if (this.shots.length < 130) this.shots.push({ id: ++this.uid, x: from.x + Math.sin(aim) * .9, z: from.z + Math.cos(aim) * .9, vx: Math.sin(aim) * speed, vz: Math.cos(aim) * speed, power, owner: from.id, foe: !from.joined, life: 1.6, seen: new Set(), look: 'orb', ...o }); }

    // -------------------------------------------------------- one step of the world
    tick(dt, now = Date.now()) {
      dt = clamp(dt, 0, .05); if (!dt) return; super.tick(dt, now);
      for (const p of this.players.values()) if (p.joined) { this.tickHero(p, dt); if (p.hero.auto) this.tickAuto(p); }
      const due = this.later.filter(q => q.at <= this.time); this.later = this.later.filter(q => q.at > this.time); for (const q of due) q.run(); // Taken out first, because running one may add another.
      this.tickFields(dt); this.tickShots(dt); this.tickClones(dt); this.tickMonsters(dt); this.tickDrops(dt); const people = [...this.players.values()].filter(p => p.joined); this.tickChests(people); this.tickEvents(people); if (this.swarm && this.time > this.swarm.until) { this.swarm = null; this.monsters = this.monsters.filter(m => !m.swarm); }
    }
    tickHero(p, dt) {
      if (!this.alive(p)) { p.leap = p.beam = null; return; }
      // Whose island is gone cannot stand on it: whoever wakes up there, lands there or goes ashore there is in Saffra. A boat is only turned back.
      if (p.hero.tale && globalThis.SlimoTale.broken({ s: p.hero.tale }) && !p.jet) { const wet = W.sea.atSea(p.x, p.z), I1 = globalThis.SlimoIsles; if (wet && (p.boat || p.out)) p.wet = { x: p.x, z: p.z, at: this.time }; else if (Math.abs(p.x) < 640 && Math.abs(p.z) < 640 && !I1.isleAt(p.x, p.z, 0)) { if (p.wet && this.time - p.wet.at < 3) { const l = Math.hypot(p.wet.x, p.wet.z) || 1; Object.assign(p, { x: p.wet.x + p.wet.x / l * 6, z: p.wet.z + p.wet.z / l * 6, vx: 0, vz: 0, boat: true }); if (this.time > (p.toldGone || 0)) { p.toldGone = this.time + 8; this.tell(p, { t: 'nope', why: 'There is nothing left to land on.' }); } } else { const q = I1.all.find(o => o.id === 'saffra').landing, at = W.nearestWalkable(q.x, q.z, 1); Object.assign(p, { x: at.x, z: at.z, vx: 0, vz: 0, kx: 0, kz: 0, air: 0, vy: 0, boat: false, inv: 2 }); this.tell(p, { t: 'moved', aim: p.r || 0, name: 'Saffra' }); } } }
      if (p.hero.drink && !W.inTown(p.x, p.z)) { const heal = taste(p.hero, 'regen'), zap = taste(p.hero, 'zap'); if (heal && p.hp < p.maxHp) this.mend(p, heal * dt, true); if (zap) p.en = clamp(p.en + zap * dt, 0, 100); }
      const L = p.leap;
      if (L) { L.t += dt; const t = Math.min(1, L.t / L.time); p.x = L.x0 + (L.x1 - L.x0) * t; p.z = L.z0 + (L.z1 - L.z0) * t; p.air = L.high ? Math.sin(t * Math.PI) * L.high : 0; p.vy = p.vx = p.vz = p.kx = p.kz = 0; L.pass?.(); if (t >= 1) { p.leap = null; p.air = 0; L.done?.(); } }
      const b = p.beam;
      if (b) { // Rolling. Walls turn you along them.
        b.t += dt; p.stun = 0; p.vx = p.vz = p.kx = p.kz = 0; p.r = p.aim; for (const turn of [0, .5, -.5, 1, -1]) { const x = p.x + Math.sin(p.aim + turn) * 15 * dt, z = p.z + Math.cos(p.aim + turn) * 15 * dt; if (W.isPositionWalkable(x, z, .85)) { p.x = x; p.z = z; break; } }
        for (const m of this.near(p.x, p.z, 2.7)) if ((b.seen.get(m.id) ?? -9) < this.time - .55) { b.seen.set(m.id, this.time); this.strike(p, m, b.power, { push: 15, lift: 7, stun: .6, heavy: true, el: 'Force' }); this.say('rollhit', m.x, m.z, { i: p.id }); if (b.first) { b.first = false; this.impact(p, 'wreck', m.x, m.z); } }
      }
      if (b && b.t >= b.time) { p.beam = null; this.blast(p, p.x, p.z, 5, b.power * 1.6, { push: 14, lift: 8, stun: .7, heavy: true, el: 'Force' }); this.say('boom', p.x, p.z, { i: p.id, key: 'wreck', r: 5 }); }
      if (p.ward > 0 && p.wardUntil <= this.time) this.popWard(p);
      const q = p.blades; if (q) { if (q.until <= this.time) p.blades = null; else for (const m of this.near(p.x, p.z, 3.1)) if ((q.seen.get(m.id) ?? -9) < this.time - Math.max(.22, 1.3 / q.n)) { q.seen.set(m.id, this.time); this.strike(p, m, q.power, { push: 2, el: 'Blade' }); } }
      if (p.storm > this.time && this.time >= p.stormNext) { p.stormNext = this.time + p.stormL.every; const near = this.near(p.x, p.z, 11), m = near[Math.floor(this.random() * near.length)], a = this.random() * 6.28, x = m ? m.x : p.x + Math.sin(a) * 5, z = m ? m.z : p.z + Math.cos(a) * 5; this.say('sky', x, z, { i: p.id, big: 1 }); if (m) this.blast(p, x, z, 2.8, p.stormL.power, { push: 3, stun: .35, heavy: true, el: 'Storm' }); }
      if (p.mega > this.time && this.time >= p.stomp) { p.stomp = this.time + .55; const moved = Math.hypot(p.x - (p.lastStep?.x ?? p.x), p.z - (p.lastStep?.z ?? p.z)); p.lastStep = { x: p.x, z: p.z }; if (moved > .8) { this.blast(p, p.x, p.z, 5.4, p.megaLevel.power, { push: 4, stun: .2, el: 'Force' }); this.say('quake', p.x, p.z, { r: 5.4, ally: 1 }); } }
    }
    tickFields(dt) {
      for (const f of this.fields) {
        f.age += dt; const p = this.players.get(f.owner); if (!p) { f.age = 99; continue; }
        const on = f.on && this.monsters.find(m => m.id === f.on); if (on?.hp > 0) { f.x = on.x; f.z = on.z; }
        if (f.heal) for (const q of this.players.values()) if (this.alive(q) && far(q, f) < f.r) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * f.heal * dt);
        if (f.power && f.age >= f.beat) { f.beat += f.every; for (const m of this.near(f.x, f.z, f.r)) if ((m.oil || 0) <= this.time) { m.oil = this.time + f.every - .02; this.strike(p, m, f.power, { slow: f.slow, el: f.el || 'Sticky' }); } } // Puddles overlap, so each enemy burns once per beat.
        if (f.age >= f.time && this.alive(p)) f.end?.(f);
      }
      this.fields = this.fields.filter(f => f.age < f.time);
    }
    tickShots(dt) {
      for (const q of this.shots) {
        const x = q.x, z = q.z; q.x += q.vx * dt; q.z += q.vz * dt; q.life -= dt; if (q.life <= 0) continue;
        if (!q.through && W.coverNear(q.x, q.z, 2).some(c => c.height > 1 && segmentCircle(x, z, q.x, q.z, c.x, c.z, c.r) !== Infinity) || q.foe && W.inTown(q.x, q.z)) { q.life = 0; continue; }
        if (q.foe) { for (const p of this.players.values()) if (this.alive(p) && p.air < 1.2 && segmentCircle(x, z, q.x, q.z, p.x, p.z, .95) !== Infinity) { this.wound(p, q.power, { x: q.x - q.vx, z: q.z - q.vz }, { push: 3 }); q.life = 0; break; } }
        else { const p = this.players.get(q.owner); for (const m of this.monsters) if (p && m.hp > 0 && m.state !== 'return' && !q.seen.has(m.id) && segmentCircle(x, z, q.x, q.z, m.x, m.z, m.size * .9 + .3 + (q.wide || 0)) !== Infinity) { q.seen.add(m.id); this.strike(p, m, q.power, { push: q.push || 0, stun: q.stun ?? .1, lift: q.lift, heavy: q.heavy, pal: q.pal }); if (q.hit && m.hp > 0) q.hit(m); if (!q.pierce) { q.life = 0; break; } } }
      }
      this.shots = this.shots.filter(q => q.life > 0);
    }
    // Little slimes: chase what is near their owner, bite, and come back.
    tickClones(dt) {
      for (const c of this.clones) {
        const p = this.players.get(c.owner); if (!p?.joined) { c.until = 0; continue; } if (far(p, c) > 26) { const at = W.nearestWalkable(p.x, p.z, .5); c.x = at.x; c.z = at.z; }
        const m = this.near(p.x, p.z, 13).sort((a, b) => far(a, c) - far(b, c))[0], a = this.time * .6 + c.i / c.n * 6.28, tx = m ? m.x : p.x + Math.sin(a) * 2.3, tz = m ? m.z : p.z + Math.cos(a) * 2.3, d = Math.hypot(tx - c.x, tz - c.z), stop = m ? m.size + .7 : .3;
        if (d > stop) { const v = Math.min(8.5 * dt, d - stop), x = c.x + (tx - c.x) / d * v, z = c.z + (tz - c.z) / d * v; if (W.isPositionWalkable(x, z, .3)) { c.x = x; c.z = z; } c.r = Math.atan2(tx - c.x, tz - c.z); }
        if (m && d < stop + .5 && this.time >= c.next) { c.next = this.time + .7; if (c.sort) this.strike(p, m, c.power, { x: c.x, z: c.z, push: 2, pal: true, el: 'Buddy' }); else for (const o of this.near(m.x, m.z, 1.7)) this.strike(p, o, c.power, { x: c.x, z: c.z, push: 3, lift: 2, stun: .15, pal: true, el: 'Buddy' }); this.say('nibble', c.x, c.z, { c: c.id }); }
      }
      for (const a of this.clones) for (const b of this.clones) if (a !== b) { const d = far(a, b); if (d < 1 && d > .01) { a.x += (a.x - b.x) / d * (1 - d) * .3; a.z += (a.z - b.z) / d * (1 - d) * .3; } }
      this.clones = this.clones.filter(c => { if (c.until > this.time) return true; this.say('poof', c.x, c.z, { c: c.id }); return false; });
    }
    tickDrops(dt) {
      this.drops = this.drops.filter(d => {
        const p = this.players.get(d.to); if (!p || d.until < this.time) return false; if (!this.alive(p) || this.time - d.born < .45) return true; const gap = far(p, d);
        const reach = (p.hero.pet ? 13 : 5) + taste(p.hero, 'reach'); if (gap < reach) { const pull = (9 + (reach - gap) * 3) * dt; d.x += (p.x - d.x) / (gap || 1) * Math.min(pull, gap); d.z += (p.z - d.z) / (gap || 1) * Math.min(pull, gap); } if (far(p, d) < 1) { this.tell(p, d.gear ? { t: 'gear', item: d.gear } : { t: 'loot', coins: d.coins }); return false; } return true;
      });
    }

    // -------------------------------------------------------- monster minds
    tickMonsters(dt) {
      const people = [...this.players.values()].filter(p => p.joined);
      if ((this.suited || 0) <= this.time) { this.suited = this.time + 2; for (const m of this.monsters) if (m.hp > 0 && m.state === 'idle' && !m.summoned) this.suit(m); }
      for (const m of [...this.monsters]) {
        if (m.hp <= 0) { if (!m.summoned && this.time - m.deadAt > ranks[m.rank].back && !people.some(p => far(p, m.node) < 7)) { this.born(m); this.say('mborn', m.x, m.z, { m: m.id }); } continue; }
        let close = Infinity; for (const p of people) close = Math.min(close, far(p, m)); if (close > (m.post !== undefined ? 140 /* a camp is long */ : kinds[m.kind].vast || 62) && !m.raid) { if (m.summoned) this.monsters = this.monsters.filter(o => o !== m); else if (m.state !== 'idle' || m.hp < m.maxHp) { const keep = m.deadAt; this.born(m); m.deadAt = keep; } continue; } // Nobody near: asleep and healed.
        for (const k of ['stun', 'frozen', 'slow', 'flash']) if (m[k] > 0) m[k] = Math.max(0, m[k] - dt);
        m.x += m.kx * dt; m.z += m.kz * dt; const drag = Math.exp(-dt * 7); m.kx *= drag; m.kz *= drag; if (m.air > 0 || m.vy > 0) { m.vy -= 18 * dt; m.air = Math.max(0, m.air + m.vy * dt); if (!m.air) m.vy = 0; }
        if (m.frozen <= 0 && m.stun <= 0) this.act(m, dt, people); this.settle(m);
      }
      this.bump(people);
      const awake = this.monsters.filter(m => m.hp > 0 && !m.under && people.some(p => Math.abs(p.x - m.x) < 64 && Math.abs(p.z - m.z) < 64)); // Only those someone could see.
      for (let i = 0; i < awake.length; i++) for (let j = i + 1; j < awake.length; j++) { const a = awake[i], b = awake[j]; const dx = b.x - a.x, dz = b.z - a.z, min = (a.size + b.size) * .85; if (Math.abs(dx) > min || Math.abs(dz) > min) continue; const d = Math.hypot(dx, dz); if (d < min) { const s = (min - d) * .5, nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, wa = a.rank === 'boss' ? .1 : 1, wb = b.rank === 'boss' ? .1 : 1; a.x -= nx * s * wa; a.z -= nz * s * wa; b.x += nx * s * wb; b.z += nz * s * wb; } }
    }
    // Bodies are solid. Small monsters give way to you, big ones push you out.
    bump(people) {
      for (const p of people) { if (!this.alive(p) || p.leap || p.air > 1.2) continue;
        for (const m of this.monsters) { if (m.hp <= 0 || m.under || m.state === 'return' || m.air > 1 || m.lost > this.time /* not here: in the air, under the ice */) continue; const dx = m.x - p.x, dz = m.z - p.z, min = m.size * (m.size > 20 ? .45 : .95) + .8; if (Math.abs(dx) > min || Math.abs(dz) > min) continue; const d = Math.hypot(dx, dz); if (d >= min) continue; const nx = d > .01 ? dx / d : Math.sin(p.r || 0), nz = d > .01 ? dz / d : Math.cos(p.r || 0), gap = min - d, mine = { normal: .15, elite: .6, boss: 1 }[m.rank]; m.x += nx * gap * (1 - mine); m.z += nz * gap * (1 - mine); if (W.isPositionWalkable(p.x - nx * gap * mine, p.z - nz * gap * mine, .7)) { p.x -= nx * gap * mine; p.z -= nz * gap * mine; } } }
    }
    settle(m) { // Never inside a wall, in the water, or in town.
      if (!W.castle.hold(m, Math.min(2, m.size || 1))) W.sea.keep(m, 2); m.blocked = false;
      for (const c of W.coverNear(m.x, m.z, 3)) { const dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz), min = c.r + m.size * .72; if (d < min) { m.x = c.x + (d > .001 ? dx / d : 1) * min; m.z = c.z + (d > .001 ? dz / d : 0) * min; m.blocked = true; } }
      const t = Math.max(Math.abs(m.x), Math.abs(m.z)), edge = W.town.half + 1.5 + m.size; if (t < edge) { if (Math.abs(m.x) > Math.abs(m.z)) m.x = edge * Math.sign(m.x || 1); else m.z = edge * Math.sign(m.z || 1); }
    }
    walk(m, x, z, speed, dt) {
      const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d < .15) return d; const v = speed * (m.slow > 0 ? .55 : 1);
      m.stuck = m.blocked ? m.stuck + dt : Math.max(0, m.stuck - dt * .5); if (m.stuck > 1.6) { m.stuck = 0; m.side *= -1; } const around = m.stuck > .15 ? 1.1 * m.side : 0, a = Math.atan2(dx, dz) + around; // Slides round whatever is in the way.
      m.x += Math.sin(a) * v * dt; m.z += Math.cos(a) * v * dt; m.r += wrap(a - m.r) * Math.min(1, dt * 9); return d;
    }
    act(m, dt, people) {
      const k = kinds[m.kind], R = ranks[m.rank], home = far(m, m.node);
      if (k.move === 'flee') { const p = people.filter(q => this.alive(q)).sort((a, b) => far(a, m) - far(b, m))[0], d = p ? far(p, m) : 99; if (this.time > m.gone) { this.say('poof', m.x, m.z, {}); this.say('news', m.x, m.z, { text: 'The golden slime got away.' }); this.monsters = this.monsters.filter(o => o !== m); return; } m.state = 'chase'; if (d < 13) { const a = Math.atan2(m.x - p.x, m.z - p.z) + Math.sin(this.time * 1.7 + m.id) * .9, back = home > 24 ? Math.atan2(m.node.x - m.x, m.node.z - m.z) : a; this.walk(m, m.x + Math.sin(back) * 3, m.z + Math.cos(back) * 3, m.speed * (d < 5 ? 1.08 : .8) * (this.time % 7 < 1.6 ? .45 : 1), dt); } return; }
      if (m.state === 'return') { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * .22 * dt); if (this.walk(m, m.node.x, m.node.z, m.speed * 1.9, dt) < 1.2) { m.state = 'idle'; m.hp = m.maxHp; m.phase = 0; m.hitBy.clear(); if (m.rank === 'boss') this.monsters = this.monsters.filter(o => o.summoned !== m.id); } return; }
      const wakes = p => this.alive(p) && !W.inTown(p.x, p.z) && !apart(p, m) && !(m.rank !== 'boss' && !m.swarm && !m.rob && this.peace(p));
      if (m.state === 'idle') {
        const p = people.filter(p => wakes(p) && far(p, m) < R.aggro && far(p, m.node) < R.leash).sort((a, b) => far(a, m) - far(b, m))[0]; if (p) { m.state = 'chase'; m.target = p.id; m.cool = Math.max(m.cool, .5); this.say('aggro', m.x, m.z, { m: m.id }); return; }
        if (!m.roam || m.roam.wait > 0) { if (m.roam) m.roam.wait -= dt; if (!m.roam || m.roam.wait <= 0) { const a = this.random() * 6.28, d = 1.5 + this.random() * (m.rank === 'boss' ? 2 : 5), x = m.node.x + Math.sin(a) * d, z = m.node.z + Math.cos(a) * d; if (W.isPositionWalkable(x, z, m.size)) m.roam = { x, z, wait: 0 }; } return; }
        if (this.walk(m, m.roam.x, m.roam.z, m.speed * .38, dt) < .5 || m.stuck > 1) m.roam = { x: m.x, z: m.z, wait: 1.5 + this.random() * 3 }; return;
      }
      let t = this.players.get(m.target); if (m.rank !== 'boss') { const c = this.clones.find(c => far(c, m) < (c.decoy ? 8 : m.id % 2 ? 4 : 0)); if (c) t = c; } // Half of them fall for a little slime nearby.
      if (t?.joined && !wakes(t)) t = people.filter(p => wakes(p) && far(p, m) < R.aggro * 1.5).sort((a, b) => far(a, m) - far(b, m))[0];
      if (!t || home > R.leash || far(t, m) > R.leash + 4) { m.state = 'return'; m.wind = 0; m.target = 0; return; } if (t.joined) m.target = t.id;
      const d = far(t, m), face = Math.atan2(t.x - m.x, t.z - m.z); m.cool -= dt;
      if (m.wind > 0) { m.wind -= dt; if (m.plan !== 'charge' || m.rank === 'boss' && m.wind > .4) m.r += wrap(face - m.r) * Math.min(1, dt * (m.plan === 'slam' ? 2 : 7)); if (m.wind <= 0) this.attack(m, t); return; }
      if (m.rank === 'boss') { this.boss(m, t, dt); if (m.wind > 0) return; }
      const want = { shot: 7.5, fan: 7, charge: 5, leap: 5.5, ring: 4 }[k.move] ?? k.range * .8, shy = k.move === 'shot' || k.move === 'fan'; if (d > want) this.walk(m, t.x, t.z, m.speed, dt); else { m.r += wrap(face - m.r) * Math.min(1, dt * 8); if (shy && d < 4.5) this.walk(m, m.x * 2 - t.x, m.z * 2 - t.z, m.speed * .7, dt); }
      if (m.cool > 0 || d > (shy ? k.range : k.range + m.size * .5)) return;
      m.plan = k.move === 'boss' ? 'slam' : k.move; m.wind = { bite: .5, shot: .6, slam: .85, charge: .8, leap: .7, ring: .9, fan: .7 }[m.plan]; if (m.plan === 'slam') m.hitR = k.range + m.size * .35; this.telegraph(m, face);
    }
    // What the ground shows before an attack. Elites and bosses announce everything; small monsters only their big moves.
    telegraph(m, face) {
      const k = kinds[m.kind], big = m.rank !== 'normal', t = m.wind, lane = (off, l, w) => this.say('lane', m.x, m.z, { a: +face.toFixed(2), o: off, l, w, t, m: m.id });
      if (m.plan === 'slam') this.say('warn', m.x, m.z, { r: m.hitR, t, m: m.id });
      else if (m.plan === 'ring') this.say('warn', m.x, m.z, { r: m.rank === 'boss' ? 3 : 2.2, t, m: m.id, rays: m.rank === 'boss' ? 12 + m.phase * 4 : 8 });
      else if (m.plan === 'charge') lane(0, m.rank === 'boss' ? 7.4 + m.size : 8.5, m.size * 1.2 + .4);
      else if (big && m.plan === 'bite') this.say('warn', m.x, m.z, { r: k.range + m.size * .5 + .9, t, m: m.id });
      else if (big && m.plan === 'shot') lane(0, 9, .4);
      else if (big && m.plan === 'fan') for (const o of [-.28, 0, .28]) lane(o, 8, .4);
    }
    attack(m, t) {
      const k = kinds[m.kind]; m.cool = k.every * (.8 + this.random() * .5) * (1 - m.phase * .12);
      if (m.plan === 'bite') { m.kx += Math.sin(m.r) * 8; m.kz += Math.cos(m.r) * 8; if (t.joined && far(t, m) < k.range + m.size * .5 + .9 && t.air < 1.2) this.wound(t, m.atk, m, { push: 5 }); this.say('bite', m.x, m.z, { m: m.id }); }
      else if (m.plan === 'shot') { const lead = t.joined ? .25 : 0; this.shot(m, Math.atan2(t.x + (t.vx || 0) * lead - m.x, t.z + (t.vz || 0) * lead - m.z), 12.5, m.atk, { look: m.kind }); this.say('spit', m.x, m.z, { m: m.id }); }
      else if (m.plan === 'fan') { const a = Math.atan2(t.x - m.x, t.z - m.z); for (const o of [-.28, 0, .28]) this.shot(m, a + o, 11.5, m.atk * .85, { look: m.kind }); this.say('spit', m.x, m.z, { m: m.id }); }
      else if (m.plan === 'leap') { const a = Math.atan2(t.x - m.x, t.z - m.z), d = Math.min(9, far(t, m)), r = 1.7 + m.size, x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; m.kx = Math.sin(a) * d * 7.2; m.kz = Math.cos(a) * d * 7.2; m.vy = 6.4; this.say('warn', x, z, { r, t: .7 }); this.after(.7, () => { if (m.hp <= 0) return; this.say('quake', m.x, m.z, { r, m: m.id }); for (const p of this.players.values()) if (this.alive(p) && p.air < .9 && far(p, m) < r + .5) this.wound(p, m.atk * 1.1, m, { push: 8, launch: 3.5, stun: .15 }); }); }
      else if (m.plan === 'slam') { this.say('quake', m.x, m.z, { r: m.hitR, m: m.id }); for (const p of this.players.values()) if (this.alive(p) && p.air < .9 && far(p, m) < m.hitR + .4) this.wound(p, m.atk * 1.25, m, { push: 10, launch: 4, stun: .25 }); }
      else if (m.plan === 'ring') { const n = m.rank === 'boss' ? 12 + m.phase * 4 : 8; for (let i = 0; i < n; i++) this.shot(m, i / n * 6.283, 9.5, m.atk * .8, { look: m.kind, life: 2.2 }); this.say('quake', m.x, m.z, { r: 3, m: m.id }); }
      else if (m.plan === 'charge') { const v = m.rank === 'boss' ? 52 : 62; m.kx += Math.sin(m.r) * v; m.kz += Math.cos(m.r) * v; m.swept = new Set(); for (const t of [.06, .16, .26, .38]) this.after(t, () => this.sweep(m)); }
    }
    sweep(m) { if (m.hp > 0) for (const p of this.players.values()) if (this.alive(p) && p.air < 1 && !m.swept?.has(p.id) && far(p, m) < m.size * 1.2 + 1) { m.swept?.add(p.id); this.wound(p, m.atk * 1.2, m, { push: 14, launch: 4.5, stun: .3 }); } }
    // Three phases. Each adds an attack and calls helpers.
    boss(m, t, dt) {
      const left = m.hp / m.maxHp, phase = left < .33 ? 2 : left < .66 ? 1 : 0;
      if (phase > m.phase) {
        m.phase = phase; m.special = 1.2; this.say('phase', m.x, m.z, { m: m.id, phase, name: kinds[m.kind].name });
        for (let i = 0; i < 2 + phase; i++) { const a = i / (2 + phase) * 6.28, at = W.nearestWalkable(m.x + Math.sin(a) * 4, m.z + Math.cos(a) * 4, 1), add = { id: ++this.uid, summoned: m.id, kind: roster[m.node.zone][i % 2], node: { ...m.node, rank: 'normal', x: at.x, z: at.z } }; this.born(add); add.state = 'chase'; add.target = t.id || 0; this.monsters.push(add); }
      }
      m.special -= dt; if (m.special > 0) return; m.special = [5.2, 4, 2.9][m.phase]; const list = moves[m.kind].slice(0, m.phase + 1), own = list[0], pick = this.random() < .5 ? own : list[Math.floor(this.random() * list.length)], face = Math.atan2(t.x - m.x, t.z - m.z);
      if (pick === 'ring' || pick === 'charge') { m.plan = pick; m.wind = pick === 'ring' ? .9 : .75; this.telegraph(m, face); } else this[pick](m, t, face);
    }
    // One warned circle on the ground that goes off after a moment. All boss moves are made of these, lanes and shots.
    burst(m, x, z, r, wait, hurt = 1) { this.say('warn', x, z, { r, t: +wait.toFixed(2) }); this.after(wait, () => { if (m.hp <= 0) return; this.say('quake', x, z, { r }); for (const p of this.players.values()) if (this.alive(p) && p.air < 1 && Math.hypot(p.x - x, p.z - z) < r + .4) this.wound(p, m.atk * hurt, { x, z }, { push: 7, launch: 3.5 }); }); }
    lead(t, s) { return { x: t.x + (t.vx || 0) * s, z: t.z + (t.vz || 0) * s }; }
    rain(m, t) { for (let i = 0; i < 3 + m.phase * 2; i++) { const at = this.lead(t, i * .2); this.burst(m, at.x + (this.random() - .5) * 5, at.z + (this.random() - .5) * 5, 2.4, 1 + i * .18); } }
    // Brigand: a fan of knives along marked lines, twice when angry.
    knives(m, t, face) { const n = 2 + m.phase, throws = m.phase ? 2 : 1; m.cool = Math.max(m.cool, 1.2); for (let j = 0; j < throws; j++) for (let i = -n; i <= n; i++) { const a = face + (i + j * .5) * .2; this.say('lane', m.x, m.z, { a: +a.toFixed(2), o: 0, l: 11, w: .4, t: +(.8 + j * .45).toFixed(2) }); const x = m.x, z = m.z; this.after(.8 + j * .45, () => { if (m.hp > 0) this.shot({ ...m, x, z }, a, 15, m.atk * .7, { look: m.kind, life: 1.1 }); }); } this.after(.8, () => this.say('spit', m.x, m.z, { m: m.id })); }
    // Abomination: a few very big splashes around you, with gaps to stand in.
    puddles(m, t) { const n = 3 + m.phase, turn = this.random() * 6.28; this.burst(m, t.x, t.z, 3.1, 1.25, 1.1); for (let i = 0; i < n; i++) { const a = turn + i / n * 6.28; this.burst(m, t.x + Math.sin(a) * 6.6, t.z + Math.cos(a) * 6.6, 3.1, 1.6 + i * .1, 1.1); } }
    // Necromancer: skeletons climb out of the ground. Never more than five at once.
    raise(m, t) { const left = 5 - this.monsters.filter(o => o.summoned === m.id && o.hp > 0).length; if (left < 1) return this.rain(m, t); for (let i = 0; i < Math.min(left, 2 + (m.phase > 1)); i++) { const a = this.random() * 6.28, at = W.nearestWalkable(t.x + Math.sin(a) * 4.5, t.z + Math.cos(a) * 4.5, 1); this.burst(m, at.x, at.z, 1.6, 1, .7); this.after(1, () => { if (m.hp <= 0) return; const add = { id: ++this.uid, summoned: m.id, kind: 'skeleton', node: { ...m.node, rank: 'normal', x: at.x, z: at.z } }; this.born(add); add.maxHp = add.hp = Math.round(add.hp * .6); add.state = 'chase'; add.target = t.id || 0; this.monsters.push(add); this.say('mborn', at.x, at.z, { m: add.id }); }); } }
    // Commander: cannon fire that walks towards you in rows.
    volley(m, t, face) { const s = Math.sin(face), c = Math.cos(face), wide = m.phase; for (let i = 0; i < 5; i++) for (let j = -wide; j <= wide; j++) this.burst(m, m.x + s * (3.4 + i * 3.1) + c * j * 5.4, m.z + c * (3.4 + i * 3.1) - s * j * 5.4, 1.9, .85 + i * .2); }
    // Mage: two rings of sparks. The gaps of the second are where the first had its sparks.
    twin(m) { const n = 10 + m.phase * 3; m.cool = Math.max(m.cool, 1.8); for (const j of [0, 1]) { this.say('warn', m.x, m.z, { r: 3, t: .9 + j * .6, m: m.id, rays: j ? 0 : n }); this.after(.9 + j * .6, () => { if (m.hp <= 0) return; for (let i = 0; i < n; i++) this.shot(m, (i + j * .5) / n * 6.283, 8.5, m.atk * .75, { look: m.kind, life: 2.4 }); this.say('quake', m.x, m.z, { r: 3, m: m.id }); }); } }
    // Warlord: the ground splits open in straight lines of fire.
    lanes(m, t, face) { const n = 3 + m.phase, L = 14, w = 1.5, x = m.x, z = m.z; m.cool = Math.max(m.cool, 1.4); for (let i = 0; i < n; i++) { const a = face + i / n * 6.283; this.say('lane', x, z, { a: +a.toFixed(2), o: 0, l: L, w, t: 1.05 }); this.after(1.05, () => { if (m.hp <= 0) return; const s = Math.sin(a), c = Math.cos(a); for (let k = 1; k < 5; k++) this.say('quake', x + s * k * 3.2, z + c * k * 3.2, { r: w }); for (const p of this.players.values()) { if (!this.alive(p) || p.air > 1) continue; const dx = p.x - x, dz = p.z - z, along = dx * s + dz * c; if (along > 0 && along < L && Math.abs(dx * c - dz * s) < w + .2) this.wound(p, m.atk * 1.15, { x: p.x - s, z: p.z - c }, { push: 7, launch: 4 }); } }); } }

    // -------------------------------------------------------- what one player needs to see
    view(p) {
      const near = o => Math.abs(o.x - p.x) < 64 && Math.abs(o.z - p.z) < 64, f = n => Math.round(n * 100) / 100;
      return { t: 'realm', time: f(this.time), b: this.chests.filter(c => c.back <= this.time && near(c)).map(c => c.id),
        m: this.monsters.filter(m => m.hp > 0 && (near(m) || kinds[m.kind].vast > far(m, p))).map(m => [m.id, kindIds.indexOf(m.kind), m.tier, rankIds.indexOf(m.rank), f(m.x), f(m.z), f(m.r), shown(m), (m.wind > 0 ? 1 : 0) | (m.frozen > 0 ? 2 : 0) | (m.slow > 0 ? 4 : 0) | (m.state === 'chase' ? 8 : 0) | (m.state === 'return' ? 16 : 0) | (m.stun > 0 ? 32 : 0) | this.flags(m), f(m.air), m.maxHp]),
        s: this.shots.filter(near).map(q => [q.id, f(q.x), f(q.z), f(q.vx), f(q.vz), q.foe ? 1 : 0, q.look]), f: this.fields.filter(near).map(q => [q.id, q.kind, f(q.x), f(q.z), q.r, f(q.time - q.age)]),
        d: this.drops.filter(d => d.to === p.id && near(d)).map(d => [d.id, f(d.x), f(d.z), d.coins, ...(d.gear ? [d.gear.r, GEAR.baseIds.indexOf(d.gear.b)] : [])]), c: this.clones.filter(near).map(c => [c.id, f(c.x), f(c.z), f(c.r), c.owner, c.decoy ? 1 : c.bone ? 2 : c.twin ? 3 : 0]),
u: [...this.players.values()].filter(q => q.joined && (q.beam || q.ward > 0 || q.mega > this.time || q.blades || q.storm > this.time) && near(q)).map(q => [q.id, q.beam ? 2 : 0, q.ward > 0 ? 1 : 0, f(q.aim || 0), q.mega > this.time ? 1 : 0, q.blades?.n || 0, q.storm > this.time ? 1 : 0]) };
    }
    // Messages that belong to the world. Returns true when it used one.
    receive(p, m) {
      if (m.t === 'skill') { const r = this.useSkill(p, String(m.key), m); if (!r.ok && r.why) this.tell(p, { t: 'nope', why: r.why }); return true; }
      if (m.t === 'travel') { this.travel(p, String(m.to)); return true; }
      if (m.t === 'hero') { this.setHero(p, m.hero); return true; }
      return false;
    }
    takeFx() { return this.fx.splice(0); }
    takeMail() { return this.mail.splice(0); }
  }
  const Whole = SEAS.extend(globalThis.SlimoBoss.extend(ASC.extend(STORY.extend(FIGHTS.extend(PLAYS.extend(SECRETS.extend(LEGEND.extend(BEASTS.extend(Realm, { kinds, ranks, tiers }), { tiers, ranks, kinds, roster, KINDS, GEAR, COMBO_WINDOW }), { tiers, roster, kinds }), { tiers, roster, kinds, KINDS }), { kinds }), { tiers }), { tree }), { kinds, ranks }), { kinds, ranks });
  const Bossed = globalThis.SlimoFarboss ? (globalThis.SlimoWarlords?.extend || (b => b))((globalThis.SlimoZimovey?.extend || (b => b))(globalThis.SlimoFarboss.extend(Whole))) : Whole, Bossed1 = globalThis.SlimoCheese ? globalThis.SlimoCheese.extend(Bossed) : Bossed, Armed = FAR ? FAR.extend(Bossed1, { tree }) : Bossed1, Traded = globalThis.SlimoTrade ? globalThis.SlimoTrade.extend(Armed) : Armed, Sailed = globalThis.SlimoFleet && globalThis.SlimoTrade ? globalThis.SlimoFleet.extend(Traded) : Traded, Full = globalThis.SlimoSeafoes && Sailed !== Traded ? globalThis.SlimoSeafoes.extend(Sailed) : Sailed, Flown = globalThis.SlimoJet ? globalThis.SlimoJet.extend(Full) : Full; // Orders, the cart, and ships.
  const Lively0 = globalThis.SlimoHappen ? globalThis.SlimoHappen.extend(Flown, { tiers }) : Flown, Lively1 = globalThis.SlimoFinds ? globalThis.SlimoFinds.extend(Lively0) : Lively0, Lively2 = globalThis.SlimoEggball ? globalThis.SlimoEggball.extend(Lively1) : Lively1, Lively = globalThis.SlimoDeeds ? globalThis.SlimoDeeds.extend(Lively2) : Lively2, Lively4 = globalThis.SlimoBigslap ? globalThis.SlimoBigslap.extend(Lively) : Lively, Gone0 = globalThis.SlimoFarzone ? globalThis.SlimoFarzone.extend(Lively4) : Lively4, Gone1 = globalThis.SlimoCitadel ? globalThis.SlimoCitadel.extend(Gone0) : Gone0, Gone2 = globalThis.SlimoWinter ? globalThis.SlimoWinter.extend(Gone1, { tiers, xpFor }) : Gone1, Gone = globalThis.SlimoTeleport ? globalThis.SlimoTeleport.extend(Gone2) : Gone2;
  return Object.freeze({ EASY, young, SWARM, Realm: Gone, GROW, tree, treeIds, branches, ROW_NEEDS, MAX_RANK, skills, skillIds, combos, COMBO_WINDOW, kinds, kindIds, rankIds, ranks, tiers, roster, moves, KINDS, treats, TREAT_TIME, treatCost, relics, RELIC_MAX, relicCost, LEVELS, xpFor, cleanHero, gift, spent, points, blocked, comboWith, finalDamage });
})();
