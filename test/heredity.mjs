// Does sex speed adaptation in this model? Same seed, same world, one difference: whether every species
// starts with sexual reproduction. Reports standing variation and how many tracked mutations swept.
//   node test/heredity.mjs <seed> <seconds>
import { Sim } from '../src/sim/sim.js';
import { NG, GI } from '../src/sim/genes.js';
const seed = Number(process.argv[2] || 1), secs = Number(process.argv[3] || 420);
function run(sexual) {
  const sim = new Sim({ seed, archetype: 'grazer' });
  if (sexual) for (const sp of sim.species) sim.addTrait(sp, 'sex');
  let sdSum = 0, samples = 0, births = 0, half = 0, fixed = 0, stress = 0, sexBirths = 0;
  const hue = GI.hue;
  while (sim.time < secs && sim.eraIdx === 0 && !sim.over) {
    sim.step(1 / 30);
    for (const ev of sim.out) { if (ev.t === 'sweep') half++; if (ev.t === 'fixed') fixed++; if (ev.t === 'fx' && ev.k === 'pair') sexBirths++; }
    sim.out.length = 0;
    sim.player.dna = 0;                         // no cards: heredity only
    for (const sp of sim.species) if (!sp.isPlayer) sp.dna = 0;
    if (Math.abs(sim.time % 5) < 1 / 30) {
      // mean per-gene standard deviation across all living species = standing variation
      for (const sp of sim.aliveSpecies()) {
        if (sp.pop < 8) continue;
        const sum = new Float64Array(NG), sq = new Float64Array(NG); let n = 0, st = 0;
        for (let i = 0; i < sim.n; i++) if (sim.asp[i] === sp.id) { n++; st += sim.astress[i]; for (let k = 0; k < NG; k++) { const v = sim.genes[i * NG + k]; sum[k] += v; sq[k] += v * v; } }
        let sd = 0; for (let k = 0; k < NG; k++) if (k !== hue) sd += Math.sqrt(Math.max(0, sq[k] / n - (sum[k] / n) ** 2));
        sdSum += sd / (NG - 1); stress += st / n; samples++;
      }
    }
  }
  let arisen = 0, fx = 0;
  for (const sp of sim.species) { arisen += sp.arisen; fx += sp.fixedN; births += sp.births; }
  return { mode: sexual ? 'sexual' : 'clonal', t: sim.time | 0, births, arisenPer100Births: (100 * arisen / births).toFixed(1), fixedAllSpecies: fx, fixedPct: (100 * fx / Math.max(1, arisen)).toFixed(1), geneSD: (sdSum / samples).toFixed(4), meanStress: (stress / samples).toFixed(3), playerSweeps: half, playerFixed: fixed, alive: sim.alive, species: sim.aliveSpecies().length };
}
console.log(JSON.stringify(run(false)));
console.log(JSON.stringify(run(true)));

// Response to selection: warm the whole world at t=90 and watch how far each species' mean
// temperature gene has moved 2 and 4 minutes later. No cards, no random events.
const AMT = Number(process.argv[4] || 0.22);
function shock(sexual) {
  const sim = new Sim({ seed, archetype: 'grazer' });
  if (sexual) for (const sp of sim.species) sim.addTrait(sp, 'sex');
  const k = GI.thermo, base = new Map(), out = { mode: sexual ? 'sexual' : 'clonal' };
  const means = () => { const m = new Map(); for (const sp of sim.aliveSpecies()) if (sp.pop >= 8) m.set(sp.id, sp.geneMean[k]); return m; };
  const shift = () => { let s = 0, n = 0; for (const [id, v] of means()) if (base.has(id)) { s += v - base.get(id); n++; } return n ? (s / n).toFixed(3) : '-'; };
  let done = false;
  while (sim.time < 335 && !sim.over) {
    sim.nextEvent = 1e9; sim.nextSpeciation = 1e9;
    sim.step(1 / 30); sim.out.length = 0;
    for (const sp of sim.species) sp.dna = 0;
    if (!done && sim.time >= 90) { done = true; for (const [id, v] of means()) base.set(id, v); sim.world.addEffect('temp', AMT, 600); }
    if (Math.abs(sim.time - 210) < 1 / 60) out.shiftAfter2min = shift();
    if (Math.abs(sim.time - 330) < 1 / 60) out.shiftAfter4min = shift();
  }
  out.alive = sim.alive;
  return out;
}
console.log('heat shock +' + AMT + ':', JSON.stringify(shock(false)), JSON.stringify(shock(true)));
