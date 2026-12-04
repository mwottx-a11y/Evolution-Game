// Procedural bodies. A species' shape is assembled from its body plan and the
// traits it has collected, so a new mutation is visible on every individual.
// Local space: +X is forward, +Y is up. A body is roughly one unit in radius.

import * as THREE from '../../vendor/three.module.min.js';
import { Rng } from '../sim/rng.js';

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Euler();
const _nm = new THREE.Matrix3();

const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };
const sph = (ws = 10, hs = 7) => geo('s' + ws + '_' + hs, () => new THREE.SphereGeometry(1, ws, hs));
const dome = () => geo('dome', () => new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2));
const cone = (seg = 6) => geo('c' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1));
const tube = (seg = 5, hseg = 1, taper = 0.4) => geo('t' + seg + '_' + hseg + '_' + taper, () => new THREE.CylinderGeometry(taper, 1, 1, seg, hseg));
const torus = () => geo('torus', () => new THREE.TorusGeometry(1, 0.09, 5, 20));

class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.props = []; this.anim = []; this.idx = []; this.count = 0; }

  // o: {p, s, dir, rot, color, tint, glow, wave, pulse, flap, leg, paint}
  add(g, o) {
    const p = o.p || [0, 0, 0];
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    if (o.dir) { _v.set(o.dir[0], o.dir[1], o.dir[2]).normalize(); _q.setFromUnitVectors(UP, _v); }
    else if (o.rot) { _e.set(o.rot[0], o.rot[1], o.rot[2]); _q.setFromEuler(_e); }
    else _q.identity();
    _m.compose(_p.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
    _nm.getNormalMatrix(_m);
    const pa = g.attributes.position, na = g.attributes.normal;
    const color = o.color || [1, 1, 1];
    const tint = o.tint === undefined ? 1 : o.tint, glow = o.glow || 0;
    const wave = o.wave || 0, pulse = o.flap ? -o.flap : (o.pulse || 0), leg = o.leg || 0;
    const base = this.count;
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i);
      let c = color;
      if (o.paint) c = o.paint(_v.x, _v.y, _v.z, color);
      _v.applyMatrix4(_m);
      _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(c[0], c[1], c[2]);
      this.props.push(tint, glow);
      this.anim.push(wave, pulse, leg);
    }
    const ia = g.index;
    for (let i = 0; i < ia.count; i++) this.idx.push(base + ia.getX(i));
    this.count += pa.count;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aProps', new THREE.Float32BufferAttribute(this.props, 2));
    g.setAttribute('aAnim', new THREE.Float32BufferAttribute(this.anim, 3));
    g.setIndex(this.idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400); // instanced, never culled
    return g;
  }
}

const DARK = [0.5, 0.5, 0.52], PALE = [1.25, 1.25, 1.2], BONE = [0.93, 0.9, 0.8], BLACK = [0.05, 0.05, 0.07], WHITE = [0.97, 0.97, 0.95];
const GREEN = [0.3, 0.8, 0.32], ORANGE = [1, 0.62, 0.18], RED = [0.95, 0.25, 0.2], PURPLE = [0.72, 0.35, 0.95], PINK = [0.98, 0.55, 0.6], CYAN = [0.4, 1, 0.95], YELLOW = [1, 0.92, 0.35];

function ring(n, fn, phase = 0) { for (let i = 0; i < n; i++) { const a = phase + (i / n) * Math.PI * 2; fn(Math.cos(a), Math.sin(a), i, a); } }

function eyes(b, x, y, z, r) {
  for (const side of [-1, 1]) {
    b.add(sph(8, 6), { p: [x, y, z * side], s: r, color: WHITE, tint: 0 });
    b.add(sph(6, 5), { p: [x + r * 0.55, y + r * 0.1, z * side + side * r * 0.25], s: r * 0.55, color: BLACK, tint: 0 });
  }
}

