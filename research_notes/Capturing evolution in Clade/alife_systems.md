# Artificial-life systems and open-ended evolution: what made software evolution novel, what made it stall, and lessons for Clade

**How to read the evidence tags.** Every finding is tied to a URL and carries one of these tags:
- **[V]**: the claim was checked in this session against the fetched page or the search-result abstract or snippet of that source.
- **[BK]**: the claim comes from the researcher's background knowledge of the literature. The URL is the canonical location, but it was **not fetched in this session**. The report writer should treat it as "likely correct, needs verification" and avoid quoting exact figures without a hedge.
- **[COMMUNITY]**: player or marketing claims (itch.io comments, project pages describing their own goals). These were not peer reviewed.

**Access limits during this session.** arxiv.org and nature.com could not be reached because DNS was blocked by the session's network policy. Fetches from karlsims.com and wiki.santafe.edu hit a rate limit. Several primary PDFs were therefore read only through search abstracts and snippets. These gaps are flagged in each section.

---

## Q1. Classic systems: Tierra, Avida, Sims, Polyworld, Framsticks, Geb, Echo, Gene Pool, Darwinbots, Biogenesis, Evolve 4.0. What encoding did each use, what emerged, and what stalled?

### Takeaway
The classic systems that produced real surprises (Tierra's parasites, Avida's EQU, Sims' creatures, Geb's unbounded activity) had three things in common:
- organisms interacted with each other, through coevolution or competition;
- the genotype space was open-ended, using programs or recursive graphs;
- simpler functions were rewarded as stepping stones.

Almost all of them plateaued. Tierra and Echo settled into stable ecologies. Sims' creatures stopped improving within roughly 100 generations of a fixed fitness task. Only Geb, and later Pichler's ecosystem, passed Bedau's test for unbounded evolutionary activity.

### Cited Findings

