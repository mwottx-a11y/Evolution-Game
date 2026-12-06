// The DOM interface: HUD, terrain tools, climate panel, census sheet, start and ending screens.

import { GENES, GI, geneLabel } from './sim/genes.js';
import { TRAIT_BY_ID } from './sim/traits.js';
import { DEATHS, ST, SPLIT_D, BARRIER_EASE, DIALS, STRIKES } from './sim/sim.js';
import { ERAS } from './sim/world.js';
import { EVENT_BY_ID } from './sim/events.js';
import { LENSES, speciesCss, subCss } from './render/view.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');

export const KINGDOM = { P: 'Plants', F: 'Fungi', A: 'Animals', M: 'Microbes' };
const KINGDOM_ONE = { P: 'plant', F: 'fungus', A: 'animal', M: 'microbe' };
const KINGDOM_NOTE = { P: 'make food and oxygen from light and nutrients', F: 'turn the dead back into nutrients', A: 'eat plants, fungi and each other', M: 'single cells, living every way there is' };
const PLAN_NAME = {
  M: ['single cell', 'single cell', 'single cell', 'single cell', 'single cell'],
  P: ['single cell', 'algal colony', 'seaweed', 'land plant', 'seed plant'],
  F: ['single cell', 'mould colony', 'hyphal mat', 'mycelium', 'mushroom'],
  A: ['single cell', 'cell colony', 'swimmer', 'land crawler', 'warm-blooded beast'],
};
const GUILD_NAME = ['light eater', 'rock eater', 'rot eater', 'grazer', 'hunter'];
// What a species is, in a few words.
export function describe(sp) {
  if (sp.stem) return 'the first lineage, single cell';
  if (sp.kingdom === 'M') return GUILD_NAME[sp.guild] + ', single cell';
  if (sp.kingdom === 'A') return PLAN_NAME.A[sp.plan] + ', ' + (sp.guild === 4 ? 'hunter' : sp.guild === 3 ? 'grazer' : GUILD_NAME[sp.guild]);
  return PLAN_NAME[sp.kingdom][sp.plan];
}

const DIAL_INFO = {
  temp: ['Temperature', 'cold', 'hot'], oxy: ['Oxygen', 'thin', 'rich'], salt: ['Salt and drought', 'fresh, wet', 'briny, dry'], sun: ['Sunlight', 'dim', 'fierce'],
  tox: ['Toxins', 'clean', 'poisoned'], fert: ['Nutrients', 'poor', 'rich'], sea: ['Sea level', 'low', 'high'], mut: ['Radiation', 'calm', 'fierce'],
};
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const TOOLS = {
  raise: { n: 'Raise', icon: svg('<path d="M3 19 9 9l3.500 5 2.500-3 6 8Z"/><path d="M17 3v5M14.800 5 17 3l2.200 2"/>'), hint: 'Drag to push the ground up. A ridge across a sea divides whatever lives in it.' },
  carve: { n: 'Carve', icon: svg('<path d="M3 9h5l2 8h4l2-8h5"/><path d="M12 3v6M9.800 7 12 9l2.200-2"/>'), hint: 'Drag to cut a channel. Water will split a landmass in two.' },
  vent: { n: 'Vent', icon: svg('<path d="M4 20 9.500 9h5L20 20Z"/><path d="M10 6c0-1.500 1-1.500 1-3M14 6c0-1.500-1-1.500-1-3"/>'), hint: 'Tap to open a volcanic vent: heat, minerals, a home for rock eaters.' },
  move: { n: 'Move', icon: svg('<path d="M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>'), hint: 'Tap a crowd to lift up to 16 organisms. Tap again to set them down somewhere else.' },
};
const STATE_NAME = { [ST.IDLE]: 'resting', [ST.WANDER]: 'wandering', [ST.FORAGE]: 'feeding', [ST.HUNT]: 'hunting', [ST.FLEE]: 'fleeing', [ST.RALLY]: 'gathering', [ST.MIGRATE]: 'seeking better ground', [ST.HERD]: 'rejoining the group', [ST.COURT]: 'seeking a mate' };

