// Discrete innovations. A species either has one or it does not; the whole
// species gains it at once when its card is taken. Numbers on continuous genes
// are tuned by selection; these are the leaps.
//
// mods: keys in MUL multiply, every other numeric key adds, booleans are flags.

import { GENES, GI } from './genes.js';

export const MUL = new Set(['speed', 'sense', 'upkeep', 'energy', 'photo', 'chemo', 'repro', 'life', 'dna', 'landSpeed', 'stress', 'think']);

const T = (id, name, era, cat, rarity, desc, mods, extra = {}) => ({ id, name, era, cat, rarity, desc, mods, ...extra });

// rarity: 1 common, 2 uncommon, 3 rare
export const TRAITS = [
  // ── Era 0: single cells ────────────────────────────────────────────────
  T('flagellum', 'Flagellum', 0, 'move', 1, 'A whip-like tail drives the cell forward.', { speed: 1.35, upkeep: 1.06 }),
  T('cilia', 'Cilia', 0, 'move', 1, 'A fringe of beating hairs sweeps food toward the cell.', { speed: 1.12, absorb: 0.5 }),
  T('cellwall', 'Cell wall', 0, 'defend', 1, 'A rigid coat that resists attack and osmotic shock.', { defense: 0.22, osmoTol: 0.12, speed: 0.92 }),
  T('capsule', 'Slime capsule', 0, 'defend', 1, 'A gel layer that soaks up poisons and ultraviolet.', { tox: 0.2, uv: 0.2, speed: 0.96 }),
  T('chloroplast', 'Chloroplasts', 0, 'feed', 2, 'Captured green lodgers turn sunlight into sugar.', { photo: 2.2 }),
  T('chemoenzyme', 'Sulphur enzymes', 0, 'feed', 2, 'Burns the minerals that pour from deep vents.', { chemo: 2.2, tox: 0.1 }),
  T('eyespot', 'Eyespot', 0, 'sense', 1, 'A pigment patch that tells light from dark.', { sense: 1.4 }),
  T('toxin', 'Toxin secretion', 0, 'attack', 2, 'Whatever bites this cell regrets it.', { retaliate: 0.5, attack: 0.1 }),
  T('pili', 'Barbed pili', 0, 'attack', 1, 'Hooked filaments that puncture neighbours.', { attack: 0.3 }),
  T('phago', 'Phagocytosis', 0, 'feed', 2, 'Wraps around smaller cells and digests them whole.', { meat: 0.3, attack: 0.15 }),
  T('endospore', 'Endospores', 0, 'defend', 2, 'Hard times are waited out inside a dormant shell.', { stress: 0.7 }),
  T('heatshock', 'Heat-shock proteins', 0, 'body', 1, 'Chaperone molecules keep the cell working across temperatures.', { thermoTol: 0.12 }),
  T('mitochondria', 'Mitochondria', 0, 'body', 3, 'An engulfed bacterium becomes a power plant.', { upkeep: 0.82, oxyTol: 0.1, speed: 1.08 }),
  T('nucleus', 'Nucleus', 0, 'body', 3, 'Genes move behind a membrane. Copying grows more careful.', { dna: 1.25, life: 1.2 }),
  T('vacuole', 'Gas vacuoles', 0, 'move', 1, 'Buoyancy bubbles let the cell hold any depth.', { habTol: 0.18 }),
  T('quorum', 'Quorum sensing', 0, 'mind', 2, 'Chemical gossip lets a crowd act as one.', { herd: 0.5, sense: 1.1 }),
  T('fission', 'Rapid fission', 0, 'repro', 1, 'Divides at the first opportunity.', { repro: 1.3 }),
  T('sex', 'Sexual reproduction', 0, 'repro', 2, 'Two parents shuffle their genes into every child. Partners take finding, and the young come slower. What it buys is change.', { sexual: true, repro: 0.88 }),

  // ── Era 1: colonies and simple bodies ──────────────────────────────────
  T('specialised', 'Specialised cells', 1, 'body', 2, 'Some cells feed, some defend, some breed.', { upkeep: 0.88, energy: 1.2 }),
  T('tentacles', 'Tentacles', 1, 'feed', 1, 'Trailing arms gather whatever drifts past.', { absorb: 0.8, attack: 0.15 }),
  T('stingers', 'Stinging cells', 1, 'attack', 2, 'Spring-loaded harpoons tipped with venom.', { venom: 0.5, retaliate: 0.3 }, { req: ['tentacles'] }),
  T('filter', 'Filter feeding', 1, 'feed', 1, 'Pumps water through itself and keeps the good parts.', { plant: 0.25, absorb: 0.4 }),
  T('holdfast', 'Holdfast', 1, 'body', 2, 'Anchors to the seabed and lets food come to it.', { upkeep: 0.62, speed: 0.4, photo: 1.4, chemo: 1.4 }, { excl: ['jet'] }),
  T('jet', 'Jet propulsion', 1, 'move', 2, 'Squeezes water out behind for bursts of speed.', { speed: 1.3, upkeep: 1.06 }, { excl: ['holdfast'] }),
  T('bell', 'Bell body', 1, 'body', 1, 'A pulsing dome that stores energy between meals.', { energy: 1.3 }),
  T('symbiont', 'Symbiotic algae', 1, 'feed', 2, 'Algae live in its tissues and pay rent in sugar.', { photo: 1.7 }),
  T('budding', 'Budding', 1, 'repro', 1, 'Young grow straight off the parent.', { repro: 1.3 }),
  T('regen', 'Regeneration', 1, 'defend', 2, 'Torn tissue grows back.', { regen: 0.6 }),
  T('mucus', 'Mucus coat', 1, 'defend', 1, 'A slippery layer that traps microbes and poisons.', { immune: 0.25, tox: 0.15 }),
  T('nervenet', 'Nerve net', 1, 'mind', 2, 'The first neurons link the colony together.', { sense: 1.25, think: 0.7 }),
  T('spicules', 'Spicules', 1, 'defend', 1, 'Needles of glass stiffen the body.', { defense: 0.2, retaliate: 0.2 }),
  T('biolum', 'Bioluminescence', 1, 'sense', 3, 'It glows. Hunters lose track of it in the flicker.', { camo: 0.2, sense: 1.15 }),
  T('gut', 'Gut cavity', 1, 'feed', 2, 'A stomach digests far more than a membrane can.', { plant: 0.15, meat: 0.15 }),

  // ── Era 2: animals of the sea ──────────────────────────────────────────
  T('eyes', 'Compound eyes', 2, 'sense', 1, 'A thousand lenses watch the water.', { sense: 1.5 }),
  T('jaws', 'Jaws', 2, 'attack', 2, 'Hinged, toothed, and a turning point in history.', { attack: 0.35, meat: 0.2 }),
  T('shell', 'Carapace', 2, 'defend', 1, 'Mineral plates turn bites into scratches.', { defense: 0.3, speed: 0.88 }),
  T('fins', 'Fins', 2, 'move', 1, 'Stabilisers and a tail that pushes real water.', { speed: 1.28 }),
  T('gills', 'Gills', 2, 'body', 1, 'Feathery organs pull oxygen from the sea.', { upkeep: 0.9, oxyTol: 0.12 }),
  T('lateral', 'Lateral line', 2, 'sense', 2, 'Feels movement in the water. Camouflage stops working on it.', { sense: 1.15, lateral: true }),
  T('swimbladder', 'Swim bladder', 2, 'move', 1, 'Hovers at any depth without effort.', { habTol: 0.2, upkeep: 0.95 }),
  T('electric', 'Electric organ', 2, 'attack', 3, 'Stuns prey and senses in the dark.', { attack: 0.25, sense: 1.2, retaliate: 0.25 }),
  T('ink', 'Ink cloud', 2, 'defend', 2, 'Vanishes behind a dark puff when attacked.', { ink: true }),
  T('schooling', 'Schooling', 2, 'mind', 1, 'Many bodies, one decision.', { herd: 0.8 }),
  T('spines', 'Spines', 2, 'defend', 1, 'A painful mouthful.', { retaliate: 0.45, defense: 0.08 }),
  T('venomgland', 'Venom glands', 2, 'attack', 2, 'A strike keeps working after it lands.', { venom: 0.6 }),
  T('radula', 'Grinding plates', 2, 'feed', 1, 'Rasps algae from rock.', { plant: 0.3 }),
  T('clutch', 'Egg clutches', 2, 'repro', 1, 'Hundreds of eggs. A few will make it.', { repro: 1.35 }, { req: ['sex'] }),
  T('brood', 'Brooding', 2, 'repro', 2, 'Guards its young until they can fend for themselves.', { brood: true }, { req: ['sex'] }),
  T('chromato', 'Chromatophores', 2, 'defend', 2, 'Skin that repaints itself to match the background.', { camo: 0.35 }),
  T('burrow', 'Burrowing', 2, 'defend', 1, 'Digs in when conditions turn.', { stress: 0.8, defense: 0.08 }),
  T('tetrapod', 'Lungs and limbs', 2, 'move', 3, 'Breathes air and walks. The shore is open.', { landOK: true, habTol: 0.1 }, { aiOnly: true }),

  // ── Era 3: the land ────────────────────────────────────────────────────
  T('skin', 'Waterproof skin', 3, 'body', 1, 'Holds water in. Dry country becomes livable.', { osmoTol: 0.2 }, { req: ['tetrapod'] }),
  T('amniote', 'Shelled egg', 3, 'repro', 2, 'A private pond for every embryo. No need to return to water.', { amniote: true, repro: 1.1 }, { req: ['tetrapod', 'sex'] }),
  T('legs', 'Strong legs', 3, 'move', 1, 'Limbs swing under the body and carry it faster.', { landSpeed: 1.35 }, { req: ['tetrapod'] }),
  T('claws', 'Claws', 3, 'attack', 1, 'For digging, climbing and opening things up.', { attack: 0.28 }),
  T('rumen', 'Fermenting gut', 3, 'feed', 2, 'Microbes break down tough plants in a vat of a stomach.', { plant: 0.35 }),
  T('smell', 'Keen smell', 3, 'sense', 1, 'Follows a scent trail for miles.', { sense: 1.35 }),
  T('scales', 'Scales', 3, 'defend', 1, 'Overlapping armour that also blocks the sun.', { defense: 0.18, uv: 0.2 }),
  T('tailclub', 'Tail club', 3, 'defend', 2, 'A bony mace for anything that comes too close.', { retaliate: 0.6, defense: 0.05 }),
  T('ectotherm', 'Basking', 3, 'body', 2, 'Lets the sun do the warming. Cheap to run.', { upkeep: 0.75, thermoTol: -0.05 }, { excl: ['endotherm'] }),
  T('poisonskin', 'Poison skin', 3, 'defend', 2, 'Bright colours, bad taste.', { retaliate: 0.4, venom: 0.2 }),
  T('fat', 'Fat reserves', 3, 'body', 1, 'A larder under the skin for lean seasons.', { energy: 1.4, thermoTol: 0.06 }),
  T('sail', 'Dorsal sail', 3, 'body', 2, 'A skin radiator for dumping and gathering heat.', { thermoTol: 0.14 }),
  T('ambush', 'Ambush instinct', 3, 'mind', 2, 'Waits motionless, then strikes once.', { attack: 0.2, camo: 0.2 }),

  T('endotherm', 'Warm blood', 3, 'body', 3, 'An inner furnace. Active in any weather, hungry always.', { thermoTol: 0.18, upkeep: 1.15, speed: 1.15, landSpeed: 1.1 }, { aiOnly: true, req: ['tetrapod'] }),

  // ── Era 4: beasts ──────────────────────────────────────────────────────
  T('fur', 'Fur and feathers', 4, 'body', 1, 'Insulation against cold.', { thermoTol: 0.16 }),
  T('pack', 'Pack hunting', 4, 'mind', 2, 'Hunters that plan together bring down giants.', { pack: 0.8 }),
  T('vigilance', 'Herd vigilance', 4, 'mind', 1, 'Many eyes. One alarm sends everyone running.', { herd: 0.8, sense: 1.15 }),
  T('wings', 'Wings', 4, 'move', 3, 'Leaves the ground and its barriers behind.', { flight: true, speed: 1.4, upkeep: 1.18 }),
  T('bigbrain', 'Large brain', 4, 'mind', 3, 'Expensive tissue that learns.', { think: 0.6, dna: 1.3, upkeep: 1.08 }),
  T('tools', 'Tool use', 4, 'mind', 3, 'A stick or a stone extends the body.', { attack: 0.25, plant: 0.2, meat: 0.1 }, { req: ['bigbrain'] }),
  T('livebirth', 'Live birth and milk', 4, 'repro', 2, 'Young are carried, then fed.', { brood: true, life: 1.15 }, { req: ['sex'] }),
  T('antlers', 'Horns and tusks', 4, 'attack', 1, 'Weapons that double as arguments.', { attack: 0.25, retaliate: 0.3 }),
  T('echo', 'Echolocation', 4, 'sense', 2, 'Sees with sound. Nothing hides.', { sense: 1.4, lateral: true }),
  T('hibernate', 'Hibernation', 4, 'body', 2, 'Sleeps through the hungry months.', { upkeep: 0.85, stress: 0.85 }),
  T('migrate', 'Migration instinct', 4, 'mind', 2, 'Feels the seasons turn and moves ahead of them.', { migrate: true, landSpeed: 1.1 }),
  T('plates', 'Armour plates', 4, 'defend', 1, 'Bone slabs under the skin.', { defense: 0.25, speed: 0.92 }),
  T('longneck', 'Long neck', 4, 'feed', 1, 'Reaches leaves no one else can.', { plant: 0.25, sense: 1.1 }),
  T('endurance', 'Endurance running', 4, 'move', 2, 'Never the fastest. Never stops.', { landSpeed: 1.2, upkeep: 0.92 }),
  T('omnivore', 'Omnivore teeth', 4, 'feed', 2, 'Molars and canines in one mouth.', { plant: 0.18, meat: 0.18 }),
  T('sapience', 'Sapience', 4, 'mind', 3, 'Something looks at the stars and wonders.', { dna: 1.5, think: 0.6, attack: 0.2 }, { req: ['bigbrain', 'tools'], playerOnly: true, final: true }),
];

