#!/usr/bin/env python3
"""Lane C data audit, step 2: build patch files + review from cached raw data.
Usage: build.py <animals.json> <cache_dir> <out_dir>   -> data/fixes/c_<class>.json, data/review/c.md, data/fixes/c_provenance.json
Patch keys are the ids already in animals.json (A's ids); cache files are keyed by fetch.py's own slug (same order)."""
import json,sys,os,re,collections,difflib,urllib.parse,time
sys.path.insert(0,os.path.dirname(__file__))
from fetch import ids as my_ids,CLASSES,get
import tables
af,cd,out=sys.argv[1:4]
a=json.load(open(af)); I=my_ids(a)
raw=json.load(open(cd+'/all.json')); wd=json.load(open(cd+'/wd_api.json'))
CONT={'AFRICA':'Africa','ASIA':'Asia','EUROPE':'Europe','NORTH_AMERICA':'North America','SOUTH_AMERICA':'South America','OCEANIA':'Australia','ANTARCTICA':'Antarctica'}
STATUS={'least concern':'LC','near threatened':'NT','vulnerable':'VU','endangered':'EN','critically endangered':'CR','extinct in the wild':'EW','extinct':'EX','data deficient':'DD'}
DIET={'carnivore','herbivore','omnivore','insectivore','piscivore','frugivore','nectarivore','granivore','filter-feeder','scavenger'}
KEY=[(r'filter','filter-feeder'),(r'fish|squid|piscivor','piscivore'),(r'insect|ants|termite|arthropod|spiders|lizards','insectivore'),(r'prey|carniv|vertebrate|crab|shrimp|worms|rodent','carnivore'),(r'herbivor|graz|plant|algae','herbivore'),(r'omniv','omnivore'),(r'scaveng|detrit|marine snow','scavenger')]
def norm_diet(s):
    s=s.strip()
    if not s: return None
    if s.lower() in DIET: return s.lower()
    for k,v in KEY:
        if re.search(k,s,re.I): return v
    return None
def size_bin(cls,kg):
    t={'Reptilia':(0.05,0.5,5,50),'Actinopterygii':(0.05,1,10,100)}.get(cls,(0.01,0.1,1,10))
    return ['tiny','small','medium','large','huge'][sum(kg>=x for x in t)]
def short(s):
    s=re.sub(r'\s+',' ',s).strip()
    m=re.match(r'^(.{60,260}?[.!?])(\s|$)',s)
    return m.group(1) if m else s[:260].rsplit(' ',1)[0]+'.'
