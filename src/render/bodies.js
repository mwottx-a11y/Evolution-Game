// Procedural bodies. A species' shape is assembled from its kingdom, body plan,
// form family and the traits it has collected, so a new mutation is visible on
// every individual. Local space: +X is forward, +Y is up. An animal is roughly
// one unit in radius; plants and fungi are rooted at the origin and grow up.

import * as THREE from '../../vendor/three.module.min.js';
import { Rng } from '../sim/rng.js';

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Euler();
const _nm = new THREE.Matrix3();

const MAXV = 900;        // phone budget per body: parts past it are dropped, so add decorations last
// The body shader only sways along z, scaled by a swimmer's "tail" factor of x
// (0 beyond x = 0.7). Rooted bodies bake the inverse of that factor into their
// sway so a crown moves evenly, fading out over x 0.2..0.7. Set false if the
// shader ever gets its own rooted sway.
const SWAY_FIX = true;

const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };
const sph = (ws = 10, hs = 7) => geo('s' + ws + '_' + hs, () => new THREE.SphereGeometry(1, ws, hs));
const dome = (ws = 12, hs = 5) => geo('d' + ws + '_' + hs, () => new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, Math.PI / 2));
const cone = (seg = 6) => geo('c' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1));
// a ring of seg vertices joined to one shared point: a spike (point up, faces out) or a cup (point down, faces up)
const fan = (seg, cup) => {
  const pos = [], nor = [], idx = [], y = cup ? 0.5 : -0.5, k = cup ? -0.5 : 1;
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), l = Math.hypot(k, 1); pos.push(x, y, z); nor.push(x * k / l, 1 / l, z * k / l); idx.push(i, (i + 1) % seg, seg); }
  pos.push(0, -y, 0); nor.push(0, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};
const spike = (seg = 4, hseg = 1) => geo('k' + seg + '_' + hseg, () => (hseg > 1 ? new THREE.ConeGeometry(1, 1, seg, hseg, true) : fan(seg, false)));   // open cone: cheap thorns, hairs, veils
const cup = (seg = 5) => geo('u' + seg, () => fan(seg, true));
// a six-vertex bead for specks, spots and lights
const dot = () => geo('dot', () => {
  const pos = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], idx = [];
  for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5]) { if ((x + y + z) % 2) idx.push(x, z, y); else idx.push(x, y, z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
});
const tube = (seg = 5, hseg = 1, taper = 0.4, open = false) => geo('t' + seg + '_' + hseg + '_' + taper + open, () => new THREE.CylinderGeometry(taper, 1, 1, seg, hseg, open));
const torus = () => geo('torus', () => new THREE.TorusGeometry(1, 0.09, 4, 14));
const hoop = () => geo('hoop', () => new THREE.TorusGeometry(1, 0.07, 3, 10));
// a flat two-sided leaf along +Y (base 0, tip 1), half-width 1 along X, arching toward +Z by `bend`.
// kind: 0 leaf, 1 ribbon, 2 wedge / paddle, 3 pinnate (saw-edged frond)
const blade = (hseg = 3, bend = 0, kind = 0) => geo('b' + hseg + '_' + bend + '_' + kind, () => {
  const pos = [], nor = [], idx = [], n = hseg + 1;
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
    const t = i / hseg, sg = f ? -1 : 1, nl = Math.hypot(2 * bend * t, 1);
    const w = kind === 1 ? (0.55 + 0.45 * Math.min(1, t * 3)) * (1 - t * t * t * t)
      : kind === 2 ? 0.15 + 0.85 * Math.sin(t * 1.95)
      : kind === 3 ? (i % 2 ? 1 : 0.5) * Math.sin(Math.PI * (0.1 + 0.9 * t))
      : 0.1 * (1 - t) + Math.sin(Math.PI * Math.pow(t, 0.8));
    for (const e of [-1, 1]) { pos.push(e * Math.max(w, 0.001), t, bend * t * t); nor.push(0, -2 * bend * t * sg / nl, sg / nl); }
  }
  for (let f = 0; f < 2; f++) for (let i = 0; i < hseg; i++) {
    const a = f * n * 2 + i * 2;
    if (f) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
});

class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.props = []; this.anim = []; this.idx = []; this.count = 0; this.H = 1; }

  // o: {p, s, dir, lean, rot, color, tint, glow, wave, sway, pulse, flap, leg, paint}
  // lean: [azimuth, tilt from vertical, twist, roll] keeps local X level, so flat parts face up.
  // sway: a wave weighted by height (0 at the ground, full at this.H) for rooted bodies.
  add(g, o) {
    const pa = g.attributes.position, na = g.attributes.normal;
    if (this.count + pa.count > MAXV) return;
    const p = o.p || [0, 0, 0];
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    if (o.dir) { _v.set(o.dir[0], o.dir[1], o.dir[2]).normalize(); _q.setFromUnitVectors(UP, _v); }
    else if (o.lean) { const l = o.lean; _e.set(l[1], Math.PI / 2 - l[0], l[3] || 0, 'YXZ'); _q.setFromEuler(_e); if (l[2]) _q.multiply(_q2.setFromAxisAngle(UP, l[2])); }
    else if (o.rot) { _e.set(o.rot[0], o.rot[1], o.rot[2], 'XYZ'); _q.setFromEuler(_e); }
    else _q.identity();
    _m.compose(_p.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
    _nm.getNormalMatrix(_m);
    const color = o.color || [1, 1, 1];
    const tint = o.tint === undefined ? 1 : o.tint, glow = o.glow || 0;
    const wave = o.wave || 0, pulse = o.flap ? -o.flap : (o.pulse || 0), leg = o.leg || 0, sway = o.sway || 0;
    const base = this.count;
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i);
      let c = color;
      if (o.paint) c = o.paint(_v.x, _v.y, _v.z, color);
      _v.applyMatrix4(_m);
      _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
      let w = wave;
      if (sway) { const t = Math.min(1.3, Math.max(0, _v.y / this.H)); w = sway * t * Math.sqrt(t) * (SWAY_FIX ? 0.35 / Math.max(0.25, 0.35 - _v.x * 0.5) : 1); }
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(c[0], c[1], c[2]);
      this.props.push(tint, glow);
      this.anim.push(w, pulse, leg);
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
const LEAF = [0.88, 1.06, 0.8], BARK = [0.46, 0.33, 0.2], CHALK = [1.02, 1, 0.94], STEMF = [1.02, 0.97, 0.86], WOOD = { color: [0.36, 0.26, 0.17], tint: 0.06 };

const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hsv = (h, s, v) => { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; };
// unit vector for an azimuth around Y, a tilt away from vertical and an in-plane roll (matches Builder `lean`)
const pol = (az, tilt, roll = 0) => {
  const cr = Math.cos(roll), sr = Math.sin(roll), st = Math.sin(tilt), ca = Math.cos(az), sa = Math.sin(az);
  return [cr * st * ca - sr * sa, cr * Math.cos(tilt), cr * st * sa + sr * ca];
};
const off = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const under = (x, y, z, c) => (y < -0.25 ? mul(c, 0.68) : y > 0.6 ? mul(c, 1.12) : c);   // shaded belly, lit top
const facets = n => (x, y, z, c) => (Math.round(Math.atan2(z, x) * n / 6.2832 + n) % 2 ? mul(c, 0.74) : c);   // ribs around Y
const pits = (n, rows) => (x, y, z, c) => ((Math.round(Math.atan2(z, x) * n / 6.2832 + n) + Math.round(Math.acos(Math.max(-1, Math.min(1, y))) * rows / Math.PI)) % 2 ? mul(c, 0.55) : c);   // checker on a sph(n, rows)

function ring(n, fn, phase = 0) { for (let i = 0; i < n; i++) { const a = phase + (i / n) * Math.PI * 2; fn(Math.cos(a), Math.sin(a), i, a); } }

// a limb standing on `base`, leaning by azimuth/tilt; r is a radius or [width, thickness]. Returns its tip.
function limb(b, g, base, az, tilt, len, r, o) {
  const d = pol(az, tilt), flat = typeof r !== 'number';
  b.add(g, { ...o, p: off(base, d, len / 2), lean: [az, tilt, 0], s: [flat ? r[0] : r, len, flat ? r[1] : r] });
  return off(base, d, len);
}
// a blade rooted at `base`; returns a point near its tip
function leaf(b, g, base, az, tilt, len, w, o, twist = 0, roll = 0) {
  b.add(g, { ...o, p: base, lean: [az, tilt, twist, roll], s: [w, len, len] });
  return off(base, pol(az, tilt, roll), len * 0.85);
}
// dichotomous branching: every limb forks in two until depth runs out
function fork(b, rng, g, base, az, tilt, len, r, depth, o, tipFn, knots, each, sp = 0.5) {
  const tip = limb(b, g, base, az, tilt, len, r, o), flat = typeof r !== 'number';
  if (each) each(base, tip, az, tilt, len);
  if (depth <= 0) { if (tipFn) tipFn(tip); return; }
  if (knots) knots.push([tip[0], tip[1], tip[2], flat ? r[0] : r]);
  for (const sd of [-1, 1]) fork(b, rng, g, tip, az + sd * rng.range(0.8, 1.6), Math.min(1.3, tilt * 0.55 + rng.range(sp * 0.4, sp)), len * rng.range(0.66, 0.82), flat ? [r[0] * 0.78, r[1] * 0.78] : r * 0.78, depth - 1, o, tipFn, knots, each, sp);
}

function eyes(b, x, y, z, r) {
  for (const side of [-1, 1]) {
    b.add(r > 0.14 ? sph(6, 4) : sph(5, 3), { p: [x, y, z * side], s: r, color: WHITE, tint: 0 });
    b.add(sph(4, 2), { p: [x + r * 0.55, y + r * 0.1, z * side + side * r * 0.25], s: r * 0.55, color: BLACK, tint: 0 });
  }
}

// ── plan 0: a single cell ────────────────────────────────────────────────
// forms: 0 ovoid, 1 rod, 2 comma / spiral, 3 amoeba, 4 diatom, 5 spiky star
function buildCell(b, has, rng, form, acc) {
  let L = rng.range(0.85, 1.25), W = rng.range(0.7, 1.0), top = 0.36, cz = () => 0;
  const shade = (x, y, z, c) => (y < -0.2 ? [c[0] * 0.75, c[1] * 0.75, c[2] * 0.78] : c);
  const A = { color: acc, tint: 0.2 };
  if (form === 1) {
    L = rng.range(1.35, 1.8); W = rng.range(0.34, 0.5); top = 0.3;
    const m = L - W;
    b.add(tube(8, 1, 1, true), { dir: [1, 0, 0], s: [0.42, m * 2, W], pulse: 1 });
    for (const e of [-1, 1]) b.add(sph(10, 6), { p: [e * m, 0, 0], s: [W, 0.42, W], pulse: 1, paint: shade });
    b.add(hoop(), { p: [rng.range(-0.25, 0.25), 0, 0], rot: [0, Math.PI / 2, 0], s: [W * 1.02, 0.43, 1], ...A });
  } else if (form === 2) {
    L = rng.range(1.15, 1.5); W = rng.range(0.36, 0.5); top = 0.3;
    const k = rng.range(0.45, 0.85) * (rng.chance(0.5) ? 1 : -1), spiral = rng.chance(0.4);
    cz = u => (spiral ? k * 0.55 * Math.sin(u * 4.2) : k * (u * u - 0.35));
    for (let i = 0; i < 6; i++) { const u = 0.84 - i * 0.34; b.add(sph(7, 4), { p: [u * L, 0, cz(u)], s: [L * 0.3, 0.42 * (1 - i * 0.05), W * (1 - i * 0.07)], pulse: 1, paint: shade }); }
  } else if (form === 3) {
    L = W = rng.range(0.8, 0.95); top = 0.33;
    b.add(sph(12, 7), { s: [L, 0.42, W], pulse: 1.5, paint: shade });
    ring(4 + rng.int(3), (c, s, i, a) => {
      const ll = rng.range(0.35, 0.85), a2 = a + rng.range(-0.3, 0.3);
      b.add(sph(7, 4), { p: [Math.cos(a2) * (L * 0.75 + ll * 0.4), -0.03, Math.sin(a2) * (W * 0.75 + ll * 0.4)], rot: [0, -a2, 0], s: [0.22 + ll * 0.6, 0.3, rng.range(0.22, 0.36)], pulse: 2.5 });
    }, rng.range(0, 6.28));
  } else if (form === 4) {
    const R = rng.range(0.95, 1.15), k = rng.chance(0.4) ? rng.range(1.3, 1.6) : 1;
    L = R * k * 0.9; W = R / k * 0.9; top = 0.2;
    b.add(tube(12, 1, 1), { s: [R * k, 0.32, R / k], pulse: 0.6, paint: (x, y, z, c) => (y > 0 ? c : mul(c, 0.7)) });
    ring(k > 1 ? 8 : 10, (c, s) => { const rx = c * R * k, rz = s * R / k; b.add(spike(3), { p: [rx * 0.56, 0.17, rz * 0.56], dir: [rx, 0.02, rz], s: [0.05, Math.hypot(rx, rz) * 0.72, 0.05], ...A }); }, 0.3);
    b.add(sph(8, 4), { p: [0, 0.16, 0], s: [0.3 * k, 0.07, 0.3 / k], ...A });
  } else if (form === 5) {
    L = W = rng.range(0.62, 0.72); top = 0.38;
    b.add(sph(10, 7), { s: [L, 0.52, W], pulse: 1, paint: shade });
    ring(6 + rng.int(4), (c, s) => { const ll = rng.range(0.6, 1.05); b.add(cone(5), { p: [c * (L * 0.8 + ll / 2), 0, s * (W * 0.8 + ll / 2)], dir: [c, 0, s], s: [0.2, ll, 0.16] }); }, rng.range(0, 1));
    ring(4, (c, s) => b.add(spike(4), { p: [c * 0.48, 0.5, s * 0.48], dir: [c, 1.1, s], s: [0.11, 0.6, 0.11], ...A }), 0.4);
  } else {
    b.add(sph(12, 8), { s: [L, 0.5, W], pulse: 1, paint: shade });
    if (rng.chance(0.6)) b.add(sph(8, 5), { p: [-L * 0.55, 0.08, 0], s: [L * 0.5, 0.42, W * 0.8], ...A, pulse: 1 });
  }
  const at = (u, v, y = top) => [u * L, y, v * W + cz(u)];
  for (let i = 0; i < 3; i++) b.add(dot(), { p: at(rng.range(-0.65, 0.65), rng.range(-0.5, 0.5), top - 0.02), s: rng.range(0.07, 0.11), ...A, glow: 0.12 });
  const nuc = has('nucleus') ? 0.36 : 0.25;
  b.add(sph(6, 4), { p: at(0.05, 0, top + 0.02), s: [nuc, nuc * 0.6, Math.min(nuc, W * 0.62)], color: [0.3, 0.26, 0.42], tint: 0.45 });
  if (has('nucleus')) b.add(sph(5, 3), { p: at(0.1, 0.05, top + 0.16), s: 0.11, color: [0.15, 0.12, 0.25], tint: 0.2 });
  if (has('capsule')) b.add(sph(8, 2), { p: [0, -0.12, 0], s: [L * 1.32, 0.16, W * 1.3 + Math.abs(cz(1))], color: [0.85, 0.95, 1.1], tint: 0.45, glow: 0.12 });
  if (has('cellwall')) b.add(torus(), { rot: [Math.PI / 2, 0, 0], s: [L * 1.0, W * 1.0 + Math.abs(cz(1)) * 0.6, 1.6], color: DARK });
  if (has('flagellum')) b.add(tube(4, 6, 0.25, true), { p: [-L - 0.95, 0, cz(-1)], dir: [1, 0, 0], s: [0.055, 2.0, 0.055], color: PALE, tint: 0.7, wave: 2.2 });
  if (has('cilia')) ring(12, (c, s) => b.add(spike(3), { p: [c * L * 1.02, 0, s * W * 1.02 + cz(c)], dir: [c, 0.15, s], s: [0.035, 0.36, 0.035], color: PALE, tint: 0.7, pulse: 2 }));
  if (has('pili')) ring(9, (c, s) => b.add(spike(3), { p: [c * L * 1.1, 0.05, s * W * 1.1 + cz(c)], dir: [c, 0.1, s], s: [0.06, 0.6, 0.06], color: DARK }), 0.3);
  if (has('chloroplast')) for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(0.35, 0.65); b.add(dot(), { p: at(Math.cos(a) * r, Math.sin(a) * r), s: [0.19, 0.09, 0.13], color: GREEN, tint: 0, glow: 0.15 }); }
  if (has('chemoenzyme')) for (let i = 0; i < 5; i++) { const a = rng.range(0, 6.28), r = rng.range(0.3, 0.7); b.add(dot(), { p: at(Math.cos(a) * r, Math.sin(a) * r), s: 0.1, color: ORANGE, tint: 0, glow: 0.7 }); }
  if (has('eyespot')) b.add(sph(4, 2), { p: at(0.72, 0.2, top - 0.06), s: 0.12, color: RED, tint: 0, glow: 0.3 });
  if (has('toxin')) for (let i = 0; i < 3; i++) b.add(dot(), { p: at(rng.range(-0.5, 0.3), rng.range(-0.5, 0.5), top + 0.01), s: 0.11, color: PURPLE, tint: 0, glow: 0.45 });
  if (has('phago')) for (const side of [-1, 1]) b.add(sph(6, 3), { p: [L * 0.92, 0, side * Math.min(0.34, W * 0.8) + cz(1)], s: [0.42, 0.3, 0.26], pulse: 2 });
  if (has('endospore')) b.add(sph(4, 2), { p: at(-0.35, 0.12), s: [0.24, 0.14, 0.18], color: [0.45, 0.33, 0.2], tint: 0 });
  if (has('mitochondria')) for (const side of [-1, 1]) b.add(dot(), { p: at(-0.1, side * 0.42, top + 0.02), s: [0.22, 0.08, 0.1], color: PINK, tint: 0 });
  if (has('vacuole')) for (let i = 0; i < 3; i++) b.add(dot(), { p: at(rng.range(-0.6, 0.5), rng.range(-0.5, 0.5), top - 0.02), s: 0.14, color: [0.9, 1, 1.1], tint: 0.2, glow: 0.2 });
  if (has('quorum')) ring(6, (c, s) => b.add(dot(), { p: at(c * 0.8, s * 0.8, top - 0.06), s: 0.06, color: YELLOW, tint: 0, glow: 0.9 }));
}