// ── plan 0: a single cell ────────────────────────────────────────────────
function buildCell(b, has, rng) {
  const L = rng.range(0.92, 1.3), W = rng.range(0.78, 0.98);
  b.add(sph(14, 9), { s: [L, 0.5, W], pulse: 1, paint: (x, y, z, c) => (y < -0.2 ? [c[0] * 0.75, c[1] * 0.75, c[2] * 0.78] : c) });
  const nuc = has('nucleus') ? 0.36 : 0.25;
  b.add(sph(8, 6), { p: [0.05, 0.38, 0], s: [nuc, nuc * 0.6, nuc], color: [0.3, 0.26, 0.42], tint: 0.45 });
  if (has('nucleus')) b.add(sph(6, 5), { p: [0.1, 0.52, 0.05], s: 0.11, color: [0.15, 0.12, 0.25], tint: 0.2 });
  if (has('capsule')) b.add(sph(12, 5), { p: [0, -0.12, 0], s: [L * 1.32, 0.16, W * 1.3], color: [0.85, 0.95, 1.1], tint: 0.45, glow: 0.12 });
  if (has('cellwall')) b.add(torus(), { rot: [Math.PI / 2, 0, 0], s: [L * 1.0, W * 1.0, 1.6], color: DARK });
  if (has('flagellum')) b.add(tube(5, 10, 0.25), { p: [-L - 0.95, 0, 0], dir: [1, 0, 0], s: [0.055, 2.0, 0.055], color: PALE, tint: 0.7, wave: 2.2 });
  if (has('cilia')) ring(16, (c, s) => b.add(cone(4), { p: [c * L * 1.02, 0, s * W * 1.02], dir: [c, 0.15, s], s: [0.035, 0.36, 0.035], color: PALE, tint: 0.7, pulse: 2 }));
  if (has('pili')) ring(9, (c, s) => b.add(cone(4), { p: [c * L * 1.1, 0.05, s * W * 1.1], dir: [c, 0.1, s], s: [0.06, 0.6, 0.06], color: DARK }), 0.3);
  if (has('chloroplast')) for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(0.35, 0.65); b.add(sph(6, 5), { p: [Math.cos(a) * r * L, 0.36, Math.sin(a) * r * W], s: [0.17, 0.09, 0.12], color: GREEN, tint: 0, glow: 0.15 }); }
  if (has('chemoenzyme')) for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(0.3, 0.7); b.add(sph(6, 5), { p: [Math.cos(a) * r * L, 0.36, Math.sin(a) * r * W], s: 0.09, color: ORANGE, tint: 0, glow: 0.7 }); }
  if (has('eyespot')) b.add(sph(6, 5), { p: [L * 0.72, 0.3, 0.18], s: 0.12, color: RED, tint: 0, glow: 0.3 });
  if (has('toxin')) for (let i = 0; i < 3; i++) b.add(sph(6, 5), { p: [rng.range(-0.5, 0.3) * L, 0.37, rng.range(-0.5, 0.5) * W], s: 0.1, color: PURPLE, tint: 0, glow: 0.45 });
  if (has('phago')) for (const side of [-1, 1]) b.add(sph(8, 6), { p: [L * 0.92, 0, side * 0.34], s: [0.42, 0.3, 0.26], pulse: 2 });
  if (has('endospore')) b.add(sph(7, 5), { p: [-0.35 * L, 0.36, 0.1], s: [0.24, 0.14, 0.18], color: [0.45, 0.33, 0.2], tint: 0 });
  if (has('mitochondria')) for (const side of [-1, 1]) b.add(sph(7, 5), { p: [-0.1 * L, 0.38, side * 0.42 * W], s: [0.2, 0.08, 0.09], color: PINK, tint: 0 });
  if (has('vacuole')) for (let i = 0; i < 3; i++) b.add(sph(6, 5), { p: [rng.range(-0.6, 0.5) * L, 0.34, rng.range(-0.5, 0.5) * W], s: 0.13, color: [0.9, 1, 1.1], tint: 0.2, glow: 0.2 });
  if (has('quorum')) ring(6, (c, s) => b.add(sph(5, 4), { p: [c * L * 0.8, 0.3, s * W * 0.8], s: 0.05, color: YELLOW, tint: 0, glow: 0.9 }));
}

