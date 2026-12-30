'use strict';
// What you choose under Settings, Graphics. The preset (quality: low, medium, high) decides everything that stands on Auto; every other choice counts
// more than the preset. Loads before slimo-game.js, which owns the settings; asked by whoever draws.
globalThis.SlimoGfx = (() => {
  const get = (k, d) => { const s = typeof settings !== 'undefined' ? settings : null; const v = s?.[k]; return v === undefined ? d : v; }, coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  const SHADOW = [0, 1024, 1536, 2048, 4096], auto = { shadow: q => q === 2 ? 3 : q ? 2 : 0, cloud: q => q === 0 ? 0 : coarse() ? 1 : q === 2 ? 3 : 2 };
  // Clouds: steps along the ray, steps towards the sun, how much smaller than the picture they are drawn. 0: painted on the sky.
  const CLOUD = [null, [24, 3, 4.2], [34, 4, 3], [46, 5, 2.4], [64, 6, 1.7]];
  const rows = [
    ['quality', 'Preset', 0, 2, 1, ['Low', 'Medium', 'High']], ['gres', 'Sharpness of the picture (render scale)', .5, 1.5, .05, 'percent'], ['gcap', 'Frame limit', 0, 5, 1, ['No limit', '30', '45', '60', '90', '120']], ['adaptive', 'Lower the render scale when it lags'], ['fps', 'Show FPS'],
    ['gfar', 'View distance', .6, 1.6, .1, 'percent'], ['ggrass', 'Grass', .4, 1.4, .1, 'percent'], ['parts', 'Particles', .2, 1, .1, 'percent'], ['gskill', 'How visible my skills are (20%: almost see-through)', .1, 1, .1, 'percent'], ['gshadow', 'Shadows', 0, 5, 1, ['Auto', 'Off', 'Low', 'Medium', 'High', 'Ultra']], ['gcloud', 'Clouds', 0, 5, 1, ['Auto', 'Painted', 'Low', 'Medium', 'High', 'Ultra']],
    ['gsea', 'Clear water with mirror pictures'], ['gmirror', 'Mirrors in wet streets'], ['grays', 'Sun rays'], ['gao', 'Soft shadows in corners'], ['gmist', 'Mist'], ['gheat', 'Hot air behind the jet'], ['gdof', 'Blurred background in films'], ['ganti', 'Smooth edges'],
    ['gglow', 'Glow', 0, 1.6, .1, 'percent'], ['gink', 'Outlines', 0, 1, .1, 'percent'], ['gbright', 'Brightness', .7, 1.4, .05, 'percent'], ['gcon', 'Contrast', .8, 1.25, .05, 'percent'], ['gsat', 'Colour', 0, 1.5, .05, 'percent'], ['gsharp', 'Extra sharpening', 0, 1, .1, 'percent'], ['gvig', 'Dark picture corners', 0, 1.5, .1, 'percent'], ['ggrain', 'Film grain', 0, 2, .1, 'percent'],
    ['weather', 'Weather', 0, 2, 1, ['Changing', 'Always clear', 'Always rain']], ['crowd', 'Animated crowd'], ['dmg', 'Damage numbers'], ['vig', 'Red edge when you are hit'], ['cross', 'Reticle']];
  const defaults = { gres: 1, gcap: 0, gfar: 1, ggrass: 1, gskill: 1, gshadow: 0, gcloud: 0, gsea: true, gmirror: true, grays: true, gao: true, gmist: true, gheat: true, gdof: true, ganti: true, gglow: 1, gink: 1, gbright: 1, gcon: 1, gsat: 1, gsharp: 0, gvig: 1, ggrain: 1 };
  const shadow = q => { const v = get('gshadow', 0); return SHADOW[v ? v - 1 : auto.shadow(q)]; };
  // cutback: how far the game has already gone back by itself because it lagged. From 2 on the sky is painted again, unless you asked for clouds.
  const cloud = (q, cutback = 0) => { const v = get('gcloud', 0); if (q === 0) return null; if (v) return CLOUD[Math.max(0, v - 1 - (v > 2 && cutback > 1 ? 1 : 0))]; return cutback > 2 ? null : CLOUD[auto.cloud(q)]; };
  const cap = () => [0, 30, 45, 60, 90, 120][get('gcap', 0)] || 0;
  return Object.freeze({ get, rows, defaults, shadow, cloud, cap, CLOUD, SHADOW });
})();
