'use strict';
// What moves on the things of slimo-happen-ui.js: wheels, the lid of a chest, cloth in the wind, and a hat that stays on the head of Pip.
// Bodies: sculpt/make-happen.mjs. Loads after slimo-models.js.
{
  const S = Math.sin, C = Math.cos, M = globalThis.SlimoMoves ||= {}, cl = v => Math.max(0, Math.min(1, v));
  // Rolls over the ground in the direction it moves (a.yaw), a.roll in radians, like a ball.
  M['ball-field'] = M['ball-ring'] = () => {};
  M['hap-egg'] = (K, a) => { if (a.m) { K.o[K.id('ball')] = [...a.m]; K.move('ball', 0, Math.sqrt((1.42 * a.m[4]) ** 2 + 1.24 ** 2 * (1 - a.m[4] ** 2)) - 1.42, 0); return; } const r = a.roll || 0, c = C(r), s = S(r), y = (a.yaw || 0) - (a.face || 0), cy = C(y), sy = S(y), X = cy, Z = -sy, k = 1 - c; K.o[K.id('ball')] = [c + X * X * k, -Z * s, X * Z * k, Z * s, c, -X * s, Z * X * k, X * s, c + Z * Z * k]; K.move('ball', 0, Math.sqrt((1.42 * c) ** 2 + (1.24 * s) ** 2) - 1.42, 0); };
  M['hap-nest'] = () => {}; M['hap-peg'] = (K, a) => { K.rot('root', S(a.id * 7) * .10, 0, C(a.id * 5) * .12).rot('rag', 0, S(a.t * 3 + a.id) * .35, S(a.t * 4.4 + a.id * 2) * .12); }; M['hap-crate'] = (K, a) => { if (a.carry) K.rot('root', S(a.t * 9) * .05, 0, S(a.t * 7) * .05); };
  M['hap-cart'] = (K, a) => { const g = a.g || 0; K.rot('wheels', a.roll || 0, 0, 0).rot('front', (a.roll || 0) * 1.55, 0, 0).move('root', 0, Math.abs(S((a.roll || 0) * 2.3)) * .05 * g, 0).rot('root', S((a.roll || 0) * 1.7) * .02 * g, 0, S((a.roll || 0) * 1.3) * .035 * g).rot('load', S(a.t * 23) * .02 * g, 0, S(a.t * 19) * .02 * g).move('load', 0, Math.abs(S(a.t * 17)) * .03 * g, 0); };
  M['hap-wagon'] = (K, a) => { K.rot('cloth', S(a.t * 1.3) * .018, 0, 0); for (const [n, e] of [['lampR', 0], ['lampL', 1.4]]) K.rot(n, S(a.t * 1.1 + e) * .06, 0, S(a.t * 1.5 + e) * .07); };
  M['hap-cloth'] = (K, a) => { K.rot('flag', 0, S(a.t * 2.1) * .28 + S(a.t * 5.3) * .07, S(a.t * 3.1) * .04); };
  M['hap-mound'] = (K, a) => { const dug = a.dug || 0, up = a.chest ? cl(a.up || 0) : 0, e = Math.max(.02, 1 - dug * .8); K.size('earth', 1 + dug * .12, e, 1 + dug * .12); const st = a.open ? 0 : 1; K.size('stick', Math.max(.001, st - dug * .99), Math.max(.001, st - dug * .99), Math.max(.001, st - dug * .99)).rot('stick', a.shake ? S(a.t * 40) * .1 * a.shake : 0, 0, 0); const v = a.chest ? 1 : .001; K.size('chest', v, v, v).move('chest', 0, -.95 + up * 1.0 + S(up * Math.PI) * .35, 0).rot('lid', -cl((a.up || 0) * 1.6 - 1) * 1.9, 0, 0); };
  // A hat: a.head is where the head of the bird is now, [turn, place], from slimo-chick-moves.js. The middle of the head lies over its bone.
  const MID = [[0, .06, .034, 1], [0, .06, .044, .95], [0, .06, .056, .92], [0, .06, .056, .92]];
  for (const k of globalThis.SlimoHappen?.hatIds || []) M['pip-' + k] = (K, a) => { const h = a.head; if (!h) { K.size('root', .001); return; } const [R, O] = h, q = MID[a.stage || 0]; K.o[K.id('root')] = [...R]; K.size('root', q[3] * 1.06).move('root', O[0] + R[1] * q[1] + R[2] * q[2], O[1] + R[4] * q[1] + R[5] * q[2], O[2] + R[7] * q[1] + R[8] * q[2]); };
}