const LOSS = { sense: 'Duller senses', armor: 'Thinner hide', weapon: 'Blunter weapons', toxRes: 'Toxin sensitive', uvRes: 'Paler pigment', longevity: 'Short lived', camo: 'Conspicuous', immune: 'Weaker immunity', photo: 'Fading chloroplasts', chemo: 'Weaker rock eating', decomp: 'Weaker rot enzymes', brain: 'Simpler reflexes' };
// A tracked mutation in words: which gene it moved, which way, how far.
export function mutName(g, d) {
  const gn = GENES[g];
  let name = d > 0 ? gn.up : gn.down;
  if (gn.k === 'habitat') name = d > 0 ? 'Landward' : 'Seaward';
  if (!name) name = d < 0 && LOSS[gn.k] ? LOSS[gn.k] : (d > 0 ? 'More ' : 'Less ') + gn.n.toLowerCase();
  return name;
}
export const mutAmt = d => (d > 0 ? '+' : '−') + Math.round(Math.abs(d) * 100) + '%';

export class UI {
  constructor(game) {
    this.g = game;
    this.acc = 0;
    this.openSp = new Set();
    this.dialEls = {};
    this.strikeEls = {};
    this.toolEls = {};
    this.lastToast = 0;
    this.bind();
    this.buildWorld();
    $('seedInput').value = randomSeed();
  }

  bind() {
    const g = this.g;
    $('speedBtn').onclick = () => g.cycleSpeed();
    $('menuBtn').onclick = () => this.openMenu();
    $('menuClose').onclick = () => this.closeMenu();
    $('soundBtn').onclick = () => { g.sound.setOn(!g.sound.on); $('soundBtn').textContent = 'Sound: ' + (g.sound.on ? 'on' : 'off'); };
    $('quietBtn').onclick = () => { if (!g.sim) return; g.sim.quiet = !g.sim.quiet; this.setQuiet(); };
    $('helpBtn').onclick = () => { $('help').hidden = !$('help').hidden; };
    $('quitBtn').onclick = () => { this.closeMenu(); g.quit(); };
    $('lensBtn').onclick = () => g.cycleLens();
    $('shapeBtn').onclick = () => g.toggleShape();
    $('worldBtn').onclick = () => g.toggleWorld();
    $('worldClose').onclick = () => g.toggleWorld(false);
    $('worldReset').onclick = () => { for (const k of DIALS) g.sim.setDial(k, 0); this.syncDials(true); };
    $('findBtn').onclick = () => g.findNext();
    $('speciesBtn').onclick = $('census').onclick = $('eraBtn').onclick = () => this.openLife();
    $('lifeClose').onclick = () => this.closeLife();
    for (const id of ['life', 'menu']) $(id).addEventListener('pointerdown', e => { if (e.target === $(id)) { if (id === 'life') this.closeLife(); else this.closeMenu(); } });
    $('seedShuffle').onclick = () => { $('seedInput').value = randomSeed(); };
    $('originsBtn').onclick = () => { g.setGradual(!g.gradual); this.setOrigins(); };
    this.setOrigins();
    $('beginBtn').onclick = () => g.begin($('seedInput').value.trim().toUpperCase() || randomSeed());
    $('resumeBtn').onclick = () => g.resume();
  }

  // Tool buttons, climate sliders and strike buttons are built once.
  buildWorld() {
    const g = this.g;
    const row = $('toolRow');
    for (const [id, t] of Object.entries(TOOLS)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tool-btn'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = `${t.icon}<span>${t.n}</span>`;
      b.onclick = () => g.setTool(g.tool === id ? null : id);
      row.appendChild(b);
      this.toolEls[id] = b;
    }
    const box = $('dials');
    for (const k of DIALS) {
      const [name, lo, hi] = DIAL_INFO[k];
      const el = document.createElement('label');
      el.className = 'dial';
      el.innerHTML = `<span class="dial-top"><span>${name}</span><small>steady</small></span>
        <input type="range" min="${k === 'mut' ? 0 : -100}" max="100" step="5" value="0" aria-label="${name}">
        <span class="dial-ends"><span>${lo}</span><span>${hi}</span></span>`;
      const input = el.querySelector('input');
      input.oninput = () => { if (g.sim) { g.sim.setDial(k, +input.value / 100); this.syncDials(false); } };
      box.appendChild(el);
      this.dialEls[k] = { el, input, note: el.querySelector('small') };
    }
    const sb = $('strikes');
    for (const id of STRIKES) {
      const def = EVENT_BY_ID[id];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'strike' + (def.good ? ' good' : ''); b.setAttribute('aria-pressed', 'false');
      b.textContent = def.name;
      b.onclick = () => g.armStrike(id);
      sb.appendChild(b);
      this.strikeEls[id] = b;
    }
  }

