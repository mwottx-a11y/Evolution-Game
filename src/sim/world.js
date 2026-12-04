// The environment: a grid of overlapping fields that every organism must live
// with. Static base layers come from seeded noise. Climate effects (global)
// and blobs (local) push them around over time.

import { Rng, fbm, clamp, smooth } from './rng.js';

export const WORLD = 120;          // world is WORLD × WORLD units, centred on 0
export const G = 48;               // grid cells per side
export const CELL = WORLD / G;
export const NCELL = G * G;
export const HALF = WORLD / 2;

export const ERAS = [
  { name: 'Primordial Soup', sub: 'Single cells in a young ocean', oxy: 0.12, uv: 0.85, tempSpread: 0.5, season: 0.04, land: false, food: 9, vents: 7, mya: 3800, myaEnd: 1200, eventGap: [50, 80] },
  { name: 'Colonial Age', sub: 'Cells that stay together', oxy: 0.4, uv: 0.6, tempSpread: 0.55, season: 0.06, land: false, food: 10, vents: 5, mya: 1200, myaEnd: 540, eventGap: [42, 72] },
  { name: 'Cambrian Seas', sub: 'Eyes, jaws and armour', oxy: 0.62, uv: 0.42, tempSpread: 0.6, season: 0.08, land: false, food: 15, vents: 4, mya: 540, myaEnd: 375, eventGap: [38, 66] },
  { name: 'Conquest of Land', sub: 'The shore is open', oxy: 0.78, uv: 0.34, tempSpread: 0.65, season: 0.1, land: true, food: 16, vents: 3, mya: 375, myaEnd: 250, eventGap: [34, 60] },
  { name: 'Age of Beasts', sub: 'Fur, feather and thought', oxy: 0.8, uv: 0.28, tempSpread: 0.75, season: 0.13, land: true, food: 16, vents: 3, mya: 250, myaEnd: 0, eventGap: [30, 55] },
];

export const SEASON_PERIOD = 80;

export class World {
  constructor(seed, eraIdx) {
    this.seed = seed >>> 0;
    this.eraIdx = eraIdx;
    this.era = ERAS[eraIdx];
    const N = NCELL;
    this.elev = new Float32Array(N);
    this.bTemp = new Float32Array(N);
    this.bMin = new Float32Array(N);
    this.bTox = new Float32Array(N);
    this.bSalt = new Float32Array(N);
    this.bArid = new Float32Array(N);
    this.bOxyVar = new Float32Array(N);
    // effective fields, recomputed a few times a second
    this.temp = new Float32Array(N);
    this.light = new Float32Array(N);
    this.minerals = new Float32Array(N);
    this.tox = new Float32Array(N);
    this.salt = new Float32Array(N);
    this.oxy = new Float32Array(N);
    this.uv = new Float32Array(N);
    this.fert = new Float32Array(N);
    this.terrain = new Float32Array(N);
    this.land = new Uint8Array(N);
    this.vents = [];
    this.effects = [];   // {key, amt, age, dur}
    this.blobs = [];     // {x, y, r, key, amt, age, dur}
    this.climate = { temp: 0, oxy: 0, salt: 0, uv: 0, light: 0, fert: 0, sea: 0, mut: 0 };
    this.season = 0;
    this.fertMax = 1;
    this.version = 0;    // bumps whenever effective fields change
    this.landVersion = 0;
    this._acc = 1;
    this.generate();
    this.recompute(0);
  }

