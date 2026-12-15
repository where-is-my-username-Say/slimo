import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('the renderer loads after the scenery it upgrades and the game can run without it', () => {
  const html = read('index.html'), game = read('slimo-game.js');
  for (const f of ['slimo-game.js', 'slimo-arenas.js', 'slimo-wardrobe.js']) assert.ok(html.indexOf('./' + f) < html.indexOf('./slimo-graphics.js'), f);
  assert.match(game, /typeof SlimoGraphics === 'object' \? SlimoGraphics : sunLighting/);
});
test('low quality and old browsers skip the image passes, and slow devices can step down twice', () => {
  const g = read('slimo-graphics.js');
  assert.match(g, /if \(!gl2 \|\| settings\.quality === 0\) \{ mirrorOn\.value = 0; sunLighting\.render/);
  assert.match(g, /if \(cutback < 2\) \{ cutback\+\+; return true; \}/);
  assert.match(read('slimo-game.js'), /SlimoGraphics\.ease\(\)/);
});
test('every arena has a colour grade and an exposure', () => {
  const g = read('slimo-graphics.js'), ids = ['meadow', 'rome', 'candy', 'frost', 'volcano', 'midnight'];
  const grades = g.slice(g.indexOf('const grades = {'), g.indexOf('let name = ')), exposure = g.match(/toneMappingExposure = \{([^}]+)\}/)[1];
  for (const id of ids) { assert.match(grades, new RegExp('\\b' + id + ': \\[')); assert.match(exposure, new RegExp('\\b' + id + ': \\.')); }
});