// Keystones change the body plan and move the whole world into a new era.
export const KEYSTONES = [
  T('adhesion', 'Cell adhesion', 0, 'keystone', 3, 'Daughter cells stop drifting apart. A body begins.', { energy: 1.25, defense: 0.05 }),
  T('bilateral', 'Head and nerve cord', 1, 'keystone', 3, 'A front, a back, and a knot of nerves deciding where to go.', { sense: 1.2, speed: 1.15, think: 0.85 }),
  T('tetrapod', 'Lungs and limbs', 2, 'keystone', 3, 'Breathes air and walks. The shore is open.', { landOK: true, habTol: 0.1 }),
  T('endotherm', 'Warm blood', 3, 'keystone', 3, 'An inner furnace. Active in any weather, hungry always.', { thermoTol: 0.18, upkeep: 1.15, speed: 1.15, landSpeed: 1.1 }),
];

export const TRAIT_BY_ID = {};
for (const t of TRAITS) TRAIT_BY_ID[t.id] = t;
for (const t of KEYSTONES) TRAIT_BY_ID[t.id] = t;

export const KEYSTONE_NEED = 3; // traits from the current era before its keystone is offered

export function aggregateMods(traitIds) {
  const m = {
    speed: 1, sense: 1, upkeep: 1, energy: 1, photo: 1, chemo: 1, repro: 1, life: 1, dna: 1, landSpeed: 1, stress: 1, think: 1,
    attack: 0, defense: 0, plant: 0, meat: 0, tox: 0, uv: 0, thermoTol: 0, osmoTol: 0, oxyTol: 0, habTol: 0,
    herd: 0, pack: 0, camo: 0, immune: 0, retaliate: 0, venom: 0, absorb: 0, regen: 0,
    landOK: false, flight: false, ink: false, brood: false, lateral: false, migrate: false, amniote: false, sexual: false,
  };
  for (const id of traitIds) {
    const t = TRAIT_BY_ID[id];
    if (!t) continue;
    for (const k in t.mods) {
      const v = t.mods[k];
      if (typeof v === 'boolean') m[k] = m[k] || v;
      else if (MUL.has(k)) m[k] *= v;
      else m[k] += v;
    }
  }
  return m;
}

