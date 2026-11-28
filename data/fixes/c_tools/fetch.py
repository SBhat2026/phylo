#!/usr/bin/env python3
"""Lane C data audit, step 1: fetch+cache raw GBIF/Wikidata/Wikipedia for partition C.
Usage: fetch.py <animals.json> <cache_dir>. Idempotent; cache keyed per id. No secrets/keys."""
import json,sys,os,re,time,unicodedata,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
CLASSES={'Reptilia','Actinopterygii','Cephalopoda','Gastropoda','Bivalvia'}
UA='phylo-data-audit/1.0 (github.com/SBhat2026/phylo)'
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
def ids(a):
    from collections import Counter
    c=Counter(x['scientific_name'].strip() for x in a)
    out=[]
    for x in a:
        sn=x['scientific_name'].strip()
        if not sn: out.append(slug(x['common_name']))
        elif c[sn]>1: out.append(slug(sn+'-'+x['common_name']))
        else: out.append(slug(sn))
    return out
def get(url,retries=4):
    for i in range(retries):
        try:
            r=urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'application/json'})
            return json.load(urllib.request.urlopen(r,timeout=40))
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            time.sleep(2+3*i)
        except Exception: time.sleep(2+3*i)
    return None
def cached(path,fn):
    if os.path.exists(path): return json.load(open(path))
    v=fn(); json.dump(v,open(path,'w')); return v
def work(args):
    i,x,cd=args
    sn=x['scientific_name'].strip()
    out={}
    if not sn: return i,out
    g=cached(f'{cd}/gbif/{i}.json',lambda:get('https://api.gbif.org/v1/species/match?kingdom=Animalia&verbose=false&name='+urllib.parse.quote(sn)))
    out['gbif']=g
    if g and g.get('usageKey'):
        k=g.get('speciesKey') or g['usageKey']
        out['occ']=cached(f'{cd}/occ/{i}.json',lambda:get(f'https://api.gbif.org/v1/occurrence/search?taxonKey={k}&limit=0&facet=continent&facetLimit=10&hasCoordinate=true'))
        out['vern']=cached(f'{cd}/vern/{i}.json',lambda:get(f'https://api.gbif.org/v1/species/{k}/vernacularNames?limit=100'))
    return i,out
def wd_batch(names,cd):
    # SPARQL by P225
    res={}
    for j in range(0,len(names),60):
        chunk=names[j:j+60]; p=f'{cd}/wd/b{j}.json'
        def q():
            vals=' '.join('"%s"'%n.replace('"','') for n in chunk)
            sp=f'''SELECT ?n ?q ?sl (GROUP_CONCAT(DISTINCT ?m;separator="|") AS ?mass) (GROUP_CONCAT(DISTINCT ?st;separator="|") AS ?status) (GROUP_CONCAT(DISTINCT ?al;separator="|") AS ?als) ?lab WHERE {{
 VALUES ?n {{ {vals} }} ?q wdt:P225 ?n . OPTIONAL{{?q wikibase:sitelinks ?sl}}
 OPTIONAL{{?q wdt:P2067 ?m}} OPTIONAL{{?q wdt:P141 ?s . ?s rdfs:label ?st FILTER(lang(?st)="en")}}
 OPTIONAL{{?q skos:altLabel ?al FILTER(lang(?al)="en")}} OPTIONAL{{?q rdfs:label ?lab FILTER(lang(?lab)="en")}}
}} GROUP BY ?n ?q ?sl ?lab'''
            r=get('https://query.wikidata.org/sparql?format=json&query='+urllib.parse.quote(sp))
            return r
        r=cached(p,q); 
        if r: 
            for b in r['results']['bindings']:
                res.setdefault(b['n']['value'],[]).append({k:v['value'] for k,v in b.items()})
        time.sleep(1)
    return res
if __name__=='__main__':
    af,cd=sys.argv[1:3]
    for d in('gbif','occ','vern','wd','wp'): os.makedirs(f'{cd}/{d}',exist_ok=True)
    a=json.load(open(af)); I=ids(a)
    sel=[(I[i],a[i],cd) for i in range(len(a)) if a[i]['class'] in CLASSES]
    with ThreadPoolExecutor(8) as ex: raw=dict(ex.map(work,sel))
    wd=wd_batch(sorted({x['scientific_name'].strip() for _,x,_ in sel if x['scientific_name'].strip()}),cd)
    def wp(t):
        i,x,_=t; 
        return i,cached(f'{cd}/wp/{i}.json',lambda:get('https://en.wikipedia.org/api/rest_v1/page/summary/'+urllib.parse.quote(x['common_name'].replace(' ','_'))))
    with ThreadPoolExecutor(6) as ex: wps=dict(ex.map(wp,sel))
    json.dump({'raw':raw,'wd':wd,'wp':{k:(v or {}).get('extract') for k,v in wps.items()}},open(f'{cd}/all.json','w'))
    print(len(sel),len(raw),len(wd))
