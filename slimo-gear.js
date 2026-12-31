'use strict';
// Swords, shields, helmets, armour and charms: what they are, what they do, and how they drop.
// No drawing here. The browser and the online Worker both run this file. Load it before slimo-realm.js.
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
  const slots = { weapon: 'Sword', shield: 'Shield', helm: 'Helmet', armor: 'Armour', charm: 'Charm', boots: 'Boots' }, slotIds = Object.keys(slots);
  const rarities = [{ name: 'Common', color: 0xb9c6bd, mult: 1 }, { name: 'Fine', color: 0x7ddc5a, mult: 1.2 }, { name: 'Rare', color: 0x4fb4ff, mult: 1.45 }, { name: 'Epic', color: 0xb777ff, mult: 1.75 }, { name: 'Legendary', color: 0xffb52c, mult: 2.15 }, { name: 'Mythic', color: 0xff3f7f, mult: 2.6 }], MYTHIC = 5;
  const SPAN = [0, 1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 58, 61, 64, 67, 70, 73, 76, 80, 90, 100, 110, 120, 125], MAX_UP = 5, BAG = 96, MAX_LEVEL = 250;
  const span = (tier, level) => { SPAN[tier] = level; }; // A country that was added later tells which level its things have.
  // tier is the first zone tier it drops in; least is its lowest rarity. k scales its main number.
  const B = (slot, name, tier, least, k, extra = {}) => ({ slot, name, tier, least, k, ...extra });
  const bases = {
    twig: B('weapon', 'Sturdy Twig', 1, 0, .8, { text: 'Every hero starts somewhere.' }),
    shortsword: B('weapon', 'Town Sword', 1, 0, 1, { set: 'knight', text: 'Straight, sharp, honest.' }),
    candycane: B('weapon', 'Candy Cane', 1, 1, 1, { fx: 'leech', text: 'Slaps heal you for 1% of your health.' }),
    smackerel: B('weapon', 'The Smackerel', 2, 1, .95, { fx: 'push', text: 'A whole fish. Enemies fly twice as far.' }),
    cleaver: B('weapon', 'Butcher’s Cleaver', 2, 0, 1.15, { text: 'Short, heavy, rude.' }),
    rapier: B('weapon', 'Needle', 2, 1, .95, { reach: .7, crit: .06, text: 'Longer reach and +6% critical chance.' }),
    frostfang: B('weapon', 'Frostfang', 3, 2, 1, { set: 'crystal', fx: 'frost', text: 'Slaps chill enemies and slow them.' }),
    katana: B('weapon', 'Moon Katana', 3, 2, 1.05, { crit: .1, reach: .3, text: '+10% critical chance.' }),
    emberbrand: B('weapon', 'Emberbrand', 3, 2, 1, { set: 'dragon', fx: 'burn', text: 'Slaps set enemies on fire.' }),
    stormpiercer: B('weapon', 'Stormpiercer', 4, 2, 1, { fx: 'storm', text: 'Every third slap throws lightning at 3 enemies.' }),
    colossus: B('weapon', 'Giant’s Toothpick', 4, 2, 1.25, { reach: .8, text: 'Enormous. Reaches very far.' }),
    voidreaver: B('weapon', 'Voidreaver', 5, 3, 1.2, { fx: 'leech', crit: .05, text: 'Slaps heal you for 1% of your health.' }),
    starblade: B('weapon', 'Starfall', 5, 4, 1.25, { fx: 'storm', crit: .08, reach: .4, text: 'Every third slap calls down the sky.' }),

    potlid: B('shield', 'Pot Lid', 1, 0, .8, { block: .03, text: 'Smells of soup.' }),
    roundshield: B('shield', 'Oak Shield', 1, 0, 1, { block: .05, text: 'Solid wood, iron rim.' }),
    turtle: B('shield', 'Turtle Back', 2, 1, 1.1, { block: .07, text: 'The turtle is fine.' }),
    kite: B('shield', 'Knight’s Kite', 3, 1, 1.15, { set: 'knight', block: .07, text: 'Covers everything that matters.' }),
    aegis: B('shield', 'Crystal Aegis', 4, 2, 1.2, { set: 'crystal', block: .09, text: 'Light bends around it.' }),
    sunguard: B('shield', 'Sunguard', 5, 3, 1.3, { set: 'dragon', block: .12, text: 'Blocks more hits than any other.' }),

    leafcap: B('helm', 'Leather Cap', 1, 0, .85, { text: 'Keeps the goo in.' }),
    bucket: B('helm', 'Bucket Helm', 1, 0, 1, { text: 'It is a bucket.' }),
    gladiator: B('helm', 'Gladiator Helm', 2, 1, 1.1, { text: 'The crest is the important part.' }),
    knighthelm: B('helm', 'Knight’s Helm', 3, 1, 1.15, { set: 'knight', text: 'Visor up, so people see you smile.' }),
    crystalhelm: B('helm', 'Crystal Circlet', 4, 2, 1.15, { set: 'crystal', haste: .04, text: 'Skills recharge 4% faster.' }),
    dragonhelm: B('helm', 'Dragon Helm', 5, 3, 1.3, { set: 'dragon', might: .05, text: '+5% damage.' }),

    vest: B('armor', 'Leather Vest', 1, 0, .85, { text: 'One size fits all slimes.' }),
    chain: B('armor', 'Chainmail', 1, 1, 1, { text: 'Jingles when you bounce.' }),
    plate: B('armor', 'Knight’s Plate', 2, 1, 1.15, { set: 'knight', text: 'Polished every morning.' }),
    samuraiplate: B('armor', 'Lacquer Armour', 3, 2, 1.15, { crit: .04, text: '+4% critical chance.' }),
    crystalplate: B('armor', 'Crystal Plate', 4, 2, 1.2, { set: 'crystal', haste: .05, text: 'Skills recharge 5% faster.' }),
    dragonplate: B('armor', 'Dragon Plate', 5, 3, 1.35, { set: 'dragon', might: .06, text: '+6% damage.' }),

    cutlass: B('weapon', 'Pirate Cutlass', 1, 1, 1.10, { set: 'pirate', text: 'Pirate set.' }),
    wheel: B('shield', 'Ship’s Wheel', 1, 1, 1.10, { block: 0.05, set: 'pirate', text: 'Pirate set.' }),
    tricorn: B('helm', 'Captain’s Hat', 1, 1, 1.10, { set: 'pirate', text: 'Pirate set.' }),
    piratecoat: B('armor', 'Pirate Coat', 1, 1, 1.10, { set: 'pirate', text: 'Pirate set.' }),
    stinger: B('weapon', 'Stinger', 1, 1, 1.10, { reach: 0.5, set: 'bee', text: 'Honey set.' }),
    honeycomb: B('shield', 'Honeycomb', 1, 1, 1.10, { block: 0.05, set: 'bee', text: 'Honey set.' }),
    beehood: B('helm', 'Bee Hood', 1, 1, 1.10, { set: 'bee', text: 'Honey set.' }),
    beesuit: B('armor', 'Bee Suit', 1, 1, 1.10, { set: 'bee', text: 'Honey set.' }),
    waraxe: B('weapon', 'War Axe', 2, 1, 1.17, { set: 'viking', text: 'Viking set.' }),
    vikingshield: B('shield', 'Longship Shield', 2, 1, 1.17, { block: 0.07, set: 'viking', text: 'Viking set.' }),
    vikinghelm: B('helm', 'Viking Helm', 2, 1, 1.17, { set: 'viking', text: 'Viking set.' }),
    vikingfur: B('armor', 'Bear Fur', 2, 1, 1.17, { set: 'viking', text: 'Viking set.' }),
    scythe: B('weapon', 'Harvest Scythe', 2, 1, 1.17, { reach: 0.6, set: 'pumpkin', text: 'Pumpkin King set.' }),
    pumpkinshield: B('shield', 'Pie Dish', 2, 1, 1.17, { block: 0.06, set: 'pumpkin', text: 'Pumpkin King set.' }),
    pumpkinhead: B('helm', 'Pumpkin Head', 2, 1, 1.17, { set: 'pumpkin', text: 'Pumpkin King set.' }),
    pumpkincoat: B('armor', 'Patchwork Coat', 2, 1, 1.17, { set: 'pumpkin', text: 'Pumpkin King set.' }),
    swordfish: B('weapon', 'Swordfish', 2, 2, 1.20, { set: 'shark', text: 'Shark set.' }),
    anchor: B('shield', 'Anchor', 2, 2, 1.20, { block: 0.08, set: 'shark', text: 'Shark set.' }),
    sharkhood: B('helm', 'Shark Hood', 2, 2, 1.20, { set: 'shark', text: 'Shark set.' }),
    sharksuit: B('armor', 'Shark Suit', 2, 2, 1.20, { set: 'shark', text: 'Shark set.' }),
    kunai: B('weapon', 'Shadow Blade', 3, 2, 1.27, { crit: 0.08, set: 'ninja', text: 'Ninja set.' }),
    shuriken: B('shield', 'Giant Star', 3, 2, 1.27, { block: 0.06, set: 'ninja', text: 'Ninja set.' }),
    ninjahood: B('helm', 'Ninja Hood', 3, 2, 1.27, { set: 'ninja', text: 'Ninja set.' }),
    ninjasuit: B('armor', 'Ninja Suit', 3, 2, 1.27, { set: 'ninja', text: 'Ninja set.' }),
    khopesh: B('weapon', 'Golden Khopesh', 3, 2, 1.27, { set: 'pharaoh', text: 'Pharaoh set.' }),
    scarabshield: B('shield', 'Scarab Shield', 3, 2, 1.27, { block: 0.08, set: 'pharaoh', text: 'Pharaoh set.' }),
    nemes: B('helm', 'Nemes Crown', 3, 2, 1.27, { set: 'pharaoh', text: 'Pharaoh set.' }),
    pharaohrobe: B('armor', 'Pharaoh Collar', 3, 2, 1.27, { set: 'pharaoh', text: 'Pharaoh set.' }),
    lollipop: B('weapon', 'Lollipop', 3, 2, 1.27, { set: 'candy', text: 'Sugar set.' }),
    cookie: B('shield', 'Giant Cookie', 3, 2, 1.27, { block: 0.08, set: 'candy', text: 'Sugar set.' }),
    cakehat: B('helm', 'Cake Hat', 3, 2, 1.27, { set: 'candy', text: 'Sugar set.' }),
    candysuit: B('armor', 'Candy Suit', 3, 2, 1.27, { set: 'candy', text: 'Sugar set.' }),
    laser: B('weapon', 'Laser Sword', 4, 2, 1.34, { crit: 0.06, set: 'robot', text: 'Robot set.' }),
    gearshield: B('shield', 'Iron Gear', 4, 2, 1.34, { block: 0.09, set: 'robot', text: 'Robot set.' }),
    robothead: B('helm', 'Robot Head', 4, 2, 1.34, { set: 'robot', text: 'Robot set.' }),
    robotsuit: B('armor', 'Robot Body', 4, 2, 1.34, { set: 'robot', text: 'Robot set.' }),
    icicle: B('weapon', 'Winter’s Edge', 4, 3, 1.37, { set: 'frostking', text: 'Frost King set.' }),
    snowflake: B('shield', 'Snowflake', 4, 3, 1.37, { block: 0.09, set: 'frostking', text: 'Frost King set.' }),
    frostcrown: B('helm', 'Frost Crown', 4, 3, 1.37, { set: 'frostking', text: 'Frost King set.' }),
    frostrobe: B('armor', 'Frost Robe', 4, 3, 1.37, { set: 'frostking', text: 'Frost King set.' }),
    halberd: B('weapon', 'Dawn Blade', 5, 3, 1.44, { reach: 0.5, set: 'angel', text: 'Angel set.' }),
    wingshield: B('shield', 'Wing Shield', 5, 3, 1.44, { block: 0.1, set: 'angel', text: 'Angel set.' }),
    halohelm: B('helm', 'Halo', 5, 3, 1.44, { set: 'angel', text: 'Angel set.' }),
    angelrobe: B('armor', 'Angel Robe', 5, 3, 1.44, { set: 'angel', text: 'Angel set.' }),
    nightfall: B('weapon', 'Nightfall', 5, 3, 1.44, { crit: 0.08, set: 'shadow', text: 'Shadow King set.' }),
    eyeshield: B('shield', 'Watching Eye', 5, 3, 1.44, { block: 0.1, set: 'shadow', text: 'Shadow King set.' }),
    shadowhelm: B('helm', 'Shadow Crown', 5, 3, 1.44, { set: 'shadow', text: 'Shadow King set.' }),
    shadowplate: B('armor', 'Shadow Plate', 5, 3, 1.44, { set: 'shadow', text: 'Shadow King set.' }),

    // ---- 6.0
    pencil: B('weapon', 'Giant Pencil', 1, 0, 0.92, { text: 'Sharpen before battle.' }),
    mallet: B('weapon', 'Wooden Mallet', 1, 0, 1.02, { fx: 'push', text: 'Bonk. Enemies fly twice as far.' }),
    pan: B('weapon', 'Frying Pan', 1, 0, 1.0, { crit: .04, text: 'Breakfast is over. +4% critical chance.' }),
    pitchfork: B('weapon', 'Pitchfork', 1, 0, 0.98, { reach: .7, text: 'Longer reach. The hay misses it.' }),
    baguette: B('weapon', 'Old Baguette', 1, 1, 1.04, { fx: 'leech', text: 'Hard as stone. Still tasty, so it heals you.' }),
    banana: B('weapon', 'Fighting Banana', 2, 0, 1.04, { crit: .05, text: 'Slippery. +5% critical chance.' }),
    plunger: B('weapon', 'Royal Plunger', 2, 0, 1.02, { fx: 'push', text: 'Found in the Sewer Fort. Do not ask.' }),
    bonecleaver: B('weapon', 'Bone Cleaver', 2, 1, 1.14, { land: 'hollow', text: 'Something big did not need it any more.' }),
    trident: B('weapon', 'Swamp Trident', 2, 1, 1.08, { reach: .8, land: 'hollow', text: 'Three points, long reach.' }),
    scimitar: B('weapon', 'Wind Scimitar', 2, 1, 1.1, { crit: .05, reach: .2, text: 'Light and curved. +5% critical chance.' }),
    tideblade: B('weapon', 'Tide Sabre', 2, 2, 1.1, { fx: 'frost', land: 'lake', text: 'Ice water runs down the edge. Slows enemies.' }),
    claymore: B('weapon', 'Claymore', 2, 1, 1.22, { reach: .4, land: 'lake', text: 'Two hands. Or two blobs of goo.' }),
    pike: B('weapon', 'Siege Pike', 3, 1, 1.12, { reach: 1, land: 'ruins', text: 'The longest reach of them all.' }),
    guitar: B('weapon', 'Loud Guitar', 3, 1, 1.14, { fx: 'storm', text: 'Every third slap is a power chord.' }),
    skullmace: B('weapon', 'Skull Mace', 3, 2, 1.2, { crit: .06, text: 'It laughs when it hits. +6% critical chance.' }),
    warhammer: B('weapon', 'War Hammer', 3, 1, 1.26, { fx: 'push', land: 'ruins', text: 'Doors are only a suggestion.' }),
    sakura: B('weapon', 'Sakura Blade', 3, 2, 1.18, { crit: .1, text: 'Leaves petals behind. +10% critical chance.' }),
    bellhammer: B('weapon', 'Town Bell', 3, 2, 1.24, { fx: 'push', text: 'Ding. Enemies fly twice as far.' }),
    galeblade: B('weapon', 'Gale Sabre', 3, 2, 1.2, { fx: 'storm', reach: .3, text: 'Every third slap throws lightning.' }),
    amethyst: B('weapon', 'Amethyst Edge', 4, 2, 1.24, { fx: 'frost', land: 'crystals', text: 'Cold stone, warm colour.' }),
    chainsaw: B('weapon', 'Chain Sword', 4, 2, 1.26, { crit: .07, fx: 'burn', text: 'Very loud. Sets enemies on fire.' }),
    glaive: B('weapon', 'Night Glaive', 4, 2, 1.24, { reach: .9, crit: .05, text: 'A blade on a long stick. Simple.' }),
    moonslab: B('weapon', 'Moonslab', 4, 2, 1.36, { reach: .4, land: 'crystals', text: 'A piece of the moon with a handle.' }),
    sunsabre: B('weapon', 'Sun Sabre', 4, 3, 1.32, { fx: 'burn', crit: .05, text: 'Never set. Always burning.' }),
    odachi: B('weapon', 'Storm Odachi', 4, 3, 1.34, { fx: 'storm', reach: .6, text: 'Thunder comes with it.' }),
    pistonblade: B('weapon', 'Piston Sword', 5, 3, 1.36, { fx: 'push', crit: .05, land: 'obsidian', text: 'Steam does the hard work.' }),
    prismblade: B('weapon', 'Prism Blade', 5, 3, 1.38, { fx: 'storm', crit: .06, text: 'Seven colours, one slap.' }),
    buster: B('weapon', 'Dragonbuster', 5, 3, 1.5, { reach: .6, text: 'More a wall than a sword.' }),
    dawnbreaker: B('weapon', 'Dawnbreaker', 5, 4, 1.48, { fx: 'burn', crit: .1, text: 'Burns like the first morning.' }),
    worldender: B('weapon', 'World Ender', 5, 4, 1.6, { fx: 'quake', reach: .5, text: 'Every third slap cracks the ground open.' }),
    thornblade: B('weapon', 'Briar Blade', 1, 1, 1.14, { set: 'grove', land: 'meadow', text: 'Grove Warden set.' }),
    barkshield: B('shield', 'Living Bark', 1, 1, 1.14, { block: .06, set: 'grove', land: 'meadow', text: 'Grove Warden set.' }),
    antlerhelm: B('helm', 'Stag Antlers', 1, 1, 1.14, { set: 'grove', land: 'meadow', text: 'Grove Warden set.' }),
    leafmail: B('armor', 'Leaf Mail', 1, 1, 1.14, { set: 'grove', land: 'meadow', text: 'Grove Warden set.' }),
    venomfang: B('weapon', 'Venom Fang', 2, 1, 1.2, { set: 'bog', land: 'hollow', text: 'Bog Witch set.' }),
    lilyshield: B('shield', 'Lily Pad', 2, 1, 1.2, { block: .07, set: 'bog', land: 'hollow', text: 'Bog Witch set.' }),
    witchhat: B('helm', 'Witch Hat', 2, 1, 1.2, { set: 'bog', land: 'hollow', text: 'Bog Witch set.' }),
    mosscloak: B('armor', 'Moss Cloak', 2, 1, 1.2, { set: 'bog', land: 'hollow', text: 'Bog Witch set.' }),
    glacierblade: B('weapon', 'Glacier Blade', 2, 1, 1.22, { set: 'glacier', land: 'lake', text: 'Glacier set.' }),
    iceshield: B('shield', 'Ice Wall', 2, 1, 1.22, { block: .08, set: 'glacier', land: 'lake', text: 'Glacier set.' }),
    yetihood: B('helm', 'Yeti Hood', 2, 1, 1.22, { set: 'glacier', land: 'lake', text: 'Glacier set.' }),
    yeticoat: B('armor', 'Yeti Coat', 2, 1, 1.22, { set: 'glacier', land: 'lake', text: 'Glacier set.' }),
    legionblade: B('weapon', 'Legion Sword', 3, 2, 1.3, { reach: .3, set: 'legion', land: 'ruins', text: 'Crimson Legion set.' }),
    towershield: B('shield', 'Tower Shield', 3, 2, 1.3, { block: .1, set: 'legion', land: 'ruins', text: 'Crimson Legion set.' }),
    legionhelm: B('helm', 'Legion Helmet', 3, 2, 1.3, { set: 'legion', land: 'ruins', text: 'Crimson Legion set.' }),
    legionplate: B('armor', 'Legion Plate', 3, 2, 1.3, { set: 'legion', land: 'ruins', text: 'Crimson Legion set.' }),
    runeblade: B('weapon', 'Rune Blade', 4, 2, 1.36, { crit: .05, set: 'arcane', land: 'crystals', text: 'Arcanist set.' }),
    runeshield: B('shield', 'Rune Disc', 4, 2, 1.36, { block: .08, set: 'arcane', land: 'crystals', text: 'Arcanist set.' }),
    starhat: B('helm', 'Star Hat', 4, 2, 1.36, { haste: .03, set: 'arcane', land: 'crystals', text: 'Arcanist set.' }),
    starrobe: B('armor', 'Star Robe', 4, 2, 1.36, { haste: .04, set: 'arcane', land: 'crystals', text: 'Arcanist set.' }),
    magmahammer: B('weapon', 'Magma Hammer', 5, 3, 1.46, { crit: .03, set: 'magma', land: 'obsidian', text: 'Magma Titan set.' }),
    furnaceshield: B('shield', 'Furnace Door', 5, 3, 1.46, { block: .11, set: 'magma', land: 'obsidian', text: 'Magma Titan set.' }),
    magmahelm: B('helm', 'Magma Helm', 5, 3, 1.46, { set: 'magma', land: 'obsidian', text: 'Magma Titan set.' }),
    magmaplate: B('armor', 'Magma Plate', 5, 3, 1.46, { set: 'magma', land: 'obsidian', text: 'Magma Titan set.' }),
    clockhand: B('weapon', 'Clock Hand', 4, 3, 1.4, { reach: .5, set: 'clockwork', text: 'Clockwork set.' }),
    clockface: B('shield', 'Clock Face', 4, 3, 1.4, { block: .09, set: 'clockwork', text: 'Clockwork set.' }),
    cogcrown: B('helm', 'Cog Crown', 4, 3, 1.4, { set: 'clockwork', text: 'Clockwork set.' }),
    brasssuit: B('armor', 'Brass Suit', 4, 3, 1.4, { set: 'clockwork', text: 'Clockwork set.' }),
    comet: B('weapon', 'Comet Blade', 5, 4, 1.52, { crit: .08, set: 'cosmic', text: 'Cosmic set.' }),
    moonshield: B('shield', 'Full Moon', 5, 4, 1.52, { block: .12, set: 'cosmic', text: 'Cosmic set.' }),
    saturnhelm: B('helm', 'Saturn Helm', 5, 4, 1.52, { set: 'cosmic', text: 'Cosmic set.' }),
    galaxycoat: B('armor', 'Galaxy Coat', 5, 4, 1.52, { set: 'cosmic', text: 'Cosmic set.' }),
    bookshield: B('shield', 'Thick Book', 1, 0, 1.02, { block: .05, text: 'Nobody has read past page ten.' }),
    doorshield: B('shield', 'Front Door', 2, 0, 1.12, { block: .07, text: 'Number 25 wants it back.' }),
    mirrorshield: B('shield', 'Mirror Shield', 4, 2, 1.3, { block: .1, text: 'You look great in it.' }),
    gateshield: B('shield', 'Castle Gate', 5, 3, 1.42, { block: .13, text: 'Enough room behind it for two.' }),
    flowerband: B('helm', 'Flower Crown', 1, 0, 0.98, { life: 8, text: 'Smells better than the bucket.' }),
    conehat: B('helm', 'Road Cone', 1, 0, 1.04, { text: 'Warning: slime ahead.' }),
    fishbowl: B('helm', 'Fish Bowl', 2, 1, 1.14, { guard: .02, text: 'The fish is called Bob.' }),
    goldcrown: B('helm', 'Golden Crown', 4, 3, 1.34, { greed: .08, text: 'Heavy, and worth it. +8% coins.' }),
    barrel: B('armor', 'Old Barrel', 1, 0, 1.0, { text: 'Lost a bet.' }),
    bubblewrap: B('armor', 'Bubble Wrap', 2, 1, 1.14, { guard: .02, text: 'Pop. Pop. Pop.' }),
    tuxedo: B('armor', 'Dinner Suit', 3, 2, 1.22, { greed: .1, text: '+10% coins. People trust a suit.' }),
    royalcape: B('armor', 'Royal Mantle', 5, 3, 1.42, { might: .05, life: 40, text: '+5% damage and the best shoulders in town.' }),
    feather: B('charm', 'Swift Feather', 1, 1, 1, { pace: .025, text: 'You move faster.' }),
    frogcharm: B('charm', 'Jade Frog', 2, 1, 1, { life: 20, haste: .02, text: 'Health and faster skills.' }),
    snowglobe: B('charm', 'Snow Globe', 2, 1, 1, { guard: .035, text: 'Less damage taken.' }),
    medal: B('charm', 'War Medal', 3, 2, 1, { might: .05, life: 12, text: 'Damage and health.' }),
    runecharm: B('charm', 'Rune Stone', 4, 2, 1, { crit: .05, haste: .04, text: 'Critical hits and faster skills.' }),
    emberheart: B('charm', 'Ember Heart', 5, 3, 1, { might: .08, reap: .06, text: 'Damage, more against weak enemies.' }),

    acorn: B('charm', 'Lucky Acorn', 1, 0, 1, { life: 14, text: 'More health.' }),
    clover: B('charm', 'Clover Pin', 1, 1, 1, { crit: .05, text: 'More critical hits.' }),
    bell: B('charm', 'Clockwork Bell', 2, 1, 1, { haste: .05, text: 'Faster skills.' }),
    piggy: B('charm', 'Tiny Piggy', 2, 1, 1, { greed: .12, text: 'More coins.' }),
    fang: B('charm', 'Wolf Fang', 3, 2, 1, { might: .07, text: 'More damage.' }),
    heartgem: B('charm', 'Heart Gem', 4, 3, 1.2, { life: 30, guard: .03, text: 'More health, less damage taken.' }),

    // ---- 6.2: only their boss drops these. They never come from chests, shops or other monsters.
    nightfang: B('weapon', 'Night Fang', 1, 3, 1.28, { crit: .06, boss: 'brigand', set: 'nightstalker', text: 'Only the Shadow Brigand drops this.' }),
    nightbuckler: B('shield', 'Night Buckler', 1, 3, 1.28, { block: .07, boss: 'brigand', set: 'nightstalker', text: 'Only the Shadow Brigand drops this.' }),
    brigandhood: B('helm', 'Brigand’s Hood', 1, 3, 1.28, { pace: .02, boss: 'brigand', set: 'nightstalker', text: 'Only the Shadow Brigand drops this.' }),
    nightcloak: B('armor', 'Nightcloak', 1, 3, 1.28, { pace: .02, boss: 'brigand', set: 'nightstalker', text: 'Only the Shadow Brigand drops this.' }),
    sewerking: B('weapon', 'Sewer King', 2, 3, 1.34, { reach: .4, boss: 'abomination', set: 'sewerlord', text: 'Only the Sewer Abomination drops this.' }),
    sewergrate: B('shield', 'Sewer Grate', 2, 3, 1.34, { block: .08, boss: 'abomination', set: 'sewerlord', text: 'Only the Sewer Abomination drops this.' }),
    sludgecap: B('helm', 'Many-Eyed Slop', 2, 3, 1.34, { life: 18, boss: 'abomination', set: 'sewerlord', text: 'Only the Sewer Abomination drops this.' }),
    sludgemail: B('armor', 'Sludge Mail', 2, 3, 1.34, { life: 26, boss: 'abomination', set: 'sewerlord', text: 'Only the Sewer Abomination drops this.' }),
    soulreaper: B('weapon', 'Soul Reaper', 2, 3, 1.38, { reach: .7, boss: 'necromancer', set: 'lich', text: 'Only the Necromancer drops this.' }),
    tombshield: B('shield', 'Tombstone', 2, 3, 1.38, { block: .08, boss: 'necromancer', set: 'lich', text: 'Only the Necromancer drops this.' }),
    lichcrown: B('helm', 'Lich Crown', 2, 3, 1.38, { haste: .03, boss: 'necromancer', set: 'lich', text: 'Only the Necromancer drops this.' }),
    bonemail: B('armor', 'Bone Mail', 2, 3, 1.38, { haste: .03, boss: 'necromancer', set: 'lich', text: 'Only the Necromancer drops this.' }),
    warbanner: B('weapon', 'War Banner', 3, 3, 1.44, { reach: .5, boss: 'commander', set: 'warleader', text: 'Only the Renegade Commander drops this.' }),
    commandshield: B('shield', 'Commander’s Star', 3, 3, 1.44, { block: .1, boss: 'commander', set: 'warleader', text: 'Only the Renegade Commander drops this.' }),
    commanderhelm: B('helm', 'Commander’s Crest', 3, 3, 1.44, { might: .03, boss: 'commander', set: 'warleader', text: 'Only the Renegade Commander drops this.' }),
    commandplate: B('armor', 'Commander’s Plate', 3, 3, 1.44, { might: .03, boss: 'commander', set: 'warleader', text: 'Only the Renegade Commander drops this.' }),
    voidscepter: B('weapon', 'Void Scepter', 4, 3, 1.50, { crit: .07, boss: 'mage', set: 'corrupted', text: 'Only the Corrupted Mage drops this.' }),
    voideye: B('shield', 'Void Eye', 4, 3, 1.50, { block: .1, boss: 'mage', set: 'corrupted', text: 'Only the Corrupted Mage drops this.' }),
    mageeye: B('helm', 'Hat That Watches', 4, 3, 1.50, { haste: .04, boss: 'mage', set: 'corrupted', text: 'Only the Corrupted Mage drops this.' }),
    voidrobe: B('armor', 'Void Robe', 4, 3, 1.50, { haste: .04, boss: 'mage', set: 'corrupted', text: 'Only the Corrupted Mage drops this.' }),
    ironverdict: B('weapon', 'Iron Verdict', 5, 3, 1.62, { reach: .4, boss: 'warlord', set: 'ironlord', text: 'Only the Ironclad Warlord drops this.' }),
    bulwark: B('shield', 'The Bulwark', 5, 3, 1.62, { block: .14, boss: 'warlord', set: 'ironlord', text: 'Only the Ironclad Warlord drops this.' }),
    warlordhelm: B('helm', 'Warlord’s Horns', 5, 3, 1.62, { guard: .02, boss: 'warlord', set: 'ironlord', text: 'Only the Ironclad Warlord drops this.' }),
    ironclad: B('armor', 'Ironclad Plate', 5, 3, 1.62, { guard: .03, boss: 'warlord', set: 'ironlord', text: 'Only the Ironclad Warlord drops this.' }),
    kingslime: B('weapon', 'King Slime Sword', 4, 3, 1.58, { crit: .06, reach: .3, boss: 'raid', set: 'slimeking', text: 'Only the Colossal Slime drops this.' }),
    slimeshield: B('shield', 'Royal Blob', 4, 3, 1.58, { block: .11, boss: 'raid', set: 'slimeking', text: 'Only the Colossal Slime drops this.' }),
    slimecrown: B('helm', 'Slime King’s Crown', 4, 3, 1.58, { life: 40, boss: 'raid', set: 'slimeking', text: 'Only the Colossal Slime drops this.' }),
    slimerobe: B('armor', 'Slime King’s Robe', 4, 3, 1.58, { greed: .1, boss: 'raid', set: 'slimeking', text: 'Only the Colossal Slime drops this.' }),
    ...globalThis.SlimoIsleSets.bases(B) // 8.2: boots, and everything from the new islands.
  }, baseIds = Object.keys(bases);
  // The hero level a sword asks for. Until then it waits in the bag.
  const NEEDS = { twig: 1, shortsword: 1, candycane: 2, cutlass: 3, stinger: 4, cleaver: 5, smackerel: 5, rapier: 6, waraxe: 7, scythe: 7, swordfish: 8, frostfang: 10, katana: 12, emberbrand: 13, kunai: 13, khopesh: 14, lollipop: 15, stormpiercer: 17, colossus: 18, laser: 20, icicle: 22, voidreaver: 24, halberd: 26, nightfall: 28, starblade: 30, pencil: 1, mallet: 2, pan: 2, pitchfork: 3, baguette: 4, banana: 5, plunger: 5, bonecleaver: 6, trident: 7, scimitar: 8, tideblade: 9, claymore: 10, pike: 12, guitar: 12, skullmace: 13, warhammer: 14, sakura: 15, bellhammer: 16, galeblade: 16, amethyst: 17, chainsaw: 18, glaive: 19, moonslab: 20, sunsabre: 21, odachi: 22, pistonblade: 24, prismblade: 26, buster: 29, dawnbreaker: 32, worldender: 36, thornblade: 4, venomfang: 7, glacierblade: 11, legionblade: 15, runeblade: 20, magmahammer: 27, clockhand: 23, comet: 34, nightfang: 5, sewerking: 9, soulreaper: 13, warbanner: 17, voidscepter: 22, ironverdict: 28, kingslime: 18 };
  for (const id of baseIds) bases[id].minLevel ||= NEEDS[id] || 1; { const R = globalThis.SlimoRecipes; Object.assign(bases, R.bases(bases)); baseIds.push(...R.list.map(q => q.id)); } // Made of two others: slimo-recipes.js.
  const minLevel = item => bases[item?.b]?.minLevel || 1, locked = (item, level) => minLevel(item) > level;
  // Wear two pieces of a set for the first bonus and all four (sword, shield, helmet, armour) for the second.
  const sets = {
    pirate: { name: 'Pirate', color: 0xe8b04a, two: { greed: 0.15 }, twoText: '+15% coins', four: {  }, fourText: 'Every 3rd hit fires a cannonball', fx: 'cannon' },
    bee: { name: 'Honey', color: 0xffcf3c, two: { haste: 0.06 }, twoText: 'Skills recharge 6% faster', four: { might: .12 }, fourText: '+12% damage' },
    viking: { name: 'Viking', color: 0x7fb2d9, two: { life: 40 }, twoText: '+40 health', four: { might: .14 }, fourText: '+14% damage' },
    pumpkin: { name: 'Pumpkin King', color: 0xff8a2c, two: { crit: 0.06 }, twoText: '+6% critical hits', four: { reap: .3 }, fourText: '+30% damage to weak enemies' },
    shark: { name: 'Shark', color: 0x5f9fd0, two: { crit: 0.06 }, twoText: '+6% critical hits', four: {  }, fourText: 'Your hits heal you', fx: 'leech' },
    ninja: { name: 'Ninja', color: 0x5a6bd0, two: { crit: 0.08 }, twoText: '+8% critical hits', four: { haste: .15 }, fourText: 'Skills recharge 15% faster' },
    pharaoh: { name: 'Pharaoh', color: 0xffc93c, two: { greed: 0.25 }, twoText: '+25% coins', four: { guard: .1 }, fourText: 'Take 10% less damage' },
    candy: { name: 'Sugar', color: 0xff8fc6, two: { life: 70 }, twoText: '+70 health', four: {  }, fourText: 'Your hits heal you', fx: 'leech' },
    robot: { name: 'Robot', color: 0x7fe0e8, two: { haste: 0.1 }, twoText: 'Skills recharge 10% faster', four: {  }, fourText: 'Every 3rd hit throws lightning', fx: 'storm' },
    frostking: { name: 'Frost King', color: 0x9fe4ff, two: { guard: 0.06 }, twoText: 'Take 6% less damage', four: {  }, fourText: 'Your hits slow everyone', fx: 'frost' },
    angel: { name: 'Angel', color: 0xfff0b0, two: { life: 110 }, twoText: '+110 health', four: { might: .18 }, fourText: '+18% damage' },
    shadow: { name: 'Shadow King', color: 0x9a5cff, two: { crit: 0.1 }, twoText: '+10% critical hits', four: { might: .12 }, fourText: 'Your hits heal you, +12% damage', fx: 'leech' },
    grove: { name: 'Grove Warden', color: 0x6fcf5a, two: { life: 35 }, twoText: '+35 health', four: {  }, fourText: 'Every 3rd hit grows roots that hold enemies', fx: 'roots' },
    bog: { name: 'Bog Witch', color: 0xa4c23a, two: { haste: .07 }, twoText: 'Skills recharge 7% faster', four: {  }, fourText: 'Your hits poison enemies', fx: 'poison' },
    glacier: { name: 'Glacier', color: 0xbfe9ff, two: { guard: .05 }, twoText: 'Take 5% less damage', four: {  }, fourText: 'Every 3rd hit bursts into ice and freezes', fx: 'shatter' },
    legion: { name: 'Crimson Legion', color: 0xe0443a, two: { block: .05 }, twoText: '+5% block chance', four: { might: .12, reap: .15 }, fourText: '+12% damage, +15% to weak enemies' },
    arcane: { name: 'Arcanist', color: 0xb78cff, two: { haste: .1 }, twoText: 'Skills recharge 10% faster', four: { might: .06 }, fourText: 'Every 3rd hit fires 3 seeking stars, +6% damage', fx: 'stars' },
    magma: { name: 'Magma Titan', color: 0xff6a2a, two: { life: 100 }, twoText: '+100 health', four: { might: .1 }, fourText: 'Every 3rd hit erupts in lava, +10% damage', fx: 'quake' },
    clockwork: { name: 'Clockwork', color: 0xd9a24a, two: { haste: .08 }, twoText: 'Skills recharge 8% faster', four: { might: .1, pace: .05 }, fourText: '+10% damage, move 5% faster' },
    cosmic: { name: 'Cosmic', color: 0x6f8cff, two: { crit: .09 }, twoText: '+9% critical hits', four: { might: .16 }, fourText: 'Every 3rd hit fires 3 seeking stars, +16% damage', fx: 'stars' },
    knight: { name: 'Knight', color: 0xb4c2d4, two: { guard: .04 }, twoText: 'Take 4% less damage', four: { life: 60 }, fourText: '+60 health' },
    crystal: { name: 'Crystal', color: 0x9fe4ff, two: { haste: .06 }, twoText: 'Skills recharge 6% faster', four: { might: .14 }, fourText: '+14% damage' },
    // Boss sets. Their last bonus is the boss's own move, on every 3rd hit.
    nightstalker: { name: 'Nightstalker', color: 0x7fe08a, two: { crit: .07 }, twoText: '+7% critical hits', four: { might: .06 }, fourText: 'Every 3rd hit throws 5 knives, +6% damage', fx: 'knives' },
    sewerlord: { name: 'Sewer Lord', color: 0xa8e03a, two: { life: 60 }, twoText: '+60 health', four: { guard: .05 }, fourText: 'Every 3rd hit leaves a poison puddle, take 5% less damage', fx: 'sludge' },
    lich: { name: 'Lich', color: 0xb78cff, two: { haste: .08 }, twoText: 'Skills recharge 8% faster', four: { might: .08 }, fourText: 'Every 3rd hit sends 3 souls that hunt enemies and heal you, +8% damage', fx: 'souls' },
    warleader: { name: 'War Leader', color: 0xff6a4a, two: { might: .07 }, twoText: '+7% damage', four: { might: .07 }, fourText: 'Every 3rd hit calls down 3 cannon shots, +7% damage', fx: 'volley' },
    corrupted: { name: 'Corrupted', color: 0xe08bff, two: { haste: .1 }, twoText: 'Skills recharge 10% faster', four: { might: .1 }, fourText: 'Every 3rd hit bursts into 10 void sparks, +10% damage', fx: 'voidburst' },
    ironlord: { name: 'Iron Lord', color: 0xffa04a, two: { guard: .07 }, twoText: 'Take 7% less damage', four: { might: .12, life: 100 }, fourText: 'Every 3rd hit splits the ground in a long line, +12% damage, +100 health', fx: 'lane' },
    slimeking: { name: 'Slime King', color: 0x5fffa8, two: { life: 90, greed: .1 }, twoText: '+90 health, +10% coins', four: { might: .1 }, fourText: 'Every 3rd hit sends out a little slime that fights for you, +10% damage', fx: 'court' },
    dragon: { name: 'Dragon', color: 0xff5a3c, two: { might: .06 }, twoText: '+6% damage', four: { might: .14 }, fourText: 'Your hits burn, +14% damage', fx: 'burn' }, ...globalThis.SlimoIsleSets.sets
  };
  // Extra lines on better items. Each is a share, except life.
  const affixes = { fierce: { name: 'damage', stat: 'might', value: .03 }, hearty: { name: 'health', stat: 'life', value: 12, flat: true }, keen: { name: 'critical chance', stat: 'crit', value: .03 }, quick: { name: 'skill recharge', stat: 'haste', value: .03 }, rich: { name: 'coins', stat: 'greed', value: .06 }, tough: { name: 'less damage taken', stat: 'guard', value: .02 } };
  const affixIds = Object.keys(affixes), AFFIX_COUNT = [0, 1, 1, 2, 3, 4];
  // Only Mythic items have one of these. They come from fusing, never from monsters.
  const perks = { fury: { name: 'Fury', text: '+10% damage', stat: 'might', value: .1 }, bulwark: { name: 'Bulwark', text: 'Take 6% less damage', stat: 'guard', value: .06 }, vital: { name: 'Vitality', text: '+120 health', stat: 'life', value: 120 }, mind: { name: 'Clear Mind', text: 'Skills recharge 8% faster', stat: 'haste', value: .08 }, fortune: { name: 'Fortune', text: '+25% coins', stat: 'greed', value: .25 }, edge: { name: 'Killer Edge', text: '+9% critical hits', stat: 'crit', value: .09 }, reaper: { name: 'Reaper', text: '+20% damage to weak enemies', stat: 'reap', value: .2 }, wind: { name: 'Tailwind', text: 'You move 7% faster', stat: 'pace', value: .07 } }, perkIds = Object.keys(perks);
  // Item: { b base, r rarity, l level, u upgrades, a extra lines }.
  function clean(raw, level = MAX_LEVEL) {
    const base = raw && Object.hasOwn(bases, raw.b) && bases[raw.b]; if (!base) return null; const r = Math.round(clamp(raw.r, base.least, MYTHIC));
    return { b: raw.b, r, l: Math.round(clamp(raw.l === 1 && base.tier > 20 ? base.minLevel : raw.l /* 10.49.0 dropped them at level 1 */, 1, Math.min(MAX_LEVEL, level))), u: Math.round(clamp(raw.u, 0, MAX_UP)), a: [...new Set(Array.isArray(raw.a) ? raw.a.filter(id => Object.hasOwn(affixes, id)) : [])].slice(0, AFFIX_COUNT[r]), ...(r === MYTHIC ? { p: Object.hasOwn(perks, String(raw.p)) ? raw.p : 'fury' } : {}) };
  }
  // What a hero of this level may wear. A sword that asks for more is left out, whoever sends it.
  function cleanSet(raw, level = MAX_LEVEL) { const set = {}; for (const slot of slotIds) { const item = clean(raw?.[slot], level); if (item && bases[item.b].slot === slot && !locked(item, level)) set[slot] = item; } return set; }
  const growth = i => rarities[i.r].mult * bases[i.b].k * (1 + .09 * i.u);
  // What one item gives. attack and defence are plain numbers; life is health; the rest are shares.
  function stats(i) {
    const b = bases[i.b], s = { attack: 0, defence: 0, life: 0, might: 0, crit: 0, haste: 0, greed: 0, guard: 0, block: 0, reach: 0, reap: 0, pace: 0 }, g = growth(i);
    if (b.slot === 'weapon') s.attack = Math.round((6 + i.l * 2.1) * g); else if (b.slot !== 'charm') { s.defence = Math.round((3 + i.l * (b.slot === 'armor' ? 1.25 : .95)) * g); if (b.slot !== 'shield') s.life = Math.round((b.slot === 'armor' ? 5 + i.l * 1.1 : 3 + i.l * .7) * g); }
    const charm = b.slot === 'charm' ? rarities[i.r].mult * (1 + .12 * i.u) : 1 + .08 * i.u; for (const k of ['might', 'crit', 'haste', 'greed', 'guard', 'block', 'reach', 'reap', 'pace']) if (b[k]) s[k] += b[k] * (k === 'reach' ? 1 : charm); if (b.life) s.life += Math.round(b.life * charm * (1 + i.l * .05));
    for (const id of i.a) { const x = affixes[id]; s[x.stat] += x.flat ? Math.round(x.value * (1 + i.r * .3) * (1 + i.l * .05)) : x.value * (1 + i.r * .25); } if (i.p) s[perks[i.p].stat] += perks[i.p].value; return s;
  }
  const worn = set => { const n = {}; for (const slot of slotIds) { const b = set?.[slot] && bases[set[slot].b]; if (b) for (const id of b.both || [b.set]) if (id) n[id] = (n[id] || 0) + 1; } return n; };
  function total(set) { const t = { attack: 0, defence: 0, life: 0, might: 0, crit: 0, haste: 0, greed: 0, guard: 0, block: 0, reach: 0, reap: 0, pace: 0, fxs: [] }; for (const slot of slotIds) if (set?.[slot]) for (const [k, v] of Object.entries(stats(set[slot]))) t[k] += v; if (set?.weapon && bases[set.weapon.b].fx) t.fxs.push(bases[set.weapon.b].fx); if (set?.weapon && bases[set.weapon.b].fx2) t.fxs.push(bases[set.weapon.b].fx2); for (const [id, n] of Object.entries(worn(set))) { const q = sets[id]; for (const bonus of [n > 1 && q.two, n > 3 && q.four, n > 5 && q.six]) for (const [k, v] of Object.entries(bonus || {})) t[k] += v; if (n > (q.six ? 5 : 3) && q.fx && !t.fxs.includes(q.fx)) t.fxs.push(q.fx); if (n > 3 && q.fx4 && !t.fxs.includes(q.fx4)) t.fxs.push(q.fx4); } const w = slotIds.filter(k => set?.[k] && bases[set[k].b].tier > 12).length; /* What comes from the giant island may go further, piece by piece. */ t.crit = Math.min(.4 + w * .02, t.crit); t.haste = Math.min(.3 + w * .01, t.haste); t.block = Math.min(.25 + w * .01, t.block); t.guard = Math.min(.2 + w * .012, t.guard); t.might = Math.min(.8 + w * .06, t.might); t.life = Math.min(900 + w * 300, t.life); t.pace = Math.min(.14 + w * .004, t.pace); return t; }
  // Share of damage that defence takes away from an attacker of this hero level. Never more than half.
  const soak = (defence, level) => Math.min(.5, defence / (defence + 55 + level * 11));
  // One number to compare items in the same slot.
  function score(i) { const s = stats(i); return Math.round(s.attack * 1.5 + s.defence * 1.8 + s.life * .5 + (s.might * 1.2 + s.crit + s.haste + s.guard * 1.6 + s.block * 1.6 + s.greed * .5 + s.reap * .5 + s.pace * 2 + s.reach * .12 + (bases[i.b].fx ? .12 : 0) + (bases[i.b].fx2 ? .12 : 0)) * (60 + i.l * 8)); }
  const worth = i => (6 + i.l * 3.2) * [1, 2, 4.5, 11, 28, 70][i.r] * (1 + .35 * i.u), value = i => Math.max(1, Math.round(worth(i) * .35 * (globalThis.SlimoPace?.coins || 1))), price = i => Math.round(worth(i) * 4.2 / 5) * 5, /* what you get, what it costs */ upgradeCost = i => Math.round((18 + i.l * 7) * [1, 1.4, 2, 3, 4.5, 7][i.r] * (1 + i.u * .9) / 5) * 5;
  const chances = { normal: [67, 25.4, 6.7, .82, .08], elite: [38, 39, 18.5, 4, .5], boss: [0, 26, 52, 18, 4], shop: [38, 40, 18, 3.6, .4] };
  const lines = (random, r) => { const a = [], left = [...affixIds]; for (let i = 0; i < AFFIX_COUNT[r]; i++) a.push(left.splice(Math.floor(random() * left.length), 1)[0]); return a; };
  // Swords more than three levels above you do not drop. Each land gives its own things more often.
  function roll(random, tier, level, source = 'normal', slot = '', land = '', ahead = 3) {
    const list = chances[source], sum = list.reduce((a, b) => a + b); let n = random() * sum, r = 0; while (r < 4 && (n -= list[r]) >= 0) r++;
    let pool = baseIds.filter(id => !bases[id].boss && !bases[id].from && !bases[id].made && bases[id].tier <= tier && bases[id].least <= r && bases[id].minLevel <= level + ahead && id !== 'twig' && id !== 'potlid' && (!slot || bases[id].slot === slot)); if (!slot) { const s = slotIds[Math.floor(random() * slotIds.length)], own = pool.filter(id => bases[id].slot === s); if (own.length) pool = own; }
    // Newer finds are more likely than old ones.
    const weights = pool.map(id => (1 + bases[id].tier * .6 + bases[id].least * .5) * (land && bases[id].land === land ? 5 : 1)); let w = random() * weights.reduce((a, b) => a + b, 0), at = 0; while (at < pool.length - 1 && (w -= weights[at]) >= 0) at++;
    const a = lines(random, r);
    return { b: pool[at], r, l: Math.round(clamp(Math.min(level, SPAN[tier] + 5 + Math.floor(random() * 4) + (source === 'boss' ? 3 : 0)), 1, MAX_LEVEL)), u: 0, a };
  }
  // Every monster carries its own kind of gear. Here they stand from the weakest to the strongest of each land. Most drops
  // are the monster's own things; the rest come from weaker monsters of the same land, so the weakest one drops only its own.
  const SET = id => baseIds.filter(b => bases[b].set === id && !bases[b].boss), L = s => s.split(' ').flatMap(n => n[0] === '+' ? SET(n.slice(1)) : n);
  const loot = {
    meadow: { bee: L('+bee flowerband vest'), sprout: L('pencil bookshield leafcap vest clover'), puff: L('mallet roundshield conehat barrel'), owl: L('baguette bookshield leafcap feather'), archer: L('shortsword roundshield bucket chain'), druid: L('candycane roundshield flowerband feather'), shroom: L('pan roundshield leafcap acorn'), bandit: L('+pirate bucket'), ladybug: L('pan roundshield bucket chain'), nutling: L('pitchfork conehat barrel acorn'), boar: L('+grove pitchfork barrel') },
    hollow: { rat: L('plunger doorshield gladiator bubblewrap piggy'), jelly: L('banana fishbowl bubblewrap bell'), bubbler: L('banana turtle fishbowl bubblewrap'), heron: L('trident turtle gladiator plate'), bloat: L('+pumpkin plunger'), frog: L('rapier doorshield fishbowl frogcharm'), crab: L('+shark cleaver doorshield'), gulper: L('smackerel turtle gladiator plate'), sludge: L('scimitar doorshield gladiator plate piggy'), lurker: L('+bog cleaver'), snail: L('bonecleaver turtle witchhat mosscloak') },
    lake: { ghost: L('rapier doorshield gladiator snowglobe'), wisp: L('banana doorshield fishbowl bell'), shaman: L('tideblade turtle gladiator snowglobe cleaver'), penguin: L('smackerel turtle sharkhood sharksuit plunger'), cultist: L('scimitar doorshield gladiator plate'), skeleton: L('cleaver doorshield gladiator plate'), pumpkin: L('+pumpkin cleaver'), tombguard: L('claymore turtle gladiator plate'), mummy: L('+viking doorshield'), yeti: L('+glacier cleaver'), mammoth: L('claymore iceshield yetihood yeticoat') },
    ruins: { medic: L('+candy guitar'), bat: L('+ninja pike'), bomber: L('guitar kite knighthelm tuxedo medal'), wardog: L('skullmace kite knighthelm samuraiplate fang'), scarab: L('+pharaoh warhammer'), mole: L('bellhammer kite knighthelm samuraiplate'), soldier: L('pike kite knighthelm tuxedo'), thorn: L('katana sakura kite samuraiplate fang'), pikeman: L('pike towershield legionhelm legionplate'), golem: L('warhammer frostfang galeblade kite medal'), guard: L('+legion pike') },
    crystals: { stareye: L('amethyst mirrorshield crystalhelm crystalplate runecharm'), hopper: L('+robot'), apprentice: L('+arcane'), blinker: L('+clockwork glaive mirrorshield'), prism: L('amethyst aegis crystalhelm crystalplate'), idol: L('moonslab sunsabre mirrorshield goldcrown heartgem'), crawler: L('chainsaw gearshield robothead robotsuit'), riftworm: L('+frostking stormpiercer'), glassknight: L('colossus aegis crystalhelm crystalplate'), geode: L('odachi moonslab mirrorshield goldcrown heartgem'), armor: L('runeblade colossus runeshield starhat starrobe') },
    obsidian: { bellows: L('pistonblade gateshield royalcape emberheart'), drone: L('buster gateshield furnaceshield pistonblade'), imp: L('+shadow'), skull: L('+shadow voidreaver'), ashhawk: L('+angel'), fusecrab: L('+dragon'), cinder: L('+dragon prismblade'), hound: L('dawnbreaker starblade dragonhelm dragonplate'), smith: L('+magma pistonblade'), brute: L('+magma worldender'), furnace: L('+cosmic +magma') }
  }, orders = Object.fromEntries(Object.entries(loot).map(([z, o]) => [z, Object.keys(o)])), OWN = .82, lands = Object.keys(loot), homeOf = kind => lands.find(z => loot[z][kind]);
  // The rarity is rolled first and is the same for every monster. Then comes the thing itself, out of what the monster carries.
  function lootOf(kind) { const z = homeOf(kind); if (!z) return null; const order = orders[z], at = order.indexOf(kind), out = [{ kind, share: at ? OWN : 1, items: loot[z][kind] }]; let sum = 0; for (let i = 0; i < at; i++) sum += 2 ** -(at - 1 - i); for (let i = at - 1; i >= 0; i--) out.push({ kind: order[i], share: (1 - OWN) * 2 ** -(at - 1 - i) / sum, items: loot[z][order[i]] }); return out; }
  function rollKind(random, kind, tier, level, source = 'normal', ahead = 3) {
    const list = lootOf(kind); if (!list) return roll(random, tier, level, source); const c = chances[source]; let n = random() * c.reduce((a, b) => a + b), r = 0; while (r < 4 && (n -= c[r]) >= 0) r++;
    const fits = ids => ids.filter(id => bases[id].least <= r && bases[id].minLevel <= level + ahead), groups = list.map(g => ({ ...g, items: fits(g.items) })).filter(g => g.items.length);
    // Nothing this common in the whole land: its smaller cousins further down the road have some.
    for (let z = lands.indexOf(homeOf(kind)) - 1; !groups.length && z >= 0; z--) for (const k of orders[lands[z]]) { const items = fits(loot[lands[z]][k]); if (items.length) groups.push({ kind: k, share: 1, items }); }
    if (!groups.length) return roll(random, tier, level, source); let w = random() * groups.reduce((a, g) => a + g.share, 0), g = groups[0]; for (g of groups) if ((w -= g.share) < 0) break;
    return { ...roll(random, tier, level, source), b: g.items[Math.floor(random() * g.items.length)], r, a: lines(random, r) };
  }
  // Three items of the same rarity become one of the next. The kind comes from one of the three, the level from the best.
  const FUSE = [{ coins: 60 }, { coins: 160 }, { coins: 420 }, { coins: 1100 }, { coins: 3000 }], fuseCost = r => FUSE[r] || null;
  function fuse(items, random = Math.random) {
    if (!Array.isArray(items) || items.length !== 3 || new Set(items).size !== 3) return null; const three = items.map(i => clean(i)); if (three.some(i => !i) || three.some(i => i.r !== three[0].r) || three[0].r >= MYTHIC) return null;
    const r = three[0].r + 1, from = three[Math.floor(random() * 3)], old = [...new Set(three.flatMap(i => i.a))], rest = affixIds.filter(id => !old.includes(id)), a = []; while (a.length < AFFIX_COUNT[r]) { const list = old.length ? old : rest; a.push(list.splice(Math.floor(random() * list.length), 1)[0]); } // Extra lines you already had come first.
    return clean({ b: from.b, r, l: Math.max(...three.map(i => i.l)), u: 0, a, ...(r === MYTHIC ? { p: perkIds[Math.floor(random() * perkIds.length)] } : {}) });
  }
  // Two things that belong together become one with a name of its own. It keeps the better level, rarity and upgrades of the two and
  // the best of their extra lines. Null when they do not belong together.
  function merge(x, y) {
    const a = clean(x), b = clean(y), R = globalThis.SlimoRecipes; if (!a || !b || x === y || a.r < R.LEAST || b.r < R.LEAST) return null; const q = R.find(a.b, b.b); if (!q) return null; const r = Math.max(3, a.r, b.r);
    return clean({ b: q.id, r, l: Math.max(a.l, b.l, bases[q.id].minLevel), u: Math.max(a.u, b.u), a: [...new Set([...a.a, ...b.a, ...affixIds])], ...(r === MYTHIC ? { p: a.p || b.p } : {}) });
  }
  const DROP = { normal: .07, elite: .45, boss: 1 };
  // A boss's own four things. Each kill has this chance for one of them, and after three kills without one the next is certain.
  const SPECIAL = { weapon: .09, shield: .07, helm: .07, armor: .07, boots: .07, charm: .06 }, SURE = 4, bossItems = Object.fromEntries([...new Set(baseIds.map(id => bases[id].boss).filter(Boolean))].map(k => [k, baseIds.filter(id => bases[id].boss === k)])), specialChance = Object.values(SPECIAL).reduce((a, b) => a + b);
  // How many times in a row each boss gave you nothing of its own. Kept in your save.
  const cleanLuck = raw => Object.fromEntries(Object.keys(bossItems).map(k => [k, Math.floor(clamp(raw?.[k], 0, SURE - 1))]).filter(q => q[1] > 0));
  function special(random, kind, tier, level, misses = 0) {
    const list = bossItems[kind]; if (!list) return null; let n = random() * (misses >= SURE - 1 ? specialChance : 1), slot = ''; for (const [s, c] of Object.entries(SPECIAL)) if ((n -= c) < 0) { slot = s; break; } if (!slot) return null;
    const r = random() < .25 ? 4 : 3, left = [...affixIds], a = []; while (a.length < AFFIX_COUNT[r]) a.push(left.splice(Math.floor(random() * left.length), 1)[0]);
    return { b: list.find(id => bases[id].slot === slot), r, l: Math.round(clamp(Math.min(level, SPAN[tier] + 8 + Math.floor(random() * 4)), 1, MAX_LEVEL)), u: 0, a };
  }
  // ---- the islands: every monster carries one set of six. A piece you have never had comes first, so nothing repeats until the set is whole.
  // found: which pieces of each set you have had, one bit for each.
  const pieces = {}; for (const [k, q] of Object.entries(globalThis.SlimoIsleSets.sets)) q.items.forEach((i, n) => (pieces[q.by?.[n] || k] ||= []).push(i[0])); /* on the giant island four monsters share a set */ const  cleanFound = raw => Object.fromEntries(Object.keys(pieces).map(k => [k, Math.floor(clamp(raw?.[k], 0, 63))]).filter(q => q[1]));
  const PIECE = { normal: .34, elite: 1, boss: 1 }, AGAIN = { normal: .09, elite: .6, boss: 1 };
  function piece(random, kind, found, level, source = 'normal') {
    const list = pieces[kind]; if (!list) return null; const left = list.filter((_, i) => !((found?.[kind] || 0) >> i & 1)); if (random() >= (left.length ? PIECE : AGAIN)[source]) return null; const b = (left.length ? left : list)[Math.floor(random() * (left.length || list.length))], c = chances[source]; let n = random() * c.reduce((x, y) => x + y), r = 0; while (r < 4 && (n -= c[r]) >= 0) r++; r = Math.max(bases[b].least, r);
    return { b, r, l: Math.round(clamp(Math.min(Math.max(level, bases[b].minLevel), bases[b].tier > 24 ? MAX_LEVEL /* the last boss gives what fits you, however far you are */ : SPAN[bases[b].tier] + 5 + Math.floor(random() * 4) + (source === 'boss' ? 3 : 0)), 1, MAX_LEVEL)), u: 0, a: lines(random, r) };
  }
  // How many pieces of a whole set you have had, whoever dropped them.
  const foundOf = (set, found) => globalThis.SlimoIsleSets.sets[set].items.reduce((n, [b]) => n + ((found?.[bases[b].from] || 0) >> pieces[bases[b].from].indexOf(b) & 1), 0);
  // What the Index shows for a monster: its own things.
  const carries = kind => pieces[kind] || bossItems[kind] || (homeOf(kind) ? [...new Set(loot[homeOf(kind)][kind])] : []);
  globalThis.SlimoGear = Object.freeze({  span,pieces, foundOf, piece, cleanFound, carries, sets, worn, slots, slotIds, rarities, bases, baseIds, affixes, MAX_UP, BAG, DROP, clean, cleanSet, minLevel, locked, stats, total, soak, score, value, price, upgradeCost, roll, chances, loot, lootOf, rollKind, cleanLuck, special, SPECIAL, SURE, specialChance, bossItems, MYTHIC, perks, perkIds, fuseCost, fuse, merge });
})();
