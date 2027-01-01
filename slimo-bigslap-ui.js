'use strict';
// How the big slap looks and feels, the slap together, and what a hit sounds like on shell, stone, wood or armour.
// Rules: slimo-bigslap.js. The pose while winding up: animateFighter in slimo-game.js asks for `k`. Loads after slimo-plays-ui.js.
globalThis.SlimoBigslapUI = (() => {
  const R = globalThis.SlimoBigslap, U = { held: 0, was: 0, k: 0, full: false, power: 0, at: -9 }, calm = () => settings.reduced, S = Math.sin, C = Math.cos;
  // What the enemies are made of, where it is not soft. Everything else keeps the soft slap.
  const MADE = Object.freeze({
    armour: 'molot voevoda barabash frost-shield frost-bear armor soldier guard paladin champion tombguard seaknight commander warlord smith magnetron pistonpal tesla clocktitan repairspider cogling windup cuckoo kettler tinduck furnace drone target pikeman'.split(' '),
    bonk: 'crab fusecrab ladybug scarab snail skeleton necromancer mimic nutling shroom pumpkin crawler prickle anchorite jackbox teacup skull jarling cupcaptain donutter'.split(' '),
    thump: 'golem geode prism imp cinder brute glassknight glassman stareye mammoth gummygiant strider'.split(' ')
  }), made = kind => Object.keys(MADE).find(k => MADE[k].includes(kind)) || '';
  const pose = () => publicPose() || state.p[0];
  function near() { const p = state.p[0]; for (const m of globalThis.SlimoLandView?.all?.() || []) if (m.hp > 0 && Math.hypot(m.x - p.x, m.z - p.z) < 5 + (m.size || 1) * .5) return true; return false; }
  const may = () => mode === 'public' && slapHeld && settings.hold && !activeOverlay && !globalThis.SlimoFarhandUI?.armed && !globalThis.SlimoFishingUI?.armed && !globalThis.SlimoCinema?.on && !globalThis.SlimoBossUI?.on && !globalThis.SlimoLand?.busy && !globalThis.SlimoFleetUI?.U?.deck;
  // While you wind up, holding the button does not slap again and again.
  const wait = () => may() && !near();
  function frame(dt) {
    const p = pose(), on = may() && !p.attack && !(p.air > .05) && !(p.stun > 0) && !(p.dashTime > 0) && p.hp > 0 && !state.p[0].boat;
    if (on) U.held += dt; const was = U.k; U.k = on ? R.strength(U.held) : 0;
    if (!on) { if (U.held && !slapHeld && was >= R.LEAST && mode === 'public') { U.power = was; U.at = performance.now(); trigger('slap'); } U.held = 0; U.full = false; }
    else if (U.k >= 1 && !U.full) { U.full = true; playSound('swing'); vibrate('light'); if (!calm()) shockRing(p.x, .1, p.z, 1.5, .7, 0xffe2b0, .22, .5); }
  }
  function fx(q) {
    const own = q.i === publicRoom.id, d = Math.hypot(q.x - state.p[0].x, q.z - state.p[0].z);
    if (q.type === 'bigslap') {
      if (d > 45) return true; const k = q.k, x = q.x + S(q.a) * 1.9, z = q.z + C(q.a) * 1.9; if (own) { U.power = k; U.at = performance.now(); kickCamera(.1 + .16 * k, .004 + .008 * k); if (k > .6) vibrate('medium'); } playSound('smack', q.x, q.z, k > .6);
      const n = calm() ? 5 : 9 + Math.round(k * 12); for (let i = 0; i < n; i++) { const a = q.a + (rollFx() - .5) * 1.5; particles(q.x + S(a) * 1.3, .25 + rollFx() * .9, q.z + C(a) * 1.3, 1, i % 3 ? 0xe9dcc0 : 0xffffff, 5 + k * 6, 1.5, .34, 'line', a); }
      shockRing(x, .08, z, .4, 1.6 + k * 1.8, 0xffe9c4, .3, .7); return true;
    }
    if (q.type !== 'teamslap') return false; if (d > 50) return true;
    const ours = own || q.j === publicRoom.id; if (ours) { hitFreeze = Math.max(hitFreeze, .06); kickCamera(.34, .014); vibrate('heavy'); word({ x: q.x, z: q.z, height: q.y + .8, id: 0 }, 'Together!', '#ffe2a0', true); }
    playSound('kapow', q.x, q.z, true); starburst(q.x, q.y, q.z, 0xffe2a0, true); shockRing(q.x, .12, q.z, .6, 5, 0xffe2a0, .5, 1); if (!calm()) particles(q.x, q.y, q.z, 26, 0xffd28a, 7, 6, .6, 'line'); return true;
  }
  let heard = -9; function hit(m, q) { const k = !q.el && made(m?.kind), now = performance.now(); if (!k || now - heard < 60) return; heard = now; playSound(k, q.x, q.z, !!q.heavy); }
  return Object.freeze({ frame, fx, hit, wait, made, MADE, get k() { return U.k; }, get last() { return performance.now() - U.at < 400 ? U.power : 0; } });
})();
