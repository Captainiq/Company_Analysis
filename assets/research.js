// Common display logic. Display choices never overwrite the analyst's observations.
function nameKey(value){
  return String(value||'').normalize('NFKC').toLowerCase().trim().replace(/\s+(?:ltd|limited)\.?$/i,'')
    .replace(/&/g,' and ').replace(/[^\p{L}\p{N}]/gu,'');
}
function symbolKey(value){
  return String(value||'').trim().toUpperCase().replace(/^NSE:\s*/,'').replace(/\.NS$/,'');
}
function searchStudy(row,query,exact=false){
  if(!query.trim())return !exact;
  const name=nameKey(query),symbol=symbolKey(query);
  const test=(a,b)=>!!b&&(exact?a===b:a.includes(b));
  return test(nameKey(row.company),name)||test(symbolKey(row.ticker),symbol)||
    (!exact&&[row.sector,row.category].some(v=>test(nameKey(v),name)));
}
function dayCount(n){return n+' day'+(n===1?'':'s')}
function reviewZeros(r){
  return [0,1,2,3].every(i=>num(r['v'+i])===0)&&[4,5].some(i=>Math.abs(num(r['v'+i]))>0);
}
function chartValue(r,i){return i<4&&hasZeroHistory(r)?null:num(r['v'+i])}
function betterChange(r,a,b){
  return r.direction==='Closer to zero'?Math.abs(b)-Math.abs(a):r.direction==='Lower'?b-a:a-b;
}
function kpiTrend(r,i=4){
  const x=chartValue(r,5),y=chartValue(r,i);
  if(x==null||y==null||!['Higher','Lower','Closer to zero'].includes(r.direction)||ambiguousLoss(r))return '—';
  const delta=betterChange(r,x,y);
  return delta===0?'Flat':delta>0?'Improving':'Deteriorating';
}
function sellingConflict(s){
  return s.reasonYes3==='Yes'&&/\b(?:no (?:net )?(?:institutional )?selling|(?:not|never) (?:been )?selling)\b/i.test(s.reasonNotes3||'');
}
// Display only. Use the same public inputs as the frozen export, even in owner review.
// A derived figure must never enter s.cap, qualification, progress or the quote feed.
function publicCapEstimate(study){
  const s=publicationRecord(study);
  const close=num(s.price),shares=num(s.equityShares);
  if(pos(s.cap)||s.coverage==='Under research'||!validOrderDate(s.asOf)||s.asOf>today()||
     !(close>0)||!Number.isSafeInteger(shares)||shares<=0)return null;
  const value=close*shares/1e7;
  if(!Number.isFinite(value)||value<=0||value>Number.MAX_SAFE_INTEGER)return null;
  const amount=value<0.5?'<1':fmt(value,0);
  return {
    amount,
    basis:`₹${fmt(close,8)} close on ${date4(s.asOf)} × ${fmt(shares/1e7,7)} crore shares. Rounded shares can affect the estimate.`
  };
}
function reviewFlags(s){
  const items=[];
  if(sellingConflict(s))
    items.push('Stage 02 · Check the institutional selling answer against the note. Distinguish foreign flows from net institutional selling.');
  for(const r of s.kpis||[]){
    if(hasZeroHistory(r))items.push('Stage 04 · Verify the four early zeros for '+r.name+'. They are hidden on charts until confirmed.');
    if(ambiguousLoss(r))items.push('Stage 04 · Check whether a smaller loss is favourable for '+r.name+'.');
  }
  const base=valuation(s).base;
  if(base!=null&&(num(s.bearValue)!=null&&num(s.bearValue)>base||num(s.bullValue)!=null&&num(s.bullValue)<base))
    items.push('Stage 03 · Check the order of the three scenarios.');
  if(!pos(s.cap)){
    const estimate=publicCapEstimate(s);
    items.push(estimate?
      'Stage 01 · Public market cap is estimated at ₹'+estimate.amount+' crore. Screening requires a recorded value.':
      'Stage 01 · Market cap is missing from this version.');
  }
  if(s.asOf&&days(s.asOf,today())>4)items.push('Stage 03 · Verify the recorded close. It is more than four days old.');
  return items;
}
function scenarioRange(s){
  const values=[num(s.bearValue),valuation(s).base,num(s.bullValue),num(s.price)];
  if(!values.every(n=>n!=null&&Number.isFinite(n)&&n>=0))return '';
  const [low,base,high,price]=values;
  if(low>base||base>high)return '<p class="insight-alert">Scenario order needs review.</p>';
  const min=Math.min(...values),max=Math.max(...values);
  const position=n=>max===min?50:5+90*(n-min)/(max-min);
  const caption=price>high?'Recorded close is above the optimistic scenario.':price<low?'Recorded close is below the downside scenario.':'Recorded close is within the scenario range.';
  return `<figure class="v5-range"><figcaption><b>Scenario range</b><span>◆ Close ${rs(price)}</span></figcaption>
    <div class="v5-track" aria-hidden="true"><i style="left:${position(low)}%;width:${position(high)-position(low)}%"></i>
      ${values.map((v,i)=>`<span style="left:${position(v)}%" title="${['Downside','Base','Optimistic','Close'][i]} · ${rs(v)}">${i===3?'◆':'●'}</span>`).join('')}</div>
    <small>${caption}</small></figure>`;
}
function orderedReasons(s){
  const reasons=declineReasons.filter(({i})=>s['reasonYes'+i]==='Yes');
  const rank=String(s.focusReasons||'').split(',').filter(Boolean);
  const weight=r=>rank.includes(String(r.i))?rank.indexOf(String(r.i)):99;
  return reasons.sort((a,b)=>weight(a)-weight(b));
}
function headlineReasons(s){
  return orderedReasons(s).slice(0,3).map(({r,i})=>r+(i===3&&sellingConflict(s)?' (under review)':'')+(s['horizon'+i]?' ('+s['horizon'+i]+')':'')).join(' · ');
}
function companyBrief(s){
  const reasons=headlineReasons(s),latest=eventRecords31(s).find(x=>x.date&&x.date<=today());
  const test=String(s.recoveryAssessment||'').trim().split('\n')[0];
  const section=(i,label,body)=>body?`<button type="button" data-step="${i}"><small>${label}</small><span>${esc(body)}</span></button>`:'';
  const cards=section(1,'Why it fell',reasons)+section(1,'Recovery assessment',test)+
    section(4,'Latest development',latest&&date4(latest.date)+' · '+latest.title);
  return (cards?`<section class="v5-brief" aria-label="Research summary">${cards}</section>`:'')+
    (s.coverage==='Under review'?'<p class="insight-alert">Under review · Showing the previous published study'+(s.reviewAsOf?' from '+esc(s.reviewAsOf):'')+'.</p>':'')+
    (canManage()?ownerReviews(s):'')+researchNotes(s);
}
function eventHeadline(s){
  const events=eventRecords31(s),dated=events.filter(x=>x.date&&x.date<=today());
  if(!events.length)return '';
  const marked=dated.find(e=>e.importance==='Material'),recent=dated[0];
  return `<div class="v5-highlights"><span><b>${events.length}</b> total event${events.length===1?'':'s'}</span>
    ${recent?`<span>Latest event · ${date4(recent.date)}<strong>${esc(recent.title)}</strong></span>`:''}
    ${marked?`<span>Latest material event · ${date4(marked.date)}<strong>${esc(marked.title)}</strong></span>`:''}</div>`;
}
function guidanceSummary(rows){
  const counts=new Map();
  for(const r of rows){const x=r.outcome||'Awaiting review';counts.set(x,(counts.get(x)||0)+1)}
  return `<div class="v5-line">${Array.from(counts,([name,n])=>`<span>${esc(name)} <b>${n}</b></span>`).join('')}</div>`;
}
function guidanceGroups(rows){
  const buckets=new Map();
  for(const r of rows){
    const key=(r.guidancePeriod||'').trim()||'Timing not specified';
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(r);
  }
  return [...buckets].sort(([a],[b])=>a.localeCompare(b,'en-IN',{numeric:true})).flatMap(([,items])=>items);
}
function earningsChart(s){
  if(availability(s,'Quarterly earnings')!=='Available')return '';
  const rows=s.monitors.filter(r=>r.type==='Quarterly earnings'&&r.lastQuarter)
    .sort((a,b)=>(parseQuarter(a.lastQuarter)||a.lastQuarter).localeCompare(parseQuarter(b.lastQuarter)||b.lastQuarter)).slice(-8);
  if(!rows.length)return '';
  const high=Math.max(1,...rows.flatMap(r=>[Math.abs(num(r.revenueYoY)),Math.abs(num(r.operatingProfitYoY))]));
  const bar=(name,n)=>`<div class="v5-earning"><span>${name}</span><div aria-hidden="true"><i style="width:${Math.abs(n)/high*50}%;${n<0?'right':'left'}:50%"></i></div><b>${n==null?'—':pct(n)}</b></div>`;
  return `<section class="card v5-earnings"><h3>Quarterly performance</h3><p class="hint">Year-over-year change${rows.length===1?' · One quarter recorded':''}</p>
    ${rows.map(r=>`<div><strong>${esc(quarterLabel(r.lastQuarter)||r.lastQuarter)}</strong>
      ${bar('Revenue',num(r.revenueYoY))}${bar('Operating profit',num(r.operatingProfitYoY))}</div>`).join('')}</section>`;
}
function pastCycles(s){
  if(!Array.isArray(s.cycleHistory)||!s.cycleHistory.length)return '';
  const list=s.cycleHistory.slice().reverse();
  return `<details class="v5-history"><summary>Assessment history · ${list.length} prior</summary>${list.map(x=>`<p><strong>Replaced ${date4(x.date)}</strong><br>${Object.entries(cycleLabels).map(([k,v])=>esc(v)+' · '+esc(x[k]||'Not assessed')).join('<br>')}</p>`).join('')}</details>`;
}
function rememberCycle(s,next){
  const old=cycleValues(s);
  if(!Object.keys(old).length||Object.keys(cycleLabels).every(k=>old[k]===next[k]))return;
  s.cycleHistory=[...(Array.isArray(s.cycleHistory)?s.cycleHistory:[]),{date:today(),...old}].slice(-24);
}
function stagePolish(clone,s){
  const publicView=publishedDetail();
  if(step===0){
    const group=clone.querySelector('.screening-grid');
    group?.classList.add('v5-screen');
    if(publicView){
      if(!pos(s.cap)&&!publicCapEstimate(s))clone.querySelector('.card')?.insertAdjacentHTML('afterbegin','<p class="v5-caution">No market cap was shared for this study. Screening is incomplete.</p>');
    }
  }
  if(step===1){
    const why=clone.querySelector('.correction43');
    if(why&&headlineReasons(s))why.insertAdjacentHTML('beforeend',`<p class="v5-reasons"><b>Key factors</b> · ${esc(headlineReasons(s))}</p>`);
    for(const row of clone.querySelectorAll('.question-row:not(.risk-check)')){
      const detail=row.querySelector('.question-detail');
      if(!detail||detail.hidden)continue;
      const fold=document.createElement('details');
      fold.className='v5-history';fold.innerHTML='<summary>Supporting evidence</summary>';
      detail.before(fold);fold.append(detail);
    }
    if(publicView)for(const p of clone.querySelectorAll('.hint,.note'))if(/A Yes answer|Review each risk|Review the nine/.test(p.textContent))p.remove();
  }
  if(step===4)clone.querySelector('.event31 h3')?.insertAdjacentHTML('afterend',eventHeadline(s));
  if(step===5){
    const rows=s.monitors.filter(r=>r.type==='Management guidance');
    if(rows.length&&availability(s,'Management guidance')==='Available')clone.querySelector('.timeline-panels')?.insertAdjacentHTML('beforebegin',guidanceSummary(rows));
  }
  if(step===6){
    clone.querySelector('.cycle-card')?.insertAdjacentHTML('beforeend',pastCycles(s));
    const quarter=clone.querySelector('[data-panel="Quarterly earnings"]')?.closest('.card');
    quarter?.insertAdjacentHTML('beforebegin',earningsChart(s));
  }
  if(publicView){
    for(const p of clone.querySelectorAll('.hint,.note,.muted')){
      if(p.textContent.startsWith('No data required.'))p.textContent='No published data for this category.';
      if(p.textContent.includes('Enter percentage values'))p.textContent='Growth ratios can be misleading when prior-year profit is negative or near zero.';
      if(p.textContent.includes('Enter only the company-attributable'))p.textContent='Estimates assume uniform execution and a constant margin. Actual recognition may vary.';
    }
  }
}

