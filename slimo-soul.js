'use strict';
// What a slime feels, and when it shows it: it looks at what is interesting, is angry at thieves, cheers for a boss that fell and a chicken that is
// free, shivers in the snow, shakes off the rain, waves at a friend, wonders at a wall, and falls asleep when nobody plays. How each of it looks:
// ACTS in slimo-acting.js. Only looks: no rule knows of it. slimo-story-ui.js calls frame(). Loads after slimo-eggball-ui.js.
globalThis.SlimoSoul = (() => {
  // ------------------------------------------------------------ the rules, without any drawing. w: what is around, s: what is remembered.
  // Gives the name of an act, or nothing. Strong things first; each has its own pause, so nothing is shown again and again.
  const PAUSE = { angry: 16, cheer: 3, proud: 3, gasp: 14, hello: 25, confused: 9, shake: 13, shiver: 9, hot: 10, sneeze: 40 }, AWAKE = 45;
  function pick(w, s) {
    const ok = k => (s.until?.[k] || 0) <= w.t; let act = '';
    if (w.won && ok('cheer')) act = 'cheer'; else if (w.level && ok('proud')) act = 'proud'; else if (w.lost && ok('confused')) act = 'confused'; else if (w.thief < 13 && ok('angry')) act = 'angry'; else if (w.friend && ok('hello')) act = 'hello'; else if (w.sudden && ok('gasp')) act = 'gasp'; else if (w.wall > 1.3 && ok('confused')) act = 'confused'; else if (w.dried && ok('shake')) act = 'shake';
    else if (w.still > 2 && w.danger > 14) act = w.rain > .4 && ok('shake') ? 'shake' : w.cold && ok('sneeze') && w.still > 8 ? 'sneeze' : w.cold && ok('shiver') ? 'shiver' : w.hot && ok('hot') ? 'hot' : '';
    if (act) (s.until ||= {})[act] = w.t + PAUSE[act]; return act;
  }
  // How it looks at something: from -1 to 1 over the shoulders, 0 when it is behind.
  const gaze = (yaw, x, z) => { const a = Math.atan2(x, z) - yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(d) > 2 ? 0 : Math.max(-1, Math.min(1, d / 1.1)); };
  const brow = w => w.hp < .3 ? -.8 : w.boss ? .55 : w.danger < 10 ? .3 : 0;
  if (typeof document === 'undefined') return Object.freeze({ pick, gaze, brow, PAUSE, AWAKE });

  // ------------------------------------------------------------ what is around
  const VIEW = globalThis.SlimoLandView, W = globalThis.SlimoWorld, R = globalThis.SlimoRealm, A = globalThis.SlimoActing, hero = () => globalThis.SlimoSave.get().world, hyp = Math.hypot, M = { kills: -1, hens: -1, level: -1, danger: 99, wall: 0, wet: 0, at: 0, last: null, seen: new Map(), goal: 0 }, me = () => state.p[0];
  const sum = () => Object.values(hero().bosses || {}).reduce((a, b) => a + b, 0), stick = () => keys.has('w') || keys.has('a') || keys.has('s') || keys.has('d') || hyp(joystick.x, joystick.z) > .5;
  function look(p) {
    const list = [], add = (x, z, w = 1) => { const d = hyp(x - p.x, z - p.z); if (d > .6 && d < 13) list.push([d / w, x, z]); }; let danger = 99, boss = false; for (const m of VIEW.all()) if (m.hp > 0) { const d = hyp(m.x - p.x, m.z - p.z), big = R.kinds[m.kind]?.rank === 'boss'; if (m.kind !== 'sheep') danger = Math.min(danger, d); if (big && d < 40) { boss = true; list.push([d / 6, m.x, m.z]); } else add(m.x, m.z, 1.6); }
    for (const n of W.npcs) add(n.x, n.z, .9); for (const [id, q] of publicRoom.roster) if (id !== publicRoom.id) { const m = publicRoom.models.get(id); if (m) add(m.x, m.z, 1.5); } const pip = globalThis.SlimoChickUI?.mind; if (pip && !pip.up) add(pip.x, pip.z, .8); for (const q of globalThis.SlimoCoopUI?.U.lost.values() || []) add(q.x, q.z, 3); const news = globalThis.SlimoHappenUI?.pin(); if (news) add(news.x, news.z, 2); const egg = globalThis.SlimoEggballUI?.pin(); if (egg) list.push([.1, egg.x, egg.z]); for (const c of W.leftCamps) add(c.x, c.z, 1.6);
    list.sort((a, b) => a[0] - b[0]); let thief = 99; if (globalThis.SlimoHappenUI?.U.h?.k === 'raid') for (const o of globalThis.SlimoHappenUI.U.list.values()) if (o.s > 0 && o.s < 4) thief = Math.min(thief, hyp(o.x - p.x, o.z - p.z)); for (const m of VIEW.all()) if (m.kind === 'cheese' && m.hp > 0) thief = Math.min(thief, hyp(m.x - p.x, m.z - p.z) * .5); return { danger, boss, to: list[0] || null, thief };
  }
  const memory = {}; let w = null;
  function frame() {
    if (mode !== 'public' || !publicRoom.id || globalThis.SlimoCinema?.on || globalThis.SlimoPhoto?.on) return; const p = me(), own = fighters[0], t = worldTime, now = performance.now(), dt = Math.min(.1, (now - (M.now || now)) / 1000); M.now = now; const s = own.soul ||= { gaze: 0, brow: 0, awake: AWAKE };
    M.wall = stick() && M.last && hyp(p.x - M.last.x, p.z - M.last.z) < dt * 1.1 && !p.attack && p.hp > 0 && !p.boat && !activeOverlay ? M.wall + dt : 0; M.last = { x: p.x, z: p.z };
    if (now - M.at > 280) {
      M.at = now; const l = look(p), h = hero(), rain = globalThis.SlimoWeather?.shared.gfxWet.value[1] || 0, wet = rain > .3, land = W.landAt(p.x, p.z)?.id, kills = sum(), hens = h.yard?.hens.length || 0, goal = globalThis.SlimoEggballUI?.U; let friend = false; for (const [id] of publicRoom.roster) { if (id === publicRoom.id) continue; const m = publicRoom.models.get(id), d = m ? hyp(m.x - p.x, m.z - p.z) : 999, was = M.seen.get(id) ?? 999; if (d < 9 && was >= 30) { friend = true; setTimeout(() => A.play(m, 'hello', worldTime), 500); M.seen.set(id, d); } else if (d > 30 || was < 30) M.seen.set(id, d > 45 ? 999 : Math.min(was, d)); }
      const team = goal?.g?.who.find(q => q[0] === publicRoom.id)?.[1], scored = goal?.joy > 2.4 && team !== undefined && !M.goal; M.goal = goal?.joy > 0; w = { t, danger: l.danger, boss: l.boss, thief: l.thief, still: own.acting?.still || 0, rain, dried: M.wet && !wet, cold: land === 'lake' || rain > 0 && p.x < -5000 || p.x < -5000, hot: land === 'desert' || land === 'obsidian' || land === 'wreck', hp: p.hp / (p.maxHp || 1), won: M.kills >= 0 && kills > M.kills || M.hens >= 0 && hens > M.hens || scored && goal.joyTeam === team, lost: scored && goal.joyTeam !== team, level: M.level > 0 && h.level > M.level, friend, sudden: l.danger < 6 && M.danger > 15, wall: M.wall };
      M.kills = kills; M.hens = hens; M.level = h.level; M.wet = wet; M.danger = l.danger; s.gaze = l.to ? gaze(own.yaw, l.to[1] - p.x, l.to[2] - p.z) : 0; s.brow = brow(w); const act = p.hp > 0 && !p.boat && !activeOverlay ? pick(w, memory) : ''; if (act && own.acting) { own.acting.name = act; own.acting.at = t; if (act === 'confused') M.icon = ['what', t]; if (act === 'angry') M.icon = ['cross', t]; if (act === 'gasp') M.icon = ['bang', t]; if (act === 'sneeze') setTimeout(() => particles(p.x + Math.sin(own.yaw) * 1.2, .9, p.z + Math.cos(own.yaw) * 1.2, 5, 0xd8f0ff, 2, 2, .5, 'drop'), 900); if (act === 'shake') for (let i = 0; i < 12; i++) particles(p.x + (rollFx() - .5), .6 + rollFx() * .8, p.z + (rollFx() - .5), 1, 0xbfe4ff, 4, 3, .6, 'drop'); }
      // The slimes of friends sleep, look at you and wave too.
      for (const [id, m] of publicRoom.models) { if (id === publicRoom.id) continue; const q = m.soul ||= { gaze: 0, brow: 0, awake: AWAKE }; q.gaze = hyp(p.x - m.x, p.z - m.z) < 10 ? gaze(m.yaw, p.x - m.x, p.z - m.z) : 0; }
    }
    const TALK = globalThis.SlimoTalk; if (!TALK?.icon) return; const over = (m, id, age, size = .8) => TALK.icon(id, m.x + .5, (m.root?.position.y || 0) + 2.5 * (m.size || 1), m.z, age, size); if (M.icon) { const age = t - M.icon[1]; if (age > 1.6 || age < 0) M.icon = null; else over(own, M.icon[0], Math.min(.95, .1 + age / 1.8), .75); } for (const m of [own, ...publicRoom.models.values()]) if (m?.acting?.nap > .9) { const u = t * .45 % 1; TALK.icon('zzz', m.x + .5 + u * .4, (m.root?.position.y || 0) + 2.1 + u * .9, m.z, u, .5 + u * .3); }
  }
  return Object.freeze({ pick, gaze, brow, PAUSE, AWAKE, frame, M });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoSoul;
