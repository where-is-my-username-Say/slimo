'use strict';
// Treasure maps. You find one in a bottle, in a chest or on an elite. It is a drawn piece of the real world with a red cross
// on it. Find the place, slap the ground three times, and a chest comes up. Every fifth map is a golden one. Your map
// lives in your own save. The rules are at the top, pictures below. treasure.test.mjs tests the rules.
globalThis.SlimoTreasure = (() => {
  const WIDE = 112, DEEP = 74, REACH = 2.9, SLAPS = 3, GOLDEN = 5, CHANCE = { chest: .2, elite: .07, bottle: 1 };
  const W = () => globalThis.SlimoWorld, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), whole = (v, top) => Math.max(0, Math.min(top, Math.floor(Number.isFinite(v) ? v : 0)));
  const landOf = id => W().land(id), num = v => Number.isFinite(v);
  // What a save may hold: the map in your hand (or none), and how many treasures you dug up.
  function clean(raw) { const m = raw?.m, ok = m && num(m.x) && num(m.z) && Math.abs(m.x) < 4000 && Math.abs(m.z) < 4000 && typeof m.land === 'string' && !!landOf(m.land) && num(m.cx) && num(m.cz); return { n: whole(raw?.n, 99999), m: ok ? { x: +m.x, z: +m.z, cx: +m.cx, cz: +m.cz, land: m.land, gold: !!m.gold, h: whole(m.h, SLAPS - 1) } : null }; }
  // Lands you know and can walk in without being eaten. The newest ones come up most.
  function lands(hero) { const w = W(), l = [...w.zones.filter(z => z.level <= Math.max(1, hero.level)), ...w.isles.filter(q => !q.city && !q.solo && (hero.isles || []).includes(q.id) && q.level <= hero.level + 1)]; return l.sort((a, b) => a.level - b.level).slice(-4); }
  // Somewhere quiet: open ground on all sides, away from bosses, bases, roads and people.
  function spotIn(q, roll) {
    const w = W(), free = (x, z) => w.isPositionWalkable(x, z, 2) && w.landAt(x, z)?.id === q.id && !w.inTown(x, z, 10) && far(q.arena, { x, z }) > (q.arena.r || 13) + 9 && (!q.base || far(q.base, { x, z }) > (q.base.r || 10) + 6) && !(q.areas || []).some(o => far(o, { x, z }) < Math.min(16, (o.r || 10) + 3)) && !(w.roadDistance(x, z) < 5) && !w.onWay?.(x, z);
    for (let i = 0; i < 500; i++) { const a = roll() * Math.PI * 2, d = Math.sqrt(roll()) * q.r * (q.dx ? .7 : .88), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (free(x, z) && free(x + 1.5, z) && free(x - 1.5, z) && free(x, z + 1.5) && free(x, z - 1.5)) return { x: +x.toFixed(1), z: +z.toFixed(1) }; } return null;
  }
  function make(hero, count, roll = Math.random) {
    const l = lands(hero); for (let t = 0; t < 8; t++) { const q = l[Math.floor(Math.pow(roll(), .6) * l.length)] || l[0], p = spotIn(q, roll); if (!p) continue; const off = (span, r) => (r - .5) * span * .5; return { ...p, cx: +(p.x + off(WIDE, roll())).toFixed(1), cz: +(p.z + off(DEEP, roll())).toFixed(1), land: q.id, gold: (count + 1) % GOLDEN === 0, h: 0 }; } return null;
  }
  // Eight winds. Up on the map is north.
  const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], wind = (from, to) => WINDS[(Math.round(Math.atan2(to.x - from.x, -(to.z - from.z)) / (Math.PI / 4)) + 8) % 8];
  // A line that helps: so many steps from the nearest place with a name.
  function riddle(m) { const q = landOf(m.land), a = [...(q.areas || [])].sort((p, r) => far(p, m) - far(r, m))[0]; if (!a) return 'Somewhere in ' + q.name + '.'; const d = far(a, m); return d < 7 ? 'Right at “' + a.name + '”.' : Math.round(d / 5) * 5 + ' steps ' + wind(a, m) + ' of “' + a.name + '”.'; }
  const heat = d => d < 4 ? 'Here!' : d < 13 ? 'Hot' : d < 30 ? 'Warm' : d < 62 ? 'Cool' : '';
  // What is in the chest: coins that grow with the land, cores, and something to wear.
  function prize(m, count, tiers) { const q = landOf(m.land), t = tiers[q.tier || 1] || tiers[1], k = m.gold ? 3 : 1; return { coins: Math.round((90 + t.coins[1] * 26) * k / 5) * 5, cores: (m.gold ? 6 : 2) + Math.min(4, Math.floor(q.level / 15)), gear: m.gold ? 2 : 1, tier: q.tier || 1 }; }
  const rules = { WIDE, DEEP, REACH, SLAPS, GOLDEN, CHANCE, clean, lands, spotIn, make, riddle, wind, heat, prize };
  if (typeof document === 'undefined' || typeof state === 'undefined') return rules;

  // ------------------------------------------------------------ your map
  const SAVE = { get: () => globalThis.SlimoSave.get(), store: () => globalThis.SlimoSave.store() }, LAND = () => globalThis.SlimoLand, hero = () => SAVE.get().world, book = () => hero().treasure ||= { n: 0, m: null }, fmt = n => Math.round(n).toLocaleString('en');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const S = { shown: null, swung: false, up: null, heat: '', look: 0 };
  function give(why) {
    const b = book(); if (b.m) return false; const m = make(hero(), b.n); if (!m) return false; b.m = m; SAVE.store(); const first = !b.n && !hero().seen.includes('tmap'); if (first) hero().seen.push('tmap');
    setTimeout(() => { if (mode !== 'public') return; playSound('charged'); callout(m.gold ? 'A golden map!' : 'A treasure map!', why === 'bottle' ? 'It was in the bottle' : why === 'elite' ? 'The big one had it' : 'It was at the bottom of the chest', 2.8); btn.classList.add('call'); }, first ? 2600 : 1800); return true;
  }
  const chance = why => { const b = book(); if (!b.m && (!b.n && !hero().seen.includes('tmap') && why === 'chest' || Math.random() < CHANCE[why])) give(why); };

  // ------------------------------------------------------------ the picture: ink on old paper
  const TREE = /tree|palm|bush|shroom|cactus|bamboo|bigflower|agave|staghorn|fancoral|pumpkin|bigleaf|cotton/, WET = /^water$|pond|honeypool/, HOT = /lava|firevent/, STONE = /rock|boulder|mesa|crag|mount|spike|hoodoo|basalt|ledge|snowbank|claybank|rib$|monolith|dome$|slab|block$|bank$/, HOME = /shed|house|tent$|hut$|temple|chapel|tower|forge|wayside|booth|stall|cart|deadship|ferris|windmill|magetower/, POST = /lamp|lantern|obelisk|column|pillar|pole|post$|drum|statue|stonehead|sphinx|arch$|anchor/;
  function paint(m, w = 920, h = 608) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d'), k = w / WIDE, x0 = m.cx - WIDE / 2, z0 = m.cz - DEEP / 2, X = x => (x - x0) * k, Z = z => (z - z0) * k, world = W(), q = landOf(m.land); let seed = Math.floor(Math.abs(m.x * 91 + m.z * 57)) + 7; const roll = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, INK = '#4a3320', jag = (a, n) => (roll() - .5) * a * n;
    // The sheet, with a torn edge.
    const edge = [], step = 26, e = 13; for (let x = e; x < w - e; x += step) edge.push([x, e + jag(9, 1)]); for (let y = e; y < h - e; y += step) edge.push([w - e + jag(9, 1), y]); for (let x = w - e; x > e; x -= step) edge.push([x, h - e + jag(9, 1)]); for (let y = h - e; y > e; y -= step) edge.push([e + jag(9, 1), y]);
    p.save(); p.beginPath(); edge.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); p.fillStyle = m.gold ? '#ecd08a' : '#e4d0a4'; p.fill(); p.clip();
    for (let i = 0; i < 70; i++) { p.fillStyle = `rgba(${i % 3 ? '150,105,50' : '255,244,214'},${.03 + roll() * .05})`; p.beginPath(); p.ellipse(roll() * w, roll() * h, 20 + roll() * 110, 14 + roll() * 60, roll() * 3, 0, 7); p.fill(); }
    // Water and coast, looked up on a small sheet and drawn big.
    const cw = WIDE * 2, ch = DEEP * 2, small = document.createElement('canvas'); small.width = cw; small.height = ch; const s = small.getContext('2d'), img = s.createImageData(cw, ch), isle = q.isle ? world.isles.find(o => o.id === q.id) : null, I = globalThis.SlimoIsles, dry = (x, z) => isle ? I.depth(isle, x, z) > 0 : world.sea.coast(x, z) > 0;
    let wet = 0; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const a = dry(x0 + i / 2 + .25, z0 + j / 2 + .25) ? 0 : 255, o = (j * cw + i) * 4; img.data[o] = 96; img.data[o + 1] = 142; img.data[o + 2] = 150; img.data[o + 3] = a; if (a) wet++; } s.putImageData(img, 0, 0);
    // Ponds and rivers go onto the same small sheet, so they run into each other. Then all of it at once, with an inked shore.
    const all = [...world.coverNear(m.cx, m.cz, 72)].filter(o => o.x > x0 + 1 && o.x < x0 + WIDE - 1 && o.z > z0 + 1 && o.z < z0 + DEEP - 1).sort((a, b) => a.z - b.z); for (const o of all) if (WET.test(o.kind || '')) { s.fillStyle = 'rgb(96,142,150)'; s.beginPath(); s.arc((o.x - x0) * 2, (o.z - z0) * 2, ((o.r || 1) + .9) * 2, 0, 7); s.fill(); wet++; }
    if (wet) { const ink = document.createElement('canvas'); ink.width = cw; ink.height = ch; const n = ink.getContext('2d'); n.drawImage(small, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = INK; n.fillRect(0, 0, cw, ch); p.imageSmoothingEnabled = true; p.imageSmoothingQuality = 'high'; p.globalAlpha = .16; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) p.drawImage(ink, a, b, w, h); p.globalAlpha = 1; n.globalCompositeOperation = 'source-over'; n.drawImage(small, 0, 0); p.globalAlpha = .8; p.drawImage(ink, 0, 0, w, h); p.globalAlpha = .5; p.fillStyle = '#e4d0a4'; p.globalAlpha = 1; }
    // Hills: short strokes that run downhill where it is steep.
    const H = globalThis.SlimoHills; p.strokeStyle = 'rgba(74,51,32,.34)'; p.lineWidth = 2; p.lineCap = 'round'; if (H) for (let j = 0; j < DEEP; j += 2.6) for (let i = 0; i < WIDE; i += 2.6) { const x = x0 + i + jag(1.4, 1), z = z0 + j + jag(1.4, 1); if (!dry(x, z)) continue; const gx = H.at(x + 1, z) - H.at(x - 1, z), gz = H.at(x, z + 1) - H.at(x, z - 1), g = Math.hypot(gx, gz); if (g < .34) continue; const l = Math.min(2.4, .7 + g) * k; p.beginPath(); p.moveTo(X(x), Z(z)); p.lineTo(X(x) - gx / g * l, Z(z) - gz / g * l); p.stroke(); }
    // Roads.
    p.strokeStyle = 'rgba(122,78,40,.75)'; p.lineWidth = 7; p.lineJoin = 'round'; p.setLineDash([15, 11]); for (const r of [...world.roads, ...(world.spurs || []), ...(world.ways || [])]) { let on = false; p.beginPath(); for (const o of r.points || []) { const inside = o.x > x0 - 6 && o.x < x0 + WIDE + 6 && o.z > z0 - 6 && o.z < z0 + DEEP + 6; if (inside) on ? p.lineTo(X(o.x), Z(o.z)) : p.moveTo(X(o.x), Z(o.z)); on = inside; } p.stroke(); } p.setLineDash([]);
    // Everything that stands there, each kind with its own small sign.
    p.strokeStyle = INK; p.fillStyle = INK; p.lineWidth = 2.2; const used = [];
    const line = (...a) => { p.beginPath(); a.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.stroke(); };
    for (const o of all) {
      if (far(o, m) < 4.5 || o.x < x0 + 3 || o.x > x0 + WIDE - 3 || o.z < z0 + 4 || o.z > z0 + DEEP - 3) continue;
      const x = X(o.x), y = Z(o.z), r = Math.max(5, Math.min(26, (o.r || 1) * k)), kind = o.kind || '';
      if (WET.test(kind)) continue; if (HOT.test(kind)) { p.fillStyle = 'rgba(190,74,34,.42)'; p.beginPath(); p.arc(x, y, r * 1.1, 0, 7); p.fill(); continue; }
      if (kind === 'bossrim') { p.fillStyle = 'rgba(74,51,32,.55)'; p.beginPath(); p.arc(x, y, 3.6, 0, 7); p.fill(); continue; } if (kind === 'wall' || kind === 'palisade' || kind === 'claywall' || kind === 'sunkwall') { p.fillStyle = 'rgba(74,51,32,.6)'; p.fillRect(x - 3.6, y - 3.6, 7.2, 7.2); continue; }
      const type = TREE.test(kind) ? 'tree' : HOME.test(kind) ? 'home' : POST.test(kind) ? 'post' : STONE.test(kind) ? 'stone' : ''; if (!type || used.some(u => Math.hypot(u[0] - x, u[1] - y) < 25)) continue; used.push([x, y]);
      if (type === 'tree') { const s1 = 15 + Math.min(3, o.r || .6) * 4; p.fillStyle = '#b9b07a'; p.lineWidth = 2; line([x, y], [x, y + 13]); p.beginPath(); p.arc(x - s1 * .45, y - 3, s1 * .55, 0, 7); p.arc(x + s1 * .45, y - 3, s1 * .55, 0, 7); p.arc(x, y - s1 * .8, s1 * .62, 0, 7); p.fill(); p.beginPath(); p.arc(x - s1 * .45, y - 3, s1 * .55, 1.6, 4.4); p.arc(x, y - s1 * .8, s1 * .62, 3.4, 6); p.arc(x + s1 * .45, y - 3, s1 * .55, 5, 7.9); p.stroke(); }
      else if (type === 'stone') { const s1 = Math.max(14, r * 1.25); p.fillStyle = '#cbb68c'; p.beginPath(); p.moveTo(x - s1, y + s1 * .5); p.lineTo(x - s1 * .35, y - s1 * .8); p.lineTo(x + s1 * .3, y - s1 * .45); p.lineTo(x + s1, y + s1 * .5); p.closePath(); p.fill(); p.stroke(); line([x - s1 * .35, y - s1 * .8], [x - s1 * .1, y + s1 * .1]); }
      else if (type === 'home') { const s1 = Math.max(19, Math.min(26, r)); p.fillStyle = '#d8b888'; p.fillRect(x - s1 * .8, y - s1 * .3, s1 * 1.6, s1); p.strokeRect(x - s1 * .8, y - s1 * .3, s1 * 1.6, s1); p.fillStyle = '#a8583c'; p.beginPath(); p.moveTo(x - s1 * 1.1, y - s1 * .3); p.lineTo(x, y - s1 * 1.2); p.lineTo(x + s1 * 1.1, y - s1 * .3); p.closePath(); p.fill(); p.stroke(); }
      else { p.lineWidth = 3.4; line([x, y + 11], [x, y - 13]); line([x - 7, y + 11], [x + 7, y + 11]); p.fillStyle = INK; p.beginPath(); p.arc(x, y - 16, 5, 0, 7); p.fill(); }
    }
    // Names of places on the sheet.
    p.textAlign = 'center'; p.fillStyle = '#5a3c22'; p.font = 'italic 600 33px "Slimo Text",Georgia,serif'; for (const a of q.areas || []) if (a.x > x0 + 12 && a.x < x0 + WIDE - 12 && a.z > z0 + 6 && a.z < z0 + DEEP - 6 && far(a, m) > 9) { p.strokeStyle = 'rgba(228,208,164,.85)'; p.lineWidth = 8; const nx = Math.max(150, Math.min(w - 150, X(a.x))); p.strokeText(a.name, nx, Z(a.z) + 10); p.fillText(a.name, nx, Z(a.z) + 10); }
    // The way somebody walked, and the cross.
    { const tx = X(m.x), ty = Z(m.z), sx = tx > w / 2 ? 40 : w - 40, sy = ty > h / 2 ? 60 : h - 60; p.strokeStyle = '#a5321f'; p.lineWidth = 5.5; p.setLineDash([6, 15]); p.beginPath(); p.moveTo(sx, sy); p.bezierCurveTo(sx + (tx - sx) * .2, sy + (ty - sy) * .7, sx + (tx - sx) * .7, sy + (ty - sy) * .1, tx, ty); p.stroke(); p.setLineDash([]); p.lineWidth = 12; for (const d of [-1, 1]) { p.beginPath(); p.moveTo(tx - 25, ty - 25 * d + 2); p.quadraticCurveTo(tx + 2, ty + 3 * d, tx + 26, ty + 24 * d); p.stroke(); } }
    // A rose of winds, folds and burnt edges.
    { const rx = X(m.x) > w * .6 ? 74 : w - 74, ry = Z(m.z) > h * .5 ? 82 : h - 74; p.strokeStyle = INK; p.lineWidth = 1.6; p.beginPath(); p.arc(rx, ry, 27, 0, 7); p.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const t of [-1, 1]) { p.fillStyle = t > 0 ? INK : '#e4d0a4'; p.beginPath(); p.moveTo(rx + Math.sin(a) * 38, ry - Math.cos(a) * 38); p.lineTo(rx + Math.sin(a + t * .785) * 10, ry - Math.cos(a + t * .785) * 10); p.lineTo(rx, ry); p.closePath(); p.fill(); p.stroke(); } } p.fillStyle = INK; p.font = '700 20px "Slimo Wide",Georgia,serif'; p.fillText('N', rx, ry - 43); }
    for (const x of [w / 3, w * 2 / 3]) { const g = p.createLinearGradient(x - 16, 0, x + 16, 0); g.addColorStop(0, 'rgba(90,60,25,0)'); g.addColorStop(.48, 'rgba(90,60,25,.20)'); g.addColorStop(.54, 'rgba(255,246,220,.28)'); g.addColorStop(1, 'rgba(255,246,220,0)'); p.fillStyle = g; p.fillRect(x - 16, 0, 32, h); }
    { const g = p.createRadialGradient(w / 2, h / 2, h * .42, w / 2, h / 2, w * .62); g.addColorStop(0, 'rgba(96,58,20,0)'); g.addColorStop(1, 'rgba(96,58,20,.5)'); p.fillStyle = g; p.fillRect(0, 0, w, h); } p.restore(); p.strokeStyle = 'rgba(70,42,16,.8)'; p.lineWidth = 3; p.beginPath(); edge.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); p.stroke(); return c;
  }
  function open() {
    const b = book(), m = b.m; if (!m || LAND()?.busy) return; btn.classList.remove('call'); const q = landOf(m.land), box = globalThis.SlimoLegendUI.openBoard(m.gold ? 'Golden treasure map' : 'Treasure map', q.name + '. ' + riddle(m)); if (S.shown !== m) { S.shown = m; S.sheet = paint(m); } const wrap = el('div', 'tmap'); wrap.append(S.sheet); box.append(wrap);
    box.append(el('p', 'shop-note', 'Go there and slap the red cross on the ground three times.' + (b.n ? ' You dug up ' + b.n + (b.n > 1 ? ' treasures.' : ' treasure.') : ''))); const drop = el('button', 'plain', 'Throw this map away'); drop.type = 'button'; drop.onclick = () => { if (drop.dataset.sure) { b.m = null; SAVE.store(); globalThis.SlimoLegendUI.closeBoard(); } else { drop.dataset.sure = 1; drop.textContent = 'Really? Press again'; } }; box.append(drop);
  }
  const btn = el('button', 'sea-boat tmap-btn'); btn.type = 'button'; btn.id = 'tmapButton'; btn.hidden = true; btn.title = 'Treasure map (Y)'; btn.setAttribute('aria-label', 'Treasure map'); btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v5M15 15v5M10.500 11.500l3 3M13.500 11.500l-3 3"/></svg><span></span>'; const word = btn.lastChild; document.body.append(btn); btn.onclick = open;
  addEventListener('keydown', e => { if (e.key.toLowerCase() !== 'y' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input, textarea, select') || btn.hidden || LAND()?.busy || activeOverlay) return; e.preventDefault(); open(); });

  // ------------------------------------------------------------ digging
  function dig(m) {
    m.h++; SAVE.store(); vibrate('light'); playSound('smash', m.x, m.z); particles(m.x, .3, m.z, 26, 0x8a5f38, 3.6, 6, .8, 'drop'); particles(m.x, .2, m.z, 10, 0xc89a60, 2.4, 4, .7, 'dust'); if (m.h < SLAPS) return;
    const b = book(), r = prize(m, b.n, globalThis.SlimoRealm.tiers), h = hero(); b.n++; b.m = null; S.up = { ...m, t: 0, r, paid: false }; SAVE.get().coins += r.coins; h.cores = (h.cores || 0) + r.cores; SAVE.store(); LAND().goalStep('dig');
  }
  function frame(dt) {
    const m = book().m, p = state.p[0], live = mode === 'public' && p.hp > 0 && !globalThis.SlimoCinema?.on, show = !!m && live && !globalThis.SlimoFishingUI?.armed; if (btn.hidden === show) btn.hidden = !show; if (!m || !live) return;
    const d = p.boat ? 99 : far(p, m), t = heat(d); if (t !== S.heat) { const warmer = ['', 'Cool', 'Warm', 'Hot', 'Here!'], up = warmer.indexOf(t) > warmer.indexOf(S.heat); S.heat = t; word.textContent = t; btn.dataset.heat = t; if (up && t !== 'Cool') playSound('tick'); }
    const now = (p.attack === 'slap' || p.attack === 'charge' || p.attack === 'smash') && p.attackTime > 0; if (!now) S.swung = false; else if (!S.swung && 1 - p.attackTime / (p.duration || .4) > .35) { S.swung = true; if (d < REACH) dig(m); }
  }
  // The cross of red cloth on the ground, the hole that grows, and the chest that jumps out of it.
  function draw(dt, t, time) {
    const m = book().m, p = state.p[0], u = S.up, { at } = t, rich = c => globalThis.SlimoCinema?.rich?.(c) ?? c, ink = b => ({ put: c => b.put(rich(c)) }), cube = ink(t.cube), ball = ink(t.ball), floor = ink(t.floor);
    const trim = globalThis.SlimoCinema?.on ? null : (typeof SlimoGraphics === 'object' ? SlimoGraphics : null)?.field?.trim?.value, cut = m && far(p, m) < 40 ? m : u; // Short grass round the spot.
    if (trim) { if (cut) { trim.set(cut.x, cut.z, 2.5, 1); S.cut = true; } else if (S.cut) { trim.set(0, 0, 1, 0); S.cut = false; } }
    if (m && far(p, m) < 34) { const k = m.h; at(m.x, .05, m.z, 1.5 + k * .25, 1, 1.5 + k * .25); floor.put(0x6a4626); if (k) { at(m.x, .06, m.z, .5 + k * .3, 1, .5 + k * .3); floor.put(0x2c1a0c); for (let i = 0; i < 9; i++) { const a = i * .698 + 1, r = 1.35 + (i % 3) * .16; at(m.x + Math.sin(a) * r, .08, m.z + Math.cos(a) * r, .26 + k * .06, .14 + k * .06, .24 + k * .05); ball.put(i % 2 ? 0x7a5230 : 0x8f6238); } }
      for (const s of [-1, 1]) { at(m.x, .13, m.z, 2.1 - k * .3, .07, .42, s * .785); cube.put(0xb03a28); at(m.x, .135, m.z, 2.12 - k * .3, .07, .08, s * .785); cube.put(0xd86a4c); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785, r = 1.0 - k * .14; at(m.x + Math.sin(a) * r, .2, m.z + Math.cos(a) * r, .1, .22, .1, a); cube.put(0x5a3c22); }
      // A crooked stick with a red rag, so you can see it over the grass.
      const bx = m.x + .95, bz = m.z - .7, wave = Math.sin(time * 2.6) * .14; at(bx, .85, bz, .09, 1.8, .09, .4, .05, .09); cube.put(0x6a4a2c); at(bx - .10, 1.70, bz, .13, .1, .13, .4, 0, .09); cube.put(0x4a3018); for (let i = 0; i < 3; i++) { at(bx + .12 + i * .24, 1.48 - i * .05 + wave * i * .4, bz + wave * i * .5, .27, .36 - i * .07, .04, wave * (i + 1), 0, -.12); cube.put(i % 2 ? 0x982c1e : 0xb83a28); }
      if (!settings.reduced && rollFx() < dt * 3) particles(m.x + (rollFx() - .5) * 2, .3, m.z + (rollFx() - .5) * 2, 1, m.gold ? 0xffd45c : 0xffb08a, .2, 1.8, 1.1, 'drop'); }
    if (!u) return; t.hold?.(u.x, u.z); chest(dt, u, p, at, cube, floor); t.hold?.();
  }
  // All of it stands on one height, also on a slope.
  function chest(dt, u, p, at, cube, floor) {
    u.t += dt; const a = u.t, rise = Math.min(1, a / .34), y = -1 + rise * 1.06 + Math.sin(Math.min(1, a / .62) * Math.PI) * 1.5, lid = Math.max(0, Math.min(1, (a - .74) / .24)), gone = Math.max(0, a - 4.4) / .5, s = Math.max(.01, 1 - gone), yaw = Math.atan2(p.x - u.x, p.z - u.z), c = Math.cos(yaw), n = Math.sin(yaw), g = u.gold ? 0xd8a83c : 0x7a4a26, band = u.gold ? 0xfff0b0 : 0xd8a83c, put = (x, h, z, w, hh, d, hex, tilt = 0) => { at(u.x + (x * c + z * n) * s, Math.max(-.6, y) + h * s, u.z + (z * c - x * n) * s, w * s, hh * s, d * s, yaw, tilt); cube.put(hex); };
    at(u.x, .05, u.z, 1.7, 1, 1.7); floor.put(0x3a2412); put(0, .34, 0, 1.5, .68, 1, g); for (const x of [-.62, 0, .62]) put(x, .35, 0, .14, .72, 1.04, band); put(0, .66, 0, 1.54, .07, 1.04, band); if (lid > 0) { put(0, .69, 0, 1.36, .05, .86, 0xffd45c); } const ang = lid * 1.9, top = (x, up, w, h, l, hex) => put(x, .70 + up * Math.cos(ang) + .5 * Math.sin(ang), -.5 - up * Math.sin(ang) + .5 * Math.cos(ang), w, h, l, hex, -ang); top(0, .15, 1.52, .3, 1.02, g); for (const x of [-.62, 0, .62]) top(x, .16, .15, .33, 1.05, band); if (!lid) put(0, .62, .52, .22, .28, .08, 0xf6e8b0);
    if (!u.paid && a > .8) { u.paid = true; playSound('chestopen', u.x, u.z); playSound('victory'); vibrate('heavy'); particles(u.x, 1, u.z, 90, 0xffd45c, 5, 9, 1.2, 'drop'); shockRing(u.x, .1, u.z, .5, 5, 0xffd45c, .7, 1); callout(u.gold ? 'The golden treasure!' : 'Treasure!', '+' + fmt(u.r.coins) + ' coins, ' + u.r.cores + ' fusion cores', 3); LAND().drawHero(); const G = globalThis.SlimoGear; for (let i = 0; i < u.r.gear; i++) setTimeout(() => globalThis.SlimoBag?.found(G.roll(Math.random, u.r.tier, hero().level, 'boss')), 900 + i * 1400); }
    if (gone >= 1) S.up = null;
  }
  return { ...rules, S, give, chance, open, frame, draw, paint, get map() { return book().m; } };
})();
