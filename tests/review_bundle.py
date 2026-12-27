"""Build a portable, network-isolated reviewer kit. Never reads an owner file or any secrets."""
import base64
import hashlib
import json
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'baseline'
OUT = ROOT / 'review-kit'
DATA = json.loads((ROOT/'public-data.json').read_text())
PAGES = [('home','Homepage',''), ('watchlist','Watchlist','#watchlist'),
         ('snapshot','Investment Snapshot','#research/TARIL'), ('kpi','KPI Trends','#research/TARIL/4'),
         ('timeline','Management Guidance','#research/TARIL/6'), ('recovery','Recovery Assessment','#research/TARIL/7')]


def portable(src, filename, research):
    """Inline only the app scripts, styles and public inputs. Hash every executable script."""
    html = (src/'index.html').read_text()
    hashes = []
    def script(body):
        assert '</script' not in body.lower()
        hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()+"'")
        return '<script>'+body+'</script>'
    def resource(match):
        path=src/match[1]
        assert path.resolve().parent==(src/'assets').resolve()
        return path.read_text()
    # No cloud login, real submissions, analytics, network fall-through, or API credentials.
    inputs=json.dumps({'./public-data.json':research,'./market-data.json':json.loads((ROOT/'market-data.json').read_text())},ensure_ascii=True).replace('<',r'\u003c')
    shim=script("""{
      const inputs="""+inputs+""";
      window.fetch=async key=>{
        if(!Object.hasOwn(inputs,key))throw Error('Offline development preview');
        return new Response(JSON.stringify(inputs[key]),{headers:{'Content-Type':'application/json'}});
      };
    }""")
    html=re.sub(r'<link rel="stylesheet" href="(assets/[^"?]+\.css)(?:\?[^"]*)?">',lambda m:'<style>'+resource(m)+'</style>',html)
    html=re.sub(r'<script src="(assets/[^"?]+\.js)(?:\?[^"]*)?"></script>',lambda m:script(resource(m)),html)
    html=html.replace('</head>',shim+'<style>[data-request-company]{display:none!important}</style></head>')
    assert len(hashes)>8 and '<script src=' not in html
    assert "script-src 'self'" in html
    html=html.replace("script-src 'self'","script-src "+' '.join(hashes))
    html=re.sub(r'connect-src [^;]+;', "connect-src 'none';",html)
    (OUT/filename).write_text(html,encoding='utf-8')


FIXTURE="""async()=>{
 const make=(name,ticker,sector,id)=>{
   const s=Object.assign(blank(),{id,company:name,ticker,sector,category:'Fictional study',price:'100',method:'DCF',cap:'8600',
     asOf:'2025-09-12',signalDate:'2025-09-12',modelDate:'2025-09-12',equityShares:'10000000',manualBase:'125',
     bearValue:'90',bullValue:'148',scrapEnabled:'No',shareMonitoring:true,shareStageDetails:true,shareSchedule:true,
     finalRecovery:'Recovery Awaited',disclosure:'Fictional example for testing only.',thesisStatus:'Under review',
     reratingCatalyst:'Higher utilisation could restore operating margins.',
     catalystAvailability:Object.fromEntries(catalystNames().map(k=>[k,'Not Available'])),
     catalysts:[{name:'New production line',filingDate:'2025-05-12',confidence:'High',confirm:'Filed',notes:'Phase one is operational.'}],
     kpis:[kpiRow({name:'Operating margin',primary:'Yes',unit:'%',direction:'Higher',period:'2025-06',v0:'14',v1:'13',v2:'12',v3:'12',v4:'11',v5:'12'})]});
   for(const [k] of riskChecks)s[k]='No';
   for(const {i} of declineReasons)s['reasonYes'+i]='No';
   return s;
 };
 const s=make('Example Engineering Ltd','DEMO','Capital Goods','demo-a');
 s.stockCycle={pricePhase:'Recovery or Base',businessPhase:'Stabilising',valuationView:'Undervalued',macroImpact:'Neutral'};
 s.upcoming=[{name:'Line two commissioning',status:'In progress',expectedPeriod:'2027-02-15',category:'Expansion',priority:'High',catalystId:'CAT-DEMO'},
   {name:'Export certification',status:'Upcoming',expectedPeriod:'Q1 FY28',category:'Regulatory developments',priority:'Medium'},
   {name:'Customer approval',status:'Upcoming',expectedPeriod:'After product trials',category:'Expansion',priority:'Low'}];
 s.thesisItems=[{description:s.reratingCatalyst,priority:'High',expectedPeriod:'FY28',relatedKpi:'Operating margin',status:'In progress'}];
 s.catalystAvailability['Management guidance']='Available';s.catalystAvailability['Quarterly earnings']='Available';
 s.monitors=[{type:'Management guidance',item:'Utilisation',revisedGuidance:'Reach 80% utilisation',targetType:'Numeric',targetRule:'At least',targetValue:'80',targetUnit:'%',actualValue:'84',guidancePeriod:'FY25'},
  {type:'Quarterly earnings',lastQuarter:'2025-06',revenueYoY:'11',operatingProfitYoY:'16',operatingMargin:'12',netProfitYoY:'8',debtMovement:'Decreasing'}];
 const past=(date,price,bear,fairValue,bull,reason,replacedOn)=>({modelDate:date,price:String(price),asOf:date,bearValue:String(bear),fairValue,bullValue:String(bull),method:'DCF',valuationRevisionReason:reason,replacedOn});
 s.valuationHistory=[past('2025-03-12',110,94,120,135,'','2025-06-12'),past('2025-06-12',96,82,114,130,'Reduced volume outlook','2025-09-12'),
   past('2025-09-12',100,90,125,148,'Higher utilisation','2025-12-12')];
 Object.assign(s,{signalDate:'2025-12-12',modelDate:'2025-12-12',price:'115',asOf:'2025-12-12',manualBase:'140',bearValue:'97',bullValue:'160',valuationRevisionReason:'Improving margins',thesisStatus:'Strengthening',finalRecovery:'Early Recovery'});
 Object.assign(s.kpis[0],{v0:'13',v1:'12',v2:'12',v3:'11',v4:'12',v5:'14',period:'2025-09'});
 const t=make('Example Textiles Ltd','DEMO2','Textiles','demo-b');
 t.upcoming=[{name:'Mill modernisation',expectedPeriod:'2027-02-22',status:'Delayed',nextReviewDate:'2025-01-01',priority:'High',category:'Capital expenditure'}];
 const lib=validatedLibrary({stocks:[s,t],selected:s.id}),example=createPublicSnapshot(lib,new Set([s.id]),{0:'Published',1:'Published'});
 if(example.details.length!==2||example.details[0].reviewComparison)throw Error('Invalid sample');
 const salt=crypto.getRandomValues(new Uint8Array(16)),pass='Example-'+crypto.randomUUID().slice(0,8);
 const key=await deriveOwnerKey(pass,salt);
 return {example,vault:await makeVault(lib,'Example',key,b64(salt)),pass};
}"""


