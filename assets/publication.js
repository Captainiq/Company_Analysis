// The publication editor never modifies a frozen preview. Only the selected public fields cross the boundary.
const coverageModes=['Draft','Under research','Published','Under review','Archived'];
const evidenceFields=['analystName','analystBio','disclosure','references','publicChangeNote','publicChangeDate','focusReasons',...declineReasons.map(({i})=>'horizon'+i)];
const publicationOptions=mode=>coverageModes.map(v=>`<option ${v===mode?'selected':''}>${v}</option>`).join('');
function lastStudy(s){
  const ticker=String(s.ticker||'').trim().toUpperCase();
  const possible=(publicData?.details||[]).filter(row=>ticker?
    row.ticker.trim().toUpperCase()===ticker&&nameKey(row.company)===nameKey(s.company):
    !row.ticker&&row.company===s.company);
  return possible.length===1?possible[0]:null;
}
function defaultCoverage(s){
  if(coverageModes.includes(s.publishMode))return s.publishMode;
  const old=lastStudy(s);
  return old?(old.coverage||(!status(old)?'Under research':'Published')):'Draft';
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
  const log=Array.isArray(s.revisions)?s.revisions:[];
  if(!credits&&!refs.length&&!s.disclosure&&!s.publicChangeNote&&!log.length)return '';
  return `<details class="panel4 v5-history"><summary>Analyst, sources &amp; revisions</summary>
    ${credits?'<p>'+credits+'</p>':''}<p>Disclosures · ${esc(s.disclosure||'Not supplied')}</p>
    ${refs.length?'<ul>'+refs.join('')+'</ul>':''}
    ${s.publicChangeNote?'<p><b>'+esc(s.publicChangeDate||'Latest')+'</b> · '+esc(s.publicChangeNote)+'</p>':''}
    ${log.slice().reverse().map(i=>'<p>'+esc(i.date)+' · '+esc(i.note)+'</p>').join('')}</details>`;
}
function ownerReviews(s){
  const flags=reviewFlags(publicationRecord(s));
  return `<section class="v5-review panel4"><div><b>${esc(defaultCoverage(s))}</b> · Public visibility
    ${flags.length?`<details><summary>${flags.length} publication check${flags.length===1?'':'s'}</summary><ul>${flags.map(f=>'<li>'+esc(f)+'</li>').join('')}</ul></details>`:''}</div>
    <button type="button" data-publish-settings>Review &amp; sources</button></section>`;
}
function openNotes(){
  if(!canManage()||editing||view!=='overview')return;
  const s=current(),dlg=$('publicationEditor'),form=dlg.querySelector('form');
  const reasons=orderedReasons(s);
  const input=(key,label,multi=false)=>`<label>${label}${multi?`<textarea rows="3" maxlength="2000" name="${key}">${esc(s[key])}</textarea>`:`<input maxlength="200" name="${key}" value="${esc(s[key])}">`}</label>`;
  const choices=reasons.map(({r,i})=>`<option value="${i}">${esc(r)}</option>`).join('');
  form.innerHTML=`<h2>Publication settings</h2><p>${esc(s.company)} · Apply saves your choices privately. Review the frozen export before publishing.</p>
    <label>Visibility<select name="publishMode">${publicationOptions(defaultCoverage(s))}</select></label>
    <p>Draft and Archived stay private. Under research shares a profile. Under review retains the previous public version.</p>
    <h3>Public credits and evidence</h3>
    ${input('analystName','Analyst or research team')}${input('analystBio','Analyst profile',true)}
    ${input('disclosure','Conflicts and disclosures',true)}${input('references','References · One HTTPS link or document citation per line',true)}
    ${input('publicChangeNote','What changed in this revision?',true)}
    ${reasons.length?`<h3>Lead reasons</h3><p>Choose up to three and classify the time horizon when known.</p>
      ${reasons.slice(0,3).map((_,i)=>`<label>Reason ${i+1}<select name="reason${i}"><option value="">Use study order</option>${choices}</select></label>`).join('')}
      ${reasons.map(({r,i})=>`<label>${esc(r)}<select name="horizon${i}"><option value="">Not assessed</option><option>Temporary</option><option>Structural</option><option>Mixed</option></select></label>`).join('')}`:''}
    <p role="alert"></p><footer><button type="button" data-close>Cancel</button><button class="primary">Apply changes</button></footer>`;
  for(const {i} of reasons)form.elements['horizon'+i].value=s['horizon'+i]||'';
  for(const [j,id] of String(s.focusReasons||'').split(',').entries())if(form.elements['reason'+j])form.elements['reason'+j].value=id;
  form.querySelector('[data-close]').onclick=()=>dlg.close();
  form.onsubmit=e=>{
    e.preventDefault();if(!canManage()||current()!==s)return;
    const data=new FormData(form),prefs=['reason0','reason1','reason2'].map(k=>data.get(k)).filter(Boolean);
    const warn=t=>form.querySelector('[role="alert"]').textContent=t;
    if(new Set(prefs).size!==prefs.length)return warn('Select each reason only once.');
    if(data.get('publishMode')==='Under review'&&!lastStudy(s))return warn('There is no matching published study to retain.');
    const prior=lastStudy(s),note=data.get('publicChangeNote').trim();
    if((s.publicChangeNote||'')!==note){
      s.publicChangeDate=note?today():'';
      // Only a note already in the public snapshot can roll into the public change log.
      const log=prior?.revisions||s.revisions||[];
      if(prior?.publicChangeNote&&prior.publicChangeNote!==note){
        s.revisions=[...log,{date:prior.publicChangeDate||publicData.publishedAt.slice(0,10),note:prior.publicChangeNote}].slice(-20);
      }else if(prior)s.revisions=log.slice(-20);
    }
    for(const k of [...evidenceFields,'publishMode'])if(data.has(k))s[k]=data.get(k).trim();
    s.focusReasons=prefs.join(',');
    dlg.close();save();render();$('main').querySelector('[data-publish-settings]')?.focus({preventScroll:true});
  };
  dlg.onclose=()=>{if(!dlg.open)form.replaceChildren()};
  dlg.showModal();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-publish-settings]'))openNotes()});
