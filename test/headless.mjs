// Headless balance run: node test/headless.mjs [archetype] [seed] [seconds]
import { Sim, DEATHS } from '../src/sim/sim.js';

const arch = process.argv[2] || 'grazer';
const seed = Number(process.argv[3] || 777);
const secs = Number(process.argv[4] || 900);
const quiet = process.argv[5] === 'q';
const sim = new Sim({ seed, archetype: arch });
const dt = 1 / 30;
let nextLog = 0, t0 = Date.now(), steps = 0, eraAt = 0;
const her = { subs: 0, fromSub: 0, splits: 0, blended: 0, fixedPl: [], sexAt: -1 };
while (sim.time < secs && !sim.over) {
  sim.step(dt); steps++;
  for (const ev of sim.out) {
    if (ev.t === 'subspecies') her.subs++;
    if (ev.t === 'speciation') { her.splits++; if (ev.fromSub) her.fromSub++; }
    if (ev.t === 'fixed') her.fixedPl.push(ev);
    if (ev.t === 'toast' && ev.title === 'A subspecies blends back') her.blended++;
    if (quiet) continue;
    if (ev.t === 'subspecies') { const sp = sim.species[ev.sp], sb = sp.subs[ev.k]; console.log(`   subspecies: ${sp.epithet} ${sb.name} pop ${sb.pop} gap ${sb.div.toFixed(3)} fst ${sb.fst.toFixed(2)}`); }
    if (ev.t === 'fixed') console.log(`   fixed in player: gene ${ev.g} ${ev.d > 0 ? '+' : ''}${ev.d} after ${ev.took.toFixed(0)}s / ${ev.gens} gens at pop ${ev.pop}`);
    if (ev.t === 'era') console.log(`== ERA ${ev.idx} ${sim.world.era.name} at ${sim.time.toFixed(0)}s`);
    if (ev.t === 'gameover') console.log('== GAME OVER at', sim.time.toFixed(0));
    if (ev.t === 'heir') console.log('== HEIR takes over at', sim.time.toFixed(0));
    if (ev.t === 'speciation') console.log(`   speciation: ${sim.species[ev.parent].epithet} -> ${sim.species[ev.child].epithet}${ev.fromSub ? ' (from subspecies)' : ''}`);
    if (ev.t === 'toast' && ev.kind !== 'info') console.log(`   [${ev.title}]`);
    if (ev.t === 'win') console.log('== SAPIENCE at', sim.time.toFixed(0));
  }
  sim.out.length = 0;
  if (sim.canEvolve()) {
    const d = sim.getDraft();
    let card = d.cards.find(c => c.type === 'trait') || d.cards[0];
    if (d.keystone && !d.keystone.locked && sim.time - eraAt > 150) { card = d.keystone; eraAt = sim.time; }
    if (card.id === 'sex') her.sexAt = sim.time | 0;
    sim.pickCard(card);
  }
  if (sim.time >= nextLog && !quiet) {
    nextLog += 30;
    const sp = sim.aliveSpecies().map(s => `${s.isPlayer ? '*' : ''}${s.epithet.slice(0, 6)}:${s.pop}(t${s.traits.length})`).join(' ');
    const pl = sim.player;
    const dc = pl.deaths.map((v, i) => [v, DEATHS[i]]).filter(a => a[0] > 0.5).sort((a, b) => b[0] - a[0]).slice(0, 3).map(a => `${a[1]} ${a[0].toFixed(0)}`).join(', ');
    console.log(`${String(sim.time.toFixed(0)).padStart(4)}s e${sim.eraIdx} alive ${String(sim.alive).padStart(3)} food ${String(sim.fcount).padStart(3)} | ${sp} | deaths: ${dc}`);
  }
}
const ms = Date.now() - t0;
console.log(`RESULT arch=${arch} seed=${seed} t=${sim.time.toFixed(0)} era=${sim.eraIdx} over=${sim.over} heirs=${sim.stats.heirs} playerPop=${sim.player.pop} alive=${sim.alive} species=${sim.aliveSpecies().length} total=${sim.species.length} | ${(ms / steps).toFixed(3)} ms/step`);
{
  let arisen = 0, fixed = 0, seg = 0;
  for (const sp of sim.species) { arisen += sp.arisen; fixed += sp.fixedN; if (sp.extinctAt < 0) seg += sp.segregating; }
  const pl = sim.player, took = her.fixedPl.map(e => e.took), gens = her.fixedPl.map(e => e.gens);
  const mean = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
  console.log(`HEREDITY mutations arisen=${arisen} fixed=${fixed} (${(100 * fixed / Math.max(1, arisen)).toFixed(1)}%) segregating=${seg} | player: cards=${pl.cards} sexAt=${her.sexAt} arisen=${pl.arisen} fixed=${her.fixedPl.length} meanTook=${mean(took)}s meanGens=${mean(gens)} | subspecies formed=${her.subs} blended=${her.blended} speciations=${her.splits} (fromSub ${her.fromSub})`);
}
// save/load round trip
const json = JSON.stringify(sim.serialize());
const back = Sim.deserialize(JSON.parse(json));
console.log(`save ${Math.round(json.length / 1024)} KB, restored alive=${back.alive} species=${back.aliveSpecies().length} food=${back.fcount}`);
