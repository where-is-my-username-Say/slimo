'use strict';
// Draws and shows what slimo-legend.js decides: the hit streak, finishers, mutations, souls, pets, cursed totems, the raid,
// the bounty board, the townsfolk, duel crowns, fusing, best times, online saves, and day and night.
// Loads after slimo-bag.js. Other files only call into it: event() and draw() from the world view, frame() from slimo-land.js.
globalThis.SlimoLegendUI = (() => {
  const L = globalThis.SlimoLegend, R = globalThis.SlimoRealm, GEAR = globalThis.SlimoGear, W = globalThis.SlimoWorld, LAND = globalThis.SlimoLand, VIEW = globalThis.SlimoLandView, SAVE = globalThis.SlimoSave, SOLO = globalThis.SlimoSolo, DAY = globalThis.SlimoSunlight;
  const hero = () => SAVE.get().world, store = () => SAVE.store(), hex = n => '#' + n.toString(16).padStart(6, '0'), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), me = () => state.p[0], num = n => n.toLocaleString('en');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }, button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; }, row = (name, text, ...more) => { const r = el('div', 'shop-row'), words = el('div'); words.append(el('b', '', name), el('span', '', text)); r.append(words, ...more); return r; };
  const U = { pace: 1, streak: 0, tier: 0, streakAt: 0, totems: [], affix: new Map(), beams: [], pets: new Map(), ghosts: [], skins: new Map(), curse: null, talk: null, picked: new Set(), fuse: [], tab: 'skills', board: '', asked: 0 };
  const inWorld = () => mode === 'public' && !!publicRoom.id, modelOf = id => id === publicRoom.id ? fighters[0] : publicRoom.models.get(id), busy = () => LAND.busy || !$('boardPanel').hidden || !$('mutPanel').hidden;

  // ------------------------------------------------------------ what the world tells us
  function view(q) {
    if (q.k) { [U.streak, U.tier] = q.k; U.pace = q.k[2] || 1; if (U.streak !== U.lastStreak) { U.lastStreak = U.streak; U.streakAt = performance.now(); } }
    U.totems = (q.o || []).map(([id, at, left, foes, mine]) => ({ ...W.totems[id - 1], at, left, foes, mine })); U.affix = new Map((q.x || []).map(([id, a]) => [id, L.affixIds[a]])); U.beams = q.g || [];
    const c = U.totems.find(t => t.mine); U.curse = c || null;
  }
  const count = (k, n = 1) => { const c = hero().counts ||= {}; c[k] = (c[k] || 0) + n; };
  function receive(q) {
    if (globalThis.SlimoStoryUI?.receive(q) || globalThis.SlimoPlaysUI?.receive(q) || globalThis.SlimoHappenUI?.mail(q) || globalThis.SlimoFindsUI?.mail(q) || globalThis.SlimoEggballUI?.mail(q) || globalThis.SlimoDeedsUI?.mail(q) || globalThis.SlimoWinterUI?.mail(q) || globalThis.SlimoSecretsUI?.receive(q)) return true;
    if (q.t === 'gain') { bounty('hunt', q.kind); errandKill(); later(); return false; }
    if (q.t === 'chest') { count('chests'); later(); return false; } if (q.t === 'combo') { count('finishers'); bounty('combo'); later(); return false; }
    if (q.t === 'streak') { if (q.lost >= 25) toast('Streak over: ' + q.lost + ' hits.'); return true; }
    if (q.t === 'totem') { if (q.won) { count('totems'); callout('Curse broken!', 'Three times the loot', 2.6); playSound('victory'); later(); } else { callout('The curse wins', 'The totem sleeps for a moment. Try again!', 2.4); playSound('low'); } return true; }
    if (q.t === 'raid') { count('raids'); setTimeout(() => toast('You did ' + q.share + '% of the damage.'), 2600); later(); return true; }
    if (q.t === 'bosstime') {
      const t = hero().times ||= {}, was = t[q.kind], best = !was || q.time < was; if (best) { t[q.kind] = q.time; store(); } setTimeout(() => toast(R.kinds[q.kind].name + ' in ' + clockText(q.time) + (best && was ? ' · new best!' : '')), 1800); if (best) post(q.kind, q.time); bounty('rush', q.kind, q.time); return true;
    } return false;
  }
  const clockText = s => s < 60 ? s.toFixed(1) + ' s' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let laterId = 0; const later = () => { clearTimeout(laterId); laterId = setTimeout(news, 400); };
  // New pets and souls introduce themselves once, and the first one starts working right away.
  function news() {
    const h = hero(); let changed = false; store();
    for (const id of Object.keys(L.souls)) if (h.bosses[id] > 0 && !h.seen.includes('s' + id)) { h.seen.push('s' + id); if (!h.soul) h.soul = id; changed = true; setTimeout(() => toast(L.souls[id].name + ' is yours. ' + (h.soul === id ? 'You wear it now.' : 'Wear it from Skills.')), 4200); }
    for (const id of L.petIds) if (L.hasPet(h, id) && !h.seen.includes('p' + id)) { h.seen.push('p' + id); if (!h.pet) h.pet = id; changed = true; setTimeout(() => { if (!inWorld()) return; callout('New friend: ' + L.pets[id].name + '!', h.pet === id ? 'It follows you now' : 'Choose it from Skills', 2.6); playSound('heal'); }, 3000); }
    if (changed) { store(); LAND.tellHero(); }
  }

  // ------------------------------------------------------------ things that happen in the world. Returns true when it was one of ours.
  const PAL = { soft: 0xd8b4ff, gold: 0xffd45c };
  function banner(text, color) { const b = $('comboBanner'); b.hidden = false; setText(b, text); b.style.setProperty('--c', hex(color)); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(U.bannerTimer); U.bannerTimer = setTimeout(() => { b.hidden = true; }, 1150); }
  // The short stop, the shove of the camera along the blow and the squash of everyone involved.
  function juice(x, z, power) {
    const p = me(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, nx = d > .3 ? dx / d : Math.sin(p.r), nz = d > .3 ? dz / d : Math.cos(p.r); if (!settings.reduced) hitFreeze = Math.max(hitFreeze, .045);
    SlimoMotion.push(nx, nz, 2.6 * power); SlimoMotion.kick(fighters[0], -nx, -nz, 7 * power); fighters[0].wobbleSpeed += 7 * power; for (const m of VIEW.all()) { const g = Math.hypot(m.x - x, m.z - z); if (g < 9) { m.squash = Math.max(m.squash || 0, power * (1 - g / 12)); } } for (const m of publicRoom.models.values()) if (Math.hypot(m.x - x, m.z - z) < 7) SlimoMotion.kick(m, nx, nz, 4 * power);
  }
  function event(q, id) {
    const mine = q.i === id, close = r => Math.hypot(q.x - me().x, q.z - me().z) < r, sound = (k, o = q) => playSound(k, o.x, o.z);
    switch (q.type) {
      case 'combo': if (mine) { banner(q.name + '!', q.color); juice(q.x, q.z, 1); playSound('kapow', q.x, q.z); } return false;
      case 'mdie': if (q.rank === 'boss' && close(34)) juice(q.x, q.z, 1.35); return false;
      case 'news': if (!q.all) return false; callout(q.text, q.sub || '', 3.6); playSound(q.gold ? 'charged' : 'low'); return true;
      case 'streak': { const c = [0, 0x9fe8ff, 0xffd45c, 0xff7a3c][q.tier]; shockRing(q.x, .1, q.z, .5, 3.4, c, .4, 1); particles(q.x, .6, q.z, 16, c, 3.4, 5, .6, 'drop'); if (mine) { playSound('charged'); const s = $('landFlow'); s.classList.remove('up'); void s.offsetWidth; s.classList.add('up'); } return true; }
      case 'puff': { const c = q.el === 'Toxic' ? 0xa8e05a : 0x8fe0c8; shockRing(q.x, .1, q.z, .4, q.r, c, .35, .9); particles(q.x, .6, q.z, 16, c, 5, 5, .55, 'drop'); sound('pop'); return true; }
      case 'ghost': U.ghosts.push({ x: q.x, z: q.z, t: 0, time: q.t, i: q.i }); return true;
      case 'skin': shockRing(q.x, .1, q.z, .5, 3, 0x9fffe0, .5, 1); particles(q.x, 1, q.z, 20, 0x9fffe0, 3, 5, .7, 'drop'); if (mine) callout('Second Skin!', 'A shield for 6 seconds', 1.3); sound('charged'); return true;
      case 'gulp': for (let i = 0; i < 3; i++) setTimeout(() => shockRing(q.x, .1 + i * .05, q.z, q.r * (1 - i * .2), .6, 0xb48bff, .4, .8), i * 70); sound('hole'); return true;
      case 'twin': if (mine) { word({ x: q.x, z: q.z, height: 1, id: 1 }, 'Again!', '#9fffe0'); playSound('ping'); } return true;
      case 'warm': shockRing(q.x, .1, q.z, .4, 2.4, 0xff9cbc, .5, .9); particles(q.x, 1, q.z, 12, 0xff9cbc, 2, 4, .7, 'drop'); if (mine) playSound('heal'); return true;
      case 'leech': particles(q.x, 1.2, q.z, 14, 0xff3f6a, 2, 4, .6, 'drop'); return true;
      case 'pet': { const g = U.pets.get(q.i); if (g) { g.act = .5; particles(g.x, g.y, g.z, 6, L.pets[g.id]?.color || 0xffffff, 1.6, 2, .4, 'drop'); } return true; }
      case 'curse': shockRing(q.x, .1, q.z, .6, q.r, 0xb04bff, .8, 1); particles(q.x, 1.4, q.z, 60, 0xb04bff, 7, 8, 1, 'drop'); sound('nova'); if (close(30)) { callout('Cursed!', 'Beat every elite before the time is up', 2.4); kickCamera(.3, .014); } return true;
      case 'cursed': shockRing(q.x, .1, q.z, q.r, .5, q.won ? PAL.gold : 0x6a5a7a, .7, 1); particles(q.x, 1.4, q.z, q.won ? 70 : 20, q.won ? PAL.gold : 0x8a7a9a, 6, 9, 1, 'drop'); sound(q.won ? 'boom' : 'low'); return true;
      case 'mborn': shockRing(q.x, .1, q.z, 2.4, .3, 0xb04bff, .4, .9); particles(q.x, .6, q.z, 12, 0xb04bff, 3, 4, .6, 'drop'); return true;
    } return false;
  }

  // ------------------------------------------------------------ drawing, with the shared banks of slimo-run-view.js
  const petShape = {
    puff(t, p, s) { t.at(p.x, p.y, p.z, s * 1.25, s * 1.1, s * 1.2, p.yaw); t.ball.put(0xffd0e4); for (const e of [-1, 1]) ear(t, p, s, e, .55, .95, .3, 0xffb0d0); }, spark(t, p, s, time) { t.at(p.x, p.y, p.z, s, s * .85, s * 1.1, p.yaw); t.ball.put(0xffe04a); side(t, p, s, 0, 0, -1.15, .6, .6, .5, t.hot, 0xfff6b0); wings(t, p, s, time * 34, .9, 0xf4fbff); },
    piggy(t, p, s) { t.at(p.x, p.y, p.z, s * 1.1, s, s * 1.15, p.yaw); t.ball.put(0xff9ab0); side(t, p, s, 0, -.05, 1.1, .42, .34, .22, t.ball, 0xff6f90); for (const e of [-1, 1]) { ear(t, p, s, e, .5, .85, .3, 0xff6f90); side(t, p, s, e * .13, -.05, 1.3, .07, .1, .05, t.dark, 0); } side(t, p, s, 0, 1.02, 0, .5, .07, .12, t.hot, 0xffc93c); },
    pebble(t, p, s) { t.at(p.x, p.y, p.z, s * 1.05, s * .95, s, p.yaw); t.gem.put(0xa9b4c0); side(t, p, s, .3, .75, -.1, .35, .12, .3, t.ball, 0x7fae5a); }, owl(t, p, s, time) { t.at(p.x, p.y, p.z, s, s * 1.15, s * .95, p.yaw); t.ball.put(0xe4f4ff); side(t, p, s, 0, .1, .95, .14, .22, .2, t.spike, 0xffb03c); for (const e of [-1, 1]) ear(t, p, s, e, .5, 1.15, .22, 0x9fcdf0); wings(t, p, s, time * 9, 1.1, 0xbfe0ff); },
    ember(t, p, s, time) { t.at(p.x, p.y, p.z, s, s, s * 1.1, p.yaw); t.ball.put(0xff6a3c); for (const e of [-1, 1]) ear(t, p, s, e, .42, 1.1, .24, 0xffd08a); wings(t, p, s, time * 11, 1.15, 0xffa05a); side(t, p, s, 0, -.1, -1.3, .26, .3 + Math.sin(time * 12) * .06, .26, t.hot, 0xffc24a); },
    boo(t, p, s, time) { t.at(p.x, p.y, p.z, s, s * 1.15, s, p.yaw); t.ball.put(0xe8dcff); for (let i = -1; i <= 1; i++) side(t, p, s, i * .5, -.95 + Math.sin(time * 5 + i) * .1, 0, .36, .4, .4, t.ball, 0xc8b4ff); }, star(t, p, s, time) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + Math.sin(time * 2) * .2, x = Math.sin(a), y = Math.cos(a); side(t, p, s, x * .75, y * .75, 0, .34, .34, .3, t.hot, 0x9ff2ff); } t.at(p.x, p.y, p.z, s * .85, s * .85, s * .6, p.yaw); t.ball.put(0x7fe9ff); }
  };
  // A piece of a pet: x to its side, y up, z forward, in pet sizes.
  function side(t, p, s, x, y, z, sx, sy, sz, bank, color, rz = 0, rx = 0) { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); t.at(p.x + (x * c + z * n) * s, p.y + y * s, p.z + (z * c - x * n) * s, sx * s, sy * s, sz * s, p.yaw, rx, rz); bank.put(color); }
  const ear = (t, p, s, e, x, y, size, color) => side(t, p, s, e * x, y, 0, size, size * 1.3, size, t.spike, color, -e * .35), wings = (t, p, s, beat, size, color) => { for (const e of [-1, 1]) side(t, p, s, e * 1.15, .35 + Math.sin(beat) * .25, -.15, .7 * size, .07, .42 * size, t.ball, color, e * Math.sin(beat) * .7); };
  function drawPets(t, time, dt) {
    const list = [[publicRoom.id, hero().pet]]; for (const [id, p] of publicRoom.roster) if (id !== publicRoom.id && p.pet) list.push([id, p.pet]); const now = new Set();
    for (const [id, pet] of list) {
      const m = modelOf(id); if (!pet || !petShape[pet] || !m || !m.root?.visible || far(m, me()) > 45) continue; now.add(id); let g = U.pets.get(id); const a = m.yaw + 2.3, d = 1.35 + (m.size || 1) * .25, tx = m.x + Math.sin(a) * d, tz = m.z + Math.cos(a) * d; if (!g || Math.hypot(g.x - tx, g.z - tz) > 14) U.pets.set(id, g = { x: tx, z: tz, y: 1.5, yaw: m.yaw, act: 0, id: pet }); g.id = pet;
      // It flies to the nearest of your coins, then back to your shoulder.
      let goal = { x: tx, z: tz, y: 1.45 }; if (id === publicRoom.id) { let least = 11; for (const c of VIEW.coins()) { const q = far(c, m); if (q < least && q > 1.6) { least = q; goal = { x: c.x, z: c.z, y: .7 }; } } }
      const afloat = m.perch && SlimoSea.state.boat, f = Math.min(1, dt * (afloat ? 20 : 5)); g.yaw += angleDiff(g.yaw, Math.hypot(goal.x - g.x, goal.z - g.z) > .5 ? Math.atan2(goal.x - g.x, goal.z - g.z) : m.yaw) * f; g.x += (goal.x - g.x) * f; g.z += (goal.z - g.z) * f; g.y += (goal.y + (m.root.position.y || 0) * .6 + (afloat ? SlimoHills.swell(m.x, m.z) : 0) - g.y) * f; g.act = Math.max(0, g.act - dt);
      const s = .3 * (1 + Math.sin(g.act * 12) * g.act * .7), p = { x: g.x, y: g.y + (settings.reduced ? 0 : Math.sin(time * 2.6 + id) * .12), z: g.z, yaw: g.yaw }; petShape[pet](t, p, s, settings.reduced ? 0 : time);
      for (const e of [-1, 1]) { side(t, p, s, e * .36, .22, .86, .24, .3, .14, t.white, 0xffffff); side(t, p, s, e * .34, .22, .98, .13, .19, .08, t.dark, 0); } t.at(g.x, .04, g.z, s * .9, 1, s * .9); t.floor.put(0x1a2418);
    } for (const id of U.pets.keys()) if (!now.has(id)) U.pets.delete(id);
  }
  function drawTotem(t, q, time) {
    const s = Math.sin(q.id * 1.7), still = settings.reduced, up = q.at === 0 ? .7 + Math.sin(time * 2.4 + q.id) * .3 : q.at === 1 ? 1 : .12, c = q.at === 1 ? 0xff3f5a : q.at === 2 ? 0x5a5566 : 0xb66bff, yaw = Math.atan2(me().x - q.x, me().z - q.z) * .4 + s, P = (bank, x, y, z, sx, sy, sz, color, rx = 0, rz = 0) => { const co = Math.cos(yaw), n = Math.sin(yaw); t.at(q.x + x * co + z * n, y, q.z + z * co - x * n, sx, sy, sz, yaw, rx, rz); bank.put(color); };
    if (Math.hypot(camera.position.x - q.x, camera.position.z - q.z) > 2.6) { P(t.cube, 0, .18, 0, 1.9, .36, 1.9, 0x5b5668); P(t.cube, 0, .5, 0, 1.45, .32, 1.45, 0x6b6478); P(t.cube, 0, 1.35, 0, 1.05, 1.4, .95, 0x5f5a6e); P(t.cube, 0, 2.55, 0, 1.3, 1, 1.12, 0x6b6478); P(t.cube, 0, 3.12, 0, 1.5, .2, 1.3, 0x4f4a5c); for (const e of [-1, 1]) { P(t.spike, e * .62, 3.62, 0, .5, .62, .5, 0xe4d8c0, 0, -e * .35); P(t.dark, e * .3, 2.68, .52, .22, .16, .12, 0); P(t.hot, e * .3, 2.68, .6, .13 * up + .02, .09 * up + .02, .05, c); P(t.cube, e * .72, 1.5, .1, .3, .8, .4, 0x4f4a5c, 0, e * .12); } P(t.dark, 0, 2.3, .54, .4, .07 + (q.at === 1 ? .08 : 0), .08, 0); for (let i = 0; i < 3; i++) P(t.hot, 0, .95 + i * .36, .49, .12, .05, .03, q.at === 2 ? 0x4a4656 : c); } t.at(q.x, .04, q.z, 1.9, 1, 1.9); t.floor.put(0x1a2418);
    if (q.at === 0) { t.at(q.x, .07, q.z, 2.3 + Math.sin(time * 2) * .1, 1, 2.3 + Math.sin(time * 2) * .1, time * .6); t.rings.put(c); if (!still && rollFx() < .1) particles(q.x + rollFx() * 2 - 1, .4, q.z + rollFx() * 2 - 1, 1, c, .4, 3, 1.1, 'drop'); }
    if (q.at === 1) { const r = L.TOTEM.r, n = 34; for (const k of [1, 1.035]) { t.at(q.x, .08 + k * .02, q.z, r * k, 1, r * k, time * .1 * k); t.rings.put(c); } for (let i = 0; i < n; i++) { const a = i / n * TAU + (still ? 0 : time * .12), h = 2.4 + Math.sin(time * 3 + i * 1.9) * .5, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; t.at(x, h / 2, z, .34, h, .34, a); t.aura.put(i % 2 ? 0xff3f5a : 0xb04bff); t.at(x, h * .4, z, .07, h * .8, .07, a); t.hot.put(i % 2 ? 0xff5a72 : 0xc77bff); } }
  }
  const pillar = (t, x, z, wide, color, time) => { t.at(x, 34, z, wide, 68, wide, time * .4); t.aura.put(color); t.at(x, 34, z, wide * .45, 68, wide * .45, -time * .6); t.aura.put(color); };
  function drawCrown(t, time) {
    let best = null, top = 1; for (const [id, p] of publicRoom.roster) if ((p.duel || 0) > top) { top = p.duel; best = id; } const m = best !== null && modelOf(best); if (!m || !m.root?.visible) return; const y = m.root.position.y + 2.35 * (m.size || 1) + (settings.reduced ? 0 : Math.sin(time * 2.2) * .1), a = settings.reduced ? 0 : time * 1.3;
    for (let i = 0; i < 10; i++) { const b = a + i * TAU / 10, x = m.x + Math.sin(b) * .46, z = m.z + Math.cos(b) * .46; t.at(x, y, z, .31, .2, .08, b); t.hot.put(i % 2 ? 0xffc93c : 0xffb520); if (i % 2 === 0) { t.at(x, y + .24, z, .2, .2, .2, b); t.spike.put(0xffc93c); t.at(x, y + .46, z, .075); t.hot.put(0xff4f6a); } } t.at(m.x, .07, m.z, 1.5, 1, 1.5, time); t.rings.put(0xffc93c); if (rollFx() < .08) particles(m.x, y, m.z, 1, 0xffe08a, 1, 1.5, .7, 'drop');
  }
  const LOOK = { gloop: ['granny', 4], pip: ['post', 3], lou: ['gent', 2], dot: ['kid', 5], rolf: ['guard', 7], basil: ['cook', 6] }; // [body, skin]
  function drawFolk(t, time) {
    const day = folk(), p = me(); if (!W.inTown(p.x, p.z, 20)) return;
    for (const e of L.errands) {
      if (far(e.at, p) > 46) continue; const s = .72, near = far(e.at, p) < 6, hop = settings.reduced ? 0 : Math.abs(Math.sin(time * 2.4 + e.at.x)) * .1, yaw = near ? Math.atan2(p.x - e.at.x, p.z - e.at.z) : e.at.x, o = { x: e.at.x, y: hop, z: e.at.z, size: s, yaw, flash: 0 }; const body = LOOK[e.id], asks = !day.done.includes(e.id), sculpted = body && typeof SlimoCity === 'object' ? SlimoCity.person(t, body[0], { x: e.at.x, y: 0, z: e.at.z, yaw, s, hue: body[1], id: e.at.x | 0, t: settings.reduced ? 2 : time, do: near && asks ? 'talk' : !near && asks && Math.sin(time * .9 + e.at.x) > .2 ? 'wave' : '', talk: near && asks ? 1 : 0 }) : false; if (!sculpted) t.slime(o, e.color, ''); t.at(o.x, .04, o.z, s * 1.25, 1, s * 1.25); t.floor.put(0x1a2418); const top = (sculpted ? 0 : hop) + s * (sculpted ? 2.6 : 1.72), q = { x: o.x, y: top, z: o.z, yaw };
      if (sculpted) ; else if (e.hat === 'top') { side(t, q, s, 0, 0, 0, 1.1, .1, 1.1, t.cube, 0x2a2233); side(t, q, s, 0, .36, 0, .64, .66, .64, t.cube, 0x2a2233); } else if (e.hat === 'cap') { side(t, q, s, 0, -.08, 0, .6, .3, .6, t.ball, 0x2f5fbf); side(t, q, s, 0, -.1, .6, .4, .06, .34, t.ball, 0x2f5fbf); } else if (e.hat === 'cone') { side(t, q, s, 0, .12, 0, .62, .5, .62, t.ball, 0xffffff); side(t, q, s, 0, -.12, 0, .56, .2, .56, t.ball, 0xe8eef4); } else if (e.hat === 'bow') for (const k of [-1, 1]) side(t, q, s, k * .3, .06, 0, .28, .2, .13, t.ball, 0xff7fa8, k * .3); else if (e.hat === 'sprout') { side(t, q, s, 0, .2, 0, .05, .25, .05, t.ball, 0x5f9a4a); for (const k of [-1, 1]) side(t, q, s, k * .22, .42, 0, .24, .07, .14, t.ball, 0x8fd45f, k * .4); }
      const done = day.done.includes(e.id), ready = day.now?.id === e.id && complete(e); if (!done && (!day.now || ready)) { const y = top + .75 + Math.sin(time * 3) * .08; t.at(o.x, y + .2, o.z, .1, .3, .1, time * 1.5); t.hot.put(0xffd23c); t.at(o.x, y - .22, o.z, .1); t.hot.put(0xffd23c); }
    }
    const e = day.now && L.errands.find(q => q.id === day.now.id); if (!e?.spots) return; for (const [i, s] of e.spots.entries()) { if (day.now.got.includes(i) && e.what !== 'flame') continue; if (far(s, p) > 60) continue; const q = { x: s.x, y: .35, z: s.z, yaw: time * (e.what === 'hen' ? .7 : 1.6) };
      if (e.what === 'hen' && typeof SlimoCity === 'object' && SlimoCity.hen(t, { x: s.x, z: s.z, yaw: Math.sin(time * .7 + i) * 2, s: 1, t: time, id: i })) ; else if (e.what === 'hen') { q.y = .36 + Math.abs(Math.sin(time * 5 + i)) * .08; side(t, q, .36, 0, 0, 0, 1, .9, 1.2, t.ball, 0xfffaf0); side(t, q, .36, 0, .95, .7, .55, .55, .55, t.ball, 0xfffaf0); side(t, q, .36, 0, 1.5, .7, .12, .28, .4, t.ball, 0xff4f4f); side(t, q, .36, 0, .9, 1.35, .16, .24, .16, t.spike, 0xffb03c, 0, 1.57); for (const k of [-1, 1]) side(t, q, .36, k * .3, 1.05, 1.15, .1, .13, .08, t.dark, 0); } else if (e.what === 'letter') { q.y = 1.1 + Math.sin(time * 2) * .1; side(t, q, 1, 0, 0, 0, .7, .46, .05, t.cube, 0xfff6e0); side(t, q, 1, 0, .02, .035, .12, .12, .02, t.hot, 0xff5a5a); } else if (e.what === 'flame') { const lit = day.now.got.includes(i); q.y = 1.6; side(t, q, 1, 0, 0, 0, .16, .26 + Math.sin(time * 11) * .04, .16, t.hot, lit ? 0xffc24a : 0x6a6a7a); if (lit) continue; } else if (e.what === 'balloon') { q.y = 2 + Math.sin(time * 1.4) * .2; side(t, q, 1, 0, 0, 0, .5, .6, .5, t.ball, 0xff3f3f); side(t, q, 1, 0, -1, 0, .015, .9, .015, t.rod, 0xffffff); } else { side(t, q, 1, 0, .7, 0, .07, 1.5, .07, t.rod, 0xe8e0cc); side(t, q, 1, .34, 1.2, 0, .6, .4, .04, t.cube, 0x58ddba); }
      t.at(s.x, .07, s.z, 1.1, 1, 1.1, time); t.rings.put(0xffd45c); }
  }
  function draw(dt, t, time) {
    if (!inWorld()) return; const p = me(), m = fighters[0], now = performance.now(), last = LAND.G.last, age = last ? (now - last.at) / 1000 : 9;
    // The ring around you while a finisher is possible. It closes as the time runs out.
    const pair = age < R.COMBO_WINDOW && LAND.slots.map(id => R.combos[last.id + '>' + id]).find(Boolean); if (pair && p.hp > 0) { const k = 1 - age / R.COMBO_WINDOW, r = 1.1 + k * 1.15, n = 18, pulse = settings.reduced ? 0 : Math.sin(time * 14) * .05; t.at(m.x, .09, m.z, r + pulse, 1, r + pulse, time * 2); t.rings.put(pair.color); t.at(m.x, .1, m.z, r * .86, 1, r * .86, -time * 3); t.rings.put(0xffffff); for (let i = 0; i < n; i++) { if (i / n > k) break; const a = -i / n * TAU + view.yaw + Math.PI, h = .32 + Math.sin(time * 9 + i) * .06; t.at(m.x + Math.sin(a) * r, h / 2 + .06, m.z + Math.cos(a) * r, .09, h, .09, a); t.hot.put(i % 3 ? pair.color : 0xffffff); } }
    for (const q of U.totems) if (far(q, p) < 75) drawTotem(t, q, time);
    for (const [id, a] of U.affix) { const o = VIEW.find(id); if (!o) continue; const c = L.affixes[a].color, r = o.size * 1.5; t.at(o.x, .09, o.z, r * 1.15, 1, r * 1.15, -time * 2); t.rings.put(c); for (let i = 0; i < 3; i++) { const b = time * (a === 'swift' ? 6 : 2.4) + i * 2.1, y = .9 * o.size + Math.sin(time * 3 + i * 2) * .25; t.at(o.x + Math.sin(b) * r, y, o.z + Math.cos(b) * r, .14, .2, .14, b); (a === 'explosive' ? t.hot : t.gem).put(c); } }
    for (const [x, z, raid] of U.beams) { pillar(t, x, z, raid ? 1.8 : 1, raid ? 0x1f8a5a : 0x8a6212, settings.reduced ? 0 : time); }
    for (let i = U.ghosts.length - 1; i >= 0; i--) { const g = U.ghosts[i]; g.t += dt; if (g.t >= g.time) { U.ghosts.splice(i, 1); continue; } const s = .85 + g.t * .3; t.at(g.x, .7, g.z, s, s * .9, s); t.film.put(0xb9a0ff); for (const e of [-1, 1]) { t.at(g.x + e * .26, .95, g.z + .6, .12, .16, .08); t.dark.put(0); } }
    drawPets(t, time, dt); drawCrown(t, time); drawFolk(t, time);
  }

  // ------------------------------------------------------------ every frame
  let checkAt = 0, dayAt = 0;
  // Which land's air you breathe, and how deep in it you are.
  const airAt = p => { if (WORLD.sea.atSea(p.x, p.z)) return { id: 'sea', deep: Math.min(1, (WORLD.sea.ring(p.x, p.z) - 1) * 6) }; const q = WORLD.landAt(p.x, p.z), d = Math.hypot(q.x - p.x, q.z - p.z); return { id: q.id, deep: WORLD.home(p.x, p.z) ? 0 : Math.max(0, Math.min(1, (q.r + 34 - d) / 46)) }; };
  function frame(dt) {
    const now = performance.now(); if (now > dayAt) { dayAt = now + 120; if (inMeadow()) DAY.paint({ sun, hemisphere, rim, fog: meadowFog, sky: groveSky.material, renderer }, Date.now(), inWorld(), airAt(me()), globalThis.SlimoWeather?.now.cloud || 0); }
    if (!inWorld()) { if (!$('boardPanel').hidden) closeBoard(true); if (!$('mutPanel').hidden) closeMut(true); me().pace = U.pace = 1; return; } const p = me(), flow = $('landFlow'), on = U.streak > 2 && p.hp > 0; flow.hidden = !on; p.pace = U.pace;
    if (on) { const s = L.STREAK[U.tier]; setText($('flowText'), U.streak + ' hits' + (U.tier ? ' ×' + s.mult : '')); flow.dataset.tier = U.tier; $('flowBar').style.width = Math.max(0, 1 - (now - U.streakAt) / (L.STREAK_WAIT * 1000)) * 100 + '%'; }
    const last = LAND.G.last, live = last && now - last.at < R.COMBO_WINDOW * 1000; for (const [i, id] of LAND.slots.entries()) { const b = $('landBar').children[i], c = live && R.combos[last.id + '>' + id]; if (!b) continue; const name = c ? c.name : ''; if (b.dataset.combo !== name) { b.dataset.combo = name; b.classList.toggle('primed', !!c); } }
    const g = U.curse; if (g) LAND.G.swarm = { left: g.foes, until: now + 400, text: 'Curse: ' + g.foes + ' left · ' + g.left + ' s' }; const raid = U.beams.find(b => b[2]), box = $('landRaid'); { const d = raid ? Math.hypot(raid[0] - p.x, raid[1] - p.z) : 0; box.hidden = !raid || d < 36 || d > 700 /* that far away it is no news */ || !!LAND.shopping; } if (raid) { setText($('raidText'), 'Colossal Slime · ' + Math.round(Math.hypot(raid[0] - p.x, raid[1] - p.z)) + ' m'); $('raidBar').style.width = raid[3] / 10 + '%'; }
    const name = $('landZone'), hush = $('callout').hidden && $('landPrompt').hidden ? '' : 'hidden'; if (name.style.visibility !== hush) name.style.visibility = hush;
    if (now < checkAt) return; checkAt = now + 250; errandStep(); const owed = L.owed(hero().muts, hero().level).length; $('landSkills').classList.toggle('owed', owed > 0);
    // A choice waits until nothing is trying to eat you.
    if (owed && !U.later && !busy() && !activeOverlay && p.hp > 0 && now - (LAND.G.fought || 0) > 4000 && !U.curse && now - (U.joinedAt ||= now) > 3000 && hero().seen.includes('tree') && !VIEW.all().some(m => m.hp > 0 && m.flags & 8 && far(m, p) < 14)) openMut();
  }

  // ------------------------------------------------------------ mutations
  const picture = name => LAND.drawing(name);
  function openMut() {
    const level = L.owed(hero().muts, hero().level)[0]; if (!level) return; resetInputs(); $('mutPanel').hidden = false; document.body.classList.add('in-board'); LAND.pause(true); playSound('charged'); setText($('mutTitle'), 'Level ' + level + ' mutation'); setText($('mutNote'), 'Pick one for ' + L.mutations[L.choices(level)[0]].move.toLowerCase() + '. You can swap it later in Skills.');
    $('mutCards').replaceChildren(...L.choices(level).map((id, i) => { const m = L.mutations[id], b = button('mut-card', undefined, () => pick(level, id, b)), art = el('span', 'mut-art'); b.style.setProperty('--d', i * .07 + 's'); b.style.setProperty('--c', ['#8ff0c8', '#ffd45c', '#c9a4ff'][i]); art.append(picture(m.icon)); b.append(art, el('b', '', m.name), el('span', '', m.text)); return b; })); $('mutCards').firstElementChild.focus({ preventScroll: true });
  }
  function closeMut(quiet) { if ($('mutPanel').hidden) return; $('mutPanel').hidden = true; document.body.classList.remove('in-board'); LAND.pause(false); resetInputs(); if (!quiet) playSound('back'); }
  function pick(level, id, card) { if (U.picking) return; U.picking = true; hero().muts = { ...hero().muts, [level]: id }; store(); LAND.tellHero(); card.classList.add('picked'); playSound('upgrade'); vibrate('heavy'); setTimeout(() => { U.picking = false; closeMut(true); starburst(me().x, 1.2, me().z, 0x8ff0c8, true); shockRing(me().x, .1, me().z, .4, 5, 0x8ff0c8, .6, 1); SlimoMotion.kick(fighters[0], 0, 1, 10); callout(L.mutations[id].name, L.mutations[id].text, 2.6); }, settings.reduced ? 60 : 420); }

  // ------------------------------------------------------------ the other pages of the skill panel
  const PAGES = [['skills', 'Upgrades'], ['muts', 'Mutations'], ['souls', 'Souls'], ['pets', 'Pets'], ['far', 'Arsenal']];
  function treeTabs() {
    const h = hero(), box = $('treeTabs'), extra = $('treeExtra'); box.replaceChildren(...PAGES.map(([id, name]) => { const b = button('', name, () => { U.tab = id; playSound('ui'); LAND.drawTree(); extra.scrollTop = 0; }); b.setAttribute('aria-pressed', String(U.tab === id)); return b; })); const other = U.tab !== 'skills', top = extra.scrollTop; $('treePanel').classList.toggle('other', other); extra.hidden = !other; $('treePanel').classList.remove('far'); if (!other) return; extra.replaceChildren();
    const art = (inner, color) => { const a = el('span', 'row-art'); a.style.setProperty('--c', color); a.append(inner); return a; };
    if (U.tab === 'far') { globalThis.SlimoFarhandUI?.page(extra, t => { U.tab = t; playSound('ui'); LAND.drawTree(); }); return; }
    if (U.tab === 'muts') for (const level of L.MUT_LEVELS) {
      const got = h.muts?.[level], open = h.level >= level, sec = el('section', 'mut-row' + (open ? '' : ' locked')); sec.append(el('h3', '', L.mutations[L.choices(level)[0]].move), el('em', '', open ? got ? 'Swap: ' + num(L.swapCost(h.level)) + ' coins' : 'Choose one' : 'Level ' + level));
      for (const id of L.choices(level)) { const m = L.mutations[id], on = got === id, b = button('mut-pick' + (on ? ' on' : ''), undefined, () => { if (on || !open) return; const cost = got ? L.swapCost(h.level) : 0; if (SAVE.get().coins < cost) return toast('You need ' + num(cost) + ' coins to swap.'); SAVE.get().coins -= cost; h.muts = { ...h.muts, [level]: id }; store(); LAND.tellHero(); LAND.drawHero(); playSound('upgrade'); LAND.drawTree(); }); b.disabled = !open; b.setAttribute('aria-pressed', String(on)); b.append(picture(m.icon)); const w = el('span'); w.append(el('b', '', m.name), el('i', '', m.text)); b.append(w); sec.append(b); } extra.append(sec);
    }
    const wear = (key, id, on) => { const b = button(on ? '' : 'primary', on ? 'Take off' : 'Wear', () => { h[key] = on ? '' : id; store(); LAND.tellHero(); playSound(on ? 'back' : 'upgrade'); LAND.drawTree(); }); return b; };
    if (U.tab === 'souls') for (const [id, s] of Object.entries(L.souls)) { const own = h.bosses[id] > 0, r = row(s.name, own ? s.text : 'Beat the ' + R.kinds[id].name + ' to win it. ' + s.text, ...(own ? [wear('soul', id, h.soul === id)] : [])); r.prepend(art(el('i', 'soul'), hex(s.color))); r.classList.toggle('locked', !own); r.classList.toggle('worn', h.soul === id); extra.append(r); }
    if (U.tab === 'pets') for (const id of L.petIds) { const q = L.pets[id], [n, of] = q.need(h), own = n >= of, r = row(q.name, own ? q.text : q.how + (of > 1 ? ' (' + Math.min(n, of) + '/' + of + ')' : '') + '. ' + q.text, ...(own ? [wear('pet', id, h.pet === id)] : [])); r.prepend(art(el('i', 'pet'), hex(q.color))); r.classList.toggle('locked', !own); r.classList.toggle('worn', h.pet === id); extra.append(r); } if (U.tab === 'pets') extra.append(el('p', 'shop-note', 'Every pet also fetches coins from far away.')); extra.scrollTop = top;
  }

  // ------------------------------------------------------------ fusing at the forge
  function fuseStall(grid, redraw) {
    const h = hero(), s = SAVE.get(), B = globalThis.SlimoBag; U.fuse = U.fuse.filter(i => h.bag.includes(i)); const r = U.fuse[0]?.r, cost = r === undefined ? null : GEAR.fuseCost(r), next = GEAR.rarities[(r ?? 0) + 1]; grid.classList.add('rows');
    const board = el('div', 'fuse'), slots = el('div', 'fuse-slots'); for (let i = 0; i < 3; i++) { const it = U.fuse[i], b = it ? B.cell(it, () => { U.fuse.splice(i, 1); playSound('back'); redraw(); }) : el('span', 'gear-cell none'); slots.append(b); } const out = el('span', 'fuse-out'); out.style.setProperty('--c', hex(cost ? next.color : 0x55665c)); out.append(el('b', '', cost ? next.name : '?')); slots.append(el('i', 'fuse-arrow', '→'), out); board.append(slots);
    const ready = U.fuse.length === 3, can = ready && s.coins >= cost.coins, go = button('primary', !r && r !== 0 ? 'Pick three of one rarity' : !ready ? 'Pick ' + (3 - U.fuse.length) + ' more ' + GEAR.rarities[r].name : 'Fuse for ' + num(cost.coins) + ' coins', () => {
      const made = GEAR.fuse(U.fuse); if (!made) return; s.coins -= cost.coins; h.bag = h.bag.filter(i => !U.fuse.includes(i)); U.fuse = []; made.n = 1; h.bag.push(made); count('fused'); store(); LAND.tellHero(); LAND.drawHero(); const c = GEAR.rarities[made.r].color; playSound(made.r > 3 ? 'victory' : 'upgrade'); starburst(me().x, 1.3, me().z, c, true); particles(me().x, 1.2, me().z, 50, c, 5, 8, 1, 'drop'); shockRing(me().x, .1, me().z, .4, 5, c, .6, 1); SlimoMotion.kick(fighters[0], 0, 1, 9); vibrate('heavy'); B.card(made, 'Fused: ' + GEAR.rarities[made.r].name + (made.p ? ' · ' + GEAR.perks[made.p].name : '')); redraw();
    }); go.disabled = !can; const fill = button('', 'Fill', () => { const free = h.bag.filter(i => i.r < GEAR.MYTHIC && !U.fuse.includes(i)), want = U.fuse.length ? [r] : [0, 1, 2, 3, 4]; for (const k of want) { const list = free.filter(i => i.r === k).sort((a, b) => GEAR.score(a) - GEAR.score(b)), need = 3 - U.fuse.length; if (list.length >= need) { U.fuse.push(...list.slice(0, need)); playSound('ping'); redraw(); return; } } toast('You need three items of the same rarity.'); }); fill.disabled = ready;
    const doing = el('div', 'fuse-do'); doing.append(fill, go); board.append(doing, el('p', 'shop-note', 'Three things of one rarity become one better thing. It costs only coins.')); grid.append(board);
    const bag = el('div', 'fuse-bag'); for (const it of h.bag.filter(i => i.r < GEAR.MYTHIC && !U.fuse.includes(i)).sort((a, b) => a.r - b.r || GEAR.score(a) - GEAR.score(b))) { const b = B.cell(it, () => { if (U.fuse.length > 2) return; if (U.fuse.length && U.fuse[0].r !== it.r) U.fuse = []; U.fuse.push(it); playSound('ui'); redraw(); }); if (r !== undefined && it.r !== r) b.classList.add('dim'); bag.append(b); } if (!bag.childElementCount) bag.append(el('p', 'shop-note', 'Your bag is empty. What you wear is safe here.')); grid.append(bag);
  }

  // ------------------------------------------------------------ bounties
  const homeLevel = () => hero().level;
  function contracts() {
    const h = hero(), at = Math.floor(Date.now() / L.BOUNTY_TIME); if (h.board?.at !== at) { h.board = { at, level: homeLevel(), list: [0, 1, 2].map(() => ({ h: 0, paid: false })) }; store(); } return L.contracts(h.board.at * L.BOUNTY_TIME, h.board.level, R).list.map((q, i) => ({ ...q, ...h.board.list[i], i }));
  }
  const many = s => /(s|sh|ch|x)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : s + 's', bountyText = q => q.k === 'hunt' ? 'Beat ' + q.n + ' ' + many(R.kinds[q.t].name) : q.k === 'rush' ? 'Beat the ' + R.kinds[q.t].name + ' in under ' + q.s / 60 + ' minutes' : 'Use ' + q.n + ' combo finishers';
  function bounty(k, kind, time) {
    const q = contracts().find(q => q.k === k && !q.paid && (!q.t || q.t === kind) && (!q.s || time <= q.s)); if (!q) return; const own = hero().board.list[q.i]; own.h++; if (own.h >= q.n) { own.paid = true; SAVE.get().coins += q.coins; count('bounties'); setTimeout(() => { callout('Bounty done!', '+' + num(q.coins) + ' coins', 2.4); playSound('victory'); }, k === 'rush' ? 3600 : 500); } store();
  }

  // ------------------------------------------------------------ townsfolk
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function folk() { const h = hero(); if (h.folk?.day !== today()) h.folk = { day: today(), done: [], now: null }; return h.folk; }
  const complete = e => { const n = folk().now; return !!n && n.id === e.id && (e.kills ? n.h >= e.kills : n.got.length >= e.spots.length); };
  function errandSpot() { const n = folk().now, e = n && L.errands.find(q => q.id === n.id); if (!e) return null; if (complete(e)) return { x: e.at.x, z: e.at.z, near: 2.4, name: e.name, color: 0xffd45c }; if (!e.spots) return null; const s = e.spots.map((s, i) => ({ ...s, i })).filter(s => !n.got.includes(s.i)).sort((a, b) => far(a, me()) - far(b, me()))[0]; return { x: s.x, z: s.z, near: 1.2, name: e.title, color: 0xffd45c }; }
  function errandStep() { const n = folk().now, e = n && L.errands.find(q => q.id === n.id); if (!e?.spots || me().hp <= 0) return; for (const [i, s] of e.spots.entries()) if (!n.got.includes(i) && far(s, me()) < 2) { n.got.push(i); store(); playSound('ping'); particles(s.x, 1, s.z, 18, 0xffd45c, 3, 5, .6, 'drop'); toast(complete(e) ? 'All done. Back to ' + e.name + '!' : e.title + ': ' + n.got.length + ' of ' + e.spots.length); } }
  function errandKill() { const n = folk().now, e = n && L.errands.find(q => q.id === n.id); if (!e?.kills || n.h >= e.kills) return; n.h++; if (n.h === e.kills) toast(e.name + ' will be happy. Go and tell them!'); store(); }

  // ------------------------------------------------------------ one panel for the board, the stone and a chat
  // What you can use right here. slimo-land.js shows it on the same button as the shopkeepers.
  function reach() {
    const p = me(); if (busy()) return null; const secret = globalThis.SlimoSecretsUI?.reach() || globalThis.SlimoPlaysUI?.reach() || globalThis.SlimoStoryUI?.reach(); if (secret) return secret; for (const t of U.totems) if (t.at === 0 && far(t, p) < 4.2) return U.atTotem?.id === t.id ? U.atTotem : U.atTotem = { id: t.id, text: 'Wake the cursed totem', run() { if (publicRoom.ws?.readyState === 1) publicRoom.ws.send(JSON.stringify({ t: 'totem', id: t.id })); } };
    if (W.inTown(p.x, p.z)) for (const e of L.errands) if (far(e.at, p) < 2.6) return e.prompt ||= { id: e.id, text: (coarse ? 'Tap to talk to ' : 'Talk to ') + e.name, run: () => chat(e) }; return null;
  }
  function openBoard(title, note) { resetInputs(); $('boardPanel').hidden = false; document.body.classList.add('in-board'); LAND.pause(true); setText($('boardTitle'), title); setText($('boardNote'), note || ''); $('boardTabs').replaceChildren(); $('boardBody').replaceChildren(); playSound('ui'); $('boardClose').focus({ preventScroll: true }); return $('boardBody'); }
  function closeBoard(quiet) { if ($('boardPanel').hidden) return; $('boardPanel').hidden = true; document.body.classList.remove('in-board'); LAND.pause(false); resetInputs(); if (!quiet) playSound('back'); }
  function chat(e) {
    const day = folk(), box = openBoard(e.name, ''), done = day.done.includes(e.id), ready = complete(e), pay = L.errandPay(hero().level).coins, mine = day.now?.id === e.id; box.append(el('p', 'folk-say', done ? e.thanks : ready ? e.thanks : e.ask)); if (done) return box.append(el('p', 'shop-note', 'Come back tomorrow.')); box.append(el('p', 'shop-note', e.title + ' · ' + num(pay) + ' coins and a treat'));
    if (ready) box.append(button('primary', 'Here you go!', () => { day.done.push(e.id); day.now = null; SAVE.get().coins += pay; count('errands'); const list = Object.keys(R.treats).filter(id => id !== 'feast'); hero().meal = { id: list[(L.errands.indexOf(e) + new Date().getDate()) % list.length], until: Date.now() + R.TREAT_TIME * 1000 }; store(); LAND.tellHero(); LAND.drawHero(); closeBoard(true); playSound('victory'); callout('Thank you!', '+' + num(pay) + ' coins and ' + R.treats[hero().meal.id].name, 2.4); particles(me().x, 1.2, me().z, 40, 0xffd45c, 4, 7, .9, 'drop'); globalThis.SlimoGuide.set(null); }));
    else if (mine) box.append(el('p', 'folk-now', e.kills ? day.now.h + ' of ' + e.kills : day.now.got.length + ' of ' + e.spots.length), button('primary', 'Show me the way', () => { closeBoard(true); guideErrand(e); }));
    else { if (day.now) box.append(el('p', 'shop-note', 'This replaces the errand you are on.')); box.append(button('primary', 'I will help', () => { day.now = { id: e.id, got: [], h: 0 }; store(); closeBoard(true); guideErrand(e); })); }
  }
  function guideErrand(e) { const s = errandSpot(); if (s) { globalThis.SlimoGuide.set(s, errandSpot); toast('Follow the arrows.'); } else toast(e.title + '. Then come back.'); }
  function thing(id) { if (id === 'bounty') return bountyBoard(); if (id === 'monument') return stone(U.board || 'gauntlet'); }
  function bountyBoard() {
    const list = contracts(), left = Math.ceil((L.BOUNTY_TIME - Date.now() % L.BOUNTY_TIME) / 60000), box = openBoard('Bounty board', 'New bounties in ' + (left > 59 ? Math.floor(left / 60) + ' h ' : '') + left % 60 + ' min. They count by themselves.'); for (const q of list) { const n = Math.min(q.h, q.n), tag = el('em', '', q.paid ? 'Paid' : q.n > 1 ? n + '/' + q.n : 'Open'), r = row(bountyText(q), num(q.coins) + ' coins', tag); r.classList.toggle('worn', q.paid); const bar = el('i', 'bar'), fill = el('u'); fill.style.width = (q.paid ? 100 : n / q.n * 100) + '%'; bar.append(fill); r.firstElementChild.append(bar); box.append(r); }
    const day = folk(); box.append(el('p', 'shop-note', day.done.length < 6 ? 'Slimes with a golden ! in town have small errands too: ' + day.done.length + ' of 6 done today.' : 'You helped everyone in town today.'), el('p', 'shop-note', 'Rumours: ' + (globalThis.SlimoSecretsUI?.summary() || '')));
  }
  const own = id => id === 'gauntlet' ? SAVE.get().best.wave || 0 : hero().times?.[id] || 0, show = (id, v) => id === 'gauntlet' ? v + (v === 1 ? ' wave' : ' waves') : clockText(v);
  async function stone(id) {
    U.board = id; const box = openBoard('Stone of Champions', id === 'gauntlet' ? 'Most waves in the Endless Gauntlet' : 'Fastest win against the ' + R.kinds[id].name), turn = ++U.asked; $('boardTabs').replaceChildren(...Object.keys(L.boards).map(k => { const b = button('', k === 'gauntlet' ? 'Gauntlet' : R.kinds[k].name.split(' ').at(-1), () => stone(k)); b.setAttribute('aria-pressed', String(k === id)); return b; }));
    const mine = own(id), best = el('p', 'shop-note', mine ? 'Your best: ' + show(id, mine) : 'You are not on the stone yet.'); box.append(best); const list = el('ol', 'stone'); list.append(el('p', 'shop-note', 'Reading the stone…')); box.append(list);
    try { const q = await slimoApi('boards?board=' + id); if (turn !== U.asked) return; list.replaceChildren(...q.top.slice(0, 10).map((r, i) => { const li = el('li', r.name === slimoAccount?.username ? 'me' : ''); li.append(el('b', '', i + 1), el('span', '', String(r.name).slice(0, 20)), el('em', '', show(id, r.value) + (r.sure ? ' ✓' : ''))); return li; })); if (!q.top.length) list.append(el('p', 'shop-note', 'Nobody yet. Be the first!')); if (!slimoAccount?.username) box.append(el('p', 'shop-note', 'Sign in from the start page to put your name here.')); else if (q.top.some(r => r.sure)) box.append(el('p', 'shop-note', '✓ measured by the server in the world.')); }
    catch { if (turn === U.asked) list.replaceChildren(el('p', 'shop-note', 'The online list cannot be reached right now.')); }
  }
  function post(board, value) { if (!slimoAccount?.username || L.cleanScore(board, value) === null) return; (U.posts ||= []).push([board, value]); if (U.posting) return; U.posting = true; const next = async () => { const q = U.posts.shift(); if (!q) { U.posting = false; return; } try { await slimoApi('score', { board: q[0], value: q[1] }); } catch {} setTimeout(next, 3500); }; void next(); }

  // ------------------------------------------------------------ online saves
  // The server keeps one save per account and counts versions. We remember the version we last agreed on.
  const C = { rev: 0, sent: '', state: '', found: null, busy: false, user: '' }, KEY = 'slimoCloud1', print = s => { const t = JSON.stringify(s); let n = 7; for (let i = 0; i < t.length; i++) n = Math.imul(n, 31) + t.charCodeAt(i) | 0; return t.length + ':' + n; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ user: C.user, rev: C.rev, sent: C.sent })); } catch {} };
  const same = (a, b) => { const plain = s => { const q = SOLO.readSave(JSON.parse(JSON.stringify(s))); delete q.daily; return JSON.stringify(q); }; return plain(a) === plain(b); };
  // Before 10.44 the server forgot these parts. An online save from then takes them from this device instead of losing them.
  const LOST = ['ship', 'fish', 'games', 'trade', 'treasure']; function found(q) { const raw = q.save, own = SAVE.get().world, gone = LOST.filter(k => raw.world && !(k in raw.world) && own[k]); if (gone.length) raw.world = { ...raw.world, ...Object.fromEntries(gone.map(k => [k, own[k]])) }; return { save: SOLO.readSave(raw), rev: q.rev, at: q.at || 0, gone: gone.length > 0 }; }
  // The save of the account goes on by itself. What was on this device is not thrown away: it is kept beside it and can be brought back in the menu, under Save.
  const BACK = 'slimoSaveBefore'; let before = null; try { before = JSON.parse(localStorage.getItem(BACK) || 'null'); } catch {} const putAside = () => { before = { at: Date.now(), user: C.user, save: JSON.parse(JSON.stringify(SAVE.get())) }; try { localStorage.setItem(BACK, JSON.stringify(before)); } catch {} };
  function bringBack() { if (!before || C.busy || mode !== 'lobby') return toast('Go back to the start page first.'); const s = SOLO.readSave(before.save); putAside(); SAVE.replace(s); C.sent = ''; toast('The save of this device is back.'); void cloud(true); }
  function takeOnline() { const f = C.found; if (!f) return; putAside(); C.found = null; C.rev = f.rev; C.sent = f.gone ? '' : print(f.save); C.state = 'ok'; keep(); SAVE.replace(f.save); drawCloud(); ask(); toast('Your online save is loaded.'); }
  function takeHere() { if (!C.found) return; C.rev = C.found.rev; C.found = null; C.sent = ''; C.state = ''; toast('This save is now your online save.'); void cloud(true); }
  // It changes on the start page only, never under somebody who is playing.
  function ask() { if (C.state === 'choose' && C.found && mode === 'lobby' && !C.busy) takeOnline(); }
  const tell = s => 'level ' + s.world.level + ', ' + num(s.coins) + ' coins';
  async function cloud(force) {
    const user = slimoAccount?.username; if (!user || C.busy || C.state === 'choose' && !force) return drawCloud(); C.busy = true;
    try {
      if (C.user !== user) {
        let was = {}; try { was = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {} C.user = user; C.rev = was.user === user ? was.rev | 0 : 0; C.sent = was.user === user ? String(was.sent || '') : ''; const q = await slimoApi('save');
        if (!q.save) C.rev = 0; else if (q.rev !== C.rev || C.fresh) { const f = found(q); if (same(f.save, SAVE.get())) C.rev = q.rev; else { C.found = f; C.state = 'choose'; } } C.fresh = false;
      }
      if (C.state !== 'choose') { const now = print(SAVE.get()); if (now !== C.sent) { const q = await slimoApi('save', { save: SAVE.get(), rev: C.rev }); C.rev = q.rev; C.sent = now; keep(); } C.state = 'ok'; C.at = Date.now(); }
    } catch (e) { if (/Another device/.test(e.message)) { try { const q = await slimoApi('save'); C.found = found(q); C.state = 'choose'; if (mode !== 'lobby') toast('Another device saved to your account. That save is loaded on the start page.'); } catch {} } else { C.state = 'off'; C.at = Date.now(); if (!C.rev || C.fresh) C.user = ''; } }
    C.busy = false; drawCloud(); ask();
  }
  function drawCloud() {
    const box = $('cloudBox'); if (!box) return; const user = slimoAccount?.username; box.replaceChildren(); if (!user) return box.append(el('p', 'save-text', 'Sign in from the start page and your save is kept online too.'));
    if (C.state === 'choose' && C.found) { box.append(el('p', 'save-text', 'Online: ' + tell(C.found.save) + '. Here: ' + tell(SAVE.get()) + '. Which one do you want to keep?')); const d = el('div', 'save-do'); d.append(button('', 'Use the online save', takeOnline), button('', 'Keep this one', takeHere)); box.append(d); return; }
    const p = el('p', 'save-text', C.state === 'ok' ? 'Saved online for ' + user + '.' : C.state === 'off' ? 'The online save cannot be reached. Your progress is safe on this device.' : 'Checking your online save…'), d = el('div', 'save-do'); d.append(button('', 'Save online now', () => cloud(true))); box.append(p, d); if (before?.save && before.user === user) { const b = el('div', 'save-do'); b.append(button('', 'Bring back the save of this device', bringBack)); box.append(el('p', 'save-text', 'Your account goes first. This device had ' + tell(SOLO.readSave(before.save)) + '.'), b); }
  }
  setInterval(() => { const user = slimoAccount?.username || ''; if (user !== U.cloudUser) { U.cloudUser = user; C.user = ''; C.state = ''; C.found = null; if (user) { void cloud(); if (own('gauntlet')) post('gauntlet', own('gauntlet')); } else drawCloud(); } else if (user && Date.now() - (C.at || 0) > (C.state === 'off' ? 20000 : 180000)) void cloud(); if (C.state === 'choose') ask(); }, 4000);
  // Asked before the world opens: is it clear which save goes on? Null when it is. Whoever never signed in here never waits, nobody waits longer than 3.5 s.
  function settled() {
    const done = () => slimoBooted && (!slimoAccount?.username || C.user === slimoAccount.username && !C.busy && (C.state === 'ok' || C.state === 'off')); let known = ''; try { known = JSON.parse(localStorage.getItem(KEY) || '{}')?.user || ''; } catch {} if (done() || !known && !slimoAccount?.username) return null;
    return new Promise(go => { const from = performance.now(), look = () => { if (done() || performance.now() - from > 3500) return go(); if (slimoBooted && slimoAccount?.username && !C.busy) { if (U.cloudUser !== slimoAccount.username) { U.cloudUser = slimoAccount.username; C.user = ''; C.state = ''; C.found = null; } if (C.state === 'choose') ask(); else if (C.user !== U.cloudUser) void cloud(); } setTimeout(look, 90); }; look(); });
  }
  const signedIn = () => { C.fresh = true; C.user = ''; C.state = ''; C.found = null; U.cloudUser = slimoAccount?.username || ''; void cloud(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && slimoAccount?.username) void cloud(); });

  // ------------------------------------------------------------ the map, and the rest
  function map(c, to, unit) { globalThis.SlimoFishingUI?.map(c, to, unit); globalThis.SlimoSecretsUI?.map(c, to, unit); globalThis.SlimoPlaysUI?.map(c, to, unit); globalThis.SlimoStoryUI?.map(c, to, unit); globalThis.SlimoBossUI?.map(c, to, unit); for (const t of W.totems) { const live = U.totems.find(q => q.id === t.id); c.save(); c.translate(to.x(t.x), to.z(t.z)); c.rotate(Math.PI / 4); c.fillStyle = live?.at === 2 ? '#6a6476' : '#c06bff'; c.strokeStyle = '#1d1026'; c.lineWidth = unit * 2; c.beginPath(); c.rect(-5 * unit, -5 * unit, 10 * unit, 10 * unit); c.fill(); c.stroke(); c.restore(); } for (const [x, z, raid] of U.beams) { c.fillStyle = raid ? '#3fe0a0' : '#ffd23c'; c.strokeStyle = '#1a1408'; c.lineWidth = unit * 2.5; c.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 5 : 11) * unit, a = i * Math.PI / 5; c.lineTo(to.x(x) + Math.sin(a) * r, to.z(z) - Math.cos(a) * r); } c.closePath(); c.fill(); c.stroke(); } }
  const title = m => U.affix.has(m.id) ? L.affixes[U.affix.get(m.id)].name + ' ' : '';
  $('boardClose').onclick = () => closeBoard(); $('mutLater').onclick = () => { U.later = true; setTimeout(() => { U.later = false; }, 90000); closeMut(); };
  for (const id of ['boardPanel', 'mutPanel']) $(id).addEventListener('pointerdown', e => { if (e.target === $(id)) id === 'boardPanel' ? closeBoard() : $('mutLater').click(); });
  addEventListener('keydown', e => { if ($('boardPanel').hidden && $('mutPanel').hidden) return; if (['Tab', 'Enter', ' '].includes(e.key)) { e.stopImmediatePropagation(); return; } if (e.key === 'Escape') { $('boardPanel').hidden ? $('mutLater').click() : closeBoard(); e.preventDefault(); } e.stopImmediatePropagation(); }, true);
  function joined() { Object.assign(U, { joinedAt: performance.now(), later: false, streak: 0, tier: 0, pace: 1, totems: [], beams: [], curse: null }); U.affix.clear(); U.pets.clear(); news(); contracts(); }
  return { U, view, receive, event, draw, frame, joined, treeTabs, fuseStall, reach, thing, map, title, post, cloud, settled, signedIn, drawCloud, openMut, closeMut, contracts, folk, openBoard, closeBoard, C, get open() { return !$('boardPanel').hidden || !$('mutPanel').hidden; }, get owed() { return L.owed(hero().muts, hero().level).length; } };
})();
