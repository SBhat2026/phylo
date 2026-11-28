// Traits from open datasets (licenses verified 2026-11-28 via figshare API):
//   EltonTraits 1.0 (Wilman et al. 2014; figshare 3559887) CC0 -> mammal/bird diet, activity, body mass
//   AmphiBIO v1 (Oliveira et al. 2017; figshare 4644424) CC BY 4.0 -> amphibian diet, activity, body mass
// Needs data/cache/traits/{MamFuncDat.txt,BirdFuncDat.txt,AmphiBIO_v1.csv} (see docs/PHYLO_DATA.md for fetch).
// Writes data/fixes/a_traits.json: diet (normalized enum), mass_kg (only if unset), size (per-class quintile), activity.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readJson, writeJson } from './lib.mjs';

const T = join(ROOT, 'data/cache/traits');
const tsv = (f, sep = '\t') => {
  const [h, ...rows] = readFileSync(join(T, f), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split(sep));
  return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
};
const n = (v) => (v === undefined || v === 'NA' || v === '' ? NaN : Number(v));

const animals = readJson('animals.json');
const byName = new Map(animals.map((a) => [a.scientific_name, a]));
const info = new Map(); // id -> {diet, mass_kg, activity}

function eltonDiet(r) {
  const v = { inv: n(r['Diet-Inv']), carn: n(r['Diet-Vend']) + n(r['Diet-Vect']) + n(r['Diet-Vunk']), fish: n(r['Diet-Vfish']),
    scav: n(r['Diet-Scav']), fruit: n(r['Diet-Fruit']), nect: n(r['Diet-Nect']), seed: n(r['Diet-Seed']), plant: n(r['Diet-PlantO']) };
  if (Object.values(v).some(Number.isNaN)) return '';
  if (v.inv >= 50) return 'insectivore';
  if (v.fish >= 50) return 'piscivore';
  if (v.carn >= 50) return 'carnivore';
  if (v.scav >= 50) return 'scavenger';
  if (v.fruit >= 50) return 'frugivore';
  if (v.nect >= 50) return 'nectarivore';
  if (v.seed >= 50) return 'granivore';
  if (v.seed + v.plant + v.fruit + v.nect >= 70) return 'herbivore';
  return 'omnivore';
}
const eltonAct = (night, cre, day) => (cre === 1 && night === 1 ? 'crepuscular' : night === 1 && day === 1 ? 'cathemeral' : night === 1 ? 'nocturnal' : day === 1 ? 'diurnal' : '');
for (const r of tsv('MamFuncDat.txt')) {
  const a = byName.get(r.Scientific); if (!a) continue;
  info.set(a.id, { diet: eltonDiet(r), mass_kg: n(r['BodyMass-Value']) / 1000,
    activity: eltonAct(n(r['Activity-Nocturnal']), n(r['Activity-Crepuscular']), n(r['Activity-Diurnal'])) });
}
for (const r of tsv('BirdFuncDat.txt')) {
  const a = byName.get(r.Scientific); if (!a) continue;
  info.set(a.id, { diet: eltonDiet(r), mass_kg: n(r['BodyMass-Value']) / 1000, activity: n(r.Nocturnal) === 1 ? 'nocturnal' : 'diurnal' });
}
for (const r of tsv('AmphiBIO_v1.csv', ',')) {
  const a = byName.get(r.Species); if (!a) continue;
  const f = (k) => n(r[k]) === 1;
  const diet = f('Arthro') && !f('Vert') && !f('Leaves') && !f('Seeds') && !f('Fruits') ? 'insectivore'
    : f('Vert') && !f('Leaves') && !f('Seeds') && !f('Fruits') ? 'carnivore'
    : (f('Leaves') || f('Seeds') || f('Fruits')) && !f('Arthro') && !f('Vert') ? 'herbivore'
    : f('Arthro') || f('Vert') ? 'omnivore' : '';
  const d = f('Diu'), no = f('Noc'), c = f('Crepu');
  info.set(a.id, { diet, mass_kg: n(r.Body_mass_g) / 1000, activity: c ? 'crepuscular' : d && no ? 'cathemeral' : no ? 'nocturnal' : d ? 'diurnal' : '' });
}

