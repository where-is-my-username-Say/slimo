'use strict';
// The tale of the road to the Farlands: how far you have come, and nothing else. It begins when Beethoven has one percent left (slimo-maestro.js), goes on
// without the old island, in Saffra, over a map that opens, and ends where the storm goes aside (slimo-farroad.js). Everybody has a tale of his
// own: what one player has done never changes the city of another. Pure rules, the browser, the Worker and the accounts read this file. Loads before
// slimo-maestro.js. The films: slimo-tale-films.js.
globalThis.SlimoTale = (() => {
  // 0 not begun, 3 the island is gone: find out who did it, 4 the sea in the west is on the chart, 5 the storm is open. 1 and 2 were steps of an older tale and mean 3.
  const STEP = { none: 0, gone: 3, chart: 4, open: 5 }, LAST = 1000000 /* what is left of his 100 million when it begins */, S = { open: true };
  const step = raw => { const s = Math.max(0, Math.min(5, Math.floor(+raw?.s || 0))); return s && s < 3 ? 3 : s; }, clean = raw => { const s = step(raw); return s ? { s } : null; };
  const broken = raw => step(raw) >= 3; // Until it is built up again, in another tale.
  return Object.freeze({ STEP, LAST, S, step, clean, broken });
})();
