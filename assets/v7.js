// Read-only projections. The caller supplies either a frozen public pair or a private study.
const Investor = (() => {
  const labels = {all:'Total companies', confirmed:'Recovery confirmed', early:'Early recovery',
    awaited:'Recovery awaited', deteriorating:'Deteriorating', unknown:'Not assessed', expansion:'Expansion', invalid:'Thesis invalidated'};
  const filters = {all:'All companies', value:'Undervalued', early:labels.early, confirmed:labels.confirmed,
    improving:'Improving KPIs', upcoming:'Upcoming catalysts', recent:'Recently updated',
    risk:'High risk', overdue:'Overdue research', saved:'Saved companies'};
  const money = new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const price = x => num(x)==null ? '—' : '₹'+money.format(num(x));

  // A heading is evidence. Matching a phrase inside a conditional sentence is not.
  function recovery(note){
    const heading = String(note||'').trim().split(/\r?\n/,1)[0].toLowerCase()
      .replace(/^#{1,6}\s+/,'').replace(/\*\*/g,'').replace(/\s+/g,' ')
      .replace(/^recovery (?:assessment|status)\s*:\s*/,'').replace(/[.:\s]+$/,'');
    if(/^(?:early (?:fundamental )?recovery)(?: phase)?(?:\s*[-–—]\s*(?:unconfirmed|not confirmed))?$/.test(heading))return 'early';
    if(/^(?:recovery confirmed|confirmed recovery)$/.test(heading))return 'confirmed';
    if(heading==='recovery awaited')return 'awaited';
    if(heading==='deteriorating')return 'deteriorating';
    return 'unknown';
  }
  function statusKey(detail){
    const status=detail?.finalRecovery;
    if(status==='Thesis Invalidated')return 'invalid';
    if(status==='Expansion')return 'expansion';
    return recovery(status||detail?.recoveryAssessment);
  }
  function statusTag(detail){
    const key=statusKey(detail);
    return `<span class="recovery7 tone-${key}">${labels[key]}</span>`;
  }
  function updated(row,detail){
    return [row?.researchDate,detail?.signalDate,detail?.publicChangeDate].filter(validOrderDate).sort().at(-1)||'';
  }
  const compact=(value,max=136)=>{
    const text=String(value||'').trim().replace(/\s+/g,' ');
    if(text.length<=max)return text;
    const head=text.slice(0,max-1);
    return (head.replace(/\s+\S*$/,'')||head)+'…';
  };
  function catalysts(s){
    const entries=(s?.thesisItems||[]).filter(r=>filled(r.description)&&!Tracking7.closed(r))
      .sort((a,b)=>Tracking7.priority(a)-Tracking7.priority(b));
    if(s?.thesisItems?.length)return entries.slice(0,3).map((r,i)=>({
      number:(i+1)+'.',title:compact(r.description,98),period:r.expectedPeriod||'',when:r.expectedPeriod||''}));
    // Preserve the original note and its order for legacy studies.
    return String(s?.reratingCatalyst||'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean).slice(0,3).map((line,i)=>{
      const match=line.match(/^(\d{1,3}[.)])\s+(.+)$/);
      const point=match?.[2]||line.replace(/^[•*-]\s+/,'');
      const period=point.match(/\b(?:(?:Q[1-4]|H[12])(?:\s*[-–]\s*(?:Q[1-4]|H[12]))?\s*)?FY\s*(?:20)?\d{2}\b|\b\d{4}-\d\d-\d\d\b/i)?.[0]||'';
      const title=compact(point.split(/:\s+/)[0],98);
      return {number:match?.[1]||(i+1)+'.',title,period:title.includes(period)?'':period,when:period};
    });
  }
  function nextCatalyst(detail,now=today(),includeGuidance=true){
    const scheduled=Tracking7.nextMilestone(detail,now);
    if(scheduled)return scheduled;
    let next=null;
    const consider=(value,name)=>{
      const when=Tracking7.period(value);
      if(when&&when.end>=now&&(!next||when.start<next.start))next={...when,name};
    };
    for(const item of catalysts(detail))consider(item.when,item.title);
    if(!next&&includeGuidance)for(const entry of Tracking7.available(detail,'Management guidance')){
      if(filled(entry.item)&&!['Met','Achieved','Missed','Withdrawn','Delayed','Unavailable'].includes(entry.outcome))
        consider(entry.guidancePeriod,entry.item);
    }
    return next;
  }
  function facts(row,detail,now=today()){
    const trends=(detail?.kpis||[]).filter(r=>r.name?.trim()&&!hasZeroHistory(r)).map(r=>combinedDirection(r)).filter(t=>t!=='—');
    const date=updated(row,detail),age=days(date,now),cycle=detail?.stockCycle;
    return {recovery:statusKey(detail),business:cycle?.businessPhase||labels.unknown,
      value:cycle?.valuationView==='Undervalued',date,age,upcoming:nextCatalyst(detail,now),
      risk:riskChecks.some(([k])=>detail?.[k]==='Yes'),
      improving:detail?.snapshotOnly==='Yes'&&Number.isSafeInteger(num(detail.snapshotImproving))?num(detail.snapshotImproving):trends.filter(t=>t==='Improving').length,
      known:detail?.snapshotOnly==='Yes'&&Number.isSafeInteger(num(detail.snapshotKnown))?num(detail.snapshotKnown):trends.length};
  }
  function matches(key,row,detail,now=today()){
    if(!key||key==='all')return true;
    if(key==='saved')return publicReader()&&savedStudies.has(studyKey(row));
    const f=facts(row,detail,now);
    switch(key){
      case 'early':case 'confirmed':return f.recovery===key;
      case 'recent':return f.age!=null&&f.age>=0&&f.age<7;
      case 'overdue':return validOrderDate(detail?.reviewDate)?detail.reviewDate<now:f.age!=null&&f.age>90;
      case 'improving':return f.improving>0;
      case 'upcoming':return !!f.upcoming||Tracking7.timeline(detail,now).some(x=>x.group===3&&filled(x.row.name));
      case 'risk':case 'value':return f[key];
      default:return false;
    }
  }
  function quick(selected='all',guest=false){
    const items=Object.entries(filters).filter(([key])=>key!=='saved'||guest);
    return `<div class="quick7" role="group" aria-label="Quick filters">
      <select aria-label="Quick filter">${items.map(([k,v])=>`<option value="${k}" ${selected===k?'selected':''}>${v}</option>`).join('')}</select>
      ${items.map(([k,v])=>`<button type="button" data-quick="${k}" aria-pressed="${selected===k}">${v}</button>`).join('')}
    </div>`;
  }
  const definitions=`<details class="rules7"><summary>How filters work</summary>
    <p>The owner selects recovery in Stage 07. Older studies use explicit assessment headings only. Undervalued uses the analyst’s stock cycle view. High risk requires a recorded major debt, governance or structural concern.</p>
    <p>Improving means at least one named KPI improved in the latest quarter compared with the previous quarter. The count includes only comparable indicators. Upcoming catalysts include open items from Stage 07 and dated rerating ideas or management guidance.</p>
    <p>Recently updated covers the last 7 calendar days. Overdue means the recorded review date has passed, or more than 90 days since the last update if no review date was set.</p></details>`;
  return {labels,compact,catalysts,nextCatalyst,price,recovery,statusKey,statusTag,updated,facts,matches,quick,definitions};
})();