// Normalize existing free-text diet to the enum by keyword; unmatched stays and goes to review.
const KEY = [[/filter/i, 'filter-feeder'], [/fish|squid|piscivor/i, 'piscivore'], [/insect|ants|termite|arthropod/i, 'insectivore'],
  [/prey|preys|carniv|vertebrate/i, 'carnivore'], [/fruit|frugiv/i, 'frugivore'], [/nectar/i, 'nectarivore'], [/seed|granivor/i, 'granivore'],
  [/herbivor|graz|plant|leaves/i, 'herbivore'], [/omniv/i, 'omnivore'], [/scaveng|detrit/i, 'scavenger']];
const ENUM = new Set(['carnivore', 'herbivore', 'omnivore', 'insectivore', 'piscivore', 'frugivore', 'nectarivore', 'granivore', 'filter-feeder', 'scavenger']);
const review = [];
const patch = {};
const set = (id, k, v) => { (patch[id] ||= {})[k] = v; };
for (const a of animals) {
  const i = info.get(a.id);
  let diet = a.diet ? a.diet.trim() : '';
  if (diet && !ENUM.has(diet.toLowerCase())) {
    const k = KEY.find(([re]) => re.test(diet));
    // brief 5.2: original text is kept in notes_diet so nothing is lost
    if (k) { set(a.id, 'diet_text', diet); diet = k[1]; } else { review.push(`- ${a.id}: diet "${diet}" not mappable; left as is`); diet = ''; }
  } // already-valid values keep their stored case (engine compares lower-cased; tests pin e.g. 'Insectivore')
  if (diet) { if (diet !== a.diet) set(a.id, 'diet', diet); }
  else if (i?.diet) set(a.id, 'diet', i.diet);
  if (i && Number.isFinite(i.mass_kg) && i.mass_kg > 0 && !(a.mass_kg > 0)) set(a.id, 'mass_kg', Number(i.mass_kg.toPrecision(4)));
  if (i?.activity && !a.activity) set(a.id, 'activity', i.activity);
}
// size: per-class quintiles of mass_kg (classes with >= 30 values); a "large" fish != a "large" mammal
const mass = (a) => patch[a.id]?.mass_kg ?? a.mass_kg;
const bins = ['tiny', 'small', 'medium', 'large', 'huge'];
const byClass = {};
for (const a of animals) if (mass(a) > 0) (byClass[a.class] ||= []).push(mass(a));
for (const a of animals) {
  const m = mass(a), arr = byClass[a.class];
  if (!(m > 0) || !arr || arr.length < 30 || a.size) continue;
  arr.sort((x, y) => x - y);
  const q = arr.filter((x) => x <= m).length / arr.length; // rank percentile
  set(a.id, 'size', bins[Math.min(4, Math.floor(q * 5 - 1e-9))]);
}
// Idempotence: once applied, animals.json already holds these values, so a re-run would find nothing new.
// Merge into the existing patch file instead of replacing it.
const prev = existsSync(join(ROOT, 'data/fixes/a_traits.json')) ? readJson('data/fixes/a_traits.json') : {};
for (const [id, f] of Object.entries(patch)) prev[id] = { ...prev[id], ...f };
for (const [id, f] of Object.entries(prev)) patch[id] = f;
writeJson('data/fixes/a_traits.json', prev);
writeFileSync(join(ROOT, 'data/review/a_traits.md'), `# Traits review\n\n${review.join('\n') || '(none)'}\n`);
const cnt = (k) => Object.values(patch).filter((p) => p[k] !== undefined).length;
console.log(`patched diet ${cnt('diet')} mass ${cnt('mass_kg')} activity ${cnt('activity')} size ${cnt('size')} unmapped diet ${review.length}`);
