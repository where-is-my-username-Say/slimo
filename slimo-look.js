'use strict';
// Colour themes for every menu and panel, taken from Tracky (themes.js there). The styles stay as they are: three families of colour in them,
// dark plates, ivory words and brass, are swapped for the theme's own. Health, rarity, coins and warnings keep their colours.
globalThis.SlimoLook = (() => {
  // name, darkest plate, lighter plate, words, what matters, its darker end
  const THEMES = [
    ['Slimo gold', '#131d20', '#263940', '#f8f3e7', '#e2b866', '#b98a3a'],
    ['Muscat night', '#111a18', '#1b2724', '#f3f1ec', '#4fd1a5', '#2f9c79'],
    ['Electric violet', '#18181c', '#2c2c38', '#f5f1ff', '#b59aff', '#723bfa'],
    ['Violet and lime', '#18181c', '#2b2540', '#f5f1ff', '#b9f500', '#86b300'],
    ['Obsidian ice', '#111217', '#20232b', '#dfe5eb', '#dfe5eb', '#98a3b0'],
    ['Obsidian racing', '#111217', '#20232b', '#dfe5eb', '#ff8794', '#ef233c'],
    ['Amethyst night', '#0d0b14', '#1e1829', '#f4f2fa', '#b8afcc', '#8a74c0'],
    ['Midnight navy', '#111522', '#1e263b', '#dce3ef', '#98a9c4', '#5b86dc'],
    ['Forest oasis', '#17251f', '#344b3a', '#f1ebdd', '#d6c99a', '#a6a078'],
    ['Mocha rose', '#211b1a', '#382a28', '#e8d8ce', '#c1a094', '#916b60'],
    ['Burgundy bloom', '#1d1015', '#421b29', '#f1dde0', '#d28b96', '#a64c61']
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  // Which family a colour belongs to, and how far along it is. null: not ours to change.
  function family(r, g, b) {
    const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 510, hue = !d ? 200 : (hi === r ? (g - b) / d + (g < b ? 6 : 0) : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    if (hi > 8 && hi < 74 && d < 30 && (d < 9 || hue > 150 && hue < 250)) return ['plate', Math.min(1, Math.max(0, (l - .085) / .13))];
    if (hue > 33 && hue < 49 && l > .8 && d < 42 || hue > 33 && hue < 49 && hi > 180 && d < 42) return ['words', hi / 250];
    if (hue > 33 && hue < 46 && d > 70 && hi > 170 && l < .84) return ['brass', Math.min(1, Math.max(0, (l - .48) / .32))];
    return null;
  }
  function turn(theme, r, g, b) {
    const f = family(r, g, b); if (!f) return null; const [, a, c, w, m, e] = theme, k = f[1];
    return f[0] === 'plate' ? mix(rgb(a), rgb(c), k) : f[0] === 'words' ? mix(rgb(a), rgb(w), Math.min(1, k)) : k > .6 ? mix(rgb(m), [255, 255, 255], (k - .6) * .5) : mix(rgb(e), rgb(m), k / .6);
  }
  const hex = c => c.map(v => v.toString(16).padStart(2, '0')).join('');
  // A piece of style with its colours swapped: #rrggbb(aa), rgb(a) as the browser writes it, and %23rrggbb inside drawn frames.
  const recolour = (text, theme) => text.replace(/(#|%23)([\da-f]{6})([\da-f]{2})?(?![\da-f])/gi, (all, mark, c, a = '') => { const t = turn(theme, ...rgb('#' + c)); return t ? mark + hex(t) + a : all; })
    .replace(/rgba?\((\d+), (\d+), (\d+)(, [\d.]+)?\)/g, (all, r, g, b, a) => { const t = turn(theme, +r, +g, +b); return t ? `rgb${a ? 'a' : ''}(${t.join(', ')}${a || ''})` : all; });

  const first = new Map(); let now = 0;
  function paint(at, sheets = document.styleSheets) {
    const theme = THEMES[at], walk = rules => { for (const rule of rules) { if (rule.cssRules?.length) walk(rule.cssRules); const s = rule.style; if (!s || rule.type !== 1 || /coin/i.test(rule.selectorText)) continue; if (!first.has(rule)) { if (!at) continue; const t = s.cssText; if (recolour(t, THEMES[1]) === t) continue; first.set(rule, t); } s.cssText = at ? recolour(first.get(rule), theme) : first.get(rule); } };
    for (const sheet of sheets) { let rules = null; try { rules = sheet.cssRules; } catch { continue; /* A sheet from elsewhere may not be read. */ } walk(rules); }
    document.documentElement.dataset.look = at; now = at;
  }
  function set(at) { at = THEMES[at] ? at : 0; if (at === now) return; // One soft fade of the whole picture, as in Tracky.
    if (settings.reduced || !document.startViewTransition || document.hidden) return paint(at); const v = document.startViewTransition(() => paint(at)); for (const p of [v.ready, v.finished, v.updateCallbackDone]) p.catch(() => {}); }
  if (globalThis.document?.styleSheets && settings.look) paint(THEMES[settings.look] ? settings.look : 0);
  // Some parts of the game bring their own styles when they are first needed.
  if (globalThis.document?.head && globalThis.MutationObserver) new MutationObserver(list => { if (now) for (const m of list) for (const e of m.addedNodes) if (e.sheet) paint(now, [e.sheet]); }).observe(document.head, { childList: true });
  return { THEMES, family, recolour, set, paint, get now() { return now; } };
})();
