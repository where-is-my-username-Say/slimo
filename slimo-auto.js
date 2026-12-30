'use strict';
// Auto skills. Four places that open at level 20, 40, 60 and 80 and cost three skill points each. You put a skill you have learned into
// one, and while you fight it is used by itself, again and again as soon as it has recharged. The rules only: slimo-realm.js casts them,
// Once all four are open nothing has to be chosen any more: every skill you have learned is used, except those you switched off (noauto).
// slimo-tree-ui.js and slimo-land.js show them. A list of four: null is not bought, '' is bought and empty, else the skill. Loads before slimo-realm.js.
globalThis.SlimoAuto = (() => {
  const LEVELS = Object.freeze([20, 40, 60, 80]), COST = 3, NAMES = ['I', 'II', 'III', 'IV'];
  // may(id): is that a skill this hero can use? Without it only the form is checked, for saves.
  function clean(raw, level, may) { const seen = new Set(), out = LEVELS.map((need, i) => { const v = Array.isArray(raw) ? raw[i] : null; if (typeof v !== 'string' || !(level >= need)) return null; if (!/^[a-z]{2,16}$/.test(v) || seen.has(v) || may && !may(v)) return ''; seen.add(v); return v; }); return out.some(v => v !== null) ? out : null; }
  const owned = auto => (auto || []).filter(v => typeof v === 'string').length, spent = auto => owned(auto) * COST;
  // Which one is next? ready(id): it can be used now. Those further up come first.
  const next = (auto, ready) => (auto || []).find(id => id && ready(id)) || '';
  // All four open: everything is automatic. off: the skills this hero does not want to be used.
  const all = auto => owned(auto) === LEVELS.length, cleanOff = (raw, may) => Array.isArray(raw) ? [...new Set(raw.filter(v => typeof v === 'string' && /^[a-z0-9]{2,16}$/.test(v) && (!may || may(v))))].slice(0, 80) : [];
  // What is used, in this order: what stands in the four places, then the rest, the rare big ones first.
  function list(hero, skills) { const auto = (hero.auto || []).filter(Boolean); if (!all(hero.auto)) return auto; const off = new Set(hero.noauto || []); return [...new Set([...auto, ...Object.keys(hero.skills || {}).filter(id => hero.skills[id] > 0 && skills[id]?.cooldown > 0).sort((a, b) => skills[b].cooldown - skills[a].cooldown || (a < b ? -1 : 1))])].filter(id => !off.has(id)); }
  return Object.freeze({ all, cleanOff, list, LEVELS, COST, NAMES, clean, owned, spent, next });
})();