let dashboardFilter='all';
function dashboard7(ids,filtered){
  const {watchlist:rows,details}=publicData;
  const counts=Object.fromEntries(Object.keys(Investor.labels).map(key=>[key,0]));
  counts.all=ids.length;
  const groups=new Map();
  for(const i of ids){
    const key=Investor.statusKey(details[i]);
    counts[key]++;
    groups.set(i,key);
  }
  $('dashboard7').hidden=false;
  $('totals81').innerHTML='<a href="#watchlist">Companies<strong>'+ids.length+'</strong></a><a href="#watchlist">Sectors<strong>'+watchSectors(ids.map(i=>rows[i])).length+'</strong></a><button type="button" id="early81" aria-pressed="'+(dashboardFilter==='early')+'">Early recovery<strong>'+counts.early+'</strong></button>';
  $('early81').onclick=()=>{document.querySelector('#statuses7 [data-recovery="early"]').click();$('early81').focus({preventScroll:true})};
  $('break81').querySelector('summary').textContent=dashboardFilter==='all'?'Recovery filters':'Filtered by '+Investor.labels[dashboardFilter];
  const buttons=$('statuses7');
  const shown=Object.entries(Investor.labels).filter(([k])=>!['expansion','invalid'].includes(k)||counts[k]>0);
  if(!shown.some(([k])=>k===dashboardFilter))dashboardFilter='all';
  const groupKey=shown.map(([k])=>k).join(',');
  if(buttons.dataset.groups!==groupKey)buttons.innerHTML=shown.map(([k,label])=>
    `<button type="button" aria-controls="samples4" class="tone-${k}" data-recovery="${k}"><span>${label}</span><strong></strong></button>`).join('');
  buttons.dataset.groups=groupKey;
  for(const b of buttons.children){
    const key=b.dataset.recovery;
    b.setAttribute('aria-pressed',String(key===dashboardFilter));
    b.querySelector('strong').textContent=counts[key];
  }
  const result=ids.filter(i=>dashboardFilter==='all'||groups.get(i)===dashboardFilter);
  const recent=filtered||dashboardFilter!=='all'?[]:result.filter(i=>details[i]&&Investor.updated(rows[i],details[i])&&Investor.updated(rows[i],details[i])<=today()).slice(0,3);
  $('recent7').hidden=!recent.length;
  $('updates7').innerHTML=recent.map(i=>{
    const row=rows[i],date=Investor.updated(row,details[i]);
    return `<a href="${researchHash4(i)}">${sectorIcon(sectorKey(row.sector))}<span>${esc(row.company||row.ticker)}
      <time datetime="${date}">${date4(date)}</time></span><b aria-hidden="true">→</b></a>`;
  }).join('');
  return result;
}
$('statuses7').addEventListener('click',event=>{
  const b=event.target.closest('[data-recovery]');
  if(!b)return;
  dashboardFilter=dashboardFilter===b.dataset.recovery?'all':b.dataset.recovery;
  resetHomeResults();
});
$('homeFilters').addEventListener('submit',event=>{
  event.preventDefault();
  if(accessBusy)return;
  if(!$('homeQuery').value.trim()&&!$('homeSector').value&&dashboardFilter==='all'){
    location.hash='watchlist';
    return;
  }
  resetHomeResults();
  $('homeStudies').focus({preventScroll:true});
  $('homeStudies').scrollIntoView({block:'start'});
});
const homeMenu7=$('homeMenu7');
function toggleLinks7(open){homeMenu7.setAttribute('aria-expanded',String(open))}
document.addEventListener('click',event=>{
  toggleLinks7(homeMenu7.contains(event.target)&&homeMenu7.getAttribute('aria-expanded')==='false');
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&homeMenu7.getAttribute('aria-expanded')==='true'){
    toggleLinks7(false);
    homeMenu7.focus();
  }
});
document.addEventListener('focusin',event=>{
  if(!event.target.closest('.cap4'))toggleLinks7(false);
});
$('ownerDialog4').addEventListener('close',()=>{
  if(homeMenu7.offsetWidth)homeMenu7.focus({preventScroll:true});
});

