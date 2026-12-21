
'use strict';
let editing=false,editSnapshot=null,editOrigin=null,editScope=null;
let accessMode=null,ownerKey=null,ownerSalt=null,ownerUsername='',ownerBaseline='',accessBusy=false;const stages=[['01','Screening','Research date, market cap and equity shares'],['02','Why It Fell','Causes of the decline and red flags'],['03','Valuation','Fair value, price and valuation assumptions'],['04','KPI Trends','Six quarters of business performance'],['05','Event Log','Filings, orders, promoter actions and credit ratings'],['06','Catalyst Timeline','Rerating thesis, management guidance and milestones'],['07','Earnings & Macro','Quarterly earnings and company-specific economic factors']];
const sectors=['Banking','NBFC / Financial Services','Insurance','IT Services','FMCG','Retail / Consumer','E-commerce / Quick Commerce','Auto & Auto Components','Capital Goods','Infrastructure / Construction','Power / Utilities','Renewable Energy','Chemicals','Metals / Mining','Cement','Pharmaceuticals','Healthcare / Hospitals','Textiles / Apparel','Real Estate','Oil & Gas','Telecom','Logistics','Media','Other'];
const suggestions={'Banking':'Slippages, credit cost, NIM, deposit growth','NBFC / Financial Services':'Disbursements, collection efficiency, spreads','IT Services':'Deal TCV, utilization, revenue growth','Retail / Consumer':'SSSG, footfall, revenue per sq. ft.','E-commerce / Quick Commerce':'GOV, order volumes, active users, contribution margin, dark store productivity','Auto & Auto Components':'Volume, inventory, realizations','Capital Goods':'Order inflow, book-to-bill, execution','Infrastructure / Construction':'Order inflow, execution, receivables','Chemicals':'Utilization, spreads, realizations','Cement':'Volumes, prices, fuel cost','Metals / Mining':'Realizations, spreads, utilization','Pharmaceuticals':'Launches, approvals, price erosion','Healthcare / Hospitals':'Occupancy, ARPOB, bed capacity','Textiles / Apparel':'Order bookings, cotton cost, utilization','Real Estate':'Pre-sales, collections, launches','Oil & Gas':'Production, realizations, refining margins','Power / Utilities':'PLF, generation, receivables','Renewable Energy':'Capacity commissioned, order book, utilization'};
const correctionGuide={
'Broad market correction':{recovery:'Can recover with market sentiment'},
'Temporary sector weakness':{recovery:'Depends on sector stabilization'},
'Commodity cost impact':{recovery:'Depends on input-cost trends, inventory lags and margin recovery'},
'Institutional selling':{recovery:'Depends on selling pressure subsiding'},
'Last Quarter Result Disappointment':{recovery:'Requires improving expectations'},
'Capex-related earnings pressure':{recovery:'Depends on utilization ramp-up'},
'Continuous market share loss':{recovery:'Requires business repair'},
'Severe debt problems':{recovery:'Uncertain recovery'},
'Accounting or governance issues':{recovery:'High permanent capital loss risk'},
'Structural industry disruption':{recovery:'May never recover'}
};

const riskChecks=[['majorDebt','Major debt / solvency problems','Debt repayment stress, refinancing difficulties or default risk.'],['majorGovernance','Major governance / accounting issues','Auditor concerns, fraud allegations or serious regulatory issues.'],['majorStructural','Major structural business risks','Persistent market share loss, disruption or impaired business viability.']];
const reasonNames=Object.keys(correctionGuide),problemStatuses=['Unknown','Deteriorating','Stable','Improving','Resolved'];
// Slot 8 was the second governance question. Published snapshots still use
// slot 9 for structural disruption, even though it is displayed as item 09.
const declineReasons=reasonNames.map((r,i)=>({r,i})).filter(({i})=>i!==8);
function consolidateGovernance(s){
  if(s.reasonYes8==='Yes'){
    const previous=s.majorGovernance;
    const oldNote=String(s.reasonNotes8||'').trim();
    // Retain the older evidence and its original classification in owner files.
    s.archivedGovernanceReason={answer:s.reasonYes8,notes:s.reasonNotes8||'',status:s.reasonStatus8||'',previous,previousNotes:s.majorGovernanceNotes||''};
    // Keep the owner's explicit risk answer. Never disclose an older note
    // under a different heading unless the matching risk was also marked Yes.
    if(previous==='Yes'){
      const notes=String(s.majorGovernanceNotes||'').trim();
      s.majorGovernanceNotes=[...new Set([notes,oldNote].filter(Boolean))].join('\n');
    }
    s.reasonYes8=s.reasonNotes8=s.reasonStatus8='';
  }
  return s;
}
function governanceReview(s){
  return s.archivedGovernanceReason?.answer==='Yes' && s.majorGovernance!=='Yes' && s.governanceConfirmed!=='Reviewed and confirmed';
}
function selectedReasons(s){return declineReasons.filter(({i})=>s['reasonYes'+i]==='Yes').map(({r})=>r);}
function recoveryProfile(s){let picks=selectedReasons(s);return picks.length===1?correctionGuide[picks[0]].recovery:picks.length?picks.length+' reasons selected':'—';}
function syncCorrection(s){let picks=selectedReasons(s),flags=riskChecks.map(([k])=>s[k]);s.fallType=picks.join('; ')||'Unclassified';s.redFlagReview=flags.includes('Yes')?'Red flags present':flags.every(x=>x==='No')?'No known major red flags':'Not checked';}
function correctionGate(s){
  const causes=selectedReasons(s),flags=riskChecks.map(([k])=>s[k]);
  const severe=causes.includes('Severe debt problems')||causes.includes('Structural industry disruption');
  if(severe||flags.includes('Yes')||(s.legacyRedFlag===true&&!flags.every(x=>x==='No'||x==='Yes')))return 'Avoid';
  if(governanceReview(s))return 'Needs review';
  const hasEvidence=filled(s.fallReason)||declineReasons.some(({i})=>s['reasonYes'+i]==='Yes'&&filled(s['reasonNotes'+i]));
  if(!causes.length||!flags.every(x=>x==='No')||!declineReasons.every(({i})=>['Yes','No'].includes(s['reasonYes'+i]))||!hasEvidence)return 'Pending evidence';
  if(causes.includes('Continuous market share loss'))return 'High caution';
  return 'Watch for recovery';
}
function migrateCorrection(s,x){
 if(x.correctionChecklistVersion===1){
  const removed={answer:x.reasonYes3??'',status:x.reasonStatus3??'',notes:x.reasonNotes3??''};
  if(Object.values(removed).some(Boolean))s.archivedExceptionalExpense=removed;
  for(let i=3;i<10;i++)for(const prefix of ['reasonYes','reasonStatus','reasonNotes']){const key=prefix+i,old=prefix+(i+1);if(Object.hasOwn(x,old))s[key]=x[old];else delete s[key];}
  for(const prefix of ['reasonYes','reasonStatus','reasonNotes'])delete s[prefix+10];
  s.done[1]=false;
 }else if(x.correctionChecklistVersion!==2){
  s.legacyRedFlag=x.redFlagReview==='Red flags present'||[x.governance,x.debtRisk,x.structuralRisk,x.liquidityRisk].includes('High risk');
  [['majorDebt','debtRisk'],['majorGovernance','governance'],['majorStructural','structuralRisk']].forEach(([k,old])=>{if(x[old]==='High risk')s[k]='Yes';});
  const oldReason=x.fallType==='Temporary commodity cost increase'?'Commodity cost impact':x.fallType==='Temporary earnings disappointment'?'Last Quarter Result Disappointment':x.fallType;
  if(oldReason==='One-time exceptional expense')s.archivedExceptionalExpense={answer:'Yes',status:x.problemTrend||'Unknown',notes:x.fallReason||''};
  const i=reasonNames.indexOf(oldReason);if(i>=0){s['reasonYes'+i]='Yes';s['reasonStatus'+i]=problemStatuses.includes(x.problemTrend)?x.problemTrend:'Unknown';}
  s.done[1]=false;
 }
 s.correctionChecklistVersion=2;consolidateGovernance(s);syncCorrection(s);return s;
}

