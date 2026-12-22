"""Headless checks against checked-out static resources. No API or production requests."""
from pathlib import Path
from urllib.parse import urlsplit
import os
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://captainiq.github.io/Company_Analysis/"
SHOTS = os.getenv("LAYOUT_SHOTS")
if SHOTS:
    Path(SHOTS).mkdir(exist_ok=True, parents=True)


def serve(route):
    url = route.request.url
    name = urlsplit(url).path.removeprefix("/Company_Analysis/") or "index.html"
    allowed = name in {"index.html", "public-data.json", "market-data.json"} or name.startswith("assets/")
    if url.startswith(SITE) and allowed and ".." not in name and (ROOT / name).is_file():
        route.fulfill(path=ROOT / name)
    else:
        route.abort()


def fits(page, section, width):
    errors = page.evaluate("""() => {
      const boxes = [document.documentElement,...document.querySelectorAll(
        '.investor7, .investor7 tbody tr, .home-study, #statuses7 button, .quick7, #homeFilters, .v5-tabs, .table74, .table74 th, .table74 td, .reason74, .track75, .fold75, .delivery75, .snap-header h2, .snap-values dd, .identity7 .name4, .investor7 strong, .calRecord76, .calGrid76, .calMonth76')];
      return boxes.filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+1)
        .map(e=>[e.id||e.className||e.tagName,e.scrollWidth,e.clientWidth]);
    }""")
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{section}-{width}.png", full_page=True, animations="disabled")
    assert not errors, (section, width, errors)


