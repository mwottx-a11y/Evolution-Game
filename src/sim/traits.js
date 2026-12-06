// Discrete innovations. A species either has one or it does not. They arise
// on their own as a lineage breeds; nobody picks them. Numbers on continuous
// genes are tuned by selection; these are the leaps.
//
// mods: keys in MUL multiply, every other numeric key adds, booleans are flags.
// k: which kingdoms can evolve it (M microbe, P plant, F fungus, A animal); none = any.
// era: the body-plan tier it belongs to (0 single cell … 4).

export const MUL = new Set(['speed', 'sense', 'upkeep', 'energy', 'photo', 'chemo', 'decomp', 'repro', 'life', 'dna', 'landSpeed', 'stress', 'think', 'nutr', 'reach', 'shed']);

const T = (id, name, era, cat, rarity, desc, mods, extra = {}) => ({ id, name, era, cat, rarity, desc, mods, ...extra });
const MA = { k: 'MA' }, A = { k: 'A' }, P = { k: 'P' }, F = { k: 'F' };

// rarity: 1 common, 2 uncommon, 3 rare
export const TRAITS = [
  // ── Tier 0: single cells ───────────────────────────────────────────────
  T('flagellum', 'Flagellum', 0, 'move', 1, 'A whip-like tail drives the cell forward.', { speed: 1.35, upkeep: 1.06 }, MA),
  T('cilia', 'Cilia', 0, 'move', 1, 'A fringe of beating hairs sweeps food toward the cell.', { speed: 1.12, absorb: 0.5 }, MA),
  T('cellwall', 'Cell wall', 0, 'defend', 1, 'A rigid coat that resists attack and osmotic shock.', { defense: 0.22, osmoTol: 0.12, speed: 0.92 }),
  T('capsule', 'Slime capsule', 0, 'defend', 1, 'A gel layer that soaks up poisons and ultraviolet.', { tox: 0.2, uv: 0.2, speed: 0.96 }),
  T('chloroplast', 'Chloroplasts', 0, 'feed', 2, 'Green lodgers that turn sunlight into sugar. The name for a line whose numbers have carried it into living on light.', {}, { k: 'MP' }),
  T('chemoenzyme', 'Sulphur enzymes', 0, 'feed', 2, 'Burns the minerals that pour from deep vents. The name for a line that has come to live on them.', {}, { k: 'M' }),
  T('saprotroph', 'Rot enzymes', 0, 'feed', 2, 'Digests the dead from the outside in, and frees what they were made of. The name for a line that has come to live on them.', {}, { k: 'MF' }),
  T('eyespot', 'Eyespot', 0, 'sense', 1, 'A pigment patch that tells light from dark.', { sense: 1.4 }, MA),
  T('toxin', 'Toxin secretion', 0, 'attack', 2, 'Whatever bites this cell regrets it.', { retaliate: 0.5, attack: 0.1 }),
  T('pili', 'Barbed pili', 0, 'attack', 1, 'Hooked filaments that puncture neighbours.', { attack: 0.3 }, MA),
  T('phago', 'Phagocytosis', 0, 'feed', 2, 'Wraps around smaller cells and digests them whole. The name for a line that has come to live by hunting.', {}, MA),
  T('endospore', 'Endospores', 0, 'defend', 2, 'Hard times are waited out inside a dormant shell.', { stress: 0.7 }),
  T('heatshock', 'Heat-shock proteins', 0, 'body', 1, 'Chaperone molecules keep the cell working across temperatures.', { thermoTol: 0.12 }),
  T('mitochondria', 'Mitochondria', 0, 'body', 3, 'An engulfed bacterium becomes a power plant.', { upkeep: 0.82, oxyTol: 0.1, speed: 1.08 }),
  T('nucleus', 'Nucleus', 0, 'body', 3, 'Genes move behind a membrane. Copying grows more careful.', { dna: 1.25, life: 1.2 }),
  T('vacuole', 'Gas vacuoles', 0, 'move', 1, 'Buoyancy bubbles let the cell hold any depth.', { habTol: 0.18 }),
  T('quorum', 'Quorum sensing', 0, 'mind', 2, 'Chemical gossip lets a crowd act as one.', { herd: 0.5, sense: 1.1 }, MA),
  T('fission', 'Rapid fission', 0, 'repro', 1, 'Divides at the first opportunity.', { repro: 1.3 }),
  T('sex', 'Sexual reproduction', 0, 'repro', 2, 'Two parents shuffle their genes into every child when a partner is near, and it buds alone when none is. Where the parents differ, the child has some traits from each. Pairing lets a cell mend damaged genes against the copy its partner carries, so the line lives longer, and shuffled young are harder for a sickness to learn.', { sexual: true, immune: 0.12, life: 1.2 }),

  // ── Tier 1: colonies ───────────────────────────────────────────────────
  T('specialised', 'Specialised cells', 1, 'body', 2, 'Some cells feed, some defend, some breed.', { upkeep: 0.88, energy: 1.2 }),
  T('budding', 'Budding', 1, 'repro', 1, 'Young grow straight off the parent.', { repro: 1.3 }),
  T('regen', 'Regeneration', 1, 'defend', 2, 'Torn tissue grows back.', { regen: 0.6 }),
  T('mucus', 'Mucus coat', 1, 'defend', 1, 'A slippery layer that traps microbes and poisons.', { immune: 0.25, tox: 0.15 }),
  T('biolum', 'Bioluminescence', 1, 'sense', 3, 'It glows. Hunters lose track of it in the flicker.', { camo: 0.2, sense: 1.15 }),
  T('tentacles', 'Tentacles', 1, 'feed', 1, 'Trailing arms gather whatever drifts past.', { absorb: 0.8, attack: 0.15 }, A),
  T('stingers', 'Stinging cells', 1, 'attack', 2, 'Spring-loaded harpoons tipped with venom.', { venom: 0.5, retaliate: 0.3 }, { k: 'A', req: ['tentacles'] }),
  T('filter', 'Filter feeding', 1, 'feed', 1, 'Pumps water through itself and keeps the good parts.', { plant: 0.25, absorb: 0.4 }, A),
  T('jet', 'Jet propulsion', 1, 'move', 2, 'Squeezes water out behind for bursts of speed.', { speed: 1.3, upkeep: 1.06 }, A),
  T('bell', 'Bell body', 1, 'body', 1, 'A pulsing dome that stores energy between meals.', { energy: 1.3 }, A),
  T('nervenet', 'Nerve net', 1, 'mind', 2, 'The first neurons link the colony together.', { sense: 1.25, think: 0.7 }, A),
  T('spicules', 'Spicules', 1, 'defend', 1, 'Needles of glass stiffen the body.', { defense: 0.2, retaliate: 0.2 }, A),
  T('gut', 'Gut cavity', 1, 'feed', 2, 'A stomach digests far more than a membrane can.', { plant: 0.15, meat: 0.15 }, A),
  T('filament', 'Filaments', 1, 'body', 1, 'Cells in chains reach up toward the light.', { photo: 1.2 }, P),
  T('holdfast', 'Holdfast', 1, 'body', 2, 'Anchors to the bed and lets the light come to it.', { upkeep: 0.7, speed: 0.4, photo: 1.25 }, P),
  T('pigments', 'Accessory pigments', 1, 'feed', 1, 'Reds and browns that catch the light green misses.', { photo: 1.15, uv: 0.2 }, P),
  T('mucilage', 'Mucilage sheath', 1, 'defend', 1, 'A slick jacket against grazers and drying.', { defense: 0.15, osmoTol: 0.1 }, P),
  T('zoospore', 'Swimming spores', 1, 'repro', 1, 'Offspring swim off to find their own patch.', { reach: 1.6, repro: 1.1 }, P),
  T('calcify', 'Chalk skeleton', 1, 'defend', 2, 'Lays down lime. Hard to chew.', { defense: 0.3, upkeep: 1.05 }, P),
  T('exoenzyme', 'Exo-enzymes', 1, 'feed', 1, 'Digestion leaks out into the surroundings.', { decomp: 1.3 }, F),
  T('slimemould', 'Creeping body', 1, 'move', 1, 'The whole colony flows toward its next meal.', { speed: 1.4 }, F),
  T('chitin', 'Chitin walls', 1, 'defend', 1, 'Tough, light, hard to digest.', { defense: 0.25, osmoTol: 0.1 }, F),
  T('sporecloud', 'Spore cloud', 1, 'repro', 1, 'Countless spores ride the currents.', { reach: 1.7, repro: 1.1 }, F),
  T('antibiotic', 'Antibiotics', 1, 'defend', 2, 'Chemical warfare against microbes.', { immune: 0.3, retaliate: 0.3 }, F),

  // ── Tier 2: bodies in the sea ──────────────────────────────────────────
  T('eyes', 'Compound eyes', 2, 'sense', 1, 'A thousand lenses watch the water.', { sense: 1.5 }, A),
  T('jaws', 'Jaws', 2, 'attack', 2, 'Hinged, toothed, and a turning point in history.', { attack: 0.35, meat: 0.2 }, A),
  T('shell', 'Carapace', 2, 'defend', 1, 'Mineral plates turn bites into scratches.', { defense: 0.3, speed: 0.88 }, A),
  T('fins', 'Fins', 2, 'move', 1, 'Stabilisers and a tail that pushes real water.', { speed: 1.28 }, A),
  T('gills', 'Gills', 2, 'body', 1, 'Feathery organs pull oxygen from the sea.', { upkeep: 0.9, oxyTol: 0.12 }, A),
  T('lateral', 'Lateral line', 2, 'sense', 2, 'Feels movement in the water. Camouflage stops working on it.', { sense: 1.15, lateral: true }, A),
  T('swimbladder', 'Swim bladder', 2, 'move', 1, 'Hovers at any depth without effort.', { habTol: 0.2, upkeep: 0.95 }, A),
  T('electric', 'Electric organ', 2, 'attack', 3, 'Stuns prey and senses in the dark.', { attack: 0.25, sense: 1.2, retaliate: 0.25 }, A),
  T('ink', 'Ink cloud', 2, 'defend', 2, 'Vanishes behind a dark puff when attacked.', { ink: true }, A),
  T('schooling', 'Schooling', 2, 'mind', 1, 'Many bodies, one decision.', { herd: 0.8 }, A),
  T('spines', 'Spines', 2, 'defend', 1, 'A painful mouthful.', { retaliate: 0.45, defense: 0.08 }, A),
  T('venomgland', 'Venom glands', 2, 'attack', 2, 'A strike keeps working after it lands.', { venom: 0.6 }, A),
  T('radula', 'Grinding plates', 2, 'feed', 1, 'Rasps algae from rock.', { plant: 0.3 }, A),
  T('clutch', 'Egg clutches', 2, 'repro', 1, 'Hundreds of eggs. A few will make it.', { repro: 1.35 }, { k: 'A', req: ['sex'] }),
  T('brood', 'Brooding', 2, 'repro', 2, 'Guards its young until they can fend for themselves.', { brood: true }, { k: 'A', req: ['sex'] }),
  T('chromato', 'Chromatophores', 2, 'defend', 2, 'Skin that repaints itself to match the background.', { camo: 0.35 }, A),
  T('burrow', 'Burrowing', 2, 'defend', 1, 'Digs in when conditions turn.', { stress: 0.8, defense: 0.08 }, A),
  T('fronds', 'Fronds', 2, 'feed', 1, 'Broad blades spread to the light.', { photo: 1.3 }, P),
  T('bladders', 'Air bladders', 2, 'body', 1, 'Floats hold the blades up near the surface.', { habTol: 0.2, photo: 1.1 }, P),
  T('bittersap', 'Bitter sap', 2, 'defend', 2, 'Tastes of regret.', { retaliate: 0.5 }, P),
  T('stipe', 'Tough stipe', 2, 'defend', 1, 'A leathery stalk that outlasts storms and teeth.', { defense: 0.25, life: 1.2 }, P),
  T('nfix', 'Nitrogen fixing', 2, 'feed', 2, 'Lodger bacteria make fertiliser out of thin air.', { nutr: 0.45 }, P),
  T('alternation', 'Alternating generations', 2, 'repro', 2, 'One generation makes spores, the next makes sex cells.', { repro: 1.25 }, { k: 'P', req: ['sex'] }),
  T('rhizoid', 'Rhizoids', 2, 'feed', 1, 'Fine threads work into whatever has died.', { decomp: 1.25, stress: 0.9 }, F),
  T('yeasting', 'Fermentation', 2, 'body', 1, 'Lives with oxygen or without it.', { oxyTol: 0.25 }, F),
  T('mycotoxin', 'Mycotoxins', 2, 'defend', 2, 'Poison in every bite.', { retaliate: 0.6, venom: 0.3 }, F),
  T('sclerotia', 'Resting bodies', 2, 'defend', 1, 'Hard knots that sit out bad years.', { stress: 0.7, life: 1.2 }, F),
  T('lichen', 'Lichen partnership', 2, 'body', 2, 'Algae move in. Together they cling where neither could alone.', { uv: 0.3, thermoTol: 0.12, osmoTol: 0.12, decomp: 1.1 }, F),

  // ── Tier 3: the land ───────────────────────────────────────────────────
  T('skin', 'Waterproof skin', 3, 'body', 1, 'Holds water in. Dry country becomes livable.', { osmoTol: 0.2 }, A),
  T('amniote', 'Shelled egg', 3, 'repro', 2, 'A private pond for every embryo. No need to return to water.', { amniote: true, repro: 1.1 }, { k: 'A', req: ['sex'] }),
  T('legs', 'Strong legs', 3, 'move', 1, 'Limbs swing under the body and carry it faster.', { landSpeed: 1.35 }, A),
  T('claws', 'Claws', 3, 'attack', 1, 'For digging, climbing and opening things up.', { attack: 0.28 }, A),
  T('rumen', 'Fermenting gut', 3, 'feed', 2, 'Microbes break down tough plants in a vat of a stomach.', { plant: 0.35 }, A),
  T('smell', 'Keen smell', 3, 'sense', 1, 'Follows a scent trail for miles.', { sense: 1.35 }, A),
  T('scales', 'Scales', 3, 'defend', 1, 'Overlapping armour that also blocks the sun.', { defense: 0.18, uv: 0.2 }, A),
  T('tailclub', 'Tail club', 3, 'defend', 2, 'A bony mace for anything that comes too close.', { retaliate: 0.6, defense: 0.05 }, A),
  T('ectotherm', 'Basking', 3, 'body', 2, 'Lets the sun do the warming. Cheap to run.', { upkeep: 0.75, thermoTol: -0.05 }, { k: 'A', excl: ['endotherm'] }),
  T('poisonskin', 'Poison skin', 3, 'defend', 2, 'Bright colours, bad taste.', { retaliate: 0.4, venom: 0.2 }, A),
  T('fat', 'Fat reserves', 3, 'body', 1, 'A larder under the skin for lean seasons.', { energy: 1.4, thermoTol: 0.06 }, A),
  T('sail', 'Dorsal sail', 3, 'body', 2, 'A skin radiator for dumping and gathering heat.', { thermoTol: 0.14 }, A),
  T('ambush', 'Ambush instinct', 3, 'mind', 2, 'Waits motionless, then strikes once.', { attack: 0.2, camo: 0.2 }, A),
  T('cuticle', 'Waxy cuticle', 3, 'body', 1, 'A waterproof skin for leaves.', { osmoTol: 0.22 }, P),
  T('roots', 'Deep roots', 3, 'feed', 1, 'Mines the soil and holds on through drought.', { nutr: 0.6, stress: 0.85 }, P),
  T('leaves', 'Broad leaves', 3, 'feed', 1, 'Solar panels, held out flat.', { photo: 1.35, upkeep: 1.05 }, P),
  T('thorns', 'Thorns', 3, 'defend', 2, 'Browsers learn quickly.', { retaliate: 0.6, defense: 0.1 }, P),
  T('windspore', 'Wind-borne spores', 3, 'repro', 1, 'Dust that travels on the weather.', { reach: 1.8 }, P),
  T('stomata', 'Stomata', 3, 'body', 1, 'Pores that open and shut with the weather.', { thermoTol: 0.1, upkeep: 0.92 }, P),
  T('mycorrhiza', 'Mycorrhiza', 3, 'feed', 2, 'Threads wrap plant roots and trade minerals for sugar.', { decomp: 1.2, energy: 1.2 }, F),
  T('rot', 'Wood rot', 3, 'feed', 1, 'Nothing else can digest a fallen trunk.', { decomp: 1.4 }, F),
  T('cords', 'Mycelial cords', 3, 'body', 1, 'Rope-like strands carry food across bare ground.', { reach: 1.5, energy: 1.3 }, F),
  T('melanin', 'Melanin', 3, 'defend', 1, 'Dark pigment that shrugs off sun and heat.', { uv: 0.3, thermoTol: 0.1 }, F),
  T('drytol', 'Drought dormancy', 3, 'body', 1, 'Dries to a crisp, then wakes with the rain.', { osmoTol: 0.22 }, F),

  // ── Tier 4: forests and beasts ─────────────────────────────────────────
  T('fur', 'Fur and feathers', 4, 'body', 1, 'Insulation against cold.', { thermoTol: 0.16 }, A),
  T('pack', 'Pack hunting', 4, 'mind', 2, 'Hunters that plan together bring down giants.', { pack: 0.8 }, A),
  T('vigilance', 'Herd vigilance', 4, 'mind', 1, 'Many eyes. One alarm sends everyone running.', { herd: 0.8, sense: 1.15 }, A),
  T('wings', 'Wings', 4, 'move', 3, 'Leaves the ground and its barriers behind.', { flight: true, speed: 1.4, upkeep: 1.18 }, A),
  T('bigbrain', 'Large brain', 4, 'mind', 3, 'Expensive tissue that learns.', { think: 0.6, dna: 1.3, upkeep: 1.08 }, A),
  T('tools', 'Tool use', 4, 'mind', 3, 'A stick or a stone extends the body.', { attack: 0.25, plant: 0.2, meat: 0.1 }, { k: 'A', req: ['bigbrain'] }),
  T('livebirth', 'Live birth and milk', 4, 'repro', 2, 'Young are carried, then fed.', { brood: true, life: 1.15 }, { k: 'A', req: ['sex'] }),
  T('antlers', 'Horns and tusks', 4, 'attack', 1, 'Weapons that double as arguments.', { attack: 0.25, retaliate: 0.3 }, A),
  T('echo', 'Echolocation', 4, 'sense', 2, 'Sees with sound. Nothing hides.', { sense: 1.4, lateral: true }, A),
  T('hibernate', 'Hibernation', 4, 'body', 2, 'Sleeps through the hungry months.', { upkeep: 0.85, stress: 0.85 }, A),
  T('migrate', 'Migration instinct', 4, 'mind', 2, 'Feels the seasons turn and moves ahead of them.', { migrate: true, landSpeed: 1.1 }, A),
  T('plates', 'Armour plates', 4, 'defend', 1, 'Bone slabs under the skin.', { defense: 0.25, speed: 0.92 }, A),
  T('longneck', 'Long neck', 4, 'feed', 1, 'Reaches leaves no one else can.', { plant: 0.25, sense: 1.1 }, A),
  T('endurance', 'Endurance running', 4, 'move', 2, 'Never the fastest. Never stops.', { landSpeed: 1.2, upkeep: 0.92 }, A),
  T('omnivore', 'Omnivore teeth', 4, 'feed', 2, 'Molars and canines in one mouth.', { plant: 0.18, meat: 0.18 }, A),
  T('sapience', 'Sapience', 4, 'mind', 3, 'Something looks at the stars and wonders.', { dna: 1.5, think: 0.6, attack: 0.2 }, { k: 'A', req: ['bigbrain', 'tools'], final: true }),
  T('wood', 'Wood', 4, 'body', 1, 'Dead cells stacked into a tower.', { energy: 1.5, life: 1.6, defense: 0.2 }, P),
  T('flowers', 'Flowers', 4, 'repro', 2, 'An advertisement, with a bribe attached.', { repro: 1.3 }, { k: 'P', req: ['sex'] }),
  T('fruit', 'Fruit', 4, 'repro', 2, 'Seeds wrapped in a meal, carried off by whoever eats it.', { reach: 1.6, shed: 1.3 }, P),
  T('needles', 'Needles', 4, 'body', 1, 'Leaves built for frost and drought.', { thermoTol: 0.16, osmoTol: 0.1 }, P),
  T('resin', 'Resin', 4, 'defend', 1, 'Sticky, antiseptic and bad to eat.', { immune: 0.3, retaliate: 0.3 }, P),
  T('canopy', 'Canopy', 4, 'feed', 2, 'A roof of leaves that takes the light first.', { photo: 1.4, upkeep: 1.1 }, P),
  T('deciduous', 'Leaf drop', 4, 'body', 1, 'Sheds everything and waits for spring.', { stress: 0.8, upkeep: 0.9 }, P),
  T('cap', 'Gilled cap', 4, 'repro', 1, 'An umbrella packed with spore-making surface.', { repro: 1.3 }, F),
  T('puffball', 'Puffball', 4, 'repro', 1, 'One raindrop, a million spores.', { reach: 2 }, F),
  T('truffle', 'Truffles', 4, 'repro', 2, 'Smells irresistible. Animals dig it up and spread it.', { repro: 1.15, shed: 1.5 }, F),
  T('bracket', 'Bracket shelves', 4, 'body', 1, 'Woody shelves that last for years.', { life: 1.6, energy: 1.3 }, F),
  T('deathcap', 'Death cap', 4, 'defend', 2, 'Looks edible.', { retaliate: 0.8, venom: 0.4 }, F),
];