const blank=()=>({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),workflowVersion:6,scrapVersion:1,correctionChecklistVersion:2,commodityUnlinkedVersion:0,costCommodityName:'',costCommodityUnit:'',costFrequency:'',costHistoryMonth:monthShift(today().slice(0,7),-1),costHistoryQuarter:latestQuarter(),company:'',ticker:'',sector:'',category:'',asOf:'',cap:'',liquidity:'',equityShares:'',signalRsi:'',signalDate:'',weeklyRsi:'',rsiDate:'',reversalDate:'',price:'',macroCurrentRate:'',macroDate0:'',macroRate0:'',macroCpi0:'',macroGdp0:'',macroDate1:'',macroRate1:'',macroCpi1:'',macroGdp1:'',macroDate2:'',macroRate2:'',macroCpi2:'',macroGdp2:'',macroDate3:'',macroRate3:'',macroCpi3:'',macroGdp3:'',macroDate4:'',macroRate4:'',macroCpi4:'',macroGdp4:'',macroPolicyNotes:'',companyMacroActivity:'',governance:'Not assessed',debtRisk:'Not assessed',liquidityRisk:'Not assessed',structuralRisk:'Not assessed',debtNotes:'',governanceNotes:'',liquidityNotes:'',structuralNotes:'',qualityNotes:'',qualityPass:false,fallType:'Unclassified',redFlagReview:'Not checked',fallReason:'',problemTrend:'Unknown',invalidation:'',recoveryProfile:'',recoveryAssessment:'',method:'',valuationMethodRating:'',valuationLevelRating:'',valuationConfidence:'Not assessed',reratingCatalyst:'',eps:'',normalizedEps:'',multiple:'',currentMultiple:'',histMultiple:'',peerMultiple:'',manualBase:'',manualBear:'',manualBull:'',grahamEps:'',bvps:'',valuationNotes:'',scrapEnabled:'',scrapProfitable:false,scrapAssetBacked:false,scrapConservative:false,scrapInventoryBook:'',scrapInventoryRecovery:'',scrapReceivablesBook:'',scrapReceivablesRecovery:'',scrapCashBook:'',scrapPpeBook:'',scrapPpeRecovery:'',scrapOtherBook:'',scrapOtherRecovery:'',scrapLiabilities:'',scrapCosts:'',scrapShares:'',scrapNotes:'',businessStage:'Unknown',revision:'Unknown',oldEstimate:'',newEstimate:'',kpiNotes:'',kpis:[],catalysts:[],monitors:[],commodities:[],macroNotes:'',expectedStart:'',expectedEnd:'',timingNotes:'',entry:'',stop:'',target:'',target2:'',capital:'',riskPct:'0.5',maxAllocation:'15',tradeDate:'',timeStop:'20',timeStopDate:'',tradeStatus:'',tradeNotes:'',entryPass:false,rsiCross:false,breakout:false,kpiImproving:false,tailwindSupport:false,catalystAvailability:{},exitDate:'',exitPrice:'',done:{},step:0});
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>(typeof x==='number'||(typeof x==='string'&&x.trim()!==''))&&Number.isFinite(Number(x))?Number(x):null,pos=x=>num(x)>0,fmt=(x,d=2)=>x==null||!Number.isFinite(x)?'—':x.toLocaleString('en-IN',{maximumFractionDigits:d}),rs=x=>x==null?'—':'₹'+fmt(x),pct=x=>x==null?'—':fmt(x,1)+'%',today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),days=(a,b)=>{if(!a||!b)return null;let t=(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;return Number.isFinite(t)?Math.round(t):null};
const commonKpis=['Revenue','Revenue growth','EBITDA','EBITDA margin','Net profit (PAT)','EPS','Operating cash flow','Free cash flow','ROCE','ROE','Net debt','Working capital days'];
const extraKpis={'Banking':['Gross NPA','Net NPA','CASA ratio','Loan growth','Net interest income'],'NBFC / Financial Services':['AUM','Gross stage 3','Net stage 3','Credit cost'],'Insurance':['APE','VNB','VNB margin','Persistency','Solvency ratio'],'FMCG':['Volume growth','Gross margin','Distribution reach','Market share'],'E-commerce / Quick Commerce':['GOV growth','Average order value','Monthly transacting users','Adjusted EBITDA','Adjusted EBITDA margin','Dark store count','Orders per dark store per day'],'Retail / Consumer':['Store count','Store additions','Same-store sales growth (SSSG)'],'IT Services':['Constant currency revenue growth','Attrition','Operating margin'],'Auto & Auto Components':['Market share','EBITDA per vehicle'],'Telecom':['ARPU','Subscriber count','Subscriber additions','Churn'],'Logistics':['Shipment volume','Yield per shipment','Fleet utilization'],'Media':['Advertising revenue','Subscription revenue','Viewership share']};
function quarterLabel(p){let [y,m]=p.split('-').map(Number);if(!y||![3,6,9,12].includes(m))return '';return 'Q'+({6:1,9:2,12:3,3:4}[m])+' FY'+String(m===3?y:y+1).slice(-2);}
function periodShift(p,n){if(!/^\d{4}-(03|06|09|12)$/.test(p))return '';let [y,m]=p.split('-').map(Number),d=new Date(Date.UTC(y,m-1+n*3,1));return d.toISOString().slice(0,7);}
function latestQuarter(){let [y,m]=today().split('-').map(Number),end=Math.floor((m-1)/3)*3;return end?y+'-'+String(end).padStart(2,'0'):(y-1)+'-12';}
function parseQuarter(q){let m=String(q||'').trim().match(/^Q([1-4])\s*FY\s*(\d{2}|\d{4})$/i);if(!m)return '';let y=Number(m[2]);if(y<100)y+=2000;let month=[6,9,12,3][Number(m[1])-1];return (month===3?y:y-1)+'-'+String(month).padStart(2,'0');}
function kpiRow(r={}){let next={name:'',customName:'',period:latestQuarter(),unit:'',direction:'Higher',notes:'',v0:'',v1:'',v2:'',v3:'',v4:'',v5:'',...r};if(!Object.hasOwn(r,'v5')&&(Object.hasOwn(r,'current')||Object.hasOwn(r,'prior')||Object.hasOwn(r,'year'))){next.period=parseQuarter(r.quarter);next.v5=r.current??'';next.v4=r.prior??'';next.v1=r.year??'';next.legacyQuarter=r.quarter||'';}if(next.name==='Other / custom KPI'||!String(next.name??'').trim())next.name=String(next.customName??'').trim();return next;}
function periodField(r,i){let periods=Array.from({length:24},(_,j)=>periodShift(latestQuarter(),-j));if(r.period&&!periods.includes(r.period))periods.push(r.period);return `<div class="field"><label>Latest reported quarter</label><select aria-label="Latest reported quarter" data-array="kpis" data-index="${i}" data-field="period"><option value="" ${!r.period?'selected':''}>Select quarter</option>${periods.map(p=>`<option value="${esc(p)}" ${p===r.period?'selected':''}>${esc(quarterLabel(p))} · ${esc(p)}</option>`).join('')}</select></div>`;}
function kpiStats(r){return {trend:kpiTrend(r),q:change(r.v5,r.v4,r.unit||''),y:change(r.v5,chartValue(r,1),r.unit||'')};}
function ambiguousLoss(r){return /\bloss(?:es)?\b/i.test(r.name||'')&&r.direction==='Lower'&&[r.v4,r.v5].some(x=>num(x)<0) && r.signReviewed!=='Confirmed';}
function hasZeroHistory(r){return reviewZeros(r)&&r.zerosVerified!=='Confirmed';}
function chartPoint(x,y,v,period,prior,unit){let value=String(v)+(unit==='%'?'%':unit?' '+unit:''),delta=prior==null?'No previous reading':change(v,prior,unit),info=period+' · '+value+' · Change from previous: '+delta;return `<g class="inspect-point" role="button" tabindex="0" aria-label="${esc(info)}" data-chart-info="${esc(info)}"><circle class="inspect-hit" cx="${x}" cy="${y}" r="25"/><circle class="inspect-dot" cx="${x}" cy="${y}" r="4"/><text class="point-label" x="${x}" y="${y-10}" text-anchor="middle">${esc(fmt(v))}</text></g>`;}
function inspectChart(vals,labels,unit,aria){let finite=vals.filter(x=>x!=null);if(!finite.length)return '<small class="muted">Enter values to display a trend chart.</small>';let lo=Math.min(...finite),hi=Math.max(...finite),span=hi-lo||1,dx=460/Math.max(1,vals.length-1),xy=(v,j)=>[45+j*dx,110-(v-lo)/span*78],paths='',dots='';vals.forEach((v,j)=>{if(v==null)return;let [x,y]=xy(v,j);if(j>0&&vals[j-1]!=null){let [px,py]=xy(vals[j-1],j-1);paths+=`<path class="line" d="M${px} ${py} L${x} ${y}"/>`;}dots+=chartPoint(x,y,v,labels[j],j?vals[j-1]:null,unit);});let ticks=labels.map((l,j)=>`<text x="${45+j*dx}" y="140" text-anchor="middle">${esc(l)}</text>`).join('');return `<div class="inspect-chart"><svg viewBox="0 0 550 150" role="group" aria-label="${esc(aria)}"><line class="axis" x1="35" y1="122" x2="520" y2="122"/>${paths}${dots}${ticks}</svg><div class="chart-inspect" role="status" aria-live="polite">Tap a data point to inspect its value and change.</div></div>`;}
function kpiChart(r){return inspectChart(Array.from({length:6},(_,j)=>chartValue(r,j)),Array.from({length:6},(_,j)=>quarterLabel(periodShift(r.period,j-5))||'Reading '+(j+1)),String(r.unit||''),'Six-quarter KPI trend');}
function realPolicyRate(s){const rate=latestMacroValue(s,'Rate'),cpi=latestMacroValue(s,'Cpi');return rate==null||cpi==null?null:Math.round((rate-cpi)*100000000)/100000000;}
function realPolicyRateDisplay(s){const r=realPolicyRate(s);return r==null?'—':(r>0?'+':'')+(Math.abs(r)<0.005?0:r).toFixed(2)+'%';}
function realPolicyRateNote(s){const r=realPolicyRate(s);return r==null?'Enter both repo rate and CPI to calculate.':r<0?'Negative · repo rate below CPI':r>0?'Positive · repo rate above CPI':'Zero · repo rate equals CPI';}
function macroTrendChart(vals,period,title,m,key){const finite=vals.filter(v=>v!=null),labels=vals.map((_,i)=>macroDateLabel(m,key,i,true)||period+' '+(i+1));if(!finite.length)return '<div class="macro-chart-empty">No readings yet</div>';const lo=Math.min(...finite),hi=Math.max(...finite),pad=Math.max((hi-lo)*.22,.12),min=lo-pad,max=hi+pad,xy=(v,i)=>[32+i*74,150-(v-min)/(max-min)*124];let paths='',dots='';vals.forEach((v,i)=>{if(v==null)return;let [x,y]=xy(v,i);if(i&&vals[i-1]!=null){const [px,py]=xy(vals[i-1],i-1);paths+=`<path class="line" d="M${px} ${py} L${x} ${y}"/>`;}dots+=chartPoint(x,y,v,labels[i],i?vals[i-1]:null,'%');});const ticks=labels.map((label,i)=>`<text x="${32+i*74}" y="177" text-anchor="middle">${esc(label)}</text>`).join('');const grid=[26,57,88,119,150].map(y=>`<line class="macro-gridline" x1="16" x2="344" y1="${y}" y2="${y}"/>`).join('');const last=vals.findLastIndex(v=>v!=null),v=vals[last],prior=last?vals[last-1]:null;const info=labels[last]+' · '+String(v)+'% · Change from previous: '+(prior==null?'No previous reading':change(v,prior,'%'));return `<div class="inspect-chart"><svg viewBox="0 0 360 190" role="group" aria-label="${esc(title+' history')}">${grid}${paths}${dots}${ticks}</svg><div class="chart-inspect" role="status" aria-live="polite">${esc(info)}</div></div>`;}
function macroHistoryCharts(s){return `<div class="macro-chart-layout"><div class="macro-section-heading"><div><h3>Macroeconomic trends</h3><small>Last five readings · Tap any point for details</small></div></div><div class="macro-inspect-charts">${[['Rate','Repo rate','Reading','Policy rate'],['Cpi','CPI inflation YoY','Month','Monthly inflation'],['Gdp','Real GDP growth YoY','Quarter','Quarterly growth']].map(([key,title,period,desc])=>{const vals=macroSeries(s,key),last=vals.findLastIndex(v=>v!=null),prev=last>0?vals[last-1]:null,v=last>=0?vals[last]:null;return `<section class="macro-inspect-series"><div class="macro-series-head"><div><h3>${title}</h3><small>${desc}</small></div><strong>${v==null?'—':esc(fmt(v,2)+'%')}</strong></div><div class="macro-series-change">Previous reading change <b>${v==null||prev==null?'—':esc(macroPP(v-prev))}</b></div><div class="macro-series-plot kpi-chart">${macroTrendChart(vals,period,title,s,key)}</div>${macroSourceLine(s,key,last)}</section>`;}).join('')}</div><small class="macro-chart-footnote muted">Numbered readings have no observation date. Each chart uses its own scale.</small></div>`;}
function fundamental(s){return metrics(metric('KPIs tracked','kpiCount','Named metrics',true),metric('Improving KPIs','improving','Favorable latest QoQ direction'),metric('Data entered','kpiFilled','Filled quarterly values'))+card('KPI history · Six quarters','Enter the KPI name, choose the latest reported quarter and manually enter six consecutive quarterly values, oldest to newest. No market data is fetched.',s.kpis.map((r,i)=>`<div class="record"><div class="row"><h3 id="kpiTitle_${i}">${esc(String(r.name??'').trim()||'New KPI')}</h3><button class="remove" data-remove="kpis" data-index="${i}">Remove</button></div><div class="grid three" style="margin-top:12px">${arrayfield('kpis',i,r,'name','KPI Name')}${periodField(r,i)}${arrayfield('kpis',i,r,'unit','Unit (e.g. ₹ Cr, %, units)')}${arrayfield('kpis',i,r,'direction','Better when','select',['Higher','Lower','Closer to zero','Review'])}</div>${/\bloss(?:es)?\b/i.test(r.name||'')?arrayfield('kpis',i,r,'signReviewed','Signed loss direction checked against source','select',['','Confirmed']):''}${reviewZeros(r)?arrayfield('kpis',i,r,'zerosVerified','First four zeros verified in source','select',['','Confirmed']):''}${r.legacyQuarter&&!r.period?note('Imported data: original quarter label '+r.legacyQuarter+'. Confirm the latest reported quarter before interpreting the dates.'):''}<div class="kpi-six">${Array.from({length:6},(_,j)=>arrayfield('kpis',i,r,'v'+j,quarterLabel(periodShift(r.period,j-5))||(j===5?'Latest quarter':'Q'+(j-5)),'number')).join('')}</div><div class="kpi-chart" id="kchart_${i}"></div><div class="resultline"><span>Latest QoQ: <strong id="q_${i}">—</strong></span><span>Latest YoY: <strong id="y_${i}">—</strong></span><span>Direction: <strong class="kpi-trend" id="trend_${i}">—</strong></span></div><div style="margin-top:12px">${arrayfield('kpis',i,r,'notes','Source / notes')}</div></div>`).join('')+(!s.kpis.length?'<div class="empty">No KPIs added. Select + Add KPI to begin.</div>':'')+'<button data-add="kpis">+ Add KPI</button>'+note('For a signed loss, a move toward zero is a higher value. Use Review when the direction is uncertain. Enter only reported values. Six consecutive fiscal quarters (India FY April–March). For % units, changes are percentage points; otherwise they are relative to the absolute comparison base. Blank values remain missing, and zero comparison values have no percentage change. Compare consistent metrics and account for seasonality.'));}
function normalize(x){let s={...blank(),...x};if(!Object.hasOwn(x,'scrapEnabled'))s.scrapEnabled=(x.scrapProfitable||x.scrapAssetBacked||x.scrapConservative||x.method==='Scrap / liquidation value'||Object.keys(x).some(k=>/^scrap.*(?:Book|Recovery|Liabilities|Shares|Notes)$/.test(k)&&String(x[k]??'').trim()))?'Yes':'';s.kpis=Array.isArray(x.kpis)?x.kpis.filter(r=>r&&typeof r==='object').map(kpiRow):[];s.catalysts=Array.isArray(x.catalysts)?x.catalysts.filter(r=>r&&typeof r==='object'):[];s.done=x.done&&typeof x.done==='object'?x.done:{};s.monitors=Array.isArray(x.monitors)?x.monitors.filter(r=>r&&typeof r==='object'):[];let legacyInterest=s.monitors.find(r=>r.type==='Interest rate changes');if(legacyInterest){for(let j=0;j<5;j++){if(!s['macroDate'+j])s['macroDate'+j]=legacyInterest['rateDate'+j]||'';if(!s['macroRate'+j])s['macroRate'+j]=legacyInterest['rateValue'+j]||'';if(!s['macroCpi'+j])s['macroCpi'+j]=legacyInterest['rateInflation'+j]||'';if(!s['macroGdp'+j])s['macroGdp'+j]=legacyInterest['rateGdp'+j]||'';}}s.archivedMonitors=[...(Array.isArray(x.archivedMonitors)?x.archivedMonitors:[]),...s.monitors.filter(r=>r.type==='Earnings estimate upgrades'||r.type==='Interest rate changes')];s.monitors=s.monitors.filter(r=>!['Earnings estimate upgrades','Interest rate changes'].includes(r.type)).map(r=>['Raw material price declines','Monthly sales','Monthly sales or demand recovery'].includes(r.type)?{historyQuarter:latestQuarter(),historyMonth:monthShift(today().slice(0,7),-1),...r}:r);s.monitors=s.monitors.map(r=>{if(r.type==='Capacity utilization improvement')r={...r,type:'Capacity utilization'};if(r.type==='Promoter buying')r={...r,type:'Promoter Action'};if(r.type==='Management guidance upgrades'||r.type==='Management guidance'){return {...r,type:'Management guidance',item:r.item||'',guidancePeriod:r.guidancePeriod??(r.event||r.guidanceDate||''),revisedGuidance:r.revisedGuidance??(r.observed||r.expected||'')};}return r;});s.commodities=Array.isArray(x.commodities)?x.commodities.filter(r=>r&&typeof r==='object'):[]; // Legacy macro histories remain in JSON backups.
if(!Object.hasOwn(x,'companyMacroActivity'))s.companyMacroActivity=[...new Set(s.commodities.map(r=>String(r.name??'').trim()).filter(Boolean))].join('\n');if(x.workflowVersion!==4&&x.workflowVersion!==5&&x.workflowVersion!==6){if(s.method==='Forward P/E'&&pos(s.eps)&&pos(s.multiple))s.manualBase='';const map=[0,1,2,2,3,4,5],old=s.done;s.done={0:!!old[0],1:!!old[1],2:!!old[3],3:!!old[4],4:!!old[5],5:!!old[6]};s.step=map[x.step]??0;s.workflowVersion=4;}else{s.step=Number.isInteger(x.step)&&x.step>=0&&x.step<(x.workflowVersion===5||x.workflowVersion===6?7:6)?x.step:0;}if(x.workflowVersion!==5&&x.workflowVersion!==6){s.done[6]=!!s.done[5];s.done[5]=false;if(s.step===5)s.step=6;}s.workflowVersion=6;if(!x.scrapVersion&&!pos(s.manualBase)&&s.method==='Forward P/E'&&pos(s.eps)&&pos(s.multiple))s.manualBase=String(num(s.eps)*num(s.multiple));s.scrapVersion=1;if(!Object.hasOwn(x,'macroCurrentRate')){let latest=Array.from({length:5},(_,j)=>s['macroRate'+j]).filter(v=>num(v)!=null).at(-1);s.macroCurrentRate=latest??'';}migrateCorrection(s,x);detachLegacyCommodity(s);s.archivedMonitors.push(...s.monitors.filter(r=>r.type==='Raw material price declines'));s.monitors=s.monitors.filter(r=>r.type!=='Raw material price declines').map(r=>{if(r.type==='Monthly sales or demand recovery')r.type='Monthly sales';if(r.type==='Credit rating upgrade'||r.type==='Credit Rating'){r={...r,type:'Credit Rating'};if(!Object.hasOwn(r,'creditRatingAction'))r.creditRatingAction=r.creditActionOutlook??'';if(!Object.hasOwn(r,'creditAgency')){let old=String(r.creditCompanyAgency??'').trim();let match=old.match(/\(([^()]+)\)\s*$/);r.creditAgency=match?match[1].trim():/^(CRISIL|ICRA|CARE(?: Ratings)?|India Ratings(?: & Research)?|ACUITE|Acuité|Brickwork Ratings|Infomerics)$/i.test(old)?old:'';}if(!Object.hasOwn(r,'creditEventDate'))r.creditEventDate='';}if(r.type==='Regulatory approval'&&!Object.hasOwn(r,'approvalImpactText'))r.approvalImpactText='';return r;});const retired=['Monthly sales','Capacity utilization','Regulatory approval','Institutional buying'];s.archivedMonitors.push(...s.monitors.filter(r=>retired.includes(r.type)));s.monitors=s.monitors.filter(r=>!retired.includes(r.type));s.catalystAvailability={...(x.catalystAvailability&&typeof x.catalystAvailability==='object'?x.catalystAvailability:{})};if(!Object.hasOwn(s.catalystAvailability,'Credit Rating')&&Object.hasOwn(s.catalystAvailability,'Credit rating upgrade'))s.catalystAvailability['Credit Rating']=s.catalystAvailability['Credit rating upgrade'];delete s.catalystAvailability['Credit rating upgrade'];for(let r of s.monitors){let key=catalystNames().includes(r.type)?r.type:'Other / imported catalysts';if(!Object.hasOwn(s.catalystAvailability,key))s.catalystAvailability[key]='Available';}
 if(s.ticker==='PIIND'&&!s.lossConventionReviewed){
   const r=s.kpis.find(row=>row.name==='Pharma/CRDMO loss as % of revenue'&&row.period==='2026-09'&&row.unit==='%'&&row.v4==='-114'&&row.v5==='-83'&&row.signReviewed==='Confirmed');
   if(r){if(r.direction==='Lower')r.direction='Closer to zero';s.lossConventionReviewed=true}
 }
 return s;}
// One shared macro record per research library. Legacy company records remain intact.
const macroHistoryKeys=[...['Rate','Cpi','Gdp'].flatMap(k=>Array.from({length:5},(_,i)=>'macro'+k+i)),'macroPolicyNotes'];
function cleanSharedMacro(record){return {...macroMetadata(record),...Object.fromEntries(macroHistoryKeys.map(k=>[k,k==='macroPolicyNotes'?String(record?.[k]??''):num(record?.[k])==null?'':String(record[k])]))};}
function migrateSharedMacro(source,stocks,fallback){
 if(source.macro&&typeof source.macro==='object'&&!Array.isArray(source.macro))return cleanSharedMacro(source.macro);
 const count=r=>macroHistoryKeys.slice(0,-1).filter(k=>num(r[k])!=null).length;
 const candidates=stocks.filter(r=>count(r)>0||String(r.macroPolicyNotes??'').trim());
 candidates.sort((a,b)=>count(b)-count(a)||Number(b.id===source.selected)-Number(a.id===source.selected));
 return cleanSharedMacro(candidates[0]??fallback);
}
function emptyLibrary(){return {stocks:[],selected:null,theme:'light',macro:cleanSharedMacro()};}
let publicData=null,publicError="",publicQuery="",publicSector="",previewSession=null;
let state=emptyLibrary(),view='watchlist',step=0;const current=()=>publishedDetail()?publicData.details[publicIndex]:previewSession?null:state.stocks.find(s=>s.id===state.selected);
let publicIndex=null;
function canManage(){return accessMode==='owner'&&!!ownerKey&&!previewSession}
function publishedDetail(){return (accessMode==='guest'||!!previewSession)&&['workflow','overview'].includes(view)&&publicIndex!==null&&!!publicData?.details?.[publicIndex];}
function validatedLibrary(x){if(!x||!Array.isArray(x.stocks)||x.stocks.some(s=>!s||typeof s.id!=='string')||new Set(x.stocks.map(s=>s.id)).size!==x.stocks.length)throw Error('Invalid VFTC backup');let stocks=x.stocks.map(normalize);return SwingData.validate({...emptyLibrary(),...x,stocks,selected:stocks.some(s=>s.id===x.selected)?x.selected:stocks[0]?.id||null,theme:x.theme==='dark'?'dark':'light',macro:{...x.macro,...migrateSharedMacro(x,stocks)}});}
// One fixed-path request for the owner library. No holdings or research are sent to the feed.
const MARKET_CHECK_MS=5*60*1000;
let marketEpoch=0,marketFeed=null,marketFetch=null,marketTimer=null,marketLastAttempt=0,marketProblem='';
const marketSymbol=v=>{let t=String(v||'').trim().toUpperCase();if(!t)return '';if(t.startsWith('BSE:')||t.endsWith('.BO')||/^\d{6}$/.test(t))return 'BSE:'+t.replace(/^BSE:/,'').replace(/\.BO$/,'');return 'NSE:'+t.replace(/^NSE:/,'').replace(/\.NS$/,'');};
const marketName=v=>String(v||'').toUpperCase().replace(/\b(LIMITED|LTD)\b/g,'').replace(/[^A-Z0-9]/g,'');
function resolveMarket(s,feed){if(!s||!feed?.quotes)return null;let symbol=marketSymbol(s.ticker);if(symbol)return Object.hasOwn(feed.quotes,symbol)?[symbol,feed.quotes[symbol]]:null;let name=marketName(s.company);if(!name)return null;let matches=Object.entries(feed.quotes).filter(([k,q])=>q&&k.startsWith('NSE:')&&(marketName(q.name)===name||marketName(k.slice(4))===name));return matches.length===1?matches[0]:null;}
function validMarketQuote(k,q){return typeof k==='string'&&/^(NSE|BSE):[A-Z0-9&._-]+$/.test(k)&&q&&typeof q.close==='number'&&Number.isFinite(q.close)&&q.close>0&&typeof q.capCr==='number'&&Number.isFinite(q.capCr)&&q.capCr>0&&typeof q.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(q.date)&&q.date<=today()&&Number.isFinite(Date.parse(q.date))&&new Date(q.date).toISOString().slice(0,10)===q.date;}
// Owner quotes are separate from the values approved for the public study.
// Keep the previous values even after multiple syncs and an encrypted restore.
function publicationRecord(s){
  const base=s.beforeOwnerQuote;
  if(!base)return s;
  return {...s,price:base.price??'',asOf:base.asOf??'',cap:base.cap??'',marketQuote:base.marketQuote??null};
}
function manualMarketFields(s,keys){
  delete s.marketQuote;
  if(!s.beforeOwnerQuote)return;
  for(const key of keys)s.beforeOwnerQuote[key]=s[key];
  s.beforeOwnerQuote.marketQuote=null;
}
function applyMarketQuote(s,feed,privateFeed=false,force=false){
  const found=resolveMarket(s,feed);
  if(!found||!validMarketQuote(...found))return false;
  const [symbol,q]=found,previous=s.marketQuote;
  if(previous?.symbol===symbol&&previous.date>q.date||s.asOf&&s.asOf>q.date)return false;
  // Correct same-day snapshot prices on the first private sync. After an explicit
  // manual edit, let that day's entry stand until the next close or a manual refresh.
  if(privateFeed&&!force&&s.beforeOwnerQuote&&!previous&&s.asOf===q.date&&pos(s.price)&&pos(s.cap))return false;
  const close=String(q.close),cap=String(q.capCr);
  const source=privateFeed?(symbol.startsWith('BSE:')?'BSE closing data':'NSE daily MCAP report'):String(feed.source||'Market data feed');
  if(previous?.symbol===symbol&&previous.date===q.date&&previous.source===source&&s.price===close&&s.cap===cap&&s.asOf===q.date)return false;
  if(privateFeed&&!s.beforeOwnerQuote){
    s.beforeOwnerQuote={price:s.price??'',asOf:s.asOf??'',cap:s.cap??'',marketQuote:previous??null};
  }
  s.price=close;
  s.cap=cap;
  s.asOf=q.date;
  s.marketQuote={symbol,date:q.date,reportDate:privateFeed?q.date:feed.reportDate||q.date,source,close:q.close,capCr:q.capCr};
  return true;
}
function marketQuoteProblem(s,feed){
  const found=resolveMarket(s,feed);
  if(!found&&marketSymbol(s.ticker).startsWith('BSE:'))return 'No BSE quote for this code. Check the six-digit scrip code and the private BSE report.';
  if(!found)return 'No matching quote. Check the ticker in Edit profile.';
  const [symbol,q]=found;
  if(!q||!Number.isFinite(q.capCr)||q.capCr<=0)return 'Market cap is missing from this quote. Recorded values are unchanged.';
  if(!validMarketQuote(symbol,q))return 'This quote has no valid closing price or trading date. Recorded values are unchanged.';
  if(s.asOf&&s.asOf>q.date)return 'The recorded close is newer than this quote.';
  return '';
}
function marketInfo(s){
  if(publishedDetail())return `<div class="market-info"><span>${esc(publicCloseDate(s))}${s.marketQuote?' · '+esc(s.marketQuote.source):''}</span></div>`;
  if(!canManage())return '';
  const q=s.marketQuote,paused=marketFeed?.status==='paused';
  const matches=q&&(!s.ticker||q.symbol===marketSymbol(s.ticker))&&Number(s.price)===q.close&&Number(s.cap)===q.capCr&&s.asOf===q.date;
  const info=cloud4.connected()?['Automatic end-of-day updates.']:[];
  const quoteProblem=marketFeed&&!paused&&!marketProblem?marketQuoteProblem(s,marketFeed):'';
  if(matches){
    info.push(q.symbol+' · '+rs(q.close)+' close on '+date4(q.date)+' · '+q.source+' · ₹'+fmt(q.capCr,2)+' Cr.');
    if(days(q.date,today())>4)info.push('Check the age of this quote.');
  }
  if(paused)info.push('Public quotes are paused. Use private cloud sign-in for owner updates.');
  else if(marketProblem)info.push(marketProblem);
  else if(!marketFeed)info.push('Checking closing data…');
  else if(quoteProblem)info.push(quoteProblem);
  else if(matches&&marketFeed.reportDate>q.date)info.push('No newer close for this company.');
  else if(!matches)info.push('Using recorded values.');
  if(s.beforeOwnerQuote)info.push('Preview shows matched closing data for selected studies only.');
  const retry=!paused&&(marketFeed||marketProblem);
  const actions=editing?'':`
    <button type="button" class="ghost" data-read-action="edit-market">Update closing data</button>
    ${retry?`<button type="button" class="ghost market-refresh" data-market-refresh="1">${marketProblem?'Retry':'Refresh market data'}</button>`:''}`;
  return `<div class="market-info"><span class="market-info-text" role="status">${esc(info.join(' '))}</span>${actions}</div>`;
}
function updateMarketInfo(){
  const s=current();
  if(!canManage()||publishedDetail()||editing||!s||!(view==='overview'||(view==='workflow'&&[0,2].includes(step))))return;
  for(const root of [$('main'),$('readview')]){
    const el=root.querySelector('.market-info');
    if(!el)continue;
    const markup=marketInfo(s);
    if(el.outerHTML===markup)continue;
    const focused=el.contains(document.activeElement);
    const focus=document.activeElement?.hasAttribute('data-market-refresh')?'[data-market-refresh]':'[data-read-action="edit-market"]';
    el.outerHTML=markup;
    if(focused)(root.querySelector(focus)||root.querySelector('[data-read-action="edit-market"]'))?.focus({preventScroll:true});
  }
}
function canRefreshMarket(){
  if(!canManage()||publishedDetail()||editing||document.hidden||$('swDialog').open||$('cycleSharing').open)return false;
  if(cloud4.connected())return state.stocks.length>0&&['watchlist','workflow','overview','macro','swing'].includes(view);
  return !!current()&&['workflow','overview'].includes(view);
}
function resetMarketSession(){
  marketEpoch++;
  clearTimeout(marketTimer);
  marketTimer=marketFeed=marketFetch=null;
  marketProblem='';
  marketLastAttempt=0;
}
async function refreshMarketData(force=false){
  if(!canRefreshMarket())return;
  const privateFeed=cloud4.connected(),epoch=marketEpoch;
  if(!privateFeed&&marketFeed?.status==='paused')return;
  if(!marketFetch&&(force||!marketLastAttempt||Date.now()-marketLastAttempt>=MARKET_CHECK_MS)){
    marketLastAttempt=Date.now();
    // Schedule from the actual read, so signing in or refreshing manually
    // doesn't cause a second request on an unrelated page timer.
    clearTimeout(marketTimer);
    marketTimer=setTimeout(queueMarketRefresh,MARKET_CHECK_MS);
    marketFetch=(async()=>{
      try{
        let feed;
        if(privateFeed){
          feed=await cloud4.readQuotes();
        }else{
          const response=await fetch('./market-data.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
          if(!response.ok)throw Error('Unavailable');
          feed=await response.json();
        }
        if(epoch!==marketEpoch)return;
        if(!feed?.quotes||typeof feed.quotes!=='object'||Array.isArray(feed.quotes))throw Error('Invalid feed');
        const empty=!Object.keys(feed.quotes).length;
        if(feed.status==='paused'||(empty&&['Public bulk distribution paused pending permissions review','Market feed not configured'].includes(feed.source))){
          marketFeed={status:'paused',quotes:{}};
          marketProblem='';
        }else{
          marketFeed=feed;
          marketProblem=empty?'No quotes were supplied. Recorded values are unchanged.':'';
        }
      }catch{
        if(epoch!==marketEpoch)return;
        marketFeed=null;
        marketProblem=privateFeed?'Private quotes unavailable. Check the market update in Panapetty-Backups. Saved values are unchanged.':'Closing data unavailable. Recorded values are unchanged.';
      }finally{if(epoch===marketEpoch)marketFetch=null}
    })();
  }
  if(marketFetch)await marketFetch;
  if(epoch!==marketEpoch||!canRefreshMarket()||cloud4.connected()!==privateFeed)return;
  if(marketFeed?.status==='paused'){updateMarketInfo();return}
  const selected=current();
  let changed=false,selectedChanged=false;
  if(marketFeed){
    // A manual refresh may override today's manual entry only for the open study.
    for(const stock of privateFeed?state.stocks:[selected]){
      if(!applyMarketQuote(stock,marketFeed,privateFeed,force&&stock===selected))continue;
      changed=true;
      if(stock===selected)selectedChanged=true;
    }
  }
  if(changed){
    save(); // One encrypted cloud save for the entire batch.
    const showsPrice=view==='overview'||(view==='workflow'&&[0,2,6].includes(step));
    if(view==='watchlist'||view==='swing'||(selectedChanged&&showsPrice)){
      preserveResearch41(render);
    }else if(selectedChanged&&view==='workflow')update();
  }
  if(!selectedChanged)updateMarketInfo();
  if(force)toast(selectedChanged?'Closing price and market cap updated':marketProblem||marketQuoteProblem(selected,marketFeed)||'No newer closing data available');
}
// The same saved close drives valuation, the overview, the watchlist and Stage 07.
function publicCloseDate(s){
  if(!pos(s.price)||!validOrderDate(s.asOf)||s.asOf>today())return 'Closing date unavailable';
  return (days(s.asOf,today())>4?'Historical close · ':'Close · ')+date4(s.asOf);
}
function priceMetric(s){
  if(publishedDetail())return metric('Closing price','valuationCmp',publicCloseDate(s));
  const note=pos(s.price)&&s.asOf?'Close · '+date4(s.asOf):'Closing price pending';
  return metric('Current market price','valuationCmp',note);
}
// The dialog edits the existing Stage 01 and 03 fields. Keep its draft out of the saved record.
function marketEditor(s){
  return `<section class="card market-editor">
    <p class="hint">Enter the closing price and date together for ${esc(s.company||s.ticker)}. You can update market cap separately.</p>
    <div class="grid">
      <label>Closing price (₹)<input id="marketPrice" type="number" inputmode="decimal" step="any" min="0" value="${esc(s.price)}"></label>
      <label>Closing date<input id="marketDate" type="date" max="${today()}" value="${esc(s.asOf)}"></label>
      <label>Market cap (₹ crore)<input id="marketCap" type="number" inputmode="decimal" step="any" min="0" value="${esc(s.cap)}"></label>
    </div>
    <p class="hint">These values are shared with Stage 01 Screening and Stage 03 Valuation.</p>
  </section>`;
}
function applyMarketDraft(){
  const s=current();
  if(!canManage()||publishedDetail()||!s)return false;
  const price=$('marketPrice'),date=$('marketDate'),cap=$('marketCap');
  const invalid=(input,message)=>{
    input.setCustomValidity(message);
    input.reportValidity();
    input.setCustomValidity('');
    return false;
  };
  const changeClose=price.value!==String(s.price??'')||date.value!==String(s.asOf??'');
  const changeCap=cap.value!==String(s.cap??'');
  if(changeClose&&!pos(price.value))return invalid(price,'Enter a positive closing price.');
  if(changeClose&&!date.value)return invalid(date,'Choose the closing date.');
  if(changeCap&&!pos(cap.value))return invalid(cap,'Enter a positive market cap.');
  const next={price:price.value,asOf:date.value,cap:cap.value};
  const changed=Object.keys(next).filter(key=>next[key]!==String(s[key]??''));
  for(const key of changed)s[key]=next[key];
  if(changed.length)manualMarketFields(s,changed);
  return true;
}
function queueMarketRefresh(){
  if(canRefreshMarket())queueMicrotask(()=>refreshMarketData());
}

function save(){
  if(!canManage())return;
  if(editing){$('save').textContent='Editing draft';$('save').dataset.state='draft';return;}
  try{
    state.stocks.forEach(status);
    SwingData.autosave();
    if(cloud4.connected())cloud4.queue();else ownerStatus4();
  }catch{
    $('save').textContent='Save failed · export backup';$('save').dataset.state='error';
    toast('Save failed. Export an encrypted backup before leaving.');
  }
}function put(id,v){if($(id))$(id).textContent=v;}
function signal(s){let d=days(s.signalDate,today());return d!=null&&d>=0?d:null;}
// Mark only validated guest records. Owner records may have identical fields,
// so neither an ID nor a saved publication preference establishes this scope.
const guestStudies=new WeakSet();
function screeningCap(s,publicStudy=guestStudies.has(s)){
  if(!publicStudy)return num(s.cap);
  const published=publicationRecord(s);
  return pos(published.cap)?num(published.cap):publicCapEstimate(published)?.value??null;
}
function qualifies(s){return signal(s)!=null&&screeningCap(s)>5000}
function screeningResult(s){
  if(signal(s)==null)return 'Pending';
  if(!pos(screeningCap(s)))return 'Cap pending';
  const label=qualifies(s)?'Market cap qualified':'Not qualified';
  return pos(s.cap)?label:label+' (estimated)';
}
const scrapItems=[['Inventory','Inventory'],['Receivables','Trade receivables'],['Cash','Cash & cash equivalents'],['Ppe','Factory, land, plant & machinery'],['Other','Other realizable assets']];
const scrapEligible=s=>s.scrapEnabled==='Yes';
function scrap(s){let eligible=scrapEligible(s),rows=scrapItems.map(([k])=>{let book=num(s['scrap'+k+'Book']),recovery=k==='Cash'?book:num(s['scrap'+k+'Recovery']);let valid=book!=null&&book>=0&&recovery!=null&&recovery>=0&&recovery<=book;return{book,recovery,valid,rate:valid&&book>0?100*recovery/book:null};});let liab=num(s.scrapLiabilities),costs=s.scrapCosts===''?0:num(s.scrapCosts),shares=num(s.scrapShares),complete=eligible&&rows.every(r=>r.valid)&&liab!=null&&liab>=0&&costs!=null&&costs>=0;let assets=complete?rows.reduce((a,r)=>a+r.recovery,0):null,net=complete?assets-liab-costs:null,perShare=net!=null&&shares>0?net/shares:null,marketCap=shares>0&&pos(s.price)?shares*num(s.price):null;return{eligible,rows,complete,assets,net,perShare,marketCap,discount:net>0&&marketCap>0?(1-marketCap/net)*100:null,up:net>0&&marketCap>0?(net/marketCap-1)*100:null};}
function isScrapMethod(s){return String(s.method??'').trim().toLowerCase()==='scrap / liquidation value';}
function valuation(s){let sc=scrap(s),base=isScrapMethod(s)?(sc.perShare>0?sc.perShare:null):s.method&&pos(s.manualBase)?num(s.manualBase):null;return{base,up:base!=null&&pos(s.price)?(base/num(s.price)-1)*100:null,mos:base!=null&&pos(s.price)?(1-num(s.price)/base)*100:null};}

function change(a,b,unit=''){a=num(a);b=num(b);if(a==null||b==null)return '—';if(unit.trim()==='%')return macroPP(a-b);return b===0?'—':pct((a-b)/Math.abs(b)*100);}
function latestFiling(s){return s.catalysts.filter(c=>c.filingDate&&c.filingDate<=today()).sort((a,b)=>b.filingDate.localeCompare(a.filingDate))[0];}function catalystNames(){return ['Quarterly earnings','Management guidance','Major order wins','Promoter Action','Credit Rating'];}
function filled(v){return v!==undefined&&v!==null&&String(v).trim()!=='';}
function hasFields(r,keys){return keys.every(k=>filled(r[k]));}
function hasNumbers(r,keys){return keys.every(k=>num(r[k])!=null);}
function historyComplete(r,k,n=5){return hasNumbers(r,Array.from({length:n},(_,i)=>k+i));}
function monitorComplete(r){switch(r.type){case 'Quarterly earnings':return filled(r.lastQuarter)&&hasNumbers(r,['revenueYoY','operatingProfitYoY']);case 'Monthly sales':return hasFields(r,['item','unit','historyMonth','historyQuarter'])&&historyComplete(r,'mHistory')&&historyComplete(r,'qHistory')&&num(r.mPriorYear)!=null;case 'Management guidance':return hasFields(r,['item','guidancePeriod','revisedGuidance']);case 'Major order wins':return hasNumbers(r,['orderValue','executionYears','orderMargin'])&&num(r.orderValue)>=0&&num(r.executionYears)>0;case 'Capacity utilization':return hasNumbers(r,['utilPrior','utilCurrent','utilVolumeYoY','utilRealizationYoY']);case 'Regulatory approval':return hasFields(r,['item','approvalAgency','approvalImpactText']);case 'Promoter Action':case 'Institutional buying':return filled(r[r.type==='Promoter Action'?'promoterName':'buyerName'])&&['Buy','Sell'].includes(r.ownershipAction)&&num(r.ownershipPct)!=null&&num(r.ownershipPct)>=0&&num(r.ownershipPct)<=100;case 'Credit Rating':return hasFields(r,['creditRatingAction','creditAgency','creditEventDate','creditStatusTrigger']);default:return hasFields(r,['type','item','observed','expected','notes']);}}
function availability(s,name){return s.catalystAvailability?.[name]||'';}
const stageMonitorNames={6:['Quarterly earnings'],4:['Major order wins','Credit Rating','Promoter Action'],5:['Management guidance']};
function monitorNamesForStage(s,i){let names=[...(stageMonitorNames[i]||[])];if(i===5&&s.monitors.some(r=>!catalystNames().includes(r.type)))names.push('Other / imported catalysts');return names;}
function timelineComplete(s,i=5){let names=monitorNamesForStage(s,i);return names.every(name=>{let a=availability(s,name);if(a==='Not Available')return true;if(a!=='Available')return false;let rows=s.monitors.filter(r=>name==='Other / imported catalysts'?!catalystNames().includes(r.type):r.type===name);return rows.length>0&&rows.every(monitorComplete);});}
function completion(s,publicStudy=guestStudies.has(s)){return [signal(s)!=null&&pos(screeningCap(s,publicStudy))&&Number.isSafeInteger(num(s.equityShares))&&pos(s.equityShares),!governanceReview(s)&&riskChecks.every(([k])=>['Yes','No'].includes(s[k]))&&declineReasons.every(({i})=>['Yes','No'].includes(s['reasonYes'+i])),filled(s.method)&&pos(s.price)&&pos(valuation(s).base)&&filled(s.asOf)&&(s.scrapEnabled==='No'||(s.scrapEnabled==='Yes'&&scrap(s).complete&&pos(s.scrapShares))),s.kpis.length>0&&s.kpis.every(r=>hasFields(r,['name','period','unit','direction'])&&!ambiguousLoss(r)&&['Higher','Lower','Closer to zero'].includes(r.direction)&&historyComplete(r,'v',6)),s.catalysts.length>0&&s.catalysts.every(r=>hasFields(r,['name','filingDate','confidence','confirm','notes'])&&r.confidence!=='Unknown')&&timelineComplete(s,4),filled(s.reratingCatalyst)&&timelineComplete(s,5),timelineComplete(s,6)];}
function status(s){let c=completion(s);s.done=Object.fromEntries(c.map((v,i)=>[i,!!v]));return c.filter(Boolean).length;}
// Equity share counts remain absolute in backups and public snapshots; the UI and CSV use crore shares.
function sharesInCrore(value){const n=num(value);if(!Number.isSafeInteger(n)||n<=0)return '';const whole=Math.floor(n/10000000),fraction=String(n%10000000).padStart(7,'0').replace(/0+$/,'');return String(whole)+(fraction?'.'+fraction:'');}
function sharesFromCrore(value){const v=String(value??'').trim();if(!v)return '';const m=v.match(/^(\d*)(?:\.(\d{0,7}))?$/);if(!m||(!m[1]&&!m[2]))return null;const count=BigInt(m[1]||'0')*10000000n+BigInt((m[2]||'').padEnd(7,'0'));return count>0n&&count<=BigInt(Number.MAX_SAFE_INTEGER)?String(count):null;}
function field(s,k,label,type='text',opts=[],wide=false,placeholder=''){let v=k==='equityShares'?sharesInCrore(s[k]):s[k]??'';return `<div class="field ${wide?'wide':''}"><label for="f_${k}">${esc(label)}</label>${type==='select'?`<select id="f_${k}" data-key="${k}">${[...new Set([...opts,...(v&&!opts.includes(v)?[v]:[])])].map(o=>`<option value="${esc(o)}" ${v===o?'selected':''}>${esc(o||'Select…')}</option>`).join('')}</select>`:type==='textarea'?`<textarea id="f_${k}" data-key="${k}" placeholder="${esc(placeholder)}">${esc(v)}</textarea>`:`<input id="f_${k}" data-key="${k}" type="${type}" ${type==='number'?(k==='equityShares'?'step="0.0000001" min="0.0000001" max="900719925.4740991" inputmode="decimal"':'step="any"'):''} value="${esc(v)}" placeholder="${esc(placeholder)}">`}</div>`;}
const f=field,grid=(...a)=>`<div class="grid">${a.join('')}</div>`,card=(title,desc,body)=>`<section class="card"><h3>${esc(title)}</h3>${desc?`<p class="hint">${esc(desc)}</p>`:'<div style="height:12px"></div>'}${body}</section>`,metric=(name,id,note='',focus=false)=>`<div class="metric ${focus?'focus':''}"><div class="metric-label">${esc(name)}</div><div class="metric-value" id="${id}">—</div><small>${esc(note)}</small></div>`,metrics=(...a)=>`<div class="metrics">${a.join('')}</div>`,check=(s,k,l)=>`<label class="check"><input type="checkbox" data-key="${k}" ${s[k]?'checked':''}>${esc(l)}</label>`,note=t=>`<div class="note">${esc(t)}</div>`;
function macroSeries(s,key){return Array.from({length:5},(_,i)=>num(s['macro'+key+i]));}
// Use the most recent contiguous run, ending at the latest filled entry (up to three readings).
function macroTrend(values,up,down,flat,mixed){let end=values.findLastIndex(v=>v!=null);let run=[];for(let i=end;i>=0&&values[i]!=null&&run.length<3;i--)run.unshift(values[i]);if(run.length<2)return {label:'Insufficient data',delta:null,n:run.length,run,dir:0};let diffs=run.slice(1).map((v,i)=>v-run[i]),delta=run.at(-1)-run[0];let dir=diffs.every(d=>d>=0)&&diffs.some(d=>d>0)?1:diffs.every(d=>d<=0)&&diffs.some(d=>d<0)?-1:0;return {label:dir>0?up:dir<0?down:diffs.every(d=>d===0)?flat:mixed,delta,n:run.length,run,dir};}
function macroSummary(s){let cpi=macroTrend(macroSeries(s,'Cpi'),'Rising inflation','Falling inflation','Flat inflation','Mixed inflation'),gdp=macroTrend(macroSeries(s,'Gdp'),'Economy speeding up','Economy slowing down','Stable growth','Mixed growth'),rates=macroSeries(s,'Rate'),current=latestMacroValue(s,'Rate');let rate=macroTrend(rates,'Policy rates rising','Policy rates falling','Policy rates unchanged','Mixed policy path');let asset='No clear quadrant',quadrant='Mixed';if(cpi.dir<0&&gdp.dir<0){asset='Bonds';quadrant='top-left';}else if(cpi.dir<0&&gdp.dir>0){asset='Common stocks';quadrant='top-right';}else if(cpi.dir>0&&gdp.dir<0){asset='Cash';quadrant='bottom-left';}else if(cpi.dir>0&&gdp.dir>0){asset='Gold & natural resources';quadrant='bottom-right';}return {inflation:cpi.label,growth:gdp.label,policy:rate.label,asset,quadrant,cpi,gdp,rate,current};}
function macroPP(n){return n==null?'—':(n>0?'+':'')+fmt(n,2)+' pp';}
function macroDiagram(s){let m=macroSummary(s),dx=m.gdp.delta,dy=m.cpi.delta,has=dx!=null&&dy!=null,scale=Math.max(1,Math.ceil(Math.max(Math.abs(dx??0),Math.abs(dy??0)))),cx=280,cy=161,hw=199,hh=112;let x=cx+(dx??0)/scale*hw,y=cy+(dy??0)/scale*hh;let quads=[['top-left',81,49,'BONDS'],['top-right',280,49,'COMMON STOCKS'],['bottom-left',81,161,'CASH'],['bottom-right',280,161,'GOLD / RESOURCES']];let rects=quads.map(([q,a,b,t])=>`<rect x="${a}" y="${b}" width="199" height="112" fill="${m.quadrant===q?'var(--soft)':'var(--bg)'}" stroke="var(--line)"/><text x="${a+99.5}" y="${b+22}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${t}</text>`).join('');return `<svg viewBox="0 0 560 330" role="img" aria-label="Data-driven macro quadrant: ${esc(m.inflation)}, ${esc(m.growth)}"><text x="280" y="17" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">Falling inflation ↑</text><text x="280" y="32" text-anchor="middle" font-size="10" fill="var(--muted)">CPI YoY change (pp)</text>${rects}<line x1="81" y1="161" x2="479" y2="161" stroke="var(--muted)"/><line x1="280" y1="49" x2="280" y2="273" stroke="var(--muted)"/><text x="75" y="53" text-anchor="end" font-size="10" fill="var(--muted)">−${scale}</text><text x="75" y="165" text-anchor="end" font-size="10" fill="var(--muted)">0</text><text x="75" y="273" text-anchor="end" font-size="10" fill="var(--muted)">+${scale}</text><text x="81" y="287" text-anchor="middle" font-size="10" fill="var(--muted)">−${scale}</text><text x="280" y="287" text-anchor="middle" font-size="10" fill="var(--muted)">0</text><text x="479" y="287" text-anchor="middle" font-size="10" fill="var(--muted)">+${scale}</text><text x="81" y="303" text-anchor="start" font-size="11" fill="var(--ink)">Slowing growth</text><text x="479" y="303" text-anchor="end" font-size="11" fill="var(--ink)">Speeding up</text><text x="280" y="303" text-anchor="middle" font-size="10" fill="var(--muted)">GDP YoY change (pp)</text><text x="280" y="322" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">Rising inflation ↓</text>${has?`<line x1="${cx}" y1="${y}" x2="${x}" y2="${y}" stroke="var(--accent)" stroke-dasharray="4 4"/><line x1="${x}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--accent)" stroke-dasharray="4 4"/><circle cx="${x}" cy="${y}" r="8" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"><title>GDP ${macroPP(dx)}; CPI ${macroPP(dy)}</title></circle>`:''}</svg><div class="resultline">GDP change: <strong>${esc(macroPP(dx))}</strong> &nbsp; CPI change: <strong>${esc(macroPP(dy))}</strong> &nbsp; Recorded repo rate: <strong>${m.current==null?'—':esc(fmt(m.current,2)+'%')}</strong></div><small class="muted">${has?'The dot uses actual changes across the latest consecutive readings, not a fixed picture. A mixed or flat trend does not select an asset regime.':'Enter at least two consecutive CPI and GDP readings to plot the macro position.'}</small>`;}
function latestMacroValue(s,key){return macroSeries(s,key).filter(v=>v!=null).at(-1)??null;}
function currentMacroValue(s,key){let v=latestMacroValue(s,key);return v==null?'—':fmt(v,2)+'%';}
function macroCard(s){let rows=[['Rate','Last 5 repo rates (%)','Last five recorded policy-rate levels'],['Cpi','Last 5 CPI inflation YoY (%)','Five consecutive monthly releases'],['Gdp','Last 5 real GDP growth YoY (%)','Five consecutive quarterly releases']];return card('Macroeconomic','Manual entry · Enter each history from oldest to latest. The three histories are independent and need not share dates.',`<div class="macro-current"><div class="field"><label for="currentRateDisplay">Recorded Repo rate (%)</label><output class="readonly-value current-derived" id="currentRateDisplay">${esc(currentMacroValue(s,'Rate'))}</output><small>Latest entered repo-rate reading</small></div><div class="field"><label for="currentCpiDisplay">Recorded CPI inflation YoY (%)</label><output class="readonly-value current-derived" id="currentCpiDisplay">${esc(currentMacroValue(s,'Cpi'))}</output><small>Latest entered monthly reading</small></div><div class="field"><label for="currentGdpDisplay">Recorded real GDP growth YoY (%)</label><output class="readonly-value current-derived" id="currentGdpDisplay">${esc(currentMacroValue(s,'Gdp'))}</output><small>Latest entered quarterly reading</small></div><div class="field macro-real-field"><label for="currentRealRateDisplay">Real Interest Rate (%)</label><output class="readonly-value current-derived" id="currentRealRateDisplay">${esc(realPolicyRateDisplay(s))}</output><small id="currentRealRateNote">${esc(realPolicyRateNote(s))}</small><small class="macro-formula">Repo rate − CPI inflation YoY</small></div></div><p class="macro-real-caution muted">Approximate backward-looking real policy rate using the latest entered readings. Repo and CPI dates may differ; this is not a forecast or a policy decision signal.</p>${rows.map(([key,label,desc])=>`<div class="macro-history"><h3>${label}</h3><p class="hint">${desc}</p><div class="macro-five">${Array.from({length:5},(_,i)=>'<div class="v5-period">'+f(s,'macro'+key+i,i===4?'5 · Latest':i===0?'1 · Oldest':String(i+1),'number')+datedMacroFields(s,key,i)+'</div>').join('')}</div>${f(s,'source'+key,'Source or bulletin title')}</div>`).join('')}${grid(f(s,'macroPolicyNotes','Notes / source context','textarea',[],true))}<div class="macro-results"><div id="macroHistoryCharts">${macroHistoryCharts(s)}</div>${metrics(metric('Inflation direction','macroInflation','Latest up to 3 consecutive readings',true),metric('Growth direction','macroGrowth','Quarterly real GDP YoY'),metric('Policy path','macroPolicy','Latest entered repo-rate history'))}<div class="metric"><div class="metric-label">Illustrative asset regime</div><div class="metric-value" id="macroQuadrant">—</div><small>Historical macro-cycle heuristic, not a performance prediction.</small></div><div id="macroDiagram" class="macro-diagram">${macroDiagram(s)}</div></div>${note('Compare the latest up to three contiguous entered readings for each indicator (minimum two). Flat or reversing directions do not force a quadrant. GDP is quarterly, CPI is monthly; the chart compares their respective changes, not equal-length periods. Repo rates are supporting context, not a third quadrant axis.')}`).replace('<section class="card">','<section class="card macro-tracker">');}
function sidebar(){if(!canManage()&&!publishedDetail()){$('sidebar').innerHTML='<div class="side-label">Public view · Read-only</div><button class="side-button" data-view="public">Published watchlist</button><button class="side-button" data-view="macro">Macroeconomic</button>';return;}if(publishedDetail()){let s=current();status(s);if(profileOnly(s)){$('sidebar').innerHTML='<button class="side-button" data-view="public">Published watchlist</button>';return;}$('sidebar').innerHTML=`<div class="side-label">Published research · Read-only</div><button class="side-button" data-view="public">← Published watchlist</button><select class="stockselect" id="publicStockSelect" aria-label="Select published company">${publicData.watchlist.map((r,i)=>`<option value="${i}" ${i===publicIndex?'selected':''}>${esc(r.company)}</option>`).join('')}</select><div class="side-sep"></div><div class="side-label">Research workflow</div><nav class="navsteps" aria-label="Published research stages">${stages.map(([n,t],i)=>`<button class="side-button ${view==='workflow'&&i===step?'active':''}" data-step="${i}" ${view==='workflow'&&i===step?'aria-current="step"':''}><span class="stepnum">${n}</span>${esc(t)}${s.done[i]?'<span class="done">✓</span>':''}</button>`).join('')}</nav><div class="sidefoot">${status(s)} of 7 stages complete</div><div class="side-sep"></div><button class="side-button macro-nav" data-view="macro">◫ &nbsp; Macroeconomic</button><div class="sidefoot">Published snapshot · Read-only</div>`;return;}let s=current();if(s)status(s);$('sidebar').innerHTML=`<div class="side-label">Research library</div><select class="stockselect" id="stockselect" aria-label="Select research company"><option value="">Select company</option>${state.stocks.filter(SwingData.vftc).map(x=>`<option value="${esc(x.id)}" ${s?.id===x.id?'selected':''}>${esc(x.company||x.ticker||'Unnamed company')}</option>`).join('')}</select><div class="side-sep"></div><div class="side-label">Research workflow</div><nav class="navsteps" aria-label="Research stages">${stages.map(([n,t],i)=>`<button class="side-button ${view==='workflow'&&i===step?'active':''}" data-step="${i}" ${view==='workflow'&&i===step?'aria-current="step"':''} ${!s?'disabled':''}><span class="stepnum">${n}</span>${esc(t)}${s?.done[i]?'<span class="done">✓</span>':''}</button>`).join('')}</nav><div class="side-sep"></div><div class="side-label macro-label">Macro research</div><div class="side-links"><button class="side-button macro-nav ${view==='macro'?'active':''}" data-view="macro" ${view==='macro'?'aria-current="page"':''}><span aria-hidden="true">◫</span><span>Macroeconomic</span></button><div class="side-sep"></div><button class="side-button ${view==='watchlist'?'active':''}" data-view="watchlist">▤ &nbsp; All companies</button>${s?'<button class="side-button" data-view="edit">✎ &nbsp; Edit company details</button>':''}</div><div class="sidefoot">${cloud4.connected()?'Private cloud · encrypted':'Manual backup · session only'} · IST</div>`;const nav=$('sidebar').querySelector('.navsteps'),active=nav?.querySelector('.active');if(active&&nav.scrollWidth>nav.clientWidth){const a=active.getBoundingClientRect(),n=nav.getBoundingClientRect();nav.scrollLeft+=a.left-n.left-(nav.clientWidth-a.width)/2;}}
function intro(edit=false){let s=edit?current():blank();return `<div class="welcome"><div class="eyebrow">${edit?'Company details':'Start new research'}</div><h2>${edit?'Edit company profile':'Which company are you researching?'}</h2><p class="muted" style="margin:8px 0 21px">Enter the company, sector and optional category to begin your seven-stage turnaround analysis.</p><form id="profile" class="card"><div class="grid"> <div class="field wide"><label for="company">Company name *</label><input id="company" required value="${esc(s.company)}" placeholder="e.g. Company Limited"></div><div class="field"><label for="sector">Sector *</label><input id="sector" required value="${esc(s.sector)}" placeholder="Type sector (e.g. Metal recycling)"></div><div class="field"><label for="category">Category (optional)</label><input id="category" value="${esc(s.category)}" placeholder="e.g. Agrochemicals"></div><div class="field"><label for="ticker">NSE / BSE ticker (for automatic market data)</label><input id="ticker" value="${esc(s.ticker)}" placeholder="e.g. HINDZINC or BSE:500188"></div>
      <div class="field"><label for="swPurpose">Research purpose</label><select id="swPurpose">${SwingData.purposes.map(x=>`<option ${s.researchPurpose===x?'selected':''}>${x}</option>`).join('')}</select></div></div><div class="footer" style="padding-top:20px"><span class="muted">* Required</span><button class="primary" type="submit">${edit?'Save company':'Start screening'} →</button></div></form><div class="card"><h3>Your research process</h3><div style="display:grid;gap:10px;margin-top:12px">${stages.map(([n,t,d])=>`<div class="row"><span><b style="color:var(--accent);margin-right:10px">${n}</b>${esc(t)}</span><small>${esc(d)}</small></div>`).join('')}</div></div></div>`;}
function oversold(s){
  const guest=publishedDetail(),estimate=guest?publicCapEstimate(s):null;
  const hint=estimate?estimate.basis:guest?'Market cap is rounded to the nearest ₹ crore.':
    'Market cap is shown to the nearest ₹ crore. Enter outstanding shares in crore (e.g. 15.17).';
  const capField=estimate?
    `<div class="field"><label>Estimated market cap (₹ crore)</label><span class="readonly-value">${esc(estimate.amount)}</span></div>`:
    f(s,'cap','Market cap (₹ crore)','number');
  return `<section class="card screening-minimal"><div class="screening-grid"><div class="metric focus"><div class="metric-label">Days since update</div><div class="metric-value" id="elapsed">—</div><small>Calendar days · research date = day 0</small></div><div class="metric signal-input"><div class="field"><label for="f_signalDate">Research date</label><input id="f_signalDate" data-key="signalDate" type="date" max="${today()}" value="${esc(s.signalDate)}"></div><small id="dateHint">Enter or update the research date manually.</small></div></div></section>`+
    card('Market cap & equity shares',hint,grid(capField,f(s,'equityShares','Equity shares (crore)','number',[],false,'e.g. 15.17'))+`<div class="resultline">Screening: <strong id="screening">—</strong></div>`+marketInfo(s));}

const risks=[['governance','Governance','Promoter pledges, auditor issues, related-party transactions, regulatory concerns'],['debtRisk','Debt & solvency','Debt, interest coverage, cash flow, credit ratings'],['liquidityRisk','Liquidity','Trading liquidity, working capital, funding access'],['structuralRisk','Structural business risks','Market share, disruption, demand erosion, business viability']];
function yesNo(s,k,title){return `<div class="yn-group" role="group" aria-label="${esc(title)}">${['Yes','No'].map(v=>`<label class="yn-option"><input type="radio" name="${esc(k)}" data-key="${esc(k)}" value="${v}" ${s[k]===v?'checked':''}>${v}</label>`).join('')}</div>`;}
function detachLegacyCommodity(s){
 if(!s.commodityUnlinkedVersion){
  const name=String(s.costCommodityName??'').trim(),unit=String(s.costCommodityUnit??'').trim();
  if(name||unit){const old='Previous commodity: '+[name,unit].filter(Boolean).join(' · ');const notes=String(s.reasonNotes2??'').trim();s.reasonNotes2=notes?[notes,old].join('\n'):old;}
  s.commodityUnlinkedVersion=1;
 }
 s.monitors.forEach(r=>{if(r.type==='Raw material price declines')delete r.linkedCostImpact;});
}
function riskview(s){return card('Major debt, governance or structural red flags?','Review each risk independently of your recovery assessment.',riskChecks.map(([k,title,desc])=>`<div class="record question-row risk-check"><div class="question-top"><div><h3>${esc(title)}?</h3><small class="muted">${esc(desc)}</small></div>${yesNo(s,k,title)}</div><div id="detail_${k}" ${s[k]==='Yes'?'':'hidden'} class="question-detail">${f(s,k+'Notes','Red flag details / evidence (optional)','textarea')}</div></div>`).join('')+(s.archivedGovernanceReason?.answer==='Yes' ? grid(f(s,'governanceConfirmed','An older record flagged governance concerns. Review both answers before confirming.','select',['','Reviewed and confirmed'],true))+note('Archived evidence · '+esc(s.archivedGovernanceReason.notes||'No note recorded')):'')+(s.legacyRedFlag?note('An earlier assessment recorded a high risk. Review the three checks again before clearing it.'):'')+note('A Yes answer adds a risk flag to the summary. Your recovery assessment stays as written.'))+card('Reasons for the decline','Review the nine possible causes. Multiple factors can contribute to the same decline.',declineReasons.map(({r:reason,i},ordinal)=>{let v=correctionGuide[reason],k='reasonYes'+i;return `<div class="record question-row"><div class="question-top"><div><h3><span class="muted">${String(ordinal+1).padStart(2,'0')}.</span> ${esc(reason)}</h3></div>${yesNo(s,k,reason)}</div><div class="question-detail" id="detail_${k}" ${s[k]==='Yes'?'':'hidden'}><div class="row reason-info"><small>${esc(v.recovery)}</small></div>${f(s,'reasonNotes'+i,'Reason-specific evidence / notes (optional)','textarea')}</div></div>`;}).join(''));}
function updateCorrection(s){syncCorrection(s);[...riskChecks.map(([k])=>k),...declineReasons.map(({i})=>'reasonYes'+i)].forEach(k=>{if($('detail_'+k))$('detail_'+k).hidden=s[k]!=='Yes';});}

function valview(s){return `<div class="metrics valuation-top">${priceMetric(s)}${metric('Estimated fair value','fair','₹ per share',true)}${metric('Value vs. close','upside','Relative to CMP')}${metric('Margin of safety','mos','Relative to fair value')}</div>`+card('1. Which valuation method fits this company?','Enter the valuation method used in your independent research. Set the three estimates in rupees per share.',grid(f(s,'method','Valuation method','text',[],false,'e.g. Forward P/E, DCF, SOTP / NAV'),f(s,'price',publishedDetail()?'Published close (₹)':'Current market price (₹)','number'),f(s,'asOf','Closing price date','date'))+marketInfo(s)+'<div class="grid three scenario-inputs">'+f(s,'bearValue','Downside estimate (₹)','number')+f(s,'manualBase','Base estimate (₹)','number')+f(s,'bullValue','Upside estimate (₹)','number')+'</div>'+note('The base estimate sets fair value. For Scrap / liquidation value, the asset recovery calculation supplies the base.'))+scrapview(s);}
function scrapview(s){return card('2. Scrap Math & Cigar Butt Investing','Select Yes to use the conservative balance-sheet valuation calculator.',`<div class="question-top"><strong>Use Scrap Math valuation?</strong>${yesNo(s,'scrapEnabled','Use Scrap Math valuation')}</div><div id="scrapEnabledPanel" ${s.scrapEnabled==='Yes'?'':'hidden'}><div id="scrapPanel" ${scrapEligible(s)?'':'hidden'}><div class="scrap-divider"></div><h3>Conservative asset recovery</h3><p class="hint">Use ₹ crore for all balance-sheet amounts. Enter 0 explicitly for an absent asset or liability. Enter non-overlapping asset categories; exclude goodwill or other assets with no realizable value by entering zero recovery.</p><div class="tablewrap"><table class="scrap-table"><thead><tr><th>Asset / liability item</th><th>Carrying value (₹ Cr)</th><th>Conservative recovery (₹ Cr)</th><th>Recovery / haircut</th></tr></thead><tbody>${scrapItems.map(([k,label])=>`<tr><td>${esc(label)}</td><td>${f(s,'scrap'+k+'Book','Book value','number')}</td><td>${k==='Cash'?'<strong id="scrapCashRecovery">—</strong><small class="scrap-cash-note">Full face value</small>':f(s,'scrap'+k+'Recovery','Recovery value','number')}</td><td id="scrapRate${k}">—</td></tr>`).join('')}<tr><td>Total liabilities (all claims)</td><td>${f(s,'scrapLiabilities','Liabilities','number')}</td><td id="scrapLiabFull">—</td><td>100% deducted</td></tr></tbody></table></div>${grid(f(s,'scrapCosts','Additional liquidation costs / taxes (₹ Cr, optional)','number',[],false,'0'),f(s,'scrapShares','Outstanding equity shares (crore shares)','number'),f(s,'scrapNotes','Recovery assumptions / balance-sheet source / date','textarea',[],true,'Include restricted cash, contingent liabilities, claims and realizability.'))}<div class="note" id="scrapValidation">Complete all required asset and liability values.</div>${metrics(metric('Total conservative asset value','scrapAssets','₹ crore'),metric('Net scrap value','scrapNet','₹ crore · after all liabilities and costs',true),metric('Scrap value per share','scrapPerShare','₹ per share'))}${metrics(metric('Implied market cap at CMP','scrapMarketCap','₹ crore · shares × CMP'),metric('Discount to net scrap value','scrapDiscount','Margin of safety'),metric('Potential upside to scrap value','scrapUpside','Relative to CMP'))}${note('Net scrap value = recovered assets − all liabilities − liquidation costs. Per-share value = net scrap value ÷ crore shares. Cash assumes unrestricted, realizable cash at face value. Negative net value is displayed but does not imply a positive equity valuation. Select Scrap / liquidation value as the primary method to use this value in the main valuation assessment. Liquidation proceeds are uncertain and may not be distributed to shareholders.')}</div></div>`);}
function updateScrap(s){let sc=scrap(s);if($('scrapEnabledPanel'))$('scrapEnabledPanel').hidden=s.scrapEnabled!=='Yes';if($('scrapPanel'))$('scrapPanel').hidden=!sc.eligible;if($('f_manualBase'))$('f_manualBase').disabled=isScrapMethod(s);put('scrapCashRecovery',rs(sc.rows[2].book));put('scrapLiabFull',rs(num(s.scrapLiabilities)));scrapItems.forEach(([k],i)=>{let r=sc.rows[i];put('scrapRate'+k,!r.valid?(r.book!=null&&r.recovery!=null?'Invalid values':'—'):r.book===0?'No asset':pct(r.rate)+' recovered · '+pct(100-r.rate)+' haircut');});put('scrapAssets',rs(sc.assets));put('scrapNet',rs(sc.net));put('scrapPerShare',rs(sc.perShare));put('scrapMarketCap',rs(sc.eligible?sc.marketCap:null));put('scrapDiscount',pct(sc.discount));put('scrapUpside',pct(sc.up));put('scrapValidation',!sc.complete?'Enter every carrying/recovery amount and total liabilities; recovery must be between zero and carrying value.':sc.perShare==null?'Enter positive outstanding shares to calculate per-share value.':sc.net<=0?'No positive equity scrap value after liabilities and costs.':'Scrap value calculated from your assumptions.');}

function arrayfield(k,i,r,name,label,type='text',opts=[]){let v=r[name]??'';return `<div class="field"><label>${esc(label)}</label>${type==='select'?`<select aria-label="${esc(label)}" data-array="${k}" data-index="${i}" data-field="${name}">${[...new Set([...opts,...(v&&!opts.includes(v)?[v]:[])])].map(x=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(x||(name==='approvalImpact'?'Select rating':name==='ownershipAction'?'Select action':'Select…'))}</option>`).join('')}</select>`:type==='textarea'?`<textarea aria-label="${esc(label)}" data-array="${k}" data-index="${i}" data-field="${name}">${esc(v)}</textarea>`:`<input aria-label="${esc(label)}" type="${type}" ${type==='number'?'step="any"'+(name==='ownershipPct'?' min="0" max="100"':''):''} data-array="${k}" data-index="${i}" data-field="${name}" ${name==='filingDate'?`max="${today()}"`:''} value="${esc(v)}">`}</div>`;}

function catalystTitle(r){return String(r.name??'').trim()||'New catalyst';}
function catview(s,events){
  const summary=metrics(metric('Latest filed catalyst','nextName','',true),metric('Latest filing date','latestFilingDate'),metric('Catalysts recorded','eventCount'));
  if(!editing)return summary+event31(s,events);
  const records=s.catalysts.map((r,i)=>`<div class="record" data-event-record="${i}"><div class="row"><h3 id="catalystTitle_${i}" class="catalyst-record-title">${esc(catalystTitle(r))}</h3><button class="remove" data-remove="catalysts" data-index="${i}">Remove</button></div><div class="grid" style="margin-top:12px">${arrayfield('catalysts',i,r,'name','Event / catalyst')}${arrayfield('catalysts',i,r,'filingDate','Filing date','date')}<div class="wide" style="grid-column:1/-1">${arrayfield('catalysts',i,r,'confidence','Confidence','select',['Unknown','Low','Medium','High'])}</div>${arrayfield('catalysts',i,r,'confirm','Status','textarea')}${arrayfield('catalysts',i,r,'notes','Details','textarea')}</div></div>`).join('');
  return summary+`<section class="card">${records}</section>`;
}
const monitorGuide={
'Quarterly earnings':['Quarterly','Very high'],
'Management guidance':['Event-based','Very high'],
'Major order wins':['Event-based','High'],
'Promoter Action':['Event-based','Supporting'],
'Credit Rating':['Event-based','Supporting']};
function monitorRow(){return {historyQuarter:latestQuarter(),historyMonth:monthShift(today().slice(0,7),-1),unit:'',type:'',item:'',observed:'',expected:'',last:'',next:'',event:'',status:'Not yet assessed',notes:''};}
function commodityRow(){return {name:'',unit:'',historyMonth:monthShift(today().slice(0,7),-1),historyQuarter:latestQuarter(),exposure:'Input cost',impact:'Unknown',...Object.fromEntries(['m','q'].flatMap(k=>Array.from({length:5},(_,i)=>[k+'History'+i,'']))) };}
function dueLabel(date){let d=days(today(),date);return d==null?'Date not set':d<0?Math.abs(d)+' days overdue':d===0?'Due today':d+' days remaining';}
const timelineOpen=new Map();
function captureTimelinePanels(){if(editing)return;let root=$('readview').hidden?$('main'):$('readview');let panels=[...root.querySelectorAll('.timeline-panel')];if(panels.length){let key=panels[0].dataset.company,set=timelineOpen.get(key)||new Set();for(let p of panels){if(p.open)set.add(p.dataset.panel);else set.delete(p.dataset.panel);}timelineOpen.set(key,set);}}
function earningsStats(r){let revenue=num(r.revenueYoY),profit=num(r.operatingProfitYoY);if(revenue==null||profit==null)return {dol:null,label:'Enter both YoY percentages',spread:null};let spread=profit-revenue,dol=revenue===0?null:profit/revenue;let label=revenue===0?'Flat revenue · DOL unavailable':revenue>0?(profit<0?'Negative operating performance':profit>revenue?'Positive operating leverage':profit===revenue?'Proportional growth':'Weak operating leverage'):(profit<revenue?'Downside operating leverage':profit===revenue?'Proportional decline':profit>=0?'Resilient operating profit':'Profit decline slower than revenue');return {dol:Number.isFinite(dol)&&dol!=null?dol:null,label,spread};}
function earningsQuarter(r,i){let periods=Array.from({length:24},(_,j)=>quarterLabel(periodShift(latestQuarter(),-j)));return arrayfield('monitors',i,r,'lastQuarter','Last quarter','select',['',...periods]);}
function earningsForm(r,i,draftType=''){return `<div class="record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>Quarterly earnings</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid" style="margin-top:12px">${earningsQuarter(r,i)}${arrayfield('monitors',i,r,'revenueYoY','Revenue YoY (%)','number')}${arrayfield('monitors',i,r,'operatingProfitYoY','Operating profit YoY (%)','number')}</div><div class="earnings-result"><h3>Operating leverage &amp; DOL</h3><div class="grid"><div class="metric"><div class="metric-label">Operating leverage check</div><div class="metric-value earnings-status" id="el_${i}">—</div><small>Operating profit growth minus revenue growth: <strong id="es_${i}">—</strong></small></div><div class="metric"><div class="metric-label">Observed DOL (YoY growth ratio)</div><div class="metric-value" id="ed_${i}">—</div><small>Operating profit YoY ÷ Revenue YoY</small></div></div></div>${note('Use comparable YoY revenue and operating profit (preferably EBIT) with positive prior-year bases. Enter percentage values, e.g. 10 for 10%. DOL is an observed growth-ratio proxy, not a fixed-cost forecast. Zero revenue growth makes DOL undefined; negative or near-zero base profits can make this analysis misleading.')}</div>`;}
function monthShift(p,n){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(p||''))return '';let [y,m]=p.split('-').map(Number);return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);}
function monthLabel(p){return p?new Date(p+'-01T00:00:00Z').toLocaleDateString('en-IN',{month:'short',year:'numeric',timeZone:'UTC'}):'—';}
function historyPeriod(r,kind){return kind==='q'?(r.historyQuarter??latestQuarter()):(r.historyMonth??monthShift(today().slice(0,7),-1));}
function historyLabels(r,kind){let p=historyPeriod(r,kind);return Array.from({length:5},(_,j)=>kind==='q'?(quarterLabel(periodShift(p,j-4))||'Quarter '+(j+1)):p?monthLabel(monthShift(p,j-4)):'Month '+(j+1));}
function historyStats(r,kind){let v=Array.from({length:5},(_,j)=>num(r[kind+'History'+j])),a=v[4],b=v[3],old=kind==='q'?v[0]:num(r.mPriorYear),p=historyPeriod(r,kind);let d=a==null||b==null?null:a-b;let unit=String(r.unit||'').trim();let calc=(x,y)=>x==null||y==null?'—':unit==='%'?fmt(x-y)+' pp':y===0?'—':pct((x-y)/Math.abs(y)*100);return {v,latest:calc(a,b),span:p?calc(a,old):'—',direction:d==null?'—':d>0?'Rising':d<0?'Falling':'Flat'};}
function historyChart(r,kind,customLabels){let {v}=historyStats(r,kind),finite=v.filter(x=>x!=null);if(!finite.length)return '<small class="muted">Enter period values to display a trend.</small>';let lo=Math.min(...finite),hi=Math.max(...finite),span=hi-lo||1,xy=(x,j)=>[54+j*110,108-(x-lo)/span*72],paths='',dots='';v.forEach((x,j)=>{if(x==null)return;let [cx,cy]=xy(x,j);if(j&&v[j-1]!=null){let [px,py]=xy(v[j-1],j-1);paths+=`<path class="line" d="M${px} ${py} L${cx} ${cy}"/>`;}dots+=`<circle cx="${cx}" cy="${cy}" r="4"/><text class="point-label" x="${cx}" y="${cy-10}" text-anchor="middle">${esc(fmt(x))}</text>`;});return `<svg viewBox="0 0 550 150" role="img" aria-label="Five-period trend"><line class="axis" x1="35" y1="122" x2="520" y2="122"/>${paths}${dots}${(customLabels||historyLabels(r,kind)).map((x,j)=>`<text x="${54+j*110}" y="140" text-anchor="middle">${esc(x)}</text>`).join('')}</svg>`;}
function historySection(r,i,kind){let quarterly=kind==='q',p=historyPeriod(r,kind),key=quarterly?'historyQuarter':'historyMonth',periods=Array.from({length:24},(_,j)=>periodShift(latestQuarter(),-j));if(quarterly&&p&&!periods.includes(p))periods.push(p);let label=quarterly?'Latest reported quarter':'Latest completed month',title=quarterly?'Last 5 quarters':'Last 5 months';let period=quarterly?`<div class="field"><label>${label}</label><select aria-label="${label}" data-array="monitors" data-index="${i}" data-field="${key}">${periods.map(x=>`<option value="${esc(x)}" ${x===p?'selected':''}>${esc(quarterLabel(x))}</option>`).join('')}</select></div>`:arrayfield('monitors',i,{...r,[key]:p},key,label,'month');let labels=historyLabels(r,kind);let prior=quarterly?'':`<div class="field" style="margin-top:12px;max-width:320px"><label id="hpy_${i}">${esc('Same month last year · '+monthLabel(monthShift(p,-12)))}</label><input aria-labelledby="hpy_${i}" type="number" step="any" data-array="monitors" data-index="${i}" data-field="mPriorYear" value="${esc(r.mPriorYear??'')}"><small class="muted">Required for true monthly YoY change.</small></div>`;return `<div class="history-block"><h3>${title}</h3>${period}<div class="history-five">${labels.map((name,j)=>`<div class="field"><label id="hl${kind}${j}_${i}">${esc(name)}</label><input aria-labelledby="hl${kind}${j}_${i}" type="number" step="any" data-array="monitors" data-index="${i}" data-field="${kind}History${j}" value="${esc(r[kind+'History'+j]??'')}"></div>`).join('')}</div>${prior}<div class="kpi-chart" id="hc${kind}_${i}">${historyChart(r,kind)}</div><div class="resultline"><span>Latest ${quarterly?'QoQ':'MoM'}: <strong id="hd${kind}_${i}">—</strong></span><span>YoY change: <strong id="hs${kind}_${i}">—</strong></span><span>Trend: <strong id="ht${kind}_${i}">—</strong></span></div></div>`;}
function historyForm(r,i,draftType=''){let raw=r.type==='Raw material price declines';return `<div class="record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>${esc(raw?'Raw material price history':'Sales / demand history')}</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid" style="margin-top:12px">${arrayfield('monitors',i,r,'item',raw?'Raw material / commodity name':'Sales / demand metric')+arrayfield('monitors',i,r,'unit',raw?'Currency / unit (e.g. ₹/kg)':'Unit (e.g. ₹ Cr, units, %)')}</div>${raw?'':historySection(r,i,'m')}${historySection(r,i,'q')}<div class="grid" style="margin-top:12px">${arrayfield('monitors',i,r,'notes','Source / notes','textarea')}</div>${note(raw?'Enter comparable quarterly average prices or another consistent price basis. Falling input prices may support margins but do not guarantee recovery.':'Enter monthly and quarterly figures independently; quarterly totals are not inferred from the five monthly values. Use a consistent metric, unit and aggregation basis. Seasonality can affect trends.')}</div>`;}
function updateHistory(r,i){let kinds=r.type==='Raw material price declines'?['q']:r.type==='Monthly sales'?['m','q']:[];kinds.forEach(kind=>{let st=historyStats(r,kind);historyLabels(r,kind).forEach((label,j)=>put('hl'+kind+j+'_'+i,label));put('hd'+kind+'_'+i,st.latest);put('hs'+kind+'_'+i,st.span);if(kind==='m')put('hpy_'+i,'Same month last year · '+monthLabel(monthShift(historyPeriod(r,kind),-12)));put('ht'+kind+'_'+i,st.direction);if($('hc'+kind+'_'+i))$('hc'+kind+'_'+i).innerHTML=historyChart(r,kind);});}
function guidanceForm(r,i,draftType=''){return `<div class="record guidance-record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="guidance-columns">${arrayfield('monitors',i,r,'item','Category')}${arrayfield('monitors',i,r,'guidancePeriod','Timeline')}${arrayfield('monitors',i,r,'revisedGuidance','Value')}${arrayfield('monitors',i,r,'outcome','Outcome','select',['','On track','Met','Delayed','Missed','Withdrawn'])}</div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div></div>`;}
function guidanceGroup(records){return `<div class="guidance-group"><div class="guidance-head"><span>Category</span><span>Timeline</span><span>Value</span><span>Outcome</span><span></span></div>${records.length?records.map(([r,i])=>`<div class="guidance-edit-row">${arrayfield('monitors',i,r,'item','Category')}${arrayfield('monitors',i,r,'guidancePeriod','Timeline')}${arrayfield('monitors',i,r,'revisedGuidance','Value')}${arrayfield('monitors',i,r,'outcome','Outcome','select',['','On track','Met','Delayed','Missed','Withdrawn'])}<button type="button" class="remove guidance-remove" data-remove="monitors" data-index="${i}" aria-label="Remove guidance row">Remove</button></div>`).join(''):'<p class="hint">No guidance records yet.</p>'}<div class="guidance-actions"><button type="button" data-guidance-add>+ Add guidance row</button></div></div>`;}
function guidanceReadTable(records){
  records=guidanceGroups(records);
  const showOutcome=true;
  const columns=[['Category','item'],['Timeline','guidancePeriod'],['Value','revisedGuidance']];
  if(showOutcome)columns.push(['Outcome','outcome']);
  const heads=columns.map(([name])=>'<th scope="col">'+name+'</th>').join('');
  const body=records.map(r=>'<tr>'+columns.map(([name,key])=>'<td data-label="'+name+'">'+esc(r[key]||(key==='outcome'?'Awaiting review':'—'))+'</td>').join('')+'</tr>').join('');
  return '<div class="guidance-group guidance-read"><div class="guidance-table-wrap"><table class="guidance-table'+(showOutcome?' with-outcomes':'')+'"><thead><tr>'+heads+'</tr></thead><tbody>'+
    (body||'<tr><td colspan="'+columns.length+'" class="muted">No guidance records yet.</td></tr>')+
    '</tbody></table></div><div class="guidance-actions"><button type="button" data-read-action="edit-guidance">'+(records.length?'Edit guidance':'+ Add guidance')+'</button></div></div>';
}
function validOrderDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'0001-01-01')return false;
  const parsed=new Date(value+'T00:00:00Z');
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function orderStats(r){let value=num(r.orderValue),years=num(r.executionYears),margin=num(r.orderMargin);let annual=value!=null&&value>=0&&years>0?value/years:null;if(!Number.isFinite(annual))annual=null;let profit=annual!=null&&margin!=null?annual*margin/100:null;return {annual,profit:Number.isFinite(profit)?profit:null};}
function orderForm(r,i,draftType=''){return `<div class="record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>${draftType?'New order':'Order contribution'}</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid" style="margin-top:12px">${arrayfield('monitors',i,r,'item','Order / contract name (optional)')}${arrayfield('monitors',i,r,'orderDate','Order date','date')}${arrayfield('monitors',i,r,'orderValue','Order value (₹ crore)','number')}${arrayfield('monitors',i,r,'executionYears','Execution years (e.g. 1.5)','number')}${arrayfield('monitors',i,r,'orderMargin','Expected operating margin (%)','number')}</div><div class="grid" style="margin-top:14px"><div class="metric"><div class="metric-label">Estimated annual revenue contribution</div><div class="metric-value" id="or_${i}">—</div><small>₹ crore per year</small></div><div class="metric"><div class="metric-label">Estimated annual operating profit contribution</div><div class="metric-value" id="op_${i}">—</div><small>₹ crore per year</small></div></div>${note('Annual operating profit = (order value ÷ execution years) × (operating margin ÷ 100). Assumes uniform execution and a constant margin; actual recognition may vary. Enter only the company-attributable order value and a positive execution period.')}</div>`;}
function capacityStats(r){
 const n=k=>num(r[k]), percent=k=>{let v=n(k);return v!=null&&v>=0&&v<=100?v:null;};
 const a=percent('utilPrior'),b=percent('utilCurrent'),vol=n('utilVolumeYoY'),real=n('utilRealizationYoY');
 const u=a==null||b==null?null:b-a;
 let level=b==null?'Enter a valid utilization (0–100%)':b>=90?'High utilization · check capacity constraints':b>=85?'High utilization · monitor bottlenecks':b>=75?'Within indicative 75–85% band':b>=65?'Ramp-up range · monitor progress':b>=55?'Indicative starting band':'Low utilization · investigate demand';
 let volume=vol==null||real==null?'Enter both YoY rates':vol< -100||real< -100?'Check inputs: growth cannot be below −100%':vol>0&&vol>real?'Volume growth exceeds realization growth':vol>0&&vol===real?'Volume and realization growth equal':vol>0?'Volumes rising · realization growth higher':real>0?'Realization-led improvement without volume growth':'No positive volume growth';
 return {u,level,volume};
}
function capacityForm(r,i,draftType=''){
 const f=(key,label,type='number',opts=[])=>arrayfield('monitors',i,r,key,label,type,opts);
 const result=(label,key)=>`<div class="resultline">${label}: <strong id="${key}_${i}">—</strong></div>`;
 const check=(title,look,why,fields)=>`<div class="record" style="margin:12px 0"><h3>${title}</h3><p class="muted" style="margin:5px 0">${look}</p><p class="muted" style="margin:5px 0 14px"><strong>Why it matters:</strong> ${why}</p>${fields}</div>`;
 return `<div class="record capacity-record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>Capacity utilization</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div>`+
 check('1. Current utilization level','Look for movement from 55–65% toward 75–85%+.','Operating leverage can improve as fixed costs are spread over higher output; near 85–90% or above, bottlenecks or new capex may arise. These bands are indicative, not universal.',`<div class="grid">${f('utilPrior','Previous utilization (%)')}${f('utilCurrent','Current utilization (%)')}</div>${result('Utilization change','cuChange')}${result('Utilization level','cuLevel')}`)+
 check('2. Volume growth vs. realization','Compare volume YoY growth with realization (selling price per unit) YoY growth.','True utilization gains should be supported by output volume rather than only raw material price pass-through.',`<div class="grid">${f('utilVolumeYoY','Volume growth YoY (%)')}${f('utilRealizationYoY','Realization growth YoY (%)')}</div>${result('Growth driver','cuVolume')}`)+`</div>`;
}
function updateCapacity(r,i){let v=capacityStats(r);put('cuChange_'+i,v.u==null?'—':fmt(v.u)+' pp');put('cuLevel_'+i,v.level);put('cuVolume_'+i,v.volume);}
function catalystColumns(r,i,draftType,title,fields,hint='',cls='three'){
 return `<div class="record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>${esc(title)}</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid ${cls}" style="margin-top:12px">${fields.map(([k,l,t,o])=>arrayfield('monitors',i,r,k,l,t||'text',o||[])).join('')}</div>${hint?note(hint):''}</div>`;
}
function regulatoryForm(r,i,draftType){return catalystColumns(r,i,draftType,'Regulatory approval',[['item','Approval item'],['approvalAgency','Approval agency'],['approvalImpactText','Impact','textarea']],'Describe the expected business impact in words.');}
function ownershipForm(r,i,draftType){let promoter=r.type==='Promoter Action';return catalystColumns(r,i,draftType,promoter?'Promoter Action':'Institutional buying',[[promoter?'promoterName':'buyerName',promoter?'Promoter name':'Buyer name'],['ownershipAction','Buy or Sell','select',['','Buy','Sell']],['ownershipPct','How much percentage (%)','number']],'Enter the size of the transaction as a percentage of total company equity (not percentage change in the holder’s own stake). Enter a positive percentage; direction comes from Buy or Sell.');}
function creditForm(r,i,draftType=''){
 const f=(key,label,type='text')=>arrayfield('monitors',i,r,key,label,type);
 return `<div class="record credit-record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>Credit Rating</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid credit-grid" style="margin-top:12px">${f('creditRatingAction','Rating Action')}${f('creditAgency','Credit Agency')}${f('creditEventDate','Event date','date')}<div class="credit-status-wide">${f('creditStatusTrigger','Status & Next Trigger','textarea')}</div></div></div>`;
}
function interestForm(r,i,draftType=''){
 const f=(key,label,type='number')=>arrayfield('monitors',i,r,key,label,type);
 return `<div class="record interest-record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>Last 5 interest rate changes</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><p class="hint">Enter five policy-rate changes in chronological order (oldest to latest). Use the rate after each decision.</p><div class="rate-history">${Array.from({length:5},(_,j)=>`<div class="rate-row"><strong class="rate-seq">${j+1}</strong>${f('rateDate'+j,'Change date','date')}${f('rateValue'+j,'Interest rate (%)')}${f('rateInflation'+j,'Inflation YoY (%)')}${f('rateGdp'+j,'GDP growth YoY (%)')}</div>`).join('')}</div>${note('For India, use the RBI policy repo rate, CPI inflation YoY and real GDP growth YoY. Enter the macro readings available at each decision date; GDP is quarterly, not a daily or monthly observation. Leave unavailable values blank.')}</div>`;
}
function monitorForm(r,i,draftType=''){if(r.type==='Quarterly earnings')return earningsForm(r,i,draftType);if(r.type==='Management guidance')return guidanceForm(r,i,draftType);if(r.type==='Major order wins')return orderForm(r,i,draftType);if(r.type==='Capacity utilization')return capacityForm(r,i,draftType);if(r.type==='Regulatory approval')return regulatoryForm(r,i,draftType);if(r.type==='Interest rate changes')return interestForm(r,i,draftType);if(['Promoter Action','Institutional buying'].includes(r.type))return ownershipForm(r,i,draftType);if(r.type==='Credit Rating')return creditForm(r,i,draftType);if(['Raw material price declines','Monthly sales'].includes(r.type))return historyForm(r,i,draftType);return `<div class="record" ${draftType?`data-monitor-draft="${esc(draftType)}"`:''}><div class="row"><h3>${draftType?'New monitoring record':esc(r.item||r.type||'Imported catalyst')}</h3><button class="remove" data-remove="monitors" data-index="${i}">Remove</button></div><div class="grid" style="margin-top:12px">${!Object.hasOwn(monitorGuide,r.type)?arrayfield('monitors',i,r,'type','Catalyst type','select',['',...Object.keys(monitorGuide)]):''}${arrayfield('monitors',i,r,'item','Company-specific indicator / event')}${arrayfield('monitors',i,r,'observed','Latest observation / value')}${arrayfield('monitors',i,r,'expected','Expected improvement / trigger')}${arrayfield('monitors',i,r,'last','Last checked date','date')}${arrayfield('monitors',i,r,'next','Next monitoring date','date')}${arrayfield('monitors',i,r,'event','Expected catalyst date (if known)','date')}${arrayfield('monitors',i,r,'status','Current status','select',['Not yet assessed','Deteriorating','Stable','Improving','Confirmed','Closed'])}${arrayfield('monitors',i,r,'notes','Evidence / source / company impact','textarea')}</div></div>`;}
function timelinePanel(s,name,g,records,k){let open=timelineOpen.get(s.id)?.has(name)??(name==='Quarterly earnings'),known=Object.hasOwn(monitorGuide,name),a=availability(s,name);return `<details class="timeline-panel" data-company="${esc(s.id)}" data-panel="${esc(name)}" ${open?'open':''}><summary><strong class="timeline-title">${esc(name)}</strong><span class="timeline-frequency">${esc(g[0])}</span><span class="timeline-priority">${esc(g[1])}</span><span class="timeline-count" id="timelineCount_${k}">${a==='Not Available'?'Not Available':a==='Available'?(records.length?records.length+' saved':'Available · no data'):'Not assessed'}</span><span class="timeline-arrow" aria-hidden="true">›</span></summary><div class="timeline-body ${name==='Management guidance'?'guidance-timeline':''}"><div class="question-top availability-row"><strong>Data availability</strong><div class="yn-group" role="group" aria-label="${esc(name)} availability">${['Available','Not Available'].map(v=>`<label class="yn-option"><input type="radio" name="availability_${k}" data-availability="${esc(name)}" value="${v}" ${a===v?'checked':''}>${v}</label>`).join('')}</div></div>${a==='Available'?(name==='Management guidance'?guidanceGroup(records):`${records.length?records.map(([r,i])=>monitorForm(r,i)).join(''):monitorForm({...monitorRow(),type:name},'draft'+k,name)}${known&&records.length?`<button data-monitor-type="${esc(name)}">${name==='Management guidance'?'+ Add guidance':name==='Major order wins'?'+ Add order':name==='Quarterly earnings'?'+ Add quarter':'+ Add another record'}</button>`:''}`):a==='Not Available'?'<p class="hint">No data required. Previously saved records are retained.</p>':'<p class="hint">Select Available to enter data.</p>'}</div></details>`;}

// Single, optional company-specific macro research field.
function macroActivityPanel(s){return card('Relevant macro/economic activity for this company','',f(s,'companyMacroActivity','Macro / economic activity','textarea',[],true,'e.g. Falling crude oil prices, rural demand recovery, policy support'));}
// Owners manage filings alongside the other event types. Keep original array indices for edits.
function filingPanel(s,events){
  const rows=events.filter(e=>e.type==='Filing');
  if(!rows.length)return '';
  return `<details class="timeline-panel" data-company="${esc(s.id)}" data-panel="Catalyst filings" ${timelineOpen.get(s.id)?.has('Catalyst filings')?'open':''}>
    <summary><strong class="timeline-title">Catalyst filings</strong><span class="timeline-frequency">Event-based</span><span class="timeline-priority">—</span><span class="timeline-count">${rows.length} saved</span><span class="timeline-arrow" aria-hidden="true">›</span></summary>
    <div class="timeline-body">${rows.map(({title,date,index})=>`<div class="filing-edit">
      <div><strong>${esc(title)}</strong><small>${date?date4(date):'Undated'}</small></div>
      <button type="button" data-read-action="edit-record" data-array="catalysts" data-index="${index}" aria-label="Edit catalyst · ${esc(title)}${date?' · '+date4(date):''}">Edit</button>
    </div>`).join('')}</div>
  </details>`;
}
function monitorGroup(s,i,events=[]){
  const indexed=s.monitors.map((r,j)=>[r,j]),names=monitorNamesForStage(s,i);
  const manageEvents=i===4&&canManage()&&!editing;
  const panels=names.map(name=>timelinePanel(s,name,monitorGuide[name]||['Manual','Unclassified'],indexed.filter(([r])=>name==='Other / imported catalysts'?!Object.hasOwn(monitorGuide,r.type):r.type===name),Object.keys(monitorGuide).indexOf(name)===-1?'other':Object.keys(monitorGuide).indexOf(name))).join('');
  const guide=`<div class="timeline-table-head"><span>${i===6?'Report':i===4?'Event type':'Catalyst'}</span><span>Monitoring frequency</span><span>Priority</span><span>Records</span><span></span></div>
    <div class="timeline-panels">${manageEvents?filingPanel(s,events):''}${panels}</div>`;
  if(i===4)return `<section class="card company-events">
    <div class="event-tools31"><h3>Recorded company events</h3>${manageEvents?'<button type="button" class="primary" data-add="catalysts">+ Add catalyst</button>':''}</div>
    ${guide}</section>`;
  return card(i===6?'Quarterly earnings review':'Guidance and milestones','Select Available or Not Available. Use Add or Edit to record relevant data.',guide);
}
function screeningView(s){return oversold(s);}
function eventView(s){
  const events=editing?[]:eventRecords31(s);
  return catview(s,events)+monitorGroup(s,4,events);
}
function reratingThesis(s){
  return card('What catalyst will trigger the rerating?','Describe what could change how the market values this company. Put each catalyst on its own line.',grid(f(s,'reratingCatalyst','Expected rerating catalyst','textarea',[],true,'e.g. margin recovery, earnings upgrade, demand recovery or capacity ramp-up')));
}
function timelineview(s){return reratingThesis(s)+monitorGroup(s,5)+(s.macroNotes||s.timingNotes?card('Previous macro research notes','Retained from your earlier version.',grid(f(s,'macroNotes','Previous macro notes','textarea',[],true),f(s,'timingNotes','Previous timing notes','textarea',[],true))):'')+note('Guidance and priorities are research aids, not predicted turnaround dates.');}
function updateTimeline(s){Object.keys(monitorGuide).forEach((name,i)=>{let n=s.monitors.filter(r=>r.type===name).length,a=availability(s,name);put('timelineCount_'+i,a==='Not Available'?'Not Available':a==='Available'?(n?n+' saved':'Available · no data'):'Not assessed');});s.monitors.forEach((r,i)=>{updateHistory(r,i);if(r.type==='Capacity utilization')updateCapacity(r,i);if(r.type==='Major order wins'){let o=orderStats(r);put('or_'+i,rs(o.annual));put('op_'+i,rs(o.profit));}if(r.type==='Quarterly earnings'){let e=earningsStats(r);put('el_'+i,e.label);put('es_'+i,e.spread==null?'—':fmt(e.spread)+' pp');put('ed_'+i,e.dol==null?'—':fmt(e.dol)+'x');}let g=monitorGuide[r.type];put('mf_'+i,g?.[0]||'—');put('mp_'+i,g?.[1]||'—');put('md_'+i,r.status==='Closed'?'Closed':dueLabel(r.next));put('me_'+i,dueLabel(r.event));});}
// Stage 07 keeps the four owner judgments independent. A blank choice is absent.
const cycleLabels={
  pricePhase:'Price phase',businessPhase:'Business phase',
  valuationView:'Valuation view',macroImpact:'Macro impact'
};
function cycleValues(s){
  const result={};
  for(const [key,options] of Object.entries(PUBLIC_SCHEMA.stockCycle)){
    const value=s.stockCycle?.[key];
    if(options.includes(value))result[key]=value;
  }
  return result;
}
function validCycle(value){
  return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length>0&&Object.entries(value).every(([key,v])=>
      Object.hasOwn(PUBLIC_SCHEMA.stockCycle,key)&&PUBLIC_SCHEMA.stockCycle[key].includes(v));
}
function cycleSentence({pricePhase,businessPhase}){
  if(!pricePhase||!businessPhase)return '';
  const price={
    'Down':'Price is in a downtrend',
    'Recovery or Base':'Price is recovering or forming a base',
    'Up':'Price is in an uptrend',
    'Distribution':'Price is in a distribution phase'
  };
  return price[pricePhase]+', while business performance is '+businessPhase.toLowerCase()+'.';
}
// A qualitative illustration of four price phases, independent of the business assessment.
const cycleSegments=[
  {phase:'Recovery or Base',label:'Recovery / Base',y:81,line:'M0 63 C15 80 27 87 50 81 S79 90 100 73'},
  {phase:'Up',label:'Up',y:47,line:'M100 73 C117 59 133 67 150 47 S180 21 200 19'},
  {phase:'Distribution',label:'Distribution',y:16,line:'M200 19 C218 17 226 9 250 16 S281 10 300 24'},
  {phase:'Down',label:'Down',y:54,line:'M300 24 C321 39 330 34 350 54 S378 70 400 84'}
];
function cycleGraphic(phase){
  const active=cycleSegments.findIndex(s=>s.phase===phase);
  const description='Illustrative price cycle from recovery or base to up, distribution and down. '+
    (active<0?'Price phase not assessed.':'Manually selected phase: '+phase+'.');
  return `<figure class="cycle-plot">
    <figcaption>Illustrative price cycle<span>${active<0?'Not assessed':'Selected phase'}</span></figcaption>
    <div class="cycle-path">
      <svg class="cycle-graphic" role="img" aria-label="${esc(description)}" viewBox="0 0 400 100" preserveAspectRatio="none">
        <path class="cycle-grid" d="M0 25H400 M0 50H400 M0 75H400 M100 0V100 M200 0V100 M300 0V100"/>
        ${cycleSegments.map(({line},i)=>`<g${i===active?' class="cycle-current"':''}>
          <path class="cycle-area" d="${line} L${(i+1)*100} 100 H${i*100} Z"/>
          <path class="cycle-line" d="${line}"/>
        </g>`).join('')}
      </svg>
      ${active<0?'':`<i aria-hidden="true" class="cycle-marker" style="left:${12.5+active*25}%;top:${cycleSegments[active].y}%"></i>`}
    </div>
    <div class="cycle-axis" aria-hidden="true">
      ${cycleSegments.map(({label},i)=>`<span${i===active?' class="is-selected"':''}>${label}</span>`).join('')}
    </div>
  </figure>`;
}
$('main').addEventListener('change',event=>{
  if(!editing||!editScope?.cycle||event.target.dataset.cycleChoice!=='pricePhase')return;
  $('main').querySelector('.cycle-editor .cycle-plot').outerHTML=cycleGraphic(event.target.value);
});
function cycleCard(s,overview=false){
  const choices=cycleValues(s),owner=canManage()&&!publishedDetail();
  if(!owner&&!Object.keys(choices).length)return '';
  const unset='Not assessed',sentence=cycleSentence(choices);
  const field=([label,value])=>`<div><dt>${esc(label)}</dt><dd${!value?' class="cycle-unset"':''}>${esc(value||unset)}</dd></div>`;
  const summary=`<div class="cycle-main">
      ${cycleGraphic(choices.pricePhase)}
      <dl class="cycle-choices">${Object.entries(cycleLabels).map(([key,name])=>field([name,choices[key]])).join('')}</dl>
    </div>
    ${sentence?`<p class="cycle-sentence">${esc(sentence)}</p>`:''}`;
  if(overview)return `<section class="panel4 cycle-card" aria-label="Stock Cycle Assessment">
    <div class="highlight-heading">
      <h3>Stock Cycle Assessment</h3>
      <button type="button" data-step="6" aria-label="Open Stock Cycle Assessment in Stage 07">Stage 07</button>
    </div>
    ${summary}
  </section>`;
  const evidence=recoveryText(s),v=valuation(s),close=num(s.price);
  const facts=[
    ['Closing price',close==null?'':Investor.price(close)],
    ['Price date',s.asOf?date4(s.asOf):''],
    ['Fair value',v.base==null?'':Investor.price(v.base)],
    ['Implied upside/downside',v.up==null?'':difference4(v.up)]
  ];
  return `<section class="card cycle-card" aria-label="Stock Cycle Assessment">
    <div class="cycle-heading">
      <h3>Stock Cycle Assessment</h3>
      ${owner?'<button type="button" data-read-action="edit-cycle" aria-label="Edit stock cycle assessment">Edit</button>':''}
    </div>
    ${summary}
    <div class="cycle-reference">
      <button type="button" data-step="2" class="cycle-link" aria-label="View Stage 03 valuation">View Stage 03</button>
      <dl class="cycle-valuation">${facts.map(field).join('')}</dl>
    </div>
    <div class="cycle-evidence">
      <div><strong>Recovery evidence</strong>
        ${owner?'<button class="cycle-link" type="button" data-read-action="cycle-evidence">Edit in Stage 02</button>':'<button class="cycle-link" type="button" data-step="1">View Stage 02</button>'}
      </div>
      <p${evidence?'':' class="cycle-unset"'}>${esc(evidence||unset)}</p>
    </div>
    <details class="cycle-guide">
      <summary>Phase guide</summary>
      <p><strong>Price structure.</strong> A range after a decline can suggest a base. Higher highs and lows can suggest an uptrend. Stalled advances near highs may suggest distribution. Lower highs and lows can suggest a downtrend.</p>
      <p><strong>Optional price clues.</strong> Weekly relative strength index (RSI) describes momentum. The slope of the 30-week moving average and the position of price relative to it can add context. No threshold or score selects a phase.</p>
      <p><strong>Business evidence.</strong> Review KPI trends and quarterly earnings separately. A price base alone cannot confirm a business recovery. The company note below provides context for macro impact.</p>
      <p>These manual judgments are for research only.</p>
    </details>
  </section>`;
}
function cycleEditor(s){
  const currentValues=cycleValues(s);
  return `<section class="card cycle-editor">
    <p class="hint">Choose each view independently for ${esc(s.company||s.ticker)}. All four are optional.</p>
    ${cycleGraphic(currentValues.pricePhase)}
    <div class="cycle-selects">${Object.entries(cycleLabels).map(([key,label])=>
      `<label>${label}<select data-cycle-choice="${key}">
        <option value="">Not assessed</option>
        ${PUBLIC_SCHEMA.stockCycle[key].map(v=>`<option${v===currentValues[key]?' selected':''}>${esc(v)}</option>`).join('')}
      </select></label>`).join('')}
    </div>
    <p class="hint">Private by default. You can include these selections when preparing a public preview.</p>
  </section>`;
}
function applyCycleDraft(){
  const s=current();
  if(!canManage()||publishedDetail()||view!=='workflow'||step!==6||!s)return false;
  const next={};
  for(const key of Object.keys(cycleLabels)){
    const field=$('main').querySelector('[data-cycle-choice="'+key+'"]');
    if(!field)return false;
    if(field.value)next[key]=field.value;
  }
  if(Object.keys(next).length){
    if(!validCycle(next))return false;
    s.stockCycle=next;
  }else delete s.stockCycle;
  return true;
}

function earningsMacroView(s){return macroActivityPanel(s)+monitorGroup(s,6);}
function stageBody(s,index){
  return [screeningView,riskview,valview,fundamental,eventView,timelineview,earningsMacroView][index](s);
}
let watchQuery='',watchFilter='all';
function filterWatch(){let count=0,total=0;for(let row of document.querySelectorAll('[data-watch-id]')){let s=state.stocks.find(x=>x.id===row.dataset.watchId);if(!s)continue;if(row.tagName==='TR')total++;let match=Investor.matches(ownerQuick7,s,s)&&searchStudy(s,watchQuery)&&(watchFilter==='all'||(watchFilter==='complete')===(status(s)===stages.length));row.hidden=!match;if(match&&row.tagName==='TR')count++;}put('watchCount',count+' of '+total+' companies');let empty=$('watchNoMatch');if(empty)empty.hidden=count!==0;}
const PUBLIC_FORMAT='panapetty-vftc-public-v2';
const PUBLIC_SCHEMA={"strings":["company","ticker","sector","category","signalDate","cap","equityShares","price","asOf","method","manualBase","valuationLevelRating","valuationNotes","reratingCatalyst","scrapEnabled","scrapInventoryBook","scrapInventoryRecovery","scrapReceivablesBook","scrapReceivablesRecovery","scrapCashBook","scrapPpeBook","scrapPpeRecovery","scrapOtherBook","scrapOtherRecovery","scrapLiabilities","scrapCosts","scrapShares","scrapNotes","companyMacroActivity","tradeStatus","tradeNotes","majorDebt","majorGovernance","majorStructural","majorDebtNotes","majorGovernanceNotes","majorStructuralNotes","reasonYes0","reasonNotes0","reasonYes1","reasonNotes1","reasonYes2","reasonNotes2","reasonYes3","reasonNotes3","reasonYes4","reasonNotes4","reasonYes5","reasonNotes5","reasonYes6","reasonNotes6","reasonYes7","reasonNotes7","reasonYes8","reasonNotes8","reasonYes9","reasonNotes9"],"bools":["scrapProfitable","scrapAssetBacked","scrapConservative","rsiCross","kpiImproving","tailwindSupport","legacyRedFlag"],"kpis":["name","period","unit","direction","notes","v0","v1","v2","v3","v4","v5","legacyQuarter"],"catalysts":["name","filingDate","confidence","confirm","notes"],"monitors":{"Quarterly earnings":["lastQuarter","revenueYoY","operatingProfitYoY"],"Management guidance":["item","guidancePeriod","revisedGuidance"],"Major order wins":["item","orderValue","executionYears","orderMargin"],"Promoter Action":["promoterName","ownershipAction","ownershipPct"],"Credit Rating":["creditRatingAction","creditAgency","creditEventDate","creditStatusTrigger"]},"other":["type","item","observed","expected","last","next","event","status","notes"],"quote":["symbol","date","source","close","capCr"],"availability":["Quarterly earnings","Management guidance","Major order wins","Promoter Action","Credit Rating","Other / imported catalysts"],"extensions":{"strings":["screenSource","assessmentSource","bearValue","bullValue","modelDate","valuationSource","sensitivity","decisionNote","decisionKpi","reviewTrigger","reviewDate","decisionSource","recoveryAssessment","analystName","analystBio","disclosure","references","publicChangeNote","publicChangeDate","focusReasons","horizon0","horizon1","horizon2","horizon3","horizon4","horizon5","horizon6","horizon7","horizon9","coverage","reviewAsOf"],"kpis":["sourceUrl","signReviewed","zerosVerified"],"catalysts":["sourceUrl","importance"],"guidance":["announced","due","outcome","sourceUrl","actual"],"orders":["orderDate","importance"],"events":["importance"]},"stockCycle":{"pricePhase":["Down","Recovery or Base","Up","Distribution"],"businessPhase":["Deteriorating","Stabilising","Recovering","Expanding","Decelerating"],"valuationView":["Undervalued","Fairly valued","Overvalued"],"macroImpact":["Headwind","Neutral","Tailwind"]}};
function publicRecord(r,keys){return Object.fromEntries(keys.map(k=>[k,String(r?.[k]??'')]));}
// Read older snapshots intact. Only publish extensions still used by the editor.
const publishedExtensions={strings:['bearValue','bullValue','recoveryAssessment','analystName','analystBio','disclosure','references','publicChangeNote','publicChangeDate','focusReasons','horizon0','horizon1','horizon2','horizon3','horizon4','horizon5','horizon6','horizon7','horizon9','coverage','reviewAsOf'],kpis:['signReviewed','zerosVerified'],catalysts:[],guidance:['outcome'],orders:['orderDate'],events:[]};
function studyFields(r,keys,group){return publicRecord(r,[...keys,...publishedExtensions[group].filter(k=>filled(r[k]))]);}
function monitorExtensions(type){
  return type==='Management guidance'?'guidance':type==='Major order wins'?'orders':['Promoter Action','Credit Rating'].includes(type)?'events':'none';
}
function publicResearch(s,includeCycle=false){
 s=publicationRecord(s);
 let d=studyFields(s,PUBLIC_SCHEMA.strings,'strings');
 if(includeCycle===true){
   const values=cycleValues(s);
   if(Object.keys(values).length)d.stockCycle=values;
 }
 for(let k of PUBLIC_SCHEMA.bools)d[k]=s[k]===true;
 // Empty placeholders preserve the original v2 snapshot format without exposing old notes.
 d.tradeStatus=d.tradeNotes=d.valuationLevelRating=d.valuationNotes='';
 d.rsiCross=d.kpiImproving=d.tailwindSupport=false;
 d.reasonYes8=d.reasonNotes8='';for(let [k] of riskChecks)if(d[k]!=='Yes')d[k+'Notes']='';for(let i=0;i<10;i++)if(d['reasonYes'+i]!=='Yes')d['reasonNotes'+i]='';
 if(!scrapEligible(s)){for(let k of PUBLIC_SCHEMA.strings)if(k.startsWith('scrap')&&k!=='scrapEnabled')d[k]='';}
 d.kpis=s.kpis.map(r=>studyFields(r,PUBLIC_SCHEMA.kpis,'kpis'));d.catalysts=s.catalysts.map(r=>studyFields(r,PUBLIC_SCHEMA.catalysts,'catalysts'));
 d.catalystAvailability=Object.fromEntries(PUBLIC_SCHEMA.availability.map(k=>[k,['Available','Not Available'].includes(availability(s,k))?availability(s,k):'']));
 d.monitors=s.monitors.filter(r=>availability(s,Object.hasOwn(PUBLIC_SCHEMA.monitors,r.type)?r.type:'Other / imported catalysts')==='Available').map(r=>{
   const keys=Object.hasOwn(PUBLIC_SCHEMA.monitors,r.type)?['type',...PUBLIC_SCHEMA.monitors[r.type]]:PUBLIC_SCHEMA.other;
   const group=monitorExtensions(r.type);
   if(group==='orders'&&filled(r.orderDate)&&!validOrderDate(r.orderDate))throw Error('Check the order date in Stage 05.');
   return group==='none'?publicRecord(r,keys):studyFields(r,keys,group);
 });
 visibleLogs(s,d);
 let q=s.marketQuote;d.marketQuote=q&&validMarketQuote(q.symbol,q)&&typeof q.source==='string'?{symbol:q.symbol,date:q.date,source:q.source,close:q.close,capCr:q.capCr}:null;return d;}
function exactKeys(r,keys){return !!r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k));}
function validateResearch(d,i){let p=PUBLIC_SCHEMA, extend=(r,keys,group)=>[...keys,...(p.extensions[group]||[]).filter(k=>r&&Object.hasOwn(r,k))], text=(r,keys,group)=>{let allowed=extend(r,keys,group);return exactKeys(r,allowed)&&allowed.every(k=>typeof r[k]==='string')};let textKeys=d&&Object.hasOwn(d,'equityShares')?p.strings:p.strings.map(k=>k==='equityShares'?'liquidity':k);textKeys=extend(d,textKeys,'strings');
 validateLogs(d);
 const hasCycle=d&&Object.hasOwn(d,'stockCycle');
 if(hasCycle&&!validCycle(d.stockCycle))throw Error('Invalid stock cycle assessment');
 if(!exactKeys(d,[...textKeys,...p.bools,...['revisions','cycleHistory'].filter(k=>Object.hasOwn(d,k)),...(hasCycle?['stockCycle']:[]),'kpis','catalysts','monitors','catalystAvailability','marketQuote'])||textKeys.some(k=>typeof d[k]!=='string')||p.bools.some(k=>typeof d[k]!=='boolean')||!Array.isArray(d.kpis)||!d.kpis.every(r=>text(r,p.kpis,'kpis'))||!Array.isArray(d.catalysts)||!d.catalysts.every(r=>text(r,p.catalysts,'catalysts'))||!Array.isArray(d.monitors)||!d.monitors.every(r=>r&&text(r,Object.hasOwn(p.monitors,r.type)?['type',...p.monitors[r.type]]:p.other,monitorExtensions(r.type))&&(r.type!=='Major order wins'||!r.orderDate||validOrderDate(r.orderDate)))||!exactKeys(d.catalystAvailability,p.availability)||Object.values(d.catalystAvailability).some(v=>!['','Available','Not Available'].includes(v))||(d.marketQuote!==null&&(!exactKeys(d.marketQuote,p.quote)||!validMarketQuote(d.marketQuote.symbol,d.marketQuote)||typeof d.marketQuote.source!=='string')))throw Error('Invalid detailed research snapshot');
 const study=consolidateGovernance({...blank(),...d,tradeNotes:'',id:'published-'+i,done:{},step:0});
 guestStudies.add(study);
 return study;
}

const publicFields=['company','ticker','sector','category','researchDate','method','fair','mos','upside','filingDate','progress','recovery'];
function createPublicSnapshot(library,includedCycles=new Set(),modes=null,swingIds=new Set()){
 const selected=selectPublication(library,modes),watchlist=[],details=[];
 for(const source of selected.stocks){
   const detail=publicResearch(source,includedCycles.has(source.id));
   // Recheck the actual allow-listed export so summary and detail can't diverge.
   const s=validateResearch(detail,details.length),progress=status(s);
   if(progress!==stages.length)continue;
   const v=valuation(s);
   watchlist.push({company:s.company||s.ticker,ticker:s.ticker,sector:s.sector,category:s.category,
     researchDate:s.signalDate,method:s.method,fair:v.base??null,mos:v.mos??null,upside:v.up??null,
     filingDate:latestFiling(s)?.filingDate||'',progress,recovery:correctionGate(s)==='Watch for recovery'});
   details.push(detail);
 }
 const macro={...macroMetadata(library.macro),...Object.fromEntries(macroHistoryKeys.filter(k=>k!=='macroPolicyNotes').map(k=>[k,num(library.macro?.[k])]))};
 const swing=library.stocks.filter((s,i)=>swingIds.has(s.id)&&(!SwingData.vftc(s)||modes?.[i]==='Published'&&publicStudyComplete(s))).map(SwingData.share).filter(Boolean);
 return {format:PUBLIC_FORMAT,publishedAt:new Date().toISOString(),watchlist,details,macro,...(swing.length?{swing}:{})};
}
function validatePublicData(x){let legacy=x?.format==='panapetty-vftc-public-v1',allowed=['format','publishedAt','watchlist','macro',...(!legacy?['details','swing']:[])];if(!x||(!legacy&&x.format!==PUBLIC_FORMAT)||!Array.isArray(x.watchlist)||!x.macro||typeof x.macro!=='object'||!Number.isFinite(Date.parse(x.publishedAt))||Object.keys(x).some(k=>!allowed.includes(k)))throw Error('Invalid published snapshot');let rows=x.watchlist.map(r=>{
  // Accept a retired string field on older snapshots, then drop it from the working copy.
  if(!r||Object.keys(r).some(k=>!publicFields.includes(k)&&k!=='priority')||
     (Object.hasOwn(r,'priority')&&typeof r.priority!=='string')||publicFields.some(k=>!Object.hasOwn(r,k)))throw Error('Invalid published row');
  for(let k of ['company','ticker','sector','category','researchDate','method','filingDate'])if(typeof r[k]!=='string')throw Error('Invalid text field');for(let k of ['fair','mos','upside'])if(r[k]!==null&&!Number.isFinite(r[k]))throw Error('Invalid metric');if(!Number.isInteger(r.progress)||r.progress<0||r.progress>7||typeof r.recovery!=='boolean')throw Error('Invalid progress');return Object.fromEntries(publicFields.map(k=>[k,r[k]]));});let keys=macroHistoryKeys.filter(k=>k!=='macroPolicyNotes');if(Object.keys(x.macro).some(k=>!keys.includes(k)&&(!macroExtras().includes(k)||typeof x.macro[k]!=='string'))||keys.some(k=>!Object.hasOwn(x.macro,k)||(x.macro[k]!==null&&!Number.isFinite(x.macro[k]))))throw Error('Invalid published macro data');validateMacroDates(x.macro);let details=legacy?[]:x.details;if(!Array.isArray(details)||(!legacy&&details.length!==rows.length))throw Error('Invalid research details');details=details.map(validateResearch);if(details.some((d,i)=>['company','ticker','sector','category'].some(k=>d[k]!==rows[i][k]&&!(k==='company'&&!d.company&&d.ticker===rows[i].company))))throw Error('Research mismatch');
  // Older snapshots may contain profiles or stale counts. Validate every pair
  // first, then retain the same indices for links, controls and study details.
  const watchlist=[],complete=[];
  rows.forEach((row,i)=>{
    const study=details[i];
    if(!legacy){
      row.progress=status(study);
      // Summary cards, comparison, and studies use the same price and model.
      const v=valuation(study);
      row.fair=v.base??null;
      row.mos=v.mos??null;
      row.upside=v.up??null;
    }
    if(row.progress!==stages.length||study?.coverage==='Under research')return;
    watchlist.push(row);
    if(study)complete.push(study);
  });
  return {publishedAt:x.publishedAt,watchlist,details:complete,...(Object.hasOwn(x,'swing')?{swing:SwingData.validateShares(x.swing)}:{}),macro:cleanSharedMacro(x.macro)};
}
function date4(value,ist=false){
  if(!value||!Number.isFinite(Date.parse(value)))return 'Date pending';
  return new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:ist?'Asia/Kolkata':'UTC'});
}
function researchHash4(i,index){
  const r=publicData?.watchlist[i]; if(!r)return '#watchlist';
  const id=(r.ticker||r.company).trim()||String(i+1);
  const duplicate=publicData.watchlist.some((x,k)=>k!==i&&(x.ticker||x.company).trim()===id);
  return '#research/'+encodeURIComponent(duplicate?id+'~'+i:id)+(index==null?'':'/'+(Number(index)+1));
}
function difference4(x){return (x>0?'+':'')+pct(x)}
function rowAction4(n,short=false){return n===7?(short?'Open study':'Open full study'):n===0?'View profile':'Explore research'}
// Show one recorded operating indicator, never a price series or an interpolated history.
function watchIndicator(s){
  const rows=s?.kpis||[];
  const data=rows.map(r=>({r,values:Array.from({length:6},(_,i)=>num(r['v'+i]))}))
    .filter(({r,values})=>filled(r.name)&&!hasZeroHistory(r)&&values.filter(v=>v!=null).length>=2);
  const sample=data.find(d=>d.values.every(v=>v!=null))||data[0];
  return {sample,empty:sample?'':rows.some(hasZeroHistory)?'History under review':rows.length?'Limited history':'No KPI history'};
}
function watchTrend44(s){
  const {sample,empty}=watchIndicator(s);
  if(!sample)return '<span class="spark-empty44">'+empty+'</span>';
  const {r,values}=sample,valid=values.filter(v=>v!=null);
  const low=Math.min(...valid),high=Math.max(...valid);
  let path='',points='',last=values.findLastIndex(v=>v!=null);
  values.forEach((v,i)=>{
    if(v==null)return;
    const x=5+i*23,y=high===low?16:27-22*(v-low)/(high-low);
    path+=(i&&values[i-1]!=null?'L':'M')+x+' '+y.toFixed(2);
    if(i===last||values[i-1]==null&&values[i+1]==null)
      points+='<circle cx="'+x+'" cy="'+y.toFixed(2)+'" r="'+(i===last?3.3:2.2)+'" fill="currentColor"/>';
  });
  const desc=r.name+' · '+values.map((_,i)=>qLabel(r,i)+' '+recordedValue(r,i)).join(', ');
  return '<span class="spark44" title="'+esc(desc)+'"><svg role="img" aria-label="'+esc(desc)+'" viewBox="0 0 125 32" width="125" height="32">'+
    '<path d="'+path+'" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points+
    '</svg><span>'+esc(r.name)+'</span></span>';
}
// Presentation only. Saved sector names, snapshot order and company indices stay intact.
function sectorLabel(value){
  return String(value||'').trim().replace(/\s+/g,' ').replace(/\s+[&/]\s+|\s+and\s+/gi,' & ')||'Unclassified';
}
function sectorKey(value){return sectorLabel(value).toLowerCase()}
function compareSectors(a,b){
  return Number(a==='unclassified')-Number(b==='unclassified')||a.localeCompare(b,'en-IN');
}
function watchSectors(rows){
  const groups=new Map();
  for(const r of rows){
    const key=sectorKey(r.sector);
    if(!groups.has(key))groups.set(key,{key,label:sectorLabel(r.sector),count:0});
    groups.get(key).count++;
  }
  return [...groups.values()].sort((a,b)=>compareSectors(a.key,b.key));
}
function watchIcon(path){
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}
function sectorIcon(key){
  const [tone,path]=
    /chemical|pharma|biotech/.test(key)?['teal','M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8']:
    /industrial|manufactur|engineering/.test(key)?['blue','M3 21V4h4l1 9 6-4v4l7-4v12H3Zm5-4h1m4 0h1m4 0h.2']:
    /metal|mining|mineral/.test(key)?['violet','M3 8l9-5 9 5v9l-9 5-9-5ZM3 8l9 5 9-5m-9 5v9M8 5.3l9 5']:
    /power|utilit|energy/.test(key)?['amber','M14 2 4 14h7l-1 8L20 9h-7l1-7Z']:
    /bank|financ|insur/.test(key)?['blue','M3 9h18l-9-6-9 6Zm3 3v6m6-6v6m6-6v6M3 21h18']:
    ['slate','M4 21V5h10v16M14 10h6v11M2 21h20M8 9h2m-2 4h2m-2 4h2'];
  return `<span class="sector-icon sector-${tone}" aria-hidden="true">${watchIcon(path)}</span>`;
}
function sectorControls(groups,total){
  const options=[{key:'',label:'All sectors',count:total},...groups];
  const compact=groups.length>6||groups.some(g=>g.label.length>28);
  return `<div class="sector-bar">
    ${compact?'':`<div class="sector-buttons" role="group" aria-label="Filter by sector">
      ${options.map(({key,label,count})=>`<button type="button" data-sector="${esc(key)}" aria-pressed="${key===publicSector}">${esc(label)} <span>${count}</span></button>`).join('')}
    </div>`}
    <select id="publicSector" aria-label="Filter by sector">
      ${options.map(({key,label,count})=>`<option value="${esc(key)}"${key===publicSector?' selected':''}>${esc(label)} (${count})</option>`).join('')}
    </select>
    <small id="publicCount" aria-live="polite" aria-atomic="true"></small>
  </div>`;
}
function chooseSector(key){
  publicSector=key;
  $('publicSector').value=key;
  $('main').querySelectorAll('[data-sector]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sector===key)));
  filterPublic();
}
function watchRows4(indices){
  if(readerMode==='research')return investorTable7(indices);
  const rows=publicData.watchlist;
  function row(i){
    const r=rows[i], detail=publicData.details[i], name=esc(r.company||r.ticker), symbol=esc([r.ticker,sectorLabel(r.sector)].filter(Boolean).join(' · '));
    const action=r.progress===0?'View profile':'Open study';
    const attr=' data-public-index="'+i+'"';
    const trigger=`<button type="button" data-public-open="${i}"`;
    const end='</button>';
    const badge=Investor.statusTag(detail);
    const delta=`<span class="recorded-gap">${difference4(r.upside)}</span>`;
    const link=detail?`${trigger} class="study4" aria-label="${action} — ${name}">${action} →${end}`:'<span class="fine4">Summary only</span>';
    const title=detail?trigger+' class="name4">'+name+end:'<strong>'+name+'</strong>';
    const company=title+'<div class="company-meta43"><small>'+symbol+'</small></div>'+readerActions(i);
    const identity=`<div class="watch-company">${sectorIcon(sectorKey(r.sector))}<div>${company}</div></div>`;
    if(readerMode==='cycle')return cycleRow(attr,identity,detail,link);
    return `<tr${attr}><td data-label="Company">${identity}</td><td data-label="Research date">${r.researchDate?date4(r.researchDate):'Pending'}</td><td data-label="Recovery status">${badge}</td><td data-label="Fair value">${Investor.price(r.fair)}</td><td data-label="Estimate vs. close">${delta}</td><td class="spark-cell44" data-label="KPI · 6 quarters">${watchTrend44(detail)}</td><td data-label="Research">${link}</td></tr>`;
  }
  return `<div class="table4"><table class="watchlist-table grid4 ${readerMode==='cycle'?'cycle-list':''}"><thead><tr>${(readerMode==='cycle'?cycleHeaders:['Company','Research date','Recovery status','Fair value','Estimate vs. close','KPI · 6 quarters','Study']).map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${indices.map(row).join('')}</tbody></table></div>`
}
function publishedBanner(){
  if(!publicData)return '<div class="note published-note">'+esc(publicError||'No published research available.')+'</div>';
  return `<div class="note published-note"><strong>${previewSession?'Public preview · Unpublished':'Published research · Read-only'}</strong> &nbsp; ${date4(publicData.publishedAt,true)} · ${esc(new Date(publicData.publishedAt).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}))} IST. Closing prices use the trading dates shown in each study.</div>`;
}
function missing4(){
  return `<div class="notice4"><h3>${publicData?'No companies published yet':"We couldn’t load the latest research."}</h3><p>${publicData?'Check back for the next study.':'Try reloading the watchlist.'}</p>${previewSession?'':'<button type="button" data-retry4>Retry loading</button>'}</div>`
}
// Landing cards only read the validated public snapshot.
// Keep the first row complete in the two-column tablet layout.
function homeBatchSize(){return matchMedia('(min-width:731px) and (max-width:1100px)').matches?2:3}
let homeLimit=homeBatchSize();
function homeStudyChart(detail,index){
  const {sample,empty}=watchIndicator(detail);
  if(!sample)return `<div class="home-chart chart-empty">${empty}</div>`;
  const {r,values}=sample,valid=values.filter(v=>v!=null);
  const low=Math.min(...valid),high=Math.max(...valid);
  const active=values.findLastIndex(v=>v!=null);
  const points=values.map((v,j)=>v==null?null:[50+100*j,high===low?32:53-42*(v-low)/(high-low)]);
  // Each continuous stretch has its own path. Never draw through a missing reading.
  let line='',area='';
  points.forEach((point,j)=>{
    if(!point)return;
    const [x,y]=point;
    line+=(points[j-1]?'L':'M')+x+' '+y;
    area+=(points[j-1]?'':'M'+x+' 64')+'L'+x+' '+y+(points[j+1]?'':'L'+x+' 64Z');
  });
  const label=esc(r.name);
  return `<div class="home-chart">
    <div class="chart-caption"><span>${label}</span><strong>${esc(recordedValue(r,active))}</strong></div>
    <div class="quarter-plot" role="group" aria-label="${label}, six quarters. Use the arrow keys to inspect each quarter.">
      <svg viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="homeArea${index}" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".19"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/>
        </linearGradient></defs>
        <path d="${area}" fill="url(#homeArea${index})"/>
        <path d="${line}" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
      </svg>
      ${points.map((point,j)=>{
        const quarter=esc(qLabel(r,j)),value=esc(point?recordedValue(r,j):'No reading');
        return `<button type="button" data-quarter="${j}" data-reading="${value}" tabindex="${active===j?0:-1}" aria-pressed="${active===j}" aria-label="${quarter}, ${value}">
          ${point?`<i style="top:${point[1]}px"></i>`:''}<span>${quarter.replace(' ','\n')}</span></button>`;
      }).join('')}
    </div>
  </div>`;
}
function inspectHomeQuarter(button){
  const plot=button.closest('.quarter-plot');
  for(const node of plot.querySelectorAll('button')){
    node.setAttribute('aria-pressed',String(node===button));
    node.tabIndex=node===button?0:-1;
  }
  plot.closest('.home-chart').querySelector('strong').textContent=button.dataset.reading;
}
const samples=$('samples4');
for(const type of ['click','focusin','pointerover']){
  samples.addEventListener(type,e=>{
    if(type==='pointerover'&&e.pointerType!=='mouse')return;
    const b=e.target.closest('button[data-quarter]');
    if(b&&b.getAttribute('aria-pressed')!=='true')inspectHomeQuarter(b);
  });
}
samples.addEventListener('keydown',e=>{
  const b=e.target.closest('button[data-quarter]');
  if(!b)return;
  const i=Number(b.dataset.quarter);
  const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:5}[e.key];
  if(!Number.isInteger(next))return;
  e.preventDefault();
  const point=b.closest('.quarter-plot').querySelectorAll('button')[Math.min(5,Math.max(0,next))];
  point.focus({preventScroll:true});
  if(point.getAttribute('aria-pressed')!=='true')inspectHomeQuarter(point);
});
function homeStudy(i){
  const row=publicData.watchlist[i],detail=publicData.details[i],name=esc(row.company||row.ticker);
  const href=researchHash4(i);
  const sector=sectorLabel(row.sector);
  const action=isProfile(i)?'View profile':'Open study';
  const study=detail?`<a class="open-study" aria-label="${action} — ${name}" href="${href}">${action} <span aria-hidden="true">→</span></a>`:'<span>Summary only</span>';
  return `<article class="home-study">
    <header>${sectorIcon(sectorKey(row.sector))}
      <div><h3>${detail?`<a href="${href}">${name}</a>`:name}</h3>
      <small>${esc([row.ticker,sector].filter(Boolean).join(' · '))}</small></div>
      ${Investor.statusTag(detail)}
    </header>
    ${isProfile(i)?'<p>Research in progress</p>':`<dl><div><dt>Fair value</dt><dd>${Investor.price(row.fair)}</dd></div>
        <div><dt>Estimate vs. close</dt><dd>${difference4(row.upside)}</dd></div></dl>
    ${homeStudyChart(detail,i)}`}
    <footer><div>Updated<strong>${Investor.updated(row,detail)?date4(Investor.updated(row,detail)):'Pending'}</strong></div>${study}</footer>
  </article>`;
}
function filterHomeStudies(appendFrom=0){
  const query=$('homeQuery').value.trim().toLowerCase(),sector=$('homeSector').value;
  const rows=publicData?.watchlist||[];
  const matches=rows.map((_,i)=>i).filter(i=>{
    const r=rows[i];
    return (!sector||sectorKey(r.sector)===sector)&&searchStudy(r,query);
  }).sort((a,b)=>Investor.updated(rows[b],publicData.details[b]).localeCompare(Investor.updated(rows[a],publicData.details[a])));
  const ids=dashboard7(matches,!!(query||sector));
  // Keep the full directory stable while the recency strip changes with each update.
  ids.sort((a,b)=>(rows[a].company||rows[a].ticker).localeCompare(rows[b].company||rows[b].ticker,'en-IN',{sensitivity:'base'}));
  const shown=ids.slice(0,homeLimit);
  $('homeCount').textContent=shown.length+' of '+ids.length+' matching companies shown';
  if(appendFrom){
    samples.querySelector('.study-grid').insertAdjacentHTML('beforeend',shown.slice(appendFrom).map(homeStudy).join(''));
  }else samples.innerHTML=shown.length?`<div class="study-grid">${shown.map(homeStudy).join('')}</div>`:
    `<div class="home-empty"><p>No studies match your filters.</p><button type="button" id="clearHome">Clear filters</button><button class="primary" type="button" data-request-company>Request a company</button></div>`;
  const more=$('moreStudies');
  more.hidden=shown.length>=ids.length;
  more.textContent='Show '+Math.min(homeBatchSize(),ids.length-shown.length)+' more '+(ids.length-shown.length===1?'study':'studies')+' ↓';
}
function resetHomeResults(){
  homeLimit=homeBatchSize();
  if(publicData?.watchlist.length)filterHomeStudies();
}
$('homeQuery').addEventListener('input',resetHomeResults);
$('homeSector').addEventListener('change',resetHomeResults);
$('moreStudies').addEventListener('click',()=>{
  const first=homeLimit;
  homeLimit+=homeBatchSize();
  filterHomeStudies(first);
  const added=samples.querySelectorAll('article')[first];
  if(added){
    added.tabIndex=-1;
    added.focus();
  }
});
samples.addEventListener('click',e=>{
  if(e.target.id!=='clearHome')return;
  $('homeQuery').value=$('homeSector').value='';
  dashboardFilter='all';
  resetHomeResults();
  $('homeQuery').focus();
});

