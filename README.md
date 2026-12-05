# Clade

A mobile-first three.js natural selection sandbox. You are not a species and you do not pick mutations. You
are the planet: you raise land, cut seas, turn the climate and call down disasters, and you watch what
mutation and selection make of it. Life starts as **one cell in a drop of water**. It divides, its
descendants bud off new ways of living while the original line carries on, and the view widens from a
Petri dish to the whole planet as plants, fungi and animals that depend on each other spread over it.
The only way to lose is for everything to die.

No build step, no dependencies to install: plain ES modules plus a vendored copy of three.js.

## Run it

Any static file server works (ES modules will not load from `file://`):

```sh
python3 -m http.server 8000
# open http://localhost:8000 on a phone or in a narrow browser window
```

The repository root is deployable as-is to GitHub Pages or any static host.

## What you can do

| Control | What it does |
|---|---|
| **Shape → Raise / Carve** | Drag one finger to push up a ridge or cut a channel. Elevation edits are permanent and saved. A ridge across a sea, or a channel across a continent, stops the two halves of a population from mixing. |
| **Shape → Vent** | Tap to open a volcanic vent (heat, minerals; up to three of your own). |
| **Shape → Move** | Tap a crowd to lift up to 16 organisms, tap again to set them down anywhere. |
| **World → Climate** | Eight sliders that push the whole planet slowly: temperature, oxygen, salt and drought, sunlight, toxins, nutrients, sea level, radiation (mutation rate). |
| **World → Disasters and gifts** | Meteor, eruption, toxic bloom, plague and new arrivals are aimed with a tap; a season of plenty is global. One every 8 seconds. |
| **Lens** | Maps temperature, toxins, oxygen, salt, ultraviolet, nutrients, dead matter and minerals. Tap an organism first to see its species' tolerance on the scale. |
| **Find / Life** | Step through the living species; list every species by kingdom with its causes of death, traits, tracked mutations and subspecies. |
| **Menu** | Sound, turning the planet's own random disasters off (for cleaner experiments), help. |

Until the view has widened to the whole planet, tools and aimed disasters work only inside the lit circle,
and disasters come in its size. Two fingers always pan and zoom; pinch all the way out and the camera
follows the edge of the dish as it grows. Keys on desktop: space (speed), `s` (shape), `1`–`4` (tools), `m` (world),
`l` (lens), `f` (find), `Esc`.

## How the world works

- **One persistent planet.** Continents exist from the start and stay bare rock until something can live on
  them. The five "ages" are milestones (the first lineage to reach a new body plan names the age); the map
  is never reset, so what you build stays built.
- **One cell, one dish.** A world begins with a single cell that eats the soup it floats in, placed in
  shallow, lit water in the planet's largest sea. Life is confined to a circle around it. The circle
  widens with time, faster when the dish is crowded, and jumps outward with each new age: *a drop of water,
  a tide pool, a lagoon, a sea, the planet*. Its centre drifts toward the middle of the map as it grows, so
  it never hangs over the edge. Population room, crowding limits and disaster sizes all scale with it.
- **The first lineage stays.** The founding species never changes: it does not sweep new traits and does not
  climb a body plan. Novelty leaves it by budding. The first buds found the missing ways of making a
  living: a few cells take in chloroplasts and become light eaters, a few learn to live on the dead, a few
  near a vent learn to burn minerals, and, once there are enough grazers to eat, a few become hunters.
- **Kingdoms.** When a lineage evolves cell adhesion it commits to a kingdom by how it makes its
  living: light eaters become **plants**, rot eaters **fungi**, grazers and hunters **animals**. Rock eaters
  stay microbes. Each kingdom has its own ladder of four body plans (for example alga → seaweed → land
  plant → seed plant) and its own traits; from the second plan up, plants and fungi are rooted.
- **Interdependence.** Photosynthesis needs light *and* nutrients and uses the nutrients up. A quarter of
  what producers make is shed as food for animals. Everything that dies, and all uneaten food, becomes dead
  matter. Decomposers eat dead matter and are the main route by which nutrients return. Oxygen is not a
  setting: it follows the planet's total photosynthesis, and ultraviolet falls as oxygen rises.
- **Variation.** 24 heritable genes per organism, about 120 traits across the kingdoms, six body forms for
  every kingdom and body plan, per-species colour, and trait-driven parts on top.
