'use strict';
// The sound of the world: wind, leaves, water, crickets, frogs, birds, the market, the tavern and the forge, all made in
// the browser without sound files. It also thickens the fight sounds and bends the pitch when time slows down.
// Loads after slimo-game.js. playSound() in the game calls layer(), nothing else has to know about this file.
globalThis.SlimoSoundscape = (() => {
  const W = globalThis.SlimoWorld, RATE = 22050, S = { ctx: null, bus: null, layers: new Map(), made: 0, next: 0, at: 0, rate: 1, bendFrom: 1, bendTime: 0, bendLeft: 0, birdAt: 0, clangAt: 0, roared: new Map() };
  const dice = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // ------------------------------------------------------------ loops. Each is a plain list of samples, so it can be tested without a sound card.
  // The last part of a loop is blended into its start, so it repeats without a click.
  // They are steppers: the work stops every few thousand samples, so making them never holds up a frame.
  function* loop(seconds, fill) { const n = Math.floor(seconds * RATE), tail = Math.floor(.35 * RATE), raw = new Float32Array(n + tail); yield* fill(raw, n); const out = raw.slice(0, n); for (let i = 0; i < tail; i++) { const k = i / tail; out[i] = raw[i] * k + raw[n + i] * (1 - k); } let top = .001; for (const v of out) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= .8 / top; return out; }
  const make = id => { const job = loops[id](); let r; do r = job.next(); while (!r.done); return r.value; };
  const low = hz => { const k = 1 - Math.exp(-6.283 * hz / RATE); let v = 0; return x => v += (x - v) * k; }, band = (hz, q) => { const w = 6.283 * hz / RATE, a = Math.sin(w) / (2 * q), b0 = a / (1 + a), a1 = -2 * Math.cos(w) / (1 + a), a2 = (1 - a) / (1 + a); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const loops = {
    wind: () => loop(7, function* (out, n) { const r = dice(11), a = low(420), b = low(900), c = band(520, 1.6); for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; const t = i / n * 6.283, gust = .55 + .3 * Math.sin(t) + .2 * Math.sin(t * 3 + 1), x = r() * 2 - 1; out[i] = (a(x) * 1.2 + c(b(x)) * .8 * gust) * gust; } }),
    leaves: () => loop(5, function* (out, n) { const r = dice(23), hi = low(1900), soft = low(6500); let puff = 0, want = 0; for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; if (i % 900 === 0) want = r() ** 2.2; puff += (want - puff) * .0011; const x = r() * 2 - 1; out[i] = soft(x - hi(x)) * (.12 + puff); } }),
    water: () => loop(5, function* (out) { const r = dice(37), a = band(620, .8), b = band(1500, 1.1); let drop = null; for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; const x = r() * 2 - 1; let v = a(x) * .5 + b(x) * .28; if (!drop && r() < .0011) drop = { t: 0, hz: 420 + r() * 900, p: 0, g: .1 + r() * .22, l: .03 + r() * .05 }; if (drop) { drop.t += 1 / RATE; drop.p += 6.283 * drop.hz * (1 + drop.t * 9) / RATE; v += Math.sin(drop.p) * drop.g * Math.sin(Math.min(1, drop.t / drop.l) * 3.1416); if (drop.t > drop.l) drop = null; } out[i] = v; } }),
    rain: () => loop(6, function* (out) { const r = dice(211), hi = low(1300), soft = low(7200), deep = low(340); let tap = 0, hz = 0, p = 0; for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; const x = r() * 2 - 1, hiss = soft(x - hi(x)); if (r() < .006) { tap = .5 + r() * .5; hz = 1400 + r() * 2600; p = 0; } tap *= .985; p += 6.283 * hz / RATE; out[i] = hiss * .5 + deep(x) * .9 + Math.sin(p) * tap * .16; } }),
    // A room full of slimes talking at once: five voices made of vowels, no words.
    chatter: () => loop(8, function* (out) { const far = low(1500); for (let v = 0; v < 6; v++) { const r = dice(51 + v * 17), VOWELS = [[700, 1150], [420, 1900], [320, 820], [520, 1500], [350, 2200]]; let p = 0, left = 0, gap = 0, hz = 0, f1 = null, f2 = null, total = 1; const base = 135 + v * 38; for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; if (left <= 0) { if (gap <= 0 && r() < .12) gap = RATE * (.25 + r() * .9); if (gap > 0) { gap--; continue; } total = left = RATE * (.07 + r() * .13); hz = base * (.85 + r() * .5); const w = VOWELS[Math.floor(r() * 5)]; f1 = band(w[0], 5); f2 = band(w[1], 7); } left--; p = (p + hz * (1 + .06 * Math.sin(i / 900)) / RATE) % 1; const e = Math.sin((1 - left / total) * 3.1416), x = p * 2 - 1; out[i] += (f1(x) + f2(x) * .6) * e; } } for (let i = 0; i < out.length; i++) out[i] = far(out[i]); }),
    crickets: () => loop(6, function* (out) { for (let v = 0; v < 4; v++) { const r = dice(91 + v * 13), hz = 3900 + v * 330, rhythm = .42 + v * .09, chirps = 3 + v % 2; for (let i = 0; i < out.length; i++) { if (!(i & 2047)) yield; const t = i / RATE + v * .21, k = t % rhythm, n = Math.floor(k / .034), e = n < chirps ? Math.sin(k % .034 / .034 * 3.1416) ** 2 : 0; if (e) out[i] += Math.sin(6.283 * hz * t) * e * (.5 - v * .08) * (.7 + .3 * Math.sin(t * .9 + v)); } r(); } }),
    frogs: () => loop(9, function* (out) { const r = dice(131); for (let k = 0; k < 13; k++) { const at = Math.floor(r() * (out.length - RATE * .6)), hz = 190 + r() * 210, l = .16 + r() * .22, deep = r() < .5; yield; for (let i = 0; i < l * RATE; i++) { const t = i / RATE, e = Math.sin(t / l * 3.1416), am = .5 + .5 * Math.sin(6.283 * (deep ? 34 : 52) * t); out[at + i] += (Math.sin(6.283 * hz * t * (1 + t * .5)) + .5 * Math.sin(6.283 * hz * 2.02 * t)) * e * am * am * (.4 + r() * .0); } } })
  };
  function start() {
    if (!audio || audio.ctx.state !== 'running') return false; if (S.ctx === audio.ctx) return true;
    S.ctx = audio.ctx; S.layers.clear(); S.made = 0; S.job = null; S.bus = S.ctx.createGain(); S.bus.gain.value = 0; S.bus.connect(audio.master); return true;
  }
  // A few milliseconds of work per frame until all loops exist.
  function build() {
    const id = Object.keys(loops)[S.made]; if (!id || !S.ctx || S.ctx !== audio?.ctx) return; { const K = globalThis.SlimoSounds; if (!S.job && K?.S.job) return; const real = !S.job && K?.has('amb-' + id) && K.take(S.ctx, 'amb-' + id); if (real) { S.made++; const gain = S.ctx.createGain(); gain.gain.value = 0; gain.connect(S.bus); S.layers.set(id, { buffer: real.buffer, gain, source: null, level: 0 }); return; } } /* recorded, once the file is here */
    S.job ||= loops[id](); const until = performance.now() + 2; let r; do r = S.job.next(); while (!r.done && performance.now() < until); if (!r.done) return;
    S.job = null; S.made++; const buffer = S.ctx.createBuffer(1, r.value.length, RATE); buffer.getChannelData(0).set(r.value); const gain = S.ctx.createGain(); gain.gain.value = 0; gain.connect(S.bus); S.layers.set(id, { buffer, gain, source: null, level: 0 });
  }
  function level(id, v) {
    const l = S.layers.get(id); if (!l) return; if (Math.abs(v - l.level) < .004 && (v > 0) === !!l.source) return; l.level = v; l.gain.gain.setTargetAtTime(v, S.ctx.currentTime, .5);
    if (v > .004 && !l.source) { l.source = S.ctx.createBufferSource(); l.source.buffer = l.buffer; l.source.loop = true; l.source.connect(l.gain); l.source.start(0, Math.random() * l.buffer.duration); } else if (v <= .004 && l.source) { const s = l.source; l.source = null; s.stop(S.ctx.currentTime + 2.2); s.onended = () => s.disconnect(); }
  }
  // ------------------------------------------------------------ how loud everything is at a place and hour. Plain numbers, no sound needed.
  const near = (x, z, list, full, gone) => { let d = 999; for (const p of list) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - (p.r || 0) * .7); return clamp(1 - (d - full) / (gone - full), 0, 1) ** 1.6; };
  const tavern = W.buildings.find(b => b.id === 'arena'), forge = W.buildings.find(b => b.id === 'forge'), fountain = W.props.filter(p => p.kind === 'fountain'), river = W.stream;
  function mix(x, z, night = 0, rain = 0) {
    const atSea = W.sea.atSea(x, z), town = W.inTown(x, z), zone = town ? 'town' : W.landAt(x, z)?.id || 'meadow', green = { meadow: 1, hollow: .7, town: .25, lake: .25 }[zone] || .05, day = (1 - night) * (1 - rain * .85), stall = town ? near(x, z, W.buildings, 1, 9) : 0;
    return {
      rain: 0 /* slimo-mixer.js */, wind: atSea ? .3 + .3 * rain : { town: .10, meadow: .14, hollow: .13, lake: .34, ruins: .28, crystals: .2, obsidian: .26, desert: .36 + .5 * (globalThis.SlimoSea?.storm.value || 0), coral: .03, candy: .22, carnival: .34, clock: .1, sky: .5 + .45 * (globalThis.SlimoSea?.state.gust || 0), dark: .42 }[zone] ?? .3, leaves: .2 * green, water: Math.max(.34 * near(x, z, fountain, 2, 17), .3 * near(x, z, river, 2, 18), .2 * near(x, z, W.ponds, 1, 10)),
      chatter: town ? Math.max(.3 * near(x, z, [tavern], 6, 24), .2 * near(x, z, [{ x: 0, z: 0 }], 12, 46) * (.35 + .65 * day)) : 0, crickets: .12 * night * (1 - rain) * (green > .2 ? 1 : 0), frogs: zone === 'hollow' ? .1 + .2 * night : 0, birds: green * day, clang: town ? near(x, z, [forge], 5, 30) : zone === 'obsidian' ? .5 : 0
    };
  }
  function frame(dt) {
    globalThis.SlimoMixer?.frame();
    if (S.bendLeft > 0) { S.bendLeft = Math.max(0, S.bendLeft - dt); const k = 1 - S.bendLeft / S.bendTime; S.rate = S.bendFrom + (1 - S.bendFrom) * k * k * k; applyRate(); }
    build(); const now = performance.now() / 1000; if (now < S.at) return; S.at = now + .3; if (!start()) return;
    const p = state.p[localSlot], film = !!globalThis.SlimoCinema?.on, dim = film && !globalThis.SlimoCinema.quiet ? .5 : film ? 0 : 1, on = inMeadow() && !document.hidden && dim > 0, night = globalThis.SlimoSunlight?.now.night || 0, at = globalThis.SlimoCinema?.spot || p, m = mix(at?.x || 0, at?.z || 0, night, globalThis.SlimoWeather?.now.fall || 0), quiet = globalThis.SlimoLand?.G?.fought > performance.now() - 3000 ? .55 : 1;
    S.bus.gain.setTargetAtTime(on ? (settings.amb ?? .7) * quiet * (mode === 'lobby' ? .6 : 1) * dim / (1 + ((globalThis.SlimoJetUI?.U?.mine?.y || 0) / 30) ** 2) : 0, S.ctx.currentTime, film ? .3 : .4); for (const id of Object.keys(loops)) level(id, on && settings.amb !== 0 ? m[id] : 0);
    if (!on || !settings.amb) return;
    if (now > S.birdAt) { S.birdAt = now + 1.6 + Math.random() * 5 / Math.max(.2, m.birds); if (m.birds > .1) one('tweet', .16 * Math.min(1, m.birds + .3), .8 + Math.random() * .55); else if (night > .5 && Math.random() < .3) one('hoot', .16, .9 + Math.random() * .2); }
    if (now > S.clangAt) { S.clangAt = now + (Math.random() < .6 ? .62 : 3 + Math.random() * 4); if (m.clang > .05) one('clang', .22 * m.clang, .96 + Math.random() * .08); }
    if (film) return;
    // A boss that wakes up close by announces itself.
    for (const b of globalThis.SlimoLandView?.all() || []) if (b.rank === 'boss' && b.hp > 0 && b.flags & 8 && Math.hypot(b.x - p.x, b.z - p.z) < 26 && !(S.roared.get(b.id) > now)) { S.roared.set(b.id, now + 60); playSound('roar', b.x, b.z); kickCamera(.35, .012); }
  }
  // The rain breathes with the storm song: k is how loud it is just now.
  function rain(k) { const l = S.layers.get('rain'); if (l?.source && Math.abs(k - (l.breath ?? 1)) > .03) { l.breath = k; l.gain.gain.setTargetAtTime(l.level * k, S.ctx.currentTime, .06); } }
  // A single sound from somewhere around you.
  function one(kind, gain, rate) { const own = globalThis.SlimoSounds?.take(S.ctx, kind), buffer = own?.buffer || audio.generated.get(kind); if (!buffer) return; if (own) gain *= own.gain * 2.4; const s = S.ctx.createBufferSource(), g = S.ctx.createGain(), pan = S.ctx.createStereoPanner?.(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain; if (pan) { pan.pan.value = Math.random() * 1.6 - .8; s.connect(g).connect(pan).connect(S.bus); } else s.connect(g).connect(S.bus); s.onended = () => { s.disconnect(); g.disconnect(); pan?.disconnect(); }; s.start(); }
  // ------------------------------------------------------------ time slows: music and effects drop in pitch and climb back
  function applyRate() { for (const t of audio?.tracks.values() || []) { try { if ('preservesPitch' in t.track) t.track.preservesPitch = false; t.track.playbackRate = Math.max(.35, S.rate); } catch {} } }
  function bend(to, time) { if (settings.reduced) return; S.bendFrom = S.rate = to; S.bendTime = S.bendLeft = time; applyRate(); }
  // ------------------------------------------------------------ extra body for fight sounds
  const LAYER = { smack: h => h ? ['smash'] : ['squish'], slap: h => h ? ['swoosh'] : null, dash: () => ['swoosh'], nova: () => ['kapow'], boom: () => ['smash'], ko: () => ['kapow'], bounce: () => ['boing'], jump: () => ['boing'] }, LOUD = new Set(['smack', 'nova', 'boom', 'ko', 'zap', 'spike']); let lastLayer = 0;
  function layer(kind, x, z, heavy) {
    if (LOUD.has(kind)) { const p = state.p[localSlot]; if (p && (x === null || Math.hypot(x - p.x, z - p.z) < 12)) globalThis.SlimoNature?.noise(); } if (kind === 'perfect') { const p = state.p[localSlot]; if (p && Math.hypot((x ?? p.x) - p.x, (z ?? p.z) - p.z) < 3) bend(.55, .9); }
    if (globalThis.SlimoSounds?.ready) return; /* the real takes are thick enough */ const more = LAYER[kind]?.(heavy), now = performance.now(); if (!more || now - lastLayer < 45) return; lastLayer = now; for (const k of more) playSound(k, x, z);
  }
  return { frame, mix, rain, bend, layer, loops, make, S, get rate() { return S.rate; } };
})();
