// Prototype: evolution from continuous ecological traits and shared interaction kernels.
// No catalogue decides what appears. Every individual carries a handful of numbers; every
// way of life is a region of that space that pays in some place at some time.
// Names ("plant", "fungus", "animal", "colony") are read off the numbers afterwards.

import { World, G, CELL, NCELL, HALF, WORLD } from '../../src/sim/world.js';
import { Rng } from '../../src/sim/rng.js';

// genome layout
export const GENES = ['lc', 'lk', 'fL', 'fC', 'fA', 'fE', 'pref', 'mov', 'def', 'dry', 'topt'];
const LC = 0, LK = 1, FL = 2, FC = 3, FA = 4, FE = 5, PREF = 6, MOV = 7, DEF = 8, DRY = 9, TOPT = 10, NGEN = 11;
const LO = [-1.5, 0, 0, 0, 0, 0, -4, 0, 0, 0, 0];
const HI = [2.5, 7, 1, 1, 1, 1, 3, 1, 1, 1, 1];
const SIG = [0.05, 0.04, 0.05, 0.05, 0.05, 0.05, 0.08, 0.03, 0.03, 0.03, 0.02];

export const P = {
  gamma: 1.5,          // convexity of the feeding trade-off: >1 favours specialists
  rate: 0.42,          // gross intake per M^0.75 per second at full resource
  upkeep: 0.06,        // basal burn per M^0.75 per second
  lightPerCell: 0.6,   // light energy a grid cell offers per second
  chemFlux: 0.2,      // vent chemistry replenished per second at minerals = 1
  chemMax: 3,
  nutrPerE: 0.25,      // nutrient carried per unit of living or dead energy: taken up when energy is fixed, given back when it is burnt
  nutrK: 0.12,
  detrK: 1.5,
  eatEff: 0.75,
  attack: 1.5,         // attacks per second at full kernel and appetite
  kernelW: 0.7,        // width of the size-ratio kernel (log units)
  biteFrac: 0.4,
  handle: 3,           // seconds to digest a meal as big as oneself
  interfere: 0.6,
  movCost: 0.12,
  defCost: 0.6,
  colonyCost: 0.005,   // coordination cost per doubling of cells
  dryCost: 0.05,
  landCost: 0.3,
  soupSrc: 0.03,       // organics made without life, per sea cell per second, while the air holds no oxygen
  soupO2: 0.25,
  tempW: 0.16,
  mutScale: 1,
  bigMut: 0.06,        // share of births with a large change in one gene
  hazard: 0.012,       // background death per second at M = 1
  canopy: 1.5,         // how strongly height wins light: share weighted by mass to this power
  crowdN: 16,
  scopeStart: 6, scopeRate: 0.05,
  maxPop: 4000,
};

let NEXT_ID = 1;

export class Eco {
  constructor(seed, opts = {}) {
    Object.assign(this.p = { ...P }, opts);
    this.world = new World(seed, 0);
    this.rng = new Rng(seed * 7 + 13);
    this.time = 0;
    this.agents = [];
    this.chem = new Float32Array(NCELL);
    for (let i = 0; i < NCELL; i++) this.chem[i] = this.vent(i) * this.p.chemMax;
    this.lightDem = new Float32Array(NCELL); this.lightW = new Float32Array(NCELL);
    this.chemDem = new Float32Array(NCELL); this.detrDem = new Float32Array(NCELL);
    this.buckets = Array.from({ length: NCELL }, () => []);
    this.photo = 0; this.births = 0; this.deaths = { starve: 0, eaten: 0, old: 0 };
    this.species = new Map();
    this.firsts = {};
    // cradle: lit shallow sea near the middle of the largest ocean
    const w = this.world;
    let best = 0, bs = -1e9;
    for (let c = 0; c < NCELL; c++) {
      if (w.land[c]) continue;
      const cx = c % G, cy = (c / G) | 0, x = (cx + 0.5) * CELL - HALF, y = (cy + 0.5) * CELL - HALF;
      const s = w.light[c] - Math.hypot(x, y) / 120 - Math.abs(w.temp[c] - 0.5);
      if (s > bs) { bs = s; best = c; }
    }
    const x = (best % G + 0.5) * CELL - HALF, y = (((best / G) | 0) + 0.5) * CELL - HALF;
    this.scope = { x, y, r: this.p.scopeStart, open: false };
    const g = new Float32Array(NGEN);
    g[LC] = 0; g[LK] = 0; g[FL] = 0; g[FC] = 0; g[FA] = 1; g[FE] = 0; g[PREF] = -0.5; g[MOV] = 0.2; g[DEF] = 0; g[DRY] = 0; g[TOPT] = w.temp[best];
    const sp = this.newSpecies(null, g);
    this.add(x, y, g, 1.2 * this.mass(g), sp);
  }

