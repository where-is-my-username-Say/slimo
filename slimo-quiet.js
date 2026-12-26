'use strict';
// Writing to the page costs time on a phone, even when nothing changes: every write makes the browser work out the styles again, and
// asking for the size of the window in the middle of a picture makes it lay out the whole page at once. Here a write of the value
// that is already there does nothing, and the size of the window is known until it changes. Loads before everything else of the game.
globalThis.SlimoQuiet = (() => {
  if (typeof window === 'undefined' || typeof HTMLElement === 'undefined') return null; const skipped = { n: 0 };
  const change = (proto, name, same, write) => { const d = Object.getOwnPropertyDescriptor(proto, name); if (!d?.set || !d.configurable) return; Object.defineProperty(proto, name, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { if (same.call(this, v, d)) { skipped.n++; return; } if (write?.call(this, v)) return; d.set.call(this, v); } }); };
  change(HTMLElement.prototype, 'hidden', function (v) { return typeof v === 'boolean' && this.hasAttribute('hidden') === v; });
  change(Element.prototype, 'className', function (v) { return this.getAttribute('class') === String(v); });
  change(HTMLElement.prototype, 'title', function (v) { return this.getAttribute('title') === String(v); });
  for (const C of ['HTMLButtonElement', 'HTMLInputElement', 'HTMLSelectElement']) if (typeof globalThis[C] === 'function') change(globalThis[C].prototype, 'disabled', function (v) { return typeof v === 'boolean' && this.hasAttribute('disabled') === v; });
  // One piece of text gets new letters instead of being thrown away and made again.
  change(Node.prototype, 'textContent', function (v) { if (this.nodeType !== 1) return false; const a = this.firstChild; return a ? a.nodeType === 3 && !a.nextSibling && a.data === String(v ?? '') : v === '' || v == null; }, function (v) { const a = this.nodeType === 1 && this.firstChild; if (!a || a.nodeType !== 3 || a.nextSibling || v === '' || v == null) return false; a.data = String(v); return true; });
  { const own = Element.prototype.setAttribute; Element.prototype.setAttribute = function (name, v) { if (this.getAttribute(name) === String(v)) { skipped.n++; return; } own.call(this, name, v); }; }
  const size = {}; for (const name of ['innerWidth', 'innerHeight']) { const d = Object.getOwnPropertyDescriptor(window, name); if (!d?.get || !d.configurable) continue; let known = 0, fresh = false; size[name] = () => { fresh = false; }; Object.defineProperty(window, name, { configurable: true, enumerable: true, set: d.set, get() { if (!fresh) { known = d.get.call(window); fresh = known > 0; } return known; } }); }
  const again = () => { for (const k in size) size[k](); }; for (const e of ['resize', 'orientationchange', 'pageshow', 'fullscreenchange', 'focus']) addEventListener(e, again, true); globalThis.visualViewport?.addEventListener('resize', again); document.addEventListener('fullscreenchange', again, true); document.addEventListener('visibilitychange', again, true);
  return { skipped, again };
})();
// How much of the far world a slow device draws. 0: all of it. The picture itself keeps its size and its lines; far things leave a little
// earlier and take simpler shapes. slimo-pace.js finds out that a device needs it, and it is remembered for the next start.
globalThis.SlimoLoad = (() => { const base = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 1 : 0; let level = base; /* phones begin one step down: next to them it can hardly be told apart */ try { level = Math.max(base, Math.min(1, (+localStorage.slimoLoad || 0) - 1)); } catch {} const K = [1, .8, .64]; return { get k() { return K[level] * (globalThis.SlimoGfx?.get('gfar', 1) ?? 1); }, get level() { return level; }, more() { if (level > 1) return false; level++; try { localStorage.slimoLoad = level; } catch {} return true; }, reset() { level = base; try { delete localStorage.slimoLoad; } catch {} } }; })();
