// Boot, main loop, input, saving. Glue between the simulation, the view and the UI.

import { Sim } from './sim/sim.js';
import { hashStr } from './sim/rng.js';
import { TRAIT_BY_ID } from './sim/traits.js';
import { View, LENSES } from './render/view.js';
import { UI, randomSeed, mutName, mutAmt } from './ui.js';
import { Sound } from './audio.js';

const SAVE_KEY = 'clade.save.v1', HINT_KEY = 'clade.hints.v1';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

const canvas = document.getElementById('stage');

const game = {
  sim: null, view: null, ui: null, sound: new Sound(),
  speed: 1, modal: 0, lens: 0, signal: 0, playing: false, seedText: '', hints: [], saveAcc: 0, demo: true,

  init() {
    try { this.view = new View(canvas); }
    catch (e) {
      document.body.insertAdjacentHTML('beforeend', '<section class="screen"><div class="start-inner"><h1 class="title small">No WebGL</h1><p class="lede">This game draws with WebGL, which this browser has turned off or does not support. Try another browser or device.</p></div></section>');
      return;
    }
    this.ui = new UI(this);
    this.startDemo();
    this.ui.showStart(!!store.get(SAVE_KEY));
    this.bindInput();
    window.addEventListener('resize', () => this.view.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); this.last = performance.now(); });
    window.addEventListener('pagehide', () => this.save());
    this.last = performance.now();
    requestAnimationFrame(t => this.frame(t));
  },

  // A world that runs behind the title screen.
  startDemo() {
    this.demo = true; this.playing = false;
    this.sim = new Sim({ seed: (Math.random() * 1e9) | 0, archetype: 'grazer' });
    for (let i = 0; i < 240; i++) this.sim.step(1 / 20);
    this.sim.out.length = 0;
    this.view.setSim(this.sim);
    this.view.dist = 46;
    const p = this.sim.player;
    this.view.target.x = p.cx || 0; this.view.target.z = p.cy || 0;
  },

  begin(archetype, seedText) {
    this.sound.unlock();
    this.seedText = seedText;
    this.sim = new Sim({ seed: hashStr(seedText), archetype });
    this.enter();
    const pl = this.sim.player;
    this.ui.toast({ kind: 'good', title: 'Life begins', html: `You are <em>${pl.genus} ${pl.epithet}</em>, ${pl.pop} cells adrift in a young sea.` }, 7000);
    if (!store.get(HINT_KEY)) {
      this.hints = [
        [5, { kind: 'info', title: 'Call your kind', text: 'Tap anywhere in the world and they will gather there. Lead them to food, away from harm.' }],
        [16, { kind: 'info', title: 'Mutate', text: 'The ring at the bottom fills as your lineage lives. When it glows, choose a mutation.' }],
        [30, { kind: 'info', title: 'Read the world', text: 'Lens shows heat, poison and light. Life shows what is killing your kind. Pinch to zoom.' }],
        [48, { kind: 'info', title: 'Every birth is a gamble', text: 'Children copy their parent with small errors. Now and then one carries a large mutation. Most vanish. A few spread until every one of your kind has them. Births fill the ring.' }],
      ];
      store.set(HINT_KEY, '1');
    }
  },

  resume() {
    this.sound.unlock();
    const raw = store.get(SAVE_KEY);
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      this.sim = Sim.deserialize(d.sim);
      this.seedText = d.seedText || '?';
      this.enter();
    } catch (e) { store.del(SAVE_KEY); this.ui.showStart(false); }
  },

  enter() {
    this.demo = false; this.playing = true; this.modal = 0; this.speed = 1; this.lens = 0; this.signal = 0; this.hints = [];
    this.view.setSim(this.sim);
    this.view.setLens(0);
    this.ui.setSpeedLabel(1); this.ui.setLens(0); this.ui.setSignal(0);
    this.ui.showGame();
    this.findKin(true);
  },

  quit() { store.del(SAVE_KEY); this.startDemo(); this.ui.buildStart(); this.ui.showStart(false); },

  save() {
    if (!this.playing || !this.sim || this.sim.over) return;
    store.set(SAVE_KEY, JSON.stringify({ seedText: this.seedText, sim: this.sim.serialize() }));
  },

  setModal(on) { this.modal = Math.max(0, this.modal + (on ? 1 : -1)); if (!on && this.modal === 0) this.last = performance.now(); },
  cycleSpeed() { this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : this.speed === 4 ? 0 : 1; this.ui.setSpeedLabel(this.speed); },
  cycleLens() { this.lens = (this.lens + 1) % LENSES.length; this.view.setLens(this.lens); this.ui.setLens(this.lens); },
  toggleSignal() { this.signal = this.signal ? 0 : 1; this.ui.setSignal(this.signal); this.sound.play(this.signal ? 'scatter' : 'tap'); },

  findKin(snap) {
    const pl = this.sim && this.sim.player;
    if (!pl || pl.cx === undefined) return;
    // centre on the densest part of the population, not its (possibly empty) centroid
    const sim = this.sim;
    let bx = pl.cx, by = pl.cy, best = -1;
    for (let i = 0; i < sim.n; i++) if (sim.asp[i] === pl.id && sim.akin5[i] > best) { best = sim.akin5[i]; bx = sim.ax[i]; by = sim.ay[i]; }
    if (snap) { this.view.target.x = bx; this.view.target.z = by; this.view.dist = 50; this.view.follow = null; }
    else this.view.focus(bx, by, Math.min(this.view.dist, 60));
  },

  pick(card) {
    const sim = this.sim;
    if (!sim.pickCard(card)) return;
    this.ui.closeDraft();
    this.sound.play('pick');
    if (card.type !== 'keystone') {
      const pl = sim.player;
      this.ui.toast({ kind: 'good', title: card.name, text: card.type === 'trait' ? 'Every one of your kind now carries it.' : card.chips[0].text + '.' }, 4000);
      if (pl.cx !== undefined) this.view.burst(40, pl.cx, this.view.planeY + 2, pl.cy, 1, 0.8, 0.35, 3, 1.6, 16, 3);
    }
    this.save();
  },

  // ── simulation events → interface ──────────────────────────────────────

  drain() {
    const sim = this.sim, out = sim.out;
    if (!out.length) return;
    for (let k = 0; k < out.length; k++) {
      const ev = out[k];
      if (ev.t === 'fx') { this.view.fx(ev); continue; }
      if (this.demo) continue;
      const name = id => { const s = sim.species[id]; return `<em>${s.genus} ${s.epithet}</em>`; };
      switch (ev.t) {
        case 'toast': this.ui.toast(ev); this.sound.play(ev.kind === 'good' ? 'good' : ev.kind === 'info' ? 'extinct' : 'warn'); break;
        case 'event':
          if (ev.id === 'meteor') { this.ui.flash(); this.sound.play('impact'); }
          else if (ev.id === 'erupt') this.sound.play('erupt');
          break;
        case 'speciation': {
          const mine = sim.species[ev.parent].isPlayer;
          this.view.fx({ k: 'speciation', x: ev.x, y: ev.y });
          this.ui.toast({ kind: mine ? 'warn' : 'info', title: mine ? 'Your lineage has split' : 'A new species', html: ev.predator ? `${name(ev.child)} has branched from ${mine ? 'your kind' : name(ev.parent)} and acquired a taste for flesh.` : ev.fromSub ? `The subspecies <em>${ev.fromSub}</em> of ${mine ? 'your kind' : name(ev.parent)} has drifted too far to mix back. It is its own species now: ${name(ev.child)}.${mine ? ' Kin, and competition.' : ''}` : mine ? `${name(ev.child)} has branched from your kind. Kin, and now competition.` : `${name(ev.child)} has branched from ${name(ev.parent)}.`, x: ev.x, y: ev.y });
          this.sound.play('speciate');
          break;
        }
        case 'sweep':
          this.ui.toast({ kind: 'info', title: 'A mutation is taking over', html: `<em>${mutName(ev.g, ev.d, sim.world.era.land)}</em> (${mutAmt(ev.d)}) is now carried by most of your kind.` }, 5000);
          break;
        case 'fixed':
          this.ui.toast({ kind: 'good', title: 'Mutation fixed', html: `<em>${mutName(ev.g, ev.d, sim.world.era.land)}</em> (${mutAmt(ev.d)}) began in one newborn ${ev.gens} ${ev.gens === 1 ? 'generation' : 'generations'} ago. Every one of your kind carries it now.` }, 8000);
          this.sound.play('good');
          break;
        case 'subspecies': {
          const sp = sim.species[ev.sp], sb = sp.subs[ev.k];
          if (!sb) break;
          if (!sp.isPlayer && (sp.pop < 20 || Math.random() < 0.5)) break;
          this.view.fx({ k: 'speciation', x: ev.x, y: ev.y });
          this.ui.toast({ kind: sp.isPlayer ? 'good' : 'info', title: sp.isPlayer ? 'A subspecies of yours' : 'A subspecies emerges', html: `<em>${sp.genus} ${sp.epithet} ${sb.name}</em>: ${sb.pop} that live apart from the rest and have begun to differ. Still ${sp.isPlayer ? 'yours' : 'one species'}, for now.`, x: ev.x, y: ev.y }, 8000);
          if (sp.isPlayer) this.sound.play('speciate');
          break;
        }
        case 'rivalTrait':
          if (sim.species[ev.sp].pop > 25 && Math.random() < 0.5) this.ui.toast({ kind: 'info', title: 'A rival adapts', html: `${name(ev.sp)} evolved ${ev.name.toLowerCase()}.` }, 4500);
          break;
        case 'heir':
          this.ui.toast({ kind: 'bad', title: 'Your species is gone', html: `Its daughter lives. You continue as ${name(ev.to)}.` }, 9000);
          this.sound.play('over');
          this.findKin(false);
          break;
        case 'era': this.onEra(); break;
        case 'gameover': this.onEnd(false); break;
        case 'win': this.onEnd(true); break;
      }
    }
    out.length = 0;
  },

  onEra() {
    this.sound.play('era');
    this.setModal(true);
    this.view.syncWorld(true);
    this.findKin(true);
    this.ui.eraInterlude(this.sim, () => { this.setModal(false); this.ui.refresh(); this.save(); });
  },

  onEnd(won) {
    this.sound.play(won ? 'era' : 'over');
    this.setModal(true);
    if (!won) store.del(SAVE_KEY);
    this.ui.ending(this.sim, won,
      () => { this.modal = 0; this.quit(); },
      () => { this.setModal(false); });
  },

  // ── loop ───────────────────────────────────────────────────────────────

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const real = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const sim = this.sim;
    const running = this.demo || (this.playing && this.modal === 0 && this.speed > 0);
    if (running && !sim.over) {
      const budget = real * (this.demo ? 1 : this.speed);
      const steps = Math.min(8, Math.max(1, Math.ceil(budget / (1 / 30))));
      const dt = Math.min(1 / 20, budget / steps);
      for (let s = 0; s < steps; s++) sim.step(dt);
      if (this.demo && sim.over) this.startDemo();
    }
    this.drain();
    if (this.demo) {
      // slow drift across the tank
      const t = now / 1000;
      this.view.target.x += Math.cos(t * 0.05) * real * 1.2; this.view.target.z += Math.sin(t * 0.07) * real * 1.2;
      this.sim.out.length = 0;
    } else if (this.playing) {
      if (running) {
        while (this.hints.length && sim.time >= this.hints[0][0]) this.ui.toast(this.hints.shift()[1], 9000);
        this.saveAcc += real;
        if (this.saveAcc > 30) { this.saveAcc = 0; this.save(); }
      }
      this.ui.tick(real);
    }
    this.view.update(real, running ? (this.demo ? 1 : this.speed) : 0.2);
    this.view.adapt(real * 1000);
  },

  // ── touch and mouse ────────────────────────────────────────────────────

  bindInput() {
    const pts = new Map();
    let tap = null, pinch = 0, moved = 0;
    const view = this.view;
    canvas.addEventListener('pointerdown', e => {
      if (this.demo) return;
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; }
      else { tap = null; pinch = 0; }
    });
    canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 10) { view.pan(dx, dy); tap = null; }
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) view.dist *= pinch / d;
        pinch = d;
        view.pan(dx * 0.5, dy * 0.5);
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      pinch = 0;
      if (tap && pts.size === 0 && performance.now() - tap.t < 450 && e.type === 'pointerup') this.tap(tap.x, tap.y);
      tap = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (this.demo) return; e.preventDefault(); view.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
    window.addEventListener('keydown', e => {
      if (this.demo || !this.playing) return;
      if (e.key === ' ') { e.preventDefault(); this.cycleSpeed(); }
      else if (e.key === 'm' && this.sim.canEvolve() && this.modal === 0) this.ui.openDraft();
      else if (e.key === 'l') this.cycleLens();
      else if (e.key === 'f') this.findKin(false);
    });
  },

  tap(px, py) {
    const sim = this.sim, view = this.view;
    if (!this.playing || sim.over) return;
    const r = canvas.getBoundingClientRect();
    px -= r.left; py -= r.top;
    if (this.signal === 0) {
      const i = view.pick(px, py);
      if (i >= 0 && view.selected !== sim.aid[i]) { view.selected = sim.aid[i]; view.selIndex = i; this.ui.refresh(); this.sound.play('tap'); return; }
    }
    view.selected = 0;
    const p = view.screenToWorld(px, py);
    if (!p || Math.abs(p.x) > 60 || Math.abs(p.y) > 60) return;
    sim.setBeacon(p.x, p.y, this.signal);
    this.sound.play(this.signal ? 'scatter' : 'tap');
  },
};

// Keep a run alive across a republish of the hosting page, where supported.
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (game.playing && game.sim && !game.sim.over ? { seedText: game.seedText, sim: game.sim.serialize() } : {}));
const start = data => {
  game.init();
  if (data && data.sim && game.view) {
    try { game.sim = Sim.deserialize(data.sim); game.seedText = data.seedText || '?'; game.enter(); } catch (e) { /* fall back to the title screen */ }
  }
};
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

window.__clade = game; // handy in the console
export { randomSeed, TRAIT_BY_ID };
