// The living part. Agents carry genomes, eat, fight, breed with mutation and
// die. Nothing here touches the DOM or three.js, so it also runs under node.

import { Rng, clamp, smooth } from './rng.js';
import { NG, GI } from './genes.js';
import { TRAIT_BY_ID, KEYSTONES, KEYSTONE_NEED, aggregateMods, eligibleTraits, tierTraitCount, keystoneFor, kingdomForGuild } from './traits.js';
import { World, WORLD, HALF, ERAS, NCELL, G, CELL } from './world.js';
import { makeGenus, makeEpithet } from './names.js';
import { EVENT_BY_ID, scheduleEvent } from './events.js';

export const MAXA = 1240;
export const MAXF = 900;
const HG = 24, HC = WORLD / HG;
// Things that sit and absorb (plants, fungi, microbial mats) and things that move are capped apart,
// so a forest cannot crowd out its own grazers.
// room for producers, decomposers and everything that moves: in the water, then on land. The land is its own
// empty world until something can live there; a full sea does not stop it filling.
const CAP_SOFT = [250, 90, 250, 150, 50, 110], CAP_HARD = [330, 130, 340, 200, 70, 150];
const MAX_SPECIES = 16;
const RARE_ROOM = 24, RARE_ROOM_CELL = 30;   // below this many, a species breeds as if the world were not full; single cells fit in the gaps
// How well each kingdom's bodies live on light or on the dead, by body plan. Plants and fungi grow into
// it; an animal body gives it up. Mineral eating stays a microbe's trade.
const PHOTO_K = { M: [1, 1, 1, 1, 1], P: [1, 1.08, 1.15, 1.3, 1.5], F: [0.3, 0.3, 0.1, 0.1, 0.1], A: [1, 0.5, 0.12, 0.05, 0.05] };
const DECOMP_K = { M: [1, 1, 1, 1, 1], P: [0.3, 0.2, 0.1, 0.1, 0.1], F: [1, 1.08, 1.15, 1.3, 1.5], A: [1, 0.5, 0.15, 0.1, 0.1] };
const CHEMO_PLAN = [1, 0.8, 0.3, 0.15, 0.15];
// The loop everything hangs on. Producers turn light and nutrients into growth and shed what they
// cannot use as food. Whatever dies becomes dead matter. Decomposers eat that and free the nutrients.
const PHOTO_GAIN = 15, CHEMO_GAIN = 13, NUTR_HALF = 0.15, NUTR_PER_E = 0.003;
const DECOMP_GAIN = 4.5, DETR_HALF = 2, DECOMP_EFF = 2.4, MINERALISE = 0.012;
const SHED_SIZE = 9, SHED_TAX = 0.25;   // a quarter of everything a producer makes is growth that others can eat
// Organic matter nobody alive made: plenty in the young ocean, then it thins and life has to grow its own.
const SOUP_END = 0.3, SOUP_FADE = 150, SOUP_LAG = 60;   // the soup thins as producers take over (SOUP_FADE of them, at full scale, ends it)
// The dish. Life begins as one cell and is confined to a circle around it. The circle widens with time,
// faster when it is crowded, and jumps outward with each new age, until it is the whole planet.
// Each age has a size the dish reaches for and a size it settles at; past that it only creeps.
const SCOPE_START = 6, SCOPE_RATE = 0.045, SCOPE_PRESS = 0.07, SCOPE_SPEED = 0.4, SCOPE_CREEP = 0.02;
const SCOPE_FLOOR = [SCOPE_START, 18, 32, 52, 999], SCOPE_CEIL = [22, 38, 58, 999, 999];
export const STAGES = [{ r: 0, name: 'A drop of water' }, { r: 11, name: 'A tide pool' }, { r: 24, name: 'A lagoon' }, { r: 44, name: 'A sea' }];
export const STAGE_OPEN = 'The planet';
// Heredity. A new trait turns up in one newborn. Its descendants carry it, and it spreads or is lost with them.
// chance a newborn carries a new heritable trait, by body plan. A simulated cell stands for a multitude, so cells get more
const MUT_TRAIT = [0.10, 0.12, 0.12, 0.10, 0.10];
const MAX_FORMS = 128, FORMS_PER_SPECIES = 8, MAX_MINOR = 48;   // what the browser can draw and track at once
const VAR_EST = 10;               // carriers at which a mutant line counts as established
const SEX_DRAW = 0.35;            // share of a single cell's new traits that are sexual reproduction, until its line has it
export const MATE_DIFF = 2;       // two sexual parents can differ by this many traits and still have young; past that they are strangers
const SPEC_POP = 12, SPEC_TIME = 240;   // an established clonal line that has lived beside its parent this long is a species
// How a way of making a living begins, chosen per world (sim.gradual):
// - drawn (the default): a free single cell can be born with a new way of living, each a single large change
//   in one cell that brings the machinery with it (FOUNDER).
// - gradual: nothing is drawn. Every cell carries numbers for how much light, vent chemistry and dead matter
//   it can use and how much it hunts; they drift a little with every birth, and a part of a species whose
//   numbers have carried it into another way of living splits off (see the niche split). The names are
//   attached afterwards, as a description of what the numbers already do.
const FOUNDER = [{ arch: 0, trait: 'chloroplast', w: 6 }, { arch: 2, trait: 'saprotroph', w: 4 }, { arch: 1, trait: 'chemoenzyme', w: 3 }, { arch: 4, trait: 'phago', w: 3 }];
const WAY_NAME = { 0: 'chloroplast', 1: 'chemoenzyme', 2: 'saprotroph', 4: 'phago' };
const FOUNDER_ARCH = { chloroplast: 0, saprotroph: 2, chemoenzyme: 1, phago: 4 };
const FEED_K = 2.2;               // the machinery for light, vents or the dead: from the gene alone when gradual, from the named trait when drawn
const NICHE_MIN = 10, NICHE_SHARE = 0.12, NICHE_HOLD = 20;   // a party living another way splits off at this size and share, after this long
const STEM_KEEP = 6;              // the first lineage's last few cells go dormant instead of dying
const EVENTS_FROM = 20;           // the planet keeps its moods to itself until the dish is this wide
const O2_HALF = 150, O2_TIME = 500;   // photosynthesis (energy per second) at which oxygen sits halfway; how slowly the air follows
const KEY_WAIT = [60, 70, 80, 90];   // seconds a lineage spends at a body plan before the next can arise
export const GUILDS = ['phototroph', 'chemotroph', 'decomposer', 'grazer', 'hunter'];
// The player is the planet: standing pushes on the climate, sudden strikes, and hands on the ground.
export const DIALS = ['temp', 'oxy', 'salt', 'sun', 'tox', 'fert', 'sea', 'mut'];
const DIAL_RATE = 0.09;           // dial units per second: the world does not turn on a coin
export const STRIKES = ['meteor', 'erupt', 'bloom', 'plague', 'bounty', 'invader'];
const STRIKE_GAP = 8;
export const N_FORMS = 6;         // body-shape families per body plan

export const ST = { IDLE: 0, WANDER: 1, FORAGE: 2, HUNT: 3, FLEE: 4, RALLY: 5, MIGRATE: 6, HERD: 7, COURT: 8 };

// Heredity. Every birth copies the parent's genes with small errors (p per gene, size sigma) and, rarely,
// a single large tracked mutation (macro) whose spread through the population is followed until it is
// lost or fixed. Sex recombines two genomes and supplies several times as many mutations.
export const MUT = { clonal: { p: 0.2, sigma: 0.055, macro: 0.06 }, sexual: { p: 0.5, sigma: 0.07, macro: 0.24, partner: 0.5 } };
export const FIX_FRAC = 0.95;      // share of a species that must carry a mutation for it to count as fixed
export const SUB_MAX = 4;          // subspecies per species, the nominate one included
export const SUB_FST = 0.25, SUB_D = 0.03;      // differentiation needed to name a subspecies
export const BARRIER_EASE = 0.5;   // ...both halved when a sea or a landmass physically separates the two groups
export const SPLIT_FST = 0.45, SPLIT_D = 0.06;  // ... and for a subspecies to become a species
const SUB_SHADE = [0, 0.075, -0.075, 0.14];   // the shades the renderer gives subspecies (SUB_HUE in view.js)
const newSub = (name, time) => ({ name, born: time, pop: 0, cx: 0, cy: 0, div: 0, fst: 0, gone: false });
export const DEATHS = ['starvation', 'predators', 'old age', 'plague', 'temperature', 'salt or drought', 'toxins', 'ultraviolet', 'oxygen', 'wrong habitat', 'catastrophe'];
const D_STARVE = 0, D_EATEN = 1, D_AGE = 2, D_DISEASE = 3, D_IMPACT = 10;

const gSIZE = GI.size, gSPEED = GI.speed, gSENSE = GI.sense, gMETAB = GI.metab, gDIET = GI.diet, gAGGRO = GI.aggro,
  gARMOR = GI.armor, gWEAPON = GI.weapon, gTHERMO = GI.thermo, gOSMO = GI.osmo, gTOX = GI.toxRes, gUV = GI.uvRes,
  gAER = GI.aerobic, gHAB = GI.habitat, gFEC = GI.fecund, gLONG = GI.longevity, gSOC = GI.social, gCAMO = GI.camo,
  gIMM = GI.immune, gPHOTO = GI.photo, gCHEMO = GI.chemo, gBRAIN = GI.brain, gDECOMP = GI.decomp, gHUE = GI.hue;

// The five ways of making a living. Each is founded by descendants of the first cell when it stands empty.
// The cell everything descends from: a swimmer that eats what the soup provides.
const FIRST_CELL = { diet: 0.08, speed: 0.5, fecund: 0.62, sense: 0.5, size: 0.3, aggro: 0.12, longevity: 0.4, uvRes: 0.6, toxRes: 0.45 };
export const ARCHETYPES = [
  { id: 'sun', n: 26, spread: 11, title: 'Sun eater', genes: { photo: 0.85, fecund: 0.65, speed: 0.2, uvRes: 0.7, habitat: 0.4, diet: 0.1, aggro: 0.1, size: 0.3, sense: 0.25, armor: 0.4 }, traits: ['chloroplast'] },
  { id: 'vent', n: 16, spread: 9, title: 'Vent dweller', genes: { chemo: 0.85, fecund: 0.65, thermo: 0.75, toxRes: 0.75, habitat: 0.1, speed: 0.22, diet: 0.15, aggro: 0.15, sense: 0.25, armor: 0.5 }, traits: ['chemoenzyme'] },
  { id: 'rot', n: 24, spread: 10, title: 'Rot eater', genes: { decomp: 0.85, fecund: 0.65, speed: 0.2, habitat: 0.3, diet: 0.1, aggro: 0.1, size: 0.3, sense: 0.25, toxRes: 0.4, immune: 0.5 }, traits: ['saprotroph'] },
  { id: 'grazer', n: 20, spread: 7, title: 'Grazer', genes: { diet: 0.08, speed: 0.55, fecund: 0.7, sense: 0.5, size: 0.3, aggro: 0.15 }, traits: ['cilia'] },
  { id: 'hunter', n: 8, spread: 7, title: 'Hunter', genes: { diet: 0.82, aggro: 0.75, speed: 0.72, size: 0.6, weapon: 0.5, sense: 0.6, fecund: 0.4 }, traits: ['phago'] },
];

const BASE_GENES = {
  size: 0.4, speed: 0.4, sense: 0.4, metab: 0.5, diet: 0.25, aggro: 0.3, armor: 0.15, weapon: 0.15, thermo: 0.5, osmo: 0.5,
  toxRes: 0.25, uvRes: 0.3, aerobic: 0.15, habitat: 0.35, fecund: 0.5, longevity: 0.4, social: 0.3, camo: 0.15, immune: 0.3,
  photo: 0.05, chemo: 0.05, brain: 0.15, decomp: 0.05, hue: 0.5,
};
// Plants run green, fungi run to earth and wine; animals wear anything.
const HUE_BAND = { P: [0.2, 0.44], F: [0.9, 1.13] };
// The first cell is a cool blue. Each way of life its descendants found has a colour you can learn:
// light eaters green, rock eaters amber, rot eaters wine, hunters red.
const STEM_HUE = [0.56, 0.66], FOUND_HUE = [[0.26, 0.4], [0.09, 0.15], [0.78, 0.9], null, [0.97, 1.03]];

export class Sim {
  constructor(opts = {}) {
    this.seed = (opts.seed ?? 12345) >>> 0;
    this.rng = new Rng(this.seed ^ 0x51ed270b);
    this.eraIdx = opts.era ?? 0;
    this.world = new World(this.seed, this.eraIdx);
    this.time = 0;
    this.eraTime = 0;
    this.out = [];
    this.species = [];
    this.over = false;
    this.won = false;
    this.pending = [];
    this.lastEvent = '';
    this.dial = {}; this.dialTarget = {};
    for (const k of DIALS) { this.dial[k] = 0; this.dialTarget[k] = 0; }
    this.strikeAt = 0; this.quiet = false;
    this.stats = { peak: 0, births: 0, extinctions: 0, species: 0, leaps: 0 };
    this.hand = [];                  // organisms the player has lifted and not yet put down
    this.nClass = [0, 0, 0, 0, 0, 0]; this.guildPop = [0, 0, 0, 0, 0]; this.formsAlive = 0; this.minorAlive = 0;
    this._photo = 0; this.photoRate = 0;
    this._secAcc = 0; this._histAcc = 0; this._foodAcc = 0;
    this.nextEvent = 70; this.nextSpeciation = 90;
    this.scope = { x: 0, y: 0, hx: 0, hy: 0, r: 999, max: 999, open: true }; this.soup = 1; this.stage = STAGES.length;
    this.uid = 1;
    this.gradual = !!opts.gradual;
    this.alleleSeq = 1; this.alleles = {};
    this._tagAcc = 0; this._subAcc = 0;

    // agents, structure-of-arrays
    const A = MAXA;
    this.n = 0;                       // high-water mark
    this.alive = 0;
    this.asp = new Int16Array(A).fill(-1);
    this.ax = new Float32Array(A); this.ay = new Float32Array(A);
    this.avx = new Float32Array(A); this.avy = new Float32Array(A);
    this.ah = new Float32Array(A);
    this.ae = new Float32Array(A); this.aage = new Float32Array(A);
    this.agen = new Uint16Array(A);
    this.athink = new Float32Array(A);
    this.astate = new Uint8Array(A);
    this.atx = new Float32Array(A); this.aty = new Float32Array(A);
    this.atgt = new Int16Array(A).fill(-1);
    this.atf = new Int16Array(A).fill(-1);
    this.acool = new Float32Array(A); this.arep = new Float32Array(A);
    this.ahurt = new Float32Array(A);
    this.adis = new Float32Array(A); this.aimm = new Float32Array(A); this.ashed = new Float32Array(A);
    this.apois = new Float32Array(A);
    this.aprey = new Uint8Array(A); this.acrowd = new Float32Array(A); this.akin = new Float32Array(A); this.anear = new Float32Array(A); this.akin5 = new Float32Array(A);
    this.astress = new Float32Array(A); this.akind = new Uint8Array(A);
    this.amate = new Int16Array(A).fill(-1);
    this.aid = new Uint32Array(A);
    this.genes = new Float32Array(A * NG);
    this.atag = new Uint32Array(A * NG);   // id of the tracked mutation carried at each gene, 0 = ancestral
    this.asub = new Uint8Array(A);         // subspecies index within the species
    this.atwo = new Uint8Array(A);         // 1 if it had two parents
    // derived per-agent stats
    this.dmass = new Float32Array(A); this.dm75 = new Float32Array(A); this.drad = new Float32Array(A);
    this.dspd = new Float32Array(A); this.dsense = new Float32Array(A); this.datk = new Float32Array(A);
    this.ddef = new Float32Array(A); this.dmaxE = new Float32Array(A); this.dup = new Float32Array(A);
    this.dpower = new Float32Array(A); this.dtough = new Float32Array(A); this.ddrive = new Float32Array(A);
    this.dmaxAge = new Float32Array(A); this.dthink = new Float32Array(A); this.dplant = new Float32Array(A);
    this.dmeat = new Float32Array(A); this.dphoto = new Float32Array(A); this.dchemo = new Float32Array(A);
    this.dcamo = new Float32Array(A); this.dimm = new Float32Array(A); this.ddecomp = new Float32Array(A); this.dauto = new Float32Array(A); this.dclass = new Uint8Array(A);
    this.free = [];
    this.hhead = new Int16Array(HG * HG); this.hnext = new Int16Array(A);

    // food
    this.fx = new Float32Array(MAXF); this.fy = new Float32Array(MAXF);
    this.fval = new Float32Array(MAXF); this.fttl = new Float32Array(MAXF);
    this.ftype = new Uint8Array(MAXF); this.falive = new Uint8Array(MAXF);
    this.fcount = 0; this.fn = 0; this.ffree = [];
    this.fhead = new Int16Array(HG * HG); this.fnext = new Int16Array(MAXF);
    this.foodVersion = 0;

    if (!opts.blank) this.populate();
  }

  emit(ev) { if (this.out.length < 400) this.out.push(ev); }