// ── plan 1: a colony ─────────────────────────────────────────────────────
function buildColony(b, has, rng) {
  const lobes = 5 + rng.int(4), R = 0.62;
  const tall = has('bell');
  b.add(sph(10, 7), { s: [0.66, 0.5, 0.66], pulse: 1 });
  ring(lobes, (c, s, i) => {
    const r = rng.range(0.42, 0.56);
    const col = has('specialised') && i % 2 ? [0.72, 0.72, 0.8] : [1, 1, 1];
    b.add(sph(9, 6), { p: [c * R, -0.02, s * R], s: [r, r * 0.78, r], color: col, pulse: 1.5 });
    b.add(sph(5, 4), { p: [c * R, r * 0.7, s * R], s: 0.1, color: [0.3, 0.26, 0.42], tint: 0.4 });
    if (has('chloroplast') || has('symbiont')) b.add(sph(5, 4), { p: [c * R * 1.2, r * 0.6, s * R * 1.2], s: [0.13, 0.07, 0.1], color: has('symbiont') ? [0.75, 0.8, 0.25] : GREEN, tint: 0, glow: 0.2 });
    if (has('biolum')) b.add(sph(5, 4), { p: [c * R * 1.35, 0.15, s * R * 1.35], s: 0.075, color: CYAN, tint: 0, glow: 1.4 });
    if (has('chemoenzyme')) b.add(sph(5, 4), { p: [c * R * 0.7, 0.42, s * R * 0.7], s: 0.07, color: ORANGE, tint: 0, glow: 0.7 });
  }, rng.range(0, 1));
  if (tall) b.add(dome(), { p: [0, 0.12, 0], s: [1.05, 0.8, 1.05], color: [1.15, 1.15, 1.2], tint: 0.8, pulse: 2.5 });
  if (has('gut')) b.add(sph(7, 5), { p: [0, tall ? 0.9 : 0.46, 0], s: [0.26, 0.12, 0.26], color: [0.45, 0.25, 0.3], tint: 0.3 });
  if (has('mucus') || has('capsule')) b.add(sph(12, 5), { p: [0, -0.2, 0], s: [1.35, 0.14, 1.35], color: [0.85, 0.95, 1.1], tint: 0.45, glow: 0.1 });
  if (has('nervenet')) b.add(torus(), { p: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], s: [0.72, 0.72, 0.5], color: YELLOW, tint: 0, glow: 0.9 });
  if (has('tentacles')) {
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const z = (i / (n - 1) - 0.5) * 1.3, len = rng.range(1.3, 2.0);
      b.add(tube(4, 8, 0.3), { p: [-0.7 - len / 2, -0.1, z], dir: [1, 0, 0], s: [0.06, len, 0.06], tint: 0.8, color: PALE, wave: 1.6 });
      if (has('stingers')) b.add(sph(5, 4), { p: [-0.7 - len, -0.1, z], s: 0.085, color: [1, 0.4, 0.8], tint: 0, glow: 1.2, wave: 1.6 });
    }
  }
  if (has('flagellum') && !has('tentacles')) for (const z of [-0.3, 0.3]) b.add(tube(5, 8, 0.25), { p: [-1.7, 0, z], dir: [1, 0, 0], s: [0.05, 1.7, 0.05], color: PALE, tint: 0.7, wave: 2.2 });
  if (has('filter')) ring(9, (c, s) => b.add(cone(4), { p: [0.5 + c * 0.25, 0.5, s * 0.5], dir: [0.5 + c * 0.4, 1, s * 0.8], s: [0.03, 0.55, 0.03], color: PINK, tint: 0.3, pulse: 2 }));
  if (has('spicules') || has('pili')) ring(11, (c, s) => b.add(cone(4), { p: [c * 1.15, 0.05, s * 1.15], dir: [c, 0.25, s], s: [0.045, 0.75, 0.045], color: BONE, tint: 0.2 }), 0.2);
  if (has('holdfast')) { b.add(tube(6, 1, 0.5), { p: [0, -0.75, 0], s: [0.22, 0.9, 0.22], color: DARK }); b.add(sph(8, 4), { p: [0, -1.15, 0], s: [0.6, 0.12, 0.6], color: DARK }); }
  if (has('jet')) b.add(cone(8), { p: [-0.95, 0, 0], dir: [1, 0, 0], s: [0.42, 0.6, 0.42], color: DARK, pulse: 3 });
  if (has('budding')) b.add(sph(7, 5), { p: [0.2, 0.25, 0.95], s: 0.26, pulse: 2 });
  if (has('eyespot')) b.add(sph(6, 5), { p: [0.7, 0.36, 0], s: 0.11, color: RED, tint: 0, glow: 0.3 });
  if (has('toxin')) ring(4, (c, s) => b.add(sph(5, 4), { p: [c * 0.35, 0.5, s * 0.35], s: 0.08, color: PURPLE, tint: 0, glow: 0.5 }));
}

