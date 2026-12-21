// Stages 05–07 use the same scoped draft, Apply, Cancel and encrypted save path as Stages 01–04.
const Monitoring7=(()=>{
  const T=Tracking7,{categories,statuses,recovery}=T.schema;
  const impacts=['Positive','Neutral','Negative','Uncertain'],priority=['High','Medium','Low'];
  const thesisStates=['Intact','Strengthening','Weakening','Under review','Invalidated'];
  const canEdit=()=>canManage()&&!publishedDetail();
  const date=d=>validOrderDate(d)?date4(d):'';
  const number=n=>num(n)==null?'':fmt(num(n));
  const hint=text=>`<p class="hint">${esc(text)}</p>`;
  const tag=t=>filled(t)?`<span class="tag75">${esc(t)}</span>`:'';
  const price=n=>num(n)==null?'':rs(num(n))+' Cr';
  const rate=n=>num(n)==null?'':pct(num(n));
  const information=rows=>`<dl class="facts75">${rows.filter(([,v])=>filled(v)).map(([label,v])=>
    `<div><dt>${esc(label)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  function source(v){
    if(!filled(v))return '';
    try{
      const u=new URL(v);
      if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)
        return `<a class="source75" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">Source · ${esc(u.hostname)} ↗</a>`;
    }catch{}
    return information([['Source',v]]);
  }
  const button=(action,label,attrs='')=>canEdit()?`<button type="button" data-read-action="${action}" ${attrs}>${esc(label)}</button>`:'';
  const add=(key,label)=>button('add-array','+ '+label,`data-array="${key}"`);
  const edit=(key,i,label='Edit')=>button('edit-record',label,`data-array="${key}" data-index="${i}"`);
  const section=(key,label='Edit')=>button('edit-section',label,`data-section="${key}"`);
  const addMonitor=(type,label)=>button('add-monitor','+ '+label,`data-type="${esc(type)}"`);
  const heading=(name,action)=>`<div class="head75"><h3>${esc(name)}</h3>${action||''}</div>`;
  const card75=(name,content,action='',cls='')=>`<section class="card track75 ${cls}">${heading(name,action)}${content}</section>`;
  const line=(label,text)=>filled(text)?`<div class="text75"><b>${esc(label)}</b><p>${esc(text)}</p></div>`:'';
  const empty=label=>hint('No '+label+' recorded.');
  const prefix=s=>(publishedDetail()?'published:'+publicIndex:'local:'+s.id)+':'+step+':';
  const disclosure=(s,k)=>`data-disclosure-key="${esc(prefix(s)+k)}" ${disclosureOpen.get(prefix(s)+k)?'open':''}`;
  function fold(s,k,title,meta,state,body,extra=''){
    return `<details class="fold75" ${disclosure(s,k)} ${extra}><summary>
      <span><strong>${esc(title||'Untitled')}</strong>${meta?`<small>${esc(meta)}</small>`:''}</span>${tag(state)}</summary>
      <div class="body75">${body}</div></details>`;
  }
  function availabilityPicker(s,type){
    if(!canEdit())return '';
    const a=availability(s,type);
    return `<div class="availability75" role="group" aria-label="${esc(type)} availability"><span>${esc(type)}</span><div>${['Available','Not Available'].map(v=>
      `<label><input type="radio" name="availability75-${esc(type)}" data-availability="${esc(type)}" value="${v}" ${v===a?'checked':''}>${v}</label>`).join('')}</div></div>`;
  }
  const journalLabels={name:'Catalyst',description:'Thesis',expectedPeriod:'Expected period',announcementDate:'Announcement',
    status:'Status',financialImpact:'Expected impact',targetValue:'Target',unit:'Unit',targetUnit:'Unit',priority:'Priority',
    actualAchievement:'Actual achievement',achievementDate:'Achievement date',nextReviewDate:'Review',guidancePeriod:'Period',
    revisedGuidance:'Statement',actualValue:'Actual',targetHigh:'Upper target',outcome:'Result',delayReason:'Delay reason',
    guidanceDate:'Announced',targetType:'Target type',targetRule:'Rule',item:'Category',relatedKpi:'Related KPI',
    guidanceSource:'Source',guidanceNotes:'Notes'};
  function history(r){
    if(!canEdit()||!r.trackingHistory?.length)return '';
    return `<details class="journal75"><summary>Previous versions · ${r.trackingHistory.length}</summary>${r.trackingHistory.slice().reverse().map(({prior,savedOn})=>
      `<article><strong>Before ${date(savedOn)}</strong>${information(Object.entries(prior).map(([k,v])=>[journalLabels[k]||k,v]))}</article>`).join('')}</details>`;
  }
  const meta=(...items)=>items.filter(filled).join(' · ');
  const linkLabel=(key,name)=>filled(key)?meta(name,key):'';
  function eventLog(s){
    const items=eventRecords31(s);
    const rows=items.map(e=>{
      const r=e.type==='Filing'?s.catalysts[e.index]:s.monitors[e.index];
      const category=r.eventCategory||e.type,c=s.upcoming.find(c=>c.catalystId&&c.catalystId===r.relatedCatalystId);
      const order=category==='Major order wins'?orderStats(r):null;
      const detail=information([['Category',category],['Event date',date(e.eventDate)],['Filing date',date(r.filingDate)],
        ['Impact',r.eventImpact],['Materiality',r.materiality],['Thesis',r.thesisImpact],['Status',r.confirm],
        ['Confidence',r.confidence],['Credit agency',r.creditAgency],['Rating action',r.creditRatingAction],
        ['Promoter',r.promoterName],['Transaction',r.ownershipAction],['Ownership change',rate(r.ownershipPct)]]);
      const amounts=order?information([['Order value',price(r.orderValue)],['Execution years',number(r.executionYears)],
        ['Operating margin',rate(r.orderMargin)],['Annual revenue',price(order.annual)],['Annual operating profit',price(order.profit)]]):'';
      const body=detail+line('Event summary',e.type==='Filing'?r.notes:r.eventSummary)+line('Status & next trigger',r.creditStatusTrigger)+
        (canEdit()&&Values7.kinds.includes(category)?information([['Ex-date',date(r.actionExDate)],['Shares before',r.sharesBefore],['Shares after',r.sharesAfter]]):'')+
        amounts+line('Financial impact',r.financialImpact)+source(r.eventSource)+information([['Event ID',r.eventId],
          ['Related catalyst',linkLabel(r.relatedCatalystId,c?.name)]])+
        (e.availability&&e.availability!=='Available'?hint('Retained record · '+e.availability):'')+
        edit(e.type==='Filing'?'catalysts':'monitors',e.index);
      return fold(s,'event:'+e.type+':'+e.index,e.title,meta(e.date?(e.eventDate?'':'Filed ')+date(e.date):'Undated',category,r.materiality),
        r.eventImpact||r.thesisImpact,body,`data-event-type31="${esc(e.type)}" ${e.type==='Filing'?`data-event-record="${e.index}"`:''}`);
    }).join('');
    const controls=canEdit()?`<div class="tools75">${add('catalysts','Add event')}${addMonitor('Major order wins','Order win')}
      ${addMonitor('Credit Rating','Credit rating')}${addMonitor('Promoter Action','Promoter action')}</div>`:'';
    const setup=canEdit()?`<details class="journal75" ${disclosure(s,'coverage')}><summary>Event coverage · ${stageMonitorNames[4].filter(k=>!!availability(s,k)).length} of 3 reviewed</summary>
      ${stageMonitorNames[4].map(k=>availabilityPicker(s,k)).join('')}${hint('Unavailable records remain in your library and are excluded from guest exports.')}</details>`:'';
    return card75('Event history',hint('Newest first by event date, then filing date when the event date is unknown.')+controls+
      (rows||'<p class="event-empty31">No events recorded yet.</p>')+setup,'','event31 company-events');
  }
  function thesis(s){
    const list=s.thesisItems.map((r,i)=>({r,i})).sort((a,b)=>T.priority(a.r)-T.priority(b.r));
    const manual=`<details class="journal75" ${disclosure(s,'rerating')}><summary>Original rerating notes</summary>
      ${line('Expected rerating catalyst',s.reratingCatalyst)}${section('rerating','Edit notes')}</details>`;
    const rows=list.map(({r,i})=>fold(s,'thesis'+i,r.description,meta(r.priority,r.expectedPeriod),r.status,
      information([['Related KPI',r.relatedKpi]])+line('Supporting evidence',r.evidence)+history(r)+edit('thesisItems',i))).join('');
    const body=rows+(s.reratingCatalyst||canEdit()?manual:'');
    return card75('Rerating Thesis',body||empty('rerating assumptions'),add('thesisItems','Add entry'),'thesis75');
  }
  function upcoming(s){
    const items=T.timeline(s);
    const list=T.groups.map((name,j)=>{
      const rows=items.filter(x=>x.group===j);
      if(!rows.length)return '';
      const body=rows.map(({row:r,when})=>{
        const i=s.upcoming.indexOf(r),linked=eventRecords31(s).find(x=>x.eventId&&x.eventId===r.relatedEventId);
        return fold(s,'upcoming'+i,r.name,meta(when?.label||r.expectedPeriod,r.priority,r.category),r.status,
          information([['Announced',date(r.announcementDate)],['Expected period',r.expectedPeriod],['Target',meta(r.targetValue,r.unit)],
            ['Achievement date',date(r.achievementDate)],['Next review',date(r.nextReviewDate)]])+
          line('Expected financial impact',r.financialImpact)+line('Actual achievement',r.actualAchievement)+line('Delay reason',r.delayReason)+
          source(r.source)+information([['Catalyst ID',r.catalystId],['Related event',linkLabel(r.relatedEventId,linked?.title)]])+
          history(r)+edit('upcoming',i));
      }).join('');
      return `<div class="group75"><h4>${name}<small>${rows.length}</small></h4>${body}</div>`;
    }).join('');
    return card75('Upcoming Catalysts',(list?hint('Open periods are grouped by their first remaining day. A period stays open until it ends.'):empty('scheduled catalysts'))+list,add('upcoming','Add catalyst'),'outlook75');
  }
  function guidance(s){
    const type='Management guidance',stats=T.deliveryStats(s);
    const summary=`<div class="delivery75"><div><small>Management delivery rate</small>
      <strong>${pct(stats.rate)}</strong><span>${stats.done} of ${stats.total} evaluated</span></div>
      <dl>${T.delivery.map(k=>`<div><dt>${k}</dt><dd>${stats.counts[k]}</dd></div>`).join('')}</dl></div>`;
    const rows=stats.rows.map(({row:r,result,ratio,eligible})=>{
      const i=s.monitors.indexOf(r),target=r.targetType==='Range'?meta([r.targetValue||'—',r.targetHigh||'—'].join(' – '),r.targetUnit):
        meta(r.targetType==='Numeric'?r.targetRule:'',r.targetValue,r.targetUnit);
      return fold(s,'guidance'+i,r.item,meta(r.guidancePeriod,r.targetType),result,
        line('Management statement',r.revisedGuidance)+information([['Announcement',date(r.guidanceDate)],['Target',target],
          ['Actual',filled(r.actualValue)?meta(r.actualValue,r.targetUnit):''],['Achievement',pct(ratio)],
          ['Recorded status',r.outcome],['Included in delivery rate',eligible?'Yes':'No']])+line('Notes',r.guidanceNotes)+
          source(r.guidanceSource)+history(r)+edit('monitors',i));
    }).join('');
    const next=stats.rows[0]?.row;
    const action=button('edit-guidance',next?'Review guidance':'+ Add guidance',next?`data-index="${s.monitors.indexOf(next)}"`:'');
    const imported=monitorNamesForStage(s,5).includes('Other / imported catalysts')?
      `<details class="journal75"><summary>Imported milestones</summary>${availabilityPicker(s,'Other / imported catalysts')}${s.monitors.map((r,i)=>
        !Object.hasOwn(monitorGuide,r.type)?line(r.type,r.item)+information([['Observed',r.observed],['Expected',r.expected],['Notes',r.notes]])+edit('monitors',i):'').join('')}</details>`:'';
    return card75('Management Guidance Tracker',availabilityPicker(s,type)+(rows?summary+
      hint('Achieved ÷ evaluated commitments due by today. Pending reviews, unavailable items and future periods are excluded.')+rows:
      empty('available guidance'))+imported,action+(next?addMonitor(type,'Add guidance'):''));
  }

  function quarter(s){
    const type='Quarterly earnings',rows=T.available(s,type).slice().sort((a,b)=>
      (parseQuarter(b.lastQuarter)||b.lastQuarter||'').localeCompare(parseQuarter(a.lastQuarter)||a.lastQuarter||''));
    const history=rows.map(r=>{
      const i=s.monitors.indexOf(r),stat=earningsStats(r);
      return fold(s,'earnings'+i,quarterLabel(r.lastQuarter||'')||r.lastQuarter||'Quarter not entered',
        meta(filled(r.operatingMargin)?'Margin '+rate(r.operatingMargin):'',filled(r.netProfitYoY)?'Net profit '+rate(r.netProfitYoY):''),'',
        information([['Revenue YoY',rate(r.revenueYoY)],['Operating profit YoY',rate(r.operatingProfitYoY)],
          ['Operating margin',rate(r.operatingMargin)],['Net profit YoY',rate(r.netProfitYoY)],['Cash flow',r.cashFlowDirection],['Debt',r.debtMovement],
          ['Operating leverage',stat.spread==null?'':stat.label],['Growth spread',macroPP(stat.spread)],
          ['Observed DOL',stat.dol==null?'—':fmt(stat.dol)+'×']])+edit('monitors',i));
    }).join('');
    return card75('Quarterly Earnings',availabilityPicker(s,type)+earningsChart(s)+(history||empty('quarterly results')),addMonitor(type,'Add quarter'),'quarter75');
  }
  function tallies(values,order){
    const count=order.map(k=>[k,values.filter(x=>x===k).length]).filter(([,n])=>n);
    return count.map(([k,n])=>n+' '+k.toLowerCase()).join(' · ')||'Not assessed';
  }
  function evidence(s){
    const k=Investor.facts(s,s),risks=orderedReasons(s).map(({i})=>s['reasonDirection'+i]);
    const logged=T.events(s).filter(r=>!r.type||availability(s,r.type)!=='Not Available');
    const changes=logged.filter(r=>!T.eventDay(r)||T.eventDay(r)<=today()).map(r=>r.eventImpact);
    const catalysts=s.upcoming.map(r=>r.status);
    const values=[['KPI improvement',k.known?`${k.improving} of ${k.known} improving`:'Insufficient data'],
      ['Problem direction',tallies(risks,['Improving','Unchanged','Worsening','Insufficient evidence'])],
      ['Event impact',tallies(changes,impacts)],['Catalyst progress',tallies(catalysts,statuses)],
      ['Earnings direction',T.earningsDirection(s)||'Insufficient data'],['Macro impact',cycleValues(s).macroImpact||'Not assessed']];
    return card75('Business Recovery Evidence',information(values),'','evidence75');
  }
  function macro(s){
    if(!canEdit()&&!s.macroDrivers.length&&!filled(s.companyMacroActivity))return '';
    const drivers=s.macroDrivers.map((r,i)=>fold(s,'driver'+i,r.name,meta(r.direction,date(r.lastReviewed)),r.expectedImpact,
      line('Supporting evidence',r.evidence)+edit('macroDrivers',i))).join('');
    return card75('Company-Specific Macro Driver',drivers+line('Company macro activity',s.companyMacroActivity),
      section('macro','Edit note')+add('macroDrivers','Add driver'),'company-macro7');
  }
  function finalStatus(s){
    return card75('Final Recovery Status',`<div class="final75">${Investor.statusTag(s)}
      <small>${s.finalRecovery?'Owner assessment':Investor.recovery(s.recoveryAssessment)!=='unknown'?'From the Stage 02 assessment heading':'No owner decision recorded'}</small></div>`+
      (canEdit()?hint('Only your selection changes this status. A price move cannot confirm business recovery.'):''),
      section('status','Set status'));
  }
  function investment(s){
    const items=[['Original investment thesis',s.originalThesis],['Current assessment',s.thesisAssessment],
      ['Supporting evidence',s.thesisSupport],['Contradicting evidence',s.thesisContradictions],['Invalidation conditions',s.thesisInvalidation]];
    const notes=items.map(([k,v])=>line(k,v)).join('');
    if(!canEdit()&&!notes&&!s.thesisStatus)return '';
    return card75('Investment Thesis',tag(s.thesisStatus)+(notes||empty('thesis notes'))+
      information([['Next review',date(s.reviewDate)]]),section('investment'));
  }
  function watch(s){
    const primary=leadingKpi7(s),next=Investor.nextCatalyst(s,today(),false),g=T.deliveryStats(s).next;
    const open=T.timeline(s).find(x=>x.group===3)?.row;
    const values=[['Primary leading KPI',primary?.name],['Next catalyst',next?meta(next.name,next.label):meta(open?.name,open?.expectedPeriod)],
      ['Next guidance review',g?meta(g.row.item,g.row.guidancePeriod,g.result==='Awaiting review'?g.result:''):''],
      ['Most important unresolved risk',T.risk(s)],['Next fundamental review',date(s.reviewDate)]];
    if(!canEdit()&&!values.some(([,v])=>filled(v)))return '';
    return card75('What to Monitor Next',information(values.map(([k,v])=>[k,v||'Not recorded'])),'','watch75');
  }
  function read(s){
    if(step===4)return eventLog(s);
    if(step===5)return thesis(s)+upcoming(s)+guidance(s);
    return quarter(s)+evidence(s)+cycleCard(s)+macro(s)+finalStatus(s)+investment(s)+watch(s);
  }

  // Render only the requested record inside the existing owner dialog.
  function choice(key,i,r,field,label,items){
    const options=items.map(([value,text])=>`<option value="${esc(value)}" ${value===r[field]?'selected':''}>${esc(text)}</option>`);
    if(filled(r[field])&&!items.some(([value])=>r[field]===value))options.push(`<option selected>${esc(r[field])}</option>`);
    return `<div class="field"><label>${label}<select data-array="${key}" data-index="${i}" data-field="${field}"><option value="">None</option>${options.join('')}</select></label></div>`;
  }
  function editSection(s,k){
    if(k==='rerating')return reratingThesis(s)+(s.macroNotes||s.timingNotes?grid(f(s,'macroNotes','Previous macro notes','textarea'),f(s,'timingNotes','Previous timing notes','textarea')):'');
    if(k==='macro')return macroActivityPanel(s);
    if(k==='status')return '<h3>Final recovery status</h3>'+f(s,'finalRecovery','Owner assessment','select',['',...recovery])+
      hint('Select Not Assessed to override an earlier heading. Leaving the selection blank preserves the Stage 02 heading.');
    return '<h3>Investment thesis</h3>'+grid(f(s,'thesisStatus','Thesis status','select',['',...thesisStates]),
      f(s,'reviewDate','Next fundamental review date','date'),f(s,'originalThesis','Original investment thesis','textarea',[],true),
      f(s,'thesisAssessment','Current thesis assessment','textarea',[],true),f(s,'thesisSupport','Supporting evidence','textarea'),
      f(s,'thesisContradictions','Contradicting evidence','textarea'),f(s,'thesisInvalidation','Thesis invalidation conditions','textarea',[],true))+
      hint('The next review date is shared with the Investment Snapshot and publication settings.');
  }
  function editor(s,scope){
    if(scope.section!=null)return `<section class="card tracking-editor">${editSection(s,scope.section)}</section>`;
    const key=scope.array,i=scope.index,r=s[key][i];
    const input=(name,label,kind='text')=>{
      const select=Array.isArray(kind);
      const field=arrayfield(key,i,r,name,label,select?'select':kind,select?['',...kind]:[]);
      return kind==='date'&&name!=='nextReviewDate'?field.replace('type="date"',`type="date" max="${today()}"`):field;
    };
    const periodLabel='Expected period · 2027-03-15, Mar 2027, Q4 FY27 or FY27';
    const historyNote=history(r);
    const wrap=(title,body)=>`<section class="card tracking-editor record"><h3>${esc(title)}</h3>${body}${historyNote}
      ${scope.isNew?'':'<button type="button" class="remove" data-archive7>Archive record</button>'}</section>`;
    const existing=html=>html.replace(/<button class="remove"[^>]*>Remove<\/button>/,'')
      .replace(/<div class="row"><h3>[^<]*<\/h3><\/div>/,'');
    if(key==='thesisItems')return wrap('Rerating thesis',grid(input('description','Description','textarea'),input('priority','Priority',priority),
      input('expectedPeriod',periodLabel),input('status','Current status',statuses),
      choice(key,i,r,'relatedKpi','Related KPI',s.kpis.filter(k=>filled(k.name)).map(k=>[k.name,k.name])),
      input('evidence','Supporting evidence','textarea')));
    if(key==='upcoming'){
      const links=T.events(s).map((e,j)=>[e.eventId||'row-'+j,meta(e.name||e.item||e.eventTitle||e.creditAgency||e.promoterName||e.type,date(T.eventDay(e)),e.eventId)]);
      return wrap('Upcoming catalyst',grid(input('name','Catalyst name'),input('category','Category'),
        input('announcementDate','Announcement date','date'),input('expectedPeriod',periodLabel),input('priority','Priority',priority),
        input('financialImpact','Expected financial impact','textarea'),input('targetValue','Target value'),input('unit','Unit'),
        input('status','Current status',statuses),input('achievementDate','Achievement date','date'),
        input('actualAchievement','Actual achievement','textarea'),input('delayReason','Delay reason','textarea'),
        input('nextReviewDate','Next review date','date'),input('source','Source'),
        choice(key,i,r,'relatedEventId','Related event ID',links))+
        hint('Applying Achieved links the selected event or creates one Event Log entry. Leave unknown dates blank.'));
    }
    if(key==='macroDrivers')return wrap('Company-specific macro driver',grid(input('name','Macro driver name'),
      input('direction','Current direction',['Rising','Stable','Falling','Mixed','Uncertain']),input('expectedImpact','Expected impact',PUBLIC_SCHEMA.stockCycle.macroImpact),
      input('lastReviewed','Last reviewed date','date'),input('evidence','Supporting evidence','textarea')));
    if(r.type==='Quarterly earnings')return wrap('Quarterly earnings',existing(earningsForm(r,i)).replace('<div class="earnings-result">',
      grid(input('operatingMargin','Operating margin (%)','number'),input('netProfitYoY','Net profit growth YoY (%)','number'),
        input('cashFlowDirection','Cash flow direction',['Improving','Stable','Deteriorating','Uncertain']),
        input('debtMovement','Debt movement',['Increasing','Stable','Decreasing','Uncertain']))+'<div class="earnings-result">'));
    if(r.type==='Management guidance')return wrap('Management guidance',
      grid(input('item','Guidance category'),input('guidanceDate','Announcement date','date'),
        input('revisedGuidance','Management statement','textarea'),input('guidancePeriod',periodLabel),
        input('targetType','Guidance type',['Numeric','Range','Qualitative']),
        input('targetRule','Numeric target rule',['At least','At most']),input('targetValue','Target value or lower bound'),
        input('targetHigh','Upper bound','number'),input('targetUnit','Unit'),input('actualValue','Actual value'),
        input('outcome','Completion status',['Achieved','Partially achieved','Missed','Delayed','Awaiting review','Not yet due','Unavailable','Withdrawn']),
        input('guidanceSource','Source'),input('guidanceNotes','Notes','textarea'))+
        '<div class="guide-preview75" aria-live="polite"></div>'+hint('Leave completion blank for automatic numeric or range evaluation. Record partial and qualitative outcomes manually. Achievement is actual ÷ positive numeric target.'));
    if(key==='monitors'&&!T.events(s).includes(r))return wrap(r.type,existing(monitorForm(r,i)));
    const generic=key==='catalysts',order=r.type==='Major order wins',credit=r.type==='Credit Rating';
    const links=s.upcoming.filter(c=>c.catalystId).map(c=>[c.catalystId,meta(c.name,c.catalystId)]);
    const eventFields=generic?grid(input('name','Event title'),input('eventCategory','Category',categories),
      input('eventDate','Event date','date'),input('filingDate','Filing date','date'))+
      `<div class="basis76"><h4>Share basis · private valuation history</h4>
        ${grid(input('actionExDate','Ex-date','date'),input('sharesBefore','Shares before','number'),input('sharesAfter','Total shares after','number'))}
        <p class="hint">For a 1-for-1 bonus, enter 1 before and 2 after. Use an effective ex-date, not the announcement.</p></div>
      <div class="order75">${grid(input('orderValue','Order value (₹ Cr)','number'),input('executionYears','Execution years','number'),
        input('orderMargin','Expected operating margin (%)','number'))}<p class="hint" aria-live="polite"></p></div>`:
      existing(monitorForm(r,i))+grid(order?'':input('eventTitle','Event title'),input('filingDate','Filing date','date'),
        order||credit?'':input('eventDate','Event date','date'));
    return wrap(generic?'Company event':r.type,eventFields+grid(input(generic?'notes':'eventSummary','Event summary','textarea'),
      input('financialImpact','Financial impact','textarea'),input('eventImpact','Event impact',impacts),
      input('materiality','Materiality',priority),input('thesisImpact','Thesis impact',['Strengthened','Unchanged','Weakened','Requires review']),
      input('eventSource','Source URL','url'),choice(key,i,r,'relatedCatalystId','Related catalyst ID',links))+
      (generic?`<details class="journal75"><summary>Filing details</summary>${grid(input('confidence','Confidence',['Unknown','Low','Medium','High']),input('confirm','Status','textarea'))}</details>`:''));
  }

  function update(s,scope){
    const r=s[scope?.array]?.[scope?.index];
    if(!r)return;
    const root=$('main').querySelector('.tracking-editor');
    if(!root)return;
    // A legacy future record can still be corrected one field at a time.
    for(const input of root.querySelectorAll('input[type=date][max]')){
      if(input.defaultValue>today())input.removeAttribute('max');
    }
    const order=root.querySelector('.order75');
    const basis=root.querySelector('.basis76');
    if(basis)basis.hidden=!Values7.kinds.includes(r.eventCategory);
    if(order){
      order.hidden=r.eventCategory!=='Major order wins';
      const calc=orderStats(r);
      order.querySelector('p').textContent='Annual revenue '+(price(calc.annual)||'—')+' · Annual operating profit '+(price(calc.profit)||'—');
    }
    const output=root.querySelector('.guide-preview75');
    if(output){
      const assessed=T.guidance(r);
      output.textContent='Achievement '+pct(assessed.ratio)+' · '+assessed.result;
      for(const [key,type] of [['targetHigh','Range'],['targetRule','Numeric']]){
        root.querySelector(`[data-field="${key}"]`).closest('.field').hidden=r.targetType!==type;
      }
    }
  }
  $('main').addEventListener('click',event=>{
    if(!event.target.closest('[data-archive7]')||!editing||!canEdit()||!editScope?.array||step<4)return;
    const {array,index}=editScope,s=current(),r=JSON.parse(editSnapshot).stocks.find(x=>x.id===s.id)[array][index];
    if(!r)return;
    if(r.relatedEventId||r.relatedCatalystId){
      $('editorTitle').textContent='Linked records must stay together. Update the record instead.';
      return;
    }
    if(!confirm('Archive the saved record and discard this draft? The encrypted backup will retain the archived record.'))return;
    s.trackingArchive??=[];
    s.trackingArchive.push({array,record:r,archivedOn:today()});
    s[array].splice(index,1);
    editScope.archived=true;
    finishEditor(true);
  });
  return {read,editor,update,quarter};
})();
