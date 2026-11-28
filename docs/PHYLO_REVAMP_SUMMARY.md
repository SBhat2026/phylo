# Phylo revamp — 2-minute summary

**What the new game is**
- Daily "find the mystery animal". Same animal for everyone each UTC day. No account, no backend.
- Every guess shows how related it is: the deepest shared rank (kingdom → species) plus a 0–100 warmth score. A tree of life fills in as you play.
- Three ways to guess: name an animal, name a group (e.g. "Felidae"), or probe characteristics (diet, range, habitat, size…).
- Hints cost 3 guesses. 20 guesses max. Spoiler-free emoji share, streak and stats, saved on your device.
- Modes: **Daily** (core), **Practice** (unlimited), **Daily packs** (birds, mammals, Africa…), later **Closer?** (which of two is more related).

**What changes vs today**
- One 4,365-line `index.html` → small ES-module files, still no build step, still static on Vercel.
- Mobile-first redesign; tree becomes a lineage ladder on phones.
- `animals.json` keeps all 2,760 animals and gains fields (id, habitat, size, activity, diet filled in, IUCN status, aliases). Nothing removed.
- Fixed daily schedule (no repeats, adding animals never reshuffles old days).
- Survey of comparable games informed this: `docs/research/github_games.md`.

**Who builds what**
- **A** (integrator): game engine, data loading/search, `index.html`, wiring, final PR.
- **B**: all UI, CSS, tree view, mobile, accessibility.
- **C**: data enrichment, daily schedule, share text, stats storage, tests.
- No file is owned by two people. Full spec: `docs/PHYLO_REVAMP_BRIEF.md`.

**Open decisions for Siddhant**
1. Name: Phylo, Taxondle, or other?
2. Do trait probes cost a guess (current default) or are they free but capped at 5?
3. Guess limit 20 and hint cost 3 — OK?
4. Photos (needs ~2,760 licensed images): launch without, add later?
5. Is leaking the answer in the static page acceptable (like Wordle), or add a small Vercel function to check guesses?
