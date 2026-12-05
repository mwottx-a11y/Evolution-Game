// Everything drawn with three.js: terrain, water, creatures, food, effects,
// plus the touch camera. Reads the simulation, never writes to it.

import * as THREE from '../../vendor/three.module.min.js';
import { WORLD, HALF, G, CELL, NCELL } from '../sim/world.js';
import { MAXA, MAXF } from '../sim/sim.js';
import { NG, GI } from '../sim/genes.js';
import { buildBody, PLAN_SCALE, ROOTED_SCALE } from './bodies.js';

const gHUE = GI.hue, gLONG = GI.longevity, gSPEED = GI.speed, gARMOR = GI.armor;
const PITCH = 0.98; // radians above the horizon
const NSPOT = 18;

// Per-era look. Colours are display-space rgb.
const THEMES = [
  { fog: [0.045, 0.085, 0.06], shallow: [0.42, 0.44, 0.2], deep: [0.035, 0.075, 0.075], light: [1.0, 0.9, 0.7], amb: [0.42, 0.5, 0.42], rim: 0.9, fogD: 0.0075, snow: [1.0, 0.9, 0.55], food: [0.95, 0.85, 0.4] },
  { fog: [0.025, 0.09, 0.11], shallow: [0.2, 0.5, 0.46], deep: [0.02, 0.07, 0.13], light: [0.9, 1.0, 0.95], amb: [0.36, 0.5, 0.55], rim: 0.75, fogD: 0.007, snow: [0.7, 1.0, 0.95], food: [0.55, 0.95, 0.5] },
  { fog: [0.03, 0.11, 0.2], shallow: [0.3, 0.62, 0.66], deep: [0.03, 0.09, 0.24], light: [1.0, 1.0, 0.95], amb: [0.4, 0.5, 0.6], rim: 0.4, fogD: 0.006, snow: [0.8, 0.95, 1.0], food: [0.45, 0.9, 0.4] },
  { fog: [0.07, 0.2, 0.3], shallow: [0.25, 0.62, 0.66], deep: [0.03, 0.12, 0.3], light: [1.0, 0.97, 0.88], amb: [0.5, 0.52, 0.55], rim: 0.22, fogD: 0.0035, snow: [1, 1, 1], food: [0.35, 0.75, 0.25] },
  { fog: [0.1, 0.21, 0.3], shallow: [0.28, 0.6, 0.62], deep: [0.04, 0.12, 0.28], light: [1.0, 0.95, 0.82], amb: [0.52, 0.52, 0.52], rim: 0.2, fogD: 0.0035, snow: [1, 1, 1], food: [0.4, 0.72, 0.22] },
];

export const SUB_HUE = [0, 0.075, -0.075, 0.14], SUB_LIGHT = [1, 1.22, 0.8, 1.1];
export const LENSES = [
  { k: 'none', n: 'Natural' },
  { k: 'temp', n: 'Temperature', gene: 'thermo', lo: 'cold', hi: 'hot', ramp: [[0.1, 0.25, 0.75], [0.85, 0.9, 0.9], [0.9, 0.2, 0.1]] },
  { k: 'tox', n: 'Toxins', gene: 'toxRes', lo: 'clean', hi: 'poisoned', ramp: [[0.05, 0.1, 0.12], [0.45, 0.15, 0.6], [0.7, 0.95, 0.2]] },
  { k: 'oxy', n: 'Oxygen', gene: 'aerobic', lo: 'none', hi: 'rich', ramp: [[0.3, 0.05, 0.05], [0.25, 0.4, 0.5], [0.6, 1.0, 1.0]] },
  { k: 'salt', n: 'Salt and dryness', gene: 'osmo', lo: 'fresh, humid', hi: 'salty, arid', ramp: [[0.05, 0.35, 0.4], [0.5, 0.6, 0.5], [0.98, 0.92, 0.75]] },
  { k: 'uv', n: 'Ultraviolet', gene: 'uvRes', lo: 'dark', hi: 'harsh', ramp: [[0.03, 0.03, 0.08], [0.45, 0.2, 0.8], [1.0, 0.9, 1.0]] },
  { k: 'nutr', n: 'Nutrients', scale: 0.8, lo: 'stripped', hi: 'rich', ramp: [[0.22, 0.14, 0.1], [0.4, 0.5, 0.15], [0.3, 0.95, 0.3]] },
  { k: 'detr', n: 'Dead matter', scale: 8, lo: 'clean', hi: 'thick', ramp: [[0.06, 0.07, 0.1], [0.45, 0.3, 0.16], [0.95, 0.8, 0.5]] },
  { k: 'minerals', n: 'Minerals', gene: 'chemo', lo: 'none', hi: 'vent', ramp: [[0.05, 0.06, 0.1], [0.6, 0.3, 0.1], [1.0, 0.85, 0.3]] },
];

const COMMON_FRAG = `
uniform vec3 uFogCol; uniform float uFogD; uniform vec3 uCam; uniform float uDim;
vec3 applyFog(vec3 col, vec3 world) {
  float dist = length(uCam - world);
  float fog = 1.0 - exp(-dist * uFogD);
  return mix(col * uDim, uFogCol * uDim, fog);
}`;

const BODY_VERT = `
attribute vec2 aProps; attribute vec3 aAnim; attribute vec2 aMotion;
uniform float uTime;
varying vec3 vColor; varying vec3 vNormal; varying vec3 vWorld; varying float vGlow;
void main() {
  vec3 p = position;
  float ph = aMotion.x + uTime * (1.4 + aMotion.y * 9.0);
  float tail = clamp(0.35 - p.x * 0.5, 0.0, 1.7);
  p.z += aAnim.x * sin(ph - p.x * 2.2) * 0.17 * tail;
  float pulse = max(aAnim.y, 0.0);
  p *= 1.0 + pulse * 0.035 * sin(ph * 0.6 + p.x * 3.0 + p.z * 2.0);
  float flap = max(-aAnim.y, 0.0);
  p.y += flap * abs(p.z) * 0.5 * sin(ph * 1.3);
  float stride = smoothstep(0.02, 0.25, aMotion.y);
  p.x += aAnim.z * sin(ph * 1.2) * 0.34 * clamp(1.0 - p.y * 0.85, 0.0, 1.0) * stride;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(instanceMatrix) * normal);
  vColor = mix(color, color * instanceColor, aProps.x);
  vGlow = aProps.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const BODY_FRAG = `
