/* Panapetty • Swing Trading. Pure calculations shared by the UI and offline tests. */
'use strict';
const SwingCore=(()=>{
  const defaults={capMin:10000,rsiMax:40,minScore:80,minFund:50,volumeMin:1.5,valid:5,rrMin:2,
    buffer:'',targetR:2,hold:40,riskPct:0.5,positions:5};
  const weights=[10,15,10,10,10,5,10];
  const criteria=['Reason for decline clearly identified','Problem is temporary and reversible','Core fundamentals intact',
    'Financial strength and manageable debt','Attractive valuation','Leading KPIs recovering','Identifiable upcoming catalyst'];
  const flags=['Material accounting or governance concerns','Severe financial distress','Significant structural disruption',
    'Sustained competitive deterioration','Serious promoter concerns'];
  const types=['Backtest','Paper Trade','Actual Trade'];
  const strategies=['A · RSI < 40','B · RSI < 35','C · RSI < 30','D · RSI < 40 + daily swing low',
    'E · Daily low + volume ≥ 1.5×','F · Fundamentals + swing low + momentum'];
  const methods=['Fixed 5% stop / 10% target','1R','2R','3R','Previous swing high','Trailing stop-loss','Time-based exit','Fixed percentage target','Manual exit'];
  const exits=['Fixed percentage target','1R','2R','3R','Previous swing high','Trailing stop-loss','Stop-loss','Time-based exit','Fundamental thesis invalidated','Manual exit'];
  const outcomes=['Screening','Oversold Watchlist','Fundamental Research Pending','Fundamental Red Flag','Waiting for Swing Low','Swing Low Confirmed','Waiting for Buying Momentum','Waiting for Breakout','Entry Candidate','Setup Expired','Setup Invalidated','Active Trade','Target Achieved','Stop-loss Hit','Time Exit','Fundamental Thesis Failed','Trade Closed','Archived','Ambiguous'];
  const id=()=>crypto.randomUUID();
  const n=x=>((typeof x==='string'&&x.trim()!=='')||typeof x==='number')&&Number.isFinite(+x)?+x:null;
  const good=x=>n(x)>0;
  const days=(a,b)=>a&&b?Math.round((Date.parse(b)-Date.parse(a))/86400000):null;
  const dateOK=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const req=(test,msg)=>{if(!test)throw Error(msg)};
  const validDate=(d,today,msg='Use a valid date on or before today.')=>req(dateOK(d)&&d<=today,msg);
  const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const pct=(a,b)=>b?100*a/b:null;
  const change=(a,b)=>good(a)&&good(b)?100*(+a-b)/b:null;
  const rsiBand=x=>n(x)==null?'Awaiting data':x<20?'Extreme oversold':x<30?'Oversold':x<35?'Weak momentum':x<40?'Recovery watch':'Above screening threshold';
  const volBand=x=>x==null?'Awaiting data':x<1?'Below average':x<1.2?'Average':x<1.5?'Moderate':x<2?'Strong':'Very high';
  const grade=x=>x>=90?'Excellent Setup':x>=80?'Strong Setup':x>=70?'Potential Opportunity':x>=60?'Weak Setup':'Insufficient Evidence';
  function cycle(settings={},mode='Paper Trade'){
    return {id:id(),mode,settings:{...defaults,...settings},screen:{},readings:[],reasons:[],fund:[],flags:[],catalysts:[],summary:{},attempts:[],trades:[]};
  }
  function settings(c){return {...defaults,...c.settings}}
  function eligible(s,k){
    if(s.equity==='No'||(good(s.cap)&&+s.cap<=k.capMin)||(n(s.rsi)!=null&&+s.rsi>=k.rsiMax))return 'Not eligible';
    return s.equity==='Yes'&&s.complete==='Yes'&&good(s.cap)&&n(s.rsi)!=null&&+s.rsi>=0&&
      s.date&&s.rsiDate&&s.capDate&&s.basis&&good(s.close)?'Eligible':'Incomplete';
  }
  function fundamental(c){
    const earned=weights.map((w,i)=>({Yes:w,Partial:w/2,No:0})[c.fund[i]?.answer]??null);
    const answered=earned.filter(v=>v!==null).length,risks=flags.filter((f,i)=>c.flags[i]==='Yes');
    return {earned,answered,risks,complete:answered===7&&flags.every((_,i)=>['Yes','No'].includes(c.flags[i])),
      points:earned.reduce((a,x)=>a+(x||0),0)};
  }
  function validateAttempt(a,today,signal){
    let prior='';
    for(const [i,b] of a.bars.entries()){
      if(b.date){validDate(b.date,today);req(!prior||b.date>prior,'Candle dates must increase.');prior=b.date}
      for(const key of ['open','high','low','close'])if(b[key]!==''&&b[key]!=null)req(good(b[key]),'Use positive OHLC prices.');
      if(b.volume!==''&&b.volume!=null)req(n(b.volume)!=null&&b.volume>=0,'Volume cannot be negative.');
      const hi=n(b.high),lo=n(b.low);
      for(const x of [n(b.open),n(b.close),lo,hi].filter(v=>v!=null))
        req((hi==null||hi>=x)&&(lo==null||lo<=x),'Candle '+(i+1)+' has prices outside its low–high range.');
    }
    if(signal&&a.bars[2]?.date)req(a.bars[2].date>=signal,'Candle 3 cannot precede the signal.');
    if(a.date){
      validDate(a.date,today);
      req(a.complete==='Yes'&&a.bars[2]?.date&&a.date>a.bars[2].date,'Breakout must follow the completed third candle.');
      req(!a.sessions||+a.sessions<=days(a.bars[2].date,a.date),'Trading sessions cannot exceed elapsed calendar days.');
    }
    if(a.trigger&&good(a.bars[2].high))req(+a.trigger>+a.bars[2].high,'The trigger must exceed Candle 3 high.');
    if(a.sessions!==''&&a.sessions!=null)req(Number.isInteger(n(a.sessions))&&+a.sessions>=0&&(!a.date||+a.sessions>0),'Check the trading session number.');
  }
  function technical(a={},k=defaults){
    const [b1={},b2={},b3={}]=a.bars||[],bars=[b1,b2,b3];
    const ready=a.complete==='Yes'&&bars.every(b=>b.date&&['open','high','low','close'].every(x=>good(b[x])))&&b1.date<b2.date&&b2.date<b3.date;
    const pivot=ready?+b2.low<+b1.low&&+b2.low<+b3.low:null;
    const rv=ready&&good(a.average)&&n(b3.volume)!=null&&+b3.volume>=0?+b3.volume/a.average:null;
    const green=ready?+b3.close>+b3.open:null,above=ready?+b3.close>+b2.high:null;
    const volume=rv==null?null:rv>=+k.volumeMin;
    const hit=!!(pivot&&a.date>b3.date&&+a.high>+b3.high&&(!a.trigger||+a.high>=+a.trigger));
    const ambiguous=hit&&a.sequence==='Unknown';
    const invalid=!ambiguous&&(a.intact==='No'||a.sequence==='Low first');
    const limit=+a.valid||+k.valid,elapsed=n(a.sessions);
    const expired=elapsed!=null&&(elapsed>limit||(!hit&&elapsed===limit));
    const breakout=!!(hit&&a.intact==='Yes'&&!invalid&&!ambiguous&&elapsed>0&&!expired);
    const status=invalid?'Setup Invalidated':ambiguous?'Ambiguous':expired?'Setup Expired':breakout?'Confirmed':pivot?'Waiting for Breakout':'Awaiting data';
    const points=(green?5:0)+(above?5:0)+(volume?5:0)+(breakout?10:0);
    return {ready,pivot,low:pivot?+b2.low:null,lowDate:pivot?b2.date:null,confirmation:pivot?b3.date:null,green,above,rv,volume,invalid,ambiguous,expired,breakout,points,status,
      trigger:pivot&&!expired&&!invalid&&!ambiguous?n(a.trigger)??n(b3.high):null};
  }
  function plan(p={},low,k=defaults){
    const entry=n(p.entry),buffer=n(p.buffer)??n(k.buffer);
    const stop=n(p.stop)??(low&&buffer>0?low-buffer:null),risk=entry>stop&&stop>0?entry-stop:null;
    const levels=[1,2,3].map(m=>risk?entry+risk*m:null);
    const target=n(p.target)??(risk?entry+risk*k.targetR:null),rr=risk&&target>entry?(target-entry)/risk:null;
    const budget=n(p.riskPct)??+k.riskPct;
    const maxLoss=good(p.portfolio)&&budget>0?+p.portfolio*budget/100:null;
    const available=good(p.capital)&&good(p.portfolio)?Math.min(+p.capital,+p.portfolio):null;
    const riskQty=risk&&maxLoss?Math.floor(maxLoss/risk+1e-10):null;
    const cashQty=available&&entry?Math.floor(available/entry+1e-10):null;
    const qty=riskQty!=null&&cashQty!=null?Math.min(riskQty,cashQty):null;
    return {entry,stop,risk,levels,target,rr,riskPct:risk?pct(risk,entry):null,maxLoss,riskQty,cashQty,qty,
      investment:qty==null?null:qty*entry,loss:qty==null?null:qty*risk,profit:qty==null||!rr?null:qty*(target-entry)};
  }
  function tradeStatus(t){
    if(t.ambiguous)return 'Ambiguous';
    if(!t.exit)return 'Active Trade';
    const why=t.exit.reason;
    return why==='Stop-loss'?'Stop-loss Hit':why==='Time-based exit'?'Time Exit':why==='Fundamental thesis invalidated'?'Fundamental Thesis Failed':
      [exits[0],...exits.slice(1,5)].includes(why)?'Target Achieved':'Trade Closed';
  }
  function evaluate(c){
    const k=settings(c),s=c.screen,a=c.attempts.at(-1)||{},e=eligible(s,k),f=fundamental(c),t=technical(a,k);
    const p=plan(a.plan||c.plan,t.low,k),total=f.points+(t.pivot?5:0)+t.points;
    const gate=[
      ['Original screen eligible',e==='Incomplete'?null:e==='Eligible'],
      ['Score ≥ '+k.minScore,total>=k.minScore],['Fundamentals ≥ '+k.minFund,f.points>=k.minFund],
      ['All assessments answered',f.complete||null],['No major red flags',f.risks.length?false:f.complete?true:null],
      ['Swing low confirmed',t.pivot],['Subsequent breakout',t.breakout||null],
      ['Swing low intact',t.invalid?false:t.ambiguous||a.intact!=='Yes'?null:true],
      ['Within trading window',t.expired?false:t.breakout||null],
      ['Reward / risk ≥ '+k.rrMin,p.rr==null?null:p.rr+1e-9>=k.rrMin],
      ['Entry above Candle 3 high and stop below pivot',!p.entry||!p.stop||!t.pivot?null:p.entry>+a.bars[2].high&&(!a.trigger||p.entry>=+a.trigger)&&p.stop<t.low],
      ['Momentum evidence complete',t.rv==null?null:true]];
    if(c.legacy?.record.flag==='1'&&!f.complete)gate.push(['Imported risk reassessed',null]);
    const qualified=gate.every(x=>x[1]===true);
    let status=c.archived?'Archived':f.risks.length?'Fundamental Red Flag':e==='Incomplete'?'Screening':e!=='Eligible'?'Screening':
      !f.answered?'Oversold Watchlist':!f.complete?'Fundamental Research Pending':t.invalid||t.expired||t.ambiguous?t.status:
      !t.pivot?'Waiting for Swing Low':qualified?'Entry Candidate':t.breakout?'Waiting for Buying Momentum':
      t.rv==null?'Swing Low Confirmed':t.green||t.above||t.volume?'Waiting for Breakout':'Waiting for Buying Momentum';
    const last=c.trades.find(x=>!x.exit)||c.trades.at(-1);
    return {k,e,f,t,p,total,gate,qualified:qualified&&!c.archived,status:last?tradeStatus(last):status,grade:grade(total)};
  }
  function variant(c,letter){
    const {t,f}=evaluate(c),s=c.screen;
    if(!['A','B','C','D','E','F'].includes(letter)||eligible(s,{...defaults,rsiMax:({B:35,C:30})[letter]||40})!=='Eligible'||f.risks.length)return false;
    if(c.legacy?.record.flag==='1'&&!f.complete)return false;
    if('ABC'.includes(letter))return true;
    if(!t.pivot||t.invalid||t.ambiguous||t.expired)return false;
    if(letter==='F')return f.complete&&f.points>=50&&t.breakout&&t.green&&t.above&&t.rv>=1.5;
    return c.attempts.at(-1).frame==='Daily'&&(letter==='D'||t.rv>=1.5);
  }
  function outcome(tr){
    if(!tr.exit||tr.ambiguous)return null;
    const e=tr.entry,x=tr.exit,gross=(x.price-e.price)*e.qty,net=+(gross-(+x.cost||0)-(+x.slip||0)).toFixed(8);
    return {gross,net,ret:pct(net,e.price*e.qty),r:net/((e.price-e.stop)*e.qty),held:n(x.held)};
  }
  function stats(trades){
    const rows=trades.filter(t=>outcome(t)).sort((a,b)=>a.exit.date.localeCompare(b.exit.date)),r=rows.map(outcome);
    const w=r.filter(x=>x.net>0),l=r.filter(x=>x.net<0),num=r.length;
    const sum=a=>a.reduce((v,x)=>v+x.net,0);
    const streak=sign=>{let run=0,best=0;for(const x of r){run=Math.sign(x.net)===sign?run+1:0;best=Math.max(run,best)}return best};
    const win=mean(w.map(x=>x.ret)),loss=mean(l.map(x=>x.ret));
    return {total:trades.length,active:trades.filter(x=>!x.exit&&!x.ambiguous).length,closed:num,wins:w.length,losses:l.length,flat:num-w.length-l.length,
      winRate:pct(w.length,num),win,loss,avg:mean(r.map(x=>x.ret)),r:mean(r.map(x=>x.r)),factor:l.length?sum(w)/-sum(l):null,
      expectancy:num?(w.length*(win||0)+l.length*(loss||0))/num:null,held:mean(r.map(x=>x.held).filter(Number.isFinite)),
      best:w.length?Math.max(...w.map(x=>x.net)):null,worst:l.length?Math.min(...l.map(x=>x.net)):null,up:streak(1),down:streak(-1),net:num?sum(r):null};
  }
  // Three consecutive completed sessions are attested by the owner. A close
  // marks the latest known session, but can never substitute for its low.
  function lowSeries(bars,today){
    return Array.isArray(bars)&&bars.length===3&&bars.every((b,i)=>dateOK(b?.date)&&b.date<=today&&
      (!i||bars[i-1].date<b.date)&&good(b.low));
  }
  function dailyLow(cycles,manual,asOf,today){
    let bars=null,source='',broken=false,through=dateOK(asOf)&&asOf<=today?asOf:'';
    for(const c of cycles){
      if(c.archived||c.mode==='Backtest'||c.legacy)continue;
      for(const a of c.attempts){
        if(a.frame!=='Daily'||a.complete!=='Yes')continue;
        const last=a.bars[2]?.date;
        if(dateOK(last)&&last<=today&&last>through)through=last;
        if(!lowSeries(a.bars,today)||bars&&last<bars[2].date)continue;
        bars=a.bars;source='Saved daily candles';
        broken=a.intact==='No'||a.sequence==='Low first';
      }
    }
    if(lowSeries(manual,today)&&(!bars||manual[2].date>bars[2].date)){
      bars=manual;source='Manual lows';broken=false;
    }
    const stale=!!bars&&bars[2].date<through;
    const result=!bars||stale?null:!broken&&+bars[1].low<+bars[0].low&&+bars[1].low<+bars[2].low;
    return {result,bars,source,stale,through,broken};
  }
  function threeChecks(dailyLow,trend,close,fair){
    const kpiImproved=['Improving','Flat','Deteriorating'].includes(trend)?trend==='Improving':null;
    const undervalued=good(close)&&good(fair)?+close<+fair:null;
    const values=[dailyLow,kpiImproved,undervalued];
    return {dailyLow,kpiImproved,undervalued,values,met:values.filter(x=>x===true).length,pending:values.filter(x=>x===null).length};
  }
  return {defaults,criteria,flags,types,strategies,methods,exits,outcomes,weights,n,good,dateOK,validDate,req,days,change,mean,pct,
    id,cycle,settings,rsiBand,volBand,grade,eligible,fundamental,validateAttempt,technical,plan,evaluate,tradeStatus,variant,outcome,stats,lowSeries,dailyLow,threeChecks};
})();
if(typeof module==='object'&&module.exports)module.exports=SwingCore;
