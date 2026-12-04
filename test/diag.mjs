import { Sim, DEATHS } from '../src/sim/sim.js';
import { GENES, NG, GI } from '../src/sim/genes.js';
const arch = process.argv[2], seed = Number(process.argv[3] || 1), secs = Number(process.argv[4] || 60);
const sim = new Sim({ seed, archetype: arch });
const pl = sim.player;
function report() {
  let nr = 0, k5 = 0, age = 0; let n = 0, e = 0, up = 0, st = 0, cr = 0, light = 0, min = 0, tox = 0, spd = 0, ph = 0, ch = 0; const kinds = {}; const states = {};
  for (let i = 0; i < sim.n; i++) if (sim.asp[i] === pl.id) {
    n++; nr += sim.anear[i]; k5 += sim.akin5[i]; age += sim.aage[i] / sim.dmaxAge[i]; e += sim.ae[i] / sim.dmaxE[i]; up += sim.dup[i]; st += sim.astress[i]; cr += sim.acrowd[i];
    const c = sim.world.cellAt(sim.ax[i], sim.ay[i]); light += sim.world.light[c]; min += sim.world.minerals[c]; tox += sim.world.tox[c];
    spd += sim.dspd[i]; ph += sim.dphoto[i]; ch += sim.dchemo[i];
    if (sim.astress[i] > 0.05) kinds[DEATHS[sim.akind[i]]] = (kinds[DEATHS[sim.akind[i]]] || 0) + 1;
    states[sim.astate[i]] = (states[sim.astate[i]] || 0) + 1;
  }
  const f = v => (v / n).toFixed(2);
  console.log(`t=${sim.time.toFixed(0)} n=${n} e=${f(e)} upkeep=${f(up)} stress=${f(st)} crowd=${f(cr)} near=${f(nr)} kin5=${f(k5)} age=${f(age)} light=${f(light)} min=${f(min)} tox=${f(tox)} spd=${f(spd)} photo=${f(ph)} chemo=${f(ch)} stressKinds=${JSON.stringify(kinds)} states=${JSON.stringify(states)} deaths=${pl.deaths.map((v,i)=>v>0.5?DEATHS[i]+':'+v.toFixed(0):'').filter(Boolean).join(',')}`);
}
report();
let next = 10;
while (sim.time < secs && !sim.over) { sim.step(1 / 30); sim.out.length = 0; if (sim.time >= next) { next += 10; report(); } }
