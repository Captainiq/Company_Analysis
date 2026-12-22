"""Check the review build without a network request, account or private backup."""
import json
import copy
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]


class Publication(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.out = Path(self.tmp.name)
        self.snapshot = self.out / 'public-data.json'
        self.data = json.loads((ROOT/'public-data.json').read_text())
        self.example = self.data['details'][0]
        self.example.update({
            'publicChangeNote': 'Changes reviewed', 'publicChangeDate': '2025-06-01',
            'revisions': [{'date': '2025-04-01', 'note': 'Check completed'}],
            'nextResultsDate': '2027-01-21', 'reviewDate': '2027-02-12',
            'coverage': 'Published', 'analystName': 'Fictional <Analyst>',
            'stockCycle': {'macroImpact': 'Neutral'},
            'cycleHistory': [{'date': '2025-02-10', 'pricePhase': 'Down'}],
        })
        self.data['macro'].update(periodCpi0='2025-01', releaseCpi0='2025-02-10', sourceCpi='Example bulletin')

    def validate(self, obj, valid):
        self.snapshot.write_text(json.dumps(obj))
        result = subprocess.run([sys.executable,ROOT/'scripts/validate_public_data.py',self.snapshot],
                                text=True, capture_output=True)
        self.assertEqual(result.returncode == 0, valid, result.stderr)

    def test_approved_pair(self):
        entry=dict(parameter='Fair value',previous='₹100.00',current='₹125.00',change='+25%')
        self.example['reviewComparison']=dict(previousDate='2025-01-05',currentDate='2025-06-02',rows=[entry])
        self.validate(self.data,True)
        for key,value in [('approvedReview',{}),('researchReviews',[]),('valuationHistory',[]),('valuationQuote',{})]:
            bad=copy.deepcopy(self.data)
            bad['details'][0][key]=value
            self.validate(bad,False)
        for changes in [dict(previousDate='2026-01-01'),dict(rows=[]),dict(rows=[entry,entry]),
                        dict(rows=[dict(entry,notes='private')]),dict(rows=[dict(entry,parameter='Other')])]:
            bad=copy.deepcopy(self.data)
            bad['details'][0]['reviewComparison'].update(changes)
            self.validate(bad,False)

    def test_monitoring(self):
        schema=json.loads((ROOT/'scripts/public_research_schema.json').read_text())['tracking']
        for field,keys in schema['records'].items():
            self.example[field]=[dict.fromkeys(keys,'')]
        self.example['upcoming'][0].update(name='New line',catalystId='CAT-1',status='Achieved',
                                           expectedPeriod='FY25',achievementDate='2025-02-28')
        self.example.update(finalRecovery='Expansion',thesisStatus='Intact')
        self.validate(self.data,True)
        for changes in [dict(status='Done'),dict(achievementDate='2025-02-29'),
                        dict(trackingHistory=[]),dict(targetValue=0),dict(backup='x')]:
            bad=copy.deepcopy(self.data)
            bad['details'][0]['upcoming'][0].update(changes)
            self.validate(bad,False)
        bad=copy.deepcopy(self.data)
        bad['details'][0]['upcoming']*=2
        self.validate(bad,False)

    def test_swing_allowlist(self):
        self.data['swing']=[dict(company='Demo',ticker='DEMO',sector='Test',date='2025-01-01',
            rsi=28.5,fundamental=62.5,low=5,momentum=15,status='Waiting for Breakout')]
        self.validate(self.data, True)
        for k,v in [('portfolio',1000),('notes','private'),('status','Active Trade'),
                    ('fundamental',71),('low',True),('momentum',24),('date','2025-02-30')]:
            bad=copy.deepcopy(self.data)
            bad['swing'][0][k]=v
            self.validate(bad,False)

    def test_swing_three_checks(self):
        self.data['swing']=[dict(company='Demo',ticker='DEMO',sector='Test',
                                dailyLow=None,kpiImproved=False,undervalued=True)]
        self.validate(self.data,True)
        for key,value in [('dailyLow',1),('kpiImproved','Yes'),('undervalued',[]),
                          ('manualLows',[]),('bars',[]),('rsi',25),('leadingKpi','Orders')]:
            bad=copy.deepcopy(self.data)
            bad['swing'][0][key]=value
            self.validate(bad,False)

    def test_strict_snapshot(self):
        self.validate(self.data, True)
        for key, value in [
            ('coverage','Draft'), ('cycleHistory',[{'date':'2025-05-10','privateNote':'test'}]),
            ('revisions',[{'date':'2025-05-10','note':'test','secret':1}]),
            ('nextResultsDate','2027-02-30'), ('shareSchedule', True),
            ('publicChangeDate','2025-02-30'), ('revision','legacy private text'),
            ('beforeOwnerQuote',{}), ('publishMode','Published')
        ]:
            invalid = copy.deepcopy(self.data)
            invalid['details'][0][key] = value
            self.validate(invalid,False)
        for key, value in [('macroPolicyNotes','private'),('periodCpi1','2024-12'),
                           ('releaseCpi0','2024-01-01'),('periodGdp2','2025-02')]:
            self.validate({**self.data,'macro':{**self.data['macro'],key:value}},False)

    def test_stage_extensions(self):
        self.example.update(screeningDate='2025-01-01', signalRsi='29', screeningHigh='120',
                            reasonYes2='Yes', reasonSeverity2='High', reasonDate2='2025-01-02',
                            previousFairValue='100', valuationReviewDate='2025-04-02')
        kpis=self.example['kpis']
        kpis[0].update(primary='Yes', managementTarget='20%', targetPeriod='FY28')
        self.validate(self.data, True)
        for fields in (dict(reasonYes2='No'), dict(valuationHistory=[]), dict(shareStageDetails='Yes'),
                       dict(screeningDate='2025-02-30'), dict(reasonDate2='not a date')):
            invalid=copy.deepcopy(self.data)
            invalid['details'][0].update(fields)
            self.validate(invalid,False)
        kpis.append(dict(kpis[0]))
        self.validate(self.data,False)

    def test_search_pages(self):
        self.data['details'][1]['coverage']='Under review'
        self.data['watchlist'][2]['progress']=6
        self.validate(self.data,True)
        subprocess.run([sys.executable,ROOT/'scripts/build_pages.py',self.out],check=True)
        urls=[e.text for e in ET.parse(self.out/'sitemap.xml').findall('.//{*}loc')]
        self.assertEqual(len(set(urls)),len(urls))
        self.assertIn('Fictional &lt;Analyst&gt;', (self.out/'research/piind/index.html').read_text())
        self.assertFalse((self.out/'research/hindzinc').exists())
        self.assertFalse((self.out/'research/gravita').exists())
        self.assertNotIn('gravita', (self.out/'research/index.html').read_text().lower())
        self.assertNotIn('gravita', ' '.join(urls))
        for page in self.out.glob('research/*/index.html'):
            html=page.read_text()
            self.assertEqual(html.count('<h1>'),1)
            self.assertEqual(html.count('href="../../#research/'),8)
            self.assertIn(re.search(r'rel="canonical" href="([^"]+)"',html)[1],urls)

    def test_schema_matches_browser(self):
        source=(ROOT/'assets/workspace.js').read_text()
        embedded=re.search(r'^const PUBLIC_SCHEMA=(.+);$',source,re.M)[1]
        self.assertEqual(json.loads(embedded),json.loads((ROOT/'scripts/public_research_schema.json').read_text()))


if __name__=='__main__':
    unittest.main()

