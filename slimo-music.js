'use strict';
// Which tune plays where: one for every land, one for Slimo City, one for every boss, one for the storm at sea. A file is only fetched once you get
// there. The mixing and fading are in slimo-game.js. The tunes were made for this game. Loads after slimo-plays-ui.js.
globalThis.SlimoMusic = (() => {
  const LAND = { meadow: 'meadow-music', hollow: 'music-hollow', lake: 'music-lake', ruins: 'music-ruins', crystals: 'music-crystals', obsidian: 'music-obsidian', desert: 'music-desert', coral: 'music-coral', candy: 'music-candy', carnival: 'music-carnival', clock: 'music-clock', sky: 'music-sky', dark: 'music-dark', saffra: 'music-saffra', spice: 'music-spice', wreck: 'music-wreck', salt: 'music-salt', honey: 'music-honey', canyon: 'music-canyon', bamboo: 'music-bamboo', thunder: 'music-thunder', temple: 'music-temple', breaker: 'music-breaker', hanging: 'music-hanging', windbone: 'music-windbone', crown: 'music-crown', maestro: 'music-maestro' }, S = { now: '', next: '', since: 0 };
  // Where you are decides. Crossing a border back and forth does not: a new land has to last a moment.
  // Every boss has a song of its own place. All of them stand on the same drums and the same shaker; the tune, the key and the players change.
  const BOSS = Object.fromEntries([...Object.keys(LAND).filter(id => id !== 'saffra'), 'castle'].map(id => [id, 'music-boss-' + (id === 'obsidian' ? 'magma' : id)])), DEEP = ['music-boss-kraken', 'music-boss-serpent', 'music-boss-captain'], ROAD = ['music-boss-road', 'music-boss-carrier'] /* the way to the Farlands: slimo-farroad-ui.js says when */;
  const throne = p => { const q = globalThis.SlimoWorld.castle.stages.at(-1); return Math.hypot(p.x - q.x, p.z - q.z) < q.r + 8; };
  const fight = p => BOSS[throne(p) ? 'castle' : globalThis.SlimoWorld.landAt(p.x, p.z)?.id] || BOSS.meadow;
  const want = (p, boss) => globalThis.SlimoFarroadUI?.song?.() || globalThis.SlimoFarbossUI?.song?.() || globalThis.SlimoCheeseUI?.song() || (globalThis.SlimoFarzoneUI?.here ? 'music-crystals' : '') || (globalThis.SlimoSeafoesUI?.boss ? DEEP[globalThis.SlimoSeafoesUI.boss.i] || DEEP[0] : boss ? fight(p) : globalThis.SlimoWorld.sea.atSea(p.x, p.z) ? globalThis.SlimoStorm?.S.on ? 'music-storm' : 'music-sea' : globalThis.SlimoWorld.castle.near(p.x, p.z) ? 'music-castle' : globalThis.SlimoWorld.home(p.x, p.z) ? globalThis.SlimoRuins?.on ? '' /* only the wind */ : 'music-town' : LAND[globalThis.SlimoWorld.landAt(p.x, p.z)?.id] || 'meadow-music');
  function pick(now = performance.now()) {
    if (globalThis.SlimoMaestroUI?.playing) { S.now = S.next = ''; return ''; } // His song is played by himself, so that it stands where the fight is.
    const film = globalThis.SlimoCinema?.music; if (film) { S.next = ''; if (audio?.tracks.size) addTrack(film); return film; } const name = want(state.p[0], !!globalThis.SlimoPlaysUI?.V.ring); if (name !== S.next) { S.next = name; S.since = now; } if (!S.now || name.startsWith('music-boss') || now - S.since > 2600) S.now = name; if (typeof addTrack === 'function' && audio?.tracks.size) addTrack(S.now); return S.now;
  }
  return { LAND, BOSS, DEEP, ROAD, want, pick, S };
})();
