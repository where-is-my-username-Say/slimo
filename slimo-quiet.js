'use strict';
// The screen makes room for the world: while nothing happens, quests, compass and menu fade, and come back at once when something does. A clean screen
// without anything (key H, or the menu) for whoever films. Friends in your group with their health, and a boss bar on which you see what a hit took.
// Loads after slimo-moments.js. slimo-story-ui.js calls frame().
globalThis.SlimoQuiet = (() => {
  // ------------------------------------------------------------ when it is quiet. w: what goes on, s: since when. Pure, so a test can play it.
  const WAIT = 7; function rest(w, s, dt) { const busy = w.danger < 16 || w.hp < .999 || w.changed || w.menu || w.playing; s.still = busy ? 0 : (s.still || 0) + dt; return s.still > WAIT; }
  // The bright piece of a health bar that shows what was just lost: it waits a moment and then runs after.
  function ghost(g, now, dt) { if (now >= (g.v ?? now)) { g.v = now; g.wait = .45; return g.v; } if (now < (g.last ?? 1)) g.wait = .45; g.last = now; g.wait = (g.wait || 0) - dt; if (g.wait <= 0) g.v = Math.max(now, g.v - dt * Math.max(.35, (g.v - now) * 2.6)); return g.v; }
  if (typeof document === 'undefined') return Object.freeze({ rest, ghost, WAIT });
  const s = {}, G = {}, el = (t, c = '') => { const n = document.createElement(t); if (c) n.className = c; return n; }, body = document.body, U = { clean: false, last: '', at: 0, key: '' };
  // ------------------------------------------------------------ nothing on the screen
  const dot = el('button'); dot.id = 'cleanBack'; dot.type = 'button'; dot.textContent = '···'; dot.setAttribute('aria-label', 'Show everything again'); dot.hidden = true; dot.onclick = () => clean(false); body.append(dot);
  function clean(on) { if (on === U.clean || on && (mode !== 'public' || activeOverlay)) return; U.clean = on; body.classList.toggle('clean-screen', on); dot.hidden = !on; if (on) toast(document.body.classList.contains('touch') || coarse ? 'Tap the three dots to see everything again.' : 'Press H to see everything again.'); playSound('ui'); }
  { const b = el('button'); b.type = 'button'; b.id = 'cleanOpen'; b.textContent = 'Clean screen'; b.title = 'Hide everything (H)'; b.onclick = () => { body.classList.remove('menu-open'); clean(true); }; document.getElementById('photoOpen')?.after(b); }
  addEventListener('keydown', e => { if (e.code !== 'KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'public' || activeOverlay || e.target.matches?.('input, textarea, select') || globalThis.SlimoPhoto?.on) return; clean(!U.clean); e.preventDefault(); });
  // ------------------------------------------------------------ your group: who is here with you, and how they are
  const list = el('div'); list.id = 'partyRows'; list.hidden = true; list.setAttribute('aria-label', 'Your friends here'); document.getElementById('landSide')?.after(list); const rows = new Map();
  function party() {
    const here = [...publicRoom.roster].filter(([id]) => id !== publicRoom.id).slice(0, 4), key = here.map(([id, q]) => id + q.name).join(); if (key !== U.key) { U.key = key; rows.clear(); list.replaceChildren(...here.map(([id, q]) => { const r = el('div'), b = el('b'), bar = el('span', 'bar'), i = el('i'); b.textContent = q.name; bar.append(i); r.append(b, bar); rows.set(id, { r, i, q }); return r; })); list.hidden = !here.length; }
    for (const [id, o] of rows) { const pose = publicRoom.models.get(id), hp = interpolatePublic(id)?.hp; if (Number.isFinite(hp)) { const v = Math.max(0, Math.min(1, hp / (o.q.maxHp || 100))); o.i.style.width = Math.round(v * 100) + '%'; o.r.dataset.low = v < .3 ? 1 : ''; } o.r.dataset.near = pose ? 1 : ''; }
  }
  // ------------------------------------------------------------ the bar of what you fight
  const bar = document.getElementById('targetBar'), trail = el('em'); trail.id = 'targetTrail'; bar?.before(trail); let seen = '';
  function target(dt) { const box = document.getElementById('landTarget'); if (!bar || box.hidden) { G.v = undefined; return; } const name = document.getElementById('targetName').textContent; if (name !== seen) { seen = name; G.v = undefined; } const v = (parseFloat(bar.style.width) || (bar.style.transform.match(/scaleX\(([\d.]+)/)?.[1] ?? 1) * 100) / 100; trail.style.width = ghost(G, v, dt) * 100 + '%'; }
  let was = performance.now(), slow = 0; function frame() {
    const now = performance.now(), dt = Math.min(.1, (now - was) / 1000); was = now; if (mode !== 'public' || !publicRoom.id) { if (U.clean) clean(false); body.classList.remove('hud-rest'); return; } target(dt); if ((slow += dt) < .25) return; const p = state.p[0], text = (document.getElementById('landQuests')?.textContent || '') + p.hp; let danger = 99; for (const m of globalThis.SlimoLandView.all()) if (m.hp > 0 && m.kind !== 'sheep') danger = Math.min(danger, Math.hypot(m.x - p.x, m.z - p.z));
    const quiet = rest({ danger, hp: p.hp / (p.maxHp || 1), changed: text.replace(/\d+:\d\d/g, '') !== U.last, menu: body.classList.contains('menu-open') || !!activeOverlay || !!globalThis.SlimoGuide?.target, playing: body.classList.contains('in-ball') }, s, slow); U.last = text.replace(/\d+:\d\d/g, ''); slow = 0; body.classList.toggle('hud-rest', quiet && settings.calm !== false && !U.clean); party();
  }
  const css = el('style'); css.textContent = `#landQuests,#ringCompass,#landTop,#pcKeys,#landHud{transition:opacity .5s}.hud-rest :is(#landQuests,#landTop,#pcKeys){opacity:.34}.hud-rest :is(#ringCompass){opacity:.55}.hud-rest :is(#landQuests,#landTop,#pcKeys):is(:hover,:focus-within){opacity:1}
  .clean-screen :is(#landQuests,#landTop,#pcKeys,#ringCompass,#landHud,#landZone,#landTarget,#landPlay,#landRaid,#playerLabels,#armBtn,#aimBtn,#worldText,#pcHint,#mouseHint,#landFlow,#reticle,#hitRing,#toast,#callout,#landNet,#duelMenu,#ballLine,#landBar,.fighter,#rodBtn,#jetBtns){visibility:hidden!important}.clean-screen #touchControls{opacity:.16}
  #cleanBack{position:fixed;z-index:9;right:max(10px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));width:44px;height:30px;min-height:0;padding:0;border:0;border-radius:8px;background:#0003;color:#fff9;font:700 16px/1 sans-serif}#cleanBack[hidden]{display:none}
  #partyRows{display:grid;gap:3px;margin-top:2px}#partyRows[hidden]{display:none}#partyRows>div{display:grid;grid-template-columns:minmax(0,1fr) 62px;gap:8px;align-items:center;width:150px;padding:3px 8px;border-left:2px solid #8fd8ff;background:linear-gradient(90deg,#141c20b0,#141c2040);font-size:12px;color:#eef4f4}#partyRows b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}#partyRows .bar{height:5px;border-radius:3px;background:#0006;overflow:hidden}#partyRows .bar i{display:block;height:100%;background:#7fd88a;transition:width .3s}#partyRows [data-low="1"] i{background:#ff6a55}
  #landTarget .bar{position:relative}#targetTrail{position:absolute;left:0;top:0;bottom:0;background:#fff3d8d0;border-radius:inherit}#targetBar{position:relative;z-index:1}`; document.head.append(css);
  return Object.freeze({ rest, ghost, WAIT, frame, clean, get isClean() { return U.clean; } });
})();
if (typeof module === 'object') module.exports = globalThis.SlimoQuiet;
