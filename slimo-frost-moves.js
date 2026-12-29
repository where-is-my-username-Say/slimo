'use strict';
// How the Snow Elves move (bodies: sculpt/make-frost.mjs). People stroll in heavy coats, stop, look, point and talk with their hands. Soldiers march in step,
// stand on guard, turn their head after you, raise the rifle. a: t time, id, p the way walked (radians of a step), g how fast he goes (0 to 1), do, k, look.
globalThis.SlimoFrostMoves = (() => {
  const M = globalThis.SlimoMoves; if (!M) return null; const S = Math.sin, C = Math.cos, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, at3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], ease = k => k * k * (3 - 2 * k);
  const PEOPLE = ['frost-lady', 'frost-dame', 'frost-gent', 'frost-smith', 'frost-kid'], ARMY = ['frost-soldier', 'frost-officer'];
  const hand = (K, s, to, pole = [s === 'R' ? .6 : -.6, -.8, -.5]) => K.reach('arm' + s, 'fore' + s, 'hand' + s, to, pole);
  // One step: the weight goes over the standing foot, the coat follows a little later. stiff: the parade step of the army.
  function legs(K, a, stiff) {
    const g = cl(a.g || 0), p = a.p || 0, u = S(p), v = C(p), up = Math.abs(v); K.move('hips', u * .022 * g, (up - .62) * .050 * g, 0).rot('hips', (stiff ? .02 : .05) * g, u * .07 * g, -u * (stiff ? .015 : .035) * g).rot('chest', stiff ? -.03 * g : .02 * g, -u * .12 * g, u * .025 * g);
    for (const [s, e] of [['R', 1], ['L', -1]]) { const q = S(p + (e > 0 ? 0 : Math.PI)), lift = Math.max(0, C(p + (e > 0 ? 0 : Math.PI))); K.move('foot' + s, 0, lift * (stiff ? .13 : .09) * g, q * (stiff ? .30 : .24) * g).rot('foot' + s, (-lift * .35 + Math.max(0, -q) * .5) * g, 0, 0); }
    // The coat: the front opens for the foot that comes, the back trails. Wind moves it even when he stands.
    const w = S((a.t || 0) * 1.7 + (a.id || 0)) * .03, late = S(p - .7); K.rot('skirt0', -(.10 + Math.abs(late) * .15) * g + w, 0, 0).rot('skirt2', (.08 + Math.abs(late) * .13) * g + w, 0, 0).rot('skirt1', 0, 0, (.05 + late * .06) * g + w).rot('skirt3', 0, 0, (-.05 + late * .06) * g + w);
    K.rot('hair0', -.10 * g + w * 1.4 - up * .05 * g, 0, u * .06 * g + w).rot('hair1', -.14 * g + w * 2, 0, late * .10 * g + w * 1.6);
  }
  function breath(K, a) { const b = S((a.t || 0) * 1.5 + (a.id || 0) * 1.7); K.size('chest', 1 + b * .008, 1 + b * .006, 1 + b * .014).move('chest', 0, b * .004, 0); }
  function gaze(K, a) { const n = a.id || 0, t = a.t || 0, idle = 1 - cl(a.g || 0), look = a.look ?? S(t * .33 + n * 2.1) * S(t * .21 + n) * .7 * idle; K.rot('head', (a.nod || 0) + S(t * .47 + n) * .04, cl(look, -1.1, 1.1) * .72, S(t * .29 + n) * .05 * idle).rot('chest', 0, cl(look, -1.1, 1.1) * .22, 0); const b = (t * .29 + n * .37) % 1; if (b < .035) K.size('eyes', 1, .12, 1); }
  const DO = {
    talk: (K, a, k) => { const u = (a.t || 0) * 2.1 + (a.id || 0) * 3; hand(K, 'R', at3([.45, .93, .08], [.40 + S(u * 1.1) * .10, 1.26 + S(u * 1.7) * .11, .36 + C(u * 1.3) * .07], k)); K.rot('head', S(u * 1.9) * .05 * k, 0, S(u * .8) * .05 * k); },
    listen: (K, a, k) => { const u = (a.t || 0) * 1.3 + (a.id || 0); K.rot('head', Math.max(0, S(u * 1.4)) * .10 * k, 0, .07 * S(u * .4) * k); },
    look: (K, a, k) => { const u = (a.t || 0) * .5 + (a.id || 0); K.rot('chest', .10 * k, 0, 0).rot('head', .10 * k, S(u) * .35 * k, 0); if (S(u * 1.3) > .45) hand(K, 'R', at3([.45, .93, .08], [.26, 1.34, .52], k * cl((S(u * 1.3) - .45) * 5))); },
    buy: (K, a, k) => { const u = ((a.t || 0) * .23 + (a.id || 0) * .31) % 1, r = u < .5 ? ease(cl(u * 4)) * (1 - ease(cl(u * 4 - 1.2))) : 0; K.rot('chest', (.05 + r * .16) * k, 0, 0); hand(K, 'R', at3([.45, .93, .08], [.24, 1.18 + r * .08, .34 + r * .32], k)); },
    wave: (K, a, k) => { hand(K, 'R', at3([.45, .93, .08], [.52, 1.86, .16 + S((a.t || 0) * 9) * .10], k)); },
    warm: (K, a, k) => { const u = S((a.t || 0) * 11) * .018; hand(K, 'R', at3([.45, .93, .08], [.055 + u, 1.30, .34], k)); hand(K, 'L', at3([-.45, .93, .08], [-.055 - u, 1.30, .34], k)); K.rot('chest', .07 * k, 0, 0).rot('head', .12 * k, 0, 0); },
    cheer: (K, a, k) => { const u = (a.t || 0) * 10 + (a.id || 0); for (const [s, e] of [['R', 1], ['L', -1]]) hand(K, s, at3([e * .45, .93, .08], [e * .40, 1.90 + S(u + e) * .06, .16], k)); K.move('hips', 0, Math.abs(S(u * .5)) * .05 * k, 0); },
    flee: (K, a, k) => { const u = (a.t || 0) * 13 + (a.id || 0); for (const [s, e] of [['R', 1], ['L', -1]]) hand(K, s, at3([e * .45, .93, .08], [e * .30, 1.78 + S(u + e) * .07, .26], k)); K.rot('chest', .16 * k, 0, 0); }
  };
  const carries = { 'frost-lady': 1, 'frost-dame': 1 };
  for (const kind of PEOPLE) M[kind] = (K, a) => { const kid = kind === 'frost-kid', g = cl(a.g || 0), p = a.p || 0; legs(K, a, false); breath(K, a); gaze(K, a); if (kid) K.move('root', 0, Math.abs(S(p)) * .07 * g, 0); const sw = kid ? .34 : .22; hand(K, 'R', [.45, .94 + Math.abs(S(p)) * .03 * g, .08 + S(p + Math.PI) * sw * g]); if (carries[kind]) { hand(K, 'L', [-.43, .92, .10 + S(p) * .06 * g]); K.rot('bag', S(p - .5) * .12 * g, 0, S(p) * .04 * g); } else hand(K, 'L', [-.45, .94 + Math.abs(S(p)) * .03 * g, .08 + S(p) * sw * g]); const k = ease(cl(a.k ?? 0)); if (a.do && k > .01) DO[a.do]?.(K, a, k); };
  // The army. aim: 0 rifle on the shoulder, 1 at the cheek. port: 0 to 1, held across the chest, when something is not right.
  M['frost-soldier'] = (K, a) => { const g = cl(a.g || 0), p = a.p || 0, shot = a.hit < 1 ? (1 - a.hit) ** 2 : 0, aim = ease(cl(a.aim ?? Math.max(a.w || 0, a.hit < 1 ? 1 : 0, a.come && !a.empty ? .0 : 0))), port = ease(cl(a.port || 0)) * (1 - aim), kick = Math.max(shot, a.kick || 0); legs(K, a, true); breath(K, a); gaze(K, a);
    K.rot('chest', aim * .06 - kick * .10, -aim * .42, 0).rot('head', 0, aim * .40, 0); hand(K, 'R', at3(at3([.36, 1.02, .16], [.22, 1.12, .26], port), [.17, 1.50, .20 - kick * .10], aim), [.8, -.7, -.3]); K.rot('gun', mix(mix(-.12, .05, port), 1.50, aim), 0, mix(mix(.12, .75, port), 0, aim));
    if (aim > .02 || port > .02) hand(K, 'L', at3(at3([-.45, .94, .08 + S(p) * .30 * g], [-.12, 1.36, .30], port), [.02, 1.47, .58 - kick * .10], Math.max(aim, port > aim ? port : aim) === aim ? aim : port), [-.7, -.8, -.1]); else hand(K, 'L', [-.43 + Math.max(0, S(p)) * .16 * g, .94 + Math.max(0, S(p)) * .22 * g, .06 + S(p) * .34 * g]); };
  M['frost-officer'] = (K, a) => { const g = cl(a.g || 0), p = a.p || 0, point = ease(cl(a.aim ?? Math.max(a.w || 0, a.hit < 1 ? 1 - a.hit : 0))); legs(K, a, true); breath(K, a); gaze(K, a); hand(K, 'R', at3([.46, .95, .10 + S(p + Math.PI) * .10 * g], [.40, 1.56, .52], point)); K.rot('gun', mix(-.16, 1.2, point) + S(p) * .06 * g, 0, .05); hand(K, 'L', at3([-.44, .95, .06 + S(p) * .26 * g], [-.16, 1.05, -.22], 1 - g)); };
  M['frost-coat'] = (K, a) => { const b = S((a.t || 0) * 2.2 + (a.id || 0)) * .02, g = cl(a.g || 0); if (a.bare) K.size('hat', .01, .01, .01); if (a.open) K.size('mask', .01, .01, .01); K.move('hat', 0, b * .6 + Math.abs(S(a.p || 0)) * .03 * g, 0).rot('hat', -.05 * g, 0, S((a.p || 0)) * .03 * g).rot('flapR', 0, 0, b * 2 + g * .10).rot('flapL', 0, 0, -b * 2 - g * .10); };
  return { PEOPLE, ARMY, DO };
})();
