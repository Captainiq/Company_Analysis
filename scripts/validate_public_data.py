"""Reject private backup fields in the public watchlist snapshot."""
import json, sys, math
from datetime import datetime
with open(sys.argv[1], encoding="utf-8") as f:
    x=json.load(f)
assert set(x)=={"format","publishedAt","watchlist","macro"}
assert x["format"]=="panapetty-vftc-public-v1"
datetime.fromisoformat(x["publishedAt"].replace("Z","+00:00"))
assert isinstance(x["watchlist"],list)
texts={"company","ticker","sector","category","researchDate","priority","method","filingDate"}
nums={"fair","mos","upside"}
def numeric(v): return v is None or (type(v) in (float,int) and math.isfinite(v))
for r in x["watchlist"]:
    assert set(r)==texts|nums|{"progress","recovery"}
    assert all(isinstance(r[k],str) for k in texts)
    assert all(numeric(r[k]) for k in nums)
    assert type(r["progress"]) is int and 0<=r["progress"]<=7
    assert type(r["recovery"]) is bool
assert set(x["macro"])=={f"macro{k}{i}" for k in ("Rate","Cpi","Gdp") for i in range(5)}
assert all(numeric(v) for v in x["macro"].values())
print("Public snapshot schema validated")
