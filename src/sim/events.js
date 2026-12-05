// Things the planet does to its tenants. Each event is announced a few
// seconds ahead, then fires. Weights are per era (index 0..4).

import { HALF } from './world.js';

const E = (id, name, w, warn, local, fire, opts = {}) => ({ id, name, w, warn, local, fire, ...opts });

export const EVENTS = [
  E('heat', 'Hothouse', [2, 2, 2, 2, 2], 'The climate is warming. Cold-adapted life will suffer.', false,
    sim => sim.world.addEffect('temp', 0.2 * sim.intensity(), 60)),
  E('ice', 'Ice age', [1, 2, 2, 2, 3], 'Glaciers advance. Warmth-loving life must move or adapt.', false,
    sim => sim.world.addEffect('temp', -0.24 * sim.intensity(), 75)),
  E('erupt', 'Eruption', [3, 2, 2, 2, 2], 'The ground swells. Scalding, poisoned water is coming.', true,
    (sim, ev) => {
      const w = sim.world, k = sim.eventScale();
      w.addBlob('temp', ev.x, ev.y, 15 * k, 0.5, 32);
      w.addBlob('tox', ev.x, ev.y, 12 * k, 0.5, 32);
      w.addBlob('minerals', ev.x, ev.y, 13 * k, 0.55, 170);
      sim.emit({ t: 'fx', k: 'erupt', x: ev.x, y: ev.y });
    }, { atVent: true, radius: 14 }),
  E('meteor', 'Meteor strike', [1, 1, 1, 2, 2], 'A rock from the sky. Clear the marked ground.', true,
    (sim, ev) => {
      const w = sim.world, k = sim.eventScale();
      sim.blast(ev.x, ev.y, 11 * k, 220);
      w.addBlob('temp', ev.x, ev.y, 10 * k, 0.4, 22);
      w.addBlob('tox', ev.x, ev.y, 8 * k, 0.3, 45);
      w.addEffect('light', -0.32, 38);
      sim.emit({ t: 'fx', k: 'impact', x: ev.x, y: ev.y });
    }, { radius: 11, lead: 9 }),
  E('bloom', 'Toxic bloom', [2, 2, 2, 1, 1], 'A poisonous bloom is spreading.', true,
    (sim, ev) => {
      const a = sim.rng.range(0, 6.283);
      sim.world.addBlob('tox', ev.x, ev.y, 16 * sim.eventScale(), 0.6, 55, Math.cos(a) * 0.35, Math.sin(a) * 0.35);
    }, { radius: 16 }),
  E('anoxia', 'Anoxic event', [1, 2, 2, 1, 1], 'Oxygen is draining away. Aerobes will struggle.', false,
    sim => sim.world.addEffect('oxy', -0.25 * sim.intensity(), 60)),
  E('oxysurge', 'Oxygen surge', [3, 2, 1, 0, 0], 'Oxygen floods the water. To anaerobes it is poison.', false,
    sim => sim.world.addEffect('oxy', 0.25 * sim.intensity(), 60)),
  E('flare', 'Solar flare', [2, 2, 1, 1, 1], 'Hard ultraviolet is pouring down on bright places.', false,
    sim => sim.world.addEffect('uv', 0.4 * sim.intensity(), 36)),
  E('plague', 'Plague', [0, 1, 2, 2, 3], 'A sickness is breaking out. It spreads fastest where a species lives crowded.', true,
    (sim, ev) => sim.startPlague(ev.x, ev.y, 13 * sim.eventScale()), { radius: 13 }),
  E('bounty', 'Season of plenty', [2, 2, 2, 2, 2], 'Nutrients pour into water and soil. Whatever grows will grow faster.', false,
    sim => sim.world.addEffect('fert', 0.9, 36), { good: true }),
  E('brine', 'Brine and drought', [2, 2, 2, 2, 2], 'Waters grow salty and the land dries.', false,
    sim => sim.world.addEffect('salt', 0.22 * sim.intensity(), 60)),
  E('fresh', 'Freshening', [2, 2, 2, 2, 2], 'Rain dilutes the seas and soaks the land.', false,
    sim => sim.world.addEffect('salt', -0.22 * sim.intensity(), 60)),
  E('searise', 'Rising seas', [1, 1, 2, 3, 3], 'The sea is climbing the shore. Low ground will drown.', false,
    sim => sim.world.addEffect('sea', 0.2, 85)),
  E('seafall', 'Falling seas', [1, 1, 2, 3, 3], 'The sea is retreating. Shallows will be left dry.', false,
    sim => sim.world.addEffect('sea', -0.2, 85)),
  E('radiation', 'Radiation storm', [2, 1, 1, 1, 1], 'Mutation rates soar for every living thing.', false,
    sim => sim.world.addEffect('mut', 1, 45)),
  E('invader', 'New arrivals', [1, 1, 1, 1, 1], 'Strangers arrive from beyond the horizon.', false,
    (sim, ev) => sim.spawnMigrant(true, ev.aimed ? ev : null)),
];

export const EVENT_BY_ID = {};
for (const e of EVENTS) EVENT_BY_ID[e.id] = e;

export function scheduleEvent(sim) {
  const era = sim.eraIdx, open = sim.scope.open;
  // strangers can only arrive once there is a horizon for them to come over
  const def = sim.rng.weighted(EVENTS.filter(e => e.w[era] > 0 && e.id !== sim.lastEvent && (open || e.id !== 'invader')), e => e.w[era]);
  sim.lastEvent = def.id;
  const ev = { id: def.id, at: sim.time + (def.lead || 7), x: 0, y: 0, r: (def.radius || 0) * sim.eventScale() };
  if (def.local) {
    const vents = sim.world.vents.filter(v => open || Math.hypot(v.x - sim.scope.x, v.y - sim.scope.y) < sim.scope.r);
    if (def.atVent && vents.length && sim.rng.chance(0.7)) {
      const v = sim.rng.pick(vents);
      ev.x = v.x; ev.y = v.y;
    } else if (sim.rng.chance(0.6)) {
      // aim where life is thick so it matters
      const c = sim.crowdPoint(), j = 8 * sim.eventScale();
      ev.x = Math.max(-HALF + 6, Math.min(HALF - 6, c.x + sim.rng.range(-j, j)));
      ev.y = Math.max(-HALF + 6, Math.min(HALF - 6, c.y + sim.rng.range(-j, j)));
    } else {
      sim.scopePoint(10);
      ev.x = sim._px; ev.y = sim._py;
    }
  }
  sim.pending.push(ev);
  sim.emit({ t: 'toast', kind: def.good ? 'good' : 'warn', title: def.name, text: def.warn, x: def.local ? ev.x : undefined, y: def.local ? ev.y : undefined });
}
