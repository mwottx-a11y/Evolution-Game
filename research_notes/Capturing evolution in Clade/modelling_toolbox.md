# Modelling toolbox: capturing evolution "less directly" in a real-time browser game

> Method note: these notes come from web searches only. WebFetch could not reach pmc.ncbi.nlm.nih.gov, nature.com or wikipedia.org from this session, so no full texts were read. Facts confirmed in search results are marked plainly. Equations marked **[from primary paper, not re-verified]** are standard forms from the cited paper as I know it. They are tied to the paper's URL, but someone should check them against the PDF before implementing. Cost figures are my own back-of-envelope estimates and sit under Inferences.

---

## 1. Population-level vs individual-based models (quantitative genetics, adaptive dynamics, demes, drift)

### Takeaway
Theory gives a clean way to move from individuals to populations. Each species or deme is a small state vector: abundance N, trait mean z̄, (co)variance G, and optionally an effective size Ne. It updates by Lande's Δz̄ = Gβ plus drift noise of variance G/Ne. Adaptive dynamics adds a rule for when one cluster should split in two (evolutionary branching). A grid of such demes (stepping-stone or metacommunity) can stand in for millions of organisms at a cost of O(patches × species × traits) per tick. The ~1,000 rendered organisms are then a sample drawn from those distributions.

