'use strict';
// Speed test (Options, Game): ten seconds where you stand. It plays once as always and once with a quarter of the points, and then says what
// holds the game back: the processor or the graphics chip. Nothing is saved or sent. Loads after slimo-game.js; speedtest.test.mjs.
const SlimoSpeedTest = (() => {
  // ms: between two frames, cpu: of that, our own work. half: the same with half the width and height.
  function verdict(ms, cpu, half) {
    const fps = Math.round(1000 / ms), why = cpu > ms * .7 && ms > 17.5 ? 'processor' : ms < 17.5 ? 'fine' : half < ms * .85 ? 'graphics' : 'both';
    return { fps, half: Math.round(1000 / half), cpu: +cpu.toFixed(1), why, text: { fine: 'Runs well here.', processor: 'The processor is the slow part.', graphics: 'The graphics chip is the slow part. A lower render scale helps.', both: 'Number of things drawn is the slow part. A lower preset helps.' }[why] };
  }
  const middle = l => l.length ? l.sort((a, b) => a - b)[l.length >> 1] : 0;
  function measure(time) { return new Promise(done => {
    const gaps = [], works = [], door = new MessageChannel(), from = performance.now(); let last = 0, began = 0; door.port1.onmessage = () => works.push(performance.now() - began); // comes when all work of the frame is over
    const tick = now => { if (last) gaps.push(now - last); last = began = now; door.port2.postMessage(0); if (performance.now() - from < time) requestAnimationFrame(tick); else { door.port1.close(); done({ ms: middle(gaps.slice(8)), cpu: middle(works.slice(8)) }); } }; requestAnimationFrame(tick); }); }
  let on = false;
  async function run() {
    if (on || mode !== 'public') { if (!on) toast('Start the test in the world: in the city, or where it lags'); return; } on = true; const was = { adaptive: settings.adaptive, scale: resolutionScale, gcap: settings.gcap }, set = k => { resolutionScale = was.scale * k; updateQuality(); };
    try { closeOverlay(); settings.adaptive = false; settings.gcap = 0; toast('Speed test: stand still for 10 seconds'); await new Promise(r => setTimeout(r, 900)); const a = await measure(4500); set(.5); await new Promise(r => setTimeout(r, 500)); const b = await measure(4000), v = verdict(a.ms, a.cpu, b.ms);
      toast(`${v.fps} FPS here, ${v.half} with a smaller picture. Our work: ${v.cpu} ms. ${v.text}`); clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 12000); /* long enough to read or to photograph */ return v;
    } finally { settings.adaptive = was.adaptive; settings.gcap = was.gcap; set(1); on = false; }
  }
  return { run, verdict };
})();
globalThis.SlimoSpeedTest = SlimoSpeedTest;