// ── plan 1: a colony ─────────────────────────────────────────────────────
// forms: 0 ball, 1 chain, 2 flat raft, 3 branching tuft, 4 bell / medusa, 5 vase / sponge
function buildColony(b, has, rng, form, acc) {
  const cells = [], cell = (x, y, z, r) => cells.push([x, y, z, r]);
  const tall = has('bell'), A = { color: acc, tint: 0.2 };
  let RX = 1.15, RZ = 1.15, top = 0.46, flat = 0.78;
  if (form === 1) {
    const n = 5 + rng.int(3), ph = rng.range(0, 6.28), amp = rng.range(0.12, 0.42);
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; cell(-u * 0.27 * n, 0, Math.sin(u * 2.6 + ph) * amp, rng.range(0.3, 0.42)); }
    RX = 0.27 * n + 0.4; RZ = 0.5 + amp; top = 0.34;
  } else if (form === 2) {
    flat = 0.42; top = 0.24; RX = RZ = 1.4;
    cell(0, 0, 0, 0.44);
    ring(6, (c, s) => cell(c * 0.66, 0, s * 0.66, rng.range(0.34, 0.42)), rng.range(0, 1));
    ring(2 + rng.int(2), (c, s) => cell(c * 1.22, 0, s * 1.22, 0.32), rng.range(0, 6));
  } else if (form === 3) {
    b.add(sph(8, 5), { s: [0.4, 0.36, 0.4], pulse: 1 });
    const br = 3 + rng.int(2);
    ring(br, (c, s) => { const up = rng.range(0.25, 0.6); for (let j = 0; j < (br === 3 ? 3 : 2); j++) { const d = 0.5 + j * 0.42; cell(c * d * 0.85, up * d, s * d * 0.85, 0.36 - j * 0.07); } }, rng.range(0, 6));
    RX = RZ = 1.3; top = 0.7;
  } else if (form === 4) {
    const bh = (tall ? 1.05 : 0.72) * rng.range(0.85, 1.15);
    b.add(dome(12, 5), { p: [0, -0.05, 0], s: [0.98, bh, 0.98], color: [1.1, 1.1, 1.15], tint: 0.85, pulse: 2.5, paint: facets(12) });
    b.add(sph(8, 5), { p: [0, 0.05, 0], s: [0.5, 0.3, 0.5], ...A, pulse: 2 });
    ring(7 + rng.int(3), (c, s) => cell(c * 0.86, -0.08, s * 0.86, 0.2));
    ring(4, (c, s) => b.add(spike(4), { p: [c * 0.25, -0.5, s * 0.25], dir: [c * 0.3, 1, s * 0.3], s: [0.1, 0.9, 0.1], color: PALE, tint: 0.7, wave: 1.2 }));
    top = bh - 0.1; RX = RZ = 1.0;
  } else if (form === 5) {
    const h = rng.range(1.1, 1.5), r = rng.range(0.36, 0.48);
    b.add(tube(8, 2, 1.4), { p: [0, h / 2 - 0.4, 0], s: [r, h, r], pulse: 0.8, paint: facets(8) });
    b.add(sph(8, 3), { p: [0, h - 0.4, 0], s: [r * 1.15, 0.05, r * 1.15], color: [0.2, 0.16, 0.22], tint: 0.3 });
    ring(5, (c, s) => cell(c * r * 1.45, h - 0.5, s * r * 1.45, 0.2));
    ring(4, (c, s) => cell(c * r * 1.25, -0.3, s * r * 1.25, 0.3), 0.5);
    top = h - 0.34; RX = RZ = 0.9;
  } else {
    b.add(sph(10, 7), { s: [0.66, 0.5, 0.66], pulse: 1 });
    ring(5 + rng.int(4), (c, s) => cell(c * 0.62, -0.02, s * 0.62, rng.range(0.42, 0.56)), rng.range(0, 1));
  }
  const many = cells.length > 6;
  cells.forEach(([x, y, z, r], i) => {
    const d = Math.hypot(x, z), c = d > 0.01 ? x / d : 0, s = d > 0.01 ? z / d : 1, h = r * flat;
    b.add(r < 0.25 ? sph(5, 3) : many ? sph(6, 4) : sph(7, 5), { p: [x, y, z], s: [r, h, r], color: has('specialised') && i % 2 ? [0.72, 0.72, 0.8] : [1, 1, 1], pulse: 1.5 });
    if (many && i % 2) return;
    b.add(dot(), { p: [x, y + h * 0.9, z], s: r * 0.24, color: mul(acc, 0.75), tint: 0.3 });
    if (has('chloroplast') || has('symbiont')) b.add(dot(), { p: [x + c * r * 0.5, y + h * 0.75, z + s * r * 0.5], s: [0.14, 0.07, 0.11], color: has('symbiont') ? [0.75, 0.8, 0.25] : GREEN, tint: 0, glow: 0.2 });
    if (has('biolum')) b.add(dot(), { p: [x + c * r * 1.05, y + 0.12, z + s * r * 1.05], s: 0.085, color: CYAN, tint: 0, glow: 1.4 });
    if (has('chemoenzyme')) b.add(dot(), { p: [x - c * r * 0.45, y + h * 0.85, z - s * r * 0.45], s: 0.08, color: ORANGE, tint: 0, glow: 0.7 });
  });
  if (tall && form !== 4) b.add(dome(12, 5), { p: [0, 0.12, 0], s: [RX * 0.92, 0.8, RZ * 0.92], color: [1.15, 1.15, 1.2], tint: 0.8, pulse: 2.5 });
  if (has('gut')) b.add(sph(6, 3), { p: [0, tall && form !== 4 ? 0.9 : top, 0], s: [0.26, 0.12, 0.26], color: [0.45, 0.25, 0.3], tint: 0.3 });
  if (has('mucus') || has('capsule')) b.add(sph(8, 2), { p: [0, -0.2, 0], s: [RX * 1.18, 0.14, RZ * 1.18], color: [0.85, 0.95, 1.1], tint: 0.45, glow: 0.1 });
  if (has('nervenet')) b.add(hoop(), { p: [0, top * 0.65, 0], rot: [Math.PI / 2, 0, 0], s: [RX * 0.63, RZ * 0.63, 0.7], color: YELLOW, tint: 0, glow: 0.9 });
  if (has('tentacles')) {
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const z = (i / (n - 1) - 0.5) * RZ * 1.13, len = rng.range(1.3, 2.0);
      b.add(tube(3, 4, 0.3, true), { p: [-RX * 0.6 - len / 2, -0.1, z], dir: [1, 0, 0], s: [0.06, len, 0.06], tint: 0.8, color: PALE, wave: 1.6 });
      if (has('stingers')) b.add(dot(), { p: [-RX * 0.6 - len, -0.1, z], s: 0.095, color: [1, 0.4, 0.8], tint: 0, glow: 1.2, wave: 1.6 });
    }
  }
  if (has('flagellum') && !has('tentacles')) for (const z of [-0.26, 0.26]) b.add(tube(3, 6, 0.25, true), { p: [-RX * 0.75 - 0.85, 0, z * RZ], dir: [1, 0, 0], s: [0.05, 1.7, 0.05], color: PALE, tint: 0.7, wave: 2.2 });
  if (has('filter')) ring(7, (c, s) => b.add(spike(3), { p: [RX * 0.43 + c * 0.25, top + 0.04, s * RZ * 0.43], dir: [0.5 + c * 0.4, 1, s * 0.8], s: [0.03, 0.55, 0.03], color: PINK, tint: 0.3, pulse: 2 }));
  if (has('spicules') || has('pili')) ring(9, (c, s) => b.add(spike(3), { p: [c * RX, 0.05, s * RZ], dir: [c, 0.25, s], s: [0.045, 0.75, 0.045], color: BONE, tint: 0.2 }), 0.2);
  if (has('holdfast')) { b.add(tube(5, 1, 0.5, true), { p: [0, -0.75, 0], s: [0.22, 0.9, 0.22], color: DARK }); b.add(sph(6, 3), { p: [0, -1.15, 0], s: [0.6, 0.12, 0.6], color: DARK }); }
  if (has('jet')) b.add(cone(6), { p: [-RX * 0.83, 0, 0], dir: [1, 0, 0], s: [0.42, 0.6, 0.42], color: DARK, pulse: 3 });
  if (has('budding')) b.add(sph(6, 4), { p: [0.2, 0.25, RZ * 0.83], s: 0.26, pulse: 2 });
  if (has('eyespot')) b.add(sph(4, 2), { p: [RX * 0.6, top * 0.8, 0], s: 0.11, color: RED, tint: 0, glow: 0.3 });
  if (has('toxin')) ring(4, (c, s) => b.add(dot(), { p: [c * 0.35, top + 0.04, s * 0.35], s: 0.09, color: PURPLE, tint: 0, glow: 0.5 }));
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
  if (has('shell')) for (let i = 0; i < 4; i++) { const x = (0.55 - i * 0.42) * L; b.add(dome(6, 2), { p: [x, topY - 0.22, 0], s: [0.5 * L, 0.36, width * 1.12], color: [0.62, 0.6, 0.56], tint: 0.85 }); }
  if (has('sail')) b.add(sph(8, 3), { p: [0, topY + 0.1, 0], s: [0.85 * L, 0.85, 0.045], color: [1.2, 0.8, 0.7], tint: 0.75 });
  if (has('plates')) for (let i = 0; i < 5; i++) b.add(spike(4), { p: [(0.7 - i * 0.36) * L, topY + 0.2, 0], s: [0.26, 0.5, 0.06], color: [0.7, 0.62, 0.5], tint: 0.6 });
  if (has('spines') || has('spicules')) for (let i = 0; i < 6; i++) b.add(spike(3), { p: [(0.7 - i * 0.3) * L, topY + 0.12, 0], dir: [-0.35, 1, 0], s: [0.07, 0.55, 0.07], color: BONE, tint: 0.15 });
  if (has('scales')) for (let i = 0; i < 8; i++) b.add(spike(3), { p: [(0.9 - i * 0.26) * L, topY + 0.02, 0], s: [0.1, 0.18, 0.1], color: DARK });
  if (has('poisonskin')) for (let i = 0; i < 7; i++) b.add(dot(), { p: [rng.range(-0.9, 0.9) * L, topY - 0.05, rng.range(-0.5, 0.5) * width], s: [0.16, 0.05, 0.14], color: rng.chance(0.5) ? YELLOW : RED, tint: 0, glow: 0.25 });
  if (has('electric')) for (let i = 0; i < 4; i++) for (const side of [-1, 1]) b.add(dot(), { p: [(0.5 - i * 0.35) * L, topY - 0.3, side * width * 0.92], s: [0.13, 0.06, 0.05], color: YELLOW, tint: 0, glow: 1.3 });
  if (has('biolum')) for (let i = 0; i < 5; i++) for (const side of [-1, 1]) b.add(dot(), { p: [(0.8 - i * 0.4) * L, topY - 0.42, side * width * 0.85], s: 0.07, color: CYAN, tint: 0, glow: 1.4 });
}

