// Standardise historical per-share values without rewriting any source amount.
const Values7=(()=>{
  const kinds=['Stock split','Bonus'];
  const actions=s=>(s.catalysts||[]).filter(r=>kinds.includes(r.eventCategory));
  function factor(s,from,to){
    let scale=1;
    for(const a of actions(s)){
      if(!validOrderDate(a.actionExDate))return null;
      if(validOrderDate(from)&&a.actionExDate<=from||validOrderDate(to)&&a.actionExDate>to)continue;
      if(!validOrderDate(from)||!validOrderDate(to)||from>to||!pos(a.sharesBefore)||!pos(a.sharesAfter))return null;
      scale*=num(a.sharesBefore)/num(a.sharesAfter);
    }
    return Number.isFinite(scale)&&scale>0?scale:null;
  }
  const amount=v=>num(v)!=null&&num(v)>=0?num(v):null;
  const adjusted=(v,f)=>amount(v)!=null&&f!=null&&Number.isFinite(num(v)*f)?num(v)*f:null;
  // A new estimate is dated at confirmation. Legacy models keep their recorded date.
  const basisDate=r=>r?.valuationQuote?.confirmedOn||r?.modelDate||'';
  function previous(s){
    const r=s.valuationHistory?.at(-1);
    const old=r?.fairValue??s.previousFairValue;
    if(publishedDetail())return old; // the opt-in public value is already on the current basis
    return adjusted(old,factor(s,basisDate(r),basisDate(s)));
  }
  function rows(s){
    const past=Array.isArray(s.valuationHistory)?s.valuationHistory:[];
    const latest={...s,fairValue:valuation(s).base};
    return [...past,latest].map((r,i)=>{
      const date=basisDate(r),f=i===past.length?1:factor(s,date,basisDate(s));
      const asOf=r.valuationQuote?.asOf||r.asOf,price=r.valuationQuote?.price??r.price;
      const close=validOrderDate(date)&&date===asOf&&pos(price)?num(price):null;
      const prior=i?past[i-1].fairValue:r.previousFairValue;
      const before=adjusted(prior,factor(s,basisDate(past[i-1]),date));
      const fair=amount(r.fairValue);
      return {date,prior,before,fair,f,reason:r.valuationQuote?.confirmedOn?'':r.valuationRevisionReason||past[i-1]?.replacementReason||'',
        change:fair!=null&&pos(before)?(fair/before-1)*100:null,
        series:[amount(r.bearValue),fair,amount(r.bullValue),close].map(v=>i===past.length?v:adjusted(v,f))};
    });
  }
  const titles=['Bear','Base','Bull','Close'];
  function chart(data){
    if(data.filter(r=>r.fair!=null).length<2)return '';
    const uncertain=data.some(r=>r.f==null);
    const valid=data.flatMap(r=>r.series.filter(v=>v!=null));
    const max=Math.max(...valid,1),min=Math.min(...valid,max),pad=(max-min||max)*.12;
    const bottom=Math.max(0,min-pad),top=max+pad;
    const x=i=>(i+.25)/(data.length-.5)*100,y=v=>100*(top-v)/(top-bottom);
    const line=titles.map((key,j)=>{
      let drawing=false;
      const points=data.map((r,i)=>{
        const v=r.series[j];if(v==null){drawing=false;return ''}
        const point=(drawing?'L':'M')+x(i)+' '+y(v);drawing=true;return point;
      }).join(' ');
      return `<path d="${points}" class="vline76 s${j}" vector-effect="non-scaling-stroke"/>`;
    }).join('');
    const labels=data.map((r,i)=>validOrderDate(r.date)?date4(r.date):'Record '+(i+1));
    const tooltip=i=>titles.map((key,j)=>key+' '+Investor.price(data[i].series[j])).join(' · ');
    const ticks=[top,(top+bottom)/2,bottom].map((v,i)=>`<span style="top:${i*50}%">₹${fmt(v,2)}</span>`).join('');
    return `<figure class="vchart76"><figcaption>Fair value history <small>₹ per share · Revision order</small></figcaption>
      <div class="legend76">${titles.map((t,i)=>`<span class="s${i}">${t}</span>`).join('')}</div>
      <div class="plot76"><div class="axis76">${ticks}</div><div class="drawing76">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Bear, base, bull and same-day close across ${data.length} revisions. Inspect individual amounts below.">${line}</svg>
        ${data.map((r,i)=>`<button type="button" data-val76="${i}" style="left:${x(i)}%;width:${50/(data.length-.5)}%" aria-label="${esc(labels[i]+' · '+tooltip(i))}" aria-pressed="${i===data.length-1}">${r.series.map((v,j)=>v==null?'':`<i style="top:${y(v)}%" class="s${j}"></i>`).join('')}</button>`).join('')}
      </div></div><div class="range76"><span>${labels[0]}</span><span>${labels.at(-1)}</span></div>
      <output aria-live="polite">${esc(labels.at(-1)+' · '+tooltip(data.length-1))}</output>
      <p class="hint">${uncertain?'Some share bases cannot be verified. Affected points and changes are omitted. Check the ex-date and share counts in Stage 05.':'Closes appear only for a matching valuation date. Gaps indicate missing data.'}</p>
      </figure>`;
  }
  function panel(s){
    if(publishedDetail()||!canManage()||!s.valuationHistory?.length)return '';
    const data=rows(s),names=['Date','Previous value','Revised value','Change','Reason'];
    const adjustedBasis=actions(s).length>0;
    return `<div class="vh76">${chart(data)}
      ${adjustedBasis?'<p class="hint">Chart values use the latest share basis. Each table row compares both amounts on its revision date. Original figures are preserved below.</p>':''}
      <table class="table76 prices76"><caption>Valuation revisions</caption><thead><tr>${names.map(n=>`<th scope="col">${n}</th>`).join('')}</tr></thead>
      <tbody>${data.slice().reverse().map(r=>`<tr>${[validOrderDate(r.date)?date4(r.date):'Undated',Investor.price(r.before),Investor.price(r.fair),difference4(r.change),r.reason||'—']
        .map((v,i)=>`<td data-label="${names[i]}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function inspect(e){
    const btn=e.target.closest('[data-val76]');
    if(!btn)return;
    const root=btn.closest('figure');
    root.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(btn===el)));
    root.querySelector('output').textContent=btn.getAttribute('aria-label');
  }
  for(const type of ['focusin','click','pointerover'])document.addEventListener(type,inspect);
  return {factor,previous,rows,panel,kinds};
})();