**Tierra (Thomas Ray, 1991)**
- Ray seeded the memory "soup" with a hand-coded 80-byte self-replicator (the "ancestor"), which filled the RAM with copies within minutes. [V] — [Kevin Kelly, Out of Control ch.15 (on Tom Ray's site)](https://tomray.me/pubs/news/LocalCopy/OutOfControl15.html); [Kelly ch.15 mirror](https://kk.org/mt-files/outofcontrol/ch15-a.html)
- With no designed fitness function, these emerged:
  - 45-byte parasites that used the hosts' copy code;
  - hyperparasites that preyed on parasites;
  - "social cheaters" that exploited cooperating hyperparasites.
  [V] — [Kelly ch.15](https://tomray.me/pubs/news/LocalCopy/OutOfControl15.html); [Ray, "Evolution, Ecology and Optimization of Digital Organisms"](https://people.scs.carleton.ca/~soma/biosec/readings/tierra.pdf)
- When hyperparasites evolved in the absence of parasites, they dominated and produced a "relatively uniform community". In other words, the ecology simplified. [V] — [Ray, Evolution, Ecology and Optimization](https://people.scs.carleton.ca/~soma/biosec/readings/tierra.pdf)
- **Encoding:** a 32-instruction machine-code language with template-based (complementary NOP) addressing, designed so that mutations rarely produce syntactically broken code. [BK] — [Ray tierra.pdf](https://people.scs.carleton.ca/~soma/biosec/readings/tierra.pdf)
- **Stall:** later "Network Tierra", run across many internet-connected machines, aimed for multicellular differentiation. It is widely reported not to have produced the hoped-for leap in complexity. The usual diagnosis is that Tierra's only selective pressure is copying speed and CPU-time or memory competition, so size shrinks and optimisation, not innovation, dominates. [BK] — [Wikipedia pointer: Tierra](https://en.wikipedia.org/wiki/Tierra_(computer_simulation)); [TalkOrigins Tierra FAQ](https://talkorigins.org/faqs/tierra.html)

**Avida (Ofria, Adami, Lenski)**
- In Lenski, Ofria, Pennock & Adami, "The evolutionary origin of complex features" (Nature 423:139–144, 2003), digital organisms (self-replicating programs) evolved EQU. EQU is the most complex one- or two-input logic function, needing at least 5 NANDs. [V] — [Adami lab PDF](https://www.cs.princeton.edu/courses/archive/fall24/cos597C/bib/598-2017/adami03Nature.pdf); [Lenski lab supplement](https://lenski.mmg.msu.edu/papers/nature2003/index.html)
- **Stepping stones mattered.** Some mutations that were deleterious when they appeared served as stepping stones to EQU. Most deleterious steps on the EQU lineage cost less than 3% fitness. [V] — [Barton & Zuidema commentary](https://staff.fnwi.uva.nl/w.zuidema/papers/barton03zuidema.pdf)
- **Rewarding intermediate functions was required.** The most complex traits emerged only when simpler functions were also selectively favoured. [V] (as summarised by later authors) — [PMC4267771 (Zaman et al.)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4267771)
- **Population counts.** In the case-study lineage, EQU arose at step 111 of the line of descent, and the supplement covers 23 "pivotal genotypes". [V] — [Lenski lab supplement](https://lenski.mmg.msu.edu/papers/nature2003/index.html)
  - The widely quoted headline, "EQU evolved in 23 of 50 populations; 0 of 50 when simpler functions were not rewarded", is [BK]. The search could not confirm it, and "23" may be conflated with the 23 pivotal genotypes.
  - Populations were about 3,600 organisms on a 60×60 grid. [BK]
- **Encoding:** a linear assembly-like instruction set (about 26 instructions) running on a virtual CPU, with "merit" (CPU time) bonuses for performing logic tasks on environmental inputs. [BK] — [Adami lab PDF](https://www.cs.princeton.edu/courses/archive/fall24/cos597C/bib/598-2017/adami03Nature.pdf)

**Karl Sims, "Evolving Virtual Creatures" (SIGGRAPH 1994) and "Evolving 3D Morphology and Behavior by Competition" (ALIFE IV, 1994)**
- **Encoding:** directed graphs of nodes and connections that describe both morphology and neural circuitry. Graphs can be recursive, which gives repeated limbs and segments. [V] — [Sims SIGGRAPH94 PDF (Northeastern copy)](https://course.khoury.northeastern.edu/cs5100f12/resources/reading/sims_creatures.pdf); [GP bibliography entry](https://gpbib.cs.ucl.ac.uk/gp-html/alife94_sims.html)
- **Selection:** the best performers at a task are selected, copied, recombined and mutated. The population was "several hundred". Runs used a Connection Machine CM-5. [V] — [karlsims.com project page](https://karlsims.com/evolved-virtual-creatures.html)
- **Exact figures [BK]:** a population of about 300, about 50–100 generations per run, and about 3 hours on a 32-processor CM-5 partition. Fitness tasks were swimming, walking, jumping and light-following, plus 1-on-1 competition for a cube in the competition paper. These are from the paper but were not re-verified here (the karlsims.com PDF fetch was rate-limited).
- **Stall [BK]:** each run optimises a fixed objective and converges. The creatures are famous but the system is not open-ended. Coevolutionary competition produced the most varied strategies.

**Polyworld (Larry Yaeger, 1994–)**
- **Encoding and design [BK]:**
  - The genome specifies neural architecture (neuron groups and connection density) plus physiology (size, strength, colour).
  - Brains learn within a lifetime through Hebbian rules.
  - Agents see the world through a rendered 1-D vision strip and eat, mate and fight in an energy economy.
  - Yaeger, Griffith & Sporns (2008) reported that neural complexity rose over evolutionary time beyond a passive null model, but only up to a point.
  — [Polyworld GitHub](https://github.com/polyworld/polyworld)

**Framsticks (Komosinski & Ulatowski)**
- **Encoding [BK]:** 3D stick-and-muscle creatures with several interchangeable genotype formats:
  - f0: direct low-level;
  - f1: recursive string;
  - f4: developmental, cell-division based.
- This makes it a testbed for comparing encodings. Users mostly evolve against defined fitness functions.
  — [framsticks.com](https://www.framsticks.com/)

**Geb (Alastair Channon)**
- Geb was the first ALife system classified as showing unbounded (Class 3) evolutionary activity under Bedau & Packard's statistics. A later, component-normalised version (which excludes non-adaptive activity) still classified it as unbounded. [V] — [Channon, "Improving and still passing the ALife test"](https://www.researchgate.net/publication/228871296_Improving_and_still_passing_the_ALife_test_Component-normalised_activity_statistics_classify_evolution_in_Geb_as_unbounded); [OEE1 report](http://workshops.alife.org/oee1/oee1-ws-report-submitted.pdf)
- **Encoding [BK]:** a grammar (L-system-like) developmental encoding of neural controllers. Agents interact directly (fight, mate, move on a 2D grid), and there is no explicit fitness function. Selection is purely endogenous: survive and reproduce among others.

**Echo (John Holland)**
- **Encoding [BK]:** agents carry "tags" and "condition" strings drawn from a resource alphabet. Interactions (combat, trade, mating) depend on how well tags match. Agents must collect resources to copy their own genome.
- Hraber, Jones & Forrest's analysis ("The Ecology of Echo", Artificial Life 1997) found ecological structure (for example, species abundance distributions). Echo is generally not credited with sustained novelty.
  — [Santa Fe Institute: Echo working paper search pointer](https://www.santafe.edu/research/results/working-papers)
- **Gap:** no session-verified source. See Gaps.

**Hobbyist and educational simulators: Gene Pool, Darwinbots, Biogenesis, Evolve 4.0**
- **Gene Pool (Jeffrey Ventrella) [BK]:** "swimbots" with genes for a branching body of parts and sinusoidal motor phases. Mating requires finding a partner, and mate choice by colour or other traits allows sexual selection. Efficient swimming emerges without an explicit fitness function. — [Ventrella's site](http://www.swimbots.com/)
- **Darwinbots, Biogenesis and Evolve 4.0 [BK]:**
  - Darwinbots: a stack-based DNA language that controls round bots.
  - Biogenesis: 2D organisms made of line segments whose colour sets their function (green photosynthesis, red attack, and so on).
  - Evolve 4.0 (Ken Stauffer): grid organisms running KFORTH programs.
  - All three are community projects with no peer-reviewed results.
  — [Biogenesis SourceForge](https://biogenesis.sourceforge.net/); [Darwinbots wiki](https://wiki.darwinbots.com/)

**Catalogue of evolved surprises**
- Lehman et al.'s collection of digital-evolution anecdotes (for example, organisms exploiting physics-engine bugs and Avida organisms "playing dead" to evade a fitness test) documents creative surprises across these systems. [V] (title and scope seen in search) — [Lehman et al., "The Surprising Creativity of Digital Evolution"](https://arxiv.org/pdf/1803.03453)

### Inferences
- Where novelty appeared, it came from **biotic interaction**: parasites in Tierra, predator–prey in Geb and Polyworld, competition in Sims. It did not come from the physical environment alone.
- Where novelty stalled, the only pressure was **one scalar** (CPU time in Tierra, a task score in Sims), or ecological niches saturated.
- Avida shows that **graded intermediate rewards** turn an otherwise unreachable complex trait into a reachable one. A game can use this directly: reward partial versions of complex traits so that stepping stones survive.

### Gaps
- The exact Sims parameters (population and generation counts), the Avida "23/50" figure and the 3,600 population size, Polyworld's complexity result, and the Echo analyses were not verified this session (fetches were blocked). Check against the primary PDFs before quoting numbers.
- No peer-reviewed evaluations of Darwinbots, Biogenesis or Evolve 4.0 exist that the researcher is aware of.

---

## Q2. Recent and popular systems: The Bibites, The Life Engine, Lenia and Flow-Lenia, Particle Life, ALIEN, Primer-style simulations. What emergent behaviours and bodies appear, and from what minimal rules?

### Takeaway
Modern popular simulators get engaging emergent behaviour from a few rules:
- grid cell types (Life Engine);
- small evolvable neural networks plus pheromones and energy (Bibites);
- asymmetric particle attraction (Particle Life);
- continuous cellular-automaton kernels (Lenia).

Typical outcomes are predator–prey arms races, herding and chasing, and body plans built from functional cell types. None has demonstrated open-endedness in a rigorous sense. Flow-Lenia is the one with a peer-reviewed open-endedness analysis, using evolutionary activity statistics.

### Cited Findings

**The Life Engine (Max Robinson)**
- **World:** a cellular automaton on a grid. Cell types are Empty, Food and Wall. Organisms are made of these cell types:
  - Mouth: eats adjacent food;
  - Producer: generates adjacent food;
  - Mover;
  - Killer: damages adjacent organisms;
  - Armor: negates killers;
  - Eye: sees along a line.
  [V] — [LifeEngine GitHub README](https://github.com/MaxRobinsonTheGreat/LifeEngine)
- **Rules:**
  - Lifespan = cell count × a multiplier.
  - An organism reproduces after eating food equal to its cell count; the offspring is a possibly mutated clone placed nearby.
  - Mutation changes a cell's type, removes a cell or adds a cell.
  - Organisms with both eye and mover cells get a "brain" whose responses to each seen cell type (ignore, chase or retreat) evolve.
  - Dead organisms turn into food.
  - The README says it does not select for fitness and lets natural selection run.
  [V] — [LifeEngine README](https://github.com/MaxRobinsonTheGreat/LifeEngine)
- **Emergence:** the README names chasing food and retreating from killers. Richer claims (for example, armoured predators and producer "plants") come from videos and the community. [V]/[COMMUNITY] — [LifeEngine README](https://github.com/MaxRobinsonTheGreat/LifeEngine)
- **Hardware:** runs in a browser in JavaScript (the README documents a JS and jQuery build). [V] — same source

**The Bibites (Leo Caussan)**
- **Feature list:** neural-network brains, pheromone production and sensing, speciation, lineage trees, and procedural sprites generated from genes. The version listed is 0.6.2.1. [V]/[COMMUNITY] — [The Bibites on itch.io](https://thebibites.itch.io/the-bibites)
- **Emergence reported by players:**
  - herding (one player saw bibites chase prey and eat its meat after it dies);
  - a host–parasite relationship with an in-game virus, where evolved brains repress the immune system when infected.
  [COMMUNITY] — [itch.io comments](https://thebibites.itch.io/the-bibites/comments?after=76)
- Another player saw no herding after 12 hours, so the outcomes are run-dependent. [COMMUNITY] — [itch.io comments](https://thebibites.itch.io/the-bibites/comments?after=5)
- "Herding" exists as a genome or brain node type (a Tanh node labelled Herding) in save files. Some behaviour is therefore a **built-in primitive** that evolution only wires up; it is not discovered from scratch. [V] (save file) — [gist with Bibites genome](https://gist.github.com/AndisGrossteins/449d1ac2bb7eeae198160a856d199d80)
- **Performance:** players report frame drops above about 200 bibites on desktop PCs. [COMMUNITY] — [itch.io comments](https://thebibites.itch.io/the-bibites/comments?before=142)

**Lenia and Flow-Lenia (Bert Chan; Plantec et al.)**
- **Flow-Lenia:** a mass-conservative extension of Lenia. Mass conservation:
  - constrains creatures to be spatially localised;
  - enables multi-species simulations;
  - provides evolutionary pressure.
  The CA update-rule parameters are embedded in the dynamics, so they are localised and inherited, which allows multiple species to coexist and evolve in one world. [V] — [Flow-Lenia arXiv 2212.07906](https://arxiv.org/abs/2212.07906)
- **Motivation:** in original Lenia, creatures occupy only a small subspace of parameter space and each exists only under its own global rule, so different creatures cannot interact. [V] — same source
- **Journal version** (Artificial Life, 2025, "Emergent evolutionary dynamics in mass conservative continuous cellular automata"): it analyses emergent evolution with the evolutionary activity framework and shows that rule parameters can be optimised with vanilla evolutionary strategies. [V] — [arXiv 2506.08569](https://arxiv.org/pdf/2506.08569)
- **Original Lenia [BK]:** Chan, "Lenia: Biology of Artificial Life" (Complex Systems, 2019) catalogued hundreds of "species" of self-organising gliders, found mostly by manual and interactive search rather than open-ended evolution. — [Chan Lenia GitHub](https://github.com/Chakazul/Lenia)

**ALIEN (Christian Heinemann)**
- ALIEN is a CUDA 2D particle engine running millions of particles in real time on the GPU. Organisms are networks of particles with sensors, muscles and neural controllers. Its stated aim is open-ended evolution research. It requires an NVIDIA GPU and CUDA 11.2 or later. [V] — [ALIEN GitHub](https://github.com/chrxh/alien); [alien-project.org](https://alien-project.org/)
- "Designed for open-ended evolution" is a **project goal**, not a demonstrated result. [COMMUNITY]

**Particle Life and Primer-style simulations**
- **Particle Life [BK]:** N particle types with an asymmetric N×N attraction and repulsion matrix. The asymmetry breaks Newton's third law, so self-propelled "cells", chasers and membranes appear from a handful of parameters. Ventrella's "Clusters" is an early version. There is no heredity unless it is added. — [Ventrella Clusters](http://www.ventrella.com/Clusters/)
- **Primer [BK]:** educational YouTube simulations (blob creatures with a few traits, such as speed, size and sense, under food scarcity). They demonstrate selection on a few scalar traits. They are explicitly **not** open-ended: trait space is fixed and low-dimensional. — [Primer YouTube](https://www.youtube.com/@PrimerBlobs)

### Inferences
- The most "alive"-feeling results come from **functional cell-type bodies plus simple evolvable sensor→action mappings** (Life Engine), or **small neural networks plus chemical signalling** (Bibites).
- Both are cheap enough for real time: Life Engine runs in a browser. The Bibites tops out at about 200 agents on a desktop, which is a concern for mobile.
- Flow-Lenia's key move is to **make the rules heritable and local**. Each creature carries its own physics, which allows species interaction in a single world.

### Gaps
- No peer-reviewed analysis of open-endedness exists for The Bibites or The Life Engine; claims are anecdotal or from videos.
- Primer and Particle Life URLs and claims are [BK].

---

## Q3. Indirect vs direct encodings: CPPNs and HyperNEAT, NEAT, L-systems, gene regulatory networks (GRNs), artificial embryogeny. What is the evidence that indirect encodings yield more regular, evolvable, "natural" bodies?

### Takeaway
There is solid peer-reviewed evidence that generative encodings (CPPNs, HyperNEAT, L-systems or grammars, developmental programs) produce more regular, symmetric and modular phenotypes, and outperform direct encodings as problem regularity rises. They underperform on irregular problems.

For a game, a compact developmental genome (a CPPN or L-system-like grammar, plus a few regulatory parameters) gives "natural-looking" bodies and lets mutations make coordinated, large changes.

### Cited Findings
- **Clune, Stanley, Pennock & Ofria (2011)**, IEEE Transactions on Evolutionary Computation 15: HyperNEAT increasingly outperforms direct-encoding controls as problem regularity increases. On irregular problems it loses its advantage, and a hybrid (HybrID) approach can help. [V] — [Clune et al. 2011 PDF](https://jeffclune.com/publications/2011-CluneEtAl-IndirectEncodingAcrossRegularityContinuum-IEEE-TEC.pdf)
- **Cheney, MacCurdy, Clune & Lipson (GECCO 2013, "Unshackling evolution")**: a CPPN-NEAT generative encoding of multi-material voxel soft robots far outperformed a direct encoding. It produced regular patterns of "tissue" and a diverse set of gaits (galloping, crawling, and so on). [V] — [Cheney et al. 2013 PDF](https://jeffclune.com/publications/2013_Softbots_GECCO.pdf); [ACM DL](https://dl.acm.org/doi/10.1145/2463372.2463404)
- **Evolvability signatures of generative encodings** (Tonelli & Mouret line of work): generative encodings increase "evolvability", meaning the diversity of offspring phenotypes. [V] (title and scope) — [arXiv 1410.4985](https://arxiv.org/pdf/1410.4985)
- **Sims (1994):** a recursive directed-graph genotype gives repeated and symmetric limbs from a compact genome. This is an early indirect, grammatical encoding. [V] — [Sims 1994 PDF](https://course.khoury.northeastern.edu/cs5100f12/resources/reading/sims_creatures.pdf)
- **NEAT** (Stanley & Miikkulainen 2002, Evolutionary Computation 10(2)) [BK]:
  - starts from minimal networks;
  - complexifies through add-node and add-link mutations;
  - uses historical markings (innovation numbers) for crossover;
  - uses speciation to protect new structure while it is optimised.
  — [NEAT paper, UT Austin](https://nn.cs.utexas.edu/downloads/papers/stanley.ec02.pdf)
- **CPPNs** (Stanley 2007, Genetic Programming and Evolvable Machines) [BK]: networks of composed functions (sine, Gaussian, sigmoid and so on) queried at coordinates. They produce symmetry (Gaussian), repetition (sine) and repetition with variation. HyperNEAT (Stanley, D'Ambrosio & Gauci 2009, Artificial Life 15(2)) uses CPPNs to paint neural-network connectivity. — [CPPN paper](https://eplex.cs.ucf.edu/papers/stanley_gpem07.pdf)
- **Stanley & Miikkulainen (2003), "A Taxonomy for Artificial Embryogeny"** (Artificial Life 9(2)) [BK]: classifies developmental encodings along five dimensions: cell fate, targeting, heterochrony, canalization and complexification. It argues that development lets a small genome encode a large, regular phenotype. — [Taxonomy PDF](https://nn.cs.utexas.edu/downloads/papers/stanley.alife03.pdf)
- **L-systems** (Lindenmayer 1968; Prusinkiewicz & Lindenmayer, "The Algorithmic Beauty of Plants", 1990) [BK]: parallel string rewriting plus turtle interpretation generates realistic plant architectures from a few rules. Parametric and environmentally sensitive L-systems respond to light and space. The book is free online. — [Algorithmic Botany](http://algorithmicbotany.org/papers/#abop)
- **Framsticks [BK]:** offers direct (f0) and developmental (f4) encodings side by side, which makes empirical comparison possible. — [framsticks.com](https://www.framsticks.com/)

### Inferences
- **Bodies:** use a generative encoding (a CPPN over body-grid coordinates, or a small L-system or grammar) so that symmetric limbs, segments and patterned colouring emerge "for free" and look biological.
- **Brains:** small direct NEAT-style networks are fine for behaviour, since behaviour rules are often irregular. Clune et al. warn that indirect encodings are weaker on irregular problems.
- **Plants and terrain flora:** environmentally sensitive L-systems are the proven route.

### Gaps
- No session-verified primary text for NEAT, CPPN, the embryogeny taxonomy or L-systems (all [BK]).
- The evidence that indirect encodings beat direct ones specifically inside **open-ended ecological worlds**, as opposed to fixed-task benchmarks, is thin. Most comparisons are on fixed tasks.

---

## Q4. Open-ended evolution (OEE) research: why do most ALife worlds plateau, and what conditions keep novelty coming?

### Takeaway
The OEE community has no single definition. It distinguishes several kinds of OEE, and observable hallmarks from hypothesised mechanisms. Bedau's evolutionary activity statistics are the standard test, and very few artificial systems pass: Geb, Pichler's ecosystem and arguably Flow-Lenia.

Soros & Stanley's Chromaria showed empirically that removing any one of four conditions causes stagnation:
1. a nontrivial minimal criterion for reproduction;
2. novelty creating new opportunities to meet that criterion (the environment includes other organisms);
3. individuals decide how and where they interact;
4. potentially unbounded phenotype size and complexity.

The strictness of the minimal criterion must sit in a middle band. Both too strict and too loose lead to stagnation.

### Cited Findings
- **OEE1 workshop report:** Taylor et al., "Open-Ended Evolution: Perspectives from the OEE Workshop in York", Artificial Life 22(3):408–423, 2016, DOI 10.1162/ARTL_a_00210, open access. Its main conclusions:
  - there is more than one interesting and important kind of OEE;
  - researchers should separate observable hallmarks of OEE from the hypothesised mechanisms behind them.
  [V] — [Keele repository / DOI](https://doi.org/10.1162/artl_a_00210); [OEE1 report PDF](http://workshops.alife.org/oee1/oee1-ws-report-submitted.pdf); [Monash record](https://research.monash.edu/en/publications/open-ended-evolution-perspectives-from-the-oee-workshop-in-york/)
- **Bedau, Snyder & Packard (1998)** classify long-term evolutionary dynamics into three classes:
  - Class 1: no adaptive evolutionary activity;
  - Class 2: bounded activity;
  - Class 3: unbounded activity.
  [V] — [Channon Geb paper](https://www.researchgate.net/publication/228871296_Improving_and_still_passing_the_ALife_test_Component-normalised_activity_statistics_classify_evolution_in_Geb_as_unbounded)
- **Who passes:** Geb was the first ALife system classified as Class 3. Pichler's computational ecosystem is reported as the only other. The fossil record (taxonomic families) is also classified as unbounded. [V] — [Channon](https://www.researchgate.net/publication/228871296_Improving_and_still_passing_the_ALife_test_Component-normalised_activity_statistics_classify_evolution_in_Geb_as_unbounded); [Pichler/Springer: "Unbounded evolutionary dynamics in a system of agents that actively process and transform their environment"](https://link.springer.com/article/10.1007/s10710-006-9009-3)
- **Background on the activity statistics [BK]:** Bedau et al.'s comparisons found that Echo and similar systems showed bounded (Class 2) activity, whereas the biosphere showed unbounded activity. This is the origin of the claim that "artificial systems fail the test". The search tool flagged that this general claim was not confirmed in the snippets it saw.
- **Telling note:** Pichler's system title emphasises **agents that actively process and transform their environment**. This is the niche-construction mechanism. [V] (title) — [Springer](https://link.springer.com/article/10.1007/s10710-006-9009-3)
- **Limits of the activity statistics:** the 2024 OEE special-issue editorial says they could be improved by distinguishing the type of evolution (for example, "tall" vs "wide"). [V] — [2024 OEE special issue editorial](https://dx.doi.org/10.1162/artl_e_00445)
- **Soros & Stanley (ALIFE 14, 2014), Chromaria:** "Identifying Necessary Conditions for Open-Ended Evolution through the Artificial Life World of Chromaria" hypothesises four necessary conditions and shows that Chromaria stagnates when any one of them is not met. It won Best Poster. [V] — [Semantic Scholar](https://www.semanticscholar.org/paper/Identifying-Necessary-Conditions-for-Open-Ended-the-Soros-Stanley/4671423a1b65f3e35dce603f8746e72ae31193dc); [UCF STARS](https://stars.library.ucf.edu/scopus2010/9117); [PDF](https://pdfs.semanticscholar.org/4671/423a1b65f3e35dce603f8746e72ae31193dc.pdf)
  - **Condition 1 [V]:** individuals must meet a nontrivial minimal criterion (MC) before reproducing. — [OEE4 Soros paper](http://workshops.alife.org/oee4/papers/soros-oee4-camera-ready.pdf); [Soros, Cheney & Stanley 2016](https://www.uvm.edu/neurobotics/pubs/pdf/2016_SorosCheneyStanley_HowTheStrictnessOfTheMinimalCriterionImpactsOpenEndedEvolution_ALIFE.pdf)
  - **Condition 3 [V]:** individuals should be responsible for decisions about how and where they interact with the world. — same sources
  - **Conditions 2 and 4 [BK]:** (2) the evolution of new individuals should create novel opportunities for satisfying the MC; (4) the potential size and complexity of individuals' phenotypes should, in principle, be unbounded. These are the researcher's recollection of the paper. Verify against the PDF.
  - **Chromaria design [BK]:** "Chromarians" are CPPN-encoded coloured, plant-like bodies that move around and must find a place where their own colours match the ground colour they "plant" on (the MC). Planted individuals become part of the world's ground, so organisms *are* the environment for later organisms.
- **Soros, Cheney & Stanley (ALIFE 2016):** the strictness of the minimal criterion can decide between complete stagnation (at both extreme strictness and complete relaxation) and orderly divergence. [V] — [UVM PDF](https://www.uvm.edu/neurobotics/pubs/pdf/2016_SorosCheneyStanley_HowTheStrictnessOfTheMinimalCriterionImpactsOpenEndedEvolution_ALIFE.pdf)
- **Minimal Criterion Coevolution** (Brant & Stanley, GECCO 2017): coevolves mazes and maze-solvers, each needing only to meet an MC relative to the other population. The result is open-ended divergence without an objective. [V] (title) — [GECCO 2017 proceedings PDF](http://www.cmap.polytechnique.fr/~nikolaus.hansen/proceedings/2017/GECCO/proceedings/proceedings_files/pap140s3-file1.pdf)
- **POET** (Wang, Lehman, Clune & Stanley 2019): co-generates environments and agents, transferring agents between environments as stepping stones. It produces increasingly complex terrain challenges. [V] (title) — [POET arXiv](https://arxiv.org/html/1901.01753.pdf)
- **Swarm Chemistry II** (Sayama, 2018): analysed long-term OEE through automated object harvesting. It is an example of measuring OEE in particle systems. [V] (title) — [arXiv 1804.03304](https://arxiv.org/pdf/1804.03304)
- **Banzhaf et al. 2016**, "Defining and simulating open-ended novelty: requirements, guidelines, and challenges" (Theory in Biosciences) [BK]: distinguishes three kinds of novelty:
  - **variation**: a new value within an existing model;
  - **innovation**: a new element that changes the model's state space;
  - **emergence**: a change in the model's meta-level, i.e. new kinds of entities or interactions.
  Most ALife produces only variation. — [Springer pointer](https://link.springer.com/article/10.1007/s12064-016-0229-7)
- **Packard et al. 2019**, "An Overview of Open-Ended Evolution: Editorial Introduction to the Open-Ended Evolution II Special Issue" (Artificial Life 25(2)) [BK]: surveys mechanisms such as ecological interactions, niche construction, major transitions and evolvability. It frames OEE as the ongoing generation of novelty with no fixed endpoint. — [MIT Press DOI](https://doi.org/10.1162/artl_a_00291)
- **Speciation-based model (2026 arXiv):** a recent speciation simulation reports "partly" passing open-endedness tests and finds the evolutionary activity statistics a good proxy. [V] (title and snippet) — [arXiv 2603.01701](https://arxiv.org/html/2603.01701v1)

### Inferences
Why worlds plateau, synthesising across sources:
- **Fixed, low-dimensional phenotype space.** Primer-style traits, and Life Engine's fixed set of cell types (though spatial combinations are unbounded), give room only for variation, not innovation.
- **Single scalar pressure.** Tierra's CPU time and Sims' task score converge to an optimum.
- **No niche construction.** If organisms cannot change the world that selects them, the fitness landscape is static.
- **Minimal criterion too loose or too strict.** Soros 2016 shows both extremes stagnate.
- **Hard-coded behaviour primitives** cap how far evolution can go. For example, the Bibites "herding" node is a built-in primitive that evolution only wires up.

What keeps novelty coming:
- coevolution and biotic interactions (Tierra, Geb, minimal criterion coevolution);
- organisms that become or transform the environment (Chromaria planting, Pichler);
- localised, heritable "physics" or rule parameters (Flow-Lenia);
- open-ended genotype size;
- endogenous selection: reproduce if you gather enough energy, rather than "highest score wins".

### Gaps
- Full text of Soros & Stanley 2014 (exact wording of conditions 2 and 4, population sizes, run lengths) was not fetched; the santafe.edu PDF was rate-limited.
- Banzhaf 2016 and Packard 2019 were not session-verified.
- No consensus quantitative definition of OEE exists (the OEE1 report says so explicitly).

---

## Q5. Quality-diversity algorithms (novelty search, MAP-Elites) and Picbreeder: what do they say about diversity, stepping stones and objectives?

### Takeaway
Objective-driven search greedily discards stepping stones whose value only shows later.
- Novelty search, which rewards behavioural difference, beats objective search on deceptive problems.
- MAP-Elites keeps the best individual in each cell of a behaviour-feature grid and produces more diverse, higher-performing stepping stones.
- Picbreeder showed that images discovered through open-ended human exploration (skull, butterfly) cannot be re-evolved by the same algorithm when the image is set as an explicit objective.

### Cited Findings
- **Gaier, Asteroth & Mouret (GECCO 2019):** objective-based search, by greedily following the path of greatest fitness improvement, "overlooks and discards stepping stones which might be critical to solving the problem". [V] — [ResearchGate](https://www.researchgate.net/publication/334381895_Are_quality_diversity_algorithms_better_at_generating_stepping_stones_than_objective-based_search)
- **Picbreeder:** human discoveries such as the Skull and Butterfly could not be rediscovered by NEAT when the target image was the explicit objective (Woolley & Stanley 2011). The stepping stones to an image often do not resemble it. [V] — [Frontiers in Robotics & AI 2021](https://www.frontiersin.org/articles/10.3389/frobt.2021.639173/full); [Picbreeder stepping-stones figure](https://www.researchgate.net/figure/The-Stepping-Stones-Problem-A-Example-of-a-family-tree-in-Picbreeder-evolved-with_fig1_347624463)
- **MAP-Elites** splits behaviour or feature space into bins and keeps the elite of each bin. A 2021 modular-robotics study found that MAP-Elites produced more diverse and higher-performing stepping stones than objective-based baselines. [V] — [Frontiers 2021](https://www.frontiersin.org/articles/10.3389/frobt.2021.639173/full); [MAP-Elites for modular robots](https://arxiv.org/pdf/2012.04375); [Mouret QD slides](https://rl-vs.github.io/rlvs2021/class-material/evolutionary/light-virtual_school_qd.pdf)
- **Combining novelty search with interactive evolution** helps users explore stepping stones (Woolley & Stanley, "Exploring Promising Stepping Stones by Combining Novelty Search with Interactive Evolution"). [V] (title) — [ResearchGate](https://www.researchgate.net/publication/230569594_Exploring_Promising_Stepping_Stones_by_Combining_Novelty_Search_withInteractive_Evolution)
- **Novelty search** (Lehman & Stanley, ALIFE 2008; "Abandoning Objectives", Evolutionary Computation 19(2) 2011) [BK]: in deceptive mazes, a search that rewards only behavioural novelty (final position, compared with an archive using k-nearest-neighbour distance) reached the goal far more often than fitness-based search. — [Lehman & Stanley 2011 PDF](https://eplex.cs.ucf.edu/papers/lehman_ecj11.pdf)
- **MAP-Elites origin [BK]:** Mouret & Clune, "Illuminating search spaces by mapping elites" (arXiv 1504.04909, 2015). Cully et al. (Nature 2015) used a MAP-Elites behaviour map to let a damaged robot adapt within about 2 minutes. — [arXiv 1504.04909](https://arxiv.org/abs/1504.04909)
- **Innovation Engines** (Nguyen, Yosinski & Clune) combine QD with deep-network evaluators to automate "interestingness". [V] (title) — [ResearchGate](https://www.researchgate.net/publication/304707177_Understanding_Innovation_Engines_Automated_Creativity_and_Improved_Stochastic_Optimization_via_Deep_Learning)

### Inferences
- In a game, **player goals act as objectives** and are likely to collapse diversity if they directly set fitness. Player influence should instead create **niches**: new terrain, climates, food types, hazards. That makes the world a MAP-Elites-like grid of habitats, with each region keeping its own elite lineage.
- A "museum" or "gallery" of distinct lineages (an archive) preserves stepping stones that the live population would lose. This is Picbreeder's branching from others' discoveries, and novelty search's archive.

### Gaps
- The Lehman & Stanley maze numbers, Woolley & Stanley 2011, and the Mouret & Clune original were not session-verified.

---

## Q6. Practical requirements: population sizes, generations and compute; what ran in real time on modest hardware?

### Takeaway
Rigorous results took thousands of individuals over thousands to tens of thousands of generations, often on clusters (Avida, Sims on a CM-5). Real-time consumer simulators run hundreds to a few thousand agents:
- The Life Engine: a grid cellular automaton in a browser;
- The Bibites: about 200 agents before frame drops on desktop;
- ALIEN: millions of particles, but only on a high-end NVIDIA GPU.

A mobile game must make each agent cheap (grid or cell bodies, tiny networks) and rely on time acceleration and offline or background simulation.

### Cited Findings
- **Sims:** a population of several hundred, on a Connection Machine CM-5 supercomputer. [V] — [karlsims.com](https://karlsims.com/evolved-virtual-creatures.html)
  - [BK]: about 300 individuals, 50–100 generations, about 3 hours on 32 processors per run.
- **Avida, Lenski 2003 [BK]:**
  - about 3,600-organism populations;
  - 50 replicate populations per treatment;
  - runs of about 15,000+ updates (thousands of generations);
  - EQU appeared at step 111 on the case lineage's line of descent [V].
  — [Lenski lab](https://lenski.mmg.msu.edu/papers/nature2003/index.html)
- **Tierra:** the ancestor filled the soup within minutes on early-1990s hardware. Parasites appeared within a few million instructions. [V]/[BK] — [Kelly ch.15](https://tomray.me/pubs/news/LocalCopy/OutOfControl15.html)
- **The Life Engine** runs in a browser as JavaScript on a grid. [V] — [GitHub](https://github.com/MaxRobinsonTheGreat/LifeEngine)
- **The Bibites:** players report trouble above about 200 bibites without frame drops. [COMMUNITY] — [itch.io comments](https://thebibites.itch.io/the-bibites/comments?before=142)
- **ALIEN:** millions of particles in real time, but CUDA (NVIDIA) only. [V] — [ALIEN GitHub](https://github.com/chrxh/alien)
- **Flow-Lenia** is implemented for GPU (JAX) in the papers. [BK] — [arXiv 2506.08569](https://arxiv.org/pdf/2506.08569)
- **Cheney soft robots** required large numbers of physics evaluations on clusters. [BK] — [Cheney 2013](https://jeffclune.com/publications/2013_Softbots_GECCO.pdf)

### Inferences
- **Generation turnover is the scarce resource.** In real time, a player watching for 20 minutes at about 1 generation per 30–60 s sees only about 20–40 generations. That is far below the thousands Avida needed for complex traits.
- The game must therefore:
  - run accelerated or background simulation (including while the app is closed, simulated at coarse resolution);
  - use short lifespans;
  - use a bigger mutation step via the generative encoding.

### Gaps
- Exact compute budgets for Polyworld, Geb and Chromaria runs were not found this session.
- No published benchmark exists for any of these simulators on mobile hardware.

---

## Q7. Design lessons for a real-time, mobile, player-shapes-environment evolution game (Clade)

### Takeaway
Combine the following, so that evolution has endless "somewheres" to go:
- endogenous selection: reproduce on enough energy, with no global score;
- organisms that interact and that transform the environment;
- a generative body encoding over functional cell types;
- player tools that **create and reshape niches** rather than set objectives;
- an archive of stepping-stone lineages.

### Cited Findings: the 14 design lessons

1. **Use endogenous selection through a minimal criterion, not a fitness score.** Organisms reproduce once they have gathered enough energy (as in Life Engine: food equal to cell count). Tune that threshold to a middle band, because both too strict and too loose stagnate. — [LifeEngine](https://github.com/MaxRobinsonTheGreat/LifeEngine); [Soros, Cheney & Stanley 2016](https://www.uvm.edu/neurobotics/pubs/pdf/2016_SorosCheneyStanley_HowTheStrictnessOfTheMinimalCriterionImpactsOpenEndedEvolution_ALIFE.pdf)
2. **Make other organisms the main environment.** Predation, parasitism and competition for space drove Tierra's parasites and hyperparasites and Geb's unbounded activity. Include killer, armor and parasite-like interactions from day one. — [Kelly/Ray](https://tomray.me/pubs/news/LocalCopy/OutOfControl15.html); [Channon Geb](https://www.researchgate.net/publication/228871296_Improving_and_still_passing_the_ALife_test_Component-normalised_activity_statistics_classify_evolution_in_Geb_as_unbounded)
3. **Let organisms build or modify the world (niche construction).** Examples: dead bodies become food; "producer" cells seed food; planted organisms become terrain (Chromaria). The only other system classified as unbounded is one where agents "actively process and transform their environment". — [Pichler/Springer](https://link.springer.com/article/10.1007/s10710-006-9009-3); [Soros & Stanley 2014](https://www.semanticscholar.org/paper/Identifying-Necessary-Conditions-for-Open-Ended-the-Soros-Stanley/4671423a1b65f3e35dce603f8746e72ae31193dc)
4. **The player should shape niches, not fitness.** Treat terraforming, climate, food types and hazards as new "bins" of a MAP-Elites-like world. Never directly reward "the creature the player wants": Picbreeder shows explicit objectives block discovery. — [Frontiers 2021 (Picbreeder, MAP-Elites)](https://www.frontiersin.org/articles/10.3389/frobt.2021.639173/full); [Gaier et al. 2019](https://www.researchgate.net/publication/334381895_Are_quality_diversity_algorithms_better_at_generating_stepping_stones_than_objective-based_search)
5. **Encode bodies generatively.** A CPPN over grid coordinates, or a small grammar or L-system with recursion, gives symmetry, segmentation and repetition for free, and organisms look "natural". Generative encodings beat direct ones on regular problems and on voxel-creature locomotion. — [Clune et al. 2011](https://jeffclune.com/publications/2011-CluneEtAl-IndirectEncodingAcrossRegularityContinuum-IEEE-TEC.pdf); [Cheney et al. 2013](https://jeffclune.com/publications/2013_Softbots_GECCO.pdf); [Sims 1994](https://course.khoury.northeastern.edu/cs5100f12/resources/reading/sims_creatures.pdf)
6. **Keep brains small and directly encoded, with complexification.** Start with near-empty networks and add nodes and links by mutation (NEAT-style). Behaviour rules are often irregular, where indirect encodings lose their edge. — [Clune et al. 2011](https://jeffclune.com/publications/2011-CluneEtAl-IndirectEncodingAcrossRegularityContinuum-IEEE-TEC.pdf); NEAT [BK]: [Stanley & Miikkulainen 2002](https://nn.cs.utexas.edu/downloads/papers/stanley.ec02.pdf)
7. **Prefer functional cell types to scalar traits.** Life Engine's mouth, producer, mover, killer, armor and eye cells give a combinatorial, unbounded spatial phenotype from six primitives. Primer-style scalar traits only give variation, not innovation. — [LifeEngine](https://github.com/MaxRobinsonTheGreat/LifeEngine); Banzhaf 2016 [BK]: [Springer](https://link.springer.com/article/10.1007/s12064-016-0229-7)
8. **Allow genome and body size to grow without a hard cap** (Chromaria condition 4). Use energy costs (bigger bodies need more food, as in Life Engine where food needed equals cell count) as the soft limit rather than a hard cap. — [LifeEngine](https://github.com/MaxRobinsonTheGreat/LifeEngine); Chromaria condition 4 [BK]
9. **Let organisms decide where and how to interact.** Use sensors and movement, not random placement only (Chromaria condition 3). Life Engine's eye and mover brains are the minimal version. — [Soros OEE4](http://workshops.alife.org/oee4/papers/soros-oee4-camera-ready.pdf); [LifeEngine](https://github.com/MaxRobinsonTheGreat/LifeEngine)
10. **Reward partial functions so stepping stones survive.** Graded payoffs (for example, partial nutrition from crude digestion and crude camouflage) are what let Avida reach EQU. Tolerate slightly deleterious mutations, for instance with a moderate population and some drift. — [Lenski lab](https://lenski.mmg.msu.edu/papers/nature2003/index.html); [Zaman et al./PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4267771); [Barton & Zuidema](https://staff.fnwi.uva.nl/w.zuidema/papers/barton03zuidema.pdf)
11. **Keep an archive or "fossil record" of distinct lineages and let the player re-seed from it.** This works like a novelty-search archive or Picbreeder branching, and preserves stepping stones the live population loses. — [Frontiers 2021](https://www.frontiersin.org/articles/10.3389/frobt.2021.639173/full); [Woolley & Stanley interactive + novelty](https://www.researchgate.net/publication/230569594_Exploring_Promising_Stepping_Stones_by_Combining_Novelty_Search_withInteractive_Evolution)
12. **Use spatial structure, local and heritable rules, and protected niches** to keep species from being swamped. Examples: Flow-Lenia's localised parameters that allow coexisting species; NEAT-style speciation. — [Flow-Lenia](https://arxiv.org/abs/2212.07906); [Flow-Lenia 2025](https://arxiv.org/pdf/2506.08569)
13. **Budget for generations.** Real-time evolution on mobile needs cheap agents and fast turnover:
    - discrete grid or cell bodies rather than full physics (Sims needed a CM-5; ALIEN needs CUDA; Bibites lags above about 200 agents);
    - background or offline fast-forward simulation.
    — [karlsims.com](https://karlsims.com/evolved-virtual-creatures.html); [ALIEN](https://github.com/chrxh/alien); [Bibites comments](https://thebibites.itch.io/the-bibites/comments?before=142)
14. **Measure novelty in-game with evolutionary activity statistics** (component counts weighted by persistence). Use them to detect plateaus and trigger environmental events or prompt the player, rather than guessing. — [Channon Geb](https://www.researchgate.net/publication/228871296_Improving_and_still_passing_the_ALife_test_Component-normalised_activity_statistics_classify_evolution_in_Geb_as_unbounded); [OEE1 report](http://workshops.alife.org/oee1/oee1-ws-report-submitted.pdf); [2024 OEE editorial](https://dx.doi.org/10.1162/artl_e_00445)
15. **Expect and design around exploits.** Digital evolution routinely finds bugs and loopholes in physics and scoring. Keep rules simple and conservative (energy and mass conservation, as in Flow-Lenia) so exploits stay "in-world" and interesting. — [Lehman et al., Surprising Creativity](https://arxiv.org/pdf/1803.03453); [Flow-Lenia](https://arxiv.org/abs/2212.07906)

### Inferences
- The highest-leverage combination for Clade is likely: Life Engine-style functional cell bodies, generated by a compact generative genome, plus small NEAT brains, plus conservation of energy and mass, plus player terraforming that creates niches, plus a lineage archive.
- Hard-coded behaviour primitives (such as the Bibites herding node) are a tempting shortcut for "visible" behaviour. They cap novelty, so keep them minimal.

### Gaps
- No published system combines a mobile-scale real-time simulation with rigorous OEE evaluation, so the lessons above are extrapolations from separate lines of work.
- Whether player-driven environmental change, as opposed to automatic generation in POET or minimal criterion coevolution, sustains novelty is untested in the literature found.