// ── plan 2: a swimming animal ────────────────────────────────────────────
// forms: 0 torpedo fish, 1 flat ray, 2 eel, 3 trilobite, 4 nautiloid, 5 tall-finned angelfish
function buildSwimmer(b, has, rng, form, acc) {
  let L = rng.range(0.8, 1.3), H = rng.range(0.42, 0.7), W = rng.range(0.46, 0.72);
  const paint = patterned(has('chromato') ? new Rng(rng.int(9999) | 1) : rng);
  const fins = has('fins'), A = { color: acc, tint: 0.22 }, FIN = { color: mixc(acc, [0.9, 0.9, 0.95], 0.4), tint: 0.45 };
  let hx, hy = 0.02, fx, tx, ex, ey, ez, er = 0.12, topY, AW, AL, tail = 1;
  if (form === 1) {
    H = rng.range(0.2, 0.3); W = rng.range(0.55, 0.7); L = rng.range(0.85, 1.15);
    const span = rng.range(1.1, 1.6);
    b.add(sph(12, 7), { s: [1.25 * L, H, W], wave: 0.6, paint });
    for (const side of [-1, 1]) {
      b.add(cone(3), { p: [0.05 * L, 0, side * (W * 0.7 + span / 2)], dir: [-0.3, 0, side], s: [0.95 * L, span, 0.07], flap: 0.7 });
      for (let i = 0; i < 2; i++) b.add(dot(), { p: [(0.25 - i * 0.5) * L, 0.07, side * (W * 0.75 + span * (0.22 + i * 0.1))], s: [0.18, 0.035, 0.15], ...A, flap: 0.7 });
    }
    hx = 1.05 * L; fx = hx + 0.35;
    b.add(sph(8, 5), { p: [hx, 0.03, 0], s: [0.4, H * 1.1, W * 0.6] });
    for (const side of [-1, 1]) b.add(cone(4), { p: [hx + 0.36, 0, side * W * 0.42], dir: [1, 0, side * 0.2], s: [0.08, 0.42, 0.05], ...FIN });
    b.add(tube(4, 5, 0.2, true), { p: [-1.25 * L - 0.8, 0, 0], dir: [-1, 0, 0], s: [0.06, 1.7, 0.06], wave: 1.5 });
    ex = hx + 0.05; ey = H; ez = W * 0.42; tx = -1.25 * L; tail = 0; topY = H; AW = W; AL = L * 1.1;
  } else if (form === 2) {
    L = rng.range(1.5, 1.95); H = W = rng.range(0.26, 0.36);
    const band = rng.chance(0.6);
    for (let i = 0; i < 7; i++) b.add(sph(6, 4), { p: [L * (0.8 - i * 0.29), 0, 0], s: [L * 0.2, H * (1 - i * 0.08), W * (1 - i * 0.08) * 1.05], wave: 1 + i * 0.12, ...(band && i % 2 ? { color: acc, tint: 0.45 } : {}) });
    hx = L * 0.95; fx = hx + 0.38;
    b.add(sph(7, 5), { p: [hx, 0.02, 0], s: [0.42, H * 1.1, W * 1.15], wave: 1 });
    b.add(sph(8, 2), { p: [-0.1 * L, H * 0.95, 0], s: [L * 0.95, 0.2, 0.03], ...FIN, wave: 1.4 });
    ex = hx + 0.15; ey = H * 0.6; ez = W * 0.75; er = 0.1; tx = -L * 1.02; tail = 0.5; topY = H; AW = W; AL = L;
  } else if (form === 3) {
    L = rng.range(0.95, 1.25); W = rng.range(0.62, 0.82); H = rng.range(0.26, 0.34);
    const n = 5 + rng.int(2), seg = 1.25 * L / n;
    b.add(dome(10, 4), { p: [0.7 * L, -0.08, 0], s: [0.6 * L, H * 1.25, W], paint });
    for (let i = 0; i < n; i++) b.add(sph(6, 3), { p: [0.35 * L - i * seg, -0.02, 0], s: [seg * 0.62, H, W * (0.96 - i * 0.55 / n)], wave: 0.25 + i * 0.1, color: i % 2 ? [0.8, 0.8, 0.85] : [1, 1, 1] });
    b.add(dome(8, 3), { p: [0.35 * L - n * seg, -0.08, 0], s: [seg * 1.3, H * 0.9, W * 0.42], wave: 0.9 });
    b.add(sph(8, 4), { p: [-0.2 * L, H * 0.75, 0], s: [L * 0.85, H * 0.5, W * 0.26], color: acc, tint: 0.3, wave: 0.4 });
    for (const side of [-1, 1]) {
      b.add(spike(4), { p: [0.25 * L, -0.05, side * W * 0.98], dir: [-1, 0, side * 0.15], s: [0.07, 0.75, 0.05] });
      b.add(spike(3), { p: [1.3 * L + 0.25, 0, side * 0.22], dir: [1, 0.15, side * 0.5], s: [0.022, 0.7, 0.022], color: PALE, tint: 0.5 });
      for (let i = 0; i < 4; i++) b.add(spike(3), { p: [(0.3 - i * 0.3) * L, -H * 0.9, side * W * 0.6], dir: [0, -1, side * 0.7], s: [0.035, 0.4, 0.035], color: DARK, leg: side * (i % 2 ? 0.5 : -0.5) });
    }
    hx = 0.95 * L; fx = 1.3 * L; ex = 0.9 * L; ey = H * 0.95; ez = W * 0.45; tx = 0.35 * L - (n + 1) * seg; tail = 0; topY = H * 1.05; AW = W; AL = L;
  } else if (form === 4) {
    L = rng.range(0.8, 1.05); W = rng.range(0.36, 0.48);
    const R = rng.range(0.78, 0.98), k = 3 + rng.int(4), stripe = mixc(acc, [0.4, 0.3, 0.25], 0.3);
    b.add(sph(12, 8), { p: [-0.3 * L, 0.22, 0], s: [R, R * 0.95, W], color: [1, 0.96, 0.88], tint: 0.2, wave: 0.25, paint: (x, y, z, c) => (Math.sin(Math.atan2(y, x) * k + Math.hypot(x, y) * 3) > 0.1 ? stripe : c) });
    for (const side of [-1, 1]) b.add(sph(6, 4), { p: [-0.3 * L, 0.26, side * W * 0.92], s: [R * 0.32, R * 0.32, 0.08], ...A });
    hx = -0.3 * L + R * 0.95; hy = -0.15; fx = hx + 0.45; H = 0.4;
    b.add(sph(8, 5), { p: [hx, hy, 0], s: [0.5, 0.36, W * 0.85] });
    for (let i = 0; i < 6; i++) b.add(tube(3, 2, 0.3, true), { p: [hx + 0.72, hy - 0.08 + (i % 2) * 0.1, (i - 2.5) * 0.09], dir: [1, -0.12 + (i % 2) * 0.1, (i - 2.5) * 0.12], s: [0.05, 0.7, 0.05], color: PALE, tint: 0.7 });
    b.add(cone(5), { p: [hx - 0.25, hy - 0.34, 0], dir: [-0.6, -1, 0], s: [0.13, 0.3, 0.13], color: DARK });
    ex = hx + 0.12; ey = hy + 0.2; ez = W * 0.8; tx = -0.3 * L - R; tail = 0; topY = 0.22 + R * 0.95; AW = W; AL = L * 0.8;
  } else if (form === 5) {
    L = rng.range(0.7, 0.9); H = rng.range(0.82, 1.05); W = rng.range(0.22, 0.32);
    b.add(sph(12, 8), { s: [1.1 * L, H, W], wave: 0.8, paint });
    for (const u of [0.45, -0.1, -0.6]) b.add(sph(6, 5), { p: [u * 1.1 * L, 0, 0], s: [0.08, H * Math.sqrt(1 - u * u) * 1.01, W * Math.sqrt(1 - u * u) * 1.08], ...A, wave: 0.8 });
    hx = 0.95 * L; fx = hx + 0.4;
    b.add(cone(6), { p: [hx + 0.1, -0.05, 0], dir: [1, -0.1, 0], s: [H * 0.45, 0.6, W * 0.85] });
    b.add(cone(3), { p: [-0.25 * L, H + 0.45, 0], dir: [-0.6, 1, 0], s: [0.42, 1.3, 0.04], ...FIN, wave: 1 });
    b.add(cone(3), { p: [-0.25 * L, -H - 0.4, 0], dir: [-0.6, -1, 0], s: [0.38, 1.15, 0.04], ...FIN, wave: 1 });
    for (const side of [-1, 1]) b.add(spike(3), { p: [0.3 * L, -H - 0.3, side * 0.1], dir: [-0.4, -1, 0], s: [0.03, 0.9, 0.03], ...FIN });
    ex = hx - 0.05; ey = H * 0.3; ez = W * 0.85; tx = -1.1 * L; topY = H; AW = W; AL = L;
  } else {
    b.add(sph(12, 8), { s: [1.45 * L, H, W], wave: 1, paint });
    hx = 1.15 * L; fx = hx + 0.5;
    b.add(sph(8, 5), { p: [hx, 0.02, 0], s: [0.52, H * 0.85, W * 0.85], wave: 1 });
    const mark = rng.int(3);
    if (mark === 0) for (const side of [-1, 1]) b.add(sph(6, 4), { p: [-0.1 * L, 0.04, side * W * 0.94], s: [L * 0.95, H * 0.16, 0.06], ...A, wave: 1 });
    else if (mark === 1) for (let i = 0; i < 3; i++) b.add(sph(6, 4), { p: [(0.55 - i * 0.6) * L, H * 0.86, 0], s: [0.22 * L, 0.08, W * 0.55], ...A, wave: 1 });
    ex = hx + 0.2; ey = H * 0.42; ez = W * 0.62; tx = -1.45 * L; topY = H; AW = W; AL = L * 1.3;
  }
  eyes(b, ex, ey, ez, has('eyes') ? er * 1.65 : er);
  if (tail) {
    const th = (fins ? 0.95 : 0.6) * tail, kind = rng.int(3);
    if (kind === 1) for (const up of [-1, 1]) b.add(cone(3), { p: [tx - 0.38, up * th * 0.42, 0], dir: [1, -up * 0.7, 0], s: [th * 0.42, 1.05, 0.06], wave: 1.3, ...FIN });
    else b.add(cone(4), { p: [tx - 0.35, 0, 0], dir: [1, 0, 0], s: [kind ? th * 1.25 : th, kind ? 0.65 : 0.9, 0.07], wave: 1.3, ...FIN });
  }
  if (fins) {
    b.add(cone(3), { p: [0.1, topY + 0.22, 0], dir: [-0.45, 1, 0], s: [0.4, 0.62, 0.05], ...FIN, wave: 1 });
    if (form !== 1) for (const side of [-1, 1]) b.add(cone(3), { p: [hx - 0.55, hy - 0.1, side * (AW + 0.25)], dir: [-0.5, -0.1, side], s: [0.24, 0.7, 0.05], ...FIN, flap: 0.5 });
  }
  if (has('jaws')) for (const side of [-1, 1]) b.add(spike(4), { p: [fx + 0.12, hy - 0.1, side * 0.16], dir: [1, 0, -side * 0.35], s: [0.09, 0.5, 0.09], color: BONE, tint: 0 });
  if (has('gills')) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) b.add(dot(), { p: [hx - 0.42 - i * 0.13, hy, side * AW * 0.97], s: [0.035, Math.min(H, 0.6) * 0.5, 0.03], color: RED, tint: 0 });
  if (has('lateral')) for (let i = 0; i < 6; i++) for (const side of [-1, 1]) b.add(dot(), { p: [(0.7 - i * 0.27) * AL, 0.05, side * AW * 0.96], s: 0.04, color: PALE, tint: 0.3, glow: 0.5 });
  if (has('tentacles')) for (let i = 0; i < 4; i++) b.add(tube(3, 4, 0.3, true), { p: [fx + 0.25, hy - 0.17, (i - 1.5) * 0.14], dir: [-1, 0.1, 0], s: [0.035, 0.75, 0.035], color: PALE, tint: 0.7, wave: -1.2 });
  if (has('venomgland')) b.add(spike(4), { p: [tx - (tail ? 0.95 : 0.3), 0, 0], dir: [-1, 0.3, 0], s: [0.07, 0.5, 0.07], color: PURPLE, tint: 0, glow: 0.5, wave: 1.3 });
  if (has('ink')) b.add(sph(5, 3), { p: [-0.3, -Math.min(H, 0.6) * 0.8, 0], s: [0.3, 0.14, 0.2], color: BLACK, tint: 0 });
  if (has('swimbladder')) b.add(sph(5, 3), { p: [0.1, topY * 0.75, 0], s: [0.35, 0.12, 0.2], color: [0.9, 1, 1.1], tint: 0.3, glow: 0.15 });
  if (has('tetrapod')) for (const side of [-1, 1]) for (const f of [0.6, -0.6]) b.add(tube(5, 1, 0.7, true), { p: [f * AL * 0.77, -Math.min(H, 0.6) * 0.8, side * AW * 0.9], dir: [0, 1, -side * 0.7], s: [0.09, 0.5, 0.09], leg: side * (f > 0 ? 1 : -1) });
  sharedArmour(b, has, rng, AL, topY, AW);
}

// ── plan 3: a sprawling land animal ──────────────────────────────────────
// forms: 0 salamander, 1 long-necked, 2 stocky armoured, 3 sail-backed, 4 many-legged arthropod, 5 snake-ish
function buildSprawler(b, has, rng, form, acc) {
  const fat = has('fat') ? 1.25 : 1, paint = patterned(rng), A = { color: acc, tint: 0.25 };
  let L = rng.range(0.85, 1.25), W = rng.range(0.46, 0.68) * fat, H = rng.range(0.36, 0.48) * fat;
  let legLen = (has('legs') ? 0.85 : 0.6) * rng.range(0.9, 1.15), sprawl = has('legs') ? 0.35 : 0.75, legR = 0.11, legX = [0.72, -0.72];
  let tl = rng.range(1.2, 1.8), tr = 0.26, hs = [0.5, 0.32, 0.4], neck = 0, top = 1;
  if (form === 1) { L *= 0.85; neck = rng.range(1.1, 1.6); hs = [0.36, 0.25, 0.3]; tl *= 1.15; }
  else if (form === 2) { L = rng.range(0.75, 0.95); W *= 1.4; H *= 1.3; legLen *= 0.8; legR = 0.15; sprawl = 0.55; tl = rng.range(0.6, 0.9); hs = [0.46, 0.36, 0.44]; top = 1.5; }
  else if (form === 4) { legLen *= 0.8; H *= 0.8; W *= 0.85; legX = []; tl = 0; hs = [0.36, 0.28, 0.36]; }
  else if (form === 5) { L = rng.range(1.5, 1.9); W *= 0.6; H *= 0.75; legLen *= 0.55; legR = 0.07; legX = [0.5, -0.3]; tl = rng.range(1.6, 2.2); tr = 0.2; hs = [0.4, 0.26, 0.32]; }
  const bodyY = legLen * 0.75;
  let hx = 1.3 * L, hy = bodyY + 0.05;
  if (form === 4) {
    const n = 5 + rng.int(2), seg = 2.2 * L / n, ll = bodyY * 1.35;
    for (let i = 0; i < n; i++) {
      const x = L - i * seg, ws = W * (1 - (i / n) * 0.35);
      b.add(sph(6, 4), { p: [x, bodyY, 0], s: [seg * 0.62, H * (1 - i * 0.04), ws], wave: 0.2 + i * 0.12, ...(i % 2 ? { color: acc, tint: 0.5 } : {}) });
      for (const side of [-1, 1]) b.add(tube(4, 1, 0.6, true), { p: [x, bodyY * 0.5, side * (ws * 0.8 + bodyY * 0.45)], dir: [0, 1, -side * 0.9], s: [0.05, ll, 0.05], color: [0.8, 0.8, 0.84], leg: side * (i % 2 ? 1 : -1) });
    }
    hx = L + seg * 0.7;
    for (const side of [-1, 1]) {
      b.add(spike(3), { p: [hx + 0.55, hy + 0.2, side * 0.3], dir: [1, 0.35, side * 0.4], s: [0.025, 0.9, 0.025], color: PALE, tint: 0.5 });
      b.add(spike(3), { p: [-1.2 * L - 0.3, bodyY, side * 0.16], dir: [-1, 0.1, side * 0.3], s: [0.035, 0.6, 0.035], color: PALE, tint: 0.5, wave: 1 });
    }
  } else if (form === 5) {
    const n = 7, seg = 2.4 * L / n, amp = rng.range(0.18, 0.36), ph = rng.range(0, 6.28);
    for (let i = 0; i < n; i++) {
      const x = 1.1 * L - (i + 0.5) * seg, z = Math.sin(i * 1.1 + ph) * amp * Math.min(1, i / 2);
      b.add(sph(6, 4), { p: [x, bodyY, z], s: [seg * 0.68, H * (1 - i * 0.05), W * (1 - i * 0.06)], wave: 0.5 + i * 0.15, paint });
      if (i % 2) b.add(sph(4, 2), { p: [x, bodyY + H * 0.82 * (1 - i * 0.05), z], s: [seg * 0.4, 0.06, W * 0.5], ...A, wave: 0.5 + i * 0.15 });
    }
    hx = 1.1 * L + 0.15;
  } else {
    b.add(sph(12, 8), { p: [0, bodyY, 0], s: [1.3 * L, H, W], wave: 0.35, paint });
    if (form === 1) {
      hx = 1.05 * L + neck * 0.74; hy = bodyY + 0.1 + neck * 0.67;
      b.add(tube(6, 2, 0.6, true), { p: [1.05 * L + neck * 0.34, bodyY + 0.05 + neck * 0.31, 0], dir: [0.74, 0.67, 0], s: [0.2 * fat, neck + 0.25, 0.18 * fat] });
      b.add(sph(8, 4), { p: [-0.1 * L, bodyY + H * 0.9, 0], s: [L * 0.95, 0.06, W * 0.3], ...A, wave: 0.35 });
    } else if (form === 2) {
      b.add(dome(10, 4), { p: [-0.05 * L, bodyY - 0.02, 0], s: [1.2 * L, H * 1.55, W * 1.1], color: mixc(acc, [0.6, 0.58, 0.54], 0.45), tint: 0.35, paint: (x, y, z, c) => ((Math.round(x * 3) + Math.round(z * 3)) % 2 ? mul(c, 0.76) : c) });
    } else if (form === 3) {
      const sh = rng.range(1.0, 1.5), y0 = bodyY + H * 0.8;
      for (let i = 0; i < 6; i++) { const hh = sh * Math.sin(Math.PI * (i + 0.8) / 6.6); b.add(spike(4), { p: [(0.75 - i * 0.3) * L, y0 + hh / 2, 0], dir: [-0.12, 1, 0], s: [0.045, hh, 0.045], color: BONE, tint: 0.15 }); }
      b.add(sph(10, 5), { p: [-0.02 * L, y0 + sh * 0.4, 0], s: [0.98 * L, sh * 0.58, 0.035], color: acc, tint: 0.3, paint: (x, y, z, c) => (Math.sin(x * 9) > 0.2 ? mul(c, 0.72) : c) });
    } else if (rng.chance(0.7)) b.add(sph(8, 4), { p: [0, bodyY + H * 0.9, 0], s: [L, 0.06, W * 0.32], ...A, wave: 0.35 });
  }
  b.add(sph(8, 5), { p: [hx, hy, 0], s: hs, wave: neck ? 0 : 0.35 });
  eyes(b, hx + hs[0] * 0.24, hy + hs[1] * 0.8, hs[2] * 0.7, has('eyes') ? 0.16 : 0.1);
  if (has('jaws') || has('claws')) b.add(sph(6, 3), { p: [hx + hs[0] * 0.84, hy - 0.09, 0], s: [0.3, 0.12, hs[2] * 0.65], color: BONE, tint: 0.5 });
  const tailX = -1.3 * L;
  if (tl) b.add(cone(6), { p: [tailX - tl / 2 + 0.05, bodyY - 0.05, 0], dir: [-1, -0.08, 0], s: [tr * fat, tl, tr * 0.85 * fat], wave: 1.1 });
  if (has('tailclub')) b.add(sph(6, 4), { p: [tailX - tl + 0.05, bodyY - 0.12, 0], s: 0.26, color: BONE, tint: 0.3, wave: 1.1 });
  for (const side of [-1, 1]) for (const fx of legX) {
    b.add(tube(5, 2, 0.75, true), { p: [fx * L, bodyY * 0.5, side * (W + sprawl * 0.3)], dir: [0, 1, -side * sprawl], s: [legR, legLen, legR], leg: side * (fx > 0 ? 1 : -1), color: [0.85, 0.85, 0.88] });
    if (has('claws')) b.add(spike(4), { p: [fx * L + 0.14, 0.05, side * (W + sprawl * 0.55)], dir: [1, -0.2, 0], s: [0.05, 0.24, 0.05], color: BONE, tint: 0, leg: side * (fx > 0 ? 1 : -1) });
  }
  if (has('fins')) b.add(cone(3), { p: [-0.2, bodyY + H * top + 0.12, 0], dir: [-0.45, 1, 0], s: [0.3, 0.4, 0.04], color: [0.82, 0.82, 0.86] });
  if (has('smell')) b.add(sph(4, 2), { p: [hx + hs[0], hy + 0.05, 0], s: 0.09, color: BLACK, tint: 0 });
  if (has('venomgland')) for (const side of [-1, 1]) b.add(spike(4), { p: [hx + hs[0], hy - 0.17, side * 0.1], dir: [0.4, -1, 0], s: [0.035, 0.22, 0.035], color: PURPLE, tint: 0, glow: 0.4 });
  sharedArmour(b, has, rng, L * 1.15, bodyY + H * top, W);
}

