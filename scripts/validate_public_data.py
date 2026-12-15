"""Reject private backup fields in the public watchlist snapshot."""
import json, sys, math
from datetime import datetime
from pathlib import Path
with open(sys.argv[1], encoding="utf-8") as f:
    x=json.load(f)
legacy=x.get("format")=="panapetty-vftc-public-v1"
assert legacy or x.get("format")=="panapetty-vftc-public-v2"
assert set(x)=={"format","publishedAt","watchlist","macro"}|(set() if legacy else {"details"})
datetime.fromisoformat(x["publishedAt"].replace("Z","+00:00"))
assert isinstance(x["watchlist"],list)
texts={"company","ticker","sector","category","researchDate","method","filingDate"}
nums={"fair","mos","upside"}
def numeric(v): return v is None or (type(v) in (float,int) and math.isfinite(v))
for r in x["watchlist"]:
    # Older snapshots included this field. New snapshots omit it.
    extras = {"priority"} if "priority" in r else set()
    assert set(r)==texts|nums|{"progress","recovery"}|extras
    assert all(isinstance(r[k],str) for k in (texts|extras))
    assert all(numeric(r[k]) for k in nums)
    assert type(r["progress"]) is int and 0<=r["progress"]<=7
    assert type(r["recovery"]) is bool
assert set(x["macro"])=={f"macro{k}{i}" for k in ("Rate","Cpi","Gdp") for i in range(5)}
assert all(numeric(v) for v in x["macro"].values())
print("Public snapshot schema validated")

if not legacy:
    p=json.loads(Path(__file__).with_name('public_research_schema.json').read_text(encoding='utf-8'))
    from datetime import date
    def valid_monitor(r):
        if not isinstance(r,dict):
            return False
        name=r.get('type')
        fields=['type']+p['monitors'][name] if name in p['monitors'] else p['other']
        group={'Management guidance':'guidance','Major order wins':'orders'}.get(name,'')
        if not text(r,fields,group):
            return False
        if group=='orders' and r.get('orderDate'):
            try:
                return date.fromisoformat(r['orderDate']).isoformat()==r['orderDate']
            except ValueError:
                return False
        return True
    def extended(r,keys,group):
        return keys+[k for k in p['extensions'].get(group,[]) if k in r]
    def text(r,keys,group):
        keys=extended(r,keys,group)
        return isinstance(r,dict) and set(r)==set(keys) and all(isinstance(v,str) for v in r.values())
    assert isinstance(x['details'],list) and len(x['details'])==len(x['watchlist'])
    for d,w in zip(x['details'],x['watchlist']):
        text_keys = p['strings'] if 'equityShares' in d else ['liquidity' if k=='equityShares' else k for k in p['strings']]
        text_keys=extended(d,text_keys,'strings')
        assert not d.get('tradeNotes'), 'Keep internal trade notes out of public snapshots'
        optional = []
        if 'stockCycle' in d:
            cycle = d['stockCycle']
            assert isinstance(cycle, dict) and cycle, 'Invalid stock cycle assessment'
            assert all(key in p['stockCycle'] and value in p['stockCycle'][key]
                       for key, value in cycle.items()), 'Unknown stock cycle field or selection'
            optional.append('stockCycle')
        assert set(d)==set(text_keys+p['bools']+optional+['kpis','catalysts','monitors','catalystAvailability','marketQuote'])
        assert all(isinstance(d[k],str) for k in text_keys) and all(type(d[k]) is bool for k in p['bools'])
        assert all(d[k]==w[k] or (k=='company' and not d[k] and d['ticker']==w[k]) for k in ('company','ticker','sector','category'))
        for key in ('kpis','catalysts'):
            assert isinstance(d[key],list) and all(text(r,p[key],key) for r in d[key])
        assert isinstance(d['monitors'],list) and all(valid_monitor(r) for r in d['monitors'])
        a=d['catalystAvailability'];assert set(a)==set(p['availability']) and all(v in ('','Available','Not Available') for v in a.values())
        q=d['marketQuote']
        if q is not None:
            assert set(q)==set(p['quote']) and all(isinstance(q[k],str) for k in ('symbol','date','source')) and all(numeric(q[k]) and q[k] is not None and q[k]>0 for k in ('close','capCr'))
    print('Detailed public research schema validated')
