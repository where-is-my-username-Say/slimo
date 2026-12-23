'use strict';
// Where your slime sits while the main menu is open: on a cliff over the sea, in the last light of the day. slimo-game.js puts the camera
// there, slimo-sunlight.js asks for the light. Loads before both.
globalThis.SlimoHome = (() => {
  // turn: the camera stands on this side of the slime and looks past it.
  const spot = { x: 63, z: -257, turn: 2.86 + Math.PI };
  const dusk = { night: .46, warm: 1 };
  return { spot, dusk, get light() { return typeof mode !== 'undefined' && mode === 'lobby' ? dusk : null; } };
})();