// ── plan 4: an upright beast ─────────────────────────────────────────────
// forms: 0 runner, 1 heavy grazer, 2 biped, 3 long-necked browser, 4 squat burrower, 5 bird-like
function buildBeast(b, has, rng, form, acc) {
  const fat = has('fat') ? 1.2 : 1, paint = patterned(rng), A = { color: acc, tint: 0.25 };
  let L = rng.range(0.85, 1.15), W = rng.range(0.44, 0.6) * fat, H = rng.range(0.48, 0.62) * fat;
  let legLen = (has('legs') || has('endurance') ? 1.25 : 0.95) * rng.range(0.92, 1.1), legR = 0.14;
  let neck = 0.35, na = 0.9, nr = 0.24, headR = 0.38, tl = 1.1, tr = 0.13, slope = 0.35, pitch = 0, biped = false;
  if (form === 0) { W *= 0.85; H *= 0.88; legLen *= 1.2; legR = 0.1; neck = rng.range(0.45, 0.7); nr = 0.2; tl = 1.3; }
  else if (form === 1) { L *= 1.12; W *= 1.35; H *= 1.35; legLen *= 0.78; legR = 0.2; neck = 0.25; na = -0.3; nr = 0.34; headR = 0.46; tl = 0.8; }
  else if (form === 2) { L *= 0.85; legLen *= 1.1; legR = 0.17; pitch = rng.range(0.45, 0.7); neck = 0.45; na = 1.0; nr = 0.22; tl = 1.9; tr = 0.24; slope = 0.1; biped = true; }
  else if (form === 3) { neck = rng.range(1.1, 1.5); na = 1.2; nr = 0.19; legLen *= 1.1; legR = 0.11; pitch = 0.2; headR = 0.32; }
  else if (form === 4) { L *= 0.9; W *= 1.25; legLen *= 0.45; legR = 0.17; neck = 0.12; na = 0.1; nr = 0.3; headR = 0.44; tl = 0.45; tr = 0.16; }
  else if (form === 5) { L *= 0.72; W *= 1.05; H *= 1.05; legLen *= 0.9; legR = 0.06; pitch = 0.3; neck = rng.range(0.5, 0.8); na = 1.15; nr = 0.11; headR = 0.3; tl = 0; biped = true; }
  if (has('longneck')) neck += form === 3 ? 0.5 : 0.95;
  if (has('bigbrain')) headR *= 1.3;
  const bodyY = legLen + H * 0.55, cp = Math.cos(pitch), sp = Math.sin(pitch);
  const backY = x => bodyY + x * sp + H * 0.9;
  b.add(sph(12, 8), { p: [0, bodyY, 0], rot: [0, 0, pitch], s: [1.2 * L, H, W], paint });
  const sx = L * cp, sy = bodyY + L * sp + 0.1;
  const hx = sx + 0.15 + neck * Math.cos(na), hy = sy + 0.2 + neck * Math.sin(na);
  b.add(tube(6, 1, 0.75, true), { p: [(sx - 0.1 + hx) / 2, (sy - 0.05 + hy) / 2, 0], dir: [hx - sx + 0.1, hy - sy + 0.05, 0], s: [nr * fat, Math.hypot(hx - sx + 0.1, hy - sy + 0.05) + 0.1, nr * 0.92 * fat] });
  b.add(sph(8, 5), { p: [hx, hy, 0], s: [headR * 1.1, headR, headR * 0.9] });
  if (form === 5) {
    b.add(cone(4), { p: [hx + headR * 1.3, hy - 0.03, 0], dir: [1, -0.2, 0], s: [headR * 0.3, headR * 1.2, headR * 0.3], color: mixc(acc, ORANGE, 0.5), tint: 0.05 });
    for (let i = 0; i < 3; i++) b.add(spike(3), { p: [hx - 0.1 - i * 0.1, hy + headR + 0.12, 0], dir: [-0.5 - i * 0.3, 1, 0], s: [0.05, 0.4, 0.03], ...A });
  } else {
    b.add(cone(6), { p: [hx + headR * 1.3, hy - 0.08, 0], dir: [1, -0.15, 0], s: [headR * 0.55, headR * 1.3, headR * 0.5], color: [0.85, 0.85, 0.88] });
    const earH = (has('echo') ? 0.6 : 0.3) * (form === 4 ? 0.5 : 1);
    for (const side of [-1, 1]) b.add(spike(4), { p: [hx - 0.08, hy + headR * 0.85 + earH * 0.3, side * headR * 0.6], dir: [-0.1, 1, side * 0.4], s: [0.12, earH, 0.06] });
  }
  eyes(b, hx + headR * 0.55, hy + headR * 0.3, headR * 0.72, has('eyes') ? 0.13 : 0.085);
  if (has('antlers')) for (const side of [-1, 1]) {
    b.add(spike(4), { p: [hx + 0.05, hy + headR + 0.3, side * 0.2], dir: [0.1, 1, side * 0.5], s: [0.05, 0.75, 0.05], color: BONE, tint: 0 });
    b.add(spike(4), { p: [hx + 0.2, hy + headR + 0.42, side * 0.36], dir: [1, 0.6, side * 0.3], s: [0.04, 0.4, 0.04], color: BONE, tint: 0 });
    b.add(spike(4), { p: [hx + headR * 1.4, hy - 0.2, side * 0.14], dir: [1, 0.5, side * 0.2], s: [0.04, 0.36, 0.04], color: BONE, tint: 0 });
  }
  if (has('jaws') || has('omnivore')) b.add(sph(6, 3), { p: [hx + headR * 1.25, hy - 0.2, 0], s: [0.26, 0.08, 0.18], color: BONE, tint: 0.4 });
  // form marks, in the species' accent colour
  if (form === 0) for (let i = 0; i < 3; i++) { const u = 0.45 - i * 0.45; b.add(sph(5, 3), { p: [u * 1.2 * L, bodyY, 0], s: [0.06, H * Math.sqrt(1 - u * u) * 1.01, W * Math.sqrt(1 - u * u) * 1.06], ...A }); }
  else if (form === 1) {
    b.add(sph(6, 4), { p: [0.55 * L, bodyY + H * 0.75, 0], s: [0.5 * L, H * 0.5, W * 0.75], color: [0.8, 0.8, 0.84] });
    for (const side of [-1, 1]) b.add(spike(4), { p: [hx + 0.05, hy + headR * 0.75, side * headR * 0.95], dir: [0.3, 0.7, side], s: [0.07, 0.5, 0.07], color: BONE, tint: 0 });
  } else if (form === 2) {
    for (let i = 0; i < 5; i++) b.add(spike(3), { p: [(0.6 - i * 0.35) * L * cp, backY((0.6 - i * 0.35) * L) + 0.08, 0], dir: [-0.4, 1, 0], s: [0.12, 0.3, 0.04], ...A });
    for (const side of [-1, 1]) b.add(tube(5, 1, 0.6, true), { p: [sx - 0.05, sy - 0.42, side * W * 0.8], dir: [0.6, -1, 0], s: [0.08, 0.6, 0.08], color: [0.8, 0.8, 0.84] });
  } else if (form === 3) {
    for (const side of [-1, 1]) b.add(tube(4, 1, 1.3, true), { p: [hx, hy + headR + 0.1, side * headR * 0.4], s: [0.035, 0.28, 0.035], ...A });
    for (let i = 0; i < 5; i++) { const u = rng.range(-0.7, 0.7), side = i % 2 ? 1 : -1; b.add(dot(), { p: [u * 1.2 * L * cp, bodyY + u * 1.2 * L * sp + H * 0.3, side * W * Math.sqrt(1 - u * u) * 0.93], s: [0.22, 0.19, 0.06], ...A }); }
  } else if (form === 4) {
    b.add(sph(8, 4), { p: [-0.05, bodyY + H * 0.9, 0], s: [L * 1.05, 0.07, W * 0.36], ...A });
    b.add(sph(6, 4), { p: [hx + headR * 0.3, hy + headR * 0.86, 0], s: [headR * 0.8, 0.05, headR * 0.3], ...A });
  }
  const feet = biped ? [-0.05] : [0.75, -0.75];
  for (const side of [-1, 1]) for (const fx of feet) {
    const x = fx * L * (biped ? 1 : cp), fl = legLen + (biped ? 0.1 : fx * L * sp), ph = biped ? side : side * (fx > 0 ? 1 : -1), z = side * W * 0.62;
    b.add(tube(6, 2, 0.7, true), { p: [x, fl * 0.5, z], s: [legR * fat, fl + 0.15, legR * fat], leg: ph, color: [0.8, 0.8, 0.84] });
    if (form === 5) for (let i = -1; i < 2; i++) b.add(spike(3), { p: [x + 0.14, 0.04, z + i * 0.07], dir: [1, -0.05, i * 0.5], s: [0.03, 0.3, 0.03], color: mixc(acc, ORANGE, 0.5), tint: 0.05, leg: ph });
    else if (form === 2) b.add(sph(5, 2), { p: [x + 0.14, 0.07, z], s: [0.3, 0.08, 0.15], leg: ph, color: [0.8, 0.8, 0.84] });
    if (has('claws') || form === 4) b.add(spike(4), { p: [x + 0.14 + (form === 2 ? 0.2 : 0), 0.04, z], dir: [1, -0.1, 0], s: [0.05, 0.24, 0.05], color: BONE, tint: 0, leg: ph });
  }
  const rx = -1.15 * L * cp, ry = bodyY - 1.15 * L * sp;
  if (tl) {
    const dl = Math.hypot(1, slope), dx = -1 / dl, dy = -slope / dl;
    b.add(cone(5), { p: [rx + dx * tl * 0.45, ry + dy * tl * 0.45, 0], dir: [dx, dy, 0], s: [tr, tl, tr], wave: 1 });
    if (form === 1) b.add(sph(5, 4), { p: [rx + dx * tl * 0.9, ry + dy * tl * 0.9, 0], s: [0.1, 0.18, 0.1], ...A, wave: 1 });
    if (has('tailclub')) b.add(sph(6, 4), { p: [rx + dx * tl * 0.95, ry + dy * tl * 0.95, 0], s: 0.22, color: BONE, tint: 0.3, wave: 1 });
  } else {
    for (let i = -1; i < 2; i++) b.add(cone(3), { p: [rx - 0.3, ry + 0.05, i * 0.16], dir: [1, -0.3, -i * 0.35], s: [0.04, 0.85, 0.2], ...A, wave: 0.6 });
    if (has('tailclub')) b.add(sph(6, 4), { p: [rx - 0.75, ry + 0.2, 0], s: 0.2, color: BONE, tint: 0.3 });
  }
  if (has('wings')) for (const side of [-1, 1]) b.add(cone(3), { p: [0.1, bodyY + H * 0.6, side * (W + 0.9)], dir: [-0.15, 0.1, side], s: [0.75, 1.9, 0.05], color: [1.15, 1.12, 1.08], flap: 1 });
  else if (form === 5) for (const side of [-1, 1]) b.add(sph(8, 5), { p: [-0.1, bodyY + 0.05, side * W * 0.95], rot: [0, 0, pitch - 0.25], s: [0.9 * L, H * 0.6, 0.1], color: mixc(acc, [1, 1, 1], 0.4), tint: 0.5 });
  if (has('fur')) {
    for (let i = 0; i < 7; i++) b.add(spike(4), { p: [(0.8 - i * 0.28) * L * cp, backY((0.8 - i * 0.28) * L), 0], dir: [-0.6, 1, 0], s: [0.16, 0.3, 0.2], color: [1.18, 1.15, 1.1] });
    b.add(sph(6, 4), { p: [0.9 * L * cp, bodyY + 0.9 * L * sp + 0.2, 0], s: [0.42, 0.5, W * 1.08], color: [1.18, 1.15, 1.1] });
  }
  if (has('tools')) b.add(tube(4, 1, 0.9, true), { p: [hx + headR * 1.6, hy - 0.35, 0.2], dir: [1, 0.5, 0.2], s: [0.035, 0.8, 0.035], color: [0.5, 0.36, 0.22], tint: 0 });
  if (has('sapience')) b.add(hoop(), { p: [hx, hy + headR + 0.35, 0], rot: [Math.PI / 2, 0, 0], s: [0.3, 0.3, 0.8], color: YELLOW, tint: 0, glow: 1.5 });
  sharedArmour(b, has, rng, L, bodyY + H, W);
}

// ── plants ───────────────────────────────────────────────────────────────
// Shared palette, proportions and anchor points for a rooted green body.
function flora(b, has, rng, acc, H, sway, woody) {
  let leaf = has('needles') ? [0.62, 0.92, 0.78] : LEAF, tint = 0.85;
  if (has('cuticle')) leaf = mul(leaf, 1.16);
  if (has('calcify')) { leaf = mixc(leaf, CHALK, 0.45); tint = 0.5; }
  const hk = (has('wood') ? 1.15 : 1) * (has('stipe') ? 1.12 : 1) * (has('vascular') ? 1.06 : 1);
  const G = { color: leaf, tint, sway, glow: has('cuticle') ? 0.07 : 0 };
  const G2 = has('deciduous') ? { color: hsv(rng.range(0.03, 0.14), 0.85, 1), tint: 0.25, sway } : has('pigments') ? { color: acc, tint: 0.35, sway } : { color: mul(leaf, 0.7), tint, sway };
  b.H = H * hk;
  return {
    G, G2, sway, hk, B: woody ? { color: has('vascular') ? mul(BARK, 0.82) : BARK, tint: 0.1, sway } : { color: mul(leaf, 0.6), tint: tint * 0.8, sway },
    lk: (has('leaves') ? 1.3 : 1) * (has('fronds') ? 1.2 : 1), ck: has('canopy') ? 1.28 : 1,
    tk: (has('wood') ? 1.4 : 1) * (has('stipe') ? 1.3 : 1) * (has('tissue') ? 1.1 : 1),
    bloom: hsv(rng.range(0.74, 1.16) % 1, rng.range(0.45, 0.9), 1), tips: [], knots: [], base: 0.3, blooms: 7,
  };
}

function blossom(b, p, r, col, glow, sway) {
  b.add(cup(5), { p: [p[0], p[1] + r * 0.2, p[2]], s: [r, r * 0.45, r], color: col, tint: 0.1, glow, sway, paint: (x, y, z, c) => (y < 0 ? YELLOW : c) });
}