uniform vec3 uLightDir; uniform vec3 uLightCol; uniform vec3 uAmb; uniform float uRim; uniform vec3 uWater; uniform float uLand;
varying vec3 vColor; varying vec3 vNormal; varying vec3 vWorld; varying float vGlow;
${COMMON_FRAG}
void main() {
  vec3 n = normalize(vNormal);
  float d = dot(n, uLightDir) * 0.5 + 0.5;
  vec3 col = vColor * (uAmb + uLightCol * d * d);
  vec3 v = normalize(uCam - vWorld);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.4);
  col += (vColor * 0.9 + 0.2) * rim * uRim;
  col = mix(col, vColor * 1.5, clamp(vGlow, 0.0, 1.0)) + vColor * max(vGlow - 1.0, 0.0);
  if (uLand > 0.5) col = mix(col, uWater, smoothstep(0.0, -1.6, vWorld.y) * 0.7);
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}`;

const TERRAIN_VERT = `
varying vec3 vColor; varying vec3 vWorld;
void main() {
  vColor = color;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TERRAIN_FRAG = `
uniform vec3 uLightDir; uniform float uTime; uniform float uLand; uniform float uLens;
uniform vec4 uSpot[${NSPOT}]; uniform vec4 uSpotCol[${NSPOT}];
varying vec3 vColor; varying vec3 vWorld;
${COMMON_FRAG}
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  float d = clamp(dot(n, uLightDir), 0.0, 1.0);
  vec3 col = vColor * (0.5 + 0.7 * d);
  float under = uLand > 0.5 ? smoothstep(0.05, -0.5, vWorld.y) : 1.0;
  vec2 q = vWorld.xz * 0.42;
  float c = sin(q.x * 1.7 + uTime * 0.6 + sin(q.y * 1.3 + uTime * 0.4) * 1.5) * sin(q.y * 1.9 - uTime * 0.5 + sin(q.x * 1.1 - uTime * 0.3) * 1.5);
  c = smoothstep(0.72, 1.0, 1.0 - abs(c));
  col += col * c * under * (1.0 - uLens) * 0.32;
  if (uLens > 0.5) {
    vec2 gq = abs(fract(vWorld.xz / ${CELL.toFixed(3)}) - 0.5);
    col *= 1.0 - smoothstep(0.46, 0.5, max(gq.x, gq.y)) * 0.12;
  }
  for (int i = 0; i < ${NSPOT}; i++) {
    vec4 s = uSpot[i];
    if (s.z <= 0.0) continue;
    float r = length(vWorld.xz - s.xy) / s.z;
    float a;
    if (s.w < 0.5) a = 1.0 - smoothstep(0.0, 1.0, r);
    else {
      float pulse = fract(uTime * 0.7 + float(i) * 0.37);
      a = smoothstep(0.9, 0.96, r) * (1.0 - smoothstep(0.98, 1.04, r));
      a += smoothstep(pulse - 0.06, pulse, r) * (1.0 - smoothstep(pulse, pulse + 0.03, r)) * (1.0 - pulse) * 0.8;
      a += (1.0 - smoothstep(0.0, 1.0, r)) * 0.12;
    }
    col += uSpotCol[i].rgb * a * uSpotCol[i].a;
  }
  gl_FragColor = vec4(applyFog(col, vWorld), 1.0);
}`;

const WATER_FRAG = `
uniform float uTime; uniform vec3 uWater;
varying vec3 vWorld;
${COMMON_FRAG}
void main() {
  vec2 q = vWorld.xz * 0.22;
  float w = sin(q.x * 2.1 + uTime * 0.8 + sin(q.y * 1.7 + uTime * 0.5) * 1.3) * sin(q.y * 2.3 - uTime * 0.6 + sin(q.x * 1.3) * 1.3);
  float near = 1.0 - smoothstep(60.0, 150.0, length(uCam - vWorld));
  float edge = smoothstep(${(HALF - 2).toFixed(1)}, ${(HALF + 10).toFixed(1)}, max(abs(vWorld.x), abs(vWorld.z)));
  float glint = smoothstep(0.86, 1.0, w) * near;
  vec3 col = uWater * 1.25 + glint * 0.35;
  gl_FragColor = vec4(applyFog(col, vWorld), mix(0.3 + glint * 0.35, 0.92, edge));
}`;

// Everything beyond the edge of the dish is still dark; the edge itself catches the light like glass.
const DISH_FRAG = `
uniform vec3 uScope; uniform vec3 uCol; uniform float uTime;
varying vec3 vWorld;
void main() {
  vec2 q = vWorld.xz - uScope.xy;
  float d = length(q), r = uScope.z;
  float w = 0.5 + r * 0.035;
  float a = smoothstep(r - w * 0.4, r + w, d);
  float rim = exp(-pow((d - r) / (w * 0.45), 2.0));
  float shimmer = 0.75 + 0.25 * sin(atan(q.y, q.x) * 9.0 + uTime * 0.6);
  vec3 col = uCol * 0.28 + vec3(0.7, 0.9, 1.0) * rim * 0.5 * shimmer;
  gl_FragColor = vec4(col, max(a * 0.95, rim * 0.5));
}`;

const SIMPLE_VERT = `
varying vec3 vWorld; varying vec2 vUv;
void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;

const GLOW_VERT = `
varying vec2 vUv; varying vec3 vCol;
void main() { vUv = uv; vCol = instanceColor; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const GLOW_FRAG = `
varying vec2 vUv; varying vec3 vCol;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.0, 1.0, r)) * 0.6;
  gl_FragColor = vec4(vCol * a, a);
}`;

const POINT_VERT = `
attribute vec4 aColor; attribute float aSize;
uniform float uScale;
varying vec4 vColor;
void main() {
  vColor = aColor;
  vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const POINT_FRAG = `
varying vec4 vColor;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.3, 1.0, r)) * vColor.a;
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

