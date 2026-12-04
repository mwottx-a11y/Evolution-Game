// The DOM interface: HUD, mutation draft, census sheet, start and ending screens.

import { GENES, GI, geneLabel } from './sim/genes.js';
import { TRAIT_BY_ID } from './sim/traits.js';
import { ARCHETYPES, DEATHS, ST, SPLIT_D } from './sim/sim.js';
import { ERAS } from './sim/world.js';
import { LENSES, speciesCss, subCss } from './render/view.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');

const DIFFICULTY = { sun: ['Hard', true], grazer: ['Steady', false], vent: ['Hard', true], hunter: ['Hard', true] };
const PLAN_NAME = ['single cell', 'colony', 'swimmer', 'land crawler', 'beast'];
const CAT_NAME = { move: 'Movement', sense: 'Senses', feed: 'Feeding', defend: 'Defence', attack: 'Attack', body: 'Body', repro: 'Breeding', mind: 'Mind', keystone: 'Keystone', shift: 'Selection', tactic: 'Windfall' };
const GLYPH = {
  move: '<path d="M4 16c4-9 12-9 16 0M4 16l3-1M4 16l1-3" />',
  sense: '<path d="M2.500 12s3.500-6 9.500-6 9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6Z"/><circle cx="12" cy="12" r="2.600"/>',
  feed: '<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14ZM5 19l8-8"/>',
  defend: '<path d="M12 3 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6l-7-3Z"/>',
  attack: '<path d="M6 4c2 6 2 10 0 16M18 4c-2 6-2 10 0 16M6 4l12 0M9 9h6"/>',
  body: '<ellipse cx="12" cy="12" rx="8.500" ry="6.500"/><circle cx="13.500" cy="11.500" r="2.200"/>',
  repro: '<ellipse cx="12" cy="13" rx="5.500" ry="7"/><path d="M9.500 11c.600-1.500 1.500-2.500 2.500-3"/>',
  mind: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/><circle cx="12" cy="12" r="3"/>',
  keystone: '<path d="m12 3 2.600 5.800 6.400.700-4.800 4.300 1.400 6.200L12 16.800 6.400 20l1.400-6.200L3 9.500l6.400-.700L12 3Z"/>',
  shift: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="7" cy="17" r="2" fill="currentColor"/>',
  tactic: '<path d="M13 3 5 13.500h6L10 21l8-10.500h-6L13 3Z"/>',
};
const glyph = cat => `<svg class="card-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[cat] || GLYPH.body}</svg>`;
const STATE_NAME = { [ST.IDLE]: 'resting', [ST.WANDER]: 'wandering', [ST.FORAGE]: 'feeding', [ST.HUNT]: 'hunting', [ST.FLEE]: 'fleeing', [ST.RALLY]: 'answering your call', [ST.MIGRATE]: 'seeking better ground', [ST.HERD]: 'rejoining the group', [ST.COURT]: 'seeking a mate' };

const LOSS = { sense: 'Duller senses', armor: 'Thinner hide', weapon: 'Blunter weapons', toxRes: 'Toxin sensitive', uvRes: 'Paler pigment', longevity: 'Short lived', camo: 'Conspicuous', immune: 'Weaker immunity', photo: 'Fading chloroplasts', chemo: 'Weaker rock eating', brain: 'Simpler reflexes' };
// A tracked mutation in words: which gene it moved, which way, how far.
export function mutName(g, d, land) {
  const gn = GENES[g];
  let name = d > 0 ? gn.up : gn.down;
  if (gn.k === 'habitat' && land) name = d > 0 ? 'Landward' : 'Seaward';
  if (!name) name = d < 0 && LOSS[gn.k] ? LOSS[gn.k] : (d > 0 ? 'More ' : 'Less ') + gn.n.toLowerCase();
  return name;
}
export const mutAmt = d => (d > 0 ? '+' : '−') + Math.round(Math.abs(d) * 100) + '%';

