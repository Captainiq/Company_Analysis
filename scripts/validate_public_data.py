"""Reject private backup fields in the public watchlist snapshot."""
import json, sys, math, re
from datetime import date, timedelta, timezone
if not __debug__:
    raise RuntimeError("Public data checks require assertions. Run without -O.")
from datetime import datetime
from pathlib import Path
with open(sys.argv[1], encoding="utf-8") as f:
    x=json.load(f)
legacy=x.get("format")=="panapetty-vftc-public-v1"
assert legacy or x.get("format")=="panapetty-vftc-public-v2"
assert set(x)=={"format","publishedAt","watchlist","macro"}|(set() if legacy else {"details"})|({"swing"} if "swing" in x and not legacy else set())
if "swing" in x:
    assert isinstance(x["swing"],list)
    allowed = {"Screening","Oversold Watchlist","Fundamental Research Pending","Fundamental Red Flag",
               "Waiting for Swing Low","Swing Low Confirmed","Waiting for Buying Momentum","Waiting for Breakout",
               "Entry Candidate","Setup Expired","Setup Invalidated","Archived","Ambiguous"}
    for row in x["swing"]:
        assert all(isinstance(row[k],str) and len(row[k])<=300 for k in ("company","ticker","sector"))
        if set(row)=={"company","ticker","sector","dailyLow","kpiImproved","undervalued"}:
            assert all(row[k] is None or type(row[k]) is bool for k in ("dailyLow","kpiImproved","undervalued"))
            continue
        assert set(row)=={"company","ticker","sector","date","rsi","fundamental","low","momentum","status"}
        assert date.fromisoformat(row["date"]).isoformat()==row["date"]
        assert all(type(row[k]) in (float,int) for k in ("rsi","fundamental","low","momentum"))
        assert 0<=row["rsi"]<=100 and 0<=row["fundamental"]<=70 and row["fundamental"]*2%1==0
        assert row["low"] in (0,5) and row["momentum"] in (0,5,10,15,20,25) and row["status"] in allowed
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
def iso_date(v):
    return isinstance(v,str) and date.fromisoformat(v).isoformat()==v

def validate_macro(m):
    keys=("Rate","Cpi","Gdp")
    values={f"macro{k}{i}" for k in keys for i in range(5)}
    extras={f"source{k}" for k in keys} | {
        f"{field}{k}{i}" for k in keys for field in ("release","period") for i in range(5)
    }
    assert values <= set(m) <= values | extras
    assert all(numeric(m[k]) for k in values)
    assert all(isinstance(m[k],str) for k in extras if k in m)
    today=datetime.now(timezone(timedelta(hours=5,minutes=30))).date().isoformat()
    for k in keys:
        last=""
        for i in range(5):
            period=m.get(f"period{k}{i}","")
            release=m.get(f"release{k}{i}","")
            if period:
                assert last < period <= today
                assert iso_date(period) if k=="Rate" else re.fullmatch("[0-9]{4}-(0[1-9]|1[0-2])",period)
                assert k!="Gdp" or period[-2:] in ("03","06","09","12")
                last=period
            if release:
                assert iso_date(release) and period<=release<=today

validate_macro(x["macro"])
print("Public snapshot schema validated")