const SNOW_VERT = `
attribute float aSeed;
uniform float uTime; uniform vec3 uCentre; uniform float uScale;
varying float vA;
void main() {
  vec3 box = vec3(90.0, 14.0, 90.0);
  vec3 p = position + vec3(sin(uTime * 0.2 + aSeed * 6.0) * 1.5, -uTime * (0.25 + aSeed * 0.3), cos(uTime * 0.17 + aSeed * 9.0) * 1.5);
  p = mod(p - uCentre + box * 0.5, box) - box * 0.5 + uCentre;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vA = 0.25 + 0.5 * aSeed;
  gl_PointSize = (1.5 + aSeed * 2.5) * uScale / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const SNOW_FRAG = `
uniform vec3 uCol; varying float vA;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.2, 1.0, r)) * vA; gl_FragColor = vec4(uCol * a, a); }`;

function hsl(h, s, l, out, o) {
  h = ((h % 1) + 1) % 1;
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  out[o] = f(0); out[o + 1] = f(8); out[o + 2] = f(4);
}

// Each species has its own depth of colour as well as its own hue.
const toneS = sp => 0.48 + ((sp.id * 0.37) % 1) * 0.36, toneL = sp => 0.45 + ((sp.id * 0.61) % 1) * 0.17;
export function speciesColor(sp, out = [0, 0, 0]) {
  hsl(sp.hue, toneS(sp), toneL(sp) + 0.04, out, 0);
  return out;
}
export function subCss(sp, k) {
  const c = [0, 0, 0];
  hsl(sp.hue + SUB_HUE[k & 3], toneS(sp), Math.min(0.8, toneL(sp) * SUB_LIGHT[k & 3]), c, 0);
  return `rgb(${Math.round(Math.min(1, c[0]) * 255)},${Math.round(Math.min(1, c[1]) * 255)},${Math.round(Math.min(1, c[2]) * 255)})`;
}
export function speciesCss(sp) {
  const c = speciesColor(sp);
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(r, v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v < 0.5 ? mix3(r[0], r[1], v * 2) : mix3(r[1], r[2], v * 2 - 2 + 1); }

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    r.setPixelRatio(this.pixelRatio);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
    this.target = new THREE.Vector3(0, 0, 0);
    this.dist = 55;
    this.time = 0;
    this.lens = 0;
    this.sim = null;
    this.shakeAmt = 0;
    this.selected = 0;     // agent uid
    this.frameMs = 16; this._slow = 0;

    this.shared = {
      uTime: { value: 0 }, uFogCol: { value: new THREE.Vector3() }, uFogD: { value: 0.006 }, uCam: { value: new THREE.Vector3() },
      uDim: { value: 1 }, uLightDir: { value: new THREE.Vector3(0.35, 0.85, 0.4).normalize() }, uLightCol: { value: new THREE.Vector3(1, 1, 1) },
      uAmb: { value: new THREE.Vector3(0.4, 0.4, 0.4) }, uLand: { value: 0 }, uWater: { value: new THREE.Vector3(0.05, 0.2, 0.3) }, uDeep: { value: new THREE.Vector3(0.03, 0.08, 0.1) },
    };

    // terrain: one vertex per grid cell centre
    const tg = this.terrainGeo = new THREE.PlaneGeometry(WORLD - CELL, WORLD - CELL, G - 1, G - 1);
    tg.rotateX(-Math.PI / 2);
    tg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NCELL * 3), 3));
    this.spots = []; this.spotCols = [];
    for (let i = 0; i < NSPOT; i++) { this.spots.push(new THREE.Vector4()); this.spotCols.push(new THREE.Vector4()); }
    this.terrainMat = new THREE.ShaderMaterial({
      uniforms: { ...this.shared, uLens: { value: 0 }, uSpot: { value: this.spots }, uSpotCol: { value: this.spotCols } },
      vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, vertexColors: true,
    });
    this.terrain = new THREE.Mesh(tg, this.terrainMat);
    this.terrain.frustumCulled = false;
    this.scene.add(this.terrain);
    // a skirt so the world's edge fades into fog instead of ending
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.shared, vertexShader: SIMPLE_VERT,
      fragmentShader: `varying vec3 vWorld; uniform vec3 uDeep; ${COMMON_FRAG} void main(){ gl_FragColor = vec4(applyFog(uDeep, vWorld), 1.0); }`,
    }));
    skirt.position.y = -7.4;
    this.scene.add(skirt);

    this.water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.shared, vertexShader: SIMPLE_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false,
    }));
    this.water.renderOrder = 2;
    this.scene.add(this.water);

    this.dishU = { uScope: { value: new THREE.Vector3(0, 0, 999) }, uCol: { value: new THREE.Vector3() }, uTime: this.shared.uTime };
    this.dish = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.dishU, vertexShader: SIMPLE_VERT, fragmentShader: DISH_FRAG, transparent: true, depthTest: false, depthWrite: false,
    }));
    this.dish.position.y = 0.1; this.dish.renderOrder = 6; this.dish.frustumCulled = false; this.dish.visible = false;
    this.scene.add(this.dish);
    this.auto = null;      // 'life': the camera eases out as life spreads; 'all': it keeps the whole dish in frame; null: the player has it
    this.maxDist = 140; this._lifeR = 3; this._lifeAt = -1; this._lifeX = 0; this._lifeY = 0;

    // creatures
    this.bodyMats = [];
    this.recs = new Map();
    this.cap = MAXA;

    // food
    const fg = new THREE.IcosahedronGeometry(1, 0);
    const fn = fg.attributes.position.count;
    fg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(fn * 3).fill(1), 3));
    fg.setAttribute('aProps', new THREE.Float32BufferAttribute(new Float32Array(fn * 2).map((_, i) => (i % 2 ? 0.55 : 1)), 2));
    fg.setAttribute('aAnim', new THREE.Float32BufferAttribute(new Float32Array(fn * 3).map((_, i) => (i % 3 === 1 ? 2 : 0)), 3));
    this.foodMotion = new THREE.InstancedBufferAttribute(new Float32Array(MAXF * 2), 2);
    fg.setAttribute('aMotion', this.foodMotion);
    this.foodMat = this.makeBodyMat(0.5);
    this.food = new THREE.InstancedMesh(fg, this.foodMat, MAXF);
    this.food.frustumCulled = false;
    this.food.setColorAt(0, new THREE.Color(1, 1, 1));
    this.scene.add(this.food);
    this._foodVersion = -1;

    // particles
    const PN = this.PN = 420;
    const pg = new THREE.BufferGeometry();
    this.pPos = new Float32Array(PN * 3); this.pCol = new Float32Array(PN * 4); this.pSize = new Float32Array(PN);
    this.pVel = new Float32Array(PN * 3); this.pLife = new Float32Array(PN); this.pMax = new Float32Array(PN); this.pBase = new Float32Array(PN * 2);
    pg.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    pg.setAttribute('aColor', new THREE.BufferAttribute(this.pCol, 4));
    pg.setAttribute('aSize', new THREE.BufferAttribute(this.pSize, 1));
    this.pointScale = { value: 300 };
    const addBlend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    this.particles = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { uScale: this.pointScale }, vertexShader: POINT_VERT, fragmentShader: POINT_FRAG, ...addBlend }));
    this.particles.frustumCulled = false; this.particles.renderOrder = 4;
    this.scene.add(this.particles);
    this.pNext = 0;

    // drifting motes
    const SN = 260, sg = new THREE.BufferGeometry();
    const sp = new Float32Array(SN * 3), ss = new Float32Array(SN);
    for (let i = 0; i < SN; i++) { sp[i * 3] = Math.random() * 90; sp[i * 3 + 1] = Math.random() * 14 - 5; sp[i * 3 + 2] = Math.random() * 90; ss[i] = Math.random(); }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
    this.snowU = { uTime: this.shared.uTime, uCentre: { value: this.target }, uScale: this.pointScale, uCol: { value: new THREE.Vector3(1, 1, 1) } };
    this.snow = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: this.snowU, vertexShader: SNOW_VERT, fragmentShader: SNOW_FRAG, ...addBlend }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 3;
    this.scene.add(this.snow);

    // selection ring, meteor
    this.brush = null;     // { x, y, r, col: [r, g, b] } while a world tool is aimed
    this.selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }));
    this.selRing.visible = false; this.selRing.renderOrder = 5;
    this.scene.add(this.selRing);
    this.meteor = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
    this.meteor.visible = false;
    this.scene.add(this.meteor);

    this._m = new THREE.Matrix4(); this._c = [0, 0, 0];
    this._ray = new THREE.Raycaster(); this._v2 = new THREE.Vector2(); this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); this._v3 = new THREE.Vector3();
    this.resize();
  }

  makeBodyMat(rim) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.shared, uRim: { value: rim } },
      vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, vertexColors: true,
    });
    return mat;
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // portrait phones need a wider vertical view to see as much world
    this.camera.fov = w < h ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.pointScale.value = h * this.pixelRatio * 0.16;
    this.w = w; this.h = h;
  }

  // ── world binding ──────────────────────────────────────────────────────

  setSim(sim) {
    this.sim = sim;
    for (const rec of this.recs.values()) { this.scene.remove(rec.mesh); rec.mesh.geometry.dispose(); }
    this.recs.clear();
    this._world = null;
    this.selected = 0;
    for (let i = 0; i < this.PN; i++) this.pLife[i] = 0;
    this.syncWorld(true);
  }

  syncWorld(force) {
    const sim = this.sim, w = sim.world;
    if (this._world !== w || force) { this._world = w; this._wv = -1; this._sea = 99; this._ev = -1; this._era = -1; this._foodVersion = -1; this._paintAt = 0; }
    if (this._era !== w.eraIdx) {
      // a new age changes the light, not the planet
      this._era = w.eraIdx; this._wv = -1;
      const th = this.theme = THEMES[w.eraIdx];
      const s = this.shared;
      s.uFogCol.value.set(th.fog[0], th.fog[1], th.fog[2]);
      s.uFogD.value = th.fogD;
      s.uLightCol.value.set(th.light[0], th.light[1], th.light[2]);
      s.uAmb.value.set(th.amb[0], th.amb[1], th.amb[2]);
      s.uLand.value = 1;
      s.uWater.value.set(th.deep[0] * 1.6, th.deep[1] * 1.6, th.deep[2] * 1.5);
      s.uDeep.value.set(th.deep[0] * 0.85, th.deep[1] * 0.85, th.deep[2] * 0.85);
      this.scene.background = new THREE.Color().setRGB(th.fog[0], th.fog[1], th.fog[2], THREE.SRGBColorSpace);
      this.snowU.uCol.value.set(th.snow[0], th.snow[1], th.snow[2]);
      this.dishU.uCol.value.set(th.fog[0], th.fog[1], th.fog[2]);
      this.planeY = 0;
      this._plane.constant = 0;
      this.target.y = 0;
      for (const rec of this.recs.values()) rec.mesh.material.uniforms.uRim.value = th.rim * (rec.plan < 2 ? 1 : 0.6);
    }
    const sea = w.seaLevel();
    if (Math.abs(sea - this._sea) > 0.004 || this._ev !== w.elevVersion) {
      this._sea = sea; this._ev = w.elevVersion; this._wv = -1;
      const pos = this.terrainGeo.attributes.position;
      for (let i = 0; i < NCELL; i++) pos.setY(i, w.elevToY(w.elev[i]));
      pos.needsUpdate = true;
    }
    // ground cover, nutrients and dead matter drift all the time; repaint about once a second
    if (this._wv !== w.version || this._lensDirty || this.time - this._paintAt > 1) {
      this._wv = w.version; this._lensDirty = false; this._paintAt = this.time;
      this.paintTerrain();
    }
  }

  paintTerrain() {
    const w = this._world, th = this.theme, col = this.terrainGeo.attributes.color, arr = col.array;
    const lens = LENSES[this.lens];
    const land = true, sea = w.seaLevel();
    for (let i = 0; i < NCELL; i++) {
      let c;
      if (lens.k !== 'none') c = ramp(lens.ramp, lens.scale ? w[lens.k][i] / lens.scale : w[lens.k][i]);
      else {
        const t = w.temp[i];
        if (land && w.land[i]) {
          const h = w.elev[i] - sea, arid = w.salt[i];
          const lush = [0.2, 0.42, 0.16], dry = [0.72, 0.6, 0.36], rock = [0.42, 0.4, 0.38], snow = [0.9, 0.93, 0.96], sand = [0.8, 0.74, 0.52];
          // bare rock and dust until something roots here
          const bare = mix3([0.4, 0.34, 0.3], dry, Math.min(1, arid * 1.15)), cov = Math.min(1, w.cover[i] * 1.6);
          c = mix3(bare, mix3(lush, [0.5, 0.52, 0.26], Math.min(1, arid * 1.15)), cov);
          if (t > 0.75) c = mix3(c, [0.75, 0.42, 0.22], Math.min(1, (t - 0.75) * 3));
          c = mix3(c, rock, Math.min(0.9, Math.max(0, (h - 0.5) * 2.2)));
          if (h < 0.07) c = mix3(sand, c, h / 0.07);
          if (t < 0.17) c = mix3(c, snow, Math.min(1, (0.17 - t) * 7));
          else if (t < 0.32) c = mix3(c, [0.45, 0.5, 0.42], (0.32 - t) * 4);
        } else {
          const depth = land ? Math.min(1, Math.max(0, (sea - w.elev[i]) * 1.1)) : -w.elev[i];
          c = mix3(th.shallow, th.deep, Math.min(1, depth * 1.05));
          if (t < 0.2) c = mix3(c, [0.75, 0.88, 0.95], Math.min(0.8, (0.2 - t) * 5));
          else if (t > 0.85) c = mix3(c, [0.6, 0.2, 0.1], Math.min(0.6, (t - 0.85) * 4));
        }
        const m = w.minerals[i];
        if (m > 0.15) c = mix3(c, [0.95, 0.55, 0.15], Math.min(0.65, (m - 0.15) * 0.8));
        const tx = w.tox[i];
        if (tx > 0.22) c = mix3(c, [0.5, 0.16, 0.62], Math.min(0.7, (tx - 0.22) * 1.3));
      }
      arr[i * 3] = c[0]; arr[i * 3 + 1] = c[1]; arr[i * 3 + 2] = c[2];
    }
    col.needsUpdate = true;
  }

  setLens(idx) { this.lens = idx; this._lensDirty = true; this.terrainMat.uniforms.uLens.value = idx ? 1 : 0; }

  // ── per-frame ──────────────────────────────────────────────────────────

  update(dt, animRate) {
    const sim = this.sim;
    if (!sim) return;
    this.time += dt * (0.25 + 0.75 * Math.min(animRate, 1.5));
    this.shared.uTime.value = this.time;
    this.syncWorld(false);
    const w = sim.world;

    // light dims with dust, and tints with deep cold
    const dim = 1 + Math.min(0, w.climate.light) * 1.2;
    this.shared.uDim.value += (dim - this.shared.uDim.value) * Math.min(1, dt * 2);

    const sc = sim.scope;
    this.dish.visible = !sc.open;
    this.dishU.uScope.value.set(sc.x, sc.y, sc.r);
    this.updateCreatures(dt);
    this.updateFood();
    this.updateSpots();
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  rec(sp) {
    let rec = this.recs.get(sp.id);
    const need = sp.pop + 4;
    if (!rec || rec.geomVersion !== sp.geomVersion || rec.cap < need) {
      // a form that began as one newborn gets a small buffer, which grows with it
      const cap = Math.min(this.cap, Math.max(16, 2 ** Math.ceil(Math.log2(need * 1.5))));
      const reuse = rec && rec.geomVersion === sp.geomVersion;
      if (rec) { this.scene.remove(rec.mesh); if (!reuse) rec.mesh.geometry.dispose(); rec.mesh.dispose(); }
      const geo = reuse ? rec.mesh.geometry : buildBody(sp);
      const motion = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
      geo.setAttribute('aMotion', motion);
      const mat = rec ? rec.mesh.material : this.makeBodyMat(this.theme.rim * (sp.plan < 2 ? 1 : 0.6));
      mat.uniforms.uRim.value = this.theme.rim * (sp.plan < 2 ? 1 : 0.6);
      const mesh = new THREE.InstancedMesh(geo, mat, cap);
      mesh.frustumCulled = false;
      mesh.setColorAt(0, new THREE.Color(1, 1, 1));
      this.scene.add(mesh);
      rec = { mesh, motion, geomVersion: sp.geomVersion, plan: sp.plan, count: 0, cap };
      this.recs.set(sp.id, rec);
    }
    return rec;
  }

  agentY(i, w, sp) {
    const g = w.heightAt(this.sim.ax[i], this.sim.ay[i]);
    if (sp.mods.flight) return Math.max(g, 0) + 3.2;
    if (sp.rooted) return Math.max(g, -1.15);   // on the bed, or as deep as still shows through the water
    return g < -0.9 ? Math.max(g + 0.7, -0.55) : Math.max(g, -0.45);
  }

  updateCreatures() {
    const sim = this.sim, w = sim.world;
    for (const rec of this.recs.values()) rec.count = 0;
    const live = new Set();
    for (const sp of sim.species) if (sp.extinctAt < 0) { live.add(sp.id); this.rec(sp); }
    for (const [id, rec] of this.recs) if (!live.has(id)) { this.scene.remove(rec.mesh); rec.mesh.geometry.dispose(); rec.mesh.material.dispose(); this.recs.delete(id); }

    const c = this._c;
    let selFound = false;
    const tNow = this.time;
    for (let i = 0; i < sim.n; i++) {
      const s = sim.asp[i];
      if (s < 0) continue;
      const sp = sim.species[s], rec = this.recs.get(s);
      if (!rec) continue;
      if (rec.count >= rec.cap) continue;
      const k = rec.count++;
      const x = sim.ax[i], z = sim.ay[i];
      const grow = Math.min(1, 0.5 + 0.5 * sim.aage[i] / (5 + 10 * sim.genes[i * NG + gLONG]));
      const rooted = sp.rooted, rs = ROOTED_SCALE && ROOTED_SCALE[sp.kingdom];
      const sc = sim.drad[i] * (rs ? rs[sp.plan] : PLAN_SCALE[sp.plan]) * grow * 1.5;
      const sat = toneS(sp), lit = toneL(sp);
      const seed = (sim.aid[i] * 0.618034) % 1;
      let y = this.agentY(i, w, sp);
      if (!rooted && (sp.plan < 3 || y < 0)) y += Math.sin(tNow * 1.3 + seed * 6.28) * 0.12;
      const h = rooted ? seed * 6.283 : sim.ah[i], ch = Math.cos(h) * sc, sh = Math.sin(h) * sc;
      const m = rec.mesh.instanceMatrix.array, o = k * 16;
      // no two are quite the same shape: the quick are longer and leaner, the armoured stouter, the long-lived taller
      const gs = sim.genes[i * NG + gSPEED] - 0.5, ga = sim.genes[i * NG + gARMOR] - 0.2;
      const len = rooted ? 1 + ga * 0.35 : 1 + gs * 0.55, wid = rooted ? len : 1 - gs * 0.3 + ga * 0.4;
      const hgt = rooted ? 1 + (sim.genes[i * NG + gLONG] - 0.4) * 0.6 : wid;
      m[o] = ch * len; m[o + 1] = 0; m[o + 2] = sh * len; m[o + 3] = 0;
      m[o + 4] = 0; m[o + 5] = sc * hgt; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = -sh * wid; m[o + 9] = 0; m[o + 10] = ch * wid; m[o + 11] = 0;
      m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
      // colour: species hue, nudged by the individual's own pigment gene
      const e = sim.ae[i] / sim.dmaxE[i];
      const sb = sim.asub[i] & 3;   // subspecies wear a shifted shade of the species colour
      hsl(sp.hue + SUB_HUE[sb] + (sim.genes[i * NG + gHUE] - 0.5) * 0.22, sat, lit * SUB_LIGHT[sb] * (0.62 + 0.38 * Math.min(1, e * 1.6)), c, 0);
      if (sim.adis[i] > 0) { c[0] = c[0] * 0.6 + 0.2; c[1] = c[1] * 0.6 + 0.32; c[2] *= 0.5; }
      if (sim.ahurt[i] > 0) { const f = Math.min(1, sim.ahurt[i] * 4); c[0] += (1.4 - c[0]) * f; c[1] += (1.2 - c[1]) * f; c[2] += (1.2 - c[2]) * f; }
      const ca = rec.mesh.instanceColor.array;
      ca[k * 3] = c[0]; ca[k * 3 + 1] = c[1]; ca[k * 3 + 2] = c[2];
      const ma = rec.motion.array;
      ma[k * 2] = seed * 6.283;
      ma[k * 2 + 1] = rooted ? 0.03 : Math.min(1, Math.hypot(sim.avx[i], sim.avy[i]) / 7);
      if (this.selected && sim.aid[i] === this.selected) {
        selFound = true; this.selIndex = i;
        this.selRing.position.set(x, y, z);
        this.selRing.scale.setScalar(sim.drad[i] * 2.2 + 0.4);
      }
    }
    for (const rec of this.recs.values()) {
      rec.mesh.count = rec.count;
      rec.mesh.instanceMatrix.needsUpdate = true;
      rec.mesh.instanceColor.needsUpdate = true;
      rec.motion.needsUpdate = true;
    }
    if (this.selected && !selFound) { this.selected = 0; this.selIndex = -1; }
    this.selRing.visible = !!this.selected;
  }

  updateFood() {
    const sim = this.sim, w = sim.world;
    if (this._foodVersion === sim.foodVersion) return;
    this._foodVersion = sim.foodVersion;
    const m = this.food.instanceMatrix.array, ca = this.food.instanceColor.array, mo = this.foodMotion.array;
    const th = this.theme;
    let k = 0;
    for (let f = 0; f < sim.fn; f++) {
      if (!sim.falive[f]) continue;
      const x = sim.fx[f], z = sim.fy[f];
      const meat = sim.ftype[f] === 1, soup = sim.ftype[f] === 2;
      const g = w.heightAt(x, z);
      const onLand = g > 0;
      const s = meat ? 0.34 + Math.min(0.4, sim.fval[f] * 0.012) : soup ? 0.2 : onLand ? 0.46 : 0.36;
      const y = onLand ? g + s * 0.8 : Math.max(g + 0.5, -0.5);
      const o = k * 16;
      m[o] = s; m[o + 1] = 0; m[o + 2] = 0; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = onLand ? s * 1.5 : s; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = 0; m[o + 9] = 0; m[o + 10] = s; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
      if (meat) { ca[k * 3] = 0.95; ca[k * 3 + 1] = 0.4; ca[k * 3 + 2] = 0.42; }
      else if (soup) { const v = 0.75 + ((f * 0.61) % 1) * 0.3; ca[k * 3] = 0.82 * v; ca[k * 3 + 1] = 0.86 * v; ca[k * 3 + 2] = 0.72 * v; }   // scraps of the soup: small and pale
      else { const v = 0.8 + ((f * 0.61) % 1) * 0.4; ca[k * 3] = th.food[0] * v; ca[k * 3 + 1] = th.food[1] * v; ca[k * 3 + 2] = th.food[2] * v; }
      mo[k * 2] = f * 1.7; mo[k * 2 + 1] = 0;
      k++;
    }
    this.food.count = k;
    this.food.instanceMatrix.needsUpdate = true;
    this.food.instanceColor.needsUpdate = true;
    this.foodMotion.needsUpdate = true;
  }

  // Coloured decals painted by the terrain shader: vents, blobs, warnings, the tool brush.
  updateSpots() {
    const sim = this.sim, w = sim.world;
    let n = 0;
    const put = (x, y, r, style, cr, cg, cb, a) => {
      if (n >= NSPOT) return;
      this.spots[n].set(x, y, r, style); this.spotCols[n].set(cr, cg, cb, a); n++;
    };
    const b = this.brush;
    if (b) put(b.x, b.y, b.r, 1, b.col[0], b.col[1], b.col[2], 0.9);
    let meteor = false;
    for (const ev of sim.pending) {
      if (!ev.r) continue;
      put(ev.x, ev.y, ev.r, 1, 1.0, 0.25, 0.15, 0.9);
      if (ev.id === 'meteor') {
        const left = ev.at - sim.time;
        if (left < 2.2) {
          meteor = true;
          const t = Math.max(0, left) / 2.2;
          this.meteor.position.set(ev.x + t * 50, this.planeY + 2 + t * 90, ev.y - t * 30);
          if (Math.random() < 0.8) this.emit(this.meteor.position.x, this.meteor.position.y, this.meteor.position.z, 1, 0.6, 0.2, 5, 0.7, 2);
        }
      }
    }
    this.meteor.visible = meteor;
    for (const bl of w.blobs) {
      const t = bl.age / bl.dur, env = Math.min(1, t / 0.1, (1 - t) / 0.25);
      if (bl.key === 'tox') put(bl.x, bl.y, bl.r, 0, 0.5, 0.15, 0.7, 0.55 * env);
      else if (bl.key === 'temp') { put(bl.x, bl.y, bl.r, 0, 1.0, 0.35, 0.08, 0.7 * env); if (Math.random() < 0.5) this.emit(bl.x + (Math.random() - 0.5) * bl.r, w.heightAt(bl.x, bl.y) + 0.5, bl.y + (Math.random() - 0.5) * bl.r, 1, 0.5, 0.15, 3.5, 1.4, 3, 2.5); }
    }
    for (const v of w.vents) {
      put(v.x, v.y, 5.5, 0, 1.0, 0.5, 0.12, 0.5 + 0.15 * Math.sin(this.time * 2 + v.x));
      if (Math.random() < 0.12) this.emit(v.x + (Math.random() - 0.5) * 2, w.heightAt(v.x, v.y) + 0.3, v.y + (Math.random() - 0.5) * 2, 1, 0.75, 0.4, 2.2, 2.2, 0.5, 2);
    }
    for (; n < NSPOT; n++) this.spots[n].set(0, 0, 0, 0);
  }

  emit(x, y, z, r, g, b, size, life, spread, rise = 0) {
    const i = this.pNext; this.pNext = (this.pNext + 1) % this.PN;
    this.pPos[i * 3] = x; this.pPos[i * 3 + 1] = y; this.pPos[i * 3 + 2] = z;
    this.pVel[i * 3] = (Math.random() - 0.5) * spread; this.pVel[i * 3 + 1] = rise + (Math.random() - 0.3) * spread * 0.6; this.pVel[i * 3 + 2] = (Math.random() - 0.5) * spread;
    this.pCol[i * 4] = r; this.pCol[i * 4 + 1] = g; this.pCol[i * 4 + 2] = b; this.pCol[i * 4 + 3] = 1;
    this.pBase[i * 2] = size; this.pLife[i] = life; this.pMax[i] = life; this.pSize[i] = size;
  }

  burst(n, x, y, z, r, g, b, size, life, spread, rise) { for (let k = 0; k < n; k++) this.emit(x, y, z, r, g, b, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.8), spread, rise); }

  updateParticles(dt) {
    for (let i = 0; i < this.PN; i++) {
      if (this.pLife[i] <= 0) { this.pCol[i * 4 + 3] = 0; continue; }
      this.pLife[i] -= dt;
      const t = Math.max(0, this.pLife[i] / this.pMax[i]);
      this.pPos[i * 3] += this.pVel[i * 3] * dt; this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt; this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      const damp = 1 - Math.min(1, dt * 1.5);
      this.pVel[i * 3] *= damp; this.pVel[i * 3 + 2] *= damp;
      this.pCol[i * 4 + 3] = t;
      this.pSize[i] = this.pBase[i * 2] * (0.5 + 0.5 * t);
    }
    const g = this.particles.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aColor.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }

  // Reactions to things the simulation reports.
  fx(ev) {
    const w = this.sim.world;
    const y = Math.max(w.heightAt(ev.x, ev.y), -0.4) + 0.9;
    if (ev.k === 'birth') this.burst(4, ev.x, y, ev.y, 0.45, 1, 0.9, 2.2, 0.8, 1.6, 1.2);
    else if (ev.k === 'pair') this.burst(6, ev.x, y, ev.y, 1, 0.6, 0.85, 2.4, 0.9, 1.8, 1.4);
    else if (ev.k === 'mutant') this.burst(14, ev.x, y, ev.y, 1, 0.82, 0.3, 3.2, 1.3, 3.2, 2.2);
    else if (ev.k === 'death') {
      if (ev.cause === 1) this.burst(5, ev.x, y, ev.y, 1, 0.3, 0.3, 2.6, 0.7, 2.6, 0.5);
    } else if (ev.k === 'hit') this.burst(2, ev.x, y, ev.y, 1, 0.95, 0.8, 1.8, 0.3, 3, 0.5);
    else if (ev.k === 'ink') this.burst(10, ev.x, y, ev.y, 0.04, 0.04, 0.08, 7, 1.6, 2.2, 0.2);
    else if (ev.k === 'erupt') { this.burst(60, ev.x, y, ev.y, 1, 0.5, 0.12, 6, 2.2, 12, 7); this.shakeAmt = Math.max(this.shakeAmt, 1.2); }
    else if (ev.k === 'impact') { this.burst(90, ev.x, y, ev.y, 1, 0.75, 0.4, 8, 2.4, 22, 9); this.burst(30, ev.x, y, ev.y, 0.5, 0.45, 0.4, 12, 3.5, 8, 3); this.shakeAmt = Math.max(this.shakeAmt, 3); }
    else if (ev.k === 'speciation') this.burst(26, ev.x, y, ev.y, 1, 0.85, 0.4, 3, 1.6, 7, 2.5);
    else if (ev.k === 'earth') this.burst(5, ev.x, y, ev.y, 0.8, 0.7, 0.5, 4, 0.8, 5, 2);
    else if (ev.k === 'lift') this.burst(16, ev.x, y, ev.y, 0.6, 0.95, 1, 2.6, 1.0, 4, 3.5);
  }

  // ── camera ─────────────────────────────────────────────────────────────

  // How far back the camera must sit for a circle of radius r on the ground to fit the screen.
  fitDist(r) {
    const t = Math.tan((this.camera.fov * Math.PI) / 360);
    return Math.max((r * 1.1) / (t * this.camera.aspect), (r * 0.95 * Math.sin(PITCH)) / t);
  }

  // Start again from the first cell: close in, following life outward.
  frameScope() {
    const sc = this.sim.scope;
    this.follow = null; this._lifeAt = -1; this._lifeR = 3;
    if (sc.open) { this.auto = null; this.dist = 60; return; }
    this.auto = 'life';
    this.dist = Math.min(this.autoCap(), this.fitDist(this.lifeRadius()));
    this.target.x = this._lifeX; this.target.z = this._lifeY;
  }

  // The circle that holds everything alive: its centre goes to _lifeX, _lifeY and its radius is returned.
  // With one cell that is a close-up; once life fills the dish it is the dish.
  lifeRadius() {
    const sim = this.sim, sc = sim.scope;
    if (this.time - this._lifeAt < 0.4 && this._lifeAt >= 0) return this._lifeR;
    this._lifeAt = this.time;
    let n = 0, cx = 0, cy = 0;
    for (let i = 0; i < sim.n; i++) if (sim.asp[i] >= 0) { n++; cx += sim.ax[i]; cy += sim.ay[i]; }
    if (!n) { this._lifeX = sc.x; this._lifeY = sc.y; return this._lifeR = 4; }
    cx /= n; cy /= n;
    // a crowd is framed by the dish it lives in, a handful by where they happen to be
    const k = Math.min(1, n / 24);
    cx += (sc.x - cx) * k; cy += (sc.y - cy) * k;
    let m = 0;
    for (let i = 0; i < sim.n; i++) {
      if (sim.asp[i] < 0) continue;
      const d = (sim.ax[i] - cx) ** 2 + (sim.ay[i] - cy) ** 2;
      if (d > m) m = d;
    }
    this._lifeX = cx; this._lifeY = cy;
    return this._lifeR = Math.min(sc.r, Math.sqrt(m) + 3.2);
  }
  // Left to itself the camera stays close enough to see bodies; bigger bodies let it stand further back.
  autoCap() { return 46 + 16 * this.sim.eraIdx; }

  // The player zoomed by hand: the camera is theirs, unless they pulled all the way out to see everything.
  zoom(f) {
    this.dist *= f;
    this.auto = f > 1 && this.dist >= this.maxDist * 0.98 && !this.sim.scope.open ? 'all' : null;
  }

  updateCamera(dt) {
    const sc = this.sim.scope;
    this.maxDist = sc.open ? 140 : Math.max(12, Math.min(140, this.fitDist(sc.r) * 1.15));
    if (sc.open) this.auto = null;
    if (this.auto) {
      const life = this.auto === 'life';
      const want = life ? Math.min(this.autoCap(), this.fitDist(this.lifeRadius())) : this.maxDist;
      // pull back promptly, close in only slowly: two cells swimming apart should not make the view pump
      this.dist += (want - this.dist) * Math.min(1, dt * (want > this.dist ? 0.9 : 0.12));
      const k = Math.min(1, dt * 1.2), tx = life ? this._lifeX : sc.x, tz = life ? this._lifeY : sc.y;
      this.target.x += (tx - this.target.x) * k; this.target.z += (tz - this.target.z) * k;
    }
    this.dist = Math.max(6, Math.min(this.maxDist, this.dist));
    // keep most of the frame inside the world; the far edge shows more ground than the near one
    const lx = HALF - Math.min(34, this.dist * 0.22), zMin = -HALF + Math.min(46, this.dist * 0.42), zMax = HALF - Math.min(24, this.dist * 0.12);
    this.target.x = Math.max(-lx, Math.min(lx, this.target.x));
    this.target.z = Math.max(Math.min(zMin, 0), Math.min(Math.max(zMax, 0), this.target.z));
    if (this.follow) {
      const k = Math.min(1, dt * 3);
      this.target.x += (this.follow.x - this.target.x) * k; this.target.z += (this.follow.y - this.target.z) * k;
      if (Math.hypot(this.follow.x - this.target.x, this.follow.y - this.target.z) < 0.4) this.follow = null;
    }
    if (!sc.open) {
      // ...and never look away from the dish
      const dx = this.target.x - sc.x, dz = this.target.z - sc.y, d = Math.hypot(dx, dz);
      if (d > sc.r) { this.target.x = sc.x + dx / d * sc.r; this.target.z = sc.y + dz / d * sc.r; }
    }
    let sx = 0, sy = 0;
    if (this.shakeAmt > 0.01) { sx = (Math.random() - 0.5) * this.shakeAmt; sy = (Math.random() - 0.5) * this.shakeAmt; this.shakeAmt *= Math.pow(0.02, dt); }
    const cam = this.camera;
    cam.position.set(this.target.x + sx, this.target.y + Math.sin(PITCH) * this.dist + sy, this.target.z + Math.cos(PITCH) * this.dist);
    cam.lookAt(this.target.x + sx, this.target.y, this.target.z);
    this.shared.uCam.value.copy(cam.position);
    // keep fog from swallowing the scene when zoomed far out
    this.shared.uFogD.value = this.theme.fogD * Math.min(1, 62 / this.dist);
  }

  focus(x, y, dist) { this.follow = { x, y }; this.auto = null; if (dist) this.dist = dist; }

  screenToWorld(px, py) {
    this._v2.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1);
    this._ray.setFromCamera(this._v2, this.camera);
    const hit = this._ray.ray.intersectPlane(this._plane, this._v3);
    return hit ? { x: hit.x, y: hit.z } : null;
  }

  pan(dxPx, dyPx) {
    const worldPerPx = (2 * this.dist * Math.tan((this.camera.fov * Math.PI) / 360)) / this.h;
    this.target.x -= dxPx * worldPerPx;
    this.target.z -= (dyPx * worldPerPx) / Math.sin(PITCH);
    this.follow = null; this.auto = null;
  }

  // Nearest organism to a screen point, within a finger's width.
  pick(px, py) {
    const sim = this.sim, v = this._v3;
    let best = -1, bestD = 34 * 34;
    for (let i = 0; i < sim.n; i++) {
      if (sim.asp[i] < 0) continue;
      v.set(sim.ax[i], this.planeY + 1, sim.ay[i]).project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * this.w, sy = (-v.y * 0.5 + 0.5) * this.h;
      const d = (sx - px) * (sx - px) + (sy - py) * (sy - py);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // Lower resolution when the device cannot keep up.
  adapt(frameMs) {
    this.frameMs += (frameMs - this.frameMs) * 0.05;
    if (this.frameMs > 26) this._slow++; else this._slow = Math.max(0, this._slow - 1);
    if (this._slow > 90 && this.pixelRatio > 0.8) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio - 0.25);
      this._slow = 0; this.frameMs = 16;
      this.resize();
    }
  }
}
