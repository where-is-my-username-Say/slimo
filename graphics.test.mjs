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
  assert.match(g, /if \(!gl2 \|\| settings\.quality === 0\) \{ mirrorOn\.value = 0; if \(options\.meadow\) weather\(false, false\); if \(options\.sky\?\.vol\) options\.sky\.vol\.value = 0; globalThis\.SlimoScope\?\.render\(renderer, scene, camera, options\); sunLighting\.render/);
  assert.match(g, /if \(cutback < 3\) \{ cutback\+\+; return true; \}/);
  assert.match(read('slimo-game.js'), /SlimoGraphics\.ease\(what\)/);
});
test('every arena has a colour grade and an exposure', () => {
  const g = read('slimo-graphics.js'), ids = ['meadow', 'rome', 'candy', 'frost', 'volcano', 'midnight'];
  const grades = g.slice(g.indexOf('const grades = {'), g.indexOf('let name = ')), exposure = g.match(/toneMappingExposure = \{([^}]+)\}/)[1];
  for (const id of ids) { assert.match(grades, new RegExp('\\b' + id + ': \\[')); assert.match(exposure, new RegExp('\\b' + id + ': \\.')); }
});

test('the goo code ends with a line break, so friends in the world are drawn', () => {
  const game = readFileSync(new URL('./slimo-game.js', import.meta.url), 'utf8'), body = game.slice(game.indexOf('const gooLook = `'), game.indexOf('function addGelScattering'));
  assert.match(body, /\}\n`;/);
});

test('trees stand exactly where the world puts them, and shadows, trees and graphics load in order', () => {
  const html = read('index.html'), at = f => html.indexOf('"./' + f), trees = read('slimo-trees.js'), shadows = read('slimo-shadows.js');
  for (const [a, b] of [['slimo-game.js', 'slimo-trees.js'], ['slimo-trees.js', 'slimo-shadows.js'], ['slimo-shadows.js', 'slimo-graphics.js']]) assert.ok(at(a) > 0 && at(a) < at(b), a);
  assert.match(trees, /for \(const \[i, t\] of WORLD\.trees\.entries\(\)\)/); assert.match(trees, /plant\(kind, t\.x, t\.z, t\.s/);
  assert.match(shadows, /blitFramebuffer/); assert.match(shadows, /finally \{ renderer\.clear = clear; \}/);
  assert.match(read('slimo-game.js'), /shadowMap\.enabled = sun\.castShadow = wantShadow > 0/);
});
test('the sky closes without a seam: every layer of cloud noise repeats a whole number of times', () => {
  const sky = read('slimo-game.js').match(/float fb\(vec2 p\)\{return ([^}]+)\}/)[1]; const layers = [...sky.matchAll(/n\(p(?:\*(\d+)\.\+vec2\(0\.,[\d.]+\))?,(\d+)\.\)/g)]; assert.equal(layers.length, 4); for (const [, times = 1, period] of layers) assert.equal(Number(period), 22 * Number(times));
});
test('the first frame waits for every script, and one bad frame cannot stop the game', () => {
  const game = read('slimo-game.js'); assert.doesNotMatch(game, /requestAnimationFrame\(frame\)/);
  assert.match(game, /readyState === 'loading'\) addEventListener\('DOMContentLoaded'/); assert.match(game, /try \{ frame\(now\); \} catch/);
});
test('the cartoon light really lands in the shader code of this Three.js, and grass takes no ink', async () => {
  const vm = await import('node:vm'), g = read('slimo-graphics.js'), c = vm.createContext({ console }); vm.runInContext(read('three-r128.min.js'), c); const from = g.indexOf("const chunk = T.ShaderChunk"), to = g.indexOf('function patch(mat, key, change)'), block = '{' + g.slice(from, g.lastIndexOf('}', to) + 1);
  vm.runInContext('var T=THREE;' + block, c); const light = vm.runInContext('T.ShaderChunk.lights_physical_pars_fragment', c), begin = vm.runInContext('T.ShaderChunk.lights_fragment_begin', c);
  assert.match(light, /float celStep/); assert.match(light, /dotNL = celStep\(/); assert.match(begin, /smoothstep\( \.25, \.75, getShadow\( directionalShadowMap/);
  assert.match(vm.runInContext('T.ShaderLib.lambert.fragmentShader', c), /indirectDiffuse \*= mix\( vec3\([^)]*\), vec3\( 1\. \), sunny \)/); assert.match(vm.runInContext('T.ShaderChunk.lights_fragment_end', c), /celShade/);
  assert.match(read('slimo-ground.js'), /diffuseColor\.a=0\.;/); assert.match(g, /if\(ink>0\.\)\{float k=line\(uv\)\*ink;/); assert.ok(g.indexOf('l+=r*r*use.y') < g.indexOf('float k=line(uv)*ink'), 'ink is drawn after the sun rays');
});
test('every new effect file loads in order', () => { const html = read('index.html'), at = f => html.indexOf('"./' + f); for (const [a, b] of [['slimo-graphics.js', 'slimo-talk.js'], ['slimo-talk.js', 'slimo-nature.js'], ['slimo-nature.js', 'slimo-soundscape.js'], ['slimo-legend-ui.js', 'slimo-secrets-ui.js'], ['slimo-legend.js', 'slimo-secrets.js'], ['slimo-secrets.js', 'slimo-realm.js']]) assert.ok(at(a) > 0 && at(a) < at(b), a + ' ' + b); });
test('the distance picture is always read at full precision, or phones draw false lines across the ground', () => {
  for (const f of ['slimo-graphics.js', 'slimo-sunlight.js']) { const code = read(f); assert.match(code, /uniform highp sampler2D \w*[dD]epth;/); for (const [line, precise] of code.matchAll(/uniform (highp |)sampler2D [^;]*[dD]epth[^;]*;/g)) assert.equal(precise, 'highp ', f + ': ' + line); }
});
