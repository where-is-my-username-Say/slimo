'use strict';
// Fishing. Eighteen places, one in every land and one out at sea, each with its own fish and its own trick. You keep your float inside the
// green water while the fish pulls it to and fro; that tires the fish, and outside of it the line suffers. Rules only, the page and the
// Worker read this file (the Worker only needs what a fishing level is worth). What you see: slimo-fishing-ui.js. Loads after slimo-giant.js.
globalThis.SlimoFishing = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2, MAX = 30, EVERY = 3; // Every third level is a skill point.
  const need = l => Math.round(26 * l ** 1.28), points = level => Math.floor(clamp(level || 0, 0, MAX) / EVERY);
  function levelOf(xp) { let l = 0, left = Math.max(0, xp || 0); while (l < MAX && left >= need(l + 1)) { left -= need(l + 1); l++; } return { level: l, have: l >= MAX ? 0 : left, need: l >= MAX ? 0 : need(l + 1) }; }
  const rarity = [{ name: 'Common', color: 0x9fb6c8, xp: 10, coin: 1.2, share: .012, cm: 1 }, { name: 'Fine', color: 0x6fc48a, xp: 20, coin: 2.6, share: .022, cm: 1.3 }, { name: 'Rare', color: 0x6fa8ff, xp: 55, coin: 8.5, share: .055, cm: 1.8 }, { name: 'Legend', color: 0xffc04a, xp: 190, coin: 42, share: .16, cm: 3 }];
  // line: seconds it holds outside of the green. zone: how much wider the green is. pull: how fast the fish tires.
  const rods = [
    { name: 'A Stick With String', level: 0, price: 0, line: 5, zone: 0, pull: 1, text: 'It was a good stick already.' }, { name: 'Willow Rod', level: 3, price: 1200, line: 6.6, zone: .02, pull: 1.12, text: 'Bends, and does not complain.' },
    { name: 'Copper Rod', level: 9, price: 8000, line: 8.4, zone: .04, pull: 1.26, text: 'Heavy. The fish feel that you mean it.' }, { name: 'Moonwood Rod', level: 17, price: 38000, line: 10.5, zone: .06, pull: 1.42, text: 'Cut at night, by somebody very quiet.' }, { name: 'The Last Cast', level: 25, price: 140000, line: 13.5, zone: .085, pull: 1.6, text: 'Fish tell their children about it.' }
  ];
  const baits = { bread: { name: 'Bread crumbs', luck: 1, price: () => 0, text: 'Always enough of them.' }, jelly: { name: 'Wobbly jelly', luck: 2.4, price: l => 25 + l * 4, text: 'Fine and rare fish come more often.' }, star: { name: 'Star dust', luck: 6, price: l => 140 + l * 22, text: 'Now the legends look up.' } }, baitIds = Object.keys(baits);

  // ------------------------------------------------------------ the places. trick: what is different about the fight there. level: how much the fish are worth.
  const tricks = { calm: 'Calm water. Take your time.', fog: 'Fog: the green water fades away and comes back.', ice: 'Ice: your float slides on.', heavy: 'Heavy fish: the green moves slowly, but it is small.', twin: 'Two green waters. The bright one counts double.', hot: 'Lava: the line burns all the time. Be quick!', dive: 'It digs itself in and comes up somewhere else.', current: 'The current pushes your float to one side.', sticky: 'Sticky: your float is slow, and so are they.', trick: 'One of the two is lying. The right one does not blink.', tick: 'Everything moves on the tick of the clock.', wind: 'Gusts of wind take your float along.', dark: 'It is dark. You only see what is near your float.', busy: 'City fish: always in a hurry.', shy: 'Shy fish: move fast and they swim away.', hop: 'It hops like a frog.', anchor: 'An anchor hangs on your line and pulls it left.', deep: 'Deep water. Long fights, big fish.' };
  // fish: id, name, body, two colours, what it wears, how long it gets in cm, a line about it. The fourth is the legend of the place.
  const F = (id, name, body, a, b, wear, cm, text) => ({ id, name, body, a, b, wear, cm, text });
  const places = [
    { id: 'meadow', name: 'Honey Beach', level: 1, trick: 'calm', fish: [F('minnow', 'Button Minnow', 'slim', 0x8fd0e8, 0xe8f6fa, '', 9, 'So small that it counts itself twice.'), F('daisyfin', 'Daisyfin', 'round', 0xffe08a, 0xffffff, 'flower', 18, 'Smells like a garden. Hates it.'), F('beefish', 'Bumble Perch', 'round', 0xf6b83c, 0x3a2a1c, 'stripes', 26, 'Hums while it swims.'), F('honeyking', 'His Sticky Majesty', 'fat', 0xffb020, 0xfff0b0, 'crown', 74, 'He rules over a very small pond, very seriously.')] },
    { id: 'hollow', name: 'Bubble Bog', level: 5, trick: 'fog', fish: [F('mudskip', 'Mud Skipper', 'slim', 0x7a6a48, 0xb8a878, '', 14, 'It can walk. It would rather not.'), F('bogeye', 'Bogeye', 'round', 0x6a9a4a, 0xf2f6c8, 'bigeye', 22, 'It saw you first.'), F('mossback', 'Mossback Carp', 'fat', 0x4a7a3a, 0xa8c86a, 'moss', 48, 'Something grows on it. It has given it a name.'), F('oldgulp', 'Old Gulp', 'fat', 0x3f5a34, 0xd8e08a, 'whiskers', 130, 'It has eaten three boats and one opinion.')] },
    { id: 'lake', name: 'Cold Corner', level: 9, trick: 'ice', fish: [F('icicle', 'Icicle Smelt', 'slim', 0x8fd4f0, 0xffffff, '', 12, 'Brittle. Do not laugh at it.'), F('mittenfish', 'Mitten Fish', 'round', 0xd84a5a, 0xffffff, 'scarf', 24, 'Lost its other half last winter.'), F('snowtrout', 'Snow Trout', 'slim', 0xe8f2fa, 0x7ab0d8, 'crystals', 52, 'Melts slowly, if you let it.'), F('frostqueen', 'The Cold Shoulder', 'long', 0x9fd8f8, 0x5a7ad0, 'crown', 150, 'Turns away from everybody.')] },
    { id: 'ruins', name: 'Broken Pier', level: 13, trick: 'heavy', fish: [F('potsherd', 'Pot Sherd', 'flat', 0xc8743c, 0xf0c890, '', 16, 'Older than the pot.'), F('legionfish', 'Legion Herring', 'slim', 0xb8b4a8, 0xc8402c, 'crest', 25, 'Only ever turns left.'), F('columnfish', 'Column Grouper', 'fat', 0xe8dcc0, 0xb8a888, 'stone', 70, 'Holds up nothing now. Still proud.'), F('senator', 'Senator Gillius', 'fat', 0xf2ead6, 0xa83a5a, 'laurel', 110, 'Talks for an hour, then does nothing.')] },
    { id: 'crystals', name: 'Glass Shallows', level: 17, trick: 'twin', fish: [F('glassling', 'Glassling', 'slim', 0xb88af0, 0xf4e8ff, '', 10, 'You can see what it had for breakfast.'), F('prismfish', 'Prism Fish', 'flat', 0xff9ad0, 0x8fd8ff, 'crystals', 28, 'Every side has a favourite colour.'), F('runeray', 'Rune Ray', 'ray', 0x7a5ad0, 0xb8f0ff, 'runes', 80, 'Nobody can read it. It is a shopping list.'), F('mirrorlord', 'The Fish In The Mirror', 'round', 0xe8e0ff, 0xb07aff, 'mirror', 95, 'It caught you.')] },
    { id: 'obsidian', name: 'Lava Bank', level: 21, trick: 'hot', fish: [F('coalfish', 'Coalfish', 'round', 0x2a2226, 0xff6a2a, '', 17, 'Ready to eat.'), F('emberel', 'Ember Eel', 'long', 0xff5a1c, 0xffd45c, 'flames', 60, 'Do not hold it for long.'), F('slagshark', 'Slag Shark', 'shark', 0x4a3a40, 0xff8a3c, 'cracks', 140, 'Its teeth are hot. So is its temper.'), F('magmaduke', 'The Duke Of Burning', 'shark', 0x1c1418, 0xffb030, 'crown', 260, 'He boils when you forget his title.')] },
    { id: 'desert', name: 'Jar Beach', level: 25, trick: 'dive', fish: [F('sandeel', 'Sand Eel', 'long', 0xe8c88a, 0xb88a4a, '', 30, 'Thinks the sea is a wet desert.'), F('dunefin', 'Dunefin', 'slim', 0xd8a45c, 0xfff0c8, 'stripes', 34, 'Has never been thirsty.'), F('jarfish', 'Jar Crab', 'crab', 0xc8743c, 0x3f8f96, 'jar', 40, 'Lives in a vase. Pays no rent.'), F('pharaoh', 'Pharaoh Fish', 'long', 0xf0b83c, 0x2f6fb0, 'mask', 170, 'Two thousand years old and still not awake.')] },
    { id: 'coral', name: 'Pearl Steps', level: 30, trick: 'current', fish: [F('clownie', 'Tickle Fish', 'flat', 0xff8a4a, 0xffffff, 'stripes', 13, 'Laughs before you do.'), F('seapony', 'Sea Pony', 'pony', 0xf0b04a, 0xff7aa0, '', 20, 'For very small knights.'), F('jellybell2', 'Wedding Jelly', 'jelly', 0xffc8e8, 0xffffff, 'veil', 55, 'Somebody left it at the altar.'), F('leviathan', 'Small Leviathan', 'long', 0x2f8a9a, 0x8af0d8, 'lantern', 310, 'The big one is its mother.')] },
    { id: 'candy', name: 'Syrup Shore', level: 35, trick: 'sticky', fish: [F('gummy', 'Gummy Guppy', 'round', 0xff6a9a, 0xffc8dc, '', 11, 'Chew carefully, it chews back.'), F('licorice', 'Licorice Eel', 'long', 0x2a1c2c, 0xd84a7a, 'swirl', 70, 'Some like it. Nobody knows why.'), F('donutray', 'Donut Ray', 'ray', 0xf6a8c8, 0x8a5a34, 'sprinkles', 85, 'The hole is the best part.'), F('sugarwhale', 'Sir Sweet Tooth', 'fat', 0xffd8e8, 0xb06ae0, 'cherry', 240, 'He has one tooth. It is very sweet.')] },
    { id: 'carnival', name: 'Laughing Pier', level: 40, trick: 'trick', fish: [F('ticketfish', 'Ticket Fish', 'flat', 0xf6ead0, 0xc8385a, '', 15, 'Good for one ride.'), F('balloonfish', 'Balloon Puffer', 'round', 0xe8485a, 0xffd45c, 'string', 30, 'Do not let go.'), F('mimefish', 'Mime Carp', 'fat', 0xf4f0ec, 0x1c1a20, 'mime', 60, 'It is in a box. You cannot see the box.'), F('ringmaster', 'The Ringmaster', 'long', 0xb0203c, 0xf0b83c, 'tophat', 190, 'Ladies and gentlemen, he is on your hook.')] },
    { id: 'clock', name: 'Oil Dock', level: 46, trick: 'tick', fish: [F('screwfish', 'Screwfish', 'slim', 0xb8c0cc, 0x7a828e, '', 14, 'Turns right to swim, left to stop.'), F('tinfish', 'Wind-up Sardine', 'slim', 0xd8a04a, 0x8a5a34, 'key', 22, 'Has about four minutes left.'), F('gearray', 'Gear Ray', 'ray', 0xc8803c, 0x4a4c54, 'gears', 90, 'Goes round, and gets there.'), F('grandfather', 'Grandfather Pike', 'long', 0x6a4028, 0xf0c860, 'clock', 200, 'Says the time every hour. It is always wrong.')] },
    { id: 'sky', name: 'Edge Of The Clouds', level: 52, trick: 'wind', fish: [F('breezeling', 'Breezeling', 'slim', 0xe8f6ff, 0x9fd0f8, 'wings', 12, 'Lands sometimes, by mistake.'), F('kitefish', 'Kite Fish', 'flat', 0xff8a5a, 0x5ad0c0, 'ribbon', 35, 'Somebody is looking for it.'), F('cloudpuff', 'Cloud Puffer', 'round', 0xffffff, 0xc8d8f0, 'cloud', 62, 'Light rain inside.'), F('thunderwhale', 'Whale Of The First Rain', 'fat', 0x5a6a9a, 0xfff08a, 'bolt', 420, 'Weighs less than you think. Everything does, up here.')] },
    { id: 'dark', name: 'Where It Is Quiet', level: 58, trick: 'dark', fish: [F('gloomlet', 'Gloomlet', 'round', 0x3a3050, 0x9a7ad8, '', 13, 'It is not sad. That is its face.'), F('lampeye', 'Lamp Eye', 'slim', 0x1c1a2c, 0xffe07a, 'lantern', 30, 'Leaves a light on for you.'), F('bonefish', 'Bone Bream', 'flat', 0xf0ead8, 0x3a3040, 'bones', 66, 'Already finished.'), F('ratfish', 'The Fish That Was A King', 'fat', 0x5a4a70, 0xf0b83c, 'crown', 180, 'He wanted cheese too.')] },
    { id: 'saffra', name: 'The Third Pier', level: 60, trick: 'busy', fish: [F('saffronfin', 'Saffron Fin', 'slim', 0xf08a1c, 0xffe0a0, '', 17, 'Costs more than you do.'), F('tilefish', 'Tile Fish', 'flat', 0x3f8fd0, 0xf6e6c4, 'tiles', 32, 'Fell off a palace.'), F('carpetray', 'Flying Carpet Ray', 'ray', 0xb8384c, 0xf0b83c, 'fringe', 120, 'Two slimes fit on it. Three argue.'), F('lampgenie', 'Three Wishes Fish', 'fat', 0x2f6fc8, 0xf0c04a, 'lamp', 160, 'You used two of them to catch it.')] },
    { id: 'wreck', name: 'Bone Bay', level: 63, trick: 'anchor', fish: [F('rustling', 'Rustling', 'slim', 0xa85a34, 0xd89a6a, '', 16, 'Older than water, it says.'), F('pegleg', 'Peg Leg Crab', 'crab', 0x8a3a3a, 0xd8c49a, 'eyepatch', 38, 'Has been left by every ship.'), F('mapfish', 'Map Flounder', 'flat', 0xe8d8a8, 0x8a5a34, 'cross', 72, 'The treasure is where it was. It was here.'), F('captain', 'Captain Without A Ship', 'shark', 0x3a4a5a, 0xc8a24a, 'hat', 290, 'He goes down with everything.')] },
    { id: 'bamboo', name: 'Carp Pond', level: 75, trick: 'shy', fish: [F('inkling', 'Ink Dot', 'round', 0x2a2a34, 0xf6f2e6, '', 9, 'One brush stroke. Finished.'), F('paperkoi', 'Paper Koi', 'slim', 0xf6f2ea, 0xd83a2c, 'folds', 36, 'Folded eleven times. Do not get it wet.'), F('lanternkoi', 'Lantern Koi', 'fat', 0xd84030, 0xffd45c, 'lantern', 78, 'It carries a wish that is not yours.'), F('dragonkoi', 'Almost A Dragon', 'long', 0xe8b030, 0xd83a2c, 'whiskers', 230, 'One more waterfall.')] },
    { id: 'temple', name: 'Frog Pool', level: 82, trick: 'hop', fish: [F('tadpole', 'Big Tadpole', 'round', 0x4a5a3a, 0xc8d86a, '', 12, 'Will be somebody one day.'), F('leaffish', 'Leaf Fish', 'flat', 0x3f9a4a, 0xa8d85a, 'leaf', 29, 'Autumn makes it nervous.'), F('idolfish', 'Idol Fish', 'fat', 0x8a8e7c, 0x3fae7c, 'stone', 88, 'Winks when nobody is there.'), F('feathered', 'Fish With Feathers', 'long', 0x2f9a6a, 0xe8485a, 'feathers', 250, 'Everybody told it that it cannot fly.')] },
    { id: 'sea', name: 'Open Sea', level: 40, trick: 'deep', boat: true, fish: [F('silverling', 'Silverling', 'slim', 0xc8d8e4, 0x5a8ab0, '', 21, 'There are more of it than of anything.'), F('sailorfin', 'Sailor Mackerel', 'slim', 0x2f5f9a, 0xffffff, 'stripes', 40, 'Has a slime in every harbour.'), F('moonfish', 'Moon Fish', 'flat', 0xf0e4b8, 0xa89c78, 'craters', 150, 'Only half of it is ever there.'), F('stormtuna', 'Storm Tuna', 'shark', 0x3f4f7a, 0xd8e8ff, 'bolt', 210, 'Comes when it rains.'), F('krakling', 'Krakling', 'squid', 0xd85a7a, 0xffc8a0, '', 90, 'Eight arms, and it wants a hug.'), F('oldsea', 'The One That Got Away', 'fat', 0x1f3f5a, 0x8ad0e0, 'hooks', 520, 'Everybody has told you about it.')] }
  ];
  const all = {}; places.forEach(q => q.fish.forEach((f, i) => { f.rarity = q.fish.length === 4 ? i : [0, 1, 1, 2, 2, 3][i]; f.place = q.id; all[f.id] = f; })); const byId = Object.fromEntries(places.map(q => [q.id, q])), junk = [{ id: 'boot', name: 'A boot', text: 'Not your size.' }, { id: 'bottle', name: 'A letter in a bottle', text: 'It says: send more bottles.' }, { id: 'spoon', name: 'A spoon', text: 'The cook has been looking for it.' }];

  // ------------------------------------------------------------ what bites. streak: how many you caught in a row.
  function bite(place, level, bait, streak, rnd) {
    const r0 = rnd(); if (r0 < .05) return { chest: true }; if (r0 < .085 && bait === 'bread') return { junk: junk[Math.floor(rnd() * junk.length)] };
    const luck = baits[bait].luck * (1 + level * .035) * (1 + Math.min(10, streak) * .05), w = [100 / Math.sqrt(luck), 34 * Math.sqrt(luck), 9 * luck, 1.5 * luck], list = place.fish, per = [0, 1, 2, 3].map(r => list.filter(f => f.rarity === r).length); let sum = 0; const p = list.map(f => sum += w[f.rarity] / per[f.rarity]), at = rnd() * sum, f = list[p.findIndex(v => at < v)]; const big = .62 + rnd() * .5 + (rnd() < .12 ? .25 : 0); return { fish: f, cm: Math.max(3, Math.round(f.cm * big)) };
  }
  // How many fish go into the ship. Without a ship you have a bucket. cratesFor: boxes on the cart.
  const BUCKET = 5, room = hold => hold ? Math.round(18 + hold * .3) : BUCKET, count = box => Object.values(box).reduce((s, k) => s + k[0], 0), cratesFor = fish => clamp(Math.ceil(fish / 2), 1, 80);
  // Fusion cores for what you sell. share: how much of it arrived.
  const CORES = [1 / 3, 1, 3, 12], cores = (box, share = 1) => { const sum = Object.entries(box).reduce((s, [id, k]) => s + CORES[all[id].rarity] * k[0], 0) * share; return sum > 0 ? Math.max(1, Math.round(sum)) : 0; };
  const price = (f, cm, times = 1) => Math.max(1, Math.round(rarity[f.rarity].coin * (6 + byId[f.place].level) * (.6 + .4 * cm / f.cm) * times));
  const xpOf = (f, perfect) => Math.round(rarity[f.rarity].xp * (1 + byId[f.place].level * .012) * (perfect ? 1.5 : 1));
  // Three fish are wanted every day. They pay three times as much. known: places you have been to.
  function wanted(day, known) { const list = places.filter(q => known.includes(q.id)).flatMap(q => q.fish.filter(f => f.rarity < 3)); if (!list.length) return []; const out = []; for (let i = 0; out.length < Math.min(3, list.length); i++) { const v = Math.sin(day * 12.9898 + i * 78.233) * 43758.5453, f = list[Math.floor((v - Math.floor(v)) * list.length)]; if (!out.includes(f.id)) out.push(f.id); } return out; }

  // ------------------------------------------------------------ the fight. Everything is between 0 and 1. dir: where you push the float, -1 to 1.
  function fight(f, trick, rodAt, level, rnd) {
    const rod = rods[rodAt] || rods[0], r = f.rarity, wide = clamp(.25 + rod.zone + level * .0016 - r * .030, .10, .42) * ({ sticky: 1.2, heavy: .76, busy: .92, dark: 1.12, twin: .82, hop: 1.08, trick: 1.05 }[trick] || 1), quick = (.30 + r * .10) * ({ heavy: .5, sticky: .55, busy: 1.4, deep: 1.05, shy: .72, hop: .9 }[trick] || 1);
    const s = { x: .5, v: 0, zone: .5, zv: 0, to: .5, wait: .8, wide, two: null, stamina: 1, line: 1, t: 0, over: '', perfect: true, away: 0, seen: 1, inside: false, push: 0, blink: false, beat: 0 }, tired = [5.2, 7, 10, 15][r] * (trick === 'deep' ? 1.3 : trick === 'hot' ? .72 : 1) / rod.pull; let hold = 0;
    const room = () => .5 * s.wide, far = () => { const m = room(); let to = m + rnd() * (1 - 2 * m); if (Math.abs(to - s.zone) < .16) to = clamp(s.zone + (rnd() < .5 ? -1 : 1) * (.2 + rnd() * .25), m, 1 - m); return to; };
    if (trick === 'twin') s.two = .8; if (trick === 'trick') s.two = .2;
    s.step = (dt, dir) => {
      if (s.over) return s; dt = Math.min(.05, dt); s.t += dt; dir = clamp(dir, -1, 1); const m = room();
      // The fish.
      s.wait -= dt; const beat = Math.floor(s.t / .75), tick = beat !== s.beat; s.beat = beat;
      if (s.wait <= 0) { s.to = far(); s.wait = (1.15 + rnd() * 1.5) * (1 - r * .10); if (trick === 'dive') hold = .55; if (trick === 'hop') s.zv = 0; }
      if (trick === 'tick') { if (tick) { s.zone = clamp(s.zone + clamp(s.to - s.zone, -.17, .17), m, 1 - m); } }
      else if (trick === 'hop') { if (tick) s.hopTo = clamp(s.zone + clamp(s.to - s.zone, -.24, .24), m, 1 - m); s.zone += ((s.hopTo ?? s.zone) - s.zone) * (1 - Math.exp(-dt * 11)); }
      else if (trick === 'dive' && hold > 0) { hold -= dt; if (hold <= 0) s.zone = s.to; }
      else { const want = clamp((s.to - s.zone) * 3.2, -quick, quick); s.zv += (want - s.zv) * (1 - Math.exp(-dt * 5)); s.zone = clamp(s.zone + s.zv * dt, m, 1 - m); }
      s.down = trick === 'dive' && hold > 0; if (trick === 'shy' && Math.abs(s.v) > .62) s.zone = clamp(s.zone + Math.sign(s.v) * dt * .35, m, 1 - m);
      if (trick === 'twin') s.two = clamp(1 - s.zone + .12 * Math.sin(s.t * .9), m, 1 - m); if (trick === 'trick') { s.two = clamp(s.zone + (s.zone > .5 ? -.42 : .42) + .05 * Math.sin(s.t * 1.7), m, 1 - m); s.blink = s.t % 1.1 < .5; }
      s.seen = trick === 'fog' ? clamp(.5 + .75 * Math.sin(s.t * 1.5), .06, 1) : 1;
      // Your float.
      const slow = trick === 'sticky' ? .55 : 1, grip = trick === 'ice' ? 2.1 : 8.5; s.push = trick === 'current' ? .26 * Math.sin(s.t * .55) : trick === 'wind' ? (s.t % 4.2 < 1.1 ? .42 * (Math.floor(s.t / 4.2) % 2 ? 1 : -1) : 0) : trick === 'anchor' ? -.24 : 0; s.v += (dir * .92 * slow - s.v) * (1 - Math.exp(-dt * grip)); s.x += (s.v + s.push) * dt; if (s.x < 0 || s.x > 1) { s.x = clamp(s.x, 0, 1); s.v *= -.2; }
      const in1 = !s.down && Math.abs(s.x - s.zone) < m + .008, in2 = trick === 'twin' && Math.abs(s.x - s.two) < m * .8; s.inside = in1 || in2; s.double = in2 && !in1;
      if (s.t > 1.1) { if (s.inside) { s.stamina -= dt / tired * (s.double ? 2 : 1); s.line = Math.min(1, s.line + dt * .02); s.away = 0; } else if (!s.down) { s.away += dt; if (s.away > .22) { s.line -= dt / rod.line; s.stamina = Math.min(1, s.stamina + dt * .035); if (s.away > .5) s.perfect = false; } } if (trick === 'hot') s.line -= dt / rod.line * .16; }
      if (s.stamina <= 0) s.over = 'won'; else if (s.line <= 0) s.over = 'lost'; return s;
    }; return s;
  }

  // ------------------------------------------------------------ your fishing book, as it is saved
  function clean(raw) {
    const n = (v, hi = 1e9) => Math.floor(clamp(Number(v) || 0, 0, hi)), out = { xp: n(raw?.xp, 1e6), rod: n(raw?.rod, rods.length - 1), bait: { jelly: n(raw?.bait?.jelly, 999), star: n(raw?.bait?.star, 999) }, use: baitIds.includes(raw?.use) ? raw.use : 'bread', dex: {}, keep: {}, cart: {}, seen: [], done: [], day: n(raw?.day, 1e6), paid: [], streak: n(raw?.streak, 999), n: n(raw?.n) };
    for (const id of Object.keys(all)) { const d = raw?.dex?.[id]; if (Array.isArray(d) && d[0] > 0) out.dex[id] = [n(d[0]), n(d[1], 9999)]; for (const box of ['keep', 'cart']) { const k = raw?.[box]?.[id]; if (Array.isArray(k) && k[0] > 0) out[box][id] = [n(k[0], 9999), n(k[1])]; } } for (const q of places) { if (raw?.seen?.includes?.(q.id)) out.seen.push(q.id); if (raw?.done?.includes?.(q.id)) out.done.push(q.id); } if (Array.isArray(raw?.paid)) out.paid = raw.paid.filter(id => all[id]).slice(0, 3); return out;
  }

  // ------------------------------------------------------------ where you stand: x, z, which way the water is, how far you cast, and 1 for a pond.
  // Looked for once by a robot: at the edge of the water, nothing in the way, no monsters near.
  const spots = [
    ['meadow', 274.0, -124.9, 1.64, 6.5], ['lake', 17.9, -337.3, 3.07, 6.5],
    ['ruins', -314.2, 143.2, -0.92, 6.5],
    ['crystals', 295.3, 133.6, 1.12, 6.5],
    ['hollow', 85.5, 157.8, -0.61, 7.4, 1],
    ['obsidian', -166.4, -40.1, 4.45, 3.4, 1],
    ['desert', -657.5, -106.1, 1.33, 6.5],
    ['coral', -1344.7, 606.6, -2.99, 6.5],
    ['candy', -445.8, 733.3, -2.17, 6.5],
    ['carnival', 417.8, 703.8, -1.36, 6.5],
    ['clock', 1134.2, 1267.3, -0.30, 6.5],
    ['sky', 1034.7, -218.1, 0.70, 6.5],
    ['dark', -1187.9, -1292.5, 1.11, 6.5],
    ['wreck', 1039.1, -1858.7, -0.06, 6.5],
    ['saffra', 752.0, -1692.6, 0.00, 6.5],
    ['bamboo', 388.0, -2349.5, 3.14, 5.5, 1],
    ['temple', 960.0, -2277.5, 3.14, 5.0, 1]
  ].map(([id, x, z, yaw, cast, pond]) => ({ ...byId[id], id, x, z, yaw, cast, pond: !!pond }));
  return Object.freeze({ MAX, EVERY, need, points, levelOf, rarity, rods, baits, baitIds, tricks, places, byId, all, junk, bite, price, xpOf, wanted, fight, clean, spots, room, count, cratesFor, BUCKET, cores });
})();
