'use strict';
// Solo content and rules: rivals, rewards, quests, grading and rival AI.
// Pure logic only (no page or rendering code), so it can be tested in Node.
globalThis.SlimoSolo = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

  // ---------------------------------------------------------------- arenas
  const arenas = Object.freeze({
    meadow: { name: 'Green Meadow', rule: '', note: 'No special rule.' },
    rome: { name: 'Colosseum', rule: '', note: 'No special rule.' },
    candy: { name: 'Candy Coliseum', rule: 'Sugar rush', note: 'Grab gumdrops to heal and run faster.' },
    frost: { name: 'Frostbite Rink', rule: 'Thin ice', note: 'The floor is slippery. Everyone slides.' },
    volcano: { name: 'Ember Pit', rule: 'Lava vents', note: 'Get out of glowing circles before they burst.' },
    midnight: { name: 'Midnight Court', rule: 'Moonwell', note: 'Stand in the moonlight to charge Nova fast.' }
  });

  // ---------------------------------------------------------------- looks
  // Colours 0-3 match the online palette. Later ones are for solo play only.
  const skins = [
    { id: 0, name: 'Jade', cost: 0 }, { id: 1, name: 'Coral', cost: 0 },
    { id: 2, name: 'Violet', cost: 0 }, { id: 3, name: 'Gold', cost: 0 },
    { id: 4, name: 'Bubblegum', cost: 120 }, { id: 5, name: 'Blueberry', cost: 120 },
    { id: 6, name: 'Lime Soda', cost: 180 }, { id: 7, name: 'Snowcone', cost: 240 },
    { id: 8, name: 'Magma', cost: 320 }, { id: 9, name: 'Squid Ink', cost: 320 },
    { id: 10, name: 'Moonlight', cost: 420 }, { id: 11, name: 'Rose Gold', cost: 420 }
  ];
  const hats = [
    { id: 'none', name: 'No hat', cost: 0 }, { id: 'crown', name: 'Laurel', cost: 0 },
    { id: 'party', name: 'Party Cone', cost: 60 }, { id: 'sprout', name: 'Sprout', cost: 60 },
    { id: 'bow', name: 'Big Bow', cost: 90 }, { id: 'chef', name: 'Chef', cost: 120 },
    { id: 'tophat', name: 'Top Hat', cost: 150 }, { id: 'mushroom', name: 'Mushroom', cost: 180 },
    { id: 'cat', name: 'Cat Ears', cost: 200 }, { id: 'propeller', name: 'Propeller', cost: 240 },
    { id: 'wizard', name: 'Wizard', cost: 300 },
    { id: 'cowboy', name: 'Cowboy Hat', cost: 260 }, { id: 'cone', name: 'Traffic Cone', cost: 280 },
    { id: 'pan', name: 'Frying Pan', cost: 340 }, { id: 'horns', name: 'Devil Horns', cost: 380 },
    { id: 'viking', name: 'Viking Helmet', cost: 460 }, { id: 'halo', name: 'Halo', cost: 620 },
    { id: 'samurai', name: 'Samurai Helmet', cost: 900 }, { id: 'king', name: 'Slime King Crown', cost: 2400 },
    { id: 'flowerwreath', name: 'Flower Wreath', cost: 70 }, { id: 'beanie', name: 'Bobble Beanie', cost: 100 }, { id: 'cap', name: 'Baseball Cap', cost: 110 }, { id: 'beret', name: 'Beret', cost: 130 }, { id: 'strawhat', name: 'Straw Hat', cost: 160 }, { id: 'fez', name: 'Fez', cost: 170 }, { id: 'bunny', name: 'Bunny Ears', cost: 220 }, { id: 'fox', name: 'Fox Ears', cost: 250 }, { id: 'graduate', name: 'Graduate', cost: 270 }, { id: 'sombrero', name: 'Sombrero', cost: 320 }, { id: 'donut', name: 'Donut', cost: 360 }, { id: 'burger', name: 'Burger', cost: 400 }, { id: 'sushi', name: 'Sushi', cost: 420 }, { id: 'cupcake', name: 'Cupcake', cost: 440 }, { id: 'cactus', name: 'Cactus', cost: 480 }, { id: 'headphones', name: 'Headphones', cost: 560 }, { id: 'antlers', name: 'Party Antlers', cost: 600 }, { id: 'snowman', name: 'Snowman', cost: 680 }, { id: 'sharkfin', name: 'Shark Fin', cost: 720 }, { id: 'teapot', name: 'Teapot', cost: 800 }, { id: 'toaster', name: 'Toaster', cost: 950 }, { id: 'cloudy', name: 'Grumpy Cloud', cost: 1100 }, { id: 'unicorn', name: 'Unicorn', cost: 1300 }, { id: 'octopus', name: 'Octopus', cost: 1500 }, { id: 'lighthouse', name: 'Lighthouse', cost: 1800 }, { id: 'jester', name: 'Jester', cost: 2000 }, { id: 'discoball', name: 'Disco Ball', cost: 2600 }, { id: 'astronaut', name: 'Astronaut', cost: 3200 }, { id: 'ufo', name: 'Tiny UFO', cost: 4000 }, { id: 'dragonhorns', name: 'Dragon Horns', cost: 5500 }, { id: 'tiara', name: 'Diamond Tiara', cost: 8000 }, { id: 'phoenix', name: 'Phoenix Crest', cost: 12000 }, { id: 'blackhole', name: 'Black Hole', cost: 22000 }, { id: 'worldcrown', name: 'Crown of the World', cost: 50000 },
    { id: 'gumdrop', name: 'Baron’s Gumdrop', boss: 'baron' }, { id: 'icecrown', name: 'Ice Crown', boss: 'brrr' },
    { id: 'volcano', name: 'Tiny Volcano', boss: 'smokey' }, { id: 'moon', name: 'Eclipse Crown', boss: 'eclipse' }
  ];
  const trails = [
    { id: 'none', name: 'No trail', cost: 0 }, { id: 'bubbles', name: 'Bubbles', cost: 80, colors: [0xc8f6ff, 0x8fdcff] },
    { id: 'petals', name: 'Petals', cost: 120, colors: [0xffc2dc, 0xff8fb8] },
    { id: 'sparks', name: 'Gold Dust', cost: 160, colors: [0xffe39a, 0xffc24d] },
    { id: 'embers', name: 'Embers', cost: 220, colors: [0xff7a3c, 0xffc46b] },
    { id: 'stars', name: 'Stardust', cost: 280, colors: [0xcbb8ff, 0xfff3c4] },
    { id: 'rainbow', name: 'Rainbow', cost: 400, colors: [0xff6b6b, 0xffd166, 0x7ee787, 0x6bb8ff, 0xc08bff] },
    { id: 'firesteps', name: 'Fire Footprints', cost: 750, colors: [0xff5a1e, 0xffc23c], steps: true },
    { id: 'starlight', name: 'Starlight Sparkle', cost: 980, colors: [0xffffff, 0xbfe3ff, 0xfff3c4], sparkle: true },
    { id: 'hearts', name: 'Hearts', cost: 180, colors: [0xff5f8a, 0xffc2d6] },
    { id: 'leaves', name: 'Leaves', cost: 200, colors: [0xff9a3c, 0xc8602c] },
    { id: 'paws', name: 'Paw Prints', cost: 240, colors: [0xc9905a, 0x8a5a34] },
    { id: 'notes', name: 'Music Notes', cost: 300, colors: [0xb48bff, 0xff8fd0] },
    { id: 'snow', name: 'Snowflakes', cost: 340, colors: [0xffffff, 0x9fe4ff] },
    { id: 'skulls', name: 'Little Skulls', cost: 520, colors: [0xfff4e0, 0xb48bff] },
    { id: 'coins', name: 'Coin Trail', cost: 1200, colors: [0xffd23c, 0xfff0a0] },
    { id: 'bolts', name: 'Lightning', cost: 1800, colors: [0xffe04a, 0x8fdcff] },
    { id: 'gems', name: 'Diamonds', cost: 4500, colors: [0x9ff0ff, 0xffffff] },
    { id: 'crowns', name: 'Royal Crowns', cost: 9000, colors: [0xffc23c, 0xfff0a0] }
  ];
  const none = name => ({ id: 'none', name, cost: 0 }), item = (id, name, cost) => ({ id, name, cost });
  const hair = [none('No hair'), item('mohawk', 'Mohawk', 220), item('afro', 'Afro', 260), item('mullet', 'Mullet', 300), item('twintails', 'Twin Tails', 360), item('clown', 'Rainbow Clown Wig', 420), item('pompadour', 'Anime Pompadour', 560), item('hero', 'Flowing Hero Hair', 780), item('spikes', 'Golden Spikes', 1600), item('bun', 'Samurai Bun', 240), item('bob', 'Red Bob', 280), item('ponytail', 'Ponytail', 340), item('braids', 'Beaded Braids', 400), item('seaweed', 'Seaweed', 520), item('cotton', 'Cotton Candy', 900), item('medusa', 'Medusa', 2400), item('firehair', 'Fire Hair', 5000)];
  const faces = [none('Plain face'), item('blush', 'Kawaii Blush', 120), item('googly', 'Googly Eyes', 200), item('derp', 'Derp Face', 220), item('plunger', 'Toilet Plunger', 260), item('vein', 'Angry Vein', 280), item('beard', 'Wizard Beard', 340), item('backpack', 'Tiny Backpack', 360), item('box', 'Cardboard Box', 400), item('monocle', 'Monocle and Moustache', 480), item('shades', 'Deal With It', 640), item('duck', 'Rubber Duck', 720), item('visor', 'Cyber Visor', 880), item('bandaid', 'Plasters', 90), item('pacifier', 'Pacifier', 150), item('mustache', 'Curly Moustache', 180), item('eyepatch', 'Eye Patch', 240), item('glasses3d', '3D Glasses', 300), item('starshades', 'Star Shades', 420), item('snorkel', 'Snorkel', 460), item('kitsune', 'Fox Mask', 900), item('paperplane', 'Paper Plane', 650), item('beepal', 'Bee Friend', 1200), item('ghostpal', 'Ghost Friend', 1600), item('jetpack', 'Jetpack', 2200), item('babydragon', 'Baby Dragon', 6500)];
  const auras = [none('No aura'), item('bubbles', 'Toxic Bubbles', 500), item('blossom', 'Cherry Blossom', 640), item('embers', 'Rising Embers', 760), item('blizzard', 'Frost Blizzard', 900), item('runes', 'Magic Rune Circle', 1100), item('matrix', 'Matrix Glitch', 1300), item('lightning', 'Lightning Arcs', 1600), item('voidorbs', 'Void Orbs', 1900), item('prism', 'Rainbow Prism', 2300), item('divine', 'Divine Glow', 3200), item('daisies', 'Daisy Ring', 300), item('leaves', 'Autumn Leaves', 350), item('notes', 'Little Song', 420), item('fireflies', 'Fireflies', 450), item('puddle', 'Slime Puddle', 480), item('butterflies', 'Butterflies', 600), item('candyrain', 'Candy Rain', 650), item('lovestruck', 'Love Struck', 700), item('koipond', 'Koi Pond', 800), item('fairyring', 'Fairy Ring', 850), item('luckycards', 'Lucky Cards', 950), item('coinshower', 'Coin Shower', 1100), item('spiderweb', 'Spider Web', 1150), item('honeycomb', 'Honey Hive', 1200), item('pixelparty', 'Pixel Party', 1300), item('crystals', 'Ice Crystals', 1400), item('boneyard', 'Bone Yard', 1500), item('swordring', 'Sword Circle', 1700), item('tornado', 'Tornado', 1900), item('clockwork', 'Clockwork', 2100), item('ghostfire', 'Ghost Fire', 2300), item('batswarm', 'Bat Swarm', 2400), item('waterveil', 'Water Veil', 2600), item('witchbrew', 'Witch Brew', 2800), item('forcefield', 'Force Field', 3400), item('aurora', 'Northern Lights', 4000), item('lavawalker', 'Lava Walker', 4600), item('petalstorm', 'Petal Storm', 5200), item('crescent', 'Crescent Moon', 6000), item('sunking', 'Sun King', 7000), item('demonwings', 'Demon Wings', 8500), item('fairywings', 'Fairy Wings', 9000), item('angelwings', 'Angel Wings', 11000), item('eclipse', 'Total Eclipse', 13000), item('peacock', 'Peacock', 15000), item('timelord', 'Time Lord', 18000), item('dragonsoul', 'Dragon Soul', 25000), item('galaxyheart', 'Galaxy Heart', 35000), item('thunderking', 'Thunder King', 45000), item('slimegod', 'Slime God', 80000)];
  const finishes = [none('Natural'), item('jelly', 'Clear Jelly', 700), item('ghost', 'Ghostly', 1200), item('lava', 'Molten Core', 1700), item('galaxy', 'Galaxy Nebula', 2600), item('gold', 'Solid Gold', 4200), item('ice', 'Glacier Ice', 900), item('tiger', 'Tiger Stripes', 1400), item('neon', 'Neon Grid', 2400), item('opal', 'Rainbow Opal', 5500), item('diamond', 'Diamond', 12000), item('void', 'Living Void', 24000)];
  // Only in the capital of the Farlands: every shop there has its own things (slimo-wares.js shows them). slot: { shop: [[id, name, cost], ...] }.
  const ONLY = {
    hat: { furs: [['ushanka', 'Ushanka', 4200], ['trapper', 'Trapper Hat', 5600], ['snowushanka', 'Snow Ushanka', 7800], ['papakha', 'Papakha', 9800], ['foxhood', 'Fox Hood', 16000], ['wolfhood', 'Wolf Hood', 24000]], hats: [['minerlamp', 'Miner’s Helmet', 5200], ['courtjester', 'Court Jester', 8600], ['officercap', 'Officer’s Cap', 12000], ['polarbear', 'Polar Bear', 15000], ['kokoshnik', 'Blue Kokoshnik', 22000], ['redkokoshnik', 'Royal Kokoshnik', 32000]], dolls: [['matryoshka', 'Matryoshka', 9000], ['puppet', 'Puppet Strings', 11000]], clocks: [['sundial', 'Sundial', 6800], ['cuckoo', 'Cuckoo Clock', 13000], ['gearhat', 'Clockwork Hat', 21000]], books: [['bookpile', 'Pile of Books', 4800], ['openbook', 'Open Book', 7600]], lamps: [['lampshade', 'Lampshade', 4400], ['candlecrown', 'Candle Crown', 9400], ['lanternhat', 'Street Lantern', 14000]], carpets: [['rolledrug', 'Rolled Rug', 5400]], jewels: [['silvertiara', 'Silver Tiara', 18000], ['ambercrown', 'Amber Crown', 28000], ['frosttiara', 'Frost Star Tiara', 44000], ['rubycrown', 'Ruby Crown', 75000]], music: [['sleighbells', 'Sleigh Bells', 5800], ['hornhat', 'French Horn', 12500]], blades: [['axehead', 'It Is Fine', 9900], ['plumehelm', 'Helmet with a Plume', 26000]], pots: [['claypot', 'Clay Pot', 3800], ['plates', 'Stack of Plates', 6200], ['blueteapot', 'Blue Teapot', 8800], ['paintedvase', 'Painted Vase', 11500], ['samovar', 'Samovar', 19000]], flowers: [['sunflower', 'Sunflower', 4600]] },
    face: { dolls: [['dollcheeks', 'Painted Doll', 5000], ['nutcracker', 'Nutcracker', 10500], ['windkey', 'Wind-up Key', 14500]], clocks: [['clockeye', 'Watch Eye', 9200], ['pendulum', 'Grandfather Clock', 17000]], books: [['readers', 'Reading Glasses', 3600], ['quill', 'Quill', 5900], ['mapcase', 'Map Case', 12000]], lamps: [['lanternpole', 'Lantern on a Pole', 18500]], carpets: [['redrug', 'Red Rug', 8000], ['bluerug', 'Blue Rug', 10000], ['greenrug', 'Green Rug', 12800], ['snowrug', 'Snow Rug', 20000]], jewels: [['rubyears', 'Ruby Earrings', 16500], ['pearls', 'String of Pearls', 23000]], music: [['accordion', 'Accordion', 13500], ['balalaika', 'Balalaika', 15500], ['drumback', 'Big Drum', 17500]], blades: [['shieldback', 'Shield of the Star', 21500], ['sabres', 'Crossed Sabres', 29000]] },
    hair: { flowers: [['snowdrops', 'Snowdrops', 6400], ['ivy', 'Ivy', 7200], ['rosecrown', 'Crown of Roses', 9600], ['flowerbraids', 'Braids with Flowers', 14000]] } };
  for (const [list, all] of [[hats, ONLY.hat], [faces, ONLY.face], [hair, ONLY.hair]]) for (const [shop, l] of Object.entries(all)) for (const [id, name, cost] of l) list.push({ id, name, cost, shop });
  // What one shop of the capital sells: { ...item, slot }, the cheap ones first.
  const waresOf = shop => Object.entries(shelves).flatMap(([slot, l]) => l.filter(i => i.shop === shop).map(i => ({ ...i, slot }))).sort((a, b) => a.cost - b.cost);
  for (const list of [hats, hair, faces, auras, finishes, trails]) list.sort((a, b) => (a.boss ? 1e9 : a.cost) - (b.boss ? 1e9 : b.cost)); // Cheap ones first, prizes last.
  const shelves = { skin: skins, hat: hats, hair, face: faces, aura: auras, finish: finishes, trail: trails };
  const slots = Object.keys(shelves), freshLook = () => ({ skin: 0, hat: 'crown', hair: 'none', face: 'none', aura: 'none', finish: 'none', trail: 'none' });

  // ---------------------------------------------------------------- rivals
  // style: range = favourite distance, pace = seconds between decisions,
  // the rest are chances from 0 to 1.
  const S = (range, pace, slap, spit, charge, slam, dodge, nova, strafe, aim) =>
    ({ range, pace, slap, spit, charge, slam, dodge, nova, strafe, aim });
  const rivals = [
    { id: 'pip', name: 'Pip', arena: 'candy', color: 4, hat: 'party', hp: 85, might: .5, size: .92, title: 'The Nervous Rookie', tip: 'Walk up and slap three times in a row.',
      ranks: {}, style: S(2.6, .48, .46, .12, 0, 0, 0, .3, .3, .34), goal: { key: 'trilogy', n: 1, text: 'Land a 3-slap combo' } },
    { id: 'toffee', name: 'Toffee', arena: 'candy', color: 3, hat: 'chef', hp: 90, might: 0.72, size: 1.08, title: 'The Sticky Chef', tip: 'She hits hard but slowly. Dodge, then slap.',
      ranks: { power: 1, anchor: 1 }, style: S(2.3, .38, .62, .1, 0, .04, .08, .5, .22, .26), goal: { key: 'perfect', n: 1, text: 'Get a perfect dodge' } },
    { id: 'baron', name: 'Baron Gumdrop', arena: 'candy', color: 11, hat: 'gumdrop', hp: 290, might: 0.36, size: 1.34, boss: 'rain', title: 'Boss of the Candy Coliseum', tip: 'Gumballs land where you were. Keep moving.',
      ranks: { power: 1 }, style: S(2.5, .34, .62, .2, .06, .06, .1, .5, .3, .2), goal: { key: 'novaHit', n: 1, text: 'Hit the boss with Nova' } },

    { id: 'sleet', name: 'Sleet', arena: 'frost', color: 5, hat: 'bow', hp: 90, might: 0.42, size: 1, title: 'The Cold Sniper', tip: 'Slap spit back, or close the gap fast.',
      ranks: { frost: 2, speed: 1 }, style: S(10, .27, .5, .6, .22, 0, .25, .5, .62, .12), goal: { key: 'reflect', n: 2, text: 'Slap 2 spits back' } },
    { id: 'skates', name: 'Skates', arena: 'frost', color: 7, hat: 'propeller', hp: 95, might: 0.8, size: .96, title: 'The Untouchable', tip: 'Wait for the dodge, then swing.',
      ranks: { swift: 2, phase: 1 }, style: S(3.3, .2, .68, .2, 0, .08, .62, .5, .8, .14), goal: { key: 'flawless', n: 1, text: 'Win without losing a bout' } },
    { id: 'brrr', name: 'Queen Brrr', arena: 'frost', color: 7, hat: 'icecrown', hp: 310, might: 0.34, size: 1.32, boss: 'icicles', title: 'Boss of the Frostbite Rink', tip: 'Icicles march in a line. Step sideways.',
      ranks: { frost: 1, power: 1 }, style: S(5.4, .27, .64, .36, .12, .05, .25, .6, .46, .14), goal: { key: 'perfect', n: 3, text: 'Get 3 perfect dodges' } },

    { id: 'cinder', name: 'Cinder', arena: 'volcano', color: 8, hat: 'none', hp: 100, might: 0.54, size: 1, title: 'The Hothead', tip: 'Never stops attacking. Make her miss.',
      ranks: { fire: 2, tempo: 2 }, style: S(2, .16, .9, .28, .05, .14, .2, .7, .36, .12), goal: { key: 'counter', n: 1, text: 'Land a counter slap' } },
    { id: 'boulder', name: 'Boulder', arena: 'volcano', color: 9, hat: 'mushroom', hp: 150, might: 0.8, size: 1.26, title: 'The Falling Rock', tip: 'Slap or dodge as he lands to suplex him.',
      ranks: { colossus: 1, armor: 2, anchor: 2 }, style: S(3.6, .25, .66, .08, 0, .5, .12, .6, .28, .14), goal: { key: 'suplex', n: 1, text: 'Suplex him out of a slam' } },
    { id: 'smokey', name: 'Old Smokey', arena: 'volcano', color: 8, hat: 'volcano', hp: 390, might: 0.24, size: 1.4, boss: 'shockwave', title: 'Boss of the Ember Pit', tip: 'Jump over the fire rings.',
      ranks: { fire: 1, power: 2 }, style: S(3, .22, .72, .24, .12, .16, .18, .7, .36, .13), goal: { key: 'slam', n: 3, text: 'Land 3 jump slams' } },

    { id: 'hex', name: 'Hex', arena: 'midnight', color: 2, hat: 'wizard', hp: 105, might: 0.46, size: 1, title: 'The Spellslinger', tip: 'Every move casts a spell. Stay off the runes.',
      ranks: { starfall: 2, embertrail: 2, frostbloom: 1 }, style: S(6.5, .19, .72, .5, .2, .06, .4, .8, .6, .1), goal: { key: 'reflect', n: 3, text: 'Slap 3 spits back' } },
    { id: 'shade', name: 'Shade', arena: 'midnight', color: 9, hat: 'cat', hp: 115, might: 0.8, size: .98, title: 'The Mirror Match', tip: 'Fights like a pro. Mix up your timing.',
      ranks: { phase: 2, counter: 2, return: 1, power: 1 }, style: S(2.4, .13, .9, .34, .18, .22, .72, .85, .58, .07), goal: { key: 'combo', n: 8, text: 'Reach an 8-hit combo' } },
    { id: 'eclipse', name: 'The Eclipse', arena: 'midnight', color: 10, hat: 'moon', hp: 450, might: 0.27, size: 1.36, boss: 'blink', title: 'Champion of the Road', tip: 'When it vanishes, get out of the circle.',
      ranks: { power: 2, phase: 1, finisher: 1 }, style: S(2.7, .16, .84, .34, .2, .18, .4, .85, .5, .09), goal: { key: 'noNova', n: 1, text: 'Win without using Nova' } }
  ];
  const rivalById = Object.fromEntries(rivals.map(r => [r.id, r]));
  const worlds = ['candy', 'frost', 'volcano', 'midnight'].map(arena => ({ arena, ...arenas[arena], rivals: rivals.filter(r => r.arena === arena) }));
  const bossPowers = {
    rain: { name: 'Gumball rain', hint: 'Keep moving', every: 7.4 },
    icicles: { name: 'Icicle march', hint: 'Step sideways', every: 6.8 },
    shockwave: { name: 'Fire ring', hint: 'Jump!', every: 6.6 },
    blink: { name: 'Blink slam', hint: 'Leave the circle', every: 6.2 }
  };
  const practiceStyles = [S(3, .36, .5, .22, 0, .03, 0, .45, .44, .34), S(2.8, .21, .74, .3, .07, .1, .34, .7, .46, .16), S(2.6, .125, .9, .4, .16, .18, .7, .85, .52, .07)];

  // ---------------------------------------------------------------- saved progress
  const questPool = [
    { id: 'slaps', key: 'slapHit', n: 25, text: 'Land 25 slaps' }, { id: 'wins', key: 'win', n: 3, text: 'Win 3 fights' },
    { id: 'dodges', key: 'perfect', n: 6, text: 'Get 6 perfect dodges' }, { id: 'slams', key: 'slam', n: 4, text: 'Land 4 jump slams' },
    { id: 'returns', key: 'reflect', n: 3, text: 'Slap 3 spits back' }, { id: 'novas', key: 'novaHit', n: 3, text: 'Hit with Nova 3 times' },
    { id: 'damage', key: 'damage', n: 600, text: 'Deal 600 damage' }, { id: 'waves', key: 'wave', n: 5, text: 'Clear 5 Gauntlet waves' },
    { id: 'trilogy', key: 'trilogy', n: 5, text: 'Land 5 slap trilogies' }, { id: 'spits', key: 'spitHit', n: 12, text: 'Land 12 spits' }
  ];
  const QUEST_COINS = 45 * (globalThis.SlimoPace?.coins || 1), QUEST_XP = 50 * (globalThis.SlimoPace?.xp || 1);
  function seededPick(text, count, size) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const order = Array.from({ length: size }, (_, i) => i);
    for (let i = size - 1; i > 0; i--) {
      h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
      const j = h % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order.slice(0, count);
  }
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function dailyQuests(day) { return seededPick(day, 3, questPool.length).map(i => ({ id: questPool[i].id, at: 0, claimed: false })); }
  const questInfo = id => questPool.find(q => q.id === id);

  const whole = (v, max = 1e9) => Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0;
  function freshSave(day = dayKey()) {
    return { v: 1, xp: 0, coins: 0, stars: {}, owned: [], look: freshLook(), world: { level: 1, xp: 0, skills: {}, slots: [], relics: {}, kills: 0, bosses: {}, seen: [], gear: {}, bag: [], bare: false, bought: [], goal: null, done: 0 }, build: {},
      best: { wave: 0, score: 0 }, daily: { day, quests: dailyQuests(day) }, totals: {} };
  }
  // Accept anything from storage and return a complete, valid save.
  function readSave(raw, day = dayKey()) {
    const save = freshSave(day);
    if (!raw || typeof raw !== 'object') return save;
    save.xp = whole(raw.xp); save.coins = whole(raw.coins);
    for (const r of rivals) { const bits = whole(raw.stars?.[r.id], 7) & 7; if (bits) save.stars[r.id] = bits; }
    if (Array.isArray(raw.owned)) save.owned = [...new Set(raw.owned.filter(key => typeof key === 'string' && itemFor(key)))];
    save.best = { wave: whole(raw.best?.wave), score: whole(raw.best?.score) };
    for (const [key, n] of Object.entries(raw.totals || {})) if (/^[a-zA-Z]{1,20}$/.test(key)) save.totals[key] = whole(n);
    for (const [id, rank] of Object.entries(raw.build || {})) if (/^[a-z]{1,20}$/.test(id) && [1, 2, 3].includes(rank)) save.build[id] = rank;
    const w = raw.world; // The hero you play in the open world.
    if (w && typeof w === 'object') {
      const ids = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, n]) => /^[a-z]{2,16}$/.test(id) && Number.isInteger(n) && n > 0 && n < 100000)), list = a => Array.isArray(a) ? a.filter(id => typeof id === 'string' && /^[a-z][a-z0-9-]{1,23}$/.test(id)).slice(-240) : [];
      save.world = { level: Math.max(1, whole(w.level, 250)), xp: whole(w.xp), skills: ids(w.skills), slots: list(w.slots).slice(0, 4), relics: ids(w.relics), kills: whole(w.kills), bosses: ids(w.bosses), seen: list(w.seen), gear: {}, bag: [], bare: w.bare === true, bought: Array.isArray(w.bought) ? w.bought.filter(n => Number.isSafeInteger(n)).slice(-40) : [], goal: null, done: whole(w.done), ...Object.fromEntries(['meal', 'drink'].filter(k => w[k] && globalThis.SlimoBakery.is(k, w[k].id) && Number.isFinite(w[k].until)).map(k => [k, { id: w[k].id, until: Math.min(w[k].until, Date.now() + 600000) }])), ...(whole(w.cakes) ? { cakes: Math.min(globalThis.SlimoBakery.CAKES, whole(w.cakes)) } : {}), ...(whole(w.freeBun) ? { freeBun: whole(w.freeBun) } : {}) }; { const g = w.goal; if (g && ['kill', 'kind', 'elite', 'boss', 'chest', 'combo', 'swarm', 'skill', 'gear', 'upgrade', 'play', 'lost', 'camp', 'game', 'fish', 'rare', 'trade', 'joke', 'dig', 'photo', 'find'].includes(g.k) && (!g.t || /^[a-z0-9]{2,24}$/.test(g.t))) save.world.goal = { k: g.k, ...(g.t ? { t: g.t } : {}), n: Math.max(1, whole(g.n, 99)), h: whole(g.h, 99), ...(g.secret ? { secret: 1 } : {}) }; }
      if (w.fl && globalThis.SlimoFarzone) save.world.fl = globalThis.SlimoFarzone.clean(w.fl); /* where you were in the Farlands. Until 11.22.0 this was forgotten with every start */
      { const c = globalThis.SlimoChick?.clean(w.chick); if (c) save.world.chick = c; const y = globalThis.SlimoCoop?.clean(w.yard); if (y) save.world.yard = y; const f = globalThis.SlimoFinds?.clean(w.hidden); if (f) save.world.hidden = f; const b = globalThis.SlimoEggball?.clean(w.ball); if (b) save.world.ball = b; const D = globalThis.SlimoDeeds; if (D) { const d = D.clean(w.deeds), a = D.cleanAgain(w.again); if (d) save.world.deeds = d; if (Object.keys(a).length) save.world.again = a; } } const LEGEND = globalThis.SlimoLegend; if (LEGEND) Object.assign(save.world, LEGEND.cleanWorld({ ...w, bosses: save.world.bosses })); const GEAR = globalThis.SlimoGear; if (GEAR) { save.world.luck = GEAR.cleanLuck(w.luck); save.world.pieces = GEAR.cleanFound(w.pieces); save.world.isles = list(w.isles); if (['gun', 'rpg'].includes(w.arm) && save.world.skills[w.arm]) save.world.arm = w.arm; if (globalThis.SlimoFair && (w.town || typeof w.fair === 'object' && w.fair)) save.world.town = globalThis.SlimoFair.clean(w.town || w.fair); if (typeof w.fair === 'object' && w.fair) save.world.fair = 1048575 & ~128; /* for some hours of 30 Dec 2026 the games of the capital wrote over the medals of the carnival: whoever lost them has them all. 128 is left out, it is the prize for all of them and comes with the next medal */ if (Array.isArray(w.earth)) save.world.earth = [0, 1, 2].map(i => whole(w.earth[i], 65535)); /* the empty places of the planet you found */ if (typeof w.fog === 'string' && /^[\w-]{1,330}$/.test(w.fog)) save.world.fog = w.fog; /* where you have been in the west: slimo-worldmap.js */ save.world.met = list(w.met).slice(0, 200); { const B = globalThis.SlimoBakery, pantry = Object.fromEntries(Object.keys(B.rare).map(k => [k, whole(w.pantry?.[k], B.MOST)]).filter(q => q[1])); if (Object.keys(pantry).length) save.world.pantry = pantry; } if (w.sailed) save.world.sailed = true; if (w.treasure && globalThis.SlimoTreasure) save.world.treasure = SlimoTreasure.clean(w.treasure); if (w.bled) save.world.bled = true; if (whole(w.pearls)) save.world.pearls = whole(w.pearls, 511); if (whole(w.fair)) save.world.fair = whole(w.fair, 1048575); if (w.race > 5 && w.race < 99) save.world.race = +w.race; save.world.gear = GEAR.cleanSet(w.gear, save.world.level); { const sword = GEAR.clean(w.gear?.weapon); if (sword && GEAR.bases[sword.b].slot === 'weapon' && !save.world.gear.weapon) save.world.bag.push(sword); } /* A sword you are too young for goes into the bag, not away. */ for (const raw of Array.isArray(w.bag) ? w.bag.slice(0, GEAR.BAG) : []) { const item = GEAR.clean(raw); if (item) save.world.bag.push(raw.n ? { ...item, n: 1 } : item); } }
    }
    for (const slot of slots) if (owns(save, slot, raw.look?.[slot])) save.look[slot] = raw.look[slot];
    if (raw.daily?.day === day && Array.isArray(raw.daily.quests)) {
      save.daily.quests = save.daily.quests.map(q => {
        const old = raw.daily.quests.find(o => o?.id === q.id);
        return old ? { id: q.id, at: whole(old.at, questInfo(q.id).n), claimed: old.claimed === true } : q;
      });
    }
    return save;
  }
  function itemFor(key) { const [slot, id] = key.split(':'); return shelves[slot]?.find(item => String(item.id) === id); }
  function owns(save, slot, id) {
    const item = shelves[slot]?.find(entry => entry.id === id);
    if (!item) return false;
    if (item.boss) return !!((save.stars[item.boss] || 0) & 1);
    return item.cost === 0 || save.owned.includes(slot + ':' + id);
  }
  function buy(save, slot, id) {
    const item = shelves[slot]?.find(entry => entry.id === id);
    if (!item || item.boss || owns(save, slot, id) || save.coins < item.cost) return false;
    save.coins -= item.cost; save.owned.push(slot + ':' + id); save.look[slot] = id;
    return true;
  }

  // ---------------------------------------------------------------- levels
  const needFor = level => 80 + (level - 1) * 35;
  function levelOf(xp) {
    let level = 1, left = whole(xp);
    while (level < 60 && left >= needFor(level)) { left -= needFor(level); level++; }
    return { level, into: left, need: needFor(level) };
  }
  const perkPoints = level => Math.min(14, 1 + level);
  // Trim a saved build to the current number of points, keeping its order.
  function fitBuild(build, points, allowed) {
    const fitted = {}; let left = points;
    for (const [id, rank] of Object.entries(build || {})) {
      if (!allowed.includes(id) || left <= 0) continue;
      fitted[id] = Math.min(rank, 3, left); left -= fitted[id];
    }
    return fitted;
  }

  // ---------------------------------------------------------------- results
  const starCount = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
  const allStars = save => rivals.reduce((sum, r) => sum + starCount(save.stars[r.id] || 0), 0);
  function unlocked(save, id) {
    const at = rivals.findIndex(r => r.id === id);
    return at === 0 || at > 0 && !!((save.stars[rivals[at - 1].id] || 0) & 1);
  }
  const nextRival = save => rivals.find(r => !((save.stars[r.id] || 0) & 1)) || null;
  const freshStats = () => ({ damage: 0, taken: 0, slapHit: 0, spitHit: 0, novaHit: 0, slam: 0, suplex: 0, perfect: 0, reflect: 0, counter: 0, trilogy: 0, combo: 0, novaUsed: 0, seconds: 0 });
  function goalMet(goal, stats, won, lostBouts) {
    if (!won) return false;
    if (goal.key === 'flawless') return lostBouts === 0;
    if (goal.key === 'noNova') return stats.novaUsed === 0;
    return (stats[goal.key] || 0) >= goal.n;
  }
  // Stars: win, win in style (no lost bout, or half health left on a boss), and the rival's own goal.
  function earnStars(rival, { won, lostBouts, healthLeft, stats }) {
    if (!won) return 0;
    const style = rival.boss ? healthLeft >= .4 : lostBouts === 0 && healthLeft >= .3;
    return 1 | (style ? 2 : 0) | (goalMet(rival.goal, stats, won, lostBouts) ? 4 : 0);
  }
  function grade({ won, healthLeft, stats }) {
    if (!won) return stats.damage > 120 ? 'C' : 'D';
    const points = healthLeft * 40 + Math.min(24, stats.combo * 3) + Math.min(18, stats.perfect * 4 + stats.suplex * 5) +
      Math.min(12, stats.reflect * 3 + stats.slam * 2) + Math.min(16, stats.damage / Math.max(1, stats.taken) * 5);
    return points >= 72 ? 'S' : points >= 52 ? 'A' : points >= 32 ? 'B' : 'C';
  }
  function roadReward(rival, before, after, won) {
    const index = rivals.indexOf(rival);
    if (!won) return { xp: 14, coins: 5 };
    const fresh = starCount(after | before) - starCount(before);
    const first = !(before & 1);
    return { xp: (first ? 70 : 24) + index * (first ? 9 : 2) + fresh * 10, coins: (first ? 30 : 10) + (first ? index * 4 : 0) + fresh * 15 + (first && rival.boss ? 60 : 0) };
  }
  const waveScore = (wave, stats) => wave * 250 + Math.round(stats.damage) + stats.combo * 20 + stats.perfect * 40 + stats.suplex * 60;
  const gauntletReward = (cleared) => ({ xp: 12 + cleared * 16, coins: cleared * 9 + Math.floor(cleared / 5) * 30 });
  function addProgress(save, key, n = 1) {
    if (!(n > 0)) return [];
    save.totals[key] = (save.totals[key] || 0) + n;
    const done = [];
    for (const quest of save.daily.quests) {
      const info = questInfo(quest.id);
      if (info.key !== key || quest.at >= info.n) continue;
      quest.at = Math.min(info.n, quest.at + n);
      if (quest.at >= info.n) done.push(info);
    }
    return done;
  }
  function claimQuest(save, id) {
    const quest = save.daily.quests.find(q => q.id === id);
    if (!quest || quest.claimed || quest.at < questInfo(id).n) return false;
    quest.claimed = true; save.coins += QUEST_COINS; save.xp += QUEST_XP;
    return true;
  }

  // ---------------------------------------------------------------- gauntlet
  // Two gentle openers, then rivals repeat in a shuffled order and grow every
  // wave. Every fifth is a boss.
  const regulars = rivals.filter(r => !r.boss), bosses = rivals.filter(r => r.boss);
  const gauntletSkills = ['power', 'tempo', 'fire', 'frost', 'armor', 'swift', 'reach', 'speed', 'phase', 'leech', 'finisher', 'anchor'];
  function gauntletRival(wave, seed) {
    const boss = wave % 5 === 0, cycle = Math.floor((wave - 1) / 5);
    const base = boss ? bosses[cycle % bosses.length] : wave < 3 ? regulars[wave - 1] : regulars[seededPick(seed + ':' + Math.floor((wave - 1) / 8), 8, regulars.length)[(wave - 1) % 8]];
    const ranks = { ...base.ranks }, extra = seededPick(seed + ':' + wave + ':skills', 12, 12);
    let points = Math.floor(wave / 2);
    for (const i of [...extra, ...extra]) { if (points <= 0) break; const id = gauntletSkills[i]; if ((ranks[id] || 0) < 3) { ranks[id] = (ranks[id] || 0) + 1; points--; } }
    const early = clamp(.55 + wave * .075, .55, 1);
    const style = { ...base.style, pace: base.style.pace * (wave < 6 ? 1.55 - wave * .1 : Math.max(.72, 1.02 - wave * .012)) };
    for (const key of ['slap', 'spit', 'charge', 'slam', 'dodge']) style[key] = clamp(style[key] * (wave < 6 ? early : 1 + (wave - 6) * .012), 0, .95);
    return { ...base, ranks, style, hp: Math.round((boss ? 430 : 175) * 1.225 ** (wave - 1)), might: (.17 + wave * .046) * 1.035 ** Math.max(0, wave - 10) * (boss ? .75 : 1), tier: cycle,
      powers: boss ? [base.boss, ...seededPick(seed + ':' + wave + ':boss', 4, 4).map(i => bosses[i].boss).filter(id => id !== base.boss)].slice(0, 1 + cycle) : null, arena: ['candy', 'frost', 'volcano', 'midnight', 'rome'][cycle % 5] };
  }
  const GAUNTLET_HEAL = .28;

  // ---------------------------------------------------------------- rival AI
  // Works for either slot. env: dt, time, rng(), bullets, blocked, objective, danger(x,z), waves, safe.
  function newBrain() { return { next: 0, side: 1, plan: null, flash: 0 }; }
  function think(brain, style, me, foe, input, env) {
    const { dt, rng } = env, dx = foe.x - me.x, dz = foe.z - me.z, d = Math.hypot(dx, dz) || 1, bearing = Math.atan2(dx, dz);
    brain.time = (brain.time || 0) + dt;
    input.aim = bearing + Math.sin(brain.time * 2.7) * style.aim;
    input.assist = clamp(.55 - style.aim, .1, .6);
    input.spitCharge = 0;
    const gap = d - style.range;
    const go = env.blocked ? 1 : clamp(gap / 1.6, -.75, 1);
    const strafe = (env.blocked ? .92 : style.strafe) * brain.side;
    input.x = dx / d * go - dz / d * strafe;
    input.z = dz / d * go + dx / d * strafe;
    if (env.objective) { input.x = env.objective.x; input.z = env.objective.z; }

    // A plan is a short sequence the player can read and answer.
    const plan = brain.plan;
    if (plan) {
      plan.t += dt;
      if (me.stun > .05 || me.hp <= 0 || plan.t > 2.4) { brain.plan = null; input.slapHeld = false; return; }
      if (plan.type === 'slam') {
        input.x = dx / d; input.z = dz / d;
        if (!plan.begun && (me.air > 1.5 || me.vy > 0 && me.vy < 7)) { input.a.slap++; input.slapHeld = true; plan.begun = plan.t; }
        else if (plan.begun && (plan.t - plan.begun > plan.hold || d < 1.2)) input.slapHeld = false;
        if (plan.begun && plan.t - plan.begun > .2 && me.air <= 0) { brain.plan = null; input.slapHeld = false; }
      } else if (plan.type === 'cannon') {
        input.x *= .35; input.z *= .35;
        if (plan.t >= .78) { input.spitCharge = 1; input.a.spit++; brain.plan = { type: 'fired', t: 0 }; }
      } else if (plan.type === 'fired') {
        input.spitCharge = 1;
        if (plan.t > .2) brain.plan = null;
      } else if (plan.type === 'bait') {
        // Step in, then back out, to draw a slap.
        const back = plan.t > .2; input.x = dx / d * (back ? -1 : 1); input.z = dz / d * (back ? -1 : 1);
        if (plan.t > .46) { brain.plan = null; brain.next = 0; }
      }
      return;
    }
    input.slapHeld = false;
    if (env.danger) {
      const away = env.danger(me.x, me.z);
      if (away) { input.x = away.x; input.z = away.z; if (me.dash <= 0 && style.dodge > .3 && rng() < dt * 3) { input.a.dash++; return; } }
    }
    if (brain.time < brain.next) return;
    brain.next = brain.time + style.pace * (.8 + rng() * .5);
    if (rng() < .16) brain.side *= -1;
    if (me.stun > .11 || me.dashTime > 0 || me.air > .1) return;

    const foeSwing = foe.attack === 'slap' && !foe.struck && foe.duration - foe.attackTime > .07 && d < 3.7 && Math.abs(turn(foe.attackAim, bearing + Math.PI)) < .87;
    if (foe.airMove === 2 && foe.air < 2.2 && d < 3.6 && rng() < style.dodge) { if (me.dash <= 0) input.a.dash++; else if (me.attackTime <= .01) input.a.slap++; return; }
    if ((foeSwing || env.threat) && me.dash <= 0 && me.attackTime <= .055 && rng() < style.dodge) {
      input.x = -dz / d * brain.side; input.z = dx / d * brain.side; input.a.dash++; return;
    }
    if (env.threat && me.attackTime <= .01 && rng() < style.dodge * .5) { input.a.slap++; return; }
    if (me.attackTime >= .14 || env.blocked) return;
    if (me.en >= 100 && d < 5.6 && rng() < style.nova) { input.a.nova++; return; }
    if (foe.hp > 0 && d > 3 && d < 8.5 && me.attackTime <= 0 && rng() < style.slam * .5) {
      input.a.jump++; brain.plan = { type: 'slam', t: 0, hold: .12 + rng() * .35 }; brain.flash = 1; return;
    }
    if (d > 6 && d < 22 && me.attackTime <= 0 && rng() < style.charge * .5) { brain.plan = { type: 'cannon', t: 0 }; brain.flash = 1; return; }
    if (d < (me.comboLanded ? 3.69 : 3.27)) {
      if (!me.comboLanded && style.dodge > .5 && rng() < .12) { brain.plan = { type: 'bait', t: 0 }; return; }
      if (rng() < style.slap) input.a.slap++;
    } else if (d > 4.6 && d < 24 && rng() < style.spit) input.a.spit++;
  }

  return Object.freeze({ arenas, worlds, rivals, rivalById, bossPowers, practiceStyles, skins, hats, trails, shelves, waresOf, slots, freshLook, questPool, questInfo, QUEST_COINS, QUEST_XP, GAUNTLET_HEAL,
    dayKey, dailyQuests, freshSave, readSave, owns, buy, levelOf, perkPoints, fitBuild, starCount, allStars, unlocked, nextRival, freshStats, goalMet, earnStars, grade,
    roadReward, waveScore, gauntletReward, addProgress, claimQuest, gauntletRival, newBrain, think });
})();
