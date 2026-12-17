'use strict';
// Draws and tells what slimo-plays.js and slimo-fights.js decide: the six activities, camps, lost slimes, things that fall
// from the sky, the arena ring, the leap, and the Adventure log with its check marks.
// Loads after slimo-secrets-ui.js. slimo-legend-ui.js passes on messages, events, prompts and the map.
globalThis.SlimoPlaysUI = (() => {
  const X = globalThis.SlimoPlays, W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, SAVE = globalThis.SlimoSave, LAND = globalThis.SlimoLand, TAU = Math.PI * 2;
  const hero = () => SAVE.get().world, mine = () => hero().plays ||= X.clean(null), me = () => state.p[0], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), num = n => n.toLocaleString('en'), hex = c => '#' + c.toString(16).padStart(6, '0'), still = () => settings.reduced;
  const V = { camps: new Map(), gifts: [], call: null, run: null, ring: null, calm: true, line: '', lit: new Map(), bad: 0, freed: [], falls: [], winds: [], pops: new Map(), prompt: null, log: 0, full: 0 };
  const send = m => { if (publicRoom.ws?.readyState === 1) publicRoom.ws.send(JSON.stringify({ t: 'play', ...m })); };
  function view(q) { V.camps = new Map(q.cp || []); V.gifts = q.gf || []; V.call = q.ca || null; V.run = q.rn || null; V.ring = q.br || null; V.calm = !q.ic; if (V.run?.id !== 'lanterns') V.bad = 0; }
  // While nobody is after you, a dash in the air goes much further. The page shows it at once, the world agrees a moment later.
  const leap = p => V.calm && (p.air > .1 || p.vy > 0) ? 1.5 : 1;

  // ------------------------------------------------------------ messages to you alone
  const pay = (coins, cores) => { SAVE.get().coins += coins; if (cores) hero().cores = (hero().cores || 0) + cores; SAVE.store(); LAND.drawHero(); }, worth = (coins, cores) => '+' + num(coins) + ' coins' + (cores ? ' and ' + cores + ' fusion cores' : '');
  const clock = s => s.toFixed(1) + ' s', medal = t => ['Gold', 'Silver', 'Bronze'][[...X.plays.race.medals].reverse().findIndex(m => t <= m)] || '';
  function won(id, score) {
    const h = mine(), first = !h.best[id], p = X.playPay(id, hero().level, first), low = id !== 'lanterns', was = h.best[id] || 0, better = first || (low ? score < was : score > was); if (better) h.best[id] = Math.max(.1, score); pay(p.coins, p.cores);
    const text = id === 'lanterns' ? score > 1 ? 'Not one mistake!' : 'The song is done' : id === 'cart' ? 'The cart is home' : clock(score) + (id === 'race' && medal(score) ? ' · ' + medal(score) : '') + (better && !first ? ' · new best!' : ''); callout(X.plays[id].name + '!', text, 3); setTimeout(() => toast((first ? 'First time! ' : '') + worth(p.coins, p.cores) + '.'), 900); playSound('victory'); vibrate('heavy'); V.log++; LAND.goalStep?.('play', { land: X.plays[id].land });
  }
  function receive(q) {
    if (q.t === 'play') {
      const k = X.plays[q.id]; if (!k) return true; if (q.s === 'start') { callout(k.name, k.text, 3.4); playSound('charged'); } if (q.s === 'again') toast('Not that one. Watch once more.'); if (q.s === 'won') won(q.id, q.score); if (q.s === 'lost') { callout('Not this time', k.name + ' waits for you', 2); playSound('back'); } return true;
    }
    if (q.t === 'fish') {
      V.line = q.s === 'wait' || q.s === 'bite' ? q.s : ''; if (q.s === 'wait') toast('Wait for the splash...'); if (q.s === 'bite') { playSound('ping'); vibrate('heavy'); } if (q.s === 'early') toast('Too early. The fish laughed at you.'); if (q.s === 'away') toast('It got away.'); if (q.s === 'gone') toast('You walked off with the line.');
      if (q.s === 'got') { const f = X.fishes.find(f => f[0] === q.f); if (!f) return true; const h = mine(), fresh = !h.fish[f[0]]; h.fish[f[0]] = (h.fish[f[0]] || 0) + 1; callout(f[1] + (fresh ? ' · new!' : ''), f[2], 2.6); playSound('levelup'); const n = Object.values(h.fish).reduce((a, b) => a + b, 0); SAVE.store(); if (n >= 3 && !h.best.fishing) { const p = X.playPay('fishing', hero().level, true); h.best.fishing = 1; pay(p.coins, p.cores); LAND.goalStep?.('play', { land: 'hollow' }); setTimeout(() => callout('Swamp Fishing!', worth(p.coins, p.cores), 2.6), 2700); } V.log++; } return true;
    }
    if (q.t === 'lost') {
      const h = mine(), s = X.lost[q.id - 1]; if (!s || h.lost.includes(s.id)) return true; h.lost = [...h.lost, s.id].sort((a, b) => a - b); V.freed.push({ ...s, t: 0 }); const n = h.lost.length, coins = 20 + hero().level * 8; pay(coins, 0); callout(X.NAMES[s.id - 1] + ' is free!', 'Lost slimes: ' + n + ' of ' + X.lost.length, 2.6); playSound('victory'); particles(s.x, 1, s.z, 40, 0x9fe8ff, 4, 6, .9, 'drop');
      while (h.homes < X.homes.length && n >= X.homes[h.homes]) { const p = X.homePay(h.homes++); pay(p.coins, p.cores); setTimeout(() => callout('The families say thank you', worth(p.coins, p.cores), 3), 2700); } V.log++; LAND.goalStep?.('lost', { land: s.zone }); return true;
    }
    if (q.t === 'camp') { const h = mine(), c = X.camps[q.id - 1], first = c && !h.cleared.includes(c.id); h.camps++; if (first) h.cleared = [...h.cleared, c.id].sort((a, b) => a - b); pay(first ? 40 + hero().level * 12 : 0, first ? 1 : 0); callout('Camp cleared!', first ? 'A new check mark in your Adventure log' : 'They will be back', 2.6); playSound('victory'); V.log++; LAND.goalStep?.('camp', { land: c?.zone }); return true; }
    if (q.t === 'saved') { mine().calls++; pay(20 + hero().level * 9, 0); callout('Saved!', 'The little slime will never forget you', 2.4); playSound('victory'); return true; }
    if (q.t === 'star') { pay(0, 1); callout('A fallen star!', 'It is warm. +1 fusion core', 2.2); playSound('levelup'); return true; } return false;
  }

  // ------------------------------------------------------------ things that happen in the world
  function event(q, id) {
    const close = r => Math.hypot(q.x - me().x, q.z - me().z) < r, own = q.i === id, sound = k => { if (close(40)) playSound(k, q.x, q.z); };
    switch (q.type) {
      case 'campdone': particles(q.x, 1, q.z, 50, 0xffc45c, 5, 8, 1, 'drop'); shockRing(q.x, .1, q.z, .5, 6, 0xffc45c, .6, 1); sound('chestopen'); return true;
      case 'saved': particles(q.x, 1, q.z, 40, 0x9fe8ff, 4, 7, 1, 'drop'); sound('giggle'); return true;
      case 'fall': V.falls.push({ x: q.x, z: q.z, t: 0 }); sound('charged'); return true;
      case 'gust': V.winds.push({ a: q.a, t: 0, long: 1.1 }); if (close(30)) { playSound('dash', q.x, q.z); for (let i = 0; i < 26; i++) particles(me().x + (rollFx() - .5) * 18, .5 + rollFx() * 3, me().z + (rollFx() - .5) * 18, 1, 0xffffff, 3, 1, .8, 'line', q.a); } return true;
      case 'windrush': { const a = q.a ?? 0; for (let i = 0; i < 16; i++) particles(q.x + (rollFx() - .5) * 1.6, .4 + rollFx() * 1.8, q.z + (rollFx() - .5) * 1.6, 1, i % 3 ? 0xffffff : 0x9fe8ff, 7, 1, .5, 'line', a + Math.PI); shockRing(q.x, .9, q.z, .4, 2.6, 0xdff6ff, .3, .8, true); if (own) { V.full = performance.now() + 620; if (!still()) SlimoMotion.kick(fighters[0], Math.sin(a), Math.cos(a), 9); } sound('dash'); return true; }
      case 'bound': shockRing(q.x, .8, q.z, .4, 2.4, 0xff5a4a, .3, .9, true); if (own) toast('The arena holds you. Run harder to leave the fight.'); return true;
      case 'shell': particles(q.x, .4, q.z, 26, 0xffa04a, 6, 7, .6, 'drop'); shockRing(q.x, .1, q.z, .4, q.r, 0xffc27a, .35, 1); if (close(14)) kickCamera(.16, .008); sound('boom'); return true;
      case 'geyser': for (let i = 0; i < 4; i++) particles(q.x, .3 + i * .9, q.z, 12, i % 2 ? 0xff7a2c : 0xffd45c, 1.6, 10, .9, 'drop'); shockRing(q.x, .1, q.z, .4, q.r, 0xff7a2c, .4, 1); sound('boom'); return true;
      case 'bloomed': particles(q.x, .6, q.z, 24, 0xff9ad0, 3, 5, .8, 'drop'); sound('heal'); return true;
      case 'popped': particles(q.x, .9, q.z, 24, 0x9fe8c0, 4, 5, .6, 'drop'); shockRing(q.x, .3, q.z, .3, 2, 0x9fe8c0, .3, .9); sound('pop'); return true;
      case 'starred': particles(q.x, .9, q.z, 40, 0xffe27a, 5, 8, 1, 'drop'); sound('levelup'); return true;
      case 'cast1': sound('spit'); return true;
      case 'bite1': case 'splash1': particles(q.x, .2, q.z, 16, 0xbff0ff, 2, 6, .6, 'drop'); shockRing(q.x, .1, q.z, .3, 1.6, 0xd8f8ff, .4, .9); sound('pop'); return true;
      case 'playwon': for (let i = 0; i < 5; i++) particles(q.x, 2, q.z, 14, [0xff5f7a, 0xffd23c, 0x6fe08a, 0x5fb8ff, 0xc07bff][i], 5, 7, 1.3, 'drop'); return true;
      case 'playlost': return true;
      case 'lantern': { V.lit.set(q.n, performance.now()); const p = X.plays.lanterns.posts[q.n]; particles(p.x, 1.8, p.z, 10, TONES[q.n], 2, 4, .6, 'drop'); if (close(30)) globalThis.audio?.tone?.(NOTES[q.n]) ?? playSound(['ping', 'pop', 'charged', 'heal', 'boing'][q.n], q.x, q.z); return true; }
      case 'lanternbad': V.bad = performance.now(); particles(q.x, 1.6, q.z, 14, 0x55505a, 2, 3, .6, 'dust'); sound('low'); return true;
      case 'gate': shockRing(q.x, 1.2, q.z, .5, 3.4, 0x9fe8ff, .35, 1, true); particles(q.x, 1.2, q.z, 20, 0xffffff, 4, 5, .5, 'drop'); if (close(30)) playSound('ping', q.x, q.z); return true;
      case 'stargot': particles(q.x, q.y, q.z, 22, 0xffe27a, 4, 5, .6, 'drop'); if (close(30)) playSound('ping', q.x, q.z); return true;
      case 'pad': V.pops.set(X.plays.stars.pads.findIndex(p => far(p, q) < 1), performance.now()); shockRing(q.x, .2, q.z, .4, 2.4, 0xc58bff, .3, 1); sound('boing'); return true;
      case 'targethit': particles(q.x, 1.2, q.z, 18, 0xd9a860, 4, 5, .6, 'drop'); if (close(30)) playSound('smash', q.x, q.z); return true;
    } return false;
  }

  // ------------------------------------------------------------ drawing with the shared banks
  const TONES = [0xff6a7a, 0xffc24a, 0x7be06a, 0x5fc0ff, 0xc58bff], NOTES = [262, 330, 392, 523, 659];
  // A pen that draws in the space of something: x to its right, y up, z forward.
  const pen = (t, o, yaw = o.yaw || 0, lift = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (bank, x, y, z, sx, sy, sz, color, rx = 0, rz = 0, ry = 0) => { t.at(o.x + x * c + z * s, y + lift, o.z + z * c - x * s, sx, sy, sz, yaw + ry, rx, rz); bank.put(color); }; };
  function slime(t, x, y, z, yaw, k, color, sad = false, blink = false) {
    t.at(x, y, z, k, k * .95, k, yaw); t.body.put(globalThis.SlimoCinema?.rich(color) ?? color); const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const e of [-1, 1]) { const ex = x + (fx * .83 + fz * .32 * e) * k, ez = z + (fz * .83 - fx * .32 * e) * k; if (blink) { t.at(ex + fx * k * .07, y + k * .9, ez + fz * k * .07, k * .17, k * .035, k * .05, yaw); t.dark.put(0); continue; } t.at(ex, y + k * .9, ez, k * .2, k * (sad ? .28 : .25), k * .12, yaw); t.white.put(0xffffff); t.at(ex + fx * k * .08, y + k * (sad ? .95 : .9), ez + fz * k * .08, k * .11, k * .16, k * .07, yaw); t.dark.put(0); }
    t.at(x + fx * k * .97, y + k * .55, z + fz * k * .97, k * .1, k * (sad ? .07 : .045), k * .05, yaw); t.dark.put(0);
  }
  const SKIN = [0x59c9a8, 0xf59ac0, 0xffc257, 0x8fb7ff, 0xc79bf0, 0xff9a6c, 0xa5d86a, 0x7fdce8];
  function sign(t, o, color, time) { const P = pen(t, o); P(t.cube, 0, .7, 0, .13, 1.4, .13, 0x6a4a30); P(t.cube, 0, 1.45, .05, 1.35, .7, .12, 0xb98350); P(t.cube, 0, 1.45, .12, 1.15, .5, .03, color); P(t.hot, 0, 1.45, .15, .13, .28, .03, 0xfff6dc); P(t.hot, 0, 1.23, .15, .07, .07, .03, 0xfff6dc); if (!mine().best[o.id]) globalThis.SlimoTalk?.icon('bang', o.x, 2.6 + (still() ? 0 : Math.sin(time * 3) * .1), o.z, .5, 1.1); else { P(t.hot, -.1, 2.1, .02, .05, .16, .05, 0x7fe08a, 0, .7); P(t.hot, .1, 2.17, .02, .05, .28, .05, 0x7fe08a, 0, -.6); } }
  const spots = Object.fromEntries(X.playIds.map(id => { const q = X.plays[id], near = W.nearestWalkable(q.at.x + (id === 'lanterns' || id === 'stars' ? 1.6 : 1.4), q.at.z + 1.4, .4), face = Math.atan2(q.at.x - near.x, q.at.z - near.z); return [id, { id, x: near.x, z: near.z, yaw: face }]; }));
  function plays(t, time, p) {
    const now = performance.now(), run = V.run; for (const id of X.playIds) { const q = X.plays[id], reach = id === 'race' || id === 'cart' ? 95 : 62, d = id === 'race' ? Math.min(...X.track.map(g => far(g, p))) : id === 'cart' ? Math.min(...X.rails.map(r => far(r, p))) : far(q.at, p); if (d > reach) continue; const on = run?.id === id ? run : null, color = X.COLORS[q.land]; sign(t, spots[id], color, time); if (!on) { t.at(q.at.x, .07, q.at.z, 1.5 + (still() ? 0 : Math.sin(time * 2) * .1), 1, 1.5 + (still() ? 0 : Math.sin(time * 2) * .1), time * .6); t.rings.put(color); }
      if (id === 'lanterns') q.posts.forEach((l, i) => { const age = (now - (V.lit.get(i) ?? -1e9)) / 1000, lit = Math.max(0, 1 - age / .5), dim = now - V.bad < 700 ? .3 : 1, sway = still() ? 0 : Math.sin(time * 1.4 + i) * .06, c = TONES[i]; t.at(l.x, 1.3, l.z, .12, 2.6, .12); t.cube.put(0x5a4030); t.at(l.x + .35, 2.5, l.z, .8, .1, .1); t.cube.put(0x5a4030); t.at(l.x + .6 + sway, 1.95, l.z, .34 + lit * .12, .42 + lit * .12, .34 + lit * .12); (lit > .05 ? t.hot : t.ball).put(c); t.at(l.x + .6 + sway, 2.35, l.z, .2, .07, .2); t.ball.put(0x3a2a20); t.at(l.x, .06, l.z, .9 + lit, 1, .9 + lit, time); t.rings.put(c); });
      if (id === 'fishing') { const a = Math.atan2(q.water.x - q.at.x, q.water.z - q.at.z), P = pen(t, q.at, a); for (let i = 0; i < 4; i++) P(t.cube, 0, .12, .6 + i * .42, 1.5, .1, .36, i % 2 ? 0xa87a4a : 0x946838); for (const e of [-1, 1]) P(t.cube, e * .7, .2, 2, .14, .9, .14, 0x5a4030); P(t.cube, 1.25, .3, .2, .6, .6, .6, 0x8a5a34); P(t.ball, 1.25, .62, .2, .26, .12, .2, 0x7fb0c4); P(t.cube, -.95, .85, .9, .05, 1.9, .05, 0x7a5236, .55); if (V.line || on) { const bob = V.line === 'bite' ? Math.sin(time * 26) * .16 - .12 : still() ? 0 : Math.sin(time * 2.4) * .05; t.at(q.water.x, .16 + bob, q.water.z, .17, .2, .17); t.ball.put(0xff4a4a); t.at(q.water.x, .3 + bob, q.water.z, .13, .1, .13); t.ball.put(0xffffff); if (V.line === 'bite') { t.at(q.water.x, .1, q.water.z, 1 + Math.sin(time * 9) * .2, 1, 1 + Math.sin(time * 9) * .2); t.rings.put(0xffffff); globalThis.SlimoTalk?.icon('bang', q.water.x, 1.5, q.water.z, .5, 1.5, Math.sin(time * 20) * .1); } } }
      if (id === 'race') X.track.forEach((g, i) => { const next = on?.mine && i === on.n, past = on?.mine && i < on.n; if (!on && far(g, p) > 70) return; const b = X.track[(i + 1) % 12], a = Math.atan2(b.x - g.x, b.z - g.z), P = pen(t, g, a), c = past ? 0x7fe08a : next ? 0xffd23c : 0x6fb8e0; for (const e of [-1, 1]) { P(t.cube, e * 2.3, 1.1, 0, .14, 2.2, .14, 0xf2f6fa); P(t.cube, e * 2.3 - e * .4, 1.95, 0, .7, .42, .05, c, 0, still() ? 0 : Math.sin(time * 5 + i) * .08); P(t.ball, e * 2.3, 2.3, 0, .16, .16, .16, c); } if (next) { t.at(g.x, 2.7 + (still() ? 0 : Math.sin(time * 5) * .2), g.z, .34, .5, .34, 0, Math.PI); t.spike.put(0xffd23c); t.at(g.x, .08, g.z, 2.4 + Math.sin(time * 6) * .15, 1, 2.4 + Math.sin(time * 6) * .15, time); t.rings.put(0xffd23c); } });
      if (id === 'range') for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4, x = q.at.x + Math.sin(a) * 16, z = q.at.z + Math.cos(a) * 16; if (i === 2 || !W.isPositionWalkable(x, z, .6)) continue; t.at(x, .5, z, 1.5, 1, .9, a); t.cube.put(0xe0bc5a); t.at(x, .5, z, .12, 1.04, .94, a); t.cube.put(0x9a6a34); }
      if (id === 'stars') { q.pads.forEach((b, i) => { const age = (now - (V.pops.get(i) ?? -1e9)) / 1000, push = age < .5 ? Math.sin(age * 20) * (.5 - age) * .8 : 0; t.at(b.x, .18 + push * .3, b.z, 1.5, .22, 1.5); t.ball.put(0x7a4fd0); t.at(b.x, .32 + push * .4, b.z, 1.15, .12, 1.15); t.ball.put(0xd8b4ff); t.at(b.x, .1, b.z, 1.7, 1, 1.7, time); if (on) t.rings.put(0xe8ccff); }); for (const [sid, x, z, y] of on?.stars || []) { const k = still() ? 0 : Math.sin(time * 3 + sid) * .12; t.at(x, y + k, z, .42, .42, .42, time * 2 + sid); t.gem.put(0xffe27a); t.at(x, y + k, z, .17, .17, .17); t.hot.put(0xfff6c0); } }
      if (id === 'cart') rails(t, on, time, p);
    }
  }
  const ties = []; for (let d = 0; d < X.railLength; d += 1.15) ties.push(X.onRails(d));
  function rails(t, on, time, p) {
    for (const r of ties) { if (far(r, p) > 48) continue; t.at(r.x, .07, r.z, 1.7, .09, .3, r.r); t.cube.put(0x6a4a34); for (const e of [-1, 1]) { t.at(r.x + Math.cos(r.r) * e * .55, .17, r.z - Math.sin(r.r) * e * .55, .09, .12, 1.24, r.r); t.cube.put(0x9aa2ac); } }
    const c = X.onRails(on?.d || 0), bump = on?.go && !still() ? Math.abs(Math.sin(time * 16)) * .05 : 0, P = pen(t, c, c.r, bump); P(t.cube, 0, .85, 0, 1.3, .8, 1.8, 0x7a5236); P(t.cube, 0, 1.28, 0, 1.45, .12, 1.95, 0x4a4450); P(t.cube, 0, .5, 0, 1.2, .14, 1.9, 0x4a4450); for (const x of [-.6, .6]) for (const z of [-.6, .6]) P(t.ball, x, .34, z, .1, .28, .28, 0x35303a); for (let i = 0; i < 7; i++) P(i % 3 ? t.ball : t.gem, (i % 3 - 1) * .38, 1.36 + (i > 4 ? .22 : 0), (i % 4 - 1.5) * .42, .28, .24, .28, [0xffb03c, 0xff7a2c, 0xffd45c][i % 3]);
    if (on) { t.at(c.x, .08, c.z, 6.3, 1, 6.3, time * .2); t.rings.put(on.go ? 0x7fe08a : 0xffc24a); if (on.go && rollFx() < .3) particles(c.x, .2, c.z, 1, 0xffd45c, 2, 2, .3, 'drop'); }
    const end = X.onRails(X.railLength), E = pen(t, end, end.r); for (const e of [-1, 1]) E(t.cube, e * 1.4, 1.5, 1, .25, 3, .25, 0x5a4030); E(t.cube, 0, 3, 1, 3.4, .6, .2, 0xffb03c); E(t.cube, 0, .4, 1.4, 1.5, .5, .3, 0xd0443a);
  }
  const TENT = { meadow: 0xb03a1c, hollow: 0x55661c, lake: 0x3f6fb8, ruins: 0x8f1c18, crystals: 0x5a2fa8, obsidian: 0x46302c };
  function camp(t, c, up, time) {
    const color = TENT[c.zone]; for (let i = 0; i < 6; i++) { const a = i * 1.047; t.at(c.x + Math.sin(a) * .8, .12, c.z + Math.cos(a) * .8, .24, .2, .24, a); t.ball.put(0x77706a); } for (const a of [.4, 1.6, 2.7]) { t.at(c.x, .22, c.z, .14, .14, 1.3, a); t.cube.put(up ? 0x5a3a24 : 0x2a2422); }
    if (up) { for (let i = 0; i < 4; i++) { const f = still() ? .5 : (time * 1.3 + i * .25) % 1; t.at(c.x + Math.sin(i * 2.2 + time) * .15, .4 + f * 1, c.z + Math.cos(i * 2.2) * .15, .34 * (1 - f), .42 * (1 - f), .34 * (1 - f)); t.hot.put(i % 2 ? 0xff8a2a : 0xffd45c); } } else if (!still() && rollFx() < .05) particles(c.x, .5, c.z, 1, 0x8a8a8a, .3, 1.4, 1.6, 'dust');
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + c.id, q = { x: c.x + Math.sin(a) * 5.4, z: c.z + Math.cos(a) * 5.4 }; if (!W.isPositionWalkable(q.x, q.z, .3)) continue; const P = pen(t, q, a + Math.PI, up ? 0 : -.3); P(t.spike, 0, 1.15, 0, 3.4, 2.3, 3.4, color, 0, up ? 0 : .25); P(t.spike, 0, .75, .95, 1.5, 1.5, 1.3, 0xe8d8b4); P(t.dark, 0, .4, 1.5, .34, .5, .12, 0); P(t.cube, 0, 2.2, 0, .07, .6, .07, 0x5a4030); }
    const f = { x: c.x + Math.sin(c.id + 1) * 3.2, z: c.z + Math.cos(c.id + 1) * 3.2 }, P = pen(t, f, c.id); P(t.cube, 0, 1.7, 0, .12, 3.4, .12, 0x4a3424); if (up) { P(t.cube, .65, 2.9, 0, 1.2, .9, .05, color, 0, still() ? 0 : Math.sin(time * 3) * .07); P(t.ball, .65, 2.98, .05, .2, .18, .05, 0xfff6e2); for (const e of [-1, 1]) P(t.dark, .65 + e * .08, 3, .1, .05, .06, .03, 0); } else { P(t.cube, .5, 2.7, 0, .9, .7, .05, 0x7fe08a); }
    if (up) { const b = pen(t, { x: c.x - Math.sin(c.id + 1) * 3, z: c.z - Math.cos(c.id + 1) * 3 }, c.id + 2); b(t.cube, 0, .35, 0, 1.1, .6, .7, 0x8a5a30); b(t.ball, 0, .66, 0, .55, .26, .36, 0xb0783a); b(t.hot, 0, .55, .37, .12, .16, .05, 0xffd45c); }
  }
  // A lost slime sits in a floating bubble and waves for help.
  function bubble(t, s, time, p) {
    const d = far(s, p), up = still() ? .5 : .5 + Math.sin(time * 1.3 + s.id) * .18, wob = still() ? 0 : Math.sin(time * 2.2 + s.id) * .05, yaw = Math.atan2(p.x - s.x, p.z - s.z); slime(t, s.x, up + .35, s.z, yaw, .5, SKIN[s.id % 8], true, Math.sin(time * .9 + s.id) > .97); t.at(s.x, up + .95, s.z, 1.05 + wob, 1.05 - wob, 1.05 + wob); t.film.put(0xbfeaff); t.at(s.x - .4, up + 1.4, s.z + .55, .16, .1, .08, 0, 0, .5); t.hot.put(0xffffff); t.at(s.x, .05, s.z, 1, 1, 1); t.floor.put(0x1a2418);
    if (d < 34 && Math.sin(time * 1.1 + s.id * 2) > .2) globalThis.SlimoTalk?.icon('bang', s.x, up + 2.5, s.z, .5, 1.1, Math.sin(time * 8) * .08); if (d < 11 && time > (s.said || 0)) { s.said = time + 9; globalThis.SlimoTalk?.say('lost' + s.id, { x: s.x, z: s.z, y: up + 2.4 }, ['Hello? I live in a bubble now.', 'Please pop me!', 'One slap will do it!', 'I have been floating for weeks!', 'It smells like soap in here!'][s.id % 5], 2.6); }
  }
  const HOMES = X.lost.map((s, i) => { const a = i / X.lost.length * TAU, q = W.nearestWalkable(Math.sin(a) * (9.5 + i % 3 * 1.6), 24 + Math.cos(a) * (3.2 + i % 2), .5); return { x: q.x, z: q.z }; });
  function draw(dt, t, time) {
    const p = me(), now = performance.now(), T = globalThis.SlimoTalk; if (!t.gem) return; t = globalThis.SlimoCinema?.wrap(t) || t; plays(t, time, p);
    for (const c of X.camps) if (far(c, p) < 72) camp(t, c, V.camps.get(c.id) !== 0, time);
    const got = new Set(mine().lost); for (const s of X.lost) if (!got.has(s.id) && far(s, p) < 62) bubble(t, s, time, p);
    for (let i = V.freed.length - 1; i >= 0; i--) { const s = V.freed[i]; s.t += dt; if (s.t > 3.2) { V.freed.splice(i, 1); continue; } const y = Math.abs(Math.sin(s.t * 5)) * 1 + Math.max(0, s.t - 2.2) ** 2 * 9, k = .5 * Math.min(1, (3.2 - s.t) * 2); slime(t, s.x, y, s.z, s.t * 6, k, SKIN[s.id % 8]); T?.icon('heart', s.x, y + 1.7, s.z, s.t / 3.2, 1.2); if (!s.said2) { s.said2 = 1; T?.say('free' + s.id, { x: s.x, z: s.z, y: 2 }, 'Thank you! See you in town!', 2.4, true); } }
    // The ones you freed play around the statue in town.
    if (W.inTown(p.x, p.z, 10)) for (const id of got) { const h = HOMES[id - 1]; if (far(h, p) > 45 || settings.quality < 1 && id % 2) continue; const hop = still() ? 0 : Math.max(0, Math.sin(time * 4 + id * 1.7)) * .4, yaw = far(h, p) < 5 ? Math.atan2(p.x - h.x, p.z - h.z) : Math.sin(time * .4 + id) * 3; slime(t, h.x, hop, h.z, yaw, .36, SKIN[id % 8], false, Math.sin(time + id) > .97); t.at(h.x, .04, h.z, .45, 1, .45); t.floor.put(0x1a2418); if (far(h, p) < 3 && time > (h.said || 0)) { h.said = time + 20; T?.say('home' + id, { x: h.x, z: h.z, y: 1.4 }, ['It is you! It is YOU!', 'I told everyone about the slap.', 'My name is ' + X.NAMES[id - 1] + '. Remember it.', 'I never eat soap now.'][id % 4], 2.4); } }
    for (const [id, kind, x, z] of V.gifts) {
      const k = still() ? 0 : Math.sin(time * 2.4 + id); if (kind === 'bloom') { t.at(x, .3, z, .05, .5, .05); t.cube.put(0x4f9a3c); for (let i = 0; i < 6; i++) { const a = i * 1.047 + time * .4; t.at(x + Math.sin(a) * .34, .62 + k * .04, z + Math.cos(a) * .34, .26, .1, .18, a); t.ball.put(0xff8fc8); } t.at(x, .7 + k * .04, z, .2, .16, .2); t.hot.put(0xffe27a); t.at(x, .06, z, .9, 1, .9, time); t.rings.put(0xff9ad0); }
      else if (kind === 'bubble') { t.at(x, .75 + k * .1, z, .8, .8, .8); t.film.put(0xa8f0c0); t.at(x - .25, 1.1 + k * .1, z + .4, .12, .08, .06); t.hot.put(0xffffff); t.at(x, .06, z, .9, 1, .9, time); t.rings.put(0x9fe8c0); }
      else { const f = V.falls.find(f => Math.hypot(f.x - x, f.z - z) < 2), y = f ? Math.max(.8, 26 * (1 - f.t / .7)) : .8 + k * .12; t.at(x, y, z, .6, .6, .6, time * 2); t.gem.put(0xffe27a); t.at(x, y, z, .26, .26, .26); t.hot.put(0xfffbe0); t.at(x, 9, z, .34, 18, .34); t.aura.put(0x5a4010); t.at(x, .07, z, 1.6 + k * .1, 1, 1.6 + k * .1, time); t.rings.put(0xffe27a); if (!still() && rollFx() < .25) particles(x, y, z, 1, 0xffe27a, 1.4, 2.4, .8, 'drop'); }
    }
    for (let i = V.falls.length - 1; i >= 0; i--) { const f = V.falls[i]; if (f.t < .7 && f.t + dt >= .7) { shockRing(f.x, .1, f.z, .5, 5, 0xffe27a, .6, 1); if (far(f, p) < 30) { kickCamera(.3, .012); playSound('boom', f.x, f.z); } } f.t += dt; if (f.t > 1.5) V.falls.splice(i, 1); }
    if (V.call) { const [x, z] = V.call; slime(t, x, still() ? 0 : Math.abs(Math.sin(time * 9)) * .12, z, Math.atan2(p.x - x, p.z - z), .45, 0x9fe8ff, true); t.at(x, .07, z, 1.4 + Math.sin(time * 5) * .1, 1, 1.4 + Math.sin(time * 5) * .1, time); t.rings.put(0xffd23c); T?.icon('bang', x, 2, z, .5, 1.4, Math.sin(time * 14) * .12); if (time > (V.cry || 0)) { V.cry = time + 4; T?.say('call', { x, z, y: 2 }, ['Help me!', 'They want my lunch!', 'I am only small!'][Math.floor(rollFx() * 3)], 2, true); } }
    // The edge of a boss's arena while you fight in it.
    if (V.ring) { const [x, z, r] = V.ring, d = Math.hypot(p.x - x, p.z - z), n = Math.round(r * 2.6); for (let i = 0; i < n; i++) { const a = i / n * TAU + (still() ? 0 : time * .06), qx = x + Math.sin(a) * (r + .8), qz = z + Math.cos(a) * (r + .8), near = Math.max(0, 1 - Math.hypot(qx - p.x, qz - p.z) / 9); t.at(qx, .07 + near * .12, qz, .1 + near * .05, .06 + near * .26, 1.35, a + Math.PI / 2); t.rod.put(near > .4 ? 0xff5a3c : 0xb03a24); } V.edge = d > r - 3; }
    // A full Nova bar shows on you, so you always know.
    if (p.hp > 0 && p.en >= 100 && !W.inTown(p.x, p.z)) { const m = fighters[0].root.position, k = still() ? 0 : Math.sin(time * 6) * .12; t.at(m.x, .07, m.z, 1.7 + k, 1, 1.7 + k, -time * 1.6); t.rings.put(0xffd23c); t.at(m.x, .09, m.z, 1.3 - k, 1, 1.3 - k, time * 2); t.rings.put(0xff7ad0); if (!still()) for (let i = 0; i < 3; i++) { const a = time * 3.4 + i * 2.094; t.at(m.x + Math.sin(a) * 1.45, m.y + .9 + Math.sin(a * 1.7) * .35, m.z + Math.cos(a) * 1.45, .1); t.hot.put(i % 2 ? 0xffe27a : 0xff9ae0); } }
    if (now < V.full && !still()) { const m = fighters[0].root.position, a = Math.atan2(p.kx || p.vx, p.kz || p.vz); for (const e of [-1, 0, 1]) particles(m.x + Math.cos(a) * e * .6, m.y + .7 + rollFx() * .6, m.z - Math.sin(a) * e * .6, 1, e ? 0xffffff : 0x9fe8ff, .6, .2, .34, 'line', a); }
    hud(dt);
  }
  // Monster bodies of this file. slimo-land-view.js asks for them by name.
  const bodies = { target(t, part, time) { part(t.cube, 0, .55, 0, .14, 1.1, .14, 0x6a4a30); part(t.ball, 0, 1.5, 0, 1, 1, .16, 0xfff6e2); part(t.ball, 0, 1.5, .07, .78, .78, .14, 0xe4483f); part(t.ball, 0, 1.5, .13, .52, .52, .12, 0xfff6e2); part(t.ball, 0, 1.5, .19, .26, .26, .1, 0xe4483f); } };

  // ------------------------------------------------------------ what you read on screen
  function hud() {
    const box = $('landPlay'), r = V.run?.mine ? V.run : null; if (box.hidden === !!r) document.body.classList.toggle('in-play', !!r); box.hidden = !r; if (!r) return; const q = X.plays[r.id]; setText($('playText'), r.wait > 0 ? r.id === 'lanterns' ? 'Watch closely' : 'Ready... ' + Math.ceil(r.wait) : { lanterns: () => r.open ? 'Your turn: ' + r.n + ' of ' + r.of : 'Watch and listen', race: () => 'Gate ' + r.n + ' of 12 · ' + r.t.toFixed(1) + ' s', range: () => r.n + ' of ' + q.need + ' targets · ' + r.left + ' s', stars: () => r.n + ' of ' + q.need + ' stars · ' + r.left + ' s', cart: () => (r.go ? 'Rolling! ' : 'Stay close, beat them off · ') + Math.round(r.d / X.railLength * 100) + '%' }[r.id]?.() || '');
    $('playBar').style.width = Math.round(({ lanterns: ((r.round || 1) - 1) / 3 + r.n / (r.of || 1) / 3, race: r.n / 12, range: r.n / 12, stars: r.n / 10, cart: r.d / X.railLength }[r.id] || 0) * 100) + '%';
  }
  function reach() {
    const p = me(); if (V.run?.mine) return null; for (const id of X.playIds) { const q = X.plays[id]; if (far(q.at, p) > 3.6 || id !== 'fishing' && V.run?.id === id) continue;
      const key = id + (id === 'fishing' ? V.line : ''), text = id === 'fishing' && V.line ? V.line === 'bite' ? 'PULL!' : 'Wait for it...' : q.go; if (V.prompt?.id !== key) V.prompt = { id: key, text, run: () => send(id === 'fishing' && V.line ? { do: 'pull' } : { do: 'play', id }) }; return V.prompt; } return null;
  }
  // On the map: every activity you have seen or can do, camps, and the next lost slime only as a question mark near where it is.
  function map(c, to, unit) {
    const h = mine(), dot = (x, z, r, fill, edge = '#1a1408') => { c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = unit * 1.6; c.beginPath(); c.arc(to.x(x), to.z(z), r * unit, 0, 7); c.fill(); c.stroke(); }, tick = (x, z) => { c.strokeStyle = '#1a3a20'; c.lineWidth = unit * 2; c.beginPath(); c.moveTo(to.x(x) - 3 * unit, to.z(z)); c.lineTo(to.x(x) - unit, to.z(z) + 2.6 * unit); c.lineTo(to.x(x) + 3.4 * unit, to.z(z) - 2.8 * unit); c.stroke(); };
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; for (const q of X.camps) { const done = h.cleared.includes(q.id), x = to.x(q.x), y = to.z(q.z); c.fillStyle = done ? '#7fe08a' : '#ff8a3c'; c.strokeStyle = '#1a1408'; c.lineWidth = unit * 1.6; c.beginPath(); c.moveTo(x, y - 6 * unit); c.lineTo(x + 6 * unit, y + 4.5 * unit); c.lineTo(x - 6 * unit, y + 4.5 * unit); c.closePath(); c.fill(); c.stroke(); }
    for (const id of X.playIds) { const q = X.plays[id], done = h.best[id]; dot(q.at.x, q.at.z, 6.5, done ? '#7fe08a' : '#ffe27a'); if (done) tick(q.at.x, q.at.z); else { c.fillStyle = '#1a1408'; c.font = `800 ${10 * unit}px "Slimo Pixel",Roboto,sans-serif`; c.fillText('!', to.x(q.at.x), to.z(q.at.z) + .5 * unit); } } c.restore();
  }

  // ------------------------------------------------------------ the Adventure log
  const BOSS = Object.fromEntries(X.LANDS.map(id => [id, R.roster[id][R.KINDS]])), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  function log(land) {
    const L = X.log(hero(), R.kinds, BOSS), here = W.zoneAt(me().x, me().z)?.id, at = land && land !== 'story' ? land : here || L.lands.find(l => l.rows.some(r => !r.done))?.id || 'meadow', box = globalThis.SlimoLegendUI.openBoard('Adventure log', L.done + ' of ' + L.of + ' done'), l = L.lands.find(l => l.id === at);
    const tale = globalThis.SlimoStoryUI?.story(), tab = el('button', '', 'Story'); tab.type = 'button'; tab.onclick = () => log('story'); tab.setAttribute('aria-pressed', String(land === 'story')); $('boardTabs').replaceChildren(...(tale ? [tab] : []), ...L.lands.map(q => { const b = el('button', '', (q.rows.every(r => r.done) ? '✓ ' : '') + q.name); b.type = 'button'; b.setAttribute('aria-pressed', String(land !== 'story' && q.id === at)); b.onclick = () => log(q.id); return b; }));
    if (land === 'story') { for (const r of tale.rows) { const d = el('div', 'log-row' + (r.done ? ' done' : '')), text = el('div', ''); text.append(el('b', '', r.name), el('span', '', r.note)); d.append(el('i', 'log-box', r.done ? '✓' : ''), text); box.append(d); } const b = el('button', 'primary', 'Watch the films'); b.type = 'button'; b.onclick = () => globalThis.SlimoStoryUI.films(); box.append(b); return; }
    for (const r of l.rows) { const d = el('div', 'log-row' + (r.done ? ' done' : '')), mark = el('i', 'log-box', r.done ? '✓' : ''), text = el('div', ''); mark.setAttribute('role', 'img'); mark.setAttribute('aria-label', r.done ? 'Done' : 'Not done'); text.append(el('b', '', r.name + (r.of > 1 ? '  ' + r.n + ' of ' + r.of : '')), el('span', '', r.note)); d.append(mark, text); if (!r.done && r.spot) { const b = el('button', 'primary', 'Show me'); b.type = 'button'; b.onclick = () => { globalThis.SlimoLegendUI.closeBoard(true); meadowMapOpen = false; globalThis.SlimoGuide.set({ x: r.spot.x, z: r.spot.z, near: 4, name: r.name, color: X.COLORS[at] }); toast(Math.hypot(r.spot.x - me().x, r.spot.z - me().z) > 90 && LAND.canTravel(at) ? 'Follow the arrows, or travel to ' + l.name + ' from the map.' : 'Follow the arrows.'); }; d.append(b); } box.append(d); }
    const h = mine(), f = X.fishes.filter(q => h.fish[q[0]]).length; box.append(el('p', 'shop-note', at === 'hollow' ? 'Fish found: ' + f + ' of ' + X.fishes.length + '.' : h.best.race && at === 'lake' ? 'Your best Ice Dash: ' + clock(h.best.race) + (medal(h.best.race) ? ', ' + medal(h.best.race).toLowerCase() : '') + '.' : 'Lost slimes you free move into Slimo City. ' + h.lost.length + ' of ' + X.lost.length + ' live there.'));
  }
  $('mapLog').onclick = () => { meadowMapOpen = false; log('story'); }; $('playStop').onclick = () => send({ do: 'stop' });
  return { V, view, receive, event, draw, reach, map, log, leap, bodies, summary: () => X.log(hero(), R.kinds, BOSS) };
})();
