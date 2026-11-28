#!/usr/bin/env python3
"""Lane C step 1b: Wikidata (CC0) via wbgetentities (WDQS was rate-limited). Needs animals.json with `wikidata` Q ids (A's patch applied).
Writes <cache>/wd_api.json = {Q: {sl, label, aliases[], mass[(kg)], status}}. Usage: fetch_wd.py <animals.json> <cache_dir>"""
import json,sys,os,time,urllib.request,urllib.parse
sys.path.insert(0,os.path.dirname(__file__))
from fetch import CLASSES,UA
UNIT={'Q11570':1,'Q41803':0.001,'Q100995':0.45359237,'Q11573':None}  # kg, g, lb
def get(ids):
    u='https://www.wikidata.org/w/api.php?'+urllib.parse.urlencode({'action':'wbgetentities','ids':'|'.join(ids),'props':'sitelinks|aliases|labels|claims','languages':'en','format':'json'})
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=60))['entities']
        except Exception: time.sleep(3+3*i)
def claim_ids(e,p): return [c['mainsnak']['datavalue']['value']['id'] for c in e.get('claims',{}).get(p,[]) if c['mainsnak'].get('datavalue')]
if __name__=='__main__':
    af,cd=sys.argv[1:3]; a=json.load(open(af))
    qs=sorted({x['wikidata'] for x in a if x['class'] in CLASSES and x.get('wikidata')}); out={}; stq=set()
    for j in range(0,len(qs),50):
        ents=get(qs[j:j+50]) or {}
        for q,e in ents.items():
            m=[]
            for c in e.get('claims',{}).get('P2067',[]):
                v=(c['mainsnak'].get('datavalue') or {}).get('value')
                if v:
                    f=UNIT.get(v['unit'].rsplit('/',1)[-1])
                    if f: m.append(round(float(v['amount'])*f,4))
            st=claim_ids(e,'P141'); stq.update(st)
            out[q]={'sl':len(e.get('sitelinks',{})),'label':e.get('labels',{}).get('en',{}).get('value'),
                    'aliases':[x['value'] for x in e.get('aliases',{}).get('en',[])],'mass':m,'status_q':st}
        time.sleep(1)
    lab={}
    sq=sorted(stq)
    for j in range(0,len(sq),50):
        for q,e in (get(sq[j:j+50]) or {}).items(): lab[q]=e.get('labels',{}).get('en',{}).get('value')
    for v in out.values(): v['status']=[lab.get(s) for s in v.pop('status_q')]
    json.dump(out,open(cd+'/wd_api.json','w')); print(len(qs),len(out))