- **Speciation happens three ways, none on a timer.** (1) *Isolation*: a barrier or distance splits a
  population, the halves drift, a subspecies is named, and past a threshold it is a species. (2) *Novelty*:
  the carriers of a newly arisen trait bud off beside the parent form. (3) *Ecology*: members of one species
  that have come to live in different ways (drifting absorbers versus swimmers) separate.

## The heredity model, and what it borrows

Numbers live in `MUT`, `FIX_FRAC`, `SUB_*` and `SPLIT_*` at the top of `src/sim/sim.js`.

| | Clonal | Sexual |
|---|---|---|
| Small copying error, per gene per birth | 20 %, σ 0.055 | 50 %, σ 0.07 |
| Large tracked mutation, per birth | 6 % | 24 % |
| Genes inherited from | one parent | either parent, gene by gene |

- **Fixation is measured, not scripted.** A tracked mutation counts as fixed when 95 % of a species carries
  it. In test runs of the previous version 1–3 % of them got there and the rest were lost, usually within
  a few generations (not re-measured for this version). That is close to the textbook expectation for populations of 30–100: a new neutral mutation fixes with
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
  ties them to one trait for the sake of a clear effect.
- **Subspecies use an FST-style index**: the share of all gene variation that lies between two groups
  rather than within them. Two groups are candidates when a barrier separates them (they live in different
  bodies of water or on different landmasses, found by flood fill) or when they form two clearly separate
  clusters. A candidate is named a subspecies at 0.25 (Wright's threshold for "very great" differentiation)
  and becomes a species at 0.45 plus a minimum gene gap. Both thresholds are halved when a physical
  barrier is what separates the groups, since the barrier already stops them breeding.

## Layout

```
index.html, css/style.css   shell, HUD, panels
src/main.js                 game loop, input and tools, save/resume, sim-event → UI/FX/sound wiring
src/ui.js                   HUD, tool strip, climate panel, census, interludes
src/audio.js                small WebAudio synth
src/render/view.js          three.js scene: terrain/water shaders, instanced bodies, particles, camera
src/render/bodies.js        procedural geometry for cells, colonies, animals, plants and fungi
src/sim/                    DOM-free simulation
  sim.js                    agents, behaviour, energy, breeding, predation, speciation, player tools, save/load
  world.js                  the planet: terrain and its edits, climate fields, nutrient and detritus cycle, oxygen
  genes.js  traits.js       the 24 genes; traits and per-kingdom body-plan ladders
  events.js names.js rng.js disasters, binomial names, seeded RNG and noise
vendor/                     three.js r170 (MIT)
test/                       headless tools (node, no browser)
```

The simulation knows nothing about rendering; `main.js` steps it and drains its event queue each frame.

## Headless tools

```sh
node test/headless.mjs <seed> <seconds> [q]   # untouched world: population classes, ages, kingdoms, save round-trip
node test/diag.mjs     <seed> <seconds> [every]   # per-species energy, upkeep, stress and causes of death
node test/split.mjs    <seed> <warmup> <after>    # raise a ridge through the largest aquatic species vs. a control
```

## What was measured, and what was not

Everything below is from this version of the code. "Untouched" means no player input, natural disasters on.

- **Twelve untouched worlds, 40 minutes each (seeds 1, 2, 3, 5, 7, 8, 11, 13, 17, 19, 23, 29).** All twelve
  were alive at the end with 1,140–1,240 organisms. Plants, fungi and animals were alive in all twelve, and
  so was the founding lineage (without the dormancy rule below it died out in 8 of 12).
  **Land:** every world ended with plants on land (151–336) and animals on land (61–189); eleven had fungi
  on land (49–69) and one had none. The first land plants appeared after 10–29 minutes.
  **Pace:** the second age came at 2–5 minutes, the third at 6–24, the fourth at 10–29, the last at 14–32.
  The view reached the whole planet at 14–32 minutes. **Hunters** were present 29–78 % of the time after
  the first seven minutes.
- **The first five minutes of 100 worlds (seeds 1–100).** None died, none fell below six organisms after the
  first half minute, and light eaters budded off at about 39 seconds in every one. 16 cells by about 31 s.
- **Dividing a population (`test/split.mjs`, seeds 3, 5, 7, 13, ridge raised at 15 minutes).** No effect
  detected in this version. With a ridge, two of four target species produced a new species by isolation
  within ten minutes; without one, three of four did. Populations now cluster and split by distance on
  their own often enough to hide whatever the ridge adds. The previous version separated ridge from
  control cleanly on four seeds; that result does not carry over.
- **In a browser.** Headless Chromium at phone size (390×844 and an emulated iPhone 13): the single-cell
  start, the widening dish, the camera following it, tools refused outside the dish and working inside,
  the climate panel, Life, save and resume, and a world stepped to 30 minutes (planet open, land green)
  all ran with no console errors. It has **not** been run on a physical phone, and nobody has played a
  full session by hand.
- **Not measured.** How often a world dies on its own over hours; fixation and subspecies counts for this
  version; whether plants measurably suffer when decomposers are removed; the effect of each climate
  slider; frame rate on real devices.

## Hands on the scale

This is a simulation with thumbs on it. The ones that matter:

- **Population room is capped by way of life**, separately in water and on land (producers, decomposers,
  movers). Without caps the browser cannot keep up; with them, carrying capacity is partly a constant
  rather than purely an outcome.
- **A primordial soup** of free food trickles in, in proportion to the size of the dish. Only single cells
  can eat it. It thins to 30 % as producers become established and never stops entirely, which is what
  the founding lineage lives on.
- **The founding lineage is protected.** Its last six cells do not die of hunger, age or bad conditions:
  they go dormant and drift to somewhere they can live. Only being eaten or caught in a meteor or eruption
  kills them, and hunters ignore a species that rare. It may also keep breeding up to 50 cells when the
  water is otherwise full, and it is a little hardier than its genes say. This is there because "some of
  the original stays as it is" was a design goal, not because selection delivers it.
- **Empty ways of living are founded on purpose.** While there are no light eaters, rot eaters, rock eaters
  or hunters, the next bud from a single-celled grazer lineage founds that guild (genes moved 85 % of the
  way toward it), with a four-minute cooldown per guild. Selection decides whether they last.
- **The land pulls.** While nothing of a kingdom lives on land, a species of that kingdom that could take a
  land-enabling body plan gets it at half the usual wait, and seeds are dropped on the best of a few
  nearby sites rather than at random.
- **Rare species have room.** A species under 24 members (50 for single cells) may breed even when its
  class is at its population cap, up to 15 % over.
- **The dish scales the rules.** Population caps, crowding limits and disaster radii shrink with the dish,
  and the planet sends no disasters of its own until the dish is 20 units across (about three minutes).
- **The cradle is chosen.** The first cell is placed in the largest sea, in lit, temperate, fertile water
  with a shore and a vent within reach.
- **Empty niches pull.** Later, when a species buds by novelty and nothing is hunting (or nothing is rotting
  the dead, or nothing is grazing), the founders' genes are pushed toward that way of life 60 % of the
  time.
- **Refuges.** Hunters ignore rare species (fewer than six members, more in a full-sized world) and anything
  two body plans smaller than themselves; browsers ignore rooted species with fewer than eight. Hunters
  breed only with enough moving prey in sight, and eat things that do not move only when starving.
- **Trait arrival is a lottery, not point mutation.** Gene values mutate and recombine per birth; discrete
  traits arrive on a per-species clock that births speed up.
- **At most 16 species** at once, and four per guild and kingdom for novelty buds.
- **Weathering returns nutrients slowly without decomposers**, so losing every decomposer starves producers
  gradually rather than at once.
- **The planet throws its own disasters** unless you turn them off in the menu.

## Known rough edges

- **Pace varies a lot by world.** The last age arrives anywhere from 14 to 32 minutes at 1×; the slowest
  worlds spend 20 minutes as colonies. The speed button goes to 4×.
- **The close-up is brief.** The camera frames everything alive, so it pulls back within seconds of the
  first division as the two cells swim apart.
- **Hunters come and go.** Predator species arise, boom and die out; they are absent for a quarter to
  two thirds of a run.
- **A ridge has no measurable effect on speciation in this version** (see above). The tool works and the
  barrier is real; the experiment it was built for is drowned out by splitting that happens anyway.
- **The benefit of sex is only partly demonstrated.** More mutations and more variation were measured in an
  earlier version of the model; the comparison has not been rerun.
- **Performance is untested on real phones.** It has only been run in headless Chromium with software GL.
  The renderer drops pixel ratio when frames run long, but treat low-end devices as unverified.