  generate() {
    const s = this.seed, era = this.era;
    const rng = new Rng(s ^ 0x9e3779b9);
    const ox = rng.range(0, 100), oy = rng.range(0, 100);
    for (let cy = 0; cy < G; cy++) {
      for (let cx = 0; cx < G; cx++) {
        const i = cy * G + cx;
        const u = cx / G, v = cy / G;
        const n1 = fbm(ox + u * 3.2, oy + v * 3.2, s, 4);
        if (era.land) {
          // one to three landmasses surrounded by sea
          const dx = u - 0.5, dy = v - 0.5;
          const rad = Math.sqrt(dx * dx + dy * dy) * 2;
          const mask = 1 - smooth(0.55, 1.05, rad);
          const ridged = 1 - Math.abs(fbm(ox + u * 2.1 + 40, oy + v * 2.1, s + 7, 3) * 2 - 1);
          this.elev[i] = clamp((n1 * 0.9 + ridged * 0.5 - 0.72) * 2.2 * mask + (mask - 1) * 0.6, -1, 1);
        } else {
          this.elev[i] = -smooth(0.28, 0.72, n1);
        }
        const lat = (v - 0.5) * era.tempSpread;   // north cold, south hot
        this.bTemp[i] = 0.5 + lat + (fbm(ox + u * 2.4 + 11, oy + v * 2.4 + 5, s + 3, 3) - 0.5) * 0.3;
        this.bSalt[i] = 0.25 + fbm(ox + u * 2 + 31, oy + v * 2 + 17, s + 5, 3) * 0.5;
        this.bArid[i] = clamp(fbm(ox + u * 2.6 + 71, oy + v * 2.6 + 3, s + 9, 3) * 1.5 - 0.25, 0.02, 0.98);
        this.bOxyVar[i] = (fbm(ox + u * 3 + 91, oy + v * 3 + 47, s + 11, 2) - 0.5) * 0.2;
        this.bMin[i] = 0.05;
        this.bTox[i] = Math.max(0, fbm(ox + u * 4 + 5, oy + v * 4 + 77, s + 13, 2) - 0.62) * 1.2;
      }
    }
    // vents: mineral, heat and a little poison
    this.vents = [];
    let guard = 0;
    while (this.vents.length < era.vents && guard++ < 400) {
      const cx = 3 + rng.int(G - 6), cy = 3 + rng.int(G - 6);
      const e = this.elev[cy * G + cx];
      const ok = era.land ? e < -0.15 || (e > 0.3 && rng.chance(0.3)) : e < -0.55;
      if (!ok) continue;
      if (this.vents.some(v => Math.abs(v.cx - cx) + Math.abs(v.cy - cy) < 9)) continue;
      this.vents.push({ cx, cy, x: (cx + 0.5) * CELL - HALF, y: (cy + 0.5) * CELL - HALF });
    }
    for (const vent of this.vents) {
      const R = 6;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const cx = vent.cx + dx, cy = vent.cy + dy;
        if (cx < 0 || cy < 0 || cx >= G || cy >= G) continue;
        const d = Math.sqrt(dx * dx + dy * dy) / R;
        if (d >= 1) continue;
        const f = Math.pow(1 - d, 1.3);
        const i = cy * G + cx;
        this.bMin[i] += f * 0.95;
        this.bTemp[i] += f * f * 0.28;
        this.bTox[i] += Math.pow(1 - d, 1.6) * 0.7;
      }
    }
    if (era.land) {
      for (let i = 0; i < NCELL; i++) if (this.elev[i] > 0) this.bTemp[i] -= this.elev[i] * 0.16;
    }
  }

  seaLevel() { return this.era.land ? this.climate.sea : 0; }

  update(dt, time) {
    for (const k in this.climate) this.climate[k] = 0;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      if (e.age >= e.dur) { this.effects.splice(i, 1); continue; }
      const t = e.age / e.dur;
      const env = Math.min(1, t / 0.15, (1 - t) / 0.2);
      this.climate[e.key] += e.amt * env;
    }
    for (let i = this.blobs.length - 1; i >= 0; i--) {
      const b = this.blobs[i];
      b.age += dt;
      if (b.vx) { b.x += b.vx * dt; b.y += b.vy * dt; }
      if (b.age >= b.dur) this.blobs.splice(i, 1);
    }
    this.season = Math.sin((time / SEASON_PERIOD) * 6.283185307);
    this._acc += dt;
    if (this._acc >= 0.4) { this._acc = 0; this.recompute(time); }
  }

  recompute() {
    const era = this.era, c = this.climate;
    const sea = this.seaLevel();
    const seasonT = this.season * era.season;
    const seasonL = 1 + this.season * era.season * 0.8;
    let landChanged = false;
    for (let i = 0; i < NCELL; i++) {
      const h = this.elev[i] - sea;
      const isLand = era.land && h > 0 ? 1 : 0;
      if (isLand !== this.land[i]) { this.land[i] = isLand; landChanged = true; }
      const depth = isLand ? 0 : clamp(-h, 0, 1);
      const light = clamp((isLand ? 1 : 1 - depth * 0.85) * (1 + c.light) * seasonL, 0, 1);
      this.light[i] = light;
      this.temp[i] = this.bTemp[i] + c.temp + seasonT;
      this.minerals[i] = this.bMin[i];
      this.tox[i] = this.bTox[i];
      this.salt[i] = (isLand ? this.bArid[i] : this.bSalt[i]) + c.salt;
      this.oxy[i] = era.oxy * (isLand ? 1 : 0.72 + 0.35 * light) + this.bOxyVar[i] + c.oxy;
      this.uv[i] = light * (era.uv + c.uv) * (isLand ? 1 : 0.8);
      this.terrain[i] = era.land
        ? (h < 0 ? clamp(0.45 + h * 1.4, 0, 0.45) : clamp(0.6 + h * 1.6, 0.6, 1))
        : depth;
    }
    for (const b of this.blobs) {
      const t = b.age / b.dur;
      const env = Math.min(1, t / 0.1, (1 - t) / 0.25);
      const f = this[b.key];
      const cr = Math.ceil(b.r / CELL);
      const bcx = Math.floor((b.x + HALF) / CELL), bcy = Math.floor((b.y + HALF) / CELL);
      for (let dy = -cr; dy <= cr; dy++) for (let dx = -cr; dx <= cr; dx++) {
        const cx = bcx + dx, cy = bcy + dy;
        if (cx < 0 || cy < 0 || cx >= G || cy >= G) continue;
        const d = Math.sqrt(dx * dx + dy * dy) * CELL / b.r;
        if (d >= 1) continue;
        f[cy * G + cx] += b.amt * env * (1 - d * d);
      }
    }
    let fmax = 0.05;
    for (let i = 0; i < NCELL; i++) {
      const t = this.temp[i] = clamp(this.temp[i], 0, 1);
      this.minerals[i] = clamp(this.minerals[i], 0, 1);
      const tox = this.tox[i] = clamp(this.tox[i], 0, 1);
      this.salt[i] = clamp(this.salt[i], 0, 1);
      this.oxy[i] = clamp(this.oxy[i], 0, 1);
      this.uv[i] = clamp(this.uv[i], 0, 1);
      let f;
      if (this.land[i]) {
        const tempOK = clamp(1 - Math.abs(t - 0.55) * 2.2, 0, 1);
        f = (1 - this.salt[i]) * tempOK * (1 - clamp(this.elev[i] - 0.6, 0, 1) * 2) + this.minerals[i] * 0.3;
      } else {
        f = this.light[i] * 0.5 + this.minerals[i] * 0.75 + 0.1;
        f *= clamp(1.25 - Math.abs(t - 0.5) * 1.6, 0.2, 1);
      }
      f = clamp(f * (1 - tox * 0.7) * (1 + c.fert), 0, 2);
      this.fert[i] = f;
      if (f > fmax) fmax = f;
    }
    this.fertMax = fmax;
    this.version++;
    if (landChanged) this.landVersion++;
  }

  cellAt(x, y) {
    let cx = Math.floor((x + HALF) / CELL), cy = Math.floor((y + HALF) / CELL);
    if (cx < 0) cx = 0; else if (cx >= G) cx = G - 1;
    if (cy < 0) cy = 0; else if (cy >= G) cy = G - 1;
    return cy * G + cx;
  }

  // Height of the ground in render units (bilinear between cell centres).
  heightAt(x, y) {
    const gx = clamp((x + HALF) / CELL - 0.5, 0, G - 1.001), gy = clamp((y + HALF) / CELL - 0.5, 0, G - 1.001);
    const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
    const e = this.elev, i = iy * G + ix;
    const a = e[i], b = e[i + 1], c2 = e[i + G], d = e[i + G + 1];
    const v = a + (b - a) * fx + (c2 - a) * fy + (a - b - c2 + d) * fx * fy;
    return this.elevToY(v);
  }

  elevToY(e) {
    if (!this.era.land) return e * 7;
    const h = e - this.seaLevel();
    return h > 0 ? h * 9 : h * 6;
  }

  addEffect(key, amt, dur) { this.effects.push({ key, amt, age: 0, dur }); }
  addBlob(key, x, y, r, amt, dur, vx = 0, vy = 0) { this.blobs.push({ key, x, y, r, amt, age: 0, dur, vx, vy }); }

  // A random point whose cell passes a test, falling back to anywhere.
  randomPoint(rng, test, tries = 40) {
    for (let t = 0; t < tries; t++) {
      const x = rng.range(-HALF + 4, HALF - 4), y = rng.range(-HALF + 4, HALF - 4);
      if (!test || test(this.cellAt(x, y))) return { x, y };
    }
    return { x: rng.range(-HALF + 4, HALF - 4), y: rng.range(-HALF + 4, HALF - 4) };
  }

  dynamicState() {
    return { effects: this.effects, blobs: this.blobs };
  }
  restoreDynamic(st) {
    this.effects = st.effects || [];
    this.blobs = st.blobs || [];
    this.update(0, 0);
    this.recompute();
  }
}
