'use strict';
// The list for teleporting: every place, friends first. It opens from the map and from the menu, over the map, so the world stands still behind it.
// What can be reached is told by the marks of the map itself (slimo-atlas.js), so both always agree. Rules: slimo-teleport.js. Loads after slimo-quiet.js.
globalThis.SlimoTeleportUI = (() => {
  const A = globalThis.SlimoAtlas, L = () => globalThis.SlimoLand, W = globalThis.SlimoWorld, FZ = globalThis.SlimoFarzone, GI = globalThis.SlimoGiant; let sheet = null;
  const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }, button = (cls, text, run) => { const b = el('button', 'plain ' + cls, text); b.type = 'button'; b.onclick = run; return b; };
  const hero = () => globalThis.SlimoSave.get().world, can = s => L().canTravel(s.travel) || (hero().isles || []).includes(s.travel);
  // Which heading a place stands under.
  const land = s => FZ?.zone(s.go.x) ? 'The Farlands' : s.travel === 'town' || s.travel === 'castle' || W.zones.some(q => q.id === s.travel) ? 'Home' : 'Islands';
  function places() { const seen = new Set(), out = { 'The Farlands': [], Home: [], Islands: [] }; for (const s of A.spots) if (s.travel && !seen.has(s.travel) && s.id !== 'goal') { seen.add(s.travel); out[land(s)].push(s); } if (FZ?.may(hero())) for (const id of FZ.IDS) if (!seen.has('fz' + id)) { const [name, X, Z] = FZ.PLACE[id]; const war = globalThis.SlimoWinter?.byId(id); out['The Farlands'].push({ travel: 'fz' + id, name, sub: war ? 'Level ' + war.level : '', go: FZ.world(X, Z) }); } return out; }
  function go(id) { shut(); A.close(); L().travel(id); }
  function row(name, sub, ok, run) { const b = button('tele-row', '', run), t = el('span', 'tele-name', name); b.append(t); if (sub) b.append(el('span', 'tele-sub', sub)); b.disabled = !ok; return b; }
  const needs = s => { const q = globalThis.SlimoWinter?.byId(String(s.travel).slice(2)); return q ? 'From level ' + q.level : 'Go there once first'; };
  function fill(box) {
    box.replaceChildren(); const part = (title, rows) => { if (!rows.length) return; box.append(el('h3', '', title)); const g = el('div', 'tele-grid'); g.append(...rows); box.append(g); }, order = Object.entries(places());
    part('Friends', [...publicRoom.roster.entries()].filter(([id]) => id !== publicRoom.id).map(([id, q]) => row(q.name, 'Stand beside your friend', true, () => go('p' + id))));
    if (FZ?.zone(state.p[0].x) === false) order.sort((a, b) => (a[0] === 'The Farlands') - (b[0] === 'The Farlands'));
    for (const [title, list] of order) part(title, list.sort((a, b) => can(b) - can(a)).map(s => row(s.full || s.name, can(s) ? s.sub || '' : needs(s), can(s), () => go(s.travel))));
  }
  // The save forgot the places of the Farlands until 11.22.0. The map did not: what is out of the fog there counts as known again.
  function remember() { const h = hero(); if (!FZ || !FZ.may(h) || h.fl?.seen) return; let seen = 0; FZ.IDS.forEach((id, i) => { const q = FZ.world(FZ.PLACE[id][1], FZ.PLACE[id][2]); if (globalThis.SlimoWorldMap.seen(q.x, q.z)) seen |= 1 << i; }); if (seen && !(h.level >= 200)) seen &= ~(1 << FZ.IDS.indexOf('A07')); if (seen) h.fl = FZ.clean({ ...h.fl, seen, cp: seen >> FZ.IDS.indexOf('MZ') & 1 ? 'MZ' : 'B01' }); }
  function shut() { sheet?.remove(); sheet = null; }
  function show() {
    if (mode !== 'public') return; document.body.classList.remove('menu-open'); if (!A.on) A.open(); if (!A.on || sheet) return; sheet = el('div'); sheet.id = 'teleSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Teleport'); const head = el('div', 'tele-head'), box = el('div', 'tele-list'); head.append(el('h2', '', 'Teleport'), button('atlas-shut', '×', () => { playSound('back'); shut(); })); sheet.append(head, box); fill(box); document.getElementById('atlas').append(sheet); playSound('ui'); sheet.addEventListener('pointerdown', e => e.stopPropagation()); sheet.addEventListener('wheel', e => e.stopPropagation(), { passive: true }); head.lastChild.focus({ preventScroll: true });
  }
  addEventListener('keydown', e => { if (sheet && e.key === 'Escape') { shut(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  setInterval(() => { if (sheet && !A.on) shut(); }, 400);
  { const b = button('', 'Teleport', show); b.id = 'teleOpen'; b.classList.remove('plain'); b.title = 'Go to a place or a friend'; document.getElementById('photoOpen')?.before(b); }
  return Object.freeze({ show, shut, remember, places, get on() { return !!sheet; } });
})();