const CHIP = {
  speed: 'speed', sense: 'senses', upkeep: 'energy use', energy: 'energy store', photo: 'photosynthesis', chemo: 'chemosynthesis',
  repro: 'breeding rate', life: 'lifespan', dna: 'mutation gain', landSpeed: 'speed on land', stress: 'harm from environment', think: 'reaction time',
  attack: 'attack', defense: 'armour', plant: 'plant digestion', meat: 'meat digestion', tox: 'toxin resistance', uv: 'UV shielding',
  thermoTol: 'temperature range', osmoTol: 'salt and dryness range', oxyTol: 'oxygen range', habTol: 'habitat range',
  herd: 'herd defence', pack: 'pack attack', camo: 'camouflage', immune: 'immunity', retaliate: 'damage to attackers', venom: 'venom',
  absorb: 'feeding reach', regen: 'healing',
};
const FLAG = {
  landOK: 'Can walk on land', flight: 'Flies over any terrain', ink: 'Often escapes an attack', brood: 'Young start strong',
  lateral: 'Sees through camouflage', migrate: 'Seeks out good climate', amniote: 'Breeds freely on land',
  sexual: 'Genes recombine; mutations arise 4× as often',
};
const LOWER_IS_BETTER = new Set(['upkeep', 'stress', 'think']);