// trait-driven extras, hung on the tips, stem knots and base a plant form left behind
function dressPlant(b, has, rng, acc, F) {
  const { tips, knots, base: R, G, sway } = F;
  const some = n => { const m = Math.min(n, tips.length); return Array.from({ length: m }, (_, i) => tips[Math.floor(i * tips.length / m)]); };
  if (has('flowers')) for (const t of some(F.blooms)) blossom(b, t, 0.2, F.bloom, 0.2, sway);
  if (has('fruit')) for (const t of some(6)) b.add(dot(), { p: [t[0] + 0.1, Math.max(0.06, t[1] - 0.13), t[2] + 0.08], s: 0.14, color: rng.chance(0.5) ? RED : ORANGE, tint: 0, glow: 0.1, sway });
  if (has('seed')) for (const t of some(4)) b.add(dot(), { p: [t[0] - 0.1, Math.max(0.08, t[1] - 0.12), t[2] - 0.08], s: [0.08, 0.15, 0.08], color: [0.5, 0.35, 0.18], tint: 0, sway });
  if (has('windspore')) for (const t of some(5)) b.add(spike(4), { p: [t[0], t[1] + 0.12, t[2]], s: [0.06, 0.28, 0.06], color: [0.88, 0.72, 0.3], tint: 0.1, sway });
  if (has('alternation')) for (const t of some(3)) { const e = limb(b, spike(3), t, rng.range(0, 6.28), 0.15, 0.3, 0.022, { color: [0.7, 0.5, 0.3], tint: 0.1, sway }); b.add(dot(), { p: e, s: [0.055, 0.1, 0.055], color: [0.75, 0.5, 0.25], tint: 0.1, sway }); }
  if (has('zoospore')) for (const t of some(5)) b.add(dot(), { p: [t[0] + rng.range(-0.2, 0.2), t[1] + rng.range(0.12, 0.35), t[2] + rng.range(-0.2, 0.2)], s: 0.045, color: [0.75, 1, 0.6], tint: 0, glow: 0.9, sway: sway * 1.5 });
  if (has('stomata')) for (const t of some(4)) b.add(dot(), { p: [t[0] - 0.06, t[1] - 0.03, t[2] + 0.07], s: [0.055, 0.03, 0.055], color: PALE, tint: 0.6, sway });
  if (has('filament')) for (const t of some(5)) limb(b, spike(3), t, rng.range(0, 6.28), rng.range(0.3, 0.9), 0.5, 0.02, G);
  knots.slice(0, 6).forEach((k, i) => {
    const a = i * 2.4 + 1, c = Math.cos(a), s = Math.sin(a), r = k[3];
    if (has('thorns')) for (const sd of [1, -1]) b.add(spike(3), { p: [k[0] + sd * c * (r + 0.09), k[1], k[2] + sd * s * (r + 0.09)], dir: [sd * c, 0.3, sd * s], s: [0.03, 0.24, 0.03], color: BONE, tint: 0.05, sway });
    if (has('bladders')) b.add(dot(), { p: [k[0] - s * (r + 0.07), k[1] + 0.02, k[2] + c * (r + 0.07)], s: 0.115, color: [1.1, 1.15, 0.85], tint: 0.5, glow: 0.08, sway });
    if (has('resin') && i < 3) b.add(dot(), { p: [k[0] + s * r, k[1] - 0.05, k[2] - c * r], s: [0.055, 0.1, 0.055], color: ORANGE, tint: 0, glow: 0.35, sway });
    if (has('bittersap') && i < 3) b.add(dot(), { p: [k[0] - c * r, k[1] + 0.06, k[2] - s * r], s: [0.05, 0.08, 0.05], color: [1, 0.98, 0.85], tint: 0, glow: 0.2, sway });
  });
  if (has('roots')) ring(5, (c, s, i, a) => limb(b, spike(4), [c * R * 0.3, 0.17, s * R * 0.3], a, 1.75, R + 0.45, [0.09, 0.11], F.B), 0.6);
  if (has('holdfast')) { b.add(sph(6, 2), { p: [0, 0.04, 0], s: [R * 1.2 + 0.1, 0.07, R * 1.2 + 0.1], color: mul(G.color, 0.5), tint: 0.6 }); ring(6, (c, s, i, a) => limb(b, spike(3), [c * R * 0.4, 0.1, s * R * 0.4], a, 1.68, R + 0.25, [0.06, 0.05], { color: mul(G.color, 0.5), tint: 0.6 })); }
  if (has('nfix')) ring(4, (c, s) => b.add(dot(), { p: [c * (R + 0.12), 0.05, s * (R + 0.12)], s: 0.09, color: PINK, tint: 0, glow: 0.15 }), 0.2);
  if (has('mucilage')) b.add(sph(8, 2), { p: [0, 0.03, 0], s: [R * 2 + 0.4, 0.05, R * 2 + 0.4], color: [0.85, 1, 0.95], tint: 0.4, glow: 0.12 });
  if (has('calcify')) ring(3, (c, s) => b.add(dot(), { p: [c * (R + 0.2), 0.04, s * (R + 0.2)], s: [0.18, 0.045, 0.14], color: CHALK, tint: 0.05 }), 1.2);
}

// plan 1: colonial algae — 0 volvox ball, 1 filament tuft, 2 mat / crust, 3 sea-lettuce sheets, 4 bead chains, 5 star cluster
function buildAlga(b, has, rng, form, acc) {
  const F = flora(b, has, rng, acc, 1, 1.4, false), { G, G2, lk, ck, hk, sway } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    const n = 9 + rng.int(4);
    for (let i = 0; i < n; i++) {
      const az = az0 + i * 2.4, t = rng.range(0.1, 0.75), l = rng.range(0.45, 0.72) * hk, o = i % 3 ? G : G2;
      const m = limb(b, tube(4, 1, 0.8, true), [Math.cos(az) * 0.1, 0, Math.sin(az) * 0.1], az, t, l, 0.065, o);
      const e = limb(b, tube(4, 1, 0.3, true), m, az + rng.range(-0.5, 0.5), t + rng.range(0.1, 0.5), l * 0.9, 0.052, o);
      if (i % 2) F.tips.push(e);
    }
    F.base = 0.2;
  } else if (form === 2) {
    b.add(sph(8, 4), { p: [0, 0.07, 0], s: [0.6 * ck, 0.14, 0.6 * ck], ...G });
    ring(5 + rng.int(3), (c, s, i) => {
      const r = rng.range(0.34, 0.56) * ck, d = rng.range(0.5, 0.75) * ck;
      b.add(sph(8, 4), { p: [c * d, 0.05, s * d], s: [r, rng.range(0.08, 0.14), r * rng.range(0.7, 1)], ...(i % 2 ? G2 : G) });
      b.add(dome(6, 2), { p: [c * d * 0.8, 0.1, s * d * 0.8], s: [0.14, 0.17, 0.14], ...(i % 2 ? G : G2) });
      F.tips.push([c * d * 0.8, 0.27, s * d * 0.8]);
    }, az0);
    F.base = 0.8 * ck;
  } else if (form === 3) {
    ring(5 + rng.int(3), (c, s, i, a) => F.tips.push(leaf(b, blade(3, 0.45, 2), [c * 0.08, 0, s * 0.08], a, rng.range(0.5, 0.95), rng.range(0.75, 1.1) * hk, rng.range(0.34, 0.46) * lk, i % 2 ? G : G2, rng.range(-0.4, 0.4))), az0);
    ring(3, (c, s, i, a) => leaf(b, blade(3, 0.45, 2), [0, 0, 0], a, rng.range(0.15, 0.4), 0.8 * hk, 0.3 * lk, G), az0 + 0.5);
  } else if (form === 4) {
    const n = 3 + rng.int(2), beads = n > 3 ? 5 : 6, hc = rng.int(beads);
    ring(n, (c, s, i, a) => {
      let p = [c * 0.12, 0.12, s * 0.12], t = rng.range(0.15, 0.45);
      const r = rng.range(0.12, 0.15), curl = rng.range(0.25, 0.42);
      for (let j = 0; j < beads; j++) { const big = j === (hc + i) % beads; b.add(sph(5, 3), { p, s: big ? r * 1.45 : r, ...(big ? { color: acc, tint: 0.25, sway } : j % 2 ? G : G2) }); p = off(p, pol(a, t), r * 1.7); t += curl; }
      F.tips.push(p);
    }, az0);
  } else if (form === 5) {
    const star = (o, R, n, y) => {
      b.add(dome(6, 2), { p: [o[0], y, o[2]], s: [R * 0.34, R * 0.3, R * 0.34], ...G2 });
      ring(n, (c, s, i, a) => F.tips.push(limb(b, cone(4), [o[0] + c * R * 0.15, y + 0.04, o[2] + s * R * 0.15], a, 1.4, R * rng.range(0.75, 1), [R * 0.17, R * 0.07], G)), rng.range(0, 6));
    };
    star([0, 0, 0], 0.9 * ck, 6 + rng.int(3), 0.1);
    ring(5, (c, s, i, a) => limb(b, cone(4), [c * 0.1, 0.18, s * 0.1], a, 0.75, 0.5 * hk, [0.1, 0.06], G2), az0);
    ring(2, (c, s) => star([c * 0.9, 0, s * 0.9], 0.42, 5, 0.05), az0);
    F.base = 0.5;
  } else {
    const R = rng.range(0.5, 0.64) * ck, y = R * 0.92;
    b.add(sph(10, 7), { p: [0, y, 0], s: R, color: mul(G.color, 1.15), tint: G.tint, glow: 0.08, pulse: 0.8, sway });
    for (let i = 0; i < 7; i++) {
      const a = rng.range(0, 6.28), e = rng.range(0.25, 1.35), p = [Math.cos(a) * Math.sin(e) * R * 0.93, y + Math.cos(e) * R * 0.93, Math.sin(a) * Math.sin(e) * R * 0.93];
      b.add(sph(5, 3), { p, s: R * rng.range(0.16, 0.26), ...G2 });
      if (i < 4) F.tips.push(p);
    }
    ring(2 + rng.int(2), (c, s) => { const r = rng.range(0.2, 0.3); b.add(sph(7, 5), { p: [c * (R + r * 0.8), r * 0.9, s * (R + r * 0.8)], s: r, ...G }); }, az0);
    F.base = R * 0.7;
  }
  dressPlant(b, has, rng, acc, F);
}

// plan 2: seaweeds — 0 kelp, 1 fan, 2 forking wrack, 3 feather fronds, 4 ribbon grass, 5 wineglass cups
function buildSeaweed(b, has, rng, form, acc) {
  const F = flora(b, has, rng, acc, 2.1, 2.6, false), { G, G2, B, lk, ck, hk, tk, sway } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    const st = limb(b, tube(5, 1, 0.8), [0, 0, 0], az0, 0.15, 0.4 * hk, 0.09 * tk, B);
    const band = (x, y, z, c) => (y > 0.9 ? mul(c, 1.45) : y > 0.5 ? mul(c, 0.78) : c);
    for (const [da, k] of [[0, 1], [rng.range(1.1, 1.7), 0.72]]) {
      const n = k === 1 ? 6 + rng.int(2) : 4;
      for (let i = 0; i < n; i++) { const roll = (i / (n - 1) - 0.5) * 2.5; F.tips.push(leaf(b, blade(3, 0.12, 2), st, az0 + da + roll * 0.45, 0.5, rng.range(1.2, 1.6) * k * hk, 0.3 * lk * k, { ...(i % 2 ? G : G2), paint: band }, 0, roll)); }   // a cupped fan, never edge-on
    }
    F.knots.push([st[0], st[1] * 0.6, st[2], 0.09]);
    F.base = 0.25;
  } else if (form === 2) {
    const tipf = t => { b.add(sph(4, 2), { p: t, s: [0.11, 0.17, 0.11], ...G2 }); F.tips.push(t); };
    ring(3, (c, s, i, a) => fork(b, rng, tube(4, 1, 0.8, true), [c * 0.06, 0, s * 0.06], a, rng.range(0.2, 0.5), rng.range(0.7, 0.9) * hk, [0.13 * lk, 0.05], 2, G, tipf, F.knots, null, 0.6), az0);
    F.knots.slice(0, 3).forEach(k => b.add(sph(5, 3), { p: [k[0], k[1] - 0.1, k[2]], s: 0.085, color: [1.1, 1.15, 0.85], tint: 0.5, sway }));
  } else if (form === 3) {
    ring(4 + rng.int(2), (c, s, i, a) => {
      const t = rng.range(0.15, 0.5), l = rng.range(1.5, 2.1) * hk, base = [c * 0.08, 0, s * 0.08], d = pol(a, t);
      limb(b, tube(4, 2, 0.3, true), base, a, t, l, 0.05 * tk, B);
      for (let j = 1; j <= 5; j++) { const q = off(base, d, l * (0.14 + j * 0.16)); for (const sd of [-1, 1]) limb(b, spike(3), q, a + sd * 1.45, 1.0, 0.62 * lk * (1.15 - j * 0.12), [0.085, 0.03], j % 2 ? G : G2); }
      F.tips.push(off(base, d, l)); F.knots.push([...off(base, d, l * 0.4), 0.04]);
    }, az0);
  } else if (form === 4) {
    const n = 10 + rng.int(4);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, r = rng.range(0, 0.16);
      const tip = leaf(b, blade(4, rng.pick([0.25, 0.45, 0.7]), 1), [Math.cos(a) * r, 0, Math.sin(a) * r], a + rng.range(-0.4, 0.4), rng.range(0.08, 0.5), rng.range(1.3, 2.2) * hk, rng.range(0.055, 0.08) * lk, i % 3 ? G : G2, rng.range(-0.5, 0.5));
      if (i % 3 === 0) F.tips.push(tip);
    }
    F.base = 0.2;
  } else if (form === 5) {
    const rays = (x, y, z, c) => (y < 0 && (x || z) ? (Math.round(Math.atan2(z, x) * 8 / 6.2832 + 8) % 2 ? mul(c, 1.25) : mul(c, 0.78)) : c);
    ring(4 + rng.int(3), (c, s, i, a) => {
      const top = limb(b, tube(4, 2, 0.7, true), [c * 0.1, 0, s * 0.1], a, rng.range(0.08, 0.5), rng.range(1.0, 1.9) * hk, 0.045 * tk, B), r = rng.range(0.32, 0.46) * lk * ck;
      b.add(cone(8), { p: [top[0], top[1] + r * 0.1, top[2]], rot: [Math.PI, 0, 0], s: [r, r * 0.4, r], ...(i % 2 ? G2 : G), paint: rays });
      F.tips.push([top[0], top[1] + r * 0.3, top[2]]); F.knots.push([top[0] * 0.5, top[1] * 0.5, top[2] * 0.5, 0.04]);
    }, az0);
    F.base = 0.2;
  } else {
    ring(2 + rng.int(2), (c, s, i, a) => {
      let p = [c * 0.07, 0, s * 0.07], t = rng.range(0.05, 0.3);
      const sl = rng.range(0.42, 0.6) * hk * (i ? 0.8 : 1);
      for (let j = 0; j < 3; j++) {
        p = limb(b, tube(5, 1, 0.85, true), p, a, t, sl, 0.065 * tk * (1 - j * 0.12), B); t += rng.range(0.08, 0.28);
        F.knots.push([p[0], p[1], p[2], 0.06]);
        if (j < 2) leaf(b, blade(4, 0.45, 1), p, a + (j ? 2 : -2) + rng.range(-0.5, 0.5), rng.range(0.8, 1.2), rng.range(0.7, 1.0), 0.13 * lk, G2);
      }
      b.add(sph(5, 3), { p, s: 0.11, color: [1.1, 1.15, 0.85], tint: 0.5, sway });
      const m = 3 + rng.int(2);
      for (let j = 0; j < m; j++) F.tips.push(leaf(b, blade(4, 0.7, 1), p, a + j * 6.28 / m + rng.range(-0.4, 0.4), rng.range(0.35, 0.95), rng.range(0.9, 1.4), 0.16 * lk, j % 2 ? G : G2));
    }, az0);
    F.base = 0.2;
  }
  dressPlant(b, has, rng, acc, F);
}

