# Phylo revamp — implementation brief (v1)

Owner: A (integrator). Readers: A, B, C. Inputs: `docs/research/github_games.md` (PR #3), current `index.html` (4.4k lines, single file), `UX_NOTES.md`.
Rule of the brief: where it says **MUST**, deviate only by asking A. Everything else = implementer's call.

## 0. Hard constraints (only these)
- ✅ Keep the core: guess an animal via the tree of life (taxonomy), via characteristics, or by naming it directly.
- ✅ Keep **every** animal in `animals.json` (2,760 records). Fields may be added; none removed; no record dropped or merged.
- Everything else (UI, modes, scoring, framework, name, files) is open and decided below.

## 1. Vision
**Phylo** (working name; `Taxondle` stays as a subtitle until Siddhant decides) is a daily "find the mystery animal" game where every guess teaches the tree of life. You always learn *how* your guess is related, never just "wrong".

Pillars
1. **Relatedness is the feedback.** Each guess shows the deepest rank shared with the mystery animal (kingdom → species) and a continuous warmth value. The tree fills in as you play.
2. **Three ways in, one board.** Name an animal, name a *group* (e.g. "Felidae"), or ask about *characteristics* (diet, range, size, habitat…). All three feed the same candidate-narrowing board.
3. **Fast, fair, shareable.** One puzzle/day for everyone (same UTC day), spoiler-free emoji share, streak, no account, no backend.
4. **Teaches, doesn't quiz.** Post-game card shows the lineage, a photo with attribution, and sourced facts.

Why this design (survey evidence, see research doc): rank-depth feedback is the proven Metazooa/Metafunga loop; attribute grids (Pokédle/Loldle) add the "characteristics" channel; hint-costs-guesses (Metafunga) and spoiler-free rank-glyph share grids (new-birdle) are cheap and effective.

## 2. Game modes and rules
All modes share the same engine (`js/engine.js`), data, and share/stat plumbing.

| Mode | id | Rules |
|---|---|---|
| **Daily** | `daily` | One mystery animal per UTC day, same for everyone, chosen by the schedule (§6, C). 20 guesses max. Hints cost guesses. Win = guess the species. Streak + stats tracked. Re-opening the page restores the day's state. |
| **Practice** | `practice` | Unlimited random rounds, difficulty selectable (tier filter), no stats/streak impact. |
| **Daily by pack** | `daily:<pack>` | Same as Daily on a filtered pool: `birds`, `mammals`, `reptiles-amphibians`, `fish`, `invertebrates`, plus `africa`, `asia`, `europe`, `n-america`, `s-america`, `oceania`. Own epoch, streak and share line. (P1; Daily is P0.) |
| **Closer?** | `closer` | Target + 2 candidates, pick the one more closely related (shared-rank depth; tie ⇒ treated as unanswerable, generator avoids). 5 rounds/day, same seed for all. (P2 stretch.) |

Common rules
- A **guess** is one of: `{type:'animal', id}` (a record in animals.json), `{type:'taxon', rank, name}` (any rank above species; scored for the rank-depth it shares, can never win), or `{type:'trait', key, value}` (a characteristic probe, see §3.3). Animal and taxon guesses cost 1 guess. Trait probes cost 1 guess each (**OPEN DECISION D2**: could be free with a cap of 5/game; A implements the cost as `CONFIG.probeCost` so it is a one-line change).
- **Hints**: `hint` reveals the next unrevealed rank of the target's lineage (kingdom first). Each hint costs **3 guesses** (Metafunga). A used hint is marked `*` in the share text.
- **End**: win on exact species; lose at 20 effective guesses (`guesses + 3×hints`). On end, the full lineage and answer card are revealed.
- **Difficulty** is a property of the *puzzle* (target `tier` 1 familiar … 3 obscure), not a setting, in Daily: weekday curve Mon–Wed tier 1–2, Thu–Fri tier 2, Sat–Sun tier 2–3 (C owns the curve in the schedule). Practice lets the player pick tiers.
- **Duplicates**: re-guessing an animal/taxon is blocked with a message, no cost.

## 3. Scoring and feedback

### 3.1 Rank-depth (primary channel) — MUST
Ranks: `RANKS = ['kingdom','phylum','class','order','family','genus','species']`.
`sharedDepth(guess, target)` = index of the deepest rank such that **all** ranks from kingdom to that rank are equal (case-insensitive), `-1` if none (can't happen within Animalia; kingdom is always shared). Species equal ⇒ win.
Display per guess: the 7 ranks as chips; matched chips (prefix) filled, first unmatched chip hollow, rest dim. Matched rank values of the **target** are revealed on the board (that is how the lineage fills in).

### 3.2 Warmth (continuous) — MUST
`warmth(guess, target, pool)` returns an integer 0–100 (100 = exact). Start from existing formula in `index.html` `calcProximity` (65% level depth + 35% log-diversity of the shared clade) and keep it as the default; B renders it as a 5-step colour ramp + number; C emits it in the share grid. If `divergence_mya` data lands (P2, §4.3) A may swap warmth to a time-based metric; contract unchanged.

### 3.3 Characteristics (secondary channel)
Traits come from animal fields (§4). Per guess, for each *revealed* trait key compare guess vs target:
| kind | fields | result |
|---|---|---|
| categorical | `diet`, `habitat`, `class` colour | `exact` / `related` (curated adjacency map) / `none` |
| set | `continents[]`, `locomotion[]` | `exact` (same set) / `partial` (overlap) / `none` |
| ordered | `size` (tiny…huge), `activity`, `social` | `exact` / `near` (±1) / `none`, plus `dir: 'higher'|'lower'` arrow |
| boolean | `has_wings`, … | `exact` / `none`; a mismatch is phrased as the positive fact, never "No" |
A **trait probe** (`{type:'trait'}`) asks "does the target have value X for key K?" and returns `exact/related/none` without naming an animal. Trait panels unlock progressively (existing `dietUnlock/rangeUnlock/habitatUnlock` idea: after N guesses) — thresholds in `engine.js` `CONFIG`.
Candidates filter (`engine.candidates()`): an animal stays possible iff it would have produced the **same feedback** for every past guess/probe (internetofelephants pool logic). Used for the "N possible" counter and autocomplete narrowing.

### 3.4 Post-game score
`score = max(0, 100 − 4×(effectiveGuesses−1))`, shown with par (`par` field per animal if C computes it, else omitted). Stats store guess-count distribution.

## 4. Data model
Files: `animals.json` (array), `taxons.json` (as today: `{tree, flat}`), new `data/*.json` caches (§6). **A reads, C writes** all data files (A writes none).

### 4.1 `animals.json` record (existing fields **unchanged**; additions optional unless marked MUST)
```jsonc
{
  "id": "orycteropus-afer",            // MUST (C adds): stable slug of scientific_name; disambiguate dups with "-2"
  "common_name": "Aardvark",           // existing
  "scientific_name": "Orycteropus afer",// existing
  "kingdom": "...","phylum":"...","class":"...","order":"...","family":"...","genus":"...","species":"afer", // existing
  "diet": "Insectivore",               // existing; 2,377 are "" -> C fills (§6)
  "continents": ["Africa"],            // existing; normalise (see below)
  "notes": "…",                        // existing (56 empty -> C fills)
  "tier": 1,                           // existing: 1 familiar, 2 known, 3 obscure
  // ---- additions (all optional; engine must tolerate missing) ----
  "aliases": ["Cape aardvark"],        // searchable alt names
  "synonyms": ["Myrmecophaga afra"],   // old scientific names
  "habitat": ["savanna","woodland"],   // enum list §4.2
  "size": "medium",                    // tiny|small|medium|large|huge  (by adult body mass/length bands, C documents bands)
  "mass_kg": 50,
  "activity": "nocturnal",             // diurnal|nocturnal|crepuscular|cathemeral
  "locomotion": ["walks","burrows"],   // walks|runs|climbs|swims|flies|glides|burrows|hops|slithers|sessile
  "social": "solitary",                // solitary|pair|group|colony
  "covering": "skin",                  // fur|feathers|scales|skin|shell|exoskeleton|none
  "iucn": "LC",                        // LC|NT|VU|EN|CR|EW|EX|DD|NE
  "wikidata": "Q…", "gbif": 0,         // join keys
  "image": {"file":"img/aardvark.jpg","author":"…","license":"CC BY-SA 4.0","source":"https://…"}  // P2
}
```
Normalisation: `continents` values limited to the current set but ocean names kept; add a derived `region_group` in the loader (A) mapping to the 7 pack regions. `diet` enum: `Carnivore|Herbivore|Omnivore|Insectivore|Piscivore|Frugivore|Nectarivore|Filter feeder|Detritivore|Parasite|Parasitoid` + `""` (unknown ⇒ trait hidden for that animal, never wrong).

### 4.2 Enums
Live in `data/enums.json` (C): `{ "habitat": [...], "size": [...], "diet": [...], "related": {"habitat": {"grassland":["savanna"], ...}} }`. UI and engine read it, never hard-code.

### 4.3 `taxons.json`
Unchanged. `tree` = `{"<rank>/<Name>": [child names]}`; `flat` = list of `{level, levelLabel, value}`. C adds, if available, `data/divergence.json` = `{ "<rank>/<Name>": mya }` (P2).

### 4.4 `data/schedule.json` (C)
```json
{ "epoch": "2026-12-01", "salt": "phylo-v1",
  "daily": ["orycteropus-afer", "..."],             // index = days since epoch (UTC), wraps
  "packs": { "birds": ["…"], "africa": ["…"] } }
```
Pre-generated, **no repeats until the pool is exhausted**, tier curve per §2. Adding animals later appends; never reshuffles past/future days (research: Metafunga/Globle reshuffle bug).

## 5. UI/UX (B)
Principles: one screen, mobile-first (≥360px), touch targets ≥44px, no horizontal scroll, `prefers-reduced-motion` respected, colour-blind-safe ramp + redundant glyphs, dark/light, keyboard-complete (type → ↑↓ → Enter).

Layout (mobile top→bottom, desktop = two columns: board left, tree right)
1. **Header**: title, day number `#N`, mode switcher, ⓘ how-to, stats, settings (theme, high-contrast).
2. **Status strip**: guesses used `7/20`, hints used, candidate count (`~312 possible`), streak flame.
3. **Input**: single search box (autocomplete). Suggestions: animals (common + sci name + class icon + a "why matched" tag for alias/trait/typo), and taxa (marked "group"). Toggle "only possible animals" narrows by `engine.candidates()`. Typo tolerance (edit distance ≤2), group words ("big cat", "shark") kept from `UX_NOTES.md`.
4. **Board**: guesses newest first. Each row = name, 7 rank chips, warmth bar+number, then trait chips for unlocked traits (colour + glyph + arrow).
5. **Tree of life**: SVG rooted left→right (keep the existing cinematic gold trunk / peeling branches idea, vanilla SVG). Collapsed to a horizontal "lineage ladder" on mobile (7 rows, tap node → Wikipedia summary via lazy fetch).
6. **Hint button**: `💡 Hint (−3 guesses)` with confirm.
7. **End card**: answer, photo + attribution, lineage, 3–4 sourced facts, IUCN badge, "Share", "Practice", next-puzzle countdown.
First-run: 4-step coach (keep behaviour, key `phylo_coach_v2`).
Accessibility: live region announces each result; colours always paired with text/glyph.
Share (C) is invoked by B's button via `Share.build(state)` (§8).

## 6. Tech structure and file ownership
- Static site on Vercel. **No build step.** Native ES modules (`<script type="module">`), plain CSS, vanilla JS (no framework). Must also work from `python3 -m http.server`. No runtime network dependency except optional Wikipedia fetch and images (graceful offline).
- Browser targets: last 2 versions of Safari/Chrome/Firefox, iOS 15+.
- Persistence: `localStorage` only, namespaced `phylo.v2.*`, every access wrapped in try/catch.

```
/index.html                 A   shell, <script type=module src=js/main.js>, mount points
/js/main.js                 A   wiring, mode router, event bus
/js/engine.js               A   pure game logic (no DOM)
/js/data.js                 A   fetch+index animals/taxons/enums/schedule, search index
/js/search.js               A   normalise, aliases, fuzzy matching, suggest()  (pure)
/css/base.css               B   tokens, reset, themes (light/dark/high-contrast)
/css/board.css              B   board, chips, traits, end card
/css/tree.css               B   tree/ladder
/js/ui/shell.js             B   header, mode switcher, modals (how-to, stats, settings), coach
/js/ui/input.js             B   search box + suggestion list + keyboard
/js/ui/board.js             B   guess rows, rank chips, warmth bar, trait chips, status strip
/js/ui/tree.js              B   SVG tree + mobile lineage ladder
/js/ui/endcard.js           B   result card, countdown, image/attribution
/js/daily.js                C   dayNumber(), pickDaily(), schedule lookup, seeded RNG (practice)
/js/share.js                C   build share text (+ navigator.share/clipboard helper)
/js/stats.js                C   localStorage save/restore of games, streaks, distributions
/data/*.json                C   enums.json, schedule.json, divergence.json (P2), traits caches
/animals.json, /taxons.json C   enrichment edits ONLY (additive fields, §4); A never edits them
/scripts/*.py|mjs           C   enrichment pipeline (fetch → derive → commit JSON), build_schedule
/tests/**                   C   node:test unit tests + data validation (§9)
/docs/PHYLO_REVAMP_*.md     A   brief/summary
/README.md, vercel.json, CNAME  A
/UX_NOTES.md                B   updated notes
/docs/DATA_SOURCES.md       C   license + "fields used / not used" per source (THIRD_PARTY_NOTICES style)
```
**Ownership is exclusive: no file is touched by two implementers.** Need a change in another's file ⇒ message the owner. Branches: each implementer works on `revamp/<a|b|c>`; **A merges into `revamp/main` and opens the PR to `main`**. B and C open PRs *into* `revamp/main` or push for A to merge; never directly to `main`.
Old `index.html` is replaced; A keeps the old one at `legacy/index.html` until the revamp ships (reuse `calcProximity`, `seededShuffle`, coach, wiki fetch ideas; B may read it for the tree visual).
Sequencing: A publishes `engine.js` API stubs + fixture data **within first hour** so B and C can code against contracts; C publishes `data/enums.json` + `schedule.json` skeleton early.

## 7. File ownership and responsibilities (file tree is in §6; exclusive ownership)
- **A — engine, data layer, integration**: `engine.js` implements §3 and §8.1; `data.js`/`search.js` implement §8.2; `main.js` wires events, mode routing, restore, error states; README/vercel.json (cache headers for `/data/*`, `/js/*`); final integration + PR; cross-browser smoke.
- **B — UI**: everything in `css/` and `js/ui/`; consumes engine state via events, never mutates state; mobile + a11y; tree visual.
- **C — data, daily, share, stats, tests**: enrichment so every animal has at least `id`, `habitat`, `size`, `diet` (from existing inference + Wikidata/GBIF/EltonTraits/AVONET; unknown allowed), `activity`/`locomotion`/`iucn` where sources exist; schedule; share; stats; all tests; `DATA_SOURCES.md` (**licence-check every source; no NC-only data in the shipped JSON without telling A**).

## 8. Interface contracts (MUST match exactly)
ES modules, named exports. Dates are UTC `YYYY-MM-DD`. No contract may use globals.

### 8.1 Engine (A) — `js/engine.js`
```js
export const RANKS = ['kingdom','phylum','class','order','family','genus','species'];
export const CONFIG = { maxGuesses: 20, hintCost: 3, traitUnlock: { diet: 2, continents: 3, habitat: 4, size: 3 } };

export function createGame({ mode, puzzleId, targetId, packId }) -> Game
// Game methods (all pure on the Game object, return result objects, never touch DOM):
game.guess({type:'animal', id})            -> GuessResult | {error:'duplicate'|'unknown'|'over'}
game.guess({type:'taxon', rank, name})     -> GuessResult
game.probe({key, value})                   -> ProbeResult
game.hint()                                -> {rank, value, effectiveGuesses} | {error}
game.candidates()                          -> string[]   // animal ids still possible
game.state()                               -> GameState  // serialisable
Game.restore(savedState)                   -> Game
```
```ts
GuessResult = { n:number, type:'animal'|'taxon', id?:string, name:string, rank?:string,
  depth:number,            // deepest shared rank index 0..6, species win = 6
  matched:string[],        // rank values shared, prefix of lineage, e.g. ['Animalia','Chordata','Mammalia']
  warmth:number,           // 0..100
  traits:{ [key:string]: {guess:any, result:'exact'|'related'|'near'|'partial'|'none'|'unknown', dir?:'higher'|'lower'} },
  win:boolean }
ProbeResult = { key:string, value:string, result:'exact'|'related'|'none'|'unknown' }
GameState = { v:2, mode:string, puzzleId:string, targetId?:string /* omitted until over */, guesses:GuessResult[], probes:ProbeResult[],
  hintsUsed:number, hintRanks:string[], revealed:{[rank:string]:string}, effectiveGuesses:number,
  status:'playing'|'won'|'lost', candidateCount:number }
```
Events: engine instances are `EventTarget`s. Dispatch `CustomEvent` with `detail`: `guess` (GuessResult), `probe`, `hint`, `end` ({status, target:AnimalRecord, score}), `state` (GameState; fired after every change). B listens; B never calls engine methods except via `window.dispatchEvent(new CustomEvent('phylo:action', {detail:{action:'guess'|'probe'|'hint'|'newPractice'|'switchMode'|'share', payload}}))` which A's `main.js` handles. That is the **only** B→A channel.

### 8.2 Data (A) — `js/data.js`, `js/search.js`
```js
export async function loadData() -> Data   // fetches /animals.json, /taxons.json, /data/enums.json, /data/schedule.json (missing optional files tolerated)
Data = { animals:Animal[], byId:Map<string,Animal>, taxa:{rank,name,count}[], enums, schedule }
export function suggest(data, query, {onlyIds?:Set<string>, limit:number=8}) -> Suggestion[]
Suggestion = { kind:'animal'|'taxon', id?:string, rank?:string, label:string, sub:string, why?:'alias'|'synonym'|'typo'|'group'|'trait' }
```

### 8.3 Daily (C) — `js/daily.js`
```js
export function utcDate(d=new Date()) -> 'YYYY-MM-DD'
export function dayNumber(date=utcDate(), epoch) -> number   // 1-based
export function dailyTargetId(schedule, date=utcDate(), packId='all') -> string
export function seededRandom(seedString) -> () => number     // mulberry32 over FNV-1a(seed)
export function practiceTargetId(animals, {tiers:number[], rng}) -> string
export function msUntilNext(date=new Date()) -> number
```
Pure functions; A injects the clock for tests.

### 8.4 Share (C) — `js/share.js`
```js
export function buildShare(state, {puzzleNumber, url, streak}) -> string
export async function shareOrCopy(text) -> 'shared'|'copied'|'failed'
```
Format (no spoilers; one row per guess, 7 glyphs per rank: `🟩` matched, `🟨` first unmatched rank when warmth ≥ 50 else `⬜`, `⬛` beyond; hint rows end with `*`):
```
Phylo #214 🦒 7/20 💡1
🟩🟩🟩⬜⬛⬛⬛ 🔥
…
🔥 Streak 5 · phylo.example
```
Max 12 rows shown (`…` then last row) so it fits chat apps.

### 8.5 Stats (C) — `js/stats.js`
```js
export function loadGame(key) -> GameState|null
export function saveGame(key, state) -> void             // key = `${mode}:${puzzleId}`
export function recordResult({mode, puzzleId, status, effectiveGuesses, date}) -> Stats
export function getStats() -> { played, won, streak, maxStreak, distribution:number[] /* buckets 1-5,6-10,11-15,16-20,loss */, lastDate }
```
Storage keys: `phylo.v2.game.<key>`, `phylo.v2.stats`, `phylo.v2.settings`.

### 8.6 Data validation contract (C)
`node tests/validate_data.mjs` exits non-zero on: duplicate `id`, missing required (`id`, existing fields), unknown enum value, `tier ∉ {1,2,3}`, animal count < 2760, schedule referencing unknown id, schedule repeat inside one cycle.

## 9. Acceptance checks / tests
Run: `node --test tests/` (C) + manual checklist (A, before PR).
1. ✅ `animals.json` still has all 2,760 records; every original field and value is byte-identical for original fields (test diffs vs `git show main:animals.json`).
2. ✅ `validate_data.mjs` passes; ≥95% of animals have `habitat` and `size`; ≥60% have a non-empty `diet`; report coverage per field.
3. ✅ Engine unit tests (C writes against §8.1 fixtures; A makes them pass): `sharedDepth` cases (same species → 6, same genus diff species → 5, different phylum → 0 …); duplicate guess rejected; taxon guess never wins; hint cost 3; loss at 20 effective; `candidates()` always contains target; restore(state()) round-trips.
4. ✅ Daily: same UTC date ⇒ same id in two timezones (fake clock at `23:59:59Z` and `00:00:01Z` next day differ; a client at UTC+13 and UTC−11 agree); schedule has no repeat inside a cycle; adding an animal does not change any existing date's id (test by appending).
5. ✅ Share: ≤ 12 rows, ≤ 600 chars, contains no animal/taxon name, hint marker present when hints used.
6. ✅ Search: "elefant"→elephant, "big cat"→Felidae suggestion, alias and synonym found, `onlyIds` respected, <30 ms for 2,760 animals (node benchmark).
7. ✅ Solver sanity (C, nice-to-have P1): offline greedy solver (largest-branch descent) solves every animal on the *rank-depth only* feedback in ≤ 12 guesses on average; report worst 20 for tuning tier curve.
8. ✅ UI manual (A runs, B fixes): Chrome/Safari/Firefox desktop + iPhone-width 375px emulation: play a full win and a loss; reload mid-game restores; offline reload still loads game; no console errors; Lighthouse a11y ≥ 95, perf ≥ 90 on mobile profile; no horizontal scroll at 320px; keyboard-only completion; reduced-motion honoured.
9. ✅ No secrets, no external script CDNs, no inline tracking. Third-party data credited in `docs/DATA_SOURCES.md`; images only with allow-listed licences (PD/CC0/CC BY/CC BY-SA) and attribution shown.

## 10. Priorities
P0: engine, daily, rank-depth board, hints, share, stats, mobile UI, data: `id`, `habitat`, `size`, `diet` fill. P1: packs, trait probes, solver par, a11y polish, coach. P2: divergence-time warmth, images, Closer? mode, 20-questions mode.
