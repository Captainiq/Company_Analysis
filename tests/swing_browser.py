"""Isolated Swing v6 integration test. No credentials, external requests or production writes."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SITE="https://captainiq.github.io/Company_Analysis/"
def serve(route):
    url=route.request.url.split('?')[0].split('#')[0]
    if url.startswith(SITE):
        name=url[len(SITE):] or 'index.html'
        if name.startswith('assets/') or name in ['index.html','public-data.json','market-data.json']:
            route.fulfill(path=ROOT/name)
            return
    route.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':1440,'height':960})
    p.set_default_timeout(60000)
    errors=[]
    p.on('pageerror',lambda e: (errors.append(str(e)),print('JS error',str(e),flush=True)))
    p.route('**/*',serve)
    p.goto(SITE)
    p.wait_for_selector('.home-study')
    ev=p.evaluate
    ev("""async()=>{
      ownerSalt=b64(crypto.getRandomValues(new Uint8Array(16)));
      ownerKey=await deriveOwnerKey(crypto.randomUUID(),unb64(ownerSalt));ownerUsername='Example';
      const old={version:5,unknownField:'retain',macro:{macroPolicyNotes:'kept'},stocks:[
        {...blank(),id:'s1',company:'Meridian Precision Ltd',sector:'Capital Goods',ticker:'MERIDEX',category:'Industrial machinery',cap:'16450',price:'118',asOf:'2025-01-03',signalDate:'2025-01-03',unknown:'keep'}
      ],selected:'s1'};
      const v=await makeVault(old,ownerUsername,ownerKey,ownerSalt);
      const lib=validatedLibrary((await unlockWithKey(v,ownerKey,ownerUsername)).backup);
      enterWorkspace('owner',lib,research4(lib));viewTo('watchlist');
    }""")
    def act(a,key=None):
        sel=f'[data-sw="{a}"]'+(f'[data-id="{key}"]' if key!=None else '')
        p.locator(sel+':visible').first.click()
    def form(values,fail=False):
        ev("""data=>{
          const form=document.querySelector('#swDialog form');
          for(const [key,value] of Object.entries(data)){
            const el=form.elements.namedItem(key);if(!el)throw Error('Missing '+key);
            el.value=value;if(String(el.value)!==String(value))throw Error(key+' invalid '+value);
          }
          form.requestSubmit();
        }""",values)
        p.wait_for_function("""()=>!document.querySelector('#swDialog').open||document.querySelector('#swDialog [role=alert]').textContent||
          document.querySelector('#swDialog form:invalid')""")
        if fail:
            assert p.locator('#swDialog').is_visible()
            act('cancel')
        else:
            assert not p.locator('#swDialog').is_visible(),p.locator('#swDialog').inner_text()[:750]
    def screen(name):
        assert ev("document.documentElement.scrollWidth<=innerWidth+1"),(name,ev('document.documentElement.scrollWidth'))
        if os.environ.get('SWING_PREVIEWS'):
            p.screenshot(path=Path(os.environ['SWING_PREVIEWS'])/(name+'.png'),animations='disabled')
    p.locator('#swNav').click()
    act('add')
    p.locator('#swDialog [type=submit]').click()
    form({})
    assert ev("state.stocks.length===1&&state.stocks[0].researchPurpose==='Both'")
    act('screen')
    form(dict(date='2025-01-03',equity='Yes',complete='Yes',rsi='32.4',rsiDate='2025-01-03',close='110',notes='SECRET'))
    act('reading')
    form(dict(date='2025-01-10',rsi='45.2'))
    assert ev("state.stocks[0].swing.cycles[0].screen.rsi==='32.4'")
    act('stage',1)
    for i in range(7):
        act('fund',i)
        form(dict(answer='Partial' if i==1 else 'Yes',date='2025-01-02',notes='PRIVATE'))
    act('flags')
    form({'f'+str(i):'No' for i in range(5)})
    act('summary')
    form(dict(main='Temporary sector weakness',kind='Temporary',kpi='Orders',timeline='Two quarters'))
    act('stage',2)
    bars={'date0':'2025-01-06','date1':'2025-01-07','date2':'2025-01-08','open0':'110','high0':'114','low0':'105','close0':'107',
          'open1':'106','high1':'109','low1':'100','close1':'102','open2':'103','high2':'113','low2':'102','close2':'112','volume2':'1700','average':'1000','complete':'Yes'}
    act('attempt')
    form({**bars,'high2':'105'},True)
    act('attempt')
    form(bars)
    act('stage',3)
    act('breakout')
    form(dict(date='2025-01-08',high='119',intact='Yes',sessions='1'),True)
    act('breakout')
    form(dict(date='2025-01-09',high='119',intact='Yes',sessions='1',trigger='114'))
    act('stage',4)
    act('plan')
    form(dict(entry='114',buffer='1',portfolio='300000',capital='20000'))
    assert ev("SwingCore.evaluate(state.stocks[0].swing.cycles[0]).qualified")
    print('Scoring, candles and plan passed',flush=True)
    act('entry')
    form(dict(date='2025-01-09'))
    act('mark',0)
    form(dict(current='125',held='4',low='107',high='128'))
    act('exit',0)
    form(dict(both='Yes',first='Unknown'))
    assert ev("SwingCore.stats(state.stocks[0].swing.cycles[0].trades).closed===0")
    act('exit',0)
    form(dict(both='Yes',first='Stop',date='2025-01-17',price='95',held='7',cost='40',slip='10',reason='Stop-loss'))
    act('stage',5)
    assert '₹1,950' in p.locator('#main').inner_text() or '1,950' in p.locator('#main').inner_text()
    act('inspect')
    act('stage',1)
    act('flags');form({'f0':'Yes'})
    assert ev("""()=>{const s=state.stocks[0],c=s.swing.cycles[0];return c.trades[0].snapshot.flags[0]==='No'&&!SwingCore.evaluate(c).qualified&&SwingCore.evaluate(c).status==='Stop-loss Hit'}""")
    act('flags');form({'f0':'No'})
    act('underlying')
    act('return')
    assert ev("view==='swing'&&!!document.getElementById('swStages')")
    ev("""async()=>{
      const v=await makeVault(state,ownerUsername,ownerKey,ownerSalt);
      const copy=validatedLibrary((await unlockWithKey(JSON.parse(JSON.stringify(v)),ownerKey,ownerUsername)).backup);
      if(research4(copy)!==research4()||copy.unknownField!=='retain'||copy.stocks[0].unknown!=='keep'||copy.macro.macroPolicyNotes!=='kept')throw Error('Restore mismatch');
      const s=state.stocks[0];s.researchPurpose='Swing Trading';
      if(createPublicSnapshot(state).swing)throw Error('Default share');
      const sample=createPublicSnapshot(state,new Set(),[],new Set(['s1']));
      const raw=JSON.stringify(sample);
      if(!sample.swing||/PRIVATE|SECRET|portfolio|quantity|300000|trades|Stop-loss Hit|riskPct|snapshot/.test(raw))throw Error('Leak');
      validatePublicData(sample);
      sample.swing[0].secret=1;let rejected=false;
      try{validatePublicData(sample)}catch{rejected=true}if(!rejected)throw Error('allowlist');
      publishGuestData();
    }""")
    p.locator('[data-swing-share]').check()
    p.locator('#cycleSharePreview').click()
    p.locator('#swPreview').click()
    assert ev("!canManage()&&!document.querySelector('#main [data-sw=entry]')&&document.querySelector('#main').innerText.includes('Meridian')")
    p.locator('#previewExit').click()
    print('Exit, snapshot, encrypted restore and guest preview passed',flush=True)
    ev("""()=>{
      const s=state.stocks[0];s.researchPurpose='Both';
      for(const [i,[company,ticker,sector,price,cap]] of [['Northbay Electricals','NORTHDEMO','Power',352,27750],['Banyan Materials','BANYTEST','Chemicals',763,42847],['Seabrook Logistics','SEADEMO','Logistics',1280,18790],['Crescent Fabrication','CRESDEMO','Industrials',864,34512]].entries()){
        const other=structuredClone(s),c=other.swing.cycles[0];other.id=crypto.randomUUID();c.id=crypto.randomUUID();c.trades=[];c.readings=[];c.screen.rsi=[23,35,29,38][i];
        if(i===0)c.attempts=[];
        if(i===1){
          const a=c.attempts[0],ratio=6.8;
          for(const bar of a.bars)for(const key of ['open','high','low','close'])bar[key]=String(+bar[key]*ratio);
          a.date='';a.high='';a.sessions='';a.trigger='775.2';a.plan.entry='775.2';a.plan.buffer='6.8';
        }
        if(i===2){c.fund=[];c.flags=[];c.attempts=[]}
        if(i===3){c.fund=c.fund.slice(0,4);c.attempts=[]}
        Object.assign(other,{company,ticker,sector,price:String(price),cap:String(cap)});state.stocks.push(other)
      }
      ownerBaseline=research4();clearTimeout(toastTimer);$("productToast").hidden=true;
      Swing.open('list');
    }""")
    screen('swing-desktop')
    p.locator('[data-filter=sort]').select_option(label='Lowest RSI')
    assert 'Northbay' in p.locator('.sw-desktop tbody tr').first.inner_text()
    p.locator('[data-filter=q]').fill('BANY')
    assert p.locator('.sw-desktop tbody tr').count()==1
    act('reset')
    p.set_viewport_size(dict(width=390,height=844))
    screen('swing-mobile')
    act('study')
    for stage in range(6):
        act('stage',stage)
        screen('mobile-stage-'+str(stage+1))
        if stage==2:
            ev("document.getElementById('swStages').scrollIntoView({block:'start',behavior:'instant'})")
            screen('swing-candles')
        p.set_viewport_size(dict(width=320,height=668))
        assert ev("document.documentElement.scrollWidth<=innerWidth+1"),stage
        p.set_viewport_size(dict(width=390,height=844))
    ev("state.theme='dark';render()")
    act('list')
    assert ev("document.documentElement.scrollWidth<=innerWidth+1")
    ev("state.theme='light';render()")
    act('bottom')
    screen('mobile-bottom')
    act('settings')
    with p.expect_download() as dl:act('csv','trades')
    assert 'Stop-loss' in Path(dl.value.path()).read_text()
    # Exercise the original file formats and encrypted pre-migration recovery.
    p.on('dialog',lambda d:d.accept())
    ev("""async()=>{
      const r={symbol:'MERIDEX',date:'2024-02-09',cap:'12500',basis:'then',side:'down',rsi:'33',
          close:'100',entry:'100',cost:'0.25',hit:'target',fill:'',low:'98',high:'112',notes:'kept'};
      const lib=state.stocks.length;
      await SwingData.importJournal({format:'panapetty.manual.v1',records:[r]});
      if(state.stocks.length!==lib||state.stocks[0].swing.cycles[0].legacy.net!==9.75)throw Error('Manual v1 return');
      const r2={...r,date:'2024-03-01',symbol:'EXATEST',green:'1',cause:'1',volume:'1500',average:'1000',pivot:'1',hit:'stop',fill:'93',low:'92'};
      await SwingData.importJournal({format:'panapetty.swing.v2',records:[r,r2]});
      const item=state.stocks.at(-1).swing.cycles[0].legacy;
      if(state.stocks.length!==lib+1||item.score!==25||item.net!==-7.25||state.stocks[0].swing.cycles.length!==2)throw Error('Swing v2 import');
      const before=research4();let failed=false;
      try{await SwingData.importJournal({format:'panapetty.manual.v1',records:[{...r,date:'2099-01-01'}]})}catch{failed=true}
      if(!failed||research4()!==before)throw Error('Invalid import');
      if(!SwingData.duplicate(state.stocks,'NSE:MERIDEX','')||!SwingData.duplicate(state.stocks,'','Meridian Precision Limited'))throw Error('Company identity');
      const snapshot=structuredClone(state);snapshot.stocks[0].swing.cycles.at(-1).trades[0].entry.qty=-1;
      failed=false;try{validatedLibrary(snapshot)}catch{failed=true}if(!failed)throw Error('Invalid trade');
      Swing.open('settings');
    }""")
    for slot in ['before-swing','before-import','latest']:
        with p.expect_download() as dl:act('copy',slot)
        vault=json.loads(Path(dl.value.path()).read_text())
        assert 'stocks' not in vault and 'SECRET' not in str(vault)
        restored=ev("async v=>(await unlockWithKey(v,ownerKey,ownerUsername)).backup",vault)
        if slot=='before-swing':assert 'swing' not in restored['stocks'][0]
        if slot=='latest':assert restored['stocks'][-1]['ticker']=='EXATEST'
    print('Both journal imports, duplicate protection and three recovery files passed',flush=True)
    act('list')
    act('add')
    p.locator('#swDialog [name=query]').fill('Example New Company')
    p.locator('#swDialog button[type=submit]').click()
    form(dict(company='Example New Company',ticker='EXTRA',sector='Construction',mode='Backtest'))
    act('screen')
    form(dict(date='2025-01-03',equity='Yes',complete='Yes',cap='15000',capDate='2025-01-03',rsi='29',rsiDate='2025-01-03',close='110'))
    act('observation')
    form(dict(episode='2025-1',prior='44',cross='Yes',low='105',high='126',lowDate='2025-01-09',highDate='2025-01-16',complete='Yes'))
    act('stage',4)
    act('entry')
    form(dict(basis='Available at signal',price='110',stop='104.5',target='121',qty='10',date='2025-01-06'))
    assert ev("state.stocks.at(-1).swing.cycles[0].trades[0].snapshot.vftc===null")
    act('newCycle')
    form(dict(mode='Actual Trade'))
    assert ev("state.stocks.at(-1).swing.cycles.length===2")
    act('profile')
    form(dict(researchPurpose='Fundamental Investing'))
    assert ev("view==='watchlist'&&state.stocks.at(-1).swing.cycles[0].trades.length===1")
    p.locator('#mobileMenu31').click()
    p.locator('#swNav').click()
    assert ev("view==='swing'")
    print('Separate backtest, retained history and mobile menu passed',flush=True)
    assert not errors,errors
    print('Sort, filters, CSV and mobile stage navigation passed')
    b.close()