function homeLoading(){
  $('dashboard7').hidden=$('recent7').hidden=true;
  $('homeLoad').hidden=false;
  $('homeFilters').hidden=false;
  $('homeSector').disabled=true;
  $('moreStudies').hidden=true;
  if(samples.contains(document.activeElement))$('homeQuery').focus({preventScroll:true});
  $('date4').textContent='Read-only studies · No account needed';
  $('homeCount').textContent='';
  samples.setAttribute('aria-busy','true');
  samples.replaceChildren();
}
function showSamples4(){
  const rows=publicData?.watchlist||[];
  const groups=watchSectors(rows),select=$('homeSector'),prior=select.value;
  select.replaceChildren(new Option('All sectors',''),...groups.map(g=>new Option(g.label,g.key)));
  if(groups.some(g=>g.key===prior))select.value=prior;
  if($('homeLoad').contains(document.activeElement))$('homeStudies').focus({preventScroll:true});
  $('homeLoad').hidden=true;
  select.disabled=!rows.length;
  $('homeFilters').hidden=!!publicData&&!rows.length;
  $('date4').textContent=publicData?'Published '+date4(publicData.publishedAt,true)+' · No account needed':'Read-only studies · No account needed';
  if(rows.length){

    $('date4').textContent=rows.length+' companies · A–Z · '+date4(publicData.publishedAt,true);
    filterHomeStudies();
  }
  else{
    $('dashboard7').hidden=$('recent7').hidden=true;
    samples.innerHTML=missing4();
    $('moreStudies').hidden=true;
    $('homeCount').textContent=publicData?'No companies published yet':'Research unavailable. Retry loading.';
  }
  samples.setAttribute('aria-busy','false');
}
// Keep motion decorative and independent of the snapshot request.
const skyline=document.querySelector('.fold4');
const followLight=window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
skyline.addEventListener('pointermove',e=>{
  if(!followLight.matches)return;
  const box=skyline.getBoundingClientRect();
  skyline.style.setProperty('--sun-x',(e.clientX-box.left)+'px');
  skyline.style.setProperty('--sun-y',(e.clientY-box.top)+'px');
});

