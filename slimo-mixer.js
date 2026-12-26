'use strict';
// The mixing desk: every kind of sound has a slider of its own in the settings, and a road of its own to the loudspeaker. Here also live rain, sea and
// thunder (sculpt/make-weather-sounds.py): how loud each of them is follows from where you stand, the weather, and how high you fly.
// Loads after slimo-soundscape.js. slimo-game.js asks for the roads when the sound begins, and tells when a slider has moved.
globalThis.SlimoMixer = (() => {
  const W = globalThis.SlimoWorld, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ROADS = ['jet', 'rain', 'sea', 'ui', 'voice', 'boss'], S = { ctx: null, on: {}, loops: new Map(), at: 0, shore: 0, open: 0, wet: 0 };
  // What the sliders mean: at 1 every road is as loud as it was made; the last factor brings all kinds to about the same loudness (measured, see mixer.test.mjs).
  const TRIM = { jet: 1.12, rain: 1, sea: 1, ui: 1, voice: 1, boss: 1 }, KIND = { ui: 'ui', back: 'ui', tick: 'ui', ready: 'ui', upgrade: 'ui', splash: 'sea', gull: 'sea', spout: 'sea' };
  function open(audio) { S.ctx = audio.ctx; S.loops.clear(); audio.road = {}; for (const id of ROADS) { const g = audio.ctx.createGain(); g.gain.value = (settings[id] ?? 1) * (TRIM[id] ?? 1); g.connect(audio.master); audio.road[id] = g; } }
  function set(audio) { if (audio?.road) for (const id of ROADS) audio.road[id].gain.setTargetAtTime((settings[id] ?? 1) * (TRIM[id] ?? 1), audio.ctx.currentTime, .06); }
  const road = id => { const a = typeof audio !== 'undefined' ? audio : null; return a ? a.road?.[id] || a.effects : null; };
  // For playSound(): which slider this one belongs to, and its road.
  const of = kind => KIND[kind] || 'sfx', wanted = kind => (settings[of(kind)] ?? 1) > 0;

  // ------------------------------------------------------------ rain, sea, thunder
  const LOOPS = { 'rain-soft': 9, 'rain-hard': 9, 'sea-shore': 24, 'sea-open': 16 };
  function loop(id, loud, rate, cut, bus) {
    let l = S.loops.get(id); const c = audio.ctx; if (!l) { if (loud < .004) return; S.loops.set(id, l = { g: c.createGain(), f: c.createBiquadFilter(), s: null }); l.g.gain.value = 0; l.f.type = 'lowpass'; l.f.frequency.value = cut; l.f.connect(l.g).connect(road(bus)); }
    if (loud > .004 && !l.s && !l.wait) { l.wait = true; void loadAudioClip(id).then(b => { l.wait = false; if (!b || l.s || audio?.ctx !== c) return; const s = l.s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + LOOPS[id]; s.connect(l.f); s.start(0, .5 + Math.random() * LOOPS[id]); }); }
    l.g.gain.setTargetAtTime(loud, c.currentTime, .5); l.f.frequency.setTargetAtTime(cut, c.currentTime, .4); if (l.s) { l.s.playbackRate.setTargetAtTime(rate, c.currentTime, .8); if (loud < .004) { if ((l.quiet = (l.quiet || 0) + 1) > 14) { const s = l.s; l.s = null; l.quiet = 0; s.stop(); } } else l.quiet = 0; } }
  // How near the sea is: looked for in rings round you. shore: waves that break, open: nothing but water.
  function sea(x, z) { const at = W.sea.atSea(x, z); let wet = 0, dry = 0, near = 99; for (const r of [7, 16, 30, 48]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + r, s = W.sea.atSea(x + Math.sin(a) * r, z + Math.cos(a) * r); if (s) wet++; else dry++; if (s !== at) near = Math.min(near, r); } const beach = near > 48 ? 0 : 1 - (near - 7) / 48; return { shore: at ? beach * .8 : beach * Math.min(1, wet / 4), open: at ? .35 + .65 * dry0(dry) : wet / 32 * .25 }; }
  const dry0 = dry => 1 - Math.min(1, dry / 16);
  function levels({ x, z, y = 0, fall = 0, storm = 0, town = false, inside = 0 }) { const s = sea(x, z), low = 1 / (1 + (y / 60) ** 2), hard = cl((fall - .45) / .5); return { shore: s.shore * .80 * low * (1 - storm * .5), open: Math.min(1, s.open * (.42 + storm * .75)) * low, soft: fall * (1 - hard * .6) * .55 * (1 - inside * .6) * (town ? .5 : 1) * (y < 190 ? 1 : 0), hard: hard * (.40 + storm * .25) * (1 - inside * .6) * (town ? .55 : 1) * (y < 190 ? 1 : 0) }; }
  function frame() {
    const now = performance.now(); if (now < S.at) return; S.at = now + 250; if (typeof audio === 'undefined' || !audio?.road || audio.ctx.state !== 'running') return; if (S.ctx !== audio.ctx) { S.ctx = audio.ctx; S.loops.clear(); } const film = globalThis.SlimoCinema, p = film?.on && film.spot || state.p[localSlot], on = inMeadow() && !document.hidden && mode !== 'lobby' && p && !(film?.on && film.quiet), j = globalThis.SlimoJetUI?.U?.mine, w = globalThis.SlimoWeather?.now, under = globalThis.SlimoSea?.state?.under || 0;
    const L = on ? levels({ x: j ? j.x : p.x, z: j ? j.z : p.z, y: j ? j.y : 0, fall: w?.fall || 0, storm: globalThis.SlimoSea?.big?.value || 0, town: W.inTown(p.x, p.z) }) : { shore: 0, open: 0, soft: 0, hard: 0 }, cut = under > .3 ? 420 : 16000, calm = film?.on ? .6 : 1; S.last = L; const storm = globalThis.SlimoSea?.big?.value || 0;
    loop('sea-shore', L.shore * calm * .75, 1, cut, 'sea'); loop('sea-open', L.open * calm * .9, 1 - storm * .16, cut, 'sea'); loop('rain-soft', L.soft * calm * 1.8, 1, cut, 'rain'); loop('rain-hard', L.hard * calm * 1.8, 1, cut, 'rain'); }
  // d: how far away it struck. The sound comes later than the light.
  function thunder(d) { if (typeof audio === 'undefined' || !audio?.road || !(settings.rain > 0)) return; const near = d < 70, id = near ? 'thunder-near' : Math.random() < .5 ? 'thunder-far-1' : 'thunder-far-2', c = audio.ctx, now = performance.now(); if (now < (S.thunder || 0)) return; S.thunder = now + (near ? 1500 : 2600); setTimeout(() => void loadAudioClip(id).then(b => { if (!b || audio?.ctx !== c || c.state !== 'running') return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = .88 + Math.random() * .24; g.gain.value = near ? 1.1 : 1.2 * Math.exp(-d / 420); s.connect(g).connect(road('rain')); s.onended = () => g.disconnect(); s.start(); }), Math.min(3800, d * 7.2 / .343)); }
  return { open, set, road, of, wanted, frame, levels, sea, thunder, TRIM, ROADS, S };
})();
