'use strict';
// The storm at sea is one piece: song, rain, waves, lightning and camera all follow the same clock. The clock is the song itself
// (music-storm.mp3, 72 bars of three). With the music off it goes on ticking without a sound. Loads after slimo-soundscape.js.
globalThis.SlimoStorm = (() => {
  const TEMPO = 174, BAR = 180 / TEMPO, BARS = 72, WAVE = 4, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // How wide the camera goes in each part of the song: the wheel begins, the tune, the tune with drums, the high part, the held breath, home.
  const PARTS = [[0, .15], [8, .45], [24, .7], [40, 1], [56, .1], [64, .5]], wide = bar => { let v = 0; for (const [b, w] of PARTS) if (bar >= b) v = w; return v; };
  // The song may start and has to stop: not for a little rain, and not on and off.
  const S = { on: false, t: 0, bar: 0, seen: -1, k: 0, wide: 0, hit: 0, song: false };
  function should(on, storm, sea) { return sea && storm > (on ? .16 : .34); }
  // Where the song is. The player of the browser only tells it now and then and not exactly, so the clock runs by itself and is drawn towards it.
  function clock(t, dt, heard) { t += dt; if (heard !== null) { const long = BAR * BARS, d = ((heard - t + long / 2) % long + long) % long - long / 2; t = Math.abs(d) > .3 ? heard : t + d * Math.min(1, dt * 2); } return t % (BAR * BARS); }
  // How fast the sea has to run so that the crest of the big wave is under you on the first beat of every fourth bar.
  function pull(x, z, sea, bar) { const [a, b, k, , v] = globalThis.SlimoIsles.GALE[0], at = (x * a + z * b) * k * Math.PI + sea * v; return 1 + clamp(wrap(Math.PI / 2 + TAU * bar / WAVE - at) * .6, -.75, .75); }
  function frame(dt) {
    const SEA = globalThis.SlimoSea; if (!SEA) return; const g = SEA.big.value, sea = SEA.state.sea && mode === 'public'; S.on = should(S.on, Math.max(g, SEA.state.gloom || 0), sea); S.k += ((S.on ? 1 : 0) - S.k) * Math.min(1, dt * .9); if (S.k < .002 && !S.on) { S.k = 0; S.t = 0; S.seen = -1; S.wide = 0; SEA.state.rush = 1; return; }
    const info = typeof audio !== 'undefined' && audio?.selection === 'music-storm' ? audio.tracks.get('music-storm') : null, play = info && !info.track.paused && info.track.readyState > 2; S.song = !!play; S.t = clock(S.t, dt, play ? info.track.currentTime : null); S.bar = S.t / BAR; S.wide += (wide(S.bar) - S.wide) * Math.min(1, dt * .55); S.hit *= Math.exp(-dt * 3.2);
    const p = state.p[localSlot]; SEA.state.rush = 1 + (pull(p.x, p.z, SEA.time.value, S.bar) - 1) * S.k; const n = Math.floor(S.bar); if (n !== S.seen) { const first = S.seen < 0; S.seen = n; if (!first && S.on) beat(n, SEA, p); }
    globalThis.SlimoSoundscape?.rain?.(S.on ? .82 + .36 * Math.max(0, Math.cos(S.bar % 1 * TAU)) * S.k + .3 * S.hit : 1);
  }
  // What happens on the first beat of a bar. Every eight bars the thunder is in the song, so the lightning comes with it, close by and in sight.
  function beat(n, SEA, p) {
    const big = n % 8 === 0, small = !big && (n % 4 === 0 || n >= 40 && n < 56 && n % 2 === 0); if (!big && !small) return; const yaw = view.yaw + (big ? (n % 16 ? 1 : -1) * (.25 + Math.random() * .3) : (Math.random() - .5) * 1.5), d = big ? 40 : 59; SEA.strike(p.x + Math.sin(yaw) * d, p.z + Math.cos(yaw) * d, d); if (big) { S.hit = 1; if (!settings.reduced) kickCamera(.22, .008); vibrate('light'); }
  }
  // The camera: it swings with the turning tune, goes far back in the high part and comes close when the song holds its breath.
  function lens(spot, target, p) {
    const k = S.k; if (k < .01 || settings.reduced) return; const dx = spot.x - p.x, dz = spot.z - p.z, l = Math.hypot(dx, dz) || 1, turn = Math.sin(S.bar * Math.PI) * .9 * k, back = (S.wide * .34 - .10) * k; spot.x += dx * back + dz / l * turn; spot.z += dz * back - dx / l * turn; spot.y += (S.wide * 1.5 + Math.sin(S.bar / 2 * Math.PI) * .25) * k; target.x -= dz / l * turn * .25; target.z += dx / l * turn * .25;
  }
  return { S, BAR, BARS, WAVE, PARTS, wide, should, clock, pull, frame, lens };
})();
