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
- **Reproduction is the engine.** Every birth copies a parent with small errors and, rarely, one large
  mutation that the game tracks from that single newborn until it is lost or carried by everyone
  ("fixed"). Births are also what fill the DNA ring.
- **Sex has to be evolved.** Lineages start clonal. *Sexual reproduction* is a trait: two parents within
  reach, each gene drawn from one or the other, and four times the mutation supply, paid for with a slower
  breeding rate and the need to find a partner. The keystone into the animal ages is locked without it.
- **Species split through subspecies.** When part of a species lives apart and its genes start to differ,
  it is named as a subspecies (*Genus species borealis*) and tinted. Subspecies still interbreed. They
  either blend back or drift far enough to become species of their own.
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

## The heredity model, and what it borrows

Numbers live in `MUT`, `FIX_FRAC`, `SUB_*` and `SPLIT_*` at the top of `src/sim/sim.js`.

| | Clonal | Sexual |
|---|---|---|
| Small copying error, per gene per birth | 14 %, σ 0.045 | 45 %, σ 0.06 |
| Large tracked mutation, per birth | 5 % | 20 % |
| Genes inherited from | one parent | either parent, gene by gene |

- **Fixation is measured, not scripted.** A tracked mutation counts as fixed when 95 % of a species carries
  it. In test runs 1–3 % of them get there and the rest are lost, usually within a few generations. That
  is close to the textbook expectation for populations of 30–100: a new neutral mutation fixes with
  probability 1/N (1/2N in diploids), a beneficial one with roughly 2s
  ([Kimura 1962](https://www.zoology.ubc.ca/~mmosmond/let/pdfs/Kimura_1962.pdf),
  [overview](https://en.wikipedia.org/wiki/Fixation_(population_genetics))). The Life sheet shows the
  running count of arisen / lost / spreading / fixed for every species.
- **Fixation is slow, as it should be.** Theory puts a neutral mutation's road to fixation at about 4Ne
  generations. A generation here is roughly half a minute, so most fixations you see are either strongly
  selected or follow a population crash. Expect one every several minutes, not every few seconds.
- **The mutation-rate gap is real but compressed.** DNA microbes make about 0.003 mutations per genome per
  replication ([Drake's rule](https://bionumbers.hms.harvard.edu/bionumber.aspx?id=106788)). Per base
  pair, vertebrates run [roughly 100× higher per generation](https://pmc.ncbi.nlm.nih.gov/articles/PMC2910838)
  than prokaryotes, and with far larger genomes a human child carries dozens of new mutations. The game
  uses 4×, because the real gap would turn the simulation to noise.
- **A caveat on cause.** In nature sex does not itself raise the mutation rate; bigger genomes and more
  germline cell divisions do. What sex contributes is recombination, which lets good mutations from
  different parents combine and shed bad ones
  ([McDonald, Rice & Desai 2016](https://www.nature.com/articles/nature17143)). The game models both and
  ties them to one trait for the sake of a clear choice.
- **Subspecies use an FST-style index**: the share of all gene variation that lies between two groups
  rather than within them. A spatially separate cluster is named at 0.25 (Wright's threshold for "very
  great" differentiation) and can become a species at 0.45 plus a minimum gene gap.

`node test/heredity.mjs <seed> <seconds> [shock]` runs the same world twice, clonal and sexual, with no
cards. Across seeds the sexual worlds produce about 2.5× the tracked mutations per birth (not 4×, because
a lone parent falls back to cloning) and hold about 45 % more standing variation. After a strong heat
shock they had shifted about a third further after four minutes and kept about half again as many
organisms alive (8 seeds, noisy); after a mild shock there was no detectable difference.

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
node test/heredity.mjs <seed> <seconds> [shock]                        # clonal vs sexual: mutations, variation, heat shock
```

The auto-player picks cards naively and never uses the beacon, so its survival rate is a floor, not a
prediction.

## Known rough edges

- **Balance is volatile.** In the last sweep of auto-played 15-minute runs (8 seeds each) the grazer start
  survived 8 of 8, sunlight 7 of 8, hunter 5 of 8 and vent 4 of 8, the last three often with only a
  handful of organisms left. Those three are labelled "Hard" on the title screen. Photosynthesis and
  chemosynthesis deliberately fade in the animal ages, so those lineages have to draft their way into
  defences or a new diet; a human may do better than the auto-player, but that is untested.
- **The benefit of sex is only partly demonstrated.** More mutations and more variation: measured. Faster
  adaptation: suggested by one stress test, not established.
- **Performance is untested on real phones.** It has only been run in headless Chromium with software GL.
  The renderer drops pixel ratio when frames run long, but treat low-end devices as unverified.
