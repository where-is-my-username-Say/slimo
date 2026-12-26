'use strict';
// The sound of a film: recordings (sculpt/make-film-sounds.py, make-film-score.py), laid on the clock of the film before they are due, so that they are heard on the
// picture they belong to. Six roads: voice, room (what a place sounds like), foley (cloth, breath, steps, metal), engines, blast, music. Every sound can stand
// somewhere: it is then heard from there, quieter and duller with distance, higher when it comes and lower when it goes, and dull when something is in the way.
// While somebody speaks everything else steps back. One person speaks at a time. stop() ends all of it. Loads before slimo-tale-films.js.
globalThis.SlimoFilmSound = (() => {
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, BUS = ['voice', 'room', 'foley', 'engine', 'blast', 'music'], AIR = 340, AHEAD = .16, SPECS = {};
  // How loud each road is, and how far it steps back for a voice.
  const LEVEL = { voice: 1.15, room: .55, foley: .60, engine: .50, blast: 1.35, music: 1.45 }, DUCK = { room: .55, foley: .8, engine: .5, music: .62, blast: .6 };
  const S = { on: null, c: null, bus: {}, i: 0, beds: new Map(), live: new Set(), at: {}, lens: null, voice: null, last: 0, halls: {}, view: null, score: null, dice: 1 };
  const running = () => typeof audio !== 'undefined' && audio?.ctx?.state === 'running' ? audio.ctx : null, slider = id => (id === 'voice' ? settings.voice : id === 'music' ? settings.music : id === 'engine' ? settings.jet : settings.sfx) ?? 1;
  const rand = () => { S.dice = (S.dice * 16807) % 2147483647; return S.dice / 2147483647; };

  // ------------------------------------------------------------ before the film: everything is fetched and unpacked, so that nothing comes late
  const names = f => { const s = SPECS[f], o = new Set(); if (!s) return []; for (const e of [...s.events, ...s.beds]) for (const n of [e.clip].flat()) o.add(n); return [...o]; };
  function load(f) { if (typeof audio === 'undefined' || !audio) return Promise.resolve(); return Promise.all(names(f).map(n => loadAudioClip(n))); }
  function ready(f) { if (!running() || !settings.vol) return true; let ok = true; for (const n of names(f)) if (!audio.buffers.has(n)) { ok = false; void loadAudioClip(n); } return ok; }
  const forget = f => { if (typeof audio === 'undefined' || !audio) return; for (const n of names(f)) if (n.startsWith('film-')) audio.buffers.delete(n); };

  // ------------------------------------------------------------ the desk
  // The answer of a place: first some single echoes, then a tail that gets duller. secs: how long; first: the echoes [seconds, strength].
  function hall(c, [secs, bright, first]) { const n = Math.ceil(secs * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); let seed = 7; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let q = 0, sum = 0; for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; const t = i / c.sampleRate, k = Math.min(1, bright * (1 - .75 * t / secs) / c.sampleRate * 6.28); q += (seed / 1073741823.5 - 1 - q) * k; d[i] = q * 10 ** (-3 * t / secs) * Math.min(1, t * 90); } for (const [t, v] of first) { const i = Math.floor((t + ch * .0013) * c.sampleRate); for (let k = 0; k < 40 && i + k < n; k++) d[i + k] += v * (1 - k / 40) * (ch ? .8 : 1); } for (let i = 0; i < n; i++) sum += d[i] * d[i]; const g = .9 / Math.sqrt(sum); for (let i = 0; i < n; i++) d[i] *= g; } return b; }
  function start(f, c = running(), out = null) {
    stop(.02); const spec = SPECS[f]; if (!spec || !c) return false; S.on = f; S.c = c; S.i = 0; S.dice = 48271; S.at = {}; S.lens = null; S.last = -1; S.halls = {}; S.place = null; const g = v => { const q = c.createGain(); q.gain.value = v; return q; };
    // All roads run into one limiter with a ceiling above it: nothing in the film can get louder than that.
    const sum = g(1), lim = c.createDynamicsCompressor(), top = c.createWaveShaper(), curve = new Float32Array(2049); lim.threshold.value = -4; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .22; for (let i = 0; i <= 2048; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .76 ? a : .76 + .20 * Math.tanh((a - .76) / .20)); } top.curve = curve; const trim = g(.79), sq = g(1 / 1.6); sum.connect(lim).connect(trim).connect(sq).connect(top).connect(out || audio.master); S.sum = sum; S.top = top;
    for (const id of BUS) { const a = g(LEVEL[id]), duck = g(1), user = g(slider(id)); a.connect(duck).connect(user).connect(sum); S.bus[id] = { a, duck, user, wet: g(LEVEL[id] * slider(id)) }; } S.ear = c.createAnalyser(); S.ear.fftSize = 512; S.wave = new Uint8Array(512); S.bus.voice.a.connect(S.ear); return true;
  }
  // Which place answers. The old one rings out.
  function place(name) { if (S.place === name) return; S.place = name; const c = S.c, spec = SPECS[S.on].halls[name], old = S.hall; if (old) { old.gain.gain.setTargetAtTime(0, c.currentTime, .25); } S.hall = null; if (!spec) return; const v = c.createConvolver(), gain = c.createGain(); v.normalize = false; v.buffer = S.halls[name] ||= hall(c, spec); gain.gain.value = spec[3] ?? 1; v.connect(gain).connect(S.sum); S.hall = { in: v, gain }; for (const id of BUS) { S.bus[id].wet.disconnect(); S.bus[id].wet.connect(v); } }

  // ------------------------------------------------------------ one sound
  // Where it is, seen from the lens: right, up, back.
  function local(p) { if (!p) return null; const L = S.lens; if (L) { const z = [L[0] - L[3], L[1] - L[4], L[2] - L[5]], m = Math.hypot(...z) || 1; z[0] /= m; z[1] /= m; z[2] /= m; const h = Math.hypot(z[0], z[2]) || 1, x = [z[2] / h, 0, -z[0] / h], y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]], d = [p[0] - L[0], p[1] - L[1], p[2] - L[2]]; return [d[0] * x[0] + d[2] * x[2], d[0] * y[0] + d[1] * y[1] + d[2] * y[2], d[0] * z[0] + d[1] * z[1] + d[2] * z[2]]; } const e = S.view || camera.matrixWorldInverse.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; }
  const where = (q, s) => { const a = q.at; if (!a) return null; if (a.lens) return a.lens; const p = typeof a === 'function' ? a(s) : typeof a === 'string' ? S.at[a] : a; return local(p); };
  function sound(q, s, when, from = 0) {
    const c = S.c, list = [q.clip].flat(); let name = list[0]; if (list.length > 1) { do name = list[Math.floor(rand() * list.length)]; while (name === S.was); S.was = name; } const b = audio.buffers.get(name); if (!b) return null; const src = c.createBufferSource(), lp = c.createBiquadFilter(), v = c.createGain(), o = { src, lp, v, q, d: 0, tune: 1 }; src.buffer = b; src.loop = !!q.loop; lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = .3; v.gain.value = 0; src.connect(lp).connect(v); if (list.length > 1) o.tune = .95 + rand() * .10;
    if (q.at) { const p = o.pan = c.createPanner(); p.panningModel = q.width || matchMedia('(pointer:coarse)').matches ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = q.ref || 2; p.rolloffFactor = q.roll ?? 1; p.maxDistance = 1e5; v.connect(p).connect(S.bus[q.bus].a); } else v.connect(S.bus[q.bus].a);
    if (q.send && S.hall) { o.send = c.createGain(); o.send.gain.value = q.send; v.connect(o.send).connect(S.bus[q.bus].wet); }
    move(o, s, 0, true); const t0 = c.currentTime; if (!q.loop && typeof q.v !== 'function') v.gain.setValueAtTime(q.v ?? 1, t0); src.start(Math.max(t0, when), from); S.live.add(o); src.onended = () => { S.live.delete(o); if (S.voice === o) S.voice = null; for (const n of [src, lp, v, o.pan, o.send]) n?.disconnect(); }; return o;
  }
  function move(o, s, dt, cut) {
    const { q } = o, c = S.c, t = c.currentTime, set = (p, x, k = .03) => cut ? p.setValueAtTime(x, t) : p.setTargetAtTime(x, t, k); let f = 18000, rate = (typeof q.r === 'function' ? q.r(s) : q.r || 1) * o.tune; const p = where(q, s);
    if (p) { if (q.width) p[0] *= q.width; /* a voice never sits at the edge */ const d = Math.hypot(...p); if (o.pan.positionX) { set(o.pan.positionX, p[0]); set(o.pan.positionY, p[1]); set(o.pan.positionZ, p[2]); } else o.pan.setPosition(...p); f *= Math.exp(-d / (q.air || 420));
      // What comes is higher, what goes is lower. A new shot is not a movement.
      if (q.doppler) { const v = dt > 0 ? (d - o.d) / dt : 0; if (cut || Math.abs(v) > 260) o.vr = o.vr || 0; else o.vr = (o.vr || 0) + (v - (o.vr || 0)) * Math.min(1, dt * 14); rate *= Math.max(.62, Math.min(1.7, AIR / (AIR + o.vr * q.doppler))); } o.d = d; }
    const block = q.block ? cl(typeof q.block === 'function' ? q.block(s) : q.block) : 0; f *= (1 - block) ** 2 * .97 + .03; if (q.lp) f = Math.min(f, typeof q.lp === 'function' ? q.lp(s) : q.lp); set(o.lp.frequency, Math.max(90, f)); set(o.src.playbackRate, rate); if (typeof q.v === 'function') set(o.v.gain, Math.max(0, q.v(s)) * (1 - block * .45), .05);
  }
  const end = (o, fade = .06) => { const t = S.c.currentTime; try { o.v.gain.cancelScheduledValues(t); o.v.gain.setTargetAtTime(0, t, fade / 3); o.src.stop(t + fade + .02); } catch { /* It is over already. */ } };

  // ------------------------------------------------------------ every picture. s: seconds of the film.
  function frame(s) {
    if (!S.on) return; const c = S.c, spec = SPECS[S.on], t = c.currentTime, dt = S.last < 0 ? 0 : s - S.last, late = Math.min(.2, Math.max(0, c.outputLatency || c.baseLatency || 0)); if (dt < -.5 || dt > 2) { for (const o of [...S.live]) end(o, .1); S.beds.clear(); S.i = 0; S.score = null; S.voice = null; } S.last = s; const cut = (typeof spec.cuts === 'function' ? spec.cuts(s) : 0) !== S.cut; S.cut = typeof spec.cuts === 'function' ? spec.cuts(s) : 0; place(spec.place(s));
    for (const id of BUS) { const b = S.bus[id], u = slider(id); if (b.u !== u) { b.u = u; b.user.gain.setTargetAtTime(u, t, .05); } const k = spec.level?.[id]?.(s) ?? 1; if (k !== b.k) { b.k = k; b.a.gain.setTargetAtTime(LEVEL[id] * k, t, .05); b.wet.gain.setTargetAtTime(LEVEL[id] * k * u, t, .05); } }
    while (S.i < spec.events.length && spec.events[S.i].t < s + AHEAD + late) { const e = spec.events[S.i++], old = s - e.t; if (old > .4 && !e.join) continue; const b = audio.buffers.get([e.clip].flat()[0]); if (old > 0 && b && old > b.duration - .1) continue; const when = t + Math.max(0, e.t - s - late); if (e.bus === 'voice' && S.voice) end(S.voice, .05); const o = sound(e, Math.max(s, e.t), when, Math.max(0, old)); if (!o) continue; if (e.bus === 'voice') { S.voice = o; o.name = e.clip; const z = when + b.duration; for (const id of Object.keys(DUCK)) { const g = S.bus[id].duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(DUCK[id], Math.max(t, when - .12), .07); g.setTargetAtTime(1, z + .10, .28); } } if (e.bus === 'music') S.score = { o, e, zero: when + late - Math.max(0, old) }; }
    // The music and the picture may drift apart when pictures are lost: then the music goes on from the right place.
    if (S.score && S.live.has(S.score.o)) { const m = S.score, off = t - m.zero - (s - m.e.t); if (Math.abs(off) > .22 && t - (m.fixed || m.zero) > 1.5 && s > m.e.t) { const from = s - m.e.t, b = m.o.src.buffer; end(m.o, .12); if (from < b.duration - .3) { const o = sound(m.e, s, t, from); S.score = { o, e: m.e, zero: t - from, fixed: t }; } } }
    for (const b of spec.beds) { const o = S.beds.get(b), on1 = s >= b.a && s < b.b; if (on1 && !o) { const n = sound({ ...b, loop: true }, s, t, 0); if (n) S.beds.set(b, n); } else if (!on1 && o) { S.beds.delete(b); end(o, b.fade || .25); } } for (const o of S.live) if (o.pan || o.q.loop || typeof o.q.v === 'function') move(o, s, dt, cut);
  }
  // How far his mouth is open: 0 to 1, from the voice itself.
  function mouth(name) { const o = S.voice; if (!S.on || !o || o.name !== name) return -1; S.ear.getByteTimeDomainData(S.wave); let m = 0; for (const q of S.wave) m = Math.max(m, Math.abs(q - 128)); return cl(m / 60); }
  function stop(fade = .1) { if (!S.on) return; const f = S.on, c = S.c, t = c.currentTime, { sum, top } = S, all = [...S.live]; S.on = null; S.voice = S.score = S.hall = null; S.live.clear(); S.beds.clear(); S.bus = {}; sum.gain.cancelScheduledValues(t); sum.gain.setTargetAtTime(0, t, fade / 4); for (const o of all) try { o.src.stop(t + fade + .02); } catch { /* It is over already. */ } setTimeout(() => { sum.disconnect(); top.disconnect(); }, fade * 1000 + 120); forget(f); }
  const add = (f, spec) => { spec.events.sort((a, b) => a.t - b.t); SPECS[f] = spec; };
  return { add, load, ready, start, frame, stop, mouth, S, SPECS, names, LEVEL, DUCK, get on() { return S.on; } };
})();
