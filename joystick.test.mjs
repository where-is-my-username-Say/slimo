import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
test('the joystick is drawn with its middle under the thumb and starts at rest', () => {
  const g = read('./slimo-game.js'), down = g.slice(g.indexOf("zone.addEventListener('pointerdown'"), g.indexOf("zone.addEventListener('pointermove'"));
  assert.match(read('./slimo-pixel.css'), /#stick\{[^}]*margin:calc\(var\(--d,116\)\*-\.5px\) 0 0 calc\(var\(--d,116\)\*-\.5px\)/); assert.ok(down.includes("stick.style.left = x + 'px'") && down.includes("stick.style.top = y + 'px'"));
  assert.match(down, /stickCenter = settings\.floating \? \{ x: event\.clientX, y: event\.clientY \}/); assert.doesNotMatch(down, /stick\.style\.left = ''/);
});
