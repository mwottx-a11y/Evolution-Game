# Clade

A mobile-first three.js natural selection sandbox. You are not a species and you do not pick mutations. You
are the planet: you raise land, cut seas, turn the climate and call down disasters, and you watch what
mutation and selection make of it. Life starts as **one cell in a drop of water**. It divides. Now and
then **one newborn is slightly different**, and that difference spreads, or dies out, only through that
newborn's own descendants. The original line carries on beside them, and the view widens from a Petri
dish to the whole planet as plants, fungi and animals that depend on each other spread over it. The
only way to lose is for everything to die.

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
| **Find / Life** | Step through the living species; list every species by kingdom with its causes of death, traits, the variant lines inside it, tracked mutations and subspecies. |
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
- **The first lineage stays.** The original form never changes. Anything new is a descendant that was
  born different; the unchanged cells go on dividing beside it.
- **New ways of living: drawn or gradual (chosen on the start screen, per world).**
  *Drawn* (the default): a free-living grazer cell can be born with chloroplasts (it eats light), with
  enzymes for rot, with the chemistry to burn vent minerals (only near a vent), or with the means to engulf
  its neighbours. Whether that one cell leaves a lineage is up to the world.
  *Gradual* (experimental): nothing is drawn. The feeding genes (light, vent chemistry, dead matter, diet)
  drift a little with every birth; rare large changes to them stand in for engulfed lodgers and borrowed
  genes. Each cell's way of living is read off its numbers, and when a party of a species living another
  way reaches 10 members and 12 % of the species for 20 seconds, it is a species of its own. The names
  (*chloroplasts*, *rot enzymes*, *sulphur enzymes*, *phagocytosis*) are then attached as descriptions and
  follow what a single-cell line actually does; they change nothing. A line's kingdom is set by how the cell
  that took the first step to a body was living. See the measurements for what this costs.
- **Sex comes before bodies.** Only a line that already has sexual reproduction can take the step to
  many cells, so everything with a body has two parents when a partner is in reach.
- **Kingdoms.** A sexual cell line whose newborn has cell adhesion commits to a kingdom by how it makes its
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
  population, the halves drift, a subspecies is named, and past a threshold it is a species. (2) *Descent*:
  a line that began in one differently-born individual becomes a species once it is established and no
  longer the same kind of thing as its parent (see below). (3) *Ecology*: members of one species that have
  come to live in different ways (drifting absorbers versus swimmers) separate.

## The heredity model, and what it borrows

Numbers live in `MUT`, `MUT_TRAIT`, `VAR_EST`, `SPEC_*`, `FIX_FRAC`, `SUB_*` and `SPLIT_*` at the top of
`src/sim/sim.js`.

**Every change starts in one newborn.** There are two kinds of heritable change:

| | Clonal | Sexual |
|---|---|---|
| Small copying error, per gene per birth | 20 %, σ 0.055 | 50 %, σ 0.07 |
| Large tracked gene mutation, per birth | 6 % | 24 % |
| A new discrete trait, per birth | 10–12 % by body plan, less as the tracking budget fills | twice that |
| Genes inherited from | one parent | either parent, gene by gene |
| Discrete traits inherited from | the parent | both: everything they share, and each trait only one has with even odds |

The 24 genes are continuous, so most variation is the quiet kind: each child is a slightly inexact copy,
and each individual is drawn with its own proportions (faster bodies longer and slimmer, armoured ones
broader, long-lived plants taller). Discrete traits (about 120, from barbed pili to seeds) work like
this:

1. **One newborn has it.** The draw is random with respect to what the newborn needs. Nothing checks
   whether the trait would help. A lone carrier gets a spark on the map and, the first few times, a note.
2. **It spreads only by descent.** The carrier's children inherit it. The Life sheet lists each species'
   variant lines ("plain", "with budding", …) with their head counts. Most lines end with the first
   carrier or its children.
3. **Established** at 10 living carriers. Before that it is marked *new*.
4. **Fixed** when 95 % of the species carries it.
5. **A species of its own** when the line is established and (a) is no longer the same kind of thing as
   its parent form, meaning a different body plan, kingdom or way of making a living, or (b) reproduces
   clonally and has lived beside its parent for four minutes, or (c) is sexual and has become too unlike
   the rest of its species for any pair between them to breed.

**Two parents.** Once a line has sexual reproduction, a child with a partner in reach is built from both:

- Genes come from either parent, gene by gene.
- Traits both parents have, the child has. Of the traits only one parent has, the child gets each with
  even odds. So a parent with a flagellum and a parent with cilia have children with neither, either or
  both, a quarter each (`node test/mix.mjs` checks this). A combination neither line had starts, like any
  other novelty, as one newborn.
