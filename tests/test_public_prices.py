"""Offline tests for the market fields of the public deployment copy."""
import copy
from datetime import date
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh_public_prices import eligible, nse_symbol, refresh, SOURCE


class PublicPrices(unittest.TestCase):
    def setUp(self):
        self.day = date(2025, 1, 6)
        self.data = dict(format='panapetty-vftc-public-v2', publishedAt='2024-09-02T09:00:00Z',
                         watchlist=[dict(ticker='SAMPLE.NS', company='Example', fair=125, progress=7)],
                         details=[dict(ticker='SAMPLE.NS', company='Example', asOf='2025-01-02',
                                       price='91', cap='', signalDate='2024-09-01', marketQuote=None)])
        self.quote = dict(date='2025-01-06', close=100.0, capCr=5512.25, name='Private field')
        self.report = dict(reportDate='2025-01-06', source=SOURCE,
                           quotes={'NSE:SAMPLE':self.quote, 'NSE:EXCLUDED':self.quote})

    def test_exact_selected_fields(self):
        self.assertEqual(refresh(self.data, {}, self.report, self.day), ['2025-01-06'])
        study = self.data['details'][0]
        row = self.data['watchlist'][0]
        self.assertEqual(study['marketQuote'], dict(symbol='NSE:SAMPLE', date='2025-01-06',
                                                    source=SOURCE, close=100.0, capCr=5512.25))
        self.assertEqual((study['price'], study['cap'], study['signalDate']), ('100.0','5512.25','2024-09-01'))
        self.assertEqual(row['upside'], 25)
        self.assertAlmostEqual(row['mos'], 20)
        self.assertEqual(self.data['publishedAt'], '2024-09-02T09:00:00Z')
        self.assertNotRegex(json.dumps(self.data), 'Private field|EXCLUDED')

    def test_no_cross_exchange_or_hidden_studies(self):
        for ticker in ('BSE:123456', 'EXAMPLE.BO', '123456', ''):
            self.assertIsNone(nse_symbol(ticker))
        for coverage in ('Draft', 'Under review', 'Under research', 'Archived'):
            self.data['details'][0]['coverage'] = coverage
            self.assertFalse(eligible(self.data))
        self.data['details'][0]['coverage'] = 'Published'
        self.data['watchlist'][0]['progress'] = 6
        self.assertFalse(eligible(self.data))
        self.data['watchlist'][0]['progress'] = 7
        for key in ('watchlist','details'):
            self.data[key].append({**self.data[key][0], 'ticker':'NSE:SAMPLE'})
        self.assertFalse(eligible(self.data))

    def test_bad_quote_cannot_replace_verified_values(self):
        for change in ({'date':'2025-01-07'}, {'date':'2025-02-30'}, {'close':False},
                       {'close':float('nan')}, {'capCr':-10}, {'capCr':None}, {'date':'2025-01-03'}):
            original = copy.deepcopy(self.data)
            report = {**self.report, 'quotes':{'NSE:SAMPLE':{**self.quote, **change}}}
            self.assertFalse(refresh(self.data, {}, report, self.day))
            self.assertEqual(self.data, original)

    def test_outage_or_older_report_preserves_latest_close_only(self):
        live = copy.deepcopy(self.data)
        refresh(live, {}, self.report, self.day)
        live['details'][0]['privateNote'] = 'Do not copy'
        for report in (None, {**self.report, 'reportDate':'2025-01-03',
                               'quotes':{'NSE:SAMPLE':dict(date='2025-01-03', close=85, capCr=200)}}):
            copy_for_pages = copy.deepcopy(self.data)
            refresh(copy_for_pages, eligible(live), report, self.day)
            study = copy_for_pages['details'][0]
            self.assertEqual(study['asOf'], '2025-01-06')
            self.assertNotIn('privateNote', study)
        self.data['details'][0]['asOf'] = '2025-01-07'
        self.assertFalse(refresh(self.data, eligible(live), self.report, date(2025, 1, 7)))


if __name__ == '__main__':
    unittest.main()
