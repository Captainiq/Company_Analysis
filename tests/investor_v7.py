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
        '.investor7, .investor7 tbody tr, .home-study, #statuses7 button, .quick7, #homeFilters, .v5-tabs')];
      return boxes.filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+1)
        .map(e=>[e.id||e.className||e.tagName,e.scrollWidth,e.clientWidth]);
    }""")
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{section}-{width}.png", full_page=True, animations="disabled")
    assert not errors, (section, width, errors)


def check(page, width):
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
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
    assert not errors, errors
    print("Passed", width, flush=True)


with sync_playwright() as pw:
    chrome = shutil.which("chromium") or shutil.which("google-chrome")
    browser = pw.chromium.launch(headless=True, executable_path=chrome)
    for w, h in [(390,844),(1440,900),(320,568),(375,667),(430,932),(768,1024),(1024,768),(1280,800)]:
        tab = browser.new_page(viewport={"width":w,"height":h})
        check(tab, w)
        tab.close()
    browser.close()
