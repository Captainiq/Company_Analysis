// Public readers only. Saved studies are opt-in. The optional service stays disconnected in this build.
const readerEndpoint='';
const cycleHeaders=['Company','Price phase','Business phase','Valuation','Macro','Recovery note','Study'];
let readerMode='research',readerFilters={},readerSession='',readerConsent=false;
const readerSelection=new Set();
const readerKey='panapetty.public.saved.v1';
const publicReader=()=>accessMode==='guest'&&!previewSession;
const savedStudies=new Map();
let savedSessionOnly=false;
function studyKey(r){return encodeURIComponent((r.ticker||r.company).trim().toUpperCase())}
function studyVersion(i,legacy=false){
  // Ignore navigation state and the date-dependent editor defaults from blank().
  const {id,done,step,...data}=publicData.details[i]||{};
  if(!legacy){
    delete data.costHistoryMonth;
    delete data.costHistoryQuarter;
  }
  let h=2166136261;
  const payload=JSON.stringify([publicData.watchlist[i],data]);
  for(let j=0;j<payload.length;j++)h=Math.imul(h^payload.charCodeAt(j),16777619);
  return (h>>>0).toString(16);
}
function readSaved(){
  if(!publicReader()||savedSessionOnly)return;
  try{
    const rows=JSON.parse(localStorage.getItem(readerKey)||'[]');
    if(!Array.isArray(rows))return;
    savedStudies.clear();
    for(const a of rows)if(Array.isArray(a)&&a.length===2&&a.every(v=>typeof v==='string'))savedStudies.set(...a);
  }catch{}
}
function writeSaved(){
  if(!publicReader())return;
  try{localStorage.setItem(readerKey,JSON.stringify([...savedStudies]))}
  catch{savedSessionOnly=true;toast('Browser storage unavailable. Changes last for this session.');return}
  savedSessionOnly=false;
}
function readerOpened(i){
  if(!publicReader())return;
  reportEvent('study');
  readSaved();
  const key=studyKey(publicData.watchlist[i]);
  if(savedStudies.has(key)){savedStudies.set(key,studyVersion(i));writeSaved()}
}
function readerMatch(i){
  const d=publicData.details[i],row=publicData.watchlist[i];
  const diff=days(Investor.updated(row,d),today());
  for(const [k,v] of Object.entries(readerFilters)){
    if(!v)continue;
    if(k==='quick'){
      if(!Investor.matches(v,row,d))return false;
    }else if(k==='recovery'){
      if((d?.recoveryAssessment?.trim()?'Recorded':'Missing')!==v)return false;
    }else if(k==='recent'){
      if(diff==null||diff<0||diff>=7)return false;
    }else if(k==='saved'){
      const key=studyKey(row);
      if(!publicReader()||!savedStudies.has(key)||v==='Updated'&&savedStudies.get(key)===studyVersion(i))return false;
    }else if((d?.stockCycle?.[k]||'Not assessed')!==v)return false;
  }
  return true;
}
function cycleRow(attr,identity,d,link){
  const values=Object.keys(cycleLabels).map(k=>phaseName(d?.stockCycle?.[k])||'Not assessed');
  values.push(d?.recoveryAssessment?.trim()?'Recorded':'Missing');
  return `<tr${attr} class="v5-cycle"><td data-label="Company">${identity}</td>
    ${values.map((value,i)=>`<td data-label="${cycleHeaders[i+1]}">${esc(value)}</td>`).join('')}
    <td data-label="Study">${link}</td></tr>`;
}
function readerTools(){
  if(publicReader())readSaved();
  const ids=publicData.watchlist.map(studyKey);
  // Upgrade matching saves without marking the whole saved list as updated.
  if(publicReader()&&savedStudies.size){
    let migrated=false;
    ids.forEach((key,i)=>{
      const old=savedStudies.get(key);
      if(!old)return;
      const version=studyVersion(i);
      if(old!==version&&old===studyVersion(i,true)){
        savedStudies.set(key,version);
        migrated=true;
      }
    });
    if(migrated)writeSaved();
  }
  for(const key of readerSelection)if(!ids.includes(key))readerSelection.delete(key);
  const select=(k,label,choices)=>`<label>${label}<select data-reader-filter="${k}"><option value="">All</option>
    ${choices.map(v=>`<option value="${esc(v)}" ${readerFilters[k]===v?'selected':''}>${esc(phaseName(v))}</option>`).join('')}</select></label>`;
  const count=Object.keys(readerFilters).filter(k=>k!=='quick'&&readerFilters[k]).length;
  return `<div class="v5-reader">
    <div class="v5-tabs" role="group" aria-label="Watchlist columns">
    ${['research','valuation','cycle'].map((k,i)=>`<button type="button" data-columns="${k}" aria-pressed="${readerMode===k}">${['Research','Valuation','Stock cycle'][i]}</button>`).join('')}</div>
    <button type="button" id="compareStudies" ${readerSelection.size<2?'disabled':''}>Compare (${readerSelection.size}/3)</button>
    ${publicReader()?'<button id="savedReader" type="button">Saved ('+ids.filter(key=>savedStudies.has(key)).length+')</button>':''}
    <details><summary id="moreFilters">More filters${count?' ('+count+')':''}</summary>
    <div class="v5-options">
    ${Object.entries(cycleLabels).map(([k,v])=>select(k,v,[...PUBLIC_SCHEMA.stockCycle[k],'Not assessed'])).join('')}
    ${select('recovery','Recovery note',['Recorded','Missing'])}
    ${select('recent','Research date',['Last 7 days'])}
    ${publicReader()?select('saved','Saved studies',['Saved','Updated']):''}
    <button type="button" id="resetReader">Clear these filters</button></div></details></div>${Investor.quick(readerFilters.quick,publicReader())}`;
}
function readerActions(i){
  const row=publicData.watchlist[i],key=studyKey(row),saved=savedStudies.has(key);
  return `<div class="v5-actions">
    ${publicReader()?`<button type="button" data-save-study="${i}" aria-label="Save ${esc(row.company)}" aria-pressed="${saved}">${saved?'★ Saved':'☆ Save'}</button>
      ${saved&&savedStudies.get(key)!==studyVersion(i)?'<strong>Updated</strong>':''}`:''}
    <label><input type="checkbox" data-compare="${i}" aria-label="Compare ${esc(row.company)}" ${readerSelection.has(key)?'checked':''}>Compare</label></div>`;
}
function showReader(title,body){
  const dialog=$('readerDialog');
  dialog.innerHTML=`<h2 tabindex="-1" id="readerTitle">${title}</h2>${body}<footer><button type="button" data-reader-close>Close</button></footer>`;
  dialog.querySelector('[data-reader-close]').onclick=()=>dialog.close();
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;$('readerTitle').focus({preventScroll:true});
}
function compareStudies(){
  const ids=publicData.watchlist.flatMap((r,i)=>readerSelection.has(studyKey(r))?[i]:[]);
  if(ids.length<2||ids.length>3)return;
  const cols=ids.map(i=>{
    const row=publicData.watchlist[i],d=publicData.details[i];
    const pairs=[['Research update',date4(Investor.updated(row,d))],['Fair value',Investor.price(row.fair)],['Estimate vs. close',difference4(row.upside)],
      ...Object.entries(cycleLabels).map(([k,v])=>[v,phaseName(d?.stockCycle?.[k])||'Not assessed']),
      ['Recovery assessment',Investor.labels[Investor.statusKey(d)]],['Priority catalyst',Investor.catalysts(d)[0]?.title||'Not recorded']];
    const context=pairs.splice(-2);
    return `<article><h3>${esc(row.company)}</h3><dl>${pairs.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <details class="v5-history"><summary>Recovery &amp; rerating</summary>
      ${context.map(([label,text])=>`<p><b>${label}</b><br>${esc(text)}</p>`).join('')}</details></article>`;
  }).join('');
  showReader('Compare studies',`<p>Published estimates use different dates and methods. Review the underlying studies before interpreting gaps.</p><div class="v5-compare">${cols}</div>`);
  reportEvent('compare');
}
function rerenderReader(selector){
  render();
  document.querySelector(selector)?.focus({preventScroll:true});
}
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.id==='homeQuery'||el.id==='publicQuery')reportEvent('search');
  if(view!=='public')return;
  if(el.matches('[data-compare]')){
    const key=studyKey(publicData.watchlist[el.dataset.compare]);
    if(el.checked&&readerSelection.size===3){el.checked=false;toast('Compare up to three companies.');return}
    if(el.checked)readerSelection.add(key);else readerSelection.delete(key);
    $('compareStudies').textContent='Compare ('+readerSelection.size+'/3)';
    $('compareStudies').disabled=readerSelection.size<2;
  }else if(el.matches('[data-reader-filter]')){
    readerFilters[el.dataset.readerFilter]=el.value;
    const n=Object.keys(readerFilters).filter(k=>k!=='quick'&&readerFilters[k]).length;
    $('moreFilters').textContent='More filters'+(n?' ('+n+')':'');
    filterPublic();
  }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(view==='overview'&&publicReader()&&publishedDetail()&&b.hasAttribute('data-save-study')&&Number(b.dataset.saveStudy)===publicIndex){
    const saved=toggleSavedStudy(publicIndex);
    b.setAttribute('aria-pressed',String(saved));
    b.textContent=saved?'★ Saved':'☆ Save';
    return;
  }
  if(view!=='public')return;
  if(b.dataset.columns){
    readerMode=b.dataset.columns;rerenderReader('[data-columns="'+readerMode+'"]');
  }else if(b.id==='resetReader'){readerFilters={quick:readerFilters.quick};rerenderReader('#moreFilters')}
  else if(b.id==='compareStudies')compareStudies();
  else if(publicReader()&&b.hasAttribute('data-save-study')){
    const i=Number(b.dataset.saveStudy);
    toggleSavedStudy(i);
    rerenderReader('[data-save-study="'+i+'"]');
  }else if(publicReader()&&b.id==='savedReader')savedDialog();
});
function toggleSavedStudy(i){
  if(!publicReader())return false;
  readSaved();
  const key=studyKey(publicData.watchlist[i]);
  if(savedStudies.has(key))savedStudies.delete(key);
  else{savedStudies.set(key,studyVersion(i));toast('Saved on this device. Updates appear on your next visit.')}
  writeSaved();
  return savedStudies.has(key);
}
function savedDialog(){
  const remote=readerEndpoint?`<h3>Optional account</h3><p>Only saved public symbols and revision fingerprints sync. Keep your sign-in key private. It cannot be recovered.</p>
    ${readerSession?'<button data-api="push">Replace cloud list with this device</button><button data-api="pull">Add cloud saves to this device</button><button data-api="logout">Sign out</button><button data-api="delete">Delete account</button>':'<button data-api="create">Create account</button><label>Sign-in key<input type="password" autocomplete="off" id="readerSecret"></label><button data-api="login">Sign in</button>'}
    <p id="serviceMessage" role="status"></p>
    <label><input type="checkbox" id="readerConsent" ${readerConsent?'checked':''}> Share anonymous feature counts and performance ranges for this tab. No queries or company names.</label>`:'';
  showReader('Saved studies',`<p>${savedSessionOnly?'Browser storage unavailable. Changes last for this session.':'Saved on this device.'} Updated studies are marked until you open them.</p>
    <button data-list="Saved">Show saved</button> <button data-list="Updated">Show updated</button> <button data-list="">Show all</button>${remote}`);
  for(const b of $('readerDialog').querySelectorAll('[data-list]'))b.onclick=()=>{
    readerFilters={saved:b.dataset.list};publicQuery=publicSector='';$('readerDialog').close();rerenderReader('#savedReader');
  };
  if(!readerEndpoint)return;
  $('readerConsent').onchange=e=>{readerConsent=e.target.checked;observePerformance()};
  for(const b of $('readerDialog').querySelectorAll('[data-api]'))b.onclick=()=>accountAction(b);
}
async function accountAction(b){
  if(!readerEndpoint||!publicReader())return;
  const action=b.dataset.api;
  if(['delete','push'].includes(action)&&!confirm(action==='delete'?'Permanently delete this reader account?':'Replace the saved list on the server?'))return;
  const msg=$('serviceMessage');
  const body=action==='login'?{key:$('readerSecret').value.trim()}:action==='push'?{saved:[...savedStudies]}:{};
  b.disabled=true;
  try{
    const r=await fetch(readerEndpoint+'/'+action,{method:'POST',credentials:'omit',redirect:'error',
      headers:{'Content-Type':'application/json',...(readerSession?{Authorization:'Bearer '+readerSession}:{})},body:JSON.stringify(body)});
    if(!r.ok)throw Error();
    const result=await r.json();
    if(!publicReader()||!msg.isConnected||!$('readerDialog').open)return;
    if(result.session)readerSession=result.session;
    if(action==='pull'){for(const [id,v] of result.saved)savedStudies.set(id,v);writeSaved();render()}
    if(['logout','delete'].includes(action))readerSession='';
    savedDialog();
    $('serviceMessage').textContent=result.key?'Save this sign-in key now. It appears only once. '+result.key:'Done';
  }catch{msg.textContent='Request failed. Check your key or sign in again.'}
  finally{b.disabled=false}
}
$('readerDialog').addEventListener('close',()=>{if(!$('readerDialog').open)$('readerDialog').replaceChildren()});
function reportEvent(metric){
  if(!readerEndpoint||!readerConsent||previewSession||accessMode==='owner')return;
  fetch(readerEndpoint+'/event',{method:'POST',credentials:'omit',redirect:'error',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({metric})}).catch(()=>{});
}
let observers=[];
function observePerformance(){
  for(const observer of observers)observer.disconnect();
  observers=[];
  if(!readerConsent||!window.PerformanceObserver)return;
  for(const [type,label,good,poor] of [['largest-contentful-paint','lcp',2500,4000],['layout-shift','shift',.1,.25],['event','interaction',200,500]]){
    if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;
    const observer=new PerformanceObserver(list=>{
      for(const e of list.getEntries()){
        if(!publicReader()||e.hadRecentInput||type==='event'&&!e.interactionId)continue;
        const n=type==='event'?e.duration:type==='layout-shift'?e.value:e.startTime;
        reportEvent(label+(n<=good?'Good':n>poor?'Poor':'Moderate'));
        observer.disconnect();break;
      }
    });
    observer.observe({type,buffered:type==='largest-contentful-paint'});observers.push(observer);
  }
}


// Public shortcuts in the mobile More menu.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-short76]');
  if(!b)return;
  menu31(false);
  if(!publicReader())return;
  if(b.dataset.short76==='owner'){location.hash='owner';return}
  viewTo('public');
  if(b.dataset.short76==='saved')return savedDialog();
  if(readerSelection.size>=2)return compareStudies();
  readerMode='research';render();if($('mode81')?.getAttribute('aria-pressed')==='false')$('mode81').click();
  const box=document.querySelector('[data-compare]');
  if(box){box.focus();box.scrollIntoView({block:'center'})}
  toast('Select two or three studies, then choose Compare.');
});