  // ── species ────────────────────────────────────────────────────────────

  createSpecies({ genus, epithet, hue, traits, plan, parent = -1, lineage = -1, kingdom = 'M', guild = 3 }) {
    const id = this.species.length;
    this._formsBy = null;
    const sp = {
      id, genus, epithet, hue, traits: traits.slice(), plan, parent, lineage: lineage < 0 ? id : lineage,
      kingdom, guild, rooted: false, planAt: this.time,
      born: this.time, bornEra: this.eraIdx, extinctAt: -1, pop: 0, dna: 0, cards: 0,
      mods: null, deaths: new Array(DEATHS.length).fill(0), births: 0, kills: 0,
      geneMean: new Array(NG).fill(0), hist: [], geomVersion: 0, mutBoost: 0, peak: 0,
      variant: this.rng.int(100000), form: 0,
      subs: [newSub('', this.time)], arisen: 0, fixedN: 0, fixed: [], spread: [], segregating: 0, gen: 1,
      // a record is one form of a species: everything with the same traits. sid says which species it belongs to
      sid: id, varOf: -1, mut: null, minor: false, spop: 0, estAt: this.time, nforms: 1,
    };
    sp.mods = modsFor(sp);
    sp.rooted = (kingdom === 'P' || kingdom === 'F') && plan >= 2;
    const from = parent >= 0 ? this.species[parent] : null;
    sp.form = from && from.plan === plan && this.rng.chance(0.3) ? from.form : this.pickForm(plan, kingdom);
    this.species.push(sp);
    return sp;
  }

  // A body-shape family for a new species: whichever its contemporaries use least.
  pickForm(plan, kingdom) {
    const used = new Array(N_FORMS).fill(0);
    for (const s of this.species) if (s.extinctAt < 0 && s.plan === plan && s.kingdom === kingdom) used[s.form % N_FORMS]++;
    let best = [], low = 1e9;
    for (let f = 0; f < N_FORMS; f++) { if (used[f] < low) { low = used[f]; best = [f]; } else if (used[f] === low) best.push(f); }
    return this.rng.pick(best);
  }

  // A colour inside the kingdom's band, as far as it can get from its relatives.
  pickHue(kingdom, near) {
    const band = HUE_BAND[kingdom];
    if (!band) return near === undefined ? this.rng.next() : (near + (this.rng.chance(0.5) ? 1 : -1) * this.rng.range(0.1, 0.28) + 1) % 1;
    let best = band[0], bestD = -1;
    for (let k = 0; k < 8; k++) {
      const h = this.rng.range(band[0], band[1]);
      let d = 1;
      for (const s of this.species) if (s.extinctAt < 0 && s.kingdom === kingdom) d = Math.min(d, Math.abs(((s.hue - h + 1.5) % 1) - 0.5));
      if (d > bestD) { bestD = d; best = h; }
    }
    return best % 1;
  }

  // ── the player's hands: climate dials and strikes ──────────────────────

  setDial(key, v) { if (key in this.dialTarget) this.dialTarget[key] = clamp(v, key === 'mut' ? 0 : -1, 1); }

  // Aim one of the planet's events at a point. Returns false while the last one is still settling.
  unleash(id, x, y) {
    const def = EVENT_BY_ID[id];
    if (!def || this.over || this.time < this.strikeAt) return false;
    this.strikeAt = this.time + STRIKE_GAP;
    this.pending.push({ id, at: this.time + (def.local ? 5 : 2), x, y, r: (def.radius || 0) * this.eventScale(), aimed: true });
    this.emit({ t: 'toast', kind: def.good ? 'good' : 'warn', title: def.name, text: def.warn, x: def.local ? x : undefined, y: def.local ? y : undefined });
    return true;
  }

  // Raise or carve the ground. Whatever lives there has to cope with what it becomes.
  shape(x, y, r, amt) { if (!this.over) this.world.shape(x, y, r, amt); }

  openVent(x, y) {
    if (this.over) return;
    this.world.addVent(x, y);
    this.emit({ t: 'fx', k: 'erupt', x, y });
  }

  // Lift up to `max` organisms from around a point; they wait in the hand until put down.
  scoop(x, y, r = 7, max = 16) {
    const near = [];
    for (let i = 0; i < this.n; i++) {
      if (this.asp[i] < 0) continue;
      const d = (this.ax[i] - x) ** 2 + (this.ay[i] - y) ** 2;
      if (d < r * r) near.push([d, i]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, i] of near.slice(0, max - this.hand.length)) {
      const sp = this.species[this.asp[i]], o = i * NG;
      this.hand.push({ sp: sp.id, genes: Array.from(this.genes.subarray(o, o + NG)), tags: Array.from(this.atag.subarray(o, o + NG)), sub: this.asub[i], e: this.ae[i] / this.dmaxE[i], age: this.aage[i], gen: this.agen[i] });
      sp.pop--; this.alive--; this.asp[i] = -1; this.free.push(i);
    }
    return this.hand.length;
  }

  drop(x, y) {
    const tmp = new Float32Array(NG);
    let n = 0;
    for (const h of this.hand) {
      if (this.species[h.sp].extinctAt >= 0) continue;
      tmp.set(h.genes);
      const a = this.rng.range(0, 6.283), r = Math.sqrt(this.rng.next()) * 5;
      const i = this.addAgent(h.sp, x + Math.cos(a) * r, y + Math.sin(a) * r, tmp, 0, Math.max(0.5, h.e), h.gen);
      if (i < 0) continue;
      this.atag.set(h.tags, i * NG); this.asub[i] = h.sub; this.aage[i] = h.age; n++;
    }
    this.hand.length = 0;
    return n;
  }

  // Room for one more species of this kind? No one way of life may take every slot.
  // Species, as opposed to the forms they come in: one entry per species, its commonest living form standing for it.
  kinds() {
    const by = new Map();
    for (const sp of this.species) {
      if (sp.extinctAt >= 0) continue;
      const k = by.get(sp.sid);
      if (!k) by.set(sp.sid, { rep: sp, forms: [sp] });
      else { k.forms.push(sp); if (sp.pop > k.rep.pop) k.rep = sp; }
    }
    const out = [];
    for (const k of by.values()) { k.forms.sort((a, b) => b.pop - a.pop); k.rep.forms = k.forms; k.rep.spop = this.species[k.rep.sid].spop; out.push(k.rep); }
    return out;
  }
  speciesCount() { const seen = new Set(); for (const sp of this.species) if (sp.extinctAt < 0) seen.add(sp.sid); return seen.size; }
  roomFor(sp) {
    const kinds = this.kinds();
    return kinds.length < MAX_SPECIES && kinds.filter(o => o.sid !== sp.sid && o.guild === sp.guild && o.kingdom === sp.kingdom).length < 4;
  }

  // Events start gentle and grow harsher the longer a run lasts.
  intensity() { return clamp(0.5 + this.time / 700, 0.5, 1.25); }

  addTrait(sp, id) {
    if (sp.traits.includes(id)) return false;
    const t = TRAIT_BY_ID[id];
    sp.tkey = null; if (this._diff) this._diff.clear();
    if (id === 'endotherm') sp.traits = sp.traits.filter(x => x !== 'ectotherm');
    sp.traits.push(id);
    if (t.plan && t.plan > sp.plan) {
      // a new body plan; the first step out of single cells also settles what kingdom this lineage belongs to
      sp.plan = t.plan; sp.planAt = this.time;
      if (sp.kingdom === 'M') {
        sp.kingdom = kingdomForGuild(sp.guild);
        sp.hue = this.pickHue(sp.kingdom, sp.hue);
      }
      sp.rooted = (sp.kingdom === 'P' || sp.kingdom === 'F') && sp.plan >= 2;
      sp.form = this.pickForm(sp.plan, sp.kingdom);
      this.stats.leaps++;
    }
    const wasLand = sp.mods && sp.mods.landOK;
    sp.mods = modsFor(sp);
    sp.geomVersion++;
    // the trait that makes land liveable is itself a step up the beach
    if (sp.mods.landOK && !wasLand) for (let i = 0; i < this.n; i++) if (this.asp[i] === sp.id) this.genes[i * NG + gHAB] = Math.min(1, this.genes[i * NG + gHAB] + 0.2);
    for (let i = 0; i < this.n; i++) if (this.asp[i] === sp.id) this.derive(i);
    return true;
  }

  // An age of the world begins when some lineage first reaches its body plan. The planet itself carries on.
  setAge(idx, by) {
    this.eraIdx = idx; this.eraTime = 0;
    this.world.setEra(idx);
    this.emit({ t: 'era', idx, by: by ? by.id : -1 });
  }

  aliveSpecies() { return this.species.filter(s => s.extinctAt < 0); }

  // ── agents ─────────────────────────────────────────────────────────────

  addAgent(spIdx, x, y, src, srcOff, energyFrac, gen) {
    let i;
    if (this.free.length) i = this.free.pop();
    else if (this.n < MAXA) i = this.n++;
    else return -1;
    const o = i * NG;
    if (src) for (let k = 0; k < NG; k++) this.genes[o + k] = src[srcOff + k];
    this.atag.fill(0, o, o + NG); this.asub[i] = 0; this.atwo[i] = 0;
    this.asp[i] = spIdx;
    this.inScope(x, y, 0.5);
    this.ax[i] = clamp(this._px, -HALF + 0.5, HALF - 0.5); this.ay[i] = clamp(this._py, -HALF + 0.5, HALF - 0.5);
    this.avx[i] = 0; this.avy[i] = 0;
    this.ah[i] = this.rng.range(0, 6.283);
    this.aage[i] = 0; this.agen[i] = gen;
    this.athink[i] = this.rng.range(0, 0.4);
    this.astate[i] = ST.IDLE; this.atgt[i] = -1; this.atf[i] = -1; this.amate[i] = -1;
    this.acool[i] = 0; this.arep[i] = 3; this.ahurt[i] = 0; this.adis[i] = 0; this.aimm[i] = 0; this.apois[i] = 0;
    this.acrowd[i] = 0; this.akin[i] = 0; this.anear[i] = 0; this.astress[i] = 0; this.akind[i] = 0; this.ashed[i] = 0;
    this.aid[i] = this.uid++;
    this.derive(i);
    this.ae[i] = this.dmaxE[i] * energyFrac;
    this.alive++;
    this.species[spIdx].pop++; this.species[this.species[spIdx].sid].spop++;
    return i;
  }

  derive(i) {
    const o = i * NG, g = this.genes, sp = this.species[this.asp[i]], m = sp.mods, K = sp.kingdom, plan = sp.plan;
    if (!m.landOK && !m.flight && g[o + gHAB] > 0.4) g[o + gHAB] = 0.4;
    const size = g[o + gSIZE], armor = g[o + gARMOR], weapon = g[o + gWEAPON], diet = g[o + gDIET];
    const mass = 0.5 + size * 1.8;
    const metab = 0.6 + g[o + gMETAB] * 0.9;
    const gr = this.gradual, tr = sp.traits;
    const photoCap = g[o + gPHOTO] * 0.2 * (gr || tr.includes('chloroplast') ? FEED_K : 1) * m.photo * PHOTO_K[K][plan];
    const chemoCap = g[o + gCHEMO] * 0.2 * (gr || tr.includes('chemoenzyme') ? FEED_K : 1) * m.chemo * CHEMO_PLAN[plan];
    const decompCap = g[o + gDECOMP] * 0.2 * (gr || tr.includes('saprotroph') ? FEED_K : 1) * m.decomp * DECOMP_K[K][plan];
    // the means to hunt: engulfing, then jaws. Drawn, it comes with phagocytosis; gradual, with a taste for flesh
    const hunt = gr ? smooth(0.45, 0.8, diet) : tr.includes('phago') ? 1 : 0;
    let auto = photoCap + chemoCap + decompCap;
    // absorbing only pays for a body committed to it: a swimmer with a few chloroplasts gets very little
    const commit = K === 'P' || K === 'F' ? 1 : Math.min(1, (auto / 0.25) ** 2);
    const sess = clamp(auto * 1.6, 0, 1);
    const still = K === 'P' || K === 'F' || auto > 0.25;   // a body that lives by absorbing does not chase anything
    const m75 = Math.pow(mass, 0.75);
    this.dmass[i] = mass; this.dm75[i] = m75;
    this.drad[i] = 0.42 + size * 0.62;
    this.dspd[i] = sp.rooted ? 0 : (2.4 + g[o + gSPEED] * 5.2) * (0.7 + 0.3 * metab) * (1 - 0.28 * armor) * (1 - 0.18 * size) * (1 - 0.4 * sess) * m.speed * (K === 'P' || K === 'F' ? 0.5 : 1);
    this.dsense[i] = sp.rooted ? 7 : (4.5 + g[o + gSENSE] * 10.5) * m.sense;
    this.datk[i] = (0.2 + weapon) * m75 * (1 + m.attack + 0.15 * hunt);
    this.ddef[i] = clamp(armor * 0.55 + m.defense, 0, 0.85);
    this.dmaxE[i] = 60 * mass * m.energy;
    // a rooted body pays for no brain, senses or muscle
    this.dup[i] = 0.62 * m75 * metab * (1 + (still ? 0 : 0.45 * g[o + gBRAIN] + 0.2 * g[o + gSENSE] + 0.3 * weapon) + 0.3 * armor
      + 0.15 * g[o + gIMM] + 0.12 * g[o + gCAMO] + 0.12 * g[o + gTOX] + 0.12 * g[o + gUV] + 0.25 * g[o + gPHOTO] + 0.25 * g[o + gCHEMO] + 0.25 * g[o + gDECOMP]) * m.upkeep * (sp.rooted ? 0.8 : 1);
    this.dpower[i] = mass * (0.5 + weapon * 1.2) * (1 + m.attack + 0.15 * hunt);
    this.dtough[i] = mass * (0.6 + armor * 0.9 + weapon * 0.5) * (1 + m.defense + m.retaliate * 0.4);
    this.ddrive[i] = still ? -1 : (diet - 0.3) * 1.2 + g[o + gAGGRO] * 0.35;
    this.dmaxAge[i] = (55 + g[o + gLONG] * 95) * m.life * (sp.rooted ? 1.5 : 1) / (0.75 + 0.25 * metab);
    this.dthink[i] = sp.rooted ? 1.1 : (0.5 - 0.28 * g[o + gBRAIN]) * m.think;
    this.dplant[i] = still ? 0 : clamp(Math.pow(1 - diet, 0.7) * 0.9 + m.plant, 0, 1.3);
    this.dmeat[i] = still ? 0 : clamp(Math.pow(diet, 0.7) * 0.9 + m.meat + 0.3 * hunt, 0, 1.3);
    this.dphoto[i] = photoCap * commit; this.dchemo[i] = chemoCap * commit; this.ddecomp[i] = decompCap * commit; this.dauto[i] = auto;
    this.dclass[i] = K === 'P' ? 0 : K === 'F' ? 1 : auto > 0.25 ? (decompCap > photoCap + chemoCap ? 1 : 0) : 2;
    this.dcamo[i] = clamp(g[o + gCAMO] * 0.6 + m.camo, 0, 0.85);
    this.dimm[i] = clamp(g[o + gIMM] * 0.8 + m.immune, 0, 0.95);
  }

  die(i, cause, drop = true) {
    const sp = this.species[this.asp[i]];
    // the first lineage does not quite die out. Its last few cells sit out hunger, age and bad weather as spores,
    // and drift until they land somewhere they can live. Only being eaten or blown apart finishes them
    if (sp.stem && sp.pop <= STEM_KEEP && cause !== D_EATEN && cause !== D_IMPACT) { this.dormant(i, sp); return; }
    sp.pop--; sp.deaths[cause]++; this.species[sp.sid].spop--;
    this.alive--;
    // a body that moved leaves a carcass for scavengers; one that sat and absorbed rots where it stood
    if (drop) {
      if (this.dclass[i] < 2) this.world.detr[this.world.cellAt(this.ax[i], this.ay[i])] += 11 * this.dmass[i];
      else this.addFood(this.ax[i], this.ay[i], 1, (cause === D_EATEN ? 18 : 12) * this.dmass[i], 28);
    }
    this.emit({ t: 'fx', k: 'death', x: this.ax[i], y: this.ay[i], sp: sp.id, cause });
    this.asp[i] = -1;
    this.free.push(i);
  }

  dormant(i, sp) {
    const w = this.world, m = sp.mods;
    let bx = this.ax[i], by = this.ay[i], best = this.stressAt(i, w.cellAt(bx, by), m);
    for (let t = 0; t < 5 && best > 0.05; t++) {
      this.scopePoint(2);
      const c = w.cellAt(this._px, this._py);
      if (w.land[c]) continue;
      const st = this.stressAt(i, c, m);
      if (st < best) { best = st; bx = this._px; by = this._py; }
    }
    this.ax[i] = bx; this.ay[i] = by; this.avx[i] = 0; this.avy[i] = 0; this.atx[i] = bx; this.aty[i] = by;
    this.ae[i] = this.dmaxE[i] * 0.45; this.aage[i] = 0; this.adis[i] = 0; this.arep[i] = 6;
    this.astate[i] = ST.IDLE;
  }

