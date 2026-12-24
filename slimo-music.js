'use strict';
// Which tune plays where: one for every land, one for Slimo City and three for bosses, one for the storm at sea (all three made in the manner of the magma land's tune). A file is only fetched once you get
// there. The mixing and fading are in slimo-game.js. The tunes were made for this game. Loads after slimo-plays-ui.js.
globalThis.SlimoMusic = (() => {
  const LAND = { meadow: 'meadow-music', hollow: 'music-hollow', lake: 'music-lake', ruins: 'music-ruins', crystals: 'music-crystals', obsidian: 'music-obsidian', desert: 'music-desert', coral: 'music-coral', candy: 'music-candy', carnival: 'music-carnival', clock: 'music-clock', sky: 'music-sky', dark: 'music-dark', saffra: 'music-saffra', spice: 'music-spice', wreck: 'music-wreck', salt: 'music-salt', honey: 'music-honey', canyon: 'music-canyon', bamboo: 'music-bamboo', thunder: 'music-thunder', temple: 'music-temple' }, S = { now: '', next: '', since: 0 };
  // Where you are decides. Crossing a border back and forth does not: a new land has to last a moment.
  const fight = id => id === 'obsidian' ? 'music-boss-magma' : ['sky', 'wreck', 'thunder'].includes(id) ? 'music-boss-storm' : ['dark', 'temple', 'salt'].includes(id) ? 'music-boss-duo' : ['coral', 'candy', 'carnival', 'clock', 'spice', 'honey', 'bamboo', 'canyon'].includes(id) ? 'music-boss-isles' : 'music-boss';
  const want = (p, boss) => globalThis.SlimoSeafoesUI?.boss ? globalThis.SlimoSeafoesUI.boss.i === 2 ? 'music-boss-duo' : 'music-boss-storm' : boss ? fight(globalThis.SlimoWorld.landAt(p.x, p.z)?.id) : globalThis.SlimoWorld.sea.atSea(p.x, p.z) ? globalThis.SlimoStorm?.S.on ? 'music-storm' : 'music-sea' : globalThis.SlimoWorld.castle.near(p.x, p.z) ? 'music-castle' : globalThis.SlimoWorld.home(p.x, p.z) ? 'music-town' : LAND[globalThis.SlimoWorld.landAt(p.x, p.z)?.id] || 'meadow-music';
  function pick(now = performance.now()) {
    const film = globalThis.SlimoCinema?.music; if (film) { S.next = ''; if (audio?.tracks.size) addTrack(film); return film; } const name = want(state.p[0], !!globalThis.SlimoPlaysUI?.V.ring); if (name !== S.next) { S.next = name; S.since = now; } if (!S.now || name.startsWith('music-boss') || now - S.since > 2600) S.now = name; if (typeof addTrack === 'function' && audio?.tracks.size) addTrack(S.now); return S.now;
  }
  return { LAND, want, pick, S };
})();
