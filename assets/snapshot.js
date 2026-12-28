// Read-only projections from one study. Never look up a private counterpart of a public record.
const Snapshot7=(()=>{
  const {compact,catalysts}=Investor;
  const link=(step,label,attr='')=>!canManage()?'':`<button type="button" data-step="${step}" ${attr} class="snap-link">${esc(label)} <span aria-hidden="true">→</span></button>`;
  const field=(key,value,cls='')=>`<div><dt>${esc(key)}</dt><dd class="${cls}">${esc(value||'Not assessed')}</dd></div>`;
  const panel=(id,title,body,action='')=>body?`<section class="snap-panel snap-${id}" aria-labelledby="snap-${id}">
    <div class="snap-heading"><h3 id="snap-${id}">${esc(title)}</h3>${action}</div>${body}</section>`:'';
  const pending=message=>`<p class="snap-muted">${esc(message)}</p>`;
  function header(s,date,owner){
    const name=s.company||s.ticker||'Unnamed company';
    const labels=[s.company&&s.ticker!==s.company?s.ticker:'',s.sector,s.category].filter(Boolean);
    const saved=publicReader()&&savedStudies.has(studyKey(publicData.watchlist[publicIndex]));
    const actions=owner?`<button type="button" data-view="edit">Edit profile</button>`:
      publicReader()?`<button type="button" class="snap-save" data-save-study="${publicIndex}" aria-pressed="${saved}">${saved?'★ Saved':'☆ Save'}</button>`:'';
    return `<header class="snap-header">
      <div><div class="snap-eyebrow">Investment Snapshot</div>
        <h2>${esc(name)}</h2><p>${labels.map(esc).join(' · ')}</p></div>
      <div class="overtools4">${actions}</div>
      <div class="snap-meta">${Investor.statusTag(s)}
        <span>Last research update <b>${date?date4(date):'Not recorded'}</b></span>
        ${owner?'':`<span>${previewSession?'Unpublished preview':'Published '+date4(publicData.publishedAt,true)} · Read-only</span>`}
      </div>
      ${s.coverage==='Under review'?`<p class="insight-alert">Under review · Showing the previous published study${s.reviewAsOf?' from '+date4(s.reviewAsOf):''}</p>`:''}
    </header>`;
  }
  function prices(s,owner){
    const v=valuation(s);
    const metric=(label,value,note)=>`<div><dt>${label}</dt><dd>${esc(value)}</dd><small>${esc(note)}</small></div>`;
    return `<section class="snap-values" aria-label="Valuation snapshot">
      <dl>${metric(owner?'Closing market price':'Close',pos(s.price)?Investor.price(s.price):'—',publicCloseDate(s))}
      ${metric(owner?'Estimated fair value':'Fair value',Investor.price(v.base),s.method||'Method not recorded')}
      ${metric(owner?'Implied upside/downside':'Value vs. close',difference4(v.up),owner?'Fair value vs. close':'')}</dl>
    </section>${owner?marketInfo(s):''}`;
  }
  function assessment(s,f,cycle){
    const entries=[['Price phase',phaseName(cycle.pricePhase)],['Business phase',cycle.businessPhase],
      ['Valuation assessment',cycle.valuationView],['Macro impact',cycle.macroImpact],
      ['KPI improvement',f.known?f.improving+' of '+f.known+' improving':''],['Major risk flags',Tracking7.riskFlags(s)]];
    if(!canManage()&&entries.every(([,v])=>!v||v==='Not assessed'))return '';
    return panel('assessment','Investment assessment',`<dl class="snap-grid">${entries.map(([name,value],i)=>
      field(name,value,!value||value==='Not assessed'?'snap-muted':i===5&&f.risk?'snap-risk':'')).join('')}</dl>`);
  }
  function reasons(s,owner){
    const chosen=owner?orderedReasons(s).slice(0,3):orderedReasons(s);
    const list=chosen.map(({r,i})=>`<li><div>${esc(r)}${i===3&&sellingConflict(s)?' <strong class="snap-risk">Under review</strong>':''}${filled(s['reasonNotes'+i])?`<p>${esc(owner?compact(s['reasonNotes'+i],94):s['reasonNotes'+i])}</p>`:''}</div></li>`);
    return panel('reasons','Why it fell',list.length?`<ol>${list.join('')}</ol>`:owner?pending('No reasons selected.'):'',
      link(1,'View all reasons','data-all-reasons'));
  }
  function recovery(s,owner){
    const note=recoveryText(s);
    if(!note&&!owner&&!s.finalRecovery)return '';
    const lines=note.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
    if(Investor.recovery(note)!=='unknown')lines.shift();
    // Respect explicit labels. Do not turn a condition in the analyst's note into a finding.
    const rows=[],marked={};
    for(const line of lines){
      const pair=line.match(/^(?:main )?(summary|supporting evidence|evidence|unresolved weakness|weakness)\s*:\s*(.+)$/i);
      if(!pair){rows.push(line);continue}
      const key=pair[1].toLowerCase().split(' ').pop();
      if(!marked[key])marked[key]=pair[2];
    }
    const summary=compact(marked.summary||rows.join('\n'),140);
    const supporting=marked.evidence?field('Supporting evidence',compact(marked.evidence,110)):'';
    const unresolved=marked.weakness?field('Unresolved weakness',compact(marked.weakness,110)):'';
    const edit=owner?`<button type="button" class="edit43" data-read-action="edit-review">${note?'Edit':'Add assessment'}</button>`:'';
    return panel('recovery','Recovery assessment',`${Investor.statusTag(s)}
      ${summary?`<p class="snap-summary">${esc(summary)}</p>`:!note&&!s.finalRecovery?pending('Not entered'):''}
      ${supporting||unresolved?`<dl>${supporting}${unresolved}</dl>`:''}`,edit);
  }
  function bulletItems(entries){
    return entries.flatMap(text=>String(text||'').split(/\r?\n/))
      .map(line=>line.trim().replace(/^(?:\d{1,2}[.)]|[-*•])\s+/,''))
      .filter(Boolean).map(title=>({title}));
  }
  function catalystsPanel(list,owner,upcoming=false){
    const points=list.map(({number,title,period})=>!owner?`<li>${esc(title)}</li>`:`<li><span>${esc(number)}</span><div>${esc(title)}${period?`<small>${esc(period)}</small>`:''}</div></li>`);
    return panel(upcoming?'upcoming':'catalysts',upcoming?'Upcoming Catalysts':'Rerating Thesis',points.length?!owner?`<ul class="bullets9">${points.join('')}</ul>`:`<ol class="snap-points">${points.join('')}</ol>`:
      owner?pending(upcoming?'No upcoming catalysts recorded.':'No thesis recorded.'):'',
      link(6,'Stage 07',upcoming?'data-open-upcoming aria-label="View upcoming catalysts in Stage 07"':
        'data-open-thesis aria-label="View full rerating thesis in Stage 07"'));
  }
  function macroPanel(s,cycle,owner){
    const note=compact(s.companyMacroActivity,210);
    const drivers=(s.macroDrivers||[]).filter(r=>filled(r.name)).slice(0,3);
    const rows=drivers.map(r=>{
      const detail=[r.direction,r.expectedImpact].filter(filled).join(' · ');
      return `<li><strong>${esc(compact(r.name,100))}</strong>${detail?`<small>${esc(detail)}</small>`:''}</li>`;
    });
    const impact=cycle.macroImpact;
    const label=impact&&!rows.length?`<strong>${esc(impact)}</strong>`:'';
    const body=label+(rows.length?`<ul>${rows.join('')}</ul>`:'')+(note?`<p>${esc(note)}</p>`:'');
    return panel('macro','Key Macro Driver',body||(owner?pending('No macro driver recorded.'):''),
      link(6,'Stage 07','aria-label="View company macro drivers in Stage 07"'));
  }
  function primary(s){
    const primary=leadingKpi7(s);
    if(primary||s.swing?.leadingKpi)return primary;
    return s.kpis.find(r=>filled(r.name)&&!hasZeroHistory(r)&&num(r.v5)!=null);
  }
  function kpiPanel(r,owner){
    const action=link(3,'Stage 04','aria-label="All KPIs in Stage 04"');
    if(!r||hasZeroHistory(r))return owner?panel('kpi','Primary leading KPI',pending(r?'History under review.':'No leading KPI recorded.'),action):'';
    const values=Array.from({length:6},(_,i)=>chartValue(r,i));
    if(!values.some(x=>x!=null))return owner?panel('kpi','Primary leading KPI',pending('No readings recorded.'),action):'';
    const stats=kpiStats(r);
    const changeText=x=>x!=='—'&&Number.parseFloat(x)>0&&!x.startsWith('+')?'+'+x:x;
    const body=`<h4>${esc(r.name)}</h4>${homeStudyChart(null,'snapshot',{sample:{r,values}})}
      <dl class="snap-changes">${field('QoQ change',changeText(stats.q))}${field('YoY change',changeText(stats.y))}
      ${field('Direction',Stages7.displayTrend(stats.trend))}</dl>`;
    return panel('kpi','Primary leading KPI',body,action);
  }
  function diagram(cycle,owner){
    if(!owner&&!cycle.pricePhase&&!cycle.businessPhase)return '';
    return panel('diagram','Stock cycle',cycleGraphic(cycle.pricePhase)+`<dl class="snap-phases">
      ${field('Price phase',phaseName(cycle.pricePhase))}${field('Business phase',cycle.businessPhase)}</dl>`,
      link(6,'Stage 07','aria-label="Stock cycle assessment in Stage 07"'));
  }
  function navigation(s,owner){
    return panel('navigation','Research navigation',`<nav class="snap-stages" aria-label="Explore research stages">${stages.map(([no,name],i)=>
      `<button type="button" data-step="${i}"><span>${no}</span>${esc(name)}${owner&&s.done[i]?'<b aria-label="Complete">✓</b>':''}</button>`).join('')}</nav>`);
  }
  function context(s,owner){
    const estimate=owner?null:publicCapEstimate(s);
    const cap=estimate?'₹'+estimate.amount+' Cr':pos(s.cap)?'₹'+fmt(num(s.cap),0)+' Cr':'';
    const last=eventRecords31(s).find(r=>r.date&&r.date<=today());
    const detail=[[estimate?'Estimated market cap':'Market cap',cap],['Equity shares (Cr)',sharesInCrore(s.equityShares)],
      ['Latest event',last?date4(last.date)+' · '+last.title:''],['Price source',s.marketQuote?.source]].filter(([,v])=>v);
    return `<footer class="snap-footer">
      ${detail.length?`<details><summary>Research details</summary><dl>${detail.map(([k,v])=>field(k,v)).join('')}</dl></details>`:''}
      ${researchNotes(s)}
      <p>Valuation estimates are uncertain. <button type="button" class="snap-link" data-method4>Methodology &amp; risks</button></p></footer>`;
  }
  function render(s){
    const owner=canManage()&&!publishedDetail(),cycle=cycleValues(s),f=Investor.facts(s,s);
    const leader=primary(s),list=owner?catalysts(s):bulletItems([s.reratingCatalyst]);
    const upcoming=owner?(s.upcoming||[]).filter(r=>filled(r.name)&&!Tracking7.closed(r))
      .slice(0,3).map((r,i)=>({number:(i+1)+'.',title:compact(r.name,98)})):bulletItems((s.upcoming||[]).filter(r=>!Tracking7.closed(r)).map(r=>r.name));
    const pairs=(...sections)=>sections.some(Boolean)?`<div class="snap-pair">${sections.join('')}</div>`:'';
    return `<section class="snapshot7">
      ${header(s,f.date,owner)}${prices(s,owner)}${assessment(s,f,cycle)}
      ${owner?pairs(reasons(s,owner),recovery(s,owner)):pairs(reasons(s,false),kpiPanel(leader,false))+recovery(s,false)}
      ${pairs(catalystsPanel(list,owner),catalystsPanel(upcoming,owner,true))}
      ${macroPanel(s,cycle,owner)}
      ${pairs(owner?kpiPanel(leader,true):"",diagram(cycle,owner))}
      ${owner?navigation(s,owner):''}${context(s,owner)}</section>`;
  }
  return {render};
})();