function patterned(rng) {
  const kind = rng.int(4), k = rng.range(3, 7);
  return (x, y, z, c) => {
    let f = 1;
    if (y < -0.25) f = 1.3;                                   // pale belly
    else if (kind === 1 && Math.sin(x * k) > 0.35) f = 0.62;  // bands
    else if (kind === 2 && Math.sin(x * k) * Math.sin(z * k * 1.7 + y * 4) > 0.3) f = 0.6; // spots
    else if (kind === 3 && y > 0.45) f = 0.66;                // dark back
    return [c[0] * f, c[1] * f, c[2] * f];
  };
}

function sharedArmour(b, has, rng, L, topY, width) {
  if (has('shell')) for (let i = 0; i < 4; i++) { const x = (0.55 - i * 0.42) * L; b.add(dome(), { p: [x, topY - 0.22, 0], s: [0.5 * L, 0.36, width * 1.12], color: [0.62, 0.6, 0.56], tint: 0.85 }); }
  if (has('spines') || has('spicules')) for (let i = 0; i < 6; i++) b.add(cone(4), { p: [(0.7 - i * 0.3) * L, topY + 0.12, 0], dir: [-0.35, 1, 0], s: [0.07, 0.55, 0.07], color: BONE, tint: 0.15 });
  if (has('electric')) for (let i = 0; i < 4; i++) for (const side of [-1, 1]) b.add(sph(5, 4), { p: [(0.5 - i * 0.35) * L, topY - 0.3, side * width * 0.92], s: [0.12, 0.05, 0.04], color: YELLOW, tint: 0, glow: 1.3 });
  if (has('biolum')) for (let i = 0; i < 5; i++) for (const side of [-1, 1]) b.add(sph(5, 4), { p: [(0.8 - i * 0.4) * L, topY - 0.42, side * width * 0.85], s: 0.06, color: CYAN, tint: 0, glow: 1.4 });
  if (has('poisonskin')) for (let i = 0; i < 7; i++) b.add(sph(5, 4), { p: [rng.range(-0.9, 0.9) * L, topY - 0.05, rng.range(-0.5, 0.5) * width], s: [0.15, 0.05, 0.13], color: rng.chance(0.5) ? YELLOW : RED, tint: 0, glow: 0.25 });
  if (has('plates')) for (let i = 0; i < 5; i++) b.add(cone(4), { p: [(0.7 - i * 0.36) * L, topY + 0.2, 0], s: [0.26, 0.5, 0.06], color: [0.7, 0.62, 0.5], tint: 0.6 });
  if (has('sail')) b.add(sph(10, 5), { p: [0, topY + 0.1, 0], s: [0.85 * L, 0.85, 0.045], color: [1.2, 0.8, 0.7], tint: 0.75 });
  if (has('scales')) for (let i = 0; i < 8; i++) b.add(cone(4), { p: [(0.9 - i * 0.26) * L, topY + 0.02, 0], s: [0.1, 0.18, 0.1], color: DARK });
}

