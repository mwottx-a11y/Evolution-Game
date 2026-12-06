# Macroevolution and Evolutionary Ecology: Patterns a Single-Cell-to-Ecosystem Simulation Should Produce on Its Own

Scope note: these notes cover large-scale patterns (radiations, convergence, major transitions, land colonisation, coevolution, tempo/mode, extinction, ecogeographic rules) and their mechanisms. Each section ends with "Sim rule" lines: the lower-level rules a simulation would need for that pattern to emerge without being scripted. Status tags: **[SETTLED]** = broad consensus; **[CONTESTED]** = active, unresolved debate; **[PARTLY]** = core is accepted but key details (numbers, mechanism, generality) are disputed.

Source caveat: most sources were read at abstract, press-release or excerpt level through search, not full text. Figures are as reported in those abstracts.

---

## 1. Adaptive radiation and ecological opportunity

### Takeaway
Radiations are reliably triggered by ecological opportunity: newly empty or newly created habitat (young lakes, volcanic islands), removal of incumbents (post-mass-extinction), and sometimes a key innovation. The textbook "early burst" signature (fast divergence at first, then slowing) is **rarer in comparative data than theory predicts** [CONTESTED]. Radiations can be astonishingly fast when standing genetic variation (often from hybridisation) is already present.

### Cited Findings
- **Lake Victoria cichlids (speed):** the Lake Victoria Region Superflock has >700 species, all evolved in the last ~150,000 years; an older hybridisation between divergent lineages supplied the genetic variation later sorted into new species [SETTLED that hybrid variation contributed; exact weight debated] — [Meier et al. 2017, Nat Commun (PMC)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5309898/)
- About 500 species formed in Lake Victoria itself; the lake refilled ~16,000 years ago, and three swamp-dwelling cichlid populations merged genes to found the radiation — [Sanger Institute news](https://sanger.ac.uk/news_item/explosion-in-fish-biodiversity-due-to-genetic-recycling)
- 2023 Science follow-up: one lineage radiated in every lake of the region; the largest radiation happened in a lake <16,000 years old, starting when several refugial populations of older hybrid descent met and fused in the newly forming lake ("cycles of fusion and fission") — [PubMed 37769075](https://pubmed.ncbi.nlm.nih.gov/37769075/)
- One copy of the 2017 paper says "4700 species"; the published abstract says >700, so 4700 is a transcription error — [core.ac.uk copy](https://core.ac.uk/download/237712839.pdf) vs [Cambridge repository](https://www.repository.cam.ac.uk/handle/1810/299345)
- **Anolis lizards (repeated ecomorphs):** ecomorphs (crown giant, trunk-crown, trunk, trunk-ground, twig, grass-bush) evolved independently on each Greater Antillean island [SETTLED] — [Losos et al. 1998, Science](https://www-archiv.fdm.uni-hamburg.de/b-online/ibc99/wustl/faculty/losos/science98-2.html); [Anolis ecomorphs overview](https://wikipedia.com/wiki/Anolis_ecomorphs)
- Mahler et al. 2013 (Science 341:292) measured 100 of the 119 Greater Antillean anole species and found "exceptional convergence on the macroevolutionary landscape"; Mahler: "There's a substantial and undeniable element of repeatability" — [UMass Boston ScholarWorks](https://scholarworks.umb.edu/biology_faculty_pubs/6); [National Geographic](https://www.nationalgeographic.com/science/article/lookalike-lizards-and-the-predictability-of-evolution)
- **Hawaiian silverswords:** derived from a single immigrant, a North American tarweed; maximum crown age 5.2 ± 0.8 Ma (Baldwin & Sanderson 1998); ~28-34 species depending on source — [National Academies, Evolution in Hawaii](https://nap.nationalacademies.org/read/10865/chapter/8); [Baldwin & Sanderson 1998 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC21350); preprint re-dating colonisation ~5.1 Ma with surviving lineages ~3.5 Ma: [Landis et al. 2018 bioRxiv](https://www.biorxiv.org/content/early/2018/04/17/301887.full.pdf+html)
- **Post-K-Pg mammals:** before the extinction, mammals ranged from ~3-5 g to ~10-15 kg; after it, maximum body size at ordinal level rose near-exponentially, then levelled off on each continent after ~40 Ma. The authors attribute the rise mainly to filling vacated ecological niches, with temperature and land area capping maximum size — [Smith et al. 2010, Science 330:1216 (PDF)](https://spot.colorado.edu/~mccainc/PDFs/Smith%20et%20al.%202010.pdf); [USU Digital Commons](https://digitalcommons.usu.edu/biology_facpub/317)
- Mammal diversity "exploded immediately after dinosaur extinction" (UCL, 2015), but evidence for changed evolutionary parameters exactly at the K-Pg boundary is mixed [CONTESTED] — [UCL news](https://www.ucl.ac.uk/news/2015/dec/mammal-diversity-exploded-immediately-after-dinosaur-extinction); [PMC4936024](https://pmc.ncbi.nlm.nih.gov/articles/PMC4936024)
- **Early-burst model:** Harmon et al. 2010 (Evolution 64:2385) tested early burst against random-walk and single-peak (OU) models for body size/shape across many animal clades and found early bursts are **rare**. The dominant pattern was continual constraint through time, and net rates varied inversely with clade age [CONTESTED: a later paper says this may partly reflect imprecise definitions of "early burst"] — [Harmon et al. 2010 PDF](https://lukejharmon.github.io/assets/harmonetal_2010_earlyBurst.pdf); [UMN experts entry](https://experts.umn.edu/en/publications/early-bursts-of-body-size-and-shape-evolution-are-rare-in-compara/); [PMC4011673](https://pmc.ncbi.nlm.nih.gov/articles/PMC4011673)

### Inferences
- Triggers fall into three classes a simulation can produce: (a) **new space** (a lake fills, an island emerges), (b) **vacated space** (incumbents die), (c) **new capability** (a key innovation unlocks an unused resource). All three amount to unused resources plus a lineage able to reach them.
- Cichlids show speed depends on **standing variation** and **gene flow between diverging groups**, not only on new mutation. A sim using only point mutation in asexual lineages will radiate more slowly than real lakes do.
- Because early bursts are rare in real comparative data, a sim should not force rate decline. If the radiation fills niches and then slows only because niches are full (diversity-dependence), that is a legitimate emergent outcome. Never hard-code it.

### Sim rules
- **Radiation:** finite, spatially distinct resource niches; heritable traits that map to resource-use efficiency; a speciation rule (e.g. reproductive isolation by genetic distance or assortative mating); and occasional events that open or empty habitat. Radiation should then emerge from competitive release.
- **Repeated ecomorphs (Anolis-like):** isolated patches (islands) with the *same* set of microhabitats and a trait-to-performance mapping with a few strong optima. Independent lineages then converge without scripting.
- **Fast lake radiations:** recombination or hybridisation between populations, so that old variation can be re-sorted.

### Gaps
- Did not retrieve the full Mahler 2013 statistics or full early-burst follow-up literature (e.g. whether early bursts show up better in fossil than in phylogenetic data).
- No source retrieved on key innovations as a trigger with quantified diversification-rate effects (e.g. nectar spurs, pharyngeal jaws).

---

## 2. Convergent evolution versus contingency

### Takeaway
Both are real, and which wins depends on scale [PARTLY]. Convergence is common for functional solutions with strong physical optima (eyes, crab-shapes, C4, multicellularity, ecomorphs). Contingency dominates for *which* lineage hits a solution and *when*, especially for innovations that need several prior "potentiating" steps (Lenski's citrate). For a sim: common, physically constrained solutions should recur across runs; multi-step innovations should be rare and timing-variable.

### Cited Findings
- **Lenski/Blount replay:** 12 identical E. coli populations founded in 1988; none evolved aerobic citrate use (Cit+) for >30,000 generations despite testing billions of mutations. In replays from frozen samples, Cit+ re-evolved only from clones sampled after ~20,000 generations, implying an earlier "potentiating" mutation [SETTLED that history mattered] — [Blount, Borland & Lenski 2008, PNAS (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2430337); [PDF](https://lenski.mmg.msu.edu/lenski/pdf/2008,%20PNAS,%20Blount%20et%20al.pdf)
- 2012 genomic follow-up: clades varied in propensity to evolve Cit+, and multiple potentiating mutations arose — [Blount et al. 2012 (PMC3461117)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3461117)
- Identity of the potentiating mutation(s) remains unresolved: Quandt et al. found mutations necessary for the stronger Cit++ phenotype but not the original potentiator [CONTESTED mechanism] — [PMC5918244](https://pmc.ncbi.nlm.nih.gov/articles/PMC5918244)
- **Anolis** as a natural replay of Gould's tape: substantial repeatability across islands (see section 1) — [National Geographic](https://www.nationalgeographic.com/science/article/lookalike-lizards-and-the-predictability-of-evolution)
- **Carcinisation:** the crab body plan evolved independently at least five times across Brachyura (true crabs) and Anomura (porcelain crabs, hairy stone crabs, king crabs), with some reversals ("decarcinisation"). Causes are hypothesised, not tested (e.g. tucked tail reduces exposed flesh) [SETTLED count ≥5; CONTESTED cause] — [Wolfe, Luque & Bracken-Grissom 2021, BioEssays (EurekAlert)](https://www.eurekalert.org/news-releases/509499); [Scientific American](https://www.scientificamerican.com/article/why-do-animals-keep-evolving-into-crabs/)
- **Eyes:** Salvini-Plawen & Mayr (1977) concluded basic eyes arose independently at least 40 and possibly 65 times. The count depends on the definition of "independent" and is challenged by shared deep genetics (Pax6), though Mayr maintained the organs themselves arose independently [PARTLY] — [Britannica](https://www.britannica.com/science/photoreception/Evolution-of-eyes); [Evo Edu Outreach 2008](https://link.springer.com/article/10.1007/s12052-008-0077-0)
- **Multicellularity:** at least 25 independent lineages under a broad (cell-aggregation) definition (Grosberg & Strathmann 2007), including bacteria, archaea and several deep eukaryote lineages; ~10 eukaryotic origins under stricter definitions requiring cell-to-cell interconnection and communication; overall range commonly given as 13-25 [PARTLY: count is definition-dependent] — [Frontiers Ecol Evol 2021](https://www.frontiersin.org/articles/10.3389/fevo.2021.730714/full); [Grosberg & Strathmann PDF](https://evo.dbio.uevora.pt/The_origins_of_multicellular_organisms.pdf); [PMC4103886](https://pmc.ncbi.nlm.nih.gov/articles/PMC4103886)
- **C4 photosynthesis:** 62 recognisable lineages (36 eudicot, 26 monocot, including ≥18 grass and 6 sedge lineages); later papers usually say "at least 60" independent origins [SETTLED as many origins; exact count debated] — [Sage, Christin & Edwards 2011, J Exp Bot](https://academic.oup.com/jxb/article/62/9/3155/474202); [PDF](https://www.brown.edu/Research/Edwards_Lab/reprints/sage_etal_2011jexb.pdf)

### Inferences
- Rough rule for what a sim should produce **repeatedly**: low-step solutions with strong physical payoffs (light sensing, aggregation, protective shapes, efficiency tweaks under specific conditions such as low CO2/high heat for C4).
- What it should produce **rarely**: innovations needing several neutral or weakly selected prior changes (citrate-like), and especially merger-type transitions (eukaryogenesis happened once; see section 3).
- The "replay" test is itself a good validation metric: run many seeds from the same start; measure how often each trait or body-plan class appears and how variable its timing is.

### Sim rules
- **Convergence** needs a genotype-to-phenotype map that is many-to-one, plus physics or ecology that rewards a small number of optima (e.g. drag, light capture, predator-handling time).
- **Contingency** needs epistasis: some traits only become reachable or beneficial after other neutral or mildly beneficial changes are in place. It also needs genetic drift so that those potentiating changes are not guaranteed.
- **Reversals** (decarcinisation) need no lock-in; traits must be losable when selection relaxes.

### Gaps
- No quantitative "convergence frequency vs. step count" relation found in the literature.
- Did not retrieve Conway Morris's or Gould's own texts; framing of the debate rests on secondary sources.

---

## 3. Major evolutionary transitions

### Takeaway
Transitions in individuality (cells to eukaryotes, single cells to multicellular bodies) happen through cooperation plus suppression of conflict, and their frequency varies enormously. Eukaryogenesis (archaeal host + alphaproteobacterial endosymbiont) happened essentially once and its timing and order are contested. Simple multicellularity is easy, repeatable in the lab within weeks and arises in response to predation or settling selection. Complex multicellularity is rarer.

### Cited Findings
- **Eukaryogenesis:** Asgard archaea are the closest known archaeal relatives of eukaryotes and encode homologues of many eukaryotic signature proteins (cytoskeleton, membrane remodelling) [SETTLED as closest relatives] — [eLife 2022, "Endosymbiotic selective pressure at the origin of eukaryotic cell biology"](https://elifesciences.org/articles/81033); [Dominant contribution of Asgard archaea (PMC12338589)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12338589/)
- No primary amitochondrial eukaryotes are known, so the last eukaryotic common ancestor (LECA) almost certainly had mitochondria; "mito-late" vs "mito-early" models disagree mainly on how complex the archaeal host was before the endosymbiosis [CONTESTED order] — [PMC9648965](https://pmc.ncbi.nlm.nih.gov/articles/PMC9648965)
- Gene-duplication timing: duplications in cytoskeletal and membrane-trafficking families were among the earliest events; most other families expanded after mitochondrial acquisition (Vosseberg et al. 2020) — [Nature Ecol Evol PDF](https://www.nature.com/articles/s41559-020-01320-z.pdf)
- Redox context: mitochondria-bearing eukaryotes date to between the Great Oxidation Event and the Neoproterozoic oxygenation, during pervasive deep-sea anoxia and variable surface oxygen — [Mills et al. 2022](https://historical-geobiology.stanford.edu/sites/g/files/sbiybj25131/files/media/file/mills_2022_eukaryogenesis_and_oxygen_earth_0.pdf)
- **Snowflake yeast (Ratcliff):** selecting for fast settling produced snowflake-shaped multicellular clusters in all 10 replicate populations within ~60 days (~60 generations) — [Scientific American](https://www.scientificamerican.com/article/test-tube-yeast-evolve/); [Evo Edu Outreach 2015](https://link.springer.com/10.1186/s12052-015-0041-8)
- **Predation-driven multicellularity:** Herron et al. 2019 evolved simple multicellularity de novo in *Chlamydomonas reinhardtii* under predation, and the multicellular forms resisted predators. Kirk's earlier "predation threshold" hypothesis proposed predation as the driver in volvocine algae — [Herron et al. 2019, Sci Rep](https://link.springer.com/article/10.1038/s41598-019-39558-8); [bioRxiv](https://www.biorxiv.org/content/10.1101/247361v1.full.pdf+html)
- **Volvocine timeline:** the three main multicellular volvocine lineages were established by ~200 Ma (95% interval 179-222 Ma), i.e. Triassic, much older than earlier single-gene estimates; other reviews cite ~240 Ma — [Herron et al. 2009, PNAS (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2651347); [PDF](https://eeb.arizona.edu/sites/default/files/2022-11/Triassic%20origin%20PNAS%2009.pdf)
- Ratcliff's snowflake yeast fails one criterion of full multicellularity (indivisibility), so lab results show the first step, not complex multicellularity — [National Geographic](https://www.nationalgeographic.com/science/article/how-i-became-we-which-became-i-again)

### Inferences
- Two very different difficulty classes: **merger transitions** (endosymbiosis: once in ~4 Gyr) and **"staying together" transitions** (multicellularity: dozens of times; reachable in weeks under the right selection). A sim should make merger transitions rare and staying-together transitions common.
- Conditions favouring multicellularity that a sim can represent: predation (size refuge), settling or position benefits, and division of labour. Oxygen is a candidate enabler of large complex bodies, but I found no direct quantitative source in this round.

### Sim rules
- **Multicellularity** needs: incomplete separation after division (a heritable "stickiness" trait), a size-dependent benefit (predators unable to eat large clusters; faster sinking or better positioning), and a size-dependent cost (diffusion limits on interior cells). Division of labour needs cells able to differ in expressed state within one genome.
- **Endosymbiosis** needs: engulfment (phagocytosis-like predation), a chance the engulfed cell survives, vertical transmission of the internal partner with the host, and a metabolic benefit (e.g. aerobic respiration giving more energy per substrate when O2 is present). Make the joint event low-probability so it is rare.
- **Sex/recombination:** needs genetic exchange between individuals with a cost (time, partner finding) and a benefit that emerges from parasites or changing environments. *Not researched here; see Gaps.*

### Gaps
- No source retrieved this round for LECA age (often quoted ~1.8 Ga or ~1.6-2.0 Ga range); left unverified.
- Origin of sex and of colonial/eusocial transitions were not researched (budget limit). Maynard Smith & Szathmáry's framework itself was not retrieved directly.
- No quantitative link found between atmospheric O2 and the rise of multicellular animals.

---

## 4. Colonisation of land

### Takeaway
Molecular clocks put land-plant origin in the middle Cambrian to Early Ordovician (~500 Ma), earlier than the fossil record. Fossils show complex plant-animal ecosystems by the Silurian-Devonian. Mycorrhizal symbiosis is directly preserved in the ~407 Ma Rhynie chert, consistent with plants colonising land with fungal partners. The overall order (microbes, plants with fungi, arthropods, tetrapods) is [SETTLED]. Exact dates, especially for early arthropods, are [CONTESTED].

### Cited Findings
- Land plants (Embryophyta) most likely originated in the middle Cambrian to Early Ordovician, based on 37 fossil calibrations; crown vascular plants date to the Late Ordovician-Silurian, and all four major land-plant lineages had diverged by the late Silurian — [Morris et al. 2018, PNAS](https://ui.adsabs.harvard.edu/abs/2018PNAS..115E2274M); [PDF](https://eprints.whiterose.ac.uk/128015/1/2018Morris%20et%20al.%20PNAS.pdf)
- Molecular clocks suggest myriapods, hexapods, arachnids and vascular plants may have reached land as early as the Cambrian-Ordovician, before any fossil evidence. Fossils show complex terrestrial ecosystems only in the Silurian-Devonian; trophically modern land ecosystems date to Late Silurian-Middle Devonian (Labandeira 2005) [CONTESTED] — [Tihelka et al. 2022 (PMC9598930)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9598930)
- The Rhynie chert (Scotland, ~407 Ma, Early Devonian) preserves the oldest known land-plant ecosystem, with confirmed mycorrhizal fungi and the earliest direct evidence of rhizoid-based root systems with fungal associates — [PMC5745329](https://pmc.ncbi.nlm.nih.gov/articles/PMC5745329); [PMC5745325](https://pmc.ncbi.nlm.nih.gov/articles/PMC5745325)
- A Paleobiology framework paper treats terrestrialisation as a shared ecosystem-level process across lineages — [Terrestrialization: toward a shared framework (Cambridge)](https://www.cambridge.org/core/product/7F656344D6FA2FBCE2A305F381F9F642/core-reader)

### Inferences
- The dependency chain matters for a sim. Land animals need food (plants or detritus), and plants on bare rock need nutrients, which fungal partners help supply. A sim where land is barren of producers should make land animals unviable; colonisation should then track producer establishment.
- The gap between molecular and fossil dates suggests early land life was small, sparse and low-preservation. A sim's "first land colonists" should be minor contributors for a long time before land ecosystems become complex.

### Sim rules
- Land as a distinct habitat with costs (desiccation, gravity/support, UV) and initially low nutrient availability; heritable traits that pay those costs.
- Nutrient pools that producers cannot access alone, plus a partner lineage that can, with exchange (carbon for nutrients). Mycorrhiza-like mutualism should then emerge as the key to colonising nutrient-poor land.
- Consumers that need a food source present in the habitat. Animal colonisation then automatically lags behind producers.

### Gaps
- Tetrapod timing (Devonian fishapods, ~375 Ma Tiktaalik, earlier trackways) not retrieved with a source this round.
- Microbial mats on land (Precambrian) not sourced here.

---

## 5. Coevolution, interdependence and niche construction

### Takeaway
Predators can control whole ecosystems (keystone species, trophic cascades), but the strength is **context-dependent** [SETTLED that cascades exist; PARTLY on how general]. Organisms reshape their own selective environment (niche construction) and pass it on as "ecological inheritance". The Great Oxidation Event, driven by cyanobacterial oxygenic photosynthesis, is the largest example, though its timing and triggers are debated.

### Cited Findings
- **Keystone species:** Paine's removal of the starfish *Pisaster* let mussels take over intertidal communities, founding the keystone concept and the term "trophic cascade" — [Greene 2016, Oceanography](https://tos.org/oceanography/assets/docs/29-2_greene.pdf); [Scientific American](https://www.scientificamerican.com/article/the-man-whose-dynasty-changed-ecology/)
- **Sea otter-urchin-kelp cascade:** Estes & Palmisano (1974) showed otters suppress urchins, letting kelp forests thrive — [USFWS keystone role document](https://legacy.fws.gov/sites/default/files/documents/The%20keystone%20species%20role%20of%20the%20sea%20otter%2007302021.pdf)
- After otter repatriation in SE Alaska (3 decades of data), urchin biomass fell steeply and kelp density rose region-wide; local patchiness in otter occupancy produced different community states within the region — [Proc R Soc B 2021 (PMC8767212)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8767212)
- Context dependence: off Vancouver Island, otter arrival rapidly cut urchins and restored kelp; around San Nicolas Island the cascade was muted, with otters, urchins and kelp coexisting at intermediate densities — [Langendorf, Estes et al. 2025, USGS](https://pubs.usgs.gov/publication/70264274)
- **Niche construction theory:** coined by Odling-Smee; organisms that modify the selective environment of descendants leave an "ecological inheritance" [CONTESTED as a *cause* vs. *consequence* of evolution in standard theory] — [Laland, Matthews & Feldman 2016, Evol Ecol (PMC4922671)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4922671/)
- **Great Oxidation Event:** cyanobacteria are the only organisms that evolved oxygenic photosynthesis; GOE dated ~2.5-2.3 Ga (other sources 2.4-2.1 Ga) — [Schirrmeister et al. 2015 (PMC4755140)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4755140/)
- GOE cause unlikely to be any single factor (candidates: methane oxidation suppressing O2, falling nickel flux limiting methanogens) [CONTESTED] — [Lyons et al. 2024, Nat Rev Microbiol (PDF)](https://www.rpgroup.caltech.edu/BiGe105_evolution/assets/readings/Lyons_2024_Nature_reviews_microbiology_CoEvol_earlyEarth.pdf)
- Ecological model: anoxygenic photosynthesisers initially dominate over cyanobacteria while electron donors (e.g. ferrous iron) are available. The GOE emerges from ecological dynamics modulated by planetary change — [Olejarz et al. 2021, Nat Commun (PMC8238953)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8238953/)

### Inferences
- The "GOE as niche construction" framing is my inference; none of the retrieved GOE papers used that phrase. The Olejarz model, however, is exactly a niche-construction dynamic: organisms change the chemistry that sets who wins.
- Trophic cascades should appear in a sim **only sometimes**, depending on predator density and spatial patchiness. A sim where cascades always appear identically would be less realistic than the data.

### Sim rules
- **Arms races:** heritable attack and defence traits with costs; encounter outcomes that depend on the trait difference. Escalation should then emerge from reciprocal selection.
- **Mutualism:** resource exchange between partners where each gains more than it gives; some mechanism limiting cheaters (partner choice, spatial structure, vertical transmission).
- **Keystones/cascades:** explicit food-web interactions (who eats whom), density-dependent predation, and spatial structure, so that removing a predator propagates two trophic levels down.
- **Niche construction/GOE:** organisms emit waste products into a shared environment (O2, toxins, structure) that persist and change selection for everyone, including toxicity to anaerobes and new metabolic options (aerobic respiration).

### Gaps
- Pollination mutualism and predator-prey arms-race quantitative examples (e.g. newt-garter snake TTX) not sourced this round.
- No source on food-web assembly rules (e.g. niche model, body-size ratios) retrieved.

---

## 6. Tempo and mode

### Takeaway
In fossil time-series, sustained directional change is rare (~5%); the remainder splits roughly equally between random walks and stasis [SETTLED for that dataset]. Short-term rates are fast while long-term net change is slow; whether this "rate-interval" scaling reflects real processes or is a statistical artefact is [CONTESTED].

### Cited Findings
- Hunt 2007 fit >250 fossil trait sequences (251 series, 53 lineages: forams, ostracods, molluscs, mammals) to three models: directional change won in only ~5%; the remaining ~95% split nearly equally between random walk and stasis. Body-size traits were significantly less likely than shape traits to show stasis — [Hunt 2007, PNAS (PMC2141789)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2141789)
- Gingerich: rates in haldanes (SD per generation) decline systematically as the measurement interval lengthens; generational rates are on the order of ~0.2 SD per generation — [Gingerich 2001, Genetica (PDF)](https://deepblue.lib.umich.edu/bitstream/2027.42/42794/1/10709_2004_Article_382347.pdf); [Gingerich rates page](https://public.websites.umich.edu/~gingeric/PDGrates/Rates.htm)
- Critique: the inverse dependence of rate on interval is an artefact of spurious self-correlation; in 5 of 7 datasets there was no significant correlation between amount of change and elapsed time — [Paleobiology, "Uncorrelated change produces the apparent dependence of evolutionary rate on interval"](https://resolve.cambridge.org/core/journals/paleobiology/article/abs/uncorrelated-change-produces-the-apparent-dependence-of-evolutionary-rate-on-interval/A29B7F91EA01F63B597B59FD1C4C9978)
- 2025 perspective: constant-rate processes readily generate negative rate-time scaling under many conditions, so the pattern need not imply different processes at different scales — [DeLisle 2025 (PDF)](https://www.zoology.ubc.ca/~otto/veg/Readings/DeLisle2025.pdf)

### Inferences
- The widely accepted explanation for "fast short-term, slow long-term" is that change is bounded and fluctuating: traits move fast but back-and-forth around optima that themselves move slowly. Stasis is then optimum-tracking (an OU-like process), not lack of variation.
- Punctuated equilibrium (Eldredge & Gould 1972) is consistent with Hunt's high stasis share, but whether change concentrates *at speciation* remains unresolved [CONTESTED]; I did not retrieve a primary source on this.

### Sim rules
- Stabilising selection around environment-dependent optima, plus optima that shift (climate, competitors). Stasis and occasional fast shifts should then emerge.
- Heritable variation and drift at every generation, so short-term change is always non-zero.
- Measurement tooling: report trait trajectories at multiple time windows; a healthy sim should show rate declining with interval.

### Gaps
- No primary source for punctuated equilibrium itself or for tests of speciation-coupled change.

---

## 7. Extinction and diversity dynamics

### Takeaway
Recovery from extinction lags by ~10 Myr, and the lag is similar for background and mass extinctions [SETTLED as a fossil-record pattern; mechanism inferred]. Broad geographic range strongly protects against background extinction, but this protection weakens during mass extinctions [SETTLED]. Survivors of mass extinctions often continue declining ("dead clades walking"). Whether diversity is at equilibrium (logistic) or still expanding is [CONTESTED].

### Cited Findings
- Kirchner & Weil 2000 (Nature 404:177): cross-correlation of extinction and origination rates across the Phanerozoic marine record (Sepkoski's database, ~530 Myr) shows peak origination lags peak extinction by ~10 Myr, even with the Big Five removed; i.e. recovery after background and mass extinctions takes similar time. Proposed mechanism: extinctions remove ecological niches as well as species, and new niches must be rebuilt — [Nature](https://www.nature.com/articles/35004564); [UC Berkeley release](https://www.berkeley.edu/news/media/releases/2000/03/03-09-2000.html)
- Follow-up: "Evolutionary speed limits inferred from the fossil record" (Kirchner 2002, Nature 415:65) — [Nature PDF](https://www.nature.com/articles/415065a.pdf)
- Payne & Finnegan 2007 (PNAS 104:10506): geographic range is a strong, consistent predictor of extinction risk in the marine fossil record, but range selectivity is weakest during mass extinctions even after controlling for intensity. Most genus extinctions occurred in background intervals — [PNAS (PMC1890565)](https://pmc.ncbi.nlm.nih.gov/articles/PMC1890565); [Stanford Paleobiology, extinction selectivity](https://paleobiology.stanford.edu/research/extinction-selectivity)
- Review of mass-extinction selectivity patterns and processes — [Payne et al. 2023, Cambridge Prisms: Extinction](https://www.cambridge.org/core/product/771A5FA29DEC48EFFBD8C53E3097B0CE)
- **Dead clade walking:** Jablonski 2002 (PNAS) described survivors that do not join post-recovery diversification; after the Late Devonian (Frasnian-Famennian) event, losses among survivors exceeded those at the extinction itself — [Jablonski 2002 (PMC123034)](https://pmc.ncbi.nlm.nih.gov/articles/PMC123034); [Penn State news](https://www.psu.edu/news/research/story/dead-clades-walking-fossil-record-provides-new-insights-mass-extinctions)
- Barnes et al. 2021 (PNAS): dead-clade-walking orders are prevalent in both mass and background intervals across phyla, comprising >50% of all marine invertebrate orders — [PMC8053996](https://pmc.ncbi.nlm.nih.gov/articles/PMC8053996)
- Framework for mass extinctions and their (failed) rebounds — [Jablonski & Edie 2025, Paleobiology](https://resolve.cambridge.org/core/services/aop-cambridge-core/content/view/0B32B9E301E079BCDB820B31D8DE0BDB/S0094837324000137a.pdf/mass-extinctions-and-their-rebounds-a-macroevolutionary-framework.pdf)
- **Diversity curves:** Sepkoski's database recorded first and last occurrences of >30,000 marine genera in ~4,000 families; it shows a rough plateau for ~200 Myr in the later Paleozoic — [Alroy et al. 2008, Science (PDF)](https://geosci.uchicago.edu/~foote/REPRINTS/SCI2008.pdf)
- Sampling-standardised curves suggest Meso-Cenozoic diversity may have tracked a plateau, perhaps reflecting stochastic change around an equilibrium from logistic dynamics [CONTESTED] — [Alroy et al. 2001, PNAS (PMC33403)](https://pmc.ncbi.nlm.nih.gov/articles/PMC33403)
- Alroy 2010 (Palaeontology): tropical genus richness is remarkably static; most large shifts in the global curve reflect trends at higher latitudes — [Palaeontological Association](https://palass.org/publications/palaeontology-journal/archive/53/6/article_pp1211-1235)

### Inferences
- The 10-Myr lag is evidence that diversity depends on the ecological structure organisms themselves build (niches made by other species). A sim with fixed niches would recover too fast; a sim where niches are created by organisms (hosts for parasites, prey for predators, reefs, soils) will lag.
- Range-size selectivity in background times, and its weakening in mass extinctions, suggests two regimes: normal times reward wide distribution; catastrophes are closer to indiscriminate.

### Sim rules
- **Background extinction:** small populations and narrow ranges must have higher extinction risk through demographic stochasticity. That should emerge from population-level simulation, not a per-species extinction roll.
- **Mass extinction:** occasional large external perturbations (climate swings, impacts, anoxia) that affect large areas, not individual species.
- **Recovery lag:** niches created by organisms (food webs, habitat engineers), so that rebuilding niches takes time.
- **Diversity equilibrium vs. expansion:** finite resources plus competition (gives logistic-like ceilings) combined with niche creation (raises ceilings over time). The balance should be emergent and measurable.

### Gaps
- Body-size extinction selectivity (e.g. larger animals more vulnerable at end-Pleistocene, end-Cretaceous) not sourced this round.
- Did not retrieve Alroy 2010 Science (329:1191) findings directly.

---

## 8. Ecogeographic and scaling regularities

### Takeaway
Several broad regularities hold statistically but not universally: Cope's rule in marine animals (via differential diversification of larger-bodied classes, not every lineage getting bigger) [PARTLY]; the island rule in mammals, birds and reptiles [SETTLED by 2021 meta-analysis, magnitude context-dependent]; Bergmann's rule in birds and mammals with large variation [PARTLY]; metabolic scaling with mass, though a universal 3/4 exponent is [CONTESTED]; and a latitudinal diversity gradient whose causes are [CONTESTED].

### Cited Findings
- **Cope's rule:** Heim et al. 2015 (Science 347:867), 17,208 marine animal genera over 542 Myr: mean biovolume rose ~150-fold and maximum >100,000-fold since the Cambrian. Neutral drift from a small start cannot explain it; most of the increase reflects differential diversification of larger-bodied classes — [Stanford News](https://news.stanford.edu/stories/2015/02/body-size-evolution-021915); [ADS abstract](https://ui.adsabs.harvard.edu/abs/2015Sci...347..867H)
- Cope's rule is not universal: corals and dinosaurs appear to follow it, birds and insects do not — [NPR](https://www.npr.org/sections/thetwo-way/2015/02/20/387837717/for-the-evolution-of-marine-creatures-bigger-is-better-study-says)
- **Island rule:** Benítez-López et al. 2021 (Nature Ecol Evol): 2,479 island-mainland comparisons (1,166 island and 886 mainland species). Support in mammals, birds and reptiles (small species get bigger, large get smaller); amphibians tend only to gigantism. Effects stronger on smaller, more remote islands and modulated by climate — [Nature Ecol Evol](https://www.nature.com/articles/s41559-021-01426-y); [Imperial College news](https://www.imperial.ac.uk/news/219453/islands-give-rise-evolutionary-giants-dwarfs)
- **Bergmann's rule:** Meiri & Dayan 2003 concluded it is a valid generalisation for birds and mammals; sedentary birds conform more than migrants; small mammals (4-500 g) conform less — [On the validity of Bergmann's rule (PDF)](https://typeset.io/pdf/on-the-validity-of-bergmann-s-rule-sf29n9xsn5.pdf)
- Global assessment (~16,187 species): conformity is uneven; large-bodied temperate species, non-hibernating mammals, and migratory and open-habitat birds conform more — [He et al. 2023 (PDF)](https://researchgate.net/profile/Jiekun-He/publication/372249674_A_global_assessment_of_Bergmanns_rule_in_mammals_and_birds/links/64eda5ac9b1e56033daa2823/A-global-assessment-of-Bergmanns-rule-in-mammals-and-birds.pdf)
- Mechanisms differ by class: heat conservation/dissipation explains bird clines; starvation resistance and resource availability explain mammal clines — [Henry et al. 2022 (PDF)](https://iris.uniroma1.it/retrieve/c02136ff-7aae-4a97-8c53-a382a94d8726/Henry_Unveiling_2022.pdf)
- **Metabolic scaling:** Kleiber found basal metabolic rate scales with mass^~0.75 in mammals; there is no universal exponent; heat-dissipation arguments favour 2/3, network models (West-Brown-Enquist) favour 3/4; the "metabolic level boundaries" hypothesis allows 2/3 to 1 [CONTESTED] — [Niklas & Kutschera (PMC4622013)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4622013); [Hulbert 2014 (PDF)](https://core.ac.uk/download/37011301.pdf); [Ballesteros et al. (PMC5780499)](https://pmc.ncbi.nlm.nih.gov/articles/5780499/)
- A reanalysis of Kleiber's original data found 0.75 not statistically supported over alternatives — [White & Seymour/TBMM (PMC539293)](https://pmc.ncbi.nlm.nih.gov/articles/PMC539293)
- Metabolic theory predicts exponents but the normalisation constant must be fitted empirically — [Clarke 2025, Ecological Monographs (PDF)](https://nora.nerc.ac.uk/id/eprint/540181/1/Ecological%20Monographs%20-%202025%20-%20Clarke%20-%20The%20contribution%20of%20metabolic%20theory%20to%20ecology.pdf)
- **Latitudinal diversity gradient:** Mittelbach et al. 2007 (Ecol Lett 10:315): two main evolutionary explanations, "time and area" (tropics older and historically larger) and "diversification rate" (higher tropical speciation and/or lower extinction). Temperate taxa are often younger and nested within tropical ones; tropical clades show higher diversification and origination; extinction evidence is mixed — [Smithsonian repository](https://repository.si.edu/items/53aeb2b7-1128-440b-a426-79fe0e9406e7/full); [PDF](https://www.brown.edu/Research/Sax_Research_Lab/Documents/PDFs/Evolution%20and%20latinitudinal%20diversity.pdf)
- Number of proposed LDG hypotheses grew from 6 (Pianka 1966) to 32 (Lomolino et al. 2010) — [PMC4320694](https://pmc.ncbi.nlm.nih.gov/articles/PMC4320694)

### Inferences
- Heim et al. show Cope's rule can emerge from **clade sorting** (larger-bodied clades diversify more), without any within-lineage drive. This is a good template for a sim: no "grow bigger" bias, just size-dependent ecology.
- The island rule likely emerges from changed ecology on islands (fewer predators, fewer competitors, limited resources). Benítez-López's island-size and isolation effects support that.

### Sim rules
- **Cope's rule:** body size as a heritable trait with size-dependent benefits (predation refuge, competitive dominance, starvation resistance) and costs (more food, longer generation time, small populations). Larger clades diversifying more should then emerge, and only in some clades.
- **Island rule:** islands with lower area, fewer predators and fewer competitors; size-dependent resource needs and predation risk.
- **Bergmann's rule:** temperature that varies with latitude, a heat-balance cost tied to surface-to-volume ratio, and a starvation-resistance benefit of large size in seasonal environments.
- **Metabolic scaling:** metabolism that rises sublinearly with size (exponent between 2/3 and 1, possibly evolvable), feeding into growth, generation time and energy needs. Size-structured food webs then follow from predators needing to be bigger than prey.
- **Latitudinal gradient:** latitude-dependent temperature, energy input (productivity) and area; stable versus unstable climate history. Do not assign higher speciation rates to the tropics directly; let higher energy and more time produce them.

### Gaps
- No source retrieved on size-structured food webs (predator-prey mass ratios) or Brown et al. 2004 specifics.
- Bergmann's rule in ectotherms not researched.
