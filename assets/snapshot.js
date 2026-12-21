// Read-only projections from one study. Never look up a private counterpart of a public record.
const Snapshot7=(()=>{
  const {compact,catalysts}=Investor;
  const link=(step,label,attr='')=>`<button type="button" data-step="${step}" ${attr} class="snap-link">${esc(label)} <span aria-hidden="true">→</span></button>`;
  const field=(key,value,cls='')=>`<div><dt>${esc(key)}</dt><dd class="${cls}">${esc(value||'Not assessed')}</dd></div>`;
  const panel=(id,title,body,action='')=>body?`<section class="snap-panel snap-${id}" aria-labelledby="snap-${id}">
    <div class="snap-heading"><h3 id="snap-${id}">${esc(title)}</h3>${action}</div>${body}</section>`:'';
  const pending=message=>`<p class="snap-muted">${esc(message)}</p>`;
  function header(s,date,owner){
    const name=s.company||s.ticker||'Unnamed company';
    const labels=[s.company&&s.ticker!==s.company?s.ticker:'',s.sector,s.category].filter(Boolean);
    const saved=publicReader()&&savedStudies.has(studyKey(publicData.watchlist[publicIndex]));
    const actions=owner?`<button type="button" data-view="edit">Edit profile</button>
      <button type="button" data-publish-settings>Review &amp; sources</button>`:
      publicReader()?`<button type="button" class="snap-save" data-save-study="${publicIndex}" aria-pressed="${saved}">${saved?'★ Saved':'☆ Save company'}</button>`:'';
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
      <dl>${metric('Closing market price',pos(s.price)?Investor.price(s.price):'—',publicCloseDate(s))}
      ${metric('Estimated fair value',Investor.price(v.base),s.method||'Method not recorded')}
      ${metric('Implied upside/downside',difference4(v.up),'Fair value vs. close')}</dl>
    </section>${owner?marketInfo(s):''}`;
  }
  function riskList(s,cycle){
    const major=riskChecks.filter(([key])=>s[key]==='Yes');
    const known=riskChecks.every(([key])=>['Yes','No'].includes(s[key]));
    const flags=major.length?major.length+' flagged':governanceReview(s)||s.legacyRedFlag?'Review required':known?'None recorded':'Not assessed';
    const items=major.map(([key,label])=>[label,s[key+'Notes'],1]);
    if(['Headwind','Strong headwind'].includes(cycle.macroImpact))
      items.push([cycle.macroImpact==='Strong headwind'?'Strong macro headwind':'Macro headwind',s.companyMacroActivity,6]);
    if(['Weakening','Invalidated'].includes(s.thesisStatus))items.push(['Thesis '+s.thesisStatus.toLowerCase(),s.thesisContradictions,6]);
    if(cycle.businessPhase==='Deteriorating')items.push(['Business deterioration','',6]);
    return {flags,items:items.slice(0,3)};
  }
  function assessment(f,cycle,risks){
    const entries=[['Price phase',phaseName(cycle.pricePhase)],['Business phase',cycle.businessPhase],
      ['Valuation assessment',cycle.valuationView],['Macro impact',cycle.macroImpact],
      ['KPI improvement',f.known?f.improving+' of '+f.known+' improving':''],['Major risk flags',risks.flags]];
    if(!canManage()&&entries.every(([,v])=>!v||v==='Not assessed'))return '';
    return panel('assessment','Investment assessment',`<dl class="snap-grid">${entries.map(([name,value],i)=>
      field(name,value,!value||value==='Not assessed'?'snap-muted':i===5&&f.risk?'snap-risk':'')).join('')}</dl>`);
  }
  function reasons(s,owner){
    const chosen=orderedReasons(s).slice(0,3);
    const list=chosen.map(({r,i})=>`<li><div>${esc(r)}${i===3&&sellingConflict(s)?' <strong class="snap-risk">Under review</strong>':''}${s['horizon'+i]?`<small>${esc(s['horizon'+i])}</small>`:''}${filled(s['reasonNotes'+i])?`<p>${esc(compact(s['reasonNotes'+i],94))}</p>`:''}</div></li>`);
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
    const signals=(s.kpis||[]).filter(r=>filled(r.name)&&!hasZeroHistory(r));
    function example(trend){
      const r=signals.find(r=>kpiTrend(r)===trend);
      return r?`${r.name} · ${recordedValue(r,4)} → ${recordedValue(r,5)} QoQ`:'';
    }
    const summary=compact(marked.summary||rows.join('\n'),140);
    const evidence=marked.evidence||example('Improving');
    const weakness=marked.weakness||example('Deteriorating');
    const supporting=evidence?field(marked.evidence?'Supporting evidence':'Supporting evidence · KPI',compact(evidence,110)):'';
    const unresolved=weakness?field(marked.weakness?'Unresolved weakness':'Unresolved weakness · KPI',compact(weakness,110)):'';
    const edit=owner?`<button type="button" class="edit43" data-read-action="edit-review">${note?'Edit':'Add assessment'}</button>`:'';
    return panel('recovery','Recovery assessment',`${Investor.statusTag(s)}
      ${summary?`<p class="snap-summary">${esc(summary)}</p>`:!note&&!s.finalRecovery?pending('Not entered'):''}
      ${supporting||unresolved?`<dl>${supporting}${unresolved}</dl>`:''}
      ${note?'<button class="stage-link43 snap-link" type="button" data-step="1">Assessment notes →</button>':''}
      <button class="snap-link" type="button" data-step="6">Recovery evidence →</button>`,edit);
  }
  function catalystsPanel(list,owner){
    const points=list.map(({number,title,period})=>`<li><span>${esc(number)}</span><div>${esc(title)}${period?`<small>${esc(period)}</small>`:''}</div></li>`);
    return panel('catalysts','Rerating catalysts',points.length?`<ol class="snap-points">${points.join('')}</ol>`:
      owner?pending('No thesis recorded.'):'',link(5,'Stage 06','data-open-thesis aria-label="View full rerating thesis in Stage 06"'));
  }
  function riskPanel(risks,owner){
    const list=risks.items.map(([label,note,stage])=>`<li>${link(stage,label)}${filled(note)?`<p>${esc(compact(note,110))}</p>`:''}</li>`);
    return panel('risks','Key risks',list.length?`<ul>${list.join('')}</ul>`:owner?pending(risks.flags):'');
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
  function revisions(s,owner){
    const history=Array.isArray(s.revisions)?s.revisions:[];
    const changes=[{date:s.publicChangeDate,note:s.publicChangeNote},...history.slice().reverse()]
      .filter(x=>filled(x?.note));
    const row=x=>`<div>${validOrderDate(x.date)?`<time datetime="${x.date}">${date4(x.date)}</time>`:''}<p>${esc(x.note)}</p></div>`;
    const earlier=changes.slice(1).map(row).join('');
    return panel('revision','What changed since last review',changes.length?
      row(changes[0])+(earlier?`<details><summary>Earlier revisions (${changes.length-1})</summary>${earlier}</details>`:''):
      owner?pending('Add a revision note in Review & sources.'):'');
  }
  function monitor(s,f,leader,list,owner){
    const due=Investor.nextCatalyst(s,today(),false);
    const eventBased=Tracking7.timeline(s).find(x=>x.group===3);
    const undated=eventBased?{title:eventBased.row.name}:list.find(item=>!item.when);
    const catalyst=due?due.name+(due.name.includes(due.label)?'':' · '+due.label):undated?.title;
    const nextDate=d=>validOrderDate(d)&&d>=today()?date4(d):'';
    const review=nextDate(s.reviewDate)||(validOrderDate(s.reviewDate)?'Overdue · '+date4(s.reviewDate):'');
    const rows=[['Next important catalyst',compact(catalyst,104)],['Primary KPI',leader?.name],
      ['Next expected quarterly result',nextDate(s.nextResultsDate)],['Next research review',review]]
      .filter(([,value])=>value||owner);
    return panel('monitor','What to monitor next',rows.length?`<dl>${rows.map(([name,value])=>field(name,value||'Not recorded')).join('')}</dl>`:'');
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
    const risks=riskList(s,cycle),leader=primary(s),list=catalysts(s);
    const pairs=(...sections)=>sections.some(Boolean)?`<div class="snap-pair">${sections.join('')}</div>`:'';
    return `<section class="snapshot7">
      ${header(s,f.date,owner)}${prices(s,owner)}${assessment(f,cycle,risks)}
      ${pairs(reasons(s,owner),recovery(s,owner))}
      ${pairs(catalystsPanel(list,owner),riskPanel(risks,owner))}
      ${pairs(kpiPanel(leader,owner),diagram(cycle,owner))}
      ${pairs(revisions(s,owner),monitor(s,f,leader,list,owner))}
      ${navigation(s,owner)}${context(s,owner)}</section>`;
  }
  return {render};
})();
