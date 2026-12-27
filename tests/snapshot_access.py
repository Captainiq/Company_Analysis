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
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",env["serve"])
    page.goto(env['SITE'])
    page.wait_for_function('publicData?.details?.length>0')
    page.wait_for_selector('#feature8 .quarter-plot')
    page.locator('[data-guide="2"]').click()
    assert page.locator('#method4 li.selected8').count()==1
    page.locator('#closeMethod4').click()
    page.evaluate("""()=>{accessMode='guest';openPublished(0)}""")
    for width in (390,1440):
        page.set_viewport_size(dict(width=width,height=900))
        assert page.evaluate("""()=>{
          for(let i=0;i<7;i++){goto(i);if(view!=='overview')return false}
          return !!document.querySelector('.snap-values')&&!document.querySelector('[data-step]')&&
            $('mobileStage').hidden&&document.documentElement.scrollWidth<=innerWidth
        }""")
    page.goto(env['SITE']+'?test=owner')
    page.wait_for_selector('#statuses7 button')
    page.evaluate("async()=>{"+setup+"""
      const check=(v,label)=>{if(!v)throw Error(label)};
      openCompany(sample.id);
      $('privacyOpen8').click();
      check($('privacyPanel8').open,'owner privacy');
      $('privacyPanel8').close();
      const before=research4();
      const response=confirmLibrary8('Test backup');
      check($('confirm8').disabled,'import disabled');
      $('agree8').click();
      check(!$('confirm8').disabled,'import enabled');
      $('replace8').querySelector('[value=cancel]').click();
      check(!(await response)&&before===research4(),'cancel import');
      const s=current();
      goto(0);
      check(Stages7.screening(s).includes('All-time high'),'ATH');
      check(earningsQuarter({lastQuarter:'Q1 FY30'},0).includes('type="text"'),'manual quarter');
      check(periodField({},0).includes(periodShift(latestQuarter(),8)),'future');
      goto(3);
      check(!fundamental(s).includes('Management target'),'target');
      const k={direction:'Higher',v1:'10',v4:'20',v5:'15'};
      for(const [value,result] of [['15','Mixed'],['25','Improving'],['5','Deteriorating'],['','—']]){
        check(kpiStats({...k,v5:value}).trend===result,result);
      }
      check(kpiStats({...k,v1:''}).trend==='—','missing');
      goto(6);
      check(!document.body.innerText.includes('Add driver')&&macroActivityPanel(s).includes('textarea'),'macro');
      const old=fullStudy({company:'Fiction Ltd',ticker:'FIX',cap:'10000',sector:'Test'});
      old.kpis[0].notes='private-only';
      const long='Recorded evidence '.repeat(20)+'end marker';
      old.reasonYes1='Yes';old.reasonNotes1=long;
      old.reratingCatalyst='1. Growth: '+long+String.fromCharCode(10)+'2. Margin 3.5%';
      old.upcoming=[1,2,3,4].map(n=>({name:'Project '+n+' '+long}));
      const other={...old,id:'other',company:'Different Ltd',ticker:'OTHER'};
      const library={stocks:[old],macro:{}};
      const previous=validatePublicData(createPublicSnapshot(library));
      const result=exportExisting({stocks:[old,other],macro:{}},previous);
      check(result.details.length===1&&result.details[0].ticker==='FIX','scope');
      const d=result.details[0];
      check(d.reasonNotes1===long&&d.reratingCatalyst===old.reratingCatalyst,'full notes');
      check(d.upcoming.length===4&&d.upcoming[3].name.endsWith('end marker'),'full catalysts');
      check(!JSON.stringify(result).includes('private-only')&&!result.details[0].monitors.length,'privacy');
    }""")
    assert not errors,errors
    print('Snapshot access, owner forms, KPI direction and export scope passed')
    browser.close()
