'use strict';
// The slap chain. Slap one person after the other, each of them once, before the time runs out. The longer the chain,
// the better the pay and the angrier the watch: in Slimo City the guards come running, and one who reaches you takes half.
globalThis.SlimoChain = (() => {
  const TITLES = [[3, 'Cheeky'], [6, 'Troublemaker'], [10, 'Menace'], [15, 'Public enemy'], [20, 'Slap storm'], [30, 'Legend of the slap']], WATCH = [5, 9, 14], FAST = 5.9, REACH = 1.35;
  const YELL = ['Stop right there!', 'In the name of the city!', 'You! Yes, you with the hand!', 'Halt! Hands where I can see them!'], PUFF = ['Too fast. I need new boots.', 'I will remember that face.', 'Next time, I swear.'];
  const C = { n: 0, left: 0, hit: new Set(), guards: [], call: 0 }, any = l => l[Math.floor(Math.random() * l.length)];
  // How long you have for the next one, and what a chain is worth.
  const time = n => Math.max(2.8, 5 - n * .12), pay = (n, tier = 1) => n < 3 ? 0 : Math.round(3 * Math.min(n, 40) * (1 + Math.min(n, 40) * .12) * (1 + (tier - 1) * .6)), title = n => TITLES.filter(t => t[0] <= n).pop()?.[1] || '';
  let box = null, num, name, bar, shown = -1;
  function ui() { box = document.createElement('div'); box.id = 'slapChain'; box.hidden = true; num = document.createElement('b'); name = document.createElement('span'); const line = document.createElement('i'); bar = document.createElement('u'); line.append(bar); box.append(num, name, line); document.body.append(box); }
  const hero = () => globalThis.SlimoSave.get().world, tier = () => { const l = hero().level; return Math.max(1, ...globalThis.SlimoWorld.zones.filter(z => z.level <= l).map(z => z.tier)); };
  // One person was slapped.
  function hit(s, me, folk, now) {
    if (C.hit.has(s)) return; if (C.guards.includes(s)) { s.chase = s.grab = 0; C.guards.splice(C.guards.indexOf(s), 1); } C.hit.add(s); C.n++; C.left = C.full = time(C.n); globalThis.SlimoLand?.goalChain?.(C.n);
    if (C.n > 1) playSound('upgrade', null, null, Math.min(14, C.n - 2)); if (C.n > 2) { if (!box) ui(); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); }
    if (WATCH.includes(C.n) && folk) { // The nearest guard who has not been slapped, or else somebody brave.
      const free = folk.filter(q => q !== s && q.head && !C.guards.includes(q) && !C.hit.has(q) && !q.scared && q.air <= 0 && !(q.show < .9) && q.role !== 'sleep' && q.role !== 'hen'), far = q => Math.hypot(q.x - me.x, q.z - me.z) + (/guard|watch/.test(q.kind || '') ? 0 : q.kind === 'folk-strong' ? 12 : 26), g = free.filter(q => { const d = Math.hypot(q.x - me.x, q.z - me.z); return d > 6 && d < 40; }).sort((a, b) => far(a) - far(b))[0];
      if (g) { C.guards.push(g); g.chase = now + 14; g.grab = 0; globalThis.SlimoTalk?.say(g, g.head, any(YELL), 2.4, true); playSound('whistle', g.x, g.z); if (C.n === WATCH[0]) toast('The watch is after you. Do not stop!'); }
    }
  }
  function over(caught) {
    const n = C.n, h = hero(), best = h.chain || 0; for (const g of C.guards) { g.chase = 0; if (!caught) globalThis.SlimoTalk?.say(g, g.head, any(PUFF), 0, true); } C.guards = []; C.hit.clear(); C.n = 0; C.left = 0; if (box) box.hidden = true; shown = -1; if (n < 3) return;
    const got = Math.round(pay(n, tier()) * (caught ? .5 : 1)); globalThis.SlimoSave.get().coins += got; if (n > best) { h.chain = n; const W = globalThis.SlimoWanted; if (W && n >= W.FROM && W.rewardOf(n) !== W.rewardOf(best)) setTimeout(() => toast('Your face is on the lamp posts now. Reward: ' + W.rewardOf(n)[1].toLowerCase() + '.'), 2600); } globalThis.SlimoSave.store(); globalThis.SlimoLand?.drawHero();
    callout(caught ? 'Caught!' : title(n) + '!', (caught ? 'The watch keeps half. ' : '') + n + ' slaps, +' + got + ' coins' + (n > best && best ? '. Your best chain' : ''), 2.4); if (!caught && n > 5) particles(state.p[0].x, 1.2, state.p[0].z, 24, 0xffd45c, 3, 6, .8, 'drop');
  }
  function frame(dt, me) {
    if (!C.n) return; const live = mode === 'public' && me.hp > 0 && !me.boat; C.left -= globalThis.SlimoLand?.busy ? 0 : dt; if (!live || C.left <= 0) return over(false);
    for (const g of C.guards) { g.grab = g.air <= 0 && !g.scared && Math.hypot(g.x - me.x, g.z - me.z) < REACH && !(me.air > .9) ? (g.grab || 0) + dt : 0; if (g.grab < .5) continue; /* Half a moment to jump away or slap him first. */ playSound('smack', me.x, me.z); fighters[0].wobbleSpeed -= 6; vibrate?.('light'); globalThis.SlimoTalk?.say(g, g.head, 'Got you!', 0, true); return over(true); }
    if (C.n < 3) return; if (!box) ui(); if (box.hidden) box.hidden = false; if (shown !== C.n) { shown = C.n; num.textContent = '×' + C.n; name.textContent = title(C.n); } bar.style.transform = 'scaleX(' + Math.max(0, C.left / C.full).toFixed(3) + ')'; box.classList.toggle('hunted', C.guards.length > 0);
  }
  // Where a guard runs to. Called for everyone who has s.chase.
  function run(s, me, dt, now, walk) { if (now > s.chase || !C.guards.includes(s)) { s.chase = 0; return null; } if (Math.hypot(me.x - s.x, me.z - s.z) < 1) return { a: Math.atan2(me.x - s.x, me.z - s.z), x: 0, z: 0 }; const a = Math.atan2(me.x - s.x, me.z - s.z), q = walk(s.x + Math.sin(a) * FAST * dt, s.z + Math.cos(a) * FAST * dt, s.size); let x = q.x - s.x, z = q.z - s.z; if (Math.hypot(x, z) > .5) { x = Math.sin(a) * FAST * dt; z = Math.cos(a) * FAST * dt; } /* He stands in a corner: straight out of it. */ return { a, x, z }; }
  return { C, hit, frame, run, pay, time, title };
})();
