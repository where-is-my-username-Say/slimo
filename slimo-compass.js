'use strict';
// The compass at the top of the picture: the points of the sky, and on it the place your trail leads to, your quest, your friends and the boss you
// fight. The middle of the picture stays free. A tap on it ends the trail. slimo-meadow-ui.js calls draw() once a frame. Loads after slimo-party.js.
globalThis.SlimoCompass = (() => {
  const box = document.getElementById('ringCompass'), PI = Math.PI, HALF = 1.25; if (!box) return null; box.textContent = ''; box.setAttribute('aria-label', 'Compass');
  const cv = document.createElement('canvas'), label = document.createElement('span'), c = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); box.append(cv, label);
  // Bearing: 0 north, a quarter east. The world looks north along minus z.
  const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], wrap = a => { a = (a + PI) % (PI * 2); return (a < 0 ? a + PI * 2 : a) - PI; }, bearing = yaw => wrap(PI - yaw), offset = (view, at) => wrap(bearing(at) - bearing(view));
  const far = d => d < 995 ? Math.round(d) + ' m' : (d / 1000).toFixed(d < 9950 ? 1 : 0) + ' km', yawTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z); let last = '', quest = null, questAt = 0, w = 0, h = 0, ratio = 1;
  // The size comes from an observer: asking the page for it every frame made it lay everything out again, half a millisecond on a computer.
  let W = 0, H = 0, fresh = true; if (typeof ResizeObserver === 'function') new ResizeObserver(l => { const b = l[l.length - 1].contentRect; W = Math.round(b.width); H = Math.round(b.height); fresh = false; }).observe(cv);
  function size() { if (fresh) { W = cv.clientWidth; H = cv.clientHeight; if (typeof ResizeObserver === 'function' && W) fresh = false; } const r = Math.min(2, devicePixelRatio || 1); if (W === w && H === h && r === ratio) return W > 0; w = W; h = H; ratio = r; cv.width = Math.round(W * r); cv.height = Math.round(H * r); last = ''; return W > 0; }
  function mark(x, kind, color, edge) {
    const y = h * .5, s = h * .27; c.fillStyle = color; c.strokeStyle = '#10181c'; c.lineWidth = 2.5; c.beginPath();
    if (edge) { c.moveTo(x + edge * s * .8, y); c.lineTo(x - edge * s * .5, y - s); c.lineTo(x - edge * s * .5, y + s); } else if (kind === 'friend') c.arc(x, y, s * .72, 0, PI * 2); else if (kind === 'boss') { c.arc(x, y - s * .15, s * .85, 0, PI * 2); c.rect(x - s * .42, y + s * .3, s * .84, s * .6); } else { c.moveTo(x, y - s * 1.15); c.lineTo(x + s * .85, y); c.lineTo(x, y + s * 1.15); c.lineTo(x - s * .85, y); }
    c.closePath(); c.stroke(); c.fill(); if (edge) return; if (kind === 'boss') { c.fillStyle = '#10181c'; for (const e of [-1, 1]) { c.beginPath(); c.arc(x + e * s * .33, y - s * .15, s * .2, 0, PI * 2); c.fill(); } } else if (kind === 'quest') { c.fillStyle = '#10181c'; c.beginPath(); c.arc(x, y, s * .3, 0, PI * 2); c.fill(); }
  }
  function draw(me, way) {
    const show = me.hp > 0 && mode === 'public' && !globalThis.SlimoCinema?.on; if (box.hidden === show) box.hidden = !show; if (!show || !size()) return; const now = performance.now(), v = view.yaw;
    if (now - questAt > 900) { questAt = now; quest = null; try { const q = globalThis.SlimoLand?.goalSpot?.(); if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) quest = { x: q.x, z: q.z }; } catch {} }
    const list = []; if (quest && !(way && Math.hypot(way.x - quest.x, way.z - quest.z) < 30)) list.push(['quest', yawTo(me, quest), '#d9dfe1']); for (const f of globalThis.SlimoParty?.pins() || []) list.push(['friend', yawTo(me, f), f.calls ? '#ffd36a' : '#8fd8ff']);
    const news = globalThis.SlimoEggballUI?.pin() || globalThis.SlimoHappenUI?.pin(); if (news) list.push(['way', yawTo(me, news), '#b7e07a']);
    const boss = globalThis.SlimoLandView?.all().find(m => m.hp > 0 && m.flags & 8 && m.rank === 'boss' && Math.hypot(m.x - me.x, m.z - me.z) < 110); if (boss) list.push(['boss', yawTo(me, boss), '#ff6a55']); if (way) list.push(['way', yawTo(me, way), '#f5cf86']);
    const text = way ? way.name + ' · ' + far(way.d) : ''; if (label.textContent !== text) label.textContent = text; const key = v.toFixed(3) + list.map(q => q[0] + q[1].toFixed(2) + q[2]).join(); if (key === last) return; last = key;
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, w, h); const X = o => w / 2 + o / HALF * w / 2, edge = o => Math.max(0, Math.min(1, (1 - Math.abs(o) / HALF) * 4)), fz = Math.round(h * .52);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (let i = 0; i < 24; i++) { const o = wrap(i * PI / 12 - bearing(v)); if (Math.abs(o) > HALF) continue; const x = X(o); c.globalAlpha = edge(o); if (i % 3) { c.fillStyle = '#e8e6da99'; c.fillRect(x - .75, h * .38, 1.5, h * .24); continue; } const n = NAMES[i / 3], big = i % 6 === 0; c.font = (big ? '700 ' + fz : '600 ' + Math.round(fz * .72)) + 'px "Slimo Text",Roboto,sans-serif'; c.lineWidth = 3; c.strokeStyle = '#10181ccc'; c.strokeText(n, x, h * .52); c.fillStyle = n === 'N' ? '#ffb3a0' : big ? '#f5f4e6' : '#cfd3cd'; c.fillText(n, x, h * .52); }
    c.globalAlpha = 1; for (const [kind, at, color] of list) { const o = offset(v, at), out = Math.abs(o) > HALF * .95; mark(out ? w / 2 + Math.sign(o) * (w / 2 - h * .34) : X(o), kind, color, out ? Math.sign(o) : 0); }
  }
  box.onclick = () => { if (globalThis.SlimoGuide.target) { globalThis.SlimoGuide.set(null); toast('Trail off.'); } };
  return Object.freeze({ draw, bearing, offset, far });
})();
