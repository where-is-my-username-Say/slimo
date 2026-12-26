import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8'), s = read('slimo-santa.js');
test('the film of the first flight has all its people, and ends by itself', () => {
  const cast = read('slimo-cinema.js').match(/santa: \[([^\]]+)\]/)[1].match(/[a-z-]+/g); for (const k of cast) assert.ok(existsSync(new URL('./models/' + k + '.bin', import.meta.url)), k);
  for (const k of s.matchAll(/'(santa[a-z-]*)'/g)) if (!['santafilm', 'santa-'].includes(k[1])) assert.ok(cast.includes(k[1]), k[1]); const TT = Object.fromEntries([...s.match(/TT = \{([^}]+)\}/)[1].matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]])), t = Object.values(TT); assert.deepEqual(t, [...t].sort((a, b) => a - b)); assert.match(s, /long: TT\.end/); assert.ok(TT.end < 60);
});
test('it plays once, only in the air, and never in the middle of a shot', () => { assert.match(s, /seen\('santafilm'\) \|\| CIN\.on\) return/); assert.match(s, /j\.phase !== 'fly'\) return/); assert.ok(s.indexOf("mark('santafilm')") < s.indexOf("CIN.play('santa')")); assert.match(s, /J\.hold\(\)/); });
test('the owner of the game has a jet at once, nobody else', () => { assert.match(s, /slimoAccount\?\.owner && !seen\('jetgift'\)/); assert.match(read('slimo-jet.js'), /h\.seen\.includes\('jetgift'\)/); });
test('V brings the jet to whoever has one, and the boat moves to G', () => { assert.match(read('slimo-jet-ui.js'), /'KeyV' && mineKey\(\)/); assert.match(read('slimo-sea-ui.js'), /'KeyV' \? globalThis\.SlimoJetUI\?\.mineKey\(\) : !globalThis\.SlimoJet\?\.owns/); });
