"""Run headless Chrome against a temporary copy. No hosted files or credentials needed."""
import json, shutil, subprocess, tempfile, threading, time
from urllib import request, error
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial

ROOT = Path(__file__).resolve().parents[1]
CHECKS = r"""
<script>
(async()=>{
 const check=(passed,key)=>{if(!passed)throw Error(key)};
 const mark=msg=>document.documentElement.setAttribute('data-test-result',msg);
 const wait=async fn=>{for(let n=0;n<180;n++){if(fn())return;await new Promise(r=>setTimeout(r,100))}throw Error('timeout')};
 const noOverflow=name=>check(document.documentElement.scrollWidth<=innerWidth+1,name+'-overflow');
 const visible=el=>el&&el.getBoundingClientRect().height>0;
 let phase="home";mark("starting");try{
  await fetching4;
  check(!!publicData,'data');
  noOverflow(phase);
  check(visible($('guest-enter')),'guest-action');
  check(document.querySelector('.hero4').offsetWidth>=document.documentElement.clientWidth-1,'hero-width');
  check($('guest-enter').getBoundingClientRect().bottom<=innerHeight,'action-below-fold');
  if(innerWidth<365){
   const heading=$('access-title');
   check(heading.offsetHeight<=parseFloat(getComputedStyle(heading).lineHeight)*3+1,'mobile-headline');
  }
  $('ownerOpen4').click();
  check(visible($('owner-login')),'login');
  $('ownerClose4').click();
  $('guest-enter').click();
  await wait(()=>accessMode==='guest'&&view==='public');
  phase='watchlist';
  noOverflow(phase);
  let items=[...document.querySelectorAll('#main [data-public-open].study4')];
  if(items.length){
   check(visible(items[0]),'first-item');
   if(innerWidth<700&&innerHeight>=650)check(items[0].closest('tr').getBoundingClientRect().top<innerHeight-60,'first-card-below-fold');
   const table=$('main').querySelector('.table4');
   check(table.scrollWidth<=table.clientWidth+1,'table-overflow');
   $('filters4').click();
   check(visible($('publicFilter'))&&visible($('sortBox4').querySelector('select')),'filters');
   noOverflow('filters');
   $('filters4').click();items[0].click();
   phase='overview';
   check(publishedDetail()&&view==='overview','detail');
   noOverflow(phase);
   const trend=document.querySelector('.plots4 .line');
   if(trend)check(getComputedStyle(trend).stroke!=='none','trend-line');
   for(let i=0;i<7;i++){
     phase='stage-'+i;goto(i);
     check(view==='workflow'&&step===i&&visible($('readview')),'stage');
     check(!$('readview').querySelector('[data-read-action]'),'guest-edit');
     const stage=$('readview');
     check(stage.dataset.stage===String(i+1),'stage-layout');
     stage.querySelectorAll('details').forEach(d=>d.open=true);
     check(!stage.querySelector('.yn-option input:disabled, .check input:disabled'),'readable-answers');
     if(i===6)check(stage.querySelectorAll('.recovery-row').length===3,'trade-checks');
     for(const table of stage.querySelectorAll('.scrap-table,.guidance-table')){
       if(!visible(table))continue;
       check(table.parentElement.scrollWidth<=table.parentElement.clientWidth+1,'table-fit');
       check(!table.querySelector('tbody td:not(:first-child):not([data-label])'),'mobile-labels');
     }
     check(visible(stage.querySelector('.chapter h2')),'stage-heading');
     if(i===3 && current().kpis.length){
       const focus=stage.querySelector('.trend-focus');
       check(visible(focus)&&stage.querySelectorAll('.trend-line').length===1,'one-chart');
       for(let j=0;j<current().kpis.length;j++){
         const picker=$('trend-pick');
         if(visible(picker)){picker.value=String(j);picker.dispatchEvent(new Event('change',{bubbles:true}))}
         else stage.querySelector('[data-kpi-pick="'+j+'"]').click();
         const row=current().kpis[j];
         check(focus.querySelector('h3').textContent===kpiLabel(row,j),'selected-title');
         check(focus.querySelectorAll('tbody tr').length===6,'table');
         let count=Array.from({length:6},(_,n)=>num(row['v'+n])).filter(x=>x!=null).length;
         check(focus.querySelectorAll('.trend-dot').length===count,'correct-points');
         const chart=focus.querySelector('svg');
         if(chart){
           const bounds=chart.getBoundingClientRect();
           const labels=[...chart.querySelectorAll('text')].map(t=>t.getBoundingClientRect());
           for(let n=0;n<labels.length;n++){
             const a=labels[n];
             check(a.left>=bounds.left-2&&a.right<=bounds.right+2,'visible-chart-label');
             for(const b of labels.slice(n+1)){
               check(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,'non-overlapping-labels');
             }
           }
         }
         const dot=focus.querySelector('.trend-dot');
         if(dot){
           dot.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
           check(focus.querySelector('.trend-inspect').textContent===dot.getAttribute('aria-label'),'inspect');
         }
         focus.querySelector('details').open=true;
         noOverflow('chart');
       }
     }
     if(i===4){
       const calendar=$('readview');
       check(!calendar.textContent.includes('Stage 03 rerating thesis'),'no-repeated-thesis');
       check(calendar.querySelectorAll('[data-event-record]').length===current().catalysts.length,'event-count');
     }
     noOverflow(phase);
   }
   phase='restore';
   let deep=location.hash;
   viewTo('public');history.replaceState(null,'',deep);await route4();
   check(publishedDetail()&&step===6,'deep-link');
  }
  phase='owner';
  history.replaceState(null,'','#home');await route4();
  check(!accessMode,'home');
  const sample={...blank(),company:'Example Industries',sector:'Test',id:'test-industry',
   reratingCatalyst:'Valuation-only scenario',
   catalystAvailability:{'Management guidance':'Available'},
   monitors:[{...monitorRow(),type:'Management guidance',item:'Capacity',guidancePeriod:'FY28',revisedGuidance:'Test figure'}],
   kpis:[{...kpiRow(),name:'Test sales',direction:'Higher',unit:'Cr',v4:'28',v5:'32'}],
   catalysts:[{name:'New facility',filingDate:'2025-05-12',confidence:'High',confirm:'In progress',notes:'Phase one'}]};
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const pass=crypto.randomUUID();
  const key=await deriveOwnerKey(pass,salt);
  const vault=await makeVault({version:5,stocks:[sample],selected:sample.id},'Test',key,b64(salt));
  let network=window.fetch;
  window.fetch=(url,...args)=>url==='./backup.json'?Promise.resolve(new Response(JSON.stringify(vault))):network(url,...args);
  $('ownerOpen4').click();
  $('owner-user').value='Test';$('owner-pass').value=pass;
  $('owner-submit').click();
  await wait(()=>accessMode==='owner');
  check(!ownerDirty(),'clean-start');
  // Open a real editor from each reading view, then cancel without changing data.
  for(const [stage,selector] of [
    [0,'[data-read-action="edit-section"]'],
    [1,'[data-read-action="edit-section"]'],
    [2,'[data-read-action="edit-section"]'],
    [3,'[data-read-action="edit-record"][data-array="kpis"]'],
    [5,'[data-read-action="edit-guidance"]'],
    [6,'[data-read-action="edit-section"]']
  ]){
    phase='owner-stage-'+(stage+1);
    goto(stage);
    const action=$('readview').querySelector(selector);
    check(action,'edit-action');
    const panel=action.closest('details');
    if(panel)panel.open=true;
    check(visible(action),'visible-action');
    action.click();
    check(editing&&visible($('editorSave')),'editor');
    check($('editorBody').scrollWidth<=$('editorBody').clientWidth+1,'editor-width');
    $('editorCancel').click();
    check(!editing&&!ownerDirty(),'clean-after-cancel');
  }
  phase='owner-indicators';
  goto(3);
  check($('readview').querySelectorAll('.trend-dot').length===2,'empty-data-gaps');
  check($('readview').querySelector('.trend-dot text')?.textContent==='32','latest-value-label');
  $('readview').querySelector('[data-read-action="add-array"][data-array="kpis"]').click();
  check(editing&&current().kpis.length===2,'add-kpi');
  $('editorCancel').click();
  check(!editing&&!ownerDirty()&&current().kpis.length===1,'cancel-add-kpi');
  goto(2);
  check($('readview').textContent.includes(sample.reratingCatalyst),'valuation-thesis');
  phase='calendar';
  goto(4);
  check(!$('readview').textContent.includes(sample.reratingCatalyst),'valuation-only');
  const row=$('readview').querySelector('[data-event-record="0"]');
  row.querySelector('summary').click();
  check(row.querySelector('summary').textContent.includes('New facility')&&row.innerText.includes('Phase one'),'event-content');
  check(!ownerDirty(),'navigation');
  row.querySelector('[data-read-action="edit-record"]').click();
  check(editing&&$('main').querySelector('[data-array="catalysts"][data-field="name"]').value==='New facility','event-editor');
  $('editorCancel').click();
  check(!editing&&!ownerDirty(),'event-cancel');
  phase='owner';
  overviewOpen31();
  $('main').querySelector('[data-view="edit"]').click();
  check(editing,'editing');
  $('company').value='Example Revised';
  $('editorSave').click();
  check(!editing&&ownerDirty()&&current().company==='Example Revised','applied');
  check(visible($('ownerBar4'))&&visible($('export4')),'reminder');
  noOverflow('owner');
  let exported;
  download=(name,text)=>{exported=new File([text],name)};
  await exportOwner();
  check(ownerDirty()&&exported,'export');
  await verifyBackup4(exported);
  check(!ownerDirty()&&!!confirmed4,'verified');
  await verifyBackup4(null);
  check(visible($('ownerBar4')),'old-host');
  const newHosted=await exported.text();
  window.fetch=(url,...args)=>url==='./backup.json'?Promise.resolve(new Response(newHosted)):network(url,...args);
  await verifyBackup4(null);
  check(!visible($('ownerBar4'))&&ownerBaseline===research4(),'host-matches');
  publishGuestData();
  check(!!previewSession&&view==='public','preview');
  closeGuestPreview();
  check(!previewSession&&current().company==='Example Revised','preview-return');
  mark('pass')
 }catch(e){mark(phase+' '+e.message.slice(0,100))}
})();
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    dest=Path(tmp)
    page=(ROOT/'index.html').read_text()
    (dest/'index.html').write_text(page.replace('</body>',CHECKS+'</body>'))
    shutil.copy(ROOT/'public-data.json',dest)
    (dest/'market-data.json').write_text('{"schema":1,"quotes":{}}')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    def command(route, values=None):
        data = json.dumps(values).encode() if values is not None else None
        req = request.Request('http://127.0.0.1:9515'+route, data,
                              {'Content-Type':'application/json'})
        try:
            with request.urlopen(req,timeout=25) as r:
                return json.load(r)['value']
        except error.HTTPError as e:
            raise RuntimeError(json.load(e)['value']['message']) from e

    driver=subprocess.Popen(['chromedriver','--port=9515'])
    try:
        for _ in range(50):
            try:
                if command('/status')['ready']:
                    break
            except error.URLError:
                time.sleep(.1)
        opts={'args':['--headless', '--disable-dev-shm-usage', '--no-first-run']}
        session=command('/session',{'capabilities':{'alwaysMatch':{
            'browserName':'chrome', 'goog:chromeOptions':opts}}})
        base='/session/'+session['sessionId']
        def js(script):
            return command(base+'/execute/sync',{'script':script,'args':[]})
        (dest/'preview.html').write_text(page)
        def screen(key,stage,w,h,ratio,offset):
            command(base+'/goog/cdp/execute',{'cmd':'Emulation.setDeviceMetricsOverride','params':{'width':w,'height':h,'deviceScaleFactor':ratio,'mobile':w<1000}})
            command(base+'/url',{'url':'http://127.0.0.1:%d/preview.html#research/HINDZINC/%s'%(server.server_port,stage)})
            time.sleep(.4)
            assert js("return accessMode==='guest'&&publishedDetail()")
            js('window.scrollTo(0,'+str(offset)+')')
            time.sleep(.18)
            jpeg=command(base+'/goog/cdp/execute',{'cmd':'Page.captureScreenshot','params':{'format':'jpeg','quality':73}})['data']
            for pos in range(0,len(jpeg),6400):print("SCR-"+key+'-'+str(pos)+' '+jpeg[pos:pos+6400],flush=True)
        screen('wide',4,1440,1040,.75,0)
        screen('small',4,390,868,1,500)
        screen('narrow',4,320,850,1,525)
        screen('event',5,1280,910,.78,0)
        failed=[]
        for width,height in [(375,667),(390,844),(1440,900),(320,568),(768,1024),(1024,768)]:
            command(base+'/goog/cdp/execute',{'cmd':'Emulation.setDeviceMetricsOverride',
                'params':{'width':width,'height':height,'deviceScaleFactor':1,'mobile':width<1000}})
            command(base+'/url',{'url':'http://127.0.0.1:%d/'%server.server_port})
            for _ in range(130):
                result=js('return document.documentElement.dataset.testResult')
                if result and result!='starting':break
                time.sleep(.16)
            print('Viewport',width,height,result,flush=True)
            if result!='pass':
                failed.append(width)
                print('State',js("return [innerWidth,innerHeight,document.title,location.hash,document.getElementById('access-message').textContent]"))
                print('Script errors', [l['message'][:240] for l in command(base+'/se/log',{'type':'browser'}) if l['level']=='SEVERE'][:4])
        if failed: raise SystemExit('Browser checks failed at '+str(failed))
    finally:
        driver.terminate()
        server.shutdown()
