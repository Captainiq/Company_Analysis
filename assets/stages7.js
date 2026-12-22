// Research stages 01–04. Editors use the workspace draft. Derived fields are never stored as quotes.
const Stages7=(()=>{
  const screeningKeys=['signalRsi','screeningDate','screeningPrice','screeningHigh','screeningCapCr',
    'sectorComparison','watchlistReason','dailyValueMn'];
  const assumptionKeys=['modelDate','valuationDriver','sensitivity','valuationRevisionReason','valuationReviewDate'];
  const reasonKeys=['reasonSeverity','reasonDirection','reasonSource','reasonDate'];
  const kpiKeys=['managementTarget','targetPeriod','kpiSource'];
  const firstDate=value=>validOrderDate(value)?date4(value):'—';
  const line=(name,value)=>`<div><dt>${esc(name)}</dt><dd>${esc(filled(value)?value:'—')}</dd></div>`;
  const facts=items=>`<dl class="facts74">${items.filter(([,v])=>filled(v)&&v!=='—').map(pair=>line(...pair)).join('')}</dl>`;
  const bounded=(s,key,label,min,max)=>f(s,key,label,'number').replace('step="any"',
    `step="any" min="${min}"${max!=null?' max="'+max+'"':''}`);
  const dated=(s,key,label)=>f(s,key,label,'date').replace('type="date"',`type="date" max="${today()}"`);
  const delta=(a,b)=>num(a)!=null&&num(a)>=0&&pos(b)?(num(a)/num(b)-1)*100:null;
  const measured=(n,unit)=>num(n)==null?'—':fmt(num(n))+unit;
  function screening(s){
    const canCopy=!publishedDetail()&&validOrderDate(s.asOf)&&s.asOf<=today()&&pos(s.price);
    return card('At screening','These readings stay fixed when market data refreshes. Both checks are optional.',
      `<div class="screen74">
        ${canCopy?`<button type="button" data-copy-screen>Use ${date4(s.asOf)} close${pos(s.cap)?' & cap':''}</button>`:''}
        <div class="grid three">
          ${dated(s,'screeningDate','Screening date')}
          ${bounded(s,'screeningPrice','Screening closing price (₹)',0.000001)}
          ${bounded(s,'screeningHigh','52-week high at screening (₹)',0.000001)}
          ${bounded(s,'signalRsi','Weekly RSI at screening',0,100)}
          ${bounded(s,'screeningCapCr','Market cap at screening (₹ Cr)',0.000001)}
          ${bounded(s,'dailyValueMn','Average daily traded value (₹ million)',0)}
          ${f(s,'sectorComparison','Sector performance comparison','text',[],true,'Company vs. sector over the same period')}
          ${f(s,'watchlistReason','Reason for entering watchlist','textarea',[],true)}
        </div><div id="screenMetrics74">${screenMetrics(s)}</div></div>`);
  }
  function screenMetrics(s){
    const historical=filled(s.screeningDate)||filled(s.screeningPrice)||filled(s.screeningCapCr);
    const cap=historical?num(s.screeningCapCr):screeningCap(s);
    const rsi=num(s.signalRsi),fall=pos(s.screeningPrice)?delta(s.screeningPrice,s.screeningHigh):null;
    const read=(name,value,known,met)=>`<div><dt>${name}</dt><dd>${esc(value)}<span class="tag74" data-state="${known&&met?'yes':''}">${!known?'Unknown':met?'Met':'Outside'}</span></dd></div>`;
    return `<dl class="checks74">
      ${line('Fall from 52-week high',difference4(fall))}
      ${read('Weekly RSI below 30',fmt(rsi),rsi!==null&&rsi>=0&&rsi<=100,rsi<30)}
      ${read((historical?'Screening':pos(s.cap)?'Current':'Available')+' cap above ₹5,000 Cr',cap>0?'₹'+fmt(cap,0)+' Cr':'—',cap>0,cap>5000)}
    </dl>${fall>0?'<p class="hint">Check the high. The screening close exceeds it.</p>':''}`;
  }
  function screenRead(root,s){
    const block=root.querySelector('.screen74');
    if(!block)return;
    if(publishedDetail()&&!screeningKeys.some(k=>filled(s[k])))return block.closest('.card').remove();
    block.innerHTML=screenMetrics(s)+facts([
      ['Screening date',firstDate(s.screeningDate)],['Screening close',Investor.price(s.screeningPrice)],
      ['52-week high',Investor.price(s.screeningHigh)],['Daily traded value',num(s.dailyValueMn)==null?'':'₹'+measured(s.dailyValueMn,' million')],
      ['Sector comparison',s.sectorComparison],['Watchlist reason',s.watchlistReason]]);
  }
  function updateScreen(s){
    const node=$('screenMetrics74');
    if(node)node.innerHTML=screenMetrics(s);
  }
  $('main').addEventListener('click',e=>{
    if(!e.target.closest('[data-copy-screen]')||!canManage()||!editing||publishedDetail()||view!=='workflow'||step!==0)return;
    const s=current();
    if(!validOrderDate(s.asOf)||s.asOf>today()||!pos(s.price))return;
    const keys={screeningDate:s.asOf,screeningPrice:s.price};
    if(pos(s.cap))keys.screeningCapCr=s.cap;
    if(Object.keys(keys).some(k=>filled(s[k])&&s[k]!==keys[k])&&!confirm('Replace the saved screening date and market readings with this close?'))return;
    for(const [key,value] of Object.entries(keys))$('f_'+key).value=s[key]=value;
    updateScreen(s);
  });

  function reasonEditor(s,i){
    return grid(f(s,'horizon'+i,'Nature','select',['','Temporary','Structural','Uncertain']),
      f(s,'reasonSeverity'+i,'Severity','select',['','Low','Medium','High']),
      f(s,'reasonDirection'+i,'Direction','select',['','Improving','Unchanged','Worsening','Insufficient evidence']),
      dated(s,'reasonDate'+i,'Assessment date'),
      f(s,'reasonNotes'+i,'Supporting evidence','textarea',[],true),
      f(s,'reasonSource'+i,'Source URL','url',[],true,'https://…'));
  }
  function source(value){
    if(!filled(value))return '';
    try{
      const url=new URL(value);
      if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)
        return `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(url.hostname)} ↗</a>`;
    }catch{}
    return esc(value);
  }
  function reasonTable(s){
    const rows=orderedReasons(s);
    if(!rows.length)return '<p class="hint">No reasons selected.</p>';
    return `<div class="reasons74"><div class="reason74 labels74" aria-hidden="true"><span>Reason</span><span>Nature</span><span>Severity</span><span>Direction</span></div>
    ${rows.map(({r,i})=>{
      const note=s['reasonNotes'+i],url=source(s['reasonSource'+i]),date=firstDate(s['reasonDate'+i]);
      const column=(label,key)=>`<span><small>${label}</small>${esc(s[key+i]||'—')}</span>`;
      return `<details><summary class="reason74"><strong>${esc(r)}</strong>
        ${column('Nature','horizon')}${column('Severity','reasonSeverity')}${column('Direction','reasonDirection')}</summary>
        <div class="evidence74"><b>Supporting evidence</b><p>${esc(note||'No evidence recorded.')}</p>
          ${date!=='—'?'Assessed '+date+' ':''}${url}</div></details>`;
    }).join('')}</div>`;
  }
  function commodities(s){
    if(publishedDetail())return '';
    const prior=(s.archivedMonitors||[]).filter(r=>r.type==='Raw material price declines');
    if(!s.commodities.length&&!prior.length&&s.reasonYes2!=='Yes')return '';
    const charts=(r,kinds)=>kinds.filter(k=>historyStats(r,k).v.some(v=>v!=null)).map(k=>
      `<div class="kpi-chart">${historyChart(r,k)}</div><p class="hint">${k==='q'?'QoQ':'MoM'} ${historyStats(r,k).latest} · YoY ${historyStats(r,k).span}</p>`).join('');
    const archive=prior.map(r=>`<details class="history74"><summary>${esc(r.item||'Raw material')} · Archived</summary>
      ${charts(r,['q'])}${facts([['Unit',r.unit],['Source / notes',r.notes]])}</details>`).join('');
    const rows=s.commodities.map((r,i)=>{
      const input=(name,label)=>arrayfield('commodities',i,r,name,label);
      return `<div class="record"><div class="row"><h3>${esc(r.name||'Commodity')}${r.unit?' · '+esc(r.unit):''}</h3>
        <button class="remove" data-remove="commodities" data-index="${i}">Remove</button></div>
        ${editing?grid(input('name','Commodity'),input('unit','Price unit'))+historySection(r,i,'m','commodities')+
        historySection(r,i,'q','commodities')+input('notes','Source / notes'):
        charts(r,['m','q'])+facts([['Source / notes',r.notes]])}</div>`;
    }).join('');
    return card('Commodity price tracking','Private · Monthly and quarterly input costs',rows+archive+
      '<button type="button" data-add="commodities">+ Add commodity</button>');
  }
  function reasonsRead(root,s){
    const reasons=root.querySelector('.reasons74-editor')?.closest('.card');
    if(!reasons)return;
    reasons.querySelector('.hint')?.remove();
    reasons.querySelector('.reasons74-editor').outerHTML=reasonTable(s);
    const minor=root.querySelector('.minor74');
    if(minor&&!filled(s.complianceDelay))minor.remove();
  }

  // Only the owner can retain a revision. Never archive a quote refresh or an abandoned draft.
  const history=s=>Array.isArray(s.valuationHistory)?s.valuationHistory:[];
  const previous=s=>Values7.previous(s);
  function valuationEditor(s){
    return `<div class="valuation74-editor"><h3>Valuation review</h3><div class="grid">
      ${dated(s,'modelDate','Valuation date')}
      ${f(s,'valuationReviewDate','Valuation review date','date')}
      ${f(s,'valuationDriver','Key valuation driver')}
      ${f(s,'sensitivity','Key valuation sensitivity')}
      ${f(s,'valuationLevelRating','Valuation rating · owner only')}
      ${history(s).length?'':bounded(s,'previousFairValue','Previous fair value (₹)',0.000001)}
      ${f(s,'valuationRevisionReason','Valuation revision reason','textarea',[],true)}
      </div><p class="hint">Applying a revised estimate requires confirmation. Previous valuations stay in your private research.</p></div>`;
  }
  function confirmRevision(s,snapshot){
    const before=JSON.parse(snapshot).stocks.find(row=>row.id===s.id);
    if(!before)return false;
    const prior=valuation(before).base,next=valuation(s).base;
    const revised=prior!==next||['bearValue','bullValue'].some(k=>num(s[k])!==num(before[k]))||
      before.method!==s.method||before.modelDate!==s.modelDate;
    if(!revised)return true;
    const quote=()=>{s.valuationQuote={price:s.price||'',asOf:s.asOf||''}};
    if(prior==null){if(next!=null)quote();return true}
    if(!confirm(`Confirm revised valuation for ${s.company||s.ticker}?\n\nFair value  ${Investor.price(prior)} → ${Investor.price(next)}\nThe previous valuation will be kept in private history.`))return false;
    quote();
    const keys=['method','price','asOf','valuationQuote','manualBase','bearValue','bullValue','valuationLevelRating',...assumptionKeys,
      ...Object.keys(before).filter(k=>k.startsWith('scrap'))];
    const priorInputs=Object.fromEntries(keys.filter(k=>Object.hasOwn(before,k)).map(k=>[k,before[k]]));
    s.valuationHistory=[...history(before),{...priorInputs,fairValue:prior,previousFairValue:previous(before),
      replacedOn:today(),replacementReason:s.valuationRevisionReason||''}];
    return true;
  }
  function reviewFacts(s){
    const fair=valuation(s).base,prev=previous(s);
    return facts([['Valuation date',firstDate(s.modelDate)],['Review date',firstDate(s.valuationReviewDate)],
      ['Valuation rating',publishedDetail()?null:s.valuationLevelRating],
      ['Previous fair value',Investor.price(prev)],['Fair value revision',difference4(delta(fair,prev))],
      ['Key driver',s.valuationDriver],['Sensitivity',s.sensitivity],['Revision reason',s.valuationRevisionReason]]);
  }
  function historyPanel(s){
    if(publishedDetail()||!history(s).length)return '';
    return `<details class="history74"><summary>Private valuation history · ${history(s).length}</summary>
      ${history(s).slice().reverse().map(r=>`<article><h4>${esc(Investor.price(r.fairValue))} · ${esc(r.method)} · Replaced ${firstDate(r.replacedOn)}</h4>${facts([
        ['Valuation date',firstDate(r.modelDate)],['Bear',Investor.price(r.bearValue)],['Bull',Investor.price(r.bullValue)],
        ['Closing price',Investor.price(r.valuationQuote?.price??r.price)],['Rating',r.valuationLevelRating],['Key driver',r.valuationDriver],
        ['Sensitivity',r.sensitivity],['Reason for replacing',r.replacementReason]])}</article>`).join('')}</details>`;
  }
  function scenarios(s){
    const base=valuation(s).base;
    return `<table class="table74 scenarios74" aria-label="Valuation scenarios"><thead><tr><th scope="col">Scenario</th><th scope="col">Fair value</th>
        <th scope="col">Upside / downside</th></tr></thead><tbody>
      ${[['Bear',s.bearValue],['Base',base],['Bull',s.bullValue]].map(([name,value])=>
        `<tr><th scope="row">${name}</th><td>${num(value)!=null&&num(value)>=0?Investor.price(value):'—'}</td><td>${difference4(delta(value,s.price))}</td></tr>`).join('')}
        </tbody></table>${reviewFacts(s)}${Values7.panel(s)}${historyPanel(s)}`;
  }

  const choices={Higher:'Higher is better',Lower:'Lower is better','Target range':'Target range',
    'Context dependent':'Context dependent','Closer to zero':'Closer to zero',Review:'Context dependent'};
  const direction=r=>choices[r.direction]||'Not assessed';
  const displayTrend=t=>t==='—'?'Insufficient data':t==='Flat'?'Stable':t;
  const percentUnit=r=>/^(%|pct\.?|percent(?:age)?)$/i.test(String(r.unit||'').trim())||
    (/\bmargin\b/i.test(r.name||'')&&(!filled(r.unit)||String(r.unit).includes('%')))?'%':r.unit||'';
  function kpiEditor(r,i){
    const entry=(key,title,type)=>arrayfield('kpis',i,r,key,title,type);
    const select=arrayfield('kpis',i,r,'direction','Preferred direction','select',
      ['','Higher','Lower','Target range','Context dependent','Closer to zero'])
      .replace(/(<option [^>]*>)(Higher|Lower)(<\/option>)/g,(_,a,key,b)=>a+choices[key]+b);
    return select+`<div class="range74 grid wide" ${r.direction==='Target range'?'':'hidden'}>
      ${entry('targetMin','Target minimum','number')}${entry('targetMax','Target maximum','number')}</div>
      ${arrayfield('kpis',i,r,'primary','Primary leading indicator','select',['','Yes']).replace('Select…','No')}
      ${entry('managementTarget','Management target')}${entry('targetPeriod','Target period')}
      ${entry('kpiSource','Source')}`;
  }
  function kpiInput(s,r,el){
    if(el.dataset.field==='primary'&&r.primary==='Yes'){
      for(const other of s.kpis)if(other!==r)delete other.primary;
      for(const field of $('main').querySelectorAll('[data-field="primary"]'))if(field!==el)field.value='';
    }
    const record=el.closest('.record'),box=record?.querySelector('.range74');
    if(!box)return;
    box.hidden=r.direction!=='Target range';
    const min=num(r.targetMin),max=num(r.targetMax);
    box.querySelector('[data-field="targetMax"]').setCustomValidity(
      !box.hidden&&min!=null&&max!=null&&min>max?'Maximum must be at least the minimum.':'');
  }
  function kpiInfo(r){
    const range=r.direction==='Target range'?fmt(num(r.targetMin))+' – '+fmt(num(r.targetMax)):'';
    return facts([['Management target',r.managementTarget],['Target period',r.targetPeriod],['Target range',range],
      ['Supporting notes',r.notes]])+(r.kpiSource?`<p class="trend-source"><strong>Source</strong> ${source(r.kpiSource)}</p>`:'');
  }
  function indicators(s,i,tools){
    const rows=s.kpis.map((r,j)=>{
      const {q,y,trend}=kpiStats(r),available=Array.from({length:6},(_,n)=>chartValue(r,n)).filter(n=>n!=null).length;
      return `<tr><th scope="row"><button type="button" data-kpi-pick="${j}" aria-pressed="${i===j}" aria-controls="selected74">
        ${esc(kpiLabel(r,j))}${r.primary==='Yes'?'<span class="tag74">Primary</span>':''}</button></th>
        <td data-label="Latest">${esc(recordedValue(r,5))}</td><td data-label="QoQ">${esc(q)}</td><td data-label="YoY">${esc(y)}</td>
        <td data-label="Direction"><span class="kpi-trend" data-level="${trend}">${displayTrend(trend)}</span></td>
        <td data-label="Data">${available} of 6 quarters available</td></tr>`;
    }).join('');
    return `<section class="card indicators74"><div class="head74"><h3>KPI summary</h3>${tools}</div>
      <table class="table74 kpis74"><thead><tr>${['KPI name','Latest value','QoQ','YoY','Direction','Data availability'].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead>
        <tbody>${rows}</tbody></table></section><section class="card trend-focus" id="selected74" aria-label="Selected indicator">${trendDetail(s,i)}</section>`;
  }
  function kpiPulse(s){
    const f=Investor.facts(s,s);
    const pending=s.kpis.filter(r=>filled(r.name)).length-f.known;
    if(!pending&&!f.known&&publishedDetail())return '';
    const text=f.known?`${f.improving} of ${f.known} improving`:'Insufficient data';
    return `<section class="pulse74"><div><h3>KPI improvement</h3><strong>${text}</strong>${pending?' · '+pending+' pending':''}</div>
      <button type="button" data-step="3">KPI Trends →</button></section>`;
  }

  // The review toggle is private. Re-export a frozen guest record only with its own fields.
  function extendPublic(s,d){
    const share=s.shareStageDetails===true||guestStudies.has(s);
    function copy(from,to,keys){
      for(const key of keys)if(filled(from[key]))to[key]=String(from[key]);
    }
    for(const {i} of declineReasons){
      if(s['reasonYes'+i]!=='Yes')delete d['horizon'+i];
      else if(share)copy(s,d,reasonKeys.map(k=>k+i));
    }
    if(share){
      copy(s,d,[...screeningKeys,...assumptionKeys,'complianceDelay']);
      if(pos(previous(s)))d.previousFairValue=String(previous(s));
    }
    s.kpis.forEach((r,i)=>{
      const out=d.kpis[i];
      if(r.primary==='Yes')out.primary='Yes';
      if(r.direction==='Target range')copy(r,out,['targetMin','targetMax']);
      if(share)copy(r,out,kpiKeys);
    });
  }
  function validate(d){
    if(d.kpis.filter(r=>r.primary==='Yes').length>1||d.kpis.some(r=>Object.hasOwn(r,'primary')&&r.primary!=='Yes'))
      throw Error('Choose only one primary KPI.');
    for(const key of ['screeningDate','valuationReviewDate',...declineReasons.map(({i})=>'reasonDate'+i)])
      if(d[key]&&!validOrderDate(d[key]))throw Error('Invalid research date.');
    for(const {i} of declineReasons)
      if(d['reasonYes'+i]!=='Yes'&&reasonKeys.some(key=>Object.hasOwn(d,key+i)))throw Error('Unselected reason details.');
  }
  return {commodities,screening,screenRead,updateScreen,reasonEditor,reasonsRead,valuationEditor,confirmRevision,scenarios,
    kpiEditor,kpiInput,kpiInfo,indicators,kpiPulse,direction,displayTrend,percentUnit,extendPublic,validate};
})();