// plan 3: early land plants — 0 moss cushion, 1 fern rosette, 2 horsetail, 3 club-moss fork, 4 low shrub, 5 liverwort
function buildLandPlant(b, has, rng, form, acc) {
  const F = flora(b, has, rng, acc, 1.4, 0.5, true), { G, G2, B, lk, ck, hk, tk, sway } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    ring(7 + rng.int(3), (c, s, i, a) => F.tips.push(leaf(b, blade(6, 0.8, 3), [c * 0.06, 0.02, s * 0.06], a + rng.range(-0.15, 0.15), rng.range(0.45, 0.85), rng.range(1.1, 1.6) * hk, 0.21 * lk, i % 2 ? G : G2)), az0);
    ring(3, (c, s, i, a) => { const t = limb(b, tube(4, 1, 0.7, true), [0, 0, 0], a, 0.22, rng.range(0.3, 0.6), 0.035, G2); b.add(sph(5, 3), { p: t, s: 0.075, ...G2 }); F.knots.push([t[0], t[1] * 0.5, t[2], 0.035]); }, az0 + 1);
  } else if (form === 2) {
    ring(3, (c, s, i, a) => {
      let p = [c * 0.24, 0, s * 0.24];
      const t = rng.range(0.03, 0.22), sl = rng.range(0.4, 0.5) * hk;
      for (let j = 0; j < 4 - i; j++) {
        p = limb(b, tube(5, 1, 0.9, true), p, a, t, sl, 0.07 * tk, j % 2 ? G2 : G);
        F.knots.push([p[0], p[1], p[2], 0.06]);
        for (let k = 0; k < 5; k++) limb(b, spike(3), p, a + k * 1.257 + j * 0.6, 1.05, 0.52 * lk * (1 - j * 0.14), [0.055, 0.03], j % 2 ? G : G2);
      }
      b.add(sph(5, 3), { p: [p[0], p[1] + 0.12, p[2]], s: [0.085, 0.2, 0.085], color: [0.78, 0.62, 0.3], tint: 0.15, sway });
      F.tips.push([p[0], p[1] + 0.22, p[2]]);
    }, az0);
    F.base = 0.35;
  } else if (form === 3) {
    const club = t => { b.add(sph(5, 3), { p: [t[0], t[1] + 0.12, t[2]], s: [0.1, 0.26, 0.1], color: [0.92, 0.8, 0.4], tint: 0.2, sway }); F.tips.push([t[0], t[1] + 0.36, t[2]]); };
    let bn = 0;
    const bristle = (p0, p1, a, t) => limb(b, spike(3), [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], a + (bn++ % 2 ? 1.6 : -1.6), t + 0.6, 0.26 * lk, 0.045, G2);
    ring(3, (c, s, i, a) => fork(b, rng, tube(5, 1, 0.85, true), [c * 0.1, 0.03, s * 0.1], a, rng.range(0.25, 0.6), rng.range(0.55, 0.7) * hk, 0.11 * tk, i < 2 ? 2 : 1, G, club, F.knots, bristle, 0.55), az0);
  } else if (form === 4) {
    ring(3 + rng.int(2), (c, s, i, a) => {
      const t = limb(b, tube(4, 1, 0.7, true), [c * 0.05, 0.04 * tk, s * 0.05], a, rng.range(0.5, 0.9), rng.range(0.5, 0.7) * hk, 0.055 * tk, B), r = rng.range(0.36, 0.48) * ck;
      b.add(sph(7, 5), { p: [t[0], t[1] + r * 0.3, t[2]], s: [r, r * 0.8, r], ...(i % 2 ? G2 : G), paint: under });
      b.add(sph(6, 4), { p: [t[0] + c * r * 0.75, t[1] + r * 0.05, t[2] + s * r * 0.75], s: [r * 0.6 * lk, r * 0.45, r * 0.6 * lk], ...(i % 2 ? G : G2), paint: under });
      F.tips.push([t[0], t[1] + r * 1.08, t[2]]); F.knots.push([t[0] * 0.6, t[1] * 0.6, t[2] * 0.6, 0.05]);
    }, az0);
    const r = 0.5 * ck;
    b.add(sph(7, 5), { p: [0, 0.72 * hk, 0], s: [r, r * 0.84, r], ...G, paint: under });
    F.tips.push([0, 0.72 * hk + r * 0.84, 0]);
  } else if (form === 5) {
    ring(5 + rng.int(2), (c, s, i, a) => {
      const l = rng.range(0.55, 0.8) * ck, w = 0.26 * lk, e = [c * l * 0.85, 0.06, s * l * 0.85];
      leaf(b, blade(2, 0, 2), [0, 0.03, 0], a, 1.5, l, w, G);
      for (const sd of [-1, 1]) leaf(b, blade(2, 0, 2), e, a + sd * 0.55, 1.47, l * 0.6, w * 0.75, i % 2 ? G : G2);
      if (i % 2) blossom(b, [c * l * 0.5, 0.06, s * l * 0.5], 0.1, acc, 0.05, 0);   // gemma cups
    }, az0);
    const m = 3 + rng.int(3);
    for (let i = 0; i < m; i++) {
      const a = az0 + i * 2.4, d = rng.range(0.15, 0.6);
      const top = limb(b, tube(4, 1, 0.8, true), [Math.cos(a) * d, 0.04, Math.sin(a) * d], a, rng.range(0, 0.2), rng.range(0.45, 0.85) * hk, 0.035, G2);
      b.add(cone(6), { p: [top[0], top[1] + 0.03, top[2]], s: [0.18 * lk, 0.13, 0.18 * lk], ...G });
      F.tips.push([top[0], top[1] + 0.1, top[2]]); F.knots.push([top[0], top[1] * 0.5, top[2], 0.035]);
    }
    F.base = 0.6;
  } else {
    b.add(sph(7, 5), { p: [0, 0.28, 0], s: [0.5 * ck, 0.36, 0.5 * ck], ...G, paint: under });
    ring(5 + rng.int(2), (c, s, i) => { const r = rng.range(0.28, 0.4) * ck, d = rng.range(0.42, 0.56) * ck; b.add(sph(7, 5), { p: [c * d, r * 0.68, s * d], s: [r, r * 0.8, r], ...(i % 2 ? G2 : G), paint: under }); }, az0);
    ring(8, (c, s, i) => { const d = i % 2 ? 0.25 : 0.6; b.add(spike(3), { p: [c * d * ck, i % 2 ? 0.68 : 0.5, s * d * ck], s: [0.035, 0.22 * lk, 0.035], ...G }); }, az0 + 0.3);
    const m = 4 + rng.int(3);
    for (let i = 0; i < m; i++) {
      const a = az0 + i * 2.4, d = rng.range(0.05, 0.5) * ck;
      const top = limb(b, tube(3, 1, 0.6, true), [Math.cos(a) * d, 0.4, Math.sin(a) * d], a, rng.range(0, 0.25), rng.range(0.35, 0.6) * hk, 0.02, { color: [0.75, 0.5, 0.25], tint: 0.15, sway });
      b.add(sph(4, 3), { p: top, s: [0.05, 0.09, 0.05], color: mixc(acc, [0.75, 0.5, 0.25], 0.5), tint: 0.15, sway });
      F.tips.push(top);
    }
    F.base = 0.7 * ck;
  }
  dressPlant(b, has, rng, acc, F);
}

// plan 4: seed plants — 0 conifer, 1 broadleaf tree, 2 palm, 3 cactus, 4 flowering bush, 5 bamboo / tall grass
function buildSeedPlant(b, has, rng, form, acc) {
  const F = flora(b, has, rng, acc, 3.2, 0.7, true), { G, G2, B, lk, ck, hk, tk, sway } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    let p = limb(b, tube(6, 1, 0.8, true), [0, 0, 0], az0, rng.range(0.03, 0.14), rng.range(1.0, 1.3) * hk, 0.2 * tk, B);
    F.knots.push([p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 0.18 * tk], [p[0], p[1], p[2], 0.16 * tk]);
    p = limb(b, tube(6, 1, 0.7, true), p, az0 + 2, rng.range(0.05, 0.2), rng.range(0.6, 0.8) * hk, 0.16 * tk, B);
    ring(3 + rng.int(2), (c, s, i, a) => {
      const t = limb(b, tube(4, 1, 0.6, true), [p[0], p[1] - 0.3, p[2]], a, rng.range(0.75, 1.1), rng.range(0.55, 0.85) * ck, 0.08 * tk, B), r = rng.range(0.55, 0.72) * ck;
      b.add(sph(7, 5), { p: [t[0], t[1] + r * 0.2, t[2]], s: [r, r * 0.82, r], ...(i % 2 ? G2 : G), paint: under });
      F.tips.push([t[0] + c * r * 0.4, t[1] + r * 0.92, t[2] + s * r * 0.4]);
    }, az0);
    const r = rng.range(0.72, 0.92) * ck;
    b.add(sph(8, 6), { p: [p[0], p[1] + r * 0.5, p[2]], s: [r, r * 0.85, r], ...G, paint: under });
    F.tips.push([p[0], p[1] + r * 1.35, p[2]], [p[0] + r * 0.5, p[1] + r * 1.2, p[2] + r * 0.3]);
  } else if (form === 2) {
    let p = [0, 0, 0], t = rng.range(0.02, 0.12);
    const curve = rng.range(0.03, 0.12), sl = rng.range(0.56, 0.7) * hk;
    for (let j = 0; j < 4; j++) { p = limb(b, tube(6, 1, 0.9, true), p, az0, t, sl, 0.14 * tk * (1 - j * 0.07), { ...B, color: j % 2 ? mul(B.color, 1.3) : B.color }); t += curve; F.knots.push([p[0], p[1] - sl * 0.4, p[2], 0.13 * tk]); }
    b.add(sph(6, 4), { p, s: 0.2 * tk, ...B });
    ring(7 + rng.int(3), (c, s, i, a) => leaf(b, blade(5, i % 2 ? 0.9 : 0.6, 3), p, a, i % 2 ? rng.range(0.75, 1.05) : rng.range(0.35, 0.6), rng.range(1.2, 1.6) * ck, 0.22 * lk, i % 3 ? G : G2), az0);
    ring(4, (c, s) => F.tips.push([p[0] + c * 0.22, p[1] - 0.06, p[2] + s * 0.22]), az0);
  } else if (form === 3) {
    const col = (base, a, t, l, r) => {
      const top = limb(b, tube(8, 2, 0.9, true), base, a, t, l, r, { ...G, paint: facets(8) });
      b.add(dome(8, 3), { p: top, s: [r * 0.9, r * 0.8, r * 0.9], ...G, paint: facets(8) });
      F.tips.push([top[0], top[1] + r * 0.8, top[2]]); F.knots.push([(base[0] + top[0]) / 2, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2, r]);
    };
    const h = rng.range(2.0, 2.6) * hk, R = rng.range(0.26, 0.34) * tk, n = 1 + rng.int(3);
    col([0, 0, 0], az0, rng.range(0, 0.06), h, R);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * (6.28 / n) + rng.range(-0.4, 0.4), r = R * 0.68;
      const e = limb(b, tube(6, 1, 1, true), [Math.cos(a) * R * 0.5, h * rng.range(0.3, 0.55), Math.sin(a) * R * 0.5], a, 1.45, R + rng.range(0.25, 0.4), r, G);
      b.add(sph(6, 4), { p: e, s: r * 1.05, ...G });
      col(e, a, 0.05, h * rng.range(0.3, 0.5), r);
    }
    for (let j = 0; j < 2; j++) ring(7, (c, s) => b.add(spike(3), { p: [c * (R + 0.06), h * (0.3 + j * 0.4), s * (R + 0.06)], dir: [c, 0.2, s], s: [0.025, 0.2, 0.025], color: BONE, tint: 0.05, sway }), j);
    F.blooms = 4;
  } else if (form === 4) {
    ring(4 + rng.int(2), (c, s, i, a) => {
      const t = limb(b, tube(4, 1, 0.7, true), [c * 0.08, 0.06 * tk, s * 0.08], a, rng.range(0.55, 0.9), rng.range(0.75, 1.0) * hk, 0.07 * tk, B), r = rng.range(0.55, 0.72) * ck;
      b.add(sph(7, 5), { p: [t[0], t[1] + r * 0.25, t[2]], s: [r, r * 0.78, r], ...(i % 2 ? G2 : G), paint: under });
      F.tips.push([t[0] + c * r * 0.3, t[1] + r * 0.98, t[2] + s * r * 0.3], [t[0] - s * r * 0.5, t[1] + r * 0.92, t[2] + c * r * 0.5]);
      F.knots.push([t[0] * 0.5, t[1] * 0.5, t[2] * 0.5, 0.07]);
    }, az0);
    const r = rng.range(0.65, 0.8) * ck, y = hk + r * 0.3;
    b.add(sph(8, 6), { p: [0, y, 0], s: [r, r * 0.8, r], ...G, paint: under });
    F.tips.push([0, y + r * 0.8, 0], [r * 0.5, y + r * 0.69, 0]);
    F.blooms = 12;
    if (!has('flowers')) F.tips.forEach((t, i) => { if (i % 3 === 0) blossom(b, t, 0.16, F.bloom, 0.1, sway); });
  } else if (form === 5) {
    ring(5 + rng.int(2), (c, s, i, a) => {
      let p = [c * 0.2, 0, s * 0.2], t = rng.range(0.04, 0.28);
      const sl = rng.range(0.85, 1.15) * hk * (i % 2 ? 0.85 : 1);
      for (let j = 0; j < 3; j++) {
        p = limb(b, tube(4, 1, 0.92, true), p, a, t, sl, 0.065 * tk, j % 2 ? G2 : G); t += 0.06;
        F.knots.push([p[0], p[1], p[2], 0.06]);
        if (j) for (let k = 0; k < 2; k++) leaf(b, blade(2, 0.4, 0), p, a + k * 3.1 + j * 1.5 + rng.range(-0.5, 0.5), rng.range(0.9, 1.35), rng.range(0.5, 0.75) * lk, 0.1 * lk, k ? G : G2);
      }
      leaf(b, blade(2, 0.4, 0), p, a, t + 0.3, 0.6 * lk, 0.09 * lk, G);
      F.tips.push(p);
    }, az0);
    F.base = 0.35;
  } else {
    const n = 4 + rng.int(2) + (has('needles') ? 1 : 0), th = rng.range(2.3, 2.9) * hk / n, R = rng.range(0.95, 1.2) * ck, y0 = rng.range(0.45, 0.7);
    limb(b, tube(6, 1, 0.6), [0, 0, 0], az0, 0, y0 + 0.5, 0.17 * tk, B);
    F.knots.push([0, y0 * 0.6, 0, 0.16 * tk]);
    for (let i = 0; i < n; i++) {
      const r = R * (1 - i * 0.8 / n), y = y0 + i * th, hh = th * (i === n - 1 ? 2.1 : 1.55), o = i % 2 ? G2 : G;
      b.add(cone(7), { p: [0, y + hh / 2, 0], s: [r, hh, r], ...o, paint: (x, yy, z, c) => (yy < 0 ? mul(c, 0.72) : c) });
      ring(5, (c, s, k, a) => { leaf(b, blade(2, 0.3, 0), [c * r * 0.72, y + 0.12, s * r * 0.72], a, 1.7, 0.5 * lk, 0.17 * lk, o); if (k % 2 === 0) F.tips.push([c * r * 0.75, y + 0.22, s * r * 0.75]); }, i * 0.6 + az0);
    }
    F.tips.push([0, y0 + (n - 1) * th + th * 2.1, 0]);
  }
  dressPlant(b, has, rng, acc, F);
}

// ── fungi ────────────────────────────────────────────────────────────────
function fungi(b, has, rng, acc, H) {
  const pale = has('deathcap'), cap = pale ? [1.12, 1.16, 0.98] : mul([1.1, 0.96, 0.82], (has('melanin') ? 0.5 : 1) * (has('drytol') ? 1.14 : 1)), ct = pale ? 0.3 : has('drytol') ? 0.7 : 0.9;
  b.H = H;
  return {
    C: { color: cap, tint: ct, glow: has('chitin') ? 0.07 : 0 }, C2: { color: mul(cap, 0.62), tint: ct }, S: { color: mul(STEMF, has('melanin') ? 0.72 : 1), tint: 0.1 }, A: { color: acc, tint: 0.2 },
    ck: has('cap') ? 1.22 : 1, fk: has('fruiting') ? 1.1 : 1, veil: pale, caps: [], stems: [], base: 0.3,
  };
}

// stem + cap with a darker gill cone beneath; registers the cap and stem as anchors
function shroom(b, F, base, az, tilt, h, sr, cr, ch, o = {}) {
  const top = limb(b, tube(o.seg || 5, 1, 0.75, true), base, az, tilt, h, sr, F.S);
  b.add(cone(o.big ? 10 : 6), { p: [top[0], top[1] - ch * 0.12, top[2]], rot: [Math.PI, 0, 0], s: [cr * 0.93, ch * 0.24, cr * 0.93], color: [0.42, 0.34, 0.3], tint: 0.25 });
  b.add(o.big ? dome(12, 5) : dome(8, 3), { p: top, s: [cr, ch, cr], ...(o.cap || F.C), paint: o.paint });
  if (F.veil || o.veil) b.add(spike(6), { p: off(base, pol(az, tilt), h * 0.68), s: [sr * 2.6, sr * 1.3, sr * 2.6], color: WHITE, tint: 0.05 });
  if (F.veil) b.add(sph(5, 2), { p: [base[0], base[1] + sr * 1.15, base[2]], s: [sr * 1.7, sr * 1.3, sr * 1.7], color: WHITE, tint: 0.1 });
  F.caps.push([top[0], top[1], top[2], cr, ch]); F.stems.push([base, az, tilt, h, sr]);
  return top;
}

const onCap = (cp, a, e, k = 1) => [cp[0] + Math.cos(a) * Math.sin(e) * cp[3] * k, cp[1] + Math.cos(e) * cp[4] * k, cp[2] + Math.sin(a) * Math.sin(e) * cp[3] * k];

