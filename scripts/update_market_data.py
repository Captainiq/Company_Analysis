"""Build a VFTC EOD snapshot from an authorized NSE MCAP report.
Run only with permission for the intended use/distribution. No research data read.
"""
import argparse, csv, io, json, math, re, sys, zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

IST=timezone(timedelta(hours=5,minutes=30))
SOURCE='NSE daily MCAP report'
SERIES={'EQ':0,'BE':1,'BZ':2,'SM':3,'ST':4}
def key(s): return re.sub(r'[^a-z0-9]','',s.lower())
def date_of(s):
    for fmt in ('%d %b %Y','%d-%b-%Y','%d-%m-%Y','%d/%m/%Y','%Y-%m-%d','%d %b %y'):
        try:return datetime.strptime(s.strip(),fmt).date().isoformat()
        except ValueError:pass
    raise ValueError('Invalid trading date: '+s)
def number(s):
    try:
        v=float(s.replace(',','').strip())
        return v if math.isfinite(v) and v>0 else None
    except (ValueError,AttributeError):return None

def parse_report(blob, target):
    reader=csv.DictReader(io.StringIO(blob.decode('utf-8-sig',errors='replace')))
    columns={key(h):h for h in (reader.fieldnames or []) if h}
    def col(*names):
        for n in names:
            if key(n) in columns:return columns[key(n)]
        raise ValueError('Missing column '+str(names)+'; actual: '+str(list(columns)))
    trade=col('Trade Date','Trading Date'); last=col('Last Trade Date'); sym=col('Symbol'); series=col('Series'); name=col('Security Name'); category=col('Category'); close=col('Close Price/Paid up value(Rs.)','Close Price/Paid up value','Close Price(Rs.)'); cap=col('Market Cap(Rs.)','Market Capitalization(Rs.)','Market Capitalisation(Rs.)')
    quotes={}; priorities={}; matched=0
    for row in reader:
        try: report_day=date_of(row[trade]); traded=date_of(row[last]);
        except (ValueError,TypeError,AttributeError):continue
        if report_day!=target:continue
        matched+=1
        # Do not confuse paid-up value for a traded closing price.
        if traded!=target or row[category].strip().upper()!='LISTED':continue
        se=row[series].strip().upper(); symbol=row[sym].strip().upper()
        if se not in SERIES or not re.fullmatch(r'[A-Z0-9&._-]+',symbol):continue
        c=number(row[close]); m=number(row[cap]);
        if c is None or m is None:continue
        k='NSE:'+symbol
        if k in quotes and priorities[k]<=SERIES[se]:continue
        quotes[k]={'name':row[name].strip(),'close':c,'capCr':round(m/10_000_000,6),'date':traded}
        priorities[k]=SERIES[se]
    if not matched or not quotes:raise ValueError('No valid same-date NSE rows for '+target)
    return {'schema':1,'source':SOURCE,'reportDate':target,'quotes':quotes}

def parse_zip(blob, day):
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        target='mcap'+day.strftime('%d%m%Y')+'.csv'
        match=next((n for n in z.namelist() if Path(n).name.lower()==target),None)
        if not match or z.getinfo(match).file_size>8_000_000:raise ValueError('Expected MCAP file absent or too large')
        return parse_report(z.read(match),day.isoformat())

def fetch(day):
    root='https://nsearchives.nseindia.com'
    filename=day.strftime('PR%d%m%y.zip')
    urls=[f'{root}/archives/equities/bhavcopy/pr/{filename}',f'{root}/content/historical/EQUITIES/{day:%Y}/{day.strftime("%b").upper()}/{filename}']
    for url in urls:
        try:
            with urlopen(Request(url,headers={'User-Agent':'VFTC authorized EOD research/1.4','Accept':'application/zip, */*'}),timeout=20) as r:
                blob=r.read(10_000_001)
            if len(blob)>10_000_000:raise ValueError('Report exceeds size limit')
            feed=parse_zip(blob,day)
            if len(feed['quotes'])<100:raise ValueError('Unexpectedly small daily report; refusing to publish')
            return feed
        except Exception as e:print(f'{day}: {type(e).__name__}: {e}',file=sys.stderr)
    return None

def main():
    p=argparse.ArgumentParser();p.add_argument('--output',default='market-data.json');p.add_argument('--csv',type=Path,help='Use a local authorized MCAP CSV instead');p.add_argument('--date',help='ISO trade date required with --csv');args=p.parse_args()
    # Site distribution is suspended pending written public bulk redistribution rights.
    # A scheduled build must replace any stale file, even if the old feed flag is on.
    if Path(args.output).resolve() == (Path(__file__).resolve().parents[1] / '_site' / 'market-data.json'):
        Path(args.output).write_text(json.dumps({'schema':1, 'status':'paused', 'reportDate':None, 'quotes':{},
            'source':'Public bulk distribution paused pending permissions review'})+'\n',encoding='utf-8')
        print('Public bulk NSE distribution paused. No report requested.')
        return
    if args.csv:
        if not args.date:p.error('--date is required with --csv')
        feed=parse_report(args.csv.read_bytes(),args.date)
    else:
        now=datetime.now(IST);start=now.date() if (now.hour,now.minute)>=(15,30) else now.date()-timedelta(days=1)
        feed=None
        for offset in range(10):
            day=start-timedelta(days=offset)
            feed=fetch(day)
            if feed:break
        if not feed:raise SystemExit('No valid recent daily report; previous deployment retained.')
    path=Path(args.output);path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix('.tmp');temp.write_text(json.dumps(feed,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8');temp.replace(path)
    print(f"{feed['reportDate']}: {len(feed['quotes'])} quotes")
if __name__=='__main__':main()
