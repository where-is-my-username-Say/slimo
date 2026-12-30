'use strict';
// Pip in the world: where you find her, what she sees around her, her voice, what she digs up, and the day she is bigger. Everybody sees everybody's Pip.
// How she thinks and moves: slimo-chick.js. Bodies: sculpt/make-chick.mjs. Loads after slimo-chase.js; slimo-story-ui.js calls frame().
globalThis.SlimoChickUI = (() => {
  const B = globalThis.SlimoChick, MODEL = globalThis.SlimoModels, H = globalThis.SlimoHills, W = globalThis.SlimoWorld, VIEW = globalThis.SlimoLandView, SAVE = globalThis.SlimoSave, LAND = globalThis.SlimoLand, F = globalThis.SlimoCinema; if (!B || !MODEL) return null;
  const S = Math.sin, C = Math.cos, hyp = Math.hypot, hero = () => SAVE.get().world, own = () => hero().chick?.on ? hero().chick : null, calm = () => settings.reduced, few = () => settings.quality === 0, scene = () => fighters[0].root.parent, modelOf = id => id === publicRoom.id ? fighters[0] : publicRoom.models.get(id);
  const U = { minds: new Map(), lost: null, find: null, next: B.FIND.first, foes: { danger: 99, boss: false }, at: 0, odd: null, kills: -1, told: false, saved: 0 };
  const free = (x, z) => W.isPositionWalkable(x, z, .3), away = p => p.boat || globalThis.SlimoJetUI?.U.mine, busy = () => F?.on || globalThis.SlimoChase?.on || !!activeOverlay || globalThis.SlimoStoryUI?.busy, kinds = n => { for (let i = 0; i < n; i++) MODEL.want(B.STAGES[i].kind); };
  const voice = (q, loud) => { playSound('cheep', q.x, q.z, loud); };
  // ------------------------------------------------------------ what is around somebody
  function look(id, m, o, dt) {
    const mine = id === publicRoom.id, p = mine ? state.p[0] : null, dx = m.x - (o.lx ?? m.x), dz = m.z - (o.lz ?? m.z), step = hyp(dx, dz), jump = step > 14, v = dt > 0 && !jump ? step / dt : 0; o.lx = m.x; o.lz = m.z; o.v = (o.v || 0) + (v - (o.v || 0)) * Math.min(1, dt * 10);
    const afloat = !!m.perch && !!globalThis.SlimoSea?.state.boat || !!(p && away(p)) || W.isPositionWalkable(m.x, m.z, .3) === false && m.root.position.y < -.2, size = m.root.scale?.y || 1, w = o.w ||= {}; w.x = m.x; w.z = m.z; w.yaw = m.yaw; w.speed = o.v; w.jump = jump; w.afloat = afloat; w.top = m.root.position.y + (1.66 + (m.hatId && m.hatId !== 'none' ? .24 : 0)) * size * (m.socialPose?.height || 1);
    w.danger = mine ? U.foes.danger : 99; w.boss = mine && U.foes.boss; w.rain = globalThis.SlimoWeather?.shared.gfxWet.value[1] || 0; w.night = (globalThis.SlimoSunlight?.now?.night || 0) > .6; w.free = free; w.dance = m.socialPose?.kind && m.socialPose.kind !== 'none' && m.socialPose.weight > .3; w.find = mine ? U.find : null; w.joy = false; return w;
  }
  function foes() { const p = state.p[0]; let d = 99, boss = false; for (const m of VIEW.all()) { if (!(m.hp > 0)) continue; const g = hyp(m.x - p.x, m.z - p.z); if (m.flags & 8 && g < 45 && globalThis.SlimoRealm.kinds[m.kind]?.rank === 'boss') boss = true; if (g < d) d = g; } U.foes.danger = d; U.foes.boss = boss; }
  function draw(id, q, n, dt, o) {
    const hat = globalThis.SlimoHappen?.hatIds[Math.floor(n / 10) - 1]; n %= 10; // The tens are her hat.
    const st = B.STAGES[Math.max(0, Math.min(3, n - 1))], lift = H.lift(q.x, q.z) + (q.up && o?.afloat && globalThis.SlimoSea?.state.boat ? H.swell(q.x, q.z) : 0); MODEL.want(st.kind); q.grown = Math.max(0, (q.grown || 0) - dt); const pop = q.grown ? 1 + S(q.grown * 14) * q.grown * .16 : 1;
    const at = { x: q.x, y: q.y + lift, z: q.z, yaw: q.yaw, s: st.s * pop, tall: 1, wide: 1 }, out = q.out ||= {}; MODEL.draw(st.kind, at, MODEL.calm({ out, t: worldTime, id: +id || 0, g: q.g, p: q.p, nod: q.nod, sleep: q.sleep, fear: q.fear, joy: q.joy > 0 ? 1 : 0, cry: q.cry > 0, air: q.air, ride: q.up && !(q.hop > 0) ? 1 : 0, look: q.state === 'idle' ? q.look : 0 }), { house: scene(), camera }); if (hat) globalThis.SlimoHappenUI?.hat(hat, at, out.head, Math.max(0, Math.min(3, n - 1)));
  }
  // ------------------------------------------------------------ before you know her: she sits where the thief got away, and calls
  function lost(dt) {
    const p = state.p[0], A = B.SPOT, far = hyp(p.x - A.x, p.z - A.z); if (far > 60 || globalThis.SlimoChase?.on) return; MODEL.want('chick-a'); const q = U.lost ||= Object.assign(new B.Mind(A.x, A.z), { yaw: A.yaw, call: 1, met: 0 });
    if (far < 40 && !U.told && !busy() && p.hp > 0) { U.told = true; if (far > 9) toast('Something small is calling, near the east gate.'); }
    q.call -= dt; q.cry = Math.max(0, q.cry - dt); q.legs(dt); q.fear = q.met ? Math.max(0, q.fear - dt * 2) : .55; q.joy = Math.max(0, q.joy - dt); q.y = q.joy > 0 ? Math.abs(S(q.joy * 9)) * .34 : 0; if (far < 9) q.yaw += angleDiff(q.yaw, Math.atan2(p.x - q.x, p.z - q.z)) * Math.min(1, dt * 5);
    if (!q.met && q.call <= 0) { q.call = far < 9 ? 1.5 : 2.6; q.cry = .55; voice(q); }
    if (!q.met && far < 2.7 && p.hp > 0 && !busy()) { q.met = .001; q.joy = 1.7; q.cry = 1; voice(q, true); }
    if (q.met && (q.met += dt) > 1.1) { join(q); return; } draw(0, q, 1, dt, null);
  }
  function join(q) {
    const h = hero(); h.chick = { on: 1, xp: 0, finds: 0, walk: 0, seen: keys() }; keep(); U.minds.set(publicRoom.id, q); U.lost = null; q.go('ride'); q.leap(); q.calm = -5; for (let i = 0; i < (calm() ? 4 : 12); i++) particles(q.x + (rollFx() - .5), .4 + rollFx() * .5, q.z + (rollFx() - .5), 1, 0xffe27a, 1.4, 1.8, 1.1, 'mote'); playSound('levelup'); callout('You found ' + B.NAME + '!', 'He took her mum too. She comes with you.', 3.8);
  }
  // ------------------------------------------------------------ growing up
  const keep = () => { SAVE.store(); LAND.tellHero?.(); }, keys = () => { const h = hero(); return [...(h.seen || []).filter(q => q[0] === 'z').map(q => 'l' + q.slice(1)), ...Object.keys(h.bosses || {}).map(q => 'b' + q), ...(h.isles || []).map(q => 'i' + q)].filter(q => /^[a-z][a-z0-9-]{1,23}$/.test(q)).slice(0, 160); }, sum = () => Object.values(hero().bosses || {}).reduce((a, b) => a + b, 0);
  function earn(n, q) { const c = own(); if (!c) return; const was = B.stage(c.xp); c.xp += n; const now = B.stage(c.xp); if (now > was) { keep(); if (q) { q.grown = 1; q.joy = 2; q.cry = 1; voice(q, true); for (let i = 0; i < (few() ? 8 : 22); i++) particles(q.x + (rollFx() - .5) * .8, q.y + .3 + rollFx() * .6, q.z + (rollFx() - .5) * .8, 1, i % 3 ? 0xffe9a0 : 0xffffff, 2, 2.4, 1.3, 'mote'); } playSound('levelup'); callout(B.NAME + ' has grown!', B.STAGES[now].name, 3); } else SAVE.store(); }
  function second(q) {
    foes(); const c = own(), all = keys(), fresh = all.filter(k => !c.seen.includes(k)), n = sum(); if (fresh.length) { c.seen = [...c.seen, ...fresh].slice(-160); let xp = 0; for (const k of fresh) xp += k[0] === 'b' ? B.XP.newboss : B.XP.land; q.joy = 2; q.cry = 1; voice(q, true); earn(xp, q); U.kills = n; } if (U.kills >= 0 && n > U.kills) { q.joy = 2; voice(q, true); earn(B.XP.boss * (n - U.kills), q); } U.kills = n;
  }
  // ------------------------------------------------------------ small things in the ground
  function dig(dt, q, w) {
    const p = state.p[0], c = own(); if (U.find) { const f = U.find; f.age += dt; const gap = hyp(f.x - p.x, f.z - p.z); if (q.state === 'show') { if (q.peck && rollFx() < dt * 14) particles(f.x, .08, f.z, 1, 0xb89a68, 1.6, 2.2, .5, 'drop'); if (gap < 2.3) { const coins = B.pay(hero().level); U.find = null; c.finds++; SAVE.get().coins += coins; q.joy = 1.8; q.cry = .8; voice(q, true); playSound('coin', f.x, f.z); for (let i = 0; i < (few() ? 6 : 12); i++) particles(f.x, .25, f.z, 1, 0xffc94a, 2.4, 4, .8, 'drop'); toast(B.NAME + ' found ' + coins + ' coins.'); earn(B.XP.find, q); } } if (q.gaveup) { q.gaveup = false; U.find = null; U.next = 20; return; } if (gap > 45 || f.age > 75 || w.afloat || p.hp <= 0) U.find = null; return; }
    if (w.afloat || U.foes.danger < 16 || U.foes.boss || w.rain > .3 || busy() || p.hp <= 0 || q.up) return; U.next -= dt; if (U.next > 0) return; U.next = B.FIND.least + rollFx() * (B.FIND.most - B.FIND.least); const s = B.hide(p.x, p.z, (x, z, r) => { if (!free(x, z)) return false; for (let i = 1; i < 5; i++) if (!free(p.x + (x - p.x) * i / 5, p.z + (z - p.z) * i / 5)) return false; return true; }, rollFx); if (s) { U.find = { ...s, age: 0 }; voice(q, true); if (c.finds < 3) toast(B.NAME + ' smells something. Follow her.'); } else U.next = 12;
  }
  // ------------------------------------------------------------ once a frame
  function frame(dt) {
    dt = Math.min(.05, dt); if (mode !== 'public' || !publicRoom.id) { U.minds.clear(); U.lost = U.find = null; U.kills = -1; return; } if (F?.on) return; if (!own()) lost(dt); const c = own();
    const list = c ? [[publicRoom.id, B.mark(c)]] : []; for (const [id, p] of publicRoom.roster) if (id !== publicRoom.id && p.chick) list.push([id, p.chick]); const now = new Set();
    for (const [id, n] of list) {
      const m = modelOf(id), mine = id === publicRoom.id; if (!m || !m.root?.visible || !mine && hyp(m.x - state.p[0].x, m.z - state.p[0].z) > 45) continue; if (mine && (globalThis.SlimoJetUI?.U.mine || globalThis.SlimoScope?.k > .3 && U.minds.get(id)?.up)) { now.add(id); continue; } now.add(id); let q = U.minds.get(id); if (!q) { U.minds.set(id, q = new B.Mind(m.x - S(m.yaw) * 1.5, m.z - C(m.yaw) * 1.5)); q.yaw = m.yaw; }
      const w = look(id, m, q.o ||= {}, dt), cry = q.cry; if (mine) { if ((U.at -= dt) < 0) { U.at = 1; second(q); } dig(dt, q, w); w.find = U.find; } q.step(dt, w); if (q.cry > cry + .3) voice(q); else if (mine && q.state === 'idle' && rollFx() < dt * .10) { q.cry = .4; voice(q); }
      if (mine && w.speed > 1 && w.speed < 30 && !w.afloat) { c.walk += w.speed * dt; if (c.walk >= B.WALK) { c.walk -= B.WALK; earn(B.XP.walk, q); } } draw(id, q, n, dt, w);
    } for (const id of U.minds.keys()) if (!now.has(id)) U.minds.delete(id);
  }
  return Object.freeze({ frame, U, earn: n => earn(n, U.minds.get(publicRoom.id)), get mind() { return U.minds.get(publicRoom.id); } });
})();
