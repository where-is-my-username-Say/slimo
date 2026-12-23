'use strict';
// How the sculpted monsters move: one function for each, called every frame with its bones (K) and what it is doing (a), see act() in
// slimo-models.js. Every pose starts from the way it was sculpted. Feet are put where the ground is and the knees follow, hands are
// put where the weapon has to be and the elbows follow. Numbers are for a monster of size 1, +z is forward, R is +x.
globalThis.SlimoMoves = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, A = Math.abs, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, f) => a + (b - a) * f, ease = f => f * f * (3 - 2 * f), at3 = (a, b, f) => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
  const out = {};
  // The blow: 0 to 1 very quickly, stays, comes back. Then the same with a little more: where in the blow it is.
  const blow = u => u > 1 ? 0 : u < .16 ? ease(u / .16) : u < .5 ? 1 : 1 - ease((u - .5) / .5);
  // From rest to the wind-up to the blow.
  const three = (a, rest, wind, hit) => { const k = blow(a.hit), w = ease(a.w); return typeof rest === 'number' ? mix(mix(rest, wind, w), hit, k) : at3(at3(rest, wind, w), hit, k); };
  const add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];

  // ------------------------------------------------------------ two legs
  // step: half a stride. lift: how high a foot goes. wide: feet further apart. low: knees bent this much.
  function legs(K, a, o = {}) {
    const g = a.g, step = o.step ?? .44, lift = o.lift ?? .24, low = o.low || 0; if (K.can('hips')) K.move('hips', 0, -low - (o.dip || 0), 0);
    for (const [s, e, off] of [['R', 1, 0], ['L', -1, PI]]) { const f = K.M.bones[K.id('foot' + s)], q = ((a.p + off) % TAU + TAU) % TAU, stance = q < PI, u = stance ? q / PI : (q - PI) / PI, z = stance ? step * (1 - 2 * u) : -step + 2 * step * ease(u), y = stance ? 0 : S(u * PI) * lift * (1 + .5 * (1 - u)), stand = o.stand?.[s] || [0, 0, 0], k = 1 - g, tip = stance ? (u > .72 ? (u - .72) / .28 * .5 : u < .12 ? -(1 - u / .12) * .35 : 0) : mix(.75, -.4, ease(u));
      const heel = stance && u > .72 ? (u - .72) / .28 * .09 : 0; K.reach('thigh' + s, 'shin' + s, 'foot' + s, [f.x + e * (o.wide || 0) + stand[0] * k, f.y + (y + heel) * g + stand[1] * k - a.rise, f.z + (z + (o.fore || 0)) * g + stand[2] * k], [e * (o.out ?? .22), 0, 1]).face('foot' + s, tip * g * (o.roll ?? 1), e * ((o.turn ?? .22) + (stand[3] || 0) * k), 0); }
  }
  // Body, head and breath of somebody upright. lean: bends forward. The head stays level and looks ahead.
  function body(K, a, o = {}) {
    const { t, p, g } = a, i = a.id * 1.3, br = S(t * (2 + a.tired * 4) + i), sway = S(t * 1.1 + i), lean = (o.lean || 0) + g * (o.run ?? .16) + a.tired * .5 - a.hurt * .4, w = S(p), twist = (o.twist || 0) + g * C(p) * -(o.swing ?? .16);
    K.move('hips', sway * .025 * (1 - g) + g * w * .03, br * .008, 0).rot('hips', 0, g * C(p) * (o.hip ?? .14), g * w * -.05 + sway * .02 * (1 - g));
    K.rot('spine', lean * .55, twist * .45, sway * -.02 * (1 - g) + a.dizzy * S(t * 2.7) * .2).rot('chest', lean * .45 + br * .025, twist * .55 - g * C(p) * (o.hip ?? .14), g * w * .05 + a.dizzy * C(t * 2.7) * .12).size('chest', 1 + br * .012, 1 + br * .01, 1 + br * .03);
    K.rot('head', -lean * .82 + a.tired * .35 + (o.nod || 0) + a.hurt * .25 + S(t * 1.7 + i) * .025, -twist * .85 + S(t * .53 + i) * .12 * (1 - g) * (1 - a.w) + (o.look || 0), a.dizzy * S(t * 3.1) * .35 - sway * .03);
    if (K.can('eyes')) blink(K, a);
  }
  function blink(K, a, bone = 'eyes') { const b = (a.t * .31 + a.id * .37) % 1, shut = b < .035 ? .1 : a.tired > .5 ? .5 : a.hurt > .5 ? .25 : 1; if (shut < 1) K.size(bone, 1, shut, 1); }
  // Arms that swing by themselves while walking and hang a little bent.
  function arms(K, a, o = {}) { const { t, p, g } = a, i = a.id; for (const [s, e] of [['R', 1], ['L', -1]]) { if (o.only && o.only !== s) continue; const w = C(p) * -e; K.rot('arm' + s, -w * g * (o.swing ?? .55) + S(t * 1.5 + i + e) * .03 - a.hurt * .5, 0, e * ((o.out ?? .06) + a.hurt * .5 + S(t * 1.2 + i) * .02)).rot('fore' + s, -(o.bend ?? .25) - Math.max(0, w) * g * .5, 0, 0); } }
  // A hand goes to a place in front of the body and turns the way the weapon needs. pole: where the elbow points.
  const hand = (K, s, to, pole) => K.reach('arm' + s, 'fore' + s, 'hand' + s, to, pole || [s === 'R' ? 1 : -1, -.7, -.5]);
  // Cloth on a chain of bones: hangs, streams behind when it runs, waves.
  function stream(K, a, name, n, o = {}) { const { t, g } = a, i = a.id + (o.off || 0); for (let j = 0; j < n; j++) { const u = (j + 1) / n; K.rot(name + j, (o.hang || 0) * (1 - g) * (j ? .35 : 1) + g * (o.run || 0) * (j ? .5 : 1) + S(t * (o.speed || 3) * (1 + g * .8) - j * (o.lag || .8) + i) * (o.wave ?? .07) * u * (1 + g), S(t * 1.9 - j * .7 + i) * (o.side ?? .04) * u, S(t * 2.3 - j * .6 + i * 2) * (o.roll ?? .03) * u); } }
  function skirts(K, a, k = 1, name = 'skirt') { const { t, p, g } = a, s = C(p) * g * .34 * k, w = S(t * 2.2 + a.id) * .03; if (!K.can(name + 0)) return; K.rot(name + 0, -A(s) - .05 * g + w, 0, 0).rot(name + 2, A(s) * .8 + .12 * g + w, 0, 0).rot(name + 1, -s * .8, 0, .05 * g + w).rot(name + 3, s * .8, 0, -.05 * g - w); }

  // ------------------------------------------------------------ the old bosses
  out.brigand = (K, a) => {
    const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = t * 1.6 + a.id, fx = S(i) * .04, odd = a.n % 2 ? 1 : -1;
    body(K, a, { lean: .38 + g * .3 + k * .25 - w * .1, run: .25, twist: three(a, S(i) * .06, -.35 * odd, .5 * odd), nod: -.05 }); legs(K, a, { low: .2 + w * .16 + a.tired * .1 - g * .04, step: .5, lift: .34, wide: .1 * (1 - g), stand: { R: [.05, 0, -.26, .5], L: [-.03, 0, .3, -.1] } });
    const run = g * (1 - w) * (1 - k), rest = e => at3([e * .66, 1.02 + fx * e, .52], [e * .62, 1.08 + S(a.p * 2) * .04, -.62], run); // Runs with its arms behind it.
    hand(K, 'R', three(a, rest(1), [.86, 1.78, -.1], [-.34, .98, .92]), [1, -.4, -.6]); hand(K, 'L', three(a, rest(-1), [-.86, 1.6, .1], [.34, 1.16, .84]), [-1, -.4, -.6]);
    const ang = run => mix(1.15, 2.7, run); K.face('knifeR', three(a, ang(run), -.6, 1.65), three(a, -.35, .5, -1.05), three(a, -.35, -.5, .3)).face('knifeL', three(a, ang(run) + .1, -.5, 1.5), three(a, .35, -.5, 1.05), three(a, .35, .5, -.3));
    stream(K, a, 'tailA', 5, { hang: -.62, run: -.22, wave: .15, speed: 4, side: .1 }); stream(K, a, 'tailB', 5, { hang: -.75, run: -.32, wave: .16, speed: 4.4, side: .12, off: 2 }); skirts(K, a);
  };
  // Sludge: the foot flows, the tower above it follows late, the arms slap.
  out.abomination = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, q = S(t * 1.5 + i), flow = S(p * 2);
    K.size('root', 1 + q * .02 + flow * .05 * g + w * .08, 1 - q * .02 - flow * .05 * g - w * .06, 1 + q * .015 - flow * .06 * g + w * .08);
    K.rot('b1', g * .12 - w * .12 + k * .22 + a.tired * .15 - a.hurt * .15, 0, S(t * 1.1 + i) * .05 + S(p) * .07 * g).rot('b2', g * .1 + S(t * 1.5 + i - .8) * .04 - w * .2 + k * .34 + a.tired * .3 - a.hurt * .2, S(t * .7 + i) * .07, S(t * 1.1 + i - .7) * .06 + S(p - .7) * .08 * g + a.dizzy * S(t * 3) * .15).rot('b3', S(t * 1.5 + i - 1.5) * .05 - w * .15 + k * .2 - g * .1, S(t * .6 + i) * .14 * (1 - w), S(t * 1.1 + i - 1.4) * .07 + S(p - 1.4) * .08 * g).rot('top', a.tired * .3, 0, S(t * 1.3 + i) * .07);
    K.rot('jaw', .06 + S(t * 1.9 + i) * .05 + w * .5 + k * .2 + a.hurt * .35 + a.tired * (.3 + S(t * 6) * .1), 0, 0);
    for (const [s, e] of [['R', 1], ['L', -1]]) { const up = S(t * 1.8 + i + e) * .1; hand(K, s, three(a, [e * (1.2 + up * .3), .5 + up - a.tired * .15, .55 + S(p + e) * .25 * g], [e * 1.15, 2.05, .1], [e * .42, .42, 1.42]), [e, .5, -.4]); K.face('hand' + s, three(a, .2 + up, -1.2, .9), three(a, 0, 0, e * -.4), 0); }
    K.rot('stalk4', S(t * 2.3 + i) * .16, 0, S(t * 1.9 + i) * .22 + .05).rot('stalk5', S(t * 2.6 + i + 2) * .16, 0, S(t * 2.1 + i + 1) * .22);
    for (let j = 0; j < 7; j++) { const n = 'eyes' + (j || ''); const b = (t * .23 + j * .37 + i * .1) % 1; K.rot(n, S(t * .9 + j * 2) * .12, S(t * .7 + j * 1.7) * .3, 0); if (b < .04 || a.tired > .5 && j) K.size(n, 1, b < .04 ? .1 : .5, 1); }
  };
  // Those who float in a robe: the hem hangs behind, the body rocks a little.
  function float(K, a, o = {}) { const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = a.id * 1.7, b = S(t * 1.6 + i); K.move('hips', 0, .1 + b * .05 - a.tired * .12, 0).rot('hips', g * .24 + a.tired * .1 - w * .06, 0, S(t * .9 + i) * .03); K.rot('spine', (o.lean || 0) + b * .02 - w * .14 + k * .2 + a.tired * .3 - a.hurt * .3, three(a, 0, -.3, .3), a.dizzy * S(t * 2.7) * .2).rot('chest', a.tired * .15 - w * .08 + k * .12, three(a, 0, -.15, .2), 0).rot('head', -g * .2 - a.tired * .05 + w * .1 - k * .15 + S(t * 1.3 + i) * .04 + a.hurt * .3, S(t * .5 + i) * .16 * (1 - w) - three(a, 0, -.35, .4), S(t * .8 + i) * .04 + a.dizzy * S(t * 3) * .3); for (let j = 0; j < 4; j++) if (K.can('skirt' + j)) K.rot('skirt' + j, [-.05 - b * .03 + g * .35, .02, .08 + g * .5 + b * .04, .02][j], 0, [0, .06 + b * .03, 0, -.06 - b * .03][j] + S(t * 1.8 + j + i) * .03); if (K.can('eyes')) blink(K, a); }
  const flames = (K, a, ...n) => n.forEach((b, j) => { const f = S(a.t * 11 + j * 2 + a.id) * .5 + S(a.t * 17 + j) * .3, q = 1 + ease(a.w) * .7; K.size(b, q * (1 - f * .08), q * (1 + f * .16), q * (1 - f * .08)).rot(b, S(a.t * 7 + j) * .08, 0, S(a.t * 6 + j * 3) * .1); });
  out.necromancer = (K, a) => {
    const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = a.id; float(K, a, { lean: .1 }); K.rot('jaw', .05 + A(S(t * 1.7 + i)) * .06 + w * .5 + k * .3 + a.hurt * .5, 0, 0);
    hand(K, 'R', three(a, [.84, 1.42 + S(t * 1.3 + i) * .03 - a.tired * .2, .42], [.62, 2, .1], [.5, 1.35, .95]), [1, -.5, -.6]); K.face('staff', three(a, .06 + g * .15 + a.tired * .4, -.35, .75), 0, three(a, -.08, -.2, .06));
    hand(K, 'L', three(a, [-.74, 1.46 + S(t * 1.7 + i) * .05 - a.tired * .5, .56], [-.8, 2.3, .3], [-.3, 1.5, 1.05]), [-1, -.7, -.3]); K.face('handL', three(a, 0, -.5, .8), 0, 0); flames(K, a, 'flame', 'soul'); stream(K, a, 'cape', 4, { run: .16, hang: .02, wave: .09, speed: 2.2 });
    for (let j = 0; j < 4; j++) { K.rot('orbit' + j, 0, t * (.9 + w * 0) + S(t * .7) * .2, 0).move('orbit' + j, 0, S(t * 1.9 + j * 1.57) * .16 + w * .55 - a.tired * .7, 0).size('orbit' + j, 1 - w * .3 + k * .45); K.rot('skull' + j, S(t * 3 + j) * .12, S(t * 1.1 + j * 2) * .3, S(t * 2 + j) * .12); }
  };
  // A two-handed or heavy one-handed sword: carried at the side, raised over the shoulder, down.
  out.commander = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, br = S(t * 2 + i) * .02, odd = a.n % 2; body(K, a, { run: .08, lean: k * .3 - w * .1, twist: three(a, .05, -.45, .5), swing: .12 }); legs(K, a, { step: .46, lift: .2, wide: .06, out: .3, low: .02 + w * .06 + k * .08, stand: { R: [.05, 0, -.14 - w * .1, .35], L: [-.05, 0, .16 + k * .22, .1] } });
    const sway = C(p) * g * .14; hand(K, 'R', three(a, [.98, 1.04 + br - a.tired * .12, .3 - sway], [.82, 2.16, -.12], odd ? [-.1, 1.05, 1.02] : [.24, .92, 1.08]), [1, -.4, -.7]); K.face('sword', three(a, .95 + sway * .6 + a.tired * .75, -.95, odd ? 1.55 : 1.85), three(a, .12, .25, odd ? -.9 : -.25), three(a, -.12, -.25, odd ? .5 : 0));
    hand(K, 'L', three(a, [-.92, 1.06 + br, .22 + sway * 1.6], [-.62, 1.42, .55], [-.86, 1.2, -.1]), [-1, -.3, -.7]); stream(K, a, 'cape', 5, { run: .13, wave: .06, speed: 2.4 }); stream(K, a, 'ban', 3, { run: .2, wave: .1, speed: 2.8, side: .1 }); stream(K, a, 'tab', 2, { run: -.12, wave: .05 }); K.rot('tab0', -A(C(p)) * g * .25, 0, 0).rot('flag', -.02 - g * .06 + S(t * 1.4 + i) * .015, 0, S(p) * .04 * g);
  };
  out.mage = (K, a) => {
    const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = a.id; float(K, a, { lean: .12 });
    hand(K, 'R', three(a, [.74, 1.34 + S(t * 1.8 + i) * .05 - a.tired * .3, .56], [.72, 2.15, .1], [.36, 1.42, 1.08]), [1, -.8, -.4]); K.face('handR', three(a, -1.9 + S(t * 2.2) * .1, -2.7, -1.5), 0, three(a, -.2, -.3, 0));
    hand(K, 'L', three(a, [-.78, 1.34 + S(t * 1.6 + i + 2) * .05 - a.tired * .4, .54], [-.86, 2.3, .16], [-.36, 1.42, 1.08]), [-1, -.6, -.4]); K.face('handL', three(a, -1.3, -2.6, -.9), 0, three(a, .2, .3, 0));
    const open = .22 + S(t * 1.4 + i) * .05 + w * .1; K.move('book', S(t * .8 + i) * .05, -.02 + S(t * 1.7 + i) * .05 + w * .5 - a.tired * .35 - k * .15, 0.3 + k * .1).rot('book', -.55 - w * .25, S(t * .7 + i) * .12, S(t * 1.1 + i) * .06).rot('coverR', 0, 0, open).rot('coverL', 0, 0, -open);
    K.rot('hat1', -g * .06 + S(t * 1.8 + i) * .02, 0, S(t * 1.3 + i) * .03).rot('hat2', -g * .12 + S(t * 1.8 + i - .6) * .06, 0, S(t * 1.3 + i - .5) * .08).rot('hat3', -g * .2 + S(t * 1.8 + i - 1.2) * .12, 0, S(t * 1.3 + i - 1) * .12).rot('beard1', g * .12 + S(t * 1.6 + i) * .04, 0, S(t * 1.2 + i) * .04).rot('beard2', g * .2 + S(t * 1.6 + i - .8) * .08, 0, S(t * 1.2 + i - .8) * .08); stream(K, a, 'cape', 4, { run: .15, wave: .08, speed: 2.2 });
    for (let j = 0; j < 5; j++) { const an = t * (.7) + j * TAU / 5, b = K.M.bones[K.id('shard' + j)], r = 1.42 - w * .35 + k * .5; K.move('shard' + j, S(an) * r - b.x, S(t * 1.5 + j * 1.3) * .24 + .1 + w * .5 - a.tired * .5, C(an) * r - b.z).rot('shard' + j, w * .8, an + t * w * 0, .25).size('shard' + j, 1 + w * .5); }
  };
  // Iron, very heavy: every step falls, the boiler shakes, the hammer drags.
  out.warlord = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, br = S(t * 2.1 + i), rattle = S(t * 37) * (.004 + w * .012 + a.mad * .004); body(K, a, { run: .1, lean: k * .42 - w * .2, twist: three(a, 0, -.3, .25), swing: .2, hip: .2 }); K.move('chest', rattle, 0, rattle); legs(K, a, { step: .5, lift: .26, wide: .08, out: .4, low: k * .1 + w * .03, stand: { R: [.08, 0, -.12, .3], L: [-.08, 0, .14 + k * .15, .2] } });
    const sw = C(p) * g * .16; hand(K, 'R', three(a, [1.3, .86 + br * .02 - a.tired * .1, .5 - sw], [.72, 2.5, -.05], [.34, .72, 1.22]), [1, -.2, -.5]); K.face('hammer', three(a, .42 + sw * .5 + a.tired * .9, -1.15, 1.62), three(a, .1, .1, -.18), three(a, -.32, -.18, 0));
    hand(K, 'L', three(a, [-1.32, .84 + br * .02, .34 + sw * 1.8], [-.5, 2.05, .42], [-1.25, 1.1, -.2]), [-1, -.1, -.6]); K.rot('jaw', .04 + A(S(t * 1.3 + i)) * .05 + w * .45 + k * .3 + a.hurt * .3, 0, 0); const f = S(t * 13 + i) * .5 + S(t * 19) * .3, q = 1 + w * .5 + a.mad * .2 - a.tired * .5; K.size('fire', q * .9 + .1, q * (1 + f * .12), 1);
  };
  // The biggest one: a wave runs through it with every hop, and what it swallowed drifts about.
  out.raid = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, q = S(t * 1.7 + i), h = S(p) * g; K.size('b1', 1 + q * .02 + w * .1 - k * .06, 1 - q * .025 - w * .14 + k * .1, 1 + q * .02 + w * .1); K.rot('b1', g * .06 + k * .16 - a.hurt * .1, 0, S(t * 1.1 + i) * .025).rot('b2', S(t * 1.7 + i - .8) * .03 - h * .05 + k * .16 - w * .1 + a.tired * .12, S(t * .6 + i) * .06, S(t * 1.1 + i - .8) * .035 + a.dizzy * S(t * 3) * .1).rot('b3', S(t * 1.7 + i - 1.6) * .05 - h * .08 + k * .12, 0, S(t * 1.1 + i - 1.6) * .05).move('b3', 0, S(t * 1.7 + i - 1) * .03, 0);
    K.rot('crown', .06 + S(t * 1.7 + i - 2) * .05, S(t * .4) * .1, -.1 + S(t * 1.1 + i - 2.2) * .06).move('crown', 0, A(h) * .12, 0); K.rot('jaw', .02 + A(S(t * 1.2 + i)) * .05 + w * .55 + k * .35 + a.hurt * .4 + a.tired * .3, 0, 0).move('jaw', 0, -w * .12, 0); blink(K, a); blink(K, { ...a, t: t + .9 }, 'eyes2'); K.rot('eyes', S(t * .8 + i) * .05, S(t * .6 + i) * .14, 0).rot('eyeC', S(t * 1.1) * .1, S(t * .9 + i) * .3, 0);
    for (const [s, e] of [['R', 1], ['L', -1]]) K.rot('arm' + s, three(a, S(t * 1.6 + i + e) * .08 + S(p + e) * .15 * g, -1.3, .25), three(a, 0, 0, -e * .7), e * three(a, S(t * 1.3 + i) * .05, .5, -.1)).size('hand' + s, 1 + w * .2 + k * .3);
    for (let j = 0; j < 4; j++) K.move('in' + j, S(t * .5 + j * 2) * .1, S(t * .7 + j * 1.6) * .1 + h * .04, C(t * .45 + j * 2.4) * .1).rot('in' + j, t * .12 * (j % 2 ? 1 : -1), t * .16, S(t * .4 + j) * .3); K.size('core', 1 + S(t * 3.4) * .06 + w * .4);
  };
  // The door stays between you and him: he peeps over it, lifts the sword behind it, strikes past it.
  out.paladin = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, br = S(t * 1.9 + i) * .02, sway = C(p) * g * .1, odd = a.n % 2; body(K, a, { run: .1, lean: .05 + k * .25 - w * .06, twist: three(a, -.22, -.6, .4), swing: .08 }); legs(K, a, { step: .45, lift: .19, wide: .05, out: .3, low: .04 + w * .06 + k * .06, stand: { L: [-.04, 0, .2, .05], R: [.04, 0, -.18, .4] } });
    hand(K, 'L', three(a, [-.42, 1.18 + br - a.tired * .25, .62], [-.36, 1.3, .66], [-.82, 1.12, .28]), [-1, -.7, .1]); K.face('shield', .04 + a.tired * .3 - w * .06, three(a, .06, .1, -.55), sway * .25);
    hand(K, 'R', three(a, [.92, 1.12 + br - a.tired * .12, .22 - sway], [.78, 2.12, -.1], odd ? [-.05, 1.1, 1.05] : [.3, 1.3, 1.12]), [1, -.4, -.7]); K.face('sword', three(a, .75 + sway * .5 + a.tired * .85, -.8, odd ? 1.55 : 1.5), three(a, .1, .2, odd ? -.95 : -.05), three(a, -.1, -.3, odd ? .5 : 0));
    stream(K, a, 'cape', 5, { run: .13, wave: .06, speed: 2.3 }); K.rot('tab0', -A(C(p)) * g * .3 - .02, 0, 0).rot('tab1', -A(C(p)) * g * .1 + S(t * 2 + i) * .04, 0, 0);
  };
  out.champion = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, br = S(t * 1.8 + i) * .03, sway = C(p) * g * .16, odd = a.n % 3; body(K, a, { run: .12, lean: k * .34 - w * .14, twist: three(a, 0, odd ? -.35 : 0, odd ? .45 : 0), swing: .16, hip: .18 }); legs(K, a, { step: .5, lift: .24, wide: .1, out: .35, low: .03 + w * .08 + k * .1, stand: { R: [.06, 0, -.16, .3], L: [-.06, 0, .18 + k * .16, .15] } });
    for (const [s, e] of [['R', 1], ['L', -1]]) { const cross = odd === 0; hand(K, s, three(a, [e * 1.16, 1.08 + br - a.tired * .15, .42 - sway * e], cross ? [e * .86, 2.44, -.02] : e > 0 ? [1.1, 2.36, -.16] : [-1.2, 1.5, .1], cross ? [e * -.12, .98, 1.16 + e * .12] : e > 0 ? [-.1, 1.15, 1.15] : [-1.15, 1.7, -.2]), [e, -.3, -.6]); K.face('sword' + s, three(a, 1.02 - sway * e * .5 + a.tired * .7, -.9, cross ? 1.75 : e > 0 ? 1.55 : .3), three(a, e * .22, 0, cross ? e * -.5 : e > 0 ? -.9 : -.6), three(a, e * -.2, e * -.32, cross ? e * .35 : e > 0 ? .5 : .8)); }
    stream(K, a, 'cape', 5, { run: .13, wave: .06, speed: 2.1 });
  };
  // Light on her feet, always a little sad. Petals go round her.
  out.elf = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, br = S(t * 1.7 + i); body(K, a, { run: .16, lean: k * .16 - w * .12, nod: .06 - w * .16, twist: three(a, .1, -.35, .35), swing: .14, hip: .2 }); legs(K, a, { step: .43, lift: .18, wide: -.02, turn: .1, out: .1, low: w * .05, stand: { L: [.02, .0, .1, -.1], R: [0, 0, -.05, .3] } });
    hand(K, 'R', three(a, [.56, 1.22 + br * .02 - a.tired * .2, .34 - C(p) * g * .06], [.5, 1.86, .08], [.3, 1.35, .72]), [1, -.7, -.5]); K.face('staff', three(a, .06 + g * .12 + a.tired * .35, -.4, .7), 0, three(a, -.1, -.25, .05)); K.rot('gem', 0, t * 1.2, 0).size('gem', 1 + w * .5 + S(t * 2.4) * .04);
    hand(K, 'L', three(a, [-.4, 1.2 + br * .03 - a.tired * .2 + C(p) * g * .04, .26 + C(p) * g * .18], [-.62, 2, .16], [-.22, 1.45, .74]), [-1, -.8, -.2]); K.face('handL', three(a, -.6, -2.7, -1.2), 0, three(a, .1, .4, 0));
    stream(K, a, 'hair', 4, { run: .2, hang: .02, wave: .07, speed: 2 }); stream(K, a, 'cape', 5, { run: .16, wave: .07, speed: 2.3 }); for (let j = 0; j < 4; j++) K.rot('leaf' + j, [-1, 0, 1, 0][j] * (.05 + A(C(p)) * g * .4 + br * .02), 0, [0, 1, 0, -1][j] * (.04 + A(C(p)) * g * .14));
    for (let j = 0; j < 6; j++) { const n = 'petal' + j, b = K.M.bones[K.id(n)], an = t * .8 + j * TAU / 6, r = 1.15 + S(t * .9 + j) * .12 - w * .4 + k * .8; K.move(n, S(an) * r - b.x, S(t * 1.6 + j * 1.9) * .35 + w * .6, C(an) * r - b.z).rot(n, t * 1.3 + j, an, S(t + j)).size(n, 1 + w * .5); }
  };
  // All belly and arms. It shakes a moment later than the rest of him.
  out.butcher = (K, a) => {
    const { t, g, p } = a, fly = clamp(a.air * 1.2 - .6), w = Math.max(ease(a.w), fly), k = blow(a.hit), i = a.id, mad = a.flags & 131072 ? 1 : a.mad, br = S(t * (2.1 + mad * 1.6) + i); body(K, a, { run: .06, lean: k * .4 - w * .16 + .04, twist: three({ ...a, w }, .04, -.4, .4), swing: .14, hip: .14 }); legs(K, a, { step: .42, lift: .2, wide: .06, out: .5, turn: .35, low: .02 + w * .05 + k * .1, stand: { R: [.06, fly * .3, -.1 - fly * .3, .3], L: [-.06, fly * .5, .14 + k * .16, .2] } });
    const jig = S(p * 2 - 1.1) * g * .06 + k * S(a.hit * 40) * .06; K.move('belly', 0, jig + br * .014, br * .02).size('belly', 1 + br * .02 + jig * .4, 1 - jig * .5, 1 + br * .025); K.rot('jaw', .02 + mad * .1 + w * .35 + k * .25 + a.hurt * .3 + a.tired * (.2 + S(t * 6) * .06), 0, 0).rot('hat', S(t * 1.7 + i) * .03 - g * .04, 0, S(p - .6) * g * .1 + S(t * 1.3 + i) * .03);
    const sw = C(p) * g * .2, b = { ...a, w }; hand(K, 'R', three(b, [1.42, 1.06 + br * .02 - a.tired * .12, .42 - sw], [1, 2.75, -.02], [.42, .98, 1.4]), [1, -.2, -.5]); K.face('cleaver', three(b, .5 + sw * .4 + a.tired * .5, -.8, 1.75), three(b, .15, .05, -.2), three(b, -.3, -.12, 0)); if (a.empty) K.size('cleaver', .001);
    hand(K, 'L', three(b, [-1.44, 1.04 + br * .02, .32 + sw * 1.6], [-1.3, 2.3, .4], [-1.46, 1.2, -.1]), [-1, -.2, -.5]); K.rot('hook', S(t * 1.9 + i) * .1 - sw, 0, S(t * 1.4) * .06); for (let j = 0; j < 4; j++) K.rot('saus' + j, C(p) * g * .12 + S(t * 2.2 - j * .6) * .05, 0, S(p - j * .5) * g * .1 + S(t * 1.6 - j * .6) * .05);
  };
  // The worm: a wave climbs it, it draws back like a snake, then the whole mouth falls on you.
  out.sandworm = (K, a) => {
    const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = a.id, open = .12 + S(t * 2.3 + i) * .08 + w * .55 - k * .25 + a.hurt * .3; for (let j = 1; j < 11; j++) { const u = j / 10; K.rot('n' + j, S(t * 1.5 - j * .5 + i) * .035 - w * (j < 6 ? .1 : -.12) + k * (j < 7 ? .13 : .02) + a.tired * .07 * u + g * .02 - a.hurt * .06, S(t * .7 + i) * .03, S(t * 1.2 - j * .45 + i) * .05 * u + a.dizzy * S(t * 3 - j * .3) * .06).size('n' + j, 1 + S(t * 3 - j * .8) * .012, 1, 1 + S(t * 3 - j * .8) * .012); }
    for (let j = 0; j < 4; j++) { const an = j / 4 * TAU + .785, o = open + S(t * 3.1 + j * 1.6) * .06; K.rot('lip' + j, C(an) * o, 0, -S(an) * o); } K.size('glow', 1 + w * .5 + S(t * 4) * .06); for (const [b, o] of [['loopA', 0], ['loopB', 2]]) K.move(b, S(t * .6 + o) * .2, S(t * 1.1 + o) * .16, S(t * .8 + o) * .15).rot(b, 0, S(t * .5 + o) * .1, 0);
  };
  // The fish hangs in the water. The lantern swings first, everything else follows.
  out.lanternfish = (K, a) => {
    const { t, g } = a, w = ease(a.w), k = blow(a.hit), i = a.id, sw = t * (1.7 + g * 2.2) + i, up = S(t * 1.2 + i) * .1; K.move('body', 0, up - a.tired * .35, k * .5 - w * .3).rot('body', -w * .22 + k * .2 + a.tired * .2 - a.hurt * .2, S(sw + 1) * .06, S(t * .9 + i) * .05 + a.dizzy * S(t * 3) * .25); K.rot('jaw', .08 + S(t * 1.8 + i) * .05 + w * .62 - k * .1 + a.dizzy * .2 + a.hurt * .3 + a.tired * .2, 0, 0);
    K.rot('t1', 0, S(sw) * .14, 0).rot('t2', 0, S(sw - .7) * .24, 0).rot('t3', 0, S(sw - 1.4) * .34, 0); for (const [s, e] of [['R', 1], ['L', -1]]) K.rot('fin' + s, 0, e * (S(t * 2.6 + i) * .2 + .1), e * (S(t * 2.6 + i - .6) * .3 - w * .5 - .1)).rot('low' + s, 0, 0, e * S(t * 2.2 + i) * .2);
    for (let j = 0; j < 6; j++) K.rot('rod' + j, S(t * 1.6 - j * .5 + i) * .05 + a.tired * .1 - w * .05, 0, S(t * 1.3 - j * .5 + i) * .07); K.size('lamp', 1 + w * .4 + S(t * 3) * .04).rot('lamp', S(t * 1.6 - 3 + i) * .2, 0, S(t * 1.3 - 3 + i) * .24); blink(K, a);
  };
  // Jelly: everything he does wobbles on for a while.
  out.gummygiant = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, b = S(t * 2.2 + i), wob = S(p * 2 - .8) * g * .05 + (a.hit < 1 ? S(a.hit * 34) * (1 - a.hit) * .09 : 0) + a.hurt * S(t * 30) * .06; K.rot('hips', 0, C(p) * g * .12, S(p) * g * .05).size('belly', 1 + b * .015 + wob, 1 - b * .015 - wob, 1 + b * .015 + wob); K.rot('belly', g * .06 - w * .14 + k * .22 + a.tired * .15, 0, S(p) * g * -.06).rot('chest', -w * .12 + k * .2 + a.tired * .14, S(t * .7 + i) * .05, S(t * 1.1 + i) * .03 + a.dizzy * S(t * 3) * .12).rot('head', S(t * 1.4 + i) * .04 + a.tired * .3 - k * .2, S(t * .6 + i) * .16 * (1 - w), S(t * 1.2 + i) * .06 + S(p - 1) * g * .08);
    legsBear(K, a, k); K.rot('jaw', w * .4 + k * .2 + a.hurt * .3, 0, 0).move('jaw', 0, -w * .06, 0); for (const [s, e] of [['R', 1], ['L', -1]]) { hand(K, s, three(a, [e * 1.78 * .8, (1.05 + b * .04 - a.tired * .1) * .8, (.55 + C(p) * -e * g * .35) * .8], [e * 1.05, 3.1, .1], [e * .5, .75, 1.3]), [e, -.2, -.4]); K.rot('ear' + s, S(t * 2 + i + e) * .08 + S(p * 2 - 1.5) * g * .12, 0, S(t * 1.7 + e) * .06); K.face('hand' + s, three(a, 0, -2, .4), 0, 0); }
    K.size('heart', 1 + A(S(t * 2.6)) ** 6 * .3); blink(K, a); for (let j = 0; j < 3; j++) K.move('kid' + j, 0, A(S(t * 2.2 + j * 1.1)) * .05 + A(S(p * 2 + j)) * g * .1 + w * .06, 0).rot('kid' + j, 0, S(t * 1.1 + j * 2) * .5, S(t * 2.2 + j) * .1);
  };
  const legsBear = (K, a, k) => legs(K, a, { step: .4, lift: .22, wide: .03, out: .5, turn: .28, stand: { R: [0, 0, -.05, 0], L: [0, 0, .06 + k * .12, 0] } });
  // He never stands still: a bow of the hat, a twirl of the whip.
  out.ringmaster = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, show = a.flags & 524288 ? 1 : 0, br = S(t * 2.2 + i), pos = S(t * .9 + i) * .5 + .5; body(K, a, { run: .08, lean: k * .25 - w * .16 - show * .12, twist: three(a, .06 + S(t * .8 + i) * .1, -.5, .45), swing: .2, hip: .24, nod: -show * .15 }); legs(K, a, { step: .46, lift: .3, wide: .02, out: .25, turn: .42, low: w * .06 + a.tired * .08, stand: { R: [.02, 0, -.12, .3], L: [-.02, 0, .16, .2] } });
    K.rot('hat', -.03 + S(t * 2.2 + i) * .02 - g * .05 + a.hurt * -.3, 0, S(t * 1.6 + i) * .04).move('hat', 0, a.hurt * .2 + show * .1, 0); K.rot('mouR', 0, 0, S(t * 3 + i) * .06 + w * .3).rot('mouL', 0, 0, S(t * 3 + i + 1) * -.06 - w * .3);
    hand(K, 'R', three(a, [1.0, 1.36 + br * .03 - a.tired * .2 + show * .9, .44 - C(p) * g * .15], [.96, 2.72, -.35], [.3, 1.5, 1.05]), [1, -.4, -.5]); K.face('whip', three(a, .25 - show * 1.2 + S(t * 1.5) * .1, -2.3, .12), three(a, .2, .3, -.15), 0); for (let j = 0; j < 9; j++) K.rot('w' + j, three(a, j < 4 ? .32 : .16 - j * .05, .3, S(a.hit * 14 - j * .7) * .3) + S(t * 2.3 - j * .5) * .06, S(t * 1.9 - j * .6) * .12, 0);
    hand(K, 'L', show ? [-1.05, 2.75, .2] : three(a, [-.92 - pos * .25, 1.42 + pos * .5 - a.tired * .5, .5], [-1.1, 1.9, .5], [-1.05, 1.5, -.2]), [-1, -.6, -.3]); K.face('handL', show ? -2.9 : three(a, -1.6 - pos * .6, -2.2, -.4), 0, -.3); for (const s of ['R', 'L']) stream(K, a, 'tail' + s, 4, { run: .14, wave: .06, speed: 2.4, off: s === 'R' ? 0 : 1 });
  };
  // Clockwork: it moves in ticks, each a little late.
  out.clocktitan = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, n = Math.floor(t * 2), f = ease(clamp((t * 2 - n) * 5)), tick = (n + f) * .5236, jolt = S(clamp((t * 2 - n) * 4) * PI) * .012; body(K, a, { run: .05, lean: k * .3 - w * .12, twist: three(a, 0, -.12, .12), swing: .16, hip: .12 }); K.move('chest', 0, jolt - a.tired * .12, 0); legs(K, a, { step: .5, lift: .26, wide: .03, out: .15, turn: .12, stand: { R: [0, 0, -.05, 0], L: [0, 0, .06, 0] } });
    K.rot('minute', 0, 0, -tick * (1 + w * 0) + a.dizzy * S(t * 9) * 2).rot('hour', 0, 0, -tick / 12 - 1 + a.dizzy * S(t * 5) * 2); K.rot('g0', 0, 0, t * 1.4).rot('g1', 0, 0, -t * 1.1).rot('g2', 0, 0, t * .8).rot('g3', 0, 0, -t * 1.4); K.rot('jaw', w * .4 + k * .3, 0, 0).move('jaw', 0, -w * .08 - A(S(t * 2)) * .02, 0);
    for (const [s, e] of [['R', 1], ['L', -1]]) { const both = a.n % 2 === 0, on = both || e > 0; hand(K, s, on ? three(a, [e * 1.6, 1.42 + jolt - a.tired * .1, .5 + C(p) * -e * g * .3], [e * .95, 4.1, .1], [e * .5, .95, 1.5]) : three(a, [e * 1.6, 1.42, .5 + C(p) * -e * g * .3], [e * 1.5, 2, .7], [e * 1.5, 1.6, -.1]), [e, .1, -.5]); K.face('hand' + s, on ? three(a, .3, -.9, 1.3) : .3, 0, 0); }
  };
  // The bird folds its wings when it walks and throws them wide open before a storm.
  out.stormbird = (K, a) => {
    const { t, g, p } = a, w = ease(a.w), k = blow(a.hit), i = a.id, gale = a.flags & 131072 ? 1 : 0, fl = gale ? S(t * 13) * .75 : 0, open = Math.max(w, gale, k, clamp(a.air)), b = S(t * 2.2 + i), step = S(p); K.move('body', 0, -a.tired * .12 + b * .015, 0).rot('body', -.12 - open * .3 + k * .5 + g * .1 + a.tired * .2 - a.hurt * .25, 0, step * g * .06); K.rot('neck', open * .2 - k * .3 + S(p * 2) * g * .16 + b * .03 + a.tired * .35, S(t * .7 + i) * .3 * (1 - open), 0).rot('head', .1 + open * .1 - S(p * 2) * g * .14 + a.tired * .2 - k * .2, S(t * .7 + i - .5) * .3 * (1 - open), S(t * 1.1 + i) * .08 + a.dizzy * S(t * 3) * .4).rot('jaw', A(S(t * 1.5 + i)) ** 8 * .3 + w * .5 + k * .3, 0, 0).rot('tail', b * .05 + open * .2 + g * S(p * 2) * .06 - .1, 0, step * g * .1); blink(K, a);
    for (const [s, e] of [['R', 1], ['L', -1]]) { K.rot('w1' + s, mix(-.25, 0, open) + k * .2, e * mix(.95, k * -.5, open), e * (mix(-.5, .5 + b * .04, open) + fl - k * .5)).rot('w2' + s, 0, e * mix(.7, 0, open), e * (mix(-.18, .25, open) + (gale ? S(t * 13 - .8) * .5 : b * .03))).rot('w3' + s, 0, e * mix(.55, 0, open), e * (mix(0, .2, open) + (gale ? S(t * 13 - 1.5) * .5 : 0))); }
    legs(K, a, { step: .3, lift: .26, turn: .1, out: .1, stand: { R: [0, 0, 0, 0], L: [0, 0, 0, 0] } });
  };
  // Those that move in their own way when they walk, see slimo-gait.js.
  return out;
})();