// ── plan 2: a swimming animal ────────────────────────────────────────────
function buildSwimmer(b, has, rng) {
  const L = rng.range(0.85, 1.25), H = rng.range(0.45, 0.68), W = rng.range(0.5, 0.7);
  const paint = has('chromato') ? patterned(new Rng(rng.int(9999) | 1)) : patterned(rng);
  b.add(sph(14, 9), { s: [1.45 * L, H, W], wave: 1, paint });
  const hx = 1.15 * L;
  b.add(sph(9, 7), { p: [hx, 0.02, 0], s: [0.52, H * 0.85, W * 0.85], wave: 1 });
  eyes(b, hx + 0.2, H * 0.42, W * 0.62, has('eyes') ? 0.2 : 0.12);
  // tail
  const tailH = has('fins') ? 0.95 : 0.6;
  b.add(cone(4), { p: [-1.45 * L - 0.35, 0, 0], dir: [1, 0, 0], s: [tailH, 0.9, 0.07], wave: 1.3, color: [0.82, 0.82, 0.86] });
  if (has('fins')) {
    b.add(cone(3), { p: [0.1, H + 0.22, 0], dir: [-0.45, 1, 0], s: [0.4, 0.62, 0.05], color: [0.82, 0.82, 0.86], wave: 1 });
    for (const side of [-1, 1]) b.add(cone(3), { p: [0.55 * L, -0.1, side * (W + 0.25)], dir: [-0.5, -0.1, side], s: [0.24, 0.7, 0.05], color: [0.82, 0.82, 0.86], flap: 0.5 });
  }
  if (has('jaws')) for (const side of [-1, 1]) b.add(cone(4), { p: [hx + 0.62, -0.08, side * 0.16], dir: [1, 0, -side * 0.35], s: [0.09, 0.5, 0.09], color: BONE, tint: 0 });
  if (has('gills')) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) b.add(sph(5, 4), { p: [0.75 * L - i * 0.13, 0, side * W * 0.97], s: [0.03, H * 0.5, 0.03], color: RED, tint: 0 });
  if (has('lateral')) for (let i = 0; i < 7; i++) for (const side of [-1, 1]) b.add(sph(4, 3), { p: [(0.9 - i * 0.3) * L, 0.05, side * W * 0.96], s: 0.035, color: PALE, tint: 0.3, glow: 0.5 });
  if (has('tentacles')) for (let i = 0; i < 4; i++) b.add(tube(4, 6, 0.3), { p: [hx + 0.75, -0.15, (i - 1.5) * 0.14], dir: [-1, 0.1, 0], s: [0.035, 0.75, 0.035], color: PALE, tint: 0.7, wave: -1.2 });
  if (has('venomgland')) b.add(cone(4), { p: [-1.45 * L - 0.95, 0, 0], dir: [-1, 0.3, 0], s: [0.07, 0.5, 0.07], color: PURPLE, tint: 0, glow: 0.5, wave: 1.3 });
  if (has('ink')) b.add(sph(6, 5), { p: [-0.3, -H * 0.8, 0], s: [0.3, 0.14, 0.2], color: BLACK, tint: 0 });
  if (has('swimbladder')) b.add(sph(6, 5), { p: [0.1, H * 0.75, 0], s: [0.35, 0.12, 0.2], color: [0.9, 1, 1.1], tint: 0.3, glow: 0.15 });
  if (has('tetrapod')) for (const side of [-1, 1]) for (const fx of [0.6, -0.6]) b.add(tube(5, 1, 0.7), { p: [fx * L, -H * 0.8, side * W * 0.9], dir: [0, 1, -side * 0.7], s: [0.09, 0.5, 0.09], leg: side * (fx > 0 ? 1 : -1) });
  sharedArmour(b, has, rng, L * 1.3, H, W);
}