function publicWatchlist(){
  const rows=publicData?.watchlist||[],groups=watchSectors(rows);
  if(!groups.some(g=>g.key===publicSector))publicSector='';
  const early=rows.filter((_,i)=>Investor.recovery(publicData.details[i]?.recoveryAssessment)==='early').length;
  const stamp=previewSession?'Unpublished preview':publicData?'Published '+date4(publicData.publishedAt,true)+' · Read-only':'Published research';
  return `<div class="pubhead4 watch-banner">
    ${researchWave()}
    <div class="watch-title"><h2>Watchlist</h2><p>${stamp}</p></div>
    ${rows.length?`<dl class="watch-totals">
      <div><dt>${rows.length===1?'Company':'Companies'}</dt><dd>${rows.length}</dd></div>
      <div><dt>${groups.length===1?'Sector':'Sectors'}</dt><dd>${groups.length}</dd></div>
      <div><dt>Early recovery</dt><dd>${early}</dd></div>
    </dl>`:''}
    ${previewSession?'':`<div class="actions"><button type="button" data-request-company class="primary compact-request" aria-label="Request a company">Request<span>&nbsp;a company</span></button>
      <button id="publicRefresh" type="button" aria-label="Refresh watchlist" title="Refresh watchlist">${watchIcon('M20.5 9a9 9 0 1 0-.4 7M21 3v6h-6')}<span>Refresh</span></button></div>`}
  </div>
  ${rows.length?`<section class="card watch4" aria-label="Published companies">
    <div class="watch-tools">
      <label class="field watch-search"><span class="search-caption" aria-hidden="true">Company search</span>
        ${watchIcon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6')}
        <input type="search" id="publicQuery" value="${esc(publicQuery)}" aria-label="Search by company, ticker, sector or category" placeholder="Company or ticker">
      </label>
      <button id="filters4" type="button" aria-controls="sortBox4" aria-expanded="${filtersOpen4}">Sort <span aria-hidden="true">⌄</span></button>
      <div id="sortBox4" class="tools4"></div>
    </div>
    ${sectorControls(groups,rows.length)}
    ${readerTools()}
    ${watchRows4(rows.map((_,i)=>i))}
    <p class="empty" id="publicNoMatch" hidden>No matches. ${previewSession?'':'<button type="button" class="primary" data-request-company>Request a company</button> '}<button type="button" id="clear4">Clear search and filters</button></p>
    ${Investor.definitions}
    <p class="fine4">Estimates use the recorded closing price in each study. <button class="text4" data-method4>How to read a study</button></p>
  </section>`:missing4()}`;
}

function mobileWatchCard(r,attr,openAttr,deleteId=null){let body=`<span class="watch-card-heading"><span><strong>${esc(r.company)}</strong><small>${esc([r.sector,r.category].filter(Boolean).join(' · ')||'Sector not specified')}</small></span><span class="watch-arrow" aria-hidden="true">${openAttr?'›':''}</span></span><span class="watch-card-numbers"><span><small>Fair value</small><b>${rs(r.fair)}</b></span><span><small>Upside</small><b class="${r.upside==null?'':r.upside>0?'watch-positive':r.upside<0?'watch-negative':''}">${pct(r.upside)}</b></span><span><small>Progress</small><b>${r.progress}/7</b></span></span>${watchTrend44(r)}<span class="watch-card-progress" aria-hidden="true"><i style="width:${Math.max(0,Math.min(7,r.progress))/7*100}%"></i></span>${openAttr?'':'<small>Summary only</small>'}`;return `<article class="mobile-watch-item" ${attr}>${openAttr?`<button class="mobile-watch-card" ${openAttr} type="button">${body}</button>`:`<div class="mobile-watch-card">${body}</div>`}${deleteId===null?'':`<div class="mobile-watch-actions"><button type="button" class="remove" data-delete="${esc(deleteId)}">Delete</button></div>`}</article>`;}

function filterPublic(){
  const rows=publicData?.watchlist||[],query=publicQuery.trim()?sectorKey(publicQuery):'';
  let count=0;
  for(const el of $('main').querySelectorAll('tr[data-public-index]')){
    const r=rows[Number(el.dataset.publicIndex)];
    const sector=sectorKey(r.sector);
    const match=(!publicSector||sector===publicSector)&&
      (searchStudy(r,publicQuery)||!!query&&sector.includes(query))&&readerMatch(Number(el.dataset.publicIndex));
    el.hidden=!match;
    if(match)count++;
  }
  put('publicCount',count+' of '+rows.length+(rows.length===1?' company':' companies'));
  if($('publicNoMatch'))$('publicNoMatch').hidden=count!==0;
}
// Consent is per company, for this preview only. It never enters the library or browser storage.
function publishGuestData(){
  if(!canManage()||editing||previewSession)return;
  const dialog=$('cycleSharing');
  if(dialog.open)return;
  $('cycleCompanies').innerHTML=previewRows();
  syncPreviewChoices();
  dialog.showModal();
  dialog.scrollTop=dialog.querySelector('.preview-body').scrollTop=0;
}
$('selectAllStudies').onclick=()=>setStudySelection(true);
$('clearStudies').onclick=()=>setStudySelection(false);
$('cycleCompanies').addEventListener('change',()=>syncPreviewChoices());
$('cycleShareCancel').onclick=()=>$('cycleSharing').close();
$('cycleSharing').addEventListener('close',()=>{
  if(!$('cycleSharing').open){
    $('cycleCompanies').replaceChildren();
    queueMarketRefresh();
  }
});
$('cycleSharePreview').onclick=()=>{
  if(!$('cycleSharing').open||!canManage()||editing)return;
  syncPreviewChoices();
  const checked=$('cycleCompanies').querySelectorAll('[data-share-cycle]:enabled:checked');
  const included=new Set([...checked].map(el=>el.value));
  const modes=state.stocks.map(()=>'Draft');
  for(const el of $('cycleCompanies').querySelectorAll('[data-mode]'))modes[Number(el.dataset.mode)]=el.value;
  const shares=[...$('cycleCompanies').querySelectorAll('[data-swing-share]:enabled:checked')];
  freezeGuestPreview(included,modes,new Set(shares.map(el=>el.value)));
  if(previewSession){
    $('cycleSharing').close();
    $('previewExit').focus({preventScroll:true});
  }
};
function freezeGuestPreview(includedCycles,modes=null,swingIds=new Set()){
  if(accessMode!=='owner'||editing||previewSession)return;
  try{
    const raw=JSON.stringify(createPublicSnapshot(structuredClone(state),includedCycles,modes,swingIds),null,2);
    const snapshot=validatePublicData(JSON.parse(raw));
    const prior={publicData,publicIndex,publicQuery,publicSector,publicError,view,step,scroll:window.scrollY,
      readerFilters,readerMode,selection:[...readerSelection],sort:sort31.public,filtersOpen4,
      lastPublished31,lastResearch31,lastY4};
    previewSession={raw,prior};
    publicData=snapshot;
    publicIndex=lastPublished31=null;
    publicQuery=publicSector=publicError='';
    readerFilters={};
  readerMode='research';
    readerSelection.clear();
    filtersOpen4=false;
    lastY4=0;
    sort31.public='sector';
    view='public';
    document.body.classList.add('guest-preview');
    const count=snapshot.details.filter(d=>d.stockCycle).length;
    $('previewSummary').textContent=snapshot.details.length+' complete · '+(count?count+' stock cycle assessment'+(count===1?'':'s')+' included':'Stock cycle assessments excluded');
    if(snapshot.swing)$('previewSummary').textContent+=' · '+snapshot.swing.length+' swing summaries';
    $('previewToolbar').hidden=false;
    render();
    window.scrollTo(0,0);
  }catch(e){
    if(previewSession)closeGuestPreview();
    alert('Preview could not be prepared: '+e.message);
  }
}
function closeGuestPreview(){
  if(!previewSession)return;
  const {prior}=previewSession;
  previewSession=null;
  ({publicData,publicIndex,publicQuery,publicSector,publicError,view,step,readerFilters,readerMode,
    filtersOpen4,lastPublished31,lastResearch31,lastY4}=prior);
  readerSelection.clear();
  for(const key of prior.selection)readerSelection.add(key);
  sort31.public=prior.sort;
  document.body.classList.remove('guest-preview');
  $('previewToolbar').hidden=true;
  render();
  window.scrollTo(0,prior.scroll);
  ($('publish').getClientRects().length?$('publish'):$('mobileMenu31')).focus({preventScroll:true});
}
function exportGuestPreview(){if(accessMode!=='owner'||!previewSession)return;if(!confirm('Download the exact previewed snapshot? All published company research, visible notes and valuation assumptions will be public when you upload this file to GitHub.'))return;download('public-data.json',previewSession.raw,'application/json');toast('Previewed snapshot exported. Upload public-data.json to GitHub.');}
const requestInbox='<a class="requests-inbox" target="_blank" rel="noopener noreferrer" href="https://github.com/Captainiq/Company_Analysis/issues?q=is%3Aissue%20is%3Aopen%20in%3Atitle%20%22Company%20request%22">Earlier GitHub requests</a> <a class="requests-inbox" target="_blank" rel="noopener noreferrer" href="https://panapetty-requests.centeredchair8.chatgpt.site/inbox">Request inbox</a>';
function watchlist(){const list=state.stocks.filter(SwingData.vftc);if(!list.length)return `<div class="hero"><div><div class="eyebrow">Research library</div><h2>Company watchlist</h2><p>Build and monitor your turnaround research.</p></div></div><section class="card"><div class="empty-state"><div class="empty-icon" aria-hidden="true">＋</div><h3>Start your research library</h3><p>Add a company to begin the seven-stage research process, or import a previous JSON backup.</p><button data-view="intro" class="primary">Add first company</button> <button id="emptyImport">Import backup</button> ${requestInbox}</div></section>`;return `<div class="hero"><div><div class="eyebrow">Research library</div><h2>Company watchlist</h2><p>Review your candidates and compare the turnaround evidence.</p></div><div class="actions">${requestInbox}<button id="csv">Export CSV</button><button data-view="intro" class="primary">+ New company</button></div></div>${metrics(metric('Companies','nStocks'),metric('Recovery assessments entered','nPass'),metric('Companies with dated research','nOver'))}<div class="card">${list.length?`<div class="watch-tools"><div class="field"><label for="watchQuery">Find a company</label><input id="watchQuery" type="search" placeholder="Company, ticker or sector" value="${esc(watchQuery)}"></div><div class="field"><label for="watchFilter">Research progress</label><select id="watchFilter"><option value="all" ${watchFilter==='all'?'selected':''}>All companies</option><option value="open" ${watchFilter==='open'?'selected':''}>In progress</option><option value="complete" ${watchFilter==='complete'?'selected':''}>Completed</option></select></div><small id="watchCount" aria-live="polite"></small></div>`:''}${ownerTools7()}${ownerColumns7==='research'?investorTable7(list,true):`<p class="table-scroll-hint">Select a company name to open its research. <span class="scroll-note44">Scroll the table horizontally for more metrics.</span></p><div class="tablewrap" tabindex="0" role="region" aria-label="Company comparison table"><table class="watchlist-table owner-table44"><thead><tr><th>Company</th><th>Research date</th><th>KPI · 6 quarters</th><th>Fair value</th><th>Margin of safety</th><th>Upside</th><th>Latest filing</th><th>Stages</th><th>Actions</th></tr></thead><tbody>${list.map(s=>`<tr data-watch-id="${esc(s.id)}"><td><button class="company-link" data-open="${esc(s.id)}">${esc(s.company||s.ticker)}</button><br><small>${esc(s.sector)}${s.category?' · '+esc(s.category):''}</small></td><td>${s.signalDate?date4(s.signalDate):'—'}<small>${signal(s)==null?'':signal(s)===0?'Today':fmt(signal(s),0)+(signal(s)===1?' day ago':' days ago')}</small></td><td class="spark-cell44">${watchTrend44(s)}</td><td>${Investor.price(valuation(s).base)}<small>${esc(s.method||'—')}</small></td><td>${pct(valuation(s).mos)}</td><td>${pct(valuation(s).up)}</td><td>${latestFiling(s)?.filingDate?date4(latestFiling(s).filingDate):'—'}</td><td>${status(s)}/${stages.length}</td><td><button aria-label="Open ${esc(s.company||s.ticker)}" data-open="${esc(s.id)}">Open</button> <button class="remove" aria-label="Delete ${esc(s.company||s.ticker)}" data-delete="${esc(s.id)}">Delete</button></td></tr>`).join('')||'<tr><td colspan="9"><div class="empty-state"><div class="empty-icon" aria-hidden="true">＋</div><h3>Build your research library</h3><p>Add your first company or import an existing VFTC backup.</p><button data-view="intro" class="primary">Add first company</button></div></td></tr>'}</tbody></table></div><div class="mobile-watch-list">${list.map(s=>{let v=valuation(s);return mobileWatchCard({company:s.company||s.ticker,sector:s.sector,category:s.category,fair:v.base,upside:v.up,progress:status(s),kpis:s.kpis},`data-watch-id="${esc(s.id)}"`,`data-open="${esc(s.id)}"`,s.id);}).join('')}</div>`}${Investor.definitions}<p id="watchNoMatch" class="empty" hidden>No companies match your search or filter.</p></div>`;}
function macroview(s){return `<div class="hero"><div><div class="eyebrow">Macro research · Shared workspace</div><h2>Macroeconomic</h2><p>One shared set of macroeconomic readings for all companies. Independent of your selected stock.</p></div>${s?`<button data-step="${step}" class="ghost">← Return to research</button>`:''}</div>${(accessMode==='guest'||previewSession)?publishedBanner()+macroCard(publicData?.macro||cleanSharedMacro()):macroCard(state.macro)}`;}
function renderBase(){
  if(!accessMode){$('main').replaceChildren();$('sidebar').replaceChildren();return}
  if(view==='swing'){
    $('sidebar').replaceChildren();
    document.body.classList.toggle('dark',state.theme==='dark');
    $('main').innerHTML=Swing.page();
    return;
  }
  if(!canManage()&&!publishedDetail()&&!['public','macro'].includes(view)){publicIndex=null;view='public'}
  if(editing&&editScope?.market&&canManage()&&!publishedDetail()&&current()){
    $('main').innerHTML=marketEditor(current());
    return;
  }
  if(editing&&editScope?.cycle&&canManage()&&!publishedDetail()&&current()){
    $('main').innerHTML=cycleEditor(current());
    return;
  }
  if(editing&&editScope?.review&&canManage()&&!publishedDetail()&&current()){
    $('main').innerHTML=recoveryEditor43(current());
    return;
  }
  captureTimelinePanels();
  for(const root of [$('main'),$('readview')]){
    if(view==='workflow'&&current())root.dataset.stage=String(step+1);
    else delete root.dataset.stage;
  }
  document.body.classList.toggle('dark',state.theme==='dark');sidebar();let s=current();if(view==='public'){ $('main').innerHTML=publicWatchlist();filterPublic();return;}if(view==='watchlist'){$('main').innerHTML=watchlist();put('nStocks',state.stocks.filter(SwingData.vftc).length);put('nPass',state.stocks.filter(SwingData.vftc).filter(x=>recoveryText(x)).length);put('nOver',state.stocks.filter(SwingData.vftc).filter(x=>signal(x)!=null).length);filterWatch();return;}if(view==='macro'){$('main').innerHTML=macroview(s);update();return;}if(view==='overview'&&s){$('main').innerHTML=overview31(s);return;}if(view==='intro'||view==='edit'||!s){$('main').innerHTML=intro(view==='edit'&&!!s);return;}let [n,t,d]=stages[step];$('main').innerHTML=`${stageBanner(s,n,t)}<div class="progress"><div class="track"><span id="bar" style="width:${status(s)/stages.length*100}%"></span></div><small id="progressText">${status(s)} of ${stages.length} completed</small></div>${stageBody(s,step)}<div class="footer"><button data-prev ${step===0?'disabled':''}>← Back</button><small id="stageCompletion" class="muted">${s.done[step]?'Stage complete ✓':'Complete required fields to finish stage'}</small><button class="primary" data-next>${step===stages.length-1?'Save & view watchlist':'Save & next →'}</button></div>`;update();}
function updateMacro(s){let macro=macroSummary(s);put('currentRateDisplay',currentMacroValue(s,'Rate'));put('currentCpiDisplay',currentMacroValue(s,'Cpi'));put('currentGdpDisplay',currentMacroValue(s,'Gdp'));put('currentRealRateDisplay',realPolicyRateDisplay(s));put('currentRealRateNote',realPolicyRateNote(s));put('macroInflation',macro.inflation);put('macroGrowth',macro.growth);put('macroPolicy',macro.policy);put('macroQuadrant',macro.asset);if($('macroDiagram'))$('macroDiagram').innerHTML=macroDiagram(s);if($('macroHistoryCharts'))$('macroHistoryCharts').innerHTML=macroHistoryCharts(s);}
function update(){if(view==='macro'){updateMacro((accessMode==='guest'||previewSession)?(publicData?.macro||cleanSharedMacro()):state.macro);return;}let s=current();if(!s)return;if(view!=='workflow')return;updateCorrection(s);let v=valuation(s),d=signal(s),c=latestFiling(s),elapsed=days(s.signalDate,s.reversalDate);put('elapsed',d==null?'—':dayCount(d));put('dateHint',s.signalDate&&d==null?'Select a valid date no later than today.':'Enter or update the research date manually.');put('original',fmt(num(s.signalRsi)));put('screening',screeningResult(s));put('revDays',d!=null&&elapsed!=null&&elapsed>=0&&days(s.reversalDate,today())>=0?dayCount(elapsed):'—');put('flags',recoveryProfile(s));put('correctionGate',correctionGate(s));put('selectedReason',s.fallType);if($('correctionGate'))$('correctionGate').dataset.level=correctionGate(s);document.querySelectorAll('[data-reason-row]').forEach(r=>r.classList.toggle('selected-reason',r.dataset.reasonRow===s.fallType));put('valuationCmp',Investor.price(s.price));put('fair',Investor.price(v.base));put('upside',pct(v.up));put('mos',pct(v.mos));updateScrap(s);let improving=0,tracked=0,filled=0,comparable=0;s.kpis.forEach((r,i)=>{let selected=!!String(r.name??'').trim();put('kpiTitle_'+i,String(r.name??'').trim()||'New KPI');let stat=kpiStats(r);if(selected){tracked++;filled+=Array.from({length:6},(_,j)=>num(r['v'+j])).filter(v=>v!=null).length;if(r.period&&stat.trend!=='—'){comparable++;if(stat.trend==='Improving')improving++;}}put('q_'+i,r.period&&selected?stat.q:'—');put('y_'+i,r.period&&selected?stat.y:'—');put('trend_'+i,r.period&&selected?stat.trend:'—');if($('trend_'+i))$('trend_'+i).dataset.level=r.period&&selected?stat.trend:'';if($('kchart_'+i))$('kchart_'+i).innerHTML=kpiChart(r);});put('kpiCount',tracked);put('improving',improving+'/'+comparable);put('kpiFilled',filled+'/'+(tracked*6));put('nextName',c?.name||'—');put('latestFilingDate',c?.filingDate?date4(c.filingDate):'—');put('eventCount',s.catalysts.length);s.catalysts.forEach((r,i)=>put('catalystTitle_'+i,catalystTitle(r)));if(editing&&editScope?.array==='catalysts'&&s.catalysts[editScope.index])put('editorTitle',catalystTitle(s.catalysts[editScope.index]));if(stageMonitorNames[step])updateTimeline(s);status(s);put('stageCompletion',s.done[step]?'Stage complete ✓':'Complete required fields to finish stage');sidebar();put('progressText',status(s)+' of '+stages.length+' completed');if($('bar'))$('bar').style.width=(status(s)/stages.length*100)+'%';}
function followStageLink(button){
  goto(Number(button.dataset.step));
  if(!button.hasAttribute('data-open-thesis'))return;
  const disclosure=$('readview').querySelector('[data-disclosure-key$=":rerating"]');
  if(disclosure){
    disclosure.open=true;
    disclosure.querySelector('summary').focus({preventScroll:true});
  }
}
function goto(i){let s=current();if(!s||publishedDetail()&&profileOnly(s))return;step=Math.max(0,Math.min(stages.length-1,i));if(publishedDetail()){view='workflow';reportEvent('stage'+(step+1));render();focusView4();return;}s.step=step;view='workflow';save();render();if(!editing)focusView4();}
function openCompany(id){if(!canManage())return;lastResearch31='local';publicIndex=null;if(!state.stocks.some(s=>s.id===id))return;state.selected=id;step=current().step||0;view='overview';save();render();window.scrollTo(0,0);}function viewTo(v){if(!accessMode||(!canManage()&&!['public','macro'].includes(v)))return;let origin={view:publishedDetail()?'public':view,step};publicIndex=null;view=v;render();focusView4(v==='public');if(v==='intro'||v==='edit')openEditor({origin});}
$('main').addEventListener('submit',e=>{if(!canManage()||!editing){e.preventDefault();return;}if(e.target.id!=='profile')return;e.preventDefault();let company=$('company').value.trim(),sector=$('sector').value.trim(),ticker=$('ticker').value.trim().toUpperCase(),category=$('category').value.trim();if(!company||!sector)return;let s=view==='edit'?current():blank();
  const purpose=$('swPurpose').value;
  if(SwingData.duplicate(state.stocks,ticker,company,s.id)){toast('This company already exists. Edit its research purpose instead.');return}
  if(purpose!==SwingData.purposes[0]||s.swing){
    if(!state.swingVersion&&!e.target.dataset.prepared){
      const form=e.target;
      SwingData.prepare().then(()=>{if(editing&&form.isConnected){form.dataset.prepared='yes';form.requestSubmit()}}).catch(err=>toast(err.message));
      return;
    }
    state.swingVersion=1;
    SwingData.enroll(s,purpose,state.swingSettings,'Paper Trade');
  }
  if((marketSymbol(s.ticker)!==marketSymbol(ticker)||(!ticker&&marketName(s.company)!==marketName(company)))&&(s.marketQuote||s.beforeOwnerQuote)){s.price='';s.cap='';s.asOf='';delete s.marketQuote;delete s.beforeOwnerQuote;}Object.assign(s,{company,sector,ticker,category});if(view!=='edit')state.stocks.push(s);state.selected=s.id;if(!SwingData.vftc(s)){finishEditor(true);Swing.open('study',s.id);return}goto(s.step||0);});
$('main').addEventListener('input',e=>{if(!canManage())return;let el=e.target,s=current();if(view==='macro'){if(accessMode!=='owner'||!editing)return;if(macroHistoryKeys.includes(el.dataset.key)||macroExtras().includes(el.dataset.key)){state.macro[el.dataset.key]=el.value;save();updateMacro(state.macro);}return;}if(!s||view!=='workflow')return;if(el.dataset.key){if(el.type==='radio'&&!el.checked)return;if(el.dataset.key==='equityShares'){const count=sharesFromCrore(el.value);el.setCustomValidity(count===null?'Enter positive crore shares with at most seven decimal places.':'');if(count===null)return;s.equityShares=count;}else s[el.dataset.key]=el.type==='checkbox'?el.checked:el.value;if(['price','cap','asOf'].includes(el.dataset.key))manualMarketFields(s,[el.dataset.key]);if(step===1){if(el.dataset.key==='majorGovernance'){s.governanceConfirmed='';if($('f_governanceConfirmed'))$('f_governanceConfirmed').value='';}syncCorrection(s);if(el.dataset.key==='costFrequency'){save();render();return;}}}else if(el.dataset.array){if(el.dataset.array==='monitors'&&el.dataset.index.startsWith('draft')){let form=el.closest('[data-monitor-draft]');if(!form)return;let type=form.dataset.monitorDraft,oldIndex=el.dataset.index,index=s.monitors.length;s.monitors.push({...monitorRow(),type});form.querySelectorAll('[data-index]').forEach(x=>x.dataset.index=String(index));form.querySelectorAll('[id]').forEach(x=>x.id=x.id.replace('_'+oldIndex,'_'+index));form.querySelectorAll('[aria-labelledby]').forEach(x=>x.setAttribute('aria-labelledby',x.getAttribute('aria-labelledby').replace('_'+oldIndex,'_'+index)));delete form.dataset.monitorDraft;let add=document.createElement('button');add.dataset.monitorType=type;add.textContent=type==='Management guidance'?'+ Add guidance':type==='Major order wins'?'+ Add order':'+ Add another record';form.after(add);}let r=s[el.dataset.array]?.[Number(el.dataset.index)];if(r){r[el.dataset.field]=el.value;
if(el.dataset.array==='kpis'&&/^(v[0-5]|period|name|unit)$/.test(el.dataset.field)){
 delete r.zerosVerified;const check=el.closest('.record')?.querySelector('[data-field="zerosVerified"]');if(check)check.value='';
}
if(el.dataset.array==='kpis'&&['direction','name','unit','v4','v5'].includes(el.dataset.field)){r.signReviewed='';let input=el.closest('.record')?.querySelector('[data-field="signReviewed"]');if(input)input.value='';}}if((el.dataset.array==='kpis'&&el.dataset.field==='period')||(el.dataset.array==='monitors'&&el.dataset.field==='type')||(el.dataset.array==='commodities'&&el.dataset.field==='name')){save();render();return;}}else if(el.id==='reviewed'){s.done[step]=el.checked;sidebar();}else return;save();update();});

$('sidebar').addEventListener('change',e=>{if(e.target.id==='publicStockSelect'){openPublished(Number(e.target.value));return;}if(canManage()&&e.target.id==='stockselect'&&e.target.value){if(view==='macro'&&state.stocks.some(s=>s.id===e.target.value)){state.selected=e.target.value;step=current().step||0;save();render();}else openCompany(e.target.value);}});
function openPublished(i){if((accessMode!=='guest'&&!previewSession)||!Number.isInteger(i)||!publicData?.details?.[i]||editing)return;if(view==='public')lastY4=window.scrollY;publicIndex=i;lastPublished31=i;lastResearch31='published';view='overview';step=0;readerOpened(i);render();focusView4();}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(previewSession&&!b.hasAttribute('data-public-open')&&!b.hasAttribute('data-step')&&!b.hasAttribute('data-prev')&&!b.hasAttribute('data-next')&&!['public','macro'].includes(b.dataset.view))return;if(b.hasAttribute('data-public-open')){openPublished(Number(b.dataset.publicOpen));return;}if(publishedDetail()){if(b.hasAttribute('data-step'))followStageLink(b);else if(['public','watchlist','macro'].includes(b.dataset.view))viewTo(b.dataset.view);else if(b.hasAttribute('data-prev'))goto(step-1);else if(b.hasAttribute('data-next')){if(step===stages.length-1)viewTo('public');else goto(step+1);}return;}if(!canManage()){if(['public','macro'].includes(b.dataset.view))viewTo(b.dataset.view);return;}let s=current();if(b.dataset.readAction==='edit-market'&&view==='overview'){openEditor({trigger:b,market:true});return;}if(b.dataset.readAction==='edit-review'&&view==='overview'){openEditor({trigger:b,review:true});return}if(b.hasAttribute('data-step'))followStageLink(b);else if(b.dataset.view)viewTo(b.dataset.view);else if(b.dataset.open)openCompany(b.dataset.open);else if(b.dataset.delete){const record=state.stocks.find(x=>x.id===b.dataset.delete);
    if(record?.swing){
      if(confirm('Remove from the VFTC watchlist? Both research histories will be retained.')){
        record.researchPurpose='Swing Trading';save();render();
      }
      return;
    }
    if(confirm('Delete this company and all its research?')){state.stocks=state.stocks.filter(x=>x.id!==b.dataset.delete);if(!current())state.selected=state.stocks.find(SwingData.vftc)?.id||null;save();render();}}else if(b.hasAttribute('data-prev'))goto(step-1);else if(b.hasAttribute('data-next')){if(step===stages.length-1){save();viewTo('watchlist');}else goto(step+1);}else if(b.hasAttribute('data-guidance-add')&&s&&editing&&editScope?.guidance){s.monitors.push({...monitorRow(),type:'Management guidance'});render();let fields=$('main').querySelectorAll('.guidance-edit-row [data-field="item"]');fields[fields.length-1]?.focus();}else if(b.dataset.monitorType&&s){s.monitors.push({...monitorRow(),type:b.dataset.monitorType});save();render();}else if(b.dataset.add&&s){let k=b.dataset.add;s[k].push(k==='kpis'?kpiRow():k==='monitors'?monitorRow():k==='commodities'?commodityRow():{name:'',filingDate:'',confidence:'Unknown',notes:'',confirm:''});save();render();}else if(b.dataset.remove&&s){if(b.dataset.index.startsWith('draft'))return;if(confirm('Remove this record?')){s[b.dataset.remove].splice(Number(b.dataset.index),1);if(editing&&editScope?.array){finishEditor(true);}else{save();render();}}}else if(b.id==='csv')csv();});
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type}));let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(){let q=x=>'"'+String(x??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';let rows=[['Company','Ticker','Sector','Category','Research Date','Days since update','Market cap Cr','No. Eq. Shares (Cr)','Correction reason','Recovery assessment','Rule-based risk check','KPIs tracked','Valuation method','Current price','Base fair value','Margin of safety %','Upside %','Rerating catalyst','Latest filing date','Relevant macro/economic activity','Completed stages','Scrap enabled','Net scrap value Cr','Scrap value per share','Scrap discount %'],...state.stocks.filter(SwingData.vftc).map(s=>[s.company,s.ticker,s.sector,s.category,s.signalDate,signal(s),s.cap,sharesInCrore(s.equityShares),s.fallType,recoveryText(s),correctionGate(s),s.kpis.filter(r=>filled(r.name)).length,s.method,s.price,valuation(s).base,valuation(s).mos,valuation(s).up,s.reratingCatalyst,latestFiling(s)?.filingDate,s.companyMacroActivity,status(s),scrapEligible(s),scrap(s).net,scrap(s).perShare,scrap(s).discount])];download('VFTC_watchlist_'+today()+'.csv','\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8');}

function actionButton(label,action,data={}){let b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.readAction=action;Object.assign(b.dataset,data);return b;}
const disclosureOpen=new Map();
function researchDisclosures(clone){if(view!=='workflow'||![2,5].includes(step))return;let s=current();if(!s)return;let prefix=(publishedDetail()?'published:'+publicIndex:'local:'+s.id)+':'+step+':';
 function wrap(el,key,title,sub){if(!el)return;let detail=document.createElement('details');detail.className='research-disclosure';detail.dataset.disclosureKey=prefix+key;detail.open=disclosureOpen.get(detail.dataset.disclosureKey)===true;let summary=document.createElement('summary'),text=document.createElement('span'),strong=document.createElement('strong');strong.textContent=title;text.append(strong);if(sub){let small=document.createElement('small');small.textContent=sub;text.append(small);}summary.append(text);let arrow=document.createElement('span');arrow.className='disclosure-arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');summary.append(arrow);let content=document.createElement('div');content.className='disclosure-content';content.append(...el.childNodes);detail.append(summary,content);el.append(detail);}
 if(step===2){let cards=[...clone.children].filter(el=>el.matches('.card'));wrap(cards[0],'assumptions','Valuation method',s.method||'Method pending');wrap(cards[1],'scrap','Scrap Math & Cigar Butt Investing',s.scrapEnabled==='Yes'?'Enabled':s.scrapEnabled==='No'?'Not used':'Not assessed');}
 if(step===5){
   const thesis=clone.querySelector(':scope > .card');
   wrap(thesis,'rerating','Rerating thesis',filled(s.reratingCatalyst)?'Research recorded':'No thesis recorded');
   if(publishedDetail())thesis.querySelector('.disclosure-content > .hint')?.remove();
 }
}
// Format only the reading copy. The original editor inputs and their data bindings stay in #main.
const stageQuestions=[
  'Does the company meet the screening criteria?',
  'Which setbacks could reverse, and which risks could persist?',
  'How does the recorded price compare with estimated value?',
  'Which operating indicators are improving?',
  'What changed in the latest filings?',
  'Which milestones could change the outlook?',
  'How did quarterly earnings change, and which economic factors affect this company?'
];
const stageIcons=[
  'M4 5h16M4 12h9M4 19h7M15 18l2 2 4-5','M3 5l7 7 4-4 7 10M14 18h7v-7',
  'M12 3v17M6 21h12M3 7l9-2 9 2M5 7l-3 8h6L5 7m14 0-3 8h6l-3-8',
  'M3 19h18M5 15l5-6 4 3 6-8M15 4h5v5','M6 3h9l4 4v14H5V3h1M14 3v6h5M9 13h6M9 17h4',
  'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 17h2',
  'M3 20h18M5 16v-4h3v4M11 16V7h3v9M17 16V3h3v13'
];
function researchWave(){
  const lines=Array.from({length:17},(_,i)=>`<path d="M0 ${130+i*3} C100 ${130-i*9} 156 ${310-i*10} 274 ${130-i*6} S395 ${10+i*5} 530 ${12+i*7}"/>`).join('');
  return `<svg aria-hidden="true" class="chapter-art" viewBox="0 0 500 168" preserveAspectRatio="none" fill="none" stroke="currentColor">${lines}</svg>`;
}
function stageBanner(s,n,t){
  const context=[s.company||s.ticker,s.sector,s.category].filter(Boolean).map(esc).join(' · ');
  return `<div class="hero chapter">${researchWave()}
    <div class="chapter-copy"><div class="eyebrow"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${stageIcons[step]}"/></svg> Stage ${n} of 07 <i></i><span>${context}</span></div>
    <h2>${esc(t)}</h2><p>${stageQuestions[step]}</p></div>
    ${step===0&&!publishedDetail()?'<button data-view="edit">Edit details</button>':''}</div>`;
}
const chosenIndicators=new Map();
function trendKey(){return publishedDetail()?'public:'+publicIndex+':'+current().ticker:'local:'+current().id}
function selectedKpi(s){return Math.min(chosenIndicators.get(trendKey())||0,Math.max(0,s.kpis.length-1))}
function kpiLabel(r,i){return String(r.name||'').trim()||'Indicator '+(i+1)}
function qLabel(r,i){return quarterLabel(periodShift(r.period,i-5))||'Period '+(i+1)}
function formatUnit41(value){const unit=String(value||'').trim().replace(/^\(([^)]+)\)$/,'$1');return /^((₹|rs\.?)\s*)?cr(ore)?$/i.test(unit)?'₹ Cr':unit}
function recordedValue(r,i){
  const v=chartValue(r,i);
  if(v==null)return '—';
  const unit=formatUnit41(r.unit),amount=v.toLocaleString('en-IN',{maximumFractionDigits:10});
  if(unit==='₹ Cr')return '₹'+amount+' Cr';
  if(unit.startsWith('₹'))return '₹'+amount+unit.slice(1);
  return amount+(unit==='%'?'%':unit?' '+unit:'');
}
function comparison44(r,index,label,delta){
  const latest=num(r.v5),prior=num(r['v'+index]);
  const sign=delta==='—'||latest==null||prior==null?null:Math.sign(latest-prior);
  const trend=kpiTrend(r,index);
  const tone=trend==='—'||trend==='Flat'||sign===null?'':trend;
  const printed=sign>0&&!delta.startsWith('+')?'+'+delta:delta;
  return '<div><small>'+label+'</small><strong data-comparison="'+tone+'">'+esc(printed)+
    (tone?'<span class="sr-only"> '+tone+'</span>':'')+'</strong><span class="period44">vs '+esc(qLabel(r,index))+'</span></div>';
}
function trendDetail(s,i){
  const r=s.kpis[i],stats=kpiStats(r),direction=stats.trend==='—'?(ambiguousLoss(r)||r.direction==='Review'?'Direction under review':'No comparison'):stats.trend;
  const cells=Array.from({length:6},(_,j)=>`<tr><th scope="row">${esc(qLabel(r,j))}</th><td>${esc(recordedValue(r,j))}</td><td>${j?esc(change(chartValue(r,j),chartValue(r,j-1),r.unit||'')):'—'}</td></tr>`).join('');
  return `<div class="trend-top"><div><div class="trend-label">${esc(qLabel(r,0))} – ${esc(qLabel(r,5))}</div><h3>${esc(kpiLabel(r,i))}</h3></div>
    </div>
    <div class="trend-figures"><div><small>Latest</small><b>${esc(recordedValue(r,5))}</b><span class="period44">${esc(qLabel(r,5))}</span></div>
      ${comparison44(r,4,'Quarterly',stats.q)}${comparison44(r,1,'Yearly',stats.y)}</div>
    <div class="trend-line"></div><div class="trend-inspect" role="status"></div>
    <div class="trend-caption"><strong class="kpi-trend" data-level="${esc(direction)}">${esc(direction)}</strong><span>${ambiguousLoss(r)||r.direction==='Review'?'Confirm the sign convention':r.direction==='Closer to zero'?'Closer to zero is better':r.direction==='Lower'?'Lower is better':'Higher is better'}${r.unit?.trim()==='%'?' · Changes in percentage points':''}</span></div>
    ${ambiguousLoss(r)?'<p class="insight-alert">The reported loss is negative. Confirm whether moving toward zero is favorable before scoring the trend.</p>':''}
    ${hasZeroHistory(r)?'<p class="insight-alert">Four early zeros need verification. These quarters appear as gaps until confirmed.</p>':''}

    ${r.legacyQuarter&&!r.period?`<p class="hint">Original period ${esc(r.legacyQuarter)}. Confirm the dates before comparing quarters.</p>`:''}
    ${r.notes?`<p class="trend-source"><strong>Source / notes</strong> ${esc(r.notes)}</p>`:''}
    <details class="trend-history"><summary>Quarterly values and changes</summary><table><thead><tr><th scope="col">Quarter</th><th scope="col">Value</th><th scope="col">Change</th></tr></thead><tbody>${cells}</tbody></table>
    <p class="hint">India’s fiscal year runs from April to March. A dash means a reading or comparison is unavailable. Relative change uses the absolute prior value.</p></details>`;
}
function kpiStage(s){
  const n=s.kpis.length,i=selectedKpi(s),p=pulseStats31(s);
  const add=publishedDetail()?'':'<button type="button" data-read-action="add-array" data-array="kpis">+ Add KPI</button>';
  if(!n)return `<section class="card"><h3>Quarterly indicators</h3><p class="hint">${publishedDetail()?'No indicators have been published yet.':'Add an indicator to track up to six quarters of results.'}</p>${add}</section>`;
  const rows=s.kpis.map((r,j)=>{
    const {trend,q}=kpiStats(r);
    return `<button type="button" data-kpi-pick="${j}" aria-pressed="${i===j}"><span>${esc(kpiLabel(r,j))}</span><small><span>${esc(q)} QoQ</span><span class="kpi-trend" data-level="${trend}">${trend==='—'?(ambiguousLoss(r)||r.direction==='Review'?'Check direction':'No comparison'):trend}</span></small></button>`;
  }).join('');
  return `<section class="card trend-panel">
    <div class="trend-index"><div class="trend-top"><h3>Indicators <small>${n}</small></h3></div>
    <div class="trend-overview">${p.up} improving · ${p.down} deteriorating${p.flat?' · '+p.flat+' stable':''}${p.unknown?' · '+p.unknown+' pending':''}</div>
    ${add?'<div class="indicator-tools44">'+add+'<button type="button" data-read-action="edit-record" data-array="kpis" data-index="'+i+'">Edit KPI</button></div>':''}
    <label class="trend-chooser"><span class="choice44" aria-hidden="true">${esc(kpiLabel(s.kpis[i],i))}</span><select id="trend-pick" aria-label="Select an indicator">${s.kpis.map((r,j)=>`<option value="${j}" ${i===j?'selected':''}>${esc(kpiLabel(r,j))}</option>`).join('')}</select></label>
    <div class="trend-buttons">${rows}</div></div><div class="trend-focus">${trendDetail(s,i)}</div></section>`;
}
let trendObserver;
function watchTrend(){
  trendObserver?.disconnect();
  const el=$('readview').querySelector('.trend-line');
  if(!el||editing||step!==3||view!=='workflow')return;
  const s=current(),r=s.kpis[selectedKpi(s)];
  let w=0;
  function draw(){
    const width=Math.floor(el.clientWidth);
    if(!width||width===w)return;
    w=width;
    const vals=Array.from({length:6},(_,i)=>chartValue(r,i)),valid=vals.filter(v=>v!=null),status=el.nextElementSibling;
    if(!valid.length){el.innerHTML='<p class="empty">No quarterly readings yet.</p>';status.textContent='';return}
    const h=w<440?252:w<600?284:320,lo=Math.min(...valid),hi=Math.max(...valid),pad=(hi-lo)*.15||Math.abs(hi)*.1||1;
    const margin=w<450?22:40,dx=(w-2*margin)/5;
    const x=i=>margin+i*dx,y=v=>16+(hi+pad-v)/(hi-lo+pad*2)*(h-70);
    const grid=Array.from({length:5},(_,i)=>`<line x1="${margin}" x2="${w-margin}" y1="${16+i*(h-70)/4}" y2="${16+i*(h-70)/4}" stroke="var(--line)" stroke-dasharray="3 5"/>`).join('');
    let lines='',dots='',labels='',area='';
    const info=i=>qLabel(r,i)+' · '+recordedValue(r,i)+(i&&vals[i-1]!=null?' · QoQ '+change(vals[i],vals[i-1],r.unit||''):'');
    vals.forEach((v,i)=>{
      const period=qLabel(r,i), parts=period.startsWith('Period ')?['P'+(i+1)]:period.split(' ');
      labels+=`<text text-anchor="middle" x="${x(i)}" y="${h-23}" fill="var(--muted)">${esc(parts[0])}<tspan x="${x(i)}" dy="15">${esc(parts.slice(1).join(' '))}</tspan></text>`;
      if(v==null)return;
      if(i&&vals[i-1]!=null){
        const seg=`M${x(i-1)} ${y(vals[i-1])} L${x(i)} ${y(v)}`;
        lines+=seg;area+=seg+`L${x(i)} ${h-54}L${x(i-1)} ${h-54}Z`;
      }
      const short=fmt(v), labelWidth=short.length*8;
      const endpoint=i===0||i===5;
      const show=labelWidth<(w>540?Math.min(dx-12,margin*2):endpoint?Math.min(w/3,dx+margin-6):0);
      const anchor=labelWidth<=margin*2?'middle':i===0?'start':'end';
      dots+=`<g role="button" tabindex="0" class="trend-dot" data-pos="${i}" aria-label="${esc(info(i))}"><circle cx="${x(i)}" cy="${y(v)}" r="${Math.min(dx/2,23)}" fill="transparent"/><circle class="pointer" cx="${x(i)}" cy="${y(v)}" r="5.3" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.7"/>${show?`<text text-anchor="${anchor}" x="${x(i)}" y="${y(v)-14}" fill="var(--ink)" font-weight="600">${esc(short)}</text>`:''}</g>`;
    });
    el.innerHTML=`<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" role="group" aria-label="Six-quarter ${esc(r.name)} chart"><defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".17"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".01"/></linearGradient></defs>${grid}<path d="${area}" fill="url(#trend-fill)"/><path d="${lines}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>${labels}${dots}</svg>`;
    const points=[...el.querySelectorAll('.trend-dot')];
    const pick=point=>{points.forEach(q=>q.classList.toggle('selected',q===point));status.textContent=info(+point.dataset.pos)};
    points.forEach(point=>{
      for(const evt of ['pointerenter','focus','click'])point.addEventListener(evt,()=>pick(point));
      point.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(point)}});
    });
    pick(points[points.length-1]);
  }
  draw();if(typeof ResizeObserver!=='undefined'){trendObserver=new ResizeObserver(draw);trendObserver.observe(el)}
}
function chooseTrend(i){
  const s=current(),root=$('readview'),focus=root.querySelector('.trend-focus');
  if(!focus||!s?.kpis[i])return;
  chosenIndicators.set(trendKey(),i);
  root.querySelectorAll('[data-kpi-pick]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.kpiPick===i)));
  $('trend-pick').value=String(i);
  root.querySelector('.choice44').textContent=kpiLabel(s.kpis[i],i);
  const edit=root.querySelector('.indicator-tools44 [data-read-action="edit-record"]');
  if(edit)edit.dataset.index=String(i);
  focus.innerHTML=trendDetail(s,i);watchTrend();
}
$('readview').addEventListener('click',e=>{const b=e.target.closest('[data-kpi-pick]');if(b)chooseTrend(Number(b.dataset.kpiPick))});
$('readview').addEventListener('change',e=>{if(e.target.id==='trend-pick')chooseTrend(Number(e.target.value))});

function formatStageReading(clone){
  if(view!=='workflow')return;
  const published=publishedDetail();
  clone.querySelectorAll('.yn-group').forEach(group=>{
    if(group.querySelector('input:not(:disabled)'))return;
    const selected=group.querySelector('input:checked');
    const answer=document.createElement('span');
    answer.className='answer-read';
    answer.textContent=selected?.value||'Pending';
    if(step===1&&selected?.value==='Yes'&&group.closest('.risk-check'))answer.classList.add('flagged');
    group.replaceWith(answer);
  });
  if(published){
    clone.querySelectorAll('.availability-row').forEach(row=>{
      if(row.querySelector('.answer-read')?.textContent==='Available')row.remove();
    });
    clone.querySelectorAll('p.hint').forEach(p=>{
      if(p.textContent==='Owner-published research · Read-only.')p.remove();
    });
    if(!current().done[step]){
      const status=clone.querySelector('.footer small');
      if(status)status.textContent='Stage incomplete';
    }
  }
  if(step===0){
    const date=clone.querySelector('.signal-input .readonly-value');
    if(date&&current().signalDate)date.textContent=date4(current().signalDate);
  }
  if(step===2){
    clone.querySelectorAll('.scrap-table').forEach(table=>{
      const headings=Array.from(table.querySelectorAll('thead th'),h=>h.textContent);
      table.querySelectorAll('thead th').forEach(h=>h.scope='col');
      for(const tr of table.tBodies[0].rows){
        Array.from(tr.cells).forEach((cell,i)=>{cell.dataset.label=headings[i]||''});
      }
    });
    if(published){
      // Each heading already appears on the disclosure above the record.
      clone.querySelectorAll('.research-disclosure .disclosure-content > h3:first-child').forEach(h=>h.remove());
      const assumptions=clone.querySelector('[data-disclosure-key$=":assumptions"]');
      assumptions?.querySelectorAll('.note').forEach(note=>{
        if(note.textContent.startsWith('The base estimate sets fair value'))note.remove();
      });
      const instructions=clone.querySelector('[data-disclosure-key$=":scrap"] .scrap-divider + h3 + .hint');
      if(instructions?.textContent.startsWith('Use ₹ crore'))instructions.textContent='All amounts are in ₹ crore.';
    }
  }

}
function mountReadClone(rv,clone){if(publishedDetail()){
  clone.querySelectorAll('p,.hint,small').forEach(el=>{
    if(el.childElementCount)return;
    const t=el.textContent.trim();
    if(/^(Enter or update|Select Available|Enter the KPI|Enter values to display|Market cap updates from|Open each catalyst|Use Add or Edit|Use Edit or Add|Add KPIs below|Complete required fields)/i.test(t))el.remove();
    else if(t==='Current price')el.textContent='Recorded price';
    else if(t==='Relative to CMP')el.textContent='Relative to the recorded price';
    else if(t==='Latest available close')el.textContent=current()?.asOf?date4(current().asOf):'Price date pending';
  });
}
researchDisclosures(clone);enhanceRead31(clone);formatStageReading(clone);addStageSummary41(clone);
 if(view==='workflow')stagePolish(clone,current());
 if(view==='macro')dateMacroReview(clone,canManage()?state.macro:publicData?.macro||{});
 rv.replaceChildren(...clone.childNodes);watchTrend();}
$('readview').addEventListener('toggle',e=>{let d=e.target;if(d.matches?.('details[data-disclosure-key]')&&d.isConnected)disclosureOpen.set(d.dataset.disclosureKey,d.open);},true);
function readOnlyMirror(){trendObserver?.disconnect();let main=$('main'),rv=$('readview');if(editing)return;if(view==='swing'||view==='watchlist'||view==='public'||view==='overview'){main.hidden=false;rv.hidden=true;rv.replaceChildren();return;}main.hidden=true;rv.hidden=false;let clone=main.cloneNode(true);clone.hidden=false;clone.querySelector('#elapsed')?.setAttribute('data-age41','');let previousOpen=new Map([...rv.querySelectorAll('.timeline-panel')].map(p=>[p.dataset.company+'|'+p.dataset.panel,p.open]));clone.querySelectorAll('.timeline-panel').forEach(p=>{let k=p.dataset.company+'|'+p.dataset.panel;if(previousOpen.has(k))p.open=previousOpen.get(k);});
  // cloneNode keeps current input values in current Chromium; explicitly copy them for other browsers.
  let originals=[...main.querySelectorAll('input,select,textarea')],copies=[...clone.querySelectorAll('input,select,textarea')];copies.forEach((el,i)=>{let src=originals[i];if(!src)return;if(el.type==='radio'||el.type==='checkbox'){el.checked=src.checked;el.disabled=!el.hasAttribute('data-availability');if(el.hasAttribute('data-availability'))el.name='visible_'+src.name;else el.removeAttribute('name');el.removeAttribute('data-key');el.removeAttribute('data-array');return;}let text=src.tagName==='SELECT'?(src.selectedOptions[0]?.textContent||''):src.value;let span=document.createElement('span');span.className='readonly-value'+(!src.value?' is-empty':'');span.textContent=src.value?(src.dataset.key==='cap'?fmt(num(src.value),0):text):'—';if(src.dataset.key==='cap'&&src.value)span.title='Unrounded market cap: '+src.value+' crore';el.replaceWith(span);});
  if(view==='workflow'&&step===5){let group=clone.querySelector('.guidance-group');if(group)group.outerHTML=guidanceReadTable(current().monitors.filter(r=>r.type==='Management guidance'));}
  if(publishedDetail()){
   clone.querySelectorAll('[data-monitor-draft]').forEach(el=>{let msg=document.createElement('p');msg.className='muted';msg.textContent='No published records.';el.replaceWith(msg);});
   clone.querySelectorAll('input').forEach(el=>{el.disabled=true;el.removeAttribute('data-availability');el.removeAttribute('name');});
   clone.querySelectorAll('button').forEach(b=>{if(!b.hasAttribute('data-prev')&&!b.hasAttribute('data-next'))b.remove();});
   let next=clone.querySelector('[data-next]');if(next)next.textContent=step===stages.length-1?'Back to published watchlist':'Next →';
   clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));clone.querySelectorAll('label[for]').forEach(el=>el.removeAttribute('for'));
   let banner=document.createElement('div');banner.className='stage-source';banner.innerHTML=publishedBanner()+'<span class="compact-source44">'+(previewSession?'Unpublished preview':'Published '+date4(publicData.publishedAt,true))+' · Read-only</span>';let back=document.createElement('button');back.dataset.view='public';back.textContent='← Published watchlist';banner.append(back);clone.querySelector('.hero')?.after(banner);
   clone.querySelectorAll('.hint').forEach(el=>{if(/Changes are applied when saved|Open each catalyst and select|Select Yes to use|No KPIs added|Enter the valuation method used/.test(el.textContent))el.textContent='Owner-published research · Read-only.';});
   mountReadClone(rv,clone);return;
 }
 if(view==='macro'&&(accessMode==='guest'||previewSession)){let noteField=[...clone.querySelectorAll('.field')].find(x=>x.querySelector('label')?.textContent==='Notes / source context');noteField?.remove();let hint=clone.querySelector('.macro-tracker > .hint');if(hint)hint.textContent='Published by the owner · historical readings from oldest to latest.';clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));clone.querySelectorAll('label[for]').forEach(el=>el.removeAttribute('for'));mountReadClone(rv,clone);return;}
  clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));clone.querySelectorAll('label[for]').forEach(el=>el.removeAttribute('for'));
  if(view==='workflow'||view==='macro'){
    let bar=document.createElement('div');bar.className='readonly-bar';let txt=document.createElement('div');txt.innerHTML='<strong>Research overview</strong><small>Select Edit or Add to update your research.</small>';bar.append(txt);let progress=clone.querySelector('.progress')||clone.querySelector('.hero');progress?.after(bar);
    clone.querySelectorAll('[data-monitor-draft]').forEach(el=>{let name=el.dataset.monitorDraft,wrap=document.createElement('div');wrap.className='draft-empty';wrap.append(actionButton('+ Add '+(name==='Management guidance'?'guidance':name==='Major order wins'?'order':'record'),'add-monitor',{type:name}));el.replaceWith(wrap);});
    clone.querySelectorAll('button[data-add],button[data-monitor-type]').forEach(b=>{let next=actionButton(b.textContent,b.dataset.add?'add-array':'add-monitor',b.dataset.add?{array:b.dataset.add}:{type:b.dataset.monitorType});next.className=b.className;b.replaceWith(next);});
    let nextStage=clone.querySelector('button[data-next]');if(nextStage)nextStage.textContent=step===stages.length-1?'View watchlist':'Next →';clone.querySelectorAll('button[data-remove]').forEach(b=>{let next=actionButton('Edit','edit-record',{array:b.dataset.remove,index:b.dataset.index});next.className='edit-record';b.replaceWith(next);});
    // Edit individual fixed-field cards, not the entire stage. Array records have their own Edit and Add buttons.
    [...clone.children].filter(el=>el.matches('.card')).forEach((el,i)=>{
      if(el.querySelector('button[data-read-action="add-array"],button[data-read-action="add-monitor"],button[data-read-action="edit-record"]')||el.querySelector('.timeline-panels'))return;
      const src=[...main.children].filter(x=>x.matches('.card'))[i];if(!src?.querySelector('[data-key]'))return;
      el.classList.add('has-section-action');let a=document.createElement('div');a.className='section-action';a.append(actionButton('Edit','edit-section',{section:String(i)}));el.prepend(a);
    });


  }else{let form=clone.querySelector('form');if(form){let holder=document.createElement('div');holder.className='card';holder.append(actionButton(view==='edit'?'Edit company':'Start new company','edit'));form.replaceWith(holder);}}
  mountReadClone(rv,clone);}
