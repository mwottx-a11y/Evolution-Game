// Why is each species living or dying? node test/diag.mjs [seed] [seconds] [every]
import { Sim, DEATHS, GUILDS } from '../src/sim/sim.js';
import { NG } from '../src/sim/genes.js';
const seed = Number(process.argv[2] || 1), secs = Number(process.argv[3] || 120), every = Number(process.argv[4] || 20);
const sim = new Sim({ seed });
let next = 0;
while (sim.time < secs && !sim.over) {
  sim.step(1 / 30); sim.out.length = 0;
  if (sim.time >= next) {
    next += every;
    const w = sim.world;
    console.log(`--- ${sim.time.toFixed(0)}s  o2 ${w.o2.toFixed(2)} food ${sim.fcount} classes ${sim.nClass.join('/')}`);
    for (const sp of sim.aliveSpecies()) {
      let n = 0, e = 0, up = 0, st = 0, light = 0, nutr = 0, detr = 0, near = 0, yld = 0, oxy = 0;
      for (let i = 0; i < sim.n; i++) if (sim.asp[i] === sp.id) {
        const c = w.cellAt(sim.ax[i], sim.ay[i]);
        n++; e += sim.ae[i] / sim.dmaxE[i]; up += sim.dup[i]; st += sim.astress[i]; light += w.light[c]; nutr += w.nutr[c]; detr += w.detr[c]; near += sim.anear[i]; oxy += w.oxy[c];
        yld += sim.dphoto[i] * w.light[c] * 15 * 0.75 * w.nutr[c] / (w.nutr[c] + 0.15) / (1 + 0.15 * sim.anear[i]) + sim.dchemo[i] * w.minerals[c] * 13 * 0.75 / (1 + 0.3 * sim.anear[i]) + sim.ddecomp[i] * 4.5 * 2.4 * w.detr[c] / (w.detr[c] + 2) / (1 + 0.3 * sim.anear[i]);
      }
      if (!n) continue;
      const dc = sp.deaths.map((v, i) => [v, DEATHS[i]]).filter(a => a[0] > 0.5).sort((a, b) => b[0] - a[0]).slice(0, 3).map(a => `${a[1]} ${a[0].toFixed(0)}`).join(', ');
      console.log(`${sp.kingdom}${sp.plan} ${GUILDS[sp.guild].padEnd(11)} n ${String(n).padStart(3)} e ${(e / n).toFixed(2)} upkeep ${(up / n).toFixed(2)} stress ${(st / n).toFixed(2)} absorb ${(yld / n).toFixed(2)} light ${(light / n).toFixed(2)} nutr ${(nutr / n).toFixed(2)} detr ${(detr / n).toFixed(1)} near ${(near / n).toFixed(1)} oxy ${(oxy / n).toFixed(2)} aer ${sp.geneMean[12].toFixed(2)} hab ${sp.geneMean[13].toFixed(2)} | ${dc}`);
    }
  }
}