if not legacy:
    p=json.loads(Path(__file__).with_name('public_research_schema.json').read_text(encoding='utf-8'))
    def valid_monitor(r):
        if not isinstance(r,dict):
            return False
        name=r.get('type')
        fields=['type']+p['monitors'][name] if name in p['monitors'] else p['other']
        group={'Quarterly earnings':'earnings','Management guidance':'guidance','Major order wins':'orders','Credit Rating':'events','Promoter Action':'events'}.get(name,'')
        if not text(r,fields,group):
            return False
        if group=='orders' and r.get('orderDate'):
            try:
                return date.fromisoformat(r['orderDate']).isoformat()==r['orderDate']
            except ValueError:
                return False
        return True
    def extended(r,keys,group):
        return keys+[k for k in p['extensions'].get(group,[])+p['tracking']['fields'].get(group,[]) if k in r]
    def text(r,keys,group):
        keys=extended(r,keys,group)
        return isinstance(r,dict) and set(r)==set(keys) and all(isinstance(v,str) for v in r.values())
    assert isinstance(x['details'],list) and len(x['details'])==len(x['watchlist'])
    for d,w in zip(x['details'],x['watchlist']):
        text_keys = p['strings'] if 'equityShares' in d else ['liquidity' if k=='equityShares' else k for k in p['strings']]
        text_keys=extended(d,text_keys,'strings')
        assert not d.get('tradeNotes'), 'Keep internal trade notes out of public snapshots'
        optional = []
        t=p['tracking']
        for key,fields in t['records'].items():
            if key not in d:
                continue
            optional.append(key)
            assert isinstance(d[key],list)
            for row in d[key]:
                assert isinstance(row,dict) and set(row)==set(fields) and all(isinstance(v,str) for v in row.values())
        assert not d.get('finalRecovery') or d['finalRecovery'] in t['recovery']
        for entry in d.get('upcoming',[]):
            assert not entry['status'] or entry['status'] in t['statuses']
            assert all(not entry[k] or iso_date(entry[k]) for k in ('announcementDate','achievementDate','nextReviewDate'))
        for row in d.get('macroDrivers',[]):
            assert not row['lastReviewed'] or iso_date(row['lastReviewed'])
        assert d.get('coverage','Published') in ('Published','Under research','Under review')
        for field in ('publicChangeDate','reviewAsOf','nextResultsDate'):
            assert not d.get(field) or iso_date(d[field])
        if 'cycleHistory' in d:
            optional.append('cycleHistory')
            history=d['cycleHistory']
            assert 'stockCycle' in d and isinstance(history,list) and len(history)<=24
            for record in history:
                assert isinstance(record,dict) and len(record)>1 and iso_date(record['date'])
                assert all(k in p['stockCycle'] and v in p['stockCycle'][k]
                           for k,v in record.items() if k!='date')
        if 'reviewComparison' in d:
            optional.append('reviewComparison')
            pair=d['reviewComparison']
            assert isinstance(pair,dict) and set(pair)=={'previousDate','currentDate','rows'}
            assert iso_date(pair['previousDate']) and iso_date(pair['currentDate']) and pair['previousDate']<=pair['currentDate']
            assert isinstance(pair['rows'],list) and 0<len(pair['rows'])<=len(p['reviewParameters'])
            for row in pair['rows']:
                assert isinstance(row,dict) and set(row)=={'parameter','previous','current','change'}
                assert row['parameter'] in p['reviewParameters'] and all(isinstance(v,str) and v.strip() for v in row.values())
            assert len({r['parameter'] for r in pair['rows']})==len(pair['rows'])
        if 'revisions' in d:
            optional.append('revisions')
            assert isinstance(d['revisions'],list) and len(d['revisions'])<=20
            for row in d['revisions']:
                assert set(row)=={'date','note'} and iso_date(row['date']) and isinstance(row['note'],str)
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
        assert all('primary' not in r or r['primary']=='Yes' for r in d['kpis'])
        assert sum('primary' in r for r in d['kpis']) <= 1
        for key in ('screeningDate','valuationReviewDate'):
            assert not d.get(key) or iso_date(d[key])
        assert d.get('reasonYes10', '') in ('', 'Yes', 'No')
        assert d.get('reasonYes10') == 'Yes' or not d.get('reasonNotes10')
        for i in '012345679':
            assert not d.get('reasonDate'+i) or iso_date(d['reasonDate'+i])
            if d['reasonYes'+i]!='Yes':
                assert not any(k+i in d for k in ('reasonDate','reasonSeverity','reasonDirection','reasonSource'))
        assert isinstance(d['monitors'],list) and all(valid_monitor(r) for r in d['monitors'])
        records=d['catalysts']+d['monitors']
        for group,key in ((records,'eventId'),(d.get('upcoming',[]),'catalystId')):
            ids=[r[key] for r in group if r.get(key)]
            assert len(ids)==len(set(ids))
        for row in records:
            assert not row.get('eventCategory') or row['eventCategory'] in t['categories']
            assert all(not row.get(k) or iso_date(row[k]) for k in ('eventDate','guidanceDate'))
        a=d['catalystAvailability'];assert set(a)==set(p['availability']) and all(v in ('','Available','Not Available') for v in a.values())
        q=d['marketQuote']
        if q is not None:
            assert set(q)==set(p['quote']) and all(isinstance(q[k],str) for k in ('symbol','date','source')) and all(numeric(q[k]) and q[k] is not None and q[k]>0 for k in ('close','capCr'))
    print('Detailed public research schema validated')