  addFood(x, y, type, val, ttl) {
    let f;
    if (this.ffree.length) f = this.ffree.pop();
    else if (this.fn < MAXF) f = this.fn++;
    else return -1;
    this.inScope(x, y, 0.3);
    this.fx[f] = this._px; this.fy[f] = this._py; this.ftype[f] = type; this.fval[f] = val; this.fttl[f] = ttl; this.falive[f] = 1;
    this.fcount++; this.foodVersion++;
    return f;
  }

  removeFood(f) {
    if (!this.falive[f]) return;
    if (this.fval[f] > 0.5) this.world.detr[this.world.cellAt(this.fx[f], this.fy[f])] += this.fval[f] * 0.7;   // what nobody ate rots
    this.falive[f] = 0; this.ffree.push(f); this.fcount--; this.foodVersion++;
  }

  // Environmental stress on agent i if it stood in cell c. Sets this._kind.
  stressAt(i, c, m) {
    const w = this.world, o = i * NG, g = this.genes;
    let total = 0, worst = 0, kind = 0;
    const dT = Math.abs(w.temp[c] - g[o + gTHERMO]), dS = Math.abs(w.salt[c] - g[o + gOSMO]), dO = Math.abs(w.oxy[c] - g[o + gAER]);
    // a body a little off its optimum pays a little for it, so the genes follow the climate before it turns lethal
    total += 0.05 * ((dT > 0.08 ? dT - 0.08 : 0) + (dS > 0.08 ? dS - 0.08 : 0) + (dO > 0.08 ? dO - 0.08 : 0));
    let d = dT - (0.23 + m.thermoTol);
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 4; } }
    d = (dS - (0.24 + m.osmoTol)) * 0.8;
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 5; } }
    d = (w.tox[c] - (0.2 + g[o + gTOX] * 0.75 + m.tox)) * 1.2;
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 6; } }
    d = w.uv[c] - (0.3 + g[o + gUV] * 0.7 + m.uv);
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 7; } }
    d = (dO - (0.3 + m.oxyTol)) * 0.8;
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 8; } }
    d = (Math.abs(w.terrain[c] - g[o + gHAB]) - (0.36 + m.habTol)) * (m.flight ? 0.4 : 0.8);
    if (d > 0) { total += d; if (d > worst) { worst = d; kind = 9; } }
    if (w.land[c] && !m.landOK && !m.flight) { total += 0.6; if (worst < 0.6) kind = 9; }   // left high and dry
    this._kind = kind;
    return total;
  }

  // ── setup ──────────────────────────────────────────────────────────────

  makeGenome(spec, sp) {
    const g = new Float32Array(NG);
    for (const k in BASE_GENES) g[GI[k]] = BASE_GENES[k];
    for (const k in spec) g[GI[k]] = spec[k];
    g[gHUE] = 0.5;
    g[gAER] = clamp(this.world.o2 + 0.03, 0, 1);
    return g;
  }

  // Find a place that suits a genome. Uses a scratch agent slot for stress maths.
  findHome(genome, mods, avoid = []) {
    const w = this.world;
    const scratch = MAXA - 1, o = scratch * NG;
    const keep = this.genes.slice(o, o + NG);
    this.genes.set(genome, o);
    let best = null, bestScore = -1e9;
    for (let t = 0; t < 90; t++) {
      this.scopePoint(8);
      const x = this._px, y = this._py;
      const c = w.cellAt(x, y);
      if (w.land[c] && !mods.landOK && !mods.flight) continue;
      // climate genes get snapped to the home afterwards, so only judge what cannot be snapped
      let score = w.fert[c] * 0.6;
      score += genome[gPHOTO] * w.light[c] * 1.5 + genome[gCHEMO] * w.minerals[c] * 2 + genome[gDECOMP] * Math.min(1, w.detr[c] / 8);
      score -= Math.max(0, w.tox[c] - (0.2 + genome[gTOX] * 0.75 + mods.tox)) * 4;
      score -= Math.max(0, w.uv[c] - (0.3 + genome[gUV] * 0.7 + mods.uv)) * 4;
      score -= Math.abs(w.terrain[c] - genome[gHAB]) * 1.2;
      for (const a of avoid) { const d = Math.hypot(a.x - x, a.y - y); if (d < 38) score -= (38 - d) * 0.05; }
      if (score > bestScore) { bestScore = score; best = { x, y, c }; }
    }
    this.genes.set(keep, o);
    return best || { x: 0, y: 0, c: w.cellAt(0, 0) };
  }

  adaptGenome(g, c, amt, mods) {
    const w = this.world;
    g[gTHERMO] += (w.temp[c] - g[gTHERMO]) * amt;
    g[gOSMO] += (w.salt[c] - g[gOSMO]) * amt;
    g[gAER] += (w.oxy[c] - g[gAER]) * amt;
    let hab = g[gHAB] + (w.terrain[c] - g[gHAB]) * amt;
    if (!mods.landOK && !mods.flight) hab = Math.min(hab, 0.4);
    g[gHAB] = hab;
  }

  seedSpecies(sp, genome, count, home, spread = 7) {
    const tmp = new Float32Array(NG);
    for (let k = 0; k < count; k++) {
      const a = this.rng.range(0, 6.283), r = Math.sqrt(this.rng.next()) * spread;
      let x = home.x + Math.cos(a) * r, y = home.y + Math.sin(a) * r;
      let c = this.world.cellAt(x, y);
      if (this.world.land[c] && !sp.mods.landOK && !sp.mods.flight) { x = home.x; y = home.y; c = home.c; }
      tmp.set(genome);
      this.adaptGenome(tmp, c, 1, sp.mods);
      for (let q = 0; q < NG; q++) tmp[q] = clamp(tmp[q] + this.rng.gauss() * 0.04, 0, 1);
      const i = this.addAgent(sp.id, x, y, tmp, 0, this.rng.range(0.5, 0.8), 1);
      if (i >= 0) { this.aage[i] = this.rng.range(0, 20); this.arep[i] = this.rng.range(3, 14); }
    }
  }

  // ── the dish ───────────────────────────────────────────────────────────

  // Pull a point back inside the dish (result in _px, _py). True if it had to move.
  inScope(x, y, pad = 0) {
    const sc = this.scope;
    this._px = x; this._py = y;
    if (sc.open) return false;
    const dx = x - sc.x, dy = y - sc.y, d2 = dx * dx + dy * dy, lim = Math.max(0.5, sc.r - pad);
    if (d2 <= lim * lim) return false;
    const k = lim / Math.sqrt(d2);
    this._px = sc.x + dx * k; this._py = sc.y + dy * k;
    return true;
  }

  // A random point inside the dish and at least `edge` from the map's border (result in _px, _py).
  scopePoint(edge = 1) {
    const sc = this.scope, rng = this.rng, lim = HALF - edge;
    if (!sc.open) for (let t = 0; t < 12; t++) {
      const a = rng.next() * 6.283, r = Math.sqrt(rng.next()) * sc.r;
      const x = sc.x + Math.cos(a) * r, y = sc.y + Math.sin(a) * r;
      if (x > -lim && x < lim && y > -lim && y < lim) { this._px = x; this._py = y; return; }
    }
    this._px = rng.range(-lim, lim); this._py = rng.range(-lim, lim);
    if (!sc.open) this.inScope(this._px, this._py, 0.5);
  }

  // How much of a full planet's living room the dish offers. A drop is small, but crowded for its size.
  capScale() {
    const sc = this.scope;
    return sc.open ? 1 : clamp(0.08 + 1.5 * Math.PI * sc.r * sc.r / (WORLD * WORLD), 0, 1);
  }
  // Cells pack closer in a drop than beasts do on a plain: the crowding limits loosen while the dish is small.
  crowdK() { return this.scope.open ? 1 : 1 + 2.5 * (1 - smooth(8, 30, this.scope.r)); }
  // Disasters come in the size of the world they land on.
  eventScale() { return this.scope.open ? 1 : clamp(this.scope.r / 40, 0.25, 1); }
  stageName() { return this.scope.open ? STAGE_OPEN : STAGES[Math.min(this.stage, STAGES.length - 1)].name; }

  growScope(dt) {
    const sc = this.scope;
    if (sc.open) return;
    const k = this.capScale(), n = this.nClass;
    const crowded = n[0] >= 0.8 * CAP_SOFT[0] * k || n[2] >= 0.8 * CAP_SOFT[2] * k;
    let dr = (sc.r < SCOPE_CEIL[this.eraIdx] ? SCOPE_RATE + (crowded ? SCOPE_PRESS : 0) : SCOPE_CREEP) * dt;
    const floor = Math.min(sc.max, SCOPE_FLOOR[this.eraIdx]);
    if (sc.r < floor) dr = Math.max(dr, Math.min(floor - sc.r, SCOPE_SPEED * dt));   // a new age pushes the walls out
    sc.r += dr;
    if (sc.r >= sc.max) { sc.r = sc.max; sc.open = true; }
    // the dish never hangs over the edge of the map: as it widens, its centre drifts from the cradle toward the middle
    const lim = Math.max(0, HALF - 1.5 - sc.r);
    sc.x = clamp(sc.hx, -lim, lim); sc.y = clamp(sc.hy, -lim, lim);
    let st = 0;
    while (st + 1 < STAGES.length && sc.r >= STAGES[st + 1].r) st++;
    if (sc.open) st = STAGES.length;
    if (st > this.stage) { this.stage = st; this.emit({ t: 'scope', idx: st, name: this.stageName(), open: sc.open }); }
  }

  // Where life starts: shallow, lit, temperate water, with a shore and a vent not far off for later.
  pickCradle() {
    const w = this.world, rng = this.rng;
    // the open sea, not a landlocked pond: life has to have somewhere to go
    const basins = w.basins(), size = new Map();
    for (let c = 0; c < NCELL; c++) if (!w.land[c]) size.set(basins[c], (size.get(basins[c]) || 0) + 1);
    let ocean = -1, big = 0;
    for (const [id, n] of size) if (n > big) { big = n; ocean = id; }
    let best = { x: 0, y: 0, c: w.cellAt(0, 0) }, bestS = -1e9;
    for (let cy = 0; cy < G; cy++) for (let cx = 0; cx < G; cx++) {
      const c = cy * G + cx;
      if (w.land[c] || basins[c] !== ocean) continue;
      const x = (cx + 0.5) * CELL - HALF, y = (cy + 0.5) * CELL - HALF;
      const off = Math.max(Math.abs(x), Math.abs(y));
      if (off > 46) continue;
      let dl = 40, wet = 0, all = 0;
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) {
        const qx = cx + dx, qy = cy + dy, d = Math.hypot(dx, dy) * CELL;
        if (qx < 0 || qy < 0 || qx >= G || qy >= G) continue;
        const land = w.land[qy * G + qx];
        if (d < 14) { all++; if (!land) wet++; }
        if (land && d < dl) dl = d;
      }
      let dv = 60;
      for (const v of w.vents) dv = Math.min(dv, Math.hypot(v.x - x, v.y - y));
      let score = w.light[c] * 1.5 + w.fert[c] - Math.abs(w.temp[c] - 0.5) * 5 - w.tox[c] * 8 + rng.next() * 0.3;
      score -= Math.abs(dl - 12) * 0.12 + (dl < SCOPE_START + 2.5 ? 20 + (SCOPE_START + 2.5 - dl) * 3 : 0);
      score += 3 * wet / all - Math.max(0, off - 34) * 0.15;   // room to grow into, and not hard against the map's edge   // the first drop is all water; the shore comes into view later
      score -= Math.abs(dv - 18) * 0.04 + (dv < 11 ? 3 : 0);
      if (score > bestS) { bestS = score; best = { x, y, c }; }
    }
    return best;
  }

  // One cell. Everything that will ever live here descends from it.
  populate() {
    const home = this.pickCradle();
    this.scope = { x: home.x, y: home.y, hx: home.x, hy: home.y, r: SCOPE_START, max: Math.hypot(HALF, HALF) + 1, open: false };
    this.stage = 0; this.soup = 1;
    const sp = this.createSpecies({ genus: makeGenus(this.rng), epithet: makeEpithet(this.rng), hue: this.rng.range(STEM_HUE[0], STEM_HUE[1]), traits: [], plan: 0, guild: 3 });
    sp.stem = true; sp.mods = modsFor(sp);
    this.stats.species++;
    const genome = this.makeGenome(FIRST_CELL, sp);
    this.adaptGenome(genome, home.c, 1, sp.mods);
    const i = this.addAgent(sp.id, home.x, home.y, genome, 0, 0.9, 1);
    this.aage[i] = 5 + 10 * genome[gLONG] - 4; this.arep[i] = 4;   // a few seconds alone, then the first division
    for (let k = 0; k < 45; k++) this.spawnPlant();   // the soup
    this.tickSecond(0);
  }

  // A scrap of the soup: organic matter nobody alive made, too thin for anything but a single cell to live on.
  // That is the niche that never closes: whatever else evolves, there is always a living to be made as a cell.
  spawnPlant() {
    const w = this.world;
    for (let t = 0; t < 2; t++) {
      this.scopePoint(1);
      const c = w.cellAt(this._px, this._py);
      if (w.land[c] || this.rng.next() > w.fert[c]) continue;
      this.addFood(this._px, this._py, 2, 14, 100);
      return;
    }
  }

  // ── main step ──────────────────────────────────────────────────────────

  step(dt) {
    if (this.over || !(dt > 1e-6)) return;   // a zero-length frame would divide by zero in the energy sums
    this.time += dt; this.eraTime += dt;
    const w = this.world;
    for (const k of DIALS) {
      const d = this.dialTarget[k] - this.dial[k];
      if (d !== 0) this.dial[k] += Math.abs(d) <= DIAL_RATE * dt ? d : Math.sign(d) * DIAL_RATE * dt;
    }
    w.dial = this.dial;
    w.update(dt, this.time);
    this.growScope(dt);
    this._capK = this.capScale(); this._crowdK = this.crowdK();

    // scheduled events
    if (this.time >= this.nextEvent) {
      const gap = w.era.eventGap;
      const hurry = Math.max(0.55, 1 - this.eraTime / 1500);
      this.nextEvent = this.time + this.rng.range(gap[0], gap[1]) * hurry;
      // the player can ask the planet to keep its own moods to itself; a drop of water is too small to have any
      if (!this.quiet && this.scope.r >= EVENTS_FROM) scheduleEvent(this);
    }
    for (let k = this.pending.length - 1; k >= 0; k--) {
      const ev = this.pending[k];
      if (this.time >= ev.at) {
        this.pending.splice(k, 1);
        EVENT_BY_ID[ev.id].fire(this, ev);
        this.emit({ t: 'event', id: ev.id, x: ev.x, y: ev.y });
      }
    }

    // food: a thin rain of organic matter from nowhere in particular; everything else has to be grown
    this._foodAcc += w.era.food * 2 * this.soup * this.capScale() * (1 + Math.max(-0.9, w.climate.fert)) * dt;
    while (this._foodAcc >= 1) { this._foodAcc -= 1; if (this.fcount < MAXF - 80) this.spawnPlant(); }
    for (let f = 0; f < this.fn; f++) {
      if (!this.falive[f]) continue;
      this.fttl[f] -= dt;
      if (this.fttl[f] <= 0) this.removeFood(f);
    }

    this.buildHash();

    const n = this.n;
    for (let i = 0; i < n; i++) {
      if (this.asp[i] < 0) continue;
      this.athink[i] -= dt;
      if (this.athink[i] <= 0) {
        this.think(i);
        this.athink[i] = this.dthink[i] * (0.75 + this.rng.next() * 0.5);
      }
      this.act(i, dt);
    }

    this._secAcc += dt;
    if (this._secAcc >= 1) { this._secAcc -= 1; this.tickSecond(1); }
  }

  buildHash() {
    const hh = this.hhead, hn = this.hnext;
    hh.fill(-1);
    for (let i = 0; i < this.n; i++) {
      if (this.asp[i] < 0) continue;
      let cx = ((this.ax[i] + HALF) / HC) | 0, cy = ((this.ay[i] + HALF) / HC) | 0;
      if (cx >= HG) cx = HG - 1; if (cy >= HG) cy = HG - 1;
      const c = cy * HG + cx;
      hn[i] = hh[c]; hh[c] = i;
    }
    const fh = this.fhead, fnx = this.fnext;
    fh.fill(-1);
    for (let f = 0; f < this.fn; f++) {
      if (!this.falive[f]) continue;
      let cx = ((this.fx[f] + HALF) / HC) | 0, cy = ((this.fy[f] + HALF) / HC) | 0;
      if (cx >= HG) cx = HG - 1; if (cy >= HG) cy = HG - 1;
      const c = cy * HG + cx;
      fnx[f] = fh[c]; fh[c] = f;
    }
  }

  think(i) {
    const spIdx = this.asp[i], sp = this.species[spIdx], m = sp.mods, w = this.world, rng = this.rng;
    const x = this.ax[i], y = this.ay[i], o = i * NG, g = this.genes;
    const c = w.cellAt(x, y);
    const here = this.stressAt(i, c, m);
    this.astress[i] = here * 7 * this.dm75[i] * m.stress;
    this.akind[i] = this._kind;

    const R = this.dsense[i], R2 = R * R;
    const hungry = 1 - this.ae[i] / this.dmaxE[i];
    const aggro = g[o + gAGGRO];
    const hunts = this.ddrive[i] > 0.1 && this.dmeat[i] > 0.2;
    const myPower = this.dpower[i] * (1 + m.pack * Math.min(this.akin[i], 5) * 0.12), myTough = this.dtough[i];
    // prey too rare to be worth searching for is left alone, and knows it
    const rare = Math.max(6, 0.06 * CAP_SOFT[2] * this._capK), sps = this.species, sid = sp.sid, safe = (sp.stem ? sp.pop : sps[sid].spop) < rare;   // (the original form is left alone when it is rare, however its offshoots are doing)
    let seen = 0;
    let kin = 0, kin5 = 0, kx = 0, ky = 0, crowd = 0, near = 0, threat = -1, threatD = 1e9, prey = -1, preyScore = 1e9, mate = -1, mateD = 1e9, graze = -1, grazeD = 1e9;
    const rooted = sp.rooted, browses = !rooted && this.dplant[i] > 0.45;
    const sick = this.adis[i] > 0;
    const myClass = this.dclass[i];
    const mySub = this.asub[i], crossOK = sp.subs.length < 2 || rng.next() < 0.15;

    let cx0 = ((x - R + HALF) / HC) | 0, cx1 = ((x + R + HALF) / HC) | 0, cy0 = ((y - R + HALF) / HC) | 0, cy1 = ((y + R + HALF) / HC) | 0;
    if (cx0 < 0) cx0 = 0; if (cy0 < 0) cy0 = 0; if (cx1 >= HG) cx1 = HG - 1; if (cy1 >= HG) cy1 = HG - 1;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      for (let j = this.hhead[cy * HG + cx]; j >= 0; j = this.hnext[j]) {
        if (j === i || this.asp[j] < 0) continue;
        const dx = this.ax[j] - x, dy = this.ay[j] - y, d2 = dx * dx + dy * dy;
        if (d2 > R2) continue;
        if (d2 < 25) { crowd++; if (d2 < 6.25 && this.dclass[j] === myClass) near++; }   // only a neighbour living the same way is in your light, or at your rot
        const spj = sps[this.asp[j]];
        if (spj.sid === sid && spj.guild === sp.guild) {   // (a cell that has taken to eating its cousins is no kin of theirs)
          kin++; kx += this.ax[j]; ky += this.ay[j]; if (d2 < 25 && spj.plan === sp.plan && this.dclass[j] === myClass) kin5++;   // only its own sort crowd it: not a colony's single-celled kin, nor swimmers a drifter
          if (d2 < mateD && spj.mods.sexual && spj.plan === sp.plan && (spj === sp ? crossOK || this.asub[j] === mySub : this.compatible(sp, spj))) { mate = j; mateD = d2; }
          if (sick && d2 < 9 && this.adis[j] <= 0 && this.aimm[j] <= 0 && rng.next() < 0.3 * (1 - this.dimm[j])) this.adis[j] = 14;
          continue;
        }
        if (rooted) continue;
        const jpop = spj.stem ? spj.pop : sps[spj.sid].spop;
        // rooted things are not hunted or feared; a hungry browser takes bites out of them
        if (spj.rooted) { if (browses && d2 < grazeD && spj.pop >= 8) { graze = j; grazeD = d2; } continue; }   // (a kind of plant too rare to have been learned as food)
        const d = Math.sqrt(d2);
        if (!m.lateral && d > R * (1 - this.dcamo[j])) continue;
        // (a beast that does not bother with single cells is nothing for a single cell to run from)
        const theyHunt = !safe && sp.plan >= spj.plan - 1 && this.ddrive[j] > 0.1 && this.dpower[j] > myTough * 0.75;
        // rare prey and tough, plant-like bodies are not worth a hunter's time
        // ...and neither is anything two body plans smaller: a beast does not chase single cells, it filters what they shed
        const could = hunts && spj.plan >= sp.plan - 1 && myPower > this.dtough[j] * 0.6;
        // a hunter lives on things that move. Only a starving one grazes on what sits still, and it cannot raise young on that
        const mover = this.dclass[j] === 2;
        if (could && mover && seen < 250) seen++;
        const iHunt = could && jpop >= rare && (hungry > 0.85 || (mover && jpop >= rare * 2));
        if (theyHunt && !(iHunt && aggro > 0.55)) { if (d < threatD) { threat = j; threatD = d; } }
        else if (iHunt) { const s = d / (0.5 + this.dmass[j]); if (s < preyScore) { prey = j; preyScore = s; } }
        else if (aggro > 0.72 && d < 3.5 && jpop >= rare && spj.plan >= sp.plan - 1 && this.dpower[i] > this.dtough[j] * 0.6 && s_territorial(rng)) { prey = j; preyScore = 0; }
      }
    }
    this.aprey[i] = seen; this.acrowd[i] = crowd; this.akin[i] = kin; this.anear[i] = near; this.akin5[i] = kin5; this.amate[i] = mate;
    if (rooted) { this.astate[i] = ST.IDLE; return; }   // it can only stand there and take what comes

    // flee
    // ...unless hunger has made it bold: a starving animal feeds under a hunter's nose
    if (threat >= 0 && threatD < R * (0.45 + 0.5 * (1 - aggro)) * (hungry > 0.75 ? 0.35 : 1)) {
      const dx = x - this.ax[threat], dy = y - this.ay[threat], d = Math.hypot(dx, dy) + 0.01;
      let fx = dx / d, fy = dy / d;
      if (kin > 0 && g[o + gSOC] > 0.4) { fx += (kx / kin - x) * 0.04; fy += (ky / kin - y) * 0.04; }
      this.setTarget(i, x + fx * 12, y + fy * 12, ST.FLEE, m);
      return;
    }
    // conditions bad enough to kill come before food
    if (here > 0.15 && this.escape(i, x, y, here, R, m)) return;
    // hunt, unless the chase leads somewhere this body cannot bear
    if (prey >= 0 && hungry < 0.9 && this.stressAt(i, w.cellAt(this.ax[prey], this.ay[prey]), m) > here + 0.1) prey = -1;
    if (prey >= 0 && this.acool[i] < 1 && (hungry > 0.35 || preyScore === 0)) {
      this.atgt[i] = prey; this.astate[i] = ST.HUNT; this.atf[i] = -1;
      return;
    }
    // forage
    let food = -1;
    if (hungry > 0.1) {
      const FR = Math.min(R, 13), FR2 = FR * FR;
      const ep = this.dplant[i], em = this.dmeat[i];
      let bestS = 1e9;
      let fx0 = ((x - FR + HALF) / HC) | 0, fx1 = ((x + FR + HALF) / HC) | 0, fy0 = ((y - FR + HALF) / HC) | 0, fy1 = ((y + FR + HALF) / HC) | 0;
      if (fx0 < 0) fx0 = 0; if (fy0 < 0) fy0 = 0; if (fx1 >= HG) fx1 = HG - 1; if (fy1 >= HG) fy1 = HG - 1;
      const blockLand = w.era.land && !m.landOK && !m.flight;
      for (let cy = fy0; cy <= fy1; cy++) for (let cx = fx0; cx <= fx1; cx++) {
        for (let f = this.fhead[cy * HG + cx]; f >= 0; f = this.fnext[f]) {
          const ft = this.ftype[f], eff = ft === 1 ? em : ft === 2 && sp.plan > 0 ? 0 : ep;
          if (eff < 0.15) continue;
          const dx = this.fx[f] - x, dy = this.fy[f] - y, d2 = dx * dx + dy * dy;
          if (d2 > FR2) continue;
          if (blockLand && w.land[w.cellAt(this.fx[f], this.fy[f])]) continue;
          const s = (d2 + 1) / (eff * eff * this.fval[f]);
          if (s < bestS) { bestS = s; food = f; }
        }
      }
    }
    if (food >= 0 && hungry < 0.9 && this.stressAt(i, w.cellAt(this.fx[food], this.fy[food]), m) > here + 0.1) food = -1;
    if (food >= 0) {
      this.atf[i] = food; this.atgt[i] = -1; this.astate[i] = ST.FORAGE;
      this.atx[i] = this.fx[food]; this.aty[i] = this.fy[food];
      return;
    }
    if (graze >= 0 && hungry > 0.4 && this.acool[i] < 1 && !(w.land[w.cellAt(this.ax[graze], this.ay[graze])] && !m.landOK && !m.flight)) {
      this.atgt[i] = graze; this.astate[i] = ST.HUNT; this.atf[i] = -1;
      return;
    }
    if (here > 0.04 && this.escape(i, x, y, here, R, m)) return;
    // a hungry hunter with nothing in sight follows the scent of the nearest herd
    if (hunts && hungry > 0.35) {
      let bd = 1e9, bx = 0, by = 0;
      for (const o2 of this.species) {
        if (o2.extinctAt >= 0 || o2.id === spIdx || o2.pop < 12 || o2.rooted || o2.cx === undefined) continue;
        const d = (o2.cx - x) * (o2.cx - x) + (o2.cy - y) * (o2.cy - y);
        if (d < bd) { bd = d; bx = o2.cx; by = o2.cy; }
      }
      if (bd < 1e9 && bd > 36) {
        const d = Math.sqrt(bd), step = Math.min(d, 16);
        this.setTarget(i, x + (bx - x) / d * step + rng.range(-3, 3), y + (by - y) / d * step + rng.range(-3, 3), ST.MIGRATE, m);
        return;
      }
    }
    const auto = this.dclass[i] < 2 ? 1 : 0;
    // courtship: a sexual animal that is ready to breed goes to its nearest partner
    if (m.sexual && auto <= 0.25 && mate >= 0 && mateD > 4 && this.arep[i] <= 0 && hungry < 0.5 && this.aage[i] > 5 + 10 * g[o + gLONG]) {
      this.setTarget(i, this.ax[mate], this.ay[mate], ST.COURT, m);
      return;
    }
    // absorbers drift toward better light, minerals or rot, then sit
    if (auto > 0.25) {
      const gh = this.yieldAt(i, c) - here * 2;
      const a = rng.next() * 6.283, r = 5 + rng.next() * 7;
      this.inScope(clamp(x + Math.cos(a) * r, -HALF + 1, HALF - 1), clamp(y + Math.sin(a) * r, -HALF + 1, HALF - 1), 0.6);
      const px = this._px, py = this._py;
      const pc = w.cellAt(px, py);
      if (!(w.land[pc] && !m.landOK)) {
        const gp = this.yieldAt(i, pc) - this.stressAt(i, pc, m) * 2;
        // ideal-free spread: weigh each spot by how many mouths already share it
        let hx = ((px + HALF) / HC) | 0, hy = ((py + HALF) / HC) | 0;
        if (hx >= HG) hx = HG - 1; if (hy >= HG) hy = HG - 1;
        let tn = 0;
        for (let j = this.hhead[hy * HG + hx]; j >= 0; j = this.hnext[j]) tn++;
        if (gp / (1 + 0.2 * tn) > gh / (1 + 0.35 * near) + 0.03) { this.setTarget(i, px, py, ST.MIGRATE, m); return; }
      }
      this.astate[i] = ST.IDLE; this.atgt[i] = -1; this.atf[i] = -1;
      return;
    }
    // herd
    const soc = g[o + gSOC];
    if (kin > 0 && soc > 0.35 && rng.next() < soc) {
      const mx = kx / kin, my = ky / kin;
      if ((mx - x) * (mx - x) + (my - y) * (my - y) > 16) { this.setTarget(i, mx + rng.range(-2, 2), my + rng.range(-2, 2), ST.HERD, m); return; }
    }
    // wander
    if (this.astate[i] !== ST.WANDER || rng.next() < 0.35) {
      // two candidate headings; take the gentler ground
      const a1 = this.ah[i] + rng.range(-1.3, 1.3), r1 = 6 + rng.next() * 8;
      const a2 = this.ah[i] + rng.range(-2.6, 2.6), r2 = 6 + rng.next() * 8;
      const x1 = clamp(x + Math.cos(a1) * r1, -HALF + 1, HALF - 1), y1 = clamp(y + Math.sin(a1) * r1, -HALF + 1, HALF - 1);
      const x2 = clamp(x + Math.cos(a2) * r2, -HALF + 1, HALF - 1), y2 = clamp(y + Math.sin(a2) * r2, -HALF + 1, HALF - 1);
      if (this.stressAt(i, w.cellAt(x2, y2), m) < this.stressAt(i, w.cellAt(x1, y1), m) - 0.01) this.setTarget(i, x2, y2, ST.WANDER, m);
      else this.setTarget(i, x1, y1, ST.WANDER, m);
    }
  }

  // What an absorber could expect to make standing in cell c.
  yieldAt(i, c) {
    const w = this.world, nu = w.nutr[c], dd = w.detr[c];
    return this.dphoto[i] * w.light[c] * nu / (nu + NUTR_HALF) + this.dchemo[i] * w.minerals[c] + this.ddecomp[i] * dd / (dd + DETR_HALF);
  }

  // Probe a few directions and head for the least harmful one.
  escape(i, x, y, here, R, m) {
    const w = this.world, rng = this.rng;
    const probes = m.migrate ? 9 : 5, dist = m.migrate ? 22 : Math.max(8, R);
    let bestV = here, bx = 0, by = 0, found = false;
    for (let p = 0; p < probes; p++) {
      const a = rng.next() * 6.283, r = dist * (0.5 + rng.next() * 0.5);
      const px = clamp(x + Math.cos(a) * r, -HALF + 1, HALF - 1), py = clamp(y + Math.sin(a) * r, -HALF + 1, HALF - 1);
      const pc = w.cellAt(px, py);
      if (w.land[pc] && !m.landOK && !m.flight) continue;
      const v = this.stressAt(i, pc, m);
      if (v < bestV - 0.01) { bestV = v; bx = px; by = py; found = true; }
    }
    if (found) this.setTarget(i, bx, by, ST.MIGRATE, m);
    return found;
  }

  setTarget(i, tx, ty, state, m) {
    const w = this.world;
    tx = clamp(tx, -HALF + 1, HALF - 1); ty = clamp(ty, -HALF + 1, HALF - 1);
    if (w.era.land && !m.flight && state !== ST.FLEE) {
      const tc = w.cellAt(tx, ty);
      const hab = this.genes[i * NG + gHAB];
      // do not stroll somewhere the body cannot cope with
      if ((w.land[tc] && (!m.landOK || hab < 0.2)) || (!w.land[tc] && hab > 0.8 && w.terrain[tc] < 0.3)) {
        tx = this.ax[i] - (tx - this.ax[i]) * 0.6; ty = this.ay[i] - (ty - this.ay[i]) * 0.6;
        tx = clamp(tx, -HALF + 1, HALF - 1); ty = clamp(ty, -HALF + 1, HALF - 1);
      }
    }
    if (this.inScope(tx, ty, 0.6)) { tx = this._px; ty = this._py; }
    this.atx[i] = tx; this.aty[i] = ty; this.astate[i] = state; this.atgt[i] = -1; this.atf[i] = -1;
  }

  act(i, dt) {
    const spIdx = this.asp[i], sp = this.species[spIdx], m = sp.mods, w = this.world, o = i * NG, g = this.genes;
    let x = this.ax[i], y = this.ay[i];
    const state = this.astate[i];
    let tx = this.atx[i], ty = this.aty[i], want = 0;
    if (state === ST.HUNT) {
      const j = this.atgt[i];
      if (j < 0 || this.asp[j] < 0 || this.asp[j] === spIdx) { this.astate[i] = ST.IDLE; this.athink[i] = 0; }
      else {
        tx = this.ax[j]; ty = this.ay[j]; want = 1;
        const dx = tx - x, dy = ty - y, reach = this.drad[i] + this.drad[j] + 0.5;
        if (dx * dx + dy * dy < reach * reach && this.acool[i] <= 0) this.strike(i, j);
      }
    } else if (state === ST.FORAGE) {
      const f = this.atf[i];
      if (f < 0 || !this.falive[f]) { this.astate[i] = ST.IDLE; this.athink[i] = Math.min(this.athink[i], 0.05); }
      else {
        want = 0.85;
        const dx = tx - x, dy = ty - y, reach = this.drad[i] + 0.6 + m.absorb;
        if (dx * dx + dy * dy < reach * reach) {
          const eff = this.ftype[f] === 1 ? this.dmeat[i] : this.dplant[i];
          const room = this.dmaxE[i] - this.ae[i];
          const gain = this.fval[f] * eff;
          const fc = w.cellAt(this.fx[f], this.fy[f]);
          if (gain <= room + 4) { this.ae[i] += Math.min(gain, room); w.detr[fc] += this.fval[f] * 0.2; this.fval[f] = 0; this.removeFood(f); }
          else { this.ae[i] = this.dmaxE[i]; this.fval[f] -= room / eff; w.detr[fc] += room / eff * 0.2; }
          this.astate[i] = ST.IDLE; this.athink[i] = Math.min(this.athink[i], 0.08);
        }
      }
    } else if (state === ST.FLEE) want = 1;
    else if (state === ST.RALLY) want = 0.85;
    else if (state === ST.MIGRATE) want = 0.6;
    else if (state === ST.HERD) want = 0.5;
    else if (state === ST.COURT) want = 0.6;
    else if (state === ST.WANDER) want = 0.38;

    const c = w.cellAt(x, y);
    let mob = 1;
    if (!m.flight) {
      const hab = g[o + gHAB];
      mob = w.land[c] ? clamp(0.25 + hab * 1.1, 0.25, 1) * m.landSpeed : clamp(1.15 - hab * 0.9, 0.3, 1);
    }
    let dvx = 0, dvy = 0;
    if (want > 0) {
      const dx = tx - x, dy = ty - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.6) { const s = this.dspd[i] * want * mob / d; dvx = dx * s; dvy = dy * s; }
      else if (state !== ST.HUNT && state !== ST.FORAGE) this.astate[i] = ST.IDLE;
    }
    const k = Math.min(1, dt * 5);
    let vx = this.avx[i] + (dvx - this.avx[i]) * k, vy = this.avy[i] + (dvy - this.avy[i]) * k;
    let nx = x + vx * dt, ny = y + vy * dt;
    if (nx < -HALF + 0.6) { nx = -HALF + 0.6; vx = Math.abs(vx) * 0.5; this.athink[i] = 0; }
    else if (nx > HALF - 0.6) { nx = HALF - 0.6; vx = -Math.abs(vx) * 0.5; this.athink[i] = 0; }
    if (ny < -HALF + 0.6) { ny = -HALF + 0.6; vy = Math.abs(vy) * 0.5; this.athink[i] = 0; }
    else if (ny > HALF - 0.6) { ny = HALF - 0.6; vy = -Math.abs(vy) * 0.5; this.athink[i] = 0; }
    const sc = this.scope;
    if (!sc.open) {
      const dx = nx - sc.x, dy = ny - sc.y, d2 = dx * dx + dy * dy, lim = sc.r - 0.4;
      if (d2 > lim * lim) {
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, vr = vx * ux + vy * uy;
        nx = sc.x + ux * lim; ny = sc.y + uy * lim;
        if (vr > 0) { vx -= vr * ux * 1.5; vy -= vr * uy * 1.5; }
        if (this.athink[i] > 0.1) this.athink[i] = 0.1;
      }
    }
    if (!m.landOK && !m.flight && !w.land[c]) {
      if (w.land[w.cellAt(nx, ny)]) {
        if (!w.land[w.cellAt(nx, y)]) { ny = y; vy = 0; }
        else if (!w.land[w.cellAt(x, ny)]) { nx = x; vx = 0; }
        else { nx = x; ny = y; vx = 0; vy = 0; }
        if (this.athink[i] > 0.1) this.athink[i] = 0.1;
        if (state === ST.WANDER || state === ST.MIGRATE || state === ST.HERD) this.astate[i] = ST.IDLE;
      }
    }
    this.ax[i] = nx; this.ay[i] = ny; this.avx[i] = vx; this.avy[i] = vy;
    const v2 = vx * vx + vy * vy;
    if (v2 > 0.05) {
      let dh = Math.atan2(vy, vx) - this.ah[i];
      while (dh > 3.14159) dh -= 6.28318; while (dh < -3.14159) dh += 6.28318;
      this.ah[i] += dh * Math.min(1, dt * 8);
    }

    // energy
    const vfrac = Math.sqrt(v2) / (this.dspd[i] + 0.01);
    const aer = Math.min(g[o + gAER], w.oxy[c]);
    let burn = this.dup[i] * (1.15 - 0.32 * aer) + 0.2 * this.dmass[i] * v2 / 25 + this.astress[i];
    if (this.adis[i] > 0) {
      burn += this.dmaxE[i] * 0.03 * (1 - this.dimm[i] * 0.7);
      this.adis[i] -= dt;
      if (this.adis[i] <= 0) { this.adis[i] = 0; this.aimm[i] = 90; }
    } else if (this.aimm[i] > 0) this.aimm[i] -= dt;
    if (this.apois[i] > 0) { const p = Math.min(this.apois[i], 2.5 * dt); this.apois[i] -= p; burn += p / dt; }
    let gain = 0;
    const still = 1 - 0.6 * Math.min(1, vfrac);
    if (this.dphoto[i] > 0.02) {
      // light makes sugar only as fast as there are nutrients to build with, and uses them up
      const nu = w.nutr[c];
      const gp = this.dphoto[i] * w.light[c] * PHOTO_GAIN * still / (1 + 0.15 * this.anear[i]) * nu / (nu + NUTR_HALF * m.nutr);
      gain += gp * (1 - SHED_TAX); this._photo += gp * dt; this.ashed[i] += gp * dt * SHED_TAX * m.shed;
      w.nutr[c] = Math.max(0, nu - gp * dt * NUTR_PER_E);
    }
    if (this.dchemo[i] > 0.02) { const gc = this.dchemo[i] * w.minerals[c] * CHEMO_GAIN * still / (1 + 0.3 * this.anear[i]); gain += gc * (1 - SHED_TAX); this.ashed[i] += gc * dt * SHED_TAX; }
    if (this.ddecomp[i] > 0.02) {
      // rot: dead matter in, energy for the decomposer, nutrients back out for whoever grows here next
      const dd = w.detr[c];
      const take = Math.min(dd, this.ddecomp[i] * DECOMP_GAIN * still / (1 + 0.3 * this.anear[i]) * dd / (dd + DETR_HALF) * dt);
      w.detr[c] = dd - take; gain += take * DECOMP_EFF / dt; w.nutr[c] += take * MINERALISE;
    }
    gain += m.regen * 0.35;
    w.nutr[c] += burn * dt * 0.0005;   // everything that breathes gives a little back
    let e = this.ae[i] + (gain - burn) * dt;
    if (e > this.dmaxE[i]) {
      // an absorber with more than it can hold puts the rest into growth too
      if (this.dclass[i] < 2) this.ashed[i] += (e - this.dmaxE[i]) * 0.5 * m.shed;
      e = this.dmaxE[i];
    }
    if (this.ashed[i] >= SHED_SIZE) {
      // fronds, fruit, sloughed cells: the part of a producer that feeds everything else
      this.ashed[i] -= SHED_SIZE;
      if (this.fcount < MAXF - 40) {
        const a = this.rng.next() * 6.283, r = 1 + this.rng.next() * 3;
        let fx = clamp(x + Math.cos(a) * r, -HALF + 1, HALF - 1), fy = clamp(y + Math.sin(a) * r, -HALF + 1, HALF - 1);
        if (w.land[w.cellAt(fx, fy)] !== w.land[c]) { fx = x; fy = y; }
        this.addFood(fx, fy, 0, SHED_SIZE, 75);
      } else w.detr[c] += SHED_SIZE * 0.7;
    }
    this.ae[i] = e;
    this.aage[i] += dt;
    if (this.acool[i] > 0) this.acool[i] -= dt;
    if (this.arep[i] > 0) this.arep[i] -= dt;
    if (this.ahurt[i] > 0) this.ahurt[i] -= dt;

    if (e <= 0) {
      let cause = D_STARVE;
      if (this.astress[i] > this.dup[i] * 0.5) cause = this.akind[i];
      else if (this.adis[i] > 0) cause = D_DISEASE;
      this.die(i, cause);
      return;
    }
    if (this.aage[i] > this.dmaxAge[i]) { this.die(i, D_AGE); return; }

    // breed
    const fec = g[o + gFEC];
    if (this.arep[i] <= 0 && e > this.dmaxE[i] * (0.5 + 0.3 * (1 - fec)) && this.aage[i] > 5 + 10 * g[o + gLONG]) {
      // a species crowds itself out before it crowds out others; hunters hold territories
      const sess = this.dclass[i] < 2, ck = this._crowdK, capK = this._capK;
      if (this.akin5[i] >= (sess ? 4 : 7) * ck || this.acrowd[i] >= 12 * ck) { this.arep[i] = 2; return; }
      if (this.ddrive[i] > 0.1 && this.dmeat[i] > this.dplant[i] && (this.akin[i] >= (m.pack > 0 ? 6 : 3) * ck || this.aprey[i] < 4 * (this.akin[i] + 1))) { this.arep[i] = 3; return; }
      const cls = this.dclass[i] + (w.land[c] ? 3 : 0), count = this.nClass[cls], soft = CAP_SOFT[cls] * capK, hard = CAP_HARD[cls] * capK;
      let landOnly = false;
      // a rare kind is not yet competing with its own: there is still room for it, whatever the crowd
      const roomy = (sp.stem ? sp.pop : this.species[sp.sid].spop) < (sp.plan ? RARE_ROOM : RARE_ROOM_CELL) && (sp.stem || count < hard * 1.15);
      if (!roomy && count >= soft && this.rng.next() > (hard - count) / (hard - soft)) {
        // the sea is full, but a shore dweller that can live on land may still seed the land
        const lc = this.dclass[i] + 3;
        if (!(sess && m.landOK && !w.land[c] && this.nClass[lc] < CAP_SOFT[lc] * capK)) { this.arep[i] = 2.5; return; }
        landOnly = true;
      }
      this.breed(i, sp, m, fec, c, landOnly);
    }
  }

  breed(i, sp, m, fec, c, landOnly = false) {
    const rng = this.rng, o = i * NG, g = this.genes, w = this.world, tags = this.atag;
    const twins = fec > 0.72 && rng.next() < 0.5;
    const invest = (0.22 + 0.3 * (1 - fec)) * this.dmaxE[i];
    const auto = this.dclass[i] < 2;
    // sex needs a partner within reach; drifting gametes give rooted bodies a longer one
    let mate = this.amate[i], sexual = false;
    const msp = mate >= 0 && this.asp[mate] >= 0 ? this.species[this.asp[mate]] : null;
    if (m.sexual && msp && this.compatible(sp, msp)) {
      const dx = this.ax[mate] - this.ax[i], dy = this.ay[mate] - this.ay[i], reach = auto ? 7 : 3.2;
      sexual = dx * dx + dy * dy < reach * reach;
    }
    const mode = sexual ? MUT.sexual : MUT.clonal;
    const boost = 1 + w.climate.mut * 2;
    // a new trait is rarer than a copying error, and the browser can only follow so many lines at once
    const pTrait = MUT_TRAIT[sp.plan] * m.dna * (sexual ? 2 : 1) * boost * Math.max(0, 1 - this.minorAlive / MAX_MINOR);
    const sigma = mode.sigma * boost, macroP = Math.min(0.6, mode.macro * boost);
    const tmp = this._tmp || (this._tmp = new Float32Array(NG));
    const ttag = this._ttag || (this._ttag = new Uint32Array(NG));
    const count = twins ? 2 : 1;
    for (let k = 0; k < count; k++) {
      for (let q = 0; q < NG; q++) {
        // recombination: each gene, and whatever mutation rides on it, comes from one parent or the other
        const from = sexual && rng.next() < 0.5 ? mate * NG : o;
        let v = g[from + q];
        ttag[q] = tags[from + q];
        if (rng.next() < mode.p) v += rng.gauss() * sigma;
        tmp[q] = v < 0 ? 0 : v > 1 ? 1 : v;
      }
      tmp[gHUE] = clamp(g[o + gHUE] + rng.gauss() * 0.02, 0, 1); ttag[gHUE] = 0;
      // a rare large mutation, tracked from this one newborn until it is lost or fixed
      let mutant = false;
      if (rng.next() < macroP) {
        let q = rng.int(NG - 1); if (q >= gHUE) q++;
        // ways of feeding are the exception to small steps: in life a whole capability can arrive at once, in an
        // engulfed lodger or a gene borrowed from a neighbour. Still at random: any newborn, either direction
        const feed = this.gradual && (q === gPHOTO || q === gCHEMO || q === gDECOMP || q === gDIET);
        const was = tmp[q], v = clamp(was + (rng.next() < 0.5 ? -1 : 1) * (feed ? 0.25 + rng.next() * 0.25 : 0.1 + rng.next() * 0.14), 0, 1);
        if (Math.abs(v - was) > 0.05) {
          const id = this.alleleSeq++;
          this.alleles[id] = { g: q, d: v - was, t: this.time, gen: this.agen[i] + 1, sp: sp.id, fx: [], hf: [] };
          tmp[q] = v; ttag[q] = id; sp.arisen++; mutant = true;
          // ...and it shows: the newborn and everything descended from it wear a slightly different shade
          tmp[gHUE] = clamp(tmp[gHUE] + (rng.next() < 0.5 ? -1 : 1) * (0.1 + rng.next() * 0.15), 0, 1);
        }
      }
      let bx = this.ax[i], by = this.ay[i];
      if (auto) {
        // spores and seeds scatter; of the places they land, the one that takes is bearable, productive and
        // not already crowded. Bare ground beside a packed shallows is the best seedbed there is.
        let best = -1e9, found = false;
        const ox = bx, oy = by;
        bx += rng.range(-1, 1); by += rng.range(-1, 1);
        for (let t = 0; t < (landOnly ? 4 : 3); t++) {
          const a = rng.next() * 6.283, far = (4 + rng.next() * 8) * m.reach;
          this.inScope(clamp(ox + Math.cos(a) * far, -HALF + 1, HALF - 1), clamp(oy + Math.sin(a) * far, -HALF + 1, HALF - 1), 0.6);
          const px = this._px, py = this._py, pc = w.cellAt(px, py);
          if (landOnly && !w.land[pc]) continue;
          const st = this.stressAt(i, pc, m);
          if (st >= 0.55) continue;
          let hx = ((px + HALF) / HC) | 0, hy = ((py + HALF) / HC) | 0;
          if (hx >= HG) hx = HG - 1; if (hy >= HG) hy = HG - 1;
          let tn = 0;
          for (let j = this.hhead[hy * HG + hx]; j >= 0; j = this.hnext[j]) tn++;
          const score = this.yieldAt(i, pc) / (1 + 0.25 * tn) - st * 0.5;
          if (score > best) { best = score; bx = px; by = py; found = true; }
        }
        if (landOnly && !found) { this.arep[i] = 2.5; return; }   // no shore within reach of its spores
      } else { const a = rng.next() * 6.283; bx += Math.cos(a) * 0.9; by += Math.sin(a) * 0.9; }
      // the body is built on one parent's plan; where the parents differ, sex deals the child some traits from each
      const cross = sexual && msp !== sp;
      let csp = cross && rng.next() < 0.5 ? msp : sp;
      const child = this.addAgent(csp.id, bx, by, tmp, 0, 0, this.agen[i] + 1);
      if (child < 0) break;
      if (cross) csp = this.shuffle(child, csp, csp === sp ? msp : sp);
      if (sexual) { this.atwo[child] = 1; this.stats.sexBirths = (this.stats.sexBirths || 0) + 1; }
      this.nClass[this.dclass[child] + (w.land[w.cellAt(bx, by)] ? 3 : 0)]++;
      tags.set(ttag, child * NG); this.asub[child] = this.asub[i];
      this.ae[child] = Math.min(this.dmaxE[child], invest * (twins ? 0.62 : 1) * (m.brood ? 1.3 : 1));
      csp.births++; this.stats.births++;
      // now and then the copy differs by more than a shade: one newborn with something its parents did not have
      if (rng.next() < pTrait && this.formsAlive < MAX_FORMS && this.mutate(child, csp, this.formsAlive < MAX_FORMS - 16 && this.species[csp.sid].nforms < FORMS_PER_SPECIES)) mutant = false;
      if (mutant) this.emit({ t: 'fx', k: 'mutant', x: this.ax[child], y: this.ay[child], sp: sp.id });
      else if (this.alive < 90) this.emit({ t: 'fx', k: 'birth', x: this.ax[child], y: this.ay[child], sp: sp.id });
      if (this.stats.births === 1) this.emit({ t: 'first', x: this.ax[child], y: this.ay[child] });
    }
    this.ae[i] -= invest * (twins ? 1.24 : 1) * 1.05;
    const metab = 0.6 + g[o + gMETAB] * 0.9;
    let cd = (5 + 9 * (1 - fec)) / (metab * m.repro) * (1 + g[o + gDIET]);
    if (w.land[c] && !m.amniote) cd *= 1.8;
    this.arep[i] = cd;
    if (sexual) this.arep[mate] = Math.max(this.arep[mate], cd * MUT.sexual.partner);
  }

  strike(i, j) {
    const rng = this.rng, sp = this.species[this.asp[i]], m = sp.mods;
    const spj = this.species[this.asp[j]], mj = spj.mods;
    this.acool[i] = 0.55;
    if (spj.rooted) {
      // browsing: a mouthful, not a kill, unless there was little left
      const bite = Math.min(this.ae[j] + 0.01, 7 * this.dm75[i] * (1 - this.ddef[j]));
      this.ae[j] -= bite; this.ahurt[j] = 0.3; this.acool[i] = 1.1;
      this.ae[i] = Math.min(this.dmaxE[i], this.ae[i] + bite * this.dplant[i] * (spj.kingdom === 'F' ? 0.7 : 1));
      if (mj.retaliate > 0) { this.ae[i] -= mj.retaliate * 4 * this.dm75[j]; this.ahurt[i] = 0.25; }
      if (mj.venom > 0) this.apois[i] += mj.venom * 3 * this.dm75[j];
      if (this.ae[j] <= 0) { sp.kills++; this.die(j, D_EATEN); }
      this.astate[i] = ST.IDLE; this.athink[i] = Math.min(this.athink[i], 0.4);
      return;
    }
    if (mj.ink && rng.next() < 0.38) {
      this.emit({ t: 'fx', k: 'ink', x: this.ax[j], y: this.ay[j] });
      this.astate[i] = ST.IDLE; this.athink[i] = 0.6;
      this.fleeFrom(j, i, mj);
      return;
    }
    let dmg = 9 * this.datk[i] * (1 - this.ddef[j]) * (1 + m.pack * Math.min(this.akin[i], 5) * 0.12);
    const soc = this.genes[j * NG + gSOC];
    dmg *= 1 - Math.min(0.5, (0.4 + mj.herd) * this.akin[j] * 0.05 * (0.5 + soc));
    this.ae[j] -= dmg; this.ahurt[j] = 0.35;
    if (m.venom > 0) this.apois[j] += m.venom * 7 * this.dm75[i];
    if (mj.retaliate > 0) { this.ae[i] -= mj.retaliate * 5 * this.dm75[j]; this.ahurt[i] = 0.25; }
    if (mj.venom > 0 && mj.retaliate > 0) this.apois[i] += mj.venom * 3 * this.dm75[j];
    this.emit({ t: 'fx', k: 'hit', x: this.ax[j], y: this.ay[j] });
    if (this.ae[j] <= 0) {
      const room = this.dmaxE[i] - this.ae[i];
      this.ae[i] += Math.min(room, 44 * this.dmass[j] * this.dmeat[i] * (1 - 0.6 * Math.min(1, this.dauto[j])));
      this.acool[i] = 3;
      sp.kills++;
      this.die(j, D_EATEN);
      this.astate[i] = ST.IDLE;
      return;
    }
    // the bitten either turn and fight or run
    const jStrong = this.ddrive[j] > 0.1 && this.dpower[j] > this.dtough[i] * 0.75 && this.genes[j * NG + gAGGRO] > 0.5;
    if (jStrong) { this.astate[j] = ST.HUNT; this.atgt[j] = i; }
    else this.fleeFrom(j, i, mj);
  }

  fleeFrom(j, i, mj) {
    const dx = this.ax[j] - this.ax[i], dy = this.ay[j] - this.ay[i], d = Math.hypot(dx, dy) + 0.01;
    this.setTarget(j, this.ax[j] + dx / d * 12, this.ay[j] + dy / d * 12, ST.FLEE, mj);
    this.athink[j] = 0.5;
  }

  blast(x, y, r, power) {
    for (let i = 0; i < this.n; i++) {
      if (this.asp[i] < 0) continue;
      const d = Math.hypot(this.ax[i] - x, this.ay[i] - y);
      if (d > r) continue;
      this.ae[i] -= power * (1 - d / r);
      this.ahurt[i] = 0.5;
      if (this.ae[i] <= 0) this.die(i, D_IMPACT, false);
    }
    for (let f = 0; f < this.fn; f++) if (this.falive[f] && Math.hypot(this.fx[f] - x, this.fy[f] - y) < r * 0.8) this.removeFood(f);
  }

  // Sickness starts in whatever is living around a point, and spreads from there within each species.
  startPlague(x, y, r = 13) {
    let n = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.asp[i] < 0 || this.aimm[i] > 0) continue;
      if ((this.ax[i] - x) ** 2 + (this.ay[i] - y) ** 2 < r * r && this.rng.next() < 0.4) { this.adis[i] = 14; n++; }
    }
    return n;
  }

  crowdPoint() {
    let tries = 0;
    while (tries++ < 30) {
      const i = this.rng.int(this.n);
      if (this.asp[i] >= 0) return { x: this.ax[i], y: this.ay[i] };
    }
    return { x: 0, y: 0 };
  }

  // ── once a second: bookkeeping, AI evolution, speciation ───────────────

  tickSecond(dt) {
    const sps = this.species, w = this.world;
    this._formsBy = null;
    const sums = sps.map(() => null);
    const cov = this._cov || (this._cov = new Float32Array(NCELL));
    cov.fill(0);
    const nClass = this.nClass; nClass.fill(0);
    for (let i = 0; i < this.n; i++) {
      const s = this.asp[i];
      if (s < 0) continue;
      let arr = sums[s];
      if (!arr) arr = sums[s] = new Float64Array(NG + 8);
      const o = i * NG;
      for (let k = 0; k < NG; k++) arr[k] += this.genes[o + k];
      arr[NG] += 1; arr[NG + 1] += this.ax[i]; arr[NG + 2] += this.ay[i]; arr[NG + 3] += this.agen[i];
      arr[NG + 4] += this.dphoto[i]; arr[NG + 5] += this.dchemo[i]; arr[NG + 6] += this.ddecomp[i];
      if (this.ddrive[i] > 0.1 && this.dmeat[i] > this.dplant[i]) arr[NG + 7]++;
      nClass[this.dclass[i] + (w.land[w.cellAt(this.ax[i], this.ay[i])] ? 3 : 0)]++;
      if (sps[s].kingdom === 'P' && sps[s].rooted) cov[w.cellAt(this.ax[i], this.ay[i])] += 0.5;
    }
    this.guildPop.fill(0);
    for (const sp of sps) { sp.spop = 0; sp.nforms = 0; }
    let forms = 0, minors = 0;
    for (const sp of sps) {
      if (sp.extinctAt >= 0 || sp.id >= sums.length) continue;   // species founded during this tick are counted next time
      forms++; if (sp.minor) minors++;
      sps[sp.sid].nforms++; sps[sp.sid].spop += sums[sp.id] ? sums[sp.id][NG] : 0;
      const arr = sums[sp.id];
      const pop = arr ? arr[NG] : 0;
      sp.pop = pop;
      if (pop > 0) {
        for (let k = 0; k < NG; k++) sp.geneMean[k] = arr[k] / pop;
        sp.cx = arr[NG + 1] / pop; sp.cy = arr[NG + 2] / pop; sp.gen = arr[NG + 3] / pop;
        if (pop > sp.peak) sp.peak = pop;
        // how this species makes its living, read off its members
        const ph = arr[NG + 4] / pop, ch = arr[NG + 5] / pop, de = arr[NG + 6] / pop;
        sp.guild = ph + ch + de > 0.25 ? (de > ph + ch ? 2 : ch > ph ? 1 : 0) : arr[NG + 7] > pop * 0.5 ? 4 : 3;
        if (this.gradual && sp.plan === 0 && pop >= 8) this.nameWay(sp);
        this.guildPop[sp.guild] += pop;
      }
    }
    // only once every way of life has been counted can a lineage tell which of them stands empty
    for (const sp of sps) {
      if (sp.extinctAt >= 0 || sp.id >= sums.length) continue;
      if (sp.pop <= 0 && dt > 0 && !this.hand.some(h => h.sp === sp.id)) { this.extinct(sp); forms--; if (sp.minor) minors--; }
    }
    this.formsAlive = forms; this.minorAlive = minors;
    if (this.over) return;
    if (dt > 0) this.updateForms();
    if (this.alive > this.stats.peak) this.stats.peak = this.alive;
    if (dt > 0) {
      // the air follows the planet's photosynthesis, a few minutes behind
      this.photoRate += (this._photo / dt - this.photoRate) * 0.06; this._photo = 0;
      w.o2 += (0.05 + 0.85 * this.photoRate / (this.photoRate + O2_HALF) - w.o2) * dt / O2_TIME;
      w.cycle(dt);
      for (let c = 0; c < NCELL; c++) w.cover[c] += (Math.min(1, cov[c]) - w.cover[c]) * 0.12;
      // the soup is what is left over: the more living things there are to take up its ingredients, the less of it forms
      const want = SOUP_END + (1 - SOUP_END) * clamp(1 - (nClass[0] + nClass[3]) / (SOUP_FADE * this.capScale()), 0, 1);
      this.soup += (want - this.soup) * Math.min(1, dt / SOUP_LAG);
    }

    this._histAcc += dt;
    if (this._histAcc >= 4) {
      this._histAcc = 0;
      for (const sp of sps) {
        if (sp.extinctAt >= 0) continue;
        sp.hist.push(sp.pop); if (sp.hist.length > 80) sp.hist.shift();
        for (let k = 0; k < sp.deaths.length; k++) sp.deaths[k] *= 0.9;
      }
    }

    this._tagAcc += dt;
    if (this._tagAcc >= 2 || dt === 0) { this._tagAcc = 0; this.tallyAlleles(); }
    this._subAcc += dt;
    if (this._subAcc >= 5 || dt === 0) { this._subAcc = 0; this.updateSubspecies(dt > 0); }

  }

  // ── heredity bookkeeping ───────────────────────────────────────────────

  // Count how far each tracked mutation has spread in each species. Most vanish with the first few
  // carriers; a few climb, by luck or by selection, until every member carries them.
  tallyAlleles() {
    const counts = this.species.map(() => null), NGl = NG, tags = this.atag;
    for (let i = 0; i < this.n; i++) {
      const s = this.asp[i];
      if (s < 0) continue;
      const mp = counts[s] || (counts[s] = new Map());
      for (let o = i * NGl, e = o + NGl; o < e; o++) { const t = tags[o]; if (t) mp.set(t, (mp.get(t) || 0) + 1); }
    }
    const seen = new Set();
    for (const sp of this.species) {
      if (sp.extinctAt >= 0) continue;
      const mp = counts[sp.id];
      sp.spread.length = 0; sp.segregating = 0;
      if (!mp || sp.pop <= 0) continue;
      const settled = this.time - sp.born > 8 && this.eraTime > 8;   // founders arrive with their mutations already common
      for (const [id, n] of mp) {
        seen.add(id);
        const a = this.alleles[id];
        if (!a || a.fx.includes(sp.id)) continue;
        const f = n / sp.pop;
        if (f >= FIX_FRAC && sp.pop >= 6) {
          a.fx.push(sp.id);
          if (!settled) continue;
          const rec = { g: a.g, d: Math.round(a.d * 1000) / 1000, at: this.time, took: this.time - a.t, gens: Math.max(1, Math.round(sp.gen - a.gen)), pop: sp.pop };
          sp.fixedN++; sp.fixed.push(rec); if (sp.fixed.length > 6) sp.fixed.shift();
          this.emit({ t: 'fixed', sp: sp.id, ...rec });
        } else {
          sp.segregating++;
          if (n >= 2) sp.spread.push({ id, g: a.g, d: a.d, f });
          // the halfway mark: more likely than not to go all the way now
          if (f >= 0.5 && sp.pop >= 8 && !a.hf.includes(sp.id)) {
            a.hf.push(sp.id);
            if (settled) this.emit({ t: 'sweep', sp: sp.id, g: a.g, d: a.d, f });
          }
        }
      }
      sp.spread.sort((x, y) => y.f - x.f);
      if (sp.spread.length > 5) sp.spread.length = 5;
    }
    for (const id in this.alleles) if (!seen.has(+id)) delete this.alleles[id];
  }

  // How different two groups are: mean gene gap, and the share of all variation that lies between
  // rather than within them (an FST-style index; 0 = one mixed population, 1 = nothing in common).
  divergence(A, B) {
    const g = this.genes;
    let gap = 0, vb = 0, vw = 0;
    for (let k = 0; k < NG; k++) {
      if (k === gHUE) continue;
      let sa = 0, qa = 0, sb = 0, qb = 0;
      for (const i of A) { const v = g[i * NG + k]; sa += v; qa += v * v; }
      for (const i of B) { const v = g[i * NG + k]; sb += v; qb += v * v; }
      const ma = sa / A.length, mb = sb / B.length, d = ma - mb;
      gap += Math.abs(d); vb += d * d / 4;
      vw += (Math.max(0, qa / A.length - ma * ma) + Math.max(0, qb / B.length - mb * mb)) / 2;
    }
    return { d: gap / (NG - 1), fst: vb + vw > 0 ? vb / (vb + vw) : 0 };
  }

  // Subspecies: populations of one species that live apart and have begun to differ. They can still
  // interbreed. Given time they either blend back or drift far enough to become species of their own.
  updateSubspecies(live) {
    const rng = this.rng, groups = this.species.map(() => null);
    for (let i = 0; i < this.n; i++) {
      const s = this.asp[i];
      if (s < 0) continue;
      const gs = groups[s] || (groups[s] = []);
      const k = this.asub[i];
      (gs[k] || (gs[k] = [])).push(i);
    }
    let nSpecies = this.speciesCount();
    const basins = this.world.basins();
    // members of one species whose numbers have carried them into another way of living (light, vents, the dead,
    // grazing, hunting) no longer compete or breed as one: once the party is big enough and has lasted, it is its
    // own species. This is how every way of life after the first begins. Nothing draws it; it is read off the numbers
    if (live && !this.gradual) for (const sp of this.species.slice()) {
      // (drawn: by kind of body and eating only, absorbing or moving)
      if (sp.extinctAt >= 0 || sp.plan > 1 || nSpecies >= MAX_SPECIES) continue;
      const all = [].concat(...(groups[sp.id] || []).filter(Boolean));
      if (all.length < 30) { sp.nicheAt = 0; continue; }
      const by = [[], [], []];
      for (const i of all) by[this.dclass[i]].push(i);
      const order = [0, 1, 2].sort((a, b) => by[b].length - by[a].length), minor = by[order[1]];
      if (minor.length < Math.max(10, all.length * 0.15)) { sp.nicheAt = 0; continue; }
      if (!sp.nicheAt) { sp.nicheAt = this.time; continue; }
      if (this.time - sp.nicheAt < 25) continue;
      sp.nicheAt = 0;
      const set = new Set(minor);
      if (this.speciate(sp, 0, null, minor)) {
        nSpecies++;
        const gs = groups[sp.id];
        for (let k = 0; k < gs.length; k++) if (gs[k]) gs[k] = gs[k].filter(i => !set.has(i));
      }
    }
    if (live && this.gradual) for (const sp of this.species.slice()) {
      if (sp.extinctAt >= 0 || sp.plan > 1 || nSpecies >= MAX_SPECIES + 20) continue;
      const all = [].concat(...(groups[sp.id] || []).filter(Boolean));
      if (all.length < 2 * NICHE_MIN) { sp.nicheAt = 0; continue; }
      const by = [[], [], [], [], []];
      for (const i of all) by[this.wayOf(i)].push(i);
      // the largest party living otherwise than the species as a whole
      let way = -1;
      for (let k = 0; k < 5; k++) if (k !== sp.guild && (way < 0 || by[k].length > by[way].length)) way = k;
      const minor = by[way];
      if (minor.length < Math.max(NICHE_MIN, all.length * NICHE_SHARE) || (sp.nicheWay !== undefined && sp.nicheWay !== way)) { sp.nicheAt = 0; sp.nicheWay = undefined; continue; }
      // the browser can follow only so many species: past MAX_SPECIES + 8, only a way of living no species has yet is given a name
      if (nSpecies >= MAX_SPECIES + 8 && this.guildPop[way] >= 3) { sp.nicheAt = 0; sp.nicheWay = undefined; continue; }
      if (!sp.nicheAt) { sp.nicheAt = this.time; sp.nicheWay = way; continue; }
      if (this.time - sp.nicheAt < NICHE_HOLD) continue;
      sp.nicheAt = 0; sp.nicheWay = undefined;
      const set = new Set(minor);
      if (this.speciate(sp, 0, null, minor, way)) {
        nSpecies++;
        const gs = groups[sp.id];
        for (let k = 0; k < gs.length; k++) if (gs[k]) gs[k] = gs[k].filter(i => !set.has(i));
      }
    }
    for (const sp of this.species) {
      if (sp.extinctAt >= 0) continue;
      const gs = groups[sp.id] || [];
      const subs = sp.subs;
      for (let k = 0; k < subs.length; k++) {
        const sb = subs[k], mem = gs[k] || [];
        sb.pop = mem.length;
        if (mem.length) { let x = 0, y = 0; for (const i of mem) { x += this.ax[i]; y += this.ay[i]; } sb.cx = x / mem.length; sb.cy = y / mem.length; }
        else if (k > 0 && !sb.gone) {
          sb.gone = true;
        }
      }
      // if the original stock dies, the largest subspecies simply is the species
      if (!(gs[0] && gs[0].length)) {
        let best = -1;
        for (let k = 1; k < subs.length; k++) if (!subs[k].gone && (best < 0 || subs[k].pop > subs[best].pop)) best = k;
        if (best > 0) { for (const i of gs[best]) this.asub[i] = 0; gs[0] = gs[best]; gs[best] = []; subs[0].pop = subs[best].pop; subs[0].cx = subs[best].cx; subs[0].cy = subs[best].cy; subs[best].gone = true; subs[best].pop = 0; }
      }
      if (!live) continue;
      const base = gs[0] || [];
      for (let k = 1; k < subs.length; k++) {
        const sb = subs[k], mem = gs[k] || [];
        if (sb.gone || mem.length < 3 || base.length < 3) continue;
        const dv = this.divergence(base, mem);
        sb.div = dv.d; sb.fst = dv.fst;
        const age = this.time - sb.born;
        // a physical barrier already stops the two from breeding, so less difference is needed to call them apart
        const ease = sb.barrier ? BARRIER_EASE : 1;
        if (age >= 40 && mem.length >= 8 && dv.d >= SPLIT_D * ease && dv.fst >= SPLIT_FST * ease && nSpecies < MAX_SPECIES && sp.pop - mem.length >= 8) {
          if (this.speciate(sp, k)) nSpecies++;
        } else if (age >= 30 && (dv.d < SUB_D * 0.5 * ease || dv.fst < SUB_FST * 0.35 * ease)) {
          for (const i of mem) this.asub[i] = 0;
          sb.gone = true; sb.pop = 0;
          if (sp.pop >= 30) this.emit({ t: 'toast', kind: 'info', title: 'A subspecies blends back', text: `${sp.genus} ${sp.epithet} ${sb.name} mixed with the main stock again.`, spName: true });
        }
      }
      // a new one: two clusters of the main stock that live apart and already differ
      let slot = subs.findIndex((sb, k) => k > 0 && sb.gone);
      if (slot < 0 && subs.length < SUB_MAX) slot = subs.length;
      if (slot < 0 || base.length < 22 || this.time - sp.born < 20 || this.eraTime < 25) continue;
      const split = this.basinSplit(sp, base, basins) || this.twoClusters(base);
      if (!split) continue;
      const dv = this.divergence(split.a, split.b);
      const ease = split.barrier ? BARRIER_EASE : 1;
      if (dv.fst < SUB_FST * ease || dv.d < SUB_D * ease) continue;
      const used = subs.filter(sb => !sb.gone).map(sb => sb.name).concat(sp.epithet);
      const dx = split.bx - split.ax, dy = split.by - split.ay;
      let name = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'borealis' : 'australis') : (dx > 0 ? 'orientalis' : 'occidentalis');
      if (used.includes(name)) name = makeEpithet(rng, used);
      const sb = newSub(name, this.time);
      sb.pop = split.b.length; sb.cx = split.bx; sb.cy = split.by; sb.div = dv.d; sb.fst = dv.fst; sb.barrier = !!split.barrier;
      subs[slot] = sb;
      for (const i of split.b) this.asub[i] = slot;
      subs[0].pop = split.a.length;
      this.emit({ t: 'subspecies', sp: sp.id, k: slot, x: sb.cx, y: sb.cy });
    }
  }

  // A barrier does the splitting: members that live in two bodies of water (or on two landmasses) with no
  // way between them are two populations, however close together they sit.
  basinSplit(sp, mem, basins) {
    if (sp.mods.flight) return null;
    const w = this.world, wantLand = sp.mods.landOK ? 1 : 0;
    if (wantLand && sp.geneMean[gHAB] < 0.6) return null;   // amphibious: the shoreline is no barrier
    const by = new Map();
    for (const i of mem) {
      const c = w.cellAt(this.ax[i], this.ay[i]);
      if (w.land[c] !== wantLand) continue;
      const b = basins[c];
      let l = by.get(b); if (!l) by.set(b, l = []);
      l.push(i);
    }
    if (by.size < 2) return null;
    const lists = [...by.values()].sort((p, q) => q.length - p.length);
    const b = lists[1];
    if (b.length < Math.max(6, mem.length * 0.12)) return null;
    const inB = new Set(b), a = mem.filter(i => !inB.has(i));
    let ax = 0, ay = 0, bx = 0, byy = 0;
    for (const i of a) { ax += this.ax[i]; ay += this.ay[i]; }
    for (const i of b) { bx += this.ax[i]; byy += this.ay[i]; }
    return { a, b, ax: ax / a.length, ay: ay / a.length, bx: bx / b.length, by: byy / b.length, barrier: true };
  }

  // Split a list of agents into two spatial clusters; null unless they are clearly separate.
  twoClusters(mem) {
    let cx = 0, cy = 0;
    for (const i of mem) { cx += this.ax[i]; cy += this.ay[i]; }
    cx /= mem.length; cy /= mem.length;
    const far = (px, py) => { let b = mem[0], bd = -1; for (const i of mem) { const d = (this.ax[i] - px) ** 2 + (this.ay[i] - py) ** 2; if (d > bd) { bd = d; b = i; } } return b; };
    const s1 = far(cx, cy), s2 = far(this.ax[s1], this.ay[s1]);
    let ax = this.ax[s1], ay = this.ay[s1], bx = this.ax[s2], by = this.ay[s2], a = [], b = [];
    for (let it = 0; it < 5; it++) {
      a = []; b = [];
      for (const i of mem) ((this.ax[i] - ax) ** 2 + (this.ay[i] - ay) ** 2 <= (this.ax[i] - bx) ** 2 + (this.ay[i] - by) ** 2 ? a : b).push(i);
      if (!a.length || !b.length) return null;
      ax = 0; ay = 0; bx = 0; by = 0;
      for (const i of a) { ax += this.ax[i]; ay += this.ay[i]; } ax /= a.length; ay /= a.length;
      for (const i of b) { bx += this.ax[i]; by += this.ay[i]; } bx /= b.length; by /= b.length;
    }
    if (b.length > a.length) { [a, b] = [b, a]; [ax, bx] = [bx, ax]; [ay, by] = [by, ay]; }
    if (b.length < Math.max(6, mem.length * 0.15)) return null;
    let ra = 0, rb = 0;
    for (const i of a) ra += (this.ax[i] - ax) ** 2 + (this.ay[i] - ay) ** 2;
    for (const i of b) rb += (this.ax[i] - bx) ** 2 + (this.ay[i] - by) ** 2;
    ra = Math.sqrt(ra / a.length); rb = Math.sqrt(rb / b.length);
    const sep = Math.hypot(ax - bx, ay - by);
    if (sep < 18 || sep < 1.25 * (ra + rb)) return null;
    return { a, b, ax, ay, bx, by, sep };
  }

  // A form with nobody left. If other forms of its species live on, the species has only lost (or outgrown) a
  // variation; when the last form goes, the species is extinct.
  extinct(sp) {
    sp.extinctAt = this.time; sp.pop = 0; this._formsBy = null;
    if (this.species.some(o => o.extinctAt < 0 && o.sid === sp.sid)) {
      if (sp.minor) { if (!sp.cross) this.stats.mutLost = (this.stats.mutLost || 0) + 1; sp.hist = []; }
      return;
    }
    sp.last = true;
    this.stats.extinctions++;
    this.emit({ t: 'extinct', sp: sp.id });
    // the only ending there is: nothing left alive
    if (!this.aliveSpecies().length && !this.hand.length) { this.over = true; this.emit({ t: 'gameover' }); }
  }

  // ── novelty ────────────────────────────────────────────────────────────
  // Nothing new ever appears in a population. It appears in one newborn, by an accident of copying, with no
  // regard to whether it is needed (Luria & Delbrück 1943). From there it is just another heritable
  // difference: its bearer leaves descendants or does not. Most such lines are gone within a few generations,
  // useful or not (Haldane 1927); a few spread; a very few replace what came before or become something
  // that lives beside it.

  // Which change could this newborn carry? Body plans need groundwork laid by earlier changes (Blount, Borland
  // & Lenski 2008 call it potentiation); a free single cell can also stumble into a new way of feeding.
  // How many traits two forms do not share. Trait sets never change once a form exists, so this is remembered.
  traitDiff(a, b) {
    if (a === b) return 0;
    const key = a.id < b.id ? a.id * 131072 + b.id : b.id * 131072 + a.id, memo = this._diff || (this._diff = new Map());
    let d = memo.get(key);
    if (d === undefined) {
      d = 0;
      // (gradual: the names for ways of living are descriptions, not differences)
      const skip = t => this.gradual && t in FOUNDER_ARCH;
      for (const t of a.traits) if (!b.traits.includes(t) && !skip(t)) d++;
      for (const t of b.traits) if (!a.traits.includes(t) && !skip(t)) d++;
      memo.set(key, d);
    }
    return d;
  }
  // Can these two have young together? Same species, same kind of body, both sexual, and not too unlike.
  compatible(a, b) {
    return a === b || (a.sid === b.sid && a.plan === b.plan && a.kingdom === b.kingdom && a.mods.sexual && b.mods.sexual && this.traitDiff(a, b) <= MATE_DIFF);
  }
  formsOf(sid) {
    if (!this._formsBy) {
      this._formsBy = new Map();
      for (const o of this.species) if (o.extinctAt < 0) { const l = this._formsBy.get(o.sid); if (l) l.push(o); else this._formsBy.set(o.sid, [o]); }
    }
    return this._formsBy.get(sid) || [];
  }

  // Sex shuffles traits as well as genes. What both parents have, the child has. Of what only one of them has,
  // it gets each with even odds. The kind of body and the way of feeding come from the parent it was built on.
  // Returns the form the child belongs to, moving it there: an existing one, or a new one if nothing alive has that mix.
  shuffle(child, base, other) {
    const rng = this.rng, bt = base.traits, ot = other.traits;
    const structural = id => { const t = TRAIT_BY_ID[id]; return !t || t.cat === 'keystone' || id in FOUNDER_ARCH || id === 'sex'; };
    let set = [], got = [], lost = [];
    for (const t of bt) { if (ot.includes(t) || structural(t) || rng.next() < 0.5) set.push(t); else lost.push(t); }
    for (const t of ot) if (!bt.includes(t) && !structural(t) && rng.next() < 0.5) { set.push(t); got.push(t); }
    if (!got.length && !lost.length) return base;
    // a trait that needs another the child did not get, or that cannot sit beside one it did, does not develop
    for (let again = true; again;) {
      again = false;
      for (const id of set) {
        const t = TRAIT_BY_ID[id];
        let drop = null;
        if (t.req && !t.req.every(r => set.includes(r))) drop = id;
        else if (id === 'endotherm' && set.includes('ectotherm')) drop = 'ectotherm';
        else if (t.excl) { const r = t.excl.find(x => set.includes(x)); if (r) drop = bt.includes(id) ? r : id; }
        if (drop && !structural(drop)) { set = set.filter(x => x !== drop); again = true; break; }
      }
    }
    got = got.filter(t => set.includes(t));
    const own = bt.filter(t => !ot.includes(t) && !structural(t) && set.includes(t));
    const key = set.slice().sort().join(',');
    let to = null;
    for (const o of this.formsOf(base.sid)) {
      if (o.extinctAt >= 0 || o.plan !== base.plan || o.kingdom !== base.kingdom || o.traits.length !== set.length) continue;
      if ((o.tkey || (o.tkey = o.traits.slice().sort().join(','))) === key) { to = o; break; }
    }
    if (!to) {
      // nothing alive has this mix: one newborn with a combination neither line had. The browser can only follow so many
      const root = this.species[base.sid];
      if (this.formsAlive >= MAX_FORMS - 8 || root.nforms >= FORMS_PER_SPECIES + 4 || this.minorAlive >= MAX_MINOR + 8) return base;
      to = this.createSpecies({ genus: base.genus, epithet: base.epithet, traits: set, plan: base.plan, parent: base.id, lineage: base.lineage, kingdom: base.kingdom, guild: base.guild, hue: base.hue + rng.range(-0.03, 0.03) });
      to.sid = base.sid; to.varOf = base.id; to.mut = null; to.cross = [base.id, other.id]; to.minor = true;
      to.form = base.form; to.variant = base.variant; to.planAt = base.planAt; to.cards = base.cards || 0; to.rooted = base.rooted;
      root.nforms++; this.formsAlive++; this.minorAlive++;
      // worth telling when it holds something from each side that the other side lacked
      if (got.length && own.length) { to.mixed = true; this.stats.crosses = (this.stats.crosses || 0) + 1; this.emit({ t: 'cross', sp: to.id, a: base.id, b: other.id, got, own, x: this.ax[child], y: this.ay[child] }); }
    }
    if (to === base) return base;
    // a child that is not a copy of either parent's line: it has some of what one had and some of what the other had
    this.stats.mixedBirths = (this.stats.mixedBirths || 0) + 1;
    this.emit({ t: 'mix', sp: to.id, a: base.id, b: other.id, got, lost: lost.filter(t => !set.includes(t)), x: this.ax[child], y: this.ay[child] });
    base.pop--; to.pop++; this.asp[child] = to.id;
    const e = this.ae[child];
    this.derive(child);
    this.ae[child] = Math.min(this.dmaxE[child], e);
    return to;
  }

  pickMutation(sp, child, room) {
    const rng = this.rng, have = new Set(sp.traits);
    const ks = keystoneFor(sp);
    if (ks && this.time - sp.planAt >= KEY_WAIT[sp.plan] && tierTraitCount(sp, sp.plan) >= KEYSTONE_NEED
      && (!ks.req || ks.req.every(r => have.has(r))) && rng.chance(0.5)) return { id: ks.id };
    // sex is the door to everything with more than one cell. It is not held back by how many lines a species
    // is already followed in, and it turns up often: every way of living needs its own sexual line to build bodies
    if (sp.plan === 0 && !have.has('sex') && rng.chance(SEX_DRAW)) return { id: 'sex' };
    const free = !this.gradual && sp.kingdom === 'M' && sp.plan === 0 && sp.guild === 3;
    if (free && rng.chance(0.45)) {
      const opts = FOUNDER.filter(f => {
        if (have.has(f.trait)) return false;
        if (f.arch !== 1) return true;
        // (burning minerals is no use away from a vent; elsewhere the cell would simply die, so it is not drawn)
        for (const v of this.world.vents) if ((v.x - this.ax[child]) ** 2 + (v.y - this.ay[child]) ** 2 < 64) return true;
        return false;
      });
      if (opts.length) { const f = rng.weighted(opts, x => x.w); return { id: f.trait, arch: f.arch }; }
    }
    // (a species already followed in as many forms as the browser can afford gets only the changes above)
    if (!room) return null;
    // single cells also pick up genes from their neighbours
    if (sp.plan <= 1 && rng.chance(0.15)) {
      const opts = [];
      for (const o of this.species) if (o.extinctAt < 0 && o.sid !== sp.sid && !o.minor) for (const t of o.traits) {
        const def = TRAIT_BY_ID[t];
        if (!have.has(t) && !(t in FOUNDER_ARCH) && def.cat !== 'keystone' && def.era <= sp.plan && (!def.k || def.k.includes(sp.kingdom)) && !(def.req && !def.req.every(x => have.has(x))) && !(def.excl && def.excl.some(x => have.has(x)))) opts.push(t);
      }
      if (opts.length) return { id: rng.pick(opts), borrowed: true };
    }
    const pool = eligibleTraits(sp).filter(t => !((free || this.gradual) && t.id in FOUNDER_ARCH));
    if (!pool.length) return null;
    const t = rng.weighted(pool, x => (x.era === sp.plan ? 3 : 1) * (x.final ? 4 : 1) * (x.id === 'sex' ? 3 : 1) / x.rarity);
    return { id: t.id };
  }

  // One newborn is different. It becomes the first, and for now the only, member of a new form of its species.
  mutate(child, sp, room = true) {
    const pick = this.pickMutation(sp, child, room);
    if (!pick) return false;
    const rng = this.rng, o = child * NG, arch = pick.arch;
    const v = this.createSpecies({
      genus: sp.genus, epithet: sp.epithet, traits: sp.traits, plan: sp.plan, parent: sp.id, lineage: sp.lineage, kingdom: sp.kingdom, guild: sp.guild,
      hue: arch !== undefined && FOUND_HUE[arch] ? rng.range(FOUND_HUE[arch][0], FOUND_HUE[arch][1]) % 1 : sp.hue + rng.range(-0.04, 0.04),
    });
    v.sid = sp.sid; v.varOf = sp.id; v.mut = pick.id; v.minor = true; v.borrowed = !!pick.borrowed;
    v.form = sp.form; v.variant = sp.variant; v.planAt = sp.planAt; v.cards = (sp.cards || 0) + 1;
    if (arch !== undefined) v.guild = arch;
    const wasLand = sp.mods.landOK;
    // the first body settles the kingdom, by how the cell that took the step was making its living
    const step = TRAIT_BY_ID[pick.id];
    if (this.gradual && step && step.plan && step.plan > v.plan && v.kingdom === 'M') v.guild = this.wayOf(child);
    this.addTrait(v, pick.id);
    sp.pop--; v.pop++; this.asp[child] = v.id; this.asub[child] = 0;
    this.species[v.sid].nforms++; this.formsAlive++; this.minorAlive++;
    // (drawn) a new way of feeding is one large change, and it comes with the machinery: the cell that swallowed a
    // green lodger photosynthesises from the first day. Everything after that is refinement.
    if (arch !== undefined) { const to = ARCHETYPES[arch].genes; for (const k in to) this.genes[o + GI[k]] += (to[k] - this.genes[o + GI[k]]) * 0.85; }
    if (v.mods.landOK && !wasLand) this.genes[o + gHAB] = Math.min(1, this.genes[o + gHAB] + 0.2);
    const e = this.ae[child];
    this.derive(child);
    this.ae[child] = Math.min(this.dmaxE[child], e);
    sp.arisen++; this.stats.mutants = (this.stats.mutants || 0) + 1;
    this.emit({ t: 'mutant', sp: v.id, parent: sp.id, trait: pick.id, arch: arch ?? -1, leap: v.plan > sp.plan, borrowed: v.borrowed, x: this.ax[child], y: this.ay[child] });
    return true;
  }

  // Once a second: which mutant lines have taken hold, which changes now belong to a whole species, and which
  // lines have become species of their own.
  updateForms() {
    const sps = this.species, alive = sps.filter(o => o.extinctAt < 0);
    for (const v of alive) {
      if (!v.minor || v.pop < VAR_EST) continue;
      v.minor = false; v.estAt = this.time; this.minorAlive--;
      if (v.mixed) this.stats.crossesKept = (this.stats.crossesKept || 0) + 1;
      this.emit({ t: 'spreading', sp: v.id, trait: v.mut, cross: !!v.mixed, n: v.pop, of: sps[v.sid].spop, age: this.time - v.born });
      if (v.plan > this.eraIdx) this.setAge(v.plan, v);
      const def = TRAIT_BY_ID[v.mut];
      if (def && def.final && !this.won) { this.won = true; this.emit({ t: 'win', sp: v.id }); }
    }
    // a change is fixed when (nearly) every member of the species carries it, whichever forms they are
    const bySid = new Map();
    for (const o of alive) { const l = bySid.get(o.sid); if (l) l.push(o); else bySid.set(o.sid, [o]); }
    for (const [sid, forms] of bySid) {
      const root = sps[sid], done = root.fixedTraits || (root.fixedTraits = []);
      if (root.spop < 10) continue;
      for (const f of forms) for (const t of f.traits) {
        if (done.includes(t)) continue;
        let carry = 0, top = null;
        for (const o of forms) if (o.traits.includes(t)) { carry += o.pop; if (!top || o.pop > top.pop) top = o; }
        if (carry < 0.95 * root.spop || carry < VAR_EST) continue;
        done.push(t);
        if (!sps.some(o => o.sid === sid && !o.traits.includes(t))) continue;   // it was never anything else
        const first = sps.find(o => o.sid === sid && o.mut === t);
        this.stats.traitsFixed = (this.stats.traitsFixed || 0) + 1;
        this.emit({ t: 'traitfixed', sp: top.id, trait: t, age: this.time - (first ? first.born : top.born) });
      }
    }
    // a line that keeps to itself beside its parent form is a species: at once if it lives a different way or
    // in a different kind of body, or if it is sexual and has become too unlike the rest to breed with any of
    // them; after a while if it simply never mixes (clones do not)
    let nKinds = this.speciesCount();
    for (const v of alive) {
      if (v.sid === v.id || v.minor || v.pop < SPEC_POP || v.extinctAt >= 0) continue;
      const mine = alive.filter(o => o.sid === v.sid && this.descends(o, v));
      const rest = alive.filter(o => o.sid === v.sid && !mine.includes(o));
      let restPop = 0, top = null;
      for (const o of rest) { restPop += o.pop; if (!top || o.pop > top.pop) top = o; }
      if (restPop < 6) continue;   // the old form is all but gone: the species is changing, not splitting
      const apart = v.plan !== top.plan || v.kingdom !== top.kingdom || v.guild !== top.guild;
      const mixes = mine.some(a => a.mods.sexual && rest.some(o => this.compatible(a, o)));
      const strangers = !apart && !mixes && v.mods.sexual && rest.some(o => o.mods.sexual && o.plan === v.plan);   // sexual on both sides, and no pair can breed
      if (!apart && (mixes || (!strangers && this.time - v.estAt < SPEC_TIME))) continue;
      if (nKinds >= (apart ? MAX_SPECIES + 8 : strangers ? MAX_SPECIES + 12 : MAX_SPECIES - 4)) { if (strangers) this.stats.strangersHeld = (this.stats.strangersHeld || 0) + 1; continue; }
      if (!apart && !strangers && this.kinds().filter(o => o.sid !== v.sid && o.guild === v.guild && o.kingdom === v.kingdom).length >= 2) continue;
      this.promote(v, mine, top, strangers);
      nKinds++;
    }
  }

  descends(o, v) {
    for (let r = o, n = 0; r && n < 64; n++) { if (r === v) return true; if (r.varOf < 0) return false; r = this.species[r.varOf]; }
    return false;
  }

  // The line that began with one newborn is now a species. Nothing about its members changes: only what we call them.
  promote(v, mine, from, strangers = false) {
    const sps = this.species, old = sps[v.sid];
    const sibs = sps.filter(o => o.genus === v.genus).map(o => o.epithet);
    const epithet = makeEpithet(this.rng, sibs);
    for (const o of sps) if (o.sid === old.id && this.descends(o, v)) { o.sid = v.id; o.epithet = epithet; }
    let n = 0;
    for (const o of mine) n += o.pop;
    v.spop = n; old.spop -= n; v.nforms = mine.length; old.nforms -= mine.length; this._formsBy = null;
    v.estAt = this.time;
    this.stats.species++; if (strangers) this.stats.strangers = (this.stats.strangers || 0) + 1;
    const firstOfKingdom = v.kingdom !== 'M' && !sps.some(o => o.extinctAt < 0 && o.sid !== v.id && o.kingdom === v.kingdom);
    if (v.kingdom !== 'M' && v.kingdom !== from.kingdom) this.emit({ t: 'kingdom', sp: v.id, k: v.kingdom, first: firstOfKingdom });
    const def = TRAIT_BY_ID[v.mut];
    this.emit({ t: 'speciation', parent: from.id, child: v.id, x: v.cx ?? 0, y: v.cy ?? 0, fromSub: '', trait: def ? def.name : '', leap: v.plan > from.plan, niche: false,
      found: v.mut in FOUNDER_ARCH && v.guild === FOUNDER_ARCH[v.mut] ? FOUNDER_ARCH[v.mut] : -1, one: true, strangers, diff: strangers ? Math.min(...mine.map(a => this.traitDiff(a, from))) : 0, age: this.time - v.born });
  }

  // A daughter species buds off: a whole subspecies that has drifted far enough (fromSub), or the few
  // carriers of a new trait, who start out as neighbours of the first one to have it.
  // A single-cell line's name for its way of living follows what its members do now. (Once it has a body, its
  // kingdom is settled and the name stays.)
  nameWay(sp) {
    const want = WAY_NAME[sp.guild] || null;
    if (want && sp.traits.includes(want) && sp.traits.every(t => !(t in FOUNDER_ARCH) || t === want)) return;
    if (!want && !sp.traits.some(t => t in FOUNDER_ARCH)) return;
    const keep = sp.traits.filter(t => !(t in FOUNDER_ARCH));
    sp.traits = want ? keep.concat(want) : keep;
    sp.tkey = null; if (this._diff) this._diff.clear();
    sp.mods = modsFor(sp); sp.geomVersion++;
  }

  // How one organism makes its living, read off its numbers: 0 light, 1 vents, 2 the dead, 3 grazing, 4 hunting.
  wayOf(i) {
    const c = this.dclass[i];
    if (c === 0) return this.dchemo[i] > this.dphoto[i] ? 1 : 0;
    if (c === 1) return 2;
    return this.ddrive[i] > 0.1 && this.dmeat[i] > this.dplant[i] ? 4 : 3;
  }

  speciate(parent, fromSub = 0, traitId = null, list = null, way = -1) {
    const rng = this.rng;
    let members = list || [];
    if (!list) for (let i = 0; i < this.n; i++) if (this.asp[i] === parent.id && (!fromSub || this.asub[i] === fromSub)) members.push(i);
    const sub = fromSub ? parent.subs[fromSub] : null;
    if (members.length < 4) return null;
    const seed = rng.pick(members);
    let sx = this.ax[seed], sy = this.ay[seed];
    if (sub) { sx = sub.cx; sy = sub.cy; }
    const sibs = this.species.filter(s => s.genus === parent.genus).map(s => s.epithet);
    // they keep the shade they already wore: nothing about them changes on the day they are called a species
    const sp = this.createSpecies({
      genus: parent.genus, epithet: sub && !sibs.includes(sub.name) ? sub.name : makeEpithet(rng, sibs),
      hue: parent.hue + (fromSub ? SUB_SHADE[fromSub & 3] : rng.range(-0.06, 0.06)),
      traits: parent.traits, plan: parent.plan, parent: parent.id, lineage: parent.lineage, kingdom: parent.kingdom, guild: parent.guild,
    });
    sp.cards = parent.cards; sp.planAt = parent.planAt; sp.form = parent.form; sp.variant = parent.variant;
    // a party that has come to live another way: called after what it now does, and wearing that way's colour
    let found = -1;
    if (way >= 0 && way !== parent.guild) {
      sp.guild = way;
      if (FOUND_HUE[way] && sp.kingdom === 'M') sp.hue = rng.range(FOUND_HUE[way][0], FOUND_HUE[way][1]) % 1;
      if (WAY_NAME[way] && !sp.traits.includes(WAY_NAME[way])) { sp.traits = sp.traits.concat(WAY_NAME[way]); sp.mods = modsFor(sp); }
      found = way;
    }
    this.stats.species++;
    const old = this.species[parent.sid];
    for (const i of members) {
      parent.pop--; sp.pop++; old.spop--; sp.spop++;
      this.asp[i] = sp.id; this.asub[i] = 0;
      this.astate[i] = ST.IDLE; this.atgt[i] = -1;
    }
    if (sub) { sub.gone = true; sub.pop = 0; }
    sp.geomVersion++;
    for (const i of members) this.derive(i);
    this.emit({ t: 'speciation', parent: parent.id, child: sp.id, x: sx, y: sy, fromSub: sub ? sub.name : '', trait: '', leap: false, niche: !!list, found, one: found >= 0, gradual: true });
    return sp;
  }

  spawnMigrant(announce, at = null) {
    if (this.speciesCount() >= MAX_SPECIES || this.over) return null;
    const rng = this.rng, w = this.world;
    const guild = rng.int(ARCHETYPES.length), arch = ARCHETYPES[guild];
    const plan = guild === 1 ? 0 : Math.max(0, this.eraIdx - rng.int(2));
    const kingdom = plan === 0 ? 'M' : kingdomForGuild(guild);
    const traits = arch.traits.slice();
    if (plan >= 1 || rng.chance(0.4)) traits.push('sex');
    for (let k = 0; k < plan; k++) traits.push(KEYSTONES[kingdom][k].id);
    const sp = this.createSpecies({ genus: makeGenus(rng), epithet: makeEpithet(rng), hue: this.pickHue(kingdom), traits, plan, kingdom, guild });
    for (let k = 0; k < 2 + plan; k++) {
      const opts = eligibleTraits(sp);
      if (!opts.length) break;
      this.addTrait(sp, rng.pick(opts).id);
    }
    sp.cards = 2 + plan * 3;
    this.stats.species++;
    const spec = { ...arch.genes };
    if (sp.mods.landOK) spec.habitat = rng.range(0.6, 0.85);
    for (const k of ['size', 'speed', 'armor', 'weapon', 'fecund', 'social', 'sense']) spec[k] = clamp((spec[k] ?? BASE_GENES[k]) + rng.range(-0.15, 0.2), 0.05, 0.95);
    const genome = this.makeGenome(spec, sp);
    let home = this.findHome(genome, sp.mods, this.aliveSpecies().filter(s => s.cx !== undefined).map(s => ({ x: s.cx, y: s.cy })));
    if (at) { const c = w.cellAt(at.x, at.y); if (!(w.land[c] && !sp.mods.landOK)) home = { x: at.x, y: at.y, c }; }
    this.seedSpecies(sp, genome, 16, home, 6);
    if (announce !== false) this.emit({ t: 'newcomer', sp: sp.id, x: home.x, y: home.y });
    return sp;
  }

  // Deep-time clock for the HUD, in millions of years ago.
  mya() {
    const era = this.world.era;
    const span = era.mya - era.myaEnd;
    const t = this.eraTime / 420;
    if (this.eraIdx < ERAS.length - 1) return era.mya - span * (1 - Math.exp(-t * 1.6)) * 0.97;
    return era.mya - span * t * 0.5;
  }

  // ── save / load ────────────────────────────────────────────────────────

  serialize() {
    const idx = [];
    for (let i = 0; i < this.n; i++) if (this.asp[i] >= 0) idx.push(i);
    const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
    const col = (arr, f = r2) => idx.map(i => f(arr[i]));
    const genes = [];
    for (const i of idx) for (let k = 0; k < NG; k++) genes.push(r3(this.genes[i * NG + k]));
    const tags = [];
    for (const i of idx) for (let k = 0; k < NG; k++) tags.push(this.atag[i * NG + k]);
    const food = [];
    for (let f = 0; f < this.fn; f++) if (this.falive[f]) food.push(r2(this.fx[f]), r2(this.fy[f]), this.ftype[f], r2(this.fval[f]), r2(this.fttl[f]));
    return {
      v: 6, gradual: this.gradual, scope: this.scope, soup: this.soup, stage: this.stage, quiet: !!this.quiet, dial: this.dial, dialTarget: this.dialTarget, strikeAt: this.strikeAt, alleles: this.alleles, alleleSeq: this.alleleSeq, seed: this.seed, era: this.eraIdx, time: this.time, eraTime: this.eraTime, rng: this.rng.s,
      hand: this.hand, photoRate: this.photoRate,
      over: this.over, won: this.won, stats: this.stats, nextEvent: this.nextEvent, nextSpeciation: this.nextSpeciation,
      lastEvent: this.lastEvent, pending: this.pending, uid: this.uid,
      species: this.species.map(s => ({ ...s, mods: undefined, forms: undefined })),
      world: this.world.dynamicState(),
      a: { sp: col(this.asp, v => v), x: col(this.ax), y: col(this.ay), h: col(this.ah), e: col(this.ae), age: col(this.aage), gen: col(this.agen, v => v), dis: col(this.adis), imm: col(this.aimm), sub: col(this.asub, v => v), two: col(this.atwo, v => v), genes, tags },
      food,
    };
  }

  static deserialize(d) {
    if (d.v !== 6) throw new Error('save from an older version');
    const sim = new Sim({ seed: d.seed, era: d.era, blank: true });
    sim.time = d.time; sim.eraTime = d.eraTime; sim.rng.s = d.rng >>> 0; sim.hand = d.hand || []; sim.photoRate = d.photoRate || 0;
    sim.over = d.over; sim.won = d.won; sim.stats = d.stats; sim.nextEvent = d.nextEvent; sim.nextSpeciation = d.nextSpeciation;
    sim.lastEvent = d.lastEvent; sim.pending = d.pending || []; sim.uid = d.uid || 1;
    for (const k of DIALS) { sim.dial[k] = (d.dial && d.dial[k]) || 0; sim.dialTarget[k] = (d.dialTarget && d.dialTarget[k]) || 0; }
    sim.strikeAt = d.strikeAt || 0; sim.gradual = !!d.gradual; sim.world.dial = sim.dial; sim.quiet = !!d.quiet;
    sim.world.restoreDynamic(d.world || {});
    sim.scope = d.scope; sim.soup = d.soup; sim.stage = d.stage;
    sim.alleles = d.alleles || {}; sim.alleleSeq = d.alleleSeq || 1;
    sim.species = d.species.map(s => { const sp = { ...s, pop: 0 }; sp.mods = modsFor(sp); return sp; });
    const a = d.a, tmp = new Float32Array(NG);
    for (let q = 0; q < a.sp.length; q++) {
      for (let k = 0; k < NG; k++) tmp[k] = a.genes[q * NG + k];
      const i = sim.addAgent(a.sp[q], a.x[q], a.y[q], tmp, 0, 0.5, a.gen[q]);
      if (i < 0) break;
      if (a.tags) for (let k = 0; k < NG; k++) sim.atag[i * NG + k] = a.tags[q * NG + k];
      if (a.sub) sim.asub[i] = a.sub[q];
      if (a.two && a.two[q]) sim.atwo[i] = 1;
      sim.ah[i] = a.h[q]; sim.ae[i] = a.e[q]; sim.aage[i] = a.age[q]; sim.adis[i] = a.dis[q]; sim.aimm[i] = a.imm[q];
    }
    for (let q = 0; q < d.food.length; q += 5) sim.addFood(d.food[q], d.food[q + 1], d.food[q + 2], d.food[q + 3], d.food[q + 4]);
    sim.tickSecond(0);
    return sim;
  }
}

function s_territorial(rng) { return rng.next() < 0.3; }

// A species' traits added up. The first lineage has no traits to add, only what a bare cell has always had:
// when times turn bad it shuts down and waits, which is why its kind outlasts nearly everything.
function modsFor(sp) {
  const m = aggregateMods(sp.traits);
  if (sp.stem) { m.stress *= 0.7; m.thermoTol += 0.05; m.osmoTol += 0.05; }
  return m;
}

export { NCELL };
