"""Exercise the standalone job offline with synthetic exchange rows and a fake GitHub client."""
from pathlib import Path
from unittest import TestCase, main, mock
import base64
import json
import os
import textwrap
import types

source = (Path(__file__).resolve().parents[1] / 'ops/panapetty-quotes.yml').read_text()
body = source.split("python3 - <<'PY'\n", 1)[1].split('\n          PY\n', 1)[0]
job = types.ModuleType('private_quotes')
exec(compile(textwrap.dedent(body), 'private quote workflow', 'exec'), job.__dict__)

class Tests(TestCase):
    def test_bse(self):
        csv = b'Scrip Code,Trade Date,Close Price,Market Cap (Rs.)\n123456,2025-02-09,110.7,12345600000\n123456,2025-02-11,150,13000000000'
        q = job.parse_bse(csv, '2025-02-10')
        self.assertEqual(q, {'BSE:123456':{'date':'2025-02-09','close':110.7,'capCr':1234.56}})
        cr = csv.replace(b'Market Cap (Rs.)', b'CapCr').replace(b'12345600000', b'1234.56')
        self.assertEqual(job.parse_bse(cr, '2025-02-10'), q)
        with self.assertRaises(ValueError):
            job.parse_bse(csv.replace(b'Market Cap (Rs.)',b'Market Cap'), '2025-02-10')
        with self.assertRaises(ValueError):
            job.parse_bse(cr+b'\n123456,2025-02-09,100,500','2025-02-10')

    def test_nse(self):
        csv = b'Trade Date,Symbol,Series,Security Name,Category,Last Trade Date,Close Price(Rs.),Market Cap(Rs.)\n2025-01-02,DEMO,EQ,Demo,LISTED,2025-01-02,110.75,12345600000\n2025-01-02,OLD,EQ,Old,LISTED,2025-01-01,5,45000000'
        quotes = job.parse_report(csv,'2025-01-02')['quotes']
        self.assertEqual(set(quotes),{'NSE:DEMO'})
        self.assertEqual(quotes['NSE:DEMO']['capCr'],1234.56)

    @mock.patch.dict(os.environ, GITHUB_REF='refs/heads/main', BSE_REPORT_URL='')
    def test_private_paths(self):
        repo={'private':True,'visibility':'private','full_name':job.repo,'default_branch':'main'}
        writes=[]
        def request(path='',payload=None,raw=False):
            if not path:return repo
            if path=='/contents/market/bse.csv?ref=main':return None
            if path=='/contents/market/quotes.json?ref=main':
                if not writes:return None
                return dict(type='file',encoding='base64',sha='1'*40,content=writes[-1]['content'])
            self.assertEqual(path,'/contents/market/quotes.json')
            writes.append(payload)
        sample={'quotes':{'NSE:DEMO':{'date':'2025-02-12','capCr':2200,'close':42}}}
        with mock.patch.object(job,'github',request),mock.patch.object(job,'fetch',return_value=sample):
            job.run()
            job.run()
            self.assertEqual(len(writes),1)
            self.assertEqual(json.loads(base64.b64decode(writes[0]['content']))['scope'],'owner')
            repo.update(private=False,visibility='public')
            with self.assertRaises(RuntimeError):job.run()
            self.assertEqual(len(writes),1)

if __name__=='__main__':main()
