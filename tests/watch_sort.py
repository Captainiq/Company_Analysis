"""Run in Chromium with intercepted requests, a temporary owner and fictional companies."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
env={'__file__':str(Path(__file__).with_name('investor_v7.py').resolve())}
exec(Path(env['__file__']).read_text().split('with sync_playwright() as pw:')[0],env)
fixture=Path(__file__).with_name('research_smoke.py').read_text()
def block(start,end):
    return fixture[fixture.index(start):fixture.index(end,fixture.index(start))]
setup=block(' const wait=async fn',' const noOverflow=')+block(' const fullStudy=', ' let phase=')+block("  const sample={...blank(),company:'Example Industries", "  check(!ownerDirty(),'clean-start');")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.route('**/*',env['serve'])
    page.on('pageerror',lambda e:print('ERROR',e))
    page.goto(env['SITE'])
    page.wait_for_selector('#early81')
    page.click('#dashboard7 a')
    page.wait_for_selector('[data-sort-update]')
    page.click('[data-sort-update]')
    assert page.locator('[data-sort31]').input_value()=='recent'
    assert page.evaluate("""()=>{const dates=[...document.querySelectorAll('tr[data-public-index]')].map(el=>{
      const i=el.dataset.publicIndex;return Investor.updated(publicData.watchlist[i],publicData.details[i])}).filter(Boolean);
      return dates.every((v,i)=>!i||dates[i-1]>=v)}""")
    page.goto(env['SITE']+'?test=owner')
    page.wait_for_selector('#early81')
    page.evaluate("async()=>{"+setup+"""
      state.stocks=['2026-09-10','','2026-12-02','2026-09-10'].map((date,i)=>({...structuredClone(sample),id:'example'+i,company:['River Engineering Ltd','North Chemicals Ltd','Ashoka Industries Ltd','Pacific Metals Ltd'][i],signalDate:date,researchDate:'',publicChangeDate:''}));
      viewTo('watchlist');
    }""")
    def order():
        return page.locator('tr[data-watch-id]').evaluate_all("rows=>rows.map(r=>Number(r.dataset.watchId.slice(-1)))")
    page.click('[data-sort-update]')
    assert order()==[2,0,3,1],order()
    page.click('[data-sort-update]')
    assert order()==[0,3,2,1],order()
    page.select_option('[data-sort31]','recent')
    assert order()==[2,0,3,1]
    assert page.evaluate("state.stocks[0].id")=='example0'
    for w in [1440,1366,1152,1024,768,390,320]:
        page.set_viewport_size(dict(width=w,height=900))
        if w in (390,1440):page.screenshot(path=f'/tmp/owner{w}.png')
        env['fits'](page,'owner',w)
        assert page.locator('[data-sort31]').is_visible()
    page.click("#filterTitle82")
    page.select_option("#watchFilter","complete")
    assert page.locator("#watchNoMatch").is_visible()
    page.select_option("#watchFilter","all")
    page.select_option(".quick7 select","early")
    page.select_option(".quick7 select","all")
    page.click("#filterTitle82")
    page.locator('.options82 summary').first.click()
    assert page.locator('.options82 button').first.is_visible()
    print('Research sorting, stable ties, missing dates, company actions and layouts passed')
