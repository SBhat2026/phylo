# GitHub research: guessing games for Phylo/Taxondle

Date: 2026-11-28 · Method: `gh search repos` (≈45 queries; search rate limit hit once) + shallow clones read locally.
Legend: **[V]** verified = I read it in the cloned code/README/`gh api` output. **[I]** inferred = from repo description, file names, README claims I did not trace in code, or my background knowledge (confirm before relying on it).
Stars/pushes as of 2026-11-28. License = what GitHub's API reports; "none" = no license file → all rights reserved → **ideas only, never copy**.

Scope: 40+ repos surfaced by search; 32 looked at in detail or skimmed (28 cloned and read at least partly; 1 empty clone; 1 README-only repo), the rest from search metadata only. 10 deep reads (★ in the Depth column).

Phylo today (for context) **[V]**: `animals.json` = 2,760 animals, fields `common_name, scientific_name, kingdom…species, diet, continents[], notes, tier(1-3)`; `taxons.json` = rank tree; `index.html` single file (~175 KB) with seeded shuffle, hints, localStorage, tree-of-life SVG, smart search (UX_NOTES.md).

---

## 1. Top 10 adoptable ideas (ranked by impact ÷ effort)

| # | Idea | Source(s) | Impact | Effort | Notes for Phylo |
|---|------|-----------|--------|--------|-----------------|
| 1 | **Hint ladder that costs guesses** — hint reveals the next unrevealed rank (kingdom→…→genus); each hint burns N guesses (Metafunga: 1 hint = 3 guesses; max 20). Alternative: free hints that unlock by guess count (new-birdle: after guess 3 → family, 4 → genus, 5 → first 3 letters of name) and are flagged in the share text. | Metafunga ★ [V], new-birdle ★ [V] | High | Low | Phylo has hints already; make cost explicit + mark `*` in share. Keeps skill signal in streaks. |
| 2 | **Spoiler-free share grid + local stats/streak/archive** — per guess one row of rank-match glyphs (new-birdle: 🐦/❌ per order/family/genus/species; Globle: 🟩🟧🟨⬜🟥 by proximity bucket; evoguess: 🌿/🦴 + streak). Stats in `localStorage`, no account. | new-birdle, Globle, evoguess, audio-birdle [V] | High | Low | One row per guess = 7 glyphs, one per rank, colored by depth reached. Include `#N`, hints used, link. |
| 3 | **Clade-constrained autocomplete + aliases/synonyms/typo tolerance** — after a rank matches, autocomplete only offers animals inside that clade (new-birdle sends `order/family/genus` filters to the suggest endpoint). Metafunga indexes aliases + historical scientific synonyms + fuzzy match. | new-birdle [V], Metafunga [V] | High | Low–Med | Phylo already has typo + group-word search (UX_NOTES) — add the clade filter as a toggle ("only show animals that could still be right") and a synonyms field in animals.json. |
| 4 | **Deterministic, no-repeat daily schedule** — bake a seeded Fisher-Yates permutation of all ids once, index by `floor((today_utc − epoch)/86400000) % N` (Metafunga, seed 42 LCG; new-birdle pre-populates `Game(date, bird)` rows). Use UTC date parts consistently; add `salt`. Optionally bias by weekday difficulty using `tier`. | Metafunga [V], new-birdle [V], audio-birdle [V], evoguess [V] | High | Low | Avoid pitfalls found: Metafunga says UTC but calls `getFullYear()` (local) [V]; OzBirdle references an undefined `now` [V]; Globle uses local date + modulo of a timestamp [V]. Precompute `schedule.json` so edits to animals.json never reshuffle past/future days. |
| 5 | **Second feedback channel: attribute comparison (Pokedle/Loldle-style)** — green exact / yellow partial (multi-value overlap, or adjacent on an ordered scale) / gray, plus ↑/↓ for numeric. internetofelephants/animaldle adds *which* traits are revealed per guess (random subset, count varies by difficulty) so the board is a puzzle, not a lookup. | internetofelephants ★ [V], Pokedle ★ [V], Terrariadle docs [V] | High | Med | Needs more fields: size/mass, habitat, activity, locomotion, covering, conservation status (see §4). Keep taxonomy as the primary channel; traits = "characteristics" mode the brief wants kept. |
| 6 | **Regional dailies + category packs** — new-birdle gives 8 regional dailies from one DB (join table bird↔region); audio-birdle has ~19 regions; evoguess has category pages (mammals, marine, dinos+birds, insects+plants). | new-birdle [V], audio-birdle [V], evoguess [V] | Med–High | Low | `continents[]` already exists → "Africa daily", "Birds daily", etc. Each pack = filter + its own epoch/streak. Also an SEO/landing-page win (evoguess pages are per-mode, [V]). |
| 7 | **Solver-derived par & difficulty, "what the bot would do"** — Metazooa solvers model feedback as LCA-of-guess-and-target, then pick the guess minimizing worst-case remaining candidates (alexjercan) or expected remaining (AEFeinstein; reported avg **4.224** guesses for "descend the biggest branch", **4.627** for "closest to 50% split") [V]. | metazooa-solver ★, alexjercan/metazooa ★ [V] | Med–High | Med | Offline script computes par per animal → difficulty tier, daily-pick sanity (reject answers whose par > 8), and a post-game "optimal opener" reveal. Never ship solver as a cheat tool in the UI during play. |
| 8 | **Continuous closeness (divergence time) instead of rank steps only** — evoguess stores `mrca.mya` per pair; Globle colors by distance on a sqrt scale (`scaleSequentialSqrt`, 15,000 km max) [V]. | evoguess ★, Globle ★ [V] | Med–High | Med–High | Phylo's tree view already encodes warmth spatially (UX_NOTES). Add a numeric "last shared ancestor ≈ X mya" from TimeTree/Open Tree for post-guess and for the share colors. Needs a divergence-time table (§4). |
| 9 | **Post-game reveal card with computed, sourced facts + clade previews** — audio-birdle builds facts as arithmetic over datasets (weight percentile within roster, IUCN, range, trophic niche) rather than prose; Metafunga shows Wikipedia summary + 6 thumbnails of relatives in each revealed clade. | audio-birdle ★ [V], Metafunga ★ [V] | Med | Med | Educational payoff; makes `notes` field data-driven; cites sources (licenses §4). |
| 10 | **Image hint with license allow-list pipeline** — progressive un-blur per guess (Metafunga) [V]; internetofelephants fetch Wikipedia lead images, accept only PD/CC0/CC BY/CC BY-SA, store author/license/source per image, keep a "manual-notes" reject list and a review page [V]. | Metafunga, internetofelephants [V] | Med | Med–High | Highest asset cost: 2,760 images. Start with tier-1/2 animals; store attribution JSON; lazy load. |