function scopeEditor(){let root=$('main');root.querySelectorAll('.scope-hidden,.scope-path,.scope-target').forEach(e=>e.classList.remove('scope-hidden','scope-path','scope-target'));if(!editScope||!['workflow','macro'].includes(view))return;let target=null;if(editScope.guidance){target=root.querySelector('.guidance-group');}else if(editScope.array){let b=[...root.querySelectorAll('button[data-remove]')].find(e=>e.dataset.remove===editScope.array&&e.dataset.index===String(editScope.index));target=b?.closest('.record');}else if(editScope.section!=null){target=[...root.children].filter(e=>e.matches('.card'))[Number(editScope.section)];}else if(editScope.market){target=root.querySelector('.market-editor');}else if(editScope.cycle){target=root.querySelector('.cycle-editor');}else if(editScope.review){target=root.querySelector('.recovery-editor43');}if(!target){root.classList.add('scope-hidden');return;}root.classList.remove('scope-hidden');target.classList.add('scope-target');for(let el=target;el!==root;el=el.parentElement){if(el.tagName==='DETAILS')el.open=true;for(let sib of el.parentElement.children){if(sib!==el)sib.classList.add('scope-hidden');}if(el!==target)el.classList.add('scope-path');}let panel=target.closest('details');if(panel)panel.open=true;}
function render(){document.body.classList.toggle('swing-view',view==='swing');renderBase();if(editing)scopeEditor();else{readOnlyMirror();queueMarketRefresh();}syncMobileStage();enhance31();updateView4();Swing.navigation();}
let editReturn=null;
function editorAnchor(button){if(!button)return null;let card=button.closest('.record,.card,.timeline-panel,.market-info')||button;let details=button.closest('[data-disclosure-key]');return {view,step,scroll:window.scrollY,top:card.getBoundingClientRect().top,action:{...button.dataset},disclosure:details?.dataset.disclosureKey||'',cardIndex:[...$('readview').children].indexOf(button.closest('.card'))};}
function restoreEditorPosition(anchor){if(!anchor||anchor.view!==view||anchor.step!==step)return;let rv=view==='overview'?$('main'):$('readview');let button=[...rv.querySelectorAll('button[data-read-action]')].find(b=>Object.entries(anchor.action).every(([k,v])=>b.dataset[k]===v));let target=button?.closest('.record,.card,.timeline-panel,.market-info')||[...rv.querySelectorAll('[data-disclosure-key]')].find(d=>d.dataset.disclosureKey===anchor.disclosure)||rv.children[anchor.cardIndex];if(target){let y=window.scrollY+target.getBoundingClientRect().top-anchor.top;window.scrollTo({top:Math.max(0,y),behavior:'instant'});button?.focus({preventScroll:true});}else window.scrollTo({top:anchor.scroll,behavior:'instant'});}
function syncEditorViewport(){let d=$('editor');if(!d.open)return;let v=window.visualViewport;d.style.setProperty('--editor-vh',(v?.height||window.innerHeight)+'px');d.style.setProperty('--editor-vw',(v?.width||window.innerWidth)+'px');d.style.setProperty('--editor-vtop',(v?.offsetTop||0)+'px');d.style.setProperty('--editor-vleft',(v?.offsetLeft||0)+'px');}
window.visualViewport?.addEventListener('resize',syncEditorViewport);window.visualViewport?.addEventListener('scroll',syncEditorViewport);window.addEventListener('resize',syncEditorViewport);
function openEditor(opts={}){if(!canManage()||publishedDetail()||editing||view==='public'||(view==='macro'&&accessMode!=='owner'))return;if(opts.market&&(!current()||!(view==='overview'||(view==='workflow'&&[0,2].includes(step)))))return;if(opts.cycle&&(!current()||view!=='workflow'||step!==6))return;if(opts.review&&(!current()||!(view==='overview'||(view==='workflow'&&step===1))))return;let root=$('main'),rv=$('readview');editReturn=editorAnchor(opts.trigger);editOrigin=opts.origin||{view,step};editSnapshot=JSON.stringify(state);captureTimelinePanels();editing=true;let s=current();if(view==='workflow'&&s){if(opts.guidance&&!s.monitors.some(r=>r.type==='Management guidance'))s.monitors.push({...monitorRow(),type:'Management guidance'});if(opts.array){let k=opts.array;if(['kpis','monitors','commodities','catalysts'].includes(k)){s[k].push(k==='kpis'?kpiRow():k==='monitors'?monitorRow():k==='commodities'?commodityRow():{name:'',filingDate:'',confidence:'Unknown',notes:'',confirm:''});opts.focusArray=k;opts.focusIndex=s[k].length-1;}}if(opts.type){s.monitors.push({...monitorRow(),type:opts.type});opts.focusArray='monitors';opts.focusIndex=s.monitors.length-1;let set=timelineOpen.get(s.id)||new Set();set.add(opts.type);timelineOpen.set(s.id,set);}}
  let opens=s?timelineOpen.get(s.id):null;if(opens)root.querySelectorAll('.timeline-panel').forEach(p=>p.open=opens.has(p.dataset.panel));editScope=opts.guidance?{guidance:true}:opts.focusArray!=null?{array:opts.focusArray,index:opts.focusIndex}:opts.section!=null?{section:opts.section}:opts.market?{market:true}:opts.cycle?{cycle:true}:opts.review?{review:true}:null;$('editorBody').append(root);root.hidden=false;renderBase();scopeEditor();let target=root.querySelector('.scope-target'),title=editScope?.market?'Update closing data':editScope?.cycle?'Stock Cycle Assessment':editScope?.review?'Recovery assessment':view==='macro'?'Edit macroeconomic history':view==='workflow'?(target?.closest('[data-panel]')?.dataset.panel||target?.querySelector('h3')?.textContent||(step===0&&editScope?.section==='0'?'Screening':editScope?.array==='commodities'?'Relevant macro/economic activity for this company':stages[step][1])):view==='edit'?'Edit company details':'New company';$('editorTitle').textContent=title;$('editorTitle').nextElementSibling.textContent=cloud4.connected()?'Apply changes to save an encrypted copy to GitHub.':'Apply changes to keep them in this session.';$('editorFoot').hidden=false; $('editorSave').textContent=['intro','edit'].includes(view)?'Apply company details':'Apply changes';$('editor').showModal();syncEditorViewport();$('editorBody').scrollTop=0;$('editor').scrollTop=0;$('save').textContent='Editing draft';
  if(editScope?.market)$('marketPrice')?.focus({preventScroll:true});
  if(editScope?.cycle)root.querySelector('[data-cycle-choice]')?.focus({preventScroll:true});
  if(editScope?.review)$('recoveryDraft43')?.focus({preventScroll:true});
  if(opts.focusArray!=null){let controls=[...root.querySelectorAll('[data-array]')],target=controls.find(el=>el.dataset.array===opts.focusArray&&el.dataset.index===String(opts.focusIndex));let rec=target?.closest('.record');if(rec){let panel=rec.closest('details');if(panel)panel.open=true;rec.scrollIntoView({block:'start'});if(!matchMedia('(max-width:700px)').matches)target.focus({preventScroll:true});}}
}
function finishEditor(commit){if(!editing)return;
  if(commit&&view==='macro'){try{validateMacroDates(state.macro)}catch(e){toast(e.message);$('editorTitle').textContent=e.message;return}}
  if(commit&&editScope?.market&&!applyMarketDraft())return;
  if(commit&&editScope?.cycle&&!applyCycleDraft())return;
  if(commit&&editScope?.review){
    const field=$('recoveryDraft43');
    if(!field||!canManage()||publishedDetail()||!current())return;
    current().recoveryAssessment=field.value.trim();
  }
  if(commit&&view==='workflow'&&step===3&&editScope?.array==='kpis'&&current())chosenIndicators.set(trendKey(),Number(editScope.index));let origin=editOrigin,anchor=editReturn;editReturn=null;captureTimelinePanels();if(!commit){state=JSON.parse(editSnapshot);view=origin.view;step=origin.step;}editing=false;editSnapshot=null;editOrigin=null;editScope=null;$('editor').close();let root=$('main');root.classList.remove('scope-hidden');$('readview').before(root);root.hidden=false;save();render();restoreEditorPosition(anchor);if(commit)toast(accessMode==='owner'?(cloud4.connected()?(cloud4.busy()?'Changes applied. Check the cloud save status.':'Changes applied'):'Changes applied to owner session — export encrypted backup'):$('save').dataset.state==='saved'?'Changes saved locally':'Changes kept in memory — export a backup');}