// Keystones change the body plan. The first lineage to take each one opens a new age for the planet.
// Plants, fungi and animals share the first and then climb their own ladders.
// Sex comes before bodies, as it did: only a line that already has it can take the first step, so
// everything with more than one cell has two parents when it can.
const ADHESION = T('adhesion', 'Cell adhesion', 0, 'keystone', 3, 'Daughter cells stop drifting apart. A body begins: too big to swallow, and cheaper to run for its size. Only a line that already has sex takes this step.', { energy: 1.25, defense: 0.05, upkeep: 0.85, life: 1.15 }, { plan: 1, req: ['sex'] });
export const KEYSTONES = {
  A: [ADHESION,
    T('bilateral', 'Head and nerve cord', 1, 'keystone', 3, 'A front, a back, and a knot of nerves deciding where to go.', { sense: 1.2, speed: 1.15, think: 0.85 }, { plan: 2, req: ['sex'] }),
    T('tetrapod', 'Lungs and limbs', 2, 'keystone', 3, 'Breathes air and walks. The shore is open.', { landOK: true, habTol: 0.1 }, { plan: 3 }),
    T('endotherm', 'Warm blood', 3, 'keystone', 3, 'An inner furnace. Active in any weather, hungry always.', { thermoTol: 0.18, upkeep: 1.15, speed: 1.15, landSpeed: 1.1 }, { plan: 4 })],
  P: [ADHESION,
    T('tissue', 'Stalk and blade', 1, 'keystone', 3, 'Cells commit to being root, stem or leaf. The body stays where it grows.', { photo: 1.15, energy: 1.3 }, { plan: 2 }),
    T('vascular', 'Veins and roots', 2, 'keystone', 3, 'Plumbing that lifts water out of the ground. The land turns green.', { landOK: true, habTol: 0.12, osmoTol: 0.08 }, { plan: 3 }),
    T('seed', 'Seeds', 3, 'keystone', 3, 'An embryo packed with lunch and a coat. Forests follow.', { amniote: true, energy: 1.3, life: 1.3 }, { plan: 4, req: ['sex'] })],
  F: [ADHESION,
    T('hyphae', 'Hyphae', 1, 'keystone', 3, 'Threads one cell wide that grow through their food.', { decomp: 1.15, energy: 1.2 }, { plan: 2 }),
    T('mycelium', 'Mycelium', 2, 'keystone', 3, 'A web of threads that can live in soil. The dead of the land have a use.', { landOK: true, habTol: 0.12, osmoTol: 0.08 }, { plan: 3 }),
    T('fruiting', 'Fruiting bodies', 3, 'keystone', 3, 'The web sends up towers to cast its spores on the wind.', { amniote: true, reach: 1.4, life: 1.2 }, { plan: 4 })],
};

