"""Check the public reader against local files without contacting external services."""
from pathlib import Path
helper=Path(__file__).with_name('investor_v7.py').resolve()
env={'__file__':str(helper)}
exec(helper.read_text().split('with sync_playwright() as pw:')[0],env)
SITE,serve,fits=env['SITE'],env['serve'],env['fits']
from playwright.sync_api import sync_playwright
import os, shutil

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844})
    page.route('**/*',serve)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(SITE)
    page.wait_for_selector('#early81')
    def check(label):
        for w in [320,360,390,412,768,1024,1366,1440,1920]:
            page.set_viewport_size(dict(width=w,height=844))
            fits(page,label,w)
        page.set_viewport_size(dict(width=390,height=844))
        if os.getenv("SHOTS81"):page.screenshot(path="/tmp/"+label+"81.png")
        print(label,'passed')
    check('home')
    page.click('#access-gate [data-go81="More"]')
    assert page.locator('#ownerOpen4').is_visible()
    page.keyboard.press('Escape')
    page.fill('#homeQuery','TATASTEEL')
    page.click('#guest-enter')
    assert page.locator('#samples4 article').count()==1
    page.click('#access-gate [data-go81="Watchlist"]')
    page.wait_for_selector('#mode81')
    check('watchlist')
    page.click('#filters4')
    page.select_option('.quick7 select','early')
    page.select_option('.quick7 select','all')
    page.click('#filters4')
    page.click('#mode81')
    page.locator('[data-compare]').nth(0).check()
    page.locator('[data-compare]').nth(1).check()
    page.click('#compareStudies')
    page.wait_for_selector('#readerDialog')
    page.keyboard.press('Escape')
    page.click('#mode81')
    page.locator('[data-save-study]').first.click()
    page.click('.guest81 [data-go81="Saved"]')
    assert page.locator('.investor7 tbody tr:not([hidden])').count()==1
    page.locator('.study4:visible').first.click()
    page.wait_for_selector('.snap-values')
    check('snapshot')
    assert page.locator('#sidebar [data-view=public]').is_visible()
    assert not page.locator('[data-step]').count()
    page.click('.guest81 [data-go81="Home"]')
    page.wait_for_selector('#early81')
    assert not errors,errors
    browser.close()