function investorTable7(rows,owner=false){
  const headings=['Company','Sector','Closing price','Fair value','Upside / downside','Business phase','Recovery status','KPI improvement','Research update'];
  const amount=text=>'<strong'+(text.length>8?' class="long7"':'')+'>'+text+'</strong>';
  const header=headings.map((name,i)=>`<th scope="col" class="c${i}">${i===8?'<button type="button" data-sort-update>Research update <span aria-hidden="true">↕</span></button>':name}</th>`).join('');
  return `<div class="table4 investor7"><table class="watchlist-table" aria-label="Company research">
    <thead><tr>${header}</tr></thead><tbody>${rows.map(item=>{
      const detail=owner?item:publicData.details[item],row=owner?item:publicData.watchlist[item];
      const v=owner?valuation(detail):null;
      const fair=owner?v.base:row.fair,upside=owner?v.up:row.upside;
      const f=Investor.facts(row,detail);
      const name=esc(row.company||row.ticker),sector=esc(sectorLabel(row.sector)),id=owner?esc(item.id):item;
      const attr=owner?'data-watch-id':'data-public-index',open=owner?'data-open':'data-public-open';
      const action=`type="button" ${open}="${id}"`;
      const title=detail?`<button ${action} class="name4">${name}</button>`:`<strong>${name}</strong>`;
      const controls=owner?`<span class="progress7">${status(item)}/${stages.length} stages</span>
        <details class="options82"><summary aria-label="Options for ${name}">•••</summary><button class="remove" type="button" data-delete="${id}" aria-label="Delete ${name}">Delete</button></details>`:readerActions(item);
      const link=detail?`<button ${action} class="study4" aria-label="View research for ${name}">View research <span aria-hidden="true">→</span></button>`:'Summary only';
      const improving=f.known?`${f.improving} of ${f.known}`:'Not assessed';
      return `<tr ${attr}="${id}">
        <td class="c0"><div class="identity7">${sectorIcon(sectorKey(row.sector))}
          <div>${title}<small>${esc(row.ticker)}<span>${row.ticker?' · ':''}${sector}</span></small></div></div><div class="rowTools7">${controls}</div></td>
        <td class="c1">${sector}</td>
        <td class="c2"><span class="label7">Closing price</span>${amount(Investor.price(detail?.price))}</td>
        <td class="c3"><span class="label7">Fair value</span>${amount(Investor.price(fair))}</td>
        <td class="c4"><span class="label7">Upside / downside</span>${amount(difference4(upside))}</td>
        <td class="c5"><span class="label7">Business phase</span>${esc(f.business)}</td>
        <td class="c6">${Investor.statusTag(detail)}</td>
        <td class="c7"><span class="label7">KPI improvement</span>${improving}${detail&&watchIndicator(detail).sample?watchTrend44(detail):""}</td>
        <td class="c8"><span class="label7">Last research update</span>${f.date?date4(f.date):'—'}<div class="rowLink7">${link}</div></td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
}