function dressFungus(b, has, rng, acc, F) {
  const { caps, stems, base: R, C, S } = F;
  if (has('mycotoxin')) { const col = rng.pick([WHITE, YELLOW, RED]), per = caps.length > 2 ? 3 : 6; caps.slice(0, 5).forEach(cp => { for (let i = 0; i < per; i++) b.add(dot(), { p: onCap(cp, rng.range(0, 6.28), rng.range(0.2, 1.05)), s: Math.max(0.04, cp[3] * 0.13), color: col, tint: 0, glow: 0.2 }); }); }
  if (has('sporecloud')) for (let i = 0; i < 7; i++) { const cp = caps.length ? caps[i % caps.length] : [0, b.H * 0.5, 0, R, 0.1]; b.add(dot(), { p: [cp[0] + rng.range(-1, 1) * (cp[3] + 0.1), cp[1] + cp[4] + rng.range(0.12, 0.5), cp[2] + rng.range(-1, 1) * (cp[3] + 0.1)], s: rng.range(0.035, 0.055), color: mixc(acc, WHITE, 0.5), tint: 0, glow: 1.1, sway: 2 }); }
  if (has('lichen')) { ring(3, (c, s) => b.add(sph(5, 2), { p: [c * (R + 0.15), 0.035, s * (R + 0.15)], s: [0.22, 0.035, 0.17], color: [0.6, 0.85, 0.55], tint: 0.1 }), 0.9); caps.slice(0, 2).forEach(cp => b.add(sph(4, 2), { p: onCap(cp, 2, 0.6), s: [cp[3] * 0.3, cp[4] * 0.12 + 0.02, cp[3] * 0.25], color: [0.6, 0.85, 0.55], tint: 0.1 })); }
  if (has('yeasting')) caps.slice(0, 4).forEach((cp, i) => b.add(sph(4, 2), { p: onCap(cp, i * 2.4, 1.35, 1.1), s: Math.max(0.05, cp[3] * 0.24), ...C }));
  if (has('bracket')) {
    if (stems.length) stems.slice(0, 2).forEach(([sb, az, tilt, h, sr], i) => { for (let j = 0; j < 2; j++) { const q = off(sb, pol(az, tilt), h * (0.35 + j * 0.25)), a = i * 2 + j * 2.6, r = sr * 2.2 + 0.08; b.add(dome(5, 2), { p: [q[0] + Math.cos(a) * sr * 0.7, q[1], q[2] + Math.sin(a) * sr * 0.7], s: [r, r * 0.35, r], ...F.C2 }); } });
    else ring(3, (c, s) => b.add(dome(5, 2), { p: [c * R * 0.9, 0.04, s * R * 0.9], s: [0.2, 0.08, 0.2], ...F.C2 }), 2);
  }
  if (has('puffball')) ring(3, (c, s) => b.add(sph(5, 3), { p: [c * (R + 0.22), 0.13, s * (R + 0.22)], s: 0.16, color: mul(C.color, 1.1), tint: C.tint * 0.7, paint: (x, y, z, col) => (y > 0.9 ? mul(col, 0.4) : col) }), 0.4);
  if (has('truffle')) ring(2, (c, s) => b.add(sph(5, 3), { p: [c * (R + 0.1), 0.08, s * (R + 0.1)], s: [0.21, 0.16, 0.18], color: [0.2, 0.15, 0.11], tint: 0.05, paint: pits(5, 3) }), 2.6);
  if (has('sclerotia')) ring(4, (c, s) => b.add(dot(), { p: [c * R * 0.95, 0.05, s * R * 0.95], s: [0.11, 0.08, 0.1], color: [0.18, 0.14, 0.12], tint: 0 }), 1.7);
  if (has('slimemould')) ring(3, (c, s, i, a) => b.add(sph(5, 2), { p: [c * (R + 0.18), 0.06, s * (R + 0.18)], rot: [0, -a, 0], s: [0.24, 0.09, 0.17], color: mixc(acc, YELLOW, 0.5), tint: 0.2, pulse: 2.5 }), 0.1);
  if (has('exoenzyme')) ring(4, (c, s) => b.add(dot(), { p: [c * (R + 0.3), 0.04, s * (R + 0.3)], s: 0.07, color: [1, 0.8, 0.4], tint: 0, glow: 0.45 }), 1.3);
  if (has('antibiotic')) b.add(hoop(), { p: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0], s: [R * 1.3 + 0.3, R * 1.3 + 0.3, 0.5], color: [0.7, 0.95, 0.95], tint: 0, glow: 0.35 });
  if (has('rhizoid')) ring(6, (c, s, i, a) => limb(b, spike(3), [c * R * 0.6, 0.05, s * R * 0.6], a, 1.55, 0.3 + R * 0.45, [0.045, 0.03], { color: mul(STEMF, 0.7), tint: 0.15 }));
  if (has('mycorrhiza')) ring(5, (c, s, i, a) => { const e = limb(b, spike(3), [c * R * 0.6, 0.05, s * R * 0.6], a, 1.55, 0.7 + R * 0.7, [0.028, 0.02], S); b.add(dot(), { p: e, s: 0.06, color: acc, tint: 0, glow: 0.3 }); }, 0.3);
  if (has('cords')) ring(4, (c, s, i, a) => limb(b, tube(3, 1, 0.5, true), [c * R * 0.5, 0.05, s * R * 0.5], a, 1.52, 0.8 + R * 0.6, [0.06, 0.05], WOOD), 0.8);
  if (has('hyphae')) ring(9, (c, s, i, a) => limb(b, spike(3), [c * (R + 0.05), 0.02, s * (R + 0.05)], a, 0.6, 0.26, 0.016, S), 0.5);
  if (has('mycelium')) b.add(sph(8, 2), { p: [0, 0.015, 0], s: [R * 1.6 + 0.3, 0.03, R * 1.6 + 0.3], color: [1, 1, 0.95], tint: 0.15 });
  if (has('rot')) b.add(tube(4, 1, 0.9), { p: [-R * 0.6 - 0.25, 0.1, 0.1], rot: [Math.PI / 2, 0, 0.5], s: [0.13, 0.95, 0.13], color: [0.3, 0.2, 0.12], tint: 0 });
}

// plan 1: moulds — 0 slime blob, 1 pin-mould mat, 2 yeast buds, 3 veined plasmodium fan, 4 sporangia stalks, 5 ringed colony
function buildMould(b, has, rng, form, acc) {
  const F = fungi(b, has, rng, acc, 0.8), { C, C2, S, A, ck, fk, caps } = F, az0 = rng.range(0, 6.28);
  const slime = { color: mixc(acc, YELLOW, 0.35), tint: 0.3 };
  if (form === 1) {
    b.add(sph(9, 3), { p: [0, 0.04, 0], s: [0.95, 0.07, 0.85], color: S.color, tint: 0.35 });
    const n = 14 + rng.int(6);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = Math.sqrt((i + 0.5) / n) * 0.8;
      const top = limb(b, spike(3), [Math.cos(a) * d, 0.05, Math.sin(a) * d], a, rng.range(0, 0.35), rng.range(0.3, 0.7) * fk, 0.024, S);
      if (i % 3 < 2) { b.add(sph(4, 3), { p: top, s: 0.065 * ck, ...(i % 2 ? C : C2) }); if (i % 4 === 0) caps.push([top[0], top[1], top[2], 0.065, 0.065]); }
    }
    F.base = 0.85;
  } else if (form === 2) {
    const pts = [[0, 0.4 * ck, 0, 0.36 * ck]], n = 6 + rng.int(3);
    for (let i = 1; i < n; i++) {
      const q = pts[rng.int(pts.length)], a = rng.range(0, 6.28), e = rng.range(0.5, 1.5), r = q[3] * rng.range(0.68, 0.88), d = q[3] + r * 0.7;
      pts.push([q[0] + Math.cos(a) * Math.sin(e) * d, Math.min(0.9 * fk, Math.max(r * 1.05, q[1] + Math.cos(e) * d)), q[2] + Math.sin(a) * Math.sin(e) * d, r]);
    }
    pts.forEach(([x, y, z, r], i) => { b.add(sph(7, 5), { p: [x, y, z], s: [r, r * 1.12, r], ...(i % 3 === 2 ? C2 : C), pulse: 1, paint: under }); b.add(sph(4, 2), { p: [x, y + r * 1.1, z], s: [r * 0.3, r * 0.08, r * 0.3], ...A }); caps.push([x, y, z, r, r * 1.12]); });
    F.base = 0.45;
  } else if (form === 3) {
    const o = [-Math.cos(az0) * 0.35, 0.05, -Math.sin(az0) * 0.35], n = 4 + rng.int(2);
    leaf(b, blade(3, 0, 2), [o[0], 0.03, o[2]], az0, 1.54, 1.4, 0.9, C2);
    b.add(sph(6, 4), { p: [o[0], 0.12, o[2]], s: [0.26, 0.17, 0.26], ...C, pulse: 2 });
    for (let i = 0; i < n; i++) {
      const a = az0 + (i / (n - 1) - 0.5) * 1.5, t = limb(b, tube(4, 1, 0.75, true), o, a, 1.5, rng.range(0.5, 0.7), [0.075, 0.055], C);
      for (const sd of [-1, 1]) { const e = limb(b, tube(4, 1, 0.6, true), t, a + sd * rng.range(0.2, 0.45), 1.5, rng.range(0.35, 0.55), [0.055, 0.045], C); b.add(sph(5, 3), { p: e, s: [0.14, 0.1, 0.14], ...slime, pulse: 2 }); caps.push([e[0], e[1], e[2], 0.14, 0.1]); }
    }
    F.base = 0.5;
  } else if (form === 4) {
    b.add(sph(8, 3), { p: [0, 0.04, 0], s: [0.62, 0.06, 0.56], ...C2 });
    const n = 6 + rng.int(4);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = Math.sqrt((i + 0.5) / n) * 0.5, r = rng.range(0.1, 0.16) * ck;
      const top = limb(b, tube(4, 1, 0.5, true), [Math.cos(a) * d, 0.04, Math.sin(a) * d], a, rng.range(0.05, 0.6) * Math.sqrt(d * 2), rng.range(0.4, 0.95) * fk, 0.035, S);
      b.add(sph(6, 4), { p: top, s: [r, r * rng.range(0.9, 1.4), r], ...(i % 3 ? C : A), glow: 0.1 });
      caps.push([top[0], top[1], top[2], r, r]);
    }
    F.base = 0.6;
  } else if (form === 5) {
    b.add(sph(10, 3), { p: [0, 0.03, 0], s: [ck, 0.05, ck], ...C });
    b.add(sph(10, 3), { p: [0, 0.07, 0], s: [0.7 * ck, 0.06, 0.7 * ck], color: S.color, tint: 0.3 });
    b.add(sph(8, 3), { p: [0, 0.11, 0], s: [0.42 * ck, 0.08, 0.42 * ck], ...A });
    ring(9 + rng.int(4), (c, s, i) => { const r = rng.range(0.1, 0.16); b.add(dome(6, 2), { p: [c * 0.93 * ck, 0.03, s * 0.93 * ck], s: [r, r * 1.2, r], ...(i % 2 ? C : C2) }); if (i % 3 === 0) caps.push([c * 0.93 * ck, 0.03, s * 0.93 * ck, r, r * 1.2]); }, az0);
    ring(5, (c, s, i, a) => limb(b, spike(3), [c * 0.12, 0.12, s * 0.12], a, 0.4, 0.35 * fk, 0.03, S), az0);
    caps.push([0, 0.12, 0, 0.4, 0.08]);
    F.base = ck;
  } else {
    b.add(sph(9, 6), { p: [0, 0.22, 0], s: [0.58 * ck, 0.3, 0.54 * ck], ...C, pulse: 2, paint: under });
    ring(5 + rng.int(3), (c, s, i, a0) => {
      const a = a0 + rng.range(-0.3, 0.3), e = limb(b, tube(5, 1, 0.6, true), [Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3], a, 1.5, rng.range(0.45, 0.95), [0.14, 0.09], { ...C, pulse: 2 });
      b.add(sph(6, 4), { p: e, s: [0.19, 0.12, 0.19], ...slime, pulse: 2.5 });
      caps.push([e[0], e[1], e[2], 0.19, 0.12]);
    }, az0);
    caps.push([0, 0.22, 0, 0.58, 0.3]);
    F.base = 0.6;
  }
  dressFungus(b, has, rng, acc, F);
}

// plan 2: hyphal bodies — 0 hyphal tuft, 1 coral fungus, 2 cup fungus, 3 jelly ears, 4 crust with pin stalks, 5 club fingers
function buildHyphal(b, has, rng, form, acc) {
  const F = fungi(b, has, rng, acc, 1.2), { C, C2, S, A, ck, fk, caps } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    const tipf = t => { b.add(sph(4, 2), { p: t, s: 0.095, color: mul(C.color, 1.35), tint: C.tint * 0.8 }); caps.push([t[0], t[1], t[2], 0.095, 0.095]); };
    ring(3, (c, s, i, a) => fork(b, rng, tube(5, 1, 0.8, true), [c * 0.12, 0, s * 0.12], a, rng.range(0.1, 0.4), rng.range(0.5, 0.64) * fk, 0.13, 2, C, tipf, null, null, 0.36), az0);
    fork(b, rng, tube(5, 1, 0.8, true), [0, 0, 0], az0, 0.05, 0.7 * fk, 0.14, 1, C, tipf, null, null, 0.3);
  } else if (form === 2) {
    const n = 3 + rng.int(2);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 6.28 / (n - 1), d = i ? rng.range(0.5, 0.7) : 0, r = (i ? rng.range(0.28, 0.44) : 0.52) * ck, h = r * 0.7;
      const top = limb(b, tube(5, 1, 0.9, true), [Math.cos(a) * d, 0, Math.sin(a) * d], a, i ? rng.range(0, 0.3) : 0, rng.range(0.1, 0.35) * fk, r * 0.22, S);
      b.add(tube(8, 1, 1.9), { p: [top[0], top[1] + h / 2 - 0.02, top[2]], s: [r * 0.52, h, r * 0.52], ...C });
      b.add(sph(8, 3), { p: [top[0], top[1] + h - 0.02, top[2]], s: [r * 0.8, r * 0.06, r * 0.8], ...A, glow: 0.12 });
      caps.push([top[0], top[1] + h, top[2], r * 0.75, 0.02]);
    }
    F.base = 0.6;
  } else if (form === 3) {
    ring(5 + rng.int(2), (c, s, i, a) => {
      const r = rng.range(0.32, 0.5) * ck, t = rng.range(0.35, 1.0), d = pol(a, t), p = off([c * 0.15, 0.06, s * 0.15], d, r * 0.95), tw = rng.range(-0.5, 0.5);
      b.add(sph(7, 5), { p, lean: [a, t, tw], s: [r, r * 0.95, r * 0.26], ...C, glow: 0.12, pulse: 1 });
      b.add(sph(5, 3), { p: [p[0] - c * Math.cos(t) * r * 0.14, p[1] + Math.sin(t) * r * 0.14, p[2] - s * Math.cos(t) * r * 0.14], lean: [a, t, tw], s: [r * 0.55, r * 0.6, r * 0.2], ...C2 });
      caps.push([p[0], p[1], p[2], r * 0.5, r * 0.5]);
    }, az0);
    F.base = 0.45;
  } else if (form === 4) {
    b.add(sph(7, 3), { p: [0, 0.05, 0], s: [0.5, 0.06, 0.45], ...C2 });
    ring(5, (c, s, i) => { const r = rng.range(0.3, 0.45); b.add(sph(7, 3), { p: [c * 0.48, 0.035, s * 0.48], s: [r, 0.05, r * 0.8], ...(i % 2 ? C2 : { color: S.color, tint: 0.4 }) }); }, az0);
    const n = 6 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = Math.sqrt((i + 0.5) / n) * 0.7, r = rng.range(0.07, 0.1) * ck;
      const top = limb(b, tube(4, 1, 0.6, true), [Math.cos(a) * d, 0.05, Math.sin(a) * d], a, rng.range(0, 0.3), rng.range(0.35, 0.85) * fk, 0.032, S);
      b.add(sph(5, 3), { p: top, s: [r, r * 0.8, r], ...(i % 3 ? C : A) });
      caps.push([top[0], top[1], top[2], r, r * 0.8]);
    }
    F.base = 0.8;
  } else if (form === 5) {
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = i ? rng.range(0.15, 0.4) : 0, r = rng.range(0.06, 0.09);
      const top = limb(b, tube(5, 1, 1.6, true), [Math.cos(a) * d, 0, Math.sin(a) * d], a, rng.range(0, 0.4), rng.range(0.5, 1.15) * fk, r, C);
      b.add(sph(6, 4), { p: top, s: [r * 1.7 * ck, r * 2.4, r * 1.7 * ck], ...(i % 2 ? A : { color: mul(C.color, 1.3), tint: C.tint * 0.8 }) });
      caps.push([top[0], top[1], top[2], r * 1.7, r * 2.4]);
    }
    F.base = 0.45;
  } else {
    const tipf = t => { b.add(dot(), { p: t, s: 0.058, ...C, glow: 0.15 }); caps.push([t[0], t[1], t[2], 0.05, 0.05]); };
    b.add(sph(8, 3), { p: [0, 0.03, 0], s: [0.5, 0.05, 0.5], color: S.color, tint: 0.3 });
    ring(4, (c, s, i, a) => fork(b, rng, tube(3, 1, 0.75, true), [c * 0.12, 0, s * 0.12], a, rng.range(0.15, 0.6), rng.range(0.42, 0.56) * fk, 0.04, 2, S, tipf, null, null, 0.6), az0);
    F.base = 0.5;
  }
  dressFungus(b, has, rng, acc, F);
}

