// node sculpt/build.mjs [kind ...] : makes ../models/<kind>.bin
import { writeFileSync, readdirSync } from 'node:fs';
const here = new URL('.', import.meta.url), only = process.argv.slice(2), made = {}; for (const f of readdirSync(here).filter(f => /^make-.*\.mjs$/.test(f))) Object.assign(made, (await import(new URL(f, here))).default);
let sum = 0; for (const [kind, make] of Object.entries(made)) { if (only.length && !only.includes(kind)) continue; const t = Date.now(), m = make(kind).pack(); writeFileSync(new URL('../models/' + kind + '.bin', here), m.data); sum += m.data.length; console.log(kind.padEnd(12), m.corners, 'corners', m.faces, 'faces', m.few, 'far', (m.data.length / 1024).toFixed(0) + ' KB', Date.now() - t + ' ms'); } console.log('together', (sum / 1024).toFixed(0), 'KB');