// Human-readable effect chips for a trait card: [{text, good}]
export function modChips(mods) {
  const out = [];
  for (const k in mods) {
    const v = mods[k];
    if (typeof v === 'boolean') { out.push({ text: FLAG[k], good: true }); continue; }
    let pct, good;
    if (MUL.has(k)) { pct = Math.round((v - 1) * 100); good = LOWER_IS_BETTER.has(k) ? pct < 0 : pct > 0; }
    else { pct = Math.round(v * 100); good = pct > 0; }
    out.push({ text: (pct > 0 ? '+' : '−') + Math.abs(pct) + '% ' + CHIP[k], good });
  }
  return out;
}

// ── Card drafting ────────────────────────────────────────────────────────

const TACTICS = [
  { id: 'boom', name: 'Population bloom', rarity: 1, desc: 'A run of good seasons. A dozen young appear at once.', chips: [{ text: '+12 offspring now', good: true }] },
  { id: 'mutagen', name: 'Hypermutation', rarity: 2, desc: 'Copying errors multiply. Selection has more to work with.', chips: [{ text: 'Genes drift 3× faster for a while', good: true }] },
  { id: 'steal', name: 'Borrowed genes', rarity: 3, desc: 'A rival\'s invention turns up in your own lineage.', chips: [{ text: 'Copy one trait from a rival', good: true }] },
  { id: 'refuge', name: 'Dormancy', rarity: 1, desc: 'Your kind hunkers down and waits.', chips: [{ text: '−60% harm from environment for a while', good: true }] },
  { id: 'adapt', name: 'Local adaptation', rarity: 2, desc: 'Each of your kind shifts toward the conditions where it lives now.', chips: [{ text: 'Climate genes snap toward local conditions', good: true }] },
];

