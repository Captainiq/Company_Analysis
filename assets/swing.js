'use strict';
const Swing=(()=>{
  const C=SwingCore,D=SwingData,{req,n,good}=C;
  const stages=['Screening','Fundamentals','Swing Low','Buying Momentum','Trade & Exit','Performance'];
  const reasons=[...reasonNames,'Other reason'],yn=['Yes','No'],answer=['Yes','Partial','No'];
  const opts=['Most checks met','Company name','Sector'];
  const labels=['All companies','All 3 met','Not all met','Data pending'];
  const questions=['Daily swing low','Leading KPI improved','Undervalued'];
  const ui={tab:'list',stage:0,id:'',cid:'',filters:{},type:'Backtest',group:'Strategy',bucket:'',chart:0};
  const choose=(items,v,empty='')=>(empty?`<option value="">${esc(empty)}</option>`:'')+items.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
  const btn=(action,label,key='',style='')=>`<button type="button" class="${style}" data-sw="${action}" data-id="${esc(key)}">${esc(label)}</button>`;
  const hint=t=>`<p class="sw-hint">${esc(t)}</p>`,warn=t=>`<p class="sw-warning">${esc(t)}</p>`;
  const words=v=>v==null||v===''?'—':String(v);
  const dt=v=>v?date4(v):'—';
  const facts=(pairs,cls='')=>`<dl class="sw-facts ${cls}">${pairs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(words(v))}</dd></div>`).join('')}</dl>`;
  const panel=(name,body,actions='')=>`<section class="sw-panel"><div class="sw-line"><h3>${esc(name)}</h3>${actions}</div>${body}</section>`;
  const fold=(name,body)=>`<details><summary>${esc(name)}</summary>${body}</details>`;
  const badge=status=>`<span class="sw-badge ${/Flag|Invalid|Stop-loss|Failed|Ambiguous/.test(status)?'risk':/Target|Candidate|Eligible|^Confirmed/.test(status)?'good':/Archived|Closed|Expired|Time Exit/.test(status)?'grey':/Pending|Screening|Incomplete/.test(status)?'pending':/Confirmed|Active/.test(status)?'blue':'watch'}">${esc(status)}</span>`;
  const bar=(f,l,m)=>`<div class="sw-track" role="img" aria-label="${f} fundamental, ${l} low, ${m} momentum"><i style="width:${f}%"></i><i style="width:${l}%"></i><i style="width:${m}%"></i></div>`;
  const all=()=>state.stocks.flatMap(s=>(s.swing?.cycles||[]).map(c=>({s,c})));
  const trades=()=>all().flatMap(({c})=>c.trades);
  const company=()=>state.stocks.find(s=>s.id===ui.id);
  const active=s=>s.swing.cycles.find(c=>c.id===ui.cid)||D.latest(s);
  const rows=()=>state.stocks.filter(D.member).map(s=>({s,d:D.checks(s)}));
  const matches=({d},i)=>[true,d.met===3,!d.pending&&d.met<3,d.pending>0][i];
  function totals(list){
    return labels.map((label,i)=>`<button data-sw="quick" data-id="${i}" aria-pressed="${(ui.filters.quick||labels[0])===label}"><strong>${list.filter(r=>matches(r,i)).length}</strong><span>${label}</span></button>`).join('');
  }
  function summary(){
    return `<section class="sw sw-summary"><div class="sw-line"><h3>Swing Trading</h3>${btn('list','Open watchlist →','','sw-link')}</div><div>${totals(rows())}</div></section>`;
  }
  function navigation(){
    const owner=canManage(),shared=!!publicData?.swing?.length;
    $('swNav').hidden=!accessMode||!!previewSession||(!owner&&!shared);
    $('swPreview').hidden=!previewSession||!shared;
    $('swNav').setAttribute('aria-pressed',String(view==='swing'));
    if(!accessMode||editing)return;
    if(view==='swing'){
      $('bottom31').querySelectorAll('[aria-current]').forEach(b=>b.removeAttribute('aria-current'));
    }
    if(owner&&view==='watchlist')$('main').querySelector('.hero')?.insertAdjacentHTML('afterend',summary());
    if(owner&&view==='overview'&&current()){
      const s=current();
      $('main').querySelector('.overtools4')?.insertAdjacentHTML('beforeend',btn(D.member(s)?'study':'associate',D.member(s)?'Swing research':'Add to Swing',s.id));
    }
    if(owner&&ui.id&&['overview','workflow'].includes(view)&&current()?.id===ui.id&&D.member(current())){
      $('main').querySelector('.overtools4 [data-sw=study]')?.remove();
      (view==='overview'?$('main'):$('readview')).insertAdjacentHTML('afterbegin',btn('return','← Return to Swing research',ui.id,'sw-return'));
    }
  }
  function open(tab='list',id='',index=-1){
    if(!accessMode||editing||(!canManage()&&(!publicData?.swing?.length||tab!=='list')))return;
    if(tab==='study'){
      const s=state.stocks.find(x=>x.id===id);
      if(!s||!D.member(s))return;
      if(ui.id!==id)ui.cid='';
      ui.id=id;ui.stage=index;ui.type=active(s).mode;
    }
    ui.tab=tab;view='swing';publicIndex=null;menu31(false);render();focusView4();
    if(tab==='study')$('swStages')?.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function page(){
    if(!canManage())return published();
    const s=company();
    if(ui.tab==='study'&&(!s||!D.member(s)))ui.tab='list';
    const studyOpen=ui.tab==='study',journal=studyOpen&&ui.stage>=0;
    const title={list:'Swing Trading',study:s?.company,analytics:'Journal performance',settings:'Journal settings & data'}[ui.tab];
    const actions=ui.tab==='list'?btn('add','+ Add company','','primary')+btn('csv','Export CSV','list'):
      journal?btn('stage','← Three checks',-1)+btn('newCycle','+ New cycle')+btn('profile','Company profile'):
      btn('list','← Watchlist')+(studyOpen?btn('profile','Company profile'):'');
    return `<div class="sw">
      <div class="sw-line sw-top"><div><small>${studyOpen?esc(['Swing Trading',s.ticker,s.sector].filter(Boolean).join(' · ')):'Panapetty v6.1 / Research'}</small><h2>${esc(title)}</h2></div><div class="sw-tools">${actions}</div></div>
      ${studyOpen?'':`<nav class="sw-nav" aria-label="Research areas">${btn('vftc','VFTC')+[['list','Swing watchlist'],['analytics','Performance'],['settings','Settings & data']].map(([t,name])=>btn(t,name,'',ui.tab===t?'active':'')).join('')}</nav>`}
      ${ui.tab==='list'?watch():studyOpen?(journal?study(s,active(s)):quickStudy(s)):ui.tab==='settings'?configuration():SwingAnalytics.page(context())}</div>`;
  }
  function result(value,i){
    const label=value===null?'Pending':value?['Formed','Improved','Yes'][i]:['Not formed','Not improved','No'][i];
    return `<span class="sw-badge ${value===null?'pending':value?'good':'grey'}">${label}</span>`;
  }
  function published(){
    return `<section class="sw"><div class="sw-line sw-top"><h2>Published swing research</h2>${btn('vftc','VFTC watchlist')}</div>
      ${hint('Read-only snapshot · Research only. These checks do not recommend a trade.')}
      <div class="sw-cols">${(publicData?.swing||[]).map(r=>{
        const i=publicData.details.findIndex(d=>marketSymbol(d.ticker)===marketSymbol(r.ticker)&&marketName(d.company)===marketName(r.company));
        const link=i>=0?btn('sharedStudy','Open VFTC study →',i):'';
        if(Object.hasOwn(r,'dailyLow')){
          const values=[r.dailyLow,r.kpiImproved,r.undervalued];
          return panel(r.company,hint([r.ticker,r.sector].join(' · '))+checkList(values)+link);
        }
        return panel(r.company,hint([r.ticker,r.sector,dt(r.date),'Earlier journal snapshot'].join(' · '))+bar(r.fundamental,r.low,r.momentum)+
          facts([['Weekly RSI',r.rsi],['Total',fmt(r.fundamental+r.low+r.momentum)+'/100'],['Fundamental',r.fundamental+'/70'],['Low',r.low+'/5'],['Momentum',r.momentum+'/25']])+link,badge(r.status));
      }).join('')}</div></section>`;
  }
  function checkList(values){
    return questions.map((name,i)=>`<div class="sw-line sw-answer"><span>${name}</span>${result(values[i],i)}</div>`).join('');
  }
  function watch(){
    const list=rows(),filters=ui.filters;
    if(!list.length)return panel('Start a swing watchlist',hint('Select Add company to link an existing VFTC study and check its daily swing low, leading KPI and valuation.')+btn('import','Import journal'));
    return `<div class="sw-pulse">${totals(list)}</div>
      <section class="sw-panel sw-watch"><div class="sw-filter">
        <label>Search<input type="search" value="${esc(filters.q||'')}" data-filter="q" placeholder="Company or ticker"></label>
        <label>Sort by<select data-filter="sort">${choose(opts,filters.sort)}</select></label>${btn('reset','Reset')}</div>
      <div id="swRows">${table(list)}</div></section>${hint('Open a company to see the evidence or update daily lows. These checks are for research only.')}`;
  }
  function table(list){
    const f=ui.filters,byName=(a,b)=>a.s.company.localeCompare(b.s.company);
    const filtered=list.filter(r=>searchStudy(r.s,f.q||'')&&matches(r,Math.max(0,labels.indexOf(f.quick))))
      .sort((a,b)=>f.sort===opts[1]?byName(a,b):f.sort===opts[2]?(a.s.sector||'').localeCompare(b.s.sector||'')||byName(a,b):b.d.met-a.d.met||a.d.pending-b.d.pending||byName(a,b));
    if(!filtered.length)return '<p class="sw-hint" role="status">No matches. Reset filters to see all companies.</p>';
    const cells=filtered.map(({s,d})=>{
      const who=btn('study',s.company,s.id,'sw-link')+`<small>${esc([s.ticker,s.sector].filter(Boolean).join(' · '))}</small>`;
      const count=`<strong class="sw-count ${d.met===3?'sw-pos':''}">${d.met}/3</strong>`;
      const notes=[d.low.bars&&!d.low.stale?'Through '+dt(d.low.bars[2].date):'Needs three recent lows',
        d.kpi?.name||s.swing.leadingKpi||'Needs KPI history',d.undervalued===null?'Needs close and fair value':rs(d.close)+' vs '+rs(d.fair)];
      return {row:`<tr><td>${who}</td>${d.values.map((v,i)=>`<td>${result(v,i)}<small>${esc(notes[i])}</small></td>`).join('')}<td>${count}</td></tr>`,
        card:`<article><div class="sw-line"><div>${who}</div>${count}</div>${checkList(d.values)}</article>`};
    });
    return `<p class="sw-hint" role="status">${filtered.length} of ${list.length} companies</p><table class="sw-desktop"><thead><tr>${['Company',...questions,'Met'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${cells.map(x=>x.row).join('')}</tbody></table><div class="sw-mobile">${cells.map(x=>x.card).join('')}</div>`;
  }
  function lowChart(bars){
    const points=bars.map(b=>+b.low),min=Math.min(...points),range=Math.max(...points)-min;
    const y=v=>range?42-32*(v-min)/range:26;
    return `<svg class="sw-low-chart" viewBox="0 0 300 52" aria-hidden="true"><path d="M50 26H250" stroke="var(--line)" stroke-dasharray="4 4"/>
      <polyline fill="none" stroke="currentColor" stroke-width="2" points="${points.map((v,i)=>[50+i*100,y(v)].join(',')).join(' ')}"/>
      ${points.map((v,i)=>`<circle cx="${50+i*100}" cy="${y(v)}" r="4" fill="currentColor"/>`).join('')}</svg>`;
  }
  function quickStudy(s){
    const d=D.checks(s),{low,kpi:r,trend,close,fair}=d,bars=low.bars;
    const card=(i,body,tools)=>`<section class="sw-panel"><div class="sw-line"><h3>${questions[i]}</h3>${result(d.values[i],i)}</div><div>${body}</div><div class="sw-tools">${tools}</div></section>`;
    const source=(i,label)=>D.vftc(s)?btn('source',label+' →',i,'sw-link'):btn('profile','Link VFTC research');
    const pin=s.swing.leadingKpi,unit=r?.unit?' '+r.unit:'';
    const lowBody=(bars?lowChart(bars)+facts(bars.map(b=>[dt(b.date),rs(+b.low)]),'sw-low-values'):'')+
      hint(low.stale?'Newer session on '+dt(low.through)+'. Update all three lows.':low.broken?'The journal records a break of this low.':
        bars?low.source+' · The middle low must be below both neighbours.':'Enter the lows of three consecutive completed trading days.');
    const kpiBody=r?`<strong>${esc(r.name)}</strong>`+facts([4,5].map(i=>[quarterLabel(periodShift(r.period,i-5))||(i===4?'Previous':'Latest'),
      chartValue(r,i)==null?'—':fmt(chartValue(r,i))+unit]))+hint(trend==='—'?'Check the two latest values and direction in KPI Trends.':r.direction+' is better · '+trend):
      hint(pin?'Review the selected KPI “'+pin+'”. Its name must match one row.':'Add a named KPI and two quarterly readings in Stage 04.');
    const valueBody=facts([['Closing price',rs(close)],['Fair value',rs(fair)]])+hint(d.undervalued===null?'Add a dated close and fair value in Stage 03.':
      'Close on '+dt(s.asOf)+' · '+(close===fair?'Equal to fair value.':pct((close/fair-1)*100)+' relative to fair value.'));
    return `<div class="sw-line sw-verdict"><strong>${d.met} of 3 checks met</strong><span>${d.pending?d.pending+' pending':'All checks assessed'}</span></div>
      <div class="sw-three">${card(0,lowBody,btn('lows',low.source==='Manual lows'?'Update lows':bars?'Enter newer lows':'Enter three lows')+
        (s.swing.manualLows?btn('clearLows','Clear manual lows','','sw-link'):''))}
      ${card(1,kpiBody,source(3,'KPI Trends')+(pin||s.kpis?.filter(k=>filled(k.name)).length>1?btn('pin','Choose KPI'):''))}
      ${card(2,valueBody,source(2,'Valuation'))}</div>
      <div class="sw-line">${hint('Uses saved research. A match is not a trade recommendation.') + btn('stage','Journal & history →',0,'sw-link')}</div>`;
  }
  function study(s,c){
    const d=C.evaluate(c),a=c.attempts.at(-1)||{};
    return `<div class="sw-banner"><div class="sw-line"><div><strong>${fmt(d.total)}<small> / 100</small></strong> ${esc(d.grade)}</div>${badge(d.status)}</div>
      ${bar(d.f.points,d.t.pivot?5:0,d.t.points)}
      <div class="sw-line"><span>Fundamentals ${d.f.points}/70 &nbsp; · &nbsp; Swing low ${d.t.pivot?5:0}/5 &nbsp; · &nbsp; Momentum ${d.t.points}/25</span>
      <select id="swCycles" aria-label="Research cycle">${s.swing.cycles.map((x,i)=>`<option value="${esc(x.id)}" ${x===c?'selected':''}>${i+1} · ${x.mode} · ${dt(x.screen.date)}${x.archived?' · Archived':''}</option>`).reverse().join('')}</select></div></div>
      <nav id="swStages" aria-label="Swing stages">${stages.map((x,i)=>`<button data-sw="stage" data-id="${i}" ${ui.stage===i?'aria-current="step"':''}><small>0${i+1}</small> ${x}</button>`).join('')}</nav>
      ${d.f.risks.length?warn('Fundamental Red Flag · '+d.f.risks.join(' • ')+'. Entry qualification blocked.'):''}
      ${c.legacy?.record.flag==='1'?warn('Imported risk flag · Reassess all five risks before evaluating a new trade.'):''}
      ${c.mode==='Backtest'?hint('Historical research · Use only evidence available at the signal. Current VFTC information is excluded.'):''}
      ${[screening,fundamentals,low,momentum,execution,()=>SwingAnalytics.page(context(),s)][ui.stage](s,c,d,a)}
      <div class="sw-line sw-foot">${btn('list','← Watchlist')}${btn('archive',c.archived?'Restore cycle':'Archive cycle')}${ui.stage<5?btn('stage',stages[ui.stage+1]+' →',ui.stage+1,'primary'):''}</div>`;
  }
  function screening(s,c,d){
    const v=c.screen;
    return panel('Original screening',badge(d.e)+facts([['Research date',dt(v.date)],['Updated',dt(c.updated)],['Days since update',days(c.updated,today())],
      ['NSE ordinary equity',v.equity],['Market cap · ₹ Cr',fmt(n(v.cap))],['Cap basis',v.basis],['Cap as of',dt(v.capDate)],
      ['Weekly RSI (14)',v.rsi],['RSI observed',dt(v.rsiDate)],['Week closed',v.complete],['Signal close',rs(n(v.close))],
      ['Current price',rs(n(v.current)??n(s.price))],['Daily value · ₹ Cr',fmt(n(v.turnover))],['Classification',C.rsiBand(v.rsi)]])+
      hint('Requires a completed week, cap above ₹'+fmt(+d.k.capMin)+' Cr and RSI below '+d.k.rsiMax+'. Original readings remain separate from later updates.')+hint(v.notes||''),
      btn('screen','Edit screening'))+
      panel('Weekly RSI history',c.readings.length?facts(c.readings.map(r=>[dt(r.date),r.rsi+' · '+C.rsiBand(r.rsi)])):hint('Add the next completed week without changing the original signal.'),btn('reading','+ Reading'))+
      legacy(c);
  }
  function legacy(c){
    const l=c.legacy;
    return l?panel('Imported journal · historical',facts([['Original score',l.score],['Entry',l.record.entry],['Stop',rs(l.stop)],['Target',rs(l.target)],['Outcome',l.record.hit],['Exit',rs(l.fill)],['Net return',pct(l.net)]])+hint('Original 5% stop / 10% target and percentage costs. No position size or execution dates inferred.')+fold('Source record',facts(Object.entries(l.record)))):'';
  }
  function linked(s){
    const v=valuation(s);
    return {summary:headlineReasons(s),recovery:s.recoveryAssessment,valuation:{method:s.method,fair:v.base},kpis:s.kpis,events:eventRecords31(s),timeline:s.monitors,catalyst:s.reratingCatalyst,macro:s.companyMacroActivity};
  }
  function vftcEvidence(s){
    const v=linked(s);
    return panel('Linked VFTC evidence',facts([['Why it fell',v.summary],['Recovery',v.recovery],['Valuation',v.valuation.method],['Fair value',rs(v.valuation.fair)],['Rerating catalyst',v.catalyst],['Company macro',v.macro]])+
      fold('KPI history & events',facts([...s.kpis.map(r=>[r.name,[0,1,2,3,4,5].map(i=>r['v'+i]||'—').join(' · ')+' '+(r.unit||'')]),...v.events.map(e=>[e.type,dt(e.date)+' · '+e.title+' '+(e.detail||'')])]))+
      fold('Catalyst timeline',s.monitors.length?s.monitors.map(m=>facts([['Type',m.type],['Event',m.item||m.observed||m.guidancePeriod],['Expected',m.expected||m.revisedGuidance],['Next',m.next||m.event]])).join(''):hint('No timeline records.'))+
      hint('Read-only context. Only your Swing assessments earn points.'),D.vftc(s)?btn('underlying','Open VFTC →'):'');
  }
  function fundamentals(s,c,d){
    const f=d.f,upcoming=c.catalysts.filter(x=>x.date>=(c.mode==='Backtest'?c.screen.date:today())&&!['Closed','Cancelled'].includes(x.status)).sort((a,b)=>a.date.localeCompare(b.date))[0];
    return panel('Why has the stock fallen?',facts([['Main reason',c.summary.main],['Classification',c.summary.kind],['Leading KPI',c.summary.kpi],['Recovery timeline',c.summary.timeline],['Next catalyst',upcoming?.name],['Expected date',dt(upcoming?.date)],['Conclusion',c.summary.conclusion],['Red flags',f.risks.join(', ')||(c.flags.filter(x=>x==='No').length===5?'None confirmed':'Pending')]])+
      (c.summary.warning?warn(c.summary.warning):''),btn('summary','Edit conclusion'))+
      (c.mode==='Backtest'?'':vftcEvidence(s))+
      panel('Fundamental assessment · '+f.points+'/70',hint(fmt(f.answered*100/7,0)+'% complete · '+(7-f.answered)+' unscored')+
        C.criteria.map((name,i)=>{const q=c.fund[i]||{};return `<div class="sw-row"><div>${name}<small>${esc(q.answer||'Not assessed')} · ${dt(q.date)}</small>${q.notes||q.source?fold('Evidence',hint(q.notes)+hint(q.source)):''}</div><b>${words(f.earned[i])}/${C.weights[i]}</b>${btn('fund','Assess',i)}</div>`}).join(''))+
      panel('Mandatory red flags',facts(C.flags.map((k,i)=>[k,c.flags[i]||'Not assessed'])),btn('flags','Assess risks'))+
      panel('Reasons for decline',reasons.map((name,i)=>{
        const q=c.reasons[i]||{},live=c.mode!=='Backtest',source=live?(i===8?s.majorGovernance:s['reasonYes'+i]):'',notes=live?(i===8?s.majorGovernanceNotes:s['reasonNotes'+i]):'';
        return fold(name+' · '+(q.answer||source||'Not assessed'),facts([['VFTC evidence',notes],['Swing evidence',q.notes],['Source',q.source],['Classification',q.kind||(live?s['horizon'+i]:'')],['Status',q.status||(live?s['reasonStatus'+i]:'')],['Resolution',q.resolution],['Timeline',q.timeline]])+btn('reason','Edit assessment',i));
      }).join(''))+
      panel('Catalysts · next 30–90 days',c.catalysts.map((x,i)=>{
        const left=days(c.mode==='Backtest'?c.screen.date:today(),x.date);
        return fold((x.name||'Catalyst')+' · '+(left==null?'Date pending':left<0?'Overdue by '+(-left)+' days':left+' days remaining'),
          facts(Object.entries(x))+btn('catalyst','Edit',i))+(left!=null&&left<=7&&!['Closed','Cancelled'].includes(x.status)?warn((x.name||'Event')+(left<0?' is overdue':' is approaching')):'');
      }).join('')||hint('What specific event could improve sentiment?'),btn('catalyst','+ Catalyst'));
  }
  function candleChart(a,t){
    if(!t.ready)return hint('Enter three consecutive, completed candles to see the chart.');
    const bars=a.bars,min=Math.min(...bars.map(b=>+b.low)),max=Math.max(...bars.map(b=>+b.high));
    const y=x=>max===min?100:22+144*(max-x)/(max-min);
    return `<svg class="sw-candles" viewBox="0 0 420 214" role="img" aria-label="Three ${esc(a.frame)} candles. ${t.pivot?'Confirmed low '+rs(t.low):'No swing low'}">${[0,.5,1].map(r=>`<path d="M12 ${22+r*144}H327" stroke="var(--line)"/><text x="335" y="${27+r*144}">${fmt(max-r*(max-min))}</text>`).join('')}
      ${bars.map((b,i)=>{const x=60+105*i;
        return `<g stroke="${+b.open>+b.close?'#ce635b':+b.open<+b.close?'#089982':'#798ca0'}" stroke-width="2">
          <path d="M${x} ${y(b.high)}V${y(b.low)}"/><rect x="${x-19}" width="38" y="${Math.min(y(b.open),y(b.close))}" height="${Math.abs(y(b.close)-y(b.open))||.5}" fill="${+b.open>+b.close?'#ce635b':'#089982'}"/>
          ${i===1&&t.pivot?`<circle cx="${x}" cy="${y(b.low)}" r="7" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"/>`:''}</g>
          <text x="${x}" y="198" text-anchor="middle">${dt(b.date)}</text>`;
      }).join('')}</svg>`;
  }
  function low(s,c,d,a){
    const t=d.t;
    return panel('Has selling pressure reduced?',badge(t.pivot==null?'Awaiting data':t.pivot?'Swing Low Confirmed':'Swing Low Not Confirmed')+
      facts([['Timeframe',a.frame||'Daily'],['Swing low',rs(t.low)],['Low date',dt(t.lowDate)],['Confirmed on',dt(t.confirmation)]])+
      candleChart(a,t)+(a.bars||[]).map((b,i)=>fold('Candle '+(i+1)+' · '+(good(b.open)&&good(b.close)?+b.open<+b.close?'Bullish':+b.open>+b.close?'Bearish':'Doji':'Pending'),facts(Object.entries(b)))).join(''),
      `<div class="sw-tools">${a.bars?btn('attempt','Edit candles','edit'):''}${btn('attempt','+ New attempt')}</div>`)+
      panel('Formation history',c.attempts.map((x,i)=>fold('Attempt '+(i+1)+' · '+x.frame+' · '+C.technical(x,d.k).status,candleChart(x,C.technical(x,d.k))+facts([['Observed high',x.high],['Intact',x.intact],['Date',dt(x.date)]]))).join('')||hint('Each new attempt preserves the previous formation.'));
  }
  const yes=v=>v==null?'Pending':v?'Yes':'No';
  function checklist(d){
    return panel('Entry qualification',d.gate.map(([label,x])=>`<div class="sw-line sw-check"><span>${esc(label)}</span><b class="${x===false?'sw-neg':x?'sw-pos':''}">${x==null?'Pending':x?'Met':'Failed'}</b></div>`).join('')+hint('This is a research checklist. It never places an order.'));
  }
  function momentum(s,c,d,a){
    const t=d.t;
    return panel('Has buying momentum returned?',badge(t.status)+facts([['Bullish Candle 3 · 5',yes(t.green)],['Close > Candle 2 high · 5',yes(t.above)],['Volume · 5',t.rv==null?'Awaiting data':fmt(t.rv)+'× · '+C.volBand(t.rv)],['Breakout · 10',yes(t.breakout||null)],['Candle 3 high',rs(n(a.bars?.[2].high))],['Trigger',t.trigger==null?'—':a.trigger?rs(t.trigger):'Above '+rs(t.trigger)],['Breakout date',t.breakout?dt(a.date):'—'],['Observed high',rs(n(a.high))],['Actual entry',rs(n(a.actual))],['Sessions',a.sessions],['Window',a.valid||d.k.valid],['Low intact',a.intact]])+
      hint('Use trading sessions after Candle 3. Update the count manually, excluding exchange holidays.'),a.bars?btn('breakout','Record observation'):btn('stage','Enter candles',2))+checklist(d);
  }
  function execution(s,c,d,a){
    const p=d.p,plan=a.plan||c.plan||{};
    return panel('Trade plan',facts([['Entry',rs(p.entry)],['Swing low',rs(d.t.low)],['Buffer',rs(n(plan.buffer)??n(d.k.buffer))],['Stop-loss',rs(p.stop)],['Target',rs(p.target)],['Reward / risk',p.rr?fmt(p.rr)+'R':'—'],['Risk / share',rs(p.risk)],['Risk %',pct(p.riskPct)],['1R / 2R / 3R',p.levels.map(rs).join(' / ')],['Max sessions',plan.hold||d.k.hold],['Previous high',rs(n(plan.previous))],['Portfolio',rs(n(plan.portfolio))],['Available',rs(n(plan.capital))],['Risk budget',rs(p.maxLoss)],['Quantity',p.qty],['Investment',rs(p.investment)],['Loss before costs',rs(p.loss)],['Gain before costs',rs(p.profit)],['Estimated costs',rs(n(plan.cost))]])+
      hint('Position size uses the smaller of the risk and cash limits. Overnight gaps and slippage may increase losses.'),btn('plan','Edit plan'))+
      panel(c.mode+' journal',c.trades.map((t,i)=>{
        const e=t.entry,m=C.outcome(t),live=t.live||{},price=n(live.current)??(t.type!=='Backtest'?n(s.price):null);
        const maxSessions=t.snapshot.plan?.hold||t.snapshot.settings?.hold;
        return `<article class="sw-trade"><div class="sw-line">${badge(C.tradeStatus(t))}<b>${esc(e.strategy)} · ${esc(e.method)}</b></div>${facts([['Entered',dt(e.date)],['Price',rs(+e.price)],['Quantity',e.qty],['Stop',rs(+e.stop)],['Target',rs(+e.target)],['Initial risk',rs((e.price-e.stop)*e.qty)]])}
          ${!m&&+live.held>=+maxSessions?warn('Holding limit reached. Review the exit and record the actual fill.'):''}
          ${m?facts([['Exit',dt(t.exit.date)],['Actual fill',rs(+t.exit.price)],['Reason',t.exit.reason],['Gross',rs(m.gross)],['Net',rs(m.net)],['Return',pct(m.ret)],['R multiple',fmt(m.r)],['Sessions',m.held],['Charges',rs(+t.exit.cost)],['Slippage',rs(+t.exit.slip)],['Lessons',t.exit.lessons],['Review',t.exit.review]])+btn('review','Edit review',i):
          facts([['Current',rs(price)],['Open P/L',price?rs((price-e.price)*e.qty):'—'],['Highest',live.high],['Lowest',live.low],['Sessions',live.held],['Notes',live.notes]])+btn('mark','Update observations',i)+btn('exit',t.ambiguous?'Resolve sequence':'Record exit',i,'primary')}
          ${fold('Frozen entry snapshot',facts([['Company',t.snapshot.company],['Sector',t.snapshot.sector],['Signal',dt(t.snapshot.screen.date)],['Original RSI',t.snapshot.screen.rsi],['Score',t.snapshot.score.total],['Evidence basis',t.snapshot.basis],['Notes',e.notes]])+`<pre>${esc(JSON.stringify(t.snapshot,null,2))}</pre>`)}</article>`;
      }).join('')||hint('Only a manual entry creates a trade. No broker connection.'),btn('entry','Record entry','','primary'))+checklist(d);
  }
  function configuration(){
    const k={...C.defaults,...state.swingSettings};
    return panel('Defaults for new research cycles',facts(settingFields.map(([key,label])=>[label,k[key]]))+hint('New defaults apply to future cycles. Existing cycles and entry snapshots keep their assumptions. The 70 / 5 / 25 weights stay fixed.'),btn('settingsEdit','Edit defaults'))+
      panel('Private data',hint('Encrypted device recovery uses this browser. Keep the original encrypted file and your credentials. GitHub saves follow your owner sign-in mode.')+
        `<div class="sw-tools">${btn('backup','Encrypted backup')+btn('import','Import backup or journal')+btn('copy','Before Swing','before-swing')+btn('copy','Before import','before-import')+btn('copy','Device autosave','latest')}</div>`+
        hint('To restore a recovery download, use Import while signed in. CSV files are unencrypted. Store them privately.')+
        `<div class="sw-tools">${btn('csv','Journal CSV','journal')+btn('csv','Trade CSV','trades')+btn('csv','Performance CSV','analytics')}</div>`)+
      panel('Strategy definitions',C.strategies.map(x=>hint(x)).join('')+hint('Strategy E also requires RSI below 40. F requires RSI below 40, ≥50 fundamental points and all momentum confirmations. Backtest results require separate recorded observations.'));
  }
  const settingFields=[['capMin','Cap threshold · ₹ Cr','pos'],['rsiMax','Weekly RSI below','pos'],['minScore','Score required','pos'],['minFund','Fundamental minimum','pos'],['volumeMin','Relative volume · ×','pos'],['valid','Breakout sessions','int'],['rrMin','Minimum reward / risk','pos'],['buffer','Stop buffer · ₹','pos'],['targetR','Target multiple · R','pos'],['hold','Holding sessions','int'],['riskPct','Risk per trade · %','pos'],['positions','Active position limit','int']];
  const dialog=$('swDialog'),form=dialog.querySelector('form');
  let handler=null,source=null,after=null;
  function field([key,name,kind='text',required=false],values){
    const value=values[key]??'',attr=`name="${esc(key)}" ${required?'required':''}`;
    let control;
    if(Array.isArray(kind))control=`<select ${attr}>${choose(kind,value,key==='leadingKpi'?'Automatic · VFTC watchlist':'Not assessed')}</select>`;
    else if(kind==='note')control=`<textarea ${attr} rows="2" maxlength="4000">${esc(value)}</textarea>`;
    else{
      const number=['pos','int','num','count','rsi'].includes(kind);
      const props=number?`type="number" step="${['int','count'].includes(kind)?'1':'any'}" min="${kind==='pos'?'.0000001':kind==='int'?1:0}" ${kind==='rsi'?'max="100"':''}`:
        kind==='date'||kind==='future'?`type="date" ${kind==='date'?'max="'+today()+'"':''}`:'type="text" maxlength="500"';
      control=`<input ${attr} ${props} value="${esc(value)}">`;
    }
    return `<label class="${kind==='note'?'sw-wide':''}">${esc(name)}${required?' *':''}${control}</label>`;
  }
  function modal(title,fields,values,saveFn,info='',label='Apply changes'){
    req(canManage(),'Owner access required.');
    handler=saveFn;after=null;
    form.innerHTML=`<header><h2 id="swTitle">${esc(title)}</h2>${btn('cancel','Close')}</header><div class="sw-scroll">${info?hint(info):''}<div class="sw-form">${fields.map(f=>typeof f==='string'?`<h3 class="sw-wide">${esc(f)}</h3>`:field(f,values)).join('')}</div><div id="swLive"></div></div><div role="alert"></div><footer>${btn('cancel','Cancel')}<button class="primary" type="submit">${esc(label)}</button></footer>`;
    if(!dialog.open)dialog.showModal();
    form.querySelector('.sw-scroll').scrollTop=0;
    form.querySelector('input,select,textarea')?.focus({preventScroll:true});
  }
  const readForm=()=>Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!canManage()||!handler||form.ariaBusy==='true')return;
    const apply=handler;
    try{
      form.ariaBusy='true';
      const values=readForm();
      if(apply.navigate){apply(values);return}
      const base=state,copy=structuredClone(base),s=copy.stocks.find(x=>x.id===ui.id),c=s?.swing&&active(s);
      const stamp=JSON.stringify(c);
      apply(values,c,s,copy);
      if(c&&stamp!==JSON.stringify(c))c.updated=today();
      copy.swingVersion=1;copy.version=6;D.validate(copy);
      await D.prepare();
      if(!dialog.open||handler!==apply||!canManage())return;
      req(state===base&&JSON.stringify(state)===original,'The library changed while editing. Reopen this form.');
      state=copy;
      const next=after;
      dialog.close();handler=null;
      save();
      if(next)next();
      else{
        const top=scrollY,details=[...$('main').querySelectorAll('details')].map(x=>x.open);
        render();
        $('main').querySelectorAll('details').forEach((x,i)=>x.open=!!details[i]);
        const focus=[...$('main').querySelectorAll('[data-sw]')].find(x=>x.dataset.sw===source?.dataset.sw&&x.dataset.id===source?.dataset.id);
        focus?.focus({preventScroll:true});window.scrollTo(0,top);
      }
      if(!cloud4.connected())toast('Changes applied');
    }catch(err){form.querySelector('[role=alert]').textContent=err.message}
    finally{form.ariaBusy='false'}
  };
  let original='';
  dialog.addEventListener('close',()=>{if(!dialog.open){handler=null;form.replaceChildren();original=''}});
  const profileFields=[['company','Company','text',true],['ticker','Exchange symbol','text',true],['sector','Sector','text',true],['category','Category'],['researchPurpose','Research purpose',D.purposes,true]];
  function newCompany(){
    const nav=x=>{
      if(!x.selected){profile();return}
      const s=state.stocks.find(s=>s.id===x.selected);
      if(D.member(s)){dialog.close();open('study',s.id);return}
      associate(s);
    };
    nav.navigate=true;
    modal('Find a company',[['query','Company or exchange symbol']],{},nav,'Search the shared library before creating a profile.','Continue');
    const select=document.createElement('select');select.name='selected';select.setAttribute('aria-label','Matching companies');
    form.querySelector('.sw-form').append(select);
    const search=form.elements.query;
    (search.oninput=()=>{select.innerHTML=state.stocks.filter(s=>searchStudy(s,search.value)).map(s=>`<option value="${esc(s.id)}">${esc(s.company+' · '+s.ticker)}</option>`).join('')+'<option value="">Create a new company…</option>'})();
  }
  function associate(item){
    modal('Link '+item.company,[],{},(x,c,s,copy)=>{
      const match=copy.stocks.find(x=>x.id===item.id);
      D.enroll(match,'Both',copy.swingSettings,'Paper Trade');
      after=()=>open('study',match.id);
    },'Use this company’s existing KPI and valuation. Your journal stays private.','Add to Swing');
  }
  function profile(item){
    modal(item?'Shared company profile':'Create company',item?profileFields:[...profileFields,['mode','First cycle',C.types,true]],item||{mode:'Paper Trade',researchPurpose:'Swing Trading'},(x,c,s,copy)=>{
      const r=item?s:blank(),ticker=x.ticker.toUpperCase();
      req(x.company&&x.sector&&/^(?:(?:BSE|NSE):)?[A-Z0-9][A-Z0-9&._-]{0,29}$/.test(ticker),'Enter a company, sector and valid exchange symbol.');
      req(!D.duplicate(copy.stocks,ticker,x.company,r.id),'That company already exists. Choose its profile from the search.');
      if(item&&marketSymbol(r.ticker)!==marketSymbol(ticker)){
        delete r.marketQuote;delete r.beforeOwnerQuote;r.price='';r.asOf='';r.cap='';
      }
      Object.assign(r,{company:x.company,ticker,sector:x.sector,category:x.category});
      D.enroll(r,x.researchPurpose,copy.swingSettings,x.mode);
      if(!item)copy.stocks.push(r);
      after=()=>D.member(r)?open('study',r.id):viewTo('watchlist');
    },'Profile changes apply to both strategies. Changing research purpose keeps both histories.');
  }
  function edit(action,key,s,c){
    const i=Number(key),a=c?.attempts.at(-1),d=c&&C.evaluate(c),k=d?.k;
    const set=field=>(x,y)=>{y[field]={...y[field],...x}};
    const record=field=>(x,y)=>{const list=y[field],j=key===''?list.length:i;list[j]={...list[j],...x}};
    switch(action){
      case 'lows':{
        const fields=[],values={},last=D.checks(s).low;
        // Only roll known sessions forward across a single calendar day.
        // Longer gaps may include missing sessions. Ask for all three again.
        const nextDay=last.stale&&C.days(last.bars[2].date,last.through)===1;
        const previous=nextDay?last.bars.slice(1):!last.stale&&last.source==='Manual lows'?last.bars:[];
        if(last.through&&(!last.bars||last.stale))values.date2=last.through;
        for(let j=0;j<3;j++){
          fields.push(['date'+j,['First session','Middle session','Latest session'][j],'date',true],['low'+j,'Low '+(j+1)+' · ₹','pos',true]);
          const b=previous[j];
          if(b){values['date'+j]=b.date;values['low'+j]=b.low}
        }
        return modal('Three daily lows',fields,values,(x,y,r)=>{
          const bars=[0,1,2].map(j=>({date:x['date'+j],low:x['low'+j]}));
          req(C.lowSeries(bars,today()),'Check all three dates and lows. Enter the oldest session first.');
          const current=C.dailyLow(r.swing.cycles,null,r.asOf,today());
          req(bars[2].date>=current.through,'Use the latest known session or later, from '+dt(current.through)+'.');
          req(!current.bars||bars[2].date>current.bars[2].date,'Saved candles already cover this date. Use a newer set or edit the journal.');
          req(!good(r.price)||bars.every(b=>b.date!==r.asOf||+b.low<=+r.price),'A daily low cannot exceed the recorded close for that session.');
          r.swing.manualLows=bars;
        },nextDay?'The previous two lows are filled in. Check the dates and enter the latest completed session’s low.':
          'Use three consecutive, completed trading days, oldest first. Applying confirms the sessions are complete. Saved candles take priority for the same date.');
      }
      case 'clearLows':return modal('Clear manual lows?',[],{},(_,y,r)=>{delete r.swing.manualLows},'The check will use saved daily candles when available. Your journal stays intact.','Clear lows');
      case 'pin':{
        const names=(s.kpis||[]).map(r=>r.name).filter(filled);
        return modal('Choose leading KPI',[['leadingKpi','Leading indicator',names.filter(x=>names.indexOf(x)===names.lastIndexOf(x))]],s.swing,(x,y,r)=>{
          if(x.leadingKpi)r.swing.leadingKpi=x.leadingKpi;
          else delete r.swing.leadingKpi;
        },'By default, the same KPI as the VFTC watchlist is used. Only unique names can be selected.');
      }
      case 'add':return newCompany();
      case 'associate':return associate(state.stocks.find(r=>r.id===key));
      case 'profile':return profile(s);
      case 'newCycle':return modal('Start another research cycle',[['mode','Research mode',C.types,true]],{mode:c.mode},(x,y,r,lib)=>{
        const cycle=C.cycle(lib.swingSettings,x.mode);r.swing.cycles.push(cycle);
        after=()=>{ui.cid=cycle.id;open('study',r.id,0)};
      },'A new cycle uses current defaults. Previous signals, attempts and trades remain available.','Start cycle');
      case 'archive':return modal(c.archived?'Restore cycle':'Archive cycle',[],{},(_,y)=>y.archived=!y.archived,'All research and trades will be retained.');
      case 'screen':{
        const historical=c.mode==='Backtest';
        return modal('Original screening',[['date','Research date','date'],['equity','NSE-listed ordinary equity',yn],['cap','Market cap · ₹ Cr','pos'],['capDate','Cap as of','date'],['basis','Capitalisation basis',['Historical','Current']],['rsi','Weekly RSI (14)','rsi'],['rsiDate','RSI observation','date'],['complete','Weekly candle completed',yn],['close','Signal close · ₹','pos'],['current','Current price override · ₹','pos'],['turnover','Average daily value · ₹ Cr','num'],['notes','Screening notes','note']],
          {cap:historical?'':s.cap,capDate:historical?'':s.asOf,basis:historical?'Historical':'Current',current:'',...c.screen},(x,y,r)=>{
            D.checkScreen(x);
            if(x.equity==='Yes')req(marketSymbol(r.ticker).startsWith('NSE:'),'Choose an NSE ordinary equity.');
            if(y.trades.length||y.readings.length||y.attempts.length)req(['date','rsi','rsiDate','close','cap','capDate','basis'].every(k=>(y.screen[k]||'')===x[k]),'Start a new cycle for a different original signal.');
            if(x.date)req(!r.swing.cycles.some(z=>z.id!==y.id&&z.mode===y.mode&&z.screen.date===x.date),'Use the existing cycle for this signal and mode.');
            y.screen={...y.screen,...x};
          },'Save partial observations at any time. Use a new reading for later RSI values.');
      }
      case 'reading':return modal('Add completed weekly reading',[['date','Week ending','date',true],['rsi','Weekly RSI','rsi',true]],{},(x,y)=>{
        req(y.screen.rsiDate&&x.date>(y.readings.at(-1)?.date||y.screen.rsiDate),'Use a later completed weekly candle.');
        y.readings.push(x);
      });
      case 'summary':return modal('Fundamental conclusion',[['main','Main reason',reasons],['kind','Nature',['Temporary','Structural','Uncertain']],['kpi','Leading KPI & evidence','note'],['timeline','Expected recovery timeline'],['conclusion','Conclusion','note']],c.summary,set('summary'));
      case 'fund':return modal(C.criteria[i],[['answer','Assessment',answer],['date','Evidence as of','date'],['notes','Supporting evidence','note'],['source','Source or filing']],c.fund[i]||{},record('fund'),'Maximum '+C.weights[i]+' points. Partial earns half. Unanswered remains unscored.');
      case 'flags':return modal('Mandatory risk checks',C.flags.map((v,j)=>['f'+j,v,yn]),Object.fromEntries(c.flags.map((v,j)=>['f'+j,v])),(x,y)=>y.flags=C.flags.map((_,j)=>x['f'+j]));
      case 'reason':return modal(reasons[i],[['answer','Applies',yn],['kind','Classification',['Temporary','Structural','Uncertain']],['notes','Evidence','note'],['source','Source'],['status','Current status'],['resolution','Expected resolution'],['timeline','Recovery timeline']],c.reasons[i]||{},record('reasons'));
      case 'catalyst':return modal('Upcoming catalyst',[['category','Category'],['name','Event'],['date','Expected date','future'],['impact','Expected impact'],['status','Status',['Monitoring','Confirmed','Delayed','Closed','Cancelled']],['source','Source'],['evidence','Evidence','note'],['next','Next check','future'],['notes','Notes','note']],key===''?{}:c.catalysts[i],record('catalysts'));
      case 'attempt':{
        const prev=key==='edit'?a:{},values={frame:'Daily',...prev};
        const fields=[['frame','Timeframe',['Daily','Weekly'],true]],names=['date','open','high','low','close','volume'];
        for(let j=0;j<3;j++){
          fields.push('Candle '+(j+1));
          for(const f of names){fields.push([f+j,f[0].toUpperCase()+f.slice(1),f==='date'?'date':f==='volume'?'num':'pos']);values[f+j]=prev.bars?.[j][f]}
        }
        fields.push(['average','Prior 20 average volume','num'],['complete','Three consecutive candles completed',yn]);
        return modal('Three-candle swing low',fields,values,(x,y)=>{
          const bars=[0,1,2].map(j=>Object.fromEntries(names.map(f=>[f,x[f+j]])));
          const next={id:C.id(),...prev,frame:x.frame,average:x.average,complete:x.complete,bars};
          if(key==='edit'){
            req(!prev.date&&!prev.intact&&!prev.plan&&!prev.sessions,'Start a new attempt to preserve existing breakout or plan data.');
            y.attempts.pop();
          }
          y.attempts.push(next);
        },'Use consecutive sessions or weeks. Use the same volume units and exclude Candle 3 from the average. Leave incomplete values blank.');
      }
      case 'breakout':return modal('Breakout observation',[['date','Breakout date','date'],['high','Subsequent observed high · ₹','pos'],['trigger','Optional trigger · ₹','pos'],['actual','Observed entry · ₹','pos'],['intact','Low intact before breakout',['Yes','No','Unknown']],['sequence','If both levels crossed',['Breakout first','Low first','Unknown']],['sessions','Trading sessions to event or so far','count'],['valid','Validity · sessions','int']],{valid:k.valid,...a},(x,y)=>{
        const b=y.attempts.at(-1),old=C.technical(b,k);
        req(!old.invalid&&!old.expired,'Start a new attempt. This setup has ended.');
        if(x.sequence==='Breakout first')x.intact='Yes';
        if(x.sequence==='Low first')x.intact='No';
        if(x.sequence==='Unknown')x.intact='Unknown';
        if(x.date)req(good(x.high)&&+x.high>+b.bars[2].high&&(!x.trigger||+x.high>=+x.trigger),'Observed high must exceed Candle 3 high.');
        Object.assign(b,x);
      },'High must exceed '+rs(n(a.bars[2].high))+'. If both levels were crossed and the order is unclear, choose Unknown.');
      case 'plan':{
        const p=a?.plan||c.plan||{};
        modal('Plan risk and reward',[['entry','Planned entry · ₹','pos'],['buffer','Stop buffer · ₹','pos'],['stop','Stop override · ₹','pos'],['previous','Previous high · ₹','pos'],['target','Target override · ₹','pos'],['hold','Maximum sessions','int'],['portfolio','Portfolio capital · ₹','pos'],['capital','Available allocation · ₹','pos'],['riskPct','Risk per trade · %','pos'],['cost','Estimated costs · ₹','num']],
          {entry:a?.trigger||'',buffer:k.buffer,hold:k.hold,riskPct:k.riskPct,...p},(x,y)=>{
            D.checkPlan(x,d.t.low,k);(y.attempts.at(-1)||y).plan=x;
          },'Enter a buffer or a stop. No tick size assumed. An empty target uses '+k.targetR+'R.');
        const calc=()=>{const z=C.plan(readForm(),d.t.low,k);$('swLive').innerHTML=facts([['Stop',rs(z.stop)],['Target',rs(z.target)],['Quantity',z.qty],['Risk',rs(z.loss)]])};
        form.querySelector('.sw-form').oninput=calc;calc();return;
      }
      case 'entry':return entryForm(c,d,a);
      case 'mark':return modal('Trade observations',[['current','Current price','pos'],['high','Highest since entry','pos'],['low','Lowest since entry','pos'],['held','Trading sessions held','count'],['notes','Notes','note']],c.trades[i].live||{},(x,y)=>{
        req(!x.high||!x.low||+x.high>=+x.low,'Low exceeds high.');
        if(x.current)req((!x.low||+x.current>=+x.low)&&(!x.high||+x.current<=+x.high),'The current price falls outside the recorded range.');
        y.trades[i].live=x;
      });
      case 'exit':return exitForm(c.trades[i],i);
      case 'review':return modal('Post-trade review',[['lessons','Lessons','note'],['review','Review notes','note']],c.trades[i].exit,(x,y)=>Object.assign(y.trades[i].exit,x));
      case 'settingsEdit':return modal('New cycle defaults',settingFields.map(f=>[...f,f[0]!=='buffer']),{...C.defaults,...state.swingSettings},(x,y,r,lib)=>{
        const settings=Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v===''?'':+v]));D.validateSettings(settings);lib.swingSettings=settings;
      });
    }
  }
  function entryForm(c,d,a){
    const historical=c.mode==='Backtest',p=d.p;
    modal('Record '+c.mode.toLowerCase(),[...(historical?[['strategy','Strategy',C.strategies,true],['basis','Evidence basis',['Available at signal','Retrospective / unavailable'],true]]:[]),
      ['method','Exit model',C.methods,true],['date','Actual entry date','date',true],['price','Executed price · ₹','pos',true],['qty','Quantity','int',true],['stop','Initial stop · ₹','pos',true],['target','Target · ₹','pos',true],['notes','Entry notes','note']],
      {method:historical?C.methods[0]:'2R',strategy:C.strategies[0],price:a?.actual||p.entry,qty:p.qty,stop:p.stop,target:p.target},
      (x,y,s,lib)=>{
        const {mode,screen}=y,letter=x.strategy?.[0],k=d.k;
        req(!y.archived&&!d.f.risks.length,'Archived cycles and confirmed red flags cannot qualify.');
        req(historical?C.variant(y,letter):d.qualified,'The selected research criteria are not met.');
        req(+x.stop<+x.price&&+x.target>+x.price,'Stop must be below entry and target above entry.');
        const basic=historical&&'ABC'.includes(letter);
        req(x.date>=screen.date&&(!historical||x.date>screen.date),'Use an entry after the historical close.');
        if(!basic){
          req(x.date>d.t.confirmation,'Trade entry must follow Candle 3.');
          if(!historical||letter==='F')req(x.date>=a.date&&+x.price>+a.bars[2].high&&(!a.trigger||+x.price>=+a.trigger),'Check breakout date and entry price against the setup.');
          if(!historical)req(+x.stop<d.t.low,'Stop must be below the swing low.');
        }
        const v=a?.plan||y.plan||{};
        if(!historical){
          req(x.qty>0&&Number.isSafeInteger(+x.qty),'Enter a whole quantity.');
          const active=lib.stocks.flatMap(z=>(z.swing?.cycles||[]).flatMap(b=>b.trades)).filter(t=>t.type===mode&&!t.exit);
          req(active.length<k.positions&&!active.some(t=>t.companyId===s.id),'Position limit reached or position already open. No averaging down.');
          const committed=active.reduce((sum,t)=>sum+t.entry.price*t.entry.qty,0);
          req(p.qty&&x.qty<=p.qty&&x.price*x.qty<=Math.min(+v.capital,+v.portfolio-committed)&&
            (x.price-x.stop)*x.qty<=p.maxLoss+1e-8,'Quantity exceeds available capital or maximum risk. Review the plan.');
        }else{
          req(screen.basis==='Historical'&&screen.capDate<=screen.date,'Use historical capitalisation available at the signal.');
          req(!y.trades.some(t=>t.entry.strategy===x.strategy&&t.entry.method===x.method),'This strategy and exit model are already recorded for this signal.');
          req(!y.fund.some(q=>q?.answer&&q.date>screen.date),'Remove future evidence from the historical cycle.');
          if(y.fund.some(q=>q?.answer&&!q.date))x.basis='Retrospective / unavailable';
        }
        const entry={...x,strategy:x.strategy||'Recovery',price:+x.price,qty:+x.qty,stop:+x.stop,target:+x.target};
        const basis=historical?x.basis:x.date===today()?'At entry':'Retrospective / unavailable';
        const capture=structuredClone(y);
        const hindsight=historical&&a&&a.date>x.date;
        if(hindsight&&letter==='F')throw Error('Use an entry on or after the breakout.');
        if(basic)capture.attempts=[];
        else if(hindsight&&letter!=='F')capture.attempts=[{bars:a.bars,frame:a.frame,complete:a.complete,average:a.average}];
        const q=C.evaluate(capture);
        const snapshot=structuredClone({company:s.company,ticker:s.ticker,sector:s.sector,screen:{...screen,current:undefined},basis,
          summary:y.summary,reasons:y.reasons,fund:y.fund,flags:y.flags,catalysts:y.catalysts,attempt:capture.attempts.at(-1),
          score:{total:q.total,fund:q.f.points,low:q.t.pivot?5:0,momentum:q.t.points,rv:q.t.rv},checklist:q.gate,qualified:q.qualified,
          vftc:!historical&&basis==='At entry'?linked(s):null,settings:k,plan:v,entry});
        y.trades.push({id:C.id(),companyId:s.id,cycleId:y.id,type:mode,snapshot,entry});
      },historical?'Use one observation per strategy and exit model. Only use facts known at the signal. Backtests are simulations.':'Records an executed trade in this journal only. No order will be placed.','Mark as entered');
    const reprice=()=>{
      const x=readForm(),e=n(x.price);
      if(!e)return;
      if(x.method===C.methods[0]){form.elements.stop.value=+(e*.95).toFixed(8);form.elements.target.value=+(e*1.1).toFixed(8)}
      else{
        const stop=p.stop??d.t.low;
        if(stop&&stop<e)form.elements.stop.value=stop;
        if(/^[123]R$/.test(x.method)&&+form.elements.stop.value>0)form.elements.target.value=+(e+(e-form.elements.stop.value)*Number(x.method[0])).toFixed(8);
        if(x.method==='Previous swing high')form.elements.target.value=a?.plan?.previous||'';
      }
    };
    form.elements.method.onchange=reprice;form.elements.price.onchange=reprice;
    if(historical)reprice();
    else form.elements.method.value=([1,2,3].find(r=>Math.abs(p.rr-r)<1e-8)||'')+'R';
    if(!form.elements.method.value)form.elements.method.value='Manual exit';
  }
  function exitForm(t,i){
    modal('Record exit',[['both','Were both levels reached?',yn,true],['first','First event if both',['Target','Stop','Unknown']],['date','Exit date','date'],['price','Actual exit price · ₹','pos'],
      ['reason','Exit reason',C.exits],['cost','Charges · ₹','num'],['slip','Additional slippage · ₹','num'],['held','Trading sessions held','int'],['lessons','Lessons','note'],['review','Review notes','note']],
      {cost:'0',slip:'0',...t.pending},(x,y)=>{
        const tr=y.trades[i],e=tr.entry;
        if(x.both==='Yes'&&(!x.first||x.first==='Unknown')){
          tr.ambiguous=true;tr.pending=x;return;
        }
        if(tr.live?.high>=+e.target&&good(tr.live?.low)&&+tr.live.low<=+e.stop)req(x.both==='Yes','Both levels were reached. Record the first event or choose Unknown.');
        req(x.reason&&x.date>=e.date&&good(x.price)&&good(x.held),'Enter an exit on or after entry, a fill, reason and sessions held.');
        if(x.both==='Yes')req(x.first==='Stop'?x.reason==='Stop-loss':x.reason!=='Stop-loss','Check the first event and exit reason.');
        tr.exit=x;delete tr.ambiguous;delete tr.pending;
      },'Use the actual fill, including any gap. Only add slippage that is not already reflected in the fill. Unknown order stays unresolved.','Save outcome');
  }
  function context(){return {ui,all,trades,btn,panel,hint,warn,badge,fold,facts,choose,dt}}
  function csvExport(type){
    let data;
    if(type==='list')data=[['Company','Symbol','Sector',...questions,'Checks met','Pending'],
      ...rows().map(({s,d})=>[s.company,s.ticker,s.sector,...d.values.map(v=>v===null?'Pending':v?'Yes':'No'),d.met,d.pending])];
    if(type==='journal')data=[['Company','Symbol','Cycle','Type','Date','Original RSI','Cap Cr','Fundamental','Low','Momentum','Total','Status','Trigger','Stop','Target','R:R','Legacy net %'],
      ...all().map(({s,c})=>{const d=C.evaluate(c);return [s.company,s.ticker,c.id,c.mode,c.screen.date,c.screen.rsi,c.screen.cap,d.f.points,d.t.pivot?5:0,d.t.points,d.total,d.status,d.t.trigger,d.p.stop,d.p.target,d.p.rr,c.legacy?.net]})];
    if(type==='trades')data=[['ID','Company ID','Ticker','Cycle','Type','Strategy','Model','Entry','Price','Quantity','Stop','Target','Status','Exit','Fill','Reason','Charges','Slippage','Gross','Net','Return %','R','Sessions','Review'],
      ...trades().map(t=>{const {entry:e,exit:x}=t,m=C.outcome(t);return [t.id,t.companyId,t.snapshot.ticker,t.cycleId,t.type,e.strategy,e.method,e.date,e.price,e.qty,e.stop,e.target,C.tradeStatus(t),x?.date,x?.price,x?.reason,x?.cost,x?.slip,m?.gross,m?.net,m?.ret,m?.r,m?.held,x?.review]})];
    if(type==='analytics')data=SwingAnalytics.csv(context());
    const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>typeof v==='number'?m:"'"+m).replaceAll('"','""')+'"';
    download('Panapetty-'+type+'-'+today()+'.csv','\uFEFF'+data.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }
  document.addEventListener('click',async event=>{
    const b=event.target.closest('button[data-sw]');
    if(!b||!accessMode||editing||b.disabled)return;
    const action=b.dataset.sw,key=b.dataset.id||'';
    if(action==='list'){if(view!=='swing'||ui.tab!=='study')ui.filters={};open();return}
    if(action==='vftc'){viewTo(canManage()?'watchlist':'public');return}
    if(!canManage()){
      if(action==='sharedStudy'&&view==='swing')openPublished(+key);
      return;
    }
    if(action==='cancel'){dialog.close();return}
    const s=company(),c=s?.swing&&active(s);
    try{
      if(['settings','analytics'].includes(action)){ui.bucket='';ui.type='Backtest';open(action);return}
      if(action==='study'){ui.cid='';open('study',key);return}
      if(action==='source'&&s&&D.vftc(s)){openCompany(s.id);goto(+key);return}
      if(action==='return'||action==='stage'){open('study',ui.id,action==='stage'?+key:ui.stage);return}
      if(action==='underlying'){openCompany(s.id);return}
      if(action==='quick'){
        ui.filters={...ui.filters,quick:labels[+key]};
        if(view!=='swing'){ui.filters={quick:labels[+key]};open();return}
        document.querySelectorAll('.sw-pulse button').forEach(el=>el.setAttribute('aria-pressed',String(b===el)));
        $('swRows').innerHTML=table(rows());return;
      }
      if(action==='reset'){ui.filters={};render();$('main').querySelector('[data-filter=q]')?.focus({preventScroll:true});return}
      if(action==='import'){$('file').click();return}
      if(action==='backup'){await exportOwner();return}
      if(action==='copy'){await D.restoreCopy(key);return}
      if(action==='csv'){csvExport(key);return}
      if(action==='inspect'){$('swInspect').textContent=key;return}
      source=b;original=JSON.stringify(state);edit(action,key,s,c);
    }catch(error){toast(error.message)}
  });
  $('main').addEventListener('input',e=>{
    if(view!=='swing'||!canManage())return;
    const el=e.target,key=el.dataset.filter;
    if(key){ui.filters[key]=el.value;$('swRows').innerHTML=table(rows())}
  });
  $('main').addEventListener('change',e=>{
    if(view!=='swing'||!canManage())return;
    const el=e.target,key=el.dataset.analysis;
    if(el.id==='swCycles'){ui.cid=el.value;open('study',ui.id,ui.stage)}
    if(key&&['type','group','bucket','chart'].includes(key)){
      ui[key]=['chart'].includes(key)?+el.value:el.value;
      if(key==='type'||key==='group')ui.bucket='';
      const y=scrollY;render();$('main').querySelector('[data-analysis="'+key+'"]')?.focus({preventScroll:true});window.scrollTo(0,y);
    }
  });
  return {open,page,navigation};
})();
