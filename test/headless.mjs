// Headless run of a whole world: node test/headless.mjs [seed] [seconds] [q]
// Nobody touches anything; this is what life does with the planet left alone.
import { Sim, GUILDS } from '../src/sim/sim.js';

const seed = Number(process.argv[2] || 777);
const secs = Number(process.argv[3] || 900);
const quiet = process.argv[4] === 'q';
const sim = new Sim({ seed });
const dt = 1 / 30;
let nextLog = 0, t0 = Date.now(), steps = 0;
const her = { subs: 0, fromSub: 0, forms: 0, leaps: 0, traits: 0, fixed: 0, eras: [], kingdoms: [] };
const avg = a => { let s = 0; for (const v of a) s += v; return s / a.length; };
while (sim.time < secs && !sim.over) {
  sim.step(dt); steps++;
  for (const ev of sim.out) {
    if (ev.t === 'subspecies') her.subs++;
    if (ev.t === 'speciation') { if (ev.fromSub) her.fromSub++; else if (ev.leap) her.leaps++; else her.forms++; }
    if (ev.t === 'mutant') her.traits++;
    if (ev.t === 'fixed') her.fixed++;
    if (ev.t === 'era') her.eras.push(sim.time | 0);
    if (ev.t === 'kingdom' && ev.first) her.kingdoms.push(ev.k + '@' + (sim.time | 0));
    if (quiet) continue;
    if (ev.t === 'era') console.log(`== AGE ${ev.idx} ${sim.world.era.name} at ${sim.time.toFixed(0)}s`);
    if (ev.t === 'kingdom') console.log(`   kingdom ${ev.k}${ev.first ? ' (first)' : ''}: ${sim.species[ev.sp].epithet}`);
    if (ev.t === 'gameover') console.log('== ALL LIFE EXTINCT at', sim.time.toFixed(0));
    if (ev.t === 'extinct') console.log(`   extinct: ${sim.species[ev.sp].epithet}`);
    if (ev.t === 'scope') console.log(`== VIEW ${ev.name} at ${sim.time.toFixed(0)}s`);
    if (ev.t === 'speciation') console.log(`   speciation: ${sim.species[ev.parent].epithet} -> ${sim.species[ev.child].epithet}${ev.fromSub ? ' (from subspecies)' : ' (' + ev.trait + ')'}${ev.found >= 0 ? ' FOUNDS ' + GUILDS[ev.found] : ''}`);
    if (ev.t === 'win') console.log('== SAPIENCE at', sim.time.toFixed(0));
  }
  sim.out.length = 0;
  if (sim.time >= nextLog && !quiet) {
    nextLog += 30;
    const w = sim.world;
    const sp = sim.aliveSpecies().map(s => `${s.kingdom}${s.plan}${GUILDS[s.guild][0]}:${s.pop}`).join(' ');
    console.log(`${String(sim.time.toFixed(0)).padStart(4)}s R${sim.scope.open ? 'all' : sim.scope.r.toFixed(0)} soup ${sim.soup.toFixed(2)} e${sim.eraIdx} prod ${String(sim.nClass[0]).padStart(3)} dec ${String(sim.nClass[1]).padStart(3)} mot ${String(sim.nClass[2]).padStart(3)} land ${sim.nClass[3]}/${sim.nClass[4]}/${sim.nClass[5]} food ${String(sim.fcount).padStart(3)} o2 ${w.o2.toFixed(2)} nutr ${avg(w.nutr).toFixed(2)} detr ${avg(w.detr).toFixed(1)} P ${sim.photoRate.toFixed(0)} | ${sp}`);
  }
}
const ms = Date.now() - t0;
const al = sim.aliveSpecies();
console.log(`RESULT seed=${seed} t=${sim.time.toFixed(0)} age=${sim.eraIdx} over=${sim.over} alive=${sim.alive} species=${sim.speciesCount()} forms=${al.length} everForms=${sim.species.length} guilds=${sim.guildPop.join('/')} formsByKingdom=${['M', 'P', 'F', 'A'].map(k => k + al.filter(s => s.kingdom === k).length).join(' ')} o2=${sim.world.o2.toFixed(2)} | ${(ms / steps).toFixed(3)} ms/step`);
console.log(`HEREDITY subspecies=${her.subs} speciations: fromSub=${her.fromSub} newForm=${her.forms} newBodyPlan=${her.leaps} mutantNewborns=${her.traits} fixed=${her.fixed} ages@${her.eras.join(',')} firsts=${her.kingdoms.join(' ')} plans=${al.map(s => s.kingdom + s.plan).join(' ')}`);
// save/load round trip
const json = JSON.stringify(sim.serialize());
const back = Sim.deserialize(JSON.parse(json));
console.log(`save ${Math.round(json.length / 1024)} KB, restored alive=${back.alive} species=${back.speciesCount()} forms=${back.aliveSpecies().length} food=${back.fcount}`);