// ── plan 3: a sprawling land animal ──────────────────────────────────────
function buildSprawler(b, has, rng) {
  const L = rng.range(0.9, 1.2), fat = has('fat') ? 1.25 : 1, W = rng.range(0.5, 0.64) * fat, H = 0.42 * fat;
  const legLen = has('legs') ? 0.85 : 0.6, bodyY = legLen * 0.75;
  const paint = patterned(rng);
  b.add(sph(14, 9), { p: [0, bodyY, 0], s: [1.3 * L, H, W], wave: 0.35, paint });
  const hx = 1.3 * L;
  b.add(sph(9, 7), { p: [hx, bodyY + 0.05, 0], s: [0.5, 0.32, 0.4], wave: 0.35 });
  eyes(b, hx + 0.12, bodyY + 0.3, 0.28, has('eyes') ? 0.16 : 0.1);
  if (has('jaws') || has('claws')) b.add(sph(8, 5), { p: [hx + 0.42, bodyY - 0.04, 0], s: [0.3, 0.12, 0.26], color: BONE, tint: 0.5 });
  b.add(cone(6), { p: [-1.3 * L - 0.7, bodyY - 0.05, 0], dir: [-1, -0.08, 0], s: [0.26 * fat, 1.5, 0.22 * fat], wave: 1.1 });
  if (has('tailclub')) b.add(sph(7, 5), { p: [-1.3 * L - 1.45, bodyY - 0.12, 0], s: 0.26, color: BONE, tint: 0.3, wave: 1.1 });
  for (const side of [-1, 1]) for (const fx of [0.72, -0.72]) {
    const sprawl = has('legs') ? 0.35 : 0.75;
    b.add(tube(5, 2, 0.75), { p: [fx * L, bodyY * 0.5, side * (W + sprawl * 0.3)], dir: [0, 1, -side * sprawl], s: [0.11, legLen, 0.11], leg: side * (fx > 0 ? 1 : -1), color: [0.85, 0.85, 0.88] });
    if (has('claws')) b.add(cone(4), { p: [fx * L + 0.14, 0.05, side * (W + sprawl * 0.55)], dir: [1, -0.2, 0], s: [0.05, 0.24, 0.05], color: BONE, tint: 0, leg: side * (fx > 0 ? 1 : -1) });
  }
  if (has('fins')) b.add(cone(3), { p: [-0.2, bodyY + H + 0.12, 0], dir: [-0.45, 1, 0], s: [0.3, 0.4, 0.04], color: [0.82, 0.82, 0.86] });
  if (has('smell')) b.add(sph(6, 5), { p: [hx + 0.5, bodyY + 0.1, 0], s: 0.09, color: BLACK, tint: 0 });
  if (has('venomgland')) for (const side of [-1, 1]) b.add(cone(4), { p: [hx + 0.5, bodyY - 0.12, side * 0.1], dir: [0.4, -1, 0], s: [0.035, 0.22, 0.035], color: PURPLE, tint: 0, glow: 0.4 });
  sharedArmour(b, has, rng, L * 1.15, bodyY + H, W);
}

