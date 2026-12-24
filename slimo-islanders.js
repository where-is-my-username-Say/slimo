'use strict';
// The people who live on the islands: sellers in the Jar Bazaar, gingerbread villagers, visitors of the Midway, clockmakers, kite
// flyers, divers. Everyone has a place, walks about in it, does something, talks to a neighbour, hides from monsters and sleeps at night.
// make() and step() are rules only and tested by islanders.test.mjs; draw() uses the bodies of slimo-city.js. Loads after
// slimo-roadlife-ui.js, which calls draw().
globalThis.SlimoIslanders = (() => {
  const W = globalThis.SlimoWorld, I = globalThis.SlimoIsles, S = Math.sin, C = Math.cos, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // where: 'landing' or the number of the place (isle.areas). list: who. do: what they like. A name with * carries things to the landing and back.
  const TOWNS = {
    desert: { lines: ['It is a dry heat. I am not a dry slime.', 'This jar is full of sand. That one too.', 'Do not feed the worm.', 'I lost my shoe in a dune. I never had a shoe.', 'Shade! Shade for sale!', 'The oasis is real. I checked by falling in.'], homes: [['landing', ['fisher', 'merchant*', 'fez'], ['wave', 'look', 'shop']], [4, ['merchant', 'spicer', 'granny', 'fez', 'lamplighter*', 'kid'], ['shop', 'shop', 'talk', 'sweep']], [0, ['sleepy', 'mum', 'cat', 'kid'], ['sit', 'sleep', 'garden', 'cheer']], [2, ['strong', 'fez'], ['cheer', 'look']]] },
    coral: { lines: ['Blub.', 'The potato is proud of what?', 'I hold my breath since Monday.', 'That fish owes me money.', 'Everything is wet. Everything.'], homes: [['landing', ['fisher', 'mum'], ['wave', 'look']], [1, ['bloom', 'fisher', 'kid', 'lady'], ['garden', 'garden', 'talk', 'cheer']], [0, ['scholar', 'cat', 'kid'], ['look', 'cheer', 'talk']], [4, ['sleepy', 'miner'], ['sit', 'sweep']]] },
    candy: { lines: ['Do not lick the houses. Again.', 'My roof melted. Lunch!', 'Dentist? What is a dentist?', 'I live on the second biscuit left.', 'The mountain is chocolate. We are running out of mountain.', 'One lick. Just one. Per hour.'], homes: [['landing', ['cook', 'kid', 'lady*'], ['wave', 'shop', 'cheer']], [0, ['mum', 'cook', 'kid', 'kid', 'granny', 'bloom*', 'gent'], ['sweep', 'talk', 'garden', 'cheer', 'wave']], [1, ['kid', 'cat', 'bloom'], ['cheer', 'look', 'sit']], [4, ['miner*', 'strong'], ['garden', 'sweep', 'look']]] },
    carnival: { lines: ['Step right up! Then step back a bit.', 'I won a goldfish. It won me.', 'The clown is not on duty. The clown is never on duty.', 'I have been on this wheel since spring.', 'Three throws, two coins, one tear.', 'Did that pumpkin just wink?'], homes: [['landing', ['punk', 'gent', 'kid'], ['wave', 'look', 'cheer']], [0, ['bard', 'kid', 'mum', 'punk', 'cat', 'gent*', 'kid', 'lady'], ['cheer', 'shop', 'shop', 'talk', 'cheer']], [2, ['sleepy', 'lady', 'gent'], ['look', 'cheer', 'talk']], [3, ['kid', 'granny', 'kid'], ['cheer', 'sit', 'cheer']]] },
    clock: { lines: ['You are four minutes early. Or a day late.', 'Tick. No, it is your turn: tock.', 'Mind the belt. The belt minds you.', 'I fix clocks. They break back.', 'Do NOT stand on the red tile.', 'Lunch is at twelve. It is always twelve.'], homes: [['landing', ['post', 'miner*'], ['wave', 'look']], [0, ['scholar', 'gent', 'miner', 'artist', 'post*', 'granny', 'kid'], ['sweep', 'look', 'talk', 'garden', 'shop']], [3, ['strong*', 'miner'], ['sweep', 'garden']], [4, ['punk', 'scholar'], ['look', 'sweep', 'talk']]] },
    sky: { lines: ['Do not look down. I looked down.', 'My kite has a kite.', 'We get the rain first. You are welcome.', 'A cloud ate my hat.', 'It is just one step to the village. A long one.'], homes: [['landing', ['bloom', 'farmer*'], ['wave', 'look']], [0, ['kid', 'bloom', 'cat', 'mum', 'kid'], ['cheer', 'look', 'cheer', 'wave']], [2, ['farmer', 'granny', 'bloom*'], ['garden', 'garden', 'talk']], [3, ['farmer', 'sleepy'], ['garden', 'sleep', 'sit']]] },
    dark: { lines: ['It is not that dark. My eyes are closed.', 'Something exploded here. It was not me. Much.', 'I collect holes.', 'Did you bring a lamp? Did you bring TWO?', 'We used to have leaves.'], homes: [['landing', ['scholar', 'miner'], ['look', 'wave']], [1, ['granny', 'bloom', 'gent'], ['garden', 'garden', 'talk']], [4, ['scholar', 'punk*', 'cat'], ['look', 'sweep', 'talk']], [3, ['miner', 'strong'], ['garden', 'look']]] }
  };
  const LONG = { talk: [6, 12], shop: [6, 14], sit: [14, 30], sleep: [20, 45], garden: [9, 18], sweep: [7, 14], cheer: [3, 6], wave: [2, 4], look: [4, 9] }, WARES = ['box', 'jar', 'bag', 'bun'];

  // Everybody of one island. roll gives a number from 0 to 1.
  function make(isle, roll) {
    const T = TOWNS[isle.id], out = []; if (!T) return out;
    for (const [where, who, acts] of T.homes) { const a = where === 'landing' ? { x: isle.landing.x, z: isle.landing.z, r: 13 } : isle.areas[where]; if (!a) continue; const home = { x: a.x, z: a.z, r: Math.max(7, (a.r || 13) * .8), acts };
      for (const w of who) { const carries = w.endsWith('*'), f = roll() * 6.283, d = home.r * (.3 + .6 * roll()), p = W.nearestWalkable(home.x + S(f) * d, home.z + C(f) * d, .6); out.push({ n: out.length, who: w.replace('*', ''), home, port: carries ? { x: isle.landing.x, z: isle.landing.z } : null, x: p.x, z: p.z, yaw: roll() * 6.283, v: 1.15 + roll() * .5, state: 'do', act: '', t: roll() * 5, to: null, mate: null, carry: '', stuck: 0, go: 0, say: false }); } }
    return out;
  }
  function pick(p, all, env) {
    const roll = env.roll; if (p.mate) { p.mate.mate = null; p.mate = null; } p.say = false; p.act = '';
    if (p.port && !env.night && roll() < .4) { const away = far(p, p.port) > 16; p.carry = away ? p.carry || WARES[Math.floor(roll() * 4)] : ''; const f = roll() * 6.283, c = away ? p.port : p.home; p.to = { x: c.x + S(f) * 4, z: c.z + C(f) * 4 }; if (!away) p.carry = WARES[Math.floor(roll() * 4)]; p.next = 'wave'; p.state = 'walk'; p.left = 90; return; }
    const act = env.night && p.n % 3 ? 'sleep' : p.home.acts[Math.floor(roll() * p.home.acts.length)]; p.carry = p.port && far(p, p.home) > p.home.r * 1.6 ? p.carry : ''; p.next = act;
    if (act === 'talk') { const q = all.find(q => q !== p && !q.mate && q.home === p.home && q.state === 'do' && q.act !== 'sleep' && far(p, q) < 16); if (q) { p.mate = q; q.mate = p; q.t = 40; q.act = ''; const d = far(p, q) || 1; p.to = { x: q.x + (p.x - q.x) / d * 1.5, z: q.z + (p.z - q.z) / d * 1.5 }; p.state = 'walk'; p.left = 25; return; } p.next = 'look'; }
    const f = roll() * 6.283, d = p.home.r * Math.sqrt(roll()); p.to = { x: p.home.x + S(f) * d, z: p.home.z + C(f) * d }; p.state = 'walk'; p.left = 40;
  }
  // env: night, roll, foe(p): a monster that is too close, or null.
  function step(p, dt, all, env) {
    p.look = (p.look || 0) - dt; if (p.look <= 0) { p.look = .4 + env.roll() * .3; const m = env.foe?.(p); if (m) { if (p.mate) { p.mate.mate = null; p.mate = null; } p.state = 'flee'; p.t = 1.6; p.from = { x: m.x, z: m.z }; p.carry = ''; } }
    if (p.state === 'flee') { p.t -= dt; const a = Math.atan2(p.x - p.from.x, p.z - p.from.z); move(p, a + S(p.t * 5 + p.n) * .5, 3.1, dt); p.go = 2.6; p.act = 'scared'; p.say = false; if (p.t <= 0) { p.state = 'do'; p.act = ''; p.t = 1; } return; }
    if (p.state === 'walk') {
      const to = p.to, d = Math.hypot(to.x - p.x, to.z - p.z); p.left -= dt; if (d < .5 || p.left < 0 || p.stuck > 1.6) { const odd = p.stuck > 1.6 && !p.mate; p.stuck = 0; p.go = 0; p.state = 'do'; if (odd) { p.t = .6; p.act = ''; return; } const [a, b] = LONG[p.next] || [3, 6]; p.t = a + env.roll() * (b - a); p.act = p.next === 'talk' ? '' : p.next; if (p.mate) { p.mate.t = p.t + .1; p.mate.act = ''; p.first = true; p.mate.first = false; } return; }
      const was = { x: p.x, z: p.z }, a = Math.atan2(to.x - p.x, to.z - p.z) + (p.stuck > .3 ? (p.n % 2 ? 1.2 : -1.2) : 0); move(p, a, p.v, dt); p.go = p.v * .75; if (far(was, p) < p.v * dt * .45) p.stuck += dt * 2; else p.stuck = Math.max(0, p.stuck - dt * .5); return;
    }
    p.go = 0; p.t -= dt; const m = p.mate; if (m && far(p, m) < 4) { p.yaw = Math.atan2(m.x - p.x, m.z - p.z); p.say = Math.floor(p.t / 1.7) % 2 === (p.first ? 0 : 1); p.act = p.say ? 'talk' : 'listen'; } else p.say = false; if (p.t <= 0) pick(p, all, env);
  }
  function move(p, a, v, dt) { const q = W.nearestWalkable(p.x + S(a) * v * dt, p.z + C(a) * v * dt, .5), d = Math.hypot(q.x - p.x, q.z - p.z); p.yaw += Math.atan2(S(a - p.yaw), C(a - p.yaw)) * Math.min(1, dt * 6); if (d > v * dt * 3 + .05) return; /* never a jump */ if (I.land && !W.isPositionWalkable(q.x, q.z, .3)) return; p.x = q.x; p.z = q.z; }

  // ------------------------------------------------------------ drawing
  let live = null, seed = 91; const roll = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function draw(tools, dt, time, me) {
    const RL = globalThis.SlimoRoadLifeUI, isle = I.list.find(q => TOWNS[q.id] && Math.hypot(q.x - me.x, q.z - me.z) < q.r + 60); if (!isle || !RL?.show) { live = null; return; }
    if (live?.id !== isle.id) { live = { id: isle.id, all: make(isle, roll) }; RL.LINES['isle-' + isle.id] = TOWNS[isle.id].lines; for (const p of live.all) p.body = RL.body(p.who, 640 + p.n); } if (dt > .1) dt = .1;
    const night = (globalThis.SlimoSunlight?.now.night || 0) > .5, mobs = globalThis.SlimoLandView?.all?.() || [], env = { night, roll: rollFx, foe: p => { for (const m of mobs) if (!(m.hp <= 0) && Math.hypot(m.x - p.x, m.z - p.z) < 6.5) return m; return null; } }, few = [9, 16, 99][settings.quality] ?? 99, group = 'isle-' + isle.id;
    for (const p of live.all) { const gap = Math.hypot(p.x - me.x, p.z - me.z); if (gap > 110 || p.n >= few * 2) continue; const s = p.body, held = s.scared > 0 || s.dizzy > 0; if (!held) step(p, dt, live.all, env); if (gap > 72) { s.x = p.x; s.z = p.z; continue; } RL.show(tools, s, { x: p.x, z: p.z, yaw: p.yaw, go: held ? 0 : p.go, act: p.act, say: p.say, carry: p.carry }, dt, time, me, group); if (p.say && gap < 26) globalThis.SlimoTalk?.icon(['laugh', 'what', 'heart', 'bang', 'dots', 'idea'][(Math.floor(p.t / 1.7) + p.n) % 6], p.x, 1.8, p.z, .5, .8); if (p.act === 'sleep' && gap < 26) globalThis.SlimoTalk?.icon('zzz', p.x + .4, 1.5 + (time * .3 + p.n * .37) % 1, p.z, (time * .3 + p.n * .37) % 1, .85); }
  }
  return Object.freeze({ TOWNS, make, step, draw, get live() { return live; } });
})();
