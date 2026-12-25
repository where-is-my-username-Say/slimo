'use strict';
// Gifts from the owner of the game to a player: what may be given, and how it goes into a save. Rules only, no drawing: the browser
// and the account server both run this file. Who may give is decided on the server alone (accounts.mjs). Loads after slimo-fleet.js.
globalThis.SlimoGifts = (() => {
  const GEAR = globalThis.SlimoGear, FLEET = globalThis.SlimoFleet, TOP = 120, MOST = { coins: 100000000, cores: 9999, levels: TOP - 1 }, whole = (v, a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)))), num = n => n.toLocaleString('en');
  const KINDS = { coins: 'Gold', cores: 'Fusion cores', levels: 'Levels', item: 'Items', ship: 'Ship' };
  // Anything in, a gift that is allowed out, or null.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !Object.hasOwn(KINDS, String(raw.k))) return null; const k = raw.k;
    if (MOST[k]) return Number.isFinite(Number(raw.n)) && Number(raw.n) >= 1 ? { k, n: whole(raw.n, 1, MOST[k]) } : null;
    if (k === 'ship') return Number.isInteger(raw.s) && raw.s >= 1 && raw.s < FLEET.sizes.length ? { k, s: raw.s } : null;
    if (Array.isArray(raw.items)) { const all = raw.items.slice(0, 8).map(i => GEAR.clean(i)).filter(Boolean); return all.length ? { k, items: all } : null; } // several at once, such as a whole set
    const it = GEAR.clean(raw.item); return it ? { k, item: it } : null;
  }
  // A thing as strong as it can be for its level: the level it asks for, and as many extra lines as its rarity holds.
  function item(b, r, u) { const base = GEAR.bases[b]; return base ? GEAR.clean({ b, r, u, l: Math.max(base.minLevel || 1, Math.min(TOP, base.tier * 5)), a: Object.keys(GEAR.affixes).sort(() => Math.random() - .5), p: GEAR.perkIds[Math.floor(Math.random() * GEAR.perkIds.length)] }) : null; }
  const sets = {}; for (const b of GEAR.baseIds) if (GEAR.bases[b].set) (sets[GEAR.bases[b].set] ||= []).push(b);
  const setOf = g => g.items?.length > 1 && g.items.every(i => GEAR.bases[i.b].set && GEAR.bases[i.b].set === GEAR.bases[g.items[0].b].set) ? GEAR.sets[GEAR.bases[g.items[0].b].set].name : '';
  const name = g => g.items ? (setOf(g) ? 'the ' + setOf(g).replace(/^the /i, '') + ' set (' : '(') + g.items.length + ' items)' : g.k === 'item' ? GEAR.rarities[g.item.r].name + ' ' + GEAR.bases[g.item.b].name + (g.item.u ? ' +' + g.item.u : '') : g.k === 'ship' ? FLEET.sizes[g.s].name : g.k === 'levels' ? num(g.n) + (g.n === 1 ? ' level' : ' levels') : g.k === 'cores' ? num(g.n) + (g.n === 1 ? ' fusion core' : ' fusion cores') : num(g.n) + ' gold';
  // Puts it into a save. Things for the bag are handed over by the page itself, which knows what to do with a full one.
  function apply(save, g) {
    const w = save.world; if (g.k === 'coins') save.coins = Math.min(1e9, save.coins + g.n); else if (g.k === 'cores') w.cores = Math.min(9999, (w.cores || 0) + g.n); else if (g.k === 'levels') { w.level = Math.min(TOP, w.level + g.n); w.xp = 0; }
    else if (g.k === 'ship') { const f = FLEET.clean(w.ship), had = f.own.includes(g.s); if (!had) f.own = [...f.own, g.s].sort((a, b) => a - b); w.ship = FLEET.clean({ ...(w.ship || {}), ...f, own: f.own }); return !had; } return true;
  }
  return Object.freeze({ KINDS, MOST, sets, clean, item, name, apply });
})();