export class UI {
  constructor(game) {
    this.g = game;
    this.acc = 0;
    this.openSp = new Set();
    this.archetype = 'grazer';
    this.wasReady = false;
    this.bind();
    this.buildStart();
  }

  bind() {
    const g = this.g;
    $('speedBtn').onclick = () => g.cycleSpeed();
    $('menuBtn').onclick = () => this.openMenu();
    $('menuClose').onclick = () => this.closeMenu();
    $('soundBtn').onclick = () => { g.sound.setOn(!g.sound.on); $('soundBtn').textContent = 'Sound: ' + (g.sound.on ? 'on' : 'off'); };
    $('helpBtn').onclick = () => { $('help').hidden = !$('help').hidden; };
    $('quitBtn').onclick = () => { this.closeMenu(); g.quit(); };
    $('lensBtn').onclick = () => g.cycleLens();
    $('signalBtn').onclick = () => g.toggleSignal();
    $('findBtn').onclick = () => g.findKin();
    $('speciesBtn').onclick = $('census').onclick = $('eraBtn').onclick = () => this.openLife();
    $('lifeClose').onclick = () => this.closeLife();
    $('evolveBtn').onclick = () => { if (g.sim && g.sim.canEvolve()) this.openDraft(); else this.toast({ kind: 'info', title: 'Not yet', text: 'The helix fills as your lineage survives and multiplies.' }, 2600); };
    $('draftLater').onclick = () => this.closeDraft();
    $('rerollBtn').onclick = () => { g.sim.reroll(); this.renderDraft(); };
    for (const id of ['draft', 'life', 'menu']) $(id).addEventListener('pointerdown', e => { if (e.target === $(id)) { if (id === 'draft') this.closeDraft(); else if (id === 'life') this.closeLife(); else this.closeMenu(); } });
    $('seedShuffle').onclick = () => { $('seedInput').value = randomSeed(); };
    $('beginBtn').onclick = () => g.begin(this.archetype, $('seedInput').value.trim().toUpperCase() || randomSeed());
    $('resumeBtn').onclick = () => g.resume();
  }

