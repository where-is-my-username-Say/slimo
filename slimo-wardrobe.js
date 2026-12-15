'use strict';
// Procedural hats and movement trails. The slime body itself is unchanged.
// Loads after slimo-game.js.
const SlimoWardrobe = (() => {
  const mats = {}, mat = (color, extra = {}) => mats[color + JSON.stringify(extra)] ||= standard(color, { roughness: .5, ...extra });
  const ball = new T.SphereGeometry(1, 18, 13), spike = new T.ConeGeometry(1, 1, 22), facet = new T.ConeGeometry(1, 1, 5), tube = new T.CylinderGeometry(1, 1, 1, 26), band = new T.TorusGeometry(1, .12, 8, 34);
  function put(g, geo, material, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    const m = addMesh(geo, material, g, x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; return m;
  }
  const build = {
    party(g) { const p = mat(0xff6f9f); put(g, spike, p, 0, .55, 0, .48, 1.15, .48); for (const [i, c] of [0xffe07a, 0x8fe0ff, 0xb9f58a].entries()) put(g, band, mat(c), 0, .16 + i * .29, 0, .42 - i * .12, .42 - i * .12, .3, Math.PI / 2); put(g, ball, mat(0xfff3c4), 0, 1.17, 0, .15); },
    sprout(g) { put(g, tube, mat(0x5f9a4a), 0, .22, 0, .05, .6, .05); for (const s of [-1, 1]) put(g, ball, mat(0x8fd45f), s * .28, .6, 0, .32, .09, .18, 0, 0, s * .5); },
    bow(g) { const p = mat(0x5aa7ff); for (const s of [-1, 1]) { put(g, ball, p, s * .42, .22, .22, .4, .29, .16, 0, 0, s * .35); put(g, ball, p, s * .22, -.02, .34, .12, .3, .07, 0, 0, s * .5); } put(g, ball, mat(0xffe07a), 0, .18, .3, .16); },
    chef(g) { const w = mat(0xfffaf0, { roughness: .8 }); put(g, tube, w, 0, .16, 0, .56, .42, .56); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(g, ball, w, Math.cos(a) * .36, .56, Math.sin(a) * .36, .33, .3, .33); } put(g, ball, w, 0, .7, 0, .4, .32, .4); },
    tophat(g) { const k = mat(0x2a2233, { roughness: .35 }); put(g, tube, k, 0, .03, 0, .86, .08, .86); put(g, tube, k, 0, .52, 0, .52, .95, .52); put(g, tube, mat(0xff7a8f), 0, .19, 0, .54, .17, .54); },
    mushroom(g) { put(g, tube, mat(0xfff0d8), 0, .05, 0, .36, .42, .36); const cap = put(g, new T.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), mat(0xe4483f), 0, .2, 0, .95, .72, .95); cap.material.side = T.DoubleSide; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(g, ball, mat(0xfffaf0), Math.cos(a) * .64, .68, Math.sin(a) * .64, .15, .1, .15); } put(g, ball, mat(0xfffaf0), 0, .92, 0, .2, .06, .2); },
    cat(g) { for (const s of [-1, 1]) { put(g, new T.ConeGeometry(1, 1, 4), mat(0x2b2537), s * .52, .22, .02, .3, .68, .2, 0, .78, -s * .34); put(g, new T.ConeGeometry(1, 1, 4), mat(0xff9fc0), s * .51, .2, .09, .17, .44, .1, 0, .78, -s * .34); } },
    propeller(g) { put(g, new T.SphereGeometry(1, 22, 10, 0, TAU, 0, Math.PI / 2), mat(0xffd257), 0, -.02, 0, .66, .5, .66); put(g, ball, mat(0xe4483f), 0, .5, 0, .09); put(g, ball, mat(0xe4483f), 0, .02, .62, .4, .05, .26); const spin = new T.Group(); spin.position.y = .64; g.add(spin); for (const s of [-1, 1]) put(spin, ball, mat(0x4fa3ff), s * .38, 0, 0, .38, .03, .12); g.userData.spin = spin; },
    wizard(g) { const p = mat(0x5a3fb0); put(g, tube, p, 0, .0, 0, 1.0, .06, 1.0); put(g, spike, p, 0, .68, 0, .6, 1.38, .6, 0, 0, -.13); put(g, tube, mat(0xffd257), 0, .12, 0, .59, .15, .59); for (const [x, y, z] of [[.1, .5, .43], [-.2, .78, .27], [.2, .95, .18]]) put(g, starGeo, mat(0xffe59a, { emissive: 0xffc24d, emissiveIntensity: .5 }), x, y, z, .75, .75, .4); },
    gumdrop(g) { put(g, ball, mat(0xff5f9a, { roughness: .2 }), 0, .34, 0, .58, .66, .58); put(g, band, mat(0xfff3e0), 0, .02, 0, .6, .6, .9, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i * 2.4, y = .2 + (i % 5) * .14; const r = Math.sqrt(Math.max(0, 1 - ((y - .34) / .66) ** 2)) * .58; put(g, ball, mat([0xffe07a, 0x8fe0ff, 0xffffff][i % 3]), Math.cos(a) * r, y, Math.sin(a) * r, .065); } },
    icecrown(g) { const ice = mat(0xc9f2ff, { roughness: .12, emissive: 0x4fa8dd, emissiveIntensity: .45 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = i % 2 ? .6 : 1.05; put(g, facet, ice, Math.cos(a) * .57, h * .4, Math.sin(a) * .57, .15, h, .15, Math.sin(a) * .2, 0, -Math.cos(a) * .2); } put(g, band, mat(0xeafaff), 0, .02, 0, .58, .58, .9, Math.PI / 2); },
    volcano(g) { put(g, new T.CylinderGeometry(.42, 1, 1, 12), mat(0x3a2a2d, { roughness: .95 }), 0, .4, 0, .68, .85, .68); const lava = mat(0xff7a24, { emissive: 0xff4a10, emissiveIntensity: 1 }); put(g, ball, lava, 0, .84, 0, .27, .12, .27); for (let i = 0; i < 4; i++) { const a = i * 1.7; put(g, ball, lava, Math.cos(a) * .4, .55, Math.sin(a) * .4, .07, .28, .07, Math.sin(a) * .4, 0, -Math.cos(a) * .4); } },
    moon(g) { const gold = mat(0xffe59a, { emissive: 0xffc24d, emissiveIntensity: .55 }); put(g, band, mat(0x4a43a0), 0, .02, 0, .58, .58, .9, Math.PI / 2); put(g, new T.TorusGeometry(.5, .085, 9, 30, Math.PI * 1.35), gold, 0, .74, .1, 1, 1, 1, 0, 0, Math.PI * .83); for (const s of [-1, 1]) put(g, ball, mat(0xb48bff, { emissive: 0x7f5cff, emissiveIntensity: .7 }), s * .55, .18, .2, .1); put(g, starGeo, gold, 0, .74, .1, 1.1, 1.1, .6); }
  };
  function wear(m, p, time) {
    const id = build[p.hat] ? p.hat : '';
    if (m.hatId !== id) {
      if (m.hatGroup) m.hatGroup.visible = false;
      m.hats ||= {}; m.hatId = id; m.hatGroup = null;
      if (id) {
        if (!m.hats[id]) { const g = new T.Group(); g.position.set(0, 1.52, -.02); g.rotation.set(.04, 0, -.05); build[id](g); m.jelly.add(g); m.hats[id] = g; }
        m.hatGroup = m.hats[id]; m.hatGroup.visible = true;
      }
    }
    if (m.hatGroup) {
      m.hatGroup.rotation.z = -.05 + m.wobble * .22 + Math.sin(time * 3.4) * .016;
      const spin = m.hatGroup.userData.spin; if (spin) spin.rotation.y = settings.reduced ? .4 : time * (5 + m.bob * 70);
    }
  }
  const trailFor = Object.fromEntries(globalThis.SlimoSolo.trails.map(t => [t.id, t.colors]));
  function trail(m, p, time) {
    const colors = trailFor[p.trail]; if (!colors || settings.reduced || !p.active) return;
    const moved = Math.hypot(m.x - (m.trailX ?? m.x), m.z - (m.trailZ ?? m.z));
    if (m.trailX === undefined || moved > 4) { m.trailX = m.x; m.trailZ = m.z; return; }
    if (moved < .42) return;
    m.trailX = m.x; m.trailZ = m.z; m.trailStep = (m.trailStep || 0) + 1;
    particles(m.x - Math.sin(m.yaw) * .7, .25 + p.air, m.z - Math.cos(m.yaw) * .7, 3, colors[m.trailStep % colors.length], 1.1, 2.1, .85, 'dust');
  }

  // ---------------------------------------------------------------- portraits
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const hatArt = {
    crown: '<path d="M22 36q28-15 56 0" stroke="#e0a03c" stroke-width="5" fill="none"/><g fill="#ffd27a"><ellipse cx="24" cy="29" rx="5" ry="10" transform="rotate(-35 24 29)"/><ellipse cx="35" cy="24" rx="5" ry="10" transform="rotate(-18 35 24)"/><ellipse cx="65" cy="24" rx="5" ry="10" transform="rotate(18 65 24)"/><ellipse cx="76" cy="29" rx="5" ry="10" transform="rotate(35 76 29)"/></g>',
    party: '<path d="M33 31 50-4 67 31z" fill="#ff6f9f"/><path d="M39 20l22 2M44 9l12 1" stroke="#ffe07a" stroke-width="4"/><circle cx="50" cy="-4" r="5" fill="#fff3c4"/>',
    sprout: '<path d="M50 30V8" stroke="#5f9a4a" stroke-width="4"/><path d="M50 10Q34-8 27 8q10 10 23 2Q66-8 73 8q-10 10-23 2" fill="#8fd45f"/>',
    bow: '<path d="M50 22 24 8v26zM50 22 76 8v26z" fill="#5aa7ff"/><circle cx="50" cy="22" r="6" fill="#ffe07a"/>',
    chef: '<path d="M32 32V16a12 12 0 0 1 8-20 14 14 0 0 1 21 0 12 12 0 0 1 7 20v16z" fill="#fffaf0"/>',
    tophat: '<path d="M35 28V-4h30v32z" fill="#3a3046"/><path d="M35 20h30v7H35z" fill="#ff7a8f"/><rect x="24" y="27" width="52" height="5" rx="2.5" fill="#3a3046"/>',
    mushroom: '<path d="M18 30Q20-6 50-6t32 36z" fill="#e4483f"/><g fill="#fffaf0"><circle cx="38" cy="10" r="5"/><circle cx="58" cy="4" r="5"/><circle cx="66" cy="20" r="5"/><circle cx="47" cy="23" r="4"/></g>',
    cat: '<path d="M21 36 24 6l20 18zM79 36 76 6 56 24z" fill="#2b2537"/><path d="M26 28l1-13 10 10zM74 28l-1-13-10 10z" fill="#ff9fc0"/>',
    propeller: '<path d="M28 31a22 20 0 0 1 44 0z" fill="#ffd257"/><path d="M50 11V3" stroke="#e4483f" stroke-width="4"/><path d="M28 2q22-6 44 0-22 7-44 0" fill="#4fa3ff"/>',
    wizard: '<path d="M31 30 56-14 69 30z" fill="#5a3fb0"/><path d="M31 22h36v7H30z" fill="#ffd257"/><ellipse cx="50" cy="31" rx="32" ry="5" fill="#5a3fb0"/><circle cx="54" cy="8" r="3" fill="#ffe59a"/>',
    gumdrop: '<path d="M29 32Q31-6 50-6t21 38z" fill="#ff5f9a"/><g fill="#fff3e0"><circle cx="41" cy="12" r="3"/><circle cx="56" cy="5" r="3"/><circle cx="59" cy="21" r="3"/></g>',
    icecrown: '<path d="M25 33 22 6l12 14 4-24 12 22L62-4l4 24L78 6l-3 27z" fill="#c9f2ff"/><path d="M25 27h50v6H25z" fill="#8fd0f0"/>',
    volcano: '<path d="M26 32 41 2h18l15 30z" fill="#3a2a2d"/><path d="M41 2h18l-3 12-4-5-5 11-3-9z" fill="#ff7a24"/>',
    moon: '<path d="M62-6a19 19 0 1 0 5 28 16 16 0 1 1-5-28" fill="#ffe59a"/><path d="M27 31h46" stroke="#6a61bd" stroke-width="6"/>', none: ''
  };
  let clip = 0;
  function portrait(color, hat = 'none', opts = {}) {
    const c = palette[color] || palette[0], id = 'sp' + (++clip), grey = opts.locked;
    const body = grey ? '#33453a' : hex(c.body), light = grey ? '#3f5547' : c.hud, dark = grey ? '#24332a' : hex(c.dark);
    const face = grey ? '<text x="50" y="73" text-anchor="middle" font-size="30" font-weight="900" fill="#5d7566">?</text>' :
      '<ellipse cx="37" cy="57" rx="9.5" ry="11" fill="#fff6e4"/><ellipse cx="63" cy="57" rx="9.5" ry="11" fill="#fff6e4"/><ellipse cx="39" cy="58" rx="4.6" ry="6.4" fill="#251a33"/><ellipse cx="61" cy="58" rx="4.6" ry="6.4" fill="#251a33"/><circle cx="37.5" cy="55.5" r="1.7" fill="#fff"/><circle cx="59.5" cy="55.5" r="1.7" fill="#fff"/>' +
      (opts.angry ? '<path d="M27 43l17 6M73 43l-17 6" stroke="#251a33" stroke-width="4.5" stroke-linecap="round"/><path d="M41 78q9-8 18 0" stroke="#251a33" stroke-width="4" fill="none" stroke-linecap="round"/>' : '<path d="M28 44q8-5 15-1M72 44q-8-5-15-1" stroke="#251a33" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M41 74q9 8 18 0" stroke="#251a33" stroke-width="4" fill="none" stroke-linecap="round"/>');
    return `<svg viewBox="4 -20 92 120" aria-hidden="true" class="slime-face"><defs><clipPath id="${id}"><path d="M50 23c22 0 39 25 39 49 0 16-15 23-39 23S11 88 11 72c0-24 17-49 39-49z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="100" fill="${body}"/><ellipse cx="50" cy="101" rx="47" ry="21" fill="${dark}"/><ellipse cx="34" cy="35" rx="17" ry="9" fill="${light}" opacity=".75" transform="rotate(-28 34 35)"/></g>${grey ? '' : hatArt[hat] || ''}${face}</svg>`;
  }
  return { wear, trail, portrait, hatIds: Object.keys(build) };
})();
