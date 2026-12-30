'use strict';
// What moves on the hollow hills and what stands before them. Bodies: sculpt/make-barrow.mjs. Loads after slimo-models.js.
{
  const S = Math.sin, M = globalThis.SlimoMoves ||= {}, cl = v => Math.max(0, Math.min(1, v)), door = (K, a) => { const o = cl(a.open || 0); K.move('door', o > 0 && o < 1 ? S(a.t * 50) * .02 : 0, -3.05 * o * o * (3 - 2 * o), 0); };
  M['bar-a'] = M['bar-b'] = door;
  // It sleeps: the lids are down and it breathes. eye 0 to 1 opens them, laugh shakes it.
  M['bar-c'] = (K, a) => { door(K, a); const e = cl(a.eye || 0), l = a.laugh || 0; K.size('lids', 1, 1 - e * .88, 1).move('lids', 0, e * .27, 0).size('mouth', 1 + l * .15, (1 + S(a.t * 1.5) * .18) * (1 + l * (1 + S(a.t * 26) * .6)), 1).move('door', 0, l * Math.abs(S(a.t * 22)) * .05, 0); };
  M['bar-plate'] = (K, a) => { K.move('top', 0, -.20 * cl(a.down || 0), 0); };
  M['bar-lamp'] = (K, a) => { for (let i = 1; i < 4; i++) if (i !== (a.n || 1)) K.size('n' + i, .001); const l = cl(a.lit || 0), f = l ? l * (1 + S(a.t * 9 + a.id) * .06) : .001; K.size('light', f, f * (1 + S(a.t * 13) * .05), f); };
  M['left-camp'] = (K, a) => { K.rot('flap', S(a.t * 1.4) * .10 + .08, 0, S(a.t * 2.3) * .03); };
  M['bar-rock'] = () => {}; for (const k of ['coin', 'compass', 'ticket', 'button', 'globe', 'drawing']) M['relic-' + k] = (K, a) => { if (k === 'compass') K.rot('needle', 0, (a.sea || 0) + S(a.t * 2.2) * .12 + S(a.t * 5.1) * .05, 0); };
}
