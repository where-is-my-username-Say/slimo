# How Slimo fits together

One page. `README.md` says what each file does, `PLAN.md` what is done and what comes next.

**The rule for every system:** the rules are one file that runs in the browser and in tests (`slimo-x.js`), the pictures are another (`slimo-x-ui.js`), the way its bodies move is a third (`slimo-x-moves.js`), and the bodies come from `sculpt/make-x.mjs`. Rules never draw.

| Part | Where |
| --- | --- |
| World, ground, what is solid | `slimo-world.js`, `slimo-hills.js`, one file for each island and region |
| The host's world, step by step | `slimo-realm.js`; every system adds itself with `extend(Realm)`; the chain is at the bottom of that file |
| Slapping and moving | `slimo-combat-core.js`, `slimo-air-combat.js`, `slimo-bigslap.js` |
| Story and films | `slimo-story.js`, `slimo-tale.js`, `slimo-cinema.js`, `slimo-*-films.js` |
| Beginning and chase | `slimo-chase.js`, `slimo-hints.js`, `slimo-front.js` |
| Things that break | `slimo-smash.js` |
| First boss, bosses, bosses again | `slimo-cheese.js`, `slimo-boss.js`, `slimo-farboss.js`, `slimo-deeds.js` |
| Pip | `slimo-chick.js` |
| Yard and lost chickens | `slimo-coop.js` |
| World events, secrets, Egg Ball | `slimo-happen.js`, `slimo-finds.js`, `slimo-eggball.js` |
| Friends | `slimo-party.js`, `slimo-realm-net.js`, `slimo-world-relay.js` (Cloudflare) |
| Journal and titles | `slimo-deeds.js` |
| Moments and photos | `slimo-moments.js`, `slimo-photo.js` |
| Counting without names | `slimo-count.js`, `accounts.mjs`, `numbers.html` |
| Save | `slimo-solo.js` cleans every field when it is read; `accounts.mjs` keeps the same save online |
| Picture | `slimo-graphics.js`, `slimo-sunlight.js`, `slimo-hide.js` and `slimo-cull.js` (what is not seen is not drawn) |

**Saves.** There is no version step. Every field has a `clean` function that turns anything, also an old or broken save, into something valid, and a new field starts empty. So an old save never has to be changed. A new field needs: its rules file loaded before `slimo-solo.js` and imported in `accounts.mjs`, and a name nobody uses (`account-save.test.mjs`).

**Rewards** are given by the host's world or by the rules file, once, and noted in the save before they are shown.

**Speed.** Nothing may ask the page for a size in the middle of a frame (`innerWidth`, `clientWidth`, `getBoundingClientRect`): the browser lays out everything again. Use `SlimoPane.w` and `.h`, or a `ResizeObserver`. Measure with the profiler before and after.