export const TRAIT_BY_ID = {};
for (const t of TRAITS) TRAIT_BY_ID[t.id] = t;
for (const k in KEYSTONES) for (const t of KEYSTONES[k]) TRAIT_BY_ID[t.id] = t;

export const KEYSTONE_NEED = 1; // traits of a lineage's current tier before its keystone can arise

// The next rung for a lineage. A microbe's kingdom is settled by how it makes its living (guild:
// 0 light, 1 minerals, 2 decay, 3 grazing, 4 hunting); mineral eaters stay microbes.
export function kingdomForGuild(guild) { return guild === 0 ? 'P' : guild === 2 ? 'F' : guild === 1 ? 'M' : 'A'; }
export function keystoneFor(sp) {
  if (sp.plan === 0) return sp.guild === 1 ? null : ADHESION;
  const ladder = KEYSTONES[sp.kingdom];
  return (ladder && ladder[sp.plan]) || null;
}

export function aggregateMods(traitIds) {
  const m = {
    speed: 1, sense: 1, upkeep: 1, energy: 1, photo: 1, chemo: 1, decomp: 1, repro: 1, life: 1, dna: 1, landSpeed: 1, stress: 1, think: 1, nutr: 1, reach: 1, shed: 1,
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
  decomp: 'decay feeding', nutr: 'nutrient need', reach: 'dispersal', shed: 'edible growth',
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
const LOWER_IS_BETTER = new Set(['upkeep', 'stress', 'think', 'nutr']);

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

export function eligibleTraits(sp) {
  const have = new Set(sp.traits), K = sp.kingdom || 'M';
  return TRAITS.filter(t => {
    if (have.has(t.id) || t.era > sp.plan) return false;
    if (t.k && !t.k.includes(K)) return false;
    if (t.req && !t.req.every(r => have.has(r))) return false;
    if (t.excl && t.excl.some(r => have.has(r))) return false;
    return true;
  });
}

export function tierTraitCount(sp, tier) {
  let n = 0;
  for (const id of sp.traits) { const t = TRAIT_BY_ID[id]; if (t && t.era === tier && t.cat !== 'keystone') n++; }
  return n;
}