def check_snapshot(page, width):
    root = page.locator(".snapshot7")
    assert root.locator(".snap-stages button").count() == 7
    assert root.locator(".snap-values dd").count() == 3
    assert not root.locator(".correction43, [data-read-action], .progress").count()
    assert root.locator(".snap-diagram svg").count() <= 1
    assert root.locator(".snap-reasons li").count() <= 3
    assert root.locator(".snap-macro li").count() <= 3
    assert not root.locator(".snap-risks, .snap-recovery [data-step]").count()
    if root.locator(".snap-recovery").count():
        note = root.locator(".snap-recovery").inner_text()
        assert not any(label in note for label in ("Supporting evidence · KPI", "Unresolved weakness · KPI", "Recovery evidence"))
    assert root.locator(".snap-catalysts li").count() <= 3
    fits(page, "snapshot", width)
    assert page.locator(".snapshot7 .cycle-plot").count() <= 1
    assert page.evaluate("document.querySelector('.snapshot7 h2').textContent===current().company")
    save = root.locator("[data-save-study]")
    assert save.get_attribute("aria-pressed") == "true"
    save.click()
    assert save.get_attribute("aria-pressed") == "false"
    assert not page.evaluate("savedStudies.has(studyKey(publicData.watchlist[publicIndex]))")
    save.click()
    assert save.get_attribute("aria-pressed") == "true"
    points = root.locator(".quarter-plot button")
    if points.count():
        assert points.count() == 6
        points.last.focus()
        page.keyboard.press("ArrowLeft")
        assert points.nth(4).get_attribute("aria-pressed") == "true", page.evaluate('''() => [document.activeElement.outerHTML.slice(0,170),document.querySelector('.snap-kpi [aria-pressed=true]')?.dataset.quarter]''')
        assert root.locator(".chart-caption strong").text_content() == points.nth(4).get_attribute("data-reading")
    page.evaluate(r"""() => {
      const check=(b,msg)=>{if(!b)throw Error(msg)};
      const make=s=>{const el=document.createElement('div');el.innerHTML=Snapshot7.render(s);return el};
      const sparse=make(blank());
      check(!sparse.querySelector('.snap-recovery,.snap-monitor,.snap-macro,.snap-diagram,.snap-catalysts,.snap-kpi,.snap-revision'),'hide optional');
      check([...sparse.querySelectorAll('.snap-values dd')].every(x=>x.textContent==='—'),'no artificial prices');
      const s={...blank(),company:'Example <test>',price:'100',manualBase:'125',method:'DCF',asOf:'2026-01-01',
        reasonYes0:'Yes',reasonYes1:'Yes',reasonYes2:'Yes',reasonYes3:'Yes',focusReasons:'2,1,0',
        recoveryAssessment:'Early recovery\nSummary: Two quarters\nEvidence: Orders increased\nWeakness: Receivables',
        majorDebt:'Yes',majorGovernance:'Yes',majorStructural:'Yes',companyMacroActivity:'Export demand below normal',
        stockCycle:{pricePhase:'Down',businessPhase:'Deteriorating',macroImpact:'Headwind'},
        reratingCatalyst:'01. Orders: pilot by Q1 FY98\n02. Expansion\n03. Sales\n04. Fourth entry',
        monitors:[{type:'Management guidance',item:'Margin',guidancePeriod:'FY99'}],
        kpis:[{name:'Units',unit:'MT',period:'2026-09',direction:'Higher',v1:'40',v2:'60',v4:'80',v5:'100'}],
        publicChangeDate:'2026-01-01',publicChangeNote:'Latest note',revisions:[{date:'2025-12-01',note:'Prior note'}],
        nextResultsDate:'2099-01-21',reviewDate:'2099-01-25'};
      const before=JSON.stringify(s),el=make(s),q=sel=>el.querySelector(sel),all=sel=>[...el.querySelectorAll(sel)];
      check(before===JSON.stringify(s)&&!q('test'),'immutable and escaped');
      check(q('.snap-values').textContent.includes('+25%')&&!el.textContent.includes('Margin of safety'),'valuation');
      check(all('.snap-reasons li').length===3&&q('.snap-reasons li').textContent.includes(declineReasons[2].r),'reasons');
      check(q('.snap-recovery').textContent.includes('Orders increased')&&q('.snap-recovery').textContent.includes('Receivables'),'recovery');
      check(q('.snap-assessment').textContent.includes('3 flagged')&&q('.snap-assessment').textContent.includes('Deteriorating'),'keep business phase and major risk flags');
      const macro=q('.snap-macro');
      check(macro.querySelector('h3').textContent==='Key Macro Driver'&&macro.querySelector('[data-step="6"]')&&
        macro.textContent.includes('Headwind')&&macro.textContent.includes('Export demand below normal')&&!el.textContent.includes('Business deterioration'),'company macro only');
      const plain=make({...s,recoveryAssessment:'Early recovery\nWatch exports.',kpis:[s.kpis[0],{...s.kpis[0],v5:'50'}],
        stockCycle:{macroImpact:'Tailwind'},companyMacroActivity:'',macroDrivers:[{name:'Fuel <cost>',direction:'Falling',expectedImpact:'Tailwind'}]});
      const recovery=plain.querySelector('.snap-recovery');
      check(recovery.textContent.includes('Watch exports.')&&!recovery.querySelector('dl,[data-step]')&&!recovery.textContent.includes('Units'),'no automatic KPI lines or recovery link');
      check(plain.querySelector('.snap-kpi')&&plain.querySelector('.snap-macro').textContent.includes('Fuel <cost>')&&
        plain.querySelector('.snap-macro').textContent.includes('Falling · Tailwind')&&!plain.querySelector('cost'),'structured macro driver and separate KPI');
      check(!make({...blank(),majorDebt:'Yes',thesisStatus:'Weakening',stockCycle:{businessPhase:'Deteriorating'}}).querySelector('.snap-macro'),'no non-macro risks');
      check(all('.snap-catalysts li').length===3&&!el.textContent.includes('Fourth entry'),'limits');
      check(!el.textContent.includes('pilot')&&q('.snap-monitor').textContent.includes('Q1 FY98'),'priority catalyst');
      check(q('.snap-monitor').textContent.includes('21 Jan 2099')&&q('.snap-monitor').textContent.includes('25 Jan 2099'),'calendar');
      check(!q('.snap-revision')&&!/Prior note|Latest note/.test(el.textContent),'revision');
      check(q('.snap-kpi').textContent.includes('+25%')&&q('.snap-kpi').textContent.includes('+150%')&&
        !q('[data-quarter="3"] i')&&q('.snap-kpi').textContent.includes('Improving'),'KPI comparisons and gaps');
      check(all('.cycle-plot').length===1&&q('.cycle-axis .is-selected').textContent==='Downtrend','one cycle');
      check(Investor.matches('overdue',{}, {reviewDate:'2026-01-01'},'2026-01-02'),'explicit review overdue');
      check(!Investor.matches('overdue',{researchDate:'2024-01-01'},s,'2026-01-02'),'upcoming review takes precedence');
    }""")
    if root.locator("[data-all-reasons]").count():
        root.locator("[data-all-reasons]").click()
        assert page.locator("#readview .reasons74 summary").first.evaluate("e=>e===document.activeElement")
        page.evaluate("overviewOpen31()")
    root.locator('.snap-stages [data-step="6"]').click()
    assert not page.locator("#readview .cycle-valuation, #readview .cycle-plot, #readview .cycle-evidence").count()
    assert page.locator("#readview .company-macro7 label").count() == 0
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")


