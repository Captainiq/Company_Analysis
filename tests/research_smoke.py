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
  const sample={...blank(),company:'Example Industries',sector:'Test',id:'test-industry'};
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
  goto(2);check(!ownerDirty(),'navigation');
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
        # Diagnostic thumbnails of the public UI only, before the isolated owner tests.
        (dest/'preview.html').write_text(page)
        def snapshot(label, width, height, route, scale):
            command(base+'/goog/cdp/execute',{'cmd':'Emulation.setDeviceMetricsOverride',
                'params':{'width':width,'height':height,'deviceScaleFactor':scale,'mobile':width<1000}})
            command(base+'/url',{'url':'http://127.0.0.1:%d/preview.html%s'%(server.server_port,route)})
            time.sleep(.42)
            assert js("return accessMode!=='owner' && !previewSession")
            data=command(base+'/goog/cdp/execute',{'cmd':'Page.captureScreenshot','params':{'format':'jpeg','quality':69}})['data']
            print("::group::Public layout "+label,flush=True)
            for pos in range(0,len(data),6400):
                print("LAYOUT-"+label+'-'+str(pos)+' '+data[pos:pos+6400],flush=True)
            print("::endgroup::",flush=True)
        snapshot('home',1440,900,'',.75)
        snapshot('mobile',320,568,'',1)
        snapshot('tablet',768,1024,'',.75)
        snapshot('overview',1440,940,'#research/PIIND',.7)
        snapshot('small',390,1160,'#research/PIIND',1)
        snapshot('owner',390,844,'#owner',1)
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
