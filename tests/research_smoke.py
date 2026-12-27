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
 // Supply real completion inputs for public fixtures. Owner editing tests still start with partial records.
 const fullStudy=(seed={})=>{
   const s={...blank(),...structuredClone(seed)};
   Object.assign(s,{signalDate:s.signalDate||'2025-01-02',equityShares:'10000000',price:s.price||'101',
     asOf:s.asOf||'2025-01-02',method:'DCF',manualBase:'125',scrapEnabled:'No',
     reratingCatalyst:s.reratingCatalyst||'Test order'});
   for(const [k] of riskChecks)s[k]='No';
   for(const {i} of declineReasons)s['reasonYes'+i]='No';
   s.catalystAvailability={...Object.fromEntries(catalystNames().map(k=>[k,'Not Available'])),...s.catalystAvailability};
   s.kpis=[kpiRow({name:'Test volume',unit:'MT',direction:'Higher',period:'2025-01',v0:'12',v1:'18',v2:'32',v3:'20',v4:'15',v5:'42'})];
   if(!s.catalysts.length)s.catalysts=[{name:'New facility',filingDate:'2025-01-02',confidence:'High',confirm:'In progress',notes:'Test'}];
   return s;
 };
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
  phase='landing';
  {
   const saved=publicData,originalFetch=window.fetch;
   const stocks=['Chemicals','Metals / Mining','Power','Metals & Mining'].map((sector,i)=>fullStudy({
    company:'Sample '+i,ticker:'XYZ'+i,sector,signalDate:'2026-12-08',asOf:'2026-12-11'
   }));
   const example=createPublicSnapshot(validatedLibrary({stocks}));
   const cards=()=>$('samples4').querySelectorAll('article');
   const search=value=>{$('homeQuery').value=value;$('homeQuery').dispatchEvent(new Event('input',{bubbles:true}))};
   const initial=innerWidth>=731&&innerWidth<=1100?2:3;
   let finish;
   publicData=null;
   window.fetch=()=>new Promise(resolve=>{finish=resolve});
   const pending=refreshPublic4();
   check(visible($('homeLoad'))&&$('samples4').getAttribute('aria-busy')==='true'&&$('homeSector').disabled,'loading');
   check(visible($('skipLaunch7'))&&$('homeLoad').querySelector('[role=status]'),'loading-screen');
   noOverflow('loading');
   $('skipLaunch7').click();
   check(!visible($('skipLaunch7'))&&document.activeElement===$('homeQuery'),'loading-skip');
   check(!document.getElementById('findStudy')&&$('homeQuery').form===$('homeFilters'),'unified-search');
   $('homeQuery').focus();
   check(document.activeElement===$('homeQuery'),'search-focus');
   search('xyz3');
   finish(new Response('',{status:503}));
   await pending;
   const retry=$('samples4').querySelector('[data-retry4]');
   check(!visible($('homeLoad'))&&visible(retry)&&$('homeQuery').value==='xyz3','failed-load');
   window.fetch=()=>new Promise(resolve=>{finish=resolve});
   retry.click();
   document.querySelector('#access-gate [data-request-company]').click();
   $('requestedName').value='XYZ3';
   $('requestedName').dispatchEvent(new Event('input'));
   finish(Response.json(example));await fetching4;
   check($('companyRequest').open&&!$('requestMatch').hidden&&$('requestNext').textContent==='Open existing study','request-during-load');
   $('requestClose').click();
   window.fetch=originalFetch;
   check(!visible($('homeLoad'))&&!$('homeSector').disabled&&$('samples4').getAttribute('aria-busy')==='false','loaded');
   check(cards().length===1&&cards()[0].querySelector('.open-study').hash===researchHash4(3),'loading-search-preserved');
   search('');
   check(cards().length===initial&&visible($('moreStudies')),'initial-studies');
   check(!/price date|11 Dec 2026/i.test($('samples4').textContent)&&$('samples4').textContent.includes('8 Dec 2026'),'research-date-only');
   // Exercise gap rendering separately from publication eligibility.
   publicData.details[0].kpis[0].v1='';showSamples4();
   const chart=cards()[0].querySelector('.home-chart'),points=chart.querySelectorAll('button');
   check(points.length===6&&points[5].tabIndex===0&&chart.querySelector('strong').textContent==='42 MT','latest-reading');
   check(chart.querySelector('path[stroke]').getAttribute('d').split('M').length===3&&!points[1].querySelector('i'),'quarter-gap');
   points[1].click();
   check(chart.querySelector('strong').textContent==='No reading'&&points[1].tabIndex===0,'missing-reading');
   points[1].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
   check(document.activeElement===points[2]&&chart.querySelector('strong').textContent==='32 MT','keyboard-quarter');
   $('moreStudies').click();
   check(cards().length===4&&!visible($('moreStudies'))&&document.activeElement===cards()[initial]&&cards()[0].contains(chart),'more-studies');
   $('homeSector').value='metals & mining';$('homeSector').dispatchEvent(new Event('change'));
   check(cards().length===2,'sector-aliases');
   search('sample 3');
   check(cards().length===1&&cards()[0].querySelector('h3 a').hash===researchHash4(3),'combined-filter');
   search('Not covered');
   check(!cards().length&&visible($('clearHome'))&&visible($('samples4').querySelector('[data-request-company]')),'no-results');
   noOverflow('no-results');
   $('clearHome').click();
   check(cards().length===initial&&!$('homeSector').value&&!$('homeQuery').value&&document.activeElement===$('homeQuery'),'clear-landing');
   noOverflow('study-cards');
   const legacy={...example,format:'panapetty-vftc-public-v1'};
   delete legacy.details;
   publicData=validatePublicData(legacy);showSamples4();
   check(cards().length===initial&&!$('samples4').querySelector('a,.quarter-plot'),'legacy-summaries');
   publicData=saved;showSamples4();window.scrollTo(0,0);
  }
  phase='home';
  $('ownerOpen4').click();
  check(visible($('owner-login')),'login');
  $('ownerClose4').click();
  const former=JSON.stringify({stocks:[{id:'old-local-only',company:'Old local company'}]});
  localStorage.setItem('vftc_guest_v2',former);
  $('guest-enter').click();
  await wait(()=>accessMode==='guest'&&view==='public');
  phase='watchlist';
  noOverflow(phase);
  phase='public-view';
  check($('session-mode').textContent==='PUBLIC VIEW','public-label');
  check(['new','backup','publish','import','save'].every(k=>$(k).hidden),'owner-only-controls');
  check(!state.stocks.length&&!canManage(),'no-personal-workspace');
  check(!document.querySelector('[data-view="watchlist"],[data-view="intro"]'),'no-library');
  $('new').click();viewTo('intro');openEditor();
  check(!editing&&view==='public','blocked-public-creation');
  history.replaceState(null,'','#library');await route4();
  check(view==='public'&&location.hash==='#watchlist'&&!editing,'legacy-library');
  viewTo('macro');
  check(!$('readview').querySelector('[data-read-action]')&&!visible($('new')),'read-only-macro');
  viewTo('public');
  check(localStorage.getItem('vftc_guest_v2')===former,'leave-local-records-intact');
  const trigger=[...document.querySelectorAll('[data-request-company]')].find(visible);
  check(trigger,'visible-company-request');
  trigger.click();
  check($('companyRequest').open&&visible($('requestedName')),'request-dialog');
  check($('companyRequest').scrollWidth<=$('companyRequest').clientWidth+1,'request-fits');
  const requestFetch=window.fetch, requests=[];
  window.fetch=async (url,options)=>{
    if(url!==requestEndpoint)return requestFetch(url,options);
    requests.push(options);
    return Response.json({ok:requests.length>1},{status:requests.length===1?503:200});
  };
  $('requestedName').value='   ';$('requestNext').click();
  check(!requests.length,'invalid-request');
  $('requestedName').value='M&M Industries';$('requestedName').dispatchEvent(new Event('input'));
  $('requestNext').click();
  await wait(()=>!$('requestError').hidden);
  check($('requestReceipt').hidden&&$('requestedName').value==='M&M Industries','retry-preserves-value');
  $('requestNext').click();
  await wait(()=>!$('requestReceipt').hidden);
  window.fetch=requestFetch;
  check(requests.length===2&&requests[0].credentials==='omit'&&requests[0].method==='POST','safe-request');
  check(requests[1].body==='M&M Industries'&&!state.stocks.length,'company-only');
  $('requestCancel').click();
  await new Promise(r=>setTimeout(r,30));
  if(publicData?.details?.[0]){
    trigger.click();$('requestedName').value=publicData.watchlist[0].company;
    $('requestedName').dispatchEvent(new Event('input'));
    check(visible($('requestMatch'))&&$('requestNext').textContent==='Open existing study','existing-study');
    $('requestNext').click();await wait(()=>publishedDetail());
    viewTo('public');
  }
  phase='public-market-cap';
  {
    const savedPublic=publicData;
    const row={...fullStudy(),company:'Fictional Industries',ticker:'FICT',signalDate:'2025-01-02',
      price:'298',asOf:'2025-01-02',equityShares:'12530000000',cap:''};
    const feed={quotes:{'NSE:FICT':{date:'2025-01-03',close:411.12,capCr:515133.36}}};
    const initial=createPublicSnapshot({stocks:[row]});
    const before=initial.details[0];
    check(!reviewFlags(row).some(t=>/four days old|market cap is estimated/i.test(t)),'valid-estimate-not-a-warning');
    check(reviewFlags({...row,price:'',cap:''}).some(t=>t.includes('Market cap is missing')),'missing-cap-still-flagged');
    check(!completion(row)[0]&&!qualifies(row)&&!row.cap,'owner-still-needs-recorded-cap');
    check(initial.watchlist[0].progress===status(row)+1,'public-export-counts-estimate');
    check(applyMarketQuote(row,feed,true)&&row.cap==='515133.36','owner-has-recorded-cap');
    const raw=createPublicSnapshot({stocks:[row]});
    check(JSON.stringify(raw.details[0])===JSON.stringify(before)&&!raw.details[0].cap&&
      !/411\.12|515133\.36|373394|beforeOwnerQuote/.test(JSON.stringify(raw)),'cap-preserves-boundaries');
    check(publicCapEstimate(row)?.amount==='3,73,394','preview-uses-publishable-close');
    check(raw.watchlist[0].progress===initial.watchlist[0].progress,'private-sync-stable-progress');
    raw.watchlist[0].progress=0; // Simulate an older snapshot that skipped the estimate.
    publicData=validatePublicData(raw);
    openPublished(0);
    $('main').querySelector('.snap-footer details').open=true;
    check($('main').innerText.includes('Estimated market cap')&&$('main').innerText.includes('₹3,73,394 Cr'),'cap-overview-estimate');
    goto(0);
    const stage=$('readview').innerText;
    check(stage.includes('Estimated market cap')&&stage.includes('3,73,394')&&stage.includes('₹298')&&
      stage.includes('1,253 crore shares')&&!stage.includes('No market cap was shared'),'cap-screening-basis');
    check(current().cap===''&&qualifies(current())&&completion(current())[0]&&current().done[0]&&
      stage.includes('Market cap qualified (estimated)')&&!stage.includes('Awaiting recorded market cap'),'estimate-completes-public-screening');
    check(status(current())===initial.watchlist[0].progress&&publicData.watchlist[0].progress===status(current()),'watchlist-recomputes-legacy-progress');
    for(const [price,passes] of [['4999.99',false],['5000',false],['5000.01',true]]){
      const near=validateResearch({...before,price,equityShares:'10000000'},0);
      check(completion(near)[0]&&qualifies(near)===passes,'use-unrounded-estimate-at-threshold');
    }
    const missingDate=validateResearch({...before,signalDate:''},0);
    check(!completion(missingDate)[0]&&!qualifies(missingDate)&&screeningResult(missingDate)==='Pending','research-date-still-required');
    noOverflow('public-cap');
    const recorded=structuredClone(raw);
    recorded.details[0].cap='373501.75';
    publicData=validatePublicData(recorded);
    openPublished(0);goto(0);
    check(!$('readview').innerText.includes('Estimated market cap')&&$('readview').innerText.includes('3,73,502')&&
      qualifies(current())&&completion(current())[0],'recorded-cap-wins');
    for(const bad of [{price:''},{price:'0'},{price:'-10'},{asOf:''},{asOf:'2025-02-30'},
      {equityShares:'0'},{equityShares:'2.5'},{equityShares:''},{coverage:'Under research'}]){
      const invalid=validateResearch({...before,...bad},0);
      check(publicCapEstimate(invalid)===null&&!completion(invalid)[0]&&!qualifies(invalid),'invalid-estimate-input');
    }
    const privateOnly={...row,beforeOwnerQuote:{price:'',cap:'',asOf:''}};
    check(publicCapEstimate(privateOnly)===null,'no-private-only-estimate');
    const omitted=createPublicSnapshot({stocks:[privateOnly]},new Set(),['Published']);
    check(!omitted.watchlist.length&&!omitted.details.length&&!JSON.stringify(omitted).includes('515133'),'no-private-only-study');
    const network=window.fetch;
    try{
      publicData=validatePublicData(initial);
      openPublished(0);goto(2);
      check($('readview').innerText.includes('Historical close'),'date-on-old-price');
      const newer=structuredClone(initial);
      Object.assign(newer.details[0],{price:'100',asOf:'2025-01-06',cap:'125300'});
      const update=async input=>{
        lastPublicCheck=0;
        window.fetch=async url=>url==='./public-data.json'?Response.json(input):Response.error();
        await checkPublicPrices();
      };
      await update(newer);
      const row=publicData.watchlist[0];
      check(current().price==='100'&&current().cap==='125300'&&row.upside===25&&
        Math.abs(row.mos-20)<0.0001&&$('readview').innerText.includes('₹100'),'guest-close-and-ratios');
      goto(0);
      check($('readview').querySelector('.current-price7').textContent.includes('₹100'),'stage-one-current-close');
      await update(initial);
      check(current().price==='100','reject-older-public-close');
      const mismatch=structuredClone(newer);
      mismatch.details[0].ticker=mismatch.watchlist[0].ticker='DIFFERENT';
      mismatch.details[0].price='500';
      await update(mismatch);
      check(current().ticker==='FICT'&&current().price==='100','same-study-only');
      await update({});
      check(current().price==='100','invalid-public-quote-retains-price');
    }finally{window.fetch=network}
    publicData=savedPublic;
    viewTo('public');
  }
  phase='watchlist-sectors';
  const savedData=publicData;
  const sectorStudies=[
    ['Zinc Example','ZEX','Metals / Mining'],
    ['Unknown Example','UNEX',''],
    ['Copper Example','CEX','Metals & Mining'],
    ['Chem Example','CHEX','Chemicals']
  ].map(([company,ticker,sector])=>fullStudy({company,ticker,sector,asOf:'2026-12-11',signalDate:'2026-12-08'}));
  publicData=validatePublicData(createPublicSnapshot(validatedLibrary({stocks:sectorStudies})));
  check(publicData.watchlist.length===4&&publicData.watchlist.every(r=>r.progress===7),'completed-studies-only');
  const originalRows=JSON.stringify(publicData.watchlist);
  render();
  const watchOrder=()=>[...$('main').querySelectorAll('tr[data-public-index]:not([hidden])')].map(r=>r.dataset.publicIndex).join();
  const selectWatch=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
  const queryWatch=value=>{$('publicQuery').value=value;$('publicQuery').dispatchEvent(new Event('input',{bubbles:true}))};
  check(watchOrder()==='3,2,0,1'&&$('sortBox4').querySelector('[data-sort31]').value==='sector','default-sector-then-company');
  check($('publicSector').options.length===4&&$('publicSector').options[2].textContent==='Metals & Mining (2)','sector-counts');
  check(!$('main').querySelector('.thesis-tag')&&!$('main').textContent.includes('11 Dec 2026')&&$('main').textContent.includes('8 Dec 2026'),'only-research-date');
  check($('main').querySelector('tr[data-public-index="2"] .sector-icon')?.getAttribute('aria-hidden')==='true','decorative-icons');
  const watchTitle=$('main').querySelector('.watch-title h2');
  check(watchTitle.offsetHeight<=parseFloat(getComputedStyle(watchTitle).lineHeight)+1,'watchlist-title-fits');
  noOverflow('sectors');
  const metalButton=$('main').querySelector('[data-sector="metals & mining"]');
  if(visible(metalButton))metalButton.click();else selectWatch($('publicSector'),'metals & mining');
  check(watchOrder()==='2,0'&&metalButton.getAttribute('aria-pressed')==='true'&&$('publicSector').value==='metals & mining','sector-toggle');
  queryWatch('ZEX');check(watchOrder()==='0','sector-and-ticker');
  queryWatch('Metals / Mining');check(watchOrder()==='2,0','sector-alias-search');
  queryWatch('');
  check(!$('publicFilter')&&$('publicCount').textContent==='2 of 4 companies','no-in-progress-filter');
  const pickSort=mode=>selectWatch($('sortBox4').querySelector('[data-sort31]'),mode);
  pickSort('original');check(watchOrder()==='0,2','original-order');
  check(!$('sortBox4').querySelector('option[value=progress]'),'no-public-progress-sort');
  pickSort('name');check(watchOrder()==='2,0','name-order');
  pickSort('sector');
  check(JSON.stringify(publicData.watchlist)===originalRows,'preserve-snapshot-order');
  $('main').querySelector('tr[data-public-index]:not([hidden]) .study4').click();
  check(publicIndex===2&&current().ticker==='CEX'&&current().asOf==='2026-12-11','open-sorted-study');
  viewTo('public');
  check(watchOrder()==='2,0','retain-sector-on-return');
  queryWatch('CHEX');
  check(visible($('publicNoMatch'))&&watchOrder()==='','sector-empty');
  $('clear4').click();
  check(watchOrder()==='3,2,0,1'&&publicSector===''&&document.activeElement===$('publicQuery'),'reset-sectors');
  phase='reader-controls';
  {
    const example={company:'P I Example Limited',ticker:'PIEX',sector:'Chemicals'};
    for(const query of ['PI Example Ltd','P.I. Example','NSE:PIEX','PIEX.NS'])
      check(searchStudy(example,query,true),'search-'+query);
    check(!searchStudy(example,'PI',true),'avoid-ambiguous-request');
    const first=publicData.details[0];
    first.stockCycle={pricePhase:'Recovery or Base',businessPhase:'Deteriorating'};
    document.querySelector('[data-columns="cycle"]').click();
    check(visible(document.querySelector('.v5-cycle'))&&
      [...$('main').querySelectorAll('.v5-cycle')].some(row=>row.textContent.includes('Recovery / Base'))&&
      document.querySelector('[data-reader-filter="pricePhase"] option[value="Recovery or Base"]').textContent==='Recovery / Base','cycle-mode');
    noOverflow('cycle-columns');
    const filter=document.querySelector('[data-reader-filter="businessPhase"]');
    filter.closest('details').open=true;
    selectWatch(filter,'Deteriorating');
    check(watchOrder()==='0','cycle-filter');
    noOverflow('cycle-filters');
    $('resetReader').click();
    for(let i=0;i<4;i++)document.querySelector('[data-compare="'+i+'"]').click();
    check(readerSelection.size===3,'compare-limit');
    $('compareStudies').click();
    check($('readerDialog').open&&$('readerDialog').querySelectorAll('article').length===3,'comparison');
    check($('readerDialog').scrollWidth<=$('readerDialog').clientWidth+1,'comparison-width');
    $('readerDialog').close();
    await new Promise(r=>setTimeout(r,40));
    readerSelection.clear();
    document.querySelector('[data-save-study="0"]').click();
    check(savedStudies.size===1&&savedStudies.has('ZEX'),'save');
    const fingerprint=studyVersion(0);
    savedStudies.set('ZEX',studyVersion(0,true));writeSaved();render();
    check(savedStudies.get('ZEX')===fingerprint,'migrate-existing-saves');
    first.costHistoryMonth='2001-07';first.costHistoryQuarter='2001-06';
    check(studyVersion(0)===fingerprint,'ignore-calendar-rollover');
    first.recoveryAssessment='Updated review';
    render();
    $('savedReader').click();
    $('readerDialog').querySelector('[data-list=Updated]').click();
    check(watchOrder()==='0','change-detected');
    openPublished(0);viewTo('public');
    check(!watchOrder(),'mark-read');
    $('clear4').click();
    document.querySelector('[data-save-study="0"]').click();
    check(savedStudies.size===0,'remove-saved');
    const originalSet=Storage.prototype.setItem;
    try{
      Storage.prototype.setItem=()=>{throw Error('Quota')};
      document.querySelector('[data-save-study="0"]').click();
      render();
      check(savedStudies.has('ZEX')&&$('savedReader').textContent==='Saved (1)','session-only-saves');
    }finally{Storage.prototype.setItem=originalSet}
    document.querySelector('[data-save-study="0"]').click();
    check(!savedStudies.size&&!savedSessionOnly,'storage-recovered');
    document.querySelector('[data-columns="valuation"]').click();
    check(!readerEndpoint&&!readerConsent,'no-remote-services');
    const loss={name:'Signed loss',direction:'Closer to zero',v4:'-114',v5:'-83'};
    check(kpiTrend(loss)==='Improving'&&kpiTrend({...loss,v5:-128})==='Deteriorating','loss-direction');
    check(sellingConflict({reasonYes3:'Yes',reasonNotes3:'Institutions have not been selling.'}),'selling-review');
    const early={v0:'0',v1:'0',v2:'0',v3:'0',v4:'11',v5:'20'};
    check(chartValue(early,1)===null&&chartValue({...early,zerosVerified:'Confirmed'},1)===0,'zero-policy');
    check(dayCount(1)==='1 day'&&dayCount(0)==='0 days','day-count');
    const originalNetwork=window.fetch,originalData=publicData;
    try{
      const revised=createPublicSnapshot({stocks:[...sectorStudies].reverse()});
      let finish;
      window.fetch=()=>new Promise(resolve=>{finish=resolve});
      const refresh=refreshPublic4();
      openPublished(0);
      finish(Response.json(revised));
      await refresh;
      check(current().ticker==='ZEX'&&publicData===originalData,'refresh-keeps-open-study');
      viewTo('public');
      window.fetch=async()=>Response.json(revised);
      await refreshPublic4();
      check(lastPublished31===3&&publicData.watchlist[lastPublished31].ticker==='ZEX','refresh-keeps-last-study');
      render();$('savedReader').click();
      history.replaceState(null,'','#watchlist');await route4();
      check(!$('readerDialog').open,'navigation-closes-reader-dialog');
    }finally{window.fetch=originalNetwork}
  }
  publicData=savedData;render();
  let items=[...document.querySelectorAll('#main [data-public-open].study4')];
  if(items.length){
   check(visible(items[0]),'first-item');
   if(innerWidth<700&&innerHeight>=650)check(items[0].closest('tr').getBoundingClientRect().top<innerHeight-60,'first-card-below-fold');
   const table=$('main').querySelector('.table4');
   check(table.scrollWidth<=table.clientWidth+1,'table-overflow');
   if(visible($('filters4')))$('filters4').click();
   check(visible($('sortBox4').querySelector('select'))&&(visible($('publicSector'))||!!document.querySelector('[data-sector]')),'filters');
   noOverflow('filters');
   if(visible($('filters4')))$('filters4').click();
   items[0].click();
   phase='overview';
   check(publishedDetail()&&view==='overview','detail');
   check(!$('main').querySelector('.assessment4')&&!/Trade & Exit|Research assessment|Valuation rating/i.test($('main').innerText),'simplified-overview');
   const overviewText=recoveryText(current());
   check(!$('main').querySelector('.correction43,[data-read-action]'),'no-guest-correction-or-edits');
   check(!!$('main').querySelector('.snap-recovery')===!!overviewText,'guest-recovery');
   check($('main').querySelectorAll('.snap-values dd').length===3&&!$('main').textContent.includes('Margin of safety'),'three-primary-metrics');

   const visibleAssessment={...current(),recoveryAssessment:'Published <note>'};
   check(overview31(visibleAssessment).includes('Published &lt;note&gt;')&&!reasons31(visibleAssessment).includes('Published &lt;note&gt;'),'published-assessment-preserved');
   check(!document.querySelector('.header .release')&&!/Version [0-9]/.test($('sidebar').innerText),'clean-branding');
   if(innerWidth<=1000){
     const nav=$('mobileStageSelect');
     check(visible(nav)&&nav.value==='overview','mobile-overview');
     nav.value='3';nav.dispatchEvent(new Event('change',{bubbles:true}));
     check(step===3&&view==='workflow'&&visible($('readview').querySelector('.chapter h2')),'mobile-stage');
     nav.value='overview';nav.dispatchEvent(new Event('change',{bubbles:true}));
     check(view==='overview','mobile-return');
   }
   check($('main').querySelector('.snap-stages [data-step="6"]').textContent.includes('Recovery Assessment'),'seventh-stage-link');
   check(!$('main').querySelector('[data-publish-settings]'),'guest-no-publication-settings');
   check(!!$('main').querySelector('.snap-catalysts')===filled(current().reratingCatalyst),'guest-thesis-presence');
   check(!!$('main').querySelector('.snap-diagram')===!!(current().stockCycle?.pricePhase||current().stockCycle?.businessPhase),'guest-published-cycle-only');
   noOverflow(phase);
   const trend=document.querySelector('.snap-kpi path[stroke]');
   if(trend)check(getComputedStyle(trend).stroke!=='none','trend-line');
   for(let i=0;i<7;i++){
     phase='stage-'+i;goto(i);
     check(view==='workflow'&&step===i&&visible($('readview')),'stage');
     check(!$('readview').querySelector('[data-read-action]'),'guest-edit');
     const stage=$('readview');
     check(stage.dataset.stage===String(i+1),'stage-layout');
     stage.querySelectorAll('details').forEach(d=>d.open=true);
     check(!stage.querySelector('.yn-option input:disabled, .check input:disabled'),'readable-answers');
     check(!/Screening rule|Screening evidence|Risk screen|Risk evidence|Valuation Rating|Public filing URL|Analyst assessment|Trade status|Execution & exit/i.test(stage.textContent),'retired-panels');
     check(!!stage.querySelector('.quarter75')===(i===0),'earnings-in-stage-one');
     check(!!stage.querySelector('[data-disclosure-key$=":rerating"]')===(i===6),'guest-thesis-in-seven');
     if(i===2)check(stage.querySelectorAll('.scenarios74 tbody tr').length===3&&stage.innerText.includes('Margin of safety'),'three-estimates');
     if(i===5)check(!/Statement date pending|Review by|Actual result or update|Announced|Filing URL/.test(stage.textContent),'guidance-fields');
     if(i===6){
       check((stage.querySelector('.recovery43 p')?.textContent||'')===overviewText&&!!stage.querySelector('.recovery43')===!!overviewText,'shared-guest-recovery');
       check(stage.querySelector('.chapter h2').textContent==='Recovery Assessment','earnings-heading');
       check(!!stage.querySelector('.company-macro7')===filled(current().companyMacroActivity)&&!stage.querySelector('.quarter75'),'separate-earnings-and-macro');
     }
     for(const table of stage.querySelectorAll('.scrap-table,.guidance-table7')){
       if(!visible(table))continue;
       check(table.parentElement.scrollWidth<=table.parentElement.clientWidth+1,'table-fit');
       check(!table.querySelector('tbody td:not(:first-child):not([data-label])'),'mobile-labels');
     }
     check(visible(stage.querySelector('.chapter h2')),'stage-heading');
     if(i===1){
       check(!stage.querySelector('.priority-pill')&&!/correction priority/i.test(stage.textContent),'no-correction-priority');
       check(stage.querySelectorAll('.correction-facts43 > div').length===2&&stage.textContent.includes('Major risk flags'),'two-stage-metrics');
       const questions=[...stage.querySelectorAll('.reasons74 details summary strong')];
       const selected=orderedReasons(current());
       check(questions.length===selected.length&&questions.every((h,j)=>h.textContent===selected[j].r),'selected-decline-reasons');
       check(!stage.textContent.includes('Accounting or governance issues')&&stage.querySelectorAll('.risk-check').length===3,'one-governance-check');
       check(!stage.querySelector('.recovery43'),'no-duplicate-recovery');
       check(stage.querySelector('.summary-grid31').textContent.includes('/9'),'reasons-count');
     }
     if(i===4){
       const calendar=$('readview');
       check(!calendar.textContent.includes('Stage 03 rerating thesis'),'no-repeated-thesis');
       check(calendar.querySelectorAll('[data-event-record]').length===current().catalysts.length,'event-count');
       check(!calendar.querySelector('.event31 :is(button,select),.company-events button,.filing-edit'),'guest-events-read-only');
       check(calendar.querySelectorAll('.event31 [data-event-type31]').length===eventRecords31(current()).length,'guest-all-events');
       check(!/Latest material event|Event importance/.test(calendar.textContent),'guest-no-importance');
     }
     if(i===6)check(!stage.textContent.includes('Assessment history'),'guest-no-cycle-history');
     noOverflow(phase);
   }
   function checkIndicators(stage){
     if(!current().kpis.length){
       check(!stage.querySelector('.trend-line')&&stage.textContent.includes('No indicators'),'empty-indicators');
       return;
     }
     const focus=stage.querySelector('.trend-focus');
     check(visible(focus)&&stage.querySelectorAll('.trend-line').length===1,'one-chart');
     for(let j=0;j<current().kpis.length;j++){
       const picker=stage.querySelector('[data-kpi-pick="'+j+'"]');
       check(visible(picker),'selectable-row');
       picker.click();
       const row=current().kpis[j];
       check(focus.querySelector('h3').textContent===kpiLabel(row,j)&&picker.getAttribute('aria-pressed')==='true','selected-title');
       check(focus.querySelectorAll('.period44').length===3,'comparison-periods');
       check(focus.querySelectorAll('tbody tr').length===6,'table');
       let count=Array.from({length:6},(_,n)=>chartValue(row,n)).filter(x=>x!=null).length;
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
   phase='restore';
   let deep=location.hash;
   viewTo('public');history.replaceState(null,'',deep);await route4();
   check(publishedDetail()&&step===6,'deep-link');
   const seen=new Set();
   for(const [index,study] of publicData.details.entries()){
     if(!study)continue;
     phase='indicators-'+index;
     openPublished(index);goto(3);
     if(profileOnly(study)){
       check(view==="overview"&&visible($("main").querySelector(".v5-profile"))&&$("mobileStage").hidden,"profile-only");
       noOverflow(phase);continue;
     }
     check(!seen.has(trendKey()),'separate-chart-choice');
     seen.add(trendKey());
     checkIndicators($('readview'));
     noOverflow(phase);
   }
  }
  phase='owner';
  history.replaceState(null,'','#home');await route4();
  check(!accessMode,'home');
  const sample={...blank(),company:'Example Industries',sector:'Test',id:'test-industry',
   reratingCatalyst:'Example catalyst from the original study',
   catalystAvailability:{'Management guidance':'Available'},
   monitors:[{...monitorRow(),type:'Management guidance',item:'Capacity',guidancePeriod:'FY28',revisedGuidance:'Test figure'}],
   kpis:[{...kpiRow(),name:'Test sales',direction:'Higher',unit:'Cr',v4:'28',v5:'32'}],
   catalysts:[{name:'New facility',filingDate:'2025-05-12',confidence:'High',confirm:'In progress',notes:'Phase one'}]};
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const pass=crypto.randomUUID();
  const key=await deriveOwnerKey(pass,salt);
  const vault=await makeVault({version:5,stocks:[sample],selected:sample.id},'Test',key,b64(salt));
  let network=window.fetch;
  const pickVault=id=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File([JSON.stringify(vault)],'backup.json',{type:'application/json'}));
    $(id).files=transfer.files;
  };
  $('ownerOpen4').click();
  $('modeManual').click();
  pickVault('manualVault');
  $('owner-user').value='Test';$('owner-pass').value=pass;
  $('owner-submit').click();
  await wait(()=>accessMode==='owner');
  check(!ownerDirty(),'clean-start');
  phase='workspace-tools';
  if(innerWidth>1000){
    check(visible($('more44'))&&!visible($('backup'))&&!visible($('help')),'more-closed');
    $('more44').click();
    check(visible($('backup'))&&visible($('import'))&&visible($('help')),'more-open');
    $('backup').focus();
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    check(!visible($('import'))&&document.activeElement===$('more44'),'escape-more');
    $('more44').click();document.body.click();
    check(!visible($('backup')),'outside-more');
  }else{
    $('mobileMenu31').click();
    check(!visible($('more44'))&&visible($('backup'))&&visible($('help'))&&visible($('import')),'mobile-utilities');
    $('mobileMenu31').click();
  }
  phase='publication-controls';
  {
    const savedState=JSON.stringify(state),savedPublic=publicData;
    openCompany(sample.id);
    check(!$('publicationEditor')&&!$('main').querySelector('[data-publish-settings],.snap-monitor,.v5-review'),'retired-publication-action');
    check(!document.querySelector('[data-calendar76],#calendar76,[href="#calendar"]')&&typeof Calendar7==='undefined','no-calendar');
    noOverflow(phase);
    const study=current(),id=study.id,priorStatus=completion(study).join();
    Object.assign(study,{analystName:'Example Team',publishMode:'Published',nextResultsDate:'2099-01-21',reviewDate:'2099-01-25'});
    check(!publicResearch(study).reviewDate&&!publicResearch(study).nextResultsDate,'private-schedule-default');
    study.shareSchedule=true;
    const exportDates=publicResearch(current());
    check(!('shareSchedule' in exportDates)&&exportDates.nextResultsDate===study.nextResultsDate&&
      validateResearch(exportDates,0).reviewDate===study.reviewDate&&priorStatus===completion(study).join(),'shared-dates-no-completion-change');
    study.revision='Legacy private details';
    check(!JSON.stringify(publicResearch(study)).includes('Legacy private details')&&!study.revisions,'keep-legacy-revision-private');
    study.stockCycle={pricePhase:'Recovery or Base',businessPhase:'Deteriorating'};
    study.cycleHistory=[{date:'2025-01-01',...study.stockCycle}];study.stockCycle={pricePhase:'Up'};
    study.revisions=[{date:'2025-01-01',note:'Reviewed'}];
    study.catalysts[0].importance='Material';
    const pack=(mode,share=false)=>createPublicSnapshot({...state,stocks:[fullStudy(study)]},new Set(share?[id]:[]),[mode]);
    for(const mode of ['Draft','Archived'])check(!pack(mode).details.length,'omit-'+mode);
    const profile=pack('Under research',true);
    check(!JSON.stringify(profile).includes('Example Team')&&!profile.details.length&&!profile.watchlist.length,'no-unfinished-profile');
    const currentOnly=pack('Published',true);
    check(!currentOnly.details[0].cycleHistory&&currentOnly.details[0].stockCycle.pricePhase==='Up','history-private');
    check(!('importance' in currentOnly.details[0].catalysts[0]),'omit-event-importance');
    // Older public snapshots and encrypted files still open without losing research.
    const both=structuredClone(currentOnly);
    check(!currentOnly.details[0].revisions,'no-new-revision-log');
    both.details[0].revisions=structuredClone(study.revisions);
    both.details[0].cycleHistory=structuredClone(study.cycleHistory);
    both.details[0].catalysts[0].importance='Material';
    const decoded=validatePublicData(both).details[0];
    check(decoded.cycleHistory[0].businessPhase==='Deteriorating'&&decoded.revisions[0].note==='Reviewed'&&decoded.catalysts[0].importance==='Material','history-and-credits');
    const noCycle=pack('Published');
    check(!noCycle.details[0].stockCycle&&!noCycle.details[0].cycleHistory,'separate-consent');
    publicData=validatePublicData(both);
    study.analystName='Unpublished draft';
    const review=pack('Under review');
    const pending=createPublicSnapshot({stocks:[{...study,method:'',publishMode:'Under review'}]});
    check(pending.watchlist[0]?.progress===7&&pending.details[0]?.analystName==='Example Team','retain-only-complete-earlier-version');
    check(review.details[0].analystName==='Example Team'&&!review.details[0].stockCycle&&review.details[0].coverage==='Under review','freeze-existing');
    check(!('importance' in review.details[0].catalysts[0]),'retired-fields-stay-private');
    publicData=savedPublic;
    for(const bad of [{cycleHistory:[{date:'2025-01-01',secret:'no'}]},{revisions:[{date:'2025-01-01',note:'fine',private:'forbidden'}]},{coverage:'Draft'}]){
      let error=false;try{validateResearch({...both.details[0],...bad},0)}catch{error=true}
      check(error,'reject-hidden-fields');
    }
    viewTo('macro');openEditor();
    const typeMacro=(k,v)=>{const el=$('f_'+k);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
    typeMacro('periodCpi0','2025-01');typeMacro('releaseCpi0','2025-02-03');
    typeMacro('macroCpi0','3');typeMacro('sourceCpi','Test bulletin');
    typeMacro('macroPolicyNotes','Secret macro context');
    check($('editor').scrollWidth<=$('editor').clientWidth+1,'macro-editor-width');
    $('editorSave').click();
    const macro=pack('Published').macro;
    check(macro.periodCpi0==='2025-01'&&macro.sourceCpi==='Test bulletin'&&!macro.macroPolicyNotes,'dated-macro');
    let error=false;try{validateMacroDates({...macro,periodCpi1:'2024-12'})}catch{error=true}
    check(error,'macro-order');
    const encrypted=await makeVault(state,'Test',key,b64(salt));
    const restored=validatedLibrary((await unlockWithKey(encrypted,key,'Test')).backup);
    check(restored.macro.periodCpi0==='2025-01'&&restored.stocks[0].cycleHistory.length===1,'encrypted-v5');
    state=JSON.parse(savedState);
    openCompany(sample.id);
    check(!ownerDirty(),'undo-test');
  }
  phase='recovery';
  openCompany(sample.id);
  check(visible($('main').querySelector('.snap-recovery .edit43')),'overview-assessment-action');
  check($('main').querySelector('.snap-recovery p').textContent==='Not entered','no-generated-assessment');
  const originalRisk=correctionGate(current()), note43='Monitor operating margins & debt.\nCheck <orders>.';
  $('main').querySelector('.snap-recovery .edit43').click();
  check(editing&&document.activeElement===$('recoveryDraft43'),'assessment-focus');
  $('recoveryDraft43').value=note43;
  $('editorSave').click();
  check(!editing&&ownerDirty()&&current().recoveryAssessment===note43,'assessment-commit');
  check(document.activeElement===$('main').querySelector('.edit43'),'return-assessment-focus');
  check($('main').querySelector('.snap-summary').textContent===note43.replace(/\s+/g,' '),'overview-manual-text');
  check(correctionGate(current())===originalRisk,'independent-risk-check');
  check(validateResearch(publicResearch(current()),0).recoveryAssessment===note43,'publish-assessment');
  noOverflow('overview-summary');
  check(!$('main').querySelector('.snap-recovery [data-step],.snap-recovery dl,.snap-risks'),'only-manual-recovery');
  check($('main').querySelector('.snap-macro h3').textContent==='Key Macro Driver','owner macro heading');
  $('main').querySelector('.snap-macro [data-step="6"]').click();
  check(view==='workflow'&&step===6&&$('readview').querySelector('.recovery43 p').textContent===note43,'shared-stage-seven');
  $('readview').querySelector('.edit43').click();
  check(visible($('recoveryDraft43'))&&$('recoveryDraft43').value===note43,'edit-stage-seven');
  $('recoveryDraft43').value='cancel this change';
  $('editorCancel').click();
  check(!editing&&recoveryText(current())===note43,'cancel-assessment');
  $('readview').querySelector('.edit43').click();
  $('recoveryDraft43').value='  ';
  $('editorSave').click();
  check(!ownerDirty()&&!Object.hasOwn(publicResearch(current()),'recoveryAssessment'),'clear-assessment');
  noOverflow('cleared-assessment');
  phase='owner-create';
  check(canManage()&&!$('new').hidden&&$('request4').hidden,'owner-controls');
  viewTo('watchlist');
  check(document.querySelector('.investor7 .progress7')?.textContent.includes('/7 stages'),'owner-completion');
  document.querySelector('[data-owner-columns="valuation"]').click();
  const comparison=$('main').querySelector('.watchlist-table');
  check(!!comparison.querySelector('.spark44 svg')&&!!document.querySelector('.mobile-watch-card .spark44'),'owner-sparkline');
  const gapChart=watchTrend44({kpis:[{name:'Sample',period:'2026-06',v0:'12',v1:'11',v4:'16',v5:'14'}]});
  check(gapChart.includes('Sample')&&gapChart.match(/<path d="([^"]*)"/)[1].split('M').length===3,'sparkline-gaps');
  const flagged44={name:'Pending verification',period:'2026-06',v0:'0',v1:'0',v2:'0',v3:'0',v4:'20',v5:'19'};
  check(!watchTrend44({kpis:[flagged44]}).includes('<svg')&&watchTrend44({kpis:[flagged44,...current().kpis]}).includes('Test sales'),'skip-review-needed-series');
  check(!watchTrend44({kpis:[]}).includes('<svg'),'sparkline-empty');
  check(comparison44({direction:'Lower',v5:5,v4:6,period:'2026-09'},4,'Quarterly','-1%').includes('Improving'),'lower-is-better');
  check(comparison44({direction:'Higher',v5:5,v4:6,period:'2026-09'},4,'Quarterly','-1%').includes('Deteriorating'),'higher-is-better');
  check(comparison.tHead.rows[0].cells.length===9&&comparison.tBodies[0].rows[0].cells.length===9&&!/correction priority/i.test(comparison.textContent),'comparison-columns');
  const originalDownload=download;
  let csvText='';
  try{download=(name,data)=>{csvText=data};csv()}finally{download=originalDownload}
  const [headCSV,rowCSV]=csvText.split(/\r?\n/);
  check(!/correction priority/i.test(headCSV)&&headCSV.includes('Recovery assessment')&&headCSV.split('","').length===rowCSV.split('","').length,'csv-columns');
  const nextStudy=createPublicSnapshot({stocks:[fullStudy(current())]});
  check(!Object.hasOwn(nextStudy.watchlist[0],'priority'),'no-priority-in-snapshot');
  nextStudy.watchlist[0].priority='High';
  check(!Object.hasOwn(validatePublicData(nextStudy).watchlist[0],'priority'),'load-older-snapshot');
  nextStudy.watchlist[0].priority={};
  let rejectedOldField=false;
  try{validatePublicData(nextStudy)}catch{rejectedOldField=true}
  check(rejectedOldField,'reject-malformed-legacy-priority');
  check(document.querySelector('a.requests-inbox')?.href.includes('Company_Analysis/issues'),'review-requests');
  $('new').click();check(editing&&!!$('company'),'owner-can-create');
  $('editorCancel').click();
  check(!editing&&current().company===sample.company&&!ownerDirty(),'cancel-new');
  const record=normalize({...sample,majorGovernance:'Yes',majorGovernanceNotes:'Risk note',reasonYes8:'Yes',reasonNotes8:'Earlier evidence',reasonYes9:'Yes',reasonNotes9:'Long term change'});
  check(record.majorGovernanceNotes.includes('Earlier evidence')&&record.reasonNotes9==='Long term change','preserve-evidence');
  check(selectedReasons(record).join('')==='Structural industry disruption'&&correctionGate(record)==='Avoid','no-index-shift');
  const nine={...sample,majorGovernance:'No',majorDebt:'No',majorStructural:'No',reasonNotes0:'Evidence'};
  for(let i=0;i<10;i++)if(i!==8)nine['reasonYes'+i]=i?'No':'Yes';
  const conflict=normalize({...nine,correctionChecklistVersion:2,reasonYes8:'Yes',reasonNotes8:'Archive only'});
  check(!completion(conflict)[1]&&correctionGate(conflict)==='Needs review','governance-disagreement');
  const old={...sample,tradeNotes:'PRIVATE42',decisionNote:'PRIVATE42',valuationNotes:'PRIVATE42',reviewTrigger:'PRIVATE42',
   method:'DCF',manualBase:'120',price:'100',asOf:'2026-01-05',scrapEnabled:'No',signalDate:'2026-01-05',cap:'6000',equityShares:'50000000',
   catalystAvailability:{'Quarterly earnings':'Available','Major order wins':'Available','Management guidance':'Available'},
   monitors:[{...sample.monitors[0],announced:'PRIVATE42',actual:'PRIVATE42',outcome:'Met'},
     {type:'Major order wins',orderDate:'2026-01-05',orderValue:'40',orderMargin:'10',executionYears:'2'}]};
  check(completion(old)[0]&&completion(old)[2]&&!completion(old)[6],'earnings-independent-of-screening-and-valuation');
  old.monitors.push({type:'Quarterly earnings',lastQuarter:'2025-12',revenueYoY:'20',operatingProfitYoY:'25'});
  check(completion(old)[6]&&Monitoring7.quarter(old).includes('Quarterly Earnings'),'earnings-complete');
  const output=publicResearch(old);
  const read=validateResearch(output,0);
  check(!JSON.stringify(output).includes('PRIVATE42')&&old.decisionNote==='PRIVATE42'&&!read.monitors[0].outcome&&old.monitors[0].outcome==='Met','retired-fields-private');
  check(eventRecords31(read).some(r=>r.type==='Major order wins'&&r.date==='2026-01-05'),'dated-order-history');
  delete output.monitors[1].orderDate;
  check(validateResearch(output,0).monitors[1].type==='Major order wins','undated-order-compatibility');
  check(!validOrderDate('2026-02-30')&&validOrderDate('2024-02-29')&&num('  ')===null&&num('0')===0,'date-and-value-checks');
  check(kpiStats({name:'Net loss',direction:'Lower',unit:'%',v4:'-114',v5:'-83'}).trend==='—','unconfirmed-loss');
  check(completion(nine)[1]&&correctionGate(nine)==='Watch for recovery','removed-answer-not-required');
  goto(1);
  const editReasons=$('readview').querySelector('[data-section="1"][data-read-action="edit-section"]');
  check(editReasons,'edit-reasons');
  editReasons.click();
  check(editing&&!$('main').querySelector('[data-key="reasonYes8"]')&&!!$('main').querySelector('[data-key="reasonYes9"]'),'legacy-nine-reasons');
  check($('main').querySelector('[data-key="reasonYes10"]')&&$('main').textContent.includes('Company-related issue'),'optional-company-reason');
  const extraReason={...nine,reasonYes10:'Yes',reasonNotes10:'A specific issue'};
  check(validateResearch(publicResearch(extraReason),0).reasonNotes10==='A specific issue'&&
    !publicResearch({...extraReason,reasonYes10:'No'}).reasonNotes10,'company-reason-consent');
  $('editorCancel').click();
  // Open a real editor from each reading view, then cancel without changing data.
  for(const [stage,selector] of [
    [0,'[data-read-action="edit-section"]'],
    [1,'[data-read-action="edit-section"]'],
    [2,'[data-read-action="edit-section"]'],
    [3,'[data-read-action="edit-record"][data-array="kpis"]'],
    [5,'[data-type="Management guidance"]'],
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
    check(!$('main').querySelector('[data-key="tradeStatus"],[data-field="sourceUrl"],[data-field="announced"],[data-field="due"],[data-field="actual"]'),'retired-inputs');
    if(stage===2)check(!$('main').querySelector('.valuation74-editor,[data-key="modelDate"],[data-key="valuationLevelRating"]'),'no-review-editor');
    if(stage===5)check(!$('main').querySelector('[data-field="outcome"]')&&$('main').querySelectorAll('[data-field]').length===3,'guidance-fields-only');
    check($('editorBody').scrollWidth<=$('editorBody').clientWidth+1,'editor-width');
    $('editorCancel').click();
    check(!editing&&!ownerDirty(),'clean-after-cancel');
  }
  phase='owner-indicators';
  goto(3);
  check($('readview').querySelectorAll('.trend-dot').length===2,'empty-data-gaps');
  check($('readview').querySelector('.trend-dot[data-pos="5"] text')?.textContent==='32','latest-value-label');
  $('readview').querySelector('[data-read-action="add-array"][data-array="kpis"]').click();
  check(editing&&current().kpis.length===2,'add-kpi');
  $('editorCancel').click();
  check(!editing&&!ownerDirty()&&current().kpis.length===1,'cancel-add-kpi');
  phase='upgraded-stages';
  {
    const previous=state,fixture=fullStudy({id:'stage-test',company:'Example Alloy',ticker:'DEMO',price:'100',cap:'6001',
      bearValue:'75',bullValue:'160',modelDate:'2025-01-01',valuationRevisionReason:'First model',valuationLevelRating:'PRIVATE RATING',signalRsi:'30',
      watchlistReason:'Selective results',sectorComparison:'Private comparison',complianceDelay:'Private compliance',
      reasonSource2:'https://example.org/source',reasonDate2:'2025-01-03',horizon2:'Temporary',reasonDirection2:'Worsening',reasonSeverity2:'High',companyMacroActivity:'',
      commodities:[{name:'Private mineral',qHistory4:'80'}]});
    state=validatedLibrary({...previous,stocks:[fixture],selected:fixture.id});
    const root=$('readview'),saveEdit=()=>$('editorSave').click();
    const enter=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
    const set=(k,v)=>enter($('f_'+k),v);
    const edit=i=>root.querySelector('[data-section="'+i+'"]').click();
    goto(0);edit(2);
    $('main').querySelector('[data-copy-screen]').click();set('screeningHigh','125');set('dailyValueMn','0');
    check(!$('f_watchlistReason')&&!$('f_sectorComparison'),'retired-screening-fields');
    check($('screenMetrics74').textContent.includes('-20%')&&$('screenMetrics74').textContent.includes('Outside'),'screening-fall-and-boundary');
    set('signalRsi','29');saveEdit();
    check(!editing&&root.querySelectorAll('.checks74 [data-state=yes]').length===2,'screening-cutoffs');
    const s=current();
    check(applyMarketQuote(s,{quotes:{'NSE:DEMO':{date:'2025-01-03',capCr:4500,close:110}}},true)&&
      s.screeningPrice==='100'&&s.screeningDate==='2025-01-02'&&s.screeningCapCr==='6001'&&s.signalDate==='2025-01-02'&&s.price==='110','independent-screening');
    check(!/Selective results|Private comparison/.test(root.textContent),'retired-screening-read');
    goto(1);edit(0);
    check(!$('f_complianceDelay')&&!$('main').textContent.includes('routine compliance delays'),'retired-minor-risk');
    $('editorCancel').click();edit(1);
    check($('detail_reasonYes2').hidden,'conditional-reason');
    $('main').querySelector('[data-key=reasonYes2][value=Yes]').click();
    check(!$('detail_reasonYes2').hidden,'selected-reason');
    check(!$('f_horizon2')&&!$('f_reasonDirection2')&&!$('f_reasonSeverity2'),'retired-reason-fields');
    set('reasonNotes2','Commodity evidence');check(!$('f_reasonDate2')&&!$('f_reasonSource2'),'decline-evidence-only');saveEdit();
    check(root.querySelectorAll('.reasons74 details').length===1&&!root.querySelector('.evidence74 a')&&root.querySelector('.evidence74').textContent.includes('Commodity evidence'),'reason-evidence');
    check(!root.querySelector('[data-array=commodities],.minor74,.labels74')&&
      !/Private mineral|Private compliance|Commodity price tracking/.test(root.textContent)&&
      root.querySelector('.reason74').textContent.trim()==='Commodity cost impact','decline-list-only');
    const arraySet=(key,x)=>enter($('main').querySelector('.scope-target [data-field="'+key+'"]'),x);
    check(!Tracking7.risk(current())&&Tracking7.riskFlags(current())==='None recorded'&&
      Tracking7.risk({...current(),majorDebt:'Yes'})===riskChecks[0][1],'legacy-reason-not-a-risk-flag');
    goto(2);
    check(!root.querySelector('[data-disclosure-key$=":scrap"]').open,'scrap-starts-collapsed');
    const confirmOriginal=window.confirm;
    edit(0);set('manualBase','150');window.confirm=()=>false;saveEdit();
    check(editing&&!current().valuationHistory,'declined-change');
    $('editorCancel').click();check(current().manualBase==='125'&&!current().valuationHistory,'valuation-cancel');
    edit(0);set('manualBase','150');check(!$('f_valuationRevisionReason'),'valuation-review-retired');window.confirm=()=>true;saveEdit();
    window.confirm=confirmOriginal;
    check(!editing&&current().valuationHistory?.length===1&&current().valuationHistory[0].fairValue===125&&
      root.querySelector('.facts74').textContent.includes('+20%'),'confirmed-revision');
    const historyRows=Values7.rows(current());
    check(historyRows[0].date==='2025-01-01'&&historyRows[0].reason==='First model'&&
      historyRows[1].date===today()&&!historyRows[1].reason&&current().modelDate==='2025-01-01','new confirmation preserves old valuation date and reason');
    check(root.querySelector('.scenarios74').textContent.includes('+36.4%')&&pct(valuation(current()).mos)==='26.7%','scenario-denominators');
    check(Stages7.scenarios({...current(),bearValue:'0'}).includes('-100%')&&
      !Stages7.scenarios({...current(),bearValue:''}).includes('-100%'),'explicit-zero-vs-missing');
    const k=kpiRow({period:'2025-06',name:'Margin',direction:'Higher',v4:'10',v5:'12',unit:'%'});
    check(kpiStats(k).q==='+2 pp'&&kpiStats(k).y==='—'&&kpiTrend({...k,direction:'Context dependent'})==='—','gap-and-context');
    const range={...k,direction:'Target range',targetMin:'12',targetMax:'13'};
    check(kpiTrend(range)==='Improving'&&kpiTrend({...range,v5:'17'})==='Deteriorating'&&
      kpiTrend({...range,v4:'13'})==='Flat'&&kpiTrend({...range,targetMin:''})==='—','target-distances');
    current().kpis[0].primary='Yes';current().kpis.push(k);
    goto(3);root.querySelector('[data-kpi-pick="1"]').click();root.querySelector('[data-read-action="edit-record"]').click();
    arraySet('primary','Yes');arraySet('managementTarget','14%');check(!$('main').querySelector('[data-field=targetPeriod],[data-field=kpiSource]'),'simple-kpi-editor');saveEdit();
    check(!editing&&current().kpis.filter(r=>r.primary==='Yes').length===1&&leadingKpi7(current()).name==='Margin'&&
      root.querySelector('.kpis74').textContent.includes('2 of 6 quarters available')&&root.querySelectorAll('.trend-dot').length===2,'primary-kpi-partial');
    goto(6);check(root.querySelector('.evidence75').textContent.includes('2 of 2 improving'),'earnings-summary');
    check(!root.querySelector('.evidence75').textContent.includes('Problem direction'),'retired-direction-summary');
    const owner=current(),hidden=publicResearch(owner);
    check(!hidden.screeningDate&&!hidden.reasonDate2&&!hidden.kpis[1].managementTarget&&!hidden.valuationHistory,'private-extra-fields');
    const shared=publicResearch({...owner,shareStageDetails:true,reasonNotes1:'Hidden cause',reasonSeverity1:'High'});
    const read=validateResearch(shared,0);
    check(read.screeningPrice==='100'&&read.previousFairValue==='125'&&!read.reasonDate2&&!read.reasonSource2&&
      leadingKpi7(read).managementTarget==='14%'&&!shared.reasonSeverity1&&!shared.reasonNotes1&&
      !['sectorComparison','watchlistReason','complianceDelay','horizon2','reasonSeverity2','reasonDirection2','commodities'].some(k=>Object.hasOwn(shared,k))&&
      !/PRIVATE RATING|Private mineral|valuationHistory|shareStageDetails/.test(JSON.stringify(shared)),'shared-stage-details');
    const sealed=await makeVault(state,'Test',key,b64(salt));
    const restored=validatedLibrary((await unlockWithKey(sealed,key,'Test')).backup).stocks[0];
    check(restored.valuationQuote.confirmedOn===today()&&restored.valuationHistory[0].fairValue===125&&restored.screeningPrice==='100'&&
      restored.watchlistReason==='Selective results'&&restored.sectorComparison==='Private comparison'&&
      restored.complianceDelay==='Private compliance'&&restored.horizon2==='Temporary'&&
      restored.reasonDate2==='2025-01-03'&&restored.reasonSource2==='https://example.org/source'&&restored.reasonSeverity2==='High'&&restored.reasonDirection2==='Worsening'&&
      restored.commodities[0].qHistory4==='80'&&leadingKpi7(restored).name==='Margin','v7-encrypted-restore');
    state=previous;
  }
  phase='explicit-review';
  {
    const previous=state;
    const test=fullStudy({id:'reviews-test',company:'Example Precision Components and Energy Systems Limited',ticker:'EXAM',cap:'10000',
      modelDate:'2025-01-02',asOf:'2025-01-02',price:'100',bearValue:'90',bullValue:'140',thesisAssessment:'Only the owner sees this'});
    state=validatedLibrary({...previous,stocks:[test],selected:test.id});
    openCompany(test.id);
    const s=current();
    s.researchReviews=[{date:'2025-01-05',thesis:{},risks:[],events:[],milestones:[],kpis:[],guidance:[]}];
    s.approvedReview={previousDate:'2025-01-05',currentDate:'2025-03-02',
      rows:[{parameter:'Recovery status',previous:'Early recovery',current:'Recovery confirmed',change:'Updated'}]};
    check(!$('main').querySelector('.snap-revision,[data-review76]')&&!$('review76'),'retired-review-UI');
    const first=JSON.stringify(s.researchReviews[0]);
    applyMarketQuote(s,{quotes:{'NSE:EXAM':{date:'2025-01-06',close:101,capCr:10100}}},true);
    save();check(s.researchReviews.length===1,'no review on price update or save');
    s.valuationHistory=[{modelDate:'2025-01-02',fairValue:125,bearValue:90,bullValue:140,price:100,asOf:'2025-01-02'}];
    s.modelDate='2025-03-01';s.manualBase='75';s.bearValue='';s.bullValue='85';
    s.catalysts.push({eventCategory:'Bonus',eventDate:'2025-01-08',actionExDate:'2025-02-01',sharesBefore:'1',sharesAfter:'2',name:'Bonus shares',notes:'Issued'});
    s.finalRecovery='Early Recovery';s.thesisAssessment='Private assessment';s.kpis[0].v5='0';
    const values=Values7.rows(s);
    check(values[0].series.join()==='45,62.5,70,50'&&values[1].series[0]===null&&
      values[1].series[3]===null&&Math.abs(values[1].change-20)<1e-6,'split basis and gaps');
    check(Values7.factor({catalysts:[{eventCategory:'Stock split'}]},'2025-01-02','2025-01-03')===null,'missing basis');
    check(JSON.stringify(s.researchReviews[0])===first,'snapshot immutable');
    const snap=createPublicSnapshot(state,new Set(),{0:'Published'});
    check(!/reviewComparison|Private assessment|Only the owner|researchReviews|sharesBefore|valuationHistory|approvedReview/.test(JSON.stringify(snap)),'legacy comparison is private');
    snap.details[0].reviewComparison=structuredClone(s.approvedReview);
    check(validatePublicData(snap).details.length===1,'legacy review readable');
    const invalid=structuredClone(snap.details[0]);invalid.reviewComparison.rows[0].privateNotes='x';
    let denied=false;try{validateResearch(invalid,0)}catch{denied=true}
    check(denied,'reject extra public fields');
    const sealed=await makeVault(state,'Test',key,b64(salt));
    const copy=validatedLibrary((await unlockWithKey(sealed,key,'Test')).backup).stocks[0];
    check(copy.researchReviews.length===1&&copy.approvedReview.rows.length===1,'encrypted legacy review restore');
    goto(2);const graph=$('readview').querySelector('.vchart76');
    check(graph&&graph.querySelectorAll('[data-val76]').length===2,'valuation chart');
    graph.querySelector('[data-val76]').click();check(graph.querySelector('output').textContent.includes('62.50'),'inspect chart');
    noOverflow('valuation-history');
    state=previous;
  }
  phase='monitoring';
  {
    const previous=state,fixture=fullStudy({id:'track-demo',company:'Test Equipment',ticker:'TST',cap:'6200',
      recoveryAssessment:'Early recovery',stockCycle:{pricePhase:'Up'}});
    state=validatedLibrary({...previous,stocks:[fixture],selected:fixture.id});
    const root=$('readview'),T=Tracking7;
    const open=selector=>{
      const btn=root.querySelector(selector);check(btn,'missing '+selector);
      if(btn.closest('details'))btn.closest('details').open=true;
      btn.click();check(editing,'open '+selector);
    };
    const fill=values=>{
      for(const [k,v] of Object.entries(values)){
        const el=$('main').querySelector('[data-field="'+k+'"],[data-key="'+k+'"]');
        check(el,'missing control '+k);el.value=v;
        el.dispatchEvent(new Event('input',{bubbles:true}));check(el.value===v,'set '+k);
      }
      check($('editorBody').scrollWidth<=$('editorBody').clientWidth+1,'monitor editor width');
    };
    const apply=values=>{fill(values);$('editorSave').click();check(!editing,'apply '+$('editorTitle').textContent)};
    check(T.period('FY26-27').start==='2026-04-01'&&T.period('Q4 FY28').end==='2028-03-31'&&
      T.period('Feb 2028').end==='2028-02-29'&&!T.period('after clearance'),'periods');
    const groups=T.timeline({upcoming:['2025-01-31','2025-02-01','2025-04-02','After approval','2024-12-31','2024-12-01']
      .map((expectedPeriod,i)=>({expectedPeriod,status:i===5?'Achieved':'Upcoming'}))},'2025-01-01');
    check(groups.map(x=>x.group).join()==='0,1,2,3,4,5','timeline groups');
    const guidance=[{targetType:'Range',targetValue:'10',targetHigh:'14',actualValue:'12'},
      {outcome:'Delayed'},{outcome:'Partially achieved'},{targetType:'Numeric',targetValue:'9',targetRule:'At most',actualValue:'11'},
      {outcome:'Unavailable'},{outcome:'Achieved',guidancePeriod:'FY29'},{},{targetType:'Qualitative',outcome:'Achieved',guidancePeriod:''}];
    const stats=T.deliveryStats({monitors:guidance.map(r=>({type:'Management guidance',guidancePeriod:'FY24',...r}))},'2025-01-01');
    check(stats.rate===25&&stats.total===4&&stats.counts['Not yet due']===1&&stats.counts['Awaiting review']===1&&
      T.deliveryStats({monitors:[]}).rate===null,'eligible delivery');
    goto(6);
    const onlyDescription=()=>check($('main').querySelectorAll('input,select,textarea').length===1&&
      $('main').querySelector('label').textContent.includes('Description'),'description-only');
    open('[data-array="thesisItems"]');onlyDescription();apply({description:'Improve volumes'});
    open('[data-array="upcoming"]');onlyDescription();apply({name:'Line commissioning'});
    const modify='[data-read-action="edit-record"][data-array="upcoming"]';
    open(modify);fill({name:'Discard edits'});$('editorCancel').click();
    check(current().catalysts.length===1&&current().upcoming[0].name==='Line commissioning','cancel milestone');
    const s=current(),c=s.upcoming[0];
    // Pre-existing linked events stay linked when their catalyst description changes.
    Object.assign(c,{expectedPeriod:'FY25',status:'Achieved',relatedEventId:'event-1',achievedEventId:'event-1',
      trackingHistory:[{prior:{expectedPeriod:'Q2 FY25'},savedOn:'2025-01-01'}]});
    const e={name:'Line commissioning',eventCategory:'Expansion',eventId:'event-1',relatedCatalystId:c.catalystId,
      eventDate:'2025-03-12',materiality:'High',thesisImpact:'Strengthened',notes:'Commissioned in phases',generatedEvent:true};
    s.catalysts.push(e);render();
    open(modify);onlyDescription();apply({name:'New line'});
    check(s.catalysts.length===2&&c.catalystId===e.relatedCatalystId&&c.relatedEventId===e.eventId&&
      c.trackingHistory.length===1&&c.expectedPeriod==='FY25'&&e.notes==='Commissioned in phases','preserved links and history');
    goto(5);
    open('[data-type="Management guidance"]');
    check($('main').querySelectorAll('[data-field]').length===3,'simple guidance editor');
    apply({item:'Output',revisedGuidance:'Ship 100',guidancePeriod:'FY24'});
    check(root.querySelectorAll('.guidance-table7 thead th').length===3&&
      root.querySelector('.guidance-table7').textContent.includes('Ship 100')&&!root.querySelector('.thesis75,.outlook75'),'guidance only');
    const statement=s.monitors.find(r=>r.type==='Management guidance');
    Object.assign(statement,{targetType:'Numeric',targetRule:'At least',targetValue:'100',actualValue:'110',targetUnit:'units'});
    open('.guidance-table7 [data-read-action="edit-record"]');
    apply({revisedGuidance:'Ship 105'});
    check(statement.actualValue==='110'&&statement.revisedGuidance==='Ship 105'&&T.deliveryStats(s).rate===100,'old guidance intact');
    goto(4);check(root.textContent.includes('Line commissioning'),'linked event visible');
    open('[data-read-action="edit-record"][data-index="1"]');
    apply({filingDate:'2025-03-13',eventImpact:'Positive'});
    check(e.eventDate==='2025-03-12'&&e.materiality==='High'&&e.thesisImpact==='Strengthened'&&
      e.relatedCatalystId===c.catalystId&&c.relatedEventId===e.eventId,'legacy details and links preserved on edit');
    check(root.textContent.includes('Filed 13 Mar 2025')&&!/Strengthened|12 Mar 2025|Related catalyst|Materiality|Thesis impact/.test(root.textContent),'filing date first');
    open('[data-read-action="add-array"][data-array="catalysts"]');
    check(!$('main').querySelector('[data-field=confidence],[data-field=confirm]')&&!$('main').textContent.includes('Filing details'),'retired filing details');
    apply({name:'Confirmed order',eventCategory:'Major order wins',filingDate:'2025-01-01',notes:'Order placed',
      orderValue:'300',executionYears:'2.25',orderMargin:'16'});
    check(root.textContent.includes('21.33'),'annual order contribution');
    goto(0);open('[data-type="Quarterly earnings"]');
    apply({revenueYoY:'25',operatingProfitYoY:'28',operatingMargin:'18',netProfitYoY:'20',cashFlowDirection:'Stable',debtMovement:'Decreasing'});
    check(s.catalystAvailability['Quarterly earnings']==='Available'&&root.querySelector('.quarter75 .fold75'),'earnings saved in screening');
    goto(6);check(!root.querySelector('.quarter75')&&root.querySelector('.recovery43'),'recovery in seven');
    open('[data-section="status"]');apply({finalRecovery:'Not Assessed'});
    check(Investor.statusKey(s)==='unknown'&&s.recoveryAssessment==='Early recovery','manual override');
    open('[data-section="status"]');apply({finalRecovery:'Expansion'});
    check(!root.querySelector('[data-section="investment"],.watch75')&&!/Investment thesis|What to monitor next/i.test(root.innerText),'retired-thesis-and-monitor');
    Object.assign(s,{originalThesis:'Private thesis',thesisStatus:'Intact',reviewDate:'2028-01-02'});
    open('[data-array="macroDrivers"]');apply({name:'Input costs',expectedImpact:'Strong headwind',direction:'Rising'});
    check(root.querySelector('.evidence75').textContent.includes('1 positive')&&Investor.statusKey(s)==='expansion','recovery evidence');
    const privateCopy=publicResearch(s);
    check(!/Commissioned|Private thesis|finalRecovery|trackingHistory|macroDrivers|upcoming|thesisItems|actualValue/.test(JSON.stringify(privateCopy)),'monitoring consent');
    const openItem=publicResearch({...s,shareMonitoring:true,upcoming:[{name:'Future project',priority:'High',source:'Private URL',expectedPeriod:'FY30'}]}).upcoming[0];
    check(openItem.name==='Future project'&&!openItem.priority&&!openItem.source&&!openItem.expectedPeriod,'description only in new guest exports');
    const exported=publicResearch({...s,shareMonitoring:true}),guest=validateResearch(exported,0);
    check(!['materiality','eventDate','relatedCatalystId','thesisImpact'].some(k=>Object.hasOwn(exported.catalysts[1],k))&&
      exported.catalysts[1].filingDate==='2025-03-13','retired event metadata stays private');
    check(!/Private thesis|actualValue|targetRule/.test(JSON.stringify(exported)),'old retired fields withheld');
    check(guest.finalRecovery==='Expansion'&&!Object.hasOwn(exported,'upcoming')&&guest.upcoming.length===0&&guest.thesisItems[0].description==='Improve volumes'&&
      !/trackingHistory|generatedEvent|achievedEventId|shareMonitoring/.test(JSON.stringify(exported)),'guest monitoring');
    const sealed=await makeVault(state,'Test',key,b64(salt));
    const copy=validatedLibrary((await unlockWithKey(sealed,key,'Test')).backup).stocks[0];
    check(copy.catalysts[1].eventDate==='2025-03-12'&&copy.catalysts[1].materiality==='High'&&copy.catalysts[1].thesisImpact==='Strengthened'&&
      copy.catalysts[1].relatedCatalystId===copy.upcoming[0].catalystId,'legacy event attributes encrypted restore');
    check(copy.originalThesis==='Private thesis'&&copy.monitors.some(r=>r.actualValue==='110'),'old guidance restored');
    check(copy.upcoming[0].trackingHistory.length===1&&copy.catalysts[1].eventId===e.eventId&&copy.macroDrivers[0].name==='Input costs','monitor encrypted restore');
    goto(6);open(modify);
    const priorConfirm=window.confirm;
    const remove=$('main').querySelector('[data-remove7]');
    check(remove?.textContent==='Remove'&&!$('main').textContent.includes('Archive record'),'remove label');
    window.confirm=()=>false;remove.click();check(editing&&s.upcoming.length===1,'cancel remove');
    window.confirm=()=>true;remove.click();window.confirm=priorConfirm;
    check(!editing&&!s.upcoming.length&&s.catalysts.includes(e)&&!e.relatedCatalystId&&!s.trackingArchive?.length,'remove one and unlink');
    state=previous;
  }
  phase='rerating-thesis';
  goto(2);
  const thesisDisclosure=()=>$('readview').querySelector('[data-disclosure-key$=":rerating"]');
  check(!thesisDisclosure()&&!$('readview').textContent.includes(sample.reratingCatalyst),'thesis-left-valuation');
  const scrapPanel=$('readview').querySelector('[data-disclosure-key$=":scrap"]');
  check(scrapPanel&&scrapPanel.querySelector('.scrap-table'),'valuation-keeps-scrap');
  scrapPanel.open=true;
  scrapPanel.querySelector('[data-read-action="edit-section"]').click();
  check(editing&&$('main').querySelector('.scope-target .scrap-table'),'scrap-editor');
  $('editorCancel').click();
  const completeTimeline={...old,catalystAvailability:{...old.catalystAvailability,'Management guidance':'Not Available'}};
  const noThesis=completion({...completeTimeline,reratingCatalyst:'  '});
  check(noThesis[2]&&noThesis[5]&&!noThesis[6]&&completion(completeTimeline)[6],'thesis-required-in-seven');
  const openThesis=()=>{
    overviewOpen31();
    const button=$('main').querySelector('.snap-catalysts [data-open-thesis]');
    check(visible(button),'thesis-shortcut');
    button.click();
    check(step===6&&document.activeElement===thesisDisclosure(),'thesis-focus');
  };
  const editThesis=value=>{
    thesisDisclosure().querySelector('[data-read-action="edit-section"]').click();
    const field=$('main').querySelector('.scope-target [data-key="reratingCatalyst"]');
    check(editing&&visible(field),'thesis-editor');
    field.value=value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  };
  openThesis();
  check(thesisDisclosure().textContent.includes(sample.reratingCatalyst),'existing-thesis-in-seven');
  editThesis('Cancelled catalyst');
  $('editorCancel').click();
  check(!ownerDirty()&&current().reratingCatalyst===sample.reratingCatalyst,'cancel-thesis');
  const newThesis='01. Improve <test> margins\n02. Recover demand & volumes';
  editThesis(newThesis);$('editorSave').click();
  overviewOpen31();
  const points=$('main').querySelectorAll('.snap-points li');
  check(points.length===2&&points[0].querySelector('span').textContent==='01.'&&points[0].textContent.includes('<test>')&&!points[0].querySelector('test'),'numbered-safe-thesis');
  check(publicResearch(current()).reratingCatalyst===newThesis,'shared-thesis-text');
  check([...$('main').querySelectorAll('.snap-grid dd')].slice(0,4).every(el=>el.textContent==='Not assessed')&&!$('main').querySelector('.snap-diagram .is-selected'),'blank-overview-cycle');
  noOverflow('thesis-overview');
  openThesis();
  editThesis(sample.reratingCatalyst);$('editorSave').click();
  check(!ownerDirty(),'thesis-round-trip');
  phase='event-log';
  goto(4);
  check(!$('readview').textContent.includes(sample.reratingCatalyst),'no-thesis-in-event-log');
  const row=$('readview').querySelector('[data-event-record="0"]');
  row.querySelector('summary').click();
  check(row.querySelector('summary').textContent.includes('New facility')&&row.innerText.includes('Phase one'),'event-content');
  const focused=row.querySelector('summary');
  focused.focus();const position=scrollY;
  refreshReading41();window.dispatchEvent(new Event('focus'));
  check(focused.isConnected&&document.activeElement===focused&&row.open&&Math.abs(position-scrollY)<2,'reading-position');
  check(!ownerDirty(),'navigation');
  const addCatalyst=()=>$('readview').querySelector('.company-events [data-read-action="add-array"][data-array="catalysts"]');
  const filings=()=>$('readview').querySelector('.company-events [data-event-record]');
  check(visible(addCatalyst())&&row.querySelector('[data-read-action=edit-record]')&&!row.querySelector('select,input'),'company-actions-only');
  addCatalyst().click();
  check(editing&&current().catalysts.length===2,'new-catalyst');
  $('editorCancel').click();
  check(!editing&&!ownerDirty()&&current().catalysts.length===1&&document.activeElement===addCatalyst(),'cancel-new-catalyst');
  filings().open=true;
  filings().querySelector('[data-read-action="edit-record"]').click();
  check(editing&&$('main').querySelector('[data-array="catalysts"][data-field="name"]').value==='New facility','event-editor');
  $('editorCancel').click();
  check(!editing&&!ownerDirty()&&filings().open&&document.activeElement===filings().querySelector('button'),'event-cancel');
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
  check(!$('checkHosted4')&&$('ownerState4').textContent.includes('verified'),'local-only-verification');
  phase='completed-preview';
  {
    const ownerCopy=JSON.stringify(state),original=state;
    publishGuestData();
    check($('selectAllStudies').disabled&&$('clearStudies').disabled,'empty-selection-controls');
    check($('cycleSharePreview').disabled&&!$('cycleCompanies').querySelector('[data-mode]')&&
      $('cycleCompanies').textContent.includes('No studies are ready'),'empty-preview');
    $('cycleShareCancel').click();
    const item=(ticker,extra={})=>fullStudy({company:'Company '+ticker,ticker,...extra});
    const ready=item('READY',{stockCycle:{pricePhase:'Up'},cycleHistory:[{date:'2025-01-01',pricePhase:'Down'}]});
    const unfinished={...item('PARTIAL'),reratingCatalyst:'',publishMode:'Published'};
    const privateOnly={...item('QUOTES'),cap:'9301',beforeOwnerQuote:{price:'',asOf:'',cap:''}};
    const other=item('OTHER',{approvedReview:{previousDate:'2024-01-01',currentDate:'2024-02-01',
      rows:[{parameter:'Recovery status',previous:'Early recovery',current:'Recovery confirmed',change:'Updated'}]}});
    const mixed=[unfinished,ready,item('DRAFT',{publishMode:'Draft'}),privateOnly,
      item('ARCHIVE',{publishMode:'Archived'}),other,item('PROFILE',{publishMode:'Under research'})];
    state={...state,stocks:mixed,selected:unfinished.id};
    render();
    const prior=JSON.stringify(state);
    // Missing any one of the seven stages keeps the entire study out of the file.
    for(const [i,gap] of [{signalDate:''},{majorDebt:''},{method:''},{kpis:[]},{catalysts:[]},
      {catalystAvailability:{...ready.catalystAvailability,'Management guidance':''}},{reratingCatalyst:''}].entries()){
      const partial={...ready,...gap,publishMode:'Published'};
      check(completion(partial,true).filter(Boolean).length===6&&!completion(partial,true)[i],'missing-stage-'+i);
      const pack=createPublicSnapshot({stocks:[partial]},new Set([partial.id]));
      check(!pack.watchlist.length&&!pack.details.length,'omit-stage-'+i);
    }
    const snapshot=createPublicSnapshot(state);
    check(snapshot.watchlist.map(r=>r.ticker).join()==='READY,OTHER'&&snapshot.details.every((d,i)=>d.ticker===snapshot.watchlist[i].ticker),'mixed-complete-stocks');
    const old=structuredClone(snapshot);
    old.watchlist.splice(1,0,{...snapshot.watchlist[0],company:unfinished.company,ticker:unfinished.ticker,progress:7});
    old.details.splice(1,0,publicResearch(unfinished));
    old.watchlist.push({...snapshot.watchlist[1],progress:7});
    old.details.push({...old.details[2],coverage:'Under research'});
    const filtered=validatePublicData(old);
    check(filtered.watchlist.map(r=>r.ticker).join()==='READY,OTHER'&&filtered.details[1].ticker==='OTHER'&&filtered.details.length===2,'legacy-snapshot-rechecked');
    const versionOne={...old,format:'panapetty-vftc-public-v1'};
    delete versionOne.details;versionOne.watchlist[1].progress=6;versionOne.watchlist[3].progress=0;
    check(validatePublicData(versionOne).watchlist.length===2,'legacy-summary-cutoff');
    $('publish').click();
    check($('cycleSharing').open&&$('previewCount').textContent.includes('2 selected · 3 kept private · 2 incomplete')&&
       !$('cycleCompanies').textContent.includes('PARTIAL')&&!$('cycleCompanies').textContent.includes('QUOTES'),'only-ready-preview-choices');
    check(!$('cycleCompanies').textContent.includes('Approved review changes'),'retired comparison absent in sharing dialog');
    const second=$('cycleCompanies').querySelector('[data-mode="5"]');
    selectWatch(second,'Draft');
    check($('previewCount').textContent.includes('1 selected · 4 kept private · 2 incomplete'),'manual-exclusion');
    const cycle=$('cycleCompanies').querySelector('[data-share-cycle]');
    check(!$('cycleCompanies').querySelector('[data-share-history]'),'no-prior-assessment-option');
    check(!cycle.checked&&!$('selectAllStudies').disabled,'manual-cycle-permission');
    cycle.click();
    $('selectAllStudies').click();
    check(second.value==='Published'&&cycle.checked&&$('selectAllStudies').disabled,'add-missing-only');
    $('clearStudies').click();
    check($('cycleSharePreview').disabled&&$('clearStudies').disabled&&!$('selectAllStudies').disabled&&
      !cycle.checked&&cycle.disabled,'clear-studies-and-permissions');
    $('selectAllStudies').click();
    check($('previewCount').textContent==='2 selected · 3 kept private · 2 incomplete'&&
      !$('cycleCompanies').querySelector('input:checked')&&!$('cycleSharePreview').disabled,'all-eligible-only');
    check($('cycleSharing').scrollWidth<=$('cycleSharing').clientWidth+1,'selection-controls-fit');
    $('cycleSharePreview').click();
    check(!!previewSession&&view==='public'&&watchOrder()==='1,0','preview');
    const file=JSON.parse(previewSession.raw);
    check(file.watchlist.every(r=>r.progress===7)&&file.details.map(d=>d.ticker).join()==='READY,OTHER'&&
      !/PARTIAL|DRAFT|ARCHIVE|QUOTES|PROFILE|stockCycle/.test(previewSession.raw),'no-hidden-details');
    check(document.activeElement===$('previewExit'),'focus-preview');
    for(const box of document.querySelectorAll('[data-compare]'))box.click();
    document.querySelector('[data-columns="cycle"]').click();
    check(!document.querySelector('#savedReader')&&visible(document.querySelector('.v5-cycle'))&&
      readerSelection.size===2&&!$('compareStudies').disabled,'preview-reader-controls');
    $('compareStudies').click();
    check($('readerDialog').open&&$('readerDialog').querySelectorAll('article').length===2,'preview-comparison');
    $('readerDialog').close();
    selectWatch(document.querySelector('[data-reader-filter="pricePhase"]'),'Up');
    document.querySelector('[data-columns="valuation"]').click();
    check(!watchOrder()&&readerFilters.pricePhase==='Up','preview-filter-preserved');
    $('clear4').click();
    openPublished(1);
    check(current().ticker==='OTHER'&&!canManage(),'filtered-preview-routing');
    closeGuestPreview();
    check(!previewSession&&current().ticker==='PARTIAL'&&JSON.stringify(state)===prior,'preview-return');
    check(!readerSelection.size&&!Object.keys(readerFilters).length,'preview-reader-isolation');
    // A study with only private thesis entries needs per-preview consent.
    const privatePlan=item('MILE',{thesisItems:[{description:'Explicit idea'}],upcoming:[{name:'Open a unit'}]});
    privatePlan.reratingCatalyst='';
    state.stocks.push(privatePlan);
    $('publish').click();
    const choice=$('cycleCompanies').querySelector('[data-mode="7"]');
    check(choice?.value==='Draft','private-thesis-default');
    selectWatch(choice,'Published');
    check($('cycleSharePreview').disabled,'approval-required');
    choice.closest('.v5-choice').querySelector('[data-share-extra="shareMonitoring"]').click();
    $('cycleSharePreview').click();
    check(previewSession?.raw.includes('Explicit idea')&&previewSession.raw.includes('Open a unit'),'approved-catalyst-preview');
    closeGuestPreview();
    check(!privatePlan.shareMonitoring&&!JSON.stringify(createPublicSnapshot(state)).includes('Explicit idea'),'consent-is-ephemeral');
    state.stocks.pop();
    const oldPublic=publicData;
    publicData=validatePublicData(snapshot);
    ready.publishMode='Under review';
    ready.reratingCatalyst='Unapproved change';
    $('publish').click();
    const pick=$('cycleCompanies').querySelector('[data-mode="1"]');
    const consent=$('cycleCompanies').querySelector('[data-share-cycle]');
    check(pick.value==='Under review'&&consent.disabled,'previous-version-has-no-cycle');
    selectWatch(pick,'Published');consent.click();
    check(consent.checked,'new-version-consent');
    selectWatch(pick,'Under review');
    check(!consent.checked&&consent.disabled,'version-consent-reset');
    const existing=$('cycleCompanies').querySelector('[data-mode="5"]');
    check(existing.value==='Published','new-version-default');
    selectWatch(existing,'Under review');
    $('clearStudies').click();$('selectAllStudies').click();
    check(pick.value==='Under review'&&existing.value==='Under review','retain-previous-on-select-all');
    $('cycleSharePreview').click();
    check(!/Unapproved change|stockCycle|cycleHistory/.test(previewSession.raw),'previous-only');
    closeGuestPreview();
    publicData=oldPublic;
    state=original;render();
    check(current().company==='Example Revised'&&JSON.stringify(state)===ownerCopy,'owner-studies-kept');
  }
  phase='company-events';
  {
    const example=normalize({...sample,id:'events-example',catalysts:[],monitors:[],
      catalystAvailability:{'Major order wins':'Available','Credit Rating':'Available'}});
    state=validatedLibrary({stocks:[example],selected:example.id});
    ownerBaseline=research4();
    openCompany(example.id);goto(4);
    const eventRows=()=>[...$('readview').querySelectorAll('.event31 [data-event-type31]')];
    check(visible(addCatalyst())&&!filings()&&!eventRows().length&&visible($('readview').querySelector('.event-empty31')),'empty-events');
    const log=$('readview').querySelector('.company-events');
    check(log.querySelectorAll('button').length===1&&addCatalyst().textContent==='+ Add event'&&
      !log.querySelector('[data-availability]')&&!log.textContent.includes('Event coverage'),'one event entry point');
    check(!completion(current())[4],'no events incomplete');
    const checkEventEditor=label=>{
      const form=$('main').querySelector('.scope-target');
      check(editing&&form&&form.querySelector('[data-field=filingDate]')&&
        !form.querySelector('[data-field=importance],[data-field=eventDate],[data-field=creditEventDate],[data-field=materiality],[data-field=thesisImpact],[data-field=relatedCatalystId]')&&
        !/Event importance|Event date|Materiality|Thesis impact|Related catalyst ID/i.test(form.textContent),label);
    };
    const addFiling=(name,date)=>{
      addCatalyst().click();
      checkEventEditor('no-filing-importance-field');
      for(const [field,value] of Object.entries({name,filingDate:date,eventCategory:'Other material events',notes:'Details <test>'})){
        const el=$('main').querySelector('.scope-target [data-field="'+field+'"]');
        el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));
      }
      $('editorSave').click();
    };
    addCatalyst().click();
    const picker=$('main').querySelector('.scope-target [data-field=eventCategory]');
    check(['Major order wins','Credit rating','Promoter action'].every(k=>[...picker.options].some(o=>o.value===k)),'preserve event categories');
    $('editorCancel').click();
    check(!current().catalysts.length&&!ownerDirty(),'cancel add event');
    addFiling('Earlier filing','2025-03-01');
    check(completion(current())[4]&&completion(validateResearch(publicResearch(current()),0),true)[4],'no hidden coverage gate');
    const clean=fullStudy({company:'Fixture',ticker:'EVENT',cap:'12000',catalysts:structuredClone(current().catalysts)});
    for(const k of stageMonitorNames[4])delete clean.catalystAvailability[k];
    check(publicStudyComplete(clean)&&createPublicSnapshot({stocks:[clean]}).details.length===1,'seven stages without event coverage choices');
    for(const k of ['filingDate','notes','eventCategory']){
      const partial=structuredClone(clean);
      partial.catalysts[0][k]='';
      check(!completion(partial)[4]&&!publicStudyComplete(partial),'incomplete event '+k);
    }
    check(ownerDirty()&&eventRows().length===1&&document.activeElement===addCatalyst(),'apply-first-catalyst');
    addFiling('Later filing','2025-07-01');
    current().catalysts[1].importance='Material';
    current().monitors.push({type:'Major order wins',orderDate:'2025-06-20',item:'Order',importance:'Routine'},
      {type:'Promoter Action',promoterName:'Example promoter'},
      {type:'Credit Rating',creditEventDate:'2025-04-01',creditAgency:'Example agency',importance:'Material'});
    render();
    const rows=eventRows();
    check(!/Latest material event|· Material|· Routine/.test($('readview').innerText),'no-importance-in-log');
    check(rows.map(e=>e.dataset.eventType31).join('|')==='Filing|Major order wins|Credit Rating|Filing|Promoter Action'&&
      rows.every(visible)&&rows[4].innerText.includes('Undated'),'show-all-events-newest-first');
    check(rows[0].innerText.includes('Later filing')&&rows[0].textContent.includes('Details <test>')&&!rows[0].querySelector('test'),'filing-text');
    filings().open=true;rows.forEach(e=>e.open=true);noOverflow(phase);
    filings().querySelector('button').click();
    check(editing&&$('main').querySelector('.scope-target [data-field="name"]').value==='Later filing','edit-sorted-filing');
    checkEventEditor('no-saved-catalyst-importance');
    $('editorCancel').click();
    for(const type of ['Major order wins','Credit Rating','Promoter Action']){
      const panel=$('readview').querySelector('[data-event-type31="'+type+'"]');
      panel.open=true;
      panel.querySelector('[data-read-action=edit-record]').click();
      checkEventEditor('legacy editor '+type);
      $('editorCancel').click();
    }
  }
  phase='closing-data';
  {
    await marketFetch;
    const previousFetch=window.fetch;
    const example=normalize({...sample,ticker:'EXA',price:'100',asOf:'2025-01-02',cap:'1000',manualBase:'125',
      marketQuote:{symbol:'NSE:EXA',date:'2025-01-02',source:'Example data',close:100,capCr:1000}});
    state=validatedLibrary({stocks:[example],selected:example.id});
    ownerBaseline=research4();
    openCompany(example.id);
    let attempts=0,response;
    window.fetch=(url,...args)=>{
      if(url!=='./market-data.json')return previousFetch(url,...args);
      attempts++;
      return Promise.resolve(response);
    };
    const simulate=async feed=>{
      response=feed?new Response(JSON.stringify(feed)):new Response('',{status:503});
      marketFeed=null;
      await refreshMarketData(true);
    };
    const info=()=>(view==='overview'?$('main'):$('readview')).querySelector('.market-info');
    const editPrices=()=>info().querySelector('[data-read-action="edit-market"]').click();
    await simulate({source:'Example data',quotes:{'NSE:EXA':{close:105,capCr:1100,date:'2025-01-03'}}});
    check(current().price==='105'&&current().cap==='1100'&&current().asOf==='2025-01-03','configured-quote');
    await simulate({source:'Example data',quotes:{'NSE:EXA':{close:109,date:'2025-01-04'}}});
    check(info().textContent.includes('Market cap is missing')&&current().price==='105'&&current().cap==='1100','missing-market-cap');
    await simulate({source:'Example data',quotes:{'NSE:EXA':{close:109,capCr:1111.25,date:'2025-01-01'}}});
    check(info().textContent.includes('newer than this quote')&&current().price==='105'&&current().cap==='1100','older-market-cap');
    await simulate({source:'Example data',quotes:{'BSE:123456':{close:108,capCr:2500,date:'2025-01-04'}}});
    check(info().textContent.includes('No matching quote')&&current().cap==='1100','unmatched-market-cap');
    await simulate(null);
    check(info().textContent.includes('unavailable')&&visible(info().querySelector('[data-market-refresh]')),'outage-retry');
    await simulate({quotes:{}});
    check(info().textContent.includes('No quotes')&&visible(info().querySelector('[data-market-refresh]')),'empty-quote-response');
    await simulate({quotes:{},source:'Public bulk distribution paused pending permissions review'});
    check(!info().querySelector('[data-market-refresh]')&&info().textContent.includes('paused'),'previous-pause-format');
    check(current().price==='105'&&current().cap==='1100','prices-retained');
    ownerBaseline=research4();
    await simulate({status:'paused',quotes:{'NSE:EXA':{close:999,capCr:9000,date:'2025-02-11'}}});
    const pausedRequests=attempts;
    await refreshMarketData(true);
    check(attempts===pausedRequests&&current().price==='105'&&current().cap==='1100'&&!ownerDirty(),'paused-no-update');
    check(info().textContent.includes('paused')&&!info().querySelector('[data-market-refresh]'),'paused-status');
    editPrices();
    check(editing&&document.activeElement===$('marketPrice')&&$('marketCap').value==='1100','edit-close');
    $('marketPrice').value='104';
    $('editorCancel').click();
    check(!ownerDirty()&&current().price==='105'&&current().marketQuote&&document.activeElement?.dataset.readAction==='edit-market','cancel-close');
    editPrices();
    $('marketPrice').value='0';$('editorSave').click();
    check(editing&&current().price==='105','bad-price');
    $('marketPrice').value='110.75';$('marketDate').value='';$('editorSave').click();
    check(editing&&current().price==='105','missing-closing-date');
    $('marketDate').value='2999-01-01';$('editorSave').click();
    check(editing&&current().asOf==='2025-01-03','future-closing-date');
    $('marketDate').value='2025-02-11';$('marketCap').value='1234.56';
    check($('editorBody').scrollWidth<=$('editorBody').clientWidth+1,'closing-editor-width');
    $('editorSave').click();
    check(!editing&&ownerDirty()&&!current().marketQuote&&current().price==='110.75'&&current().cap==='1234.56'&&current().asOf==='2025-02-11','apply-close');
    const sealed=await makeVault(state,'Test',key,b64(salt));
    const restored=(await unlockWithKey(sealed,key,'Test')).backup.stocks[0];
    check(restored.cap==='1234.56'&&restored.price==='110.75'&&restored.asOf==='2025-02-11','restored-close');
    goto(0);
    check($('f_cap').value==='1234.56'&&info().textContent.includes('paused'),'screening-cap');
    editPrices();$('marketCap').value='1350';$('editorSave').click();
    check($('f_cap').value==='1350'&&current().price==='110.75','cap-only');
    goto(2);
    check($('f_price').value==='110.75'&&$('f_asOf').value==='2025-02-11','valuation-close');
    editPrices();$('marketPrice').value='130';$('editorCancel').click();
    check(current().price==='110.75'&&current().cap==='1350'&&attempts===pausedRequests,'valuation-cancel');
    noOverflow('market-note');
    window.fetch=previousFetch;
  }
  phase='stock-cycle';
  // The pre-feature vault has no assessment, even with legacy trading and valuation fields.
  const oldStudy=normalize(fullStudy({...sample,ticker:'EXA',price:'100',asOf:'2026-01-02',method:'DCF',
    manualBase:'125',valuationLevelRating:'High',recoveryAssessment:'Await <two> quarters of evidence.',
    companyMacroActivity:'Freight rates',catalystAvailability:{'Quarterly earnings':'Available'},
    monitors:[{type:'Quarterly earnings',lastQuarter:'2025-12',revenueYoY:'20',operatingProfitYoY:'25'}]}));
  state=validatedLibrary({stocks:[oldStudy],selected:oldStudy.id});
  ownerBaseline=research4();
  const priorCompletion=completion(current()).join(),oldSnapshot=createPublicSnapshot(state);
  check(!Object.hasOwn(validatePublicData(oldSnapshot).details[0],'stockCycle'),'old-snapshot');
  const cyclePanel=()=>$('readview').querySelector('.cycle-card');
  const cycleDraft=(choices={})=>{
    cyclePanel().querySelector('[data-read-action="edit-cycle"]').click();
    check(editing&&$('main').querySelectorAll('[data-cycle-choice]').length===4,'four-cycle-fields');
    check(!$('main').querySelector('textarea,input'),'no-second-note');
    for(const [name,value] of Object.entries(choices)){
      const select=$('main').querySelector('[data-cycle-choice="'+name+'"]');
      select.value=value;
      check(select.value===value,'cycle-option-'+name);
      select.dispatchEvent(new Event('input',{bubbles:true}));
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    check($('editorBody').scrollWidth<=$('editorBody').clientWidth+1,'cycle-editor-width');
  };
  goto(6);
  const rv=$('readview'),visibleChoices=()=>[...cyclePanel().querySelectorAll('.cycle-choices dd')].map(el=>el.textContent);
  const emptyCard=document.createElement('div');
  emptyCard.innerHTML=cycleCard(blank());
  check([...emptyCard.querySelectorAll('dd,.cycle-evidence p')].length===4&&
    [...emptyCard.querySelectorAll('dd,.cycle-evidence p')].every(e=>e.textContent==='Not assessed'),'unset-source-fields');
  const checkCycleChart=(root,chosen)=>{
    const plot=root.querySelector('.cycle-plot');
    check(plot&&plot.querySelectorAll('.cycle-line').length===4&&plot.querySelector('.cycle-graphic').getAttribute('aria-label').includes(chosen||'not assessed'),'cycle-description');
    const positions=['Recovery or Base','Up','Distribution','Down'];
    check(plot.querySelectorAll('.cycle-marker').length===(chosen?1:0)&&plot.querySelectorAll('.cycle-current').length===(chosen?1:0),'manual-marker');
    if(chosen)check(plot.querySelectorAll('svg g')[positions.indexOf(chosen)].classList.contains('cycle-current'),'selected-segment');
  };
  emptyCard.innerHTML=overview31({...oldStudy,stockCycle:undefined});
  checkCycleChart(emptyCard);
  for(const phaseName of PUBLIC_SCHEMA.stockCycle.pricePhase){
    emptyCard.innerHTML=overview31({...oldStudy,stockCycle:{pricePhase:phaseName}});
    checkCycleChart(emptyCard,phaseName);
    check(emptyCard.querySelectorAll('.is-selected').length===1&&!emptyCard.querySelector('.cycle-sentence'),'price-alone');
  }
  check(visible(cyclePanel())&&!rv.querySelector('.quarter75')&&cyclePanel().previousElementSibling.matches('.evidence75')&&!cyclePanel().querySelector('input,select,textarea'),'cycle-first-read-only');
  check(cyclePanel().nextElementSibling.textContent.includes('Freight rates')&&rv.querySelector('.recovery43'),'existing-sections');
  check(!cyclePanel().querySelector('details').open&&!cyclePanel().querySelector('svg[role="img"]'),'collapsed-accessible-guide');
  check(visibleChoices().every(v=>v==='Not assessed')&&!cyclePanel().querySelector('.is-selected,.cycle-sentence'),'unset-no-inference');
  check(!cyclePanel().querySelector('.cycle-valuation,.cycle-plot,.cycle-evidence')&&cyclePanel().querySelector('[data-step="2"]'),'no-repeated-cycle-references');
  check(!cyclePanel().textContent.includes(oldStudy.recoveryAssessment),'no-repeat-recovery');

  rv.querySelector('.recovery43 .edit43').click();
  check(editing&&step===6&&$('recoveryDraft43').value===oldStudy.recoveryAssessment,'edit-at-source');
  $('editorCancel').click();goto(6);
  const sampleCycle={pricePhase:'Recovery or Base',businessPhase:'Deteriorating',valuationView:'Overvalued',macroImpact:'Tailwind'};
  cycleDraft(sampleCycle);
  checkCycleChart($('main'),sampleCycle.pricePhase);
  check(!current().stockCycle,'uncommitted-cycle');
  $('editorCancel').click();
  check(!cyclePanel().querySelector('.cycle-plot')&&!current().stockCycle,'no-cycle-after-cancel');
  check(!ownerDirty()&&!current().stockCycle,'cancel-cycle');
  cycleDraft({businessPhase:'Deteriorating'});$('editorSave').click();
  check(!cyclePanel().querySelector('.is-selected,.cycle-sentence')&&visibleChoices()[0]==='Not assessed','business-only');
  cycleDraft(sampleCycle);$('editorSave').click();
  check(ownerDirty()&&visibleChoices().join()===Object.values(sampleCycle).map(phaseName).join(),'cycle-applied');
  check(!current().cycleHistory&&!cyclePanel().textContent.includes('Assessment history'),'no-recorded-history');
  overviewOpen31();
  const overviewChoices=()=>[...$('main').querySelectorAll('.snap-grid dd')].slice(0,4).map(el=>el.textContent);
  checkCycleChart($('main'),sampleCycle.pricePhase);
  check(overviewChoices().join()===Object.values(sampleCycle).map(phaseName).join(),'owner-overview-cycle');
  check($('main').querySelectorAll('.snap-diagram .is-selected').length===1&&!$('main').querySelector('.snap-diagram select,.snap-diagram [data-read-action]'),'overview-cycle-read-only');
  $('main').querySelector('.snap-diagram [data-step="6"]').click();
  check(step===6&&view==='workflow'&&visible(cyclePanel()),'cycle-shortcut');
  check(!cyclePanel().querySelector('.cycle-plot'),'one-investor-cycle');
  check(cyclePanel().querySelectorAll('.cycle-sentence').length===1&&cyclePanel().querySelector('.cycle-sentence').textContent.includes('deteriorating'),'neutral-summary');
  check(current().monitors.length===1&&current().monitors[0].revenueYoY==='20','quarterly-data-preserved');
  check(completion(current()).join()===priorCompletion&&current().recoveryAssessment===oldStudy.recoveryAssessment&&current().companyMacroActivity===oldStudy.companyMacroActivity,'existing-data-preserved');
  cyclePanel().querySelector('details').open=true;
  noOverflow('cycle');
  check(cyclePanel().scrollWidth<=cyclePanel().clientWidth+1,'cycle-inner-width');
  await exportOwner();
  const restored=validatedLibrary((await unlockWithKey(JSON.parse(await exported.text()),key,'Test')).backup);
  check(JSON.stringify(restored.stocks[0].stockCycle)===JSON.stringify(sampleCycle),'encrypted-cycle');
  cycleDraft({pricePhase:'',businessPhase:'',valuationView:'',macroImpact:''});$('editorSave').click();
  check(!current().stockCycle&&completion(current()).join()===priorCompletion,'clear-cycle');
  state=restored;
  const partial=publicResearch({...current(),stockCycle:{macroImpact:'Neutral'}},true);
  check(JSON.stringify(validateResearch(partial,0).stockCycle)==='{"macroImpact":"Neutral"}','partial-cycle-export');
  state.stocks.push(normalize({...oldStudy,id:'second',ticker:'EXB',company:'Example B',stockCycle:{pricePhase:'Distribution'}}));
  goto(6);
  const oldConfirm=window.confirm;
  window.confirm=()=>true;
  const startPreview=()=>{
    $('publish').click();
    check($('cycleSharing').open&&!$('cycleSharing').querySelector('input:checked'),'opt-in-default');
    check($('cycleSharing').scrollWidth<=$('cycleSharing').clientWidth+1,'share-dialog-width');
  };
  startPreview();$('cycleShareCancel').click();
  check(!previewSession&&!$('cycleSharing').open,'cancel-cycle-preview');
  for(const include of [false,true,false]){
    startPreview();
    for(const el of $('cycleCompanies').querySelectorAll('[data-mode]'))el.value='Published';
    if(include)$('cycleCompanies').querySelector('[data-share-cycle]').click();
    $('cycleSharePreview').click();
    check(!!previewSession,'cycle-preview');
    check(watchOrder()==='1,0'&&$('publicSector').value===''&&sort31.public==='sector','preview-sector-order');
    selectWatch($('publicSector'),'test');
    check(watchOrder()==='1,0','preview-sector-filter');
    const raw=previewSession.raw,snap=JSON.parse(raw);
    check(!!snap.details[0].stockCycle===include&&!snap.details[1].stockCycle,'explicit-per-company');
    check(!snap.watchlist.some(w=>w.stockCycle),'private-watchlist');
    if(!include)check(!raw.includes('"stockCycle"'),'no-cycle-fields');
    else {
      for(const bad of [{pricePhase:'Rise'},{other:'hidden'},[],null,{}]){
        let corrupt=JSON.parse(raw);corrupt.details[0].stockCycle=bad;
        let rejected=false;try{validatePublicData(corrupt)}catch{rejected=true}
        check(rejected,'reject-invalid-cycle');
      }
    }
    openPublished(0);
    check(!!$('main').querySelector('.snap-diagram')===include,'preview-overview-privacy');
    check(!$('main').querySelector('.snapshot7 [data-read-action]'),'preview-overview-read-only');
    check($('main').querySelector('.snap-catalysts').textContent.includes(oldStudy.reratingCatalyst),'preview-thesis');
    if(include)check(overviewChoices().join()===Object.values(sampleCycle).map(phaseName).join(),'preview-overview-shared-values');
    noOverflow('cycle-overview-preview');
    $('main').querySelector('[data-open-thesis]').click();
    check(step===6&&!!thesisDisclosure()&&!thesisDisclosure().querySelector('button'),'preview-thesis-link');
    goto(4);
    check(!addCatalyst()&&filings()&&!rv.querySelector('.event31 :is(button,select)')&&rv.querySelector('.event31 [data-event-record]'),'preview-events-read-only');
    goto(6);
    check(!canManage()&&!!cyclePanel()===include&&!rv.querySelector('[data-read-action]'),'guest-cycle-visibility');
    if(include)check(visibleChoices().join()===Object.values(sampleCycle).map(phaseName).join(),'guest-cycle-values');
    if(include)check(!cyclePanel().querySelector('.cycle-plot'),'no-preview-cycle-duplicate');
    noOverflow('cycle-preview');
    goto(2);
    check(!rv.querySelector('[data-read-action="edit-market"],[data-market-refresh]'),'guest-no-market-actions');
    state.stocks[0].stockCycle.pricePhase='Down';
    $('previewExport').click();
    check(await exported.text()===raw,'frozen-cycle-export');
    state.stocks[0].stockCycle.pricePhase=sampleCycle.pricePhase;
    closeGuestPreview();
  }
  window.confirm=oldConfirm;
  phase='cloud-entry';
  // Start a fresh signed-out session against a local, synthetic GitHub Contents API.
  accessMode=null;ownerKey=ownerSalt=null;ownerUsername=ownerBaseline=confirmed4=downloaded4='';
  state=emptyLibrary();$('access-gate').hidden=false;
  const token='github_pat_'+crypto.randomUUID().replaceAll('-','')+'test';
  const urlBase='https://api.github.com/repos/Captainiq/Panapetty-Backups';
  let isPrivate=false,stored=null,sha=null,puts=0,hostReads=0,lost=false,stale=false,delay=null,writeCount=0;
  let tooBig=false,corrupt=false,incomplete=false,wrapped=innerWidth===390;
  const emptyRepo=innerWidth===768;
  async function blobId(text){
    const bytes=enc.encode(text);
    const data=enc.encode('blob '+bytes.length+'\0'+text);
    const result=await crypto.subtle.digest('SHA-1',data);
    return [...new Uint8Array(result)].map(n=>n.toString(16).padStart(2,'0')).join('');
  }
  let privateQuotes=null,quoteReads=0;
  let badRequest=false,approvals=0,metadataReads=0;
  const json=(v,status=200)=>new Response(JSON.stringify(v),{status});
  window.confirm=()=>{approvals++;return true};
  window.fetch=async(url,options={})=>{
    if(url==='./backup.json'){hostReads++;return json(vault)}
    if(url==='./market-data.json'||url==='./public-data.json')return network(url,options);
    if(!url.startsWith(urlBase)||options.headers?.Authorization!=='Bearer '+token||options.redirect!=='error'||options.credentials!=='omit'||options.cache!=='no-store'||url.includes(token)){
      badRequest=true;return json({},403);
    }
    if(url===urlBase){
      metadataReads++;
      return json({id:77,full_name:'Captainiq/Panapetty-Backups',default_branch:'main',
        private:isPrivate,visibility:isPrivate?'private':'public'});
    }
    if(url===urlBase+'/contents/market/quotes.json?ref=main'){
      if(!isPrivate||options.method!=='GET'||options.body||options.headers.Accept!=='application/vnd.github.raw+json')badRequest=true;
      quoteReads++;
      return privateQuotes?json(privateQuotes):json({},404);
    }
    if(url===urlBase+'/git/trees/main?recursive=1'){
      if(emptyRepo&&!stored&&!incomplete)return json({},409);
      const tree=[{path:'README.md',type:'blob',mode:'100644',size:210,sha:'1'.repeat(40)}];
      tree.push({path:'market/quotes.json',type:'blob',mode:'100644',size:300,sha:'2'.repeat(40)});
      if(stored){
        tree.push({type:'blob',path:'backup.json',mode:'100644',sha,size:tooBig?11*1048576:enc.encode(stored).length});
      }
      return json({truncated:incomplete,tree});
    }
    if(url===urlBase+'/branches?per_page=1')return json(emptyRepo?[]:[{name:'main'}]);
    if(stored&&url===urlBase+'/git/blobs/'+sha&&options.method==='GET'){
      if(options.headers.Accept!=='application/vnd.github.raw+json')badRequest=true;
      if(corrupt)return new Response('X'+stored.substring(1));
      if(wrapped)return new Response(JSON.stringify({sha,encoding:'base64',size:stored.length,
        content:b64(enc.encode(stored)).replace(/(.{60})/g,'$1\n')}),{headers:{'Content-Type':'application/json'}});
      return new Response(stored,{headers:{'Content-Type':'application/octet-stream'}});
    }
    if(url!==urlBase+'/contents/backup.json'||options.method!=='PUT'){badRequest=true;return json({},400)}
    puts++;
    const data=JSON.parse(options.body);
    if((data.sha??null)!==sha||(emptyRepo&&!stored?data.branch!==undefined:data.branch!=='main')||!isPrivate||options.body.includes(token)){badRequest=true;return json({},400)}
    if(stale)return json({},409);
    if(delay)await delay;
    const next=dec.decode(unb64(data.content));
    if(next.includes('Example')||next.includes(token)||next.includes(pass)||Object.keys(JSON.parse(next)).sort().join(',')!=='ciphertext,format,iterations,iv,salt'){
      badRequest=true;return json({},400);
    }
    stored=next;writeCount++;sha=await blobId(stored);
    if(lost){lost=false;throw Error('Lost reply')}
    return json({content:{sha}},puts===1?201:200);
  };
  const signIn=async(secret=token,pwd=pass,seed=false)=>{
    if(!$('ownerDialog4').open)$('ownerOpen4').click();
    $('modeCloud').click();
    check(visible($('cloudToken')),'token-input');
    if(seed)pickVault('cloudSeed');
    $('cloudToken').value=secret;$('owner-user').value='Test';$('owner-pass').value=pwd;
    $('owner-submit').click();await wait(()=>!accessBusy);
    check(!$('cloudToken').value,'cleared-token');
  };
  $('ownerOpen4').click();$('modeCloud').click();
  $('cloudGuide').open=true;
  check($('ownerDialog4').scrollWidth<=$('ownerDialog4').clientWidth+1,'guide-width');
  $('cloudGuide').open=false;
  await signIn('invalid');
  check(!cloud4.connected()&&!metadataReads,'reject-invalid-token');
  check($('access-message').textContent.includes('fine-grained'),'help-on-auth-error');
  await signIn();
  check(!cloud4.connected()&&metadataReads===1&&!puts&&!hostReads,'reject-public');
  isPrivate=true;
  // An existing file must never be mistaken for an uninitialized repository.
  phase='cloud-readback-failure';
  incomplete=true;await signIn();
  check(!cloud4.connected()&&!puts&&!hostReads,'incomplete-tree-stops-setup');
  incomplete=false;
  stored=JSON.stringify(vault);sha=await blobId(stored);corrupt=true;
  await signIn();
  check(!cloud4.connected()&&!puts&&!hostReads&&$('access-message').textContent.includes('revision'),'reject-mismatched-blob');
  corrupt=false;tooBig=true;await signIn();
  check(!cloud4.connected()&&!puts&&!hostReads&&$('access-message').textContent.includes('10 MiB'),'size-error-specific');
  tooBig=false;
  if(innerWidth===1440){
    phase='large-encrypted-backup';
    const large={...sample,company:'Test Industries',testPadding:'x'.repeat(850000)};
    stored=JSON.stringify(await makeVault({version:5,stocks:[large],selected:sample.id},'Test',key,b64(salt)));
    sha=await blobId(stored);
    check(stored.length>1048576,'oversize-fixture');
    await signIn();
    check(cloud4.connected()&&current().company==='Test Industries'&&!puts&&!hostReads&&!approvals,'open-large-backup-no-write');
    cloud4.end();accessMode=null;ownerKey=null;state=emptyLibrary();
  }
  stored=sha=null;
  phase='cloud-new-repository';
  await signIn();
  check(!cloud4.connected()&&!puts&&!hostReads&&$('cloudGuide').open,'empty-private-repo-needs-file');
  await signIn(token,'wrong-password',true);
  check(!cloud4.connected()&&!puts&&!approvals,'reject-password');
  await signIn(token,pass,true);
  check(!hostReads,'no-hosted-backup');
  check(cloud4.connected()&&accessMode==='owner'&&puts===1&&approvals===1&&!ownerDirty(),'bootstrap');
  check(visible($('cloudBadge'))&&!visible($('ownerBar4')),'connected-badge');
  check($('cloudBadge').getBoundingClientRect().bottom<=innerHeight,'visible-badge');
  noOverflow('cloud');
  phase='cloud-save';
  const reads=hostReads;
  goto(3);overviewOpen31();$('main').querySelector('[data-view="edit"]').click();
  $('company').value='Cancelled';$('editorCancel').click();
  check(!ownerDirty()&&puts===1,'no-cancel-save');
  $('main').querySelector('[data-view="edit"]').click();
  $('company').value='Example updated';$('editorSave').click();
  check(cloud4.busy()&&ownerDirty(),'applied-edit-queued');
  goto(6);cycleDraft(sampleCycle);$('editorSave').click();
  current().company='Example Final';save();
  await wait(()=>!cloud4.busy());
  check(puts===2&&!ownerDirty()&&ownerBaseline===research4(),'coalesced');
  const first=JSON.parse(stored);
  const opened=await unlockWithKey(first,key,'Test');
  check(first.iv!==vault.iv&&opened.backup.stocks[0].company==='Example Final','decrypt-cloud');
  check(![localStorage,sessionStorage].some(s=>JSON.stringify(s).includes(token))&&!document.body.innerText.includes(token),'secret-in-memory-only');
  phase='cloud-reopen';
  cloud4.end();accessMode=null;ownerKey=null;state=emptyLibrary();wrapped=!wrapped;await signIn();
  check(current()?.company==='Example Final'&&hostReads===reads&&approvals===1&&puts===2,'private-first');
  check(current().stockCycle?.businessPhase==='Deteriorating'&&current().stockCycle.pricePhase==='Recovery or Base','cloud-cycle-restore');
  phase='cloud-retry';
  lost=true;current().company='Example dropped reply';save();
  await wait(()=>visible($('cloudRetry')));
  check(ownerDirty()&&puts===3,'retry-offered');
  $('cloudRetry').click();await wait(()=>!cloud4.busy());
  check(puts===3&&!ownerDirty(),'recover-without-rewriting');
  if(innerWidth===1440||innerWidth===375){
    phase='cloud-serialization';
    let release;
    delay=new Promise(resolve=>release=resolve);
    current().company='Example in flight';save();
    await wait(()=>puts===4);
    current().company='Example dropped reply';save();
    delay=null;release();
    await wait(()=>!cloud4.busy());
    check(puts===5&&(await unlockWithKey(JSON.parse(stored),key,'Test')).backup.stocks[0].company==='Example dropped reply','inflight-revert');
  }
  phase='owner-market';
  {
    await marketFetch;
    const owner=current();
    Object.assign(owner,fullStudy(owner));
    owner.ticker='EXAMPLE.NS';owner.price='91';owner.cap='3100';owner.asOf='2024-01-01';
    owner.method='DCF';owner.manualBase='125';
    const watchBefore=createPublicSnapshot(state).watchlist[0];
    const before=JSON.stringify(publicResearch(owner));
    const quote={name:'Example Final',date:'2025-02-05',close:187.23,capCr:15325.432109};
    privateQuotes={schema:1,scope:'owner',reportDate:quote.date,quotes:{
      'NSE:EXAMPLE':quote,'BSE:123456':{...quote,capCr:14212.23,close:161.12}}};
    // The private watchlist should refresh in one pass without opening any study.
    const other={...blank(),company:'Example Two',ticker:'123456.BO',price:'161',cap:'9000',asOf:quote.date};
    const missing={...blank(),company:'Missing Example',ticker:'NOTFOUND',price:'12',asOf:'2024-03-01'};
    state.stocks.push(other,missing);
    const startReads=quoteReads,startWrites=puts;
    marketLastAttempt=0;
    viewTo('watchlist');
    const search=$('watchQuery');
    search.focus();search.value='Example';search.dispatchEvent(new Event('input',{bubbles:true}));
    search.setSelectionRange(2,5);
    await wait(()=>owner.price==='187.23'&&!marketFetch);
    check(document.activeElement===$('watchQuery')&&$('watchQuery').value==='Example'&&
      $('watchQuery').selectionStart===2&&$('watchQuery').selectionEnd===5,'price-refresh-preserves-search');
    watchQuery='';
    check(other.price==='161.12'&&other.asOf===quote.date&&other.cap==='14212.23','auto-same-day-bse-correction');
    check(missing.price==='12'&&missing.asOf==='2024-03-01','auto-unmatched-unchanged');
    check(publicResearch(other).price==='161'&&!publicResearch(other).marketQuote,'auto-keep-original-price');
    check(quoteReads===startReads+1&&marketTimer&&view==='watchlist'&&current()===owner,'auto-one-read-for-library');
    await wait(()=>!cloud4.busy());
    check(puts===startWrites+1,'auto-one-encrypted-write');
    openCompany(owner.id);
    check($('main').innerText.includes('₹187.23')&&$('main').innerText.includes('Automatic end-of-day updates.'),'auto-overview');
    check(quoteReads>0&&!badRequest&&owner.price==='187.23'&&owner.cap==='15325.432109'&&owner.asOf===quote.date,'sync-private-quote');
    check(owner.marketQuote.symbol==='NSE:EXAMPLE'&&owner.marketQuote.source.includes('NSE'),'quote-provenance');
    const bse={...blank(),ticker:'123456.BO'};
    check(applyMarketQuote(bse,privateQuotes,true)&&bse.cap==='14212.23'&&bse.marketQuote.source.includes('BSE'),'bse-explicit');
    check(!publicResearch(bse).cap&&!publicResearch(bse).price&&!publicResearch(bse).marketQuote,'no-private-bse-export');
    check(!applyMarketQuote({...blank(),ticker:'BSE:111111',company:'Example Final'},privateQuotes,true),'no-cross-exchange-fallback');
    check(JSON.stringify(publicResearch(owner))===before,'public-details-unchanged');
    check(JSON.stringify(createPublicSnapshot(state).watchlist[0])===JSON.stringify(watchBefore),'no-private-price-ratios');
    const approved=createPublicSnapshot(state,new Set(),['Published']);
    const approvedPrice=approved.details[0];
    check(approvedPrice.price==='187.23'&&approvedPrice.cap==='15325.432109'&&approvedPrice.asOf===quote.date&&
      approved.watchlist[0].upside===valuation(owner).up,'selected-eod-close');
    check(!/beforeOwnerQuote|reportDate|14212\.23|123456\.BO|ownerToken/.test(JSON.stringify(approved)),'no-bulk-or-owner-fields');
    check(!createPublicSnapshot(state,new Set(),['Draft']).details.length,'unselected-eod-private');
    const wrong={...owner,ticker:'DIFFERENT'};
    check(shareableStudy(wrong).price==='91','no-wrong-ticker-price');
    const bseStudy=fullStudy({...other,signalDate:'2024-12-15'});
    check(shareableStudy(bseStudy).price==='161.12','selected-bse-price');
    const previousPublic=publicData;
    publicData=validatePublicData(approved);
    const oldOwner={...owner,price:'91',cap:'3100',asOf:'2024-01-01',marketQuote:null};
    check(shareableStudy(oldOwner).price==='187.23','retain-newer-public-price');
    publicData=previousPublic;
    goto(0);
    check($('f_cap').value==='15325.432109'&&$('readview').textContent.includes('15,325'),'owner-screening');
    goto(2);
    check($('f_price').value==='187.23'&&$('f_asOf').value===quote.date,'owner-valuation');
    check($('readview').innerText.includes('Current market price')&&$('readview').innerText.includes('₹187.23')&&
      $('readview').innerText.includes('5 Feb 2025')&&$('readview').innerText.includes('-33.2%'),'auto-valuation-and-gap');
    const sameDay=structuredClone(other);
    sameDay.price='158.75';manualMarketFields(sameDay,['price']);
    check(!applyMarketQuote(sameDay,privateQuotes,true)&&sameDay.price==='158.75','auto-preserve-manual-override');
    check(applyMarketQuote(sameDay,privateQuotes,true,true)&&sameDay.price==='161.12','explicit-refresh-override');
    check(!applyMarketQuote(owner,{quotes:{'NSE:EXAMPLE':{...quote,date:'2999-12-31',close:999}}},true)&&owner.price==='187.23','auto-skip-future');
    await wait(()=>!cloud4.busy());
    const restored=validatedLibrary((await unlockWithKey(JSON.parse(stored),key,'Test')).backup);
    check(restored.stocks[0].cap==='15325.432109'&&JSON.stringify(publicResearch(restored.stocks[0]))===before,'quote-restore-private');
    check(restored.stocks[1].price==='161.12'&&publicResearch(restored.stocks[1]).price==='161','auto-batch-restore');
    const count=quoteReads;
    freezeGuestPreview(new Set());
    check(previewSession&&!/15325\.432109|187\.23|beforeOwnerQuote/.test(previewSession.raw),'preview-no-private-data');
    openPublished(0);goto(0);await refreshMarketData(true);
    check(quoteReads===count&&current().cap==='3100','preview-no-private-fetch');
    closeGuestPreview();
    privateQuotes=null;
    await refreshMarketData(true);
    check(current().cap==='15325.432109'&&!ownerDirty()&&marketProblem.includes('unavailable'),'quote-error-retains-values');
    const partial=structuredClone(owner);
    partial.cap='12400';manualMarketFields(partial,['cap']);
    check(publicResearch(partial).price==='91'&&publicResearch(partial).cap==='12400','partial-edit-redaction');
    check(![localStorage,sessionStorage].some(s=>JSON.stringify(s).includes('15325.432109')),'no-browser-quote-storage');
    noOverflow('owner-market');
    phase='automatic-owner-price';
    privateQuotes={schema:1,scope:'owner',reportDate:'2025-02-06',quotes:{
      'NSE:EXAMPLE':{...quote,date:'2025-02-06',close:190.50,capCr:15800},
      'BSE:123456':{...quote,date:'2025-02-01',close:10,capCr:100}}};
    const priorReads=quoteReads;
    goto(6);
    window.dispatchEvent(new Event('online'));
    await wait(()=>owner.price==='190.5'&&!marketFetch);
    check(quoteReads===priorReads+1&&other.price==='161.12'&&other.asOf===quote.date,'retry-online-keep-newer');
    check(!$('readview').querySelector('.cycle-reference')&&valuation(owner).up===(valuation(owner).base/190.5-1)*100,'cycle-price-refresh');

    check(JSON.stringify(publicResearch(owner))===before,'repeat-auto-stays-private');
    await wait(()=>!cloud4.busy());
    const savedWrites=puts;
    marketLastAttempt=Date.now()-MARKET_CHECK_MS;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await wait(()=>quoteReads===priorReads+2&&!marketFetch);
    check(!cloud4.busy()&&puts===savedWrites&&!ownerDirty(),'coalesced-no-duplicate-save');
    goto(2);
    $('readview').querySelector('[data-read-action="edit-market"]').click();
    const held=$('marketPrice').value,readsBeforeEdit=quoteReads;
    privateQuotes.quotes['NSE:EXAMPLE']={...quote,date:'2025-02-07',close:199.25};
    privateQuotes.reportDate='2025-02-07';
    marketLastAttempt=0;
    await refreshMarketData();
    check(quoteReads===readsBeforeEdit&&$('marketPrice').value===held,'no-edit-overwrite');
    $('editorCancel').click();
    await wait(()=>current().price==='199.25'&&!marketFetch);
    check($('f_price').value==='199.25'&&$('f_asOf').value==='2025-02-07'&&
      JSON.stringify(publicResearch(current()))===before,'automatic-after-edit');
    await wait(()=>!cloud4.busy());
    noOverflow('automatic-owner-price');
  }
  phase='cloud-privacy';
  const priorPuts=puts;
  isPrivate=false;
  current().company='Example private only';save();
  await wait(()=>visible($('cloudRetry')));
  check(ownerDirty()&&puts===priorPuts,'visibility-change-halts-save');
  isPrivate=true;$('cloudRetry').click();
  await wait(()=>!cloud4.busy());
  check(puts===priorPuts+1&&!ownerDirty(),'visibility-restored');
  phase='cloud-conflict';
  const previous=stored;
  stale=true;current().company='Example local edits';save();
  await wait(()=>visible($('ownerBar4')));
  check(ownerDirty()&&stored===previous&&!visible($('cloudRetry'))&&visible($('export4')),'pause-on-conflict');
  noOverflow('save-conflict');
  exported=null;await exportOwner();
  check(!!exported&&!badRequest&&hostReads===reads,'manual-recovery');
  const recovered=await unlockWithKey(JSON.parse(await exported.text()),key,'Test');
  check(recovered.backup.stocks[0].company==='Example local edits','conflict-preserves-edits');
  cloud4.end();
  check(!marketFeed&&!marketFetch&&!marketTimer,'no-feed-after-signout');
  mark('pass')
 }catch(e){mark(phase+' '+e.message.slice(0,100))}
})();
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    dest=Path(tmp)
    page=(ROOT/'index.html').read_text()
    # Permit the test-only origin, block all external network calls, and mock GitHub in CHECKS.
    shutil.copytree(ROOT/'assets',dest/'assets')
    source=dest/'assets'/'workspace.js'
    js=source.read_text()
    start=js.index("  const trusted=()=>window.top===")
    end=js.index("\n",start)
    source.write_text(js[:start]+"  const trusted=()=>location.hostname==='127.0.0.1';"+js[end:])
    page=page.replace("connect-src 'self' https://api.github.com https://panapetty-requests.centeredchair8.chatgpt.site", "connect-src 'self'")
    (dest/'checks.js').write_text(CHECKS.strip().removeprefix('<script>').removesuffix('</script>'))
    (dest/'index.html').write_text(page.replace('</body>','<script src="checks.js"></script></body>'))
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

    sizes=[(390,844),(1440,900),(320,568),(360,800),(412,915),(768,1024),(1024,768),(1366,768),(1920,1080)]
    if not shutil.which('chromedriver'):
        from playwright.sync_api import sync_playwright
        failed=[]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--disable-dev-shm-usage'])
            for width,height in sizes:
                tab=browser.new_page(viewport={"width":width,"height":height},is_mobile=width<1000)
                tab.on("pageerror",lambda err: print("Script error",err,flush=True))
                tab.goto(f'http://127.0.0.1:{server.server_port}/')
                tab.wait_for_function("()=>{const result=document.documentElement.dataset.testResult;return result&&result!=='starting'}",timeout=90000)
                result=tab.get_attribute("html","data-test-result")
                print('Viewport',width,height,result,flush=True)
                if result!='pass':
                    failed.append(width)
                tab.close()
            browser.close()
        server.shutdown()
        if failed: raise SystemExit('Browser checks failed at '+str(failed))
        raise SystemExit(0)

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
        failed=[]
        for width,height in sizes:
            command(base+'/goog/cdp/execute',{'cmd':'Emulation.setDeviceMetricsOverride',
                'params':{'width':width,'height':height,'deviceScaleFactor':1,'mobile':width<1000}})
            command(base+'/url',{'url':'http://127.0.0.1:%d/'%server.server_port})
            for _ in range(200):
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