$('editorClose').onclick=()=>finishEditor(false);$('editorCancel').onclick=()=>finishEditor(false);$('editorSave').onclick=()=>{if(['intro','edit'].includes(view)){ $('profile')?.requestSubmit();return;}let invalid=[...$('main').querySelectorAll('input,select,textarea')].find(el=>!el.disabled&&!el.closest('[hidden],.scope-hidden')&&!el.checkValidity());if(invalid){let panel=invalid.closest('details');if(panel)panel.open=true;invalid.reportValidity();return;}finishEditor(true);};$('editor').addEventListener('cancel',e=>{e.preventDefault();finishEditor(false);});
$('main').addEventListener('submit',e=>{if(editing&&e.target.id==='profile'&&view==='workflow')finishEditor(true);});
$('readview').addEventListener('change',e=>{let el=e.target,s=current();if(!canManage()||publishedDetail()||editing||!s||view!=='workflow'||!stageMonitorNames[step]||!el.dataset.availability||!el.checked)return;s.catalystAvailability??={};s.catalystAvailability[el.dataset.availability]=el.value;save();render();});
$('readview').addEventListener('click',e=>{let b=e.target.closest('button[data-read-action]');if(!b)return;e.preventDefault();e.stopPropagation();let a=b.dataset.readAction;
  if(a==='edit-market'){openEditor({trigger:b,market:true});return}
  if(a==='edit-cycle'){openEditor({trigger:b,cycle:true});return}
  if(a==='cycle-evidence'){
    if(!canManage()||publishedDetail()||editing)return;
    goto(1);
    const source=$('readview').querySelector('[data-read-action="edit-review"]');
    if(source){source.scrollIntoView({block:'center'});openEditor({trigger:source,review:true})}
    return;
  }
  if(a==='edit-guidance')openEditor({trigger:b,guidance:true});else if(a==='add-array')openEditor({trigger:b,array:b.dataset.array});else if(a==='add-monitor')openEditor({trigger:b,type:b.dataset.type});else if(a==='edit-record')openEditor({trigger:b,focusArray:b.dataset.array,focusIndex:b.dataset.index});else if(a==='edit-section')openEditor({trigger:b,section:b.dataset.section});else if(a==='edit-review')openEditor({trigger:b,review:true});else openEditor({trigger:b});});

