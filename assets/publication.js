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

