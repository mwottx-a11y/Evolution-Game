// node test/proto/run.mjs <seed> <seconds> [key=value ...]
import { Eco } from './eco.mjs';

const seed = +(process.argv[2] || 1), secs = +(process.argv[3] || 600);
const opts = {};
for (const kv of process.argv.slice(4)) { const [k, v] = kv.split('='); opts[k] = +v; }
const eco = new Eco(seed, opts);
const dt = 0.25;
const t0 = Date.now();
let lastC = null;
for (let t = 0; t < secs; t += dt) {
  eco.step(dt);
  if (Math.round(eco.time * 4) % 120 === 0) eco.recluster();
  if (Math.round(eco.time * 4) % 480 === 0) {
    lastC = eco.census();
    const c = lastC;
    process.stderr.write(`${c.t}s n=${c.n} o2=${c.o2} dish=${c.scope} kinds=${JSON.stringify(c.kinds)} land=${JSON.stringify(c.land)} multi=${JSON.stringify(c.multi)} maxM=${c.maxM} gr=${c.grazers} hu=${c.hunters} sp=${c.species}/${c.everSpecies}\n`);
    if (!c.n) break;
  }
}
lastC = eco.census();
const traits = {};
for (const a of eco.agents) {
  const k = eco.classify(a);
  const t = traits[k] || (traits[k] = { n: 0, g: new Array(a.g.length).fill(0) });
  t.n++; for (let j = 0; j < a.g.length; j++) t.g[j] += a.g[j];
}
for (const k in traits) traits[k].g = traits[k].g.map(v => +(v / traits[k].n).toFixed(2));
console.log(JSON.stringify({ seed, ...lastC, traits, ms: Date.now() - t0 }));
