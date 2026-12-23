'use strict';

// Shared world/ability contract used by the browser and the authoritative Worker.
globalThis.SlimoWorld = (() => {
  const ISLES = globalThis.SlimoIsles, isles = ISLES.list, x = 300, z = 288, ring = Object.freeze({ x: 0, z: 0, radius: 8.8 });
  // ------------------------------------------------------------ occupancy grid
  // One cell per square metre. Everything solid is stamped here before it exists anywhere else, and
  // place() refuses a spot that is taken, so two objects can never share ground.
  const FREE = 0, SOLID = 1, WATER = 2, ROAD = 3, PLAZA = 4, KEEP = 5, GW = 2 * x + 260, GH = 2 * z + 260, /* the old land and the capes round it */ OLDX = x + 6, OLDZ = z + 6, grid = new Uint8Array(GW * GH), DEG = Math.PI / 180;
  const cell = (px, pz) => { const cx = Math.floor(px + GW / 2), cz = Math.floor(pz + GH / 2); return cx < 0 || cz < 0 || cx >= GW || cz >= GH ? -1 : cz * GW + cx; };
  const at = (px, pz) => { const c = cell(px, pz); return c < 0 ? SOLID : grid[c]; };
  function eachCell(px, pz, r, visit) { // Cells whose square touches the circle.
    for (let cz = Math.floor(pz - r); cz <= Math.floor(pz + r); cz++) for (let cx = Math.floor(px - r); cx <= Math.floor(px + r); cx++) {
      const nx = Math.max(cx, Math.min(px, cx + 1)), nz = Math.max(cz, Math.min(pz, cz + 1));
      if ((nx - px) ** 2 + (nz - pz) ** 2 < r * r + 1e-9 && visit(cell(cx + .5, cz + .5)) === false) return false;
    }
    return true;
  }
  const clearFor = (px, pz, r, allow = [FREE]) => eachCell(px, pz, r, c => c >= 0 && allow.includes(grid[c]));
  const stamp = (px, pz, r, kind) => eachCell(px, pz, r, c => { if (c >= 0 && !(grid[c] === SOLID && kind !== SOLID)) grid[c] = kind; });
  // Until everything stands, nothing may be put on the new coast: it is closed off here and opened at the end.
  for (let c = 0; c < grid.length; c++) { const px = c % GW + .5 - GW / 2, pz = (c / GW | 0) + .5 - GH / 2; if (Math.abs(px) > OLDX || Math.abs(pz) > OLDZ) grid[c] = SOLID; } let opened = false;
  let seed = 721953;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  // ------------------------------------------------------------ places
  // A square walled town in the middle and six lands around it. Every land has its own plan: how its base is walled, what
  // its boss arena looks like, where the paths go and which named corners it has. All of it starts here.
  const H = 73, town = Object.freeze({ name: 'Slimo City', x: 0, z: 0, r: H, half: H, market: 26 }), RIGHT = Math.PI / 2;
  // The ids are from the first version of the world and stay, because saves use them. base.yaw and arena.yaw point out of the gate.
  // areas: quiet corners away from the base and the arena, each with something of its own.
  const zones = [
    { id: 'meadow', name: 'Whispering Woods', tier: 1, level: 1, x: 200, z: -104, r: 78, color: 0x9be06a, trees: 1, base: { name: 'The Shadow Camp', x: 238, z: -150, yaw: -.785, r: 17, shape: 'ring' }, arena: { name: 'Bandit Den', x: 232, z: -60, yaw: -2.226, r: 23 }, areas: [['lantern', 'Lantern Glade', 150, -116, 10], ['lantern', 'Mushroom Hollow', 176, -160, 10], ['lantern', 'Firefly Rest', 204, -34, 10]] },
    { id: 'hollow', name: 'Murky Swamp', tier: 2, level: 5, x: 0, z: 190, r: 78, color: 0x7fb88a, trees: .55, base: { name: 'The Sewer Fort', x: 50, z: 222, yaw: -2.12, r: 15, shape: 'fort' }, arena: { name: 'The Whirl Pit', x: -52, z: 220, yaw: 2.12, r: 23 }, areas: [['ruin', 'Drowned Chapel', 62, 160, 11], ['mangrove', 'Mangrove Maze', -62, 158, 11], ['vents', 'Poison Vents', 0, 224, 10]] },
    { id: 'lake', name: 'Frozen Peaks', tier: 2, level: 7, x: 0, z: -190, r: 78, color: 0x9fd8ff, trees: .85, base: { name: 'The Sacred Crypt', x: -54, z: -222, yaw: 1.05, r: 17, shape: 'stage' }, arena: { name: 'Circle of Souls', x: 54, z: -222, yaw: -1.05, r: 23 }, areas: [['ice', 'Mirror Lake', 64, -160, 19], ['stones', 'The Old Stones', -62, -160, 11], ['drifts', 'Howling Pass', 0, -226, 10]] },
    { id: 'ruins', name: 'Crimson Barracks', tier: 3, level: 10, x: -200, z: 104, r: 78, color: 0xff8a5c, trees: .2, base: { name: 'The Renegade Fortress', x: -240, z: 146, yaw: 2.39, r: 18, shape: 'star' }, arena: { name: 'Training Pit', x: -234, z: 60, yaw: .868, r: 23 }, areas: [['trench', 'Red Trenches', -152, 112, 14], ['siege', 'Siege Line', -186, 166, 12], ['trench', 'Canyon Cut', -190, 40, 13]] },
    { id: 'crystals', name: 'Arcane Wastes', tier: 4, level: 15, x: 200, z: 104, r: 78, color: 0xba98ff, trees: .2, base: { name: 'The Arcane Tower', x: 242, z: 142, yaw: -2.32, r: 17, shape: 'circle' }, arena: { name: 'Crystal Circle', x: 238, z: 56, yaw: -.785, r: 23 }, areas: [['garden', 'Crystal Garden', 150, 126, 12], ['moongate', 'The Moon Gate', 186, 164, 12], ['rift', 'Mana Rift', 172, 40, 11]] },
    { id: 'obsidian', name: 'Forge Wastes', tier: 5, level: 20, x: -200, z: -104, r: 78, color: 0xff9a4c, trees: .18, base: { name: 'The Iron Forge', x: -240, z: -146, yaw: .714, r: 18, shape: 'terrace' }, arena: { name: 'The Anvil Ring', x: -231, z: -59, yaw: 2.356, r: 22 }, areas: [['basalt', 'Basalt Steps', -176, -164, 13], ['vents', 'Smoking Field', -206, -30, 11], ['mine', 'Old Mine', -128, -112, 11]] }
  ];
  const local = o => (lx, lz) => ({ x: o.x + lx * Math.cos(o.yaw) + lz * Math.sin(o.yaw), z: o.z - lx * Math.sin(o.yaw) + lz * Math.cos(o.yaw) });
  for (const q of zones) { Object.assign(q.base, { w: q.base.r * 1.7, d: q.base.r * 1.7, zone: q.id }); q.base.world = local(q.base); q.arena.zone = q.id; q.arena.world = local(q.arena); q.areas = q.areas.map(([look, name, ax, az, r]) => ({ look, name, x: ax, z: az, r, zone: q.id })); }
  // Which land a point belongs to. Only for looks: ground, grass, trees.
  const landAt = (px, pz) => ISLES.isleAt(px, pz, 30) || zones.reduce((a, b) => Math.hypot(b.x - px, b.z - pz) < Math.hypot(a.x - px, a.z - pz) ? b : a);
  const landmarks = [{ id: 'ring', name: 'Duel Ring', x: 0, z: 0, color: 0xffd28a }, ...zones.map(({ id, name, x, z, color }) => ({ id, name, x, z, color }))];
  const ROAD_HALF = 2.4, cover = [], structures = [], rocks = [], trees = [], ponds = [], props = [], walls = [];
  // Roads: corner points, rounded twice, then one point every 1.5 m.
  function trail(corners) { let p = corners; for (let k = 0; k < 2; k++) p = p.flatMap((a, i) => i === p.length - 1 ? [a] : i === 0 ? [a, mix(a, p[1], .75)] : [mix(a, p[i + 1], .25), ...(i === p.length - 2 ? [] : [mix(a, p[i + 1], .75)])]); const out = []; let left = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += 1.5) out.push({ x: a[0] + (b[0] - a[0]) * left / l, z: a[1] + (b[1] - a[1]) * left / l }); left -= l; } return out; }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const gateOf = o => [o.x + Math.sin(o.yaw) * (o.r - 1), o.z + Math.cos(o.yaw) * (o.r - 1)], Z = id => zones.find(q => q.id === id);
  const WAYS = { // main road, way to the base, way to the arena, ways to the quiet corners
    meadow: [[[10.8, 0], [74, 0], [92, -4], [112, -20], [126, -44], [150, -52], [166, -74], [186, -84], [202, -104]], [[200, -102], [214, -120], gateOf(Z('meadow').base)], [[194, -92], [208, -84], gateOf(Z('meadow').arena)], [[163, -70], [156, -94], [150, -108]], [[200, -104], [188, -132], [178, -152]], [[160, -62], [178, -44], [196, -36]]],
    hollow: [[[0, 10.8], [0, 78], [-6, 98], [8, 120], [-6, 142], [5, 164], [0, 190]], [[2, 178], [18, 200], gateOf(Z('hollow').base)], [[2, 178], [-16, 198], gateOf(Z('hollow').arena)], [[0, 150], [26, 148], [52, 157]], [[0, 150], [-28, 150], [-52, 156]], [[0, 188], [4, 204], [0, 216]]],
    lake: [[[0, -10.8], [0, -78], [9, -98], [-9, -120], [7, -142], [-5, -164], [0, -190]], [[-2, -178], [-18, -202], gateOf(Z('lake').base)], [[-2, -178], [18, -200], gateOf(Z('lake').arena)], [[3, -148], [26, -150], [46, -157]], [[0, -156], [-28, -154], [-52, -159]], [[0, -188], [-3, -204], [0, -218]]],
    ruins: [[[-10.8, 0], [-74, 0], [-92, 6], [-110, 26], [-122, 50], [-148, 56], [-164, 78], [-186, 90], [-200, 104]], [[-198, 102], [-212, 116], gateOf(Z('ruins').base)], [[-192, 94], [-208, 84], gateOf(Z('ruins').arena)], [[-158, 70], [-146, 88], [-150, 100]], [[-198, 104], [-196, 134], [-188, 156]], [[-152, 58], [-170, 50], [-180, 43]]],
    crystals: [[[10.8, 0], [74, 0], [94, 10], [104, 34], [132, 42], [142, 66], [170, 76], [184, 98], [200, 104]], [[198, 102], [212, 118], gateOf(Z('crystals').base)], [[192, 98], [210, 82], gateOf(Z('crystals').arena)], [[164, 74], [152, 96], [150, 116]], [[198, 104], [192, 134], [187, 154]], [[140, 60], [154, 46], [163, 42]]],
    obsidian: [[[-10.8, 0], [-74, 0], [-90, -10], [-98, -36], [-124, -46], [-136, -70], [-164, -78], [-182, -98], [-200, -104]], [[-198, -102], [-214, -118], gateOf(Z('obsidian').base)], [[-192, -98], [-212, -82], gateOf(Z('obsidian').arena)], [[-198, -104], [-184, -130], [-178, -152]], [[-170, -80], [-186, -58], [-200, -39]], [[-138, -72], [-126, -86], [-127, -102]]]
  };
  const roads = zones.map(q => ({ to: q.id, points: trail(WAYS[q.id][0]) })), spurs = zones.flatMap(q => [['base', 1], ['arena', 2], ['area', 3], ['area', 4], ['area', 5]].map(([part, i]) => ({ to: q.id, part, points: trail(WAYS[q.id][i]) })));
  // Road points in squares of 16 m. Anything further than 24 m from a road just answers 24.
  const roadCells = new Map(); for (const list of [roads, spurs]) for (const road of list) for (const p of road.points) { const k = Math.floor(p.x / 16) * 1000 + Math.floor(p.z / 16); if (!roadCells.has(k)) roadCells.set(k, []); roadCells.get(k).push(p); }
  const roadDistance = (px, pz) => { let best = 576; const a = Math.floor(px / 16), b = Math.floor(pz / 16); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const p of roadCells.get(i * 1000 + j) || []) { const d = (p.x - px) ** 2 + (p.z - pz) ** 2; if (d < best) best = d; } return Math.sqrt(best); };

  // ------------------------------------------------------------ town ground: streets, the market, and six green blocks
  const rect = (x0, z0, x1, z1, kind) => { for (let cz = Math.floor(z0); cz < z1; cz++) for (let cx = Math.floor(x0); cx < x1; cx++) { const c = cell(cx + .5, cz + .5); if (c >= 0) grid[c] = kind; } };
  rect(-H, -H, H, H, FREE); rect(-69, -69, 69, 69, PLAZA);
  const blocks = [['a', 'Block A', -1, -1], ['b', 'Block B', 1, -1], ['c', 'Block C', -1, 0], ['d', 'Block D', 1, 0], ['e', 'Block E', -1, 1], ['f', 'Block F', 1, 1]].map(([id, name, sx, sz]) => { const ax = sz ? 5 : 32, bx = 65.5, az = sz ? 32 : -25.5, bz = sz ? 65 : 25.5, q = { id, name, x0: sx < 0 ? -bx : ax, x1: sx < 0 ? -ax : bx, z0: sz < 0 ? -bz : az, z1: sz < 0 ? -az : bz }; return Object.assign(q, { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, houses: [], fences: [], gardens: [], sheds: [] }); });
  for (const q of blocks) rect(q.x0, q.z0, q.x1, q.z1, FREE);
  for (const list of [roads, spurs]) for (const road of list) for (const p of road.points) { const d = Math.max(Math.abs(p.x), Math.abs(p.z)); stamp(p.x, p.z, d < H ? 3.6 : road.part ? ROAD_HALF - .2 : ROAD_HALF, ROAD); }
  rect(-26, -25.5, 26, 25.5, PLAZA); eachCell(0, 0, ring.radius + 1.6, c => { grid[c] = KEEP; });

  // Anything solid goes through here. allow says what ground it may stand on.
  function place(list, o, foot = o.r, allow = [FREE]) { if (!clearFor(o.x, o.z, foot, allow)) return false; stamp(o.x, o.z, foot, SOLID); list.push(o); if (o.r) cover.push(o); return true; }
  const must = (ok, what) => { if (!ok) throw Error('Map: no room for ' + what); };
  const solid = (px, pz, r, height, kind = 'house') => { const o = { kind, x: px, z: pz, r, height }; cover.push(o); stamp(px, pz, r, SOLID); return o; };
  // A box you bump into: round posts along its edge, and every square metre inside it taken. Its sides run along the axes.
  function block(px, pz, w, d, height, what, kind = 'house', allow = [FREE, PLAZA]) {
    const r = Math.min(1.1, w / 2, d / 2), nx = Math.max(1, Math.ceil((w - 2 * r) / 1.6)), nz = Math.max(1, Math.ceil((d - 2 * r) / 1.6));
    for (let a = -w / 2 + .5; a < w / 2; a += .9) for (let b = -d / 2 + .5; b < d / 2; b += .9) must([...allow, SOLID].includes(at(px + a, pz + b)), what);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i && i < nx && j && j < nz) continue; solid(px + (i / nx - .5) * (w - 2 * r), pz + (j / nz - .5) * (d - 2 * r), r, height, kind); }
    for (let a = -w / 2 + .5; a < w / 2; a += .9) for (let b = -d / 2 + .5; b < d / 2; b += .9) stamp(px + a, pz + b, .4, SOLID);
  }

  // ------------------------------------------------------------ the market: five shops you can walk into
  const buildings = [];
  function shop(id, name, keeper, role, px, pz, yaw, w, d, color, roof, wing) {
    const b = { id, name, keeper, role, x: px, z: pz, yaw, w, d, color, roof, wing }; b.world = local(b);
    b.inside = (qx, qz, grow = 0) => { const dx = qx - b.x, dz = qz - b.z, lx = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), lz = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw); return Math.abs(lx) < b.w / 2 + grow && Math.abs(lz) < b.d / 2 + grow; };
    for (let lx = -w / 2 - .2; lx <= w / 2 + .2; lx += .7) for (let lz = -d / 2 - .2; lz <= d / 2 + .2; lz += .7) { const p = b.world(lx, lz); must(at(p.x, p.z) === PLAZA, name); }
    const wall = (lx, lz, r = .42, height = 4.2) => { const o = { kind: 'wall', building: id, ...b.world(lx, lz), r, height }; cover.push(o); walls.push(o); stamp(o.x, o.z, r, SOLID); };
    for (let lx = -w / 2; lx <= w / 2 + .01; lx += .72) { wall(lx, -d / 2); if (Math.abs(lx) > 2.1) wall(lx, d / 2); }
    for (let lz = -d / 2 + .7; lz < d / 2 - .3; lz += .72) for (const s of [-1, 1]) wall(s * w / 2, lz);
    for (const lx of [-2, -1, 0, 1, 2]) wall(lx, -1.3, .5, 1); // The counter.
    if (wing) block(wing.x, wing.z, wing.w, wing.d, 4, name + ' wing', 'house', [PLAZA]);
    b.npc = { id, name: keeper, role, ...b.world(0, -2.75), yaw, reach: 5 }; b.door = b.world(0, d / 2 + 1.2); buildings.push(b);
  }
  shop('forge', 'Blacksmith', 'Boss Anvil', 'Swords, armour and relics', -17.9, -20.4, 0, 15, 9.6, 0xb9a88f, 0x5a5f69, { x: -22.7, z: -11.4, w: 5.4, d: 8.2 });
  shop('bakery', 'Golden Bun Bakery', 'Mama Bun', 'Treats that boost you', 17.9, -20.4, 0, 15, 9.6, 0xf6e3bd, 0xc48a45, { x: 22.7, z: -11.4, w: 5.4, d: 8.2 });
  shop('alchemist', 'Apothecary', 'Madam Vial', 'Auras, skins and trails', -17.9, 20.4, Math.PI, 15, 9.6, 0xcfc0ea, 0x7a5aa8, { x: -22.7, z: 11.4, w: 5.4, d: 8.2 });
  shop('tailor', 'General Store', 'Mr. Button', 'Hats and hair', 11.5, 20.5, Math.PI, 12.4, 9.4, 0xe9d3a6, 0xa8743c);
  shop('arena', 'Brave Slime Tavern', 'Coach Splat', 'Road and Gauntlet', 20.8, 9.2, -RIGHT, 10.6, 9.4, 0xe6c291, 0x8a5a35, { x: 22.4, z: 20.6, w: 6.6, d: 9 });
  // Keepers who work outside.
  const stands = [['armoury', 'The Armoury', 'Dame Clank', 'Swords and armour', -18.4, -11.2, RIGHT], ['dojo', 'Skill Dojo', 'Master Goo', 'Skills and slots', -17.2, 6.6, 1.94], ['curios', 'Curio Cart', 'Jolly Jib', 'Faces and funny things', 8, -14.2, 2.7]].map(([id, name, keeper, role, px, pz, yaw]) => { const b = { id, name, keeper, role, x: px, z: pz, yaw, w: 3, d: 2, stand: true }; b.world = local(b); b.npc = { id, name: keeper, role, x: px, z: pz, yaw, reach: 4.2 }; return b; });
  // Things in the square you can use: the bounty board by the tavern door and the stone with the best times.
  const plaza = [], notice = (id, name, px, pz, yaw, r) => { for (let k = 0; k < 120; k++) { const a = k * 2.4, d = Math.sqrt(k) * .3; if (place(plaza, { id, kind: id, name, x: px + Math.sin(a) * d, z: pz + Math.cos(a) * d, yaw, r, height: 2.6 }, r, [PLAZA, FREE])) return; } must(false, id); };
  { const t = buildings.find(b => b.id === 'arena'), p = t.world(-4.6, t.d / 2 + 2.2); notice('bounty', 'Bounty board', p.x, p.z, t.yaw, .9); notice('monument', 'Stone of Champions', -13.2, -13.4, .8, 1.1); }
  const npcs = [...buildings, ...stands].map(b => b.npc).concat(plaza.map(b => ({ id: b.id, name: b.name, x: b.x, z: b.z, reach: 3.2, thing: true })));

  // ------------------------------------------------------------ thirty houses, five in every block
  // n, middle, size, the side its door is on, and its wings [x, z, width, depth]. The map the player drew is the plan.
  const FACE = { s: 0, e: RIGHT, n: Math.PI, w: -RIGHT }, houses = [], L4 = (s, t) => [s * 8.3, t * 51.6, 6.6, 5.4], L5 = (s, t) => [s * 8.3, t * 44.6, 6.6, 6], L1 = (s, t) => [s * 61.9, t * 44.6, 6.4, 6], L11 = (s, t) => [s * 61.9, t * 12.6, 6.4, 6];
  const PLAN = {
    a: [[1, -58.5, -37, 13, 10, 's', L1(-1, -1)], [2, -38.5, -37, 13, 10, 's'], [3, -38.5, -59, 13, 10, 's'], [4, -11.7, -59, 13.2, 10, 's', L4(-1, -1)], [5, -11.7, -37, 13.2, 10, 's', L5(-1, -1)]],
    b: [[6, 11.7, -59, 13.2, 10, 's', L4(1, -1)], [7, 38.5, -59, 13, 10, 's'], [8, 11.7, -37, 13.2, 10, 's', [23.6, -37.2, 11.4, 9]], [9, 41, -37, 12, 10, 's'], [10, 58.5, -37, 13, 10, 's', L1(1, -1)]],
    c: [[11, -58.5, -20.2, 13, 10, 's', L11(-1, -1)], [12, -38.8, -20.2, 12.6, 10, 's'], [13, -37.4, 9.6, 10, 9.8, 'n'], [14, -58.5, 20.2, 13, 10, 'n', L11(-1, 1)], [15, -38.8, 20.6, 12.6, 9.4, 's']],
    d: [[16, 38.8, -20.2, 12.6, 10, 's'], [17, 58.5, -20.2, 13, 10, 's', L11(1, -1)], [18, 37.4, 9.6, 10, 9.8, 'n'], [19, 38.8, 20.6, 12.6, 9.4, 's'], [20, 58.5, 20.2, 13, 10, 'n', L11(1, 1)]],
    e: [[21, -58.5, 37, 13, 10, 'n', L1(-1, 1)], [22, -41, 37, 12, 10, 'n'], [23, -11.7, 37, 13.2, 10, 'n', [-23.6, 37.2, 11.4, 9]], [24, -11.7, 59, 13.2, 10, 'n', L4(-1, 1)], [25, -38.5, 59, 13, 10, 'n']],
    f: [[26, 11.7, 37, 13.2, 10, 'n', L5(1, 1)], [27, 11.7, 59, 13.2, 10, 'n', L4(1, 1)], [28, 38.5, 59, 13, 10, 'n'], [29, 38.5, 37, 13, 10, 'n'], [30, 58.5, 37, 13, 10, 'n', L1(1, 1)]]
  };
  const pave = (px, pz, r = .5) => stampOn(px, pz, r, PLAZA), stampOn = (px, pz, r, kind) => eachCell(px, pz, r, c => { if (c >= 0 && grid[c] === FREE) grid[c] = kind; });
  for (const q of blocks) for (const [n, px, pz, w, d, face, wing] of PLAN[q.id]) {
    const h = { id: 'h' + n, n, name: 'House ' + n, district: q.id, x: px, z: pz, w, d, yaw: FACE[face], floors: n % 5 === 3 || n === 8 || n === 22 ? 3 : 2, wing: wing && { x: wing[0], z: wing[1], w: wing[2], d: wing[3] } }; h.world = local(h);
    // The door sits in the middle of the part of the front that no wing covers.
    h.doorX = 0; if (wing) { const front = h.yaw === 0 ? 1 : -1, over = (wing[1] - pz) * front > d / 2 - .1; if (over) h.doorX = (wing[0] > px ? -1 : 1) * front * (w / 2 - (w - wing[2]) / 2 + .1); }
    block(px, pz, w, d, 7, h.name); if (wing) block(wing[0], wing[1], wing[2], wing[3], 6, h.name + ' wing');
    h.door = h.world(h.doorX, d / 2 + 1.3); for (let lz = d / 2 + .5; lz < d / 2 + 9; lz += .6) { const p = h.world(h.doorX, lz); if (![FREE, PLAZA].includes(at(p.x, p.z))) break; pave(p.x, p.z, .9); }
    houses.push(h); q.houses.push(h);
  }
  // Paths through the yards, from street to street.
  for (const s of [-1, 1]) for (const t of [-1, 1]) { for (let d = 6; d < 66; d += .7) pave(s * d, t * 48.2, 1.2); for (let d = 32; d < 48; d += .7) { pave(s * 48.6, t * d, 1.1); pave(s * (t < 0 && s > 0 || t > 0 && s < 0 ? 32.1 : 25), t * d, 1.1); } for (let d = 5; d < 26; d += .7) pave(s * 48.6, t * d, 1.1); }
  // Gardens, fences and sheds.
  const fence = (q, pts) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .8); for (let k = 0; k <= n; k++) { const p = mix(a, b, k / n); if (at(p[0], p[1]) === FREE) solid(p[0], p[1], .28, 1, 'fence'); } q.fences.push({ a, b }); } };
  for (const q of blocks) {
    const s = q.x < 0 ? -1 : 1, t = Math.sign(Math.round(q.z / 30));
    if (t) {
      q.gardens.push({ x: s * 56.2, z: t * 58.2, w: 15.4, d: 10.6, cut: true, sx: s, sz: t }); fence(q, [[s * 65.2, t * 51.6], [s * 65.2, t * 58], [s * 58.6, t * 64.7], [s * 47.8, t * 64.7]]); fence(q, [[s * 47.6, t * 64.4], [s * 47.6, t * 55.6]]); fence(q, [[s * 50.4, t * 51.6], [s * 65.2, t * 51.6]]);
      fence(q, [[s * 31.8, t * 64.4], [s * 18.5, t * 64.4]]); fence(q, [[s * 25, t * 64], [s * 25, t * 52.4]]);
      q.sheds.push({ x: s * 29.2, z: t * 61, w: 3.4, d: 3.4, yaw: t < 0 ? 0 : Math.PI }, { x: s * 21.2, z: t * 61.3, w: 3.2, d: 3, yaw: t < 0 ? 0 : Math.PI });
    } else {
      for (const u of [-1, 1]) { fence(q, [[s * 50.2, u * 24.6], [s * 50.2, u * 15.4]]); q.sheds.push({ x: s * 62.4, z: u * 7.4, w: 3.2, d: 2.6, yaw: u < 0 ? 0 : Math.PI }); } fence(q, [[s * 44, 14.8], [s * 44, 8.4]]);
    }
    for (const h of q.sheds) block(h.x, h.z, h.w, h.d, 2.4, 'shed', 'shed');
    for (const g of q.gardens) for (let a = -g.w / 2 + .5; a < g.w / 2; a++) for (let b = -g.d / 2 + .5; b < g.d / 2; b++) { const c = cell(g.x + a, g.z + b); if (grid[c] === FREE) grid[c] = PLAZA; }
  }

  // ------------------------------------------------------------ the wall: four gates, four bastions
  const GATE = 4.6, gates = [['north', 'North Gate', 0, -H], ['east', 'East Gate', H, 0], ['south', 'South Gate', 0, H], ['west', 'West Gate', -H, 0]].map(([id, name, gx, gz]) => ({ id, name, x: gx, z: gz, angle: Math.atan2(gx, gz), to: zones.filter(q => gx ? q.x * gx > 0 : q.z * gz > 0 && !q.x).map(q => q.id) })), towers = [];
  for (const g of gates) for (const s of [-1, 1]) { const tx = g.x + (g.x ? 0 : s * (GATE + 3)), tz = g.z + (g.x ? s * (GATE + 3) : 0); for (const a of [-1.4, 1.4]) for (const b of [-1.4, 1.4]) solid(tx + a, tz + b, 1.5, 9, 'tower'); towers.push({ x: tx, z: tz, gate: g.id }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { solid(a * H, b * H, 5.2, 10, 'tower'); towers.push({ x: a * H, z: b * H, corner: true }); }
  for (let d = GATE + 6; d < H - 3.5; d += 1.7) for (const s of [-1, 1]) for (const e of [-H, H]) { solid(s * d, e, 1.15, 5.4, 'citywall'); solid(e, s * d, 1.15, 5.4, 'citywall'); }

  // ------------------------------------------------------------ street furniture
  const lamps = [], put = (kind, px, pz, r, height, yaw = 0, extra = {}) => { for (let k = 0; k < 90; k++) { const a = k * 2.4, d = Math.sqrt(k) * .32; if (place(props, { kind, x: px + Math.sin(a) * d, z: pz + Math.cos(a) * d, r, height, yaw, ...extra }, r, [PLAZA, FREE])) return; } must(false, kind + ' ' + px + ' ' + pz); }; // Slides to the closest free spot.
  put('fountain', -5.4, 14.6, 1.8, 2); for (const [px, pz, yaw] of [[-8.4, -14, .3], [13.4, -8.2, -1.2], [-10.4, 13.6, 2.9], [-14.6, -6.2, 1.2]]) put('stall', px, pz, 1.4, 2.6, yaw);
  for (const [px, pz] of [[13.6, 5.4], [13.8, 12.4], [12.6, -4.9]]) put('table', px, pz, 1, 1);
  for (const [kind, px, pz, yaw] of [['cart', -12.6, 10.4, 2], ['cart', 5.4, 13.2, .7], ['crates', -24.4, 4.8, .3], ['crates', 18.6, -13.2, .1], ['barrels', 24.6, -5.2, 0], ['barrels', 9.2, -24, 0], ['barrels', -8.8, 23.6, 0], ['crates', -8.6, -23.6, .6], ['barrels', -24.6, -5.4, 0], ['crates', -8.2, 19.6, .2], ['dummy', -21.6, 5, 1.9], ['dummy', -14.2, 9.6, 2.4]]) put(kind, px, pz, kind === 'cart' ? 1.35 : 1, 1.5, yaw);
  for (const a of [.8, 2.36, 3.93, 5.5]) put('bench', Math.sin(a) * 12.6, Math.cos(a) * 12.6, .85, .8, a + Math.PI);
  const lamp = (px, pz) => { if (roadDistance(px, pz) > 1.5) place(lamps, { kind: 'lamp', x: px, z: pz, r: .2, height: 2.4 }, .3, [PLAZA, FREE, ROAD]); };
  for (const s of [-1, 1]) for (const t of [-1, 1]) { for (const d of [33, 44, 55, 66]) { lamp(s * 4.3, t * d); } for (const d of [12, 22, 34, 46, 58]) lamp(s * d, t * 26.4); for (const d of [8, 19]) lamp(s * 26.6, t * d); for (const d of [14, 30, 46, 62]) { lamp(s * d, t * 65.8); lamp(s * 66.3, t * d); } for (const d of [34, 46, 58]) lamp(s * d, t * 4.3); lamp(s * 10, t * 10); lamp(s * 5, t * 24.8); }
  // Trees, flowers and clutter in the yards, wherever there is still room.
  for (const q of blocks) {
    const green = (kind, r, height, tries, extra = {}, list = props) => { for (let k = 0, left = tries; k < 300 && left > 0; k++) { const o = { kind, x: q.x0 + 1.4 + random() * (q.x1 - q.x0 - 2.8), z: q.z0 + 1.4 + random() * (q.z1 - q.z0 - 2.8), r, height, yaw: random() * 6.28, district: q.id, ...extra }; if (houses.some(h => Math.hypot(h.door.x - o.x, h.door.z - o.z) < 2.6 + r)) continue; if (place(list, o, r + .15)) left--; } };
    for (let i = 0; i < 6; i++) { const s = .5 + random() * .2; green('tree', .6 * s, 5.9 * s, 1, { s, city: q.id }, trees); }
    green('flowers', .8, .8, 4); green('woodpile', .9, 1.2, 3); green('laundry', .9, 2, 2); green('barrels', .9, 1.4, 2); green('crates', .9, 1.4, 1); green('hay', .9, 1.3, 1); green('hedge', .8, 1.6, 3); green('coop', .9, 1.2, 1);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const d of [18, 31, 44, 57]) { const k = .5 + random() * .22; for (const [px, pz] of [[s * d, t * 70.2], [s * 70.2, t * d]]) if (random() < .8) place(trees, { kind: 'tree', x: px, z: pz, s: k, r: .6 * k, height: 5.9 * k, city: 'a' }, .6 * k); }
  for (const road of roads) for (let i = 0, n = 0; i < road.points.length - 6; i++) { const p = road.points[i], q = road.points[i + 1]; if (Math.max(Math.abs(p.x), Math.abs(p.z)) < H + 6 || i % 9) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) || 1, s = n++ % 2 ? 1 : -1; place(lamps, { kind: 'lamp', x: p.x + (q.z - p.z) / d * 3.5 * s, z: p.z - (q.x - p.x) / d * 3.5 * s, r: .2, height: 2.4 }, .45); }

  // ------------------------------------------------------------ six lands, each on its own plan
  // thing() puts one solid object on the map. Everything below ends in it, so what you see, what stops you and what the
  // arrows walk round are always the same list. slimo-lands.js and slimo-places.js draw a structure by its kind.
  const zone = id => zones.find(q => q.id === id), thing = (id, kind, px, pz, r, height, extra = {}) => { const o = { kind, zone: id, x: px, z: pz, r, height, yaw: 0, ...extra }; structures.push(o); solid(px, pz, r, height, kind); return o; };
  const inside = (o, px, pz, grow = 0) => { if (o.shape === 'square') { const dx = px - o.x, dz = pz - o.z, c = Math.cos(o.yaw), n = Math.sin(o.yaw); return Math.abs(dx * c - dz * n) < o.r * .93 + grow && Math.abs(dx * n + dz * c) < o.r * .93 + grow; } return (px - o.x) ** 2 + (pz - o.z) ** 2 < (o.r + grow) ** 2; };
  for (const q of zones) for (const o of [q.base, q.arena]) { o.inside = (px, pz, grow) => inside(o, px, pz, grow); eachCell(o.x, o.z, o.r * 1.4 + 2, c => { if (grid[c] !== FREE) return; const px = c % GW - GW / 2 + .5, pz = Math.floor(c / GW) - GH / 2 + .5; if (inside(o, px, pz, 2)) grid[c] = KEEP; }); }
  // A wall of pieces along a line. gap(x, z) leaves pieces out, so a gate is simply a place without wall.
  const gateAt = (o, wide = 4.4) => { const gx = o.x + Math.sin(o.yaw) * o.r, gz = o.z + Math.cos(o.yaw) * o.r; return (px, pz) => Math.hypot(px - gx, pz - gz) < wide; };
  function run(id, kind, pts, step, r, height, extra = {}, gap = () => false) { let n = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / step)), yaw = Math.atan2(bx - ax, bz - az) + Math.PI / 2; for (let k = 0; k < m; k++) { const t = (k + .5) / m, px = ax + (bx - ax) * t, pz = az + (bz - az) * t; if (gap(px, pz) || roadDistance(px, pz) < ROAD_HALF + r * .7) { n++; continue; } thing(id, kind, px, pz, r, height, { yaw, n: n++, len: l / m, ...extra }); } } }
  const circle = (o, r, n, from = 0, to = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [o.x + Math.sin(a) * r, o.z + Math.cos(a) * r]; });
  const inBase = (id, kind, lx, lz, r, height, extra) => { const p = zone(id).base.world(lx, lz); return thing(id, kind, p.x, p.z, r, height, { yaw: zone(id).base.yaw, ...extra }); }, inArena = (id, kind, lx, lz, r, height, extra) => { const a = zone(id).arena, p = a.world(lx, lz); return thing(id, kind, p.x, p.z, r, height, { yaw: a.yaw, ...extra }); };
  const crossing = (o, i) => { const a = o.points[Math.max(0, i - 1)], b = o.points[Math.min(o.points.length - 1, i + 1)]; return Math.atan2(b.x - a.x, b.z - a.z); };
  // The wall round a boss arena, two rows deep, with the gate left open, and the big thing at the back. How it looks: slimo-bossland.js.
  const rim = (id, off = 1.7) => { const a = zone(id).arena, open = (px, pz) => { const dx = px - a.x, dz = pz - a.z, side = Math.abs(dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)), front = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw); return front > 0 && side < 4.7 || roadDistance(px, pz) < 2.2; }; for (const [d, r] of [[off, 1.55], [off + 3.2, 1.7]]) { const n = Math.ceil((a.r + d) * 6.283 / 2.5); for (let i = 0; i < n; i++) { const t = i / n * 6.283, px = a.x + Math.sin(t) * (a.r + d), pz = a.z + Math.cos(t) * (a.r + d); if (!open(px, pz)) solid(px, pz, r, 7, 'bossrim'); } } const p = a.world(0, -(a.r + off + 4.6)); solid(p.x, p.z, 4.4, 12, 'bossrim'); };
  // Water or lava along a line. Where a road crosses it there is a bridge.
  const bridges = [], boards = [], fissures = [], ice = [], banks = [];
  function channel(id, line, kind, width, look) {
    const flow = trail(line); for (const p of flow) { if (roadDistance(p.x, p.z) < 3.5 + width * .3) continue; cover.push({ kind, zone: id, x: p.x, z: p.z, r: width, height: .2 }); stamp(p.x, p.z, width + .7, WATER); }
    for (const o of [...roads, ...spurs].filter(o => o.to === id)) { let best = null; o.points.forEach((p, i) => { for (const f of flow) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < 1.6 && (!best || d < best.d)) best = { d, x: p.x, z: p.z, yaw: crossing(o, i), look, zone: id }; } }); if (best) bridges.push(best); }
    return flow.map(p => ({ ...p }));
  }
  const strew = (id, kind, n, r, height, near, farr, extra = () => ({})) => { const q = zone(id); for (let k = 0, left = n; k < 600 && left > 0; k++) { const a = random() * Math.PI * 2, d = near + Math.sqrt(random()) * (farr - near), R = typeof r === 'function' ? r() : r, px = q.x + Math.sin(a) * d, pz = q.z + Math.cos(a) * d; if (Math.max(Math.abs(px), Math.abs(pz)) < H + 5 + R || Math.hypot(px / x, pz / z) > .97 || landAt(px, pz) !== q || q.areas.some(o => Math.hypot(o.x - px, o.z - pz) < o.r + R) || roadDistance(px, pz) < ROAD_HALF + 1.2 + R || !clearFor(px, pz, R + .5)) continue; const o = { kind, zone: id, x: px, z: pz, r: R, height: typeof height === 'function' ? height(R) : height, yaw: random() * 6.28, ...extra() }; structures.push(o); cover.push(o); stamp(px, pz, R + .3, SOLID); left--; } };
  const spot = (id, kind, px, pz, r, height, extra) => { if (clearFor(px, pz, r + .2) && roadDistance(px, pz) > ROAD_HALF + r * .6) thing(id, kind, px, pz, r, height, extra); };
  const along = (id, every, off, from, visit) => { const road = roads.find(o => o.to === id); for (let i = 2, n = 0; i < road.points.length - 2; i += every) { const p = road.points[i]; if (Math.max(Math.abs(p.x), Math.abs(p.z)) < from) continue; const a = crossing(road, i); for (const s of [-1, 1]) visit(p.x + Math.cos(a) * s * off, p.z - Math.sin(a) * s * off, a, s, n); n++; } };

  // ---- Whispering Woods: winding moss paths, a hollow giant over the road, lantern glades, a river with wooden bridges
  const stream = channel('meadow', [[196, -212], [200, -190], [194, -174], [200, -152], [213, -126], [234, -114], [258, -110], [280, -92]], 'water', 1.9, 'wood');
  { const q = zone('meadow'), b = q.base, main = roads[0], at0 = main.points.findIndex(p => p.x > 124), p = main.points[at0], a = crossing(main, at0); for (const s of [-1, 1]) thing('meadow', 'trunkarch', p.x + Math.cos(a) * s * 5.4, p.z - Math.sin(a) * s * 5.4, 2.3, 8, { yaw: a, side: s, cx: p.x, cz: p.z, main: s > 0 });
    run('meadow', 'palisade', circle(b, b.r, 40), 2.6, 1.25, 4, {}, (px, pz) => gateAt(b)(px, pz) || Math.hypot(px - b.world(0, -b.r).x, pz - b.world(0, -b.r).z) < 3.4);
    inBase('meadow', 'greatstump', 0, -5.5, 4.2, 6); for (const [lx, lz, t] of [[-9.6, -2, .9], [9.8, -1.4, -.9], [-8.8, 6.4, 2.2], [9.2, 6.6, -2.2]]) inBase('meadow', 'tent', lx, lz, 2.1, 3, { turn: t }); inBase('meadow', 'campfire', 0, 4, .9, .8); inBase('meadow', 'loot', -4.6, -11.6, 1.1, 1.4);
    rim('meadow');
    for (const [k, o] of q.areas.entries()) { for (let i = 0; i < 7; i++) { const t = i / 7 * 6.283 + k; spot('meadow', 'lantern', o.x + Math.sin(t) * o.r, o.z + Math.cos(t) * o.r, .35, 3.2, { n: i }); } thing('meadow', ['ringstones', 'bigshroom', 'hollowlog'][k], o.x, o.z, [1.5, 1.3, 1.4][k], [1.2, 4, 1.8][k]); if (k === 1) for (let i = 0; i < 5; i++) spot('meadow', 'bigshroom', o.x + Math.sin(i * 1.257) * 5.6, o.z + Math.cos(i * 1.257) * 5.6, .7, 2, { n: i + 1 }); }
    strew('meadow', 'hollowlog', 6, 1.4, 1.6, 12, 72); strew('meadow', 'mossrock', 12, () => 1.2 + random() * 1.2, r => r * 1.2, 8, 74); strew('meadow', 'stakes', 5, 1.6, 2.6, 16, 60); strew('meadow', 'camp', 3, 2, 2.8, 18, 60); strew('meadow', 'giantroot', 7, 1.8, 2.4, 14, 74); }

  // ---- Murky Swamp: one great flooded land. Boardwalks are the only dry way, with ruins and mangroves on small islands
  { const q = zone('hollow'), b = q.base, a = q.arena, dry = (px, pz, r) => Math.hypot(b.x - px, b.z - pz) > b.r + r + 1.2 && Math.hypot(a.x - px, a.z - pz) > a.r + r + 9.5 /* a dry path all round the wall of the pit */ && q.areas.every(o => Math.hypot(o.x - px, o.z - pz) > o.r + r * .8);
    for (const road of [roads.find(o => o.to === 'hollow'), ...spurs.filter(o => o.to === 'hollow')]) road.points.forEach((p, i) => { if (p.z > 108 && !b.inside(p.x, p.z, -1) && !a.inside(p.x, p.z, -1)) boards.push({ x: p.x, z: p.z, yaw: crossing(road, i), n: i }); });
    const lay = (px, pz, r) => { const w = { kind: 'water', zone: 'hollow', x: px, z: pz, r, height: .2 }; ponds.push(w); cover.push(w); stamp(px, pz, r, WATER); };
    for (let gz = 112; gz < 280; gz += 7.5) for (let gx = -92 + (Math.round(gz / 7.5) % 2) * 3.7; gx < 94; gx += 7.5) { const px = gx + (random() - .5) * 2.4, pz = gz + (random() - .5) * 2.4, near = roadDistance(px, pz), r = Math.min(7.4, near - 2.9, 3.6 + random() * 4); if (r < 2.4 || landAt(px, pz) !== q || Math.hypot(px / x, pz / z) > .95 || Math.hypot(px, pz - 190) > 92 || !dry(px, pz, r) || random() < .16) continue; let free = true; eachCell(px, pz, r, c => { if (c < 0 || grid[c] !== FREE && grid[c] !== WATER) free = false; return free; }); if (free) lay(px, pz, r); }
    const c = (lx, lz) => { const p = b.world(lx, lz); return [p.x, p.z]; }; run('hollow', 'sunkwall', [c(-12, 12), c(-13.5, 0), c(-12, -12), c(0, -13.5), c(12, -12), c(13.5, 0), c(12, 12), c(-12, 12)], 3.1, 1.3, 3.6, {}, (px, pz) => gateAt(b, 5.6)(px, pz)); for (const [lx, lz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) { const p = b.world(lx, lz); if (roadDistance(p.x, p.z) > 4.4) thing('hollow', 'sunktower', p.x, p.z, 2.1, 6, { yaw: b.yaw }); }
    inBase('hollow', 'drain', 0, -1, 2.2, 1.2, { big: true }); inBase('hollow', 'pipe', -7.6, -6.4, 1.8, 3, { turn: .8 }); inBase('hollow', 'pipe', 7.8, -5.4, 1.8, 3, { turn: -.8 }); inBase('hollow', 'sunkarch', -7, 5, 1.6, 3.4); inBase('hollow', 'loot', 2.6, -9.6, 1.1, 1.4);
    rim('hollow');
    const [chapel, maze, vents] = q.areas; thing('hollow', 'chapel', chapel.x + 3.4, chapel.z + 2, 3.2, 8, { yaw: -2 }); for (let i = 0; i < 6; i++) { const t = i * 1.047 + .3; spot('hollow', i % 2 ? 'sunkarch' : 'tomb', chapel.x + Math.sin(t) * 8.4, chapel.z + Math.cos(t) * 8.4, 1.4, 3, { yaw: t }); }
    for (let i = 0; i < 9; i++) { const t = i * .698, d = i % 2 ? 9 : 5.4, s = .9 + random() * .3, px = maze.x + Math.sin(t) * d, pz = maze.z + Math.cos(t) * d; if (roadDistance(px, pz) > 3.8) place(trees, { kind: 'tree', x: px, z: pz, s, r: .8 * s, height: 6 * s, land: 'hollow', look: 'mangrove' }, 1.1 * s); }
    for (let i = 0; i < 6; i++) { const t = i * 1.047; spot('hollow', 'vent', vents.x + Math.sin(t) * (i % 2 ? 7.6 : 5), vents.z + Math.cos(t) * (i % 2 ? 7.6 : 5), 1, .8, { n: i }); } strew('hollow', 'vent', 7, 1, .8, 12, 72); strew('hollow', 'sunkarch', 5, 1.6, 3, 14, 74); strew('hollow', 'lilylamp', 9, .5, 2.2, 10, 74); }

  // ---- Frozen Peaks: a valley between stepped snow cliffs, a frozen lake you can walk on, standing stones, an open crypt
  { const q = zone('lake'), b = q.base, a = q.arena, [mirror, stones, pass] = q.areas;
    ice.push({ x: mirror.x, z: mirror.z, r: mirror.r, yaw: .4 }); for (let i = 0; i < 22; i++) { const t = i / 22 * 6.283, d = mirror.r + 1.8 + Math.sin(i * 2.1) * .8; spot('lake', i % 3 ? 'snowbank' : 'icespike', mirror.x + Math.sin(t) * d, mirror.z + Math.cos(t) * d, i % 3 ? 1.3 : .8, i % 3 ? 1 : 2.6, { yaw: t }); } for (const [dx, dz, r] of [[-5, 4, 1.4], [7, -5, 1.8], [4, 8, 1.1]]) spot('lake', 'icespike', mirror.x + dx, mirror.z + dz, r * .7, r * 2.6);
    for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; spot('lake', 'monolith', stones.x + Math.sin(t) * 9, stones.z + Math.cos(t) * 9, 1.1, 5, { yaw: t, n: i }); } thing('lake', 'altar', stones.x, stones.z, 1.6, 1.2);
    run('lake', 'ledge', circle(b, b.r + 3, 12, b.yaw + 1.35, b.yaw + 4.93), 5.6, 3, 7, { tiers: 3 }); run('lake', 'column', circle(b, b.r - 1, 20, b.yaw - 1.2, b.yaw + 1.2), 4.8, .7, 5, {}, gateAt(b, 4)); for (const lx of [-5.4, -1.8, 1.8, 5.4]) inBase('lake', 'temple', lx, -7, 2.2, 6, lx === -1.8 ? { main: true } : { part: true }); for (const s of [-1, 1]) { inBase('lake', 'tomb', s * 9.6, 1.6, 1.3, 1.4); inBase('lake', 'soulflame', s * 5, 1, .6, 2.6); }
    rim('lake');
    // The pass: cliffs in steps on both sides of the road.
    along('lake', 5, 12, 92, (px, pz, t, s, n) => { if (n % 4 === 3) return; spot('lake', 'ledge', px + Math.sin(n * 2.3) * 2, pz, 3 + (n % 3) * .4, 6 + (n % 3) * 1.6, { yaw: t, tiers: 2 + n % 2 }); }); for (let i = 0; i < 6; i++) { const t = i * 1.047 + .5; spot('lake', 'snowbank', pass.x + Math.sin(t) * 7.6, pass.z + Math.cos(t) * 7.6, 1.5, 1, { yaw: t }); }
    strew('lake', 'mountain', 14, () => 5.5 + random() * 4.5, r => r * 2.6, 50, 96); strew('lake', 'ledge', 8, () => 2.8 + random() * 1.4, r => 3 + r * 1.2, 20, 80, () => ({ tiers: 2 + Math.floor(random() * 2) })); strew('lake', 'monolith', 8, 1, 4.6, 14, 76, () => ({ n: 3 })); strew('lake', 'icespike', 18, () => .7 + random() * .6, r => r * 3.6, 10, 78); strew('lake', 'ruinarch', 4, 1.5, 4.4, 12, 60); }

  // ---- Crimson Barracks: a supply road under banners, zigzag trenches in red clay, watchtowers, a star-shaped fortress
  { const q = zone('ruins'), b = q.base, a = q.arena, [red, siege, cut] = q.areas; const corners = Array.from({ length: 5 }, (_, i) => { const t = b.yaw + Math.PI + i * 1.2566; return [b.x + Math.sin(t) * b.r * 1.08, b.z + Math.cos(t) * b.r * 1.08]; });
    run('ruins', 'claywall', [...corners, corners[0]], 3, 1.45, 4.2, {}, (px, pz) => corners.some(([cx, cz]) => Math.hypot(cx - px, cz - pz) < 2.6) || Math.abs(Math.atan2(Math.sin(Math.atan2(px - b.x, pz - b.z) - b.yaw), Math.cos(Math.atan2(px - b.x, pz - b.z) - b.yaw))) < .3); for (const [cx, cz] of corners) thing('ruins', 'watchtower', cx, cz, 2.2, 9, { yaw: b.yaw });
    for (const s of [-1, 1]) inBase('ruins', 'redshed', s * 6.6, -5.6, 2, 3.6, { main: true, turn: s * .6 }); for (const s of [-1, 1]) inBase('ruins', 'redshed', s * 9.4, -3.6, 1.8, 3.6, { part: true }); for (const [lx, lz] of [[-5, 3.4], [0, 4.6], [5, 3.4]]) inBase('ruins', 'dummy', lx, lz, .6, 1.8); inBase('ruins', 'warflag', 0, -2.4, .8, 9);
    rim('ruins');
    // Trenches: two banks with room to walk between them, open at every corner.
    for (const line of [[[red.x - 13, red.z - 10], [red.x - 4, red.z - 3], [red.x - 9, red.z + 6], [red.x + 3, red.z + 13]], [[red.x - 1, red.z - 13], [red.x + 9, red.z - 4], [red.x + 5, red.z + 5], [red.x + 14, red.z + 12]], [[cut.x - 14, cut.z - 4], [cut.x - 4, cut.z - 9], [cut.x + 3, cut.z - 2], [cut.x + 13, cut.z - 8]], [[cut.x - 12, cut.z + 7], [cut.x - 2, cut.z + 3], [cut.x + 5, cut.z + 9], [cut.x + 13, cut.z + 4]], [[-216, 126], [-206, 136], [-212, 148], [-202, 158]], [[-118, 78], [-130, 88], [-124, 102], [-134, 114]]]) for (let i = 1; i < line.length; i++) { const [p, o] = [line[i - 1], line[i]]; run('ruins', 'claybank', [mix(p, o, .12), mix(p, o, .88)], 2.8, 1.3, 2.2, {}, (px, pz) => !clearFor(px, pz, 1.2) || Math.hypot(px / x, pz / z) > .96); }
    along('ruins', 6, 4.6, 88, (px, pz, t, s) => spot('ruins', 'banner', px, pz, .4, 4.4, { yaw: t + (s > 0 ? Math.PI : 0) })); along('ruins', 13, 8.4, 92, (px, pz, t, s, n) => spot('ruins', n % 2 ? 'barricade' : 'crateload', px, pz, 1.6, 1.8, { yaw: t }));
    for (let i = 0; i < 4; i++) spot('ruins', 'catapult', siege.x - 9 + i * 6, siege.z + 5 - (i % 2) * 2, 1.9, 3, { yaw: 2.4 }); for (let i = 0; i < 5; i++) spot('ruins', 'barricade', siege.x - 10 + i * 5, siege.z - 6, 1.6, 1.6, { yaw: .1 * i }); for (const [px, pz] of [[-112, 62], [-172, 120], [-214, 34], [-160, 148], [-258, 100]]) { const p = { x: px, z: pz }; spot('ruins', 'watchtower', p.x, p.z, 2, 9, { yaw: px }); }
    strew('ruins', 'mesa', 16, () => 3.6 + random() * 3.4, r => 4 + r * 1.2, 46, 92); strew('ruins', 'mesa', 6, () => 1.8 + random() * 1.2, r => 2 + r * 1.3, 14, 60); strew('ruins', 'barricade', 8, 1.6, 1.6, 14, 74); strew('ruins', 'camp', 5, 2, 2.8, 14, 70); strew('ruins', 'stakes', 7, 1.6, 2.6, 14, 74); }

  // ---- Arcane Wastes: cracked rune ground, glowing rifts you step over, crystals and obelisks that float
  { const q = zone('crystals'), b = q.base, a = q.arena, [garden, moon, rift] = q.areas; for (let i = 0; i < 9; i++) { const t = i * .698 + .2, pts = []; let px = q.x + Math.sin(t) * 10, pz = q.z + Math.cos(t) * 10, dir = t; for (let k = 0; k < 14; k++) { pts.push([px, pz]); dir += (random() - .5) * .9; px += Math.sin(dir) * 4.6; pz += Math.cos(dir) * 4.6; if (Math.hypot(px / x, pz / z) > .95 || Math.max(Math.abs(px), Math.abs(pz)) < H + 8 || b.inside(px, pz, 1) || a.inside(px, pz, 1)) break; } if (pts.length > 3) fissures.push({ points: pts, wide: .5 + random() * .5 }); } for (let i = 0; i < 4; i++) { const t = i * 1.571 + .4; fissures.push({ points: Array.from({ length: 6 }, (_, k) => [rift.x + Math.sin(t + k * .16) * (1 + k * 2.1), rift.z + Math.cos(t + k * .16) * (1 + k * 2.1)]), wide: 1.1 }); }
    for (let i = 0; i < 8; i++) { const t = b.yaw + i * .785, px = b.x + Math.sin(t) * b.r, pz = b.z + Math.cos(t) * b.r; if (i && i % 2 === 0) continue; if (i) thing('crystals', 'obelisk', px, pz, 1.5, 9, { yaw: t, n: i }); } for (let i = 0; i < 8; i++) { const t = b.yaw + (i + .5) * .785; if (i === 0 || i === 7) continue; run('crystals', 'runewall', circle(b, b.r, 2, t - .2, t + .2), 2.7, 1.1, 2.8); } for (const s of [-1, 1]) { const p = b.world(s * 5.6, b.r); thing('crystals', 'obelisk', p.x, p.z, 1.3, 9, { yaw: b.yaw, n: 9 }); }
    inBase('crystals', 'magetower', 0, -4, 3.6, 16); for (const s of [-1, 1]) { inBase('crystals', 'crystal', s * 10.4, -6.4, 1.3, 3.6); inBase('crystals', 'runestone', s * 8.6, 5.4, 1, 2.6); }
    rim('crystals');
    for (let i = 0; i < 11; i++) { const t = i * 2.4, d = 2.6 + Math.sqrt(i / 11) * (garden.r - 2); spot('crystals', i % 4 === 3 ? 'bigcrystal' : 'crystal', garden.x + Math.sin(t) * d, garden.z + Math.cos(t) * d, i % 4 === 3 ? 1.9 : 1 + (i % 3) * .3, 3 + i % 3, { yaw: t }); } for (const s of [-1, 1]) thing('crystals', 'moongate', moon.x + s * 4.4, moon.z, 1.3, 9, { main: s > 0, cx: moon.x, cz: moon.z }); for (let i = 0; i < 6; i++) { const t = i * 1.047; spot('crystals', 'obelisk', moon.x + Math.sin(t) * 10, moon.z + Math.cos(t) * 10, 1, 7, { yaw: t, n: i }); }
    along('crystals', 8, 6, 92, (px, pz, t, s, n) => spot('crystals', 'obelisk', px, pz, .9, 6, { yaw: t, n, small: true })); strew('crystals', 'islet', 11, 2.2, 1.2, 16, 80, () => ({ n: Math.floor(random() * 9) })); strew('crystals', 'crystal', 16, () => 1 + random() * .8, r => 1.6 + r * 2.4, 12, 80); strew('crystals', 'runestone', 8, .9, 2.6, 12, 74); strew('crystals', 'mesa', 10, () => 2.6 + random() * 2.6, r => 2 + r * .8, 50, 92); }

  // ---- Forge Wastes: a river of lava across the road, basalt in steps, chains and gantries, vents that smoke
  const lava = channel('obsidian', [[-112, -196], [-130, -172], [-146, -150], [-150, -126], [-146, -98], [-152, -74], [-166, -52], [-176, -22], [-200, -14], [-236, -20], [-272, -28]], 'lava', 1.9, 'iron');
  for (const list of [lamps, cover]) for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === 'lamp' && cover.some(c => c.kind === 'lava' && Math.hypot(c.x - list[i].x, c.z - list[i].z) < c.r + .5)) list.splice(i, 1); // No street lamp stands in the lava.
  { const q = zone('obsidian'), b = q.base, a = q.arena, [steps, field, mine] = q.areas; run('obsidian', 'basalt', circle(b, b.r, 16, b.yaw + .62, b.yaw + 5.66), 3, 1.6, 4.6, { row: 0 }); run('obsidian', 'basalt', circle(b, b.r + 3.4, 12, b.yaw + 1.3, b.yaw + 4.98), 3.6, 1.8, 7.4, { row: 1 });
    { const p = b.world(0, b.r - 2); for (const s of [-1, 1]) thing('obsidian', 'gantry', p.x + Math.cos(b.yaw) * s * 5.6, p.z - Math.sin(b.yaw) * s * 5.6, 1.1, 8, { yaw: b.yaw, main: s > 0, cx: p.x, cz: p.z }); }
    for (const lx of [-4.6, 0, 4.6]) inBase('obsidian', 'bigforge', lx, -8.4, 2.5, 6, lx ? { part: true } : { main: true }); inBase('obsidian', 'anvil', -1, 1, 1, 1.4); inBase('obsidian', 'orecart', -9.4, 2.6, 1.3, 1.5); inBase('obsidian', 'smelter', 10, 3, 1.6, 5);
    { const ring = circle(a, a.r + 3, 68); for (const [px, pz] of ring.slice(1)) if (!gateAt({ ...a, r: a.r + 3 }, 4.2)(px, pz) && roadDistance(px, pz) > 3.6) { cover.push({ kind: 'lava', zone: 'obsidian', x: px, z: pz, r: 1.4, height: .2 }); stamp(px, pz, 1.9, WATER); } banks.push({ kind: 'moat', x: a.x, z: a.z, r: a.r + 3, w: 1.7, yaw: a.yaw, open: .2 }); } rim('obsidian', 6.6);
    for (let k = 0; k < 3; k++) run('obsidian', 'basalt', [[steps.x - 12 + k * 2, steps.z - 9 + k * 5], [steps.x + 2 + k * 3, steps.z - 12 + k * 5]], 3, 1.5, 5.6 - k * 1.5, { row: 2 - k }); for (let i = 0; i < 8; i++) { const t = i * .785; spot('obsidian', 'firevent', field.x + Math.sin(t) * (i % 2 ? 9 : 5.4), field.z + Math.cos(t) * (i % 2 ? 9 : 5.4), 1.1, 1.4, { n: i }); }
    thing('obsidian', 'mine', mine.x, mine.z - 7, 2.6, 3.8, { yaw: 0 }); for (const [dx, dz] of [[-6, 2], [6.4, 4], [0, 8]]) spot('obsidian', 'cart', mine.x + dx, mine.z + dz, 1.2, 1.4, { yaw: dx }); for (const i of [0, 1]) { const road = roads.find(o => o.to === 'obsidian'), k = road.points.findIndex(p => p.x < (i ? -176 : -106)), p = road.points[k], t = crossing(road, k); for (const s of [-1, 1]) spot('obsidian', 'gantry', p.x + Math.cos(t) * s * 5.2, p.z - Math.sin(t) * s * 5.2, 1.1, 8, { yaw: t, main: s > 0, cx: p.x, cz: p.z }); }
    strew('obsidian', 'basalt', 16, () => 1.8 + random() * 1.2, r => 2 + r * 1.8, 20, 88, () => ({ row: Math.floor(random() * 3), len: 3 })); strew('obsidian', 'mesa', 12, () => 3.6 + random() * 3.2, r => 4 + r * 1.2, 52, 92); strew('obsidian', 'firevent', 9, 1.1, 1.4, 14, 78, () => ({ n: 1 })); strew('obsidian', 'slag', 9, () => 1.6 + random() * 1.1, r => r * .9, 12, 72); strew('obsidian', 'cart', 4, 1.2, 1.4, 14, 66); }

  // ------------------------------------------------------------ rocks and trees: try spots until one is free
  const within = (px, pz, edge = .9) => Math.hypot(px / x, pz / z) < edge, zoneAt = (px, pz, f = 1) => ISLES.isleAt(px, pz) || zones.find(q => Math.hypot(px - q.x, pz - q.z) < q.r * f) || null;
  for (let tries = 0; rocks.length < 90 && tries < 2400; tries++) {
    const a = random() * Math.PI * 2, d = Math.sqrt(random()) * .93, r = .9 + random() * .85, o = { kind: 'rock', x: Math.cos(a) * d * x, z: Math.sin(a) * d * z, r, height: 1.3 + r * .55 };
    if (Math.max(Math.abs(o.x), Math.abs(o.z)) < H + 5 || ['crystals', 'hollow'].includes(landAt(o.x, o.z)?.id)) continue; place(rocks, o, r + .5);
  }
  // Which tree grows where. Only slimo-trees.js draws them, and everything that has leaves is in this list or its bushes.
  const GROW = { meadow: ['oak', 'oak', 'blossom', 'birch', 'oak', 'maple', 'blossom', 'pine'], hollow: ['willow', 'mangrove', 'willow', 'mangrove', 'bogoak'], lake: ['snowpine', 'snowpine', 'snowpine', 'pine'], ruins: ['scrub'], crystals: ['violet'], obsidian: ['charred'] };
  const wild = trees.length + 620, treeCells = new Map(), crowded = (tx, tz, ts) => { const a = Math.floor(tx / 8), b = Math.floor(tz / 8); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const t of treeCells.get(i * 1000 + j) || []) if (Math.hypot(t.x - tx, t.z - tz) < 1.9 * (t.s + ts)) return true; return false; };
  for (const t of trees) { const k = Math.floor(t.x / 8) * 1000 + Math.floor(t.z / 8); if (!treeCells.has(k)) treeCells.set(k, []); treeCells.get(k).push(t); }
  for (let tries = 0; trees.length < wild && tries < 12000; tries++) {
    const a = random() * Math.PI * 2, d = Math.sqrt(random()) * .95, s = .78 + random() * .72, tx = Math.cos(a) * d * x, tz = Math.sin(a) * d * z; if (Math.max(Math.abs(tx), Math.abs(tz)) < H + 6) continue;
    const q = landAt(tx, tz); if (random() > q.trees || q.areas.some(o => Math.hypot(o.x - tx, o.z - tz) < o.r - 1)) continue;
    if (roadDistance(tx, tz) < ROAD_HALF + 1.5 * s || crowded(tx, tz, s)) continue; // Crowns need room as well as trunks.
    const list = GROW[q.id], t = { kind: 'tree', x: tx, z: tz, s, r: .62 * s, height: 5.9 * s, land: q.id, look: list[Math.floor(random() * list.length)] }; if (place(trees, t, .62 * s + .35)) { const k = Math.floor(tx / 8) * 1000 + Math.floor(tz / 8); if (!treeCells.has(k)) treeCells.set(k, []); treeCells.get(k).push(t); }
  }
  trees.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); // The nearest ones get the detailed model.

  // ------------------------------------------------------------ can something stand here?
  const coverCells = new Map(), key = (a, b) => a * 1000 + b;
  for (const c of cover) for (let a = Math.floor((c.x - c.r) / 8); a <= Math.floor((c.x + c.r) / 8); a++) for (let b = Math.floor((c.z - c.r) / 8); b <= Math.floor((c.z + c.r) / 8); b++) { const k = key(a, b); if (!coverCells.has(k)) coverCells.set(k, []); coverCells.get(k).push(c); }
  // Solid things within reach of a point, without walking the whole list.
  function coverNear(px, pz, reach = 8) { const found = new Set(); for (let a = Math.floor((px - reach) / 8); a <= Math.floor((px + reach) / 8); a++) for (let b = Math.floor((pz - reach) / 8); b <= Math.floor((pz + reach) / 8); b++) for (const c of coverCells.get(key(a, b)) || []) found.add(c); return [...found]; }
  // The dark castle stands on the last island, far out in the north-west: four round yards in a row with a gate before each. s runs
  // along the row, away from the shore where you land; t to its right. Walls are walls from both sides.
  let sea = null; const castle = (() => {
    const D = Math.SQRT1_2, OX = -441.098, OZ = -491.098, at = (s, t = 0) => ({ x: OX - D * (s - t), z: OZ - D * (s + t) }), along = (px, pz) => { const x = px - OX, z = pz - OZ; return { s: -(x + z) * D, t: (x - z) * D }; }, stage = (id, name, s, r) => ({ id, name, s, r, ...at(s) });
    const stages = [stage('door', 'The Castle Door', 300, 13), stage('yard', 'The Inner City', 336, 15), stage('hall', 'The Great Hall', 377, 19), stage('throne', 'The Throne Room', 421, 15)], gates = [281, 317, 354, 400.5], half = 4.4, BACK = stages[3].s + 26, SIDE = 28;
    function inside(px, pz, c = 0) { const q = along(px, pz); if (q.s < 276 || q.s > stages[3].s + stages[3].r) return false; return stages.some(y => Math.hypot(q.s - y.s, q.t) < y.r - c - (y.id === 'hall' ? 1.7 : 0)) || q.s < stages[3].s && Math.abs(q.t) < half - c; }
    // The body of the castle, walls and houses and towers: nobody stands in there.
    const solid = (px, pz, c = 0) => { const q = along(px, pz); return q.s > 283 - c && q.s < BACK + c && Math.abs(q.t) < SIDE + c && !inside(px, pz, c); };
    // Keeps something on its side of the wall: a step into it from a yard or a passage goes back there, anything else goes out. False where there is no castle.
    function hold(p, c = .9) {
      const q = along(p.x, p.z); if (q.s < 283 - c || q.s > BACK + c || Math.abs(q.t) > SIDE + c) return false; if (inside(p.x, p.z, c)) return true; let s = 283, t = q.t, least = 1e9;
      for (const y of stages) { const d = Math.hypot(q.s - y.s, q.t) || 1, off = d - (y.r - c - (y.id === 'hall' ? 1.7 : 0)); if (off < least) { least = off; s = y.s + (q.s - y.s) / d * (y.r - c - (y.id === 'hall' ? 1.7 : 0)); t = q.t / d * (y.r - c - (y.id === 'hall' ? 1.7 : 0)); } }
      if (q.s < stages[3].s) { const off = Math.abs(q.t) - (half - c); if (off < least) { least = off; s = q.s; t = Math.sign(q.t) * (half - c); } }
      if (least > 2.4) { const outs = [[q.s - (283 - c), 283 - c, q.t], [BACK + c - q.s, BACK + c, q.t], [SIDE + c - Math.abs(q.t), q.s, Math.sign(q.t || 1) * (SIDE + c)]].sort((a, b) => a[0] - b[0]); [, s, t] = outs[0]; }
      const o = at(s, t); p.x = o.x; p.z = o.z; if (p.kx !== undefined) { p.kx *= .6; p.kz *= .6; } return true;
    }
    return { name: 'The Dark Castle', stages, gates, half, at, along, inside, solid, wall: hold, hold: (p, c) => (sea ||= ISLES.join({ x, z, castle })).hold(p, c) || hold(p, c), yaw: Math.PI * 1.25, door: at(276), near: (px, pz, pad = 0) => { const q = along(px, pz); return q.s > 262 - pad && q.s < BACK + pad && Math.abs(q.t) < 27 + pad; } };
  })();
  // Nothing solid closer than that. Asked thousands of times while the world is made, so it makes no lists.
  function open(px, pz, clearance) {
    const reach = clearance + 1; for (let a = Math.floor((px - reach) / 8); a <= Math.floor((px + reach) / 8); a++) for (let b = Math.floor((pz - reach) / 8); b <= Math.floor((pz + reach) / 8); b++) { const l = coverCells.get(key(a, b)); if (l) for (const c of l) { const dx = c.x - px, dz = c.z - pz, r = c.r + clearance; if (dx * dx + dz * dz < r * r) return false; } }
    return true;
  }
  function isPositionWalkable(px, pz, clearance = .9) {
    if (castle.inside(px, pz, clearance)) return true;
    { const q = ISLES.isleAt(px, pz); if (q) return ISLES.depth(q, px, pz) > clearance + 1.5 && !(q.castle && castle.solid(px, pz, clearance)) && !ISLES.airy(px, pz, Math.min(1, clearance * .6)) && open(px, pz, clearance); }
    if (!Number.isFinite(px) || !Number.isFinite(pz) || (opened ? sea.coast(px, pz) < clearance : Math.hypot(px / (x - clearance), pz / (z - clearance)) > 1)) return false;
    return open(px, pz, clearance);
  }
  // The closest free spot, searched in growing circles. Used for every player and monster spawn.
  function nearestWalkable(px, pz, clearance = .9) {
    if (isPositionWalkable(px, pz, clearance)) return { x: px, z: pz };
    for (let r = .8; r < 40; r += .8) for (let i = 0, n = Math.ceil(r * 5); i < n; i++) { const a = i / n * Math.PI * 2, qx = px + Math.sin(a) * r, qz = pz + Math.cos(a) * r; if (isPositionWalkable(qx, qz, clearance)) return { x: qx, z: qz }; }
    return { x: 0, z: 18.5 };
  }

  // ------------------------------------------------------------ monster homes, checked once and fixed for everyone
  // The boss waits in its arena. The first two kinds of a land guard its base with three elites, the others roam.
  // In the flooded land not every dry patch can be reached. Walk it once from the road and remember where you can get to.
  const dry = new Set(); { const key2 = (a, b) => a * 1000 + b, list = [[0, 54]]; dry.add(key2(0, 54)); for (let h = 0; h < list.length; h++) { const [a, b] = list[h]; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = a + da, j = b + db, k = key2(i, j); if (dry.has(k) || Math.abs(i) > 52 || j < 44 || j > 140 || !isPositionWalkable(i * 2, j * 2, .9) || !isPositionWalkable(i * 2 - da, j * 2 - db, .9)) continue; dry.add(k); list.push([i, j]); } } }
  const reached = (px, pz) => landAt(px, pz).id !== 'hollow' || dry.has(Math.round(px / 2) * 1000 + Math.round(pz / 2));
  const nodes = [], KINDS = 11;
  for (const q of zones) {
    const add = (rank, kind, p) => nodes.push({ id: nodes.length + 1, zone: q.id, tier: q.tier, rank, kind, ...p }); nodes.push({ id: nodes.length + 1, zone: q.id, tier: q.tier, rank: 'boss', ...nearestWalkable(q.arena.x, q.arena.z, 2.4) });
    for (const [i, [lx, lz]] of [[-3, -2.5], [4.6, -2.4], [0, 5.2], [-5, 7], [5, 7.4], [-10, 8], [10.4, 7.6]].entries()) { const p = q.base.world(lx, lz), at = nearestWalkable(p.x, p.z, i < 3 ? 1.7 : 1.3); add(i < 3 ? 'elite' : 'normal', i % 2, { ...at, guard: true }); }
    // Those that roam share the whole land: one after the other round each quiet corner, then out in the open.
    for (let n = 0, tries = 0; n < 26 && tries < 4000; tries++) {
      const spot = q.areas[n % 5], a = random() * Math.PI * 2, d = spot ? Math.sqrt(random()) * (spot.r + 9) : (.08 + Math.sqrt(random()) * .92) * q.r, nx = (spot || q).x + Math.sin(a) * d, nz = (spot || q).z + Math.cos(a) * d, big = n >= 23;
      if (Math.max(Math.abs(nx), Math.abs(nz)) < H + 8 || grid[cell(nx, nz)] === KEEP || !isPositionWalkable(nx, nz, big ? 2 : 1.5) || !within(nx, nz, .95) || roadDistance(nx, nz) < 4 || !reached(nx, nz) || nodes.some(o => Math.hypot(o.x - nx, o.z - nz) < 5.4)) continue;
      add(big ? 'elite' : 'normal', n % KINDS, { x: nx, z: nz }); n++;
    }
  }
  // Treasure chests: one at the back of every base, three more out in the land.
  const chests = [];
  for (const q of zones) {
    const p = q.base.world(...({ meadow: [5.4, -9.5], hollow: [6, -8], lake: [9.5, -8], ruins: [10, -4], crystals: [7, -8.5], obsidian: [10.5, -3] }[q.id])), b = nearestWalkable(p.x, p.z, 1.1); chests.push({ id: chests.length + 1, zone: q.id, tier: q.tier, ...b, yaw: q.base.yaw, base: true });
    for (const spot of q.areas) { const at = nearestWalkable(spot.x + Math.sin(chests.length * 2.4) * spot.r * .55, spot.z + Math.cos(chests.length * 2.4) * spot.r * .55, 1.1); chests.push({ id: chests.length + 1, zone: q.id, tier: q.tier, ...at, yaw: Math.atan2(spot.x - at.x, spot.z - at.z) }); }
    for (let n = 0, tries = 0; n < 2 && tries < 900; tries++) { const a = random() * Math.PI * 2, d = (.2 + random() * .8) * q.r, cx = q.x + Math.sin(a) * d, cz = q.z + Math.cos(a) * d; if (Math.max(Math.abs(cx), Math.abs(cz)) < H + 8 || grid[cell(cx, cz)] === KEEP || !isPositionWalkable(cx, cz, 1.1) || !within(cx, cz, .94) || !reached(cx, cz) || roadDistance(cx, cz) < 6 || nodes.some(o => Math.hypot(o.x - cx, o.z - cz) < 3) || chests.some(o => Math.hypot(o.x - cx, o.z - cz) < 14)) continue; chests.push({ id: chests.length + 1, zone: q.id, tier: q.tier, x: cx, z: cz, yaw: random() * 6.28 }); n++; }
  }
  // Two cursed totems in every land, on the most open ground far from the base, the arena and each other. No dice: the
  // same spots for everyone. Each is stamped on the grid like everything else.
  const totems = [];
  for (const q of zones) for (let n = 0; n < 2; n++) {
    let best = null; for (const [step, least] of [[4, 40], [2, 40], [2, 26]]) if (!best) for (let tx = q.x - 72; tx < q.x + 72; tx += step) for (let tz = q.z - 72; tz < q.z + 72; tz += step) {
      const away = Math.hypot(tx - q.x, tz - q.z); if (away > 72 || Math.max(Math.abs(tx), Math.abs(tz)) < H + 20 || landAt(tx, tz) !== q || Math.hypot(tx / x, tz / z) > .93 || !clearFor(tx, tz, 2.4) || !reached(tx, tz) || nodes.some(o => Math.hypot(o.x - tx, o.z - tz) < 4) || chests.some(o => Math.hypot(o.x - tx, o.z - tz) < 5)) continue;
      const others = Math.min(99, ...totems.map(o => Math.hypot(o.x - tx, o.z - tz))); if (others < least) continue; let open = 0; for (let a = 0; a < 12; a++) for (const d of [5, 9, 13]) if (isPositionWalkable(tx + Math.sin(a * .524) * d, tz + Math.cos(a * .524) * d, 1)) open++;
      const score = open * 1.2 + Math.min(34, Math.hypot(tx - q.base.x, tz - q.base.z)) + Math.min(30, Math.hypot(tx - q.arena.x, tz - q.arena.z)) + Math.min(50, others) * .3; if (!best || score > best.score) best = { x: tx, z: tz, score };
    }
    must(best, 'totem in ' + q.id); const t = { id: totems.length + 1, kind: 'totem', zone: q.id, tier: q.tier, x: best.x, z: best.z, r: .8, height: 3 }; must(place(totems, t, .9), 'totem ' + t.id);
  }
  // ------------------------------------------------------------ secrets: shrines, cracked walls and the spots of the runaway chests
  // Each has a wish on the map and takes the nearest place with room for its rocks, always the same one.
  // A shrine in every land and two more in the woods and the snow. look: a nook in the rocks, behind a waterfall, or deep among trees.
  const roomy = (wx, wz, need, road = 6, land = '') => { for (let k = 0; k < 1600; k++) { const a = k * 2.39996, d = Math.sqrt(k) * 1.1, px = wx + Math.sin(a) * d, pz = wz + Math.cos(a) * d; if (within(px, pz, .95) && roadDistance(px, pz) > road && (!land || landAt(px, pz).id === land) && clearFor(px, pz, need) && (reached(px, pz) || reached(px + 5, pz) || reached(px - 5, pz))) return { x: px, z: pz }; } throw Error('Map: no quiet place near ' + wx + ' ' + wz); };
  const shrines = []; for (const [id, look, wx, wz, yaw] of [['meadow', 'fall', 216, -176, 3.142], ['hollow', 'wood', -30, 252, 2.6], ['lake', 'nook', 92, -192, -1.2], ['ruins', 'nook', -262, 88, 1.2], ['crystals', 'nook', 262, 98, -1.6], ['obsidian', 'nook', -268, -96, 1.6], ['lake', 'fall', -96, -150, 1.1], ['meadow', 'wood', 262, -84, -1.5]]) {
    const at0 = roomy(wx, wz, 4.6, 6, id), s = { id: shrines.length + 1, kind: 'shrine', look, zone: id, x: at0.x, z: at0.z, yaw, r: .8, height: 2.6 }; must(place(shrines, s, 1), 'shrine ' + s.id);
    // Rocks round its back. A waterfall also has two pillars in front; you walk through the water.
    s.rocks = []; const c = Math.cos(s.yaw), n = Math.sin(s.yaw), rock = (lx, lz, r, height) => { const o = { kind: 'shrinerock', x: s.x + lx * c + lz * n, z: s.z + lz * c - lx * n, r, height }; if (!eachCell(o.x, o.z, r, k => k >= 0 && grid[k] !== ROAD && grid[k] !== KEEP) || coverNear(o.x, o.z, r + 4).some(q => Math.hypot(q.x - o.x, q.z - o.z) < q.r + r)) return; s.rocks.push(o); cover.push(o); stamp(o.x, o.z, r, SOLID); for (let a = Math.floor((o.x - r) / 8); a <= Math.floor((o.x + r) / 8); a++) for (let b = Math.floor((o.z - r) / 8); b <= Math.floor((o.z + r) / 8); b++) { const k = key(a, b); if (!coverCells.has(k)) coverCells.set(k, []); coverCells.get(k).push(o); } };
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * .72; rock(Math.sin(a) * 3.1, Math.cos(a) * 3.1, 1.08, look === 'wood' ? 2 : 4.2 + i % 2); } if (look === 'fall') for (const e of [-1, 1]) rock(e * 3.1, 1.2, 1.2, 5);
  }
  // Four cracked walls, each leaning on something big and solid far from the road. yaw looks away from it.
  const secrets = []; for (const [id, wx, wz] of [['meadow', 250, -120], ['lake', -20, -240], ['ruins', -262, 120], ['obsidian', -262, -120]]) {
    let best = null; for (const c of cover) { if (c.r < 1.2 || c.height < 2.4 || c.zone !== id && landAt(c.x, c.z).id !== id || ['water', 'lava', 'shrine', 'shrinerock', 'basewall', 'arenawall', 'bossrim'].includes(c.kind)) continue; const far = Math.hypot(c.x - wx, c.z - wz); if (best && far >= best.far) continue; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, d = c.r + 1.75, px = c.x + Math.sin(a) * d, pz = c.z + Math.cos(a) * d; if (roadDistance(px, pz) < 7 || !within(px, pz, .95) || !clearFor(px, pz, 1.3) || !isPositionWalkable(px + Math.sin(a) * 2.6, pz + Math.cos(a) * 2.6, 1)) continue; best = { far, x: px, z: pz, yaw: a }; break; } }
    must(best, 'secret wall in ' + id); const w = { id: secrets.length + 1, kind: 'crackwall', zone: id, tier: zones.find(q => q.id === id).tier, x: best.x, z: best.z, yaw: best.yaw, r: 1.3, height: 2.8 }; must(place(secrets, w, 1.3), 'secret wall ' + w.id);
  }
  // Two places per land where a chest with legs may wait.
  const dens = zones.flatMap(q => [[-34, 26], [30, -30]].map(([dx, dz]) => { const p = roomy(q.x + dx, q.z + dz, 1.4, 5, q.id); return { zone: q.id, tier: q.tier, ...p, yaw: Math.atan2(q.x - p.x, q.z - p.z) }; })).map((d, i) => ({ id: i + 1, ...d }));
  // A checkpoint before every boss: a waking stone by the gate of the arena, and one before each gate of the castle.
  const checkpoints = []; for (const q of zones) { const a = q.arena, s = Math.sin(a.yaw), c = Math.cos(a.yaw), spots = [11, 12.5, 10, 14, 16].flatMap(d => [4.6, -4.6, 6, -6, 3.4].map(e => [a.x + s * (a.r + d) + c * e, a.z + c * (a.r + d) - s * e])), good = spots.find(([px, pz]) => { const l = Math.hypot(a.x - px, a.z - pz); return clearFor(px, pz, 1.3) && isPositionWalkable(px + (a.x - px) / l * 1.9, pz + (a.z - pz) / l * 1.9, 1); }), at0 = good ? { x: good[0], z: good[1] } : roomy(...spots[0], 1.3, .5), w = { id: checkpoints.length + 1, kind: 'checkpoint', zone: q.id, name: a.name, x: at0.x, z: at0.z, yaw: Math.atan2(a.x - at0.x, a.z - at0.z), r: .7, height: 1.6 }; must(place(checkpoints, w, .9), 'checkpoint ' + w.id); }
  for (const [i, y] of castle.stages.entries()) { const p = castle.at(castle.gates[i] - 4.6, castle.half - 1.35); checkpoints.push({ id: checkpoints.length + 1, kind: 'checkpoint', zone: 'dark', castle: i + 1, name: y.name, ...p, yaw: castle.yaw, r: .7, height: 1.6 }); }
  const inTown = (px, pz, grow = 0) => Math.max(Math.abs(px), Math.abs(pz)) < H + 1.4 + grow;
  const buildingAt = (px, pz, grow = 0) => buildings.find(b => b.inside(px, pz, grow)) || null;
  const insideRing = (px, pz) => Number.isFinite(px) && Number.isFinite(pz) &&
    (px - ring.x) ** 2 + (pz - ring.z) ** 2 <= ring.radius ** 2;
  const spells = {};
  function spell(id, name, color, icon, cost, cooldown, build) {
    spells[id] = { id, name, color, icon, group: 'Arcane',
      levels: [1, 2, 3].map(rank => ({ rank, cost, cooldown: cooldown - (rank - 1), ...build(rank) })) };
  }
  spell('earthwall', 'Earthwake Wall', 0xd9ad73, 'shield', 24, 14, r => ({
    width: 4 + r * 1.3, duration: 3.8 + r * 1.1, height: 1.7 + r * .45, damage: 0,
    text: `Raise a ${4 + r * 1.3} m stone wall for ${(3.8 + r * 1.1).toFixed(1)} s. Blocks players and ordinary shots in the ring; decorative outside.`
  }));
  spell('embertrail', 'Ember Fault', 0xff874b, 'flame', 24, 11, r => ({
    damage: 9 + r * 5, radius: 1.1 + r * .18, duration: 1.5, delay: .45,
    text: `A telegraphed line of ${3 + r} fire eruptions deals ${9 + r * 5} damage once per rival. Longer at each rank.`
  }));
  spell('frostbloom', 'Frost Bloom', 0x91e8ff, 'ice', 22, 13, r => ({
    damage: 7 + r * 4, radius: 2.8 + r * .65, slow: .20 + r * .08, duration: 1.8, delay: .6,
    text: `Ice blossoms in a ${(2.8 + r * .65).toFixed(1)} m radius: ${7 + r * 4} damage and ${20 + r * 8}% slow for 2 s.`
  }));
  spell('stormcoil', 'Storm Coil', 0xe0c6ff, 'bolt', 28, 13, r => ({
    damage: 9 + r * 4, radius: 5 + r, targets: 1 + r, duration: .8, delay: .18,
    text: `Lightning links up to ${1 + r} rivals within ${5 + r} m for ${9 + r * 4} damage each.`
  }));
  spell('vortex', 'Gale Vortex', 0x9df9df, 'ghost', 30, 17, r => ({
    damage: 2 + r, radius: 2.5 + r * .55, duration: 2.6 + r * .3, delay: .3,
    text: `A ${(2.5 + r * .55).toFixed(1)} m wind spiral draws in rivals and deals ${2 + r} damage every 0.4 s. Ring only.`
  }));
  spell('stoneburst', 'Pebble Barrage', 0xf4ce8b, 'crown', 20, 10, r => ({
    damage: 8 + r * 4, shots: 3 + r * 2, radius: 1, duration: .9, delay: 0,
    text: `Fan out ${3 + r * 2} glowing stones. One hit per rival per cast, for ${8 + r * 4} damage.`
  }));
  spell('mending', 'Mending Spring', 0x8ff1b1, 'cross', 30, 19, r => ({
    heal: 10 + r * 8, damage: 0, radius: 1.8, duration: 1.2, delay: .25,
    text: `Restore ${10 + r * 8} HP in the ring, with ascending green runes. Decorative outside; cannot revive a knockout.`
  }));
  spell('starfall', 'Starfall', 0xffc191, 'sun', 35, 18, r => ({
    damage: 14 + r * 6, radius: 1.9 + r * .5, duration: 1.7, delay: .95,
    text: `Mark the ground, then drop a meteor after 0.95 s: ${14 + r * 6} damage in a ${(1.9 + r * .5).toFixed(1)} m radius.`
  }));
  const passives = {"colossus":{"name":"Colossus Goo","group":"Body","color":16759147,"icon":"crown","levels":[{"hp":18,"size":0.1,"text":"+18 max HP and 10% larger."},{"hp":36,"size":0.19,"text":"+36 max HP and 19% larger."},{"hp":54,"size":0.29,"text":"+54 max HP and 29% larger."}],"animations":["One big jelly swell.","A double swell with a gold belt flash.","A stomp, a crown burst, and a full-body wobble."]},"armor":{"name":"Marble Shell","group":"Body","color":16769210,"icon":"shield","levels":[{"cut":0.09,"text":"Take 9% less direct damage."},{"cut":0.15,"text":"Take 15% less direct damage."},{"cut":0.22,"text":"Take 22% less direct damage."}],"animations":["A marble plate flashes on impact.","Two plates lock together.","A marble dome cracks into gold shards."]},"second":{"name":"Second Splat","group":"Body","color":9172158,"icon":"cross","levels":[{"heal":8,"text":"Heal 8 HP the first time you survive a hit below 34% HP."},{"heal":14,"text":"Heal 14 HP the first time you survive a hit below 34% HP."},{"heal":20,"text":"Heal 20 HP the first time you survive a hit below 34% HP."}],"animations":["A green pulse lifts off the ground.","Two green pulses spiral upward.","A green fountain scatters healing crosses."]},"anchor":{"name":"Anchor Goo","group":"Body","color":15181699,"icon":"anchor","levels":[{"cut":0.18,"text":"Reduce horizontal knockback by 18%."},{"cut":0.32,"text":"Reduce horizontal knockback by 32%."},{"cut":0.48,"text":"Reduce horizontal knockback by 48%."}],"animations":["An anchor slams down.","Two anchors pull against each other.","An anchor stomp sends cracks outward."]},"leech":{"name":"Snack Slap","group":"Body","color":16436097,"icon":"snack","levels":[{"heal":2,"text":"Heal 2 HP per landed slap."},{"heal":4,"text":"Heal 4 HP per landed slap."},{"heal":6,"text":"Heal 6 HP per landed slap."}],"animations":["A snack hops into your mouth.","Two snacks orbit before the bite.","A trail of crumbs follows a giant snack."]},"guard":{"name":"Bubble Wrap","group":"Body","color":11067135,"icon":"bubble","levels":[{"cut":0.22,"text":"Block 22% of the first direct hit each bout."},{"cut":0.36,"text":"Block 36% of the first direct hit each bout."},{"cut":0.5,"text":"Block 50% of the first direct hit each bout."}],"animations":["A bubble pops.","Twin bubbles pop in succession.","A bubble shell bursts outward."]},"power":{"name":"Heavy Hands","group":"Slap","color":16755054,"icon":"hand","levels":[{"damage":2,"text":"+2 damage per slap."},{"damage":4,"text":"+4 damage per slap."},{"damage":6,"text":"+6 damage per slap."}],"animations":["The mitt bulges on contact.","An oversize mitt leaves a second crescent.","A giant mitt sweeps through a gold impact crown."]},"reach":{"name":"Stretch Slap","group":"Slap","color":16041361,"icon":"stretch","levels":[{"reach":0.35,"text":"+0.35 m slap reach."},{"reach":0.65,"text":"+0.65 m slap reach."},{"reach":0.95,"text":"+0.95 m slap reach."}],"animations":["The palm stretches out.","The long palm snaps back through a ribbon.","An elastic whip sweeps through three arcs."]},"tempo":{"name":"Rapid Rhythm","group":"Slap","color":16100811,"icon":"beat","levels":[{"time":0.93,"text":"Slap windup and recovery are 7% shorter."},{"time":0.88,"text":"Slap windup and recovery are 12% shorter."},{"time":0.83,"text":"Slap windup and recovery are 17% shorter."}],"animations":["A single snap follows the swing.","A two-beat wrist flick.","Three staccato pulses trace the swing."]},"finisher":{"name":"Encore","group":"Slap","color":16763495,"icon":"star","levels":[{"damage":3,"lift":0.55,"text":"Third slap adds 3 damage and 0.55 launch speed."},{"damage":6,"lift":1.1,"text":"Third slap adds 6 damage and 1.10 launch speed."},{"damage":9,"lift":1.65,"text":"Third slap adds 9 damage and 1.65 launch speed."}],"animations":["A star rises from the uppercut.","Twin stars corkscrew upward.","A gold starburst follows the launch."]},"echo":{"name":"Slap Echo","group":"Slap","color":14658815,"icon":"echo","levels":[{"damage":3,"radius":2.2,"text":"Third slap leaves a 3-damage echo in a 2.2 m radius."},{"damage":5,"radius":2.7,"text":"Third slap leaves a 5-damage echo in a 2.7 m radius."},{"damage":7,"radius":3.2,"text":"Third slap leaves a 7-damage echo in a 3.2 m radius."}],"animations":["A delayed ripple replays the slap.","Two opposing ripples meet.","A three-lobed wave breaks out of the sand."]},"return":{"name":"Return to Sender","group":"Slap","color":14859263,"icon":"mirror","levels":[{"window":0.028,"damage":2,"text":"+28 ms reflection window on either side and +2 return damage."},{"window":0.052,"damage":4,"text":"+52 ms reflection window on either side and +4 return damage."},{"window":0.08,"damage":6,"text":"+80 ms reflection window on either side and +6 return damage."}],"animations":["One mirrored crescent turns the spit around.","Twin violet mirrors flip in opposite directions.","A violet portal opens and snaps shut."]},"fire":{"name":"Fire Spit","group":"Spit","color":16746834,"icon":"flame","levels":[{"burn":4,"text":"Spit burns for 4 damage over 2.4 s."},{"burn":7,"text":"Spit burns for 7 damage over 2.4 s."},{"burn":10,"text":"Spit burns for 10 damage over 2.4 s."}],"animations":["An ember tail follows the glob.","Two flames twist around the glob.","A bright flame core punches through a ring of sparks."]},"frost":{"name":"Frost Spit","group":"Spit","color":8907519,"icon":"ice","levels":[{"slow":0.12,"text":"Spit slows movement by 12% for 1.45 s."},{"slow":0.2,"text":"Spit slows movement by 20% for 1.45 s."},{"slow":0.28,"text":"Spit slows movement by 28% for 1.45 s."}],"animations":["One ice crystal forms on the hit.","Twin crystals spiral around the target.","An ice rosette shatters outward."]},"fork":{"name":"Split Spit","group":"Spit","color":9828293,"icon":"fork","levels":[{"count":1,"sideDamage":7,"spread":0.227,"text":"Add one side glob for 7 damage. One hit per volley."},{"count":2,"sideDamage":8,"spread":0.279,"text":"Add two wide side globs for 8 each. One hit per volley."},{"count":2,"sideDamage":9,"spread":0.175,"text":"Add two tighter side globs for 9 each. One hit per volley."}],"animations":["One trail forks from the shot.","Two wing trails open into a fan.","A tight three-pronged volley flickers in formation."]},"seeker":{"name":"Homing Spit","group":"Spit","color":16361961,"icon":"target","levels":[{"turn":14,"text":"Globs steer up to 14\u00b0 per second."},{"turn":25,"text":"Globs steer up to 25\u00b0 per second."},{"turn":38,"text":"Globs steer up to 38\u00b0 per second."}],"animations":["One pink ring tracks the glob.","Two tracking rings counter-rotate.","A spinning reticle follows the curved trail."]},"speed":{"name":"Cannon Spit","group":"Spit","color":16766615,"icon":"bolt","levels":[{"speed":4,"damage":2,"text":"+4 m/s projectile speed and +2 direct damage."},{"speed":7,"damage":3,"text":"+7 m/s projectile speed and +3 direct damage."},{"speed":10,"damage":4,"text":"+10 m/s projectile speed and +4 direct damage."}],"animations":["A bright straight streak.","A second streak twists around the shot.","A sharp shock cone follows the shot."]},"boomer":{"name":"Pillar Pinball","group":"Spit","color":15053055,"icon":"ricochet","levels":[{"banks":1,"text":"Globs can bounce off a pillar once."},{"banks":2,"text":"Globs can bounce off pillars twice."},{"banks":3,"text":"Globs can bounce off pillars three times."}],"animations":["A single pinball spark at the wall.","Two rebound rings spin off the pillar.","A violet pinball burst sprays in both directions."]},"swift":{"name":"Slipstream","group":"Dodge & Nova","color":9565919,"icon":"dash","levels":[{"cooldown":0.78,"text":"Dodge cooldown drops to 0.78 s."},{"cooldown":0.62,"text":"Dodge cooldown drops to 0.62 s."},{"cooldown":0.46,"text":"Dodge cooldown drops to 0.46 s."}],"animations":["A short teal trail.","Two offset speed ribbons.","A triple wave peels off behind the dash."]},"phase":{"name":"Ghost Dodge","group":"Dodge & Nova","color":13223679,"icon":"ghost","levels":[{"inv":0.06,"perfect":0.02,"text":"+60 ms dodge invulnerability and +20 ms perfect-dodge window."},{"inv":0.12,"perfect":0.04,"text":"+120 ms dodge invulnerability and +40 ms perfect-dodge window."},{"inv":0.18,"perfect":0.06,"text":"+180 ms dodge invulnerability and +60 ms perfect-dodge window."}],"animations":["A pale afterimage fades out.","Twin afterimages split sideways.","A ghost shell expands through three silhouettes."]},"counter":{"name":"Revenge Recipe","group":"Dodge & Nova","color":16751804,"icon":"counter","levels":[{"damage":5,"time":2.4,"text":"+5 counter damage and 2.40 s to use it after a perfect dodge."},{"damage":9,"time":2.8,"text":"+9 counter damage and 2.80 s to use it after a perfect dodge."},{"damage":14,"time":3.2,"text":"+14 counter damage and 3.20 s to use it after a perfect dodge."}],"animations":["A pink mark flashes on the dodge.","Two pink marks trade places.","A pink crown snaps shut on the counter."]},"battery":{"name":"Crowd Favorite","group":"Dodge & Nova","color":16765827,"icon":"spark","levels":[{"energy":1.13,"text":"Gain 13% more Nova energy from combat."},{"energy":1.25,"text":"Gain 25% more Nova energy from combat."},{"energy":1.4,"text":"Gain 40% more Nova energy from combat."}],"animations":["A gold spark marks full charge.","Two sparks spiral into the crown.","A crown of sparks salutes the full meter."]},"wide":{"name":"Big Bang","group":"Dodge & Nova","color":16756352,"icon":"sun","levels":[{"radius":0.6,"text":"Nova reaches 0.60 m farther."},{"radius":1.1,"text":"Nova reaches 1.10 m farther."},{"radius":1.65,"text":"Nova reaches 1.65 m farther."}],"animations":["A wide sun ring opens.","A second ring rises through the first.","A rising gold corona sweeps the full blast radius."]},"after":{"name":"Afterparty","group":"Dodge & Nova","color":16758513,"icon":"burst","levels":[{"damage":4,"radius":3.1,"text":"Nova leaves a delayed 4-damage wave in a 3.1 m radius."},{"damage":7,"radius":3.7,"text":"Nova leaves a delayed 7-damage wave in a 3.7 m radius."},{"damage":10,"radius":4.3,"text":"Nova leaves a delayed 10-damage wave in a 4.3 m radius."}],"animations":["A late pink ripple.","Two pink waves cross with confetti.","A firework detonates into a pink corona."]}};
  const stat = (p,key,field,fallback=0) => passives[key]?.levels[(p.ranks?.[key]||0)-1]?.[field] ?? fallback;
  const baseSkills = ['colossus','armor','second','anchor','leech','guard','power','reach','tempo','finisher','echo','return',
    'fire','frost','fork','seeker','speed','boomer','swift','phase','counter','battery','wide','after'];
  const buildKeys = [...baseSkills, ...Object.keys(spells)];
  function cleanBuild(raw, limit = 18) {
    const result = {}; let left = limit;
    for (const key of buildKeys) {
      const value = Number.isInteger(raw?.[key]) ? Math.max(0, Math.min(3, raw[key], left)) : 0;
      if (value) { result[key] = value; left -= value; }
    }
    return result;
  }
  function wallSegments(wall) {
    const level = spells.earthwall.levels[wall.rank - 1], count = 4 + wall.rank;
    return Array.from({length: count}, (_, i) => {
      const offset = (i / (count - 1) - .5) * level.width;
      return { x: wall.x + Math.cos(wall.aim) * offset, z: wall.z - Math.sin(wall.aim) * offset, r: .65, height: level.height };
    });
  }
  // Props placed later may stand on a monster's home; move the home to free ground.
  for (const n of nodes) if (!isPositionWalkable(n.x, n.z, 1.45)) Object.assign(n, nearestWalkable(n.x, n.z, 1.5));
  for (const q of isles) if (Array.isArray(q.areas[0])) q.areas = q.areas.map(([look, name, ax, az, r]) => ({ look, name, x: ax, z: az, r, zone: q.id }));
  // What stands on the coast: granite on the capes, palms and bushes behind the sand, huts of straw. slimo-beach.js draws it.
  function coastline(add, seeded) {
    for (let c = 0; c < grid.length; c++) { const px = c % GW + .5 - GW / 2, pz = (c / GW | 0) + .5 - GH / 2; if (Math.abs(px) > OLDX || Math.abs(pz) > OLDZ) grid[c] = sea.coast(px, pz) > 1 ? FREE : SOLID; else if (grid[c] === FREE && sea.coast(px, pz) < 1) grid[c] = SOLID; } opened = true;
    const r = seeded(8821), old = (px, pz) => Math.hypot(px / x, pz / z), spots = [], P = sea.peak, landOf = (px, pz) => landAt(px, pz)?.id, wet = [...stream, ...lava], calm = (px, pz, d) => !wet.some(w => Math.hypot(w.x - px, w.z - pz) < d + 4) && !(boathouse && Math.hypot(boathouse.x - px, boathouse.z - pz) < d + 15) && roadDistance(px, pz) > d + 3 && !nodes.some(n => Math.hypot(n.x - px, n.z - pz) < d + 2.5), put = (kind, px, pz, rad, more = {}) => { const o = { kind, x: px, z: pz, r: rad, land: landOf(px, pz), yaw: r() * 6.283, n: shore.length, ...more }; shore.push(o); return o; }, block = (o, h, rad = o.r) => { add({ kind: 'shore', x: o.x, z: o.z, r: rad, height: h }); stamp(o.x, o.z, rad, SOLID); };
    add({ kind: 'shore', x: P.x, z: P.z, r: P.foot, height: 99 }); stamp(P.x, P.z, P.foot, SOLID);
    // Any place on the coast with so many metres to the water.
    const any = (lo, hi, ok) => { for (let i = 0; i < 60; i++) { const a = r() * 6.283, e = .9 + r() * .45, px = Math.sin(a) * x * e, pz = Math.cos(a) * z * e, s = sea.coast(px, pz); if (s > lo && s < hi && ok(px, pz, s)) return [px, pz, s]; } return null; }, apart = (px, pz, d, of) => !shore.some(o => (!of || of.includes(o.kind)) && Math.hypot(o.x - px, o.z - pz) < d + (of ? 0 : o.r)), fromPeak = (px, pz) => Math.hypot(px - P.x, pz - P.z);
    // Boulders: heaps of them on every cape, great ones first, small ones leaning on them.
    for (let i = 0; i < 70; i++) { const at = any(-6, 24, (px, pz) => sea.rocky(px, pz) > .62 && fromPeak(px, pz) > P.foot + 7 && calm(px, pz, 6) && apart(px, pz, 11, ['granite'])); if (!at) continue; const R0 = 3.6 + r() ** 1.5 * 6.4, o = put('granite', at[0], at[1], R0, { tall: R0 * (.95 + r() * .75), big: true }); block(o, 99, R0 * .86);
      for (let j = 0, n = 2 + r() * 3 | 0; j < n; j++) { const a = r() * 6.283, q = R0 * (.24 + r() * .32), d = R0 * .86 + q * .7, px = o.x + Math.sin(a) * d, pz = o.z + Math.cos(a) * d; if (!calm(px, pz, q)) continue; block(put('granite', px, pz, q, { tall: q * (.8 + r() * .7) }), q * 1.3, q * .86); } }
    // Stones at the ends of the beaches, green where the tide reaches.
    for (let i = 0; i < 54; i++) { const at = any(-7, 6, (px, pz) => sea.rocky(px, pz) > .12 && fromPeak(px, pz) > P.foot + 4 && calm(px, pz, 2) && apart(px, pz, 2)); if (at) { const q = .8 + r() * 1.5, o = put('granite', at[0], at[1], q, { tall: q * (.7 + r() * .5), moss: true }); block(o, q * 1.2, q * .8); } }
    // Palms in small groups that lean to the water. Snow and swamp have trees of their own, so there are fewer.
    const lean = (px, pz) => Math.atan2(sea.coast(px - 2, pz) - sea.coast(px + 2, pz), sea.coast(px, pz - 2) - sea.coast(px, pz + 2)), sandy = (px, pz) => sea.rocky(px, pz) < .45;
    for (let i = 0; i < 92; i++) { const at = any(15, 56, (px, pz) => sandy(px, pz) && landOf(px, pz) !== 'lake' && calm(px, pz, 4) && old(px, pz) > .95 && apart(px, pz, 11, ['palm'])); if (!at) continue; for (let j = 0, n = 1 + r() * 3.4 | 0; j < n; j++) { const px = at[0] + (j ? (r() - .5) * 8 : 0), pz = at[1] + (j ? (r() - .5) * 8 : 0); if (!isPositionWalkable(px, pz, 1) || !calm(px, pz, 1.5) || !apart(px, pz, 2.2, ['palm'])) continue; const o = put('palm', px, pz, .42, { lean: lean(px, pz) + (r() - .5) * .9, bend: .15 + r() * .85, size: .85 + r() * .5 }); block(o, 6); } }
    for (let i = 0; i < 22; i++) { const at = any(9, 26, (px, pz) => sandy(px, pz) && landOf(px, pz) === 'lake' && calm(px, pz, 3) && apart(px, pz, 8)); if (at) { const q = .9 + r() * 1.4, o = put('granite', at[0], at[1], q, { tall: q, snow: true }); block(o, q * 1.2, q * .8); } }
    // Bushes with thick green leaves behind the sand. You walk through them.
    for (let i = 0; i < 330; i++) { const at = any(28, 62, (px, pz) => landOf(px, pz) !== 'lake' && calm(px, pz, 2) && old(px, pz) > .93 && isPositionWalkable(px, pz, .6) && fromPeak(px, pz) > P.foot + 3); if (at) for (let j = 0, n = 1 + r() * 3 | 0; j < n; j++) { const px = at[0] + (j ? (r() - .5) * 4 : 0), pz = at[1] + (j ? (r() - .5) * 4 : 0); if (sea.coast(px, pz) > 24) put('bush', px, pz, .7 + r() * .7); } }
    // One beach where people lie in the sun, in the bay east of the meadow road, and small things in the sand everywhere.
    for (const [a0, a1, n] of [[1.62, 1.80, 9], [-.13, -.24, 6], [.45, .60, 7]]) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); let e = 1; while (e < 1.4 && sea.coast(Math.sin(a) * x * e, Math.cos(a) * z * e) > 13 + (i % 2) * 3) e += .004; const px = Math.sin(a) * x * e, pz = Math.cos(a) * z * e; if (sea.coast(px, pz) < 8 || !isPositionWalkable(px, pz, 2) || !calm(px, pz, 2)) continue; const o = put('hut', px, pz, .3, { yaw: lean(px, pz) }); block(o, 3); }
    for (let i = 0; i < 120; i++) { const at = any(3, 20, (px, pz) => sandy(px, pz) && isPositionWalkable(px, pz, .8)); if (at) put(['shell', 'star', 'shell', 'coconut', 'driftwood'][i % 5], at[0], at[1], .3); }
  }
  // The six big roads are safe: whoever walks there in peace is left alone. Monsters live further away from them. Lanterns stand at
  // the side, and half way there is a place to rest where travellers meet. slimo-roadlife.js says who walks here.
  const WAY = 5.4, wayCells = new Set(), ways = [], stops = [], posts = [];
  for (const r of roads) { let long = 0; const pts = r.points.map((p, i, l) => { if (i) long += Math.hypot(p.x - l[i - 1].x, p.z - l[i - 1].z); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a * 2, b * 2) < WAY + 1) wayCells.add((Math.round(p.x / 2) + a) * 1000 + Math.round(p.z / 2) + b); return { x: p.x, z: p.z, s: long }; }); ways.push({ to: r.to, points: pts, long }); }
  const onWay = (px, pz) => wayCells.has(Math.round(px / 2) * 1000 + Math.round(pz / 2)), wayAt = (w, s) => { const p = w.points; s = Math.max(0, Math.min(w.long, s)); let i = Math.min(p.length - 2, Math.max(0, Math.floor(s / w.long * (p.length - 1)))); while (i > 0 && p[i].s > s) i--; while (i < p.length - 2 && p[i + 1].s < s) i++; const a = p[i], b = p[i + 1], f = (s - a.s) / Math.max(.01, b.s - a.s), c = p[Math.max(0, i - 2)], d = p[Math.min(p.length - 1, i + 3)]; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: Math.atan2(d.x - c.x, d.z - c.z) }; };
  function wayside(add) {
    for (const n of nodes) { if (n.rank === 'boss' || !zones.some(q => q.id === n.zone)) continue; for (let i = 0; i < 14; i++) { let best = null, least = 17; for (const w of ways) for (const p of w.points) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < least) { least = d; best = p; } } if (!best) break; const l = least || 1, to = nearestWalkable(n.x + (n.x - best.x) / l * 2.5, n.z + (n.z - best.z) / l * 2.5, 1.6); if (Math.hypot(to.x - n.x, to.z - n.z) < .3) { const a = i * 2.4; Object.assign(n, nearestWalkable(n.x + Math.sin(a) * 6, n.z + Math.cos(a) * 6, 1.6)); } else { n.x = to.x; n.z = to.z; } } }
    for (const w of ways) {
      let best = null; for (let s = H + 34; s < w.long - 34 && !best; s += 2) for (const e of [1, -1]) { const p = wayAt(w, s), x0 = p.x + Math.cos(p.yaw) * e * 7.4, z0 = p.z - Math.sin(p.yaw) * e * 7.4; if (isPositionWalkable(x0, z0, 4.4) && roadDistance(x0, z0) > 5.6 && !nodes.some(n => Math.hypot(n.x - x0, n.z - z0) < 15) && !shrines.some(q => Math.hypot(q.x - x0, q.z - z0) < 9) && !totems.some(q => Math.hypot(q.x - x0, q.z - z0) < 12)) { best = { way: w.to, s, x: x0, z: z0, yaw: p.yaw - e * Math.PI / 2 }; break; } }
      if (best) { best.world = (a, b) => ({ x: best.x + a * Math.cos(best.yaw) + b * Math.sin(best.yaw), z: best.z + b * Math.cos(best.yaw) - a * Math.sin(best.yaw) }); stops.push(best); for (const [a, b, r, h] of [[-2.3, -2.2, .3, 3], [2.3, -2.2, .3, 3], [0, -2.5, .9, 1.4], [-1.6, -2.5, .8, 1.4], [1.6, -2.5, .8, 1.4], [3.7, .4, .75, 1]]) add({ kind: 'wayside', ...best.world(a, b), r, height: h }); }
      for (let s = H + 9, e = 1; s < w.long - 12; s += 23, e = -e) { const p = wayAt(w, s); for (const d of [3.5, 4.2, 4.9]) { const x0 = p.x + Math.cos(p.yaw) * e * d, z0 = p.z - Math.sin(p.yaw) * e * d; if (isPositionWalkable(x0, z0, .55) && !(best && Math.hypot(best.x - x0, best.z - z0) < 6) && roadDistance(x0, z0) > 2.6) { posts.push({ x: x0, z: z0, yaw: p.yaw + (e > 0 ? -1 : 1) * Math.PI / 2, land: landAt(x0, z0)?.id }); add({ kind: 'wayside', x: x0, z: z0, r: .28, height: 3 }); break; } } }
    }
  }
  // ------------------------------------------------------------ the sea: rocks in the water round the old land, and everything on the new islands
  let boathouse = null; const stacks = [], shore = []; sea ||= ISLES.join({ x, z, castle }); {
    const add = o => { cover.push(o); for (let a = Math.floor((o.x - o.r) / 8); a <= Math.floor((o.x + o.r) / 8); a++) for (let b = Math.floor((o.z - o.r) / 8); b <= Math.floor((o.z + o.r) / 8); b++) { const k = key(a, b); if (!coverCells.has(k)) coverCells.set(k, []); coverCells.get(k).push(o); } };
    { // The hill of the Old Mine, drawn in slimo-mine.js. Set down last, so nothing else in the old lands moves for it: two arms of rock round a way in, open to the south.
      const m = structures.find(o => o.kind === 'mine'), drop = o => { for (const l of [cover, structures, ...coverCells.values()]) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } }; for (const c of [...cover]) if (c.kind === 'mine' || ['mesa', 'basalt'].includes(c.kind) && Math.hypot(c.x - m.x, (c.z - m.z + 9)) < 8.6) drop(c); eachCell(m.x, m.z, 3.6, c => { if (c >= 0) grid[c] = FREE; });
      for (const [dx, dz, r, h] of [[-5.5, -3, 3, 8], [-5.7, -6.5, 3.4, 8], [-8.6, -7.8, 4, 6], [-3.8, -11.8, 4.5, 11], [5.5, -3, 3, 7], [5.7, -6.5, 3.4, 7], [7.9, -7, 2.9, 5], [3.8, -11.8, 4.5, 13], [0, -12, 4.7, 10], [13, -.8, 2, 10], [14.6, -4.7, 1.8, 3], [-11.4, 2.6, 2.4, 4]]) { const o = { kind: 'minehill', zone: 'obsidian', x: m.x + dx, z: m.z + dz, r, height: h }; add(o); stamp(o.x, o.z, r, SOLID); }
      const c = chests.find(c => Math.hypot(c.x - m.x, c.z - m.z) < 6); Object.assign(c, { x: m.x, z: m.z - 5.2, yaw: 0 }); for (const n of nodes) if (!isPositionWalkable(n.x, n.z, 1.4)) Object.assign(n, nearestWalkable(n.x + 12, n.z + 6, 1.5)); }
    { // Nothing grows out of a mountain, a house or another tree, and nobody lives inside a rock.
      const hills = structures.filter(o => o.kind === 'mountain'), inHouse = (o, d) => houses.some(h => { const c = Math.cos(h.yaw || 0), n = Math.sin(h.yaw || 0), dx = o.x - h.x, dz = o.z - h.z; return Math.abs(dx * c - dz * n) < h.w / 2 + d && Math.abs(dx * n + dz * c) < h.d / 2 + d; }), wide = o => 1.7 * (o.s || 1), kept = [];
      const drop = o => { for (const l of [cover, structures, trees, ...coverCells.values()]) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } eachCell(o.x, o.z, o.r, c => { if (c >= 0 && grid[c] === SOLID) grid[c] = FREE; }); };
      for (const o of [...trees]) if (hills.some(m => Math.hypot(m.x - o.x, m.z - o.z) < m.r * 1.5 + wide(o) * .6) || o.city && inHouse(o, wide(o) * .7) || kept.some(q => Math.abs(q.x - o.x) < 3 && Math.hypot(q.x - o.x, q.z - o.z) < (wide(q) + wide(o)) * .72)) drop(o); else kept.push(o);
      const m = structures.find(o => o.kind === 'mine'); for (const o of structures.filter(o => o.kind === 'firevent' && Math.hypot(o.x - m.x, o.z - m.z) < 18.5)) drop(o); for (const n of nodes) for (const q of hills) { const d = Math.hypot(n.x - q.x, n.z - q.z), l = q.r * 1.45 + 1.2; if (d < l) Object.assign(n, nearestWalkable(q.x + (n.x - q.x) / d * l, q.z + (n.z - q.z) / d * l, 1.5)); } }
    const seeded = n => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }, rnd = seeded(5150);
    for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2 + rnd() * .08, d = 1.075 + rnd() * .12, o = { kind: 'seastack', x: Math.sin(a) * x * d, z: Math.cos(a) * z * d, r: 1.6 + rnd() ** 2 * 5, yaw: rnd() * 6.28, height: 99, land: landAt(Math.sin(a) * x * .9, Math.cos(a) * z * .9).id }; o.tall = o.r * (1.2 + rnd() * 1.3); if (rnd() < .3 || castle.along(o.x, o.z).s > 240 && Math.abs(castle.along(o.x, o.z).t) < 60 || Math.abs(a - 4.6) < .22) continue; { const ux = Math.sin(a) * x, uz = Math.cos(a) * z, far = (d - 1) * 294; let e = .97; while (e < 1.6 && sea.coast(ux * e, uz * e) > -far) e += .01; o.x = ux * e; o.z = uz * e; if (ISLES.isleAt(o.x, o.z, 12)) continue; } stacks.push(o); add(o); }
    let best = null; for (let i = 0; i < 90; i++) { const a = 4.6 + (i % 2 ? 1 : -1) * i * .009, hx = Math.sin(a) * x * .962, hz = Math.cos(a) * z * .962; if (isPositionWalkable(hx, hz, 6.5) && roadDistance(hx, hz) > 7 && !nodes.some(n => Math.hypot(n.x - hx, n.z - hz) < 9)) { best = { x: hx, z: hz, yaw: Math.atan2(-hx, -hz) }; break; } } must(best, 'boat house'); best.r = 3.6; best.door = { x: best.x + Math.sin(best.yaw) * 5.6, z: best.z + Math.cos(best.yaw) * 5.6 }; boathouse = best; for (const [lx, lz, r] of [[0, 0, 3], [-2, -2, 1.6], [2, -2, 1.6], [-2, 2.2, 1.3], [2, 2.2, 1.3]]) add({ kind: 'boathouse', x: best.x + lx * Math.cos(best.yaw) + lz * Math.sin(best.yaw), z: best.z + lz * Math.cos(best.yaw) - lx * Math.sin(best.yaw), r, height: 6 });
    coastline(add, seeded);
    wayside(add);
    for (const q of isles) { const own = [], got = ISLES.furnish(q, { cover: { push: o => { add(o); own.push(o); }, some: run => own.some(run) }, /* only its own things: the others are far away, and there are thousands */ seeded, walk: nearestWalkable, world: { castle } }); q.things = got.things; for (const n of got.nodes) nodes.push({ id: nodes.length + 1, zone: q.id, tier: q.tier, ...n }); for (const c of got.chests) chests.push({ id: chests.length + 1, zone: q.id, tier: q.tier, ...c }); if (got.check) checkpoints.push({ id: checkpoints.length + 1, kind: 'checkpoint', name: q.arena.name, r: .9, height: 2.4, isle: true, ...got.check }); }
  }
  return Object.freeze({ x, z, wide: 2 * x + 342, deep: 2 * z + 342, isles, stacks, shore, ways, wayAt, onWay, stops, posts, boathouse, land: id => zones.find(q => q.id === id) || isles.find(q => q.id === id), sea: (sea ||= ISLES.join({ x, z, castle })), castle, ring, rocks, trees, cover, structures, landmarks, town, zones, zoneAt, landAt, roads, spurs, roadDistance, buildings, buildingAt, stands, houses, towers, gates, blocks, bridges, stream, lava, boards, fissures, ice, banks, npcs, props, lamps, ponds, walls, nodes, chests, totems, shrines, secrets, dens, checkpoints, plaza, inTown, coverNear, isPositionWalkable, nearestWalkable, grid: { width: GW, height: GH, at, kinds: { FREE, SOLID, WATER, ROAD, PLAZA, KEEP } }, spells, passives, stat, buildKeys, cleanBuild, insideRing, wallSegments,
    starterBuild: Object.freeze({power:2,swift:2,colossus:1,guard:1,fire:1,frost:1}),
    spawn: Object.freeze({x: 0, z: 18.5}), protocol: 15, duelProtocol: 8, playerBytes: 40, buildPoints: 18 });
})();
