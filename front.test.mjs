// The front door: the link that is shared, the menu, invitations by link.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), html = read('index.html'), front = read('slimo-front.js');
test('a shared link shows a title, a sentence and a picture that exists', () => {
  assert.match(html, /<title>Slimo: Save your chicken!<\/title>/); for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) assert.match(html, new RegExp(`property="${p}" content="[^"]{8,}"`)); assert.doesNotMatch(html, /Circuit/i);
  const b = readFileSync(new URL('./share.jpg', import.meta.url)); assert.ok(b[0] === 0xff && b[1] === 0xd8 && statSync(new URL('./share.jpg', import.meta.url)).size < 300000);
});
test('an invitation finds its code in a link and only there', () => {
  const src = front.match(/const codeIn = [^\n]*/)[0], codeIn = Function('clean', src.replace('const codeIn =', 'return').replace(/;\s*$/, ''))(s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
  assert.equal(codeIn('https://slimo-ten.vercel.app/#w=abcde'), 'ABCDE'); assert.equal(codeIn('#w=K7QXM'), 'K7QXM'); for (const no of ['', '#room=rome-abcdef', '#w=ab', 'ABCDE', null]) assert.equal(codeIn(no), '');
});
test('every button of the menu is there, and nothing else leads the way', () => {
  for (const id of ['goWorld', 'goFriends', 'friendInvite', 'joinWorldForm', 'worldCode', 'goRoad', 'goGauntlet', 'goOnline', 'practiceSetup', 'goWardrobe', 'goQuests', 'goMore', 'homeHook']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('slimo-land.js') < html.indexOf('slimo-front.js'));
  assert.match(read('slimo-story-ui.js'), /!seen\('films'\) && globalThis\.SlimoRealmNet\.room/); // In a friend's world the first film waits for your own.
});
