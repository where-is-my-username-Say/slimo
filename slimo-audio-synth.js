'use strict';

// Original Slimo cues, synthesized locally. No audio service, download or key.
// Short envelopes and conservative peaks leave headroom for layered impacts.
const SlimoAudioSynth = (() => {
  const note = (hz, duration, delay = 0, end = hz, gain = .35, noise = 0) =>
    ({ hz, duration, delay, end, gain, noise });
  // For richer sounds: saw 0..1 adds bite, low is a filter in Hz, growl shakes the volume (Hz), vib the pitch, hold keeps it loud.
  const rich = (hz, duration, delay, end, gain, noise, more) => ({ ...note(hz, duration, delay, end, gain, noise), ...more });
  const definitions = {
    jump: [note(175, .20, 0, 490, .40), note(85, .12, 0, 58, .20, .20)],
    chargeSpit: [note(180, .35, 0, 660, .25, .06)],
    chargeNova: [note(90, .55, 0, 390, .32), note(185, .55, 0, 780, .15)],
    charged: [note(660, .12), note(990, .20, .10, 1100, .25)],
    ready: [note(392, .13), note(523.25, .13, .10), note(783.99, .26, .20)],
    victory: [note(392, .16), note(523.25, .16, .13), note(659.25, .16, .26), note(783.99, .38, .39)],
    defeat: [note(330, .20, 0, 294), note(261.63, .22, .17, 220), note(196, .36, .36, 147, .30)],
    draw: [note(392, .18), note(392, .18, .22)],
    lowHealth: [note(130, .12, 0, 98, .25), note(130, .12, .18, 98, .21)],
    heal: [note(420, .16, 0, 650, .28), note(650, .22, .11, 900, .22)],
    ui: [note(550, .065, 0, 780, .22)],
    back: [note(440, .09, 0, 290, .18)],
    spawn: [note(220, .32, 0, 660, .28), note(440, .26, .11, 880, .18)],
    combo: [note(210, .16, 0, 65, .38, .25), note(780, .10, .04, 1100, .15)],
    squeak: [note(1500, .09, 0, 2300, .30), note(2100, .08, .08, 1300, .25)],
    bonk: [note(430, .17, 0, 170, .50, .08), note(860, .08, 0, 400, .20)],
    low: [note(72, .55, 0, 50, .50), note(108, .30, 0, 70, .20)],
    bite: [note(300, .07, 0, 120, .30, .6)],
    slap: [note(270, .12, 0, 105, .25, .7)],
    smack: [note(140, .15, 0, 42, .50, .60)],
    spit: [note(210, .16, 0, 115, .35, .30)],
    splat: [note(125, .20, 0, 48, .40, .65)],
    dash: [note(480, .15, 0, 140, .25, .7)],
    perfect: [note(660, .13), note(990, .20, .07, 1320, .25)],
    nova: [note(100, .46, 0, 32, .50, .55), note(220, .30, 0, 60, .18)],
    ko: [note(155, .40, 0, 38, .50, .45)],
    bounce: [note(125, .15, 0, 48, .35, .25)],
    upgrade: [note(440, .12), note(660, .12, .09), note(880, .25, .18)],
    start: [note(330, .12), note(440, .12, .09), note(660, .24, .18)],
    tick: [note(630, .07, 0, 480, .24)],
    // Solo powers.
    zap: [note(1500, .09, 0, 320, .22, .45), note(95, .14, .02, 60, .24, .5)],
    boom: [note(92, .42, 0, 30, .52, .5), note(48, .34, .03, 32, .3)],
    freeze: [note(1250, .12, 0, 1750, .16), note(1880, .18, .05, 2250, .13), note(2500, .16, .1, 2600, .08)],
    pop: [note(260, .09, 0, 620, .28, .2), note(140, .1, .03, 70, .2, .6)],
    bell: [note(392, 2.6, 0, 390, .3), note(784, 1.8, 0, 782, .16), note(940.8, 1.3, 0, 940, .12), note(1176, .9, 0, 1176, .08), note(1960, .35, 0, 1960, .05)],
    beep: [rich(1174.66, .085, 0, 1174.66, .34, 0, { saw: .4, low: 4200, hold: 1 }), note(2349.3, .07, 0, 2349.3, .07)],
    ping: [note(980, .08, 0, 1380, .17)],
    spike: [note(150, .14, 0, 62, .34, .65)],
    hole: [note(210, .7, 0, 38, .34, .1), note(316, .6, .04, 52, .16)],
    slow: [note(520, .5, 0, 120, .28), note(260, .55, .05, 60, .2)],
    // Skill bubbles: the core wakes, a bubble is drawn in, breaks the skin, and melts in the middle.
    core: [note(70, .9, 0, 150, .3, .12), note(290, .5, .1, 620, .12), note(390, .5, .24, 830, .12), note(520, .5, .38, 1100, .12)],
    pull: [note(170, .6, 0, 620, .2, .2), note(90, .6, 0, 300, .18)],
    membrane: [note(120, .2, 0, 46, .5, .3), note(540, .12, .01, 190, .2, .35)],
    fuse: [note(150, .12, 0, 420, .5), note(330, .16, .07, 760, .34), note(1046.5, .5, .15, 1046.5, .17), note(1318.5, .52, .22, 1318.5, .16), note(1568, .6, .29, 1568, .15), note(2093, .55, .36, 2093, .09)],
    slice: [note(1700, .1, 0, 620, .18, .7)],
    // Comic hits: air, crunch and a ringing crack on top.
    swoosh: [rich(900, .26, 0, 260, .34, .94, { low: 2600, attack: .09 }), rich(420, .22, .02, 150, .12, .5, { attack: .07 })],
    smash: [rich(120, .34, 0, 34, .62, .35, { saw: .5, low: 2400 }), rich(700, .12, 0, 180, .36, .9, { low: 5200 }), rich(52, .4, .02, 30, .4, .1, {})],
    kapow: [rich(210, .12, 0, 520, .4, .3, { saw: .6, low: 3600 }), rich(90, .5, .07, 28, .62, .4, { saw: .4, low: 2200 }), rich(1500, .2, .07, 420, .2, .8, { low: 7000 }), rich(660, .26, .09, 1320, .13, 0, { saw: .3 })],
    boing: [rich(150, .34, 0, 330, .4, 0, { vib: 17, deep: .22, saw: .2, low: 1800 })],
    squish: [rich(320, .13, 0, 90, .34, .5, { low: 1500 }), rich(130, .12, .05, 250, .24, .35, { low: 1200 })],
    // The big explosion: the air is sucked in, then one deep hit with a long, dark roll after it.
    implode: [rich(58, .74, 0, 420, .8, .3, { saw: .35, low: 1700, attack: .55 }), rich(1200, .72, .02, 3800, .4, .92, { low: 5200, attack: .6 })],
    blast: [rich(96, .9, 0, 24, 1.1, .3, { saw: .6, low: 1800 }), rich(1700, .3, 0, 260, .3, .9, { low: 6200 }), rich(62, 3.1, .03, 34, .75, .06, { saw: .8, low: 750, hold: 1 }), rich(150, 2.9, .06, 40, 1.1, .95, { low: 620, attack: .05 })],
    // Events.
    levelup: [note(523.25, .14, 0, 523.25, .26), note(659.25, .14, .1, 659.25, .26), note(783.99, .14, .2, 783.99, .26), rich(1046.5, .75, .3, 1046.5, .3, 0, { saw: .25, vib: 6, deep: .008, hold: 1 }), rich(1318.5, .7, .34, 1318.5, .2, 0, { hold: 1 }), rich(1568, .65, .38, 1568, .16, 0, { hold: 1 }), note(261.63, .6, .3, 261.63, .26)],
    roar: [rich(118, 1.35, 0, 62, .6, .34, { saw: .9, low: 1100, growl: 27, attack: .16, hold: 1 }), rich(61, 1.3, .04, 38, .42, .2, { saw: .7, low: 600, growl: 19, attack: .2, hold: 1 }), rich(260, 1, .1, 110, .2, .7, { low: 1800, growl: 31, attack: .2 })],
    chestopen: [rich(95, .22, 0, 190, .3, .35, { saw: .8, low: 900, growl: 34 }), note(783.99, .18, .2, 783.99, .2), note(987.77, .18, .28, 987.77, .2), note(1174.66, .18, .36, 1174.66, .2), rich(1567.98, .6, .44, 1567.98, .22, 0, { hold: 1 }), note(3135.96, .4, .5, 3135.96, .06)],
    // Nature and town.
    tweet: [note(3100, .07, 0, 4100, .22), note(3900, .06, .09, 3000, .2), note(3300, .08, .2, 4400, .22), note(4200, .05, .31, 3500, .16), note(3500, .09, .38, 4500, .18)],
    hoot: [rich(390, .22, 0, 370, .3, .05, { low: 900, attack: .05 }), rich(375, .5, .32, 340, .32, .05, { low: 900, attack: .07, vib: 5, deep: .01 })],
    flap: [0, .075, .15, .225, .31, .4].map((d, i) => rich(300, .06, d, 130, .34 - i * .035, .93, { low: 1500, attack: .02 })),
    rustle: [rich(2600, .16, 0, 1800, .13, 1, { low: 5200, attack: .05 }), rich(2200, .12, .1, 1500, .09, 1, { low: 4200, attack: .04 })],
    cluck: [rich(620, .06, 0, 880, .25, .12, { saw: .6, low: 2600 }), rich(700, .05, .1, 560, .2, .12, { saw: .6, low: 2400 }), rich(640, .16, .19, 1050, .28, .12, { saw: .6, low: 2800 })],
    clang: [note(1840, .5, 0, 1830, .18), note(2760, .36, 0, 2740, .12), note(4130, .2, 0, 4120, .07), rich(300, .05, 0, 120, .3, .7, { low: 3000 })],
    snore: [rich(84, .7, 0, 108, .3, .5, { saw: .7, low: 520, growl: 23, attack: .25 }), rich(520, .5, .85, 360, .05, .5, { low: 1400, attack: .2 })],
    whistle: [0, .035, .07, .105, .14, .24, .275, .31, .345, .38, .415, .45, .485, .52].map((d, i) => rich(i % 2 ? 2350 : 2620, .05, d, i % 2 ? 2300 : 2660, .16, .01, { saw: .12, low: 6000 })), // The watch.
    giggle: [0, .1, .2, .31].map((d, i) => rich(620 - i * 30, .075, d, 800 - i * 40, .26, .06, { saw: .25, low: 3200 })),
    creak: [rich(170, .5, 0, 260, .25, .2, { saw: 1, low: 1300, growl: 41, attack: .1 })],
    // The open sea.
    splash: [rich(620, .34, 0, 190, .34, .95, { low: 2300, attack: .02 }), rich(260, .42, .05, 90, .20, .9, { low: 1100, attack: .05 })],
    gull: [rich(1250, .22, 0, 820, .22, .10, { saw: .45, low: 3600, vib: 14, deep: .05, attack: .03 }), rich(1300, .24, .27, 800, .20, .10, { saw: .45, low: 3600, vib: 14, deep: .05, attack: .03 }), rich(1180, .30, .55, 700, .16, .10, { saw: .45, low: 3300, vib: 12, deep: .05, attack: .03 })],
    chirp: [0, .07, .13, .18, .22, .26, .31].map((d, i) => note(2300 + i * 210, .06, d, 3400 + i * 160, .17)),
    spout: [rich(700, .75, 0, 380, .30, .97, { low: 1900, attack: .06 }), rich(95, .8, 0, 70, .22, .2, { attack: .12 })],
    coin: [note(1180, .07, 0, 1210, .20), note(1760, .22, .06, 1770, .22)],
    cannon: [rich(110, .55, 0, 34, .62, .55, { low: 900 }), rich(900, .16, 0, 200, .34, .95, { low: 2600 }), rich(60, .7, .05, 30, .34, .3)]
  };
  function createBuffers(ctx, names = Object.keys(definitions)) {
    const sampleRate = 22050;
    const buffers = new Map();
    for (const name of names) {
      const notes = definitions[name];
      const duration = Math.max(...notes.map(n => n.delay + n.duration));
      const buffer = ctx.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
      const samples = buffer.getChannelData(0);
      let seed = 7331;
      for (const n of notes) {
        let phase = 0, held = 0; const pole = n.low ? 1 - Math.exp(-Math.PI * 2 * n.low / sampleRate) : 1, attack = n.attack || .008;
        const offset = Math.round(n.delay * sampleRate);
        const count = Math.floor(n.duration * sampleRate);
        for (let i = 0; i < count && offset + i < samples.length; i++) {
          const t = i / sampleRate, progress = t / n.duration;
          phase += Math.PI * 2 * (n.hz + (n.end - n.hz) * progress) * (n.vib ? 1 + Math.sin(t * Math.PI * 2 * n.vib) * n.deep * (1 - progress * .6) : 1) / sampleRate;
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const hiss = seed / 2147483648 - 1;
          const envelope = Math.min(1, t / attack) * Math.min(1, (n.duration - t) / .035) * (n.hold ? 1 - progress * progress * .8 : (1 - progress) ** .65) * (n.growl ? .55 + .45 * Math.sin(t * Math.PI * 2 * n.growl + Math.sin(t * 60)) : 1);
          const pure = Math.sin(phase) * .84 + Math.sin(phase * 2) * .16, tone = n.saw ? pure * (1 - n.saw) + (phase / Math.PI % 2 - 1) * n.saw * .7 : pure, mixed = tone * (1 - n.noise) + hiss * n.noise; held += (mixed - held) * pole;
          samples[offset + i] += held * envelope * n.gain;
        }
      }
      for (let i = 0; i < samples.length; i++) samples[i] = Math.max(-.85, Math.min(.85, samples[i]));
      buffers.set(name, buffer);
    }
    return buffers;
  }
  function createBank(ctx) {
    // Generate only the cue being heard. Keep first-touch work and memory small.
    return new class extends Map {
      get(name) {
        if (!this.has(name) && Object.hasOwn(definitions, name)) this.set(name, createBuffers(ctx, [name]).get(name));
        return super.get(name);
      }
    }();
  }
  return Object.freeze({ createBuffers, createBank });
})();