document.addEventListener('click',e=>{let b=e.target.closest('[data-market-refresh]');if(b&&!editing){e.preventDefault();refreshMarketData(true);}});
window.addEventListener('focus',queueMarketRefresh);
document.addEventListener('visibilitychange',queueMarketRefresh);
window.addEventListener('online',()=>{
  if(marketProblem)marketLastAttempt=0;
  queueMarketRefresh();
});
let toastTimer;function toast(msg){let el=$('productToast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
$('help').onclick=()=>$('helpDialog').showModal();$('helpClose').onclick=$('helpDone').onclick=()=>$('helpDialog').close();
$('main').addEventListener('input',e=>{if(e.target.id==='publicQuery'){publicQuery=e.target.value;filterPublic();}if(e.target.id==='watchQuery'){watchQuery=e.target.value;filterWatch();}});$('main').addEventListener('change',e=>{if(e.target.id==='publicSector')chooseSector(e.target.value);if(e.target.id==='watchFilter'){watchFilter=e.target.value;filterWatch();}});$('main').addEventListener('click',async e=>{if(canManage()&&e.target.id==='emptyImport')$('file').click();});
$('previewExit').onclick=closeGuestPreview;$('previewExport').onclick=exportGuestPreview;
$('watch').onclick=()=>viewTo(accessMode==='guest'?'public':'watchlist');$('publish').onclick=publishGuestData;$('new').onclick=()=>viewTo('intro');$('theme').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';save();document.body.classList.toggle('dark',state.theme==='dark')};$('backup').onclick=exportOwner;$('import').onclick=()=>{if(canManage())$('file').click()};$('file').onchange=async e=>{if(!canManage()){e.target.value='';return;}let file=e.target.files[0];if(!file)return;try{let x=JSON.parse(await file.text());if(x?.format===VAULT_FORMAT){if(accessMode!=='owner')throw Error('Encrypted owner backup requires owner sign-in');if(x.salt!==ownerSalt)throw Error('This backup uses different credentials. Sign out and open it using Manual backup.');x=(await unlockWithKey(x,ownerKey,ownerUsername)).backup;}if(['panapetty.manual.v1','panapetty.swing.v2'].includes(x?.format)){
      await SwingData.importJournal(x);
    }else{
      const mark=research4(),incoming=validatedLibrary({...x,macro:x.macro??state.macro});
      const cycles=incoming.stocks.flatMap(s=>s.swing?.cycles||[]);
      const count=cycles.reduce((n,c)=>n+c.trades.length,0);
      if(confirm('Replace your current library with '+incoming.stocks.length+' companies, '+cycles.length+' swing cycles and '+count+' trades? An encrypted recovery copy will be kept first.'+(cloud4.connected()?' This also replaces the private cloud copy.':''))){
        await SwingData.encryptedCopy(state,'before-import',true);
        if(!canManage()||mark!==research4())throw Error('The library changed during import. Please review again.');
        state=incoming;save();viewTo('watchlist');
      }
    }}catch(err){alert('Import failed: '+err.message);}e.target.value='';};
setInterval(refreshReading41,60000);
window.addEventListener('focus',refreshReading41);

const syncHeaderHeight=()=>document.documentElement.style.setProperty('--header-height',Math.ceil(document.querySelector('.header').getBoundingClientRect().height)+'px');
syncHeaderHeight();if('ResizeObserver' in window)new ResizeObserver(syncHeaderHeight).observe(document.querySelector('.header'));else window.addEventListener('resize',syncHeaderHeight);


// Client-side encrypted owner vault. No password, key or decrypted owner library is persisted.
const VAULT_FORMAT='panapetty-vftc-encrypted-v1',VAULT_ROUNDS=600000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
function b64(bytes){let out='';for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(out);}
function unb64(value){if(typeof value!=='string')throw Error('Invalid encrypted backup');const raw=atob(value),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes;}
function secureCrypto(){if(!globalThis.crypto?.subtle)throw Error('Encryption requires HTTPS or localhost. Open the GitHub Pages website.');return crypto;}
async function deriveOwnerKey(password,salt){let c=secureCrypto();let base=await c.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return c.subtle.deriveKey({name:'PBKDF2',salt,iterations:VAULT_ROUNDS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
function validateVault(v){if(!v||v.format!==VAULT_FORMAT||v.iterations!==VAULT_ROUNDS)throw Error('backup.json is not an encrypted Panapetty backup. Use Prepare encrypted owner backup first.');let salt=unb64(v.salt),iv=unb64(v.iv),cipher=unb64(v.ciphertext);if(salt.length!==16||iv.length!==12||cipher.length<16)throw Error('Invalid encrypted backup');return {salt,iv,cipher};}
async function makeVault(backup,username,key,salt){let c=secureCrypto(),iv=c.getRandomValues(new Uint8Array(12));let encrypted=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(VAULT_FORMAT)},key,enc.encode(JSON.stringify({username,backup})));return {format:VAULT_FORMAT,iterations:VAULT_ROUNDS,salt,iv:b64(iv),ciphertext:b64(new Uint8Array(encrypted))};}
async function unlockWithKey(v,key,username){let {iv,cipher}=validateVault(v),payload;try{let clear=await secureCrypto().subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(VAULT_FORMAT)},key,cipher);payload=JSON.parse(dec.decode(clear));}catch{throw Error('Incorrect username or password, or damaged backup.');}if(payload.username!==username)throw Error('Incorrect username or password, or damaged backup.');validatedLibrary(payload.backup);return payload;}
function message(text='',ok=false){$('access-message').textContent=text;$('access-message').classList.toggle('ok',ok);}
function setBusy(v){accessBusy=v;for(let id of ['modeCloud','modeManual','cloudToken','cloudSeed','manualVault','owner-submit','guest-enter','setup-open','setup-submit','setup-back','ownerClose4'])$(id).disabled=v;}
// One-time owner correction for the two inactive Stage 5 entries reported together.
// Match the saved company and order locally without putting the private order title in the page.
// Only an exact, unambiguous pair is eligible. A future entry can reuse the same title.
async function correctEventPair(library){
  const stocks=library.stocks.filter(s=>s.ticker==='PIIND');
  if(stocks.length!==1)return false;
  const stock=stocks[0];
  if(stock.correctedEventPair43||availability(stock,'Major order wins')!=='Not Available'||
     availability(stock,'Promoter Action')!=='Not Available')return false;
  const entries=eventRecords31(stock);
  const actions=entries.filter(e=>e.type==='Promoter Action'&&!e.date&&e.title==='Promoter Action');
  if(actions.length!==1)return false;
  const orders=[];
  for(const e of entries){
    if(e.type!=='Major order wins'||e.date||filled(stock.monitors[e.index].orderDate))continue;
    const identity=JSON.stringify([stock.ticker,String(stock.company).trim(),String(e.title).trim()]);
    const digest=await secureCrypto().subtle.digest('SHA-256',enc.encode(identity));
    if(b64(new Uint8Array(digest))==='k8MUJRM+QIm4RgYBgsgxo6k8rPOYcNLIaJdDE2rkkbg=')orders.push(e.index);
  }
  if(orders.length!==1)return false;
  stock.monitors=stock.monitors.filter((_,i)=>i!==orders[0]&&i!==actions[0].index);
  stock.correctedEventPair43=true;
  return true;
}
async function enterOwnerLibrary(library){
  // Compare against the unlocked snapshot so the normal encrypted save handles the correction.
  const baseline=research4(library);
  const corrected=await correctEventPair(library);
  enterWorkspace('owner',library,baseline);
  if(corrected)toast('Removed two incorrect P I Industries events.'+(cloud4.connected()?'':' Export an encrypted backup to keep this change.'));
}
function enterWorkspace(mode,library,baseline){resetMarketSession();if($('ownerDialog4').open)$('ownerDialog4').close();accessMode=mode;state=mode==='guest'?emptyLibrary():library;view=mode==='guest'?'public':current()&&SwingData.vftc(current())?'overview':'watchlist';step=current()?.step||0;$('access-gate').hidden=true;document.documentElement.classList.remove('access-locked');$('session-mode').textContent=mode==='owner'?'OWNER':'PUBLIC VIEW';$('publish').hidden=mode!=='owner';$('backup').textContent=mode==='owner'?'Export encrypted backup':'Backup';$('logout').textContent=mode==='owner'?'Sign out':'Home';$('owner-pass').value='';$('setup-pass').value='';$('setup-confirm').value='';ownerBaseline=mode==='owner'?baseline:'';render();save();syncHeaderHeight();focusView4();}
$('owner-login').addEventListener('submit',async e=>{e.preventDefault();if(accessBusy)return;let username=$('owner-user').value.trim(),password=$('owner-pass').value;if(!username||!password){message('Enter username and password.');return;}setBusy(true);message('Unlocking your research backup…',true);try{secureCrypto();
if(cloud4.privateMode()){
  const result=await cloud4.login(username,password);
  ownerKey=result.key;ownerSalt=result.salt;ownerUsername=username;
  await enterOwnerLibrary(result.library);message();return;
}
const file=$('manualVault').files?.[0];
if(!file)throw Error('Choose your encrypted backup file.');
const v=JSON.parse(await file.text()),{salt}=validateVault(v);
let key=await deriveOwnerKey(password,salt),payload=await unlockWithKey(v,key,username);ownerKey=key;ownerSalt=v.salt;ownerUsername=username;await enterOwnerLibrary(validatedLibrary(payload.backup));message();}catch(err){if(accessMode!=='owner'&&cloud4.connected())cloud4.end();message(err.message||'Unable to unlock backup.');$('owner-pass').value='';}finally{password='';setBusy(false);}});

$('setup-open').onclick=()=>{$('access-login').hidden=true;$('access-setup').hidden=false;message();$('setup-file').focus();};$('setup-back').onclick=()=>{$('access-setup').hidden=true;$('access-login').hidden=false;message();$('owner-user').focus();};
$('setup-form').addEventListener('submit',async e=>{e.preventDefault();if(accessBusy)return;let username=$('setup-user').value.trim(),password=$('setup-pass').value;let f=$('setup-file').files[0];if(!f||!username||password.length<16||password!==$('setup-confirm').value){message('Choose a file and username, and matching passwords of at least 16 characters.');return;}setBusy(true);message('Encrypting backup locally…',true);try{let backup=JSON.parse(await f.text());validatedLibrary(backup);let salt=secureCrypto().getRandomValues(new Uint8Array(16)),key=await deriveOwnerKey(password,salt),v=await makeVault(backup,username,key,b64(salt));download('backup.json',JSON.stringify(v,null,2),'application/json');$('owner-user').value=username;$('setup-form').reset();message('Encrypted backup.json download requested. Choose it under Manual backup or use it to start a private cloud backup.',true);}catch(err){message(err.message||'Unable to encrypt backup.');}finally{password='';setBusy(false);}});
/* Sign-out protection compares research data. The selected stage and theme are navigation preferences. */
let downloaded4='',confirmed4='',checking4=false;
// The token never leaves this closure except in a request header to the fixed GitHub API.
const cloud4=(()=>{
  const name='Captainiq/Panapetty-Backups';
  const endpoint='https://api.github.com/repos/'+name;
  const trusted=()=>window.top===window.self&&location.origin==='https://captainiq.github.io'&&/^\/Company_Analysis\/(index\.html)?$/.test(location.pathname);
  const maxBytes=10*1024*1024;
  let active=null,privateMode=false;
  function mode(privateChoice){
    if(accessBusy)return;
    privateMode=privateChoice&&trusted();
    $('vaultModes').hidden=!trusted();
    $('modeCloud').setAttribute('aria-pressed',String(privateMode));
    $('modeManual').setAttribute('aria-pressed',String(!privateMode));
    $('cloudEntry').hidden=!privateMode;
    $('manualFile').hidden=$('manualLead').hidden=$('setup-open').hidden=$('manualNote').hidden=privateMode;
    $('cloudToken').value=$('cloudSeed').value=$('manualVault').value='';
    $('owner-submit').textContent=privateMode?'Unlock and enable autosave':'Unlock manual backup';
    message();
  }
  class SaveError extends Error{
    constructor(message,kind='stop'){super(message);this.kind=kind}
  }
  function failed(status){
    if(status===409||status===422||status===412)return new SaveError('The cloud file changed or GitHub rejected the update. Export your edits, then reopen the private copy.','conflict');
    if(status===401||status===403)return new SaveError('GitHub denied access. Check token expiry, repository selection and Contents read and write permission.');
    if(status===404)return new SaveError('Check access to Captainiq/Panapetty-Backups. Create it as a private repository with a README.');
    if(status>=500||status===429)return new SaveError('GitHub is temporarily unavailable.','retry');
    return new SaveError('GitHub could not confirm the backup. Check the repository and token.');
  }
  function checkVault(v){
    if(!v||Object.keys(v).sort().join(',')!=='ciphertext,format,iterations,iv,salt')throw new SaveError('Expected an encrypted Panapetty backup.');
    validateVault(v);
    if(JSON.stringify(v).length>maxBytes)throw new SaveError('The backup exceeds the 10 MiB autosave limit. Use Export backup.');
    return v;
  }
  const same=(a,b)=>a&&b&&['format','iterations','iv','salt','ciphertext'].every(k=>a[k]===b[k]);
  function repository(secret){
    if(!trusted()||!/^github_pat_[a-zA-Z0-9_]{25,240}$/.test(secret))throw new SaveError('Enter a fine-grained GitHub token restricted to Panapetty-Backups.');
    let id,branch;
    async function request(path,body,blob=false){
      if(!secret||!trusted())throw new SaveError('Cloud session ended. Sign in again.');
      const headers={Accept:blob?'application/vnd.github.raw+json':'application/vnd.github+json',Authorization:'Bearer '+secret};
      if(body)headers['Content-Type']='application/json';
      let response;
      try{
        response=await fetch(endpoint+path,{method:body?'PUT':'GET',headers,body:body?JSON.stringify(body):undefined,
          credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(blob||body?60000:20000)});
      }catch{throw new SaveError('Connection interrupted. Keep this tab open.','retry')}
      if(path.startsWith('/git/trees/')&&(response.status===409||response.status===404))
        return null;
      if(blob&&response.status===404)throw new SaveError('GitHub could not find the selected file revision. Try again.','retry');
      if(body&&unborn&&!response.ok&&[404,409,422].includes(response.status))throw new SaveError('GitHub could not create the first commit. Add a README to the empty private repository and sign in again.','conflict');
      if(!response.ok)throw failed(response.status);
      if(blob){
        try{
          const bytes=new Uint8Array(await response.arrayBuffer());
          // Some API clients supply GitHub's JSON representation even for a raw request.
          if(bytes.length&&bytes[0]===123&&response.headers.get('content-type')?.includes('json')){
            const result=JSON.parse(dec.decode(bytes));
            if(result?.encoding==='base64'&&result.sha===path.split('/').pop()&&typeof result.content==='string')
              return unb64(result.content);
          }
          return bytes;
        }catch{throw new SaveError('The file download was interrupted or unreadable. Try again.','retry')}
      }
      try{return await response.json()}catch{throw new SaveError('GitHub returned an unreadable response.','retry')}
    }
    async function metadata(){
      const info=await request('');
      if(info.private!==true||info.visibility!=='private'||info.full_name?.toLowerCase()!==name.toLowerCase()||!Number.isSafeInteger(info.id)||info.archived||info.fork||info.disabled||!info.default_branch)
        throw new SaveError('Saving requires a private, active Captainiq/Panapetty-Backups repository. For safety, no data was sent.');
      if(id&&(id!==info.id||branch!==info.default_branch))throw new SaveError('The repository or its default branch changed. Export your edits and check the repository.','conflict');
      id=info.id;branch=info.default_branch;
    }
    // A Contents response can omit inline file data. Read the Git entry and
    // its immutable blob separately, including when the blob exceeds 1 MiB.
    let path='',unborn=false;
    const validId=sha=>typeof sha==='string'&&/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha);
    function locate(list){
      // The separate quote cache is not a candidate for the encrypted vault.
      list=list.filter(f=>f.path!=='market/quotes.json');
      const roots=list.filter(f=>/^backup\.json$/i.test(f.path));
      if(roots.length>1)throw new SaveError('More than one backup.json was found with different capitalization. Keep one at the top level of the private repository.');
      const root=roots[0];
      if(!root){
        if(list.some(f=>f.type==='blob'&&/\.json$/i.test(f.path)))
          throw new SaveError('There is a JSON file in the repository but no top-level backup.json. Check its name and location before starting a new backup.');
        return {path:'backup.json'};
      }
      if(root.type!=='tree')return {file:root,path:root.path};
      const nested=list.filter(f=>/^backup\.json\/backup\.json$/i.test(f.path));
      if(nested.length===1)return {file:nested[0],path:nested[0].path};
      if(nested.length||list.some(f=>f.type==='blob'&&/\.json$/i.test(f.path)))
        throw new SaveError('backup.json is a folder. Place your encrypted file at backup.json/backup.json or move it to the top level as backup.json.');
      return {path:root.path+'/backup.json'};
    }
    async function read(first=false){
      await metadata();
      const tree=await request('/git/trees/'+encodeURIComponent(branch)+'?recursive=1');
      if(tree===null){
        if(!first)throw new SaveError('The private branch disappeared. Keep your local export and check GitHub.','conflict');
        const branches=await request('/branches?per_page=1');
        if(!Array.isArray(branches)||branches.length!==0)
          throw new SaveError('GitHub could not confirm that the default branch exists. Check the default branch and Contents permission before retrying.');
        unborn=true;path='backup.json';
        return null;
      }
      unborn=false;
      if(!Array.isArray(tree?.tree)||tree.truncated!==false)
        throw new SaveError('GitHub returned an incomplete file list. No backup was selected. Try again.','retry');
      const found=locate(tree.tree),file=found.file;
      if(path&&path!==found.path)throw new SaveError('The location of the private backup changed. Export your changes and sign in again.','conflict');
      path=found.path;
      if(!file){
        if(!first)throw new SaveError('The private file is missing. Export your edits before reopening the repository.','conflict');
        return null;
      }
      if(file.type!=='blob'||!['100644','100755'].includes(file.mode))
        throw new SaveError('The backup path is a folder, link or special entry. Use a regular encrypted JSON file.');
      if(!validId(file.sha)||!Number.isSafeInteger(file.size)||file.size<0)
        throw new SaveError('GitHub did not identify this file revision. No changes were made. Try again.','retry');
      if(file.size===0)throw new SaveError('The private backup is empty. Restore the last working encrypted version from GitHub history or upload a valid encrypted backup.json.');
      if(file.size>maxBytes)throw new SaveError('The private backup is '+(file.size/1048576).toFixed(2)+' MiB. The limit is 10 MiB. Keep the file and use a smaller encrypted export.');
      const bytes=await request('/git/blobs/'+file.sha,null,true);
      if(bytes.byteLength!==file.size)throw new SaveError('GitHub returned a different file size. Retry the download.','retry');
      const header=enc.encode('blob '+bytes.byteLength+'\0');
      const raw=new Uint8Array(header.length+bytes.byteLength);
      raw.set(header);raw.set(bytes,header.length);
      const digest=await secureCrypto().subtle.digest(file.sha.length===40?'SHA-1':'SHA-256',raw);
      const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
      if(hash!==file.sha)throw new SaveError('Downloaded bytes do not match the selected GitHub revision. Retry before editing.','retry');
      let text;
      try{text=dec.decode(bytes)}catch{throw new SaveError('The private file is not UTF-8 text. Use an encrypted Panapetty JSON export.')}
      if(text.startsWith('version https://git-lfs.github.com/spec/'))throw new SaveError('This file is a Git LFS pointer. Store the encrypted backup directly in GitHub.');
      try{return {vault:checkVault(JSON.parse(text)),sha:file.sha}}
      catch{throw new SaveError('The private file is not a valid encrypted Panapetty backup. Restore a working encrypted export from GitHub history. The file is unchanged.')}
    }
    async function write(vault,sha){
      checkVault(vault);
      await metadata();
      const body={branch,message:'Save encrypted Panapetty backup',content:b64(enc.encode(JSON.stringify(vault)))};
      if(sha)body.sha=sha;
      if(unborn)delete body.branch;
      const result=await request('/contents/'+path,body);
      const copy=await read();
      if(!same(copy.vault,vault)||copy.sha!==result?.content?.sha)
        throw new SaveError('The cloud copy could not be confirmed. Check again before leaving.','retry');
      return copy.sha;
    }
    // Read a fixed path with the existing private session. No symbols leave the browser.
    async function readQuotes(){
      await metadata();
      const bytes=await request('/contents/market/quotes.json?ref='+encodeURIComponent(branch),null,true);
      if(bytes.length>4*1024*1024)throw Error('Unexpected quote size');
      const data=JSON.parse(dec.decode(bytes));
      if(data?.schema!==1||data.scope!=='owner')throw Error('Expected owner quotes');
      return data;
    }
    return {read,readQuotes,write,location:()=>path,close(){secret=''}};
  }
  async function login(username,password){
    let repo,auth;
    const seed=$('cloudSeed').files?.[0];
    try{
      auth=$('cloudToken').value.trim();
      $('cloudToken').value='';
      repo=repository(auth);auth='';
      message('Checking the private repository…',true);
      const saved=await repo.read(true);
      if(saved&&seed)throw new SaveError('A private copy already exists. Clear the file selection and sign in first. Use Import only if you intend to replace it.');
      let vault=saved?.vault;
      if(!saved){
        if(!seed){
          $('cloudGuide').open=true;
          throw new SaveError('No private backup found. Select an encrypted file under Set up private GitHub saving.');
        }
        if(seed.size>maxBytes)throw new SaveError('Choose an encrypted backup under 10 MiB.');
        vault=checkVault(JSON.parse(await seed.text()));
      }
      const {salt}=validateVault(vault);
      const key=await deriveOwnerKey(password,salt);
      const {backup}=await unlockWithKey(vault,key,username);
      const library=validatedLibrary(backup);
      let sha=saved?.sha;
      if(!saved){
        if(!confirm('Start private autosave at '+repo.location()+' with the selected encrypted file ('+library.stocks.length+' companies)? Check that this is your latest copy.'))throw new SaveError('Setup cancelled. No backup was created.');
        message('Creating and verifying your private backup…',true);
        sha=await repo.write(vault,null);
      }
      active={repo,sha,job:null,pending:null,uncertain:null,error:null,attempt:0,timer:null,last:''};
      return {key,library,salt:vault.salt};
    }catch(error){
      repo?.close();
      if(error instanceof SaveError)throw error;
      throw new SaveError('Unable to unlock the encrypted backup. Check your Panapetty sign-in and starting file.');
    }finally{auth='';$('cloudToken').value=''}
  }
  function busy(){return !!(active&&(active.job||active.pending||active.uncertain||active.error))}
  function paint(){
    const c=active;
    const badge=$('cloudBadge'),bar=$('ownerBar4');
    const show=!!c&&accessMode==='owner'&&!previewSession;
    badge.hidden=!show;
    document.querySelector('.header').classList.toggle('cloud-on',show);
    $('cloudRetry').hidden=true;
    if(!show)return false;
    const level=c.error?'error':busy()||editing?'pending':'saved';
    badge.dataset.state=level;
    badge.textContent=c.error?'Autosave paused':busy()?'Saving encrypted copy…':editing?'Editing draft':c.last?'Cloud saved · '+c.last:'Private cloud ready';
    badge.title='Encrypted backup in '+name;
    $('save').dataset.state=level;
    $('save').textContent=badge.textContent;
    bar.hidden=editing||!c.error;
    bar.classList.remove('checked4');
    if(!bar.hidden){
      $('ownerState4').textContent='Autosave paused';
      $('ownerNext4').textContent=c.error.message+(c.timer?' Retrying automatically.':' Export a backup before leaving.');
      $('verify4').hidden=downloaded4!==research4()||confirmed4===research4();
      $('cloudRetry').hidden=c.error.kind==='conflict';
    }
    syncHeaderHeight();
    return true;
  }
  function queue(){
    const c=active;
    if(!c||accessMode!=='owner'||previewSession||editing)return;
    const mark=research4();
    if(mark===(c.job?.mark??ownerBaseline)&&!c.uncertain&&!c.error){
      c.pending=null;
      clearTimeout(c.timer);c.timer=null;
    }else if(mark!==c.pending?.mark){
      c.pending={mark,snapshot:JSON.stringify({...state,version:6})};
      if(!c.job&&!c.error)schedule(c,1000);
    }
    paint();
  }
  function schedule(c,delay){
    clearTimeout(c.timer);
    c.timer=setTimeout(()=>flush(c),delay);
  }
  function acknowledge(c,sha,mark){
    c.sha=sha;
    c.uncertain=null;
    ownerBaseline=mark;
    c.last=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata',hour12:false})+' IST';
  }
  async function flush(c){
    if(!c||c!==active||c.job||!c.pending||c.error?.kind==='conflict')return;
    clearTimeout(c.timer);c.timer=null;
    const job=c.job=c.pending;c.pending=null;
    c.error=null;paint();
    try{
      // A dropped reply can mean the previous write succeeded. Check it before retrying.
      if(c.uncertain){
        const remote=await c.repo.read();
        if(same(remote.vault,c.uncertain.vault))acknowledge(c,remote.sha,c.uncertain.mark);
        else if(remote.sha!==c.sha)throw failed(409);
        else c.uncertain=null;
      }
      if(job.mark!==ownerBaseline){
        const vault=await makeVault(JSON.parse(job.snapshot),ownerUsername,ownerKey,ownerSalt);
        if(c!==active)return;
        c.uncertain={vault,mark:job.mark};
        const sha=await c.repo.write(vault,c.sha);
        if(c!==active)return;
        acknowledge(c,sha,job.mark);
      }
      c.attempt=0;
    }catch(err){
      if(c!==active)return;
      c.pending=c.pending||job;
      c.error=err instanceof SaveError?err:new SaveError('Encryption or verification failed.');
      if(c.error.kind==='retry'&&c.attempt<3)schedule(c,[5000,15000,30000][c.attempt++]);
    }finally{
      c.job=null;
      if(c===active){
        if(!c.error&&c.pending)schedule(c,200);
        paint();
      }
    }
  }
  function retry(){
    if(!active?.error||active.job||active.error.kind==='conflict')return;
    active.attempt=0;flush(active);
  }
  function end(){
    resetMarketSession();
    if(active){clearTimeout(active.timer);active.repo.close();active=null}
    $('cloudToken').value=$('cloudSeed').value=$('manualVault').value='';
    paint();
  }
  $('modeManual').onclick=()=>mode(false);
  $('modeCloud').onclick=()=>mode(true);
  $('cloudRetry').onclick=retry;
  window.addEventListener('online',()=>{if(active?.error?.kind==='retry')retry()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active?.pending&&!active.error)flush(active);
  });
  window.addEventListener('pagehide',e=>{if(e.persisted&&active)end()});
  window.addEventListener('pageshow',e=>{if(e.persisted&&accessMode==='owner')location.reload()});
  mode(true);
  return {login,privateMode:()=>privateMode,connected:()=>!!active,paint,queue,busy,end,
    async readQuotes(){
      if(!active||!canManage()||publishedDetail())throw Error('Owner sign-in required');
      return active.repo.readQuotes();
    },
    leaving(){
      if(active?.job){toast('Please wait for the cloud save to finish.');return false}
      if(active?.pending&&!active.error){flush(active);toast('Saving before sign-out. Sign out once the save is confirmed.');return false}
      return true;
    }};
})();

function research4(library=state){
  const stocks=library.stocks.map(({step,done,...research})=>research);
  return JSON.stringify({stocks,macro:library.macro,swingSettings:library.swingSettings,swingVersion:library.swingVersion});
}
function ownerDirty(){
  if(accessMode==='owner'&&cloud4.busy())return true;
  return accessMode==='owner'&&(editing||research4()!==ownerBaseline&&research4()!==confirmed4);
}
function ownerStatus4(){
  if(cloud4.paint())return;
  const bar=$('ownerBar4');
  if(accessMode!=='owner'||previewSession||editing){bar.hidden=true;return}
  const currentKey=research4(),changed=currentKey!==ownerBaseline,verified=currentKey===confirmed4,requested=currentKey===downloaded4;
  bar.hidden=!changed;
  bar.classList.toggle('checked4',verified);
  $('verify4').hidden=!requested||verified;
  $('ownerState4').textContent=verified?'Local backup verified':requested?'Download requested':state.swingVersion?'Manual backup mode':'Edits in this session only';
  $('ownerNext4').textContent=verified?'Keep this encrypted file private. Select it next time you sign in manually.':requested?'Check the downloaded file before leaving.':'Export before closing.';
  $('save').textContent=!changed?'Local backup loaded':verified?'Local backup verified':requested?'Check download':'Backup needed';
  $('save').dataset.state=changed&&!verified?'pending':'saved';
  $('save').title=changed?$('ownerNext4').textContent:'No outstanding research edits.';
  syncHeaderHeight();
}
async function exportOwner(){
  if(!ownerKey||editing||previewSession||checking4||accessMode!=='owner')return;
  const button=$('backup');
  button.disabled=$('export4').disabled=true;
  try{
    const snapshot=JSON.stringify(state),fingerprint=research4(),key=ownerKey;
    const v=await makeVault({...JSON.parse(snapshot),version:6},ownerUsername,key,ownerSalt);
    if(key!==ownerKey)return;
    download('backup.json',JSON.stringify(v,null,2),'application/json');
    downloaded4=fingerprint;
    ownerStatus4();
    toast('Encrypted download requested. Check backup.json in your downloads.');
  }catch(err){alert('Backup export failed: '+err.message)}
  finally{button.disabled=$('export4').disabled=false;}
}
async function verifyBackup4(file){
  if(!ownerKey||accessMode!=='owner'||checking4||editing||previewSession||!file)return;
  checking4=true;
  const key=ownerKey;
  try{
    const vault=JSON.parse(await file.text());
    if(vault.salt!==ownerSalt)throw Error('This backup uses different credentials.');
    const {backup}=await unlockWithKey(vault,key,ownerUsername);
    if(key!==ownerKey||editing)return;
    if(research4(backup)!==research4()){
      toast('This file differs from the current research. Export again or choose the latest file.');
      return;
    }
    confirmed4=research4();
    ownerStatus4();
    toast('Local file matches your current research.');
  }catch(err){toast('Unable to verify backup. '+err.message)}
  finally{checking4=false}
}
$('export4').onclick=exportOwner;
$('verify4').onclick=()=>$('checkFile4').click();
$('checkFile4').onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(f)verifyBackup4(f)};

window.addEventListener('beforeunload',e=>{if(ownerDirty()){e.preventDefault();e.returnValue='';}});
$('logout').onclick=()=>{if(!cloud4.leaving())return;if(ownerDirty()&&!confirm('A backup of your current changes has not been verified. Sign out and discard session changes?'))return;if(!cloud4.connected()&&accessMode==='owner'&&confirmed4===research4()&&confirmed4!==ownerBaseline&&!confirm('Your local file is verified. Sign out?'))return;cloud4.end();ownerBaseline=downloaded4=confirmed4='';accessMode=null;ownerKey=null;ownerSalt=null;ownerUsername='';state=emptyLibrary();view='watchlist';step=0;document.documentElement.classList.add('access-locked');$('readview').replaceChildren();$('main').replaceChildren();$('sidebar').replaceChildren();history.replaceState(null,'',location.pathname+location.search);location.reload();};

function syncMobileStage(){
  const bar=$('mobileStage'),sel=$('mobileStageSelect');
  bar.hidden=publishedDetail()&&profileOnly(current())||!(accessMode&&['overview','workflow'].includes(view)&&current()&&!editing);
  if(bar.hidden)return;
  if(!sel.options.length)sel.innerHTML='<option value="overview">Company Overview</option>'+stages.map(([n,t],i)=>'<option value="'+i+'">Stage '+n+' · '+esc(t)+'</option>').join('');
  sel.value=view==='overview'?'overview':String(step);
  bar.dataset.stage=sel.value;
  $('jumpLabel44').textContent=view==='overview'?'Overview':'Stage '+stages[step][0]+' / 07';
}
$('mobileStageSelect').addEventListener('change',e=>{
  if(editing||!current()||!['workflow','overview'].includes(view))return;
  if(e.target.value==='overview')overviewOpen31();
  else goto(Number(e.target.value));
});
function inspectPoint(point){let chart=point.closest('.inspect-chart');if(!chart)return;chart.querySelectorAll('.inspect-point').forEach(p=>p.classList.toggle('inspected',p===point));chart.querySelector('.chart-inspect').textContent=point.dataset.chartInfo;}
document.addEventListener('click',e=>{let p=e.target.closest('.inspect-point');if(p)inspectPoint(p);});document.addEventListener('keydown',e=>{let p=e.target.closest?.('.inspect-point');if(p&&['Enter',' '].includes(e.key)){e.preventDefault();inspectPoint(p);}});
/* v3.1 presentation enhancements: no persisted fields or public schema changes. */
let sort31={watchlist:'original',public:'sector'},lastPublished31=null,lastResearch31='local';
const label31=v=>esc(String(v??'').trim()||'—');
function tile31(label,value,cls=''){return `<div class="tile31"><small>${esc(label)}</small><strong class="${cls}">${label31(value)}</strong></div>`;}
function pulseStats31(s){let rows=s.kpis.filter(r=>String(r.name||'').trim()).map(r=>({r,...kpiStats(r)}));return {rows,up:rows.filter(r=>r.trend==='Improving').length,flat:rows.filter(r=>r.trend==='Flat').length,down:rows.filter(r=>r.trend==='Deteriorating').length,unknown:rows.filter(r=>r.trend==='—').length};}

function stageContext41(s){
  const summary=(title,body)=>'<section class="brief41"><h3>'+esc(title)+'</h3>'+body+'</section>';
  const p=t=>'<p>'+esc(t)+'</p>';

  if(step===2){
    const v=valuation(s),method=isScrapMethod(s)?'Calculated liquidation value':'Analyst-entered estimate';
    const valid=pos(s.bearValue)&&pos(s.bullValue)&&v.base!=null&&num(s.bearValue)<=v.base&&num(s.bullValue)>=v.base;
    const cases=[['Downside',s.bearValue],['Base',v.base],['Optimistic',s.bullValue]];
    const table='<div class="scenarios41">'+cases.map(([label,x])=>'<div><small>'+label+'</small><b>'+(pos(x)?rs(num(x)):'Pending')+'</b><small>'+(pos(x)&&pos(s.price)?difference4((num(x)/num(s.price)-1)*100)+' vs. close':'')+'</small></div>').join('')+'</div>';
    return summary(method,table+scenarioRange(s)+(!valid&&(filled(s.bearValue)||filled(s.bullValue))?p('Check that the base falls between positive downside and upside estimates.'):''));

  }
  if(step===5){
    const guidance=s.monitors.filter(r=>r.type==='Management guidance'&&availability(s,r.type)==='Available');
    const outcomes=['On track','Met','Delayed','Missed','Withdrawn'].map(name=>[name,guidance.filter(r=>r.outcome===name).length]).filter(([,count])=>count);
    if(!outcomes.length)return '';
    return summary('Management guidance',p(outcomes.map(([name,count])=>count+' '+name.toLowerCase()).join(' · ')));

  }

  return '';
}
function addStageSummary41(clone){
  if(view!=='workflow'||!current())return;
  const s=current();
  // Add the read-only card after section controls so macro and earnings keep their editor indices.
  if(step===6)clone.querySelector(':scope > .card')?.insertAdjacentHTML('beforebegin',cycleCard(s));
  const intro=stageContext41(s);
  const first=clone.querySelector(':scope > .progress');
  if(first&&intro)first.insertAdjacentHTML('afterend',intro);
  if(step===2)clone.querySelector('.scenario-inputs')?.remove();

}
function preserveResearch41(action){
  const root=document.querySelector('main:not([hidden])');
  const focus=document.activeElement;
  const nodes='button:not([hidden]),summary,input,select,textarea,a[href],[tabindex]';
  const index=root?[...root.querySelectorAll(nodes)].indexOf(focus):-1;
  const selection=['watchQuery','publicQuery'].includes(focus?.id)?[focus.selectionStart,focus.selectionEnd]:null;
  const scroll=window.scrollY;
  const open=root?[...root.querySelectorAll('details')].map(d=>d.open):[];
  action();
  const next=document.querySelector('main:not([hidden])');
  next?.querySelectorAll('details').forEach((d,i)=>{if(i<open.length)d.open=open[i]});
  if(index>=0&&!focus.isConnected)next?.querySelectorAll(nodes)[index]?.focus({preventScroll:true});
  if(selection&&$(focus.id)){
    $(focus.id).focus({preventScroll:true});
    $(focus.id).setSelectionRange(...selection);
  }
  window.scrollTo({top:scroll,behavior:'instant'});
}
function refreshReading41(){
  if(!accessMode||editing||previewSession||document.hidden||!current())return;
  if(view==='workflow'&&step===0){
    const d=signal(current());
    for(const el of document.querySelectorAll('[data-age41]')){
      const txt=d==null?'—':dayCount(d);
      if(el.textContent!==txt)el.textContent=txt;
    }
  }
}

