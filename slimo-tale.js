'use strict';
// The tale of the road to the Farlands: how far you have come, and nothing else. It begins when Beethoven has one percent left (slimo-maestro.js), goes on
// in a broken city, on your own ship to Saffra, over a map that opens, and ends where the storm goes aside (slimo-farroad.js). Everybody has a tale of his
// own: what one player has done never changes the city of another. Pure rules, the browser, the Worker and the accounts read this file. Loads before
// slimo-maestro.js. The films: slimo-tale-films.js.
globalThis.SlimoTale = (() => {
  // 0 not begun, 1 the city is broken: find them, 2 all are aboard, 3 safe in Saffra, 4 the sea is on the chart, 5 the storm is open.
  const STEP = { none: 0, strike: 1, aboard: 2, safe: 3, chart: 4, open: 5 }, GROUPS = ['market', 'wall', 'shelter'], HOT = 15 /* metres round the middle where it burns to stand, slimo-ruins.js */, LAST = 1000000 /* what is left of his 100 million when it begins */;
  const S = { open: true };
  const step = raw => Math.max(0, Math.min(5, Math.floor(+raw?.s || 0)));
  // From a save, or from another machine: only what can be. Whoever is aboard was found, whoever is safe was aboard.
  function clean(raw) { const s = step(raw); if (!s) return null; const pick = k => GROUPS.filter(g => Array.isArray(raw[k]) && raw[k].includes(g)), t = { s }; if (s === 1) { const on = pick('on'), found = GROUPS.filter(g => on.includes(g) || pick('found').includes(g)); if (found.length) t.found = found; if (on.length) t.on = on; } if (s === 2) { const safe = pick('safe'); if (safe.length) t.safe = safe; } return t; }
  const broken = raw => step(raw) >= 1; // Until it is built up again, in another tale.
  // One of them comes further. Tells whether something is new.
  function mark(t, what, group) { if (!t || !GROUPS.includes(group)) return false; const need = what === 'safe' ? 2 : 1; if (t.s !== need || !['found', 'on', 'safe'].includes(what)) return false; if (what === 'on' && !t.found?.includes(group)) return false; const l = t[what] ||= []; if (l.includes(group)) return false; l.push(group); if (what === 'on' && l.length === GROUPS.length) { t.s = 2; delete t.found; delete t.on; } else if (what === 'safe' && l.length === GROUPS.length) { t.s = 3; delete t.safe; } return true; }
  return Object.freeze({ STEP, GROUPS, HOT, LAST, S, step, clean, broken, mark });
})();
