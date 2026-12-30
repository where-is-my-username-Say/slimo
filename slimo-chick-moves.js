'use strict';
// How Pip moves, at every age. Body: sculpt/make-chick.mjs. What she does: slimo-chick.js. Loads after slimo-models.js.
// t seconds, g how much she walks, p the step, nod to the ground, sleep, fear, joy, cry, air, ride: sits on a head, look to the side.
if (globalThis.SlimoMoves) { const S = Math.sin, C = Math.cos, PI = Math.PI, A = Math.abs, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const pip = age => (K, a) => {
    const t = a.t + (a.id || 0) * 1.7, g = a.g || 0, p = a.p || 0, nod = a.nod || 0, sl = a.sleep || 0, fear = a.fear || 0, joy = a.joy || 0, air = a.air || 0, sit = Math.max(sl, a.ride || 0), leg = age ? .15 : .06, br = S(t * 2.4) * .014 * (1 - g), pk = nod * (.7 + .3 * S(t * 17)), shake = fear * S(t * 42) * .012, flap = Math.max(air, joy * .9);
    K.move('root', shake, 0, 0).move('body', 0, A(S(p)) * g * .035 - sit * leg - pk * .02 - fear * .02, 0).rot('body', pk * .62 + g * .10 - air * .25, S(p) * g * .08, S(p) * g * (age ? .07 : .14)).size('body', 1 + br + fear * .05 + sl * .04, 1 - br - fear * .07 - sl * .05, 1 + br + sl * .03);
    const beat = clamp(((p / PI + .2) % 1 + 1) % 1), jerk = (beat < .55 ? beat / .55 : (1 - beat) / .45) * g; K.rot('head', pk * .75 - g * .10 + jerk * .16 + sl * .62 + fear * .24 - (a.cry ? .32 : 0) - joy * .18, (a.look || 0) * (1 - sl) + sl * .55 + fear * S(t * 5) * .30, S(t * .8) * .07 * (1 - g) + (a.tilt || 0)).move('head', 0, -sl * .05 - fear * .05, jerk * .035);
    const blink = (t * .29) % 1 < .035 ? .1 : 1; K.size('eyes', 1 + fear * .12, clamp((1 + fear * .16) * blink * (1 - sl * .93) * (1 - joy * .45), .06, 2), 1); const cl = a.cry ? clamp(.35 + S(t * 15) * .65) : 0; K.rot('jaw', cl * .60, 0, 0).rot('beak', -cl * .18, 0, 0);
    for (const [s, e] of [['R', 1], ['L', -1]]) { const u = p + (e > 0 ? 0 : PI), b = S(t * 34 + e * .2); K.rot('wing' + s, -flap * .2 + S(p + 1) * g * .08, e * flap * -.2, e * (flap * (1.15 + b * .8) + g * .10 * A(S(p)) + sl * .02 - fear * .04)); K.rot('leg' + s, S(u) * g * .72 * (1 - sit) + air * .5 - sit * 1.1, 0, 0).move('leg' + s, 0, Math.max(0, C(u)) * g * .05 - sit * (leg - .02), sit * .05).rot('foot' + s, -S(u) * g * .5 + Math.max(0, C(u)) * g * .6 + sit * 1.1, 0, 0); }
    K.rot('tail', pk * -.3 + S(t * 2.2) * .05 - flap * .2 + joy * S(t * 20) * .12, S(p) * g * .16 + joy * S(t * 17) * .3, 0); if (a.out) a.out.head = K.where(K.id('head'));
  };
  ['chick-a', 'chick-b', 'chick-c', 'chick-d'].forEach((k, i) => { globalThis.SlimoMoves[k] = pip(i); });
}
