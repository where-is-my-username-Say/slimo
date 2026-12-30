'use strict';
// How monsters get about. Each kind has one of nine ways: hop, walk, trot, stomp, scuttle, slither, wheel, fly, glide. The feet
// follow the ground that was really covered, so nothing slides or paddles on the spot, and big ones take long slow steps.
// Pure numbers, no drawing and no rules: slimo-land-view.js puts them on the bodies. Loads before it. gait.test.mjs tests it.
globalThis.SlimoGait = (() => {
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, A = Math.abs, clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (rate, dt) => 1 - Math.exp(-rate * dt);
  const WAYS = {
    hop: 'vodyan idolito tumbler totemo kasa mirrorling honeyblob sprout shroom puff hopper frog bubbler geode imp pumpkin golden sludge raid bloat gulper gumdrop chocobunny toffeetoad jarling anchorite popper cupcaptain mimic teacup jackbox puffer bellows prickle target',
    walk: 'frost-soldier frost-officer maestro skeleton bandit archer soldier guard smith cultist apprentice nutling druid penguin bomber medic pikeman tombguard glassknight heron mummy brigand commander paladin elf champion carpet sunpriest canedancer silentmime balloonist stiltwalker dancebear ringmaster windup magnetron parasol featherdiva kitefox octodrum weathercock ratling ratking pepperling mortar saffrona ragcrow barnaclad bellbuoy netter bottler kegger saltgolem saltstilt pankeeper geyserling beeguard waxling beekeeper honeybear cactling lassoer dynamole sunrooster bamboobear koiknight mantisaint mudhippo moundling meerscout cloudherd ostrikick baobub frogpriest vinemonkey pitcherpot trapblock mossgiant templemouth driftman longarm waitguard starknight',
    trot: 'fernback oldcanopy cliffram cometfox firstdragon drumhorn voltzebra stormtusk jaguard echoyote inkfox shrineback crystalstag camelo keelhound thorn boar mammoth wardog hound blinker strider cottonsheep cloudram rat', stomp: 'zimovey domna leshak wavemaker lastgiant golem brute yeti warlord furnace glassman pistonpal gummygiant clocktitan butcher',
    scuttle: 'plankcrab stingtail nutbeetle fleeteater grandboil crab crawler ladybug scarab fusecrab skitter pincer repairspider mole', slither: 'skypuddle bigbaby snapdragon cinnasnake snail abomination lurker riftworm sandworm sockeel dunefin', wheel: 'cogling donutter tinduck urchin kettler cuckoo',
    fly: 'stormgull lampmoth galewing toucannon vulturo origami bumblebomb gullrobber bat bee drone owl ashhawk paperace starmoth stormbird', glide: 'skyjelly paperlamp paperdragon dustdevil whitequeen hivequeen teapotter figurehead wisp idol prism cinder ghost jelly skull armor necromancer mage shaman stareye jellybell seaknight lanternfish lostghost tesla puffling'
  };
  const way = Object.create(null); for (const [w, list] of Object.entries(WAYS)) for (const k of list.split(' ')) way[k] = w;
  // Metres covered in one full round (left and right), for a monster of size 1, and the quickest and slowest round a second.
  const STRIDE = { hop: 2.5, walk: 1.75, trot: 2.3, stomp: 2.6, scuttle: 1.15, slither: 1.9, wheel: 1.6, fly: 3, glide: 3 }, FAST = { hop: 2.6, walk: 2.9, trot: 3, stomp: 1.9, scuttle: 4.4, slither: 2.4, wheel: 3, fly: 2, glide: 2 };
  const of = kind => way[kind] || 'hop';
  // Once a frame. moved: how far it got, turned: by how much it turned. Keeps its memory in m.
  function step(m, moved, turned, dt) {
    if (!(dt > 0)) return; const w = of(m.kind), v = Math.min(14, moved / dt), sp = m.sp ?? 0, next = sp + (v - sp) * near(10, dt); m.push = (m.push ?? 0) + (clamp((next - sp) / dt, -30, 30) - (m.push ?? 0)) * near(7, dt); m.sp = next; m.spin = (m.spin ?? 0) + (clamp(turned / dt, -7, 7) - (m.spin ?? 0)) * near(7, dt);
    m.go = (m.go ?? 0) + (clamp((next - .15) / .9, 0, 1) - (m.go ?? 0)) * near(9, dt);
    if (m.pace === undefined) m.pace = (m.id * 1.7) % Math.PI;
    if (next > .25) m.pace += TAU * clamp(next / (STRIDE[w] * (m.size || 1)), .55, FAST[w]) * dt;
    else { const rest = w === 'hop' ? TAU : Math.PI, to = Math.ceil(m.pace / rest - .2) * rest; m.pace += (to - m.pace) * near(8, dt); } // Finishes the step it is in, then stands.
  }
  // Where in one hop: on the ground and gathering, or in the air. 0 to 1.
  const DOWN = .34, air = u => u < DOWN ? 0 : (f => 4 * f * (1 - f))((u - DOWN) / (1 - DOWN));
  // The whole body: up, leaning forward, to the side, turned, taller, wider. foot: which step it is in, to hear and see it land.
  function pose(kind, m, t, calm) {
    const w = of(kind), g = (m.go ?? 0) * (calm ? .35 : 1), p = m.pace ?? 0, s = S(p), size = m.size || 1, o = { y: 0, pitch: 0, roll: 0, yaw: 0, tall: 1, wide: 1, foot: 0, way: w }, bank = clamp(m.spin ?? 0, -5, 5), push = clamp(m.push ?? 0, -16, 16);
    if (w === 'hop') { const u = (p / TAU) % 1, up = air(u), low = u < DOWN ? S(u / DOWN * Math.PI) : 0, take = Math.exp(-(((u - DOWN - .05) / .1) ** 2)), reach = Math.exp(-(((u - .95) / .08) ** 2)); o.y = up * .42 * g; o.tall = 1 + g * (.15 * take + .09 * reach - .2 * low); o.wide = 1 - g * (.08 * take + .05 * reach - .13 * low); o.pitch = g * (u < DOWN ? .1 * low : .13 * S((u - DOWN) / (1 - DOWN) * TAU + Math.PI)); o.roll = g * S(p * .5) * .05 * up; o.foot = Math.floor(p / TAU + .02); }
    else if (w === 'walk') { o.y = g * .075 * (1 - A(C(p)) ** 1.5); o.roll = g * s * .075; o.yaw = g * s * -.1; o.pitch = g * .09; o.tall = 1 - g * .035 * A(C(p)) ** 4; o.foot = Math.floor(p / Math.PI); }
    else if (w === 'trot') { o.y = g * .11 * A(s); o.pitch = g * (.03 + S(p * 2 + .6) * .055); o.roll = g * s * .025; o.tall = 1 + g * .04 * (A(s) - .5); o.foot = Math.floor(p / Math.PI); }
    else if (w === 'stomp') { const land = (p / Math.PI) % 1, hit = Math.exp(-land * 7); o.y = g * .12 * S(land * Math.PI) ** .8; o.roll = g * s * .1; o.yaw = g * s * -.12; o.pitch = g * (.06 + hit * .05); o.tall = 1 - g * hit * .075; o.wide = 1 + g * hit * .045; o.foot = Math.floor(p / Math.PI); }
    else if (w === 'scuttle') { o.y = g * .035 * A(S(p * 2)); o.roll = g * S(p * 2) * .04; o.yaw = g * s * .07; o.foot = Math.floor(p / Math.PI); }
    else if (w === 'slither') { o.yaw = g * s * .16; o.roll = g * s * -.06; o.pitch = g * .03; o.tall = 1 + g * C(p * 2) * .025; o.wide = 1 - g * C(p * 2) * .02; }
    else if (w === 'wheel') { o.y = g * .025 * A(S(p * 3)); o.roll = g * S(p * 2) * .02; o.pitch = g * .05; }
    else if (w === 'fly') { o.pitch = g * .2 + S(t * 2.2 + m.id) * .02; o.roll = -bank * .13; o.y = S(t * 2.6 + m.id * 2) * .05; }
    else { o.pitch = g * .16; o.roll = -bank * .1 + S(t * 1.3 + m.id) * .025; o.y = S(t * 1.7 + m.id) * .03; }
    if (w !== 'fly' && w !== 'glide') o.roll -= bank * .028 * Math.min(1, g + .15); o.pitch += calm ? 0 : push * .006; // It leans into a start, a stop and a bend.
    o.pitch = clamp(o.pitch, -.32, .4); o.roll = clamp(o.roll, -.42, .42); o.y *= size; return o;
  }
  return Object.freeze({ of, step, pose, WAYS, way: { ...way } });
})();