// plan 3: small fruiting bodies — 0 mushroom troop, 1 bracket shelves, 2 puff cushions, 3 lichen crust with cups, 4 stalked goblets, 5 earthstar
function buildShroomlet(b, has, rng, form, acc) {
  const F = fungi(b, has, rng, acc, 1.4), { C, C2, S, A, ck, fk, caps } = F, az0 = rng.range(0, 6.28);
  const zone = (x, y, z, c) => (y > 0.8 ? mul(c, 0.6) : y < 0.2 ? mul(c, 1.4) : c);
  if (form === 1) {
    const h = rng.range(0.9, 1.25) * fk, R = rng.range(0.26, 0.34), ta = rng.range(0, 0.25), n = 4 + rng.int(2);
    limb(b, tube(7, 1, 0.85), [0, 0, 0], az0, ta, h, R, WOOD);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.2 + rng.range(-0.3, 0.3), f = (i + 0.6) / (n + 0.4), q = off([0, 0, 0], pol(az0, ta), h * f), r = rng.range(0.34, 0.52) * ck * (1 - f * 0.3);
      const p = [q[0] + Math.cos(a) * R * 0.8, q[1], q[2] + Math.sin(a) * R * 0.8];
      b.add(dome(8, 3), { p, s: [r, r * 0.38, r], ...C, paint: zone });
      b.add(cone(6), { p: [p[0], p[1] - r * 0.06, p[2]], rot: [Math.PI, 0, 0], s: [r * 0.95, r * 0.12, r * 0.95], color: [1, 0.95, 0.8], tint: 0.1 });
      caps.push([p[0], p[1], p[2], r, r * 0.38]);
    }
    F.base = R + 0.1;
  } else if (form === 2) {
    const n = 4 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 6.28 / (n - 1), r = (i ? rng.range(0.26, 0.42) : 0.48) * ck, d = i ? 0.42 + r * 0.6 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const y = r * 0.8 * fk - 0.07;
      b.add(sph(8, 5), { p: [x, y, z], s: [r, r * 0.8 * fk, r], color: mul(C.color, 1.1), tint: C.tint * 0.75, paint: under });
      b.add(sph(4, 2), { p: [x, y + r * 0.8 * fk, z], s: [r * 0.15, r * 0.04, r * 0.15], color: BLACK, tint: 0.1 });
      if (i < 3) ring(5, (c, s) => b.add(spike(3), { p: [x + c * r * 0.55, y + r * 0.68 * fk, z + s * r * 0.55], dir: [c * 0.5, 1, s * 0.5], s: [r * 0.07, r * 0.2, r * 0.07], ...A }), i);
      caps.push([x, y, z, r, r * 0.8 * fk]);
    }
    F.base = 0.7;
  } else if (form === 3) {
    const LG = { color: [0.84, 0.97, 0.82], tint: 0.45 }, LG2 = { color: [0.66, 0.78, 0.66], tint: 0.45 };
    b.add(sph(8, 3), { p: [0, 0.05, 0], s: [0.45, 0.06, 0.45], ...LG });
    ring(6 + rng.int(2), (c, s, i, a) => leaf(b, blade(2, 0, 2), [0, 0.03, 0], a, 1.5, rng.range(0.6, 0.95) * ck, 0.34, i % 2 ? LG : LG2), az0);
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = rng.range(0.1, 0.7), tall = i < 3, r = rng.range(0.1, 0.17) * ck;
      const top = limb(b, tube(4, 1, 0.9, true), [Math.cos(a) * d, 0.04, Math.sin(a) * d], a, rng.range(0, 0.25), (tall ? rng.range(0.4, 0.75) : rng.range(0.08, 0.25)) * fk, 0.045, LG);
      b.add(cone(6), { p: [top[0], top[1] + r * 0.15, top[2]], rot: [Math.PI, 0, 0], s: [r, r * 0.6, r], ...A, glow: 0.1 });
      caps.push([top[0], top[1] + r * 0.4, top[2], r * 0.8, 0.02]);
    }
    F.base = 0.75;
  } else if (form === 4) {
    const n = 3 + rng.int(2);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 6.28 / n, d = i ? 0.42 : 0.1, r = rng.range(0.22, 0.32) * ck, h = r * 1.3;
      const top = limb(b, tube(5, 1, 0.8, true), [Math.cos(a) * d, 0, Math.sin(a) * d], a, rng.range(0.05, 0.35), rng.range(0.3, 0.75) * fk, 0.06, S);
      b.add(tube(7, 1, 1.9), { p: [top[0], top[1] + h / 2 - 0.03, top[2]], s: [r * 0.52, h, r * 0.52], ...C });
      b.add(sph(6, 2), { p: [top[0], top[1] + h - 0.025, top[2]], s: [r * 0.82, 0.02, r * 0.82], ...C2 });
      ring(3, (c, s) => b.add(sph(4, 2), { p: [top[0] + c * r * 0.36, top[1] + h, top[2] + s * r * 0.36], s: [r * 0.24, r * 0.14, r * 0.24], ...A }), i);
      caps.push([top[0], top[1] + h, top[2], r * 0.8, 0.02]);
    }
    F.base = 0.55;
  } else if (form === 5) {
    const r = rng.range(0.32, 0.42) * ck, y = r * 0.9 + 0.12;
    b.add(sph(8, 6), { p: [0, y, 0], s: [r, r * 0.9 * fk, r], ...C, paint: under });
    b.add(cone(5), { p: [0, y + r * 0.9 * fk + 0.03, 0], s: [r * 0.22, r * 0.3, r * 0.22], ...C2 });
    b.add(sph(8, 3), { p: [0, 0.1, 0], s: [r * 1.2, 0.08, r * 1.2], ...S });
    ring(6 + rng.int(3), (c, s, i, a) => leaf(b, blade(3, 0.45, 0), [c * r * 0.5, 0.14, s * r * 0.5], a, 1.15, rng.range(0.7, 0.95) * ck, 0.2, { color: mul(STEMF, i % 2 ? 0.78 : 0.95), tint: 0.35 }), az0);
    caps.push([0, y, 0, r, r * 0.9]);
    F.base = 0.8;
  } else {
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.4, d = i ? 0.2 + i * 0.12 : 0, cr = rng.range(0.22, 0.36) * ck;
      shroom(b, F, [Math.cos(a) * d, 0, Math.sin(a) * d], a, rng.range(0, 0.25), rng.range(0.5, 1.2) * fk * (1 - i * 0.06), cr * 0.22 + 0.02, cr, cr * rng.range(0.55, 0.9));
    }
    F.base = 0.6;
  }
  dressFungus(b, has, rng, acc, F);
}

// plan 4: great fruiting bodies — 0 big mushroom, 1 tall parasol, 2 morel, 3 giant puffball, 4 brackets on a stump, 5 veiled stinkhorn
function buildMushroom(b, has, rng, form, acc) {
  const F = fungi(b, has, rng, acc, 2.8), { C, C2, S, A, ck, fk, caps } = F, az0 = rng.range(0, 6.28);
  if (form === 1) {
    const h = rng.range(2.4, 2.9) * fk, cr = rng.range(1.05, 1.35) * ck, ch = cr * 0.26;
    const top = shroom(b, F, [0, 0, 0], az0, rng.range(0, 0.08), h, 0.11, cr, ch, { big: 1, seg: 6, veil: 1 });
    b.add(sph(6, 4), { p: [top[0], top[1] + ch * 0.92, top[2]], s: [cr * 0.22, cr * 0.1, cr * 0.22], ...C2 });
    ring(8, (c, s) => b.add(sph(4, 2), { p: [top[0] + c * cr * 0.6, top[1] + ch * 0.8, top[2] + s * cr * 0.6], s: [cr * 0.09, 0.025, cr * 0.09], ...A }), az0);
    b.add(sph(6, 4), { p: [0, 0.12, 0], s: [0.2, 0.18, 0.2], ...S });
  } else if (form === 2) {
    const morel = (base, k, a) => {
      const sr = 0.24 * k, top = limb(b, tube(6, 1, 0.85, true), base, a, rng.range(0, 0.12), rng.range(0.9, 1.2) * k * fk, sr, S), ch = rng.range(0.85, 1.1) * k * ck, cr = rng.range(0.42, 0.55) * k * ck;
      b.add(sph(10, 7), { p: [top[0], top[1] + ch * 0.8, top[2]], s: [cr, ch, cr], ...C, paint: pits(10, 7) });
      caps.push([top[0], top[1] + ch * 0.8, top[2], cr, ch]); F.stems.push([base, a, 0, 1, sr]);
    };
    morel([0, 0, 0], 1, az0);
    ring(1 + rng.int(2), (c, s, i, a) => morel([c * 0.8, 0, s * 0.8], rng.range(0.45, 0.65), a), az0);
    F.base = 0.4;
  } else if (form === 3) {
    const R = rng.range(0.95, 1.2) * ck, y = R * 0.85 * fk - 0.06;
    b.add(tube(7, 1, 1.5, true), { p: [0, 0.15, 0], s: [R * 0.4, 0.4, R * 0.4], ...S });
    b.add(sph(11, 8), { p: [0, y, 0], s: [R, R * 0.85 * fk, R], color: mul(C.color, 1.1), tint: C.tint * 0.7, paint: under, pulse: 0.5 });
    b.add(cone(6), { p: [0, y + R * 0.85 * fk, 0], s: [R * 0.14, R * 0.12, R * 0.14], ...C2 });
    for (let i = 0; i < 12; i++) { const a = rng.range(0, 6.28), e = rng.range(0.3, 1.2), d = [Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)]; b.add(spike(4), { p: [d[0] * R * 1.03, y + d[1] * R * 0.88 * fk, d[2] * R * 1.03], dir: d, s: [R * 0.07, R * 0.12, R * 0.07], ...A }); }
    ring(1 + rng.int(2), (c, s) => { const r = rng.range(0.25, 0.4); b.add(sph(7, 5), { p: [c * (R + r * 0.6), r * 0.75, s * (R + r * 0.6)], s: [r, r * 0.85, r], color: mul(C.color, 1.1), tint: C.tint * 0.7, paint: under }); }, az0);
    caps.push([0, y, 0, R, R * 0.85]);
    F.base = R * 0.8;
  } else if (form === 4) {
    const h = rng.range(2.2, 2.8) * fk, R = rng.range(0.34, 0.44), ta = rng.range(0, 0.12), n = 5 + rng.int(3);
    const zone = (x, y, z, c) => (y > 0.8 ? mul(c, 0.6) : y < 0.2 ? mul(c, 1.4) : c);
    limb(b, tube(8, 2, 0.8), [0, 0, 0], az0, ta, h, R, WOOD);
    ring(4, (c, s, i, a) => limb(b, cone(4), [c * R * 0.4, 0.2, s * R * 0.4], a, 1.78, R + 0.5, [0.13, 0.15], WOOD), az0);
    for (let i = 0; i < n; i++) {
      const a = az0 + i * 2.2 + rng.range(-0.3, 0.3), f = (i + 0.7) / (n + 0.3), q = off([0, 0, 0], pol(az0, ta), h * f), r = rng.range(0.5, 0.8) * ck * (1 - f * 0.3), rs = R * (1 - f * 0.2) * 0.8;
      const p = [q[0] + Math.cos(a) * rs, q[1], q[2] + Math.sin(a) * rs];
      b.add(dome(9, 3), { p, s: [r, r * 0.36, r], ...C, paint: zone });
      b.add(cone(6), { p: [p[0], p[1] - r * 0.06, p[2]], rot: [Math.PI, 0, 0], s: [r * 0.95, r * 0.12, r * 0.95], color: [1, 0.95, 0.8], tint: 0.1 });
      caps.push([p[0], p[1], p[2], r, r * 0.36]);
    }
    F.base = R + 0.25;
  } else if (form === 5) {
    const h = rng.range(2.2, 2.7) * fk, ch = rng.range(0.6, 0.8) * ck, vl = rng.range(0.7, 1.05), vr = rng.range(0.45, 0.68) * ck;
    b.add(sph(7, 4), { p: [0, 0.2, 0], s: [0.36, 0.28, 0.36], color: WHITE, tint: 0.1 });
    const top = limb(b, tube(7, 2, 0.85, true), [0, 0, 0], az0, rng.range(0, 0.1), h, 0.17, S);
    b.add(sph(7, 5), { p: [top[0], top[1] + ch * 0.3, top[2]], s: [0.34 * ck, ch * 0.62, 0.34 * ck], color: mul(C.color, 0.62), tint: C.tint, glow: 0.12, paint: pits(7, 5) });
    b.add(spike(10, 3), { p: [top[0], top[1] - vl / 2 + 0.1, top[2]], s: [vr, vl, vr], color: mixc(WHITE, acc, 0.3), tint: 0.1, paint: (x, y, z, c) => ((Math.round(Math.atan2(z, x) * 10 / 6.2832 + 10) + Math.round((0.5 - y) * 3)) % 2 ? mul(c, 0.62) : c) });
    caps.push([top[0], top[1] + ch * 0.2, top[2], 0.2 * ck, ch * 0.6]); F.stems.push([[0, 0, 0], az0, 0, h * 0.5, 0.17]);
    F.base = 0.4;
  } else {
    const h = rng.range(1.7, 2.2) * fk, cr = rng.range(1.0, 1.3) * ck, ch = cr * rng.range(0.5, 0.75);
    shroom(b, F, [0, 0, 0], az0, rng.range(0, 0.12), h, rng.range(0.2, 0.28), cr, ch, { big: 1, seg: 7 });
    if (!has('mycotoxin')) for (let i = 0; i < 5; i++) b.add(sph(4, 2), { p: onCap(caps[0], rng.range(0, 6.28), rng.range(0.2, 1.0)), s: cr * 0.08, color: mixc(acc, WHITE, 0.5), tint: 0.1 });
    ring(1 + rng.int(2), (c, s, i, a) => shroom(b, F, [c * rng.range(0.7, 1.0), 0, s * rng.range(0.7, 1.0)], a, rng.range(0.05, 0.25), h * rng.range(0.3, 0.45), 0.09, cr * 0.36, ch * 0.4), az0 + 1);
    F.base = 0.4;
  }
  dressFungus(b, has, rng, acc, F);
}

const ANIMAL = [buildCell, buildColony, buildSwimmer, buildSprawler, buildBeast];
const PLANT = [buildAlga, buildAlga, buildSeaweed, buildLandPlant, buildSeedPlant];
const FUNGUS = [buildMould, buildMould, buildHyphal, buildShroomlet, buildMushroom];
// how big one body unit is, relative to an organism's collision radius
export const PLAN_SCALE = [1.0, 0.95, 0.9, 0.8, 0.72];
// how far above its ground reference each plan floats
export const PLAN_LIFT = [0.9, 1.0, 1.1, 0.0, 0.0];
// the same scale convention for rooted kingdoms, by plan; they sit on the ground (lift 0)
export const ROOTED_SCALE = { P: [0.8, 0.8, 0.85, 0.8, 1.15], F: [0.8, 0.8, 0.8, 0.8, 0.9] };

// sp: {kingdom 'M'|'P'|'F'|'A', plan 0..4, form 0..5, variant, traits}
export function buildBody(sp) {
  const b = new Builder();
  const set = new Set(sp.traits || []);
  const plan = Math.max(0, Math.min(4, sp.plan | 0)), form = (((sp.form | 0) % 6) + 6) % 6;
  const kingdom = sp.kingdom || (plan >= 2 ? 'A' : 'M');
  const rng = new Rng((sp.variant | 0) * 7 + 13 + form * 101);
  // a second, fixed colour per species (bellies, stripes, fin tips, spots): used at low tint
  const acc = hsv(rng.next(), rng.range(0.5, 0.9), rng.range(0.8, 1));
  (kingdom === 'P' ? PLANT : kingdom === 'F' ? FUNGUS : ANIMAL)[plan](b, id => set.has(id), rng, form, acc);
  return b.build();
}