const SHIFTABLE = GENES.filter(g => g.up || g.down).map(g => g.k);

export function eligibleTraits(sp, eraIdx, isPlayer) {
  const have = new Set(sp.traits);
  return TRAITS.filter(t => {
    if (have.has(t.id)) return false;
    if (t.era > eraIdx) return false;
    if (t.era > sp.plan) return false;
    if (t.aiOnly && isPlayer) return false;
    if (t.playerOnly && !isPlayer) return false;
    if (t.req && !t.req.every(r => have.has(r))) return false;
    if (t.excl && t.excl.some(r => have.has(r))) return false;
    if (t.id === 'tetrapod' && eraIdx < 3) return false;
    if (t.id === 'endotherm' && eraIdx < 4) return false;
    return true;
  });
}

export function eraTraitCount(sp, eraIdx) {
  let n = 0;
  for (const id of sp.traits) { const t = TRAIT_BY_ID[id]; if (t && t.era === eraIdx && t.cat !== 'keystone') n++; }
  return n;
}

function shiftCard(rng, landEra) {
  const k = rng.pick(SHIFTABLE);
  const g = GENES[GI[k]];
  const dir = g.up && g.down ? (rng.chance(0.5) ? 1 : -1) : g.up ? 1 : -1;
  const amt = Math.round(rng.range(0.14, 0.24) * 100) / 100;
  let name = dir > 0 ? g.up : g.down;
  if (k === 'habitat' && landEra) name = dir > 0 ? 'Landward' : 'Seaward';
  const toward = k === 'habitat' && landEra ? (dir > 0 ? 'terrestrial' : 'aquatic') : (dir > 0 ? g.hi : g.lo);
  return {
    type: 'shift', id: 'shift:' + k + ':' + dir, name, rarity: 1, cat: 'shift', gene: k, dir, amt,
    desc: g.d,
    chips: [{ text: g.n + ' shifts ' + Math.round(amt * 100) + '% toward ' + toward, good: true }],
  };
}

