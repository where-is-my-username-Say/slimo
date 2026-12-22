import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './slimo-bakery.js'; import './slimo-powers.js';
import './slimo-solo.js';
const P = globalThis.SlimoPowers, S = globalThis.SlimoSolo;
const read = name => readFileSync(new URL('./' + name, import.meta.url), 'utf8');
const engine = read('slimo-run.js'), game = read('slimo-game.js'), html = read('index.html');

test('every power and fusion is complete and wired into the engine', () => {
  assert.ok(P.ids.length >= 25 && P.fusionIds.length >= 10);
  for (const id of [...P.ids, ...P.fusionIds]) {
    const it = P.all[id];
    assert.equal(it.levels.length, 3, id);
    assert.ok(it.levels.every(l => l.text.length > 8 && l.text.length < 120), id + ' card text must fit a phone');
    assert.ok(new RegExp(`(L|has)\\('${id}'\\)`).test(engine), id + ' does nothing in slimo-run.js');
    assert.ok(new RegExp(`^  ${it.icon}: '`, 'm').test(game), id + ' icon');
  }
});
test('ranks never get weaker', () => {
  const better = { every: -1, per: -1, hp: 0, rate: -1, need: -1, fuse: 0 };
  for (const id of P.ids) for (const key of Object.keys(P.all[id].levels[0])) {
    if (key === 'text' || better[key] === 0) continue;
    const v = P.all[id].levels.map(l => l[key] * (better[key] || 1));
    assert.ok(v[1] >= v[0] && v[2] >= v[1], id + '.' + key);
  }
});
test('power names never collide with the online skill list', () => {
  const online = game.slice(game.indexOf('const skills = {'), game.indexOf('const passiveSkillIds'));
  for (const id of [...P.ids, ...P.fusionIds]) assert.ok(!new RegExp(`^  ${id}: skill\\(`, 'm').test(online), id);
});
test('a fusion needs both halves, then shows up at once', () => {
  for (const id of P.fusionIds) {
    const [a, b] = P.fusions[id].needs;
    assert.ok(!P.readyFusions({ [a]: 3 }).includes(id));
    assert.ok(P.readyFusions({ [a]: 1, [b]: 1 }).includes(id));
    assert.ok(P.offer({ [a]: 1, [b]: 1 }, 99).some(k => P.all[k].fusion));
    assert.ok(!P.readyFusions({ [a]: 1, [b]: 1, [id]: 1 }).includes(id));
  }
});
test('offers are three different, usable cards until the build is full', () => {
  const ranks = {};
  for (let n = 0; n < 200; n++) {
    const cards = P.offer(ranks, n * 7717 + 3); if (!cards.length) break;
    assert.equal(new Set(cards).size, cards.length);
    for (const c of cards) assert.ok((ranks[c] || 0) < (P.all[c].fusion ? 1 : 3));
    ranks[cards[n % cards.length]] = (ranks[cards[n % cards.length]] || 0) + 1;
  }
  assert.ok(P.ids.every(id => ranks[id] === 3) && P.fusionIds.every(id => ranks[id] === 1));
  assert.deepEqual(P.offer(ranks, 5), []);
});
test('any two elements react, whichever lands first', () => {
  for (const key of Object.keys(P.reactions)) { const [a, b] = key.split('+'); assert.equal(P.reactionFor(a, b), P.reactionFor(b, a)); assert.ok(P.reactionFor(a, b)); }
  assert.equal(P.reactionFor('Fire', 'Fire'), null);
});
test('opposition keeps growing: health, crowds, modifiers and boss attacks', () => {
  for (let w = 1; w < 40; w++) {
    const a = P.squad(w), b = P.squad(w + 1);
    assert.ok(b.hp > a.hp && b.damage > a.damage && b.cap >= a.cap && b.every <= a.every && a.cap <= 14);
    if (w % 5 && (w + 1) % 5) assert.ok(S.gauntletRival(w + 1, 4).hp > S.gauntletRival(w, 4).hp);
  }
  assert.deepEqual([1, 3, 8, 13, 20].map(w => P.elitesFor(w, 77).length), [0, 1, 2, 3, 4]);
  assert.equal(new Set(P.elitesFor(25, 9)).size, 4);
  assert.deepEqual([5, 10, 15, 20].map(w => S.gauntletRival(w, 3).powers.length), [1, 2, 3, 4]);
  assert.ok(P.roadSquad(0).cap === 0 && P.roadSquad(11).cap > 4);
  for (const id of Object.keys(P.roadElites)) assert.ok(S.rivalById[id]);
});
test('saved builds are cleaned and old perks are refunded', () => {
  assert.deepEqual(P.clean({ molten: 9, volcano: 3, power: 2, junk: 1 }, 400), { molten: 3, volcano: 1 });
  assert.deepEqual(P.clean({ molten: 3, power: 2 }, 400, ['power']), { power: 2, molten: 3 });
  assert.deepEqual(S.fitBuild({ power: 3, thunder: 2 }, 4, P.ids), { thunder: 2 });
});
test('the solo engine stays out of online fights', () => {
  assert.ok(html.indexOf('./slimo-powers.js') < html.indexOf('./slimo-game.js') && html.indexOf('./slimo-game.js') < html.indexOf('./slimo-run.js'));
  assert.ok(html.indexOf('./slimo-run.js') < html.indexOf('./slimo-run-view.js') && html.indexOf('./slimo-run-view.js') < html.indexOf('./slimo-solo-ui.js'));
  const ui = read('slimo-solo-ui.js');
  assert.match(ui, /pace: \(i, kind\) => mode === 'bot'/); assert.match(ui, /might: \(i, source\) => mode !== 'bot' \? 1/);
  for (const file of ['worker.js', 'slimo-meadow-combat.js', 'slimo-network.js']) assert.ok(!/SlimoRun|SlimoPowers/.test(read(file)), file);
});
