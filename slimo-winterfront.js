'use strict';
// The winter front: eight camps of the Snow Elf army in the far Farlands, for levels 185 to 250. Two on the Boreas tundra, three on the ridge, three at the abyss.
// No two are built the same way, and each has its own commander (slimo-warlords.js). Who has the level can teleport to one and walk through its gate. The garrison
// fights; when few are left a horn calls the commander. Beaten, a camp pays experience, gear and coins, the first time most, and after a while the army takes it back.
// Rules only (winterfront.test.mjs). slimo-farzone.js puts the camps into the land, slimo-winterfront-ui.js draws them. Loads after slimo-lake.js.
globalThis.SlimoWinter = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, AGAIN = 40;
  // id, name, level, where, which way its main gate looks. woods: the forest grows into it, only what stands there keeps it away. area: half as wide, half as long, how far its middle is out. away: where you arrive. ring: where the commander fights [right, out, how far]. boss: who.
  const POSTS = [
    ['W1', 'Fort Boreas South', 185, 5126, 5021, PI, { area: [47, 47, 0], away: 50, ring: [0, 0, 24], boss: 'barabash' }],
    ['W2', 'Fort Boreas North', 195, 5688, 4168, PI, { area: [33, 50, 0], away: 62, ring: [0, -22, 22], boss: 'vesna' }],
    ['W3', 'Wolf Ridge', 205, 2576, 2092, PI / 2, { area: [41, 41, 0], away: 49, ring: [0, 0, 26], boss: 'volchitsa' }],
    ['W4', 'Frost-Spire Pass', 214, 2258, 1429, 0, { area: [39, 41, 3], away: 53, ring: [0, 2, 23], boss: 'zvonar' }],
    ['W5', 'Snowblind Camp', 222, 3017, 1678, 0, { area: [38, 38, 0], away: 46, ring: [0, 0, 24], boss: 'okhotnik', woods: [] }],
    ['W6', 'Abyss Watch', 230, 4985, 1961, 0, { area: [43, 43, 0], away: 54, ring: [0, -1, 24], boss: 'istukan' }],
    ['W7', 'Blizzard Gate', 238, 5494, 1800, 0, { area: [46, 43, 0], away: 54, ring: [0, 3, 25], boss: 'molot' }],
    ['W8', 'The Last Wall', 245, 5852, 1586, 0, { area: [50, 56, 14], away: 82, ring: [0, -6, 27], boss: 'voevoda' }]
  ].map(([id, name, level, x, z, yaw, o], i) => ({ id, i, name, level, x, z, yaw, tier: 0, ...o, wake: o.away + 14, gate: { x: x + S(yaw) * o.away, z: z + C(yaw) * o.away } }));
  const tiers = POSTS.map((q, i) => ({ hp: Math.round(330000 * 1.09 ** i / 1000) * 1000, def: 610 + i * 38, atk: 4250 + i * 250, elite: 3.5, big: 3.7, cap: 228 + i * 7, xp: Math.round(6500 * 1.135 ** i / 50) * 50, coins: [570 + i * 45, 760 + i * 60] }));
  const SPAN = POSTS.map(q => q.level - 5);
  const kinds = M => ({ 'frost-wolf': M('Front Wolf', .80, .85, 1.1, 6.6, 'leap', 9, 2.4, 0xdfe8f2), 'frost-shield': M('Shield Bearer', .90, 1.6, 1.1, 3.5, 'slam', 2.7, 2.8, 0x8b2a36), 'frost-bear': M('War Bear', 1.45, 1.9, 1.25, 4.4, 'charge', 10, 3, 0xd0d8e2) });
  const at = (q, a, b) => [q.x + a * C(q.yaw) + b * S(q.yaw), q.z + b * C(q.yaw) - a * S(q.yaw)]; // a to the right, b out of the main gate
  const inside = (q, X, Z) => { const dx = X - q.x, dz = Z - q.z; return [dx * C(q.yaw) - dz * S(q.yaw), dx * S(q.yaw) + dz * C(q.yaw)]; };
  // How far the woods stay back. Minus: no tree here.
  const clear = (X, Z) => { let d = 1e9; for (const q of POSTS) { if (Math.abs(X - q.x) > 130 || Math.abs(Z - q.z) > 130) continue; const [a, b] = inside(q, X, Z), [w, l, m] = q.area, u = Math.abs(a) - w, v = Math.abs(b - m) - l, t = Math.max(0, Math.min(q.away + 6, b)); d = Math.min(d, hyp(a, b - t) - 7, q.woods ? Math.min(hyp(a - q.ring[0], b - q.ring[1]) - q.ring[2] - 1, ...q.woods.map(([x, z, r]) => hyp(X - x, Z - z) - r)) : (u > 0 && v > 0 ? hyp(u, v) : Math.max(u, v)) - 3); } return d; };
  const wild = (X, Z) => { const q = POSTS[4]; return hyp(X - q.x, Z - q.z) < 58; }; // Thick wood round Snowblind Camp, and in it.
  const ring = q => { const [x, z] = at(q, q.ring[0], q.ring[1]); return { x, z, r: q.ring[2] }; };
  const owns = h => h?.fl?.wf || 0, open = (h, i) => !!POSTS[i] && (h?.level || 1) >= POSTS[i].level, byId = id => POSTS.find(q => q.id === id);
  // What you should beat next: the first camp you may enter and never beat, else the hardest one you may enter.
  const next = h => { const l = POSTS.filter(q => open(h, q.i)); return l.find(q => !(owns(h) >> q.i & 1)) || ((h?.level || 1) < 250 ? l.at(-1) : null) || null; };

  // ------------------------------------------------------------ what stands there
  const rnd = (i, k) => { const v = S(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }, polar = (d, r) => [S(d * PI / 180) * r, C(d * PI / 180) * r];
  function build({ thing, box, post, pad }) {
    for (const q of POSTS) {
      const id = q.id.toLowerCase(), G = 3.6; let n = 0, seed = q.i * 50;
      const put = (kind, a, b, yaw, o = {}) => { const [x, z] = at(q, a, b); thing(id + '.' + kind.slice(3) + n++, kind, x, z, q.yaw + yaw, { n: q.i, ...o }); if (q.woods && kind !== 'warfloor') q.woods.push([x, z, kind === 'warwall' ? 4.6 : 3.8]); };
      const solid = (a, b, yaw, hw, hd, h) => { const [x, z] = at(q, a, b); box(id + '.b' + n++, x, z, q.yaw + yaw, hw, hd, h); }, pole = (a, b, r, h) => { const [x, z] = at(q, a, b); post(id + '.p' + n++, x, z, r, h); };
      // A wall along points, clockwise seen from above with the gate on top. st: 0 logs, 1 ice, 2 stone, 3 banked snow with sandbags. gates: { edge: [where on it, main?] }.
      const wall = (pts, st, gates = {}) => { const thick = st === 2 ? .9 : st === 3 ? .8 : .55, high = st === 3 ? 1.5 : 5; for (let i = 0; i + 1 < pts.length; i++) { const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], L = hyp(a1 - a0, b1 - b0), da = (a1 - a0) / L, db = (b1 - b0) / L, yaw = Math.atan2(-db, da), P = t => [a0 + da * t, b0 + db * t];
        const row = (t0, t1) => { const k = Math.max(1, Math.round((t1 - t0) / 9.2)), h = (t1 - t0) / k / 2; if (t1 - t0 < .3) return; for (let j = 0; j < k; j++) { const [a, b] = P(t0 + (j * 2 + 1) * h); put('warwall', a, b, yaw, { half: h + .06, seed: seed++, st }); solid(a, b, yaw, h + .06, thick, high); } };
        const g = gates[i]; if (!g) { row(0, L); continue; } const m = g[0] * L, w = st ? 2.2 : 1.4; row(0, m - G - w); row(m + G + w, L); { const [a, b] = P(m); put(st ? 'warport' : 'wargate', a, b, yaw, { gap: G, main: !!g[1], st }); for (const e of [-1, 1]) { const [x, y] = P(m + e * (G + w / 2)); solid(x, y, yaw, w / 2, st ? 1.5 : .6, 6); } } } };
      const tower = (a, b, yaw, h = 8.4) => { put('wartower', a, b, yaw, { h }); solid(a, b, yaw, 1.55, 1.55, h + 5); }, keep = (a, b, r, h, o = {}) => { put('warkeep', a, b, o.yaw || 0, { r, h, ...o }); pole(a, b, r + .15, h); };
      const tent = (a, b, yaw, w = 9, d = 11) => { put('wartent', a, b, yaw, { w, d }); solid(a, b, yaw, w / 2 + .2, d / 2 + .4, 5); }, hut = (a, b, yaw) => { put('warhut', a, b, yaw); pole(a, b, 2.3, 2.7); }, basket = (a, b) => { put('warbasket', a, b, 0); pole(a, b, .45, 3); }, fire = (a, b) => { put('warfire', a, b, rnd(n, 1) * 6); pole(a, b, 1.25, 2); };
      const gun = (a, b, yaw) => { put('wargun', a, b, yaw); solid(a, b, yaw, .9, 1.7, 2); }, crates = (a, b, yaw) => { put('warcrates', a, b, yaw); pole(a, b, 1.7, 2.4); }, flag = (a, b, h = 7.4) => { put('warflag', a, b, 0, { h }); pole(a, b, .3, h); }, rack = (a, b, yaw) => { put('warrack', a, b, yaw); solid(a, b, yaw, 1.5, .4, 2); };
      const spire = (a, b, h, r = h * .16) => { put('warspire', a, b, rnd(n, 3) * 6, { h, r }); pole(a, b, r, h); }, rock = (a, b, r) => { put('warrock', a, b, rnd(n, 4) * 6, { r }); pole(a, b, r * .95, r * 1.4); };
      const [w, l, m] = q.area; { const [x, z] = at(q, 0, m); pad(x, z, q.yaw, w + 1, l + 1, q.i === 7 ? 26 : 16, undefined, !!q.woods); } { const e = m + l + 6, [x, z] = at(q, 0, (e + q.away) / 2 + 2); pad(x, z, q.yaw, 6, Math.max(9, (q.away - e) / 2 + 9), 9, undefined, !!q.woods); }
      put('warfloor', q.ring[0], q.ring[1], 0, { r: q.ring[2] - 3 });
      [
        // Fort Boreas South. A star with five points: guns in the points, a parade ground with a compass in the middle, drums along it.
        () => { const V = [polar(13, 36)]; for (let k = 0; k < 5; k++) { V.push(polar(36 + k * 72, 47)); if (k < 4) V.push(polar(72 + k * 72, 34)); } V.push(polar(-13, 36), polar(13, 36)); wall(V, 0, { 10: [.5, 1], 4: [.62, 0], 5: [.38, 0] });
          for (let k = 0; k < 5; k++) { const d = 36 + k * 72, a = d * PI / 180; if (k !== 2) { const [x, y] = polar(d, 38.5); gun(x, y, a); } for (const e of [-1, 1]) basket(...polar(d + e * 15, 35.6)); } tower(...polar(25, 33), .44); tower(...polar(-25, 33), -.44); tower(...polar(108, 31.5), 1.9); tower(...polar(-108, 31.5), -1.9);
          tent(0, -36, 0, 11, 13); for (const e of [-1, 1]) { tent(e * 29, 3, -e * PI / 2, 8, 11); hut(e * 27, -14, -e * 1.2); hut(e * 24.5, -19.5, -e * .9); hut(e * 22, 20.5, -e * 2.2); crates(e * 9.5, -30.5, e * .4); rack(e * 25.4, 11.5, -e * 1.25); flag(e * 7.4, 39.5); for (let i = 0; i < 3; i++) { const [x, y] = polar(e * (118 + i * 17), 26); put('wardrum', x, y, e * (118 + i * 17) * PI / 180 + PI, { s: i === 1 ? 1.5 : 1 }); pole(x, y, i === 1 ? 1.5 : 1, 3); } } },
        // Fort Boreas North. A town of tents: one straight street, two rows on each side, and behind it a square where they fence.
        () => { wall([[-31, 48], [31, 48], [31, -48], [-31, -48], [-31, 48]], 0, { 0: [.5, 1], 1: [.72, 0], 2: [.5, 0], 3: [.28, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) tower(a * 28, b * 45, b > 0 ? 0 : PI, 9.6);
          for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) { const b = 41 - i * 9.3; tent(e * 11.5, b, -e * PI / 2, 6.4, 8); if (i % 2) hut(e * 23.5, b, -e * PI / 2); else tent(e * 23.5, b, -e * PI / 2, 6.6, 9); } for (const b of [36.4, 17.8]) basket(e * 5.4, b); for (const b of [45, 27, 8.5]) flag(e * 5.2, b, 6.2); gun(e * 18, 45.2, e * .2); rack(e * 24.6, -8, -e * 1.9); rack(e * 24.6, -36, -e * 1.2); crates(e * 27, 2.5, e); hut(e * 21.5, -43.4, -e * .3); basket(e * 15.5, -37.5); basket(e * 15.5, -6.5); for (const b of [-16, -22, -28]) { put('warbench', e * 25.8, b, -e * PI / 2, {}); solid(e * 25.8, b, 0, .5, 2.2, .7); } } fire(17.5, 3.4); },
        // Wolf Ridge. No wall: a den. Stakes against riders, kennels in a half circle, a rock above everything, and what was eaten.
        () => { for (let i = 0; i < 22; i++) { const d = i / 22 * 360; if ([0, 5, 6, 16, 17].includes(i)) continue; const [x, y] = polar(d, 37.5 + S(i * 2.3) * 1.6), a = d * PI / 180; put('warstakes', x, y, a, { half: 3.6, seed: seed++ }); solid(x, y, a, 3.4, .7, 1.9); }
          for (let i = 0; i < 9; i++) { const d = 100 + i * 20; if (i === 4) continue; const [x, y] = polar(d, 31), a = d * PI / 180 + PI; put('warkennel', x, y, a, { seed: i }); solid(x, y, a, 1.9, 2.0, 2.4); } rock(0, -32.5, 4.4); rock(-4.6, -34.5, 3.0); rock(4.8, -34, 3.4); for (const [a, b, r] of [[34, 12, 2.6], [-35, 10, 2.2], [30, 19, 1.5], [-29, -24, 1.6]]) rock(a, b, r);
          for (const [a, b, y] of [[27.5, 7.5, 1], [-28, 5, 2.6], [20.5, 21.5, .3], [-9, -27.5, 4]]) { put('warbones', a, b, y, { seed: n }); pole(a, b, 1.1, 1.3); } for (const e of [-1, 1]) { hut(e * 21, 27.5, PI - e * .6); basket(e * 6.5, 34); flag(e * 9.5, 36.5, 5.6); } fire(-23.5, 17.5); tower(28.5, 27.5, .7, 7.4); crates(-15, 32, .5);},
        // Frost-Spire Pass. Two walls of ice across the pass, spires along both sides, and a house for a bell on the left.
        () => { wall([[-38, 33], [38, 33]], 1, { 0: [.5, 1] }); wall([[38, -31], [-38, -31]], 1, { 0: [.5, 0] }); for (const e of [-1, 1]) { keep(e * 10.5, 33, 2.5, 8.6, { st: 1 }); keep(e * 10.5, -31, 2.3, 7.4, { st: 1 }); for (let i = 0; i < 8; i++) { const b = 27 - i * 7.6, o = S(i * 2.7 + e) * 2; spire(e * (32.5 + o), b, 8 + rnd(i, e + 7) * 9); if (i % 2) spire(e * (37 + o * .5), b - 3, 5 + rnd(i, e + 9) * 5); } for (let i = 0; i < 3; i++) spire(e * (25.8 + i * 1.3), 23 - i * 20.5, 3.4 + i * .7); basket(e * 6.2, 28.6); basket(e * 6.2, -26.8); flag(e * 6.4, 37, 6.6); gun(e * 22, 28.6, e * .1); }
          put('warbell', -27.5, -1, PI / 2, {}); solid(-27.5, -1, 0, 2.4, 2.4, 12); tent(26.8, -14.5, -PI / 2, 7, 9); hut(27.4, 9.2, -1.6); hut(-27, 13, 1.7); hut(-25, -18, 1); rack(20, -25.5, PI + .3); crates(-15, -26.5, .2); },
        // Snowblind Camp. You do not see it until you stand in it: snow houses between the pines, no flag, no road, a line of banked snow.
        () => { for (const [d0, d1] of [[24, 76], [104, 150], [205, 258], [284, 336]]) { const P = []; for (let d = d0; d <= d1; d += 13) P.push(polar(d, 34 + S(d * .1) * 1.6)); wall(P, 3); } for (const [d, r] of [[38, 28], [64, 29.5], [92, 28.5], [122, 29], [158, 28], [188, 30], [216, 28.5], [248, 29.5], [276, 28.5], [318, 28]]) { const [a, b] = polar(d, r); put('wariglu', a, b, d * PI / 180 + PI, { s: .86 + rnd(d, 1) * .35 }); pole(a, b, 2.5, 2.3); }
          for (const [a, b, y] of [[20, 27, .6], [-27.5, 15.5, -1], [-3, -34.5, PI], [26.5, -22, 2.3]]) { put('warnest', a, b, y, {}); pole(a, b, 1.0, 9); } rack(-9, 26.8, 2.9); crates(18.8, -24.4, .3); fire(-9, 30.5); put('warbones', 25.5, 4, 1, { seed: 3 }); pole(25.5, 4, 1.1, 1.3); },
        // Abyss Watch. A round bastion of stone and ice round the ruin of something older: broken pillars, arches, half a keep.
        () => { const V = []; for (let k = 0; k <= 16; k++) V.push(polar(-11.25 + k * 22.5, 41)); wall(V, 2, { 0: [.5, 1], 8: [.5, 0] }); for (const d of [45, 90, 135, 225, 270, 315]) keep(...polar(d, 40.5), 3.4, 9.4, { st: 2 }); keep(0, -31.5, 5.6, 15, { st: 2, ruin: 1 }); for (const e of [-1, 1]) { keep(e * 9.5, 40.3, 2.9, 11, { st: 2 }); for (const [d, k] of [[32, 0], [62, 1], [92, 0], [122, 1]]) { const [a, b] = polar(e * d, 27.5); if (k) { put('wararch', a, b, e * d * PI / 180, { seed: d }); for (const s of [-1, 1]) { const t = e * d * PI / 180; pole(a + C(t) * s * 2.6, b - S(t) * s * 2.6, .8, 6); } } else { put('warpillar', a, b, 0, { h: 3 + rnd(d, e + 3) * 5 }); pole(a, b, 1.05, 4); } } gun(e * 16, 35.5, e * .42); gun(e * 33.5, 15, e * 1.15); tent(e * 33.5, -4, -e * PI / 2, 7, 9); hut(e * 27, -22, -e * .9); hut(e * 21.5, 29.5, PI - e * .6); basket(e * 6.2, 35.4); flag(e * 6, 45.5); rock(e * 13.5, -33.5, 1.9); crates(e * 20, -31.5, e * .4); rock(e * 30.5, -14, 1.4); } for (const [a, b, h] of [[12, -36, 6], [-9, -37, 5], [37, 0, 4.2], [-37.3, -11, 5]]) spire(a, b, h); },
        // Blizzard Gate. A depot: rails into a hangar, a battery of eight guns, tanks of fuel, a crane, ammunition stacked everywhere.
        () => { wall([[-44, 39], [44, 39], [44, -41], [-44, -41], [-44, 39]], 2, { 0: [.5, 1], 2: [.85, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) keep(a * 43.6, b * 40 - 1, 3, 9, { st: 2 }); put('warhangar', 0, -32.5, 0, { w: 19, d: 15, h: 8.4 }); for (const e of [-1, 1]) solid(e * 9.4, -32.5, 0, .6, 7.6, 7); solid(0, -39.8, 0, 9.5, .6, 7); put('warrails', 0, 3, 0, { l: 82 }); for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) gun(e * (11.5 + i * 7.4), 33.4, 0); for (let i = 0; i < 3; i++) { put('wartank', e * 37.6, 12 - i * 9.6, 0, { s: 1 + (i % 2) * .15 }); pole(e * 37.6, 12 - i * 9.6, 2.7, 5.4); } for (const [a, b, y] of [[30, 22.5, .2], [33.5, 25.5, 1], [16, -26.5, .1], [20.5, -28, 1.2], [29, -14, .6]]) crates(e * a, b, y); tent(e * 29.5, -32, 0, 8, 10); hut(e * 38, -24.5, -e * 1.5); basket(e * 6.4, 35.4); basket(e * 12.4, -24.2); flag(e * 6.2, 43.5, 8.4); rack(e * 29.4, 6, -e * PI / 2); } put('warcrane', -22.5, -24.5, .6, {}); pole(-22.5, -24.5, 1.5, 12); tower(39, 24, .8, 9.8); tower(-39, 24, -.8, 9.8); },
        // The Last Wall. Three of them, one behind the other, and no two gates in a line. Behind the third, the headquarters.
        () => { wall([[-49, 66], [49, 66]], 2, { 0: [.32, 1] }); wall([[-46, 45], [46, 45]], 1, { 0: [.69, 0] }); wall([[31, 25], [41, 12], [41, -24], [27, -40], [-27, -40], [-41, -24], [-41, 12], [-31, 25], [31, 25]], 2, { 7: [.5, 1], 3: [.5, 0] }); for (const [a, b, r, h] of [[-26.5, 66, 3.1, 12], [-9, 66, 3.1, 12], [24, 66, 3, 9.6], [45, 66, 3.2, 10.4], [-45, 66, 3.2, 10.4], [31, 25, 3.3, 11], [-31, 25, 3.3, 11], [41, -24, 3.2, 10.4], [-41, -24, 3.2, 10.4], [8.4, 25.4, 2.6, 12.6], [-8.4, 25.4, 2.6, 12.6]]) keep(a, b, r, h, { st: 2 }); for (const a of [-30, -8, 8, 30, 46]) keep(a, 45, 2.1, 7.6, { st: 1 });
          keep(0, -35.5, 5.2, 17, { st: 2, crown: 1 }); for (const e of [-1, 1]) { tent(e * 16.5, -35.6, 0, 9, 9); hut(e * 34, -19, -e * 1.5); tent(e * 35.5, -4, -e * PI / 2, 7.4, 9.4); hut(e * 35, 9.5, -e * 1.9); basket(e * 6.3, 20.6); basket(e * 11, -29.4); rack(e * 27.5, -30, PI + e * .7); flag(e * 24.5, 22, 7.8); flag(e * 27.8, -24.6, 7.8); for (const a of [8, 21, 38]) gun(e * a + (e > 0 ? 3 : -5), 60.8, 0); gun(e * 20, 41, 0); gun(e * 38, 41, 0); crates(e * 30, 52.5, e); crates(e * 40.5, 32, e * .3); spire(e * 46, 34, 7); } for (const [a, b] of [[-38, 54], [6, 55.5], [34, 38], [-20, 33]]) { put('warstakes', a, b, .1, { half: 3.6, seed: seed++ }); solid(a, b, .1, 3.4, .7, 1.9); } fire(-4, 54); fire(14, 34.5); hut(-32, 36, 2); hut(40, 56, 4); flag(-22.5, 70); flag(-12.6, 70); }
      ][q.i]();
      { const [x, z] = at(q, 4.4, q.away - 5); thing(id + '.sign', 'sign', x, z, q.yaw, { text: [q.name, 'Level ' + q.level] }); post(id + '.sign', x, z, .4, 4); }
    }
  }
  const place = Object.fromEntries(POSTS.map(q => [q.id, [q.name, Math.round(q.gate.x), Math.round(q.gate.z)]]));

  // ------------------------------------------------------------ the garrison
  // kind, how many are elite, right and out: where they stand. CALL: who comes with the commander, and again when he has lost a third of his strength.
  const s = 'frost-soldier', h = 'frost-shield', w = 'frost-wolf', o = 'frost-officer', b = 'frost-bear', two = l => l.flatMap(([k, e, x, y]) => x ? [[k, e, x, y], [k, e, -x, y]] : [[k, e, x, y]]);
  const FIRST = [
    two([[h, 0, 3.6, 29], [s, 0, 9, 20], [s, 0, 16, 9], [s, 0, 15, -9], [h, 0, 6, 6], [o, 1, 0, 12], [s, 0, 7, -18], [w, 0, 11, 44]]),
    two([[h, 0, 2.6, 40], [s, 0, 5.6, 31.5], [s, 0, 5.6, 22], [h, 0, 3, 12], [s, 0, 17.3, 14], [o, 1, 9, -12], [s, 0, 13, -24], [o, 1, 0, 2]]),
    two([[w, 0, 5, 40], [w, 0, 12, 26], [w, 0, 18, 12], [w, 1, 9, 9], [w, 0, 20, -8], [w, 0, 10, -14], [b, 1, 0, -22], [s, 0, 24, 21]]),
    two([[h, 0, 3, 38], [h, 0, 3.4, 26], [s, 0, 14, 22], [s, 0, 20, 4], [o, 1, 9, 6], [s, 0, 12, -14], [o, 1, 0, -18], [w, 0, 7, 14]]),
    two([[w, 0, 7, 36], [s, 0, 15, 17], [s, 0, 21.5, 4], [s, 0, 19, -12], [s, 0, 9, -20], [w, 1, 8, 12], [o, 1, 0, 0], [h, 0, 4, 22]]),
    two([[h, 0, 3.2, 45], [h, 0, 3.6, 30], [h, 0, 12, 18], [s, 0, 20, 8], [s, 0, 17, -12], [o, 1, 8, -4], [b, 1, 0, -18], [s, 0, 10, 33]]),
    two([[h, 0, 3.2, 45], [s, 0, 14, 29], [s, 0, 26, 29], [s, 0, 22, 12], [h, 0, 7, 14], [o, 1, 10, -6], [s, 0, 24, -6], [b, 1, 0, -12]]),
    [[h, 0, -21, 70], [h, 0, -14, 70], [s, 0, -28, 57], [s, 0, -8, 58], [s, 0, 15, 57], [w, 0, 24, 53], [w, 0, 2, 50], [o, 1, 16, 49], [s, 0, 26, 36], [s, 0, 10, 38], [h, 0, 4, 31], [h, 0, -4, 31], [b, 1, -12, 37], ...two([[s, 0, 16, 10], [h, 0, 6, 8], [o, 1, 12, -12], [w, 0, 20, -4]])]
  ];
  const CALL = [two([[h, 0, 5, 4], [s, 0, 11, -6]]), two([[o, 1, 8, 2]]), two([[w, 1, 6, 3], [w, 0, 12, -3]]), two([[h, 0, 7, 3], [o, 1, 0, 9]]), two([[w, 1, 7, 2], [s, 0, 14, 8]]), two([[h, 0, 6, 4], [h, 0, 12, 0]]), two([[s, 0, 8, 5], [s, 0, 14, 0], [h, 0, 4, 8]]), two([[h, 0, 6, 5], [o, 1, 11, -2], [w, 0, 15, 5]])];
  const CALLS = q => CALL[q.i].map(([k, e, x, y]) => [k, e, x + q.ring[0], y + q.ring[1]]);
  function extend(Base, { tiers: all, xpFor }) {
    const F = () => globalThis.SlimoFarzone, B = () => globalThis.SlimoFarboss;
    return class extends Base {
      constructor(...a) { super(...a); this.front = POSTS.map(() => ({ s: 0, left: 0, back: 0 })); }
      over(m) { return m.post !== undefined ? 0 : super.over(m); } // Their strength is told by the camp.
      warriors(q, list) { const w = F(); for (const [kind, elite, a, b] of list) { const [X, Zz] = at(q, a, b), g = w.world(X, Zz), m = { id: ++this.uid, summoned: -12, post: q.i, kind, node: { zone: 'crown', tier: q.tier, rank: elite === 2 ? 'boss' : elite ? 'elite' : 'normal', x: g.x, z: g.z } }; this.born(m); m.r = q.yaw; this.monsters.push(m); this.say('mborn', m.x, m.z, { m: m.id }); this.front[q.i].left++; } }
      // More men for a commander who is losing. (slimo-warlords.js)
      frontCall(m) { const q = POSTS[m.post], f = q && this.front[q.i]; if (f?.s === 2 && this.monsters.filter(o => o.post === q.i && o.hp > 0).length < 9) this.warriors(q, CALLS(q)); }
      tickMonsters(dt) {
        const w = F(); if (w?.on && this.time > (this.frontAt || 0)) {
          this.frontAt = this.time + .5; const men = [...this.players.values()].filter(p => p.joined && !p.jet && w.zone(p.x)); if (men.length || this.front.some(f => f.s)) for (const q of POSTS) {
            const f = this.front[q.i], g = w.world(q.x, q.z), near = men.some(p => hyp(p.x - g.x, p.z - g.z) < q.wake), here = this.monsters.filter(m => m.post === q.i && m.hp > 0).length;
            if (f.s && here < f.left) { f.s = 0; f.left = 0; this.monsters = this.monsters.filter(m => m.post !== q.i); } // Everybody left: the camp goes back to sleep.
            if (!f.s && near && this.time >= f.back) { f.s = 1; f.left = 0; f.who = null; this.warriors(q, FIRST[q.i]); }
          }
        }
        super.tickMonsters(dt);
      }
      slay(m, by) {
        const q = m.post !== undefined && POSTS[m.post], who = q ? [...m.hitBy.keys()] : null; super.slay(m, by); if (!q || m.hp > 0) return; const f = this.front[q.i]; f.left--; f.who ||= new Set(); for (const id of who) f.who.add(id);
        if (f.s === 1 && f.left <= 4) { f.s = 2; const r = ring(q), g = F().world(r.x, r.z); this.say('winterhorn', g.x, g.z, { n: q.i }); this.warriors(q, [[q.boss, 2, q.ring[0], q.ring[1]], ...CALLS(q)]); const m9 = this.monsters.find(o => o.post === q.i && o.kind === q.boss && o.hp > 0); if (m9) m9.beat = 3.2; /* time to look at him */ }
        // With the commander the camp falls: who is left runs away.
        else if (f.s === 2 && m.kind === q.boss) { this.monsters = this.monsters.filter(o => o === m || o.post !== q.i); this.frontWon(q, f); }
      }
      frontWon(q, f) {
        const r = ring(q), g = F().world(r.x, r.z), t = all[q.tier]; f.s = 0; f.left = 0; f.back = this.time + AGAIN; this.say('winterwon', g.x, g.z, { n: q.i });
        for (const id of f.who) { const p = this.players.get(id); if (!p?.joined || hyp(p.x - g.x, p.z - g.z) > q.away + 40) continue; const l = p.hero.fl, first = !!l && !(l.wf >> q.i & 1), xp = Math.round(xpFor(Math.min(249, Math.max(q.level, Math.min(p.hero.level, q.level + 20)))) * (first ? 1 : .2)); if (l) { l.wf = (l.wf || 0) | 1 << q.i; l.wn = Math.min(99999, (l.wn || 0) + 1); this.farTell(p); }
          this.tell(p, { t: 'gain', xp }); this.drop(p, g.x, g.z + 3, t.coins[1] * (first ? 60 : 20), 'boss'); for (let i = 0; i < (first ? 3 : 1); i++) this.giveGear(p, { x: g.x, z: g.z + 3, zone: 'crown' }, q.tier, 'boss', first ? 4 : 3); this.tell(p, { t: 'winter', n: q.i, first, xp }); }
        f.who = null;
      }
    };
  }
  return Object.freeze({ POSTS, AGAIN, FIRST, CALLS, tiers, SPAN, kinds, clear, wild, at, ring, inside, open, owns, byId, next, build, place, extend });
})();
