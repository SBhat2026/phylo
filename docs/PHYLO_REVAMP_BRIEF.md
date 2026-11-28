# Phylo revamp brief

Status: v1, 2026-11-28. Owner: Siddhant. Written from: current repo (`main` @ 6f17350), [`github_games.md`](research/github_games.md) (branch `research/github-games`), [`viral_games.md`](research/viral_games.md) (branch `research/viral-games`). Both research docs are on their own branches until merged; read them via `git show origin/research/<x>:docs/research/<file>.md`.

Citation tags carry over from the research docs: **[V]** verified by the researcher, **[I]/[U]** inferred/unverified. Anything tagged [I]/[U] that this brief builds on is flagged in §3 so implementers re-check it.

---

## 1. Constraints (the only two)

1. ✅ Keep the core concept: guess a mystery animal via the tree of life / characteristics / directly naming the animal.
2. ✅ Keep the animal database: all 2,760 entries in `animals.json` stay. Fields may be added. No animal is dropped or merged.

Everything else is replaceable and is replaced below: UI, modes, scoring, structure, framework, files, name (we keep **Phylo**, see §4.12).

---

## 2. Current state (honest assessment)

Measured from the repo, not from the notes.

### 2.1 What works
- ✅ **The core loop is sound.** Guess an animal → deepest shared rank → warmth. Taxonomy as feedback is the right idea and is the same family as Metazooa [V].
- ✅ **The Tree-of-Life view is the best asset.** Gold trunk for the answer, guesses peel off where they diverge, warmth is spatial. No open-source repo has this [V, github_games §5]. Keep the concept, rebuild the code.
- ✅ **Smart search** (group words like "big cat", trait words, typo tolerance) helps players who don't know names. Keep the behaviour.
- ✅ **Data breadth.** 2,760 animals, 27 phyla, 358 orders, 1,169 families; 100% have phylum→species filled except 8 entries. Mammals 742, birds 615, reptiles 423, fish 284, amphibians 218, insects 197.
- ✅ Seeded daily, practice mode, stats, `prefers-reduced-motion`, an onboarding tour exist.