function previewRows(){
  return state.stocks.map((s,i)=>{
    const flags=reviewFlags(publicationRecord(s)),mode=defaultCoverage(s);
    return `<div class="v5-choice"><label>${esc(s.company||s.ticker)}<select data-mode="${i}">${publicationOptions(mode)}</select></label>
    ${Object.keys(cycleValues(s)).length||lastStudy(s)?.stockCycle?`<label><input type="checkbox" autocomplete="off" value="${esc(s.id)}"> Include Stock Cycle Assessment</label>`:''}
    ${s.cycleHistory?.length||lastStudy(s)?.cycleHistory?.length?`<label><input data-share-history type="checkbox" autocomplete="off" value="${esc(s.id)}"> Also include prior assessments</label>`:''}
    ${flags.length?`<details><summary>${flags.length} review reminders</summary><ul>${flags.map(f=>'<li>'+esc(f)+'</li>').join('')}</ul></details>`:''}</div>`;
  }).join('');
}
function selectPublication(library,modes){
  const stocks=[];
  for(const [i,s] of library.stocks.entries()){
    const coverage=modes?.[i]??s.publishMode??'Published';
    if(!coverageModes.includes(coverage))throw Error('Choose a publication status.');
    if(coverage==='Draft'||coverage==='Archived')continue;
    if(coverage==='Under research'){
      stocks.push({...blank(),company:s.company,ticker:s.ticker,sector:s.sector,category:s.category,coverage});continue;
    }
    if(coverage==='Under review'){
      const prior=lastStudy(s);
      if(!prior||profileOnly(prior))throw Error('No earlier published study for '+s.company+'. Choose Draft or Under research.');
      stocks.push({...prior,id:s.id,coverage,reviewAsOf:prior.reviewAsOf||publicData.publishedAt.slice(0,10)});continue;
    }
    if(governanceReview(s))throw Error('Resolve the flagged governance answers for '+s.company+' in Stage 02 before publishing.');
    stocks.push({...s,coverage});
  }
  return {...library,stocks};
}
function validateLogs(d){
  if(Object.hasOwn(d,'coverage')&&!['Published','Under review','Under research'].includes(d.coverage))throw Error('Invalid publication status');
  if(d.publicChangeDate&&!validOrderDate(d.publicChangeDate)||d.reviewAsOf&&!validOrderDate(d.reviewAsOf))throw Error('Invalid publication date');
  if(Object.hasOwn(d,'cycleHistory')&&(!d.stockCycle||!Array.isArray(d.cycleHistory)||d.cycleHistory.length>24||
    !d.cycleHistory.every(item=>{if(!item||!validOrderDate(item.date))return false;const {date,...phase}=item;return validCycle(phase)})))throw Error('Invalid assessment history');
  if(Object.hasOwn(d,'revisions')&&(!Array.isArray(d.revisions)||d.revisions.length>20||
    !d.revisions.every(item=>exactKeys(item,['date','note'])&&validOrderDate(item.date)&&typeof item.note==='string')))throw Error('Invalid revision log');
}
function visibleLogs(s,d,history){
  if(history&&d.stockCycle&&s.cycleHistory?.length)d.cycleHistory=s.cycleHistory.slice(-24).map(item=>({date:item.date,...cycleValues({stockCycle:item})}));
  if(s.revisions?.length)d.revisions=s.revisions.slice(-20).map(({date,note})=>({date,note}));
  validateLogs(d);
}
function profileSummary(s){
  return `<section class="company4 overview31"><div class="panel4 v5-profile"><div class="eyebrow">Company profile</div><h2>${esc(s.company||s.ticker)}</h2>
  <p>${esc([s.ticker,s.sector,s.category].filter(Boolean).join(' · '))}</p><h3>Research in progress</h3>
  <p>Coverage has started. A valuation and research findings have yet to be published.</p>
  <button type="button" data-view="public">Return to watchlist</button></div></section>`;
}

