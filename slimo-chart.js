'use strict';
// What you do after the bomb: the harbour officer of Saffra has the last minute of the radio of Slimo City, the navigator knows the name, and when you say so she
// draws the sea in the west up to the storm (slimo-atlas.js). From there on it is the road of slimo-farroad.js. How far you are: slimo-tale.js. Saffra is also
// where your ship lies and where you wake up now. Loads after slimo-farroad-films.js and before slimo-tale-films.js.
globalThis.SlimoChart = (() => {
  const T0 = globalThis.SlimoTale, W = globalThis.SlimoWorld, me = () => state.p[0], SAVE = globalThis.SlimoSave, hero = () => SAVE.get().world, step = () => T0.step(hero().tale), RL = () => globalThis.SlimoRoadLifeUI, CIN = globalThis.SlimoCinema, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), talk = (...a) => globalThis.SlimoStoryUI?.talk(...a), PI = Math.PI;
  const live = () => mode === 'public' && !!publicRoom.id, THERE = W.trade.docks.find(d => d.id === 'saffra'), G = { heard: false, asked: false, shut: 0, near: 0, spots: null };
  const OFFICER = { who: 'starguard', name: 'The harbour officer', color: 0xe8c070, a: 3.4, b: -7 }, NAV = { who: 'stargazer', name: 'The navigator', color: 0xa8b8f0, a: 8.4, b: -9 }, WRIGHT = { who: 'strong', a: -6.4, b: -8 };
  const spots = () => G.spots ||= Object.fromEntries([['officer', OFFICER], ['nav', NAV], ['wright', WRIGHT]].map(([k, q]) => { const p = THERE.world(q.a, q.b), s = W.nearestWalkable(p.x, p.z, .8), b = RL().body(q.who, 840 + q.a | 0); b.role = k; return [k, { ...s, b }]; }));
  const store = () => { SAVE.store(); globalThis.SlimoLand?.tellHero?.(); globalThis.SlimoLand?.goalCheck?.(true); };
  function radio() {
    talk(OFFICER.name, OFFICER.color, ['You come from Slimo City? Then you should hear this. It is the last minute of its harbour radio.'], () => {
      G.heard = 'plays'; void loadAudioClip('tale-radio').then(b => { const c = audio?.ctx; if (!b || !c || (settings.voice ?? 1) <= 0) return; const s = c.createBufferSource(); s.buffer = b; s.connect(audio.road?.voice || audio.effects); s.start(); }); callout('...Farlands Central. Aircraft away...', 'The harbour radio, the last minute', 5.4);
      setTimeout(() => { G.heard = true; talk(OFFICER.name, OFFICER.color, ['That is all there is. Then only noise.', 'Farlands. I never heard of it. Ask the navigator, she has every chart there is.']); globalThis.SlimoLand?.goalCheck?.(true); }, 6200); });
  }
  const navigator = () => talk(NAV.name, NAV.color, ['Farlands? Every captain I know turned back at that storm.', 'It stands in the far west, and it never moves. Behind it my charts are white.'], () => { G.asked = true; globalThis.SlimoLand?.goalCheck?.(true); });
  const investigate = () => { if (step() === 3) talk(NAV.name, NAV.color, ['I can chart the water up to it. Beyond that, you will have to see for yourself.'], () => { hero().tale = { s: (hero().jk?.road || 0) >= 9 ? 5 : 4 }; store(); globalThis.SlimoAtlas?.chart?.(); setTimeout(() => callout('The sea in the west is on your map', 'Fly there with your jet', 5), 5200); }); };
  // One button for one thing, always the same object, so that it does not blink.
  const asks = new Map(), ask = (id, text, run) => { let o = asks.get(id); if (!o) asks.set(id, o = { id: 'tale-' + id, text, run }); return o; };
  function reach() {
    const p = me(), s = step(); if (!T0.broken(hero().tale) || !live() || CIN.on || p.hp <= 0 || p.boat || Math.hypot(p.x - THERE.x, p.z - THERE.z) > 60) return null; const a = spots();
    if (far(p, a.wright) < 3.2) return ask('ships', 'Look at the ships', () => globalThis.SlimoFleetUI?.open()); if (s !== 3) return null;
    if (!G.heard && far(p, a.officer) < 3.4) return ask('radio', 'Listen to the recording', radio); if (G.heard === true && far(p, a.nav) < 3.4) return G.asked ? ask('go', 'Investigate Farlands', investigate) : ask('nav', 'Ask the navigator', navigator); return null;
  }
  function goal() {
    const s = step(); if (s < 3 || s > 4 || !live()) return null; const a = spots(), to = (text, q, name, near, hint = '') => ({ text, spot: () => ({ x: q.x, z: q.z, near, name, color: 0xffd08a }), hint });
    if (s === 3) return G.heard === 'plays' ? { text: 'Listen', spot: () => a.officer } : !G.heard ? to('Go to the harbour of Saffra', a.officer, 'The harbour officer', 3) : to(G.asked ? 'Investigate Farlands' : 'Ask the navigator about Farlands', a.nav, 'The navigator', 3);
    return { text: 'Fly to the storm in the west', spot: () => ({ x: -2540, z: 0, near: 60, name: 'The sea without a name', color: 0xc8d8e8 }), hint: 'Take your jet. Behind the last island, straight west.' };
  }
  function draw(tools, dt, time) {
    if (!T0.broken(hero().tale) || !live() || !tools.house || CIN.F.on === 'lastnote') return; const w = me(); if (Math.hypot(w.x - THERE.x, w.z - THERE.z) > 110) return; const L = RL().LINES, a = spots(); L.officer ||= ['No papers today. Soup.', 'I count everybody twice.']; L.nav ||= ['Every map ends somewhere.', 'North is that way. Usually.']; L.wright ||= ['Need a ship? I build them.', 'Your ship lies here now.'];
    for (const k of ['officer', 'nav', 'wright']) { const q = a[k], near = far(w, q) < 9; RL().show(tools, q.b, { x: q.x, z: q.z, yaw: near ? Math.atan2(w.x - q.x, w.z - q.z) : THERE.yaw + (k === 'nav' ? -.6 : PI), go: 0, act: k === 'officer' && near && step() === 3 ? 'wave' : k === 'nav' && !near ? 'look' : k === 'wright' && !near ? 'work' : '', say: false }, dt, time, w, k); }
  }
  function frame() {
    if (globalThis.SlimoRuins && CIN?.F.on !== 'lastnote') { const want = live() && !CIN?.on /* the old films show the old city */ && T0.broken(hero().tale); if (want !== SlimoRuins.on) SlimoRuins.set(want); }
    if (step() === 4 && (hero().jk?.road || 0) >= 9) { hero().tale = { s: 5 }; store(); }
    // The film of the last percent is big. It is fetched while you still fight for it.
    if (performance.now() > G.near) { G.near = performance.now() + 1500; const A = globalThis.SlimoMaestro?.arena, p = me(), d = A && p && live() && T0.S.open && !hero().tale ? Math.hypot(p.x - A.x, p.z - A.z) : 1e9; if (d < 140) { G.warm = true; void globalThis.SlimoSnowCast?.load(); globalThis.SlimoTsar?.ready(); void globalThis.SlimoFilmSound?.load('lastnote'); } else if (G.warm && d > 400 && !CIN?.on) { G.warm = false; globalThis.SlimoSnowCast?.free(); globalThis.SlimoTsar?.free(); } }
  }
  const mayGo = () => !T0.S.open || step() >= 4 || (hero().jk?.road || 0) >= 1;
  function shut(j) { if (mayGo()) return false; if (j.x < -2330 && performance.now() > G.shut) { G.shut = performance.now() + 20000; toast('No chart shows what is behind this water. You turn around.'); } return true; }
  return { G, reach, goal, draw, frame, mayGo, shut, spots, investigate };
})();
