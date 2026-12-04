# Clade

A mobile-first three.js natural selection sandbox. You are not a species and you do not pick mutations. You
are the planet: you raise land, cut seas, turn the climate and call down disasters, and you watch what
mutation and selection make of it. Life starts as five kinds of microbe and, left alone, splits into plants,
fungi and animals that depend on each other. The only way to lose is for everything to die.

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

Two fingers always pan and zoom. Keys on desktop: space (speed), `s` (shape), `1`–`4` (tools), `m` (world),
`l` (lens), `f` (find), `Esc`.

## How the world works

- **One persistent planet.** Continents exist from the start and stay bare rock until something can live on
  them. The five "ages" are milestones (the first lineage to reach a new body plan names the age); the map
  is never reset, so what you build stays built.
- **Kingdoms.** Everything starts as single cells in five guilds: light eaters, rock eaters, rot eaters,
  grazers and hunters. When a lineage evolves cell adhesion it commits to a kingdom by how it makes its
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

- **Six untouched worlds, 50 minutes each (seeds 1, 2, 3, 5, 7, 8; `test/headless.mjs`).** All six were
  still alive at the end, with 429–1,092 organisms and 15–16 species (16 is the cap); 47–76 species had
  existed in each. All six reached the last age, after 30–44 minutes. Plants and animals were alive in
  all six at the end, fungi in five (one world lost every decomposer and carried on, poorer). Every world
  had hunters for part of the run; only two still had them at 50 minutes. Land animals were present in all
  six at the end (9–146), land plants in only two (59 and 200): on most seeds the continents are still
  mostly bare at 50 minutes.
- **Dividing a population (`test/split.mjs`, seeds 1–4).** The largest aquatic species was cut by a ridge
  drawn the way a finger drag draws it, seven minutes in. In all four worlds a subspecies was named 10–255
  seconds later and a species arose by isolation 70–305 seconds after the ridge. In the four controls
  without a ridge, one named a subspecies and none speciated by isolation in the same ten minutes.
  The ridge also kills whatever it is raised under; three of the four divided species ended smaller than
  their controls.
- **Heredity in those six runs.** 38–53 subspecies named per world, 8–17 species by isolation, 111–136
  tracked mutations reaching fixation.
- **In a browser.** Headless Chromium at phone size (390×844 and an emulated iPhone 13): start, every tool,
  the climate panel, an aimed meteor, Find, Life, lenses, save and resume, the extinction ending, and
  one- and two-finger touch gestures all ran with no console errors. A 40-minute world was stepped inside
  the page and looked at. It has **not** been run on a physical phone, and nobody has played a full session
  by hand.
- **Not measured.** How often a world dies on its own over hours; whether plants measurably suffer when
  decomposers are removed (the mechanism is there, the size of the effect was not isolated); the effect of
  each climate slider; frame rate on real devices.

## Hands on the scale

This is a simulation with thumbs on it. The ones that matter:

- **Population room is capped by way of life**, separately in water and on land (producers, decomposers,
  movers). Without caps the browser cannot keep up; with them, carrying capacity is partly a constant
  rather than purely an outcome.
- **A primordial soup** of free food trickles in at the start and fades over about three minutes, so the
  first grazers have something to eat before producers are established.
- **Empty niches pull.** When a species buds by novelty and nothing is hunting (or nothing is rotting the
  dead, or nothing is grazing), the founders' genes are pushed toward that way of life 60 % of the time.
  Selection still decides whether they last. Without this, hunters and decomposers that died out rarely
  re-evolved.
- **Refuges.** Hunters ignore species with fewer than six members and anything two body plans smaller than
  themselves; browsers ignore rooted species with fewer than eight. Without the size refuge, large
  animals hunted single-celled algae to extinction and took the world with them.
- **Trait arrival is a lottery, not point mutation.** Gene values mutate and recombine per birth; discrete
  traits arrive on a per-species clock that births speed up.
- **At most 16 species** at once, and four per guild and kingdom for novelty buds.
- **Weathering returns nutrients slowly without decomposers**, so losing every decomposer starves producers
  gradually rather than at once.
- **The planet throws its own disasters** unless you turn them off in the menu.

## Known rough edges

- **Pace.** Untouched worlds take 30–44 minutes at 1× to reach the last age; the speed button goes to 4×.
- **Hunters come and go.** Predator species arise, boom and die out; most of the time, late in a run, every
  animal is a grazer.
- **The land fills slowly**, and on most seeds plants have barely started on it after 50 minutes.
- **The benefit of sex is only partly demonstrated.** More mutations and more variation were measured in the
  previous version of the model; the comparison has not been rerun against this one.
- **Performance is untested on real phones.** It has only been run in headless Chromium with software GL.
  The renderer drops pixel ratio when frames run long, but treat low-end devices as unverified.