**Also worth stealing (smaller / later):**
- *"Which is closer?" triplet mini-mode* — target + 2 options, answer = smaller MRCA time (evoguess; 5 per daily, endless mode, share text with streak) [V]. Great low-friction second daily.
- *Rank-weighted score mode* — LILA game: species 10, genus 5, family 3, order 2, class 1, kingdom 0 [V]. Handy for an endless "points" mode and leaderboards.
- *20-questions mode on the trait fields* — akinator.dev picks next question by **weighted** information gain (gain × share of entries that have an answer) and declares "similar" at ≥70% agreement after ≥4 answers [V]; open20q is a naive Bayes + entropy maximiser and the author warns the N×Q matrix is heavy [V]. At 2,760 animals × ~15 binary traits this is trivially cheap client-side.
- *Hard vs. normal mode in one game* — audio-birdle: normal = 4 choices/4 guesses, hard = free text/6 guesses + taxonomic hints [V].
- *Practice / archive replay with no stats impact* — Metafunga, audio-birdle, evoguess [V].
- *Notebook board* — internetofelephants lets the player strike animals off a visible pool; the game never removes them or shows counts [V]. Useful in an easy mode.
- *Never show a double negative* — a gray "No" on a yes/no trait is rendered as green "Yes" on the other value (internetofelephants commit message) [V].
- *Server-side verification* so the answer never ships in the bundle — Pokedle, Terrariadle (`/check-guess`) [V]. Phylo is static: answer is derivable from the schedule. Mitigation: hash/salt id and accept the leak (Wordle did), or move check to a Vercel function.
- *Generator + fairness checker* — mutations-engine rejects any puzzle with a non-unique solution or that needs guessing, via a deduction-only solver [V]. Analogue for Phylo: reject answers with sibling-ambiguity (e.g., two near-identical species in the pool).

---

## 2. Repo table

Depth: ★ deep read · R read (core files) · S skim (README/files) · M metadata only.

