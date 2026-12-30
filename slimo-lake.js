'use strict';
// Lake Baikal-Svet, the frozen lake east of the capital: a small town with a domed bath house on its shore, holes in the ice to fish in, a ship that never got home, a cathedral of ice, a tower in
// the south, lanterns that show the way over the ice, and a race. Rules only: where things stand and how the race goes (lake.test.mjs). slimo-farzone.js puts it into the land, slimo-lake-view.js draws it.
globalThis.SlimoLake = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, hyp = Math.hypot;
  const DOME = { x: 4350, z: 3126, yaw: PI / 2, w: 21, d: 17 }, TOWER = { x: 4527, z: 4020 }, SHIP = { x: 4742, z: 2952, yaw: 2.25, L: 42, B: 10 }, NAVE = { x: 4690, z: 3124, n: 8, gap: 9.4, half: 8.2, high: 19 }, HEART = { x: 4690, z: 3207 }, RINK = { x: 4534, z: 3168, r: 12.5 };
  // Holes in the ice: x, z, how wide.
  const HOLES = [[4506, 3084, 1.05], [4519, 3072, .95], [4530, 3090, 1.15], [4546, 3078, .95], [4538, 3058, 1.05], [4558, 3096, 1.0], [4518, 3104, .95]], TENTS = [[4498, 3076, 1.1], [4526, 3062, .2], [4552, 3066, -.9], [4568, 3088, -1.9], [4512, 3094, 2.6]];
  const hole = (X, Z, more = 1.2) => HOLES.some(([x, z, r]) => hyp(X - x, Z - z) < r + more);
  const WAYS = [{ id: 'shore steps', kind: 'path', w: 3, p: [[4282, 3142], [4312, 3152], [4344, 3158], [4378, 3155], [4410, 3146], [4436, 3138], [4448, 3134]] }, { id: 'south shore steps', kind: 'path', w: 3, p: [[4404, 3994], [4399, 3966], [4402, 3930], [4409, 3892], [4414, 3868]] }];
  // How far the woods stay back from the town, the way to the ice and the tower. Minus: no tree here.
  const clear = (X, Z) => Math.min((hyp((X - 4384) / 84, (Z - 3140) / 44) - 1) * 44, (hyp((X - 4318) / 62, (Z - 3150) / 22) - 1) * 22, hyp(X - TOWER.x, Z - TOWER.z + 8) - 25, (hyp((X - 4412) / 15, (Z - 3920) / 72) - 1) * 15);
  // Lanterns over the ice, one way after the other.
  const LEGS = { a: [[4470, 3126], [4496, 3116], [4590, 3110], [4676, 3112]], b: [[4590, 3110], [4650, 3040], [4712, 2984]], c: [[4676, 3112], [4622, 3170], [4590, 3330], [4530, 3560], [4452, 3760], [4422, 3846]] };
  const poles = (p, step) => { const o = []; let left = 0; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = hyp(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az); for (let s = left; s < l; s += step) { const e = o.length % 2 ? 1 : -1; o.push([ax + (bx - ax) * s / l + C(a) * e * 2.6, az + (bz - az) * s / l - S(a) * e * 2.6, a]); } left = step - (l - left) % step; } return o; };
  // Where the ice was pushed up: lines of slabs.
  const RIDGES = [[[4800, 2880], [4824, 2930], [4822, 2985], [4848, 3040], [4838, 3100]], [[4600, 2880], [4640, 2872], [4672, 2850], [4700, 2846]], [[4560, 3420], [4600, 3470], [4660, 3490], [4720, 3540]]];

  // ------------------------------------------------------------ the race: nine gates over the ice, round the ship and into the cathedral
  const START = { x: 4482, z: 3112 }, GATES = [[4486, 3052], [4552, 3018], [4636, 2985], [4704, 2914], [4768, 2914], [4786, 2976], [4740, 3046], [4690, 3104], [4690, 3178]], PACE = 5.2;
  const course = () => { let [x, z] = [START.x, START.z]; return GATES.map(([a, b]) => { const d = hyp(a - x, b - z); x = a; z = b; return { x: a, z: b, d, time: Math.round(d / PACE + 1.2) }; }); }, stars = left => left > 26 ? 3 : left > 14 ? 2 : 1;

  function build({ thing, box, post, pad, village }) {
    { const q = DOME; pad(q.x, q.z, q.yaw, q.w / 2 + 3, q.d / 2 + 5, 9); thing('l01.dome', 'lakedome', q.x, q.z, q.yaw, { w: q.w, d: q.d }); box('l01.dome', q.x, q.z, q.yaw, q.w / 2 + .3, q.d / 2 + .3, 26); }
    thing('l01.sign', 'sign', 4306, 3143, -PI / 2 - .3, { text: ['Svetly Shore', 'To the ice'] }); post('l01.sign', 4306, 3143, .4, 4); thing('l01.cp', 'shrine', 4366, 3164, -2.4, {}); post('l01.cp', 4366, 3164, .8, 4);
    for (const [i, x, z] of [[1, 4298, 3154], [2, 4330, 3148], [3, 4362, 3148.5], [4, 4394, 3157], [5, 4424, 3135.5]]) { thing('l01.lamp' + i, 'lamp', x, z, 0, {}); post('l01.lamp' + i, x, z, .3, 6); }
    village('l01.v', 4326, 3172, 78, 13, 211, 1); village('l03.v', 4470, 4030, 70, 5, 212);
    for (const [i, x, z, a] of [[1, 4385, 3121, .3], [2, 4394, 3116, .5], [3, 4400, 3165, -.4], [4, 4411, 3160, -.2]]) { thing('l01.rack' + i, 'lakerack', x, z, a, {}); box('l01.rack' + i, x, z, a, 2.6, .5, 2.4); } for (const [i, x, z, a] of [[1, 4424, 3116, 1.1], [2, 4431, 3122, .7], [3, 4437, 3150, 2.2], [4, 4445, 3146, 2.0]]) { thing('l01.boat' + i, 'lakeboat', x, z, a, { n: i }); box('l01.boat' + i, x, z, a, 1.1, 2.5, 1.5); } for (const [i, x, z, a] of [[1, 4377, 3143, .4], [2, 4404, 3125, 1.2]]) { thing('l01.box' + i, 'crates', x, z, a, { n: 3 }); box('l01.box' + i, x, z, a, 1.7, 1.7, 3); }
    for (const [i, [x, z, r]] of HOLES.entries()) { thing('l04.hole' + i, 'lakehole', x, z, i * 1.3, { r }); post('l04.hole' + i, x, z, r * .8, .5); }
    for (const [i, [x, z, a]] of TENTS.entries()) { thing('l04.tent' + i, 'laketent', x, z, a, { n: i }); box('l04.tent' + i, x, z, a, 1.7, 1.9, 3); }
    { const q = START; for (const e of [-1, 1]) { thing('l04.flag' + e, 'lakeflag', q.x, q.z + e * 4.2, 0, {}); post('l04.flag' + e, q.x, q.z + e * 4.2, .3, 5); } }
    for (const [k, p] of Object.entries(LEGS)) for (const [i, [x, z, a]] of poles(p, 25).entries()) { if (hole(x, z, 1.5) || hyp(x - NAVE.x, z - NAVE.z - 30) < 24) continue; thing('l05' + k + '.' + i, 'lakelamp', x, z, a, {}); post('l05' + k + '.' + i, x, z, .28, 3); }
    { const q = SHIP; thing('l06.ship', 'lakeship', q.x, q.z, q.yaw, { L: q.L, B: q.B }); for (const [j, hw, at] of [[0, q.B / 2 - .4, 0], [1, q.B / 2 - 1.8, q.L * .36], [2, q.B / 2 - 1.4, -q.L * .36]]) box('l06.ship' + j, q.x + S(q.yaw) * at, q.z + C(q.yaw) * at, q.yaw, hw, j ? q.L * .12 : q.L * .26, 12); }
    { const q = NAVE; thing('l02.nave', 'lakenave', q.x, q.z, 0, {}); for (let i = 0; i < q.n; i++) for (const e of [-1, 1]) post('l02.rib' + i + e, q.x + e * q.half, q.z + i * q.gap, 1.25, 20); thing('l02.heart', 'lakeheart', HEART.x, HEART.z, 0, {}); post('l02.heart', HEART.x, HEART.z + 3, 3.4, 20); for (const e of [-1, 1]) for (const [i, u, v, r] of [[0, 8, -1, 2.4], [1, 11, 5, 3.0], [2, 6.5, 9, 2.8]]) post('l02.crag' + e + i, HEART.x + e * u, HEART.z + v, r, 20); }
    for (const [i, p] of RIDGES.entries()) { thing('l07' + i + '.ridge', 'lakeridge', p[2][0], p[2][1], 0, { p, seed: i }); for (const [j, [x, z]] of poles(p, 4).entries()) post('l07' + i + '.r' + j, x, z, 1.5, 3); }
    { const q = TOWER; pad(q.x, q.z, 0, 6, 6, 8); thing('l03.tower', 'laketower', q.x, q.z, PI, {}); post('l03.tower', q.x, q.z, 3.6, 40); thing('l03.cp', 'shrine', 4513, 4007, 2.6, {}); post('l03.cp', 4513, 4007, .8, 4); thing('l03.sign', 'sign', 4412, 4002, .4, { text: ['To the ice', 'South Tower'] }); post('l03.sign', 4412, 4002, .4, 4); }
  }
  return Object.freeze({ DOME, TOWER, SHIP, NAVE, HEART, RINK, HOLES, TENTS, WAYS, LEGS, RIDGES, START, GATES, hole, clear, poles, course, stars, build, place: { L01: ['Svetly Shore', 4338, 3157], L02: ['The Ice Cathedral', 4690, 3114], L03: ['South Tower', 4520, 3999] } });
})();