  // how hard dry ground is on a body: wet at the waterline, harsh high up, in deserts and under an unscreened sun
  dryness(i) {
    const w = this.world;
    if (!w.land[i]) return 0;
    const h = w.elev[i] - w.climate.sea;
    return Math.min(1.6, h * 2.5 + w.salt[i] * 0.6 + w.uv[i] * 0.6);
  }

  vent(i) { return Math.max(0, this.world.minerals[i] - 0.12); }

  mass(g) { return Math.exp(g[LC]) * Math.pow(2, g[LK]); }
  cells(g) { return Math.pow(2, g[LK]); }

  newSpecies(parent, g) {
    const id = this.species.size;
    const sp = { id, parent, born: this.time, pop: 0, peak: 0, gsum: new Float64Array(NGEN), mean: Float32Array.from(g), dead: -1, label: '' };
    this.species.set(id, sp);
    return sp;
  }

  add(x, y, g, e, sp) {
    const a = { id: NEXT_ID++, x, y, g, e, M: this.mass(g), sp: sp.id, age: 0, dig: 0, gen: 0, dead: false, hx: 0, hy: 0, prey: 0, land: 0 };
    this.deriveCaps(a);
    this.agents.push(a);
    return a;
  }

  deriveCaps(a) {
    // division of labour: in a body of many cells each cell can specialise, so the body escapes the single cell's trade-off
    const g = a.g, gm = 1 + (this.p.gamma - 1) / (1 + Math.max(0, g[LK]));
    const s = g[FL] + g[FC] + g[FA] + g[FE] + 1e-6;
    a.cL = Math.pow(g[FL] / s, gm); a.cC = Math.pow(g[FC] / s, gm); a.cA = Math.pow(g[FA] / s, gm); a.cE = Math.pow(g[FE] / s, gm);
    a.M = this.mass(g);
    a.m34 = Math.pow(a.M, 0.75);
  }

  cellOf(x, y) {
    const cx = Math.min(G - 1, Math.max(0, Math.floor((x + HALF) / CELL)));
    const cy = Math.min(G - 1, Math.max(0, Math.floor((y + HALF) / CELL)));
    return cy * G + cx;
  }

  inScope(a) {
    const sc = this.scope;
    if (sc.open) return;
    const dx = a.x - sc.x, dy = a.y - sc.y, d = Math.hypot(dx, dy);
    if (d > sc.r) { a.x = sc.x + dx / d * sc.r; a.y = sc.y + dy / d * sc.r; }
  }

  mutate(g) {
    const p = this.p, rng = this.rng, k = p.mutScale * (1 + this.world.climate.mut * 2);
    const c = Float32Array.from(g);
    for (let j = 0; j < NGEN; j++) c[j] += rng.gauss() * SIG[j] * k;
    if (rng.chance(p.bigMut * k)) { const j = rng.int(NGEN); c[j] += rng.gauss() * SIG[j] * 8; }
    for (let j = 0; j < NGEN; j++) c[j] = Math.min(HI[j], Math.max(LO[j], c[j]));
    return c;
  }