### Cited Findings
- **Multivariate response to selection (Lande 1979):** Δz̄ = G P⁻¹ s = G β. Here G is the additive genetic variance–covariance matrix, P the phenotypic covariance matrix, s the vector of selection differentials and β the selection gradient. The univariate breeder's equation R = h²S is the one-trait case. Lande 1979 is "Quantitative genetic analysis of multivariate evolution, applied to brain:body size allometry", Evolution 33:402–416. — [Rogers, Lande handout (Utah)](https://content.csbs.utah.edu/~rogers/tch/ant5221/unprotected/Rogers-lande.pdf); [Reeve, Predicting long-term response to selection](https://cambridge.org/core/services/aop-cambridge-core/content/view/F749917939463692EEB22D53D0C68652/S0016672399004140a.pdf/predicting_longterm_response_to_selection.pdf)
- In Lande's framework mean fitness is a function of the trait means, and the population mean climbs toward an adaptive peak, with β = ∇ln W̄. — [PMC3229175](https://pmc.ncbi.nlm.nih.gov/articles/PMC3229175)
- Genetic correlations (off-diagonal G) can either constrain or speed up adaptation, depending on the direction of selection. This is how "correlated traits" can emerge without hand-coding. — [PMC2679087](https://pmc.ncbi.nlm.nih.gov/articles/PMC2679087); [What is the G matrix? (Heredity)](https://www.nature.com/articles/6886950)
- G itself changes under selection and drift, depending on the selection regime and on pleiotropy (Lande 1980). — [What is the G matrix?](https://www.nature.com/articles/6886950)
- **Adaptive dynamics / evolutionary branching (Geritz, Kisdi, Meszéna & Metz 1998, Evol. Ecol. 12:35–57).** The paper introduces "evolutionarily singular strategies" (where the selection gradient is zero). It classifies them by ESS stability, convergence stability, ability to invade when rare, and whether protected dimorphisms are possible. A branching point is a singular strategy that is **convergence-stable but not evolutionarily stable**: the population is drawn to it and then splits into two diverging lineages. When the second derivative of invasion fitness is non-zero, that is the exact condition. — [Geritz et al. 1998 PDF (UBC mirror)](https://www.zoology.ubc.ca/~mmosmond/let/pdfs/Geritz-etal_1998.pdf); [IIASA WP-96-114](https://pure.iiasa.ac.at/id/eprint/4913/1/WP-96-114.pdf); [arXiv 1005.3862](https://arxiv.org/pdf/1005.3862)
  - Formalism **[from primary paper, not re-verified]**: the invasion fitness s_x(y) is the growth rate of a rare mutant y in a resident x at equilibrium. The local selection gradient is D(x) = ∂s_x(y)/∂y at y = x, and singular points are where D(x*) = 0. The point is an ESS if ∂²s/∂y² < 0 and convergence-stable if ∂²s/∂x² − ∂²s/∂y² > 0. Branching occurs if it is convergence-stable and ∂²s/∂y² > 0.
  - Dercole's later bifurcation analysis confirms the Geritz et al. branching conditions expressed in second derivatives of monomorphic fitness. — [Dercole, Branching bifurcation of adaptive dynamics](https://re.public.polimi.it/bitstream/11311/969309/5/The%20Branching%20Bifurcation%20of%20Adaptive%20Dynamics_11311-969309_Dercole.pdf)
- **Stepping-stone grid of demes (Kimura & Weiss 1964).** In "The stepping stone model of population structure and the decrease of genetic correlation with distance" (Genetics), demes exchange migrants only with neighbours. Genetic correlation decays with distance in a form characteristic of the model's dimension (1D vs 2D), under weak assumptions on the migration pattern. Malécot (1951) pioneered the idea independently. — [Kimura & Weiss 1964, PMC1210594 / Genetics](https://pmc.ncbi.nlm.nih.gov/articles/PMC1210594); [Weiss & Kimura 1965, J. Appl. Prob.](https://www.cambridge.org/core/journals/journal-of-applied-probability/article/mathematical-analysis-of-the-stepping-stone-model-of-genetic-correlation/DC29843CB0128D63CAC90C8A8A2C4949)
- Simulations of the 1D stepping-stone model deviate substantially from the asymptotic analytic results, especially with long-distance migration. A game should simulate the grid directly rather than rely on closed forms. — [UC Merced thesis (escholarship)](https://escholarship.org/uc/item/6p57q9h9)
- **Metacommunity framework (Leibold et al. 2004, Ecol. Lett. 7:601–613).** A metacommunity is a set of local communities linked by dispersal of several interacting species. The paper defines four paradigms. Patch dynamics is a colonisation–competition trade-off. Species sorting is response to environmental heterogeneity. Mass effects are source–sink flows. The neutral view treats species as equivalent. — [Leibold et al. 2004 PDF](https://www.waterboards.ca.gov/waterrights/water_issues/programs/bay_delta/deltaflow/docs/exhibits/swrcb/swrcb_leibold2004.pdf); [UMN record](https://experts.umn.edu/en/publications/the-metacommunity-concept-a-framework-for-multi-scale-community-e/)
- Later reviewers argue that patch dynamics and mass effects are special cases of species sorting, and that real metacommunities mix several processes at once. A single grid model with dispersal plus environmental gradients covers all of them. — [Hydrobiologia 2020 review](https://link.springer.com/article/10.1007/s10750-020-04185-2)

### Inferences
- **When to track populations vs individuals.** Populations (moment equations) are valid when N is large, the trait distribution within a cluster is roughly Gaussian and unimodal, and mutation steps are small. Individuals are needed when distributions become bimodal (the onset of branching), when N is small (drift and extinction), or for mate choice and space at fine scale. A practical hybrid is to run moment equations per (species × patch), with a branching test. When the test fires (convergence-stable point where D ≈ 0 and the curvature of fitness in the mutant direction is > 0), split the cluster into two daughters at z̄ ± δ.
- **Drift with effective size** (standard Wright–Fisher results; not re-sourced here): the allele-frequency change per generation has variance p(1−p)/(2Ne). For a quantitative trait, the mean drifts with variance G/Ne per generation (Lande 1976). So each deme's update is z̄' = z̄ + Gβ + Normal(0, G/Ne), and p' = p + Δp_sel + Normal(0, p(1−p)/2Ne). This adds one Gaussian draw per deme per trait per tick, which is negligible cost.
- **Cost.** With a 64×64 grid of patches, about 30 species per patch and 4 traits, the deme update is roughly 4k × 30 × (4 + 4² for G) ≈ 2.5M flops, plus competition and predation sums of O(species²) per patch (≈ 3.7M). That is comfortably under 10 ms on a phone in JS or WASM at a few evolutionary ticks per second. Migration is a 5-point stencil per species, O(patches × species). Represented abundance can be arbitrarily large (N is just a float), so "millions of organisms" is free.
- **Rendering a sample.** For the camera's patch, draw k ≈ N_species·(1000 / ΣN) individuals per species. Assign each a phenotype z ~ Normal(z̄, P), and keep the IDs stable across frames by seeding from (species, slot). Agents then run cheap local behaviour (steering, eating animations) driven by population-level rates rather than deciding the outcome themselves.

### Gaps
- I could not open Lande 1976 itself ("Natural selection and random genetic drift in phenotypic evolution"). The G/Ne drift variance above is my recollection of it, not verified this session.
- No source found on frameworks that switch dynamically between individual-based and moment-based modes in games. Hybrid schemes exist in physics (e.g. tau-leaping, hybrid SSA/ODE), but they were not searched.

---

## 2. Trait-based ecology to replace hand-coded trait effects (MTE, niche model, allometric trophic networks, LV kernels, R*, trade-offs)

### Takeaway
A handful of continuous traits plus a few allometric laws can generate realistic food webs and niches. The traits are body mass M, temperature-dependent metabolism, a trophic "niche value" or optimal prey-size ratio, a diet width, and a resource-uptake affinity. Metabolic theory sets every rate as a power law of M and temperature. Who eats whom comes from a body-size-ratio kernel (niche-model logic). Allometric trophic network ODEs (Yodzis–Innes, Brose) turn those into biomass flows that remain stable at high diversity. Tilman's R* gives the competition outcome for shared resources. A designer only has to tune the exponents and kernel widths, which come from the literature, rather than per-trait effects.

### Cited Findings
- **Metabolic Theory of Ecology (Brown, Gillooly, Allen, Savage & West 2004, Ecology 85:1771–1789).** Metabolic rate is treated as the fundamental biological rate. By setting the rate of resource uptake and its allocation to survival, growth and reproduction, it controls processes from individuals to the biosphere. The "master equation" predicts metabolic rate from body size and temperature. — [Brown et al. 2004 PDF](https://people.clas.ufl.edu/gillooly/files/05_brownetal_2004.pdf); [Science News](https://www.sciencenews.org/?p=29181)
  - Master equation **[from primary paper, not re-verified]**: B = b₀ M^{3/4} e^{−E/kT}, with E ≈ 0.6–0.7 eV. Mass-specific rates (birth, mortality, ingestion per unit biomass) scale as M^{−1/4}, and times (generation time, lifespan) as M^{1/4}. Population density at equilibrium scales as M^{−3/4} for a fixed resource supply.
  - The quarter-power exponents are debated; see the commentary in the same issue. — [Commentary PDF](https://people.clas.ufl.edu/gillooly/files/06_commentary.pdf)
- **Niche model (Williams & Martinez 2000, Nature 404:180–183).** It takes only species number S and connectance C (= L/S²). Each species gets a random niche value n_i ∈ [0,1] and eats every species inside a contiguous feeding range r_i whose centre c_i lies at or below n_i. This "contiguous diet in a 1-D trophic niche" improved the fit to real webs about tenfold over the cascade model. — [Nature](https://www.nature.com/articles/35004572); [Williams & Martinez PDF mirror](https://www.sccs.swarthmore.edu/users/08/bblonder/phys120/docs/martinez.pdf); [Arizona experts record](https://experts.arizona.edu/en/publications/simple-rules-yield-complex-food-webs/)
  - Rules: r_i = x·n_i with x drawn from a density with parameter b = 1/(2C) − 1, and c_i drawn uniformly from [r_i/2, n_i]. The model's predictions are robust to the specific functional form chosen. — [Stouffer et al. 2005, Ecology 86:1301](https://amaral.northwestern.edu/media/publication_pdfs/Stouffer-2005-Ecology-86-1301.pdf). My recollection is that x ~ Beta(1, b), which gives E[x] = 2C; the search did not confirm the "beta" wording.
  - An analytical solution of the niche model exists. — [arXiv cond-mat/0102127](https://arxiv.org/pdf/cond-mat/0102127)
- **Allometric trophic networks (Brose, Williams & Martinez 2006, Ecol. Lett. 9:1228–1236).** Classic local-stability theory predicts that complex networks are unstable. Scaling species' rates (handling times, conversion efficiencies, biomass turnover) allometrically with body mass makes large niche-model webs persist, even with total basal energy input held constant. — [Brose et al. 2006 PDF (SFI)](https://wiki.santafe.edu/images/archive/1/1d/20070606150408%21Brose_et_al_2006_Ecol_Lett.pdf); [Arizona record](https://experts.arizona.edu/en/publications/allometric-scaling-enhances-stability-in-complex-food-webs/)
  - Equations, in the Yodzis & Innes 1992 form used by Brose et al. **[from primary paper, not re-verified]**:
    - Producers: dB_i/dt = r_i (1 − Σ_producers B/K) B_i − Σ_j x_j y_j B_j F_ji / e_ji
    - Consumers: dB_i/dt = −x_i B_i + Σ_j x_i y_i B_i F_ij − Σ_k x_k y_k B_k F_ki / e_ki
    - Functional response: F_ij = B_j^h / (B0^h + Σ_k B_k^h), with Hill exponent h ≈ 1.2 (between type II and type III).
    - Metabolic rate: x_i = (a_x / a_r)(M_i / M_basal)^{−1/4}; y is the maximum ingestion rate relative to metabolism; e is the assimilation efficiency (≈ 0.45 for herbivores, 0.85 for carnivores).
  - Stability increases with the consumer–resource body-mass ratio (recalled; not confirmed in search text).
- **Tilman's R\* rule.** When species compete for one limiting resource, the species that can persist at the lowest equilibrium resource level R* excludes the others. With Monod growth μ(R) = r R/(K + R) and loss m, R* = mK/(r − m). Dominance therefore comes from a low half-saturation constant K or a high maximum growth r. — [R* rule (Wikipedia)](https://en.wikipedia.org/wiki/R*_rule_(ecology)); [Utrecht biological modelling ch. 9 slides](https://tbb.bio.uu.nl/rdb/bm/slides/bm_chap9.pdf)
  - R* theory assumes size-symmetric competition, whereas Grime's CSR assumes size-asymmetric competition. Experiments support each in some cases. Coexistence is possible when several resources are limiting. — [PMC4528544](https://pmc.ncbi.nlm.nih.gov/articles/PMC4528544)
- **Lotka–Volterra with a size-ratio predation kernel** (as in Loeuille & Loreau 2005; detail in §3). Predation strength is a Gaussian of the difference in log body size between consumer and prey, centred on an optimal predator–prey size ratio. Competition strength is a Gaussian of size difference. — [Loeuille & Loreau 2005, PNAS (PMC556288)](https://pmc.ncbi.nlm.nih.gov/articles/PMC556288)

### Inferences
- **A minimal "physics of ecology" trait set** for the game, with rules coming from the laws above rather than from tables:
  - log body mass m sets all rates through the M^{±1/4} laws: metabolic cost, generation time, max ingestion, and speed (which could also scale as about M^{0.17–0.25}; not sourced here).
  - optimal prey-size offset d plus diet breadth s gives the predation kernel, so niche-model-like webs form.
  - resource affinity K and r, with a trade-off, gives the R* competition outcome among producers and grazers.
  - one or two defence or vulnerability traits with an explicit cost (e.g. reduces r by c·trait) give growth–defence and r/K trade-offs.
  These four to six traits are enough for trophic levels, size structure, omnivory and diet specialisation to emerge.
- **Trade-off curves** should be convex or concave in a principled way. A concave trade-off (benefit grows faster than cost) favours generalists; a convex one favours specialists and branching. This is the standard adaptive-dynamics result and should be checked against Geritz et al. It means the designer controls diversity through one curvature parameter rather than per-species tuning.
- **Cost.** The ATN ODE is O(S·L) per step. With S ≈ 30–100 species per patch, connectance 0.1–0.15 and a tiny diet list, that is ≈ 10³ flops per patch-step. It is stiff at high body-mass ratios, so use semi-implicit or log-biomass Euler with dt scaled by the fastest rate. Over a 64×64 grid that is ≈ 4M flops per step, fine in a Web Worker.

### Gaps
- The exact niche-model distribution form, the Brose 2006 parameter values and the stability-vs-size-ratio curve were not read in full text this session.
- No source was retrieved for allometric scaling of locomotion speed or sensory range. These would be useful for agent-level rendering behaviour.

---

## 3. Evolving food-web / ecosystem models with emergent diversification

### Takeaway
Across Loeuille–Loreau, Webworld, Tangled Nature, Rossberg's matching model and Ito–Ikegami, the minimal ingredients for radiation, extinction cascades and food-web structure are the same four:
- a heritable trait (or bit-string) that sets interaction strengths through a kernel: size-ratio predation, feature-matching or random couplings;
- density-dependent competition among similar types, which creates frequency dependence;
- small, rare mutations with mutant insertion and extinction thresholds;
- an external energy input: a basal resource or carrying capacity.
Punctuated "quakes" appear when the interaction network is random and high-dimensional (Tangled Nature). Ordered trophic levels appear when interactions are body-size-structured (Loeuille–Loreau).

### Cited Findings
- **Loeuille & Loreau 2005, "Evolutionary emergence of size-structured food webs", PNAS 102(16):5761–5766.** Complex, realistic food webs emerge by evolution from a single ancestor under very simple ecological and evolutionary rules. The only trait is one continuous body size, and the model has firm ecological grounding. It is described as a particularly simple and widely cited evolutionary food-web model, and many follow-ups modify it. — [PMC556288](https://pmc.ncbi.nlm.nih.gov/articles/PMC556288); [IIASA IR-10-026 (follow-up/review)](https://pure.iiasa.ac.at/id/eprint/9457/1/IR-10-026.pdf)
  - Equations **[from primary paper, not re-verified]**: dN_i/dt = N_i [ f Σ_j γ(x_i − x_j) N_j − m(x_i) − Σ_j α(|x_i − x_j|) N_j − Σ_j γ(x_j − x_i) N_j ].
    - j runs over all morphs, including the inorganic nutrient pool at x = 0.
    - γ(x_i − x_j) = γ₀ · Normal(x_i − x_j; mean d, sd s) is the predation kernel: predators eat prey about d log-size units smaller, with feeding width s.
    - α(|x_i − x_j|) = α₀ if |x_i − x_j| < β, else 0, is interference competition between similar sizes.
    - m(x) = m₀ x^{−1/4} is allometric mortality.
    - Mutants (x ± small) are added rarely, and morphs below a density threshold are removed.
  - Diversified, multi-level webs appear for intermediate feeding width s and sufficiently strong or wide competition. Diversity collapses when s is large. (Parameter-regime statement recalled, not re-verified.)
- **Webworld (Caldarelli, Higgs & McKane 1998, J. Theor. Biol.; Drossel, Higgs & McKane 2001).**
  - Each species is a set of L features chosen from a pool of K. A fixed antisymmetric feature × feature matrix sets interaction "scores", which set who eats whom. The external environment is a node supplying resources.
  - Each time step is one speciation event: the child copies a parent with one feature changed. Population dynamics are then run to equilibrium, and species falling below threshold go extinct.
  - Measured proportions of basal, intermediate and top species, links per species and trophic levels agree reasonably with real webs, given the measurement uncertainty.
  - Large extinction avalanches occur mainly when the ecosystem is poorly adapted, and they shrink over time. Child species usually join the parent's trophic level.
  - Sources: [arXiv adap-org/9801003](https://arxiv.org/abs/adap-org/9801003); [Drossel et al. arXiv nlin/0002032](https://arxiv.org/pdf/nlin/0002032); [review nlin/0105057](https://ar5iv.labs.arxiv.org/html/nlin/0105057)
  - A 2004 assessment notes that evolutionary-plus-population-dynamic models such as Webworld do not yet match descriptive static models (niche model) in fit to data. — [arXiv q-bio/0410030](https://arxiv.org/pdf/q-bio/0410030v1)
- **Tangled Nature (Christensen, di Collobiano, Hall & Jensen 2002, J. Theor. Biol. 216).** An individual-based model of evolutionary ecology. Its signature result is punctuated equilibrium: long-lived quasi-stable states (qESS) separated by abrupt, spontaneous transitions ("quakes"). The micro-dynamics run at a constant rate (reproduction and killing of individuals), but the macro-dynamics are punctuated. — [Jensen 2004, Physica A 340:697](https://www.ma.ic.ac.uk/~hjjens/Physica_A_340_697_04.pdf); [Jensen TaNa overview slides](https://www.ma.ic.ac.uk/~hjjens/Farma_19_10_07_HJJensen.pdf); [ar5iv cond-mat/0202047](https://ar5iv.labs.arxiv.org/html/cond-mat/0202047)
  - Rules **[from primary paper, not re-verified]**:
    - Genome: S ∈ {0,1}^L, with L ≈ 20.
    - Each step, pick a random individual. Kill it with probability p_kill (≈ 0.2). Otherwise it reproduces with probability p_off = 1/(1 + e^{−H}), where H(S) = (c/N) Σ_{S'} J(S,S') n(S') − μN.
    - J is a fixed random matrix of couplings, sparse and asymmetric.
    - Offspring flip each bit with probability p_mut.
  - The cost per individual update is O(number of occupied genotypes).
  - The tempo comes from "glassy" dynamics with slow relaxation (Jones, Jensen & Sibani 2010). Successive qESS have increasing entropy and are separated by growing entropic barriers (Becker & Sibani). — [arXiv 1003.2955](https://web3.arxiv.org/pdf/1003.2955); [arXiv 1309.1837](https://www.arxiv.org/pdf/1309.1837)
- **Rossberg et al. matching model (2006, "Food webs: experts consuming families of experts", J. Theor. Biol. 241:552–563).**
  - Each species has binary foraging and vulnerability trait strings of length n. Link strength increases nonlinearly with the number of matches between a consumer's foraging traits and a resource's vulnerability traits.
  - At speciation, each vulnerability bit flips with probability p_v and each foraging bit with probability p_f, and a Gaussian perturbation is added to body size.
  - It fits empirical webs better than alternatives (pooled ΣΔAIC = −576).
  - The later Population-Dynamical Matching Model (PDMM; Rossberg 2013 book, ch. 22) uses 5-D continuous vulnerability and foraging vectors plus adult body mass. Interaction strength is large when the prey is in the preferred size range and its vulnerability vector is close to the consumer's foraging vector.
  - With type II responses it gives dynamically stable webs with topologies like natural terrestrial and open-ocean communities.
  - Sources: [arXiv q-bio/0508002](https://arxiv.org/pdf/q-bio/0508002); [Rossberg et al. 2013 JTB (IIASA)](https://pure.iiasa.ac.at/id/eprint/10357/1/1-s2.0-S0022519313003755-main.pdf); [arXiv 1412.0199](https://arxiv.org/pdf/1412.0199)
- **Ito & Ikegami 2006, "Food-web formation with recursive evolutionary branching", J. Theor. Biol. 238:1–10.**
  - Uses a continuous 2-D phenotype space: a foraging trait and a vulnerability trait.
  - Predator–prey interactions alone cause coevolutionary food-web formation by recursive branching of asexual lineages from one ancestor. Trophic-species clusters self-organise.
  - The community makes abrupt transitions between highly and poorly diversified states.
  - A follow-up links large, persistent webs to an Ideal Free Distribution of predators and prey (Ito, Shimada & Ikegami 2009, Popul. Ecol. 51:65–81).
  - Sources: [Springer 10.1007/s10144-008-0113-5](https://link.springer.com/article/10.1007/s10144-008-0113-5); [Kyoto repository](https://repository.kulib.kyoto-u.ac.jp/server/api/core/bitstreams/78b666a9-967e-4145-bdf2-81cd557a79b5/content); [eco-evo feedback review arXiv 1806.07633](https://arxiv.org/pdf/1806.07633)

### Inferences
- **What each model contributes to a game:**
  - Loeuille–Loreau gives legible, ordered size-structured trophic levels from one trait, and is the best "core engine" candidate.
  - Rossberg/Ito–Ikegami add a second axis (foraging vs vulnerability vectors). This lets "arms races" and non-size-based specialisation emerge (e.g. toxins, armour, camouflage) without lookup tables.
  - Tangled Nature gives macroevolutionary drama: long stasis then sudden mass turnover, from random couplings.
  - Webworld gives a speciation-event-per-step clock, the natural fit for time compression (§6).
- **Extinction cascades** come for free in all of them once species below a threshold density are removed and the ODEs are re-equilibrated. Losing a prey lowers its consumers' growth below mortality.
- **Cost comparison** (per evolutionary event, S coexisting morphs):
  - Loeuille–Loreau / PDMM: integrate S-species ODE to quasi-equilibrium, ≈ 100–1000 steps × S² ≈ 10⁵–10⁷ flops for S = 30–100.
  - Webworld: ditto, plus a score-matrix update of O(S·L²).
  - Tangled Nature: individual-based, O(N · occupied genotypes) per generation. N ≈ 10³–10⁴ is feasible, but it cannot represent millions.

### Gaps
- Full texts were not accessible, so exact parameter regimes for diversification (Loeuille–Loreau s/β phase diagram, Tangled Nature p_mut thresholds) are unverified.
- No source compares these models' run-times directly.

---

## 4. Genotype–phenotype encodings for bodies (cheap to compute and render)

### Takeaway
There are two proven families of compact generative encodings. L-systems (parametric, context-sensitive rewriting) suit branching plant and coral forms. CPPNs (a composed function graph from coordinates to properties) suit symmetric, repeating, segmented animal bodies and patterns. Both map a small evolvable genome to a rich morphology. Making morphology costly or beneficial "physically" means deriving body mass, surface area, limb leverage and so on from the generated geometry. Those values then feed the allometric rate laws in §2, so a lookup table is not needed.

### Cited Findings
- **L-systems.** Lindenmayer introduced them in 1968 to study the development of simple multicellular organisms; they were later extended to higher plants. Prusinkiewicz & Lindenmayer, *The Algorithmic Beauty of Plants* (1990), is the reference text and is free online from algorithmicbotany.org. — [ABOP full PDF](https://algorithmicbotany.org/papers/abop/abop.pdf); [SIGGRAPH HyperGraph overview](https://education.siggraph.org/static/HyperGraph/modeling/procedural_modeling/plants_flowers/artificial_life_of_plants.htm)
  - Parametric L-systems attach numeric parameters (lengths, angles) to symbols and are the practical tool for modelling plant development. — [Prusinkiewicz, L-systems: from formalism to programming languages](https://algorithmicbotany.org/papers/lsfp.pdf)
  - Prusinkiewicz, Lindenmayer & Hanan (SIGGRAPH 1988) got realism by simulating the growth-control mechanisms of herbaceous plants, and produced growth animations. — [Developmental models of herbaceous plants](https://www.algorithmicbotany.org/papers/developmental.sig1988.pdf)
  - Parametric context-sensitive L-systems can numerically solve growing systems of coupled ODEs (Federl & Prusinkiewicz). Physiology (e.g. resource flow in a branching structure) can therefore run on the same structure. — [Solving differential equations in developmental models](https://www.algorithmicbotany.org/papers/solving.iccs2004.pdf)
  - L-systems are one of several spatial plant-modelling approaches (regression, Markov processes, etc.). — [Prusinkiewicz, horticultural structure/development review](https://algorithmicbotany.org/papers/structdev.hort1998.pdf)
- **CPPNs (Stanley 2007, Genet. Program. Evolvable Mach. 8:131–162).**
  - A CPPN is a graph of simple canonical functions (Gaussian, sine, sigmoid, abs, linear) that maps coordinates such as (x, y) (or with distance d) to an output pattern.
  - It describes the result of development without simulating development itself.
  - It reproduces symmetry, repetition and repetition-with-variation.
  - It is evolved with CPPN-NEAT and is the basis of HyperNEAT.
  - Sources: [Stanley 2007 PDF](https://www.Gwern.net/doc/ai/nn/fully-connected/2007-stanley.pdf); [Springer](https://doi.org/10.1007/s10710-007-9028-8)
- **Holey landscapes.** In high dimensions, genotype space contains neutral or nearly neutral networks of well-fit genotypes. Many genotypes map to similar fitness, so encodings with redundancy let populations drift across neutral networks. — [Gavrilets & Gravner arXiv adap-org/9807006](https://arxiv.org/pdf/adap-org/9807006)

### Inferences
- **A practical game encoding** is a two-layer genome:
  - (a) A small vector of "ecological" traits (log mass, prey-size offset, diet width, defence, affinity) that the population model in §1–3 evolves.
  - (b) A "body-plan" genome used only for rendering: a short parametric L-system or a small fixed-topology CPPN with about 10–30 weights. It is evaluated on a coarse grid, e.g. a 16×16 cell-grid body or 8 radial segments.
  - Make (b) partly a deterministic function of (a), e.g. body length = M^{1/3} and limb count from a CPPN threshold. Visuals then honestly reflect ecology, and drifting body-plan genes give neutral diversification (holey-landscape style).
- **Physics- or allometry-derived costs instead of lookup tables:**
  - mass = Σ cell volume × density;
  - surface area → heat loss and armour cost;
  - limb length × count → speed, with a metabolic cost ∝ M^{3/4};
  - mouth gape → maximum prey size, which sets the predation kernel's upper bound;
  - armour cells → vulnerability reduction, at a growth cost.
  Each derived quantity plugs into the §2 equations.
- **Cost.**
  - A 20-weight CPPN on a 16×16 grid is ≈ 256 × 20 ≈ 5k ops per species. Evaluate once per species when it originates, not per frame, and cache it as a sprite or mesh.
  - An L-system with 4–6 derivation steps produces 10²–10³ modules, generated once per species.
  - Per-frame cost is then just instanced sprite rendering of about 1,000 organisms, which is trivial in WebGL.
- Karl Sims (1994) "Evolving virtual creatures" (directed-graph body grammars with physics) is the classic morphology-plus-physics reference. Full rigid-body physics per organism is too costly for about 1,000 agents on a phone, so use allometric proxies instead (not searched this session).

### Gaps
- No sources were retrieved for Sims 1994, cell-grid body systems (e.g. Lenia-like or voxel creatures) or developmental body grammars in games. Their costs are estimated, not sourced.
- No sources were found that quantify how well CPPN or L-system morphospace correlates with real ecological function.

---

## 5. Speciation in models and post-hoc species identification

### Takeaway
There are three well-studied routes to speciation in simulation, each of which needs only a few rules:
- **Ecological / sympatric** (Dieckmann & Doebeli 1999): frequency-dependent competition creates a branching point, and assortative mating on the ecological trait or a linked marker lets a sexual population split.
- **Neutral, distance-limited mating** (de Aguiar et al. 2009): individuals mate only with partners within spatial radius S and genetic Hamming distance G, and species arise without barriers or selection.
- **Holey landscapes** (Gavrilets): populations diverge along neutral networks until incompatibilities isolate them, fastest in many small subpopulations.
Species can be identified post hoc as connected components of the "could interbreed" graph (de Aguiar), as clusters in trait space, or as clades in the recorded genealogy.

### Cited Findings
- **Dieckmann & Doebeli 1999, "On the origin of species by sympatric speciation", Nature 400:354–357.**
  - It is an individual-based model with multilocus sexual genetics.
  - Assortative mating is based either on the ecological trait under resource competition or on a neutral marker.
  - Sympatric speciation is a likely outcome of resource competition.
  - With marker-based mating, speciation needs drift to disrupt the linkage between marker and ecological trait first.
  - Sources: [IIASA record](https://pure.iiasa.ac.at/id/eprint/5700/); [Nature DOI](https://www.doi.org/10.1038/22521); [Georgia Tech mirror PDF](https://faculty.cc.gatech.edu/~turk/bio_sim/articles/sympatric_speciation.pdf)
  - Ecological core **[from primary paper, not re-verified]**:
    - Logistic competition with carrying capacity K(x) = K₀ exp(−x²/2σ_K²) and competition kernel α(x, y) = exp(−(x − y)²/2σ_α²).
    - Evolutionary branching (the precondition for splitting) occurs iff σ_α < σ_K.
    - Mating probability ∝ exp(−(Δtrait)²/2σ_mate²), with the strength of assortment itself evolvable.
- **de Aguiar, Baranger, Baptestini, Kaufman & Bar-Yam 2009, "Global patterns of speciation and diversity", Nature 460:384–387.**
  - It is a neutral, individual-based model on a spatial lattice. Each individual can mate only with partners inside spatial distance S whose genomes differ by at most G loci.
  - An example setting is S = 6 lattice cells and G = 20 differences out of 125 genes.
  - Speciation becomes less likely as the mating distances grow. For intermediate S, intermediate G gives the most species.
  - The model reproduces the time course of speciation rates, species–area relationships and species-abundance distributions seen in nature, with no physical barriers.
  - Sources: [Nature PDF](https://www.nature.com/nature/journal/v460/n7253/pdf/nature08168.pdf); [NECSI summary](https://necsi.edu/global-patterns-of-speciation-and-diversity); [RePEc](https://ideas.repec.org/a/nat/nature/v460y2009i7253d10.1038_nature08168.html); [author page](https://sites.ifi.unicamp.br/aguiar/?p=290)
  - My recollection is that species are defined as groups connected by chains of genetic distance ≤ G, i.e. connected components of the compatibility graph. Not verified in the retrieved text.
- **Gavrilets' holey adaptive landscapes.**
  - Populations diverge along connected clusters of well-fit genotypes and become reproductively isolated when they sit on opposite sides of a "hole".
  - Wright's rugged-peak metaphor is misleading in high dimensions.
  - Rapid speciation is most likely in populations subdivided into many small subpopulations. Speciation on a timescale of hundreds of generations is plausible without extreme founder events or complete isolation (Gavrilets, Li & Vose 1998, Proc. R. Soc. B).
  - Sources: [Gavrilets "speciation" PDF](https://lgross.utk.edu/~gavrila/papers/sf.pdf); [arXiv adap-org/9807005](https://arxiv.org/abs/adap-org/9807005); [PMC1689320](https://pmc.ncbi.nlm.nih.gov/articles/PMC1689320)
- Other work on sympatric speciation through assortative mating models. — [arXiv q-bio/0402038](https://arxiv.org/pdf/q-bio/0402038)

### Inferences
- **For a population-level engine** (§1), species are "clusters", and speciation is the branching test (adaptive dynamics) plus a reproductive-isolation condition. A simple rule: once two daughter clusters' trait means differ by more than a threshold (≈ 2σ_mate), stop gene flow between them, or let it decline smoothly as exp(−Δ²/2σ_mate²). Spatial (allopatric) speciation emerges in a deme grid if gene flow between neighbouring demes is also weighted by genetic distance, giving a de Aguiar–style rule at the population level.
- **For an individual-based sample**, use the de Aguiar compatibility-graph rule: union-find over individuals with Hamming distance ≤ G. That is O(N²·B/64) with bit-packed genomes, ≈ 1000² × 2 = 2M ops for N = 1000 and B = 128. Run it every few seconds, not every frame.
- **Phylogeny for the player.** Record each speciation (branching) event as (parent ID, time, trait values). The tree is then exact and essentially free, which is better than reconstructing it post hoc. This mirrors Webworld's "one speciation event per step" bookkeeping.

### Gaps
- Exact individual-level rules for de Aguiar (lattice size, number of individuals, mutation rate) and for Dieckmann–Doebeli (number of loci, mating function) could not be verified from full text.
- No source found on how to make clustering-based species IDs stable over time in games (avoiding flicker in species labels). Hysteresis thresholds are an obvious engineering fix.

---

## 6. Time-scale compression (ecological vs evolutionary time; trait substitution sequences)

### Takeaway
The standard trick is timescale separation. Let ecology relax to equilibrium (or a short averaged attractor), then insert one mutant, compute its invasion fitness, and accept or reject it. Each step of this "trait substitution sequence" (TSS) can represent thousands of generations. In the small-mutation limit it becomes a deterministic ODE in trait space, the canonical equation. The polymorphic version handles branching. This turns millions of years into a few hundred or thousand legible "evolutionary steps", each of which can be animated.

### Cited Findings
- **Trait substitution sequence (TSS).** In the rare-mutation limit of finite individual-based populations, evolution becomes a jump process of successive mutant invasions and fixations (Champagnat & Lambert 2006, building on Metz et al. 1996). As mutation steps shrink, the TSS converges to the deterministic canonical equation, after rescaling time by the square of the mutation size. — [arXiv 1111.6234 (Mendelian diploids)](https://arxiv.org/pdf/1111.6234); [arXiv math/0601643](https://web3.arxiv.org/abs/math/0601643)
- **Polymorphic evolution sequence** (Champagnat & Méléard) generalises the TSS to several coexisting types and is used to study evolutionary branching. — [arXiv 0812.1655](https://arxiv.org/abs/0812.1655v1)
- The TSS converges to a neighbourhood of an evolutionarily singular strategy, and branching then needs a different time scaling from the canonical equation. In a game, use the canonical ODE far from singular points and switch to explicit mutant-invasion trials near them. — [arXiv 1111.6234](https://arxiv.org/pdf/1111.6234)
- **Canonical equation (Dieckmann & Law 1996)** **[from primary paper, not re-verified]**: dx/dt = ½ μ(x) σ²(x) N̂(x) ∂s_x(y)/∂y at y = x. Here μ is the per-capita mutation probability, σ² the mutation-step variance and N̂ the equilibrium population size. Big populations and frequent mutations therefore evolve faster, and Ne-scaling falls out naturally. (No URL retrieved for Dieckmann & Law 1996 itself; the TSS/canonical-equation lineage is documented in the arXiv sources above.)
- **Webworld uses one speciation event per time step.** Population dynamics are run to equilibrium between events, which is exactly the alternating ecological/evolutionary time-step scheme. — [arXiv adap-org/9801003](https://arxiv.org/abs/adap-org/9801003)
- Loeuille & Loreau insert rare mutants, then let population dynamics play out, removing morphs that fall below a threshold. — [PMC556288](https://pmc.ncbi.nlm.nih.gov/articles/PMC556288)
- Tangled Nature shows constant-rate micro-dynamics producing punctuated macro-dynamics. A game can therefore compress time non-uniformly: fast-forward through qESS stasis and slow down for quakes. — [Jensen 2004](https://www.ma.ic.ac.uk/~hjjens/Physica_A_340_697_04.pdf)

### Inferences
- **A legible real-time loop.** Each rendered "tick" of about 1 s is one ecological integration (or a few) on the deme grid, plus one evolutionary sub-step. The evolutionary sub-step is one of:
  - (a) a canonical-equation drift of each species' trait mean, Δz̄ = k · G · ∇s, which is the same as Lande's Δz̄ = Gβ;
  - (b) with probability ∝ μN̂, a mutant trial that inserts a rare morph at z̄ + ε, integrates briefly and keeps it if its growth rate is > 0;
  - (c) a branching check at singular points.
  Map one evolutionary sub-step to a variable number of generations: about generation time × (1 / (μN̂σ²)), with generation time from MTE ∝ M^{1/4}. The game clock shown to the player then reads in plausible years.
- **Adaptive speed control.** Monitor the rate of change of the species set and the trait means. When it is low (stasis), multiply time compression. When an invasion, extinction cascade or branching occurs, drop to a slower speed and highlight it. This keeps the experience legible, an inference supported by the punctuated tempo in Tangled Nature and Webworld.
- **Cost.** Each mutant trial is a short S+1-species ODE solve, ≈ 10⁴–10⁶ flops. Several per second fit easily in a Web Worker.

### Gaps
- No primary-source URL was retrieved for Dieckmann & Law 1996 or Metz et al. 1996. The canonical-equation formula is given from memory of those papers.
- No sources found on game-design applications of TSS or canonical-equation time compression. This appears to be an open design space.

---

## 7. Candidate architectures for a browser game (~1,000 rendered organisms on a phone)

### Takeaway
Four architectures span the trade-off between faithfulness and cost:
- **A**, the recommended default: deme-grid quantitative genetics plus an allometric food web, with branching and a rendered sample.
- **B**: a Loeuille–Loreau / PDMM species-list engine with TSS time compression, for macroevolution.
- **C**: a Tangled Nature or de Aguiar–style individual-based simulation for a small, "true" local population.
- **D**: a hybrid, with A or B as the world model and C for the player's focal patch.

### Cited Findings
- **A (population-level grid)** combines:
  - Lande Δz̄ = Gβ and drift ([Rogers](https://content.csbs.utah.edu/~rogers/tch/ant5221/unprotected/Rogers-lande.pdf));
  - stepping-stone dispersal ([Kimura & Weiss](https://pmc.ncbi.nlm.nih.gov/articles/PMC1210594));
  - metacommunity processes ([Leibold et al.](https://people.clas.ufl.edu/rdholt/files/144.pdf));
  - allometric trophic ODEs ([Brose et al. 2006](https://wiki.santafe.edu/images/archive/1/1d/20070606150408%21Brose_et_al_2006_Ecol_Lett.pdf));
  - MTE rates ([Brown et al. 2004](https://people.clas.ufl.edu/gillooly/files/05_brownetal_2004.pdf));
  - branching ([Geritz et al. 1998](https://www.zoology.ubc.ca/~mmosmond/let/pdfs/Geritz-etal_1998.pdf)).
- **B (evolving species list)** builds on [Loeuille & Loreau 2005](https://pmc.ncbi.nlm.nih.gov/articles/PMC556288), [Rossberg 2006](https://arxiv.org/pdf/q-bio/0508002), [Ito & Ikegami 2006](https://link.springer.com/article/10.1007/s10144-008-0113-5), and [TSS / canonical equation](https://arxiv.org/pdf/1111.6234).
- **C (individual-based)** builds on [Tangled Nature](https://www.ma.ic.ac.uk/~hjjens/Physica_A_340_697_04.pdf), [de Aguiar et al. 2009](https://necsi.edu/global-patterns-of-speciation-and-diversity) and [Dieckmann & Doebeli 1999](https://pure.iiasa.ac.at/id/eprint/5700/).

### Inferences

**A. Deme-grid eco-evolutionary engine (population-level), plus a sampled render.**
- **State:** for each cell (e.g. 32×32 to 64×64 patches) and each species (≤ 50 present), store log-biomass, trait means z̄ (4–6 traits) and a shared or diagonal G.
- **Rules:**
  - ATN/Yodzis–Innes biomass ODE with MTE-scaled rates;
  - size-ratio predation kernel and R* competition for basal resources;
  - Lande drift plus selection on z̄, with Normal(0, G/Ne) noise;
  - nearest-neighbour migration of biomass and gene flow;
  - branching test → speciation, with assortment-gated gene flow;
  - genealogy logging.
- **Reproduces:** large-scale abundance (any N), clines and local adaptation, allopatric/parapatric and ecological speciation, trophic structure, extinction cascades, range expansions, and species–area-like patterns.
- **Cannot reproduce:** within-population multimodality before branching (it is assumed Gaussian); individual behaviour, kin effects and sexual selection displays; small-population stochastic extinction below about tens of individuals (approximated only); genuinely novel trait axes, since the traits are fixed at design time.
- **Cost:** ≈ 5–20M flops per tick for 64² × 30 species, ≈ 2–10 ms in a WASM Web Worker. The ~1,000 rendered agents are sampled from local (species, z̄, P) and run cheap steering; WebGL instanced sprites keep rendering trivial.

**B. Evolving species list with adaptive-dynamics time compression (Loeuille–Loreau / PDMM core).**
- **State:** a global (or few-region) list of S morphs, each with log body mass and 2–5-D foraging and vulnerability vectors.
- **Rules:**
  - Lotka–Volterra / type-II ODE with Gaussian size-ratio and matching kernels;
  - after the ODE relaxes, insert a mutant (TSS);
  - remove morphs below a threshold;
  - use the canonical equation between events.
- **Reproduces:** adaptive radiation from a single ancestor, emergent trophic levels and food-web topology comparable to real webs, arms races (matching traits), punctuated turnover, and a clean phylogeny. Millions of years run as hundreds or thousands of events.
- **Cannot reproduce:** spatial structure (unless combined with A), allopatric speciation, drift-dominated neutral diversity, or an individual-level "story". Long relaxations can stall near cycles or chaos.
- **Cost:** ≈ 10⁵–10⁷ flops per mutant event for S ≤ 100. Tens of events per second are possible, and rendering is the same as in A.

**C. Individual-based genome model (Tangled Nature / de Aguiar / Dieckmann–Doebeli).**
- **State:** about 10³–10⁴ individuals with bit-string genomes (64–128 bits) and positions.
- **Rules:** TaNa birth/death with H = coupling sum − μN, or distance-limited mating (S, G) with recombination and mutation, plus a competition kernel on ecological loci. Species are found by union-find on the compatibility graph.
- **Reproduces:** genuine sexual sympatric/parapatric speciation, neutral diversity patterns (species–area, abundance distributions), punctuated qESS/quakes, and drift and founder effects.
- **Cannot reproduce:** realistic numbers (capped at about 10⁴) or large spatial scales; food-web realism without adding a size kernel; deep time, unless run slowly.
- **Cost:** O(N × neighbours) per generation plus O(N²) for species detection. At N = 1,000 it is fine at a few generations per second, and every individual can be rendered directly, a nice property.

**D. Hybrid (recommended for "faithful at scale, but tangible").** Run A (or A + B for global macroevolution) as the world model. Instantiate C only inside the patch the player is viewing, seeded from the patch's (species, z̄, G, N_sample). Write individual-level outcomes, such as a new mutation that spreads or a local extinction, back to the deme as Δz̄ and ΔN when the player leaves.
- **Reproduces:** everything in A, plus tangible individual drama locally.
- **Risk:** consistency between scales. This needs reconciliation rules, e.g. clamp the IBM's mean to drift within the deme's G/Ne envelope.
- **Cost:** A + C ≈ 10–20 ms per tick in a worker. The phone budget looks feasible but should be profiled.

### Gaps
- None of these architectures has been benchmarked in a browser in the sources found. All costs are order-of-magnitude estimates.
- No published game or interactive simulation was found that implements adaptive-dynamics TSS or deme-grid quantitative genetics for players. This search did not cover existing commercial evolution games (likely covered by other researchers).