def check_stages(page, width):
    # Use an isolated fictional study. No request leaves the locally intercepted tab.
    page.evaluate("""() => {
      const s=blank();
      Object.assign(s,{company:'Example Engineering',ticker:'DEMO',sector:'Industrials',category:'Capital goods',
        cap:'8090',equityShares:'125000000',signalDate:'2025-01-03',screeningDate:'2025-01-02',
        screeningPrice:'90',screeningHigh:'120',screeningCapCr:'6100',dailyValueMn:'10',signalRsi:'29',
        watchlistReason:'Demand fell as dealers reduced inventory.',sectorComparison:'Six months · Shares −25%, sector −6%',
        majorDebt:'No',majorStructural:'No',majorGovernance:'No',complianceDelay:'One filing submitted late.',
        shareStageDetails:true,price:'100',asOf:'2025-01-03',method:'Forward P/E',modelDate:'2025-01-02',
        previousFairValue:'100',manualBase:'120',bearValue:'85',bullValue:'145',valuationReviewDate:'2025-04-01',
        valuationDriver:'Export orders',sensitivity:'Operating margin',scrapEnabled:'No',
        kpis:[kpiRow({name:'Operating margin',primary:'Yes',direction:'Higher',period:'2025-06',unit:'%',
          v0:'11',v1:'13',v2:'14',v3:'12',v4:'13',v5:'15',managementTarget:'17%',targetPeriod:'FY27'}),
          kpiRow({name:'Net debt',direction:'Lower',unit:'₹ Cr',period:'2025-06',v4:'300',v5:'245'})]});
      for(const {i} of declineReasons)s['reasonYes'+i]=[0,2].includes(i)?'Yes':'No';
      Object.assign(s,{horizon0:'Uncertain',reasonSeverity0:'High',reasonDirection0:'Insufficient evidence',
        horizon2:'Temporary',reasonSeverity2:'Medium',reasonDirection2:'Improving',
        reasonNotes2:'Material costs declined during the quarter.',reasonDate2:'2025-01-02',
        reasonSource2:'https://example.org/filing'});
      Object.assign(s,{shareMonitoring:true,finalRecovery:'Early Recovery',originalThesis:'Export volumes support fixed cost absorption.',
        thesisStatus:'Strengthening',thesisContradictions:'Order intake remains uneven.',
        stockCycle:{pricePhase:'Recovery or Base',macroImpact:'Strong tailwind',businessPhase:'Recovering'},
        macroDrivers:[{name:'Steel prices',direction:'Falling',expectedImpact:'Tailwind',lastReviewed:'2025-01-03'}],
        catalysts:[{name:'Production line commissioned',eventDate:'2025-01-03',eventCategory:'Expansion',materiality:'High',
          eventImpact:'Positive',notes:'New line commissioned at the western site.',eventId:'EV-1',relatedCatalystId:'CAT-1'}],
        upcoming:[{name:'Production line commissioned',status:'Achieved',expectedPeriod:'Q3 FY25',achievementDate:'2025-01-03',
          category:'Expansion',catalystId:'CAT-1',relatedEventId:'EV-1',actualAchievement:'Phase one complete'},
          {name:'Second line ramp-up',status:'In progress',expectedPeriod:'Q2 FY29',priority:'High',category:'Expansion'},
          {name:'Export approval',status:'Upcoming',expectedPeriod:'After inspection'},
          {name:'Commissioning visit',status:'Upcoming',expectedPeriod:'2028-03-18',nextReviewDate:'2021-01-01',priority:'High',category:'Inspection'}],
        thesisItems:[{description:'More capacity could lower conversion costs',evidence:'The first line reached full utilisation.',relatedKpi:'Operating margin',priority:'High',expectedPeriod:'FY29',status:'In progress'}],
        catalystAvailability:{'Management guidance':'Available','Quarterly earnings':'Available'},
        monitors:[{type:'Quarterly earnings',lastQuarter:'2025-06',revenueYoY:'12',operatingProfitYoY:'18',operatingMargin:'15',netProfitYoY:'9',debtMovement:'Decreasing'},
          {type:'Quarterly earnings',lastQuarter:'2025-03',revenueYoY:'4',operatingProfitYoY:'9'},
          {type:'Management guidance',item:'Margin target',revisedGuidance:'Maintain a margin of at least 14%.',
            guidancePeriod:'FY25',targetType:'Numeric',targetRule:'At least',targetValue:'14',targetUnit:'%',actualValue:'15'},
          {type:'Management guidance',item:'Export volumes',guidancePeriod:'FY25',outcome:'Partially achieved'}]});
      // A previously published v7 file may still have these retired fields.
      const old=publicResearch(s,true);
      if(old.kpis[0].targetPeriod||old.reasonSource2||old.reasonDate2||old.valuationReviewDate)throw Error('retired fields published');
      // A genuine pre-simplification event must keep its date but hide retired metadata.
      Object.assign(old.catalysts[0],{materiality:'High',thesisImpact:'Strengthened',relatedCatalystId:'CAT-1'});
      // Simulate a legacy snapshot with dated items, sensitive metadata and old reason fields.
      Object.assign(old.kpis[0],{targetPeriod:'Old target',kpiSource:'Old source'});
      for(const key of ['upcoming','thesisItems'])old[key]=s[key].map(r=>publicRecord(r,PUBLIC_SCHEMA.tracking.records[key]));
      for(const key of ['reasonSource2','reasonDate2','watchlistReason','sectorComparison','complianceDelay','horizon0','horizon2',
                        'reasonSeverity0','reasonSeverity2','reasonDirection0','reasonDirection2'])old[key]=s[key];
      publicData.details[publicIndex]=validateResearch(old,publicIndex);
      publicData.watchlist[publicIndex]={...publicData.watchlist[publicIndex],company:s.company,ticker:s.ticker,sector:s.sector};
    }""")
    root=page.locator("#readview")
    for step, name in enumerate(["screening","decline","valuation","indicators","events","catalysts","recovery"]):
        page.evaluate("i=>goto(i)",step)
        assert not root.locator("[data-read-action]").count()
        assert root.locator(".quarter75").count()==int(step==0)
        if step == 0:
            assert not root.locator(".quarter75 :is(button,select,input)").count()
            assert root.locator(".quarter75 details").count()==2
            assert root.locator(".shares74:not([open])").count()
            assert "Demand fell as dealers" not in root.text_content() and "Six months · Shares" not in root.text_content()
            assert "-25%" in root.locator(".checks74").inner_text()
            assert root.locator(".checks74 [data-state=yes]").count() == 2
        if step == 1:
            assert "One filing submitted late." not in root.text_content()
            assert not root.locator(".minor74, .labels74, .reason74 span, [data-array=commodities]").count()
            assert root.locator(".reasons74 details").count() == 2
            root.locator(".reasons74 summary").last.click()
            assert not root.locator(".evidence74 a").count()
            assert "Material costs declined" in root.locator(".evidence74").last.inner_text()
            assert "Assessed " not in root.locator(".evidence74").last.inner_text()
        if step == 2:
            assert "Valuation review" not in root.text_content()
            assert root.locator(".scenarios74 tbody tr").count() == 3
            assert "+20%" in root.locator(".facts74").inner_text()
            assert not root.locator(".history74").count()
        if step == 3:
            assert "Old target" not in root.text_content() and "Old source" not in root.text_content()
            assert "2 of 6 quarters available" in root.locator(".kpis74").inner_text()
            if width <= 680:
                assert root.locator(".kpis74 tbody tr").first.evaluate(
                    "row=>row.lastElementChild.clientWidth > row.clientWidth*.9")
            assert "+2 pp" in root.locator(".kpis74").inner_text()
            root.locator("[data-kpi-pick]").last.click()
            page.wait_for_function("document.querySelectorAll('.trend-dot').length===2")
            root.locator("[data-kpi-pick]").first.click()
            page.wait_for_function("document.querySelectorAll('.trend-dot').length===6")
        if step >= 4:
            assert not root.locator(".track75 :is(input,select,textarea,button)").count()
            if root.locator(".fold75").count() and root.locator(".fold75").first.get_attribute("open") is None:
                root.locator(".fold75 summary").first.click()
        if step == 4:
            history = root.locator(".company-events").inner_text()
            assert "New line commissioned" in history and "3 Jan 2025" in history and "Positive" in history
            assert not any(k in history for k in ("Event date","Materiality","Thesis impact","Related catalyst","CAT-1",
                                                  "Strengthened","High","Event coverage","Add event"))
        if step == 5:
            assert "50%" in root.locator(".delivery75").inner_text()
            assert "Commissioning visit" in root.locator(".outlook75").inner_text()
            assert not root.locator(".thesis75 details,.outlook75 details").count()
            assert "Q2 FY29" not in root.locator(".outlook75").inner_text()
            assert "After inspection" not in root.locator(".outlook75").inner_text()
        if step == 6:
            assert "Early recovery" in root.locator(".final75").inner_text()
            assert "Strong tailwind" in root.locator(".evidence75").inner_text()
            assert not root.locator(".cycle-plot").count()
        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        page.wait_for_selector("#productToast",state="hidden")
        fits(page,name,width)
    page.evaluate("goto(6)")
    assert "2 of 2 improving" in root.locator(".evidence75").inner_text()
    page.evaluate("overviewOpen31()")
    assert "Operating margin" in page.locator(".snap-kpi").inner_text()
    page.evaluate("Calendar7.open()")
    dialog=page.locator("#calendar76")
    assert dialog.is_visible()
    dialog.locator("[data-filter76]").click()
    dialog.locator("[name=company]").select_option("Example Engineering")
    assert dialog.locator("[data-row76]").count() == 7
    dialog.locator("[name=overdue]").check()
    assert "Commissioning visit" in dialog.inner_text()
    dialog.locator("[name=type]").select_option("Inspection")
    assert dialog.locator("[data-row76]").count() == 1
    dialog.locator("[type=reset]").click()
    dialog.locator("[name=company]").select_option("Example Engineering")
    dialog.locator("[data-mode=calendar]").click()
    assert dialog.locator("[data-day]").count()==1
    assert "Q2 FY29" in dialog.inner_text() and "After inspection" in dialog.inner_text()
    dialog.locator("[data-day]").click()
    assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    fits(page,"calendar",width)
    dialog.locator("[data-row76]").first.click()
    assert page.evaluate("step===5&&!canManage()")
    assert "Commissioning visit" in page.locator("#readview .outlook75 .description7:focus").inner_text()
    page.evaluate("overviewOpen31()")


