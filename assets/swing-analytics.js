'use strict';
const SwingAnalytics=(()=>{
  const C=SwingCore;
  const band=(x,limits,unit='')=>{
    if(x==null||x==='')return 'Unknown';
    const i=limits.findIndex(v=>+x<v);
    return i<0?'≥ '+limits.at(-1)+unit:i===0?'< '+limits[0]+unit:limits[i-1]+'–<'+limits[i]+unit;
  };
  const groups={
    Strategy:t=>t.entry.strategy,'Exit model':t=>t.entry.method,
    'Initial weekly RSI':t=>band(t.snapshot.screen.rsi,[20,25,30,35,40]),
    'Fundamental score':t=>band(t.snapshot.score.fund,[40,50,60]),
    'Research score':t=>band(t.snapshot.score.total,[60,70,80,90]),
    'Relative volume':t=>band(t.snapshot.score.rv,[1,1.5,2],'×'),
    'Reason for decline':t=>t.snapshot.summary.main||'Other reasons',
    Sector:t=>t.snapshot.sector||'Unknown','Market cap':t=>band(t.snapshot.screen.cap,[10000,25000,50000,100000],' Cr'),
    Timeframe:t=>t.snapshot.attempt?.frame||'No formation',
    Catalyst:t=>t.snapshot.catalysts[0]?.category||'Unknown','Exit method':t=>t.exit?.reason||'Unresolved',
    'Holding sessions':t=>band(t.exit?.held,[5,10,20,40,60]),
    Month:t=>t.entry.date.slice(0,7),Year:t=>t.entry.date.slice(0,4),
    'Evidence basis':t=>t.snapshot.basis
  };
  function split(list,fn){
    const map=new Map();
    for(const t of list){const k=fn(t);if(!map.has(k))map.set(k,[]);map.get(k).push(t)}
    return [...map].sort(([a],[b])=>String(a).localeCompare(String(b),'en',{numeric:true}));
  }
  const chartNames=['Monthly net performance','Score vs net return','Weekly RSI vs net return','Volume vs win rate','Net P/L distribution','Sector vs average return','Holding duration','Decline reason vs average return'];
  function chart(ctx,list){
    const {ui,btn,hint}=ctx,i=ui.chart,closed=list.filter(C.outcome);
    if(!closed.length)return hint('Charts become available after a resolved exit.');
    let points=[],value=pct;
    if(i===1||i===2){
      points=closed.map(t=>[t.snapshot.ticker+' · '+(i===1?t.snapshot.score.total:t.snapshot.screen.rsi),C.outcome(t).ret,1,t.entry.date]).sort((a,b)=>+a[0].split(' · ')[1]- +b[0].split(' · ')[1]);
    }else{
      const key=[t=>t.exit.date.slice(0,7),null,null,groups['Relative volume'],t=>band(C.outcome(t).net,[-10000,-1000,0,1000,10000],' ₹'),groups.Sector,groups['Holding sessions'],groups['Reason for decline']][i];
      points=split(closed,key).map(([label,arr])=>{
        const st=C.stats(arr);
        return [label,i===0?st.net:i===3?st.winRate:i===4||i===6?arr.length:st.avg,arr.length,''];
      });
      if(i===0)value=rs;
      if(i===4||i===6)value=fmt;
    }
    const max=i===3?100:Math.max(...points.map(p=>Math.abs(p[1])),0.00001);
    const diverging=points.some(p=>p[1]<0);
    return `<div id="swInspect" role="status" class="sw-hint">Tap a bar to inspect the observation.</div><div class="sw-bars">${points.map(([label,x,count,date])=>{
      const width=Math.abs(x)/max*(diverging?50:100);
      return `<button data-sw="inspect" data-id="${esc([label,date,value(x),'n = '+count].filter(Boolean).join(' · '))}"><span>${esc(label)}</span><span class="sw-meter"><i style="left:${diverging?(x<0?50-width:50):0}%;width:${width}%" class="${x<0?'loss':''}"></i></span><b>${value(x)}</b><small>n=${count}</small></button>`;
    }).join('')}</div>`;
  }
  const columns=['Group','Trades','Closed','Win rate','Avg net','Avg R','Profit factor','Avg sessions'];
  const values=(k,list)=>{
    const d=C.stats(list);return [k,d.total,d.closed,d.winRate,d.avg,d.r,d.factor,d.held];
  };
  function table(header,rows){
    return `<table class="sw-gridtable"><thead><tr>${header.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((x,i)=>`<td data-label="${esc(header[i])}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function page(ctx,s){
    const {ui,all,btn,panel,hint,facts,choose}=ctx;
    const type=ui.type,cycles=all().filter(x=>x.c.mode===type&&(!s||s.id===x.s.id));
    const list=cycles.flatMap(x=>x.c.trades),parts=split(list,groups[ui.group]);
    const selected=parts.find(([k])=>k===ui.bucket)?.[1]||list,d=C.stats(selected);
    const filters=`<div class="sw-filter"><label>Journal<select data-analysis="type">${choose(C.types,type)}</select></label>
      <label>Break down by<select data-analysis="group">${choose(Object.keys(groups),ui.group)}</select></label>
      <label>Filter results<select data-analysis="bucket">${choose(parts.map(x=>x[0]),ui.bucket,'All groups')}</select></label></div>`;
    const cards=[['Research signals',cycles.filter(x=>x.c.screen.date).length],['Qualified setups',cycles.filter(x=>C.evaluate(x.c).qualified).length],
      ['Total trades',d.total],['Active',d.active],['Closed',d.closed],['Win rate',pct(d.winRate)],['Wins',d.wins],['Losses',d.losses],['Breakeven',d.flat],
      ['Average win',pct(d.win)],['Average loss',pct(d.loss)],['Average return',pct(d.avg)],['Average R',fmt(d.r)],['Profit factor',fmt(d.factor)],
      ['Expectancy',pct(d.expectancy)],['Average sessions',fmt(d.held)],['Biggest win',rs(d.best)],['Biggest loss',rs(d.worst)],['Win streak',d.up],['Loss streak',d.down],['Net P/L',rs(d.net)]];
    const filter=`<select aria-label="Chart" data-analysis="chart">${chartNames.map((x,i)=>`<option value="${i}" ${ui.chart===i?'selected':''}>${x}</option>`).join('')}</select>`;
    const legacy=cycles.filter(x=>x.c.legacy).map(x=>x.c.legacy);
    return panel(s?s.company+' · performance':'Swing performance',filters+
      hint('Signal counts cover this journal. Trade metrics follow the group filter. '+d.closed+' resolved exits · '+(d.closed<20?'Small sample. Treat results as exploratory.':'Compare like-for-like periods.'))+
      facts(cards)+hint('Returns are net of charges and additional slippage. A dash means insufficient data. Portfolio CAGR and drawdown require a dated equity curve.'),
      btn('csv','Export analytics','analytics'))+
      panel('Outcome explorer',chart(ctx,selected),filter)+
      panel(ui.group+' breakdown',parts.length?table(columns,parts.map(([key,arr])=>values(key,arr).map((x,j)=>!j?x:[3,4].includes(j)?pct(x):fmt(x))))+
        hint('Groups with fewer than 20 closed trades are small samples. Comparisons use frozen entry data.'):
        hint('No trades in this journal. Record a trade in Stage 05 to begin.'))+
      (legacy.length?panel('Imported journal · separate sample',table(['Signal','Observations','Resolved','Win rate','Mean return'],['down','up'].map(side=>{
        const items=legacy.filter(x=>x.record.side===side),resolved=items.map(x=>x.net).filter(Number.isFinite);
        return [side==='down'?'Below 40':'Recovery',items.length,resolved.length,pct(C.pct(resolved.filter(x=>x>0).length,resolved.length)),pct(C.mean(resolved))];
      }))+hint('Original exit rules and percentage costs. Excluded from position-based results.')):'');
  }
  function csv({trades}){
    return [['Type','Breakdown',...columns],...C.types.flatMap(type=>Object.entries(groups).flatMap(([k,fn])=>split(trades().filter(t=>t.type===type),fn).map(([label,list])=>[type,k,...values(label,list)])))];
  }
  return {page,csv};
})();
