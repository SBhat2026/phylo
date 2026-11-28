# Lane C sources and licenses (checked 2026-11-28)

| Source | License (verified how) | Fields used |
|---|---|---|
| Wikidata (wbgetentities API) | CC0, wikidata.org/wiki/Wikidata:Licensing | `sitelinks`, `fame` (bands: sl>=45 -> 1, >=28 -> 2, else 3; **provisional, recalibrate globally**), `status` (P141), `mass_kg`/`size` (P2067, only 12 hits), `aliases` |
| GBIF Backbone Taxonomy + species API | **CC BY 4.0** (dataset metadata `d7dddbf4-...` license field; the brief says CC0, it is not) -> attribution needed in THIRD_PARTY_NOTICES | `gbif` key, rank checks, genus typo fixes, English vernaculars -> `aliases` |
| GBIF occurrence search (facet=continent) | records CC0/CC BY/CC BY-NC mix; **only aggregate counts used, no records stored** | `continents` fill/correct |
| Wikipedia REST summary | CC BY-SA 4.0 | `notes` where < 60 chars (attribute via THIRD_PARTY_NOTICES) |
| Family curation tables (`data/fixes/c_tools/tables.py`) | own synthesis from general references, no dataset copied | `diet`, `habitat`, `activity` by family; unknown left empty |
| AnAge (HAGR) | **not used**: license page could not be located/verified | would give ~210 body masses; revisit |
| FishBase, IUCN API, TimeTree | not used (NC / restrictive / no redistribution) | - |
| Meiri reptile traits | not checked/used | would give lizard sizes |

Pipeline: `fetch.py` (GBIF+Wikipedia cache), `fetch_wd.py` (Wikidata), `build.py` (patches). WDQS SPARQL was rate-limited (HTTP 429), so Wikidata comes from `wbgetentities`.
Provenance per (field, source) counts: `data/review/c_provenance.json`.
