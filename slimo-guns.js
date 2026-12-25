'use strict';
// Cannons you can merge: five kinds, seven steps. Two that are the same become one that is better. Pure rules, the browser and the Worker
// both run this file. How they look and the page for them: slimo-guns-ui.js. What a shot does: slimo-fleet.js. Loads before slimo-fleet.js.
globalThis.SlimoGuns = (() => {
  // One number is one cannon: kind × 10 + step. 0 is an empty place.
  const MAX = 7, CELLS = 20, SLOTS = [0, 1, 2, 3, 4, 4, 4, 4], kinds = [
    { id: 'iron', name: 'Iron', color: 0x5c616c, ball: 0x1c1e24, text: 'Hits harder than all the others.' },
    { id: 'ember', name: 'Ember', color: 0xe8562c, ball: 0xff7a2c, text: 'What it hits goes on burning, even in water.' },
    { id: 'frost', name: 'Frost', color: 0x8fd8f0, ball: 0xb8f0ff, text: 'Slows them down. From step 5 on small ones freeze.' },
    { id: 'storm', name: 'Storm', color: 0x8a6cf0, ball: 0xc8b0ff, text: 'Jumps on to others that swim nearby.' },
    { id: 'bell', name: 'Bell', color: 0xf0b83c, ball: 0xffd45c, text: 'So loud that they forget what they wanted.' }
  ], steps = ['', 'Small', 'Good', 'Heavy', 'Royal', 'Ancient', 'Giant', 'Last'];
  const kind = c => Math.floor(c / 10), step = c => c % 10, code = (k, t) => k * 10 + t, real = c => Number.isInteger(c) && c > 0 && kind(c) < kinds.length && step(c) >= 1 && step(c) <= MAX, name = c => steps[step(c)] + ' ' + kinds[kind(c)].name + ' Cannon';
  const merge = (a, b) => real(a) && a === b && step(a) < MAX ? a + 1 : 0, list = (raw, n) => Array.from({ length: n }, (_, i) => Array.isArray(raw) && real(raw[i]) ? raw[i] : 0);
  // power: how much more than a plain cannon. The rest is what the kind does.
  const does = c => { const k = kind(c), t = step(c); return real(c) ? { power: +(1 + t * (k ? .12 : .17)).toFixed(2), burn: k === 1 ? +(.10 + t * .025).toFixed(3) : 0, slow: k === 2 ? +(1.4 + t * .3).toFixed(2) : 0, freeze: k === 2 && t >= 5 ? .5 + (t - 5) * .25 : 0, jumps: k === 3 ? 1 + Math.floor(t / 3) : 0, stun: k === 4 ? +(.4 + t * .1).toFixed(2) : 0 } : { power: 1, burn: 0, slow: 0, freeze: 0, jumps: 0, stun: 0 }; };
  const start = level => level >= 75 ? 3 : level >= 50 ? 2 : 1, price = level => Math.round((250 + level * 26) * 2 ** (start(level) - 1) / 50) * 50, melt = c => real(c) ? Math.round(110 * 2 ** (step(c) - 1)) : 0, any = (level, r) => code(Math.floor(r * kinds.length) % kinds.length, start(level));
  // What sinks can leave a cannon behind. r1: is there one, r2: which.
  const drop = (m, level, r1, r2) => r1 < (m.rank === 'boss' ? 1 : m.rank === 'elite' ? .4 : .11) ? Math.min(MAX - 2, step(any(level, r2)) + (m.rank === 'boss' ? 2 : m.rank === 'elite' ? 1 : 0)) + kind(any(level, r2)) * 10 : 0;
  return Object.freeze({ MAX, CELLS, SLOTS, kinds, steps, kind, step, code, real, name, merge, list, does, start, price, melt, any, drop });
})();