  // Slider labels say where the planet is heading and whether it has got there yet.
  syncDials(setInputs) {
    const sim = this.g.sim;
    if (!sim) return;
    for (const k of DIALS) {
      const d = this.dialEls[k], target = sim.dialTarget[k], now = sim.dial[k];
      if (setInputs) d.input.value = Math.round(target * 100);
      const moving = Math.abs(target - now) > 0.02;
      d.note.textContent = Math.abs(target) < 0.02 && !moving ? 'steady' : (moving ? (target > now ? 'rising ' : 'falling ') : '') + (target > 0 ? '+' : target < 0 ? '−' : '') + Math.round(Math.abs(target) * 100);
      d.el.classList.toggle('moved', Math.abs(target) >= 0.02 || moving);
    }
  }

  showStart(hasSave) {
    $('start').hidden = false; $('hud').hidden = true; $('interlude').hidden = true;
    for (const id of ['life', 'menu']) $(id).hidden = true;
    $('resumeBtn').hidden = !hasSave;
    $('seedInput').value = randomSeed();
  }
  showGame() {
    $('start').hidden = true; $('hud').hidden = false; $('interlude').hidden = true; $('toasts').innerHTML = '';
    this.openSp.clear();
    this.syncDials(true); this.setQuiet();
    this.refresh();
  }
  setOrigins() { $('originsBtn').textContent = 'New ways of life: ' + (this.g.gradual ? 'gradual' : 'drawn'); $('originsBtn').setAttribute('aria-pressed', this.g.gradual ? 'true' : 'false'); }
  setQuiet() { const s = this.g.sim; $('quietBtn').textContent = 'Natural disasters: ' + (s && s.quiet ? 'off' : 'on'); }

  // ── HUD ────────────────────────────────────────────────────────────────

  tick(dt) {
    this.acc += dt;
    if (this.acc < 0.25) return;
    this.acc = 0;
    this.refresh();
  }

  refresh() {
    const g = this.g, sim = g.sim;
    if (!sim || $('hud').hidden) return;
    const w = sim.world;
    $('eraName').textContent = w.era.name;
    const mya = sim.mya();
    $('clock').textContent = mya >= 1 ? fmt(mya) : mya > -1 ? 'Now' : fmt(-mya);
    $('clock').nextSibling.textContent = mya >= 1 ? ' million years ago ' : mya > -1 ? ', the present day ' : ' million years from now ';
    const s = w.season;
    $('season').style.background = s > 0.3 ? 'var(--amber)' : s < -0.3 ? '#bfe3ff' : 'var(--dim)';
    $('season').title = s > 0.3 ? 'Warm season' : s < -0.3 ? 'Cold season' : 'Mild season';
    $('scale').textContent = sim.stageName();

    const alive = sim.kinds().sort((a, b) => b.spop - a.spop);
    const bar = $('censusBar');
    while (bar.children.length > alive.length) bar.lastChild.remove();
    while (bar.children.length < alive.length) bar.appendChild(document.createElement('i'));
    alive.forEach((sp, i) => { bar.children[i].style.flexGrow = Math.max(1, sp.spop); bar.children[i].style.background = speciesCss(sp); });
    $('plName').textContent = alive.length === 1 ? '1 species' : alive.length + ' species';
    $('plStat').textContent = `${fmt(sim.alive)} alive · oxygen ${Math.round(w.o2 * 100)}%`;
    const byK = { P: 0, F: 0, A: 0, M: 0 };
    for (const sp of alive) for (const f of sp.forms) byK[f.kingdom] += f.pop;
    const gp = sim.guildPop;
    const parts = [];
    for (const k of ['P', 'F', 'A', 'M']) if (byK[k] > 0) parts.push(`<span>${KINGDOM[k].toLowerCase()} <b>${fmt(byK[k])}</b></span>`);
    parts.push(`<span>hunters <b>${fmt(gp[4])}</b></span>`);
    $('plCause').innerHTML = parts.join('');

    // the ring around World drains while the planet settles after a strike
    const left = Math.max(0, sim.strikeAt - sim.time), gap = 8;
    $('strikeRing').style.strokeDashoffset = (175.9 * (1 - Math.min(1, left / gap))).toFixed(1);
    if (!$('world').hidden) {
      this.syncDials(false);
      $('worldNext').textContent = left > 0 ? `settling, ${Math.ceil(left)}s` : 'ready';
      for (const id of STRIKES) this.strikeEls[id].disabled = left > 0;
    }
    if (!$('tools').hidden) this.setHint();
    this.refreshLegend();
    this.refreshInspect();
    if (!$('life').hidden) this.renderLife(false);
  }

