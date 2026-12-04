// The heritable, continuously varying genes. Every organism carries one value
// in 0..1 for each. Offspring copy their parent's values with small mutations,
// so these drift under natural selection. Nobody steers them.

export const GENES = [
  { k: 'size',     n: 'Size',        lo: 'tiny',      hi: 'huge',      up: 'Gigantism',        down: 'Miniaturisation', d: 'Large bodies hit harder and store more energy, but eat more and breed slowly.' },
  { k: 'speed',    n: 'Speed',       lo: 'sluggish',  hi: 'swift',     up: 'Fleetness',        down: 'Energy saver',    d: 'Fast movers catch food and escape, and pay for it in energy.' },
  { k: 'sense',    n: 'Senses',      lo: 'dull',      hi: 'keen',      up: 'Keen senses',      down: null,              d: 'How far an organism notices food, prey and danger.' },
  { k: 'metab',    n: 'Metabolism',  lo: 'slow burn', hi: 'fast burn', up: 'Fast metabolism',  down: 'Slow burn',       d: 'A fast metabolism moves and breeds quicker and starves quicker.' },
  { k: 'diet',     n: 'Diet',        lo: 'grazer',    hi: 'hunter',    up: 'Taste for flesh',  down: 'Grazer\'s gut',   d: 'Low values digest plants well, high values digest meat well.' },
  { k: 'aggro',    n: 'Aggression',  lo: 'timid',     hi: 'fierce',    up: 'Ferocity',         down: 'Docility',        d: 'Fierce organisms pick fights and stand their ground.' },
  { k: 'armor',    n: 'Armour',      lo: 'soft',      hi: 'plated',    up: 'Thick hide',       down: null,              d: 'Blunts attacks. Heavy, so it slows the wearer.' },
  { k: 'weapon',   n: 'Weapons',     lo: 'harmless',  hi: 'deadly',    up: 'Sharper weapons',  down: null,              d: 'Damage dealt per strike. Costly to grow and maintain.' },
  { k: 'thermo',   n: 'Temperature', lo: 'cold',      hi: 'hot',       up: 'Heat adapted',     down: 'Cold adapted',    d: 'The temperature this body runs best at.' },
  { k: 'osmo',     n: 'Salt / dryness', lo: 'fresh, humid', hi: 'salty, arid', up: 'Brine and drought adapted', down: 'Fresh and humid adapted', d: 'In water, the salinity it thrives in. On land, how dry.' },
  { k: 'toxRes',   n: 'Toxin resistance', lo: 'sensitive', hi: 'immune', up: 'Detox enzymes',  down: null,              d: 'Tolerance of poisoned water and soil.' },
  { k: 'uvRes',    n: 'UV shielding', lo: 'bare',     hi: 'pigmented', up: 'Pigment shield',   down: null,              d: 'Protection from ultraviolet light in bright places.' },
  { k: 'aerobic',  n: 'Oxygen use',  lo: 'anaerobe',  hi: 'aerobe',    up: 'Oxygen breather',  down: 'Anaerobic',       d: 'Oxygen poisons anaerobes and powers aerobes.' },
  { k: 'habitat',  n: 'Habitat',     lo: 'shallow',   hi: 'deep',      up: 'Deepward',         down: 'Shoreward',       d: 'Where it is at home. Depth at first, later water against land.' },
  { k: 'fecund',   n: 'Fecundity',   lo: 'few, strong young', hi: 'many, weak young', up: 'Brood swarm', down: 'Few, strong young', d: 'Many cheap offspring or a few well provisioned ones.' },
  { k: 'longevity',n: 'Lifespan',    lo: 'brief',     hi: 'long',      up: 'Long lived',       down: null,              d: 'Maximum age. Long lives mature slowly.' },
  { k: 'social',   n: 'Sociality',   lo: 'solitary',  hi: 'gregarious', up: 'Gregarious',      down: 'Solitary',        d: 'Herds share defence and share disease.' },
  { k: 'camo',     n: 'Camouflage',  lo: 'obvious',   hi: 'cryptic',   up: 'Cryptic',          down: null,              d: 'Harder for others to notice.' },
  { k: 'immune',   n: 'Immunity',    lo: 'frail',     hi: 'robust',    up: 'Robust immunity',  down: null,              d: 'Resistance to plague.' },
  { k: 'photo',    n: 'Photosynthesis', lo: 'none',   hi: 'sun eater', up: 'Sun eater',        down: null,              d: 'Energy drawn from light. Works best standing still.' },
  { k: 'chemo',    n: 'Chemosynthesis', lo: 'none',   hi: 'rock eater', up: 'Rock eater',      down: null,              d: 'Energy drawn from mineral vents.' },
  { k: 'brain',    n: 'Cunning',     lo: 'reflex',    hi: 'clever',    up: 'Cunning',          down: null,              d: 'Quicker decisions. Brains are expensive tissue.' },
  { k: 'decomp',   n: 'Decay feeding', lo: 'none',     hi: 'rot eater', up: 'Rot eater',        down: null,              d: 'Energy drawn from dead matter. Gives its nutrients back to water and soil.' },
  { k: 'hue',      n: 'Colour',      lo: '',          hi: '',          up: null,               down: null,              d: 'Pigment. Drifts freely.' },
];

export const NG = GENES.length;
export const GI = {};
GENES.forEach((g, i) => { GI[g.k] = i; });

// Habitat reads differently once land exists.
export function geneLabel(k, landEra) {
  const g = GENES[GI[k]];
  if (k === 'habitat' && landEra) return { n: 'Habitat', lo: 'aquatic', hi: 'terrestrial' };
  return g;
}