### 2.2 What is broken or weak
- ⚠️ **One 4,365-line, 174 KB `index.html`, all globals.** Untestable. Dead code still shipped (`renderBranchTree`, `renderPhylogeny`, per UX_NOTES).
- ⚠️ **Closeness % is wrong.** `calcProximity` (index.html:2333) adds a term that *rises* with the size of the shared clade, so matching only "Aves" (615 animals) can out-score matching a small family. Players see a % that contradicts the tree.
- ⚠️ **`tier` is not fame.** Tier 1 includes Abbott's duiker, Ader's duiker, African pygmy squirrel, American shrew mole; the first 60 entries are tier 1/2/3 interleaved alphabetically. "Easy" therefore ignores `tier` and uses a hand-typed `EASY_ANIMALS` set of ~100 names inside the HTML. Daily answers can be animals no normal player has heard of. This is the single biggest fairness problem (Wordle's whole fix was curating answers [V, viral §1.3]).
- ⚠️ **Default difficulty is Hard (all 2,760 animals, 20 guesses).** UX_NOTES admits newcomers fail. Three difficulties each keep their own daily, stats and streak, so streaks fragment.
- ⚠️ **Runtime Wikipedia dependence.** Images, notes, and range come from live Wikipedia fetches; habitat and diet are guessed from name keywords (`inferHabitat`, `inferDiet`, `supplementRangeFromWiki`). Offline = broken; accuracy = unknown; first paint pays for it.
- ⚠️ **Data gaps.** `diet` empty for 2,377/2,760 (86%); `continents` empty for 948 (34%); and wrong in places (Kerguelen shag = "Asia"). 154 notes are under 60 characters. No images, no size, no habitat, no conservation status, no aliases.
- ⚠️ **Identity bug.** Code identifies animals by `scientific_name`, which is not unique: 7 duplicated names (e.g. *Homarus americanus*, *Casuarius casuarius*) and 3 entries with an empty name. Guess-dedupe and win checks can misfire on these.
- ⚠️ **Daily logic is fragile.** `Date.now()`-based UTC day number + modulo into a shuffle of a pool whose length changes with difficulty → any data edit silently reshuffles the future. UTC rollover puts the new day mid-afternoon for US players.
- ⚠️ **No share card, no archive, no PWA/offline**; UX_NOTES lists share as "#1 growth driver" and never shipped it.
- ⚠️ **Accessibility.** Red/green warmth, tree nodes not focusable, no ARIA on the SVG or the combobox.
- ⚠️ **Two names** (README/HF front-matter say "Taxondle"; page says Phylo). Stale open PR #1 (Cloudflare Workers config) conflicts with the Vercel setup.

---

## 3. Pooled findings (deduplicated)

Each row = one decision input. Source column links to the research doc section. "Used in §" says where the spec adopts it.

### 3.1 Feedback and difficulty
| # | Finding | Source | Used in |
|---|---|---|---|
| F1 | Feedback must let the player *reason*, not just guess: Wordle tiles, Worldle (distance + direction + %), Metazooa (shared branch). Never show an unscaled metric (Semantle's raw cosine confused players). | viral §1.2 [V] | §4.2 |
| F2 | Metazooa feedback = lowest common taxonomic group; closest competitor, closed source; picks animals for familiarity + breadth; hardest = water bear, sponge. | viral §4 Metazooa [V]; github §3.9 [V] | §4.2, §4.3 |
| F3 | Answers must be knowable. Wordle cut 13k words to 2,309. Rank answers by familiarity. | viral §1.3 [V]; github idea 4 | §4.3, §5 |
| F4 | Four feedback families exist: rank-depth, attribute grid (Pokedle/Loldle/animaldle), continuous proximity (Globle), relational choice (evoguess), entropy (Akinator). Phylo = rank-depth + proximity; add attribute grid as "characteristics" channel; relational choice as a side mode. | github §5, ideas 5, 8 | §4.1, §4.2 |
| F5 | Attribute-compare rules worth copying: categorical exact/related, ordered exact/±1 step with ↑↓, multi-value partial overlap, never a gray "No" on a boolean. | github §3.4, §3.8, §3.11 [V] | §4.2 |
| F6 | Consistency pool (keep animals that would have produced identical feedback for every past guess) powers a "N candidates left" counter and a clade-filtered autocomplete. A shrinking pool is the opposite of Contexto's rising frustration. | github §3.4, idea 3; viral §3.2 | §4.2 |
| F7 | Offline solver (LCA-based) gives par per animal: reject daily answers with par > 8; avg 4.2 guesses for "descend biggest branch" [V]. | github idea 7, §3.9 | §4.3, §5 |
| F8 | Lone-order animals (aardvark) are hard days; "taxonomic isolation" is a second difficulty knob. | viral §3.3 [U] | §4.3, §5 |
| F9 | Divergence times (mya) are nicer than rank steps, but TimeTree data cannot be redistributed [V]. | viral §3.3 [V]; github idea 8 | **Rejected for v1** (§5.4) |
| F10 | Reptilia/Aves stance: Metazooa uses NCBI and had to explain "no Reptilia class". Phylo's data uses Linnaean `class: Reptilia`. | viral §3.3 [V] | §4.2 (decision: keep Linnaean, footnote once) |

### 3.2 Loop, hints, scoring, habit
| # | Finding | Source | Used in |
|---|---|---|---|
| L1 | One puzzle a day, same for everyone = scarcity + conversation. ~3 minutes. | viral §1.1 [V] | §4.1 |
| L2 | Hint ladder that costs guesses (Metafunga: 1 hint = 3 guesses) or unlocks by guess count (new-birdle: 3→family, 4→genus, 5→first 3 letters), flagged in share. | github idea 1 [V] | §4.4 |
| L3 | Bound the failure: Wordle 6, Metazooa 20, Semantle/Contexto unlimited = "Dark Souls", fixed by a hint button. | viral §1.6 [V] | §4.4 |
| L4 | Streaks help retention but punishing resets upset players (NYT migration). Stats must be exportable. One grace day is a hypothesis. | viral §1.8 [V]/[U] | §4.5 |
| L5 | Archive/practice separate from the daily; share cards from practice visibly marked. | viral §1.9; github "also worth stealing" | §4.1 |
| L6 | Regional/category dailies multiply content from one DB (new-birdle 8 regions, audio-birdle ~19, evoguess categories). | github idea 6 [V] | §4.1 (practice packs) |
| L7 | Weekday themes mix puzzle type (NYT Liu) [V]. | viral §3.5 | §4.3 |
| L8 | Allow guessing a *taxon* (family/order) and score by rank (LILA). | github §3.10 [V] | §4.2 ("probe") |
| L9 | "Which is closer?" triplet mode; 5 per day, endless, share text with streak. | github idea list, §3.5 [V] | §4.1 (P2 extra) |
| L10 | 20-questions on trait fields is cheap client-side at 2,760 × ~15 traits. | github §3.12 [V] | **Deferred** (not v1) |

### 3.3 Share, learning, polish
| # | Finding | Source | Used in |
|---|---|---|---|
| S1 | Spoiler-free emoji grid, no URL in the grid (Wardle). One row/glyph per guess colored by depth; mark hints with `*`/💡. | viral §1.4 [V]; github idea 2 [V] | §4.6 |
| S2 | Learning payoff is the reward: end card with plain-English lineage, one fact, what you shared with your closest guess. Facts as computed arithmetic with sources, not prose. | viral §1.7 [V]; github idea 9 [V] | §4.7 |
| S3 | Show yesterday's answer; clade previews (6 thumbs of relatives) teach the tree. | github §3.11, §3.1 [V] | §4.7 |
| S4 | First guess must teach; even a miss prunes a huge branch. Suggestion chips on empty search. | viral §1.5, §3.2 [U] | §4.8 |
| S5 | Sound/animation: no primary source read by the researchers; branch growth, tick, bloom are our call. | viral §3.7 [U] | §4.11 |
| S6 | Accessibility: dark + high-contrast mode (Wordle orange/blue [V-wiki]); emoji grids are poor for screen readers (no source, [U]) → text alt format; never color-alone. Globle ships night/high-contrast palettes [V]. | viral §3.8; github §3.7 | §4.9 |
| S7 | No dark-pattern streak panic, no push by default, no tracking; static hosting, no ads at launch. | viral §1.10, §3.9 [V] | §4.5, §6 |

### 3.4 Engineering and data
| # | Finding | Source | Used in |
|---|---|---|---|
| E1 | Date handling is a repeated bug source: Metafunga says UTC but uses local getters; Globle local+modulo+mid-life reshuffle; OzBirdle undefined variable. Single tested util. | github §5 [V] | §6.3 |
| E2 | Daily from a **precomputed append-only schedule**, not "shuffle on load"; editing the DB must not reshuffle days. Salt string allows a deliberate reroll. | github idea 4, §3.1, §3.13 [V] | §6.3 |
| E3 | Answer shipped in the bundle is derivable. Wordle accepted that. We accept it too; schedule is split per month. | github "also worth stealing" | §6.3 |
| E4 | Pipeline pattern: scripts fetch → commit derived JSON → static site; `THIRD_PARTY_NOTICES.md` with license + "fields used / not used". | github §3.3, §4 [V] | §5 |
| E5 | Image license allow-list (PD/CC0/CC BY/CC BY-SA), per-image author/license/source stored, reject list, review page. | github §3.4, idea 10 [V] | §5.3 |
| E6 | Wikidata `sitelinks` count is a free objective fame signal. | github §3.13 [V query], §4 | §5.2 |
| E7 | Fairness checker: reject daily answers with near-identical sibling species in the pool. | github §3.6 [V analogue] | §5.2 |
| E8 | Licenses: 6 of 11 deep-read repos have no license, Globle is CC BY-NC-SA. **Ideas only; copy no code** except from the MIT repos with notice, and we rewrite instead. | github §5 [V] | §6 |

### 3.5 Rejected / deferred with reason
- ❌ Server-side answer verification (Pokedle): costs infra, protects nothing (no leaderboard).
- ❌ Accounts, leaderboards, economy (Pokedle/animaldle API): no server in v1.
- ❌ Audio mode (audio-birdle): asset and licensing cost; off-concept.
- ❌ TimeTree mya in animals.json: redistribution not permitted [V].
- ❌ LLM-generated clues (johnnyFR26): cost + accuracy risk.
- ⏳ 20-questions mode; Metaflora-style sister games; i18n (scaffold keys only).

### 3.6 Research gaps to respect
- The "Krillion" game was not identified (viral §5). Not a blocker; ask Siddhant if it matters.
- Pokedle/Loldle UIs, Strands, Spelling Bee, NYT subscriber numbers not read. Do not cite numbers for them.
- All data-source licenses in github §4 marked [I] must be re-checked by implementer A before ingest (§5.5).

---

## 4. Product spec

### 4.1 Modes
Single shell, one stats store. No Easy/Medium/Hard split.

| Mode | What | Counts for streak/stats |
|---|---|---|
| **Daily** | One animal per local calendar date, same for everyone. 15 moves. | ✅ yes |
| **Archive** | Replay any past daily (puzzle #1 → yesterday), calendar grid. Free. | ⬜ no; shows "archive" badge; own tally |
| **Practice** | Random animal. Filters: class pack (Mammals, Birds, Reptiles & Amphibians, Fish, Bugs & Spiders, Sea life), continent, fame (Familiar / Known / Obscure / Anything). "Endless": new round immediately. | ⬜ no; separate tally |
| **Niche** (P1.5, after Daily/Archive/Practice work) | see below | its own streak |
| **Closer?** (P2) | 5 triplets/day: target + 2 candidates, tap the one more closely related; reveal shared clade name. Auto-generated from the taxonomy. Own share line, own streak. Ships only after P1 acceptance (§8) passes. | its own streak |

Weekday rhythm (Daily): the schedule builder (§5.4) assigns difficulty targets by weekday: Mon–Thu familiar (fame 1, par ≤ 6), Fri–Sat known (fame 2), Sun "weird day" (fame 1–2 but isolated lineages: sponge, tardigrade-class cases, lone orders). Players see a small day label ("Familiar day") so a hard Sunday never feels unfair.

**Niche mode (added by Siddhant, 2026-11-28).** Inspired by Krillion (krillion.io, a current popular game). **⚠️ Krillion's rules are unverified**: our fetch of krillion.io failed (ECONNRESET, twice) and the viral research could not identify it. Do **not** copy or assume Krillion mechanics; build the mechanic below and let Siddhant correct it. Spec: each round gives a **quality filter** drawn from shared animal qualities (e.g. "nocturnal · mammal · Asia", "marine · carnivore · large"). The player names any animal that matches the filter; score = that animal's **nicheness percentile within the filtered set** (100 = the rarest/most obscure matching animal, 0 = the most familiar). 5 rounds per day, one share line, own streak; Practice variant with chosen qualities. `niche` per animal = combination of (a) inverse `fame`, (b) rarity of its trait-combination across the dataset (fewer animals share its class+diet+habitat+size), (c) conservation `status`. Filters are only generated if ≥ 12 animals match (so percentiles mean something). Acceptance: every generated filter has a unique top-niche answer, and nicheness is computed offline into `data/niche.json` (A) from enriched fields, so this mode depends on the data fix landing first.

Hard mode toggle (setting, not a mode): after any guess, further guesses must lie in the narrowest clade already revealed. Off by default. Does not change streaks; share card gets a 🎯.

### 4.2 Guess feedback model

Three channels, always shown together, plus a pool counter. Taxonomy is primary; traits are the "characteristics" channel; naming is how you win.

**Channel 1: Tree (shared ancestry).** For guess G vs target T, `depth` = number of consecutive ranks matching from kingdom (kingdom=1 … species=7). Everything is Animalia, so depth ≥ 1.
- Show the **shared clade name** in plain words + rank: "You share **Class Mammalia** (mammals)". The rank name carries a friendly gloss from `taxons.json` ("order = a group of families, e.g. Carnivora").
- Tree view draws G's branch following T's gold trunk down to the divergence rank, then peeling off. Color = band (below), plus the rank label printed on the node.
- On rank reveal, that rank's name becomes visible on the trunk (T's lineage fills in as you go), exactly like the existing "revealed levels" idea.

**Channel 2: Closeness (0–100), replaces `calcProximity`.**
`closeness = round(100 × (1 − ln(S) / ln(N)))` where `N` = animals in the dataset and `S` = size of the deepest shared clade (including G and T). Win = 100. Kingdom-only match (S=N) = 0. Properties: monotonic in depth, tiny clades score high, large classes score low, no contradictions with the tree. Computed on the current data: Mammalia (742) → 17; Carnivora (163) → 36; Felidae (35) → 55; Panthera (5) → 80.
Bands (also the colors in the share card), by deepest shared rank, not %:
| Band | Shared up to | Glyph | Word |
|---|---|---|---|
| 0 | kingdom | ⬛ | Cold |
| 1 | phylum | 🟥 | Far |
| 2 | class | 🟧 | Same class |
| 3 | order | 🟨 | Same order |
| 4 | family | 🟩 | Same family |
| 5 | genus | 🟦 | Same genus |
| 6 | species | ⭐ | You got it |
Bands always show the word and the glyph; the % is secondary.

**Channel 3: Characteristics (attribute compare).** Pokedle-style row of 6 chips under each guess, compared to the target's values:
`size` (ordered: tiny < small < medium < large < huge; ↑↓ arrow = target bigger/smaller), `diet` (categorical + related), `habitat` (multi; overlap = partial), `range` (continents, multi; overlap = partial), `activity` (day/night/dawn-dusk), `status` (IUCN, ordered).
- Green = exact, yellow = partial/adjacent, gray = different, **hatched "?" = unknown for that animal** (never counted as a miss; engine never uses unknown values to eliminate candidates).
- A "No" is never shown as a standalone gray for a boolean; show the guess's own value ("Doesn't fly" green when target also doesn't fly)  [F5].
- All chips visible from the first guess; the old "unlock after N guesses" gating is dropped (it hid the game's second dimension from new players).

**Direct naming and taxon probes.** The search box accepts (a) animal names, (b) aliases/typos/group words (existing behaviour), (c) **taxon names** (Felidae, "Carnivora", "birds"). A taxon query is a **probe**: costs 1 move, answers "Yes, it's inside Felidae" / "No", and fixes that clade in the tree. It never wins; it lets a player who doesn't know animal names still bisect the tree. Hint-free and share-neutral (shown as 🔍 in the card).

**Candidate pool counter.** After each guess: "**312 animals** could still be it." Computed as the set of animals that would produce identical channel-1 feedback for every guess/probe so far (never uses trait channel). The search box gets a toggle "Only show possible animals" (default **on** for Daily/Practice on first run, remembered). Counter animates down; this is the main "even a miss helped" payoff [S4].

**After each guess the player sees (in order):** the guess card (name, image thumb if the animal is in the answer pool or has a photo, band glyph+word, closeness, shared clade sentence, 6 trait chips) → the tree updates and its new branch animates → the counter ticks down → if first time this rank was revealed, the rank name appears on the trunk with a short tick.

**Taxonomy stance.** Keep the Linnaean ranks as stored (Reptilia is a class; birds are Aves). The how-to sheet carries one footnote: "Phylo uses the classic ranks; modern science nests birds inside reptiles." No data change.

### 4.3 Difficulty calibration
- **Answer pool** (Daily): animals with `fame` ≤ 2 (fame is the new field in §5.2, replacing the unreliable `tier` for this purpose), complete traits, a photo, `par` ≤ 8, and no unresolved sibling ambiguity (§5.2 check). Expected ~700–900 animals ≈ 2+ years of dailies.
- **Guess dictionary:** all 2,760 animals, always. Guessing is never gated.
- **Daily difficulty** comes from weekday targets (§4.1), `fame`, `par`, and `isolation` (orders with ≤ 2 families, lone orders).
- **Practice difficulty** is the fame filter. Default for a first-time player: Familiar. "Anything" includes tier-3 obscure animals (all 2,760) for experts.
- **Move budget:** 15 moves (guess = 1, probe = 1, hints per §4.4). Chosen because Metazooa gives 20 with no hints [V], Wordle 6 with a tiny search space, and our offline solver is expected to average ≈ 4–5 guesses for familiar answers; **calibrate with the solver in tests (§6.6): the median "naive human" bot must win ≥ 90% of the Daily pool within 15 moves; if not, raise the budget, don't lower the pool.**

### 4.4 Hint ladder
One currency: moves. Hints are explicit buttons below the board, each shows its cost before use. Each marks the share card.
| # | Hint | Cost | Limit |
|---|---|---|---|
| 1 | **Reveal next rank** of the target's lineage (e.g. "Class: Mammalia") | 1 move | until genus |
| 2 | **Reveal one characteristic** value (random unrevealed chip) | 1 move | until all 6 |
| 3 | **Photo, heavily blurred**, then sharper per use | 2 moves | 3 steps |
| 4 | **Name shape**: word count + first letter of the common name | 2 moves | once |
Gives the "I gave up" path (no hint): button "Reveal answer" ends the round as a loss with the full learning card (§4.7). Streak is kept on a loss only if the grace day (§4.5) is available; otherwise it resets.

### 4.5 Scoring, streaks, stats
- **Result** = moves used (1–15) or ✗. No points, no leaderboards.
- **Rating line** (flavor only): ≤4 "Phylogenius", ≤7 "Naturalist", ≤11 "Field biologist", ≤15 "Trainee", ✗ "Next time".
- **Stats** (local, one store for all of Daily): played, won, win %, current/max streak, distribution histogram 1–15 + ✗, average moves, hint-free wins, first-try-at-class count. Separate small tallies for Practice and Archive.
- **Streak**: counts consecutive local dates with a *completed* Daily (win or loss counts as played; streak = consecutive **wins**). One **grace day** is auto-applied when you miss exactly one day or take a loss, regenerating after 14 days [U: no source; keep it if testing shows no confusion]. Shown plainly: "Streak 12 · grace day ready".
- **Stats portability**: export/import a short code (Base64 of the JSON) in Settings, so clearing storage doesn't silently kill a streak [L4].
- **Migration**: read the old `phylo_stats_{easy|medium|hard}`; fold the **max** `maxStreak`, sum `played/won`, take the `currentStreak` of the most recent `lastDate`. One-time, silent, keep old keys.

### 4.6 Share card
Plain text, copyable, spoiler-free, **no URL on the grid line** (Wardle) [V]; the URL goes on its own last line and in the Web Share `url`.
```
Phylo #37 · 6/15 🔥12
⬛🟥🟧🟧🟨⭐  (💡2)
A mammal day · phylo.org
```
- One glyph per guess/probe in order, bands from §4.2 (🔍 for probe, 💡 count for hints).
- Line 3 names only the **class** (spoiler-light) on a win; on a loss, "Stumped by a bird" style (class only) or nothing.
- Practice/Archive cards are prefixed "Phylo practice" / "Phylo archive #N" so they don't pass as dailies.
- A **high-contrast** palette swaps to ⬛⬜🟧🟦 shapes: each band also gets a distinct letter fallback in the *alt text* ("1 ⬛ cold, 2 🟥 far…").
- Also render a 1200×630 PNG share image (canvas, no deps) with the tree silhouette; offered next to "Copy text". Uses Web Share API when available, clipboard otherwise, `window.prompt` never.

### 4.7 End-of-round "learning card"
Always shown, win or loss, 3 lines + extras:
1. **Who:** name, scientific name, photo (with credit), the plain-English lineage "Animal › Vertebrate › Mammal › Carnivore › Cat family".
2. **Why it landed where it did:** your closest guess, what you shared with the answer, and the one rank where you diverged.
3. **Fact:** one computed, sourced fact (§5.2), falling back to `notes`.
Extras: yesterday's answer link, a 6-photo clade preview of relatives (from the pool), "You met N new families", link out to OneZoom for the lineage [V]. Next: Practice, Archive, or share.

### 4.8 Onboarding (≤ 15 seconds to first payoff)
- No modal wall and no spotlight tour (retire `startCoach`).
- Landing: one-line promise "Find the mystery animal by guessing its relatives", the empty search box, and **4 suggestion chips** (Lion, Eagle, Salmon, Frog; chosen across classes from fame 1). Tapping a chip submits it.
- The **first guess** of a profile triggers inline annotations on the real board (not overlay): "You and the mystery animal share *Kingdom Animalia*" → arrows to the tree branch, the closeness, the counter ("2,612 animals could still be it"), the trait chips. Four callouts, dismissable, shown once.
- "How to play" lives in a sheet (3 animated examples: miss in a far branch, hit in same class, win), reachable from the `?` icon.
- Footnote on ranks/Reptilia per §4.2.

### 4.9 Accessibility (WCAG 2.2 AA minimum)
- Color never carries meaning alone: bands = glyph + word + position on the tree; trait chips = icon (✓ ~ ✕ ?) + text.
- Palettes: default, **high contrast** (orange/blue per Wordle [V-wiki]), deuteranopia-safe test via a CSS filter snapshot in tests.
- Search = ARIA 1.2 combobox (listbox, `aria-activedescendant`, arrow/enter/esc), 44 px targets, visible focus ring.
- Tree: SVG gets `role="img"` + a **text outline** (nested `<ul>`) of every guess and shared clade, focusable, always in DOM.
- A polite live region announces each result: "Lion. Shared class Mammalia, closeness 17. 2,612 animals remain."
- Reduced motion: honors `prefers-reduced-motion`; settings toggle too. No flashing >3/s.
- Text size: rem units, supports 200% zoom, no horizontal scroll at 320 px.
- Share text alt format (§4.6). Sound is off by default; every audio cue also has a visual one.
- Settings (one panel): theme (auto/light/dark), high contrast, reduce motion, sound, hard mode, "only possible animals", export/import stats.

### 4.10 Visual direction
"Field-journal meets night forest." A calm, naturalist's-plate feel, not generic game neon.
- **Light**: warm paper (#F6F1E4), ink green-black text (#1E2A22), leaf green accent, **gold trunk** (#C9A227) kept as the signature. **Dark**: deep forest (#0F1A14), bone text, same gold. Band palette ordered by luminance so it survives grayscale.
- Type: a serif display (Fraunces or similar, **self-hosted subset ≤ 60 KB** for offline) for headings and the animal name; system sans for UI. No runtime Google Fonts request.
- Layout: mobile-first single column. Tree is the hero (top on mobile, right panel on ≥ 900 px); guess cards stack newest-first beneath the search. Sticky search bar. Moves shown as a row of leaf pips (15).
- Motion: branch grows by stroke-dashoffset (≤ 600 ms), rank label fade-in, win = the ❔ blooms into the animal photo/⭐ at the crown (kept from today). Respect reduced motion.
- Images: only the answer and the end card; guess cards use a small silhouette-by-class icon set (self-made SVG, 6 icons) so no per-guess image fetches.

### 4.11 Audio
Off by default, toggle in settings. All synthesized with WebAudio (no files): rank-reveal tick (pitch rises with depth), branch swoosh, win chime, soft miss. `navigator.vibrate(30)` on win only. Volume capped; resumes only after user gesture. [S5 is unverified; keep cues small and cut if playtests dislike them.]

### 4.12 Naming
**Phylo.** Domain `playphylo.org` stays (CNAME). Drop "Taxondle" from README, HTML titles, and front-matter. Tagline: "Guess the animal. Climb the tree." Puzzle label "Phylo #N". Title tag: "Phylo — the daily animal guessing game".

---

## 5. Data plan (`animals.json`)

Rule: **append fields, never drop entries or rename existing fields.** Existing readers (`common_name`, `scientific_name`, ranks, `diet`, `continents`, `notes`, `tier`) keep working. The array stays ordered as today; new entries, if any, append.

### 5.1 Identity fix (do first)
- Add `id`: unique slug = `slugify(scientific_name)`; where the name is empty or duplicated, `slugify(scientific_name + '-' + common_name)`, else `slugify(common_name)` (the 3 empty names). Tests assert uniqueness and stability: ids are written once and never regenerated.
- All app state (guesses, schedule, stats) references `id`, never `scientific_name`.
- Ranks are lower-cased in comparisons (existing behaviour), species-level compare uses `id`.

### 5.2 New fields (additive)
| Field | Type | Source | Notes |
|---|---|---|---|
| `id` | string | derived | §5.1 |
| `wikidata` | string `Qxxx` | Wikidata via `P225` (taxon name) | join key; null if unresolved |
| `gbif` | number | GBIF `/species/match` | validates ranks; flags disagreements to `data/review.json`, **does not overwrite ranks** |
| `aliases` | string[] | Wikidata labels/aliases, GBIF vernaculars | search + synonyms ("grizzly bear") |
| `fame` | 1–3 | derived from Wikidata sitelinks count (+ Wikipedia pageviews) in bands tuned so ~400/~900/rest; manual overrides in `data/fame_overrides.json` | replaces `tier` as the pool selector; `tier` kept but unused |
| `size` | `tiny|small|medium|large|huge` + `mass_kg` | EltonTraits (mammals), AVONET (birds, CC BY 4.0), AmphiBIO/Meiri/AnAge for the rest; else Wikidata `P2067`; bins per class (a "large" fish ≠ a "large" mammal) | chip ordered scale |
| `diet` | enum (existing field, **normalized**) | EltonTraits/AVONET trophic niche; remaining by Wikidata; enum: carnivore, herbivore, omnivore, insectivore, piscivore, frugivore, nectarivore, filter-feeder, scavenger | the 2,377 blanks get filled where a source exists; leftovers stay `""` = unknown |
| `habitat` | enum[] | AVONET habitat, IUCN-habitat via Wikidata where open, else curated per family | forest, grassland, desert, wetland, freshwater, marine, mountain, polar, urban/farmland |
| `continents` | existing, **repaired** | GBIF occurrence countries → continents, cross-checked with existing; conflicts to review | fixes Kerguelen-shag-style errors; ocean values kept as is |
| `activity` | `diurnal|nocturnal|crepuscular|cathemeral` | EltonTraits, AnAge-adjacent, Wikidata | optional |
| `status` | `LC|NT|VU|EN|CR|EW|EX|DD` | Wikidata `P141` (CC0) as free proxy; IUCN API only if terms allow | |
| `image` | `{file, w, h, author, license, source, credit}` | Wikimedia Commons / Wikipedia lead image, **allow-list PD/CC0/CC BY/CC BY-SA** [E5]; Wikidata `P18` | self-hosted 480 px WebP in `/img/`, **answer pool only**; `null` otherwise |
| `fact` | `{text, src}` | computed (mass percentile within class, status, range, diet) with source codes; falls back to `notes` | arithmetic facts per audio-birdle's discipline [V] |
| `niche` | 0–100 | derived (see Niche mode); computed after enrichment into `data/niche.json` | |
| `isolation` | int | derived: number of other animals in the same order | difficulty knob [F8] |
| `par` | number | derived by the solver (§6.6) | avg guesses for the reference bot; stored for answer-pool animals only |
| `notes` | existing | **keep**; fill the 154 under-60-char notes from Wikipedia REST summary (CC BY-SA; attribution via `THIRD_PARTY_NOTICES.md`) | |

### 5.3 Images
- Budget: ≤ 20 KB each, ≤ 900 files ≈ 18 MB in repo. Generated by `tools/fetch_images.mjs` (resumable) → `img/<id>.webp`; credits live in `animals.json[].image`, plus `data/image_review.html` gallery and `data/image_rejects.json` [E5].
- Never hot-link at runtime. Never take images with NC/ND licenses. Missing image ⇒ animal excluded from the Daily pool (still guessable).

### 5.4 Derived data files
- `data/schedule/YYYY-MM.json`: daily schedule (§6.3), append-only.
- `data/review.json`: disagreements and gaps for a human.
- `data/pool.json`: ids of answer-pool animals + `par`, `fame`, `isolation` (small, fast to load).
- `taxons.json`: **kept as is**, extended with `gloss` strings for each rank and for ~60 popular clades ("Felidae" → "cats"), used by search and callouts.

### 5.5 Sources, licenses, process
| Source | License (verify first) | Use |
|---|---|---|
| Wikidata | CC0 | ids, aliases, status, mass, images' file names |
| GBIF Backbone | CC0 data / per-dataset CC BY | validation, vernaculars, ranges |
| Wikipedia REST summaries | CC BY-SA text | fill short `notes`, attribution |
| Wikimedia Commons | per-file | images, allow-list only |
| AVONET | CC BY 4.0 [V in audio-birdle notices] | bird size/habitat/diet |
| EltonTraits, AnAge, AmphiBIO, Meiri | open, citation required | mammal/amphibian/reptile traits |
| IUCN API | restrictive [I] | **not used** in v1 |
| TimeTree | no redistribution [V] | **not used** |
| FishBase | CC BY-NC [I] | **not used**; fish traits from Wikidata |
Implementer A re-checks each license page before ingest [github §4 marks most [I]], and records `THIRD_PARTY_NOTICES.md` with "fields used / fields deliberately not used". Scripts are idempotent and cache raw responses under `data/cache/` (gitignored). **No secrets in repo**; GBIF/Wikidata need none.

### 5.6 Data acceptance numbers (v1)
- ids unique 2,760/2,760; zero animals removed.
- ≥ 95% of the answer pool has complete size/diet/habitat/range/status; unknown values elsewhere are allowed and shown as "?".
- `continents` non-empty for ≥ 95% of all animals; all-animal rank completeness unchanged.
- Every image has author+license+source; zero NC/ND.
- `animals.json` still parses with the old reader: the old file's fields are a subset.

---

## 6. Technical plan

### 6.1 Stack: no build step
Plain static site on Vercel. ES modules loaded natively (`<script type="module" src="src/main.js">`), no bundler, no framework, no npm runtime deps. **Why:** the game is a single screen, state is a short list of ids, research found no repo that needed more [github §5]; a build step would only add contributor friction. The research gives no reason to move to a framework. Dev server stays `python3 -m http.server`. Node ≥ 20 is used only for tests and data scripts.

### 6.2 Layout
```
index.html                 # A: shell + <script type=module src=src/main.js>
manifest.webmanifest       # C
sw.js                      # C (root scope)
vercel.json                # A
animals.json  taxons.json  # A (data)
img/*.webp                 # A (generated)
data/ pool.json schedule/YYYY-MM.json review.json
src/
  main.js                  # A: boot, wiring, routing between modes
  engine/                  # A  (pure JS, no DOM, no fetch except data.js)
    index.js rng.js taxonomy.js feedback.js candidates.js search.js
    game.js daily.js data.js hints.js
  ui/                      # B  (all DOM)
    index.js board.js tree.js guesscard.js traits.js search.js
    hints.js endcard.js onboarding.js modals.js icons.js audio.js
  styles/                  # B  tokens.css base.css components.css themes.css
  meta/                    # C  (storage, no layout)
    index.js storage.js stats.js streak.js archive.js share.js
    settings.js a11y.js pwa.js
tools/                     # A  data scripts + schedule + solver
tests/engine/ tests/meta/ tests/ui/   # owned by the same owner as src/
docs/                      # brief, research, PHYLO_DATA.md, THIRD_PARTY_NOTICES.md
```
Fonts/icons: B owns `assets/fonts/`, `assets/icons/`; C wires them into the manifest.

### 6.3 Daily-seed logic
- **Date key** `YYYY-MM-DD` from the player's **local** calendar date (like Wordle). Puzzle number = `daysBetween(EPOCH, dateKey)` computed with `Date.UTC(y, m-1, d)` on the parsed parts (no `Date.now()` arithmetic, no timezone drift). `EPOCH = 2026-12-07` = puzzle #1 (launch Monday).
- **Schedule**: `tools/make_schedule.mjs` builds `data/schedule/YYYY-MM.json` = `{ "2026-12-07": "<id>", ... }` from `data/pool.json`: seeded Fisher-Yates (`mulberry32(hash("phylo-v1"))`), constraints: weekday difficulty targets (§4.1), no repeat within 365 days, no same class twice in a row, no same order within 14 days. **Append-only**: a CI test fails if any past/current date's answer changes; editing the pool only affects dates not yet scheduled. Generate 24 months ahead; reroll by changing the salt only for unscheduled months.
- Runtime: `daily.getDaily(dateKey)` lazy-fetches that month's file; if offline and uncached, fall back to `hash(salt+dateKey) % pool.length` over the **cached** pool (so the game still opens), and mark the result "offline puzzle, may differ" (should be rare thanks to the service worker precaching the current + next month).
- Answer is derivable from files. Accepted [E3]; no leaderboard to cheat.
- Practice RNG: `crypto.getRandomValues`, never the daily seed.
- Single tested date util shared by engine and meta (E1).

### 6.4 State model
Game state is a pure function of `{mode, puzzleId, moves[]}` where `moves[] = [{type:'guess'|'probe'|'hint', id|taxon|kind}]`. All derived values (revealed ranks, candidates, trait statuses, share glyphs) recompute from it [Metafunga pattern, V]. Persisted per date key in `phylo.v2.games`. Resuming a half-played Daily works by replaying moves.

### 6.5 Offline / PWA
- `manifest.webmanifest` (standalone, theme colors, 192/512/maskable icons).
- `sw.js`: precache app shell (html, js, css, fonts, `animals.json`, `taxons.json`, `data/pool.json`, current + next month schedule); **stale-while-revalidate** for data files; images cache-first on demand. Version via a `CACHE_VERSION` const bumped by the A-owned deploy checklist; old caches deleted on activate. Update toast "New version ready, reload".
- `animals.json` is ~1.4 MB, ~250 KB gzipped: acceptable; A may additionally emit `animals.min.json` (fields the engine needs) if first-load budget is missed.
- No third-party requests at runtime (fonts, images, wiki all local).
- `vercel.json`: long-cache for `/img/*` and versioned assets, `no-cache` for `sw.js`, `data/schedule/*` 1 h.

### 6.6 Tests (Node's built-in `node --test`, no deps)
- **Engine unit** (A): taxonomy LCA/depth on fixtures; `closeness` monotonicity (property test across all pairs of a sample); candidates counter equals brute force; search ranking/typos; date util (DST edges, year change, far-west/far-east TZ via fixed parts); schedule append-only + constraints; id uniqueness; data schema (all fields typed, enums valid, licenses present on images).
- **Solver/calibration** (A): `tools/solve.mjs` simulates (i) greedy "biggest branch" bot (~4.2 avg per research [V]) and (ii) a naive human bot (random clade-aware guesses) over the Daily pool; writes `par` and asserts the §4.3 win-rate bar.
- **Meta unit** (C): streak transitions (win, loss, miss, grace day, midnight, travel across timezones), stats migration from old keys, export/import round-trip, share text golden files incl. alt text.
- **UI** (B): DOM smoke tests via a tiny `linkedom`-free approach: pure render functions return HTML strings tested against goldens; one Playwright smoke script in `tests/ui/smoke.mjs` run manually or in CI (non-blocking at first).
- **A11y** (C+B): `axe-core` run in the Playwright script on the 3 main screens; contrast checker script over `tokens.css`.
- **CI**: GitHub Action `node --test` + data validation on every PR. Lighthouse budget in review: Perf ≥ 90 mobile, A11y ≥ 95, PWA installable.

### 6.7 Module contracts (so three people can build in parallel)
A pushes these as stubs with signatures + `// TODO` bodies on `revamp/skeleton` **within the first hour**; B and C branch from it.

**Engine (A) → used by B, C, main.js**
```js
// engine/data.js
loadData(): Promise<{animals, byId, taxons, pool}>
// engine/feedback.js
evaluateGuess(guess, target, index): {
  win, depth /*1..7*/, band /*0..6*/, sharedRank, sharedClade, sharedSize,
  closeness /*0..100*/, traits: [{key, status:'exact'|'partial'|'miss'|'unknown',
  dir:null|'up'|'down', guessValue, label}] }
// engine/game.js
createGame({mode, puzzleId, targetId, maxMoves:15}, data): Game
Game.apply(move) -> {ok, error?, result?}   // move per §6.4
Game.state() -> {moves, status:'playing'|'won'|'lost', movesUsed, movesLeft,
  revealed:{ranks:[...],traits:[...]}, candidates:number, rows:[...evaluated],
  tree: TreeModel}
Game.serialize()/Game.restore(blob)
// engine/search.js
search(query, {data, gameState, onlyPossible}) -> [{kind:'animal'|'taxon', id|name, label, why}]
// engine/daily.js
dateKey(date=new Date()): string
puzzleNumber(dateKey): number
getDaily(dateKey): Promise<{puzzleId, targetId, dayLabel, offline:boolean}>
pickPractice(filters, data): {puzzleId, targetId}
```
`TreeModel` (consumed by B's `tree.js`): `{ root, nodes:[{id, rank, name, depth, onTrunk, revealed, children}], leaves:[{guessId, divergeAt, band}] }`. A owns structure; B owns drawing.

**Meta (C) → used by B and main.js**
```js
// meta/storage.js    get(key,def)/set(key,val)  // try/catch, namespaced phylo.v2.*, falls back to memory
// meta/stats.js      recordResult({mode, dateKey, won, movesUsed, hintsUsed}) ; getStats(mode)
// meta/streak.js     currentStreak(dateKey) -> {count, graceReady} ; applyResult(...)
// meta/archive.js    listPast(dateKey) -> [{dateKey, number, status, movesUsed}]
// meta/share.js      buildShare({game, mode, number, streak, settings}) -> {text, alt, imageBlob()}
//                    share(payload) -> 'shared'|'copied'|'failed'
// meta/settings.js   get/set/subscribe  // keys: theme, contrast, motion, sound, hard, onlyPossible
// meta/a11y.js       announce(text)  // polite live region, singleton
// meta/pwa.js        register(), onUpdate(cb)
// meta/export.js     exportCode()/importCode(code)
```
**UI (B)**: `ui.mount(rootEl, {engine, meta})` returns `{renderState(state), openModal(name), destroy()}`; emits `onGuess(id)`, `onProbe(name)`, `onHint(kind)`, `onGiveUp()`, `onMode(mode)` via a callback object passed to `mount`. B never imports `engine/*` internals except types shown above and never touches `localStorage`; styling hooks come from `<html data-theme data-contrast data-motion>` set by C's settings.

`main.js` (A) is the only module that imports from all three.

---

## 7. Work split (three implementers, file ownership)

Rules: each owner edits **only** files in their lanes. Cross-lane needs go through the contracts in §6.7; open an issue/PR comment, don't edit across. Merge order: skeleton → (A engine ∥ B ∥ C) → integration → polish. Each owner works in their own clone/worktree on `revamp/<a|b|c>-<topic>` and opens PRs against `main`.

### Implementer A: engine + data + integrator
Owns: `index.html`, `src/main.js`, `src/engine/*`, `animals.json`, `taxons.json`, `data/*`, `img/*`, `tools/*`, `tests/engine/*`, `vercel.json`, `.github/workflows/*`, `docs/PHYLO_DATA.md`, `docs/THIRD_PARTY_NOTICES.md`, README (name/dev instructions).
1. ⬜ `revamp/skeleton`: folders, stub modules with the §6.7 signatures, minimal `index.html` that boots and prints "Phylo". **Hour 1.**
2. ⬜ Data: ids (§5.1) → fame/pool → trait enrichment → images → notes repair → validation tests. Idempotent scripts, `review.json`.
3. ⬜ Engine: taxonomy, `evaluateGuess` (§4.2 formulas), candidates, search (+aliases, taxon probes, typo), game/moves, hints, tree model, daily/schedule.
4. ⬜ Solver + calibration + schedule generator (24 months).
5. ⬜ Integration in `main.js` + `index.html`: routing between Daily/Archive/Practice, wiring B and C; remove the legacy script after parity.
6. ⬜ CI, vercel headers, deploy checklist (SW version bump).

### Implementer B: UI, visual design, animation, onboarding
Owns: `src/ui/*`, `src/styles/*`, `assets/*`, `tests/ui/*`.
1. ⬜ Design tokens (light/dark/high-contrast), type, spacing; component CSS.
2. ⬜ Components: search combobox, guess card (+trait chips), tree renderer (reimplement the gold-trunk Tree of Life from `TreeModel`), moves pips, hint panel, end/learning card, mode switcher, settings sheet UI, calendar grid for Archive (data from C).
3. ⬜ Animation: branch growth, rank reveal, bloom on win; reduced-motion variants.
4. ⬜ Onboarding (§4.8): suggestion chips, first-guess callouts, How-to sheet with 3 animated examples.
5. ⬜ Audio cues (WebAudio) with settings hook.
6. ⬜ Component-level a11y: combobox ARIA, tree text outline, focus management, 44 px targets.
7. ⬜ Dev harness `ui/dev.html` with fixture states so B works without A finishing (loads a frozen sample `Game.state()` JSON).

### Implementer C: meta layer
Owns: `src/meta/*`, `manifest.webmanifest`, `sw.js`, `tests/meta/*`, `docs/a11y.md`.
1. ⬜ `storage` (safe, namespaced, in-memory fallback) + migration of old `phylo_stats_*`.
2. ⬜ `streak`/`stats` per §4.5 with grace day; tests for TZ/midnight edge cases (uses A's `dateKey`).
3. ⬜ `archive` list + completion tracking; Archive/Practice tallies.
4. ⬜ `share`: text card, alt text, 1200×630 canvas PNG, Web Share API, clipboard fallback.
5. ⬜ `settings` + `a11y.announce` + `export` code; sets `<html data-*>` attributes.
6. ⬜ PWA: manifest, icons (from B's logo SVG), `sw.js` per §6.5, update toast hook.
7. ⬜ Accessibility audit script (axe via Playwright) + contrast checker; reports in `docs/a11y.md`.

### Hand-off interfaces / dependency order
- A→B,C: skeleton + `TreeModel`/`Game.state()` JSON fixtures (hour 1–2).
- C→B: `settings` attribute names and `archive.listPast` shape (hour 2).
- B→C: logo SVG + icon sizes (day 1).
- A integrates once engine passes tests; B and C merge into `main` through A's integration PR review.

---

## 8. Acceptance checklist

### Product
- ⬜ Daily: same animal for everyone on a given local date; resumes mid-game after reload.
- ⬜ Archive: any past puzzle #1 → yesterday playable; does not touch streak.
- ⬜ Practice: filters for class pack, continent, fame; endless.
- ⬜ Feedback: every guess shows shared clade sentence, band glyph+word, closeness 0–100 (new formula), 6 trait chips with ✓~✕? icons, updated tree, pool counter.
- ⬜ Taxon probe works (e.g. "Felidae" → yes/no, 1 move).
- ⬜ Hints 1–4 with visible costs; share card marks them.
- ⬜ 15-move budget; loss reveals answer + learning card; give-up works.
- ⬜ Learning card on win and loss with lineage, closest-guess comparison, fact, credit.
- ⬜ Share: text (copy), image (PNG), Web Share, practice/archive prefixes, alt text.
- ⬜ Stats: streak (+grace day), distribution, export/import code; old stats migrated.
- ⬜ Onboarding: chips + first-guess callouts; no modal wall; How-to sheet.
- ⬜ Settings: theme, high contrast, reduce motion, sound, hard mode, only-possible.
- ⬜ README + titles say "Phylo" everywhere (no "Taxondle").

### Data
- ⬜ 2,760 animals present, ids unique and stable, 0 dropped.
- ⬜ ≥ 95% answer-pool animals with full trait set + image with license; zero NC/ND.
- ⬜ `continents` filled ≥ 95%; known wrong cases fixed or listed in `review.json`.
- ⬜ `THIRD_PARTY_NOTICES.md` lists every source, license, fields used/not used.
- ⬜ Schedule for 24 months exists; append-only test green.

### Engineering
- ⬜ No build step; `python3 -m http.server` runs the game.
- ⬜ `node --test` green in CI (engine, meta, UI render goldens, data schema).
- ⬜ Naive-human-bot win rate ≥ 90% within 15 moves on the Daily pool; every daily answer has `par` ≤ 8.
- ⬜ Zero third-party requests at runtime (verify in DevTools Network).
- ⬜ Installable PWA; airplane-mode loads and plays the current day; update toast works.
- ⬜ Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, PWA pass; first load ≤ 400 KB gz excluding images.
- ⬜ Legacy code deleted: no 4k-line `index.html`, no `inferDiet`/`inferHabitat`, no Wikipedia runtime fetch.

### Accessibility
- ⬜ Keyboard-only full play (search, guess, hints, modals, share) with visible focus.
- ⬜ Screen-reader: result live announcements, tree text outline, labelled controls (spot-checked with VoiceOver).
- ⬜ High-contrast palette passes AA; meaning never color-only (grayscale screenshot test).
- ⬜ `prefers-reduced-motion` honored; 200% zoom, 320 px width without horizontal scroll.
- ⬜ axe-core: 0 serious/critical on Daily, End card, Settings.

### Housekeeping
- ✅ Hosting: Siddhant confirms the live site playphylo.org runs on Vercel. Leave `CNAME`/domain config alone; PR #1 (Cloudflare Workers) is superseded and may be closed.
- ⬜ Krillion (krillion.io) rules still unverified; Niche mode is built from the spec above, to be corrected by Siddhant.

### Data-fix protocol (all three implementers, first phase)
Before feature work, all three audit and fix `animals.json`, partitioned by class so edits don't collide. Each writes **patch files only** (`data/fixes/<a|b|c>_<class>.json`, `{id: {field: value}}`, plus `data/review/<x>.md` for unresolved items); A's merge script `tools/apply_fixes.mjs` applies them to `animals.json` (idempotent). Nobody hand-edits `animals.json` except A's script. Partitions: **A**: Mammalia, Amphibia, Chondrichthyes, and any class not named below. **B**: Aves, Insecta, Arachnida, Chelicerata, Malacostraca. **C**: Reptilia, Actinopterygii, Cephalopoda, Gastropoda, Bivalvia. Fix: ids (A, first, pushed within an hour so B/C can key patches), ranks vs GBIF, wrong/empty `continents`, empty `diet`, short `notes`, aliases, fame, trait fields (§5.2) with sources and licenses recorded.
