'use strict';
// Small tips for new players. Nothing here stops you, asks for a tap or covers a button: a tip only comes when you did not
// find something out by yourself for a few seconds, it points at the right button, and it is gone for good once you did it.
// Arrows on the ground lead to the first fight. Settings can turn it all off. Loads after slimo-land.js and slimo-guide.js.
globalThis.SlimoHints = (() => {
  const LAND = () => globalThis.SlimoLand, R = () => globalThis.SlimoRealm, save = () => globalThis.SlimoSave.get(), hero = () => save().world, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const touch = () => document.body.classList.contains('touch');
  // wait: seconds you get to find it out alone. at: the button it points to. side: where the tip stands. The order is the order of a first game; its place in the list is its bit in the save, so new ones go to the end.
  const TIPS = [
    { id: 'walk', wait: 2, at: () => touch() ? '#stick' : '', side: 'up', text: () => touch() ? 'Drag here to walk' : 'W A S D to walk, mouse to look', when: () => true, done: c => c.gone > 3 },
    { id: 'slap', wait: .4, at: () => touch() ? '#aSlap' : '', side: 'up', text: () => touch() ? 'Tap Slap to hit it' : 'Click to slap it', when: c => c.foe < 6.5, done: c => c.kills > 0 },
    { id: 'dodge', wait: 0, hold: 6, at: () => touch() ? '#aDash' : '', side: 'up', text: () => touch() ? 'Red ground hurts. Tap Dodge' : 'Red ground hurts. Shift to dodge', when: c => c.hurt < 3 && c.foe < 12 && c.kills > 0, done: c => c.dashed },
    { id: 'heal', wait: 0, hold: 6, at: () => '#landLevel', side: 'down', text: () => 'Low health? Step back and you heal', when: c => c.hp > 0 && c.hp < .4 && !c.town, done: c => c.shown > 5 },
    { id: 'way', wait: 6, at: () => '#landGoal', side: 'right', text: () => 'Follow the arrows to your first fight', when: c => c.gone > 3 && c.foe > 14 && c.trail && !c.first, done: c => c.kills > 0 || c.shown > 7 },
    { id: 'bag', wait: 1.5, at: () => '#landBag', side: 'down', text: () => touch() ? 'You found something to wear' : 'You found something to wear: I', when: c => c.first && c.calm && c.found, done: c => c.bag },
    { id: 'skill', wait: 1.5, at: () => '#landSkills', side: 'down', text: () => touch() ? 'You can learn a skill' : 'You can learn a skill: K', when: c => c.first && c.calm && c.points > 0, done: c => c.spent > 0 },
    { id: 'goal', wait: 9, at: () => '#landGoal', side: 'right', text: () => (touch() ? 'Tap' : 'Click') + ' your goal to see the way', when: c => c.first && c.calm && !c.trail && c.spot, done: c => c.asked },
    { id: 'map', wait: 5, at: () => '#landMap', side: 'down', text: () => 'The map takes you to places you know', when: c => c.goals > 3 && c.calm && !c.town, done: c => c.map || c.shown > 7 },
    { id: 'big', wait: 3, hold: 8, at: () => touch() ? '#aSlap' : '', side: 'up', text: () => touch() ? 'Hold Slap, then walk up to one' : 'Hold the slap, then walk up to one', when: c => c.kills > 8 && c.foe > 7 && c.foe < 30 && !c.town && !globalThis.SlimoFarhandUI?.armed, done: c => c.wound || c.shown > 7 }
  ];
  const S = { on: null, t: 0, up: 0, rest: 1, x: null, gone: 0, dashed: false, map: false, bag: false, asked: false, hurt: 99, hp: 1, look: 0, led: false, counts: {}, spot: false }, bits = () => save().totals.hints || 0, had = i => !!(bits() >> i & 1), learn = i => { if (had(i)) return; save().totals.hints = bits() | 1 << i; globalThis.SlimoSave.store(); };
  let box, ring; const seen = sel => { const e = sel ? document.querySelector(sel) : null; return e && e.offsetParent !== null ? e : null; };
  function hide(ok) { if (!S.on) return; S.on = null; S.t = 0; S.rest = 1.6; if (!box) return; ring.hidden = true; if (ok) { box.classList.add('ok'); setTimeout(() => { if (!S.on) box.hidden = true; }, 650); } else box.hidden = true; }
  function put(tip) {
    if (!box) { box = document.createElement('p'); box.id = 'hint'; box.setAttribute('role', 'status'); ring = document.createElement('i'); ring.id = 'hintRing'; ring.setAttribute('aria-hidden', 'true'); document.body.append(ring, box); } const e = seen(tip.at()), w0 = innerWidth, h0 = innerHeight; box.hidden = false; box.classList.remove('ok'); const said = tip.text(); if (box.textContent !== said) box.textContent = said;
    const b = box.getBoundingClientRect(), r = e?.getBoundingClientRect(), side = !r ? '' : tip.side === 'right' && r.right + b.width + 22 > w0 ? 'down' : tip.side; let x = w0 / 2, y = h0 * .72; if (r) { x = r.left + r.width / 2; y = r.top + r.height / 2; if (side === 'up') y = r.top - b.height / 2 - 14; if (side === 'down') y = r.bottom + b.height / 2 + 14; if (side === 'left') x = r.left - b.width / 2 - 14; if (side === 'right') x = r.right + b.width / 2 + 14; }
    ring.hidden = !r; if (r) { ring.className = r.width > 56 && Math.abs(r.width - r.height) < 6 ? 'round' : ''; Object.assign(ring.style, { left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px' }); }
    const X = Math.max(b.width / 2 + 8, Math.min(w0 - b.width / 2 - 8, x)), Y = Math.max(b.height / 2 + 8, Math.min(h0 - b.height / 2 - 8, y)); box.dataset.side = side; box.style.left = X + 'px'; box.style.top = Y + 'px'; box.style.setProperty('--tip', Math.max(-b.width / 2 + 16, Math.min(b.width / 2 - 16, x - X)) + 'px');
  }
  function look() {
    const h = hero(), p = state.p[0], view = globalThis.SlimoLandView, town = globalThis.SlimoWorld.inTown(p.x, p.z); let foe = 99; for (const m of view?.all?.() || []) if (m.hp > 0 && !(m.flags & 16)) foe = Math.min(foe, Math.hypot(m.tx - p.x, m.tz - p.z));
    const goals = h.done || 0, max = globalThis.SlimoRealmNet?.room?.players?.get(1)?.maxHp || 100; return { town, foe, kills: h.kills || 0, goals, first: goals > 0, gone: S.gone, dashed: S.dashed, map: S.map, asked: S.asked, hurt: S.hurt, hp: p.hp / max, calm: foe > 16, points: R().points(h), spent: R().spent(h), found: h.bag.some(i => i.n), bag: S.bag, trail: !!globalThis.SlimoGuide.target, spot: S.spot, wound: globalThis.SlimoBigslapUI?.k > .9, shown: 0 };
  }
  function frame(dt) { if (globalThis.SlimoChase?.on) return;
    if (typeof mode === 'undefined' || mode !== 'public' || typeof settings === 'object' && settings.hints === false || bits() === (1 << TIPS.length) - 1) { hide(); return; } const h = hero(), p = state.p[0];
    if (!bits() && (h.level > 3 || (h.done || 0) > 3)) { for (let i = 0; i < TIPS.length; i++) learn(i); return; } // Somebody who has played for a while knows all this.
    if (globalThis.SlimoBag?.open) S.bag = true; if (LAND().busy || activeOverlay || globalThis.SlimoCinema?.on || p.hp <= 0 || document.body.classList.contains('menu-open') || $('meadowMapPanel') && !$('meadowMapPanel').hidden) { if ($('meadowMapPanel') && !$('meadowMapPanel').hidden) S.map = true; if (S.on) { box.hidden = ring.hidden = true; } S.x = null; S.rest = Math.max(S.rest, .8); return; }
    if (S.x !== null) { const d = Math.hypot(p.x - S.x, p.z - S.z); if (d < 4) S.gone += d; } S.x = p.x; S.z = p.z; S.hurt = p.hp < S.hp - .5 ? 0 : S.hurt + dt; S.hp = p.hp; S.rest -= dt; if (S.rest > 0) return;
    // The way to the first fight is shown by itself, once. Tap the goal and it goes away.
    if (!S.led) { S.led = true; if (!(h.done || 0) && !(h.kills || 0) && !globalThis.SlimoGuide.target) { const at = LAND().goalSpot(); if (at) { globalThis.SlimoGuide.set(at, LAND().goalSpot); const way = globalThis.SlimoGuide.update(p, performance.now()); if (way && S.gone < 1) view.targetYaw = view.yaw + Math.atan2(Math.sin(way.yaw - view.yaw), Math.cos(way.yaw - view.yaw)); /* You look down the street you are about to walk. */ } } }
    S.t += dt; if ((S.look -= dt) > 0) return; S.look = .15; if (Math.random() < .2) S.spot = !!LAND().goalSpot(); const c = look();
    if (S.on) { const i = TIPS.indexOf(S.on); c.shown = S.up += .15; if (S.on.done(c)) { learn(i); return hide(true); } if (S.up > (S.on.hold || 12) || !S.on.when(c) && S.up > 1.5) { S.counts[S.on.id] = (S.counts[S.on.id] || 0) + 1; if (S.counts[S.on.id] > 2) learn(i); S.rest = 8; hide(); S.rest = 8; return; } return put(S.on); }
    for (let i = 0; i < TIPS.length; i++) { const q = TIPS[i]; if (had(i)) continue; if (q.done(c)) { learn(i); continue; } if (!q.when(c)) { q.since = 0; continue; } q.since = (q.since || 0) + .15; if (q.since <= q.wait) continue; S.on = q; S.up = 0; q.since = 0; return put(q); }
  }
  if (typeof document !== 'undefined' && document.addEventListener) { document.addEventListener('pointerdown', e => { if (e.target.closest?.('#aDash')) S.dashed = true; if (e.target.closest?.('#landGoal')) S.asked = true; }, true); document.addEventListener('keydown', e => { if (e.key === 'Shift') S.dashed = true; }, true); }
  return { frame, TIPS, S };
})();