let ownerQuick7='all',ownerColumns7='research';
function ownerTools7(){
  return `<div class="toolbar82"><div class="v5-reader"><div class="v5-tabs" role="group" aria-label="Watchlist columns">
    ${['research','valuation'].map((k,i)=>`<button type="button" data-owner-columns="${k}" aria-pressed="${ownerColumns7===k}">${i?'Valuation & progress':'Research'}</button>`).join('')}
    </div></div><details class="filters82"><summary id="filterTitle82">Filters</summary>
    <div><div class="field"><label for="watchFilter">Research progress</label><select id="watchFilter"><option value="all" ${watchFilter==='all'?'selected':''}>All stages</option><option value="open" ${watchFilter==='open'?'selected':''}>In progress</option><option value="complete" ${watchFilter==='complete'?'selected':''}>Completed</option></select></div><div class="field"><span>Research criteria</span>${Investor.quick(ownerQuick7)}</div></div>
    </details></div>`;
}
function changeQuick7(key){
  if(view==='public')readerFilters.quick=key;
  else if(view==='watchlist'&&canManage())ownerQuick7=key;
  else return;
  for(const b of document.querySelectorAll('#main [data-quick]'))b.setAttribute('aria-pressed',String(key===b.dataset.quick));
  document.querySelector('#main .quick7 select').value=key;
  if(view==='public')filterPublic();
  else filterWatch();
}
$('main').addEventListener('click',event=>{
  const b=event.target.closest('[data-quick],[data-owner-columns]');
  if(!b)return;
  if(b.dataset.quick)changeQuick7(b.dataset.quick);
  else if(view==='watchlist'&&canManage()){
    ownerColumns7=b.dataset.ownerColumns;
    render();
    document.querySelector('[data-owner-columns][aria-pressed="true"]')?.focus({preventScroll:true});
  }
});
$('main').addEventListener('change',event=>{
  if(event.target.matches('.quick7 select'))changeQuick7(event.target.value);
});

