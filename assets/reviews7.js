// An owner-confirmed review is a point-in-time record. There is no listener on save or price updates.
const Reviews7=(()=>{
  const names=PUBLIC_SCHEMA.reviewParameters;
  const records=s=>Array.isArray(s.researchReviews)?s.researchReviews:[];
  const join=(...values)=>values.filter(filled).join(' · ');
  const lines=rows=>rows.filter(filled).sort().join('\n');
  const summary=s=>Investor.labels[Investor.statusKey(s)];
  const dateText=d=>validOrderDate(d)?date4(d):'';
  function take(s,date){
    const fields=(r,keys)=>Object.fromEntries(keys.map(k=>[k,r[k]??'']));
    const risks=riskChecks.map(([key,label])=>({label,flag:s[key]||'',note:s[key]==='Yes'?s[key+'Notes']||'':''}));
    const events=eventRecords31(s).flatMap(e=>{
      const r=e.type==='Filing'?s.catalysts[e.index]:s.monitors[e.index];
      if(e.availability==='Not Available'||r.materiality==='Low'||e.date&&e.date>date)return [];
      return [{title:e.title,date:e.date,category:r.eventCategory||e.type,summary:r.eventSummary||r.notes||e.detail||'',
        ...fields(r,['eventImpact','materiality','thesisImpact','financialImpact'])}];
    });
    return {date,recovery:summary(s),fair:valuation(s).base??null,modelDate:s.modelDate||'',
      kpis:s.kpis.filter(r=>filled(r.name)).map(r=>({name:r.name,unit:r.unit||'',quarter:r.period||'',
        value:chartValue(r,5),display:recordedValue(r,5),trend:kpiTrend(r)})),
      events,risks,
      milestones:s.upcoming.map(r=>fields(r,['name','status','expectedPeriod','actualAchievement','achievementDate','delayReason','targetValue','unit'])),
      guidance:Tracking7.available(s,'Management guidance').map(r=>({
        ...fields(r,['item','revisedGuidance','guidancePeriod','targetValue','targetHigh','targetUnit','actualValue']),
        result:Tracking7.guidance(r,date).result})),
      thesis:fields(s,['thesisStatus','thesisAssessment','thesisSupport','thesisContradictions','thesisInvalidation'])};
  }
  // Render a projection of each immutable record. An absent observation never becomes zero.
  function describe(r){
    const t=r.thesis,known=r.risks.every(x=>['Yes','No'].includes(x.flag));
    return [r.recovery,Investor.price(r.fair),
      lines(r.kpis.map(k=>join(k.name,quarterLabel(k.quarter)||k.quarter,k.display,k.trend==='—'?'':k.trend))),
      lines(r.events.map(e=>join(dateText(e.date),e.title,e.materiality,e.eventImpact,e.thesisImpact,e.financialImpact,e.summary))),
      lines(r.milestones.map(c=>join(c.name,c.expectedPeriod,join(c.targetValue,c.unit),c.status,c.actualAchievement,dateText(c.achievementDate),c.delayReason))),
      lines(r.guidance.map(g=>join(g.item,g.guidancePeriod,g.revisedGuidance,filled(g.targetValue)?'Target '+g.targetValue+(filled(g.targetHigh)?'–'+g.targetHigh:'')+' '+g.targetUnit:'',
        filled(g.actualValue)?'Actual '+g.actualValue+' '+g.targetUnit:'',g.result))),
      lines(r.risks.filter(x=>x.flag==='Yes').map(x=>join(x.label,x.note)))||(known?'None flagged':''),
      lines([t.thesisStatus,t.thesisAssessment,...[['Support',t.thesisSupport],['Contradictions',t.thesisContradictions],['Invalidation',t.thesisInvalidation]]
        .map(([key,value])=>value?key+' · '+value:'')])];
  }
  function compare(s){
    const list=records(s),a=list.at(-2),b=list.at(-1);
    if(!a||!b)return null;
    const old=describe(a),next=describe(b);
    const rows=names.flatMap((parameter,i)=>{
      if(next[i]===old[i]&&(i!==1||a.fair===b.fair&&Values7.factor(s,a.date,b.date)===1))return [];
      let change=!old[i]||old[i]==='—'?'Added':!next[i]||next[i]==='—'?'Missing':'Updated';
      if(i===1&&pos(a.fair)&&num(b.fair)!=null){
        const factor=Values7.factor(s,a.date,b.date);
        change=factor==null?'Check share basis':difference4((b.fair/(a.fair*factor)-1)*100)+(factor!==1?' adjusted':'');
      }else if(i>=2&&i<=6&&change==='Updated'){
        const delta=next[i].split('\n').length-old[i].split('\n').length;
        if(delta&&i!==6)change=(delta>0?'+':'')+delta+' records';
      }
      return [{parameter,previous:old[i]||'—',current:next[i]||'—',change}];
    });
    return {previousDate:a.date,currentDate:b.date,rows};
  }
  const copy=c=>({previousDate:c.previousDate,currentDate:c.currentDate,
    rows:c.rows.map(({parameter,previous,current,change})=>({parameter,previous,current,change}))});
  function validate(c){
    if(!c||!exactKeys(c,['previousDate','currentDate','rows'])||!validOrderDate(c.previousDate)||
      !validOrderDate(c.currentDate)||c.previousDate>c.currentDate||!Array.isArray(c.rows)||!c.rows.length||c.rows.length>names.length||
      !c.rows.every(r=>r&&exactKeys(r,['parameter','previous','current','change'])&&names.includes(r.parameter)&&
        Object.values(r).every(v=>typeof v==='string'&&v.trim()))||new Set(c.rows.map(r=>r.parameter)).size!==c.rows.length)
      throw Error('Invalid review comparison');
  }
  function publish(s,d){
    // Never recompute a guest comparison with drafts. A retained public study carries only the frozen rows.
    const c=s.approvedReview||((guestStudies.has(s)||s.coverage==='Under review')?s.reviewComparison:null);
    if(c){validate(c);d.reviewComparison=copy(c)}
  }
  function table(c,approve=false,chosen=[]){
    if(!c)return '';
    const cells=['Parameter','Previous','Current','Change'];
    const head=`<p class="caption76">${date4(c.previousDate)} → ${date4(c.currentDate)} · Confirmed reviews</p>`;
    if(!c.rows.length)return head+'<p>No material changes between these reviews.</p>';
    return head+`<table class="table76 changes76"><thead><tr>${cells.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead>
      <tbody>${c.rows.map((r,i)=>`<tr><th scope="row">${approve?`<label><input type="checkbox" name="rows" value="${i}" ${chosen.includes(r.parameter)?'checked':''}>${esc(r.parameter)}</label>`:esc(r.parameter)}</th>
        ${[r.previous,r.current,r.change].map((v,k)=>`<td data-label="${cells[k+1]}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function panel(s,owner){
    if(!owner)return table(s.reviewComparison);
    const list=records(s),c=compare(s);
    const past=list.slice().reverse().map(r=>`<details><summary>${dateText(r.date)} · ${esc(r.recovery)} · ${esc(Investor.price(r.fair))}</summary>
      <dl class="facts75">${describe(r).map((v,i)=>`<div><dt>${names[i]}</dt><dd>${esc(v||'—')}</dd></div>`).join('')}</dl></details>`).join('');
    return `<div class="tools76"><button type="button" data-review76="record">Confirm research review</button>
      ${c?.rows.length||s.approvedReview?`<button type="button" data-review76="share">Choose public changes (${s.approvedReview?.rows.length||0})</button>`:''}</div>
      ${table(c)||`<p class="caption76">${list.length?'First review saved. Confirm another review to compare changes.':'Confirm a review to save your first private snapshot.'}</p>`}
      ${past?`<details class="past76"><summary>Private review history · ${list.length}</summary>${past}</details>`:''}`;
  }
  const dialog=$('review76');
  function open(mode){
    if(!canManage()||editing||publishedDetail()||view!=='overview')return;
    const s=current(),share=mode==='share',c=compare(s),last=records(s).at(-1);
    const approved=s.approvedReview?.rows||[];
    const min=[s.signalDate,last?.date].filter(validOrderDate).sort().at(-1)||'';
    const chosen=approved.filter(row=>c?.rows.some(r=>JSON.stringify(row)===JSON.stringify(r))).map(r=>r.parameter);
    dialog.innerHTML=`<form><h2 id="reviewTitle76">${share?'Choose public changes':'Confirm research review'}</h2>
      <p>${esc(s.company||s.ticker)}</p>
      ${share?`<p>Select the exact rows to include in your next guest preview. Both columns will be visible. Clear all to withdraw approval for the next export.</p>${table(c,true,chosen)}`:
      `<label>Review date<input type="date" name="date" required min="${min}" max="${today()}" value="${today()}"></label>
      <p>This saves the current research as a private snapshot and updates the research date. A new review clears previous sharing selections.</p>
      <ul>${names.map(k=>`<li>${k}</li>`).join('')}</ul>`}
      <p role="alert"></p><footer><button type="button" data-dismiss76>Cancel</button><button class="primary">${share?'Apply sharing':'Confirm review'}</button></footer></form>`;
    const form=dialog.querySelector('form');
    form.querySelector('[data-dismiss76]').onclick=()=>dialog.close();
    form.onsubmit=e=>{
      e.preventDefault();
      if(!dialog.open||!canManage()||editing||publishedDetail()||current()!==s||view!=='overview')return;
      if(share){
        const rows=new FormData(form).getAll('rows').map(i=>c.rows[Number(i)]);
        if(rows.length)s.approvedReview=copy({...c,rows});else delete s.approvedReview;
      }else{
        const date=form.elements.date.value;
        if(!validOrderDate(date)||date>today()||date<min)return;
        const review=take(s,date);
        if(last&&JSON.stringify(last)===JSON.stringify(review)){
          form.querySelector('[role=alert]').textContent='This review is already recorded.';return;
        }
        s.researchReviews=[...records(s),review];s.signalDate=date;delete s.approvedReview;
      }
      dialog.close();save();render();
      document.querySelector(`[data-review76="${mode}"]`)?.focus({preventScroll:true});
    };
    dialog.showModal();
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
  document.addEventListener('click',e=>{const el=e.target.closest('[data-review76]');if(el)open(el.dataset.review76)});
  const validReview=r=>r&&validOrderDate(r.date)&&r.thesis&&
    ['risks','events','milestones','kpis','guidance'].every(key=>Array.isArray(r[key])&&r[key].every(v=>v&&typeof v==='object'));
  return {take,compare,validate,publish,panel,validReview};
})();