  causeLine(sp, short) {
    let total = 0;
    const list = [];
    for (let k = 0; k < sp.deaths.length; k++) { total += sp.deaths[k]; if (sp.deaths[k] > 0.4) list.push([sp.deaths[k], k]); }
    if (total < 2.5 || !list.length) return short ? '' : 'Too few recent deaths to say.';
    list.sort((a, b) => b[0] - a[0]);
    const part = e => `<b>${DEATHS[e[1]]}</b> ${Math.round((e[0] / total) * 100)}%`;
    const top = list.slice(0, short ? 2 : 3).filter((e, i) => i === 0 || e[0] / total > 0.12).map(part).join(', ');
    return (short ? 'Dying of ' : 'Recent deaths: ') + top;
  }

  selectedSpecies() {
    const sim = this.g.sim, v = this.g.view;
    if (!v.selected || v.selIndex < 0 || sim.asp[v.selIndex] < 0 || sim.aid[v.selIndex] !== v.selected) return null;
    return sim.species[sim.asp[v.selIndex]];
  }

  refreshLegend() {
    const g = this.g, lens = LENSES[g.lens];
    const el = $('legend');
    if (!lens || lens.k === 'none') { el.hidden = true; return; }
    el.hidden = false;
    $('legendName').textContent = lens.n;
    $('legendLo').textContent = lens.lo; $('legendHi').textContent = lens.hi;
    const css = lens.ramp.map(c => `rgb(${c.map(v => Math.round(Math.min(1, v) * 255)).join(',')})`).join(',');
    $('legendRamp').style.background = `linear-gradient(90deg, ${css})`;
    const sp = this.selectedSpecies(), mark = $('legendMark');
    let lo = null, hi = null;
    if (sp && sp.pop > 0) {
      const gm = k => sp.geneMean[GI[k]], m = sp.mods;
      if (lens.k === 'temp') { lo = gm('thermo') - 0.23 - m.thermoTol; hi = gm('thermo') + 0.23 + m.thermoTol; }
      else if (lens.k === 'salt') { lo = gm('osmo') - 0.24 - m.osmoTol; hi = gm('osmo') + 0.24 + m.osmoTol; }
      else if (lens.k === 'oxy') { lo = gm('aerobic') - 0.3 - m.oxyTol; hi = gm('aerobic') + 0.3 + m.oxyTol; }
      else if (lens.k === 'tox') { lo = 0; hi = 0.2 + gm('toxRes') * 0.75 + m.tox; }
      else if (lens.k === 'uv') { lo = 0; hi = 0.3 + gm('uvRes') * 0.7 + m.uv; }
    }
    const NOTE = { nutr: 'what plants build with', detr: 'what fungi live on', minerals: 'feeds rock eaters' };
    if (lo === null) { mark.hidden = true; $('legendNote').textContent = NOTE[lens.k] || 'tap an organism to see its limits'; }
    else {
      lo = Math.max(0, lo); hi = Math.min(1, hi);
      mark.hidden = false; mark.style.left = (lo * 100).toFixed(1) + '%'; mark.style.width = ((hi - lo) * 100).toFixed(1) + '%';
      $('legendNote').textContent = `${sp.epithet} copes inside the outline`;
    }
  }

  refreshInspect() {
    const g = this.g, sim = g.sim, v = g.view, el = $('inspect');
    const sp = this.selectedSpecies();
    if (!sp) { el.hidden = true; return; }
    const i = v.selIndex;
    el.hidden = false;
    const e = Math.max(0, sim.ae[i] / sim.dmaxE[i]);
    const absorber = sim.dclass[i] < 2;
    const rows = (absorber ? ['size', 'photo', 'chemo', 'decomp', 'armor', 'toxRes'] : ['size', 'speed', 'sense', 'diet', 'armor', 'weapon']).map(k => {
      const val = sim.genes[i * GENES.length + GI[k]];
      return `<span>${GENES[GI[k]].n}</span><div class="meter"><i style="width:${Math.round(val * 100)}%"></i></div>`;
    }).join('');
    let state = sp.rooted ? 'rooted' : absorber ? 'drifting' : STATE_NAME[sim.astate[i]] || '';
    if (sim.adis[i] > 0) state += ', sick';
    if (sim.astress[i] > sim.dup[i] * 0.3) state += ', suffering from ' + DEATHS[sim.akind[i]];
    const sb = sp.subs[sim.asub[i]], subName = sb && sb.name && !sb.gone ? ' ' + sb.name : '';
    let carried = 0;
    for (let k = 0; k < GENES.length; k++) if (sim.atag[i * GENES.length + k]) carried++;
    el.innerHTML = `<div class="inspect-head"><em style="color:${subCss(sp, sim.asub[i])}">${esc(sp.genus)} ${esc(sp.epithet)}${esc(subName)}</em><span class="inspect-meta">gen ${sim.agen[i]}</span></div>
      <div class="inspect-meta">${esc(describe(sp))} · ${sim.species[sp.sid].spop} alive · ${state}</div>${this.variantLine(sp, sim)}
      <div class="inspect-meta">${sim.atwo[i] ? 'Born of two parents' : 'A clone of its parent'}${carried ? ` · carries ${carried} tracked ${carried === 1 ? 'mutation' : 'mutations'}` : ''}</div>
      <div class="meter" title="Energy"><i style="width:${Math.round(e * 100)}%;background:${e < 0.25 ? 'var(--coral)' : 'var(--glow)'}"></i></div>
      <div class="gene-rows">${rows}</div>`;
  }