// Public navigation reuses the existing routes, saved list and guest session.
const nav81=['Home','Watchlist','Saved','Macro','More'].map((name,i)=>{
  const path=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 6H21M3 12H21M3 18H21','M5 3H19V21L12 16L5 21Z','M3 20H21M5 16V11M12 16V4M19 16V8','M4 12H5M11 12H12M18 12H19'][i];
  return `<button type="button" data-go81="${name}">${watchIcon(path)}${name}</button>`;
}).join('');
$('access-gate').insertAdjacentHTML('beforeend','<nav class="nav81" aria-label="Mobile navigation">'+nav81+'</nav>');
$('bottom31').insertAdjacentHTML('afterend','<nav class="nav81 guest81" aria-label="Reader navigation" hidden>'+nav81+'</nav>');
document.querySelector('#access-gate .nav81 button').setAttribute('aria-current','page');
function layout81(){
  const nav=document.querySelector('.guest81');
  nav.hidden=!publicReader();
  if(nav.hidden)return;
  const active=view==='macro'?'Macro':view==='public'&&readerFilters.saved?'Saved':'Watchlist';
  for(const button of nav.children){
    if(button.dataset.go81===active)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  if(publishedDetail()){
    const kpi=document.querySelector('.snap-grid>div:nth-child(5) dd');
    const facts=Investor.facts(publicData.watchlist[publicIndex],current());
    if(kpi&&facts.known>0&&!kpi.querySelector('progress')){
      const bar=document.createElement('progress');
      bar.max=facts.known;
      bar.value=facts.improving;
      bar.setAttribute('aria-hidden','true');
      kpi.append(bar);
    }
  }
  if(view!=='public'||!$('filters4'))return;
  const tools=$('filters4').closest('.watch-tools');
  const card=tools.closest('.watch4');
  const box=$('sortBox4');
  box.append(card.querySelector('.sector-bar'),card.querySelector('.quick7'),card.querySelector('.v5-reader details'));
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.id='mode81';
  function compare(on){
    card.classList.toggle('compare81',on);
    toggle.textContent=on?'Done':'Compare ⇄';
    toggle.setAttribute('aria-pressed',String(on));
  }
  toggle.onclick=()=>compare(!card.classList.contains('compare81'));
  compare(readerSelection.size>0);
  const title=document.querySelector('.watch-title');
  title.append(toggle);
  if($('publicRefresh'))title.append($('publicRefresh'));
  if(publicSector||Object.values(readerFilters).some(v=>v&&v!=='all'))$('filters4').firstChild.textContent='Filters • ';
}
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-go81]')?.dataset.go81;
  if(!action||accessMode&&!publicReader())return;
  if(action==='More'){
    if(accessMode)menu31();
    else {toggleLinks7(true);$('access-gate').scrollTop=0;window.scrollTo(0,0);document.querySelector('#links7 button').focus()}
    return;
  }
  menu31(false);
  if(action==='Home'){location.hash='home';window.scrollTo(0,0);$('access-gate').scrollTop=0;return}
  if(action==='Macro'){location.hash='macro';return}
  readerFilters=action==='Saved'?{saved:'Saved'}:{};
  publicSector=publicQuery='';
  if(!accessMode)location.hash='watchlist';
  else {viewTo('public');window.scrollTo(0,0)}
});
