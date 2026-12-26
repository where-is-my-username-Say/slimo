'use strict';
// How the last boss moves: like a person. On his chair he plays; in the fight he conducts, four beats to a bar, and the song says when
// (slimo-maestro-ui.js). Body: sculpt/make-maestro.mjs. Loads after slimo-tall-moves.js.
(() => {
  const { S, C, PI, mix, ease, legs, hand } = globalThis.SlimoMoveKit, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, at = (a, b, f) => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
  // Down, left, right, up. The hand falls onto the beat and floats away from it.
  const BEATS = [[.20, .98, .44], [-.06, 1.12, .46], [.52, 1.14, .40], [.26, 1.62, .34]], path = b => { const i = Math.floor(b) & 3, f = b - Math.floor(b), p = at(BEATS[i], BEATS[(i + 1) & 3], ease(cl(f * f * 1.15))); return [p[0], p[1] + S(f * PI) * .13 * (i === 3 ? .2 : 1), p[2] + S(f * PI) * .04]; };
  const hair = (K, k, t) => { K.rot('hairT', -.05 * k + S(t * 1.3) * .012, 0, S(t * 1.1) * .012).size('hairT', 1, 1 + k * .05, 1).rot('hairR', 0, 0, -.07 * k + S(t * 1.7) * .01).rot('hairL', 0, 0, .07 * k - S(t * 1.6) * .01); };
  const tails = (K, x, sway) => { for (const [s, e] of [['R', 1], ['L', -1]]) K.rot('tail1' + s, x, 0, e * .02 + sway * .5).rot('tail2' + s, x * .8, 0, sway * .6).rot('tail3' + s, x * .7, 0, sway * .7); };
  const maestro = (K, a) => {
    if (a.act && globalThis.SlimoActs) { // In the films a real man moves him (slimo-acts.js). His own: eyes, breath, hair, coat.
      const { t } = a, look = a.up || 0, br = S(t * 1.5), was = K.act0, turn1 = a.act[4], sway = was === undefined ? 0 : Math.max(-.5, Math.min(.5, (turn1 - was) * 6)); K.act0 = turn1; SlimoActs.play(K, 'maestro', a.act, { nod: -look * .50, look: a.aside || 0 }); K.rot('chest', br * .012 - look * .10, 0, 0).move('brows', 0, look * .004 - .001, 0).rot('jaw', look * .10, 0, 0); hair(K, .25 + look * .5, t); tails(K, Math.max(-.2, -a.act[3]) + Math.max(0, -a.act[1]) * .8, sway + S(t * 1.7) * .02); K.rot('gripR', .2, 0, 0); return; }
    const U = globalThis.SlimoMaestroUI, B = U?.beat?.() ?? null, { t, g } = a, tired = ease(cl(a.tired)), br = S(t * 1.5);
    if (B === null && !a.film) { // On the chair, at the piano. The left hand holds, the right hand goes round in threes.
      K.move('hips', 0, -.40, 0).rot('hips', .02, 0, 0).rot('spine', .10 + br * .010 + S(t * .42) * .03, S(t * .31) * .04, S(t * .42) * .025).rot('chest', .10 + br * .012, 0, 0).rot('head', .24 + S(t * .42 + .6) * .06, S(t * .31 + .4) * .07, S(t * .42) * .04);
      for (const [s, e] of [['R', 1], ['L', -1]]) K.reach('thigh' + s, 'shin' + s, 'foot' + s, [e * .12, .085, .40], [e * .18, .5, 1]).face('foot' + s, s === 'R' ? -.10 - Math.max(0, S(t * 1.16)) * .06 : 0, e * .16, 0);
      const n = t * 2.7, k = Math.floor(n) % 3, f = n - Math.floor(n), tap = Math.max(0, S(f * PI)); hand(K, 'R', [.16 + k * .055 + S(t * .29) * .07, .735 + tap * .018, .46], [.8, -.5, -.6]); hand(K, 'L', [-.28 + S(t * .145) * .05, .735 + Math.max(0, S(t * .58)) ** 6 * .05, .46], [-.8, -.5, -.6]); K.rot('gripR', .35 - tap * .15, 0, 0).rot('gripL', .3, 0, 0); hair(K, 0, t); tails(K, .55, 0); return;
    }
    const b = B === null ? t * 2 : B < 0 ? 3.99 + Math.max(-1, B * .25) * 0 : B, f = b - Math.floor(b), hit = Math.exp(-f * 5.5), bar = Math.floor(b) & 3, first = bar === 0 ? 1 : .45, hush = a.film ? a.hush || 0 : U?.hush || 0, big = U?.dum || 0, up = ease(cl(hush)), wait = B !== null && B < 0 ? 1 : 0, live = (1 - tired) * (1 - up) * (1 - wait);
    // The whole man goes into the beat: knees, back, hair.
    legs(K, a, { step: .30, lift: .09, wide: .02, out: .05, turn: .10, low: .012 + hit * .035 * first * live + tired * .03, stand: { R: [.03, 0, .06, .12], L: [-.03, 0, -.05, .14] } });
    const sway = S(b * PI / 2 + .6) * .05 * live, lean = .05 + hit * .10 * first * live - up * .10 + tired * 1.02 + big * .16 - a.hurt * .10; K.rot('hips', tired * .18, sway * .6, 0).rot('spine', lean * .55 + br * .008, sway, sway * .3).rot('chest', lean * .45 + br * .012, sway * .8, 0).rot('head', -lean * .62 + tired * .20 + hit * .10 * live - up * .06, -sway * 1.4 + S(b * .4) * .06 * live, hit * .05 * live * (bar % 2 ? 1 : -1));
    let R = path(b), L = path(b + .04); L = [-L[0] * .9 - .04, L[1] * .96 - .02, L[2] * .96]; const calm = [.40, .92, .10], wide = [.74, 1.66 + S(t * 2) * .01, .20], fist = [.34, 1.30, .50];
    R = at(R, [calm[0], calm[1], calm[2]], wait); L = at(L, [-calm[0], calm[1], calm[2]], wait); L = at(L, [-fist[0], fist[1] + hit * -.10, fist[2]], cl(live * (S(b * PI / 8) > .3 ? .85 : 0))); R = at(R, wide, up * (1 - big)); L = at(L, [-wide[0], wide[1], wide[2]], up * (1 - big)); R = at(R, [.30, .96, .56], cl(big)); L = at(L, [-.30, .96, .56], cl(big)); R = at(R, [.24, .80, .46], tired); L = at(L, [-.42, .62, .10], tired); hand(K, 'R', R, [.9, -.35 + up * .5, -.45]); hand(K, 'L', L, [-.9, -.35 + up * .5, -.45]);
    K.rot('handR', -1.15 * (1 - tired) + hit * .55 * live - up * .4, 0, .15).rot('handL', -.75 * (1 - tired) + hit * .3 * live - up * .5, 0, -.1).rot('gripL', 0, 0, .25 * live); K.rot('brows', 0, 0, 0).move('brows', 0, -.0022 * hit * live - .001 + up * .003, 0); K.rot('jaw', big * .22 + hit * .015 * live, 0, 0); hair(K, hit * live * first + big, t); tails(K, g * .22 + hit * .12 * live + tired * -.55, sway * .8 + S(t * 2.2) * .02);
  };
  Object.assign(globalThis.SlimoMoves ||= {}, { maestro });
})();
