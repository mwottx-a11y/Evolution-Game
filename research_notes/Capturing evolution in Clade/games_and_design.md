# Evolution in Games: Commercial, Indie and Board Games, Emergent-Sim Design Writing, and Learning Research

> Method note: WebFetch could not reach most primary pages in this session (store.steampowered.com, gamedeveloper.com, scientificamerican.com, discovermagazine.com, en.wikipedia.org, revolutionarygamesstudio.com and gdt.stanford.edu were all outside the session's allowed network domains). Findings below therefore come from search-result excerpts of the cited pages, not full reads. Verbatim quotes are only those that appeared in excerpts. Where a claim could only be found on a weaker source (fan wiki, aggregator, forum), that is flagged.
>
> **Corrections to the brief:** (1) *Ecosystem* (Steam app 1133120) is by **Tom Johnson**, published by **Slug Disco**, not Tag of Joy. Tag of Joy made the point-and-click *Crowns and Pawns*. *Ecosystem* entered Early Access **16 Mar 2021**, and its full release was **8 Nov 2024**. (2) *SimLife* was designed by **Ken Karakotsios**, not Will Wright. (3) *Primordia* (Wormwood Studios) is a robot point-and-click adventure, not an evolution game. (4) No game called *Biotopia* was found.

## Q1. What does each game actually simulate? Is evolution emergent or player-directed, what makes it legible, what is the player's verb, and how long until something interesting happens?

### Takeaway
The games fall on one axis. At one end evolution is **player-authored**: the player picks the parts and the "selector" is the player (Spore, E.V.O., Cell to Singularity, Plague Inc., Equilinox). At the other end it is **emergent**: mutation and selection run, and the player changes the world (Species ALRE, Ecosystem, The Bibites, Darwin's Demons, SimLife). Hybrids put an emergent background around a player-edited lineage (Thrive's auto-evo, Niche's breeding). Only the emergent games are scientifically defensible. They also inherit the pacing and legibility problems: slow change, awkward creatures, and hard to tell what is happening.

### Cited Findings

**Player-directed / authored "evolution"**
- **Spore (Maxis, 2008).** The player edits the creature directly. Scientific American argues that evolution is an emergent phenomenon with no conscious "selector", but Spore "quite obviously has one: the user". That makes it "more a simulation of intelligent design than of real-world Darwinian selection". It calls the game a "mixed success" at replicating natural selection. — [Scientific American, "The Science of Spore"](https://www.scientificamerican.com/article/the-science-of-spore/)
- Spore: T. Ryan Gregory noted that every creature traces its lineage to a *different* single-celled organism arriving from space, so there is no common descent. Critics also found no biological variation and no natural selection. — [Carl Zimmer, "Bad Grades for Spore" (Nat Geo)](https://www.nationalgeographic.com/science/article/bad-grades-for-spore); [Discover](https://www.discovermagazine.com/bad-grades-for-spore-10163)
- **E.V.O.: Search for Eden (Almanic/Enix, SNES 1992).** A side-scrolling action-RPG in which the player navigates "a creature of their own design" through environments resembling Earth's past. It combines platforming with RPG experience and levelling mechanics. — [Wikipedia: E.V.O.](https://wikipedia.com/wiki/EVO:_Search_for_Eden)
  - Parts give stat effects: jaws raise bite strength, tails raise speed and jump. More options unlock as eras advance. — [Wackoid review](https://wackoid.com/game/evo-the-search-for-eden-snes-review/)
  - Dying deducts E.V.O. points instead of ending the game (fan wiki). — [Gamicus](https://gamicus.fandom.com/wiki/E.V.O.:_Search_for_Eden)
  - A player can end up as a rhino-like mammal, a bird creature or a human. — [GamesBeat RetroBeat](https://gamesbeat.com/the-retrobeat-e-v-o-search-for-eden-is-an-snes-curiosity-worth-your-time/)
- **Cell to Singularity (Computer Lunch).** An idle clicker that runs from single cells to a civilisation near the technological singularity. The developer claims its evolution tree uses "scientifically accurate nodes and branches representing different milestones of evolution". This is a marketing claim, not independently verified. — [Cell to Singularity site](https://celltosingularity.com/); [Wikipedia](https://en.wikipedia.org/wiki/Cell_to_Singularity)
- **Plague Inc. (Ndemic, James Vaughan).** "DNA points" accrue as the disease infects more people. The player spends them to "mutate" abilities such as antibiotic resistance or blood-borne transmission. — [GameRant](https://gamerant.com/plague-inc-taught-millions-how-diseases-spread/); [Kotaku](https://kotaku.com/plague-inc-makes-killing-billions-of-people-feel-educa-1732044365)
- **Equilinox (ThinMatrix).** A nature and ecosystem builder. "Evolving your wildlife" unlocks new plants and creatures through task chains. Each evolution takes time, and its conditions (for example, a number of certain animals nearby) must stay satisfied throughout. Earned points buy "genetic modification" of a species' traits. This comes from a weak source (TV Tropes) and the breeding rules were not confirmed. — [TV Tropes: Equilinox](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/Equilinox)
  - Reviewers describe the appeal as "creating a landscape and watching life gradually take hold". — [Nerdy Bookahs first-impression review](https://nerdybookahs.wordpress.com/2019/08/22/first-impression-review-equilinox/)
- **Evolution board game (North Star Games, 2014; Dominic Crapuchettes, adapted from Knorre & Machin's Russian game).**
  - Players add trait cards to species in a food-scarce ecosystem with carnivores. Hard Shell and Horns protect against carnivores, and Long Neck reaches food others cannot. The game has 129 trait cards. — [Wikipedia: Evolution (board game)](https://en.wikipedia.org/wiki/Evolution_(board_game)); [North Star Games](https://www.northstargames.com/products/evolution)
  - Trait choice is deliberate, but whether a trait pays off depends on what the other players' species do. Stuart West's Nature review (excerpted by secondary sources) notes that "as with real evolution, the best strategy depends on what everyone else is doing". — [Nature 528, 192 (2015)](https://www.nature.com/articles/528192a) (quote wording not verified on the Nature page itself)

**Hybrid: emergent world, player-edited lineage**
- **Thrive (Revolutionary Games, open source).**
  - The player edits their own species in an editor. **Auto-evo** evolves every other species: evolution is "semi-random but geared towards choosing good evolutions". — [Devblog #20: Let's Try to Solve Evolution](https://www.revolutionarygamesstudio.com/devblog-20-lets-try-to-solve-evolution)
  - Per the community wiki, each species gets 5 random mutations, the resulting populations are simulated, and the best option is kept. This is a statistical, population-level evaluation, not individual-based selection. — [Thrive Wiki talk: Automatic evolution](https://thrive.fandom.com/wiki/Talk:Automatic_evolution?oldid=7687)
  - Auto-evo was "finally affecting the player species" as of Nov 2021. — [Progress Update 11/6/2021](https://revolutionarygamesstudio.com/progress-update-11-6-2021)
  - A **"miche" system** rework that "totally overhauls how evolution works in Thrive" was prototyped in 2024. — [Progress Update 06/29/2024](https://www.revolutionarygamesstudio.com/progress-update-06-29-2024/)
  - Auto-evo ran "at least twice as fast" in Mar 2026, cutting time "looking at a loading screen when entering the editor". It also produced "more dangerous predators, and more species with a nucleus". — [Progress Update 3/21/2026](https://www.revolutionarygamesstudio.com/progress-update-3-21-2026)
  - From Jun 2026 it scores and alters behaviour settings, and non-predators became less aggressive. — [Progress Update 6/06/2026](https://www.revolutionarygamesstudio.com/progress-update-6-06-2026)
  - Multicellular auto-evo arrived in Aug 2026: species "can mutate and split" but "only split from the player". — [Progress Update 8/22/2026](https://www.revolutionarygamesstudio.com/progress-update-8-22-2026); [GamingOnLinux](https://www.gamingonlinux.com/2026/08/open-source-evolution-simulation-thrive-brings-multicellular-stage-advancements/)
  - Thrive's own devblog contrasts the two games. In Thrive the player guides their species towards intelligence. In Species the player acts *on* the world rather than as an agent within it. — [Devblog #5: Thrive vs Species](https://www.revolutionarygamesstudio.com/devblog-5-thrive-vs-species)
  - Thrive also has a devblog on phylogeny. — [Devblog #34: Sticky Phylogeny](https://revolutionarygamesstudio.com/devblog-34-sticky-phylogeny/)
- **Niche – a genetics survival game (Stray Fawn).** Turn-based roguelike survival with population genetics. Systems include dominant, recessive and co-dominant genes, genetic drift, gene flow, mutation, natural selection and sexual selection, across 100+ genes. The player chooses who breeds. — [PC Gamer](https://www.pcgamer.com/niche-is-a-natural-selection-game-about-survival-and-genetics); [Common Sense Education](https://www.commonsense.org/education/game/niche-a-genetics-survival-game)

**Emergent: mutation + selection run on their own**
- **SimLife: The Genetic Playground (Maxis, 1992; designer Ken Karakotsios).** Simulates an ecosystem in which players modify the genetics of plants and animals. — [Wikipedia: SimLife](https://en.wikipedia.org/wiki/SimLife)
  - The Underdogs review contrasts it with SimEarth's macro-management: SimLife lets you "design and manipulate the genes of plants and animals". — [Home of the Underdogs](https://homeoftheunderdogs.net/game.php?id=988)
- **SimEarth (Maxis, 1990).** Models James Lovelock's Gaia hypothesis, including a simplified "Daisyworld" option. Lovelock was consulted and wrote the manual's introduction. In "Random Planet" mode it is a software toy with no required goals. — [Wikipedia: SimEarth](https://en.wikipedia.com/wiki/SimEarth); [Discover Interview: Will Wright](https://www.discovermagazine.com/discover-interview-will-wright-15892)
- **Species: Artificial Life, Real Evolution (Quasar).**
  - The developer describes it as a "scientifically-grounded, emergent simulation of natural selection". Players can directly modify creatures but can also shift the environment gradually to influence evolution. — [Steam store page](https://store.steampowered.com/app/774541) (developer claim)
  - The lead developer introduced it as an artificial-life title built on a detailed natural-selection simulation. — [Penny Arcade forum intro by Quasar](https://forums.penny-arcade.com/discussion/comment/27775915)
- **Ecosystem (Tom Johnson / Slug Disco).**
  - The developer's pitch: "evolving virtual lifeforms, who grow from synthetic DNA and live in a physically-simulated ocean". Players release lifeforms "with random brains and bodies". All creatures in the trailer "evolved on their own". — [Steam store page](https://store.steampowered.com/app/1133120/Ecosystem/) (developer claim)
  - Player verbs: define biomes where fish evolve, and introduce and manipulate plants and nutrients. Tools that "force certain traits" unlock with progress. This is a mix of environment-shaping and direct steering. — [Steam store page](https://store.steampowered.com/app/1133120)
  - A dev update states the goal of making the world "feel more like a living system" with every aspect connected. Another change made creatures "swim dramatically more quickly". The speed-up is a pacing and legibility fix, though the source gives no rationale. — [Steam news feed](https://store.steampowered.com/news/posts/?feed=steam_community_announcements&appids=1133120&enddate=1615816284)
- **The Bibites (Léo Caussan, since ~2017).**
  - A "biologically-inspired 'realistic' artificial life simulator" with real-time genetic and behavioural evolution. Bibites start with an empty brain and basic genes, have neural-network brains, vision and an energy system, and lay eggs with random mutations. — [itch.io page](https://thebibites.itch.io/the-bibites); [Bibites Wiki](https://the-bibites.fandom.com/wiki/Bibites)
  - The feature list includes speciation and lineage trees. Reviewers single out its population graphs. — [Steam reviews](https://steamcommunity.com/app/2736860/reviews/?browsefilter=toprated)
- **Creatures (Steve Grand / Cyberlife, 1996).** Norns have genetically specified chemistry and neural networks.
  - Grand said genetics were added mainly to configure creatures and add heritable variation. Open-ended evolution was possible "even though it never happened in practice", because "life spans are too long and the creatures too complex for significant evolution to take place in reasonable timescales". — [Steve Grand, alt.games.creatures post](https://groups.google.com/g/alt.games.creatures/c/CfslavrwxMk/m/TpwREgiewlEJ)
  - Genetics are haploid, so "evolution" comes from mutation only. There is no dominance or recombination between loci. — [Creatures Wiki](https://creatures.wiki/Creatures) (fan wiki)
- **Darwin's Demons (Univ. of Idaho, Robison & Soule; on Steam).** A Space Invaders-like shooter whose enemies carry digital genomes. Each wave is a generation: enemies are scored on how well they did against the player and bred by a generational evolutionary algorithm. — [Big Think](https://bigthink.com/surprising-science/in-a-new-game-natural-selection-forces-the-bad-guys-to-evolve/); [Univ. of Idaho / Polymorphic Games](https://www.uidaho.edu/news/feature-stories/polymorphic-games)
  - A 2017 EvoApplications paper found evolution makes the game "progressively more difficult". The player is the selective pressure here, so this is real selection driven by the player's play. — [Soule et al. 2017, Springer](https://link.springer.com/doi/10.1007/978-3-319-55849-3_29)
- **Cell Lab: Evolution Sandbox (Petter Säterskog, Android).** A cell simulation game. Only a fan-wiki source was found. — [namu wiki (Korean)](https://namu.moe/w/%EC%85%80%EB%9E%A9)

**Legibility devices observed**
- Population graphs (The Bibites). — [Steam reviews](https://steamcommunity.com/app/2736860/reviews/?browsefilter=toprated)
- Lineage and phylogeny trees (The Bibites feature list; Thrive "Sticky Phylogeny" devblog). — [itch.io](https://thebibites.itch.io/the-bibites); [Devblog #34](https://revolutionarygamesstudio.com/devblog-34-sticky-phylogeny/)
- Stated evolution conditions and task chains (Equilinox). — [TV Tropes](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/Equilinox)
- A "tree of life" view added to the indie *Neuraquarium* in its 1.16 update. — [itch.io devlog](https://urocyongames.itch.io/neuraquarium/devlog/450849/116-update-species-and-tree-of-life-view-and-more)

### Inferences
- **Emergent evolution is hard to make legible.** Every emergent title leans on graphs and trees to show change. Authored titles make change legible for free, because the player made it.
- **Pacing is the core tension.** Creatures (no evolution in practice), Thrive (loading time spent on auto-evo) and Ecosystem (sped-up swimming) all show that real selection is slow and compute-heavy. Designers compress time or abstract the computation (Thrive's statistical auto-evo) to keep things moving.
- **Darwin's Demons and the Evolution board game make selection felt** by putting the player or rival players into the fitness function. For an environment-shaping sandbox, the analogue is letting player-placed hazards, predators or climate shifts be the selection pressure, then showing the population response.
- The brief's "player shapes environment, evolution runs on its own" design is closest to SimLife, Species ALRE and Ecosystem. That is the corner of the space with the best science and the worst pacing and legibility reputation.

### Gaps
- Time-to-first-interesting-event was not quantified for any game. No source gave minutes or hours to first speciation.
- Exact Species ALRE mechanics (tree view, speciation thresholds) and Ecosystem's terrain tools could not be verified, because Steam was unreachable.
- How Equilinox breeding or evolution actually works was not confirmed beyond TV Tropes.
- No information was found on "Evolution: The Video Game" or Biotopia. Cell Lab has only a fan-wiki source.

## Q2. Reception: what did players and scientists find magical vs boring or unrealistic?

### Takeaway
Scientists condemned Spore's authored model, and the publisher's own science liaison conceded the point. Board-game Evolution won scientific praise because fitness is contextual. Emergent indies are loved by a niche ("front row seat" to evolution, educational graphs) but criticised for awkward or limited outcomes, poor onboarding and performance. Professional critics split "great science lesson" from "fun game" (Niche).

### Cited Findings

**Spore**
- Science's "Gonzo Scientist" John Bohannon had scientists, including Niles Eldredge, play Spore. The report card gave organismic biology D-, cell biology D, genetics F and evolutionary history D. Eldredge and Gregory called it "a very impressive, entertaining, and elaborate Mr. Potato Head" that uses the language of evolution but none of its major principles. — [Carl Zimmer, National Geographic](https://www.nationalgeographic.com/science/article/bad-grades-for-spore); [carlzimmer.com](https://carlzimmer.com/bad-grades-for-spore/)
- One critic said the game features "virtually none of the key ingredients of evolution as we understand it". — [Nat Geo / Zimmer](https://www.nationalgeographic.com/science/article/bad-grades-for-spore)
- Kate Robertson's GDC talk on Spore's science gave the publisher-side view: "There was this hope that Spore reflected something fundamentally of the scientific method… The response was that the science of Spore wasn't accurate and was actively misleading." She said Spore lacked trained subject advocates and that she had found no one using it to teach science. — [Game Developer: "GDC: Lessons Learned From Spore: Its Science And More"](https://www.gamedeveloper.com/game-platforms/gdc-lessons-learned-from-i-spore-i-its-science-and-more)
- Will Wright's stated aims were broader: "life is diverse", "galaxies are large", and all the sciences as "one complete whole". He built many simple science prototypes first. These are developer claims. — [Game Developer GDC keynote](https://www.gamedeveloper.com/design/gdc-what-s-next-in-content-keynote---will-wright-says-greetings-earthings-); [GameSpot GDC 06](https://www.gamespot.com/articles/gdc-06-his-spore-ness-addresses-adoring-throng/1100-6146586/)
- Education experts quoted by Education Week said Spore's benefits were probably "recreational, rather than educational" given its liberties with evolution. — [Education Week](https://edweek.org/teaching-learning/spore-plays-games-with-evolution-theory/2009/01)

**Evolution board game**
- Stuart West's Nature review tested three evolution board games with children, grad students, postdocs and professors. It said North Star's Evolution "captures key aspects of the evolutionary process", works as a teaching aid for ages 10+, and suits topics like evolutionary arms races. — [Nature 528, 192](https://www.nature.com/articles/528192a)
- The publisher claims use in Oxford's evolutionary biology department. — [North Star Games](https://www.northstargames.com/products/evolution) (publisher claim)

**Species ALRE**
- Mostly Positive on Steam (~973 reviews at one snapshot). No Metacritic critic score. — [Steam](https://store.steampowered.com/app/774541?l=english); [Metacritic](https://legacy.prod.metacritic.com/game/pc/species-artificial-life-real-evolution)
- A review summary says it "captures the true essence of evolution and gives you a front row seat". Performance and crash complaints dominated early builds. — [gameslikefinder review](https://gameslikefinder.com/review/species-artificial-life-real-evolution/); [Steam discussion](https://steamcommunity.com/app/774541/discussions/0/3075370124707956701)

**Ecosystem**
- Mostly Positive, roughly 77% of ~600 reviews (aggregator snapshots vary: 469/139, 478/143). — [Steambase](https://steambase.io/games/ecosystem/reviews); [WASDland](https://www.wasdland.com/game/ecosystem-1133120)
- A 2022 player review: "the creature possibilities currently available in this game are very limited indeed… creatures evolve, sure, but often in ways that feel more awkward than awe-inspiring". — [Steam community reviews](https://steamcommunity.com/app/1133120/reviews/?browsefilter=toprated)

**The Bibites**
- 96% positive of 229 Steam reviews at the snapshot. Reviewers praised its educational value, population graphs, and how map conditions and threats shape creatures. The recurring complaint is no tutorial, which sends players to the website to learn the systems. — [Steam reviews](https://steamcommunity.com/app/2736860/reviews/?browsefilter=toprated)

**Niche**
- Very Positive on Steam (~4,358 reviews). A critic said: "As a science lesson, it's pretty nifty. As a game, I didn't care for it." Another said breeding is the most important thing you do but "can also be the biggest pain". Kotaku called it "cute but cruel". — [OpenCritic](https://opencritic.com/game/10099/niche-a-genetics-survival-game); [KeenGamer](https://www.keengamer.com/articles/reviews/niche-a-genetics-survival-game-review/); [Kotaku](https://kotaku.com/survival-game-about-genetics-is-cute-but-cruel-1818677444)

**Equilinox**
- Praised as a peaceful builder. One Steam reviewer calls it unfinished, saying "multiple comments say it's been abandoned". — [Steam reviews](https://steamcommunity.com/app/853550/reviews/)

**SimLife and SimEarth**
- SimLife: Computer Gaming World (1993) praised it for bridging entertainment and education. A blogger called it "more a research simulation than an actual game". Critic averages run 68–77%. — [Wikipedia: SimLife](https://en.wikipedia.org/wiki/SimLife); [demesos blog](http://demesos.blogspot.com/2010/09/forgotten-game.html); [MobyGames](https://www.mobygames.com/game/1045/simlife/)
- The Collection Chamber said of SimLife: "much like SimEarth, I found very little to keep me playing". — [Collection Chamber](https://collectionchamber.blogspot.com/p/simlife-genetic-playground.html)
- SimEarth is "generally more admired than played". — [SF Encyclopedia](https://www.sf-encyclopedia.com/entry/simearth)

**E.V.O.**
- Critics enjoyed its originality but criticised "tedious gameplay". Honest Gamers called the evolution system "highly enjoyable" inside a weak action-RPG. — [Wikipedia](https://wikipedia.com/wiki/EVO:_Search_for_Eden); [HonestGamers](https://honestgamers.com/11917/snes/evo-the-search-for-eden/review.html)

**Plague Inc.**
- The CDC invited developer James Vaughan to speak, saying the game "uses a non-traditional route to raise public awareness on epidemiology, disease transmission, and diseases/pandemic information". — [Wikipedia: Plague Inc: Evolved](https://en.wikipedia.org/wiki/Plague_Inc:_Evolved); [Games for Change](https://www.gamesforchange.org/games/plague-inc/)

**Creatures**
- The originally planned gene-enforced death "misfired and had no effect". Norns died of illness instead (fan wiki). — [Creatures Wiki](https://creatures.wiki/Creatures)

### Inferences
- **Authored evolution is fun but is called misleading.** Emergent evolution is called accurate but is often slow, opaque or awkward. No reviewed game has clearly solved both.
- **"Science lesson, not game" is the recurring critic verdict** for genetics-heavy sims (Niche, SimLife, SimEarth). Player goals and moment-to-moment feedback are what's missing, not fidelity.
- **"Awkward rather than awe-inspiring" (Ecosystem)** points to a presentation problem. Emergent morphologies need framing (naming, lineage context, comparison with ancestors) to feel like achievements rather than glitches.
- **Onboarding matters.** The Bibites' main complaint is the missing tutorial, not the simulation.

### Gaps
- No full-text negative Steam reviews were retrieved for Species ALRE or Ecosystem, because Steam was unreachable. The specific complaints in the brief ("too slow", "nothing happens", "all outcomes look the same") could not be confirmed with quotes, except Ecosystem's "limited/awkward" review.
- No developer postmortem or GDC talk was found for Species, Ecosystem or The Bibites.
- The original Science "Flunking Spore" article could not be retrieved. Grades come from Zimmer's secondary coverage.

## Q3. Design writing on emergent simulation, legibility and story surfacing

### Takeaway
Sylvester's argument is that players experience the story they perceive, not the simulation that runs. His approach is a deliberately small, comprehensible simulation plus techniques that trigger apophenia. Dwarf Fortress shows the cost of raw logging (a "dry chronology"), and Wright frames sims as toys that open a "possibility space" in which players set their own goals.

### Cited Findings

**Tynan Sylvester (RimWorld)**
- Sylvester built RimWorld as a "story generator". He decides every conflict between 'game' and 'story generator' in favour of the story generator. — [Game Developer: RimWorld, Dwarf Fortress and procedurally generated storytelling](https://gamedeveloper.com/design/rimworld-dwarf-fortress-and-procedurally-generated-story-telling); [Rock Paper Shotgun, "How RimWorld Generates Great Stories"](https://hn.jakechampion.name/reader/https://www.rockpapershotgun.com/2016/08/12/how-rimworld-generates-great-stories)
- Apophenia is the human tendency to perceive meaningful patterns in random data. Sylvester frames it as players extracting "more story meaning from a game event than is really represented in the mechanics". The perception of personality and intent where there is none is key to making a sim work. — [Stanford GDT, "How Do You Create Apophenia?"](https://gdt.stanford.edu/how-do-you-create-apophenia/); [Game Developer](https://gamedeveloper.com/design/how-i-rimworld-i-fleshes-out-the-i-dwarf-fortress-i-formula)
- Concrete techniques: all characters are named; colonist count is capped at about 12; simple graphics are justified by apophenia; content is anchored to human preoccupations (health, relationships); and incidents are designed "so they could interact and overlap". — [Wikipedia: RimWorld](https://en.wikipedia.org/wiki/RimWorld); [Game Developer](https://gamedeveloper.com/design/rimworld-dwarf-fortress-and-procedurally-generated-story-telling)
- Sylvester's 2013 "The Simulation Dream" essay argues for a simulation that is not overly complex and that a player can observe and comprehend. The full essay was not retrievable, so the summary is from secondary sources. — [Game Developer: "The Simulation Dream"](https://gamedeveloper.com/design/the-simulation-dream)

**Tarn Adams (Dwarf Fortress)**
- World generation runs a seeded pre-history for a chosen number of years before play. — [Game Developer](https://www.gamedeveloper.com/programming/how-tarn-adams-upgraded-and-optimized-dwarf-fortress-for-its-official-steam-release)
- Legends mode archives histories, maps and figures. They are described as "bloody and simplistic", occasionally yielding a heroic tale or striking detail, and as a "dry chronology from which stories must be drawn". — [Stanford DHS interview with Tarn Adams](https://dhs.stanford.edu/algorithmic-literacy/an-interview-with-tarn-adams/)
- Adams says historical figures acting as their own protagonists is a major source of emergent narrative, and he acknowledges that logging a simulation to generate stories has drawbacks. — [Game Developer Q&A](https://www.gamedeveloper.com/design/q-a-dissecting-the-development-of-i-dwarf-fortress-i-with-creator-tarn-adams)
- Adams wants to push world-generation events into playable space, because some world-gen stories could not yet continue into play. — [PC Gamer](https://www.pcgamer.com/dwarf-fortress-creator-tarn-adams-talks-about-simulating-the-most-complex-magic-system-ever/)

**Will Wright (SimEarth, SimLife-era Maxis, Spore)**
- Wright empowers players by creating "possibility spaces": simple rules combining into complex outcomes. Tools "explore the possibility space around a given starting point". — [Discover Interview: Will Wright](https://www.discovermagazine.com/discover-interview-will-wright-15892); [Wikipedia: Will Wright](https://Www.Wikipedia.org/wiki/Will_Wright_(game_designer))
- In toy games "players must set their own goals". SimEarth is "a software toy, without any required goals" in Random Planet mode. — [SF Encyclopedia](https://www.sf-encyclopedia.com/entry/simearth); [Wikipedia: SimEarth](https://en.wikipedia.com/wiki/SimEarth)

### Inferences
- For an evolution sandbox, the "colonists" are lineages. Sylvester's techniques map onto them directly:
  - name species automatically;
  - keep the number of *tracked* lineages small and focus on a few;
  - attach events to relatable stakes (a lineage starving, being out-competed, or recovering);
  - make environmental events overlap so causal chains form.
- Dwarf Fortress's dry chronology warns that a raw event log is not a story. Logs need curation (salience filtering, causal phrasing such as "after the ice age, long-furred grazers replaced…").
- Wright's toy framing explains why SimEarth and SimLife were "admired more than played". A goalless toy needs either self-set goals the UI supports (challenges, scenarios) or strong intrinsic spectacle.

### Gaps
- Chris Crawford's writing on simulation and interactivity was not searched, for lack of time.
- The full text of "The Simulation Dream" and Sylvester's *Designing Games* (O'Reilly) could not be retrieved. No verbatim quotes from them are included.

## Q4. Education research: misconceptions, and whether games and sims help or hurt

### Takeaway
The dominant misconceptions are need-driven change, use and disuse, the whole population changing gradually, ignoring variation, and teleology or anthropomorphism. These are exactly the intuitions that player-directed "evolve your creature" games encode. Digital-evolution tools where students watch real mutation and selection (Avida-ED) show consistent pre/post gains. Agent-based sims beat no-sim instruction in some studies but do not reliably remove teleological reasoning. Spore can spark discussion only with explicit correction.

### Cited Findings

**Misconceptions**
- Bishop & Anderson (1990, *JRST* 27(5):415–427) found most student thinking diverged from theory, both before and after a course:
  - (a) trait changes attributed to a "need-driven adaptive process";
  - (b) no role assigned to variation within a population;
  - (c) traits seen as gradually changing in all members.
  - Religion did not appear to be the main source of these misconceptions. — [SERC summary of Bishop & Anderson 1990](https://serc.carleton.edu/resources/19510.html); [PMC review citing it](https://pmc.ncbi.nlm.nih.gov/articles/PMC2879385)
- Later reviews list three common causal agents students cite: use or disuse of body parts, the needs or desires of individuals or species, and direct effects of the environment. — [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5132361); [Nehm & Schonfeld 2008 JRST](https://www.ccny.cuny.edu/sites/default/files/2022-03/Nehm-Schonfeld%2C%202008%20JRST.pdf)
- Gregory (2009, *Evolution: Education and Outreach* 2:156–175) catalogues misconceptions, including "Teleology and the 'Function Compunction'" and the related bias of anthropomorphism (human-like intent attributed to selection). He cautions that labelling inheritance of acquired characteristics as "Lamarckian" is itself historically inaccurate. — [Springer](https://link.springer.com/article/10.1007/s12052-009-0128-1); [author reprint PDF](https://www.gregorylab.org/reprints/UnderstandingSelection.pdf)
- The PhET Natural Selection teacher guide lists preconceptions: all members of a population are nearly identical, and individuals gradually adapt to new conditions. It stresses that "variation is the fuel for natural selection". — [PhET Teacher Guide](https://phet.colorado.edu/assets/virtual-workshop/Teacher-Guide-Natural-Selection.pdf)

**Evidence on games and sims**
- **Avida-ED (digital organisms):**
  - Intro-biology students (n=124) were measured pre and post with the CINS and the "Dino Problem". — [Evolution: Education and Outreach (2009)](https://evolution-outreach.biomedcentral.com/articles/10.1007/s12052-009-0154-z)
  - AP Biology students made their largest gains on a novel-context transfer question and outscored earlier cohorts on natural-selection exam items. — [American Biology Teacher 80(2)](https://online.ucpress.edu/abt/article/80/2/92/19010/Evolution-in-Action-in-the-Classroom-Engaging)
  - A 2023 study found similar gains regardless of major, level, sex or final grade. — [ABT 2023 / ERIC EJ1378301](https://eric.ed.gov/?id=EJ1378301)
  - Caveat: most of these are pre/post designs without control groups.
- **Spore in classrooms:**
  - Poli et al. (2012) found Spore had characteristics that stimulate higher-order thinking "even though it rated poorly for accurate science". — [American Biology Teacher 74(2)](https://bioone.org/journals/the-american-biology-teacher/volume-74/issue-2/abt.2012.74.2.7/Bringing-Evolution-to-a-Technological-Generation--A-Case-Study/10.1525/abt.2012.74.2.7.full)
  - Herrero et al. (2014) suggest it "could become an interesting learning tool" in a biology class. — [JONAER via DOAJ](https://doaj.org/article/2a1d03a95cc046b99d2e5d3d509c9222)
  - A 2016 paper built a curriculum around Spore's weaknesses. — [Dergipark](https://dergipark.org.tr/en/download/article-file/1175536)
- **Agent-based vs PhET:** a small online study (28 high-school students) found an agent-based "PAIR-C" module may reduce misconceptions more than a PhET module. — [ISLS repository](https://repository.isls.org/bitstream/1/7496/1/410-417.pdf)
- **Large undergraduate lab comparing two simulations:** misconceptions remained a common difficulty. — [ResearchGate](https://www.researchgate.net/publication/318509126_Testing_the_effectiveness_of_two_natural_selection_simulations_in_the_context_of_a_large-enrollment_undergraduate_laboratory_class)
- **Evolution Readiness / Frog Pond (NetTango to NetLogo):**
  - Designed to introduce natural selection to elementary and middle-school learners. — [ResearchGate: Teaching "Evolution readiness" to fourth graders](https://www.researchgate.net/publication/275481412_Teaching_'Evolution_readiness'_to_fourth_graders)
  - Students still held "a teaching-relevant teleological, centralized deterministic mindset" in causal explanations. — [Montclair ontological-framework study](https://digitalcommons.montclair.edu/cgi/viewcontent.cgi?article=1204&context=teaching-learning-facpubs)
  - In one elementary-focused sample, neither group significantly improved at explaining natural selection across contexts. — [ERIC EJ1304804](https://files.eric.ed.gov/fulltext/EJ1304804.pdf)

### Inferences
- **"Choose a trait and the creature gets it"** (Spore, E.V.O., Plague Inc. DNA points, Cell to Singularity unlocks) directly rehearses Bishop & Anderson's need-driven and individual-change misconceptions. A sandbox where the player changes the *environment* and the population responds avoids that, provided the UI never implies that individuals change on demand.
- **Show the variation.** Misconception (b), no role for variation, means a sandbox should make within-population variation visible (trait distributions, individuals differing), not just species averages.
- **Avida-ED's success comes from watching real mutation plus selection and running experiments** (change a condition, compare). That suggests replicate runs and A/B comparison tools.
- **Teleology survives even good sims** (Frog Pond). Narration and labels must avoid purpose language ("evolved *to*", "*wants* to", "*needs*") and use causal, population-level wording ("individuals with longer fur survived the winter more often, so…").

### Gaps
- No controlled study was found on PhET Natural Selection alone, or on commercial emergent games (Species, Bibites) and learning.
- Evolution Readiness outcome data (Horwitz et al.) were not retrieved in detail.
- No study was found measuring whether Spore *worsens* misconceptions. The evidence is expert criticism plus small positive classroom studies.

---

### Design lessons for a sandbox where the player shapes the environment and evolution runs on its own
These are synthesised from the findings above. Each cites its supporting evidence.

1. **Keep the player out of the genome. Make them the environment, not the selector.** Spore's "selector is the user" is exactly why scientists called it intelligent design. Need-driven trait acquisition is the top student misconception. ([SciAm](https://www.scientificamerican.com/article/the-science-of-spore/); [Bishop & Anderson via SERC](https://serc.carleton.edu/resources/19510.html))
2. **Make player-caused pressure felt in the fitness function, then show the response.** Darwin's Demons and the Evolution board game are praised because fitness depends on the opponent or context. Let player actions (cooling a region, adding a predator, raising a mountain) be the visible cause of a measurable population shift. ([Soule et al. 2017](https://link.springer.com/doi/10.1007/978-3-319-55849-3_29); [Nature 528, 192](https://www.nature.com/articles/528192a))
3. **Visualise variation, not just averages.** Show trait distributions within populations, and how each distribution shifts, because students ignore within-population variation. ([Bishop & Anderson](https://serc.carleton.edu/resources/19510.html); [PhET guide](https://phet.colorado.edu/assets/virtual-workshop/Teacher-Guide-Natural-Selection.pdf))
4. **Ship a phylogeny/lineage tree and population graphs as first-class UI.** These are the legibility tools players praise in The Bibites, and the ones Thrive, Bibites and Neuraquarium converged on. ([Bibites reviews](https://steamcommunity.com/app/2736860/reviews/?browsefilter=toprated); [Thrive Devblog #34](https://revolutionarygamesstudio.com/devblog-34-sticky-phylogeny/))
5. **Compress time aggressively and early.** Creatures' evolution never happened in practice because lifespans were too long. Thrive spent effort cutting auto-evo wait times. Design for short generations, fast-forward, and a first visible adaptation within minutes. ([Grand](https://groups.google.com/g/alt.games.creatures/c/CfslavrwxMk/m/TpwREgiewlEJ); [Thrive 3/21/2026](https://www.revolutionarygamesstudio.com/progress-update-3-21-2026))
6. **Consider a hybrid model: individual-based near the camera, statistical in the background.** Thrive's auto-evo evaluates mutations at the population level to stay tractable. ([Thrive Wiki](https://thrive.fandom.com/wiki/Talk:Automatic_evolution?oldid=7687); [Devblog #20](https://www.revolutionarygamesstudio.com/devblog-20-lets-try-to-solve-evolution))
7. **Name lineages and focus on a handful.** RimWorld's named characters and ~12-colonist cap drive apophenia. Auto-name species, let players "follow" a few lineages, and summarise the rest. ([Game Developer on RimWorld](https://gamedeveloper.com/design/rimworld-dwarf-fortress-and-procedurally-generated-story-telling))
8. **Curate a chronicle; don't just dump a log.** Dwarf Fortress legends read as a "dry chronology". Filter for salient events (speciation, extinction, invasions, record traits) and phrase them causally, linking each to the environmental change that preceded it. ([Stanford DHS / Adams](https://dhs.stanford.edu/algorithmic-literacy/an-interview-with-tarn-adams/))
9. **Use non-teleological language everywhere.** Write "individuals with X survived more often", never "evolved to" or "needs". Teleology persists even after good simulations. ([Gregory 2009](https://link.springer.com/article/10.1007/s12052-009-0128-1); [Montclair study](https://digitalcommons.montclair.edu/cgi/viewcontent.cgi?article=1204&context=teaching-learning-facpubs))
10. **Frame emergent morphologies so they read as achievements, not glitches.** Ecosystem's evolved creatures felt "more awkward than awe-inspiring". Show the ancestor and descendant side by side with the trait delta and the pressure that favoured it. ([Ecosystem Steam review](https://steamcommunity.com/app/1133120/reviews/?browsefilter=toprated))
11. **Give the toy optional goals and scenarios.** SimEarth and SimLife were "admired more than played", and players found "very little to keep me playing". Wright's toys need player-set goals. Offer challenges such as "produce a flightless lineage" or "survive an ice age". ([SF Encyclopedia](https://www.sf-encyclopedia.com/entry/simearth); [Collection Chamber](https://collectionchamber.blogspot.com/p/simlife-genetic-playground.html))
12. **Onboard with a guided first run.** The main complaint about The Bibites is the lack of a tutorial. Niche's critics split "science lesson" from "game". ([Bibites reviews](https://steamcommunity.com/app/2736860/reviews/?browsefilter=toprated); [KeenGamer on Niche](https://www.keengamer.com/articles/reviews/niche-a-genetics-survival-game-review/))
13. **Support experiments: replicate runs, seeds and side-by-side comparisons.** Avida-ED's gains come from hypothesis-driven runs. DF's seeded worlds show how replayability supports this. ([Avida-ED ABT](https://online.ucpress.edu/abt/article/80/2/92/19010/Evolution-in-Action-in-the-Classroom-Engaging); [DF seeds](https://www.gamedeveloper.com/programming/how-tarn-adams-upgraded-and-optimized-dwarf-fortress-for-its-official-steam-release))
14. **Preserve common descent.** One of Spore's fatal scientific errors was that each creature came from a separate space-borne cell. Start every world from one or a few ancestors so the tree is real. ([Zimmer/Nat Geo](https://www.nationalgeographic.com/science/article/bad-grades-for-spore))
15. **Keep the simulation comprehensible, and spend performance on clarity.** Sylvester argues for a sim players can observe and comprehend. Species' early reputation suffered from performance and crashes. ([Simulation Dream](https://gamedeveloper.com/design/the-simulation-dream); [Species Steam discussion](https://steamcommunity.com/app/774541/discussions/0/3075370124707956701))
