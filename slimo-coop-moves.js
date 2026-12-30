'use strict';
// The few things in your yard that move, and what lost chickens are caught in. Bodies: sculpt/make-coop.mjs. Loads after slimo-models.js.
if (globalThis.SlimoMoves) { const M = globalThis.SlimoMoves, S = Math.sin, still = () => {};
  for (const k of ['yard-base', 'yard-cup', 'deco-bench', 'deco-statue', 'deco-table', 'deco-sign', 'lost-raft']) M[k] = still;
  // level 1 to 3; new: 0 to 1 while a part is being built.
  M['yard-coop'] = (K, a) => { const n = a.level || 1, v = k => { k = Math.max(.001, Math.min(1, k)); return k < 1 && k > .01 ? k * (1 + S(k * Math.PI) * .25) : k; }, w = v(n > 1 ? n === 2 ? a.fresh ?? 1 : 1 : 0), t = v(n > 2 ? a.fresh ?? 1 : 0); K.size('wing', w, w, w).size('tower', t, t, t).rot('cock', 0, S(a.t * .4) * .8 + S(a.t * 1.7) * .12, 0); };
  M['yard-plants'] = (K, a) => { const g = Math.max(.001, a.grow || 0); for (const b of ['a', 'b', 'c']) { const k = b === (a.what || 'a') ? g : .001; K.size(b, k < .01 ? .001 : .55 + k * .45, k, k < .01 ? .001 : .55 + k * .45).rot(b, S(a.t * 1.3 + (a.id || 0)) * .012, 0, S(a.t * 1.7) * .012); } };
  M['deco-lantern'] = (K, a) => K.rot('lamp', S(a.t * 1.1) * .05, 0, S(a.t * 1.4) * .06);
  M['deco-mill'] = (K, a) => K.rot('sails', 0, 0, a.t * .8);
  M['deco-well'] = (K, a) => K.rot('pail', S(a.t * 1.2) * .04, 0, S(a.t * .9) * .05);
  M['deco-tree'] = (K, a) => K.rot('crown', S(a.t * .9) * .012, 0, S(a.t * 1.2) * .014);
  M['lost-cage'] = (K, a) => K.rot('lid', (a.open || 0) * 1.9, 0, 0).move('root', S(a.t * 40) * (a.shake || 0) * .05, 0, 0);
  M['lost-branch'] = (K, a) => K.rot('root', S(a.t * 32) * (a.shake || 0) * .07, 0, 0);
  M['lost-ice'] = (K, a) => K.move('root', S(a.t * 45) * (a.shake || 0) * .05, 0, 0);
}