function recoveryText(s){
  return typeof s?.recoveryAssessment==='string'?s.recoveryAssessment.trim():'';
}
function recoveryEditor43(s){
  return '<section class="card recovery-editor43">'+
    '<label for="recoveryDraft43">'+esc(s.company||s.ticker||'Company')+'</label>'+
    '<textarea id="recoveryDraft43" rows="5" aria-label="Recovery assessment" aria-describedby="recoveryHint43" placeholder="What would support a recovery, and what could prevent it?">'+esc(recoveryText(s))+'</textarea>'+
    '<p id="recoveryHint43" class="hint">Shown in Stage 2 and Company Overview. Readers see this text when you publish your next research snapshot. Clear it to remove the assessment.</p></section>';
}
function reasons31(s,overview=false){
  const selected=orderedReasons(s);
  const flags=riskChecks.filter(([k])=>s[k]==='Yes');
  const pending=riskChecks.some(([k])=>!['Yes','No'].includes(s[k]));
  const answered=declineReasons.filter(({i})=>['Yes','No'].includes(s['reasonYes'+i])).length;
  const review=governanceReview(s)||s.legacyRedFlag;
  const risks=flags.length?flags.length+' recorded':review?'Review required':pending?'Pending':'None recorded';
  const assessment=recoveryText(s);
  const editor=canManage()&&!publishedDetail()?
    '<button type="button" class="edit43" data-read-action="edit-review">'+(assessment?'Edit assessment':'Add assessment')+'</button>':'';
  const link=overview?'<button type="button" class="stage-link43" data-step="1">Open Stage 2</button>':'';
  const causes=selected.length?
    '<details class="causes43"><summary>Identified reasons <span>'+selected.length+'</span></summary><ol>'+
    selected.map(({r,i})=>{
      const explanation=String(s['reasonNotes'+i]||'').trim();
      return '<li><strong>'+esc(r)+'</strong>'+(explanation?'<p>'+esc(explanation)+'</p>':'')+'</li>';
    }).join('')+'</ol></details>':'';
  const flagsText=flags.length?'<div class="flags43">'+flags.map(([,label])=>'<span>'+esc(label)+'</span>').join('')+'</div>':'';
  return '<section class="card why31 correction43" aria-label="Correction summary">'+
    '<div class="summary-heading43"><h3>Correction summary</h3>'+link+'</div>'+
    '<div class="summary-grid31 correction-facts43">'+
      '<div><small>Major risk flags</small><strong class="'+(flags.length||review?'negative31':'')+'">'+esc(risks)+'</strong></div>'+
      '<div><small>Reasons assessed</small><strong>'+answered+'/'+declineReasons.length+'</strong></div>'+
    '</div>'+flagsText+
    (assessment||editor?'<div class="recovery43"><div><h4>Recovery assessment</h4>'+
      '<p class="'+(assessment?'':'not-entered43')+'">'+esc(assessment||'Not entered')+'</p></div>'+editor+'</div>':'')+
    (sellingConflict(s)?'<p class="v5-flag">Under review · The institutional selling answer conflicts with the supporting note. Read both in Stage 02.</p>':'')+
    causes+'</section>';
}
function eventRecords31(s){let list=s.catalysts.map((r,i)=>({type:'Filing',title:catalystTitle(r),date:r.filingDate||'',detail:[r.confirm,r.notes].filter(Boolean).join('\n'),index:i}));for(let [i,r] of s.monitors.entries()){if(!stageMonitorNames[4].includes(r.type))continue;let title='',detail='',date='';if(r.type==='Credit Rating'){title=[r.creditAgency,r.creditRatingAction].filter(Boolean).join(' · ');date=r.creditEventDate||'';detail=r.creditStatusTrigger||'';}else if(r.type==='Major order wins'){date=validOrderDate(r.orderDate)?r.orderDate:'';title=r.item||'Order contribution';let o=orderStats(r);detail=[r.orderValue&&'Order value: ₹'+r.orderValue+' Cr',r.executionYears&&'Execution: '+r.executionYears+' years',r.orderMargin&&'Expected margin: '+r.orderMargin+'%',o.profit!=null&&'Estimated annual operating profit: ₹'+fmt(o.profit,2)+' Cr'].filter(Boolean).join('\n');}else{title=[r.promoterName,r.ownershipAction].filter(Boolean).join(' · ');detail=r.ownershipPct?'Ownership change: '+r.ownershipPct+'%':'';}list.push({type:r.type,title:title||r.type,date,detail,index:i,availability:availability(s,r.type)});}return list.sort((a,b)=>b.date.localeCompare(a.date));}
function event31(s,events){
  const prefix=(publishedDetail()?'published:'+publicIndex:'local:'+s.id)+':4:';
  const rows=events.map(e=>{
    const key=prefix+e.type+':'+e.index;
    const r=e.type==='Filing'?s.catalysts[e.index]:null;
    const confidence=r&&(r.confidence&&r.confidence!=='Unknown'?r.confidence+' confidence':'Confidence unknown');
    const body=r?`<dl class="event-body5"><dt>Status</dt><dd>${esc(String(r.confirm??'').trim()||'Not recorded')}</dd><dt>Details</dt><dd>${esc(String(r.notes??'').trim()||'Not recorded')}</dd></dl>`
      :`<p>${label31(e.detail||'No details recorded.')}</p>${e.availability&&e.availability!=='Available'?`<small>Availability: ${esc(e.availability)} · retained record</small>`:''}`;
    return `<details class="event-item31" data-event-type31="${esc(e.type)}" ${r?`data-event-record="${e.index}"`:''} data-disclosure-key="${esc(key)}" ${disclosureOpen.get(key)?'open':''}>
      <summary><small>${e.date?date4(e.date):'Undated'}</small><strong>${label31(e.title)}</strong><small>${esc(e.type)}${r?' · '+esc(confidence):''}</small></summary>${body}
    </details>`;
  }).join('');
  return `<section class="card event31"><h3>Event history</h3>${events.length?
    `<p class="hint">Newest first. Undated events appear last.</p><div class="event-list31">${rows}</div>`:
    '<p class="muted event-empty31">No events recorded yet.</p>'}</section>`;
}
function direction4(p){
  const total=p.rows.length;
  const groups=[['improving',p.up,'var(--accent)'],['deteriorating',p.down,'#da715b'],['stable',p.flat,'#7895ba'],['pending review',p.unknown,'var(--line)']].filter(x=>x[1]);
  let angle=0;
  const paint=groups.map(([,n,c])=>`${c} ${angle}% ${angle+=n*100/total}%`).join(',');
  const focus=watchIndicator({kpis:p.rows.map(x=>x.r)}).sample;
  if(!total)return '';
  return `<div class="plots4"><div class="panel4"><h3>${esc(focus?.r.name||'Business indicators')}</h3><p class="fine4">Six quarters · ${esc(formatUnit41(focus?.r.unit)||'Recorded values')}</p>
    ${focus?kpiChart(focus.r):'<p>History under review</p>'}<button class="text4" data-step="3">All business indicators →</button></div>
    <div class="panel4"><h3>KPI direction</h3><p class="fine4">Latest vs. previous quarter</p>
      <div class="pulse4"><div class="ring4" aria-hidden="true" style="background:conic-gradient(${paint})"><b>${total} KPI${total===1?'':'s'}</b></div>
      <div>${groups.map(([name,n,c])=>`<div><i style="background:${c}"></i>${n} ${name}</div>`).join('')}</div></div>
    </div></div>`
}
function overviewHighlights(s){
  const text=String(s.reratingCatalyst??'').trim();
  const cycle=cycleCard(s,true);
  if(!text&&!canManage()&&!cycle)return '';
  // Keep the author's numbering, including leading zeroes. Free-form notes keep their line breaks.
  const lines=text.split(/\r?\n/).filter(line=>line.trim());
  const items=lines.map(line=>line.match(/^\s*(\d{1,2}[.)])\s+(.+)$/));
  const body=!text?'<p class="muted">No thesis recorded yet.</p>':
    items.every(Boolean)?'<ol class="thesis-points" role="list">'+items.map(([,number,point])=>
      '<li><span>'+esc(number)+'</span><div>'+esc(point)+'</div></li>').join('')+'</ol>':
    '<p class="thesis-text">'+esc(text)+'</p>';
  const thesis=text||canManage()?`<section class="panel4 overview-thesis">
    <div class="highlight-heading">
      <h3>What catalyst will trigger the rerating?</h3>
      <button type="button" data-step="5" data-open-thesis aria-label="Open rerating thesis in Stage 06">Stage 06</button>
    </div>
    ${body}
  </section>`:'';
  return `<div class="overview-highlights">${thesis}${cycle}</div>`;
}
function overview31(s){
  if(publishedDetail()&&profileOnly(s))return profileSummary(s);
  const v=valuation(s),p=pulseStats31(s),n=status(s),dates=eventRecords31(s).filter(r=>r.date&&r.date<=today()),isPublic=publishedDetail();
  const guidance=s.monitors.filter(r=>r.type==='Management guidance'&&availability(s,r.type)==='Available');

  const labels=['Screening','Why it fell','Valuation','KPI trends','Event log','Catalysts','Earnings & Macro'];
  const action=isPublic?(n?'Explore the study':'View screening'):(step?'Resume '+labels[step].toLowerCase():'Start screening');
  const estimate=isPublic?publicCapEstimate(s):null;
  const capRow=estimate?['Estimated market cap','₹'+estimate.amount+' Cr']:['Market cap',num(s.cap)!=null?'₹'+fmt(num(s.cap),0)+' Cr':'—'];
  const summary=[capRow,['Equity shares (Cr)',sharesInCrore(s.equityShares)||'—'],['Research date',s.signalDate?date4(s.signalDate):'Pending'],['Research age',signal(s)==null?'—':dayCount(signal(s))],['Latest recorded event',dates.length?date4(dates[0].date):'—'],['Management guidance',guidance.length+' recorded'],['Price source',s.marketQuote?.source||'Recorded price']];
  function stat(label,x,sub,c=''){return `<div><small>${label}</small><b class="${c}">${esc(x)}</b><small>${esc(sub)}</small></div>`}

  return `<section class="overview31 company4">
    <div class="row4"><div><div class="eyebrow">${isPublic?'Company research':accessMode==='owner'?'Private research':'Public research'}</div>
    <h2>${label31(s.company||s.ticker)}</h2><p class="muted">${esc([s.ticker,s.sector,s.category].filter(Boolean).join(' · '))}</p></div>
    <div class="overtools4">${isPublic?`<small>${previewSession?'Unpublished preview':'Published '+date4(publicData.publishedAt,true)} · Read-only</small>`:'<button data-view="edit" type="button">Edit profile</button>'}
    ${canManage()?'<button type="button" data-publish-settings>Review &amp; sources</button>':''}
    <button type="button" data-step="${isPublic?0:step}">${esc(action)} →</button></div></div>


    <div class="stats4 panel4">
    ${stat(isPublic?'Closing price':'Current market price',Investor.price(s.price),isPublic?publicCloseDate(s):s.asOf?'Close · '+date4(s.asOf):'Date pending')}
    ${stat('Estimated fair value',Investor.price(v.base),s.method||'Method pending')}
    ${stat('Value vs. close',difference4(v.up),'Model estimate')}
    ${stat('Margin of safety',pct(v.mos),'Relative to fair value',v.mos>0?'pos4':v.mos<0?'neg4':'')}</div>
    ${isPublic?'':marketInfo(s)}
    ${companyBrief(s)}
    ${overviewHighlights(s)}
    ${reasons31(s,true)}
    ${direction4(p)}
    <div class="panel4 details4"><div class="detail-pair43"><section><div class="stage-heading43"><h3>Research stages</h3><div class="progress"><div class="track"><span style="width:${n/7*100}%"></span></div><small>${n}/7 completed</small></div></div>
    <div class="overview-stages31">${stages.map(([no,title],i)=>`<button type="button" data-step="${i}"><span class="number43">${no}</span><strong>${esc(title)}</strong><small class="${s.done[i]?'done43':''}">${s.done[i]?'Complete':isPublic?'Incomplete':'In progress'}</small><span aria-hidden="true">›</span></button>`).join('')}</div></section>
    <section><h3>Research details</h3><div class="summary-grid31">${summary.map(([title,value])=>`<div><small>${title}</small><strong>${label31(value)}</strong></div>`).join('')}</div></section></div>
    <p class="fine4">Model estimates are uncertain. Completion measures coverage only. <button type="button" class="text4" data-method4>Methodology &amp; risks</button></p></div></section>`;
}
function enhanceRead31(clone){if(view==='workflow'){let s=current();if(!s)return;if(step===1){let cards=[...clone.children].filter(x=>x.matches('.card'));let reasons=cards[1];if(reasons){let rows=[...reasons.querySelectorAll('.question-row')],more=document.createElement('details');more.className='why-more31';let hidden=rows.filter((el,ordinal)=>s['reasonYes'+declineReasons[ordinal].i]!=='Yes');if(hidden.length){let summary=document.createElement('summary');summary.textContent='Other assessed / pending reasons ('+hidden.length+')';more.append(summary,...hidden);reasons.append(more);}}cards[0]?.insertAdjacentHTML('beforebegin',reasons31(s));}if(step===3){
    const records=clone.querySelector('.card');
    clone.querySelector(':scope > .metrics')?.remove();
    records.outerHTML=kpiStage(s);
  }
}
 if(view==='macro'){let m=(accessMode==='guest'||previewSession)?publicData?.macro||cleanSharedMacro():state.macro,summary=macroSummary(m),tracker=clone.querySelector('.macro-tracker');if(!tracker)return;let current=tracker.querySelector('.macro-current'),results=tracker.querySelector('.macro-results');if(!current||!results)return;let status=document.createElement('section');status.className='macro-status31';status.innerHTML=`<h3>Recorded economic trends</h3><div class="summary-grid31"><div><small>Growth momentum</small><strong>${label31(summary.growth)}</strong></div><div><small>Inflation pressure</small><strong>${label31(summary.inflation)}</strong></div><div><small>Monetary policy direction</small><strong>${label31(summary.policy)}</strong></div><div><small>Illustrative asset regime</small><strong>${label31(summary.asset)}</strong></div></div><p class="hint">${esc(summary.growth)} · ${esc(summary.inflation)}. ${summary.quadrant==='Mixed'?'No clear quadrant from the latest contiguous readings.':'The displayed asset regime is a historical heuristic, not an investment signal.'} Readings are manually entered and may refer to different periods.</p>`;current.after(status);results.querySelector('.metrics')?.remove();let old=results.querySelector(':scope > .metric');old?.remove();let histories=[...tracker.querySelectorAll('.macro-history')];if(histories.length){let d=document.createElement('details');d.className='history31';let title=document.createElement('summary');title.textContent='Historical readings · View all 15 values';d.append(title,...histories);results.after(d);}let heading=tracker.querySelector('h3');if(heading)heading.textContent='India Macro Pulse';}}
function sortWatch31(){if(!['watchlist','public'].includes(view))return;let root=$('main'),mode=view,sort=sort31[mode],isPub=mode==='public';let get=el=>{if(isPub){let i=Number(el.dataset.publicIndex),r=publicData.watchlist[i],d=publicData.details?.[i];return {n:r.company||r.ticker,sector:sectorKey(r.sector),u:r.upside,age:days(Investor.updated(r,d),today()),p:r.progress,price:num(d?.price),order:i};}let i=state.stocks.findIndex(s=>s.id===el.dataset.watchId),s=state.stocks[i];return {n:s.company,u:valuation(s).up,age:days(Investor.updated(s,s),today()),p:status(s),price:num(s.price),order:i};};let compare=(a,b)=>{let x=get(a),y=get(b);
  if(isPub&&sort==='sector')return compareSectors(x.sector,y.sector)||x.n.localeCompare(y.n,'en-IN',{sensitivity:'base'})||x.order-y.order;
  if(sort==='name')return x.n.localeCompare(y.n);if(sort==='original')return x.order-y.order;let k=sort==='upside'?'u':sort==='age'?'age':'p';return (y[k]??-Infinity)-(x[k]??-Infinity)||(sort==='progress'?x.order-y.order:x.n.localeCompare(y.n));};for(let parent of root.querySelectorAll('.watchlist-table tbody,.mobile-watch-list')){let rows=[...parent.children].filter(e=>e.matches('[data-watch-id],[data-public-index]'));rows.sort(compare).forEach(el=>parent.append(el));}for(let el of root.querySelectorAll('.mobile-watch-item')){let x=get(el),body=el.querySelector('.mobile-watch-card');if(!body.querySelector('.watch-card-extra31'))body.insertAdjacentHTML('beforeend',`<span class="watch-card-extra31"><span>CMP <b>${label31(rs(x.price))}</b></span><span>${x.age==null?'Age unknown':esc(x.age+' days')}</span></span>`);let actions=el.querySelector('.mobile-watch-actions');if(actions&&!actions.querySelector('details')){let d=document.createElement('details'),q=document.createElement('summary');q.textContent='Company options';d.append(q,...actions.childNodes);actions.append(d);}}}
function overviewOpen31(){if(editing||!current())return;view='overview';render();focusView4();}
// Desktop owner actions use a disclosure. Mobile keeps the existing workspace menu.
const wideWorkspace44=window.matchMedia('(min-width:1001px)');
function setMore44(open,restore=false){
  const trigger=$('more44');
  trigger.setAttribute('aria-expanded',String(open&&wideWorkspace44.matches&&canManage()));
  if(restore)trigger.focus({preventScroll:true});
}
$('more44').addEventListener('click',()=>setMore44($('more44').getAttribute('aria-expanded')!=='true'));
$('more44').addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();setMore44(true);$('backup').focus()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('more44').getAttribute('aria-expanded')==='true'){
    e.preventDefault();setMore44(false,true);
  }
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#more44'))setMore44(false);
});
document.addEventListener('focusin',e=>{
  if(!e.target.closest('#utilities44'))setMore44(false);
});
wideWorkspace44.addEventListener('change',()=>{setMore44(false);menu31(false)});

function menu31(force){if(previewSession)force=false;let h=document.querySelector('.header'),v=force??!h.classList.contains('menu31');h.classList.toggle('menu31',v);$('mobileMenu31').setAttribute('aria-expanded',String(v));}
function enhance31(){if(!accessMode)return;if(previewSession)menu31(false);document.body.classList.toggle('watch31',['watchlist','public'].includes(view));let research=['workflow','overview'].includes(view)&&!!current();document.body.classList.toggle('research31',!!accessMode&&research&&!editing);$('bottom31').hidden=!accessMode||editing;let active=research?'research':view==='macro'?'macro':'watch';$('bottom31').querySelectorAll('button').forEach(b=>{if(b.dataset.nav31===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(editing){menu31(false);return;}if(research){let side=$('sidebar'),anchor=side.querySelector('.stockselect');if(anchor&&!side.querySelector('.overview-link31')){let b=document.createElement('button');b.type='button';b.className='side-button overview-link31'+(view==='overview'?' active':'');b.dataset.overview31='';b.textContent='Company Overview';anchor.after(b);}}if(['watchlist','public'].includes(view)){let tools=$('main').querySelector('.watch-tools');if(tools&&!tools.querySelector('.watch-sort31')){let label=document.createElement('label');label.className='watch-sort31 field';label.innerHTML=`<span>Sort by</span><select aria-label="Sort watchlist" data-sort31>${[...(view==='public'?[['sector','Sector (A–Z)']]:[]),['original','Original order'],['upside','Highest upside'],['age','Oldest research'],...(view==='public'?[]:[['progress','Research progress']]),['name','Company name']].map(([v,t])=>`<option value="${v}" ${sort31[view]===v?'selected':''}>${t}</option>`).join('')}</select>`;(view==='public'?$('sortBox4'):tools).append(label);}sortWatch31();}}
$('mobileMenu31').addEventListener('click',()=>menu31());
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-overview31')){overviewOpen31();return;}if(b.hasAttribute('data-nav31')){let t=b.dataset.nav31;if(t==='more'){if(previewSession){$('previewToolbar').scrollIntoView({block:'start'});}else menu31();return;}menu31(false);if(t==='watch')viewTo(accessMode==='guest'||previewSession?'public':'watchlist');else if(t==='macro')viewTo('macro');else if(t==='research'){if(publishedDetail())overviewOpen31();else if((previewSession||accessMode==='guest'&&lastResearch31==='published')&&lastPublished31!==null&&publicData?.details?.[lastPublished31])openPublished(lastPublished31);else if(current()&&!previewSession)overviewOpen31();else{viewTo(accessMode==='guest'||previewSession?'public':'watchlist');const q=$('publicQuery')||$('watchQuery');if(q){q.focus();toast('Select a company to open its research.')}else toast('Add or select a company to start.');}}return;}if(b.closest('.header .actions'))menu31(false);});
document.addEventListener('change',e=>{if(e.target.hasAttribute('data-sort31')){sort31[view]=e.target.value;sortWatch31();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu31(false);});

/* Public routes contain a published company identifier and optional stage only. */
let filtersOpen4=false, lastY4=0, routing4=false, fetching4=null, pageTitle4=document.title;
const publicRoute4=()=>view==='public'?'#watchlist':view==='macro'?'#macro':publishedDetail()?researchHash4(publicIndex,view==='workflow'?step:null):'';
function updateView4(){
  document.body.classList.toggle('owner44',canManage());
  setMore44(false);
  document.body.classList.toggle('public4',view==='public');
  document.body.classList.toggle('published4',publishedDetail());
  document.body.classList.toggle('view-only',accessMode==='guest');
  for(const id of ['new','backup','publish','import','file','save'])$(id).hidden=id==='file'||!canManage();
  $('request4').hidden=accessMode!=='guest'||!!previewSession;
  $('publicHelp').hidden=accessMode!=='guest';
  $('ownerHelp').hidden=!canManage();
  ownerStatus4();
  if(editing||previewSession||accessMode!=='guest')return;
  const route=publicRoute4();
  if(!routing4&&route&&location.hash!==route)history.pushState(null,'',route);

  document.title=publishedDetail()?(view==='workflow'?stages[step][1]+' · ':'')+(current().company||current().ticker)+' | Panapetty':view==='public'?'Published watchlist | Panapetty':view==='macro'?'Macro research | Panapetty':'Public view | Panapetty';
}
function focusView4(restore=false){
  if(editing)return;
  const target=document.querySelector('main:not([hidden]) h2');
  if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
  if(restore&&view==='public'&&lastPublished31!==null){
    const el=$('main').querySelector('tr[data-public-index="'+lastPublished31+'"]:not([hidden]) .study4');
    if(el){window.scrollTo(0,lastY4);el.focus({preventScroll:true});return}
  }
  window.scrollTo(0,0);
}
// Keep open reader tabs in sync with the same published research revision.
// Full research changes still load through navigation or a manual refresh.
let lastPublicCheck=0,checkingPublicPrices=false;
async function checkPublicPrices(){
  const before=publicData;
  const ready=()=>accessMode==='guest'&&!previewSession&&!document.hidden&&!fetching4&&
    publicData===before&&!document.querySelector('dialog[open]')&&(view==='public'||publishedDetail());
  if(!before?.details.length||checkingPublicPrices||!ready()||Date.now()-lastPublicCheck<MARKET_CHECK_MS)return;
  lastPublicCheck=Date.now();
  checkingPublicPrices=true;
  try{
    const response=await fetch('./public-data.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)return;
    const next=validatePublicData(await response.json());
    if(!ready()||next.publishedAt!==before.publishedAt||next.details.length!==before.details.length)return;
    let changed=false;
    for(const [i,study] of next.details.entries()){
      const prior=before.details[i];
      if(study.ticker!==prior.ticker||study.company!==prior.company||study.asOf<prior.asOf)return;
      if(study.asOf!==prior.asOf||study.price!==prior.price||study.cap!==prior.cap)changed=true;
    }
    if(!changed)return;
    publicData=next;
    preserveResearch41(render);
  }catch{
    // Leave the last verified close and its date visible when offline.
  }finally{checkingPublicPrices=false}
}
setInterval(checkPublicPrices,MARKET_CHECK_MS);
document.addEventListener('visibilitychange',checkPublicPrices);
async function refreshPublic4(){
  if(fetching4)return fetching4;
  if(previewSession||accessMode==='owner')return;
  const previous=publicData;
  lastPublicCheck=Date.now();
  // A late response must not replace an open study or the content of a dialog.
  const canRefresh=()=>!previewSession&&(!accessMode||
    accessMode==='guest'&&view==='public'&&!$('readerDialog').open&&!requestDialog.open);
  if(!previous&&!accessMode)homeLoading();
  fetching4=(async()=>{
    try{
      const r=await fetch('./public-data.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw Error('Unavailable');
      const data=validatePublicData(await r.json());
      if(!canRefresh())return;
      const last=previous?.watchlist[lastPublished31];
      if(last){
        const key=studyKey(last);
        const index=data.watchlist.findIndex(row=>studyKey(row)===key);
        lastPublished31=index<0?null:index;
      }
      publicData=data;publicError='';
    }catch{
      if(!canRefresh())return;
      publicError='Could not load the latest research.';
      if(previous)toast('Refresh failed. Showing the previous snapshot.');
    }finally{fetching4=null}
    if(!accessMode){
      showSamples4();
      // A visitor can open the request form before the initial list has loaded.
      if(requestDialog.open&&!requestInput.disabled)updateRequest();
    }
  })();
  return fetching4;
}
async function route4(){
  if(accessMode==='owner'||previewSession||editing||accessBusy||routing4)return;
  const hash=location.hash;
  for(const dialog of [requestDialog,$('readerDialog'),$('helpDialog'),$('method4')]){
    if(dialog.open)dialog.close();
  }
  if(!hash||hash==='#home'||hash==='#owner'){
    if(accessMode==='guest'){
      accessMode=null;view='watchlist';publicIndex=null;state=emptyLibrary();
      $('main').replaceChildren();$('readview').replaceChildren();$('sidebar').replaceChildren();
      $('bottom31').hidden=true;
      document.body.classList.remove('dark','view-only','public4','published4','research31','watch31');
      document.documentElement.classList.add('access-locked');
      $('access-gate').hidden=false;document.title=pageTitle4;menu31(false);
      showSamples4();window.scrollTo(0,0);
    }
    if(hash==='#owner'&&!$('ownerDialog4').open)$('ownerDialog4').showModal();
    return;
  }
  if(!/^#(research\/|watchlist$|macro$|library$)/.test(hash))return;
  if($('ownerDialog4').open)$('ownerDialog4').close();
  if(!accessMode){
    if(!publicData){
      const button=$('guest-enter');
      button.setAttribute('aria-busy','true');
      button.querySelector('b').textContent='Loading';
      try{await refreshPublic4()}
      finally{
        button.removeAttribute('aria-busy');
        button.querySelector('b').textContent='Search';
      }
    }
    if(location.hash!==hash||accessMode||accessBusy)return;
    routing4=true;
    try{enterWorkspace('guest')}finally{routing4=false}
  }
  if(accessMode!=='guest')return;
  routing4=true;
  try{
    menu31(false);
    if(hash==='#macro')viewTo('macro');
    else if(hash==='#library'){history.replaceState(null,'','#watchlist');viewTo('public')}
    else if(hash.startsWith('#research/')){
      const root=hash.split('/').slice(0,2).join('/');
      const id=publicData?.watchlist.findIndex((r,i)=>researchHash4(i)===root);
      if(id>=0&&publicData.details[id]){
        openPublished(id);
        const stage=Number(hash.split('/')[2]);
        if(Number.isInteger(stage)&&stage>=1&&stage<=7)goto(stage-1);
      }else{
        viewTo('public');
        history.replaceState(null,'','#watchlist');
        if(publicData)toast('That study is unavailable. Choose another company.');
      }
    }else viewTo('public');
  }finally{routing4=false}
  focusView4(hash==='#watchlist');
}
$('ownerOpen4').onclick=()=>{$('ownerDialog4').showModal();$(cloud4.privateMode()?'cloudToken':'owner-user').focus()};
$('ownerClose4').onclick=()=>$('ownerDialog4').close();
$('ownerDialog4').addEventListener('cancel',e=>{if(accessBusy)e.preventDefault()});
$('ownerDialog4').addEventListener('close',()=>{
  $('owner-pass').value=$('cloudToken').value=$('cloudSeed').value=$('manualVault').value='';$('setup-form').reset();message();
  $('access-login').hidden=false;$('access-setup').hidden=true;
  if(location.hash==='#owner')history.replaceState(null,'',location.pathname+location.search);
});
$('closeMethod4').onclick=()=>$('method4').close();


$('macro4').onclick=()=>viewTo('macro');

document.addEventListener('click',async e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-method4')){$('method4').showModal();return}
  if(b.hasAttribute('data-sector')&&view==='public'){chooseSector(b.dataset.sector);return}
  if(b.id==='filters4'){
    filtersOpen4=!filtersOpen4;
    b.setAttribute('aria-expanded',String(filtersOpen4));
  }
  if(b.id==='clear4'){readerFilters={};publicQuery='';publicSector='';render();$('publicQuery')?.focus()}
  if(b.hasAttribute('data-retry4')||b.id==='publicRefresh'){
    if(accessMode==='owner'||previewSession)return;
    b.disabled=true;b.setAttribute('aria-busy','true');
    const label=b.querySelector('span')||b,old=label.textContent;
    label.textContent='Loading…';
    await refreshPublic4();b.disabled=false;b.removeAttribute('aria-busy');label.textContent=old;
    if(accessMode==='guest'&&view==='public'&&!$('readerDialog').open&&!requestDialog.open){
      const active=document.activeElement;
      const search=active===$('publicQuery')?[active.selectionStart,active.selectionEnd]:null;
      render();
      if(search&&$('publicQuery')){
        $('publicQuery').focus({preventScroll:true});
        $('publicQuery').setSelectionRange(...search);
      }else if($('publicRefresh'))$('publicRefresh').focus({preventScroll:true});
      else focusView4();
    }
  }
});
// Visitors can send a company name or ticker to the private review queue.
const requestDialog=$('companyRequest');
const requestInput=$('requestedName');
const requestEndpoint='https://panapetty-requests.centeredchair8.chatgpt.site/api/requests';
let requestSession=0;
function resetRequest(){
  requestSession++;
  $('companyForm').removeAttribute('aria-busy');
  requestInput.disabled=false;
  $('requestNext').disabled=$('requestNext').hidden=false;
  $('requestReceipt').hidden=$('requestError').hidden=true;
  $('requestCancel').textContent='Cancel';
  for(const node of document.querySelectorAll('#requestIntro,#companyForm label,#requestedName'))node.hidden=false;
}
function requestedCompany(){
  const name=requestInput.value.trim().replace(/\s+/g,' ');
  const matches=(publicData?.watchlist||[]).flatMap((row,i)=>searchStudy(row,name,true)?[i]:[]);
  const index=matches.length===1?matches[0]:-1;
  return {name,index};
}
function updateRequest(){
  requestInput.setCustomValidity('');$('requestError').hidden=true;
  const {index}=requestedCompany();
  const match=$('requestMatch');
  const covered=index>=0&&!!publicData?.details?.[index];
  match.hidden=!covered;
  match.textContent=covered?publicData.watchlist[index].company+' is already on the watchlist.':'';
  $('requestNotice').hidden=covered;
  $('requestNext').textContent=covered?(isProfile(index)?'Open company profile':'Open existing study'):'Send request';
}
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-request-company]')||accessMode==='owner'||previewSession)return;
  menu31(false);
  resetRequest();
  const query=accessMode==='guest'&&view==='public'?publicQuery:!accessMode?$('homeQuery').value:'';
  requestInput.value=query.trim().slice(0,100);
  updateRequest();
  requestDialog.showModal();
  requestInput.focus();
});
requestInput.addEventListener('input',updateRequest);
$('requestCancel').onclick=$('requestClose').onclick=()=>requestDialog.close();
requestDialog.addEventListener('close',()=>{if(requestDialog.open)return;resetRequest();requestInput.value='';requestInput.setCustomValidity('')});
$('companyForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(requestInput.disabled||!requestDialog.open||accessMode==='owner'||previewSession)return;
  const {name,index}=requestedCompany();
  if(!/^[\p{L}\p{M}\p{N} .&'’(),:+\-]{1,100}$/u.test(name)||!/\p{L}/u.test(name)||/\d{7}|https?:|www\.|\.(?:com|in|org|net)\b/i.test(name)){
    requestInput.setCustomValidity('Enter only the company name or stock symbol.');
    requestInput.reportValidity();return;
  }
  if(index>=0&&publicData?.details?.[index]){
    requestDialog.close();
    location.hash=researchHash4(index);
    return;
  }
  const session=requestSession;
  requestInput.disabled=$('requestNext').disabled=true;
  $('requestNext').textContent='Sending…';
  $('companyForm').setAttribute('aria-busy','true');
  $('requestError').hidden=true;
  try{
    const response=await fetch(requestEndpoint,{method:'POST',body:name,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
    if(response.status===429)throw Error('limit');
    if(!response.ok||(await response.json()).ok!==true)throw Error('unconfirmed');
    if(session!==requestSession||!requestDialog.open)return;
    for(const el of document.querySelectorAll('#requestIntro,#companyForm label,#requestedName,#requestNext,#requestNotice,#requestMatch'))el.hidden=true;
    $('requestReceipt').querySelector('span').textContent=name+' is in the review queue. Coverage depends on research availability.';
    reportEvent('request');$('requestReceipt').hidden=false;
    $('requestCancel').textContent='Done';
    $('requestReceipt').focus();
  }catch(error){
    if(session!==requestSession||!requestDialog.open)return;
    $('requestError').textContent=error.message==='limit'?'Daily request limit reached. Please try again tomorrow.':'We could not confirm your request. Please check the name and try again.';
    $('requestError').hidden=false;
    requestInput.disabled=$('requestNext').disabled=false;
    $('requestNext').textContent='Retry request';
    requestInput.focus();
  }finally{if(session===requestSession)$('companyForm').removeAttribute('aria-busy')}

});