  setSpeedLabel(speed) { const b = $('speedBtn'); b.innerHTML = speed === 0 ? 'II' : speed + '&times;'; b.classList.toggle('paused', speed === 0); }
  setLens(idx) { $('lensBtn').classList.toggle('on', idx > 0); $('lensLabel').textContent = idx ? LENSES[idx].n.split(' ')[0] : 'Lens'; this.refreshLegend(); }

  // Which panels are open, which tool is live, whether a strike is waiting for its target.
  setMode() {
    const g = this.g;
    $('tools').hidden = !g.shapeOpen && !g.strike;
    $('toolRow').hidden = !g.shapeOpen;
    $('world').hidden = !g.worldOpen;
    $('shapeBtn').setAttribute('aria-expanded', g.shapeOpen ? 'true' : 'false');
    $('worldBtn').setAttribute('aria-expanded', g.worldOpen ? 'true' : 'false');
    $('worldBtn').classList.toggle('armed', !!g.strike);
    $('worldLabel').textContent = g.strike ? 'Aim' : 'World';
    $('shapeLabel').textContent = g.tool ? TOOLS[g.tool].n : 'Shape';
    for (const [id, b] of Object.entries(this.toolEls)) b.setAttribute('aria-pressed', g.tool === id ? 'true' : 'false');
    for (const [id, b] of Object.entries(this.strikeEls)) b.setAttribute('aria-pressed', g.strike === id ? 'true' : 'false');
    this.setHint();
    if (g.worldOpen) this.syncDials(true);
  }

  setHint() {
    const g = this.g, sim = g.sim;
    let h = '';
    if (g.strike) h = `Tap the world to aim: ${EVENT_BY_ID[g.strike].name.toLowerCase()}.`;
    else if (g.tool === 'move' && sim && sim.hand.length) h = `Holding ${sim.hand.length}. Tap where to set them down.`;
    else if (g.tool) h = TOOLS[g.tool].hint;
    else if (g.shapeOpen) h = 'Pick a tool. Two fingers still pan and zoom.';
    if (h && sim && !sim.scope.open && (g.tool || g.strike)) h += ' Only inside the lit circle, for now.';
    $('toolHint').textContent = h;
  }

  // prio 2: always shown. 1: skipped if another toast just went up. 0: only when things are quiet.
  toast(ev, ms = 6500, prio = 2) {
    const now = performance.now();
    if (prio < 2 && now - this.lastToast < (prio === 1 ? 2500 : 9000)) return;
    this.lastToast = now;
    const box = $('toasts');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast ' + (ev.kind || 'info');
    const where = ev.x !== undefined ? ' <span class="where">Show me</span>' : '';
    b.innerHTML = `<b>${esc(ev.title)}</b><span>${ev.html || esc(ev.text || '')}</span>${where}`;
    b.onclick = () => { if (ev.x !== undefined) this.g.view.focus(ev.x, ev.y); kill(); };
    const kill = () => { b.classList.add('out'); setTimeout(() => b.remove(), 420); };
    box.appendChild(b);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(kill, ms);
  }