def capture(browser):
    sample=None
    for mode,w,h in [('desktop',1440,1000),('mobile',390,844)]:
        for version in ['before','after']:
            page=browser.new_page(viewport={'width':w,'height':h})
            page.set_default_timeout(12000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            page.route('https://**/*',lambda r:r.abort())
            page.goto((OUT/(version+'.html')).as_uri())
            page.wait_for_selector('.home-study')
            def shot(name,top=True):
                if top:page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                page.wait_for_timeout(250)
                page.screenshot(path=OUT/f'{name}-{version}-{mode}.png',animations='disabled')
            shot('home')
            if version=='after':
                # Capture the actual pending state without slowing down normal page loads.
                page.evaluate("homeLoading()")
                page.wait_for_selector('#skipLaunch7')
                shot('loading')
                page.evaluate("showSamples4()")
            page.evaluate("location.hash='watchlist'")
            page.wait_for_selector('tr[data-public-index]')
            shot('watchlist')
            page.evaluate("openPublished(publicData.watchlist.findIndex(r=>r.ticker==='TARIL'))")
            shot('snapshot')
            for i,name in [(3,'kpi'),(5,'timeline'),(6,'recovery')]:
                page.evaluate('i=>goto(i)',i)
                page.wait_for_selector('#readview .chapter')
                if i==5:page.evaluate("document.querySelector('#readview details')?.setAttribute('open','')")
                shot(name)
            if version=='after':
                if not sample:
                    sample=page.evaluate(FIXTURE)
                    (OUT/'fictional-study.json').write_text(json.dumps(sample['vault']))
                    portable(ROOT,'sample.html',sample['example'])
                page.goto((OUT/'sample.html').as_uri()+'#research/DEMO/6')
                page.wait_for_selector('#readview .guidance75')
                shot('guidance')
                page.evaluate('openPublished(0)')
                page.wait_for_selector('.snap-upcoming li')
                page.evaluate("document.querySelector('.snap-catalysts').scrollIntoView({block:'center',behavior:'instant'})")
                shot('catalysts',False)
                page.evaluate('goto(0)')
                page.wait_for_selector('.quarter75')
                page.evaluate("document.querySelector('.quarter75').scrollIntoView({block:'center',behavior:'instant'})")
                shot('earnings',False)
                page.goto((OUT/'sample.html').as_uri()+'#owner')
                page.wait_for_selector('#ownerDialog4[open]')
                page.locator('#manualVault').set_input_files(OUT/'fictional-study.json')
                page.fill('#owner-user','Example')
                page.fill('#owner-pass',sample['pass'])
                page.locator('#owner-submit').click()
                page.wait_for_selector('.snap-recovery .edit43')
                page.evaluate('goto(2)')
                page.wait_for_selector('.vchart76')
                page.evaluate("document.querySelector('.vchart76').scrollIntoView({block:'center',behavior:'instant'})")
                shot('value',False)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                assert not errors,errors[:2]
            print('Preview checked',version,w,flush=True)
            page.close()
    return sample['pass']


def gallery(password):
    page="""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Panapetty VFTC v7.0 · Development review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f7f9;color:#112d40;font:16px/1.55 system-ui,sans-serif}
main,header>div,nav{max-width:1340px;margin:auto;padding:0 22px}header{background:#0d2938;color:#fff;padding:34px 0}header b{color:#78e8cd;letter-spacing:.09em;font-size:13px}
h1{font-size:clamp(32px,5vw,50px);line-height:1.1;letter-spacing:-.045em;margin:15px 0}h2{margin:0;font-size:24px}header p{max-width:720px;color:#d9ebee}
a{font-weight:620;color:#006e61;text-decoration:none}a:hover{text-decoration:underline}
header a,button{border-radius:8px;display:inline-flex;align-items:center;margin:4px 8px 4px 0;padding:9px 15px;background:#74e5c8;color:#102e40;min-height:44px;font:600 15px system-ui;border:1px solid transparent}
nav{display:flex;flex-wrap:wrap;gap:6px 17px;padding-block:14px}nav a{font-size:14px;padding:8px 0}
section{scroll-margin-top:75px;padding:20px 0;border-top:1px solid #d5e2e9}.duo{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}
figure,article{margin:12px 0;border:1px solid #d9e5ea;background:white;border-radius:12px;padding:15px;overflow-wrap:anywhere}
small{font-size:14px;color:#425e71}img{display:block;max-width:100%;height:auto;margin:12px auto 0;border:1px solid #dfebf0;border-radius:7px;cursor:zoom-in}
.tabs{position:sticky;top:0;background:#f4f7f9f7;padding:4px 0}.tabs button{background:white;border-color:#d6e1e6;cursor:pointer}
.tabs button[aria-pressed=true]{background:#00776c;color:#fff}
summary{min-height:42px;cursor:pointer;color:#006c61;font-weight:650}
@media(max-width:680px){.duo{grid-template-columns:1fr;gap:0}main,header>div,nav{padding-inline:14px}.tabs small{display:none}}
</style></head><body><header><div><b>PANAPETTY &nbsp; / &nbsp; VFTC RESEARCH</b><h1>Version 7.0 review</h1>
<p>Open the development build or explore the new features with fictional data. This offline kit uses a fixed published snapshot. Cloud sign-in, live updates and request submissions are disabled here.</p>
<a href="after.html">Open v7.0 →</a><a href="sample.html#research/DEMO/6">Sample guidance</a><a href="sample.html#research/DEMO">Sample study</a></div></header><nav>"""
    page+=''.join(f'<a href="#{k}">{name}</a>' for k,name,_ in PAGES)
    page+='''<a href="#features">New features</a></nav><main><article>
<details><summary>Try the owner tools with fictional data</summary>
<p>Open <a href="sample.html#owner">sample owner sign-in</a> in Chrome. Select the included <code>fictional-study.json</code> file. Use the sample username <code>Example</code> and sample password <code>'''+password+'''</code>.</p>
<p>Open Stage 01 to review quarterly earnings. Edit a management statement in Stage 06 and a rerating idea or upcoming catalyst in Stage 07. Preview public research to inspect the result. Use only the example file and never enter a real cloud credential.</p></details></article>
<div class="tabs"><button data-size="desktop">Desktop</button><button data-size="mobile">Mobile</button>
<small>Open any image at full size. Both builds use the same published studies.</small></div>'''
    def photo(k,v,label):
        return f'<figure><b>{label}</b><a href="{k}-{v}-desktop.png"><img alt="{label} · {k}" data-base="{k}-{v}-" src="{k}-{v}-desktop.png"></a></figure>'
    for k,name,route in PAGES:
        page+=f'<section id="{k}"><h2>{name}</h2><a href="before.html{route}">Open before</a> · <a href="after.html{route}">Open v7.0</a><div class="duo">'
        page+=photo(k,'before','Before · a621666')+photo(k,'after','After · v7.0')+'</div></section>'
    page+='<section id="features"><h2>New features</h2><p>Fictional studies illustrate features requiring multiple recorded observations.</p><div class="duo">'
    for k,title in [('loading','Loading screen'),('catalysts','Snapshot catalysts'),('earnings','Quarterly earnings'),('guidance','Management Guidance'),('value','Private valuation history')]:
        page+=photo(k,'after',title)
    page+='''</div></section></main><script>
function size(k){for(const b of document.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',String(k===b.dataset.size));for(const img of document.images){img.src=img.dataset.base+k+'.png';img.parentElement.href=img.src}}
for(const b of document.querySelectorAll('[data-size]'))b.onclick=()=>size(b.dataset.size);
size(innerWidth<680?'mobile':'desktop');
</script></body></html>'''
    (OUT/'index.html').write_text(page)


if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    portable(BASE,'before.html',DATA)
    portable(ROOT,'after.html',DATA)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),headless=True)
        gallery(capture(b))
        test=b.new_page()
        test.goto((OUT/'index.html').as_uri())
        for mode in ['mobile','desktop']:
            test.click('[data-size='+mode+']')
            test.wait_for_function('document.images.length===17&&Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
        print('Gallery and 34 screenshots verified')
        b.close()
