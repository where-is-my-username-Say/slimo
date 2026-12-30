'use strict';
// Speech bubbles with words, and little comic bubbles with a picture: sleeping, shouting, wondering, cross, sweating.
// Anyone can use them: say() for words, icon() every frame for a picture. Loads after slimo-game.js.
globalThis.SlimoTalk = (() => {
  // ------------------------------------------------------------ picture bubbles: one sheet of drawings, one draw call
  const ICONS = ['zzz', 'bang', 'what', 'cross', 'sweat', 'heart', 'note', 'dots', 'star', 'laugh', 'bun', 'idea'], CAP = 48, SIDE = 4, CELL = 128;
  const sheet = texture(SIDE * CELL, SIDE * CELL, c => {
    c.clearRect(0, 0, SIDE * CELL, SIDE * CELL); c.lineJoin = c.lineCap = 'round';
    ICONS.forEach((id, i) => {
      c.save(); c.translate((i % SIDE + .5) * CELL, (Math.floor(i / SIDE) + .5) * CELL); const ink = '#1d1430';
      if (id !== 'zzz' && id !== 'sweat') { const jag = id === 'bang' || id === 'cross'; c.beginPath(); if (jag) for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, r = k % 2 ? 42 : 55; c.lineTo(Math.cos(a) * r, Math.sin(a) * r * .9 - 4); } else { c.ellipse(0, -6, 50, 42, 0, .62, Math.PI * 2 + .22); c.lineTo(30, 54); } c.closePath(); c.fillStyle = '#fffdf4'; c.fill(); c.lineWidth = 6; c.strokeStyle = ink; c.stroke(); }
      const text = (t, size, color, x = 0, y = 0, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = `900 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = size * .2; c.strokeStyle = ink; c.strokeText(t, 0, 0); c.fillStyle = color; c.fillText(t, 0, 0); c.restore(); };
      if (id === 'zzz') { text('Z', 62, '#bfe3ff', -22, 22, -.15); text('z', 50, '#bfe3ff', 14, -8, .1); text('z', 36, '#bfe3ff', 40, -38, .2); } if (id === 'bang') text('!', 78, '#ff4f4f', 0, -3); if (id === 'what') text('?', 72, '#4fa8ff', 0, -3); if (id === 'dots') for (const x of [-24, 0, 24]) { c.fillStyle = ink; c.beginPath(); c.arc(x, -5, 8, 0, 7); c.fill(); }
      if (id === 'cross') { c.strokeStyle = '#e8323c'; c.lineWidth = 11; for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2 + .3); c.beginPath(); c.moveTo(7, -30); c.quadraticCurveTo(9, -9, 30, -7); c.stroke(); c.restore(); } }
      if (id === 'sweat') for (const [x, y, s, a] of [[-26, 4, 1, -.5], [8, -14, 1.25, 0], [38, 6, .95, .5]]) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(22, 2, 17, 24, 0, 24); c.bezierCurveTo(-17, 24, -22, 2, 0, -30); c.fillStyle = '#62c4ff'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-6, 8, 3.5, 8, .3, 0, 7); c.fill(); c.restore(); }
      if (id === 'heart') { c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-46, -6, -26, -40, 0, -18); c.bezierCurveTo(26, -40, 46, -6, 0, 24); c.fillStyle = '#ff5f8f'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke(); } if (id === 'note') { c.fillStyle = '#8a5cff'; c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.ellipse(-14, 15, 13, 10, -.3, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-2, 14); c.lineTo(-2, -30); c.lineTo(24, -22); c.lineTo(24, -8); c.lineTo(5, -15); c.lineTo(5, 14); c.closePath(); c.fill(); c.stroke(); }
      if (id === 'star') { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 14 : 33; c.lineTo(Math.cos(a) * r, Math.sin(a) * r - 5); } c.closePath(); c.fillStyle = '#ffd23c'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke(); } if (id === 'laugh') text('HA', 42, '#ffb02e', 0, -4, -.12); if (id === 'bun') { c.beginPath(); c.ellipse(0, 4, 32, 20, 0, 0, 7); c.fillStyle = '#e2a04a'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke(); for (const x of [-13, 0, 13]) { c.beginPath(); c.moveTo(x - 4, -8); c.lineTo(x + 3, 4); c.stroke(); } }
      if (id === 'idea') { c.beginPath(); c.arc(0, -12, 20, 0, 7); c.fillStyle = '#ffe45c'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke(); c.fillStyle = '#9aa4b4'; c.fillRect(-8, 9, 16, 13); c.strokeRect(-8, 9, 16, 13); } c.restore();
    });
  }, false);
  const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const at = new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), how = new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); for (const a of [at, how]) a.setUsage(T.DynamicDrawUsage); geo.setAttribute('aAt', at); geo.setAttribute('aHow', how); geo.instanceCount = 0;
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSheet: { value: sheet } }, vertexShader: `attribute vec4 aAt,aHow;varying vec2 vQ;varying float vA;
    void main(){vQ=(vec2(mod(aHow.x,${SIDE}.),${SIDE - 1}.-floor(aHow.x/${SIDE}.))+vec2(position.x+.5,position.y))/${SIDE}.;vA=aHow.z;float c=cos(aHow.y),s=sin(aHow.y);vec4 v=viewMatrix*vec4(aAt.xyz,1.);v.xy+=vec2(position.x*c-position.y*s,position.x*s+position.y*c)*aAt.w;gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'uniform sampler2D uSheet;varying vec2 vQ;varying float vA;void main(){vec4 c=texture2D(uSheet,vQ);if(c.a*vA<.02)discard;gl_FragColor=vec4(c.rgb,c.a*vA);}' })); mesh.frustumCulled = false; mesh.renderOrder = 8; groveRoot.add(mesh);
  let n = 0;
  // Call every frame for as long as the bubble should show. age runs from 0 (pops up) to 1 (gone).
  function icon(id, x, y, z, age = .5, size = 1, tilt = 0) { const k = ICONS.indexOf(id); if (k < 0 || n >= CAP) return; const pop = Math.min(1, age * 7), s = size * (pop < 1 ? pop * (1.6 - .6 * pop) : 1); at.setXYZW(n, x, y, z, s); how.setXYZW(n, k, tilt, Math.min(1, (1 - age) * 5), 0); n++; }

  // ------------------------------------------------------------ words
  const bubbles = [], spare = [], spot = new T.Vector3(), MOST = 4;
  // who: anything that names the speaker. where: { x, z, y } that may keep moving.
  function say(who, where, text, seconds = 0, loud = false) { if (globalThis.SlimoCinema?.on) return;
    const p = state.p[localSlot]; if (!p || Math.hypot(where.x - p.x, where.z - p.z) > 15 || !text) return false; const old = bubbles.find(b => b.who === who); if (!old && !loud && bubbles.some(b => Math.hypot(b.where.x - where.x, b.where.z - where.z) < 3.4)) return false; if (!old && bubbles.length >= MOST) return false;
    const b = old || { el: spare.pop() || document.createElement('div') }; b.el.className = 'talk'; b.el.textContent = text; b.el.hidden = false; if (!b.el.parentNode) $('worldText').append(b.el); Object.assign(b, { who, where, age: 0, time: seconds || 1.5 + text.length * .052 }); b.el.style.animation = 'none'; void b.el.offsetWidth; b.el.style.animation = ''; if (!old) bubbles.push(b); return true;
  }
  const hush = who => { const i = bubbles.findIndex(b => b.who === who); if (i >= 0) drop(i); }, drop = i => { const [b] = bubbles.splice(i, 1); b.el.hidden = true; spare.push(b.el); };
  function frame(dt) {
    geo.instanceCount = n; if (n) at.needsUpdate = how.needsUpdate = true; mesh.visible = n > 0; n = 0; const p = state.p[localSlot], off = !inMeadow() || mode === 'lobby' || document.body.classList.contains('shopping');
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.age += dt; if (b.age > b.time || off || Math.hypot(b.where.x - p.x, b.where.z - p.z) > 17) { drop(i); continue; } spot.set(b.where.x, (b.where.y ?? 2.4) + SlimoHills.lift(b.where.x, b.where.z), b.where.z).project(camera); const hidden = spot.z > 1 || Math.abs(spot.x) > .96 || spot.y > .92 || spot.y < -.7; b.el.style.visibility = hidden ? 'hidden' : 'visible'; if (!hidden) { b.el.style.left = clamp((spot.x * .5 + .5) * SlimoPane.w, 122, SlimoPane.w - 122) + 'px'; b.el.style.top = (.5 - spot.y * .5) * 100 + '%'; } b.el.style.opacity = Math.min(1, (b.time - b.age) * 4); }
  }
  return { say, hush, icon, frame, ICONS, get talking() { return bubbles.map(b => b.who); } };
})();
