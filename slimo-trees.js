'use strict';
// The forest: painted, anime-style trees and bushes, and falling petals.
// Every crown is a cloud of leaf cards that always face you, lit as if it were one soft ball, in four flat tones.
// Trees stand exactly where slimo-world.js puts them. Loads after slimo-game.js and before slimo-graphics.js.
const SlimoTrees = (() => {
  const DETAIL = [{ cards: 1, size: 1, sides: 8, near: 0 }, { cards: .42, size: 1.5, sides: 6 }, { cards: .13, size: 2.5, sides: 4 }], REACH = [34, 84, 230];
  const sunDir = meadowSun.clone().normalize(), shared = { uTime: { value: 0 }, uSun: { value: sunDir }, uHero: { value: new T.Vector3(0, -99, 0) }, uWind: { value: new T.Vector2(.8, .55) } }, pick = seeded(60611);

  // ------------------------------------------------------------ painted leaf clusters: red is how light a leaf is, alpha its shape
  function cluster(draw) { const map = texture(256, 256, c => { c.clearRect(0, 0, 256, 256); draw(c, seeded(8123)); }, false); map.encoding = T.LinearEncoding; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter; map.magFilter = T.LinearFilter; map.anisotropy = 2; return map; }
  const tone = v => { const n = Math.round(Math.max(0, Math.min(255, v))); return `rgb(${n},${n},${n})`; };
  const petal = (c, x, y, a, l, w, v) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = tone(v); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * .1, -w, l, 0); c.quadraticCurveTo(-l * .1, w, -l, 0); c.fill(); c.restore(); };
  const art = {
    leaf: cluster((c, r) => { for (let i = 0; i < 120; i++) { const k = 1 - i / 120, d = 12 + k * 94 * Math.sqrt(.35 + r() * .65), a = i * 2.39996, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; petal(c, x, y, a + (r() - .5) * 1.5, 15 + r() * 7, 13 + r() * 5, 92 + (1 - k) * 60 + (128 - y) * .42 + r() * 46); } }),
    needle: cluster((c, r) => { for (let i = 0; i < 150; i++) { const k = 1 - i / 150, a = Math.PI / 2 + (r() - .5) * 2.5, d = 14 + k * 78, x = 128 + Math.cos(a) * d * .95, y = 92 + Math.sin(a) * d; petal(c, x, y, a + (r() - .5) * .5, 20 + r() * 9, 7 + r() * 3, 84 + (1 - k) * 88 + r() * 44); } }),
    blossom: cluster((c, r) => { for (let i = 0; i < 54; i++) { const k = 1 - i / 54, d = 8 + k * 92 * Math.sqrt(.3 + r() * .7), a = i * 2.39996, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = 118 + (1 - k) * 60 + (128 - y) * .3 + r() * 44, t = r() * 6; for (let j = 0; j < 5; j++) { const q = t + j * 1.2566; c.fillStyle = tone(v + (j % 2) * 16); c.beginPath(); c.ellipse(x + Math.cos(q) * 8, y + Math.sin(q) * 8, 8.5, 6.4, q, 0, 7); c.fill(); } c.fillStyle = tone(v - 62); c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); } })
  };

  // ------------------------------------------------------------ shapes, for a tree of size 1
  const ball = new T.IcosahedronGeometry(1, 1).attributes.position.array;
  function shape(kind, detail) {
    const q = DETAIL[detail], r = seeded(4001 + kind.length * 77), pos = [], nor = [], card = [], info = [], solid = [], leafy = [];
    // part: 0 wood, 1 the dark inside of a crown, 2 a leaf card
    const vert = (x, y, z, nx, ny, nz, cx, cy, size, roll, part, rnd, high) => { pos.push(x, y, z); nor.push(nx, ny, nz); card.push(cx, cy, size, roll); info.push(part, rnd, high); return pos.length / 3 - 1; };
    function limb(points, sides) { // A bent, tapering tube through points [x, y, z, radius].
      let was = -1; points.forEach(([x, y, z, w], i) => { const at = pos.length / 3; for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, f = 1 + (i === 0 ? .28 + .22 * Math.sin(k * 2.5) : 0); vert(x + Math.sin(a) * w * f, y, z + Math.cos(a) * w * f, Math.sin(a), .12, Math.cos(a), k / sides, y, 0, 0, 0, 0, Math.min(1, y / 4.4)); } if (was >= 0) for (let k = 0; k < sides; k++) solid.push(was + k, was + k + 1, at + k, was + k + 1, at + k + 1, at + k); was = at; });
    }
    function inside(x, y, z, rx, ry) { if (detail === 2) return; const at = pos.length / 3; for (let i = 0; i < ball.length; i += 3) vert(x + ball[i] * rx, y + ball[i + 1] * ry, z + ball[i + 2] * rx, ball[i], ball[i + 1], ball[i + 2], 0, 0, 0, 0, 1, 0, 0); for (let i = 0; i < ball.length / 3; i += 3) solid.push(at + i, at + i + 1, at + i + 2); }
    function leaf(x, y, z, n, size, high) { const at = pos.length / 3, roll = kind === 'pine' ? (r() - .5) * .5 : r() * TAU, rnd = r(); for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) vert(x, y, z, n[0], n[1], n[2], cx, cy, size * q.size, roll, 2, rnd, high); leafy.push(at, at + 1, at + 2, at, at + 2, at + 3); }
    let low = 99, top = 0; const puffs = [];
    function crown() { for (const [x, y, z, w] of puffs) { low = Math.min(low, y - w); top = Math.max(top, y + w); } const cx = puffs.reduce((a, p) => a + p[0], 0) / puffs.length, cz = puffs.reduce((a, p) => a + p[2], 0) / puffs.length, cy = (low + top) / 2;
      for (const [x, y, z, w] of puffs) { inside(x, y, z, w * .8, w * .7); const n = Math.max(3, Math.round(27 * w * w * q.cards)), turn = r() * 6; for (let i = 0; i < n; i++) { const v = 1 - (i + .5) / n * 1.72, e = Math.sqrt(Math.max(0, 1 - v * v)), a = turn + i * 2.39996, d = [Math.cos(a) * e, v, Math.sin(a) * e], px = x + d[0] * w * .84, py = y + d[1] * w * .74, pz = z + d[2] * w * .84;
        // Half the puff's own roundness, half the whole crown's, so light falls across the tree in big shapes.
        const g = [px - cx, (py - cy) * 1.15, pz - cz], l = Math.hypot(...g) || 1, m = [d[0] * .62 + g[0] / l * .5, d[1] * .62 + g[1] / l * .5, d[2] * .62 + g[2] / l * .5], k = Math.hypot(...m) || 1; leaf(px, py, pz, m.map(u => u / k), (.5 + r() * .16) * (.55 + w * .45), (py - low) / (top - low)); } } }
    const S = q.sides;
    if (kind === 'oak') {
      limb([[0, -.1, 0, .56], [.03, .8, .02, .4], [.1, 2.2, -.04, .34], [.02, 3.5, .03, .3], [0, 4.7, 0, .2]], S);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3, d = 1.55 + (i % 2) * .22, y = 4.35 + (i % 3) * .34; puffs.push([Math.sin(a) * d, y, Math.cos(a) * d, 1.22 + (i % 2) * .16]); if (detail < 2) limb([[0, 2.7 + i * .16, 0, .19], [Math.sin(a) * .7, 3.4 + i * .12, Math.cos(a) * .7, .13], [Math.sin(a) * 1.3, y - .2, Math.cos(a) * 1.3, .07]], Math.max(4, S - 3)); }
      puffs.push([0, 5.1, 0, 1.6], [.55, 6.15, .3, 1.2], [-.6, 5.95, -.35, 1.12]); if (detail < 2) puffs.push([.1, 6.75, -.35, .86]); crown();
    } else if (kind === 'birch') {
      limb([[0, -.1, 0, .32], [.06, 1.4, .02, .23], [-.05, 3, .05, .19], [.06, 5, 0, .13], [0, 6.6, 0, .06]], S); if (detail < 2) for (let i = 0; i < 4; i++) { const a = i * 1.7; limb([[0, 3 + i * .6, 0, .09], [Math.sin(a) * .9, 3.7 + i * .7, Math.cos(a) * .9, .04]], 4); }
      for (let i = 0; i < 7; i++) { const a = i * 2.4, k = i / 6; puffs.push([Math.sin(a) * (.92 - k * .55), 3.7 + k * 3.5, Math.cos(a) * (.92 - k * .55), 1.12 - k * .38]); } puffs.push([0, 4.9, 0, 1.05]); crown();
    } else if (kind === 'blossom') {
      limb([[0, -.1, 0, .56], [.16, .9, .06, .38], [-.08, 2, .1, .33], [.1, 3, 0, .24], [0, 4, 0, .14]], S);
      for (let i = 0; i < 6; i++) { const a = i * 1.0472, d = 1.75 + (i % 2) * .35, y = 3.95 + (i % 3) * .28; puffs.push([Math.sin(a) * d, y, Math.cos(a) * d, 1.04 + (i % 2) * .14]); if (detail < 2 && i % 2 === 0) limb([[0, 2.2 + i * .1, 0, .2], [Math.sin(a) * .9, 2.95 + i * .08, Math.cos(a) * .9, .13], [Math.sin(a) * 1.6, y - .15, Math.cos(a) * 1.6, .06]], Math.max(4, S - 3)); }
      puffs.push([0, 4.6, 0, 1.4], [.7, 5.25, -.35, 1.02], [-.65, 5.15, .4, 1.06], [0, 5.75, 0, .8]); crown();
    } else if (kind === 'willow') { // A round head, and long curtains of leaves that hang almost to the water.
      limb([[0, -.1, 0, .6], [.14, 1, .05, .42], [-.1, 2.3, .06, .36], [.08, 3.6, 0, .28], [0, 4.8, 0, .16]], S); for (let i = 0; i < 5; i++) { const a = i * 1.2566; puffs.push([Math.sin(a) * 1.35, 5, Math.cos(a) * 1.35, 1.12]); if (detail < 2) limb([[0, 3.2, 0, .18], [Math.sin(a) * .9, 4.5, Math.cos(a) * .9, .1], [Math.sin(a) * 1.8, 4.7, Math.cos(a) * 1.8, .05]], 4); } puffs.push([0, 5.7, 0, 1.4]); crown(); low = 1; top = 7;
      const n = [17, 13, 9][detail], drops = [7, 5, 3][detail]; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .2, d = 2.25 + (i % 3) * .24, long = 2.4 + (i * 7 % 5) * .34; for (let j = 0; j < drops; j++) { const t = j / (drops - 1), y = 4.7 - t * long; leaf(Math.sin(a) * (d + Math.sin(t * 2) * .16), y, Math.cos(a) * (d + Math.sin(t * 2) * .16), [Math.sin(a) * .9, .42 - t * .3, Math.cos(a) * .9], .44 - t * .14, (y - low) / (top - low)); } }
    } else if (kind === 'mangrove') { // Stands on its own roots, high over the water.
      limb([[0, 1.7, 0, .4], [.1, 2.6, .05, .34], [-.08, 3.6, 0, .26], [0, 4.5, 0, .14]], S); for (let i = 0; i < (detail === 2 ? 4 : 8); i++) { const a = i * .785 + (i % 2) * .2, d = 1.25 + (i % 3) * .28; limb([[Math.sin(a) * d, -.15, Math.cos(a) * d, .09], [Math.sin(a) * d * .82, .9, Math.cos(a) * d * .82, .13], [Math.sin(a) * .34, 1.75 + (i % 2) * .3, Math.cos(a) * .34, .17], [0, 2.3, 0, .16]], Math.max(4, S - 3)); }
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .5, d = 1.5 + (i % 2) * .4; puffs.push([Math.sin(a) * d, 4.3 + (i % 3) * .3, Math.cos(a) * d, 1.02 + (i % 2) * .16]); if (detail < 2) limb([[0, 3, 0, .16], [Math.sin(a) * .8, 3.6, Math.cos(a) * .8, .1], [Math.sin(a) * 1.4, 4.2, Math.cos(a) * 1.4, .05]], 4); } puffs.push([0, 5, 0, 1.2], [.4, 5.6, -.2, .85]); crown(); if (detail < 2) for (let i = 0; i < 9; i++) { const a = i * .7; for (let j = 0; j < 3; j++) leaf(Math.sin(a) * 1.9, 3.7 - j * .45, Math.cos(a) * 1.9, [Math.sin(a), .2, Math.cos(a)], .26 - j * .04, .2); }
    } else if (kind === 'scrub') { // Flat, wind-blown layers on a crooked stem: the red canyons.
      limb([[0, -.1, 0, .42], [.3, .9, .1, .3], [.05, 1.9, .2, .24], [.5, 3, .1, .17], [.4, 3.9, 0, .09]], S); if (detail < 2) { limb([[.2, 1.5, .15, .18], [-.7, 2.3, .3, .12], [-1.5, 2.9, .2, .06]], 5); limb([[.3, 2.4, .15, .14], [1.1, 2.9, -.4, .09], [1.7, 3.2, -.7, .05]], 5); }
      for (const [x, y, z, w] of [[.4, 4.2, 0, 1.05], [-.5, 4, .3, .8], [1.2, 4.05, -.2, .78], [-1.6, 3.1, .2, .78], [-2.1, 2.95, .5, .5], [1.8, 3.4, -.7, .72], [.5, 4.6, .3, .62]]) puffs.push([x, y, z, w]); crown(); for (let i = 0; i < pos.length; i += 3) if (info[i + 0] === 1) pos[i + 1] -= .12;
    } else if (kind === 'violet') { // Bubbles of light on thin, curling arms.
      limb([[0, -.1, 0, .44], [.22, 1, .1, .27], [-.2, 2.3, -.05, .2], [.16, 3.7, .1, .14], [0, 5, 0, .07]], S); for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 2.6 + i * .55, d = 1.75 - i * .2; if (detail < 2) limb([[0, y - .8, 0, .11], [Math.sin(a) * d * .7, y - .55, Math.cos(a) * d * .7, .07], [Math.sin(a) * d, y, Math.cos(a) * d, .035]], 4); puffs.push([Math.sin(a) * d, y + .4, Math.cos(a) * d, .82 - i * .03]); } puffs.push([0, 6.1, 0, 1.05], [.2, 5.2, .3, .7]); crown();
    } else if (kind === 'charred') { // Burnt black, with the last leaves still glowing.
      limb([[0, -.1, 0, .54], [.1, .9, 0, .36], [-.16, 2.2, .1, .27], [.12, 3.6, 0, .17], [.05, 5.2, .05, .05]], S); for (let i = 0; i < 6; i++) { const a = i * 2.2, y = 1.9 + i * .5, d = 1.8 - i * .14; limb([[0, y, 0, .15], [Math.sin(a) * d * .6, y + .5, Math.cos(a) * d * .6, .09], [Math.sin(a + .3) * d, y + 1.3, Math.cos(a + .3) * d, .025]], Math.max(4, S - 3)); if (i % 2 || detail === 2) puffs.push([Math.sin(a + .3) * d * .92, y + 1.2, Math.cos(a + .3) * d * .92, .52 + (i % 3) * .08]); } puffs.push([.05, 5, .05, .62], [-.3, 4.2, .4, .5]); crown();
    } else if (kind === 'acacia') { // Flat roofs of leaves, high over dry grass.
      limb([[0, -.1, 0, .38], [.14, 1.1, .05, .26], [-.04, 2.3, .1, .21], [.1, 3.2, 0, .17]], S); const tops = [[0, 5.0, 0, 1.25]]; for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .2, d = 1.75 + (i % 2) * .55, y = 4.5 + (i % 3) * .22; tops.push([Math.sin(a) * d, y, Math.cos(a) * d, 1.02 + (i % 2) * .2]); if (detail < 2) limb([[.08, 2.6 + i * .08, 0, .13], [Math.sin(a) * d * .45, 3.6, Math.cos(a) * d * .45, .10], [Math.sin(a) * d * .95, y - .1, Math.cos(a) * d * .95, .045]], 4); }
      const from = pos.length; puffs.push(...tops); crown(); for (let i = from; i < pos.length; i += 3) { const near = tops.reduce((b, p) => Math.hypot(p[0] - pos[i], p[2] - pos[i + 2]) < Math.hypot(b[0] - pos[i], b[2] - pos[i + 2]) ? p : b); pos[i + 1] = near[1] + (pos[i + 1] - near[1]) * .42; }
    } else if (kind === 'jungle') { // A giant: roots like walls, a crown in two storeys, vines down to your head.
      limb([[0, -.2, 0, .62], [.06, 1.6, .03, .44], [-.1, 4, .05, .36], [.06, 6.4, 0, .30], [0, 8.4, 0, .16]], S); if (detail < 2) for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .3, d = 1.25 + (i % 3) * .2; limb([[Math.sin(a) * d, -.3, Math.cos(a) * d, .13], [Math.sin(a) * d * .55, .55, Math.cos(a) * d * .55, .17], [Math.sin(a) * .2, 2.2, Math.cos(a) * .2, .16]], 4); }
      for (let i = 0; i < 6; i++) { const a = i * 1.0472, d = 2.1 + (i % 2) * .35, y = 7.3 + (i % 3) * .3; puffs.push([Math.sin(a) * d, y, Math.cos(a) * d, 1.18 + (i % 2) * .16]); if (detail < 2) limb([[0, 5.6 + i * .15, 0, .17], [Math.sin(a) * 1.1, 6.6, Math.cos(a) * 1.1, .11], [Math.sin(a) * d * .95, y - .2, Math.cos(a) * d * .95, .05]], 4); } puffs.push([0, 8.5, 0, 1.6], [.8, 9.4, .4, 1.15], [-.7, 9.2, -.5, 1.05]); if (detail < 2) puffs.push([.5, 4.9, .7, .55], [-.6, 5.7, -.4, .5]); crown();
      const n = [11, 8, 5][detail], drops = [7, 4, 3][detail]; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .3, d = 1.5 + (i % 3) * .6, long = 2 + (i * 7 % 5) * .55; for (let j = 0; j < drops; j++) { const q2 = j / (drops - 1); leaf(Math.sin(a) * d, 6.7 - q2 * long, Math.cos(a) * d, [Math.sin(a) * .9, .35, Math.cos(a) * .9], .30 - q2 * .10, .35 - q2 * .3); } }
    } else if (kind === 'bare') { // Dead for a long time. Every branch bends, forks and ends in fingers.
      limb([[0, -.1, 0, .46], [.22, .8, .06, .32], [-.05, 1.8, .16, .27], [.3, 2.9, .04, .2], [.1, 4, -.1, .12], [.35, 5, -.05, .035]], S); if (detail < 2) for (let i = 0; i < 5; i++) { const a = i * 1.2566; limb([[Math.sin(a) * .9, -.15, Math.cos(a) * .9, .05], [Math.sin(a) * .45, .14, Math.cos(a) * .45, .14], [0, .6, 0, .2]], 4); }
      for (let i = 0; i < 7; i++) { const a = i * 2.2 + .4, y = 1.7 + i * .42, d = 1.9 - i * .16, X = q => Math.sin(a + q * .5) * d * q, Z = q => Math.cos(a + q * .5) * d * q; limb([[.1, y, .05, .15 - i * .01], [X(.4), y + .25, Z(.4), .11], [X(.75), y + .9, Z(.75), .07], [X(1), y + 1.0, Z(1), .02]], Math.max(4, S - 4)); if (detail < 2) { limb([[X(.55), y + .5, Z(.55), .055], [X(.8) + .3, y + .55, Z(.8) - .2, .035], [X(.95) + .5, y + .95, Z(.95) - .35, .008]], 3); limb([[X(.75), y + .9, Z(.75), .05], [X(.7) - .1, y + 1.5, Z(.7) + .1, .03], [X(.85) - .1, y + 1.95, Z(.85) + .2, .008]], 3); } }
    } else if (kind === 'crown') { // Only leaves: they lie on trunks that were built elsewhere.
      for (let i = 0; i < 7; i++) { const a = i * .8976, d = 1.35 + (i % 2) * .3; puffs.push([Math.sin(a) * d, .2 + (i % 3) * .3, Math.cos(a) * d, 1.05 + (i % 2) * .2]); } puffs.push([0, 1.2, 0, 1.45], [.5, 1.9, -.3, 1]); crown();
    } else if (kind === 'pine') {
      limb([[0, -.1, 0, .46], [0, 1.2, 0, .31], [.04, 4, 0, .2], [0, 7.4, 0, .05]], S); low = 1.6; top = 8.6;
      const tiers = 7; for (let i = 0; i < tiers; i++) { const k = i / (tiers - 1), y = 2.05 + k * 5.6, w = 2.1 - k * 1.72; if (detail < 2) { const at = pos.length / 3, n = 9; for (let j = 0; j <= n; j++) { const a = j / n * TAU; vert(Math.sin(a) * w * .84, y - .2, Math.cos(a) * w * .84, Math.sin(a) * .8, .5, Math.cos(a) * .8, 0, 0, 0, 0, 1, 0, 0); } vert(0, y + 1.5, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0); for (let j = 0; j < n; j++) solid.push(at + j, at + j + 1, at + n + 1); }
        for (const [f, m] of [[1, 12], [.66, 9], [.34, 6]]) { const n = Math.max(3, Math.round(w * m * .62 * q.cards ** .8)); for (let j = 0; j < n; j++) { const a = (j + i * .37 + f) / n * TAU, u = w * f * (.82 + r() * .14), v = [Math.sin(a) * .82, .5 + (1 - f) * .4, Math.cos(a) * .82], l = Math.hypot(...v); leaf(Math.sin(a) * u, y + (1 - f) * .72 - .05, Math.cos(a) * u, v.map(e => e / l), .52 + w * .1, (y + (1 - f) - low) / (top - low)); } } }
    } else { for (let i = 0; i < 4; i++) { const a = i * 1.9; puffs.push([Math.sin(a) * .42 * (i ? 1 : 0), .34 + (i ? 0 : .18), Math.cos(a) * .42 * (i ? 1 : 0), i ? .46 : .58]); } crown(); }
    const g = new T.BufferGeometry(); for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['aCard', card, 4], ['aInfo', info, 3]]) g.setAttribute(name, new T.Float32BufferAttribute(list, n)); g.setIndex([...solid, ...leafy]); return g;
  }

  // ------------------------------------------------------------ paint
  const VERTEX = `attribute vec4 aCard;attribute vec3 aInfo;uniform float uTime;uniform vec2 uWind;varying vec3 vN,vW,vInfo;varying vec2 vC;varying float vHue;
    #include <fog_pars_vertex>
    void main(){vec4 at=instanceMatrix*vec4(position,1.);
      #ifdef HILLS
        highp float up=hillLift(instanceMatrix[3].xz);
      #else
        float up=0.;
      #endif
      float big=length(instanceMatrix[1].xyz),phase=instanceMatrix[3].x*.11+instanceMatrix[3].z*.07,lift=clamp(position.y*.14,0.,1.2);
      vHue=fract(phase*3.7+instanceMatrix[0].x*9.);
      at.xz+=(uWind*(.55+.75*sin(uTime*1.3-dot(instanceMatrix[3].xz,uWind)*.09+phase))+vec2(sin(uTime*.9+phase),cos(uTime*.7+phase*1.3))*.45)*lift*lift*.13*big;
      at.y+=up;vN=normalize(mat3(instanceMatrix)*normal);vW=at.xyz;vInfo=aInfo;vC=aCard.xy;
      vec4 mvPosition=viewMatrix*at;
      if(aInfo.x>1.5){
        // Leaves on the far side of a crown can never be seen, so they fold away.
      #ifdef LIGHT_VIEW
        float face=(viewMatrix*vec4(vN,0.)).z;
      #else
        float face=dot(vN,normalize(cameraPosition-at.xyz));
      #endif
        float size=aCard.z*big*smoothstep(-.5,-.12,face),roll=aCard.w+sin(uTime*1.9+aInfo.y*30.+phase)*.1,c=cos(roll),s=sin(roll);
        mvPosition.xy+=vec2(aCard.x*c-aCard.y*s,aCard.x*s+aCard.y*c)*size;mvPosition.x+=sin(uTime*2.7+aInfo.y*50.+at.y-up)*.035*big;
      }
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`;
  const SHAPE = `uniform sampler2D uArt;varying vec3 vInfo;varying vec2 vC;
    float leafShape(out float tone){vec2 uv=vC*.5+.5;vec4 t=texture2D(uArt,uv);tone=t.r;vec2 a=dFdx(uv)*256.,b=dFdy(uv)*256.;float far=max(0.,.5*log2(max(dot(a,a),dot(b,b))));return t.a*(1.+far*.3);}`;
  const PAINT = SHAPE + `varying vec3 vN,vW;varying float vHue;uniform vec3 uSun,uHero,uDeep,uMid,uLight,uHigh,uBark;uniform float uTime,uBirch,uGlow,uNight;
    #include <common>
    #include <fog_pars_fragment>
    void main(){
      // Whatever stands between you and your slime turns into a fine screen you can see through.
      vec3 line=uHero-cameraPosition;float along=dot(vW-cameraPosition,line)/dot(line,line);
      float close=length(vW-cameraPosition),solid=step(2.6,close);if(close<2.6&&vInfo.x>.5&&smoothstep(1.1,2.6,close)<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      if(along>0.&&along<.97){float open=smoothstep(.12+along*.7,.2+along*1.6,length(vW-cameraPosition-line*along)+max(0.,along-.88)*6.);solid*=step(.999,open);if(open<fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;}
      vec3 n=normalize(vN),look=normalize(vW-cameraPosition),color;float sunny=dot(n,uSun)*.5+.5;
      if(vInfo.x<.5){
        float ring=vC.x*TAU_,grain=sin(ring*5.+sin(vC.y*2.3)*1.4)*.5+sin(ring*11.+vC.y*3.1)*.3,l=sunny+grain*.1-smoothstep(.62,1.,vInfo.z)*.34;
        color=mix(uBark*.6*vec3(.86,.9,1.14),uBark,smoothstep(.44,.52,l));color=mix(color,uBark*1.42+.03,smoothstep(.76,.82,l));
        if(uBirch>.5){float b=step(.86,fract(sin(floor(vC.y*5.)*41.3+floor(ring*1.6)*17.7)*71.7))*step(.3,fract(vC.y*5.));color=mix(color,vec3(.09,.08,.1),b);}
      }else{
        float tone=.4,hue=vHue-.5,l;
        if(vInfo.x>1.5){if(leafShape(tone)<.5)discard;l=sunny*.8+vInfo.z*.3-.05+(tone-.56)*.78+(vInfo.y-.5)*.16;}else l=sunny*.35;
        vec3 mid=uMid*(1.+hue*vec3(.34,.16,-.1));
        color=mix(uDeep,mid,smoothstep(.40,.50,l));color=mix(color,uLight*(1.+hue*vec3(.22,.08,-.16)),smoothstep(.68,.78,l));color=mix(color,uHigh,smoothstep(.98,1.08,l));
        // Looking into the sun, light comes through the leaves at the rim.
        float through=pow(max(0.,dot(look,uSun)),3.)*(.35+tone*.8);color+=uLight*through*.42*(1.-smoothstep(.0,.8,-dot(n,look)));color+=mix(uMid,uLight,tone)*uGlow*(.22+uNight*.95)*(.8+.2*sin(uTime*1.4+vW.x*.8+vW.y));
      }
      gl_FragColor=vec4(color,solid*(vInfo.x<.5?1.:.4)); // Alpha says how much ink a pixel takes. None on the see-through screen.
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }`.replace('TAU_', '6.2832');
  const look = (deep, mid, light, high, barkColor, map, birch = 0) => ({ deep, mid, light, high, bark: barkColor, map, birch });
  const kinds = {
    oak: { shape: 'oak', ...look(0x2b8268, 0x52ad55, 0xa2d65a, 0xf3f79a, 0x8a5f42, 'leaf') }, maple: { shape: 'oak', ...look(0xb94a41, 0xee7a3a, 0xffb14c, 0xffe79a, 0x6f4a3a, 'leaf') }, birch: { shape: 'birch', ...look(0x43935f, 0x80c656, 0xcbe86a, 0xfbffb0, 0xd9d4c6, 'leaf', 1) },
    willow: { shape: 'willow', ...look(0x46683a, 0x7d9c48, 0xb4c868, 0xe6ec9c, 0x5f5040, 'leaf') }, mangrove: { shape: 'mangrove', ...look(0x2f5f48, 0x57894a, 0x93b45a, 0xd8e08a, 0x6a5546, 'leaf') }, scrub: { shape: 'scrub', ...look(0x8a5a34, 0xc08a44, 0xe6bb62, 0xfff0ae, 0x6a4232, 'leaf') }, violet: { shape: 'violet', glow: .55, ...look(0x5a3ab8, 0x9a62f0, 0xd29cff, 0xffe6ff, 0x4a3a6c, 'blossom') }, charred: { shape: 'charred', glow: .7, ...look(0x8a1f14, 0xf0501c, 0xffa238, 0xfff0a0, 0x2c2429, 'leaf') },
    snowbush: { shape: 'bush', ...look(0x5f90a6, 0xa9ccdb, 0xeaf6fb, 0xffffff, 0x6d5a50, 'needle') }, drybush: { shape: 'bush', ...look(0x8a5c36, 0xc4924a, 0xeac46e, 0xfff2b4, 0x6a4232, 'leaf') }, violetbush: { shape: 'bush', glow: .5, ...look(0x4f38a8, 0x8a5ce8, 0xc99aff, 0xfbe4ff, 0x4a3a6c, 'blossom') }, emberbush: { shape: 'bush', glow: .6, ...look(0x6f1c16, 0xd8481e, 0xff9a3c, 0xffe89a, 0x2c2429, 'leaf') }, bogbush: { shape: 'bush', ...look(0x3f6238, 0x6f9444, 0xa9c25e, 0xe2ea98, 0x54483a, 'leaf') }, rosebush: { shape: 'bush', ...look(0x2c8064, 0x62b25e, 0xff9ac0, 0xffe4ee, 0x7a5a40, 'blossom') },
    blossom: { shape: 'blossom', ...look(0xcb7fb2, 0xf6a3c2, 0xffcadb, 0xfff5f5, 0x5f4038, 'blossom') }, snowpine: { shape: 'pine', ...look(0x4f8298, 0x9cc4d4, 0xe2f3fa, 0xffffff, 0x6d5a50, 'needle') }, bogoak: { shape: 'oak', ...look(0x3f5a38, 0x6f8a48, 0x9fb464, 0xd0d890, 0x54483a, 'leaf') }, pine: { shape: 'pine', ...look(0x1f5a62, 0x2f876c, 0x63b57c, 0xc0e398, 0x6d4b3a, 'needle') }, bush: { shape: 'bush', ...look(0x2c8064, 0x56ac56, 0xaadb62, 0xf1f7a2, 0x7a5a40, 'leaf') },
    // The islands: slimo-sea.js plants these when you come near.
    peppertree: { shape: 'willow', ...look(0x5a6e2a, 0x8ba240, 0xc2cc5e, 0xf2ee9c, 0x7a5a3c, 'leaf') }, honeyoak: { shape: 'oak', ...look(0x5c8a30, 0x93ba3e, 0xd4e05c, 0xfdf6a4, 0x8a6238, 'leaf') }, skyoak: { shape: 'oak', ...look(0x2f7f62, 0x5cb060, 0xacdc68, 0xf8faa8, 0x7a5a44, 'leaf') }, skybirch: { shape: 'birch', ...look(0x3f8f78, 0x7cc67c, 0xc6ec8a, 0xfbffc0, 0xe4e0d4, 'leaf', 1) }, skyblossom: { shape: 'blossom', ...look(0xc878a8, 0xf4a4c4, 0xffd0de, 0xfff8f8, 0x6a4a40, 'blossom') },
    redmaple: { shape: 'oak', ...look(0x96242c, 0xd8442c, 0xf8863c, 0xffd488, 0x5a4238, 'leaf') }, goldmaple: { shape: 'oak', ...look(0xb0642a, 0xe8a034, 0xffcc54, 0xfff2ae, 0x5a4238, 'leaf') }, acacia: { shape: 'acacia', ...look(0x4f6a2c, 0x86983c, 0xbcc452, 0xf0ea98, 0x7a5a3c, 'leaf') }, jungle: { shape: 'jungle', ...look(0x1c5638, 0x32803e, 0x6cb24c, 0xc8e67e, 0x6a4e38, 'leaf') },
    deadtree: { shape: 'bare', ...look(0, 0, 0, 0, 0x5a4c68, 'leaf') }, driedtree: { shape: 'bare', ...look(0, 0, 0, 0, 0x9a6a46, 'leaf') }, spicebush: { shape: 'bush', ...look(0x4a6e30, 0x7a9a40, 0xb4c456, 0xeeeca0, 0x6a5238, 'leaf') }, greencrown: { shape: 'crown', ...look(0x2b8268, 0x4aa850, 0x96cc56, 0xecf394, 0x8a5f42, 'leaf') }
  };
  const nightly = { value: 0 }, isBush = id => kinds[id].shape === 'bush'; // Leaves with a glow keep it when the sun is gone.
  const linear = hex => new T.Color(hex).convertSRGBToLinear();
  function paint(k) {
    const uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...shared, uArt: { value: art[k.map] }, uDeep: { value: linear(k.deep) }, uMid: { value: linear(k.mid) }, uLight: { value: linear(k.light) }, uHigh: { value: linear(k.high) }, uBark: { value: linear(k.bark) }, uBirch: { value: k.birch }, uGlow: { value: k.glow || 0 }, uNight: nightly };
    return { seen: new T.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: PAINT, fog: true, side: T.DoubleSide, extensions: { derivatives: true } }), shadow: new T.ShaderMaterial({ uniforms, defines: { LIGHT_VIEW: 1 }, vertexShader: VERTEX, fragmentShader: '#include <common>\n#include <packing>\n' + SHAPE + 'void main(){float t;if(vInfo.x>1.5&&leafShape(t)<.5)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}', side: T.DoubleSide, extensions: { derivatives: true } }) };
  }

  // ------------------------------------------------------------ planting
  const free = (x, z) => WORLD.grid.at(x, z) === WORLD.grid.kinds.FREE, plants = [], O = new T.Object3D();
  const plantOf = (kind, x, z, s, tall = 1, yaw = pick() * TAU, y = 0) => { O.position.set(x, y, z); O.rotation.set(0, yaw, 0); O.scale.set(s, s * tall, s); O.updateMatrix(); const big = kinds[kind].shape === 'jungle' ? 1.6 : 1; return { kind, x, z, s, m: new Float32Array(O.matrix.elements), bush: isBush(kind), r: isBush(kind) ? s * 1.2 : s * 4.6 * big, y: y + (isBush(kind) ? .4 * s : 4.4 * s * big) }; };
  const plant = (kind, x, z, s, tall = 1) => { plants.push(plantOf(kind, x, z, s, tall)); };
  for (const [i, t] of WORLD.trees.entries()) {
    const kind = t.city ? ['oak', 'blossom', 'birch', 'blossom', 'oak', 'maple'][i % 6] : t.look; // slimo-world.js says what grows where.
    plant(kind, t.x, t.z, t.s, .94 + pick() * .14);
  }
  // Bushes: at the feet of trees, along the roads, and in the planters of the town. Each land has its own.
  const BUSH = { meadow: ['bush', 'bush', 'rosebush'], hollow: ['bogbush'], lake: ['snowbush'], ruins: ['drybush'], crystals: ['violetbush'], obsidian: ['emberbush'] }, bushAt = (x, z, s) => { const list = BUSH[WORLD.landAt(x, z).id]; plant(list[Math.floor(pick() * list.length)], x, z, s, .85 + pick() * .3); }, room = (x, z) => free(x, z) && WORLD.roadDistance(x, z) > 3.4 && !WORLD.inTown(x, z) && !WORLD.nodes.some(n => Math.hypot(n.x - x, n.z - z) < 3);
  for (const t of WORLD.trees) if (!t.city) for (let i = 0; i < 3; i++) { const a = pick() * TAU, d = t.s * (1.2 + pick() * 2.2), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (pick() < .55 && room(x, z)) bushAt(x, z, .55 + pick() * .65); }
  for (const road of WORLD.roads) for (let i = 4; i < road.points.length; i += 3) { const p = road.points[i], a = pick() * TAU, d = 4 + pick() * 3.4, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (room(x, z)) bushAt(x, z, .5 + pick() * .5); }
  for (const p of WORLD.props) if (p.kind === 'hedge') { plant(pick() < .5 ? 'rosebush' : 'bush', p.x, p.z, .95 + pick() * .2, 1.15); plants[plants.length - 1].m[13] = .12; }

  // One batch per kind and level of detail. They are refilled, nearest first, whenever the view has moved.
  const shapes = {}, batches = {}, shadows = [], shades = {};
  // Makes room for n trees of a kind. Asked for more later, it makes bigger batches and throws the old ones away.
  function room4(id, n) {
    const k = kinds[id], was = shades[id]; if (was && was.room >= n) return was; const mats = k.mats ||= paint(k); if (was) for (const m of [...batches[id], was.mesh]) if (m) { groveRoot.remove(m); m.dispose?.(); }
    batches[id] = [0, 1, 2].map(d => { if (k.shape === 'bush' && d === 2) return null; const g = shapes[k.shape + d] ||= shape(k.shape, d), m = new T.InstancedMesh(g, mats.seen, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.name = 'trees'; groveRoot.add(m); return m; });
    const s = new T.InstancedMesh(shapes[k.shape + 1], mats.seen, n); s.customDepthMaterial = mats.shadow; s.castShadow = true; s.count = 0; s.frustumCulled = false; s.layers.set(6); s.name = 'tree shadows'; groveRoot.add(s); const mine = was ? was.mine : []; if (was) { was.mesh = s; was.room = n; return was; } const it = shades[id] = { mesh: s, mine, room: n }; shadows.push(it); return it;
  }
  for (const id of Object.keys(kinds)) { const mine = plants.filter(p => p.kind === id); if (mine.length) room4(id, mine.length).mine.push(...mine); }
  for (const p of plants) p.far2 = 0; const frustum = new T.Frustum(), M4 = new T.Matrix4(), ball3 = new T.Sphere(), seenAt = new T.Vector3(1e9, 0, 0), seenBy = new T.Quaternion(); let seenQuality = -1, seenFov = 0;
  function sort() {
    const q = settings.quality, thrift = globalThis.SlimoLoad?.k ?? 1, e = camera.position; if (seenQuality === q * thrift && Math.abs(seenFov - camera.fov) < .5 && seenAt.distanceToSquared(e) < .35 && Math.abs(seenBy.dot(camera.quaternion)) > .99996) return; seenAt.copy(e); seenBy.copy(camera.quaternion); seenQuality = q * thrift; seenFov = camera.fov;
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, M4.copy(camera.matrixWorld).invert())); const near = (q === 0 ? 14 : q === 1 ? 27 : REACH[0]) * thrift, mid = (q === 0 ? 50 : q === 1 ? 70 : REACH[1]) * thrift, bushes = (q === 0 ? 45 : 75) * thrift;
    const burnt = globalThis.SlimoRuins?.on ? 118 : 0; for (const p of order) { const dx = p.x - e.x, dz = p.z - e.z; p.d = Math.sqrt(dx * dx + dz * dz); ball3.center.set(p.x, p.y, p.z); ball3.radius = p.r + 1.2; p.on = p.d < (p.bush ? bushes : REACH[2] * [.6, .85, 1][q] * thrift) && frustum.intersectsSphere(ball3) && !(burnt && Math.hypot(p.x, p.z) < burnt); }
    const seen = order.filter(p => p.on).sort((a, b) => a.d - b.d); /* only what is in the picture is put in order */ for (const set of Object.values(batches)) for (const m of set) if (m) m.count = 0;
    for (const p of seen) { const set = batches[p.kind], size = p.d / Math.max(.6, p.s), m = p.bush ? set[p.d < near * .7 ? 0 : 1] : set[size < near ? 0 : size < mid ? 1 : 2]; m.instanceMatrix.array.set(p.m, m.count++ * 16); }
    for (const set of Object.values(batches)) for (const m of set) if (m) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true; } }
  }
  let order = [...plants]; const groves = new Map();
  // Trees that come and go with a place, like those of an island. list: { kind, x, z, s, tall, yaw, y }.
  function fell(id) { const old = groves.get(id); if (!old) return; groves.delete(id); const gone = new Set(old); order = order.filter(p => !gone.has(p)); for (const it of shadows) if (it.mine.some(p => gone.has(p))) it.mine = it.mine.filter(p => !gone.has(p)); seenQuality = -1; }
  function grow(id, list) { fell(id); if (!list?.length) return; const mine = list.map(t => plantOf(t.kind, t.x, t.z, t.s, t.tall, t.yaw, t.y)); groves.set(id, mine); order.push(...mine); for (const k of new Set(mine.map(p => p.kind))) { const own = mine.filter(p => p.kind === k), it = room4(k, (shades[k]?.mine.length || 0) + own.length); it.mine.push(...own); } seenQuality = -1; }
  // Called just before the still part of the shadow map is drawn again.
  function castFrom(x, z, reach) { for (const { mesh, mine } of shadows) { mesh.count = 0; const burnt = globalThis.SlimoRuins?.on ? 118 : 0; for (const p of mine) if (!(burnt && Math.hypot(p.x, p.z) < burnt) && Math.abs(p.x - x) < reach && Math.abs(p.z - z) < reach) mesh.instanceMatrix.array.set(p.m, mesh.count++ * 16); mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; } }

  // ------------------------------------------------------------ petals on the wind. The light between the crowns is made in slimo-sunlight.js
  const quad = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], cloud = (data, name, size, material) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(data), size)); g.instanceCount = data.length / size; const m = new T.Mesh(g, material); m.frustumCulled = false; m.raycast = () => {}; groveRoot.add(m); return m; };
  const petalData = []; for (const p of plants) if (p.kind === 'blossom' || p.kind === 'maple') for (let i = 0; i < 22; i++) { const a = pick() * TAU, d = Math.sqrt(pick()) * 3.1 * p.s; petalData.push(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, pick(), p.kind === 'maple' ? -4.2 * p.s : 4.2 * p.s); }
  const petals = cloud(petalData, 'aPetal', 4, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: shared, vertexShader: `attribute vec4 aPetal;uniform float uTime;varying vec2 vQ;varying vec3 vT;
    void main(){float far=distance(aPetal.xy,cameraPosition.xz),k=fract(aPetal.z*7.+uTime*(.05+aPetal.z*.03)),fall=min(1.,k/.62),t=uTime*(1.5+aPetal.z*2.)+aPetal.z*60.;bool down=fall>=1.;if(down)t=aPetal.z*300.;
      vec3 at=vec3(aPetal.x+fall*2.6+sin(fall*9.+aPetal.z*9.)*.5,abs(aPetal.w)*(1.-fall)+.04,aPetal.y+fall*1.4+cos(fall*8.+aPetal.z*5.)*.5);
      float s=.095*smoothstep(0.,.05,k)*smoothstep(1.,.93,k);vec2 q=(position.xy-vec2(0.,.5))*vec2(.62,1.5);vec3 u=down?vec3(cos(t),0.,sin(t)):vec3(cos(t),sin(t*.7)*.6,sin(t)),v=down?vec3(-sin(t),0.,cos(t)):normalize(vec3(sin(t*.8)*.6,cos(t*.6),cos(t)*.6));
      vQ=vec2(position.x,position.y*2.-1.);vT=aPetal.w<0.?mix(vec3(.95,.42,.14),vec3(1.,.72,.25),aPetal.z):mix(vec3(1.,.66,.78),vec3(1.,.9,.93),aPetal.z);gl_Position=far>58.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(at+(u*q.x+v*q.y)*s,1.);}`,
    fragmentShader: 'varying vec2 vQ;varying vec3 vT;void main(){if(dot(vQ,vQ)>1.)discard;gl_FragColor=vec4(vT,1.);}' }));

  function frame(time) {
    if (!groveRoot.visible) return; shared.uTime.value = settings.reduced ? 2 : time; SlimoFire.frame(time, settings.reduced); nightly.value = globalThis.SlimoSunlight?.now.night || 0; const p = state.p[localSlot], m = fighters[0]; shared.uHero.value.set(m.x, .9 + (p?.air || 0), m.z); sort();
    petals.visible = settings.quality > 0 && !settings.reduced && !globalThis.SlimoRuins?.on;
  }
  // The same trees for another land with a height of its own (slimo-taiga.js): they stand where their group stands, and from `edge` on somebody else draws them.
  // ease: { band, cam }. Trees that change their detail without anybody seeing it (slimo-taiga.js). No dots and no switch: the leaves of the next version
  // grow inside the old one first, and only then the old ones shrink away. A tree in front of your eyes or of your slime draws its crown in and keeps a slimmer bare trunk.
  const EASE = `uniform vec4 uBand;uniform vec3 uCam,uHero;
    float ease9(float d){return smoothstep(uBand.x,mix(uBand.x,uBand.y,.5),d)*(1.-smoothstep(mix(uBand.z,uBand.w,.5),uBand.w,d));}
    float free9(vec2 w,float r){vec2 a=cameraPosition.xz,l=uHero.xz-a;float u=clamp(dot(w-a,l)/max(dot(l,l),.01),0.,.8);return smoothstep(.2,2.8,length(w-a-l*u)-r);}
    void main(){`;
  function gentle(m, ease) {
    const V = m.seen.vertexShader.replace('void main(){', EASE).replace('vec4(position,1.)', 'vec4(p9,1.)').replace('vec4 at=', `vec3 foot9=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,p9=position;float k9=ease9(distance(foot9,uCam)),o9=1.;
      #ifndef LIGHT_VIEW
        o9=free9(foot9.xz,length(instanceMatrix[0].xyz)*1.3);
      #endif
      float stem9=mix(mix(.05,.42,smoothstep(1.5,4.5,distance(foot9.xz,cameraPosition.xz))),1.,o9);
      p9.xz*=(aInfo.x<.5?stem9:o9)*(aInfo.x<1.5?k9:1.);
      vec4 at=`).replace('mvPosition.xy+=vec2(aCard.x*c', `size*=k9*o9;
        mvPosition.xy+=vec2(aCard.x*c`).replace('gl_Position=projectionMatrix*mvPosition;', 'gl_Position=projectionMatrix*mvPosition;if(k9<.004)gl_Position=vec4(2.,2.,2.,1.);');
    for (const q of [m.seen, m.shadow]) { q.vertexShader = V; q.uniforms.uBand = { value: ease.band }; q.uniforms.uCam = ease.cam; }
    m.seen.fragmentShader = PAINT.replace(/float close=length[^\n]*\n/, 'float solid=1.;\n').replace(/if\(along>0\.&&along<\.97\)\{[^\n]*\n/, '\n'); return m; }
  function foreign(k, edge, ease) { const m = paint(k), V = VERTEX.replace('vec4 at=instanceMatrix*vec4(position,1.);', 'vec4 at=modelMatrix*(instanceMatrix*vec4(position,1.));'); for (const q of [m.seen, m.shadow]) { q.vertexShader = V; q.uniforms.uEdge = edge; q.userData.level = true; } m.seen.fragmentShader = PAINT.replace('uniform float uTime,uBirch', 'uniform float uEdge,uTime,uBirch').replace('if(close<2.6&&vInfo.x>.5&&smoothstep(1.1,2.6,close)<', 'if(close<10.&&vInfo.x>.5&&smoothstep(5.,10.,close)<').replace('smoothstep(.12+along*.7,.2+along*1.6,', 'smoothstep(.5+along*1.6,.9+along*3.2,').replace('float close=length(vW-cameraPosition)', 'if(smoothstep(uEdge*.86,uEdge,length(vW-cameraPosition))>=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;float close=length(vW-cameraPosition)'); return ease ? gentle(m, ease) : m; }
  const shapeOf = (kind, d) => shapes[kind + d] ||= shape(kind, d);
  // How high and how wide such a tree is, leaves and all.
  const reach = kind => { const g = shapeOf(kind, 1), p = g.attributes.position.array, c = g.getAttribute('aCard')?.array; let high = 0, wide = 0; for (let i = 0; i < p.length / 3; i++) { const s = c ? c[i * 4 + 2] : 0; high = Math.max(high, p[i * 3 + 1] + s); wide = Math.max(wide, Math.hypot(p[i * 3], p[i * 3 + 2]) + s); } return { high, wide }; };
  return { reach, foreign, shapeOf, again() { seenQuality = -1; }, frame, castFrom, grow, fell, plants, kinds, shared, petals, batches, shadows };
})();