// ── plan 4: an upright beast ─────────────────────────────────────────────
function buildBeast(b, has, rng) {
  const L = rng.range(0.85, 1.15), fat = has('fat') ? 1.2 : 1, W = rng.range(0.46, 0.6) * fat, H = rng.range(0.5, 0.62) * fat;
  const legLen = has('legs') || has('endurance') ? 1.25 : 0.95, bodyY = legLen + H * 0.55;
  const paint = patterned(rng);
  b.add(sph(14, 9), { p: [0, bodyY, 0], s: [1.2 * L, H, W], paint });
  const neck = has('longneck') ? 1.3 : 0.35, headR = has('bigbrain') ? 0.5 : 0.38;
  const hx = 1.15 * L + neck * 0.45, hy = bodyY + 0.3 + neck * 0.8;
  b.add(tube(6, 1, 0.75), { p: [(1.0 * L + hx) / 2, (bodyY + 0.1 + hy) / 2, 0], dir: [hx - L, hy - bodyY - 0.1, 0], s: [0.24 * fat, Math.hypot(hx - L, hy - bodyY) + 0.1, 0.22 * fat] });
  b.add(sph(10, 7), { p: [hx, hy, 0], s: [headR * 1.1, headR, headR * 0.9] });
  b.add(cone(6), { p: [hx + headR * 1.3, hy - 0.08, 0], dir: [1, -0.15, 0], s: [headR * 0.55, headR * 1.3, headR * 0.5], color: [0.85, 0.85, 0.88] });
  eyes(b, hx + headR * 0.55, hy + headR * 0.3, headR * 0.72, has('eyes') ? 0.13 : 0.085);
  const earH = has('echo') ? 0.6 : 0.3;
  for (const side of [-1, 1]) b.add(cone(4), { p: [hx - 0.08, hy + headR * 0.85 + earH * 0.3, side * headR * 0.6], dir: [-0.1, 1, side * 0.4], s: [0.12, earH, 0.06] });
  if (has('antlers')) for (const side of [-1, 1]) {
    b.add(cone(4), { p: [hx + 0.05, hy + headR + 0.3, side * 0.2], dir: [0.1, 1, side * 0.5], s: [0.05, 0.75, 0.05], color: BONE, tint: 0 });
    b.add(cone(4), { p: [hx + 0.2, hy + headR + 0.42, side * 0.36], dir: [1, 0.6, side * 0.3], s: [0.04, 0.4, 0.04], color: BONE, tint: 0 });
    b.add(cone(4), { p: [hx + headR * 1.4, hy - 0.2, side * 0.14], dir: [1, 0.5, side * 0.2], s: [0.04, 0.36, 0.04], color: BONE, tint: 0 });
  }
  if (has('jaws') || has('omnivore')) b.add(sph(7, 5), { p: [hx + headR * 1.25, hy - 0.2, 0], s: [0.26, 0.08, 0.18], color: BONE, tint: 0.4 });
  for (const side of [-1, 1]) for (const fx of [0.75, -0.75]) {
    b.add(tube(6, 2, 0.7), { p: [fx * L, legLen * 0.5, side * W * 0.62], s: [0.14 * fat, legLen + 0.15, 0.14 * fat], leg: side * (fx > 0 ? 1 : -1), color: [0.8, 0.8, 0.84] });
    if (has('claws')) b.add(cone(4), { p: [fx * L + 0.14, 0.04, side * W * 0.62], dir: [1, -0.1, 0], s: [0.05, 0.24, 0.05], color: BONE, tint: 0, leg: side * (fx > 0 ? 1 : -1) });
  }
  b.add(cone(5), { p: [-1.2 * L - 0.5, bodyY - 0.05, 0], dir: [-1, -0.35, 0], s: [0.13, 1.1, 0.13], wave: 1 });
  if (has('tailclub')) b.add(sph(7, 5), { p: [-1.2 * L - 1.0, bodyY - 0.4, 0], s: 0.22, color: BONE, tint: 0.3, wave: 1 });
  if (has('fur')) {
    for (let i = 0; i < 7; i++) b.add(cone(4), { p: [(0.8 - i * 0.28) * L, bodyY + H * 0.9, 0], dir: [-0.6, 1, 0], s: [0.16, 0.3, 0.2], color: [1.18, 1.15, 1.1] });
    b.add(sph(8, 6), { p: [0.9 * L, bodyY + 0.2, 0], s: [0.42, 0.5, W * 1.08], color: [1.18, 1.15, 1.1] });
  }
  if (has('wings')) for (const side of [-1, 1]) {
    b.add(cone(3), { p: [0.1, bodyY + H * 0.6, side * (W + 0.9)], dir: [-0.15, 0.1, side], s: [0.75, 1.9, 0.05], color: [1.15, 1.12, 1.08], flap: 1 });
  }
  if (has('tools')) b.add(tube(5, 1, 0.9), { p: [hx + headR * 1.6, hy - 0.35, 0.2], dir: [1, 0.5, 0.2], s: [0.035, 0.8, 0.035], color: [0.5, 0.36, 0.22], tint: 0 });
  if (has('sapience')) b.add(torus(), { p: [hx, hy + headR + 0.35, 0], rot: [Math.PI / 2, 0, 0], s: [0.3, 0.3, 0.6], color: YELLOW, tint: 0, glow: 1.5 });
  sharedArmour(b, has, rng, L, bodyY + H, W);
}

const BUILDERS = [buildCell, buildColony, buildSwimmer, buildSprawler, buildBeast];
// how big one body unit is, relative to an organism's collision radius
export const PLAN_SCALE = [1.0, 0.95, 0.9, 0.8, 0.72];
// how far above its ground reference each plan floats
export const PLAN_LIFT = [0.9, 1.0, 1.1, 0.0, 0.0];

export function buildBody(sp) {
  const b = new Builder();
  const set = new Set(sp.traits);
  const rng = new Rng(sp.variant * 7 + 13);
  BUILDERS[sp.plan](b, id => set.has(id), rng);
  return b.build();
}
