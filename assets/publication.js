// Only the selected public fields cross the publication boundary.
const coverageModes=['Draft','Under research','Published','Under review','Archived'];
const scheduleKeys7=['nextResultsDate','reviewDate'];
function lastStudy(s){
  const ticker=String(s.ticker||'').trim().toUpperCase();
  const possible=(publicData?.details||[]).filter(row=>ticker?
    row.ticker.trim().toUpperCase()===ticker&&nameKey(row.company)===nameKey(s.company):
    !row.ticker&&row.company===s.company);
  return possible.length===1?possible[0]:null;
}
// Restore the last public inputs first. For an explicitly selected study the
// owner can also share the dated close and cap from its matched exchange row.
// Never export a feed, an unmatched quote, or other fields from the owner sync.
function shareableStudy(s,selected=canManage()){
  const record=publicationRecord(s),symbol=marketSymbol(s.ticker);
  if(!symbol||guestStudies.has(s))return record;
  const old=lastStudy(s);
  const {beforeOwnerQuote,...study}=record;
  if(canManage()&&old?.marketQuote?.symbol===symbol&&validMarketQuote(symbol,old.marketQuote)&&
     old.marketQuote.date===old.asOf&&old.marketQuote.close===num(old.price)&&old.marketQuote.capCr===num(old.cap)&&
     old.coverage!=='Under review'&&pos(old.price)&&validOrderDate(old.asOf)&&
     old.asOf<=today()&&old.asOf>study.asOf){
    Object.assign(study,{price:old.price,asOf:old.asOf,cap:old.cap,marketQuote:old.marketQuote});
  }
  const q=s.marketQuote;
  const source=symbol.startsWith('BSE:')?'BSE closing data':'NSE daily MCAP report';
  if(selected&&beforeOwnerQuote&&validMarketQuote(symbol,q)&&q.symbol===symbol&&
     q.source===source&&q.date===s.asOf&&q.date>=study.asOf&&
     q.close===num(s.price)&&q.capCr===num(s.cap)){
    const {date,close,capCr}=q;
    Object.assign(study,{price:String(close),asOf:date,cap:String(capCr),
      marketQuote:{symbol,date,source,close,capCr}});
  }
  return study;
}
function defaultCoverage(s){
  if(s.publishMode)return coverageModes.includes(s.publishMode)?s.publishMode:'Draft';
  const old=lastStudy(s);
  if(old)return old.coverage||'Published';
  return publicStudyComplete(s)?'Published':'Draft';
}
function profileOnly(s){
  return s.coverage==='Under research'||(!s.coverage&&!status(s)&&!s.method&&!s.kpis.length&&!s.catalysts.length&&!s.monitors.length&&!s.recoveryAssessment&&!s.reratingCatalyst&&!s.stockCycle);
}
function isProfile(i){
  const d=publicData?.details?.[i];
  return !!d&&profileOnly(d);
}
function safeReference(raw){
  try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function researchNotes(s){
  const credits=[s.analystName,s.analystBio].filter(Boolean).map(esc).join(' · ');
  const refs=String(s.references||'').split('\n').filter(Boolean).map(item=>{
    const url=safeReference(item.trim());
    return url?`<li><a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(item)}</a></li>`:`<li>${esc(item)}</li>`;
  });
  if(!credits&&!refs.length&&!s.disclosure)return '';
  return `<details class="panel4 v5-history"><summary>Analyst, sources &amp; disclosures</summary>
    ${credits?'<p>'+credits+'</p>':''}<p>Disclosures · ${esc(s.disclosure||'Not supplied')}</p>
    ${refs.length?'<ul>'+refs.join('')+'</ul>':''}
    </details>`;
}
function publicStudyComplete(s){
  if(!s||s.coverage==='Under research')return false;
  const study=shareableStudy(s);
  if(!Tracking7.shared(s)){
    // Check eligibility after withholding unshared thesis entries and achievement events.
    return completion({...study,thesisItems:[],catalysts:study.catalysts.filter(r=>!r.generatedEvent)},true).every(Boolean);
  }
  return completion({...study,thesisItems:(study.thesisItems||[]).filter(r=>!Tracking7.closed(r))},true).every(Boolean);
}
function previewRows(){
  const rows=[];
  for(const [i,s] of state.stocks.entries()){
    if(!SwingData.vftc(s))continue;
    const mode=defaultCoverage(s);
    const prior=lastStudy(s);
    const basic=publicStudyComplete({...s,shareMonitoring:false});
    const ready=basic||publicStudyComplete({...s,shareMonitoring:true}),retain=publicStudyComplete(prior);
    if(!ready&&!(mode==='Under review'&&retain))continue;
    const options=[['Draft','Keep private']];
    if(ready)options.push(['Published','Include study']);
    if(retain)options.push(['Under review','Keep previous version']);
    const selected=options.some(([value])=>value===mode)?mode:'Draft';
    // Only the originally shareable versions can be included by a bulk action.
    const bulk=selected==='Draft'?'':selected;
    rows.push(`<div class="v5-choice">
      <label class="study-choice"><span>${esc(s.company||s.ticker)} <b>7/7</b></span>
        <select data-mode="${i}" data-bulk="${bulk}">${options.map(([value,label])=>`<option value="${value}" ${value===selected?'selected':''}>${label}</option>`).join('')}</select>
      </label>
      ${!ready?'<small>Only the previous public version is complete.</small>':''}
      <small data-public-close></small>
      ${ready?`<div data-study-sharing>
        <label><input type="checkbox" data-share-extra="shareStageDetails" autocomplete="off" ${s.shareStageDetails===true?'checked':''}> Include additional Stage 01–04 details</label>
        <label><input type="checkbox" data-share-extra="shareMonitoring" autocomplete="off" ${s.shareMonitoring===true?'checked':''} ${basic?'':'required'}> Include earnings, events, recovery and catalysts${basic?'':' (required for this study)'}</label>
        ${scheduleKeys7.some(key=>validOrderDate(s[key]))?`<label><input type="checkbox" data-share-extra="shareSchedule" autocomplete="off" ${s.shareSchedule===true?'checked':''}> Include research dates</label>`:''}
      </div>`:''}
      ${Object.keys(cycleValues(s)).length||prior?.stockCycle?`<label><input data-share-cycle type="checkbox" autocomplete="off" value="${esc(s.id)}"> Include Stock Cycle Assessment</label>`:''}
      <div data-review-flags></div>
    </div>`);
  }
  const swing=state.stocks.map((s,i)=>{
    const r=SwingData.share(s);
    if(!r||SwingData.vftc(s)&&!publicStudyComplete(s))return '';
    return `<label class="v5-choice"><input type="checkbox" autocomplete="off" data-swing-share="${i}" value="${esc(s.id)}"> ${esc(s.company)} · ${[r.dailyLow,r.kpiImproved,r.undervalued].map(v=>v===null?'Pending':v?'Yes':'No').join(' / ')}</label>`;
  }).join('');
  if(swing)rows.push('<h3>Swing Trading · optional</h3><p>Share the company, ticker, sector and three results in order — daily swing low, leading KPI improved and undervalued. Candle prices and journal entries stay private. Shared VFTC companies require the current study to be included.</p>'+swing);
  return rows.join('')||'<p>No studies are ready. Complete all seven stages using shareable data, then preview again.</p>';
}
function syncPreviewChoices(){
  const controls=$('cycleCompanies').querySelectorAll('[data-mode]');
  let included=0,remaining=0;
  for(const el of controls){
    const row=el.closest('.v5-choice'),stock=state.stocks[Number(el.dataset.mode)];
    const omit=el.value==='Draft';
    if(!omit)included++;
    else if(el.dataset.bulk)remaining++;
    // A bulk re-selection must never replace a retained version with a newer draft.
    if(el.dataset.bulk&&el.value==='Under review')el.dataset.bulk='Under review';
    const source=el.value==='Under review'?lastStudy(stock):stock;
    const changed=row.dataset.version!==el.value;
    if(changed){
      const summary=row.querySelector('[data-public-close]');
      const record=source&&shareableStudy(source);
      const flags=record&&!omit?reviewFlags(record):[];
      row.querySelector('[data-review-flags]').innerHTML=flags.length?
        `<details><summary>${flags.length} review reminder${flags.length===1?'':'s'}</summary><ul>${flags.map(f=>'<li>'+esc(f)+'</li>').join('')}</ul></details>`:'';
      summary.hidden=omit||!record||!pos(record.price);
      summary.textContent=summary.hidden?'':rs(num(record.price))+' · '+publicCloseDate(record);
    }
    row.dataset.version=el.value;
    const fields=row.querySelector('[data-study-sharing]');
    if(fields){
      fields.hidden=el.value!=='Published';
      for(const input of fields.querySelectorAll('[data-share-extra]'))input.disabled=fields.hidden;
    }
    const cycle=row.querySelector('[data-share-cycle]');
    const available=!!source&&Object.keys(cycleValues(source)).length>0;
    if(cycle){
      cycle.closest('label').hidden=!available;
      cycle.disabled=omit||!available;
      if(changed||cycle.disabled)cycle.checked=false;
    }
  }
  const hidden=controls.length-included,unfinished=state.stocks.length-controls.length;
  $('previewCount').textContent=[included+' selected',hidden&&hidden+' kept private',unfinished&&unfinished+' incomplete'].filter(Boolean).join(' · ');
  $('selectAllStudies').disabled=!remaining;
  $('clearStudies').disabled=!included;
  let swingCount=0;
  for(const el of $('cycleCompanies').querySelectorAll('[data-swing-share]')){
    const i=Number(el.dataset.swingShare);
    el.disabled=SwingData.vftc(state.stocks[i])&&$('cycleCompanies').querySelector('[data-mode="'+i+'"]')?.value!=='Published';
    if(el.disabled)el.checked=false;
    if(el.checked)swingCount++;
  }
  if(swingCount)$('previewCount').textContent+=' · '+swingCount+' swing';
  const needsConsent=$('cycleCompanies').querySelector('[data-share-extra]:enabled:required:not(:checked)');
  if(needsConsent)$('previewCount').textContent+=' · Check required sharing options or keep the study private';
  $('cycleSharePreview').disabled=!!needsConsent||(!included&&!swingCount);
  if(swingCount)$('clearStudies').disabled=false;
}
function setStudySelection(include){
  if(!$('cycleSharing').open||!canManage()||editing||previewSession)return;
  const active=document.activeElement;
  if(!include)for(const el of $('cycleCompanies').querySelectorAll('[data-swing-share]'))el.checked=false;
  for(const el of $('cycleCompanies').querySelectorAll('[data-mode]')){
    if(!include)el.value='Draft';
    else if(el.value==='Draft'&&el.dataset.bulk)el.value=el.dataset.bulk;
  }
  syncPreviewChoices();
  if(active?.disabled){
    const next=$(include?'clearStudies':'selectAllStudies');
    (next.disabled?$('cycleShareCancel'):next).focus();
  }
}
function selectPublication(library,modes){
  const stocks=[];
  for(const [i,s] of library.stocks.entries()){
    // A filtered-out or missing row must never fall through to automatic inclusion.
    if(!SwingData.vftc(s))continue;
    const coverage=modes?(modes[i]??'Draft'):defaultCoverage(s);
    if(!coverageModes.includes(coverage))throw Error('Choose a publication status.');
    if(coverage!=='Published'&&coverage!=='Under review')continue;
    const source=coverage==='Under review'?lastStudy(s):s;
    if(!publicStudyComplete(source))continue;
    const selected=!!modes&&coverage==='Published'&&canManage();
    const study={...shareableStudy(source,selected),id:s.id,coverage};
    if(coverage==='Under review'){
      study.reviewAsOf=source.reviewAsOf||publicData.publishedAt.slice(0,10);
      study.shareStageDetails=true;
      study.shareMonitoring=true;
      study.shareSchedule=true; // Only the previously published copy can contribute these dates.
    }
    stocks.push(study);
  }
  return {...library,stocks};
}
function validateLogs(d){
  if(Object.hasOwn(d,'reviewComparison'))Reviews7.validate(d.reviewComparison);
  if(Object.hasOwn(d,'coverage')&&!['Published','Under review','Under research'].includes(d.coverage))throw Error('Invalid publication status');
  if(d.nextResultsDate&&!validOrderDate(d.nextResultsDate))throw Error('Invalid results date');
  if(d.publicChangeDate&&!validOrderDate(d.publicChangeDate)||d.reviewAsOf&&!validOrderDate(d.reviewAsOf))throw Error('Invalid publication date');
  if(Object.hasOwn(d,'cycleHistory')&&(!d.stockCycle||!Array.isArray(d.cycleHistory)||d.cycleHistory.length>24||
    !d.cycleHistory.every(item=>{if(!item||!validOrderDate(item.date))return false;const {date,...phase}=item;return validCycle(phase)})))throw Error('Invalid assessment history');
  if(Object.hasOwn(d,'revisions')&&(!Array.isArray(d.revisions)||d.revisions.length>20||
    !d.revisions.every(item=>exactKeys(item,['date','note'])&&validOrderDate(item.date)&&typeof item.note==='string')))throw Error('Invalid revision log');
}
function visibleLogs(s,d){
  validateLogs(d);
}
function profileSummary(s){
  return `<section class="company4 overview31"><div class="panel4 v5-profile"><div class="eyebrow">Company profile</div><h2>${esc(s.company||s.ticker)}</h2>
  <p>${esc([s.ticker,s.sector,s.category].filter(Boolean).join(' · '))}</p><h3>Research in progress</h3>
  <p>Coverage has started. A valuation and research findings have yet to be published.</p>
  <button type="button" data-view="public">Return to watchlist</button></div></section>`;
}