| Repo | Stars | License | Last push | Stack | Game / mechanic | Depth |
|---|---|---|---|---|---|---|
| [scoobystacks/Metafunga](https://github.com/scoobystacks/Metafunga) (fungi; "companion to Metazooa/Metaflora") | 0 | none | 2026-05-11 | React 19/TS/Vite/Tailwind, GH Pages | Daily; guess → deepest shared rank; tree fills in; photo unblurs; hints cost 3 guesses | ★ |
| [mitchbeebe/new-birdle](https://github.com/mitchbeebe/new-birdle) | 10 | MIT | 2026-09-11 | Django/HTMX/Bootstrap, Postgres | Daily bird, compare order/family/genus/species; hints; regions; photos | ★ |
| [zarguell/audio-birdle](https://github.com/zarguell/audio-birdle) | 1 | MIT | 2026-11-28 | Python+Jinja static site, React-ish JS, Cloudflare Workers, Discord Activity | Daily audio bird; hard mode taxonomic hints; regions; reveal facts from AVONET | ★ |
| [internetofelephants/animaldle](https://github.com/internetofelephants/animaldle) | 0 | none | 2026-10-04 | Vanilla ES5 JS, no build; Excel→JS generator | Animal attribute board; green/yellow/gray; difficulty by pool size/fame/traits revealed | ★ |
| [dayong/evoguess](https://github.com/dayong/evoguess) | 0 | none | 2026-11-26 | Astro + Tailwind, i18n en/zh | Which of two is closer to target (MRCA mya); daily 5, endless, categories | ★ |
| [Noamshalom/mutations-engine](https://github.com/Noamshalom/mutations-engine) | 0 | MIT | 2026-10-21 | React/Vite, pure-JS engine, node tests | Build a perfect phylogeny from binary traits; fairness-verified daily puzzles | ★ |
| [the-abe-train/globle](https://github.com/the-abe-train/globle) | 198 | **CC BY-NC-SA 4.0** | 2023-05-31 | React/TS, d3, Netlify | Globe; color by min polygon distance; daily by date modulo | ★ |
| [maxm33/pokedle](https://github.com/maxm33/pokedle) | 5 | MIT | 2026-11-26 | Node/Express, Redis, Firebase auth | Loldle-style attribute grid; server-side verify; higher/lower; partial | ★ |
| [AEFeinstein/metazooa-solver](https://github.com/AEFeinstein/metazooa-solver) | 3 | MIT | 2023-10-14 | Python, NCBI taxdump | Solver for Metazooa (feedback = common group); 3 strategies benchmarked | ★ |
| [alexjercan/metazooa](https://github.com/alexjercan/metazooa) | 0 | MIT | 2026-03-31 | Python (uv), HTML solver page | Minimax-on-LCA solver; NCBI CommonTree | ★ |
| [agentmorris/lila-game](https://github.com/agentmorris/lila-game) | 4 | none | 2026-04-14 | Flask/SQLite/Docker | Camera-trap photo ID; rank-weighted points; AI hints | R |
| [YuriRDev/akinator.dev](https://github.com/YuriRDev/akinator.dev) | 66 | none | 2025-09-24 | Next.js, Prisma | Akinator clone; weighted info gain; 70% similarity | R |
| [Anaphory/open20q](https://github.com/Anaphory/open20q) | 18 | BSD-2 | 2020-09-15 | Python | Bayes + entropy 20Q / identification keys | R |
| [BradyDriebergen/Terrariadle_2.0](https://github.com/BradyDriebergen/Terrariadle_2.0) | 4 | MIT | 2026-11-24 | Go backend, SvelteKit | 5 daily games; docs of Wordle-style compare table | R (docs) |
| [harrison-barnes/metazooa](https://github.com/harrison-barnes/metazooa) | 0 | MIT | 2025-08-20 | Python | Metazooa analysis: GBIF enrichment, Monte-Carlo, cheat detection | S |
| [WarbleCode/OzBirdle](https://github.com/WarbleCode/OzBirdle) | 0 | none | 2025-12-12 | Vanilla JS | 20 Aussie birds, hash(date+salt) daily, 6 guesses, family/size/colour/habitat hints | R |
| [johnnyFR26/animaldle](https://github.com/johnnyFR26/animaldle) + [api.animaldle](https://github.com/johnnyFR26/api.animaldle) | 4 / 3 | none | 2024-12 | Angular 17 + AdonisJS (Lucid ORM), ChatGPT service | Random animal, accounts/ranking, characteristic JSON (habitat/phylum/IUCN/diet/class) | R |
| [aaneres/animaldle](https://github.com/aaneres/animaldle) | 0 | none | 2026-10-14 | React/TS/Vite/Tailwind 4 | 4 progressive behaviour clues, Levenshtein ≤1 tolerance; WIP | S |
| [Dushenn/animaldle](https://github.com/Dushenn/animaldle) | 0 | none | 2026-10-19 | React/Vite | Serbian text-clue animals (4 hints each) | S |
| [markjdvs/animaldle](https://github.com/markjdvs/animaldle) | 5 | MIT | 2026-03-01 | – | Only README+LICENSE ("daily game … animal kingdom") — empty | S |
| [pedrosilva17/wordlelife](https://github.com/pedrosilva17/wordlelife) | 3 | MIT | 2025-03-11 | Nuxt 3, SQLite, Tailwind/NuxtUI | Pokedle for wrestlers; random answer via `/api?action=random`; scraped DB | S |
| [benhall-7/taxonia](https://github.com/benhall-7/taxonia) | 2 | none | 2025-12-06 | React/TS, iNaturalist API | iNat-observation taxonomy quiz (quizzes/observations/places actions) | S |
| [lubianat/guess-the-species](https://github.com/lubianat/guess-the-species) | 0 | none | 2024-10-25 | Flask + SQLite cache | SPARQL to Wikidata (instance-of taxon, image P18, sitelinks>5) for an image-ID game | S [V query] |
| [aubertinyoung/speciesguesser-ui](https://github.com/aubertinyoung/speciesguesser-ui) | 0 | none | 2023-01-09 | CRA React | Guess species from citizen-science observations | S (stub) |
| [talkor/birdle](https://github.com/talkor/birdle) | 5 | none | 2024-03-08 | Vue | Wordle reskin (bird = the word) | S |
| [girubato/speciesdle_v0](https://github.com/girubato/speciesdle_v0) | 0 | none | 2025-03-29 | React + d3-geo (node_modules committed) | Map-based "where is this species" game; main branch is README stub | S |
| [physicspolice/TreeOfLifeGame](https://github.com/physicspolice/TreeOfLifeGame) | 0 | none | 2015-02-16 | PHP/Angular | "Choose the two most closely related species of many" (description [V], mechanics [I]) | S |
| [NewsJelly/semantle-ko](https://github.com/NewsJelly/semantle-ko) | 221 | NOASSERTION (LICENSE.txt present, unread) | 2024-10-25 | Python/word2vec, JS | Semantle: rank-by-similarity hot/cold (fork of semantle-de) | S |
| [c-m-x-r/dinozooa](https://github.com/c-m-x-r/dinozooa) | 0 | none | 2025-12-25 | – | "Metazooa clone with dinosaurs" – clone is empty [V]; closest thematic neighbour | M |
| [omar-besbes/globle](https://github.com/omar-besbes/globle), [kubaplayer05/loldle-clone](https://github.com/kubaplayer05/loldle-clone), [Bengeljo/r6dle](https://github.com/Bengeljo/r6dle), [DaviLuquini/RickAndMortyDle](https://github.com/DaviLuquini/RickAndMortyDle), [LockBlock-dev/dle-answers](https://github.com/LockBlock-dev/dle-answers), [mikesprague/birdle](https://github.com/mikesprague/birdle), [sahilpatel09/Birdle-Appwrite-Hackathon](https://github.com/sahilpatel09/Birdle-Appwrite-Hackathon), [drom/animal](https://github.com/drom/animal), [adamaaronson/breadbox](https://github.com/adamaaronson/breadbox), [daveshap/TwentyQuestions](https://github.com/daveshap/TwentyQuestions) | 0–9 | mixed | – | – | Loldle/Globle clones, 20Q/LLM 20Q; surfaced by search, not read | M |

**Not on GitHub (closed source, inferred [I])**: Metazooa/Metaflora (the-abe-train, same author as Globle) is Phylo's closest competitor: guess species, feedback = shared taxonomic group; its mechanic is confirmed indirectly by the solver READMEs above [V]. Phylo's differentiators vs Metazooa: spatial tree view, trait channel, richer DB, regional packs.

---

## 3. Per-repo notes (deep reads)

### 3.1 ★ scoobystacks/Metafunga — closest analogue to Phylo
- URL: https://github.com/scoobystacks/Metafunga · 0★ · last 2026-05-11 · **no license → ideas only** [V].
- **Game loop [V]**: one fungus/day; type a name; guess = pick from 136 curated species; up to **20 guesses**; win by exact id; loss/win reveals all ranks. Practice mode filtered by difficulty.
- **Feedback [V]**: `deepestSharedRank(guess, target)` walks ranks species→phylum, returns deepest equal rank; `ranksRevealedByMatch` reveals every rank from kingdom to that depth (kingdom always shown). UI = vertical node graph kingdom→species; correct guesses branch off at their deepest matching node; tap a node → Wikipedia summary; 6 thumbnails of other fungi per revealed clade (README [V], components named `CladePreviews`, `PhylogenyTree` [V]).
- **Data model [V]**: `Fungus {id, scientificName, commonName, aliases[], synonyms[], taxonomy{7 ranks}, edibility, ecology, habitat, naRange, morphology{capShape, gillAttachment, sporeColor, hasRing, hasVolva}, imageUrl, imageAttribution, crossSectionUrl, gbifId, rarity 0-100, fame 0-100, difficulty easy|medium|hard|insane, funFact}`. A hand-written 3,340-line TS file.
- **Daily seed [V]**: `DAILY_ORDER` = Fisher-Yates over ids with LCG seed 42 baked at module load; `index = floor((today − 2026-05-07)/86400000)`; `DAILY_ORDER[idx % len]`. **Bug-ish**: uses local `getFullYear/Month/Date` despite "UTC" naming → different players can see different "today"; list growth/shuffle reorder all future days because the permutation depends on `ACTIVE_FUNGI` length.
- **Hints [V]**: `useHint` reveals next unrevealed rank; `effectiveGuessCount = guesses + 3×hints`; loss when ≥20.
- **Share/stats/streak [V/I]**: `buildShareText` + clipboard copy in `ResultModal` (with `window.prompt` fallback); stats via `utils/storage.ts` (localStorage, daily key per day).
- **Tech/UI**: React 19, Vite, Tailwind, GitHub Pages deploy; fuzzy search incl. aliases/synonyms (`utils/fuzzy.ts`); progressive-unblur photo (README).
- **Clever**: hint cost expressed as guesses (one currency); revealed-rank set is a union over all guesses so state is derived, not stored (`revealedRanksFromGuesses`); clade previews teach the tree.
- **Weak**: no solver/par; answer derivable client-side; 136 species only; no license; shuffle not stable under data change; share text is just a result string.
- **Adopt**: #1 hint-as-guesses, #3 synonyms/fuzzy, #9/#10 clade previews & unblur; derive state from guess list; add `rarity/fame/difficulty` (Phylo already has `tier`).

### 3.2 ★ mitchbeebe/new-birdle (bird taxonomy daily)
- https://github.com/mitchbeebe/new-birdle · 10★ · 2026-09-11 · **MIT** (code reuse allowed with notice; recommend rewriting) [V].
- **Loop [V]**: daily bird per region; 6 guesses; guess from autocomplete; server returns per-rank booleans.
- **Feedback [V]**: `Bird.compare(other)` → `[order==, family==, genus==, scientific_name==]`; share row = `🐦`/`❌` per rank + `*` if a hint was used.
- **Data [V]**: eBird/Clements taxonomy CSV (`ebird_taxonomy_v2022.csv`), models `Bird(species_code, name, scientific_name, order, family, genus, url)`, `Region`, `BirdRegion` join, `Game(date, bird, region)` unique per (date, region), `UserGame`, `Guess(hint_used)`, `Image(url,label,photographer)`; 10k+ birds; images scraped from eBird pages (licensing thus questionable [I]).
- **Daily [V]**: `populate_games` shuffles all bird ids once and assigns consecutive dates from 2023-09-11 (explicit schedule table, no repeats). Region games use region-limited pool.
- **Hints [V]**: `get_hint_data`: <3 guesses none; guess 3 "I'm in the {family} family"; 4 "My genus is {genus}"; 5 "My name starts with '{first 3}'"; at 6/win the joke "The game's over. Go outside."
- **Autocomplete [V]**: server `bird_autocomplete` ANDs substring terms, filters by region and by any correctly guessed order/family/genus (client tracks `correctTaxonomy`).
- **Share [V]**: native `navigator.share` on mobile, clipboard on desktop.
- **Stats [V]**: auth users, stats page, guess distribution chart, game history JS, practice page.
- **Clever**: taxonomy-filtered autocomplete; regions multiply content; hint flag in share grid.
- **Weak**: server round-trip per guess; answer chosen with `random.randrange(count)` + `objects.get(id=idx)` helper (breaks on gaps) [V]; requires Postgres hosting; no partial credit beyond 4 booleans.
- **Adopt**: #1, #2, #3, #4, #6.

### 3.3 ★ zarguell/audio-birdle
- https://github.com/zarguell/audio-birdle · 1★ · 2026-11-28 · **MIT** [V]. Built "with AI" (badge) and inspired by new-birdle.
- **Loop [V]**: audio clip; normal = 4-choice/4 guesses; hard = free text/6 guesses with progressive taxonomic hints (order→family→genus); practice mode; regional dailies (≈19 regions); archive.
- **Daily [V]**: pre-generated `daily.json` (GitHub Actions `daily-update.yml`) from recent eBird observations; **deterministic hash fallback** when file missing (DJB2 `hashString`, `createSeededRandom` LCG, same algorithm in Python & JS with `verify_hash_consistency.py`) — cross-language seed parity is the clever bit [V].
- **Data pipeline [V]**: Python scripts (`ebird-taxonomy.py`, `xc-audio-fetch.py`, `fetch-avonet-traits.py`, `enhance-bird-data.py`) emit static JSON; no DB; Cloudflare Workers only for Discord `/api/*`; Discord Activity with per-channel streaks.
- **Reveal facts [V]**: THIRD_PARTY_NOTICES: facts are "arithmetic over values" (body-mass percentile in roster, IUCN, AVONET habitat/trophic niche/range limits); deliberately refuses to assert coarse fields (e.g., AVONET `Migration`).
- **Licenses noted [V]**: AVONET CC BY 4.0, Everybird MIT code (body mass from AVONET+BIRDBASE CC BY 4.0), sticker art CC BY 4.0 hot-linked from jsDelivr with on-card attribution.
- **Weak**: audio from Macaulay/xeno-canto → third-party CDN privacy note; heavy planning-doc repo (AI-generated .planning/).
- **Adopt**: #4 (hash parity + fallback), #9 (computed facts + source discipline), pipeline "script → static JSON committed" model fits Phylo on Vercel static.

### 3.4 ★ internetofelephants/animaldle
- https://github.com/internetofelephants/animaldle · 0★ · 2026-10-04 · **none** → ideas only [V].
- **Loop [V]**: pool of N animals (20/30/50/100 by difficulty) shown as a notebook board; guess an animal → see **k** of its characteristics colored vs the target (5/4/3/3 traits by difficulty); 6 guesses (config) ; early-guess control.
- **Feedback rules [V]**: kinds `categorical | ordered | multi | boolean`; categorical = green exact, yellow if in `related` map (e.g., Grassland↔Savanna); ordered (size Tiny→Huge, activity, social, environment) = green exact, yellow if within 1 step; multi (locomotion, secondary diet) = green in list (or only primary), yellow if non-primary; boolean traits never show gray "No".
- **Data [V]**: Excel is source of truth → `animal_data.py build` → `animals.js` + `fame.js` (1 familiar / 2 known / 3 obscure) ; fields: class, region, climate, habitat, size, diet, diet2[], activity, social, covering, environment, locomotion[], traits[wings,horns,tail,shell,snout]; validation of allowed values read from `filters.js`.
- **Pool logic [V]**: `pool.js` keeps an animal iff it would have produced identical feedback for every past guess — the exact consistency filter an in-game "remaining candidates" panel needs; `sim.js` bot simulator ("Test All Animals").
- **Images [V]**: Wikipedia lead images fetched by script, license allow-list (PD/CC0/CC BY/CC BY-SA), `manual-notes.json` rejects, `review.html` gallery, `sips` shrink; `PHOTO_HINTS = 3` photo lookups/game.
- **Daily / share / stats**: none [V] (`Math.random` for sampling). No streaks.
- **Clever**: difficulty is expressed as three orthogonal dials (pool size, fame mix, traits revealed); consistency-based pool; per-trait reveal strategy never repeats filter+result.
- **Weak**: no daily, no share, 25-ish animals; ES5 globals; gray-eliminates toggle is a design smell.
- **Adopt**: #5 (rule kinds), fame-tier mix per difficulty (maps to Phylo `tier`), consistency filter for a "remaining" counter, image pipeline #10.

### 3.5 ★ dayong/evoguess
- https://github.com/dayong/evoguess · 0★ · 2026-11-26 · **none** [V]. SEO-heavy (IndexNow script, /vs/[slug], /matchups, /guide cladogram pages).
- **Loop [V]**: target + two candidates; tap the one more closely related (shared clade older/younger); reveal MRCA clade name + mya + fun fact. 5 puzzles per daily; endless mode; per-category packs; en/zh i18n.
- **Data [V]**: `EvoPuzzle {id, category, difficulty, target, closer, farther, closeMrca{clade,mya}, farMrca{clade,mya}, fact, seoQuestion}` — 1,295-line hand-authored TS list.
- **Daily seed [V]**: `mulberry32(hashDateKey(UTC "YYYY-MM-DD:salt"))` (FNV-1a hash) → seeded shuffle → slice(5). Puzzle # = days since 2026-01-01.
- **Share/stats [V]**: `🧬 EvoGuess #N — 3/5 / 🌿🦴… / 🔥 Streak: n / url`; localStorage stats (`dailyStreak`, `bestEndless`, `dailyResults`).
- **Clever**: shifts the question from "name it" to "reason about relatedness" — pure phylogeny skill; mya as the teachable number.
- **Weak**: puzzles hand-authored (doesn't scale); no tree visual; answer logic in client; no license.
- **Adopt**: triplet mode (auto-generate triples from `taxons.json` + divergence times), #8, per-mode SEO pages, share format.

### 3.6 ★ Noamshalom/mutations-engine
- https://github.com/Noamshalom/mutations-engine · 0★ · 2026-10-21 · **MIT** [V].
- **Loop [V]**: place creatures (binary traits: horn, sail, spots…) on an unrooted tree so each edge = one mutation (perfect phylogeny, four-gamete test); daily is 12 positions, 14 creatures (5 impostors), 1 to build, 2 shortlists; extended game uses leaves only, traits on edges, "no tree exists" proof levels, DNA view.
- **Fairness [V]**: generator + `fairness.js` solver (support/single/pair deduction) rejects puzzles that are not unique or that need guessing; found 7 of 20 hand-picked puzzles unfair.
- **Daily**: puzzles pre-generated into a private table so future answers can't be read [V README].
- **Weak / n.a.**: Hebrew UI; the live site/stats are private; not animal-taxonomy.
- **Adopt**: generator+verifier discipline (#7 variant); "teach a real phylogenetic concept" framing; private pre-generated schedule if answer secrecy matters (could keep schedule in a Vercel function).

### 3.7 ★ the-abe-train/globle (proximity feedback gold standard)
- https://github.com/the-abe-train/globle · 198★ · 2023-05-31 · **CC BY-NC-SA 4.0** (non-commercial, share-alike → **ideas only**) [V].
- **Feedback [V]**: color = sqrt gradient of min polygon-to-polygon spherical distance (`MAX_DISTANCE` 15,000 km); territories gray; special-cased adjacency (Lesotho/S. Africa, Vatican/Italy, San Marino). Palette modes: night (BuPu), high-contrast (greys), "pride" (Turbo). Share emoji buckets: <10% 🟥, <25% 🟧, <50% 🟨, else ⬜, win 🟩.
- **Daily [V]**: `Math.floor(UTC_midnight_of_local_date / parseInt(SHUFFLE_KEY + adjust)) % N` after sorting by flag emoji; `REACT_APP_SHUFFLE_KEY` env; "shuffleAdjust" flips on a date (so the permutation was rolled mid-life); country list sorted → adding a country reshuffles the future. Uses local date string `toLocaleDateString("en-CA")`.
- **Others [V]**: 10 locales, settings (themes), stats modal, useLocalStorage hook, d3 globe SVG.
- **Adopt (ideas)**: continuous "warmth" mapped to a single color ramp + color-blind palettes; bucketed emoji share; i18n scaffolding; but avoid its reshuffle fragility → #4.

### 3.8 ★ maxm33/pokedle (Loldle pattern, server-verified)
- https://github.com/maxm33/pokedle · 5★ · 2026-11-26 · **MIT** [V].
- **Feedback [V]**: `classicVerifyGuess`: habitat/fullyEvolved exact; evolutionLevel & gen → `wrong-higher`/`wrong-lower` (arrow direction = where the answer is); types and colors → `correct | partial | wrong` using multiset intersection; guess + response returned, answer never sent.
- **Answer selection [V]**: per-session answer from Redis game state (`randomFn()`), event pools (10% event, 20% double earnings, 10% shiny) – "daily" per README but implementation shows random draws; I did not trace the daily reset [I].
- **Meta [V]**: Firebase auth, ranking, shop, audio playlist, Sentry-Duty second mode, rate limiters, tests; heavy gamification scaffolding.
- **Weak**: infra cost (Redis/Express) for a game that doesn't need it; trademark/IP reliance.
- **Adopt**: the arrow + partial vocabulary; "second mode in same shell"; skip the economy.

### 3.9 ★ AEFeinstein/metazooa-solver & alexjercan/metazooa (how Metazooa works)
- MIT [V]. Both model Metazooa feedback as **the lowest common taxonomic group** between guess and target. Data from NCBI `taxdmp` (`names.dmp`, `nodes.dmp`) or NCBI CommonTree upload.
- AEFeinstein [V]: reduce candidate set by (a) restricting to the common group and (b) cutting the guessed branch; strategies: largest-branch descent (**4.224** avg guesses), exhaustive minimax-ish (best), half-split (**4.627**). Species list scraped from Metazooa page source (Selenium to scrape sci names).
- alexjercan [V]: minimize worst-case bucket after guess via LCA grouping; worked example in README; web page + manim animation + entropy script.
- **Adopt**: offline solver for par/difficulty (#7); NCBI taxdump as free, public tree source (§4); note Metazooa's own species list has to be scraped — i.e., never copy its list; Phylo's DB is its own.

### 3.10 R: agentmorris/lila-game (hierarchical points)
- https://github.com/agentmorris/lila-game · 4★ · 2026-04-14 · **no license** [V]. Camera-trap photos (LILA BC dataset), taxon table; `SCORE_VALUES` species/subspecies 10, subgenus 8, genus 5, tribe/subfamily 4, family 3, superfamily/order/suborder/infraorder 2, superorder/class/subclass/infraclass 1, phylum/kingdom 0; accepts common or scientific names at any rank (guessing "Felidae" is valid, scores 3); Gemini/Claude "AI hints"/fun facts; leaderboard. **Adopt**: allow guessing *a taxon* (genus/family) not only an animal — fits "directly naming" + taxonomic guess; points table.

### 3.11 R: Terrariadle_2.0 (Wordle compare table design)
- 4★ · MIT · 2026-11-24 [V]. Documents compare logic per attribute type (Boolean, numeric Higher/Lower/Match, ordered string via rank scale e.g. Snail→Insanely Fast, string array Match/PartialMatch/NoMatch); "previous weapon" preview of yesterday; backend `/check-guess`. **Adopt**: show yesterday's answer; define compare types explicitly in a schema.

### 3.12 R: akinator.dev + open20q (20-questions engines)
- akinator.dev: 66★, no license [V]. Prisma schema of entries×questions with yes/no counters (learned from sessions); next-question = **weighted information gain** (documented in comments: gain × fraction of entries with an answer to that question); "similar" ≥70% agreement after ≥4 answers; mod dashboard to add entries/questions.
- open20q: 18★, BSD-2 [V]. Naive Bayes, entropy maximiser; author concludes N×Q dense matrix too heavy and would use decision trees now.
- **Adopt**: if Phylo adds a trait-question mode, precompute the decision tree offline (greedy max info gain) and ship as JSON; crowd-learned answers are unnecessary since traits are curated.

### 3.13 S/R: smaller repos (what each showed)
- OzBirdle [V]: shows 20-bird dataset with size scale, `colorOverlap`, `sizeDistance`; **bug**: `todayGMT11String()` references undefined `now` (code can't run as written) — cautionary on rolling your own date code. Salt string `"oz-birdle-v1"` to reroll calendar is a nice trick.
- johnnyFR26 pair [V]: random animal; Angular; accounts/ranking via API; `animalsjson.json` has per-animal characteristics in Portuguese (Habitat, Filo, Estado de conservação, Dieta, Método de reprodução, Classe); a `ChatGPTService` endpoint exists (LLM-generated clues are an option but cost/accuracy risk). Hint = number of letters in underscores.
- aaneres [V README]: 4 progressive behavior clues, Levenshtein ≤1; share grid planned.
- Dushenn [V]: text-clue animals, 4 hints each (Serbian), no taxonomy.
- lubianat/guess-the-species [V]: SPARQL pulls species with images from Wikidata (`P31 Q16521` taxon, descendants of Q5113 (birds), `P18` image, `P225` name, `sitelinks>5` as a fame filter) and caches in SQLite — `sitelinks` as a free fame/tier signal is neat.
- benhall-7/taxonia [V partial]: iNaturalist API client (taxa autocomplete/list/detail, observations, places, quizzes) — an existing pattern for iNat-powered quiz.
- semantle-ko [I]: rank-by-similarity (nearest-words list) — the analogue for Phylo is "show your guess's rank among all animals by relatedness" (e.g., "closest 3%").

---

## 4. Data sources worth using to enrich `animals.json`

Licenses marked **[V]** were seen in a repo's notices; everything else **[I]** from background knowledge — **re-check each license page before ingesting**, esp. non-commercial terms if Phylo ever monetizes.

| Need | Source | License / terms | Join key | Notes |
|---|---|---|---|---|
| Taxonomy backbone & synonyms | **GBIF Backbone** API (`/species/match`) | CC0 data / per-dataset CC BY [I] | scientific_name → `usageKey` | Used by harrison-barnes/metazooa & Metafunga stores `gbifId` [V]. Validate Phylo's ranks, add synonyms/aliases. |
| Taxonomy tree | **NCBI Taxonomy** `taxdmp` | public domain / NCBI terms [I] | taxid | Metazooa solvers build their tree from it [V]. Good for cross-check; coverage patchy for ranks. |
| Taxonomy | **Catalogue of Life** | CC BY 4.0 [I] | CoL id | Checklist with synonyms. |
| Tree topology + divergence | **Open Tree of Life** synthetic tree/API (BSD-2 code [V]; data CC0 [I]), **TimeTree** (divergence times, mya) | TimeTree terms academic-friendly, check commercial [I] | OTT id / name | Needed for idea #8 (evoguess has `mya`). Alternative: compute patristic proxy from rank depth. |
| Common names / images / blurbs | **Wikidata** SPARQL (CC0 [I]), **Wikipedia REST summaries** (CC BY-SA text [I]), **Wikimedia Commons** images (per-file license) | per-file; allow-list PD/CC0/CC BY/CC BY-SA as internetofelephants does [V] | Q-id via `P225` | `sitelinks` count = free fame score [V query]. Always store author+license+source URL. |
| Photos + range + observation counts | **iNaturalist API** | Photos carry per-photo license (CC BY / CC BY-NC / CC0…); Metafunga uses CC-BY & CC-BY-NC [V] | taxon id | Filter to commercial-safe licenses (CC0/CC BY/CC BY-SA). Rate limits apply [I]. Range maps/places via API. |
| Bird traits | **AVONET** (Tobias 2022) | **CC BY 4.0 [V]** | BirdLife/eBird name | habitat, trophic niche, lifestyle, hand-wing index, range size, mass. Everybird dataset (MIT code [V]) adds BIRDBASE mass (CC BY 4.0 [V]). |
| Bird taxonomy/names | eBird/Clements CSV | eBird terms [I] — new-birdle bundles it [V] | species code | Use for common names/family; check terms before redistributing. |
| Birds audio | Xeno-canto (CC per recording), Macaulay | per-recording [I] | – | audio-birdle [V]. Only if an audio mode is added. |
| Mammal traits | **EltonTraits 1.0** (diet %, activity, body mass), **PanTHERIA**, **COMBINE** | open data, citation [I] | binomial | Fills `diet` (currently a single string) with percentages; activity (diurnal/nocturnal), mass, lifespan. |
| Reptile/amphibian/fish | Amniote DB, AmphiBIO, Reptile traits (Meiri), **FishBase** (CC BY-NC [I]) | check [I] | binomial | Gaps beyond mammals/birds; FishBase non-commercial → avoid or ask. |
| Longevity, mass | **AnAge** (HAGR) | check terms [I] | binomial | Good ordered numeric trait. |
| Conservation status | **IUCN Red List** API | token required, non-commercial/attribution restrictions [I] | sci name | Check terms; alternative: Wikidata `P141` conservation status (CC0 [I]) as a free proxy. |
| Region/ranges | iNaturalist places, GBIF occurrences by continent, BirdLife (restricted [I]) | varies | – | Replaces hand-set `continents[]` consistency; supports regional dailies (#6). |
| Fame/difficulty signal | Wikidata sitelinks, Wikipedia pageviews | CC0 / CC0 [I] | Q-id | Derive `tier` objectively (Metafunga/ internetofelephants hand-label it [V]). |

Pipeline pattern to copy (idea, not code): scripts fetch → commit derived JSON caches (audio-birdle: `species-traits.json`, `species-ecology.json`) → static site; keep a `THIRD_PARTY_NOTICES.md` with license + "fields used / fields deliberately not used" [V].

---

## 5. Observations & cross-cutting lessons

- **Feedback families** seen: (a) rank-depth (Metafunga, new-birdle, Metazooa); (b) attribute grid (Pokedle, Loldle, internetofelephants, Terrariadle); (c) continuous proximity (Globle, Semantle); (d) relational choice (evoguess); (e) elimination/entropy (Akinator, 20Q); (f) points by rank (LILA). Phylo's tree-of-life + warmth is (a)+(c); adding (b) as a "characteristics" panel and (d)/(e) as side modes covers every family.
- **Daily fairness** is usually unaddressed: most repos use ad-hoc modulo (Globle), shuffle-on-load (Metafunga), or random (internetofelephants, Pokedle). Only mutations-engine verifies solvability; Metazooa solvers show how to *measure* it.
- **Date handling is a repeated bug source** [V]: local vs UTC (Metafunga, Globle), undefined variable (OzBirdle). Single util + test.
- **Licenses**: of the 11 deep reads, 6 have **no license**, Globle is **CC BY-NC-SA**; only new-birdle, audio-birdle, mutations-engine, pokedle, metazooa solvers are MIT. All findings above are ideas; if code is ever borrowed from the MIT ones, keep the copyright notice.
- **Not found**: no open-source repo implementing a Phylo-like *spatial tree* UI with warmth; Metafunga's node graph is the nearest. Phylo's existing cinematic tree is already differentiated.
- **Unverified items**: Metazooa internals (closed); Pokedle daily reset; semantle-ko license text; physicspolice mechanics; all data-source licenses marked [I].
