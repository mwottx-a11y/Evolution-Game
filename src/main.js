// Boot, main loop, input, saving. Glue between the simulation, the view and the UI.

import { Sim } from './sim/sim.js';
import { hashStr } from './sim/rng.js';
import { HALF } from './sim/world.js';
import { EVENT_BY_ID } from './sim/events.js';
import { TRAIT_BY_ID } from './sim/traits.js';
import { View, LENSES } from './render/view.js';
import { UI, randomSeed, mutName, mutAmt, describe, KINGDOM } from './ui.js';
import { Sound } from './audio.js';

const SAVE_KEY = 'clade.save.v2', HINT_KEY = 'clade.hints.v2', ORIGINS_KEY = 'clade.origins';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

const canvas = document.getElementById('stage');
const EDGE = HALF - 2;
const BRUSH_COL = { raise: [1.0, 0.75, 0.3], carve: [0.3, 0.75, 1.0], vent: [1.0, 0.45, 0.15], move: [0.5, 1.0, 0.85], strike: [1.0, 0.3, 0.2] };

const game = {
  sim: null, view: null, ui: null, sound: new Sound(),
  speed: 1, modal: 0, lens: 0, playing: false, seedText: '', hints: [], saveAcc: 0, demo: true,
  tool: null, strike: null, shapeOpen: false, worldOpen: false, findIdx: 0, paintAt: 0, paintN: 0,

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

  // How new ways of living begin in worlds started from now on (see sim.js): a choice kept between visits.
  get gradual() { return store.get(ORIGINS_KEY) === 'gradual'; },
  setGradual(on) { store.set(ORIGINS_KEY, on ? 'gradual' : 'drawn'); },

  // A world that runs behind the title screen.
  startDemo() {
    this.demo = true; this.playing = false;
    this.sim = new Sim({ seed: (Math.random() * 1e9) | 0 });
    for (let i = 0; i < 1800; i++) this.sim.step(1 / 20);   // a minute and a half in: a dish with a few kinds of cell in it
    this.sim.out.length = 0;
    this.view.setSim(this.sim);
    this.view.brush = null;
    this.view.frameScope();
  },

  begin(seedText) {
    this.sound.unlock();
    this.seedText = seedText;
    this.sim = new Sim({ seed: hashStr(seedText), gradual: this.gradual });
    this.enter();
    this.ui.toast({ kind: 'good', title: 'One cell', text: 'Alone in a drop of young sea, eating what drifts past. Everything that will ever live here descends from it.' }, 8000);
    if (!store.get(HINT_KEY)) {
      this.hints = [
        [20, { kind: 'info', title: 'Nothing here is yours', text: 'You do not breed or steer them. The copies whose errors help are the ones still here later.' }],
        [56, { kind: 'info', title: 'The dish grows', text: 'The lit circle is all the world life has yet. It widens as life fills it. Pinch in to look closer; pinch all the way out and the view keeps pace.' }],
        [100, { kind: 'info', title: 'Shape', text: 'Raise a ridge or carve a channel with one finger. Divide a population and each half goes its own way.' }],
        [135, { kind: 'info', title: 'World', text: 'Turn the climate or call down a disaster, then watch who copes. In a drop this small, go gently.' }],
        [170, { kind: 'info', title: 'Lens, Find, Life', text: 'Lens maps heat, poison and nutrients. Find steps through the species. Life says what is killing each one.' }],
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
    this.demo = false; this.playing = true; this.modal = 0; this.speed = 1; this.lens = 0; this.hints = [];
    this.tool = null; this.strike = null; this.shapeOpen = false; this.worldOpen = false; this.findIdx = 0; this.toldMutant = this.sim.time > 1; this.toldAt = {}; this.toldMix = false; this.toldSex = false;
    this.view.setSim(this.sim);
    this.view.setLens(0);
    this.view.brush = null;
    this.ui.setSpeedLabel(1); this.ui.setLens(0);
    this.ui.showGame();
    this.ui.setMode();
    this.view.frameScope();
    if (this.sim.scope.open) {
      const top = this.sim.kinds().sort((a, b) => b.spop - a.spop)[0];
      if (top) this.lookAt(top, true);
    }
  },

  // The brush, the hand and the disasters all come in the size of the dish.
  brushSize() { const sc = this.sim.scope; return sc.open ? 5 : Math.max(2.6, Math.min(5, sc.r * 0.3)); },
  handSize() { const sc = this.sim.scope; return sc.open ? 7 : Math.max(3, Math.min(7, sc.r * 0.45)); },

  quit() { store.del(SAVE_KEY); this.startDemo(); this.ui.showStart(false); },

  save() {
    if (!this.playing || !this.sim || this.sim.over) return;
    store.set(SAVE_KEY, JSON.stringify({ seedText: this.seedText, sim: this.sim.serialize() }));
  },

  setModal(on) { this.modal = Math.max(0, this.modal + (on ? 1 : -1)); if (!on && this.modal === 0) this.last = performance.now(); },
  cycleSpeed() { this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : this.speed === 4 ? 0 : 1; this.ui.setSpeedLabel(this.speed); },
  cycleLens() { this.lens = (this.lens + 1) % LENSES.length; this.view.setLens(this.lens); this.ui.setLens(this.lens); },

  // ── the player's hands ─────────────────────────────────────────────────

  toggleShape(on = !this.shapeOpen) {
    this.shapeOpen = on;
    if (on) { this.worldOpen = false; this.strike = null; } else this.tool = null;
    this.view.brush = null;
    this.ui.setMode();
  },
  toggleWorld(on = !this.worldOpen) {
    if (this.strike && on) { this.strike = null; on = true; }   // tapping World while aiming cancels the aim
    this.worldOpen = on;
    if (on) { this.shapeOpen = false; this.tool = null; }
    this.view.brush = null;
    this.ui.setMode();
  },
  setTool(tool) { this.tool = tool; this.strike = null; this.view.brush = null; this.view.selected = 0; this.ui.setMode(); this.sound.play('tap'); },

  // Aimed strikes wait for a tap on the world; the rest go off at once.
  armStrike(id) {
    const sim = this.sim, def = EVENT_BY_ID[id];
    if (!sim || sim.time < sim.strikeAt) return;
    if (!def.local && id !== 'invader') {
      if (sim.unleash(id, this.view.target.x, this.view.target.z)) this.sound.play('pick');
      this.ui.refresh();
      return;
    }
    this.strike = id; this.worldOpen = false; this.shapeOpen = false; this.tool = null;
    this.ui.setMode();
    this.sound.play('tap');
  },

  lookAt(sp, snap) {
    // centre on the densest part of the population, not its (possibly empty) centroid
    const sim = this.sim;
    let bx = sp.cx || 0, by = sp.cy || 0, best = -1, bi = -1;
    for (let i = 0; i < sim.n; i++) if (sim.asp[i] === sp.id && sim.akin5[i] > best) { best = sim.akin5[i]; bx = sim.ax[i]; by = sim.ay[i]; bi = i; }
    if (snap) { this.view.target.x = bx; this.view.target.z = by; this.view.dist = 50; this.view.follow = null; }
    else this.view.focus(bx, by, Math.min(this.view.dist, 60));
    return bi;
  },

  // Step through the living species, most numerous first.
  findNext() {
    const sim = this.sim;
    if (!sim) return;
    const alive = sim.kinds().sort((a, b) => b.spop - a.spop);
    if (!alive.length) return;
    const sp = alive[this.findIdx++ % alive.length];
    const i = this.lookAt(sp, false);
    if (i >= 0 && !this.tool && !this.strike) { this.view.selected = sim.aid[i]; this.view.selIndex = i; }
    this.ui.toast({ kind: 'info', title: `${sp.genus} ${sp.epithet}`, text: `${describe(sp)} · ${sp.spop} alive${sp.forms.length > 1 ? ' in ' + sp.forms.length + ' forms' : ''}` }, 2600);
    this.ui.refresh();
    this.sound.play('tap');
  },

  // ── simulation events → interface ──────────────────────────────────────

  drain() {
    const sim = this.sim, out = sim.out, ui = this.ui;
    if (!out.length) return;
    for (let k = 0; k < out.length; k++) {
      const ev = out[k];
      if (ev.t === 'fx') { this.view.fx(ev); continue; }
      if (this.demo) continue;
      const name = id => { const s = sim.species[id]; return `<em>${s.genus} ${s.epithet}</em>`; };
      switch (ev.t) {
        case 'toast': ui.toast(ev); this.sound.play(ev.kind === 'good' ? 'good' : ev.kind === 'info' ? 'extinct' : 'warn'); break;
        case 'event':
          if (ev.id === 'meteor') { ui.flash(); this.sound.play('impact'); }
          else if (ev.id === 'erupt') this.sound.play('erupt');
          break;
        case 'speciation': {
          const child = sim.species[ev.child];
          this.view.fx({ k: 'speciation', x: ev.x, y: ev.y });
          let html, title = 'A new species', prio = 1;
          const FOUND = {
            0: ['Light eaters', 'live on sunlight. What they shed feeds the rest, and the oxygen they give off will change the air.'],
            1: ['Rock eaters', 'burn the minerals pouring from a vent.'],
            2: ['Rot eaters', 'digest the dead from the outside in, and give back the nutrients that light eaters are built from.'],
            4: ['Hunters', 'wrap themselves around their neighbours and digest them.'],
          }[ev.found];
          const n = sim.species[child.sid].spop;
          if (FOUND && ev.one && ev.gradual) { title = FOUND[0]; prio = 2; html = `Generation by generation, small differences in each newborn carried part of ${name(ev.parent)} into another way of living. These ${n} ${FOUND[1]} They no longer compete or breed with the rest: a species of their own, ${name(ev.child)}. Nothing chose this. The ones that fed better left more young.`; }
          else if (FOUND && ev.one) { title = FOUND[0]; prio = 2; html = `One ${name(ev.parent)} cell was born different. Its ${n} descendants ${FOUND[1]} They keep to themselves now, a species of their own: ${name(ev.child)}. The rest carry on as they were.`; }
          else if (ev.strangers) { title = 'Too different to breed'; prio = 2; html = `${name(ev.child)} and ${name(ev.parent)} were one species. They now differ by ${ev.diff} traits, more than two parents can bridge, and no pair between them can have young. They are two species.`; }
          else if (ev.fromSub) { title = 'Isolation made a species'; prio = 2; html = `The subspecies <em>${ev.fromSub}</em> of ${name(ev.parent)} lived apart too long to mix back. It is ${name(ev.child)} now.`; }
          else if (ev.niche) html = `Part of ${name(ev.parent)} took up another way of living and no longer breeds with the rest: ${name(ev.child)}, ${describe(child)}.`;
          else if (ev.leap) { prio = 2; title = 'A new kind of body'; html = `One newborn ${name(ev.parent)} had ${ev.trait.toLowerCase()}. Its ${n} descendants are their own species now: ${name(ev.child)}, ${describe(child)}.`; }
          else html = `The line that began with one ${name(ev.parent)} born with ${ev.trait.toLowerCase()} has kept to itself long enough to count as a species: ${name(ev.child)}, ${n} strong.`;
          ui.toast({ kind: 'info', title, html, x: ev.x, y: ev.y }, 7000, prio);
          if (prio === 2) this.sound.play('speciate');
          break;
        }
        case 'kingdom': {
          if (!ev.first) break;
          const sp = sim.species[ev.sp];
          const what = { P: ['The first plant', 'It will never chase anything again. It makes food from light, and everything else will come to depend on that.'], F: ['The first fungus', 'It lives on the dead and gives their nutrients back to the water and soil.'], A: ['The first animal', 'A body that moves and eats other living things.'] }[ev.k];
          if (what) { ui.toast({ kind: 'good', title: what[0], html: `${name(ev.sp)}. ${what[1]}`, x: sp.cx, y: sp.cy }, 9000); this.sound.play('good'); }
          break;
        }
        case 'mutant': {
          // one newborn, slightly different. Most of these are never heard of again, so only the telling ones are announced
          this.view.fx({ k: 'mutant', x: ev.x, y: ev.y, sp: ev.sp });
          const t = TRAIT_BY_ID[ev.trait];
          // (the same step is often taken by several newborns before one of them leaves a lineage: say it once in a while)
          const fresh = sim.time - (this.toldAt[ev.trait] ?? -1e9) > 300;
          const tell = !this.toldMutant || (fresh && ((ev.arch >= 0 && sim.guildPop[ev.arch] < 3) || (ev.leap && sim.species[ev.sp].plan > sim.eraIdx))) || (ev.trait === 'sex' && !this.toldSex);
          if (!t || !tell) break;
          this.toldAt[ev.trait] = sim.time;
          if (ev.trait === 'sex') this.toldSex = true;
          const first = !this.toldMutant; this.toldMutant = true;
          ui.toast({ kind: 'info', title: first ? 'One newborn is different' : 'A newborn with something new',
            html: `A single ${name(ev.parent)} was born with <em>${t.name.toLowerCase()}</em>. ${t.desc} ${first ? 'Nothing chose this. If it leaves young they will have it too, and that is the only way it can spread. Most such lines die out.' : 'It is one among ' + sim.species[sim.species[ev.sp].sid].spop + '.'}`, x: ev.x, y: ev.y }, first ? 10000 : 6500, first ? 2 : 1);
          break;
        }
        case 'mix': case 'cross': {
          // sex deals a child some traits from each parent. Say so the first time, and when it makes something neither line had
          const list = ids => ids.map(x => `<em>${TRAIT_BY_ID[x].name.toLowerCase()}</em>`).join(' and ');
          if (ev.t === 'cross') {
            this.view.fx({ k: 'mutant', x: ev.x, y: ev.y, sp: ev.sp });
            if (sim.time - (this.toldAt.cross ?? -1e9) < 240) break;
            this.toldAt.cross = sim.time;
            ui.toast({ kind: 'good', title: 'Two lines in one child', html: `A newborn ${name(ev.sp)} has ${list(ev.own)} from one parent and ${list(ev.got)} from the other. Neither parent had both. No clone could have got there in one step.`, x: ev.x, y: ev.y }, 8000, 2);
          } else if (!this.toldMix) {
            this.toldMix = true;
            const what = ev.got.length ? `has ${list(ev.got)} from one parent` + (ev.lost.length ? `, and lacks the other's ${list(ev.lost)}` : ', which the other never had') : `lacks ${list(ev.lost)}, which only one of its parents had`;
            ui.toast({ kind: 'info', title: 'A child of two parents', html: `A newborn ${name(ev.sp)} ${what}. Where two parents differ, each trait comes from one or the other by the toss of a coin. Parents more than two traits apart cannot breed at all.`, x: ev.x, y: ev.y }, 8000);
          }
          break;
        }
        case 'spreading': {
          const sp = sim.species[ev.sp], t = TRAIT_BY_ID[ev.trait];
          if (ev.cross) { ui.toast({ kind: 'info', title: 'A combination is spreading', html: `${ev.n} of ${ev.of} ${name(ev.sp)} now carry a mix of traits that began in one child of two different lines.`, x: sp.cx, y: sp.cy }, 5500); break; }
          if (t && ev.of >= 16) ui.toast({ kind: 'info', title: 'A variation is spreading', html: `<em>${t.name}</em> began in one newborn ${name(ev.sp)}. ${ev.n} of ${ev.of} carry it now, all of them its descendants.`, x: sp.cx, y: sp.cy }, 5500, 0);
          break;
        }
        case 'traitfixed': {
          const sp = sim.species[ev.sp], t = TRAIT_BY_ID[ev.trait];
          if (t) { ui.toast({ kind: 'good', title: 'A species has changed', html: `Every ${name(ev.sp)} now has <em>${t.name.toLowerCase()}</em>. It began in one newborn; the ones without it left fewer young, until there were none.`, x: sp.cx, y: sp.cy }, 7000, 1); this.sound.play('good'); }
          break;
        }
        case 'sweep': {
          const sp = sim.species[ev.sp];
          if (sp.pop >= 40) ui.toast({ kind: 'info', title: 'A mutation is taking over', html: `<em>${mutName(ev.g, ev.d)}</em> (${mutAmt(ev.d)}) is now carried by most of ${name(ev.sp)}.` }, 5000, 0);
          break;
        }
        case 'fixed': {
          const sp = sim.species[ev.sp];
          if (sp.pop >= 30) ui.toast({ kind: 'good', title: 'Mutation fixed', html: `<em>${mutName(ev.g, ev.d)}</em> (${mutAmt(ev.d)}) began in one newborn ${ev.gens} ${ev.gens === 1 ? 'generation' : 'generations'} ago. Every ${name(ev.sp)} carries it now.` }, 7000, 0);
          break;
        }
        case 'subspecies': {
          const sp = sim.species[ev.sp], sb = sp.subs[ev.k];
          if (!sb || sp.pop < 20) break;
          this.view.fx({ k: 'speciation', x: ev.x, y: ev.y });
          ui.toast({ kind: 'info', title: 'A subspecies emerges', html: `<em>${sp.genus} ${sp.epithet} ${sb.name}</em>: ${sb.pop} that live apart from the rest and have begun to differ. Still one species, for now.`, x: ev.x, y: ev.y }, 7000, 1);
          break;
        }
        case 'newcomer': ui.toast({ kind: 'info', title: 'New arrivals', html: `${name(ev.sp)}, ${describe(sim.species[ev.sp])}, has drifted in from beyond the map.`, x: ev.x, y: ev.y }, 6000, 1); break;
        case 'extinct': {
          const sp = sim.species[ev.sp];
          const lastOfKind = sp.kingdom !== 'M' && !sim.aliveSpecies().some(o => o.kingdom === sp.kingdom);
          if (lastOfKind) { ui.toast({ kind: 'bad', title: `No ${KINGDOM[sp.kingdom].toLowerCase()} left`, html: `${name(ev.sp)} was the last of them.` }, 9000); this.sound.play('over'); }
          else if (sp.peak >= 20) { ui.toast({ kind: 'warn', title: 'Extinct', html: `${name(ev.sp)}, ${describe(sp)}, is gone. It peaked at ${sp.peak}.` }, 5500, 1); this.sound.play('extinct'); }
          break;
        }
        case 'first': ui.toast({ kind: 'info', title: 'It divides', text: 'Two cells, almost alike. No copy is ever quite exact, and those small errors are all that evolution has to work with.' }, 8000); this.sound.play('good'); break;
        case 'scope':
          ui.toast({ kind: 'good', title: ev.open ? 'The whole planet' : `The view widens: ${ev.name.toLowerCase()}`, text: ev.open ? 'Life has outgrown its dish. Every sea and shore is open to it now.' : 'Life has filled what it had. There is more room, and more kinds of place to live in.' }, 7000);
          this.sound.play('good'); ui.refresh();
          break;
        case 'era': this.onEra(ev); break;
        case 'gameover': this.onEnd(); break;
        case 'win': this.sound.play('era'); this.setModal(true); ui.sapience(sim, sim.species[ev.sp], () => { this.setModal(false); this.save(); }); break;
      }
    }
    out.length = 0;
  },

  onEra(ev) {
    this.sound.play('era');
    this.setModal(true);
    const by = ev.by >= 0 ? this.sim.species[ev.by] : null;
    if (by && by.pop > 0 && !this.view.auto) this.lookAt(by, false);
    this.ui.eraInterlude(this.sim, by, () => { this.setModal(false); this.ui.refresh(); this.save(); });
  },

  onEnd() {
    this.sound.play('over');
    this.setModal(true);
    store.del(SAVE_KEY);
    this.ui.ending(this.sim, () => { this.modal = 0; this.quit(); });
  },

  // ── loop ───────────────────────────────────────────────────────────────

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const real = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const sim = this.sim;
    const running = this.demo || (this.playing && this.modal === 0 && this.speed > 0);
    if (running && !sim.over && real > 0) {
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
      if (sim.scope.open) { this.view.target.x += Math.cos(t * 0.05) * real * 1.2; this.view.target.z += Math.sin(t * 0.07) * real * 1.2; }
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

  worldPoint(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const p = this.view.screenToWorld(clientX - r.left, clientY - r.top);
    if (!p || Math.abs(p.x) > EDGE || Math.abs(p.y) > EDGE) return null;
    const sc = this.sim.scope;
    if (!sc.open && Math.hypot(p.x - sc.x, p.y - sc.y) > sc.r) return null;   // nothing beyond the edge of the dish can be touched yet
    return p;
  },

  // One dab of the raise or carve brush under the finger.
  paint(clientX, clientY) {
    const p = this.worldPoint(clientX, clientY);
    if (!p) return;
    const size = this.brushSize();
    this.view.brush = { x: p.x, y: p.y, r: size, col: BRUSH_COL[this.tool] };
    const now = performance.now();
    if (now - this.paintAt < 45) return;
    this.paintAt = now;
    this.sim.shape(p.x, p.y, size, this.tool === 'raise' ? 0.07 : -0.07);
    if (this.paintN++ % 3 === 0) this.view.fx({ k: 'earth', x: p.x, y: p.y });
    if (this.paintN % 8 === 1) this.sound.play('tap');
  },

  bindInput() {
    const pts = new Map();
    let tap = null, pinch = 0, moved = 0, painting = false;
    const view = this.view;
    const paints = () => this.playing && !this.sim.over && !this.strike && (this.tool === 'raise' || this.tool === 'carve');
    canvas.addEventListener('pointerdown', e => {
      if (this.demo) return;
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        tap = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0;
        painting = paints();   // the first dab waits for a move or a lift, in case a second finger is on its way
      } else { tap = null; pinch = 0; painting = false; view.brush = null; }
    });
    canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) {
        // a mouse hovering with a tool in hand shows where it would land
        if (e.pointerType === 'mouse' && !this.demo && (this.tool || this.strike)) {
          const wp = this.worldPoint(e.clientX, e.clientY);
          view.brush = wp ? { x: wp.x, y: wp.y, r: this.strike ? (EVENT_BY_ID[this.strike].radius || 6) * this.sim.eventScale() : this.tool === 'move' ? this.handSize() : this.brushSize(), col: BRUSH_COL[this.strike ? 'strike' : this.tool] } : null;
        }
        return;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (painting) { if (moved > 6) { this.paint(e.clientX, e.clientY); tap = null; } }
        else if (moved > 10) { view.pan(dx, dy); tap = null; }
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) view.zoom(pinch / d);
        pinch = d;
        const all = view.auto === 'all';   // pulled right out: keep following the dish even though the fingers also drift
        view.pan(dx * 0.5, dy * 0.5);
        if (all) view.auto = 'all';
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      pinch = 0;
      if (painting) { painting = false; if (tap && e.type === 'pointerup') this.paint(tap.x, tap.y); if (e.pointerType !== 'mouse') view.brush = null; this.save(); }
      else if (tap && pts.size === 0 && performance.now() - tap.t < 450 && e.type === 'pointerup') this.tap(tap.x, tap.y);
      tap = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { if (!pts.size) view.brush = null; });
    canvas.addEventListener('wheel', e => { if (this.demo) return; e.preventDefault(); view.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
    window.addEventListener('keydown', e => {
      if (this.demo || !this.playing || this.modal) return;
      if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      if (e.key === ' ') { e.preventDefault(); this.cycleSpeed(); }
      else if (e.key === 'm') this.toggleWorld();
      else if (e.key === 's') this.toggleShape();
      else if (e.key === 'l') this.cycleLens();
      else if (e.key === 'f') this.findNext();
      else if (e.key === 'Escape') { this.strike = null; this.tool = null; this.shapeOpen = false; this.worldOpen = false; view.brush = null; this.ui.setMode(); }
      else if (e.key >= '1' && e.key <= '4') { this.shapeOpen = true; this.worldOpen = false; this.setTool(['raise', 'carve', 'vent', 'move'][+e.key - 1]); }
    });
  },

  tap(clientX, clientY) {
    const sim = this.sim, view = this.view, ui = this.ui;
    if (!this.playing || sim.over) return;
    const r = canvas.getBoundingClientRect();
    const px = clientX - r.left, py = clientY - r.top;
    const p = this.worldPoint(clientX, clientY);
    if (this.strike) {
      if (!p) return;
      if (sim.unleash(this.strike, p.x, p.y)) { this.strike = null; view.brush = null; this.sound.play('pick'); }
      else ui.toast({ kind: 'info', title: 'Not yet', text: 'The planet is still settling from the last one.' }, 2200);
      ui.setMode(); ui.refresh();
      return;
    }
    if (this.tool === 'vent') {
      if (!p) return;
      sim.openVent(p.x, p.y);
      this.sound.play('erupt');
      this.save();
      return;
    }
    if (this.tool === 'move') {
      if (!p) return;
      if (sim.hand.length) {
        const n = sim.drop(p.x, p.y);
        view.fx({ k: 'lift', x: p.x, y: p.y });
        ui.toast({ kind: 'info', title: `Set down ${n}`, text: n ? 'Whether they can live here is up to them.' : 'Their species died out while you held them.' }, 3000);
        this.sound.play('good');
      } else {
        const n = sim.scoop(p.x, p.y, this.handSize());
        if (n) { view.fx({ k: 'lift', x: p.x, y: p.y }); this.sound.play('pick'); }
        else ui.toast({ kind: 'info', title: 'Nothing there', text: 'Tap where organisms are crowded.' }, 2200);
      }
      ui.setHint();
      return;
    }
    if (this.tool) return;   // raise and carve are drags; a tap already left one dab
    const i = view.pick(px, py);
    if (i >= 0 && view.selected !== sim.aid[i]) { view.selected = sim.aid[i]; view.selIndex = i; ui.refresh(); this.sound.play('tap'); return; }
    view.selected = 0;
    ui.refresh();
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
export { randomSeed };