export function draftCards(rng, sp, eraIdx, isPlayer, count = 3) {
  const cards = [];
  const pool = eligibleTraits(sp, eraIdx, isPlayer);
  const used = new Set();
  const landEra = eraIdx >= 3;
  for (let slot = 0; slot < count; slot++) {
    const roll = rng.next();
    let card = null;
    const avail = pool.filter(t => !used.has(t.id));
    const wantTrait = (slot === 0 && avail.length > 0) || (roll < 0.58 && avail.length > 0);
    if (wantTrait) {
      // sex is the gate to the animal ages: once the lineage is established it is always on the table
      const sexNow = slot === 0 && isPlayer && (eraIdx >= 1 || sp.cards >= 2) ? avail.find(x => x.id === 'sex') : null;
      const t = sexNow || rng.weighted(avail, x => (x.era === eraIdx ? 3 : 1) * (x.final ? 4 : 1) * (x.id === 'sex' ? 3 : 1) / x.rarity);
      card = { type: 'trait', id: t.id, name: t.name, rarity: t.rarity, cat: t.cat, desc: t.desc, chips: modChips(t.mods), era: t.era };
    } else if (roll > 0.86) {
      const tc = rng.pick(TACTICS);
      if (!used.has(tc.id)) card = { type: 'tactic', cat: 'tactic', ...tc };
    }
    if (!card) {
      for (let tries = 0; tries < 6 && (!card || used.has(card.id)); tries++) card = shiftCard(rng, landEra);
    }
    used.add(card.id);
    cards.push(card);
  }
  return cards;
}

export function keystoneCard(sp, eraIdx) {
  if (eraIdx >= KEYSTONES.length) return null;
  if (sp.plan > eraIdx) return null;
  const k = KEYSTONES[eraIdx];
  const have = eraTraitCount(sp, eraIdx);
  // a head and a nerve cord are built by an embryo, and embryos come from sex
  const needsSex = k.id === 'bilateral' && !sp.traits.includes('sex');
  return {
    type: 'keystone', id: k.id, name: k.name, rarity: 4, cat: 'keystone', desc: k.desc, chips: modChips(k.mods),
    locked: have < KEYSTONE_NEED || needsSex, have, need: KEYSTONE_NEED, needsSex,
  };
}
