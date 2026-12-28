"""Serve a staged Pages build locally and test a cold offline launch."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, shutil

root=Path(sys.argv[1]).resolve()
assert (root/'sw.js').is_file() and not (root/'backup.json').exists()
class Static(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root.parent)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{root.name}/'
with sync_playwright() as pw:
    context=pw.chromium.launch_persistent_context('',viewport=dict(width=390,height=844),executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.text[:150]) if m.type=='warning' else None)
    page.goto(url)
    page.wait_for_selector('#samples4 article')
    page.evaluate('async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",r,{once:true}))}')
    print('online ready')
    cdp=context.new_cdp_session(page)
    issues=cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
    assert not issues,issues
    print('installability passed')
    assert not cdp.send('Page.getAppManifest')['errors']
    paths=page.evaluate('''async()=> (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>r.url)))).flat()''')
    assert url+'public-data.json' in paths
    assert all(x.startswith(url) and not any(k in x for k in ('backup.json','market-data.json','api.github.com')) for x in paths)
    page.close()
    context.set_offline(True)
    page=context.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_selector('#offlineNote')
    page.wait_for_selector('#samples4 article')
    page.locator('#samples4 .open-study').first.click()
    page.wait_for_selector('.snap-values')
    assert page.locator('[data-step]').count()==0
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print('offline snapshot passed',len(paths),'cached files')
    context.set_offline(False)
    page.goto(url)
    page.wait_for_selector('#samples4 article')
    assert page.locator('#offlineNote').is_hidden()
    assert not errors,errors
    print('online recovery passed')
    context.close()
server.shutdown()
