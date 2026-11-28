# Third-party data notices

Licenses checked 2026-11-28 (figshare API `license` field / Wikidata policy). Raw downloads are cached in `data/cache/` (gitignored); only derived fields are committed.

| Source | License | Fields used | Fields deliberately not used |
|---|---|---|---|
| Wikidata (query.wikidata.org) | CC0 | `wikidata` id, `status` (P141), `mass_kg` (P2067), `aliases` (English labels), `image_file` (P18 file name only) | everything else |
| EltonTraits 1.0, Wilman et al. 2014, Ecology 95:2027 (figshare 3559887) | CC0 | mammal and bird diet %, activity, body mass -> `diet`, `activity`, `mass_kg`, `size` | foraging stratum (locomotion, not habitat) |
| AmphiBIO v1, Oliveira et al. 2017, Sci. Data 4:170123 (figshare 4644424) | CC BY 4.0 | diet flags, activity, body mass -> `diet`, `activity`, `mass_kg`, `size` | reproductive traits |
| AVONET, Tobias et al. 2022, Ecol. Lett. (figshare 16586228) | CC BY 4.0 | not yet ingested | |
| IUCN API, TimeTree, FishBase | restrictive / NC | not used | all |

Fetch (repeatable): figshare article ids above via `https://api.figshare.com/v2/articles/<id>` -> `files[].download_url` into `data/cache/traits/` (EltonTraits `MamFuncDat.txt`, `BirdFuncDat.txt`; AmphiBIO zip).
Attribution: contains data from Wikidata (CC0), EltonTraits (CC0) and AmphiBIO (CC BY 4.0, Oliveira et al. 2017).

## GBIF Backbone Taxonomy (correction)
- License: **CC BY 4.0** (not CC0). Attribution: GBIF Secretariat, GBIF Backbone Taxonomy, https://doi.org/10.15468/39omei.
- Fields used: `gbif` key, rank validation (family/order fixes), vernacular `aliases`, `continents`.
- Not used: AnAge (license unverifiable); IUCN API; TimeTree; FishBase.