  flash() { const f = $('flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }

  // ── census ─────────────────────────────────────────────────────────────

  openLife() { if (!this.g.sim) return; this.g.setModal(true); $('life').hidden = false; this.renderLife(true); }
  closeLife() { $('life').hidden = true; this.g.setModal(false); }

  renderLife(full) {
    const sim = this.g.sim, box = $('lifeList');
    if (!full) {
      // light refresh: numbers and sparklines only
      for (const el of box.querySelectorAll('.sp[data-id]')) {
        const sp = sim.species[+el.dataset.id];
        if (sp.extinctAt >= 0) continue;
        el.querySelector('.sp-n').textContent = sim.species[sp.sid].spop;
        spark(el.querySelector('canvas'), sp.hist, speciesCss(sp));
      }
      return;
    }
    box.innerHTML = '';
    const alive = sim.kinds().sort((a, b) => b.spop - a.spop);
    const dead = sim.species.filter(s => s.extinctAt >= 0 && s.last).sort((a, b) => b.extinctAt - a.extinctAt).slice(0, 12);
    const groups = ['P', 'F', 'A', 'M'].map(k => [k, alive.filter(s => s.kingdom === k)]).filter(g => g[1].length);
    if (dead.length) groups.push(['X', dead]);
    for (const [k, list] of groups) {
      const h = document.createElement('h3');
      h.className = 'life-group';
      h.innerHTML = k === 'X' ? 'Lost <small>the most recent extinctions</small>' : `${KINGDOM[k]} <small>${KINGDOM_NOTE[k]}</small>`;
      box.appendChild(h);
      for (const sp of list) box.appendChild(this.speciesRow(sp, sim));
    }
  }

  // What sets this individual's form apart from the rest of its species, if anything does.
  variantLine(sp, sim) {
    const all = sim.species[sp.sid].spop, t = sp.mut && TRAIT_BY_ID[sp.mut];
    if (sp.cross && sp.pop < all) return `<div class="inspect-meta">One of ${sp.pop === 1 ? 'only one' : sp.pop} with this mix of traits, out of ${all}. It began in one child of two different lines.</div>`;
    if (!t || sp.varOf < 0 || sp.pop >= all) return '';
    return `<div class="inspect-meta">One of ${sp.pop === 1 ? 'only one' : sp.pop} with <b>${esc(t.name.toLowerCase())}</b>, out of ${all}. ${sp.pop === 1 ? 'It was born with it.' : 'It began in one newborn.'}</div>`;
  }

  // The forms a species currently comes in: the original, and every line that began with one different newborn.
  formsBlock(sp, sim) {
    const forms = sp.forms || [sp];
    if (forms.length < 2) return '';
    const all = Math.max(1, sim.species[sp.sid].spop);
    const base = new Set(forms.reduce((a, f) => a.filter(x => f.traits.includes(x)), forms[0].traits.slice()));
    const rows = forms.map(f => {
      const extra = f.traits.filter(x => !base.has(x)).map(x => TRAIT_BY_ID[x].name.toLowerCase());
      const label = extra.length ? 'with ' + extra.join(', ') : 'plain';
      return `<span>${esc(label)}${f.minor ? ' <small>new</small>' : ''}${f.cross ? ' <small>mixed</small>' : ''}</span><div class="meter"><i style="width:${Math.round(f.pop / all * 100)}%"></i></div><span>${f.pop}</span>`;
    }).join('');
    return `<div class="sp-her"><h4>Variations</h4><p>Each began in a single newborn. They spread, or vanish, with its descendants.${sp.mods.sexual ? ' Where two parents differ, their child draws each trait from one or the other.' : ''}</p><div class="sp-mut">${rows}</div></div>`;
  }

  speciesRow(sp, sim) {
    const isDead = sp.extinctAt >= 0;
    const el = document.createElement('div');
    el.className = 'sp' + (isDead ? ' dead' : '');
    el.dataset.id = sp.id;
    const parent = sp.parent >= 0 ? sim.species[sp.parent] : null;
    const sub = isDead ? `Extinct ${KINGDOM_ONE[sp.kingdom]}${sp.stem ? ', the first lineage' : ''}. Lasted ${((sp.extinctAt - sp.born) / 60).toFixed(1)} min, peaked at ${sp.peak}`
      : sp.sid === 0 && sim.species[0].stem ? 'the first lineage' + (sp.forms && sp.forms.length > 1 ? ', with ' + (sp.forms.length - 1) + (sp.forms.length === 2 ? ' variation' : ' variations') : ', still as it began') + ' · soup eater'
      : `${describe(sp)}${sp.forms && sp.forms.length > 1 ? ' · ' + sp.forms.length + ' forms' : ''}${parent && parent.sid !== sp.sid ? ' · from ' + parent.genus[0] + '. ' + parent.epithet : ''}`;
    el.innerHTML = `<button class="sp-head" type="button"><i class="sp-dot" style="background:${speciesCss(sp)}"></i>
      <span class="sp-name"><em>${isDead ? '† ' : ''}${esc(sp.genus)} ${esc(sp.epithet)}</em><small>${esc(sub)}</small></span>
      <span class="sp-pop">${isDead ? '' : '<canvas width="128" height="48"></canvas><span class="sp-n">' + sim.species[sp.sid].spop + '</span>'}</span></button>`;
    if (!isDead) spark(el.querySelector('canvas'), sp.hist, speciesCss(sp));
    if (this.openSp.has(sp.id) && !isDead) {
      const body = document.createElement('div');
      body.className = 'sp-body';
      const traits = sp.traits.map(id => { const t = TRAIT_BY_ID[id]; return `<span class="${t.cat === 'keystone' ? 'key' : ''}">${esc(t.name)}</span>`; }).join('');
      const genes = GENES.filter(gn => gn.k !== 'hue').map(gn => {
        const lab = geneLabel(gn.k, true), v = sp.geneMean[GI[gn.k]];
        return `<span>${esc(lab.lo)}</span><div class="meter" title="${esc(gn.n)}"><i style="width:${Math.round(v * 100)}%"></i></div><span>${esc(lab.hi)}</span>`;
      }).join('');
      body.innerHTML = `<div class="sp-causes">${this.causeLine(sp, false)} · ${fmt(sp.births)} born${sp.kills ? ' · ' + fmt(sp.kills) + ' kills' : ''}</div>
        <div class="sp-traits">${traits || '<span>No traits yet</span>'}</div>${this.formsBlock(sp, sim)}${this.heredity(sp)}<div class="sp-genes">${genes}</div>`;
      el.appendChild(body);
    }
    el.querySelector('.sp-head').onclick = () => {
      if (isDead) return;
      if (this.openSp.has(sp.id)) this.openSp.delete(sp.id); else this.openSp.add(sp.id);
      this.renderLife(true);
      if (sp.cx !== undefined) this.g.view.focus(sp.cx, sp.cy);
    };
    return el;
  }

  // Reproduction, tracked mutations and subspecies for one species in the census.
  heredity(sp) {
    const lost = Math.max(0, sp.arisen - sp.fixedN - sp.segregating);
    let h = `<div class="sp-her"><h4>${sp.mods.sexual ? 'Sexual reproduction' : 'Clonal reproduction'}</h4>
      <p>${sp.mods.sexual ? 'Two parents when a partner is near. Genes are reshuffled in every child, and so are the traits its parents do not share. Parents more than two traits apart cannot breed.' : 'Each child is a near copy of one parent. A change stays in the line it arose in.'}</p>
      <p class="sp-count"><b>${fmt(sp.arisen)}</b> mutations arose · <b>${fmt(lost)}</b> lost · <b>${sp.segregating}</b> spreading · <b>${sp.fixedN}</b> fixed</p>`;
    if (sp.spread.length) {
      h += '<div class="sp-mut">' + sp.spread.map(a => `<span>${esc(mutName(a.g, a.d))} <small>${mutAmt(a.d)}</small></span><div class="meter"><i style="width:${Math.round(a.f * 100)}%"></i></div><span>${Math.round(a.f * 100)}%</span>`).join('') + '</div>';
    }
    if (sp.fixed.length) {
      h += '<p class="sp-fixed">Fixed: ' + sp.fixed.slice(-4).reverse().map(f => `${esc(mutName(f.g, f.d))} <small>${mutAmt(f.d)}, ${f.gens} gen</small>`).join(' · ') + '</p>';
    }
    const subs = sp.subs.map((sb, k) => ({ sb, k })).filter(x => x.k > 0 && !x.sb.gone);
    if (subs.length) {
      h += '<h4>Subspecies</h4><div class="sp-subs">';
      h += `<span><i class="sp-dot" style="background:${subCss(sp, 0)}"></i><em>${esc(sp.epithet)} ${esc(sp.epithet)}</em></span><span>${sp.subs[0].pop}</span><span>original stock</span>`;
      for (const { sb, k } of subs) {
        const pct = Math.min(100, Math.round(100 * (sb.div || 0) / (SPLIT_D * (sb.barrier ? BARRIER_EASE : 1))));
        h += `<span><i class="sp-dot" style="background:${subCss(sp, k)}"></i><em>${esc(sp.epithet)} ${esc(sb.name)}</em></span><span>${sb.pop}</span><div class="meter" title="Divergence from the original stock"><i style="width:${pct}%;background:var(--amber)"></i></div>`;
      }
      h += '</div><p class="sp-count">The bar shows how far each has drifted toward becoming a species of its own.</p>';
    }
    return h + '</div>';
  }

  // ── menu ───────────────────────────────────────────────────────────────

  openMenu() { this.g.setModal(true); $('menu').hidden = false; this.setQuiet(); $('seedNote').textContent = this.g.sim ? `World ${this.g.seedText} · it saves on this device as you play.` : ''; }
  closeMenu() { $('menu').hidden = true; this.g.setModal(false); }

  // ── interludes ─────────────────────────────────────────────────────────

  interlude({ kicker, title, lede, rows, button, alt, onButton, onAlt }) {
    $('interKicker').textContent = kicker; $('interTitle').textContent = title; $('interLede').textContent = lede;
    $('interList').innerHTML = rows.map(r => `<div>${r.color ? `<i class="dot" style="background:${r.color}"></i>` : ''}${r.html}<span>${esc(r.value)}</span></div>`).join('');
    $('interBtn').textContent = button;
    $('interBtn').onclick = () => { $('interlude').hidden = true; onButton(); };
    $('interAlt').hidden = !alt;
    if (alt) { $('interAlt').textContent = alt; $('interAlt').onclick = () => { $('interlude').hidden = true; onAlt(); }; }
    for (const id of ['life', 'menu']) $(id).hidden = true;
    $('interlude').hidden = false;
    $('interlude').scrollTop = 0;
  }

  speciesRows(sim) {
    return sim.kinds().sort((a, b) => b.spop - a.spop).map(sp => ({ color: speciesCss(sp), html: `<em>${esc(sp.genus)} ${esc(sp.epithet)}</em>`, value: describe(sp) }));
  }

  eraInterlude(sim, by, onDone) {
    const era = sim.world.era;
    const wider = sim.scope.open ? '' : ' The view widens to match.';
    const lede = ['', 'Cells that stayed together have become bodies. From here the light eaters, the rot eaters and the eaters of others go their separate ways.' + wider,
      'Tissues and organs: fronds, threads, a gut and a nerve cord. The seas fill with things that grow, things that rot and things that chase.',
      'Something has left the water. Bare rock will not stay bare for long.',
      'Seeds, mushrooms and warm blood. The world is as crowded as it has ever been.'][sim.eraIdx];
    this.interlude({ kicker: by ? `First reached by ${by.genus} ${by.epithet}` : 'A new age', title: era.name, lede, rows: this.speciesRows(sim), button: 'Carry on', onButton: onDone });
  }

  sapience(sim, sp, onDone) {
    this.interlude({ kicker: 'A mind wakes', title: 'Sapience', lede: `Something descended from a single cell looks up and asks where it came from. ${sp.genus} ${sp.epithet} has an answer now. The planet is still yours to turn.`, rows: this.speciesRows(sim), button: 'Carry on', onButton: onDone });
  }

  ending(sim, onNew) {
    const st = sim.stats;
    const mins = Math.floor(sim.time / 60), secs = Math.floor(sim.time % 60);
    const rows = [
      { html: 'Reached', value: sim.world.era.name },
      { html: 'Deep time crossed', value: fmt(ERAS[0].mya - sim.mya()) + ' million years' },
      { html: 'Most alive at once', value: fmt(st.peak) },
      { html: 'Species that ever lived', value: fmt(st.species) },
      { html: 'Newborns with something new', value: `${fmt(st.mutants || 0)}, of which ${fmt(st.mutLost || 0)} left no line` },
      { html: 'Born of two parents', value: `${fmt(st.sexBirths || 0)}, ${fmt(st.mixedBirths || 0)} with a mix of their traits` },
      { html: 'Births', value: fmt(st.births) },
      { html: 'Time watched', value: `${mins}:${String(secs).padStart(2, '0')}` },
    ];
    this.interlude({ kicker: 'Extinction', title: 'Nothing is left', lede: 'The last living thing on this planet has died. Rock, water and weather carry on without an audience.', rows, button: 'Begin a new world', onButton: onNew });
  }
}

function spark(canvas, hist, color) {
  if (!canvas) return;
  const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  if (hist.length < 2) return;
  const max = Math.max(20, ...hist);
  c.beginPath();
  hist.forEach((v, i) => { const x = (i / (hist.length - 1)) * (W - 6) + 3, y = H - 4 - (v / max) * (H - 8); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.strokeStyle = color; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
  c.lineTo(W - 3, H); c.lineTo(3, H); c.closePath();
  c.globalAlpha = 0.18; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
  const lv = hist[hist.length - 1];
  c.beginPath(); c.arc(W - 3, H - 4 - (lv / max) * (H - 8), 4, 0, 6.3); c.fillStyle = color; c.fill();
}

export function randomSeed() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
}
