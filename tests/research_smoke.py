"""Run headless Chrome against a temporary copy. No hosted files or credentials needed."""
import os, shutil, subprocess, tempfile, threading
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
 let phase="home";try{
  await fetching4;
  check(!!publicData,'data');
  noOverflow(phase);
  check(visible($('guest-enter')),'guest-action');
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
    try:
        chrome=os.getenv("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
        assert chrome, 'Chrome is required'
        for width,height in [(375,667),(390,844),(1440,900)]:
            result=subprocess.run([chrome,'--headless','--disable-gpu','--disable-dev-shm-usage',
                '--no-first-run','--disable-background-networking','--user-data-dir='+tmp+'/profile'+str(width),
                '--window-size=%s,%s'%(width,height),'--virtual-time-budget=55000','--dump-dom',
                'http://127.0.0.1:%d/'%server.server_port],capture_output=True,text=True,timeout=90)
            print(width,result.returncode,flush=True)
            if 'data-test-result="pass"' not in result.stdout[:550]:
                print(result.stdout[:380],result.stderr[-380:],flush=True)
                raise SystemExit('Browser checks failed')
    finally:
        server.shutdown()
