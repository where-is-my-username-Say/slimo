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
    const g = a.g, step = o.step ?? .44, lift = o.lift ?? .24, low = o.low || 0; K.move('hips', 0, -low - (o.dip || 0), 0);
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
  // Those that move in their own way when they walk, see slimo-gait.js.
  return out;
})();
