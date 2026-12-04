# Clade

A mobile-first three.js evolution game. You are not an organism — you are a lineage. Start as a single-celled
species in a young ocean and carry your line through five ages, from the Primordial Soup to the Age of Beasts,
while rival species evolve, split, invade and die around you.

No build step, no dependencies to install: plain ES modules plus a vendored copy of three.js.

## Run it

Any static file server works (ES modules will not load from `file://`):

```sh
python3 -m http.server 8000
# open http://localhost:8000 on a phone or in a narrow browser window
```

The repository root is deployable as-is to GitHub Pages or any static host.

## How it plays

- **Natural selection runs by itself.** Every organism carries 23 heritable genes (size, speed, senses, diet,
  heat and salt tolerance, toxin and UV resistance, oxygen need, camouflage, immunity, brain…). They mutate at
  every birth and the environment does the choosing. You watch the averages drift in the **Life** sheet.
- **You steer with mutations.** Living fills the DNA ring. When it glows, draft one of three cards: a new
  trait for the whole species (about 85 across the five ages), a push on selection, or a one-off windfall.
- **Keystones change the world.** Collect three traits in an age and a keystone appears — multicellularity,
  a head and tail, legs, warm blood. Taking it moves *all* life into the next age and a newly generated world.
- **You have a voice.** Tap the world to **Call** your kind to a spot; switch the signal to **Scatter** to
  break them away from danger. Tap any organism to inspect it.
- **Read the world.** The **Lens** overlays temperature, toxins, oxygen, salt, UV, fertility and minerals,
  with a marker showing where your species is comfortable. Seasons turn, and sixteen kinds of event —
  ice ages, eruptions, meteors, plagues, anoxia, invasive species — arrive with a short warning.
- **Lineage, not species.** If your species dies but a daughter species of your line survives, you continue
  as the heir. Lose them all and the run ends. Reach Sapience in the last age to win; the world carries on
  after that if you want it to.

Every run is seeded (the seed is shown in the menu and can be typed on the title screen). The same seed gives
the same worlds; what life does with them is up to selection and you.

Controls: drag to pan, pinch or scroll to zoom, tap to signal or inspect. Keyboard on desktop: space cycles
speed, `M` opens the draft when it is ready, `L` cycles the lens, `F` finds your kind.

## Layout

```
index.html, css/style.css   shell, HUD, sheets
src/main.js                 game loop, input, save/resume, sim-event → UI/FX/sound wiring
src/ui.js                   HUD, draft, census, interludes
src/audio.js                small WebAudio synth
src/render/view.js          three.js scene: terrain/water shaders, instanced creatures, particles, camera
src/render/bodies.js        procedural creature geometry built from a species' traits
src/sim/                    DOM-free simulation
  sim.js                    agents, behaviour, energy, breeding, predation, speciation, eras, save/load
  world.js                  procedural world fields per era, seasons, climate effects
  genes.js  traits.js       the 23 genes; trait cards, keystones, draft logic
  events.js names.js rng.js catastrophes, binomial names, seeded RNG and noise
vendor/                     three.js r170 (MIT)
test/                       headless balance tools (node, no browser)
```

The simulation knows nothing about rendering; `main.js` steps it and drains its event queue each frame.

## Headless tools

```sh
node test/headless.mjs <sun|vent|grazer|hunter> <seed> <seconds> [q]   # auto-played run + save round-trip
node test/diag.mjs     <archetype> <seed> <seconds>                   # player energy / stress / crowding trace
node test/energy.mjs   <archetype> <seed> <seconds>                   # ecosystem energy budget by source
```

The auto-player picks cards naively and never uses the beacon, so its survival rate is a floor, not a
prediction.

## Known rough edges

- **Balance is volatile.** In the last sweep of auto-played 20-minute runs the grazer start survived 3 of 3
  and reached the later ages; hunter survived 2 of 3, vent 2 of 4, and the sunlight start 0 of 4 (dying
  between minutes 8 and 18, mostly to predators in the Colonial Age). Those three are labelled "Hard" on
  the title screen. Photosynthesis and chemosynthesis deliberately fade in the animal ages, so those
  lineages have to draft their way into defences or a new diet; a human may do better than the
  auto-player, but that is untested.
- **Performance is untested on real phones.** It has only been run in headless Chromium with software GL.
  The renderer drops pixel ratio when frames run long, but treat low-end devices as unverified.