  step(dt) {
    const p = this.p, w = this.world, rng = this.rng, A = this.agents;
    this.time += dt;
    w.update(dt, this.time);
    // the dish widens
    const sc = this.scope;
    if (!sc.open) { sc.r += p.scopeRate * dt * (A.length > 300 * (sc.r / 20) ** 2 ? 2 : 1); if (sc.r > WORLD * 0.75) sc.open = true; }
    // buckets + demand
    for (const b of this.buckets) b.length = 0;
    this.lightDem.fill(0); this.lightW.fill(0); this.chemDem.fill(0); this.detrDem.fill(0);
    for (const a of A) {
      const c = a.c = this.cellOf(a.x, a.y);
      a.land = w.land[c];
      this.buckets[c].push(a);
      const tf = Math.exp(-((w.temp[c] - a.g[TOPT]) ** 2) / (2 * p.tempW * p.tempW));
      a.tf = tf;
      const d = a.m34 * p.rate * tf;
      // one big cell has little surface for its bulk: what diffuses in feeds it poorly; many small cells do not have that problem
      const dif = 1 / (1 + Math.max(0, a.g[LC]) * 0.6);
      a.dL = d * a.cL * dif; a.dC = d * a.cC * dif; a.dA = d * a.cA * dif;
      // taller bodies take light first: weight by height ~ M^(1/4)
      this.lightDem[c] += a.dL; this.lightW[c] += a.dL * Math.pow(a.M, this.p.canopy);
      this.chemDem[c] += a.dC; this.detrDem[c] += a.dA;
    }
    // light, chemistry and dead matter, shared within a cell
    let photo = 0;
    for (const a of A) {
      const c = a.c;
      let gain = 0;
      if (a.dL > 1e-5) {
        const sup = w.light[c] * p.lightPerCell * (a.land ? 1 : 0.9);
        const wsum = this.lightW[c];
        const share = this.lightDem[c] <= sup ? a.dL : Math.min(a.dL, sup * a.dL * Math.pow(a.M, p.canopy) / wsum);
        const nl = w.nutr[c] / (w.nutr[c] + p.nutrK);
        const g = share * nl * Math.min(1, w.light[c] * 1.4);
        const need = g * p.nutrPerE * dt;
        const take = Math.min(need, w.nutr[c]);
        w.nutr[c] -= take;
        const got = need > 0 ? g * take / need : 0;
        gain += got; photo += got;
      }
      if (a.dC > 1e-5) {
        const avail = this.chem[c];
        const want = a.dC * avail / (avail + 0.4);
        const scale = this.chemDem[c] * dt > avail ? avail / (this.chemDem[c] * dt) : 1;
        let g = want * Math.min(1, scale);
        const need = g * p.nutrPerE * dt, take = Math.min(need, w.nutr[c]);
        w.nutr[c] -= take; g = need > 0 ? g * take / need : 0;
        this.chem[c] = Math.max(0, avail - g * dt);
        gain += g;
      }
      if (a.dA > 1e-5) {
        const avail = w.detr[c];
        const want = a.dA * avail / (avail + p.detrK);
        const scale = this.detrDem[c] * dt > avail ? avail / (this.detrDem[c] * dt) : 1;
        const g = want * Math.min(1, scale);
        w.detr[c] = Math.max(0, avail - g * dt);
        gain += g;
      }
      a.e += gain * dt;
    }
    this.photo += (photo - this.photo) * 0.05;
    // eating others
    for (const a of A) {
      if (a.dead || a.cE < 0.02 || a.e > 2.2 * a.M) continue;
      if (a.dig > 0) { a.dig -= dt; continue; }   // still digesting the last meal
      const reach = 1.2 + 0.6 * Math.cbrt(a.M);
      const cx = a.c % G, cy = (a.c / G) | 0;
      let best = null, bw = 0, rivals = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const qx = cx + dx, qy = cy + dy;
        if (qx < 0 || qy < 0 || qx >= G || qy >= G) continue;
        for (const b of this.buckets[qy * G + qx]) {
          if (b === a || b.dead) continue;
          if (b.cE > 0.3 && (b.x - a.x) ** 2 + (b.y - a.y) ** 2 < reach * reach * 4) rivals++;
          // self and non-self: a body does not attack one built almost exactly like itself
          if (Math.abs(b.g[FE] - a.g[FE]) + Math.abs(b.g[FL] - a.g[FL]) + Math.abs(b.g[FA] - a.g[FA]) + Math.abs(b.g[LC] - a.g[LC]) * 0.5 < 0.3) continue;
          const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
          if (d2 > reach * reach) continue;
          const r = Math.log(b.M / a.M) - a.g[PREF];
          const k = Math.exp(-r * r / (2 * p.kernelW * p.kernelW)) * (1 - 0.7 * b.g[DEF]) * (1 - 0.5 * b.g[MOV] * Math.max(0, 1 - a.g[MOV]));
          const wv = k * b.e * (0.5 + rng.next());
          if (wv > bw) { bw = wv; best = b; }
        }
      }
      if (!best) { a.hx = 0; a.hy = 0; continue; }
      a.hx = best.x - a.x; a.hy = best.y - a.y;
      const r = Math.log(best.M / a.M) - a.g[PREF];
      const k = Math.exp(-r * r / (2 * p.kernelW * p.kernelW)) * (1 - 0.7 * best.g[DEF]) * (1 - 0.5 * best.g[MOV] * Math.max(0, 1 - a.g[MOV]));
      // hunters get in each other's way
      if (!rng.chance(p.attack * a.cE * k * a.tf * dt / (1 + p.interfere * rivals))) continue;
      if (best.M > a.M * 1.5) {
        // too big to swallow: take a bite
        const bite = Math.min(best.e * 0.3, a.M * p.biteFrac);
        best.e -= bite; a.e += bite * p.eatEff;
        w.detr[best.c] += bite * (1 - p.eatEff) * 0.5;
      } else {
        a.e += best.e * p.eatEff;
        w.detr[best.c] += best.e * (1 - p.eatEff) * 0.5; w.nutr[best.c] = Math.min(2, w.nutr[best.c] + best.e * (1 - p.eatEff) * 0.5 * p.nutrPerE);
        a.dig = p.handle * best.M / a.M;
        best.e = 0; best.dead = true; this.deaths.eaten++;
        a.prey = best.cE > 0.3 ? 2 : 1;
      }
    }
    // upkeep, movement, birth, death
    const born = [];
    for (const a of A) {
      if (a.dead) continue;
      const g = a.g, c = a.c;
      a.age += dt;
      let burn = p.upkeep * a.m34 * (1 + p.movCost / p.upkeep * g[MOV] * g[MOV] + p.defCost * g[DEF] + p.colonyCost / p.upkeep * g[LK] + p.dryCost / p.upkeep * g[DRY] * g[DRY]);
      // inner cells of a thick body are sheltered from the air
      if (a.land) burn += p.landCost * a.m34 * (1 - g[DRY]) ** 2 * this.dryness(c) / (1 + 0.5 * g[LK]);
      // big bodies need air: diffusion limits size until oxygen rises
      const lim = 1.5 + 5 * w.o2;
      const lm = Math.log(a.M);
      if (lm > lim) burn *= 1 + (lm - lim) * 0.6;
      a.e -= burn * dt;
      w.nutr[c] = Math.min(2, w.nutr[c] + burn * dt * p.nutrPerE);
      // move
      if (g[MOV] > 0.02) {
        const sp = g[MOV] * 2.5 * dt;
        let mx = rng.gauss(), my = rng.gauss();
        if (a.hx || a.hy) { const d = Math.hypot(a.hx, a.hy) + 1e-6; mx = mx * 0.3 + a.hx / d; my = my * 0.3 + a.hy / d; }
        else if (a.dA > a.dL && a.dA > 1e-4) {
          // climb the gradient of dead matter
          const cx = c % G, cy = (c / G) | 0;
          const qx = Math.min(G - 1, Math.max(0, cx + Math.sign(mx))), qy = Math.min(G - 1, Math.max(0, cy + Math.sign(my)));
          if (w.detr[qy * G + qx] < w.detr[c]) { mx = -mx; my = -my; }
        }
        const d = Math.hypot(mx, my) + 1e-6;
        a.x += mx / d * sp; a.y += my / d * sp;
      } else if (!a.land) {
        // currents carry what cannot swim
        a.x += this.rng.gauss() * 0.35 * Math.sqrt(dt) / Math.cbrt(a.M); a.y += this.rng.gauss() * 0.35 * Math.sqrt(dt) / Math.cbrt(a.M);
      }
      a.x = Math.max(-HALF + 0.1, Math.min(HALF - 0.1, a.x)); a.y = Math.max(-HALF + 0.1, Math.min(HALF - 0.1, a.y));
      this.inScope(a);
      // die
      const hz = p.hazard * Math.pow(a.M, -0.25) * (1 + a.age / (200 * Math.pow(a.M, 0.25)));
      if (a.e < 0.4 * a.M) { a.dead = true; this.deaths.starve++; w.detr[c] += Math.max(0, a.e); continue; }
      if (rng.chance(hz * dt)) { a.dead = true; this.deaths.old++; w.detr[c] += a.e; continue; }
      // reproduce: split when there is energy for two bodies, if there is room
      if (a.e >= 2.2 * a.M && A.length + born.length < p.maxPop) {
        if (this.buckets[c].length > p.crowdN) continue;
        const cg = this.mutate(g);
        const half = a.e / 2;
        a.e = half;
        const ang = rng.next() * 6.283, r = 0.4 + 0.4 * Math.cbrt(a.M) + (g[MOV] < 0.1 ? rng.next() * 1.2 : 0);
        born.push({ x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r, g: cg, e: half, sp: a.sp, gen: a.gen + 1 });
      }
    }
    this.agents = A.filter(a => !a.dead);
    for (const b of born) {
      const sp = this.species.get(b.sp);
      const a = this.add(b.x, b.y, b.g, b.e, sp);
      a.gen = b.gen;
      this.inScope(a);
      this.births++;
    }
    // the air follows photosynthesis
    w.o2 += (0.05 + 0.85 * this.photo / (this.photo + 120) - w.o2) * dt / 400;
    this._cyc = (this._cyc || 0) + dt;
    if (this._cyc >= 1) {
      // vents refill
      for (let i = 0; i < NCELL; i++) { const v = this.vent(i); this.chem[i] = Math.min(p.chemMax * v, this.chem[i] + v * p.chemFlux * this._cyc); }
      const src = p.soupSrc * Math.max(0, 1 - w.o2 / p.soupO2) * this._cyc;
      if (src > 0) for (let i = 0; i < NCELL; i++) if (!w.land[i]) w.detr[i] += src;
      w.cycle(this._cyc); this._cyc = 0;
    }
  }

  // ── reading names off the numbers ──
  classify(a) {
    const L = a.cL + a.cC, D = a.cA, E = a.cE;
    let k;
    if (E > L && E > D) k = 'animal';
    else if (D > L) k = 'fungus';
    else k = a.cC > a.cL ? 'chemo' : 'plant';
    return k;
  }

  // species: split a lineage when its members fall into two clusters far apart in trait space
  recluster() {
    const groups = new Map();
    for (const a of this.agents) { let g = groups.get(a.sp); if (!g) groups.set(a.sp, g = []); g.push(a); }
    const dist = (x, y) => {
      let s = 0;
      for (let j = 0; j < NGEN; j++) { const d = (x[j] - y[j]) / (HI[j] - LO[j]) * (j === LK ? 3 : j >= FL && j <= FE ? 2 : 1); s += d * d; }
      return Math.sqrt(s);
    };
    for (const [sid, mem] of groups) {
      if (mem.length < 12) continue;
      const rng = this.rng;
      const a0 = mem[rng.int(mem.length)];
      let b = a0, bd = -1; for (const m of mem) { const d = dist(m.g, a0.g); if (d > bd) { bd = d; b = m; } }
      let c = b; bd = -1; for (const m of mem) { const d = dist(m.g, b.g); if (d > bd) { bd = d; c = m; } }
      if (bd < 0.25) continue;
      const A = [], B = [];
      for (const m of mem) (dist(m.g, b.g) < dist(m.g, c.g) ? A : B).push(m);
      if (A.length < 5 || B.length < 5) continue;
      const mean = arr => { const r = new Float32Array(NGEN); for (const m of arr) for (let j = 0; j < NGEN; j++) r[j] += m.g[j] / arr.length; return r; };
      const ma = mean(A), mb = mean(B);
      const gap = dist(ma, mb);
      const spread = arr => { const m = mean(arr); let s = 0; for (const x of arr) s += dist(x.g, m); return s / arr.length; };
      if (gap < 0.2 || gap < 2.2 * Math.max(spread(A), spread(B))) continue;
      const small = A.length < B.length ? A : B;
      const nsp = this.newSpecies(sid, mean(small));
      for (const m of small) m.sp = nsp.id;
    }
    for (const sp of this.species.values()) { sp.pop = 0; sp.gsum.fill(0); }
    for (const a of this.agents) { const sp = this.species.get(a.sp); sp.pop++; for (let j = 0; j < NGEN; j++) sp.gsum[j] += a.g[j]; }
    for (const sp of this.species.values()) {
      if (sp.pop > 0) { for (let j = 0; j < NGEN; j++) sp.mean[j] = sp.gsum[j] / sp.pop; if (sp.pop > sp.peak) sp.peak = sp.pop; }
      else if (sp.dead < 0) sp.dead = this.time;
    }
  }

  census() {
    const out = { t: Math.round(this.time), n: this.agents.length, o2: +this.world.o2.toFixed(3), scope: this.scope.open ? 'open' : +this.scope.r.toFixed(1) };
    const k = {}, land = {}, multi = {}, big = {};
    let maxM = 0, hunters = 0, grazers = 0;
    for (const a of this.agents) {
      const c = this.classify(a);
      k[c] = (k[c] || 0) + 1;
      if (a.land) land[c] = (land[c] || 0) + 1;
      if (a.g[LK] >= 1) multi[c] = (multi[c] || 0) + 1;
      if (a.M > 8) big[c] = (big[c] || 0) + 1;
      if (a.M > maxM) maxM = a.M;
      if (c === 'animal') { if (a.g[PREF] > 0.3) grazers++; else hunters++; }
    }
    let spAlive = 0; for (const sp of this.species.values()) if (sp.pop > 0) spAlive++;
    Object.assign(out, { kinds: k, land, multi, big, maxM: +maxM.toFixed(2), grazers, hunters, species: spAlive, everSpecies: this.species.size, births: this.births, deaths: { ...this.deaths } });
    const mark = (key, cond) => { if (cond && this.firsts[key] === undefined) this.firsts[key] = Math.round(this.time); };
    mark('plant', (k.plant || 0) >= 15); mark('chemo', (k.chemo || 0) >= 15); mark('animal', (k.animal || 0) >= 15);
    mark('multicell', Object.values(multi).reduce((s, v) => s + v, 0) >= 10);
    mark('multiPlant', (multi.plant || 0) >= 10); mark('multiAnimal', (multi.animal || 0) >= 10); mark('multiFungus', (multi.fungus || 0) >= 10);
    mark('landPlant', (land.plant || 0) >= 10); mark('landFungus', (land.fungus || 0) >= 10); mark('landAnimal', (land.animal || 0) >= 10);
    mark('big', Object.values(big).reduce((s, v) => s + v, 0) >= 5);
    mark('grazer', grazers >= 10); mark('hunter', hunters >= 10);
    out.firsts = { ...this.firsts };
    return out;
  }
}

export { NGEN, LC, LK, FL, FC, FA, FE, PREF, MOV, DEF, DRY, TOPT };
