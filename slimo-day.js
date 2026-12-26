'use strict';
// The hours of a day. One day lasts half an hour by the clock on the wall, so it is the same hour for everybody. Every hour has its colours (KEYS): the
// sky above, the sky at the horizon, the light, the bright and the dark side of the clouds, and how strong the sun and the rest are; between them it
// flows. The sun goes up in the east and down in the west, over the Farlands, and the moon takes the same way at night. Pure rules, no drawing.
// Loads before slimo-sunlight.js, which paints with it.
globalThis.SlimoDay = (() => {
  const DAY = 1800000, DAYLIGHT = .66 /* of a day the sun is up */, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  // The picture itself makes colours stronger (slimo-graphics.js), so the strongest ones start a little paler.
  const calm = (c, k) => { const y = c[0] * .3 + c[1] * .55 + c[2] * .15; return c.map(v => v + (y - v) * k); };
  const KEYS = [
    // hour, above, horizon, sun, cloud light, cloud shadow, sun power, the rest
    [0, 0x020617, 0x101b38, 0xa5bcff, 0x52658c, 0x10172b, 0, .18], [4.4, 0x080d28, 0x2a2b52, 0xa5bcff, 0x586892, 0x181d38, 0, .22], [5, 0x202449, 0xd47791, 0xff987e, 0xffacba, 0x554568, 0, .35], [6, 0x527cc4, 0xff9861, 0xffac65, 0xffd0a0, 0x987395, .65, .65], [8, 0x337fd4, 0xbce2ff, 0xffe1af, 0xfff2db, 0x8296b7, 2.4, 1.1], [12, 0x176ac4, 0xb9dfff, 0xfff9ee, 0xffffff, 0x8499b5, 3.5, 1.4],
    [15, 0x287bcb, 0xd4e8f4, 0xfff1cc, 0xfff5e0, 0x8d9db5, 3.0, 1.2], [17, 0x3864a1, 0xffb65f, 0xffb45c, 0xffd28b, 0x8e687b, 1.8, .85], [18, 0x342e70, 0xff633d, 0xff6534, 0xff986b, 0x68466f, .65, .55], [19, 0x141843, 0xa64376, 0xff7c91, 0xbc82b7, 0x342b53, 0, .32], [20, 0x050c23, 0x17294b, 0xa5bcff, 0x566e9a, 0x151d35, 0, .22], [24, 0x020617, 0x101b38, 0xa5bcff, 0x52658c, 0x10172b, 0, .18]].map(([h, ...k]) => [h, ...k.slice(0, 5).map((c, i) => calm([(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255], i < 2 && (h < 7 || h > 16) ? .30 : i > 2 ? .16 : 0)), ...k.slice(5)]);
  const NAMES = ['top', 'low', 'sun', 'light', 'shade', 'power', 'rest'], mix = (a, b, f) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * f) : a + (b - a) * f;
  // The hour: 0 to 24. At night the clock runs faster, there is less to see.
  const hour = ms => { const t = (ms % DAY + DAY) % DAY / DAY; return t < DAYLIGHT ? 6 + t / DAYLIGHT * 12.5 : (18.5 + (t - DAYLIGHT) / (1 - DAYLIGHT) * 11.5) % 24; };
  function at(h) { h = (h % 24 + 24) % 24; let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], f = ease(a[0], b[0], h) * .5 + clamp((h - a[0]) / (b[0] - a[0]), 0, 1) * .5, out = {}; NAMES.forEach((n, k) => { out[n] = mix(a[k + 1], b[k + 1], f); }); return out; }
  const blend = (a, b, f) => { const out = {}; for (const n of NAMES) out[n] = mix(a[n], b[n], f); return out; };
  // How much night it is and how much evening or morning: what lamps, windows, birds and songs go by.
  const night = h => h > 12 ? ease(18.55, 19.7, h) : 1 - ease(4.5, 5.7, h), warm = h => h > 12 ? ease(15.9, 17.4, h) * (1 - ease(18.8, 19.6, h)) : ease(4.7, 5.6, h) * (1 - ease(6.5, 8, h));
  // Where the sun stands: from it to you, length 1. It goes under in the west. The moon stands where the sun was twelve hours before.
  function sunAt(h) { const a = (h - 6) / 12 * PI, x = Math.cos(a), y = Math.sin(a) * .9, z = -Math.sin(a) * .435 - .12, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
  const moonAt = h => sunAt((h + 12) % 24), up = ([x, y, z], least) => { if (y >= least) return [x, y, z]; const k = Math.sqrt((1 - least * least) / Math.max(1e-6, x * x + z * z)); return [x * k, least, z * k]; };
  // Which of the two gives the light now. For the shadows it never stands lower than 25 degrees, or they would reach further than they are drawn.
  const LOW = Math.sin(25 / 180 * PI), byMoon = h => h > 18.75 || h < 5.05, lamp = h => up(byMoon(h) ? moonAt(h) : sunAt(h), LOW);
  // How strong that light is, 0 to 1. The night is bright enough to play in. While sun and moon change places there is none of either.
  const strength = h => byMoon(h) ? .60 * (h > 12 ? ease(18.8, 20, h) : 1 - ease(4.2, 5, h)) + .06 : .06 + .94 * ease(-.03, .30, sunAt(h)[1]);
  return Object.freeze({ DAY, KEYS, hour, at, blend, night, warm, sunAt, moonAt, lamp, byMoon, strength, up, mix });
})();