  buildStart() {
    $('seedInput').value = randomSeed();
    const box = $('ancestors');
    box.innerHTML = '';
    for (const a of ARCHETYPES) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ancestor'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', a.id === this.archetype ? 'true' : 'false');
      const [d, hard] = DIFFICULTY[a.id];
      b.innerHTML = `<b>${esc(a.title)}</b><span>${esc(a.blurb)}</span><small class="${hard ? 'hard' : ''}">${d}</small>`;
      b.onclick = () => { this.archetype = a.id; for (const x of box.children) x.setAttribute('aria-checked', x === b ? 'true' : 'false'); };
      box.appendChild(b);
    }
  }

  showStart(hasSave) {
    $('start').hidden = false; $('hud').hidden = true; $('interlude').hidden = true;
    for (const id of ['draft', 'life', 'menu']) $(id).hidden = true;
    $('resumeBtn').hidden = !hasSave;
  }
  showGame() { $('start').hidden = true; $('hud').hidden = false; $('interlude').hidden = true; $('toasts').innerHTML = ''; this.refresh(true); }

  // ── HUD ────────────────────────────────────────────────────────────────

  tick(dt) {
    this.acc += dt;
    if (this.acc < 0.25) return;
    this.acc = 0;
    this.refresh(false);
  }

  refresh() {
    const sim = this.g.sim;
    if (!sim || $('hud').hidden) return;
    const w = sim.world, pl = sim.player;
    $('eraName').textContent = w.era.name;
    const mya = sim.mya();
    $('clock').textContent = mya >= 1 ? fmt(mya) : mya > -1 ? 'Now' : fmt(-mya);
    $('clock').nextSibling.textContent = mya >= 1 ? ' million years ago ' : mya > -1 ? ', the present day ' : ' million years from now ';
    const s = w.season;
    $('season').style.background = s > 0.3 ? 'var(--amber)' : s < -0.3 ? '#bfe3ff' : 'var(--dim)';
    $('season').title = s > 0.3 ? 'Warm season' : s < -0.3 ? 'Cold season' : 'Mild season';

    const alive = sim.aliveSpecies();
    const bar = $('censusBar');
    while (bar.children.length > alive.length) bar.lastChild.remove();
    while (bar.children.length < alive.length) bar.appendChild(document.createElement('i'));
    alive.sort((a, b) => (b.isPlayer - a.isPlayer) || b.pop - a.pop).forEach((sp, i) => {
      bar.children[i].style.flexGrow = Math.max(1, sp.pop); bar.children[i].style.background = speciesCss(sp);
    });
    if (pl) {
      $('plName').textContent = pl.genus + ' ' + pl.epithet;
      let gen = 0, n = 0;
      for (let i = 0; i < sim.n; i++) if (sim.asp[i] === pl.id) { gen += sim.agen[i]; n++; }
      $('plStat').textContent = `${pl.pop} alive · generation ${n ? Math.round(gen / n) : 0} · ${pl.mods.sexual ? 'sexual' : 'clonal'}`;
      $('plCause').innerHTML = this.causeLine(pl, sim, true);
      const cost = sim.dnaCost(pl), frac = Math.min(1, pl.dna / cost);
      $('dnaRing').style.strokeDashoffset = (175.9 * (1 - frac)).toFixed(1);
      const ready = sim.canEvolve();
      $('evolveBtn').classList.toggle('ready', ready);
      $('evolveLabel').textContent = ready ? 'Mutate' : Math.round(frac * 100) + '%';
      if (ready && !this.wasReady) this.g.sound.play('ready');
      this.wasReady = ready;
    }
    this.refreshLegend();
    this.refreshInspect();
    if (!$('life').hidden) this.renderLife(false);
  }

  causeLine(sp, sim, short) {
    let total = 0;
    const list = [];
    for (let k = 0; k < sp.deaths.length; k++) { total += sp.deaths[k]; if (sp.deaths[k] > 0.4) list.push([sp.deaths[k], k]); }
    if (total < 2.5 || !list.length) return short ? '' : 'Too few recent deaths to say.';
    list.sort((a, b) => b[0] - a[0]);
    const name = k => (k === 9 && !sim.world.era.land ? 'wrong depth' : DEATHS[k]);
    const part = e => `<b>${name(e[1])}</b> ${Math.round((e[0] / total) * 100)}%`;
    const top = list.slice(0, short ? 2 : 3).filter((e, i) => i === 0 || e[0] / total > 0.12).map(part).join(', ');
    return (short ? 'Dying of ' : 'Recent deaths: ') + top;
  }

  refreshLegend() {
    const g = this.g, sim = g.sim, lens = LENSES[g.lens];
    const el = $('legend');
    if (!lens || lens.k === 'none') { el.hidden = true; return; }
    el.hidden = false;
    $('legendName').textContent = lens.n;
    $('legendLo').textContent = lens.lo; $('legendHi').textContent = lens.hi;
    const css = lens.ramp.map(c => `rgb(${c.map(v => Math.round(Math.min(1, v) * 255)).join(',')})`).join(',');
    $('legendRamp').style.background = `linear-gradient(90deg, ${css})`;
    const pl = sim.player, mark = $('legendMark');
    let lo = null, hi = null;
    if (pl && pl.pop > 0) {
      const gm = k => pl.geneMean[GI[k]], m = pl.mods;
      if (lens.k === 'temp') { lo = gm('thermo') - 0.23 - m.thermoTol; hi = gm('thermo') + 0.23 + m.thermoTol; }
      else if (lens.k === 'salt') { lo = gm('osmo') - 0.24 - m.osmoTol; hi = gm('osmo') + 0.24 + m.osmoTol; }
      else if (lens.k === 'oxy') { lo = gm('aerobic') - 0.3 - m.oxyTol; hi = gm('aerobic') + 0.3 + m.oxyTol; }
      else if (lens.k === 'tox') { lo = 0; hi = 0.2 + gm('toxRes') * 0.75 + m.tox; }
      else if (lens.k === 'uv') { lo = 0; hi = 0.3 + gm('uvRes') * 0.7 + m.uv; }
    }
    if (lo === null) { mark.hidden = true; $('legendNote').textContent = lens.k === 'fert' ? 'where food grows' : 'feeds rock eaters'; }
    else {
      lo = Math.max(0, lo); hi = Math.min(1, hi);
      mark.hidden = false; mark.style.left = (lo * 100).toFixed(1) + '%'; mark.style.width = ((hi - lo) * 100).toFixed(1) + '%';
      $('legendNote').textContent = 'your kind is safe inside the outline';
    }
  }

  refreshInspect() {
    const g = this.g, sim = g.sim, v = g.view, el = $('inspect');
    if (!v.selected || v.selIndex < 0 || sim.asp[v.selIndex] < 0 || sim.aid[v.selIndex] !== v.selected) { el.hidden = true; return; }
    const i = v.selIndex, sp = sim.species[sim.asp[i]];
    el.hidden = false;
    const e = Math.max(0, sim.ae[i] / sim.dmaxE[i]);
    const rows = ['size', 'speed', 'sense', 'diet', 'armor', 'weapon'].map(k => {
      const val = sim.genes[i * GENES.length + GI[k]];
      return `<span>${GENES[GI[k]].n}</span><div class="meter"><i style="width:${Math.round(val * 100)}%"></i></div>`;
    }).join('');
    let state = STATE_NAME[sim.astate[i]] || '';
    if (sim.adis[i] > 0) state += ', sick';
    if (sim.astress[i] > sim.dup[i] * 0.3) state += ', suffering from ' + (sim.akind[i] === 9 && !sim.world.era.land ? 'wrong depth' : DEATHS[sim.akind[i]]);
    const sb = sp.subs[sim.asub[i]], subName = sb && sb.name && !sb.gone ? ' ' + sb.name : '';
    let carried = 0;
    for (let k = 0; k < GENES.length; k++) if (sim.atag[i * GENES.length + k]) carried++;
    el.innerHTML = `<div class="inspect-head"><em style="color:${subCss(sp, sim.asub[i])}">${esc(sp.genus)} ${esc(sp.epithet)}${esc(subName)}</em><span class="inspect-meta">gen ${sim.agen[i]}</span></div>
      <div class="inspect-meta">${sp.isPlayer ? 'One of yours' : sp.lineage === sim.player.lineage ? 'Kin of yours' : 'Rival'} · ${state}</div>
      <div class="inspect-meta">${sp.mods.sexual ? 'Born of two parents' : 'A clone of its parent'}${carried ? ` · carries ${carried} tracked ${carried === 1 ? 'mutation' : 'mutations'}` : ''}</div>
      <div class="meter" title="Energy"><i style="width:${Math.round(e * 100)}%;background:${e < 0.25 ? 'var(--coral)' : 'var(--glow)'}"></i></div>
      <div class="gene-rows">${rows}</div>`;
  }

  setSpeedLabel(speed) { const b = $('speedBtn'); b.innerHTML = speed === 0 ? 'II' : speed + '&times;'; b.classList.toggle('paused', speed === 0); }
  setLens(idx) { $('lensBtn').classList.toggle('on', idx > 0); $('lensLabel').textContent = idx ? LENSES[idx].n.split(' ')[0] : 'Lens'; this.refreshLegend(); }
  setSignal(mode) { $('signalBtn').classList.toggle('scatter', mode === 1); $('signalLabel').textContent = mode === 1 ? 'Scatter' : 'Call'; }

  toast(ev, ms = 6500) {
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

  // ── mutation draft ─────────────────────────────────────────────────────

  openDraft() { this.g.setModal(true); $('draft').hidden = false; this.renderDraft(); }
  closeDraft() { $('draft').hidden = true; this.g.setModal(false); }

  renderDraft() {
    const sim = this.g.sim, d = sim.getDraft(), box = $('cards');
    box.innerHTML = '';
    const all = d.cards.slice();
    if (d.keystone) all.push(d.keystone);
    for (const c of all) {
      const el = document.createElement('article');
      const key = c.type === 'keystone';
      el.className = 'card r' + Math.min(3, c.rarity) + (key ? ' keystone' : '') + (c.locked ? ' locked' : '');
      const chips = (c.chips || []).map(ch => `<li class="${ch.good ? '' : 'cost'}">${esc(ch.text)}</li>`).join('');
      let note = '';
      if (key) note = c.needsSex ? 'An animal body is built by an embryo. Your lineage needs sexual reproduction first.' : c.locked ? `Gather ${c.need - c.have} more ${c.need - c.have === 1 ? 'trait' : 'traits'} from this era first.` : 'Carries all life into the next age. The world will change.';
      el.innerHTML = `<div class="card-main"><span class="card-cat">${glyph(c.cat)}${CAT_NAME[c.cat] || ''}</span>
        <h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p>${note ? `<p style="color:var(--amber)">${note}</p>` : ''}
        <ul class="chips">${chips}</ul></div>
        <button class="take" type="button" ${c.locked ? 'disabled' : ''}>${c.needsSex ? 'Needs sex' : c.locked ? `${c.have} / ${c.need}` : key ? 'Cross' : 'Take'}</button>`;
      if (!c.locked) el.querySelector('.take').onclick = () => this.g.pick(c);
      box.appendChild(el);
    }
    box.scrollTop = 0;
    $('rerollBtn').disabled = d.rerolls <= 0;
    $('rerollBtn').textContent = d.rerolls > 0 ? 'Reshuffle once' : 'Reshuffled';
    const pl = sim.player;
    $('draftNote').textContent = `Mutation ${pl.cards + 1} · ${pl.traits.length} traits so far`;
  }

  // ── census ─────────────────────────────────────────────────────────────

  openLife() { if (!this.g.sim) return; this.g.setModal(true); $('life').hidden = false; this.openSp.add(this.g.sim.playerIdx); this.renderLife(true); }
  closeLife() { $('life').hidden = true; this.g.setModal(false); }

  renderLife(full) {
    const sim = this.g.sim, box = $('lifeList');
    if (!full) {
      // light refresh: numbers and sparklines only
      for (const el of box.querySelectorAll('.sp[data-id]')) {
        const sp = sim.species[+el.dataset.id];
        if (sp.extinctAt >= 0) continue;
        el.querySelector('.sp-n').textContent = sp.pop;
        spark(el.querySelector('canvas'), sp.hist, speciesCss(sp));
      }
      return;
    }
    box.innerHTML = '';
    const pl = sim.player, land = sim.world.era.land;
    const alive = sim.aliveSpecies().sort((a, b) => (b.isPlayer - a.isPlayer) || b.pop - a.pop);
    const dead = sim.species.filter(s => s.extinctAt >= 0).sort((a, b) => b.extinctAt - a.extinctAt).slice(0, 10);
    for (const sp of alive.concat(dead)) {
      const isDead = sp.extinctAt >= 0;
      const el = document.createElement('div');
      el.className = 'sp' + (sp.isPlayer ? ' you' : '') + (isDead ? ' dead' : '');
      el.dataset.id = sp.id;
      const rel = sp.isPlayer ? 'Your lineage' : sp.lineage === pl.lineage ? 'Kin, split from your line' : 'Rival';
      const parent = sp.parent >= 0 ? sim.species[sp.parent] : null;
      const sub = isDead ? `Extinct. Lasted ${((sp.extinctAt - sp.born) / 60).toFixed(1)} min` : `${rel} · ${PLAN_NAME[sp.plan]}${parent ? ' · from ' + parent.genus[0] + '. ' + parent.epithet : ''}`;
      el.innerHTML = `<button class="sp-head" type="button"><i class="sp-dot" style="background:${speciesCss(sp)}"></i>
        <span class="sp-name"><em>${isDead ? '† ' : ''}${esc(sp.genus)} ${esc(sp.epithet)}</em><small>${sub}</small></span>
        <span class="sp-pop">${isDead ? '' : '<canvas width="128" height="48"></canvas><span class="sp-n">' + sp.pop + '</span>'}</span></button>`;
      if (!isDead) spark(el.querySelector('canvas'), sp.hist, speciesCss(sp));
      if (this.openSp.has(sp.id) && !isDead) {
        const body = document.createElement('div');
        body.className = 'sp-body';
        const traits = sp.traits.map(id => { const t = TRAIT_BY_ID[id]; return `<span class="${t.cat === 'keystone' ? 'key' : ''}">${esc(t.name)}</span>`; }).join('');
        const genes = GENES.filter(gn => gn.k !== 'hue').map(gn => {
          const lab = geneLabel(gn.k, land), v = sp.geneMean[GI[gn.k]];
          return `<span>${esc(lab.lo)}</span><div class="meter" title="${esc(gn.n)}"><i style="width:${Math.round(v * 100)}%"></i></div><span>${esc(lab.hi)}</span>`;
        }).join('');
        body.innerHTML = `<div class="sp-causes">${this.causeLine(sp, sim, false)} · ${fmt(sp.births)} born · ${fmt(sp.kills)} kills</div>
          <div class="sp-traits">${traits || '<span>No traits yet</span>'}</div>${this.heredity(sp, sim, land)}<div class="sp-genes">${genes}</div>`;
        el.appendChild(body);
      }
      el.querySelector('.sp-head').onclick = () => { if (isDead) return; if (this.openSp.has(sp.id)) this.openSp.delete(sp.id); else this.openSp.add(sp.id); this.renderLife(true); if (sp.cx !== undefined) this.g.view.focus(sp.cx, sp.cy); };
      box.appendChild(el);
    }
  }

  // Reproduction, tracked mutations and subspecies for one species in the census.
  heredity(sp, sim, land) {
    const lost = Math.max(0, sp.arisen - sp.fixedN - sp.segregating);
    let h = `<div class="sp-her"><h4>${sp.mods.sexual ? 'Sexual reproduction' : 'Clonal reproduction'}</h4>
      <p>${sp.mods.sexual ? 'Two parents, genes reshuffled in every child, mutations four times as often.' : 'Each child is a near copy of one parent. Change comes slowly, one lineage at a time.'}</p>
      <p class="sp-count"><b>${fmt(sp.arisen)}</b> mutations arose · <b>${fmt(lost)}</b> lost · <b>${sp.segregating}</b> spreading · <b>${sp.fixedN}</b> fixed</p>`;
    if (sp.spread.length) {
      h += '<div class="sp-mut">' + sp.spread.map(a => `<span>${esc(mutName(a.g, a.d, land))} <small>${mutAmt(a.d)}</small></span><div class="meter"><i style="width:${Math.round(a.f * 100)}%"></i></div><span>${Math.round(a.f * 100)}%</span>`).join('') + '</div>';
    }
    if (sp.fixed.length) {
      h += '<p class="sp-fixed">Fixed: ' + sp.fixed.slice(-4).reverse().map(f => `${esc(mutName(f.g, f.d, land))} <small>${mutAmt(f.d)}, ${f.gens} gen</small>`).join(' · ') + '</p>';
    }
    const subs = sp.subs.map((sb, k) => ({ sb, k })).filter(x => x.k > 0 && !x.sb.gone);
    if (subs.length) {
      h += '<h4>Subspecies</h4><div class="sp-subs">';
      h += `<span><i class="sp-dot" style="background:${subCss(sp, 0)}"></i><em>${esc(sp.epithet)} ${esc(sp.epithet)}</em></span><span>${sp.subs[0].pop}</span><span>original stock</span>`;
      for (const { sb, k } of subs) {
        const pct = Math.min(100, Math.round(100 * sb.div / SPLIT_D));
        h += `<span><i class="sp-dot" style="background:${subCss(sp, k)}"></i><em>${esc(sp.epithet)} ${esc(sb.name)}</em></span><span>${sb.pop}</span><div class="meter" title="Divergence from the original stock"><i style="width:${pct}%;background:var(--amber)"></i></div>`;
      }
      h += '</div><p class="sp-count">The bar shows how far each has drifted toward becoming a species of its own.</p>';
    }
    return h + '</div>';
  }

  // ── menu ───────────────────────────────────────────────────────────────

  openMenu() { this.g.setModal(true); $('menu').hidden = false; $('seedNote').textContent = this.g.sim ? `World ${this.g.seedText} · your progress saves on this device as you play.` : ''; }
  closeMenu() { $('menu').hidden = true; this.g.setModal(false); }

  // ── interludes ─────────────────────────────────────────────────────────

  interlude({ kicker, title, lede, rows, button, alt, onButton, onAlt }) {
    $('interKicker').textContent = kicker; $('interTitle').textContent = title; $('interLede').textContent = lede;
    $('interList').innerHTML = rows.map(r => `<div>${r.color ? `<i class="dot" style="background:${r.color}"></i>` : ''}${r.html}<span>${esc(r.value)}</span></div>`).join('');
    $('interBtn').textContent = button;
    $('interBtn').onclick = () => { $('interlude').hidden = true; onButton(); };
    $('interAlt').hidden = !alt;
    if (alt) { $('interAlt').textContent = alt; $('interAlt').onclick = () => { $('interlude').hidden = true; onAlt(); }; }
    for (const id of ['draft', 'life', 'menu']) $(id).hidden = true;
    $('interlude').hidden = false;
    $('interlude').scrollTop = 0;
  }

  eraInterlude(sim, onDone) {
    const era = sim.world.era, prev = ERAS[sim.eraIdx - 1];
    const lede = ['', 'Cells that stayed together have become bodies. Size is now a weapon, and a meal.',
      'A head, a gut and a nerve cord. The seas fill with things that chase and things that flee.',
      'Plants have greened the shore. Whatever can breathe air has a continent to itself, for now.',
      'Warm blood runs through a colder, harsher world. The clever and the quick inherit it.'][sim.eraIdx];
    const rows = sim.aliveSpecies().sort((a, b) => (b.isPlayer - a.isPlayer) || b.pop - a.pop).map(sp => ({
      color: speciesCss(sp), html: `<em>${esc(sp.genus)} ${esc(sp.epithet)}</em>`, value: sp.isPlayer ? 'you' : PLAN_NAME[sp.plan],
    }));
    this.interlude({ kicker: `${fmt(prev.mya - era.mya)} million years later`, title: era.name, lede, rows, button: 'Enter the ' + era.name, onButton: onDone });
  }

  ending(sim, won, onNew, onContinue) {
    const pl = sim.player, st = sim.stats;
    const mins = Math.floor(sim.time / 60), secs = Math.floor(sim.time % 60);
    const rows = [
      { html: 'Reached', value: sim.world.era.name },
      { html: 'Deep time crossed', value: fmt(ERAS[0].mya - sim.mya()) + ' million years' },
      { html: 'Largest population', value: fmt(st.peak) },
      { html: 'Mutations chosen', value: fmt(st.cards) },
      { html: 'Species outlived', value: fmt(Math.max(0, st.extinctions - (won ? 0 : 1))) },
      { html: 'Time played', value: `${mins}:${String(secs).padStart(2, '0')}` },
    ];
    if (won) this.interlude({ kicker: 'A mind wakes', title: 'Sapience', lede: `Something descended from a single cell looks up and asks where it came from. ${pl.genus} ${pl.epithet} has an answer now. The world keeps turning, if you want to keep it.`, rows, button: 'Keep going', onButton: onContinue, alt: 'Start a new lineage', onAlt: onNew });
    else this.interlude({ kicker: 'Extinction', title: 'The line ends', lede: `The last ${pl.genus} ${pl.epithet} is gone, and with it everything it might have become. Most lineages end this way. The world does not notice.`, rows, button: 'Start a new lineage', onButton: onNew });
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
