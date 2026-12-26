'use strict';
// Keeps the game smooth. It watches how long the pictures take, and when they take too long the world is drawn a little smaller
// and made sharp again on the way to the screen. It only keeps a step that helped: a phone that waits for something else
// gets its sharp picture back, and draws less of the far world instead. With time to spare the picture grows again. Rules only; pace.test.mjs tests it.
globalThis.SlimoPace = (() => {
  function make({ least = .6, start = 1, slow = 19.2, good = 17.6 } = {}) {
    const s = { scale: Math.min(1, Math.max(least, start)), top: 1, calm: 0, rest: 0, from: 0, was: 0, up: 0, ease: false, cpu: 0 }; let list = [], sum = 0;
    const reset = scale => { Object.assign(s, { scale: Math.min(1, Math.max(least, scale ?? 1)), top: 1, calm: 0, rest: 0, from: 0, was: 0, up: 0, ease: false, cpu: 0 }); list = []; sum = 0; };
    // One picture took ms. Returns true when the size changes. s.ease says what else to try when size alone does not help: 'world' or 'picture'.
    function sample(ms) {
      if (!(ms > 0) || ms > 250) { list = []; sum = 0; return false; } list.push(ms); sum += ms; if (sum < 1000 || list.length < 12) return false;
      const mid = list.slice().sort((a, b) => a - b)[list.length >> 1], secs = sum / 1000, before = s.scale; list = []; sum = 0; s.ease = false; s.rest = Math.max(0, s.rest - secs);
      if (s.from) { // Steps down were tried. Did they help?
        if (mid < s.was * .93) { if (mid <= slow) { s.top = Math.min(1, s.scale + .06); s.from = 0; s.calm = 0; } else { s.was = mid; s.from = s.scale; s.scale = Math.max(least, s.scale * .86); if (s.scale === before) s.from = 0; } }
        else if (s.scale > least + .001 && s.scale > s.from * .75) s.scale = Math.max(least, s.scale * .86); else { s.scale = s.from; s.from = 0; s.rest = 6; s.cpu = 2; s.ease = 'world'; } // Nothing gained: give the sharpness back. What is drawn costs the time, not how large.
      } else if (mid > slow && s.up > 0) { s.scale = s.top = s.up; s.up = 0; s.calm = -60; } // One step up was too much: back, and wait longer.
      else if (mid > slow) { s.calm = 0; if (!s.rest) { if (s.cpu) { s.cpu--; s.rest = s.cpu ? 6 : 45; s.ease = 'world'; } else if (s.scale > least + .001) { s.from = s.scale; s.was = mid; s.scale = Math.max(least, s.scale * .86); } else { s.ease = 'picture'; s.rest = 12; } } }
      else if (mid < good && s.scale < s.top - .001) { if (++s.calm >= 8) { s.calm = 0; s.up = s.scale; s.scale = Math.min(s.top, s.scale + .06); } else if (s.calm > 2) s.up = 0; } else if (mid < good && s.top < 1 && ++s.calm > 60) { s.top = Math.min(1, s.top + .12); s.calm = 0; }
      return Math.abs(s.scale - before) > .001;
    }
    return { sample, reset, get scale() { return s.scale; }, get ease() { return s.ease; }, state: s };
  }
  return Object.freeze({ make });
})();