- The kind of body and the way of feeding (body-plan traits, chloroplasts and the like) come whole from
  one parent.
- **Only parents that are still alike can breed**: both sexual, same body plan, and no more than
  `MATE_DIFF` = 2 traits apart. Lines of one species that drift further apart than that are connected
  only through intermediate forms; when those die out, the species has become two. This is the biological
  species concept (species as groups that can interbreed) applied literally.
- With no partner in reach, a sexual organism still divides alone.
- **Sex is a gate.** Cell adhesion, the first step to a body, can only arise in a line that already has
  sex. In life the order was the same: the common ancestor of plants, fungi and animals was a sexual
  single cell (stated from memory; not looked up for this version). Without the gate sex stayed rare
  and none of the above was ever seen (see the measurements).

What this borrows from, and where it departs:

- **Mutations arise in single individuals, at random with respect to need.** The fluctuation test showed
  resistance mutations in bacteria arise before the selective agent is applied, not in response to it
  ([Luria & Delbrück 1943, as reviewed in *Genetics*](https://pmc.ncbi.nlm.nih.gov/articles/PMC11495157/)). The game used to
  conjure a whole founding population with a new trait when a way of life was empty; that is gone, along
  with every other rule that looked at what the world lacked before deciding what to mutate.
- **Most new mutations are lost, even good ones.** A single carrier can die before breeding whatever it
  carries; a beneficial mutation survives that lottery with probability of roughly 2s
  ([Haldane 1927, lecture notes](https://www.zoology.ubc.ca/~bio301/Bio301/Lectures/Lecture24/Overheads.html)),
  a neutral one with 1/N ([Kimura 1962](https://www.zoology.ubc.ca/~mmosmond/let/pdfs/Kimura_1962.pdf)).
  Here about three in four new trait lines vanish (measured below), and the Statistics panel counts them.
- **Big steps can be single mutations, but they need the ground prepared.** In Lenski's long-term
  experiment, growth on citrate appeared in one of twelve populations after about 31,500 generations, and
  replays showed it depended on earlier "potentiating" mutations
  ([Blount, Borland & Lenski 2008](https://pmc.ncbi.nlm.nih.gov/articles/PMC2430337)). The game's
  equivalent is crude: a new body plan can be drawn only by a line that already carries a trait of its
  current plan and has spent a minimum time there.
- **Multicellularity really can start with one mutation.** In Ratcliff's yeast experiments, clusters
  evolved in all ten populations within 60 daily transfers, and disrupting one regulator (*ACE2*) is
  enough to leave daughter cells attached to their mothers
  ([Ratcliff et al. 2015](https://www.nature.com/articles/ncomms7102);
  [a later account](https://www.quantamagazine.org/single-cells-evolve-large-multicellular-forms-in-just-two-years-20210922/)).
  That is the licence for "cell adhesion" arriving in one newborn.
- **Selection on continuous traits is fast and measurable.** On Daphne Major, droughts shifted beak
  size in the medium ground finch within a generation, by who survived
  ([Grant & Grant 2006](https://eeb.tamu.edu/wp-content/uploads/sites/141/2015/01/Science-2006-Grant-224-6.pdf)).
  Gene values here shift the same way: by who survives, with no trait event at all.
- **Complex organs come by many small steps**
  ([Nilsson & Pelger 1994](https://lup.lub.lu.se/record/1728468) put a camera eye at about 364,000
  generations of 1 % changes; [summary](https://www.britannica.com/science/photoreception/Evolution-of-eyes)). **This is where the game departs most from life.** "Eyespot" or "veins and roots" arrive
  whole in one birth because the game has a catalogue of traits, not a genome. Read each trait as the
  last step of a history the game does not show.
- **Acquiring a way of life in one step has real precedent**, but not as a point mutation: chloroplasts
  came from engulfed cells that were kept (textbook endosymbiosis; not looked up for this version). The
  game's "born with chloroplasts" compresses that into one birth and moves that one cell's genes 85 % of
  the way to a light eater's.
- **The mutation-rate gap between microbes and animals is real but compressed.** DNA microbes make about
  0.003 mutations per genome per replication ([Drake's rule](https://bionumbers.hms.harvard.edu/bionumber.aspx?id=106788)).
  Per base pair, vertebrates run [roughly 100× higher per generation](https://pmc.ncbi.nlm.nih.gov/articles/PMC2910838).
  The game uses 2–4×.
- **A caveat on sex.** In nature sex does not itself raise the mutation rate; bigger genomes and more
  germline divisions do. What sex contributes is recombination, which lets good mutations from different
  parents combine ([McDonald, Rice & Desai 2016](https://www.nature.com/articles/nature17143)). The game
  ties both to one trait. Its recombination is a coin toss per trait with no dominance, no chromosomes and
  no linkage, and "too different to breed" counts discrete traits only, not how far the two genomes have
  drifted. Sex is optional here, as it is in many microbes and plants.
- **Subspecies use an FST-style index**: the share of all gene variation that lies between two groups
  rather than within them. Two groups are candidates when a barrier separates them (different bodies of
  water or landmasses, found by flood fill) or when they form two clearly separate clusters. A candidate
  is named a subspecies at 0.25 (Wright's threshold for "very great" differentiation) and becomes a species
  at 0.45 plus a minimum gene gap. Both thresholds are halved when a physical barrier separates the
  groups.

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

`test/proto/` holds the prototype described under *The trait-physics prototype*:
`node test/proto/run.mjs <seed> <seconds> [key=value ...]`.

```sh
node test/headless.mjs <seed> <seconds> [q]   # untouched world: population classes, ages, species and variant lines, save round-trip
node test/diag.mjs     <seed> <seconds> [every]   # per-species energy, upkeep, stress and causes of death
node test/split.mjs    <seed> <warmup> <after>    # raise a ridge through the largest aquatic species vs. a control
node test/mix.mjs                                 # breed two sexual forms 4,000 times and count what the children get
```

## What was measured, and what was not

Everything below is from this version of the code. "Untouched" means no player input, natural disasters on.

- **Twelve untouched worlds, 40 minutes each (seeds 1, 2, 3, 5, 7, 8, 11, 13, 17, 19, 23, 29).** All twelve
  were alive at the end with 615–1,164 organisms, and so was the original, unchanged cell line. Plants and
  fungi were alive in all twelve; **animals in ten** (two had none, two more had fewer than ten).
  **Heredity:** each world saw 353–509 newborns with a new trait. 72–80 % of those lines died out without
  ever reaching ten carriers, 33–95 became established, 7–32 traits went on to be fixed in their species,
  and 19–29 species existed at one time or another.
  **Sex:** 17–64 % of births had two parents. 145–1,608 children per world got a mix of their parents'
  traits; 4–39 of them were combinations that no living line had, and 1–7 of those per world went on to
  establish. At the end 47–99 % of organisms were sexual. A species split because its lines had become too
  different to breed eight times, in seven of the twelve worlds.
  **Land:** nine worlds ended with plants on land (82–207); the first appeared after 12–38 minutes. Three
  had fungi on land and **one had animals on land**.
  **Pace:** the second age came at 3–17 minutes (half of them after 12), the third at 7–28, the fourth at
  12–38 in eleven worlds, and the last in six (21–36 minutes). The view reached the whole planet at
  16–40 minutes in eleven worlds. **Hunters** were present 29–100 % of the time after the first seven
  minutes.
- **What the gate cost and bought.** The same twelve worlds without the gate (sex optional everywhere):
  1–14 % of births had two parents, 0–3 new combinations per world, no splits by incompatibility; but
  first colonies at 5–14 minutes, land plants in all twelve and animals alive in all twelve. Three versions
  of the gate were swept before this one. Requiring sex before the *second* body plan instead left two of
  six worlds stuck. The gate alone left animals missing in seven of twelve, because sexual grazers stayed
  at 0–3 cells while sexual light eaters ran to a hundred; the longer life and the higher rate of sex
  arising (see below) are there to fix that, and they are thumbs on the scale.
- **This is slower than the version that conjured founding populations** where a way of life was missing:
  there the last age arrived in every world by 32 minutes and all twelve had land animals. That
  difference is the cost of starting every change in one individual.
- **The first five minutes of 100 worlds (seeds 1–100).** None died; one dipped below six organisms after
  the first half minute. 16 cells by about 32 s. Light eaters were established by five minutes in 67
  worlds; in the other 33 the dish was still all grazers living on soup.
- **Drawn against gradual, the same twelve worlds, 40 minutes.** Drawn (this version): plants in all 12,
  fungi in 9, animals (20+) in 7, hunters in 10, vent dwellers in 2, plants on land in 11, land animals in
  1, three or more ages in 12; light eaters first split off at a median of 4 minutes, rot eaters 8,
  hunters 11, vent dwellers once (35). Gradual: **light and rot eaters in all 12** (medians 10 and 15
  minutes), **vent dwellers in 6** (16), hunters in 5 (26); plants (20+) in 10, animals in 7, **fungi in
  none**, plants on land in 2, land animals in none, three or more ages in 2. Gradual is the more faithful
  model at the bottom of the tree and the worse game above it. Fungi fail because rot eating arises in
  many lines at once: a dozen small rot-eating microbe species share the dead matter, and the 30–46 fungal
  colonies per world that arise never get past a handful of cells. Four earlier settings of the gradual
  rules were swept; this one had the most hunters.
- **Dividing a population (`test/split.mjs`).** Not rerun for this version. In the previous one a ridge had
  no detectable effect on speciation (two of four ridged species split within ten minutes, three of four
  controls did).
- **Sex confers no advantage the simulation can find by itself.** Before the gate, giving two-parent
  offspring 14–25 % cheaper upkeep, or 25–50 % longer lives, or removing the partner's cost, changed the
  sexual share by less than the difference between one world and the next (four worlds, 30 minutes
  each). Sexual lines in single cells established about as often as a neutral trait would (6 %, against
  roughly a quarter for useful traits); with the 20 % longer life now attached to the trait itself that
  rose to about 11 %.
- **In a browser.** Headless Chromium at phone size (390×844; the tool buttons also on an emulated iPhone
  13 in an earlier build): the first mutant newborn and its note, the first "child of two parents" note
  at five minutes, "two lines in one child" at 14, a combination reported spreading at 24, the Variations
  list in the Life sheet, a world stepped to 41 minutes (24 species in 88 variant lines, 21 of them wholly
  sexual), and save and resume all ran with no console errors. It has **not** been run on a physical
  phone, and nobody has played a full session by hand.
- **Not measured.** How often a world dies on its own over hours; whether
  plants measurably suffer when decomposers are removed; the effect of each climate slider; frame rate on
  real devices.

## The trait-physics prototype

Before changing the game, a separate model (`test/proto/eco.mjs`, run on the game's own planet) tested the
research report's first option in its pure form: no trait catalogue at all. Each individual carries eleven
numbers (cell size, cells per body, shares of feeding effort on light, vent chemistry, dead matter and
other organisms, preferred prey size, motility, defence, drought tolerance, preferred temperature).
Every effect comes from shared rules: metabolic scaling (upkeep and intake ∝ mass^0.75), a convex
trade-off between ways of feeding, light shared within a grid cell with taller bodies served first,
nutrients taken up when energy is fixed and returned when it is burnt, a size-ratio kernel for predation,
handling time and interference between hunters, self/non-self recognition, abiotic soup that oxygen ends,
drought cost rising inland and uphill, and division of labour (a body of many cells escapes part of the
single cell's feeding trade-off). Species are clusters found afterwards; names are read off the numbers.

Results, 12 worlds × 40 minutes on the settings that worked best: light eaters evolved from soup eaters
in 8 (12–26 minutes), multicellular bodies in 8, and the soup eaters stayed on as decomposers; **three of
twelve died out in the first minutes** because the soup ran out before photosynthesis arose, no world
ended with more than 32 animals, and plants reached land (10+ at once) in 4. Hand-built predators injected into evolved worlds
died out every time: boom and bust, and at about a thousand bodies the energy pyramid leaves almost
nothing for a third level. Every knob traded one result for another (too little convexity and everything
is a mixotroph; too much and nothing crosses to a new way of feeding; less soup and worlds die, more and
soup eaters win). Conclusion: rules over numbers deliver the bottom of the tree without a catalogue;
bodies, hunters and land did not follow within 40 minutes at this population size. That is why the game
took only the founding of ways of life from it, and only as an option.

## Hands on the scale

This is a simulation with thumbs on it. The ones that matter:

- **Traits come from a catalogue, and the draw is weighted.** Mutation never looks at what the world or the
  newborn needs, but the menu is not flat: a line eligible for its next body plan draws that half the
  time, a free-living grazer cell draws one of the four new ways of living 45 % of the time, sex and
  top-tier traits are several times likelier than their neighbours, and single cells sometimes copy a
  trait from another species (gene transfer, 15 %).
- **Sex is made to happen.** Three thumbs, all there so that bodies of every kingdom arrive: a single cell
  without sex draws it as 35 % of its new traits; any line with sex lives 20 % longer (offered as mending
  damaged genes against a partner's copy, which is one real hypothesis for why sex exists, not a settled
  one); and cell adhesion cannot arise without it. Sex still starts in one newborn each time and most of
  those lines still die out.
- **A simulated cell stands for a multitude.** With a thousand organisms instead of trillions, realistic
  per-birth rates would show nothing in a lifetime, so about one birth in ten carries a new trait.
- **Only so many lines can be followed.** At most 128 variant lines exist at once (48 not yet established,
  8 per species); trait mutation thins out as that fills. New body plans and ways of living are exempt
  from the per-species limit, and a sexual species may hold four more for mixes. A child whose mix cannot
  be given a line of its own is built like one parent instead.
- **"Too different to breed" is a chosen number**: two traits. One would rule out every new combination;
  three was never reached in testing before the gate and has not been tried since.
- **At most 16 species**, plus 8 more for lines that are a different kind of thing from their parent, and
  up to 28 when a sexual line has become unable to breed with the rest of its species. Worlds sit near
  24 late on, so a new species usually has to wait for an old one to die.
- **Cell adhesion is made worth having** (cheaper upkeep, longer life, more reserves). Without that, no
  colonial newborn ever left a lineage in testing.
- **A newborn with a new way of living gets its genes moved** 85 % of the way to that way of life, and the
  mineral-burning change is only drawn near a vent, where it is not an instant death (drawn worlds).
- **Gradual worlds:** large changes to the four feeding genes are 0.25–0.5 instead of 0.1–0.24 (without
  this, light eaters took about twice as long and land plants reached 3 of 12 worlds); and past 24
  species, only a way of living that no species has yet is given a name (without this, hunters were never
  named a species).
- **Competition is with your own kind of living.** Crowding counts only neighbours of the same body plan
  and the same trade, and only fellow absorbers shade a light eater. A hunter born into a species of
  grazers may eat them.
- **Refuges.** Hunters ignore rare species (fewer than six members, more in a full-sized world) and anything
  two body plans smaller than themselves; browsers ignore a rooted line with fewer than eight members,
  which is what lets a first plant survive being a seedling. Hunters breed only with enough moving prey in
  sight, and eat things that do not move only when starving.
- **Rare species have room.** A species under 24 members (30 for single cells) may breed even when its
  class is at its population cap, up to 15 % over.
- **The original line is protected.** Its last six cells do not die of hunger, age or bad conditions: they
  go dormant and drift to somewhere they can live. Only being eaten or caught in a meteor or eruption kills
  them, hunters leave it alone when it is rare whatever its offshoots are doing, and it may always breed
  when under 30 cells. This is there because "some of the original stays as it is" was a design goal, not
  because selection delivers it.
- **Population room is capped by way of life**, separately in water and on land (producers, decomposers,
  movers). Without caps the browser cannot keep up; with them, carrying capacity is partly a constant.
- **A primordial soup** of free food trickles in, in proportion to the size of the dish. Only single cells
  can eat it. It thins to 30 % as producers become established and never stops entirely.
- **The dish scales the rules.** Population caps, crowding limits and disaster radii shrink with the dish,
  and the planet sends no disasters of its own until the dish is 20 units across (about three minutes).
- **The cradle is chosen.** The first cell is placed in the largest sea, in lit, temperate, fertile water
  with a shore and a vent within reach.
- **Weathering returns nutrients slowly without decomposers**, so losing every decomposer starves producers
  gradually rather than at once.
- **The planet throws its own disasters** unless you turn them off in the menu.

Removed in this version: founding populations for empty ways of life, the "land pull" that hurried
land-enabling body plans, the gene shove toward empty niches, the per-species trait clock, and trait
sweeps that gave a whole species a trait at once.

## Known rough edges

- **It is slow at 1×.** Expect the first colonies after 3–17 minutes, the first land plants after 12–38 if
  at all within 40, and land animals rarely. The speed button goes to 4×.
- **Gradual worlds are the experimental mode**: no fungi and few land plants within 40 minutes (see the
  measurements). They are there because they are closer to how life did it, not because they play better.
- **Animals are the kingdom most often missing.** Two of twelve worlds had none at 40 minutes.
- **Some worlds wait a long time for light eaters.** In about a third there are none at five minutes,
  because the one cell that had chloroplasts died, and the next has to be born.
- **Whole organs still arrive in one birth.** See the heredity section; a trait is the last step of a
  history the game does not show.
- **The species count sits near 24** late in a run.
- **The close-up is brief.** The camera frames everything alive, so it pulls back within seconds of the
  first division as the two cells swim apart.
- **A ridge had no measurable effect on speciation in the previous version**, and that has not been
  retested.
- **Performance is untested on real phones.** It has only been run in headless Chromium with software GL.
  Each variant line is its own draw call (88 at 41 minutes in the test above), which is more than before.
