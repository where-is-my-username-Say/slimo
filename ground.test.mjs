import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), code = read('slimo-ground.js');
const c = vm.createContext({ console, setTimeout, performance }); vm.runInContext(read('three-r128.min.js') + ';var T=THREE;', c);
vm.runInContext(read('slimo-isles.js') + read('slimo-world.js') + '\n;globalThis.W=typeof WORLD!=="undefined"?WORLD:SlimoWorld;', c); vm.runInContext(code + ';globalThis.SG=SlimoGround;', c);
vm.runInContext(`
  globalThis.made = 0; const renderer = { domElement: {}, capabilities: { getMaxAnisotropy: () => 4 }, shadowMap: { autoUpdate: true }, getRenderTarget: () => null, setRenderTarget() {}, render() { made++; } };
  const root = new T.Group(), picture = new T.Texture(), floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshStandardMaterial()), sun = new T.DirectionalLight(); sun.position.set(-17, 25, -22);
  for (const kind of ['land', 'town', 'road']) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: picture, transparent: true })); m.material.userData.ground = kind; m.name = kind; root.add(m); }
  const old = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial()); old.userData.tuft = true; root.add(old);
  const patched = []; const patch = (mat, key, change) => { patched.push({ key, change }); mat.key = key; return mat; };
  const seeded = v => () => { v = (Math.imul(v, 1664525) + 1013904223) >>> 0; return v / 4294967296; };
  const t0 = performance.now(); globalThis.field = SG.create({ T, renderer, world: W, root, floor, patch, seeded, wind: { value: new T.Vector2(1, 0) }, time: { value: 0 }, coarse: true, sun, ring: { x: 0, z: 0, radius: 8.8 } }); globalThis.took = performance.now() - t0;
  Object.assign(globalThis, { root, floor, old, patched });
  globalThis.look = (x, z, tx, tz, q = 2, ease = 0) => { const cam = new T.PerspectiveCamera(55, 2.2, .13, 720); cam.position.set(x, 3.2, z); cam.lookAt(tx, 1, tz); field.update(cam, q, ease, false); return { ...field.stats, sets: field.rings.map(m => [...m.geometry.attributes.tile.array.slice(0, m.geometry.instanceCount * 3)]) }; };`, c);
const look = (...a) => vm.runInContext(`look(${a.join(',')})`, c);

test('there is one solid ground: the painted lands move onto the floor and the second layer is gone', () => {
  assert.equal(vm.runInContext("root.children.find(o => o.name === 'land').visible", c), false); assert.equal(vm.runInContext('floor.material.isMeshLambertMaterial && !floor.material.transparent && !!floor.material.map', c), true);
  assert.deepEqual([...vm.runInContext("patched.map(p => p.key)", c)].sort(), ['blades', 'ground land', 'ground road', 'ground town']); assert.equal(vm.runInContext('made', c), 2, 'the surfaces and the paving are drawn once each');
});
test('every land has a surface, and the patches land in the shader of this Three.js', () => {
  assert.deepEqual(Object.keys(vm.runInContext('SG.MIX', c)).sort(), [...vm.runInContext('W.zones.map(z => z.id)', c)].sort());
  const out = vm.runInContext(`patched.map(p => { const s = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader }; p.change(s); return { key: p.key, v: s.vertexShader, f: s.fragmentShader, u: Object.keys(s.uniforms) }; })`, c);
  for (const s of out) { if (s.key === 'blades') { assert.match(s.v, /vec3 transformed=vec3/); assert.match(s.f, /vCol\*vBlade/); assert.match(s.f, /directDiffuse\*vBlade\.z/); } else { assert.match(s.v, /vAt=\(modelMatrix/); assert.match(s.f, /texture2D\(gfxSheet,q\)/); } }
  assert.doesNotMatch(code, /cameraPosition/, 'a Lambert material gets no cameraPosition from Three.js r128, so the grass brings its own eye');
});
test('grass tiles are drawn only in sight, near ones in full and never more than the buffers hold', () => {
  const a = look(20, 100, 40, 110), all = a.sets.flat(), n = a.tiles; assert.ok(n > 20 && n < 300, 'tiles ' + n); assert.ok(a.blades < 45000, 'blades ' + a.blades);
  for (let i = 0; i < all.length; i += 3) { const dx = all[i] - 20, dz = all[i + 1] - 100; assert.ok(dx * 20 + dz * 10 > -6 * 22.4, 'a tile behind the camera'); assert.ok(Math.hypot(dx, dz) < 40); }
  const far = i => Math.hypot(a.sets[0][i] - 20, a.sets[0][i + 1] - 100); for (let i = 3; i < a.sets[0].length; i += 3) assert.ok(far(i) >= far(i - 3) - 1e-6, 'near tiles come first');
});
test('Medium and tired devices draw less grass, and Low shows the old tufts instead', () => {
  const high = look(20, 100, 40, 110).blades, mid = look(20, 100, 40, 110, 1).blades, tired = look(20, 100, 40, 110, 1, 2).blades; assert.ok(mid < high * .75 && tired < mid * .7, [high, mid, tired].join());
  assert.equal(vm.runInContext('old.visible', c), false); look(20, 100, 40, 110, 0); assert.equal(vm.runInContext('old.visible && !field.group.visible', c), true);
});
test('the market square costs no grass at all nearby', () => { const a = look(0, 12, 0, 0); assert.equal(a.sets[0].length, 0); });
