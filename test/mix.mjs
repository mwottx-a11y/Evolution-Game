// What sex does with traits, checked directly: node test/mix.mjs
// Two sexual forms of one species are bred many times and the children's trait sets are counted.
import { Sim, MATE_DIFF } from '../src/sim/sim.js';
import { eligibleTraits } from '../src/sim/traits.js';

const sim = new Sim({ seed: 4 });
for (let k = 0; k < 600; k++) sim.step(1 / 30);          // let the first cell become a small crowd
const stem = sim.species[0];
const form = (from, ids) => {                             // a form of the stem species carrying these extra traits
  const v = sim.createSpecies({ genus: from.genus, epithet: from.epithet, traits: from.traits, plan: from.plan, parent: from.id, lineage: from.lineage, kingdom: from.kingdom, guild: from.guild, hue: from.hue });
  v.sid = stem.sid; v.varOf = from.id;
  for (const id of ids) sim.addTrait(v, id);
  return v;
};
const plain = eligibleTraits(stem).filter(t => t.cat !== 'keystone' && !t.req && !t.excl && !['sex', 'chloroplast', 'saprotroph', 'chemoenzyme', 'phago'].includes(t.id)).map(t => t.id);
const [A, B, C, D] = plain;
const sexual = form(stem, ['sex']);
const fa = form(sexual, [A]), fb = form(sexual, [B]), far = form(sexual, [B, C, D]);
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fail++; };

check(sim.traitDiff(fa, fb) === 2 && sim.compatible(fa, fb), `forms with ${A} and with ${B} differ by 2 and can breed (limit ${MATE_DIFF})`);
check(sim.traitDiff(fa, far) === 4 && !sim.compatible(fa, far), `forms 4 traits apart cannot breed`);
check(!sim.compatible(stem, fa), 'a clonal form and a sexual one cannot breed');

// breed with-A x with-B 4000 times: a quarter each of neither, A only, B only, both
const parent = sim.asp.findIndex(s => s === 0);
const counts = {}, N = 4000;
sim.formsAlive = 0; sim.minorAlive = 0;
for (let k = 0; k < N; k++) {
  const base = k % 2 ? fa : fb, other = k % 2 ? fb : fa;
  const child = sim.addAgent(base.id, sim.ax[parent], sim.ay[parent], null, 0, 0.5, 1);
  const to = sim.shuffle(child, base, other);
  const key = [A, B].filter(t => to.traits.includes(t)).join('+') || 'neither';
  counts[key] = (counts[key] || 0) + 1;
  if (!to.traits.includes('sex')) fail++;
  sim.die(child, 0, false);
}
console.log('children of with-' + A + ' x with-' + B + ':', counts);
for (const k of ['neither', A, B, A + '+' + B]) check(Math.abs((counts[k] || 0) / N - 0.25) < 0.03, `${k}: ${((counts[k] || 0) / N * 100).toFixed(1)} % (expect 25)`);
const both = sim.species.filter(o => o.sid === stem.sid && o.traits.includes(A) && o.traits.includes(B));
check(both.length === 1 && both[0].cross && both[0].mixed, 'the combination neither parent had is one new form, marked as a cross');
check(sim.species.filter(o => o.cross).length <= 2, 'children with a mix that already exists join that form instead of founding another');
console.log(fail ? `${fail} FAILED` : 'all passed');
process.exit(fail ? 1 : 0);