def check(page, width):
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    page.route("**/*", serve)
    page.goto(SITE)
    page.wait_for_selector(".home-study")
    page.evaluate("document.fonts.ready")
    assert page.locator("h1").first.text_content() == "Discover Indian Stock Turnarounds"
    assert page.locator("#statuses7 button").count() == 6
    assert page.locator("#homeFilters input").count() == 1 and not page.locator("#findStudy").count()
    assert page.locator("#guest-enter").bounding_box()["height"] >= 44
    hero = page.locator(".hero4").bounding_box()["height"]
    print("Hero", width, hero, flush=True)
    if width < 680:
        assert hero < 420, (width, hero)
        assert page.locator(".sky4").bounding_box()["height"] >= 88
        assert page.locator("#access-title").evaluate("e=>e.offsetHeight<=3*parseFloat(getComputedStyle(e).lineHeight)+1")
        assert page.locator("#ownerOpen4").is_hidden()
        page.click("#homeMenu7")
        assert page.locator("#ownerOpen4").is_visible()
        page.keyboard.press("Escape")
        assert page.locator("#ownerOpen4").is_hidden()
    fits(page, "home", width)
    page.evaluate("""() => {
      const check=(b,msg)=>{if(!b)throw Error(msg)};
      const now='2026-12-21';
      const row={ticker:'SAMPLE',researchDate:'2026-12-16'};
      const d={recoveryAssessment:'Early recovery — Not confirmed.',majorDebt:'Yes',
        stockCycle:{businessPhase:'Deteriorating',valuationView:'Undervalued'},
        kpis:[{name:'Loss',direction:'Closer to zero',v4:'-12',v5:'-4'},
              {name:'Cost',direction:'Lower',v4:'',v5:'2'}],
        monitors:[{type:'Management guidance',item:'Sample',guidancePeriod:'Q4 FY27'}]};
      const before=JSON.stringify(d), f=Investor.facts(row,d,now);
      check(f.business==='Deteriorating'&&f.recovery==='early'&&f.improving===1&&f.known===1,'facts');
      const matches=(key,record=d)=>Investor.matches(key,row,record,now);
      for(const k of ['early','improving','risk','upcoming','value','recent'])check(matches(k),k);
      check(!matches('overdue')&&!matches('confirmed')&&matches('confirmed',{recoveryAssessment:'Recovery confirmed'}),'headings');
      check(Investor.matches('overdue',{researchDate:'2026-06-01'},null,now),'old');
      for(const k of ['early','confirmed','recent','overdue','risk','upcoming','improving','value']){
        check(!Investor.matches(k,{},null,now),'missing '+k);
      }
      check(Investor.recovery('Recovery confirmed only if margins improve')==='unknown','conditional');
      check(Investor.recovery('Early recovery if costs decline')==='unknown','future');
      check(Investor.recovery('Recovery awaited')==='awaited'&&Investor.recovery('Deteriorating')==='deteriorating','status');
      check(recordedValue({unit:'₹ Cr',v5:'125000'},5)==='₹1,25,000 Cr'&&change(15.7,12.5,'%')==='+3.2 pp','units');
      check(Investor.price('')==='—'&&Investor.price(1094.5)==='₹1,094.50','money');
      check(!matches('upcoming',{monitors:[{...d.monitors[0],outcome:'Met'}]}),'closed');
      check(!matches('upcoming',{monitors:[{...d.monitors[0],guidancePeriod:'Next year'}]}),'ambiguous');
      check(JSON.stringify(d)===before,'no write');
      const counts=[...document.querySelectorAll('#statuses7 strong')].map(b=>+b.textContent);
      check(counts[0]===publicData.watchlist.length&&counts.slice(1).reduce((a,b)=>a+b)===counts[0],'counts');
    }""")
    for key in ["early", "confirmed", "awaited", "deteriorating", "unknown", "all"]:
        page.click(f'[data-recovery="{key}"]')
        assert page.evaluate("""k=>document.querySelectorAll('.home-study').length===
            Math.min(homeLimit,Number(document.querySelector('[data-recovery="'+k+'"] strong').textContent))""", key)
    ticker = page.evaluate("publicData.watchlist[0].ticker || publicData.watchlist[0].company")
    page.fill("#homeQuery", ticker)
    page.press("#homeQuery", "Enter")
    assert page.locator(".home-study").count() >= 1
    page.fill("#homeQuery", "")
    page.click("#guest-enter")
    page.wait_for_selector(".investor7 tr[data-public-index]")
    assert page.locator(".investor7 thead th").count() == 10
    assert "7/7" not in page.locator(".investor7").inner_text()
    assert page.locator(".watch-title h2").evaluate("e=>e.offsetHeight<=parseFloat(getComputedStyle(e).lineHeight)+1")
    assert page.evaluate("""[...document.querySelectorAll('.header .actions button, .quick7 button, .v5-tabs button')]
        .every(b=>!b.offsetWidth||b.offsetHeight>=44)""")
    fits(page, "watchlist", width)
    row = page.locator(".investor7 tbody tr").first
    if width <= 1150:
        assert page.locator(".investor7 tbody").evaluate("""e=>{
          const s=getComputedStyle(e);
          return s.display==='grid'&&parseFloat(s.rowGap)>=12&&parseFloat(s.rowGap)<=16;
        }""")
        coords = [row.locator(".c"+str(n)).bounding_box() for n in (2,3,4)]
        assert len({b["y"] for b in coords}) == 1
        assert coords[0]["x"] < coords[1]["x"] < coords[2]["x"]
        assert row.locator(".c6").bounding_box()["y"] < coords[0]["y"]
        assert row.locator(".c8").bounding_box()["y"] < row.locator(".study4").bounding_box()["y"]
    else:
        assert row.locator(".c2").evaluate("e=>getComputedStyle(e).textAlign") == "right"
    assert row.locator(".study4").bounding_box()["height"] >= 44
    row.locator("[data-save-study]").click()
    for key in ["saved","early","value","confirmed","improving","upcoming","recent","risk","overdue","all"]:
        if width <= 1150:
            page.select_option(".quick7 select", key)
        else:
            page.click(f'[data-quick="{key}"]')
        actual = page.locator(".investor7 tbody tr:not([hidden])").count()
        expected = page.evaluate("k=>publicData.watchlist.filter((r,i)=>Investor.matches(k,r,publicData.details[i])).length",key)
        assert actual == expected and (key != "saved" or actual == 1), (width,key,actual,expected)
    for key in ["cycle","valuation","research"]:
        page.click(f'[data-columns="{key}"]')
        assert page.locator("#main [data-public-index]").count()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    page.locator(".investor7 .study4").first.click()
    page.wait_for_function("view==='overview'")
    assert page.evaluate("!canManage()")
    check_snapshot(page, width)
    check_stages(page, width)
    assert not errors, errors
    print("Passed", width, flush=True)


with sync_playwright() as pw:
    chrome = shutil.which("chromium") or shutil.which("google-chrome")
    browser = pw.chromium.launch(headless=True, executable_path=chrome)
    for w, h in [(390,844),(1440,900),(320,568),(360,800),(412,915),(768,1024),(1024,768),(1366,768),(1920,1080)]:
        tab = browser.new_page(viewport={"width":w,"height":h})
        check(tab, w)
        tab.close()
    browser.close()
