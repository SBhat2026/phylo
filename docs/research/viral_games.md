# Viral daily/guessing games: research for the Phylo revamp

Scope: why Wordle, NYT Games, Globle/Worldle, Heardle, Semantle/Contexto, Wikitrivia, Quordle, Metazooa etc. spread, and what Phylo should copy.

**Citation legend**
- **[V]** = I (or a fetch subagent) read the page and the claim is on it.
- **[V-wiki]** = read, but only via Wikipedia (secondary).
- **[S]** = seen only as a search snippet or a Wikipedia footnote; page not read.
- **[U]** = unverified / my inference or recall. No source. Treat as hypothesis.
- Some Wikipedia text was read as a model summary of a truncated page. Those are flagged **[S]**.

**Honest gaps**: Pokedle/Loldle (JS-rendered, unreadable), Bandle, Waffle, Framed (movie), Spelling Bee, Strands, Mini, Duolingo streak research, NYT subscriber numbers: not read. Marked per game below. The "Krillion" game is not identified (see end).

---

## 1. Ten principles, ranked by impact for Phylo

### 1. Same puzzle for everyone, one per day (shared-world scarcity)
- Wardle: one puzzle a day creates scarcity and caps play at ~3 min; the social effect of everyone having the *same* word was "a huge part of the game ... something, frankly, that I wasn't intentional about." [V] https://www.gamedeveloper.com/marketing/josh-wardle-reflects-on-the-the-unconventional-road-to-wordle-s-success
- He also argued a random-word-per-player version would not have caught on [S] (search snippet of NPR/other interviews; page not read).
- Worldle, Globle, Metazooa all copy the daily-reset model. [V] https://worldle.teuteuf.fr/faq/ , https://metazooa.com/
- **Phylo**: one global mystery animal at a fixed UTC (or local) midnight. Everyone discusses the same animal. Practice is separate (see #9).

### 2. Feedback that lets you reason, not just guess
- Wordle: colored tiles; every guess is also a deduction. [V-wiki] https://en.wikipedia.org/wiki/Wordle
- Worldle gives three clues per guess: distance, 8-way direction, proximity %. [V] https://worldle.teuteuf.fr/faq/
- Globle: hotter color = closer, shown on the globe. [V] https://hey.gg/blog/trainwrecklabs
- Metazooa: each guess reveals the shared ancestry branch; "The clues describe evolutionary relationships, not which species looks most similar." [V] https://metazooa.com/instructions
- Semantle's raw cosine score was hard to read; its creator says he should have scaled it 0-100 relative to that day's best words. [V] https://hey.gg/blog/semantle
- **Phylo**: Phylo already has the right core (tree branch + warmth). Make feedback *discrete and legible* (shared rank name + a 0-100 scaled closeness) rather than a raw number. Never show an unscaled metric.

### 3. Fair difficulty: the answer must be knowable
- Wardle cut ~13,000 five-letter words to a curated ~2,309 answers; "if ... its a word you've never really heard of ... you feel like you've been cheated." [V] gamedeveloper link above; [V-wiki] Wordle page for 2,309. Time says partner Palak Shah did the winnowing. [V] https://time.com/6143715/wordle-sale-josh-wardle-interview
- Wordle's top complaints were unfamiliar words ("parer", "rupee", US-only "condo"). [V-wiki via subagent summary] https://en.wikipedia.org/wiki/Wordle
- Metazooa picks animals "for how familiar they are to people, as well as for the breadth of species"; the creator calls water bear / sea sponge the hardest ("People don't even think it's an animal"). [V] https://metazooa.com/faq , https://gamingtrend.com/interviews/we-interview-abe-train-creator-of-the-hit-wordle-like-metazooa
- **Phylo**: animals.json has `tier` 1/2/3 (411 / 975 / 1374). Answer pool = tiers 1-2 only for most days; tier 3 only on a flagged "hard day" (weekend). Guess dictionary stays all 2,760. [data: repo animals.json]

### 4. Share card: spoiler-free, tiny, beautiful, no link clutter
- Origin: an early NZ player hand-typed an emoji grid; Wardle built it in. Purpose: share performance without revealing the word. [V] https://time.com/6143715/wordle-sale-josh-wardle-interview , gamedeveloper link above
- Wardle deliberately omitted a URL: "the grid has this really beautiful, simple aesthetic and if you throw up a link there it kind of looks crappy." [V] gamedeveloper link
- 1.2 M Wordle results shared on Twitter 1-13 Jan 2022; 90 players (1 Nov 2021) to 300k (2 Jan) to 2M+ (a week later). [V-wiki] https://en.wikipedia.org/wiki/Wordle . Time reports >10M in January. [V] time link (different measure)
- Worldle card = 5 squares from proximity %. [V] https://worldle.teuteuf.fr/faq/
- **Phylo card**: see section 3.

### 5. First 30 seconds: zero-explanation first guess, instant payoff
- Wardle on the design brief: "three minutes of your time a day." [V] gamedeveloper link. No ads/push, so no friction. [V] time link
- Globle's creator: some early users "didn't even understand how to play it", yet launch on the right subreddit gave momentum; his r/webdev launch got zero traffic. [V] https://hey.gg/blog/trainwrecklabs
- **Phylo** (inference [U]): any guess must teach something. Because Phylo's feedback is a tree, even a "wrong" first guess (e.g. Lion vs mystery Frog) prunes a huge branch ("it's not a mammal"). Show that pruning animatedly. Seed an optional "first guess suggestion" (Tier-1 animals spanning classes) so the empty search box is never blank.

### 6. Short session, bounded failure, with a graceful "I gave up"
- Wordle 6 tries; Worldle 6; Metazooa 20 guesses; Contexto unlimited; Connections 4 mistakes (arXiv) vs 3 (InsideHook), conflict. [V] sources listed under each game.
- Semantle: difficulty is hard to tune ("Dark Souls of word games"); the hint button was the fix. [V] https://hey.gg/blog/semantle
- **Phylo**: a taxonomic game with 2,760 candidates needs ~10-12 guesses and a hint ladder. Default 12; a "reveal next rank" hint that costs a score star but keeps the streak.

### 7. Learning payoff must be the reward, not a lecture
- Abe Train (Globle/Metazooa): "the 'game' part comes first. If it's education first and it's not fun, then you might stop playing altogether." [V] gamingtrend link
- Metazooa: "The more your guess has in common with the answer, the more you will learn about the Animal." [V] https://metazooa.com/
- **Phylo**: win/lose screen = a 3-line "why this animal is where it is" card (lineage in plain English, one fun fact from `notes`, the closest relative you guessed and what you share). Compare to nearest competitor, which stops at the tree.

### 8. Habit mechanics: streaks, but never punish hard
- Wordle streaks reset on NYT migration for some users, which upset players. [V-wiki] https://en.wikipedia.org/wiki/Wordle
- NYT: "people who engage with both news and games ... have the best long-term subscriber retention" (Vanity Fair, quoted). [V, secondhand] https://www.insidehook.com/internet/connections-editor-wyna-liu-make-break-your-day
- Streak-psychology (loss aversion; Duolingo) is [U]: I did not find a readable primary source. Do not cite Duolingo numbers.
- **Phylo**: local streak + stats from day one, one free "streak freeze" per week (inference [U]); export/import stats via a code so a platform change never silently wipes streaks.

### 9. Archive / practice are separate from the daily
- Metazooa has daily + practice. [V] https://metazooa.com/instructions
- Quordle has endless practice. [V-wiki] https://en.wikipedia.org/wiki/Quordle
- Worldle: ads + a paid Premium archive. [V] https://worldle.teuteuf.fr/faq/
- **Phylo**: free practice (random Tier 1-2 animal) and *themed* practice (e.g. "birds only", "Australia"). Archive of past dailies free to browse; share cards from practice must be visibly marked so they don't devalue the daily.

### 10. Monetization restraint; plan for saturation and clones
- Wordle: no ads/tracking, ~$100/mo to run; NYT bought it low seven figures; player count peaked Mar 2022, later ~half. [V] time, gamedeveloper; [V-wiki] Wordle page
- Heardle: Spotify bought Jul 2022, shut down Apr 2023; reason not given on the page. [V-wiki] https://en.wikipedia.org/wiki/Heardle
- Globle makes >50% of Abe Train's revenue; ads "nothing much happened"; optional ad-free club. [V] https://hey.gg/blog/trainwrecklabs , gamingtrend link
- Semantle peaked at ~250k unique IPs/day, creator sold it; ran on a cheap server. [V] https://hey.gg/blog/semantle
- **Phylo**: free, no tracking, static hosting (already Vercel). If monetized: one unobtrusive ad slot or "ad-free club", never an interstitial. Differentiation vs Metazooa is the strategy against clones (see #7 and #9).

---

## 2. Cross-cutting matrix

| Game | Loop | Feedback | Limit | Share card | Source status |
|---|---|---|---|---|---|
| Wordle | 1 word/day | green/yellow/gray tiles | 6 | emoji grid, no URL | [V] |
| Connections | 4 groups of 4 | "One away!"; yellow/green/blue/purple difficulty | 4 mistakes (arXiv) | colored squares [U] | [V] arXiv; share [U] |
| Globle | find country on globe | hot/cold color | not stated | not read | [V] hey.gg |
| Worldle | silhouette country | distance + direction + % | 6 | 5 squares from % | [V] FAQ |
| Heardle | song from 1-16 s snippets | none beyond right/wrong | 6 snippets | not read | [V-wiki] |
| Semantle | word | cosine similarity (Word2vec) | none stated | not read | [V] hey.gg |
| Contexto | word | rank (lower = closer) | unlimited | not read | [V] student blog |
| Wikitrivia | place cards on timeline | right/wrong | 3 lives | not read | [V-wiki] |
| Quordle | 4 Wordle boards | Wordle tiles x4 | 9 | not read | [V-wiki] |
| Metazooa | mystery animal | shared taxonomy branch | 20 | not read | [V] |

---

## 3. Recommendations for Phylo specifically

### 3.1 Share card
Goal: spoiler-free, one-glance, no link clutter (copy Wardle). Proposed (inference [U], based on principle 4):

```
Phylo #412  7/12 🌿
🟥🟥🟧🟧🟨🟩🟩
Mammalia · Carnivora · Felidae
```
- One square per guess; colour = shared-rank band (e.g. red = same kingdom only ... green = same genus/family). Mirrors Worldle's proximity bands. [V] for Worldle's approach.
- Line 3 shows the *answer's lineage only on a win* at coarse rank (class/order). On a loss, omit it. Spoiler-light because it names ranks, not the animal.
- Optional hint marker (💡) so hinted wins are visibly different.
- Provide a high-contrast palette (Wordle uses orange/blue [V-wiki]) and plain-text alt text of the guess ranks.
- No URL in the grid (Wardle) [V]; put the URL in the share *message*, not the card, or use a Web Share API title.

### 3.2 Make the first guess feel good
- Empty-search suggestion chips (tier-1 animals across classes). [U]
- First guess always reveals a shared rank ("Both are Animalia > Chordata > Mammalia") and the tree draws the branch.
- Even a miss prunes: show "N candidates left" (computed from animals.json). Contexto-style rank feedback hurts on bad guesses ("challenge intensifies with each guess" [V] https://mechanicsofmagic.com/2024/04/07/mda-contexto/); a shrinking pool is the opposite.

### 3.3 Calibrate difficulty with taxonomic distance
- Data: 2,760 animals, 358 orders, 1,169 families, tiers 1/2/3. [repo data]
- Daily answer picked by tier (mostly 1-2) and also by **taxonomic isolation**: an animal that has many same-order relatives is easier to bracket; a lone-order animal (aardvark: Tubulidentata) is a hard day. Use as a second difficulty knob. [U]
- Closeness metric: ranks shared (kingdom ... species) is simple and discrete. Divergence time from TimeTree is a nicer continuous metric ("last shared ancestor ~96 Mya") and TimeTree has 208,740 species [V] https://timetree.org/faqs , **but** its data is "provided openly for personal research and teaching use" and "redistribution is not permitted" [V] same page, so do **not** bake it into animals.json without permission.
- Taxonomy source: Metazooa uses NCBI and hits the "no Reptilia class" issue (Sauropsida); they explain it in the FAQ. [V] https://metazooa.com/faq . Phylo uses `class: Reptilia` today, so pick a stance and explain it once in the tutorial.

### 3.4 Hard mode
- Wordle's hard mode forces reuse of revealed hints. [V-wiki] Phylo analogue: after a guess, later guesses must lie inside the narrowest revealed shared clade. Reuses the Metazooa tip ("pick another species within the promising branch" [V] instructions). [U] on balance.

### 3.5 Themed days
- Aim for a weekday theme rotation (e.g. Mon mammals, Wed birds, Sat "weird phyla"), extends the NYT idea of mixing puzzle "types" [V] arXiv https://arxiv.org/html/2407.11240v1 (Liu: mix of category types) and Worldle's rotation rules (no repeats within 100 days) [V] FAQ.

### 3.6 Learning payoff
- End card (see principle 7). Add a "You now know" line listing one new rank name the player hasn't seen before (family or order), tracked locally. [U]
- Weekly "Phylo Recap" collection of all animals the user met, as a lightweight Pokedex-style collection (Pokedle mechanics: not verified, only the name). [U]

### 3.7 Sound / animation / juice
- No primary source read on juice for any of these games. Recommend: branch-growth animation (already in UX_NOTES.md), subtle tick sound on each rank reveal, win bloom. Keep sound off by default; honour `prefers-reduced-motion` (already done). All [U].

### 3.8 Accessibility
- Wordle high-contrast mode (orange/blue) and dark theme. [V-wiki]
- Emoji grids are poor for screen readers: **[U], no source found**. Provide a text alt format.
- Never rely on colour alone: label ranks in text on the tree.

### 3.9 Ethics
- No dark-pattern streak panic, no push notifications by default (Wardle shipped without ads or push [V] Time).

---

## 4. Per-game notes

### Wordle
- Loop: six tries at one five-letter word per day. [V-wiki] https://en.wikipedia.org/wiki/Wordle
- Built for his partner, never meant to make money; relief, not joy, at the sale. [V] https://time.com/6143715/wordle-sale-josh-wardle-interview
- Scarcity & 3 minutes. [V] gamedeveloper link (above).
- Word list curation story (13k to 2,309). [V]
- Share grid: crediting the NZ player; no link in the grid. [V]
- Growth: 90 to 300k to 2M+ (Nov 2021 - Jan 2022). [V-wiki]
- Hard mode, dark and high-contrast modes. [V-wiki]
- NYT: acquired 31 Jan 2022 (low seven figures); some streaks reset at migration on 10 Feb; WordleBot (Apr 2022) gives luck/skill rating; later words removed for sensitivity (e.g. "slave", "lynch"); editor Tracy Bennett from Nov 2022; Slate argued it should "stay hard and weird." [V-wiki]
- Twitter blocked an auto-reply bot spoiling the next day's answer. [V-wiki]
- Failure modes: player count peaked Mar 2022, ~half a year later; clone flood (App Store clones mostly removed, NYT DMCAs, from an unverified summary). [V-wiki; clones **[S]**]
- Not read (blocked): Axios GDC wordlist article (HTTP 403), NPR (timeout).

### NYT Connections (and NYT Games)
- Debuted 12 June 2023; four groups of four; colors yellow (easiest) to purple (trickiest; wordplay: rhymes, homophones, anagrams, fill-in-the-blank). [V] https://arxiv.org/html/2407.11240v1
- Four incorrect guesses fail the puzzle; "One away!" message. [V] arXiv. InsideHook says three mistakes (conflict, unresolved).
- Liu's difficulty axes: familiarity of words, ambiguity of categorization, variety of wordplay. Pipeline: creator, editor, tester panel. [V] arXiv
- Liu: "Believe it or not, we want the puzzles to be solved." Fagliano: "If you think the Connections you see are hard, you should see the ones that get filtered out." Games desk almost 100 staff, puzzles drive "a significant portion of the website's traffic". [V] https://vineyardgazette.com/news/2026/08/18/nyt-puzzle-makers-give-peek-behind-popular-games
- Scale: "3.3 billion plays" in 2024 (InsideHook's number); r/NYTConnections 46k members; Atlantic calls it "the most controversial game on the internet"; controversial puzzle "Things That Are 'Sticky'". [V] https://www.insidehook.com/internet/connections-editor-wyna-liu-make-break-your-day
- Retention link between news + games, from Vanity Fair, quoted secondhand. [V, secondhand]
- Social: "groups of college friends staying in touch by sharing the games". [V] Vineyard Gazette
- Not read: Strands, Spelling Bee, Mini design; share card format; NYT subscriber/player counts; the Vanity Fair profile (https://www.vanityfair.com/news/inside-the-new-york-times-big-bet-on-games, **[S]**, named only).
- Transferable: the colored-tier idea maps to Phylo's rank bands; a human editor curating "knowable" answers beats random picks.

### Globle
- Daily mystery country; wrong guesses coloured by closeness on a globe ("hotter color = closer"). [V] https://hey.gg/blog/trainwrecklabs
- Created by Abe Train (Trainwreck Labs; the "Abe Hendrix" in the brief appears to be a mix-up; no source found for that name). Launched 2022 riding Wordle demand; Reddit's r/geography gave traction. [V] same
- Ads: little effect; ad-free "Trainwreck Club". Globle >50% of revenue. [V]
- Failure/risks: missing countries complaints; some players didn't understand play. [V]
- Wikipedia article (Globle (game)) not fetched.

### Worldle
- Dev Antoine Teuf; six attempts; distance + direction + proximity %; 5-square share card; ads + paid archive; country rotation rules; trademark friction with NYT noted in a summary **[S]**. [V] https://worldle.teuteuf.fr/faq/ ; [V-wiki] https://en.wikipedia.org/wiki/Worldle

### Heardle
- Omakase Studios; released 26 Feb 2022; six progressively longer snippets (1-16 s); bought by Spotify Jul 2022, shut Apr 2023. [V-wiki] https://en.wikipedia.org/wiki/Heardle
- Shutdown reason not on the page. [S] TechCrunch (14 Apr 2023). Do not assert a reason.

### Semantle / Contexto
- Semantle by David Turner: Word2vec, 300-dim; "Dark Souls of word games"; hint button added to ease difficulty; peaked ~250k unique IPs/day; sold, profit share; "I sent it to three friends" start. [V] https://hey.gg/blog/semantle
- Contexto: rank feedback, unlimited guesses, daily reset; a student's MDA analysis (opinion, no data). [V] https://mechanicsofmagic.com/2024/04/07/mda-contexto/
- Lesson for Phylo: unlimited guesses + raw similarity has high frustration; Phylo should bound it with hints.

### Wikitrivia
- Tom J. Watson (not "Tom Bradshaw"); timeline card placement; 3 lives; data from Wikipedia/Wikidata; open source. [V-wiki] https://en.wikipedia.org/wiki/Wikitrivia
- Press (Verge, VICE, Inverse, Jan 2022) cited but not read. **[S]**
- Lesson: "I learned a fact" is a huge draw; use `notes` for facts.

### Quordle
- Freddie Meyer from a David Mah prototype; four boards, nine turns; practice mode; ~1M players first weeks; Merriam-Webster acquired Jan 2023. [V-wiki] https://en.wikipedia.org/wiki/Quordle
- Lesson: variants of a proven mechanic can still spread; Phylo's variant should be a mode (e.g. "two mystery animals") not a new game.

### Framed (movie), Bandle, Waffle, Dordle, Pokedle, Loldle, Spelling Bee, Strands, Mini
- **Not verified.** Wikipedia "Framed" is a different (2014 comic-panel) game; Wikipedia pages for the others 404'd; Pokedle/Loldle are JS-rendered and unreadable by my fetcher. Do not rely on any claim about them. From recall only **[U]**: Pokedle/Loldle compare many attributes of a guess in a grid; this maps to Phylo's `diet`, `continents`, `class` fields as an optional "traits" view.

### Metazooa (closest competitor, 2023-)
- Daily mystery animal, 20 guesses, practice mode, NCBI taxonomy, ancestry branch revealed per guess, species chosen for familiarity and breadth; Metaflora plant sibling; made by Trainwreck Labs. [V] https://metazooa.com/ , /instructions , /faq
- Hardest animals: water bear, sea sponge. [V] gamingtrend link
- "Metazooa: Live" scavenger-hunt AI prototype (Toronto Games Week, June 2025). [V] gamingtrend link
- No player numbers found. No hints or give-up found on the pages read.
- **Phylo's differentiation** (inference [U]): hints ladder, "N candidates left", learning card, themed days, trait view (diet, continent), nicer share card, tier-calibrated answers.

### Other taxonomy resources read
- OneZoom: zoomable tree of 2.2M species; Guardian "50 weirdest ... corners of the web"; guided tours. [V] https://www.onezoom.org  Possible link-out from the end card.
- TimeTree: divergence times; license limits above. [V] https://timetree.org/faqs

---

## 5. "Krillion"
- **Not identified.** One search returned a directory page (https://huntscreens.com/products/krillion) describing a "companion platform for the daily word-and-knowledge game" with archives and practice modes, **[S]** page not read, and it does not say what the base game is.
- Closest candidates if the user meant something else: **Quordle** (multi-board Wordle), **Metazooa** (animal taxonomy; most relevant), **Murdle**, **Nerdle**, **Dungleon** (fantasy Wordle-like). All guesses; ask Siddhant for the context where they saw it.

---

## 6. Suggested next steps
- ⬜ Prototype share card + pruned-pool counter.
- ⬜ Decide taxonomy stance (Reptilia vs Sauropsida).
- ⬜ Add `isolation`/`familiarity` fields to animals.json (fields may be added; don't drop animals).
- ⬜ Read the unread primary sources (Pokedle/Loldle, Spelling Bee, Strands, NYT subscribers, Duolingo streak) before citing numbers.
