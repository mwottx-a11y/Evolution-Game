// Where does the world's energy come from? node test/energy.mjs [arch] [seed] [secs]
import { Sim } from '../src/sim/sim.js';
import { NG, GI } from '../src/sim/genes.js';
const arch = process.argv[2] || 'grazer', seed = Number(process.argv[3] || 1), secs = Number(process.argv[4] || 600);
const sim = new Sim({ seed, archetype: arch });
let eraAt = 0, next = 60;
while (sim.time < secs && !sim.over) {
  sim.step(1 / 30); sim.out.length = 0;
  if (sim.canEvolve()) { const d = sim.getDraft(); let c = d.cards.find(c => c.type === 'trait') || d.cards[0]; if (d.keystone && !d.keystone.locked && sim.time - eraAt > 150) { c = d.keystone; eraAt = sim.time; } sim.pickCard(c); }
  if (sim.time >= next) {
    next += 60;
    let photo = 0, chemo = 0, up = 0, n = 0, autos = 0, hunters = 0, e = 0;
    const w = sim.world;
    for (let i = 0; i < sim.n; i++) if (sim.asp[i] >= 0) {
      const c = w.cellAt(sim.ax[i], sim.ay[i]);
      photo += sim.dphoto[i] * w.light[c] * 4.6 / (1 + 0.6 * sim.anear[i]);
      chemo += sim.dchemo[i] * w.minerals[c] * 7 / (1 + 0.6 * sim.anear[i]);
      up += sim.dup[i]; n++; e += sim.ae[i] / sim.dmaxE[i];
      if (sim.dphoto[i] + sim.dchemo[i] > 0.25) autos++;
      if (sim.ddrive[i] > 0.1 && sim.dmeat[i] > 0.2) hunters++;
    }
    let fert = 0; for (let c = 0; c < w.fert.length; c++) fert += Math.min(1, w.fert[c]); fert /= w.fert.length;
    const plantIn = w.era.food * 2 * fert * 16;
    console.log(`t=${sim.time | 0} e${sim.eraIdx} n=${n} autos=${autos} hunters=${hunters} meanE=${(e / n).toFixed(2)} upkeep=${up.toFixed(0)}/s photo=${photo.toFixed(0)} chemo=${chemo.toFixed(0)} plants~${plantIn.toFixed(0)} (fert ${fert.toFixed(2)}) food=${sim.fcount} avgUp=${(up / n).toFixed(2)} pl=${sim.player.pop}`);
  }
}
