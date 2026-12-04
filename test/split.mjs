// Does dividing a population with a ridge lead to subspecies and then species?
// node test/split.mjs [seed] [warmup] [after]
import { Sim } from '../src/sim/sim.js';
import { HALF } from '../src/sim/world.js';
const seed = +(process.argv[2] || 3), warm = +(process.argv[3] || 420), after = +(process.argv[4] || 600);
function run(wall) {
  const sim = new Sim({ seed });
  const log = [];
  let target = null;
  const drain = () => { for (const e of sim.out) note(e); sim.out.length = 0; };
  const note = e => {
    if (!target) return;
    if (e.t === 'subspecies' && e.sp === target.id) log.push(`${sim.time | 0}s subspecies`);
    if (e.t === 'speciation' && e.parent === target.id) log.push(`${sim.time | 0}s species ${e.fromSub ? 'by isolation' : e.trait ? 'by trait ' + e.trait : ''}`);
  };
  const dt = 1 / 30;
  for (let t = 0; t < warm; t += dt) { sim.step(dt); sim.out.length = 0; }
  target = sim.aliveSpecies().filter(s => !s.mods.landOK).sort((a, b) => b.pop - a.pop)[0];
  let cx = 0, n = 0;
  for (let i = 0; i < sim.n; i++) if (sim.asp[i] === target.id) { cx += sim.ax[i]; n++; }
  cx /= n;
  if (wall) for (let y = -HALF; y <= HALF; y += 2) for (let k = 0; k < 8; k++) sim.shape(cx, y, 5, 0.07);   // what a finger drag does in the game
  const side = () => { let l = 0, r = 0; for (let i = 0; i < sim.n; i++) if (sim.asp[i] === target.id) (sim.ax[i] < cx ? l++ : r++); return `${l}/${r}`; };
  const before = side();
  for (let t = 0; t < after; t += dt) { sim.step(dt); drain(); }
  const subs = target.subs.filter((s, k) => k > 0 && !s.gone).map(s => `${s.name} n${s.pop} d${(s.div || 0).toFixed(3)} fst${(s.fst || 0).toFixed(2)}`);
  console.log(`${wall ? 'RIDGE ' : 'CONTROL'} ${target.genus} ${target.epithet} (${target.kingdom}${target.plan}) at x=${cx.toFixed(0)} sides ${before} -> ${side()} pop ${target.pop}${target.extinctAt >= 0 ? ' EXTINCT' : ''}\n   events: ${log.join(', ') || 'none'}\n   subs now: ${subs.join('; ') || 'none'}`);
}
run(false); run(true);