patch={}; rev=collections.defaultdict(list); prov=collections.Counter(); stats=collections.Counter()
def put(i,k,v,src): patch.setdefault(i,{})[k]=v; prov[(k,src)]+=1
for idx,x in enumerate(a):
    if x['class'] not in CLASSES: continue
    aid=x['id']; k=I[idx]; r=raw['raw'].get(k) or {}; g=r.get('gbif') or {}
    q=x.get('wikidata'); w=wd.get(q) if q else None
    for f in('common_name','scientific_name','order','family','genus','species'):
        if isinstance(x.get(f),str) and x[f]!=x[f].strip(): put(aid,f,x[f].strip(),'trim'); stats['trim']+=1
    fam=x['family'].strip(); order=x['order'].strip()
    ok=g.get('matchType') in('EXACT','FUZZY') and g.get('status') in('ACCEPTED','SYNONYM')
    # ranks vs GBIF backbone (CC BY 4.0). GBIF has no class Reptilia: class is never compared for reptiles.
    if ok and g.get('family') and g['family']!=fam:
        sub=re.search(r'(inae|ini)$',fam) or fam in('Chordata','Caima')
        if sub and g['family'].endswith('idae'): put(aid,'family',g['family'],'GBIF family (sub-rank/junk replaced)'); fam=g['family']; stats['family_fixed']+=1
        else: rev['Family differs from GBIF (kept)'].append(f"{aid}: {fam} vs GBIF {g['family']} ({g.get('status')})")
    if ok and g.get('order') and g['order']!=order:
        sub=re.search(r'(oidei|oidea)$',order) or order in('Cirrina','Incirrina','Myopsida','Oegopsida')
        typo=difflib.SequenceMatcher(None,order,g['order']).ratio()>0.9
        if sub or typo: put(aid,'order',g['order'],'GBIF order (sub-rank/typo replaced)'); order=g['order']; stats['order_fixed']+=1
        else: rev['Order differs from GBIF (kept)'].append(f"{aid}: {order} vs GBIF {g['order']} ({g.get('status')})")
    if ok and g.get('genus') and g['genus']!=x['genus'].strip():
        cn=(g.get('canonicalName') or '').split()
        if g.get('status')=='ACCEPTED' and len(cn)>=2 and difflib.SequenceMatcher(None,x['genus'].strip(),g['genus']).ratio()>0.8:
            put(aid,'scientific_name',' '.join(cn[:2]),'GBIF name (typo)'); put(aid,'genus',cn[0],'GBIF name (typo)'); put(aid,'species',cn[1],'GBIF name (typo)'); stats['name_typo']+=1
        else: rev['Genus differs from GBIF (synonym; name kept)'].append(f"{aid}: {x['scientific_name']} -> GBIF genus {g['genus']} ({g.get('status')})")
    if x['class']!='Reptilia' and g.get('class') and g['class']!=x['class']: rev['Class differs from GBIF (kept)'].append(f"{aid}: {x['class']} vs GBIF {g['class']}")
    if g.get('matchType') in('HIGHERRANK','NONE') or not g.get('usageKey'): rev['GBIF no species match'].append(f"{aid}: {x['scientific_name']}")
    if g.get('usageKey') and ok: put(aid,'gbif',g.get('speciesKey') or g['usageKey'],'GBIF match')
    # continents from GBIF occurrence facets
    occ=r.get('occ') or {}; cnt={f['name']:f['count'] for fa in occ.get('facets',[]) for f in fa['counts']}
    T=sum(cnt.values()); have=list(x['continents'])
    if T>=20:
        sig=[CONT[c] for c,n in cnt.items() if c in CONT and n/T>=0.10 and n>=10]
        share=lambda cont:sum(n for c,n in cnt.items() if CONT.get(c)==cont)/T
        if not have:
            if sig: put(aid,'continents',sorted(sig),'GBIF occurrence continents'); stats['cont_filled']+=1
            if len(sig)>=4: rev['Filled continents but range is wide (cosmopolitan/introduced?)'].append(f"{aid}: {sorted(sig)}")
        else:
            bad=[c for c in have if c in CONT.values() and share(c)<0.01 and T>=100]
            if bad:
                kept=[c for c in have if c not in bad]; new=sorted(kept or sig); put(aid,'continents',new,'GBIF occurrence continents (wrong value replaced)'); stats['cont_fixed']+=1
                rev['Continents corrected (verify)'].append(f"{aid}: {have} -> {new}")
    elif not have: rev['Continents still empty (marine/few records)'].append(aid)
    # diet / habitat / activity
    gen=x['genus'].strip(); t=tables.FAM.get(fam)
    d=norm_diet(x.get('diet',''))
    if d and d!=x.get('diet'): put(aid,'diet',d,'normalized existing')
    if not d:
        nd=tables.GENUS_DIET.get(gen) or (t and t['diet'])
        if nd: put(aid,'diet',nd,'family/genus curated (author synthesis)'); stats['diet_filled']+=1
        else: rev['Diet unknown (no family rule)'].append(f"{aid} ({fam})")
    hab=tables.GENUS_HAB.get(gen) or (t and t['habitat'])
    if hab: put(aid,'habitat',hab,'family curated (author synthesis)')
    if t and t['activity']: put(aid,'activity',t['activity'],'family curated (author synthesis)')
    # wikidata: sitelinks/fame/status/mass/aliases
    if w:
        sl=w['sl']; put(aid,'sitelinks',sl,'Wikidata (CC0)'); put(aid,'fame',1 if sl>=45 else 2 if sl>=28 else 3,'Wikidata sitelinks bands (provisional)')
        for s in w['status']:
            if s and s.lower() in STATUS: put(aid,'status',STATUS[s.lower()],'Wikidata P141 (CC0)'); break
        if w['mass']:
            kg=sorted(w['mass'])[len(w['mass'])//2]; put(aid,'mass_kg',kg,'Wikidata P2067 (CC0)'); put(aid,'size',size_bin(x['class'],kg),'Wikidata P2067 binned per class')
    al=[]
    for v in ((w or {}).get('aliases') or [])+[n['vernacularName'] for n in (r.get('vern') or {}).get('results',[]) if n.get('language')=='eng']:
        v=v.strip()
        if 2<len(v)<40 and not re.search(r'\d',v) and v.lower() not in (x['common_name'].strip().lower(),x['scientific_name'].lower()) and v.lower() not in [z.lower() for z in al]: al.append(v)
    if al: put(aid,'aliases',al[:6],'Wikidata altLabels (CC0) + GBIF vernacular names (CC BY 4.0)')
    # short notes
    if len(x['notes'])<60:
        stats['short_notes']+=1
        ext=raw['wp'].get(k)
        if not ext or 'may refer to' in ext:
            time.sleep(0.3); j=get('https://en.wikipedia.org/api/rest_v1/page/summary/'+urllib.parse.quote(x['scientific_name'].strip().replace(' ','_')))
            if j and j.get('type')=='standard': ext=j.get('extract')
        if ext and len(ext)>=60 and 'may refer to' not in ext: put(aid,'notes',short(ext),'Wikipedia REST summary (CC BY-SA 4.0)'); stats['notes_filled']+=1
        else: rev['Short note unresolved'].append(f"{aid}: {x['notes']!r}")
cls_of={x['id']:x['class'] for x in a}; by=collections.defaultdict(dict)
for aid,p in patch.items(): by[cls_of[aid]][aid]=p
os.makedirs(out+'/fixes',exist_ok=True); os.makedirs(out+'/review',exist_ok=True)
for c,p in by.items(): json.dump(p,open(f'{out}/fixes/c_{c.lower()}.json','w'),indent=1,ensure_ascii=False)
md=['# Lane C review (Reptilia, Actinopterygii, Cephalopoda, Gastropoda, Bivalvia)','',f'Generated by `data/fixes/c_tools/build.py`. Counts: {dict(stats)}','']
for h,l in rev.items(): md+=[f'## {h} ({len(l)})']+[f'- {s}' for s in l]+['']
open(out+'/review/c.md','w').write('\n'.join(md))
json.dump({f'{k}|{s}':n for (k,s),n in sorted(prov.items())},open(out+'/review/c_provenance.json','w'),indent=1)
print(dict(stats)); print({c:len(p) for c,p in by.items()}); print({h:len(l) for h,l in rev.items()})
