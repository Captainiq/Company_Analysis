'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../assets/swing-core.js');
function setup(){
  const c=C.cycle({},'Backtest');
  c.screen={date:'2025-01-03',rsiDate:'2025-01-03',rsi:'28',close:'100',complete:'Yes',equity:'Yes',basis:'Historical',capDate:'2025-01-02',cap:'14000'};
  c.fund=C.criteria.map(()=>({answer:'Yes'}));c.flags=C.flags.map(()=>'No');
  c.attempts.push({id:C.id(),complete:'Yes',frame:'Daily',bars:[
    {date:'2025-01-06',open:101,high:105,low:98,close:100},
    {date:'2025-01-07',open:99,high:100,low:95,close:97},
    {date:'2025-01-08',open:98,high:107,low:96,close:103,volume:'1500'}],
    average:'1000',date:'2025-01-09',intact:'Yes',high:'110',sessions:'1',
    plan:{entry:'108',stop:'94',target:'136',portfolio:'100000',capital:'3000'}});
  return c;
}
test('70 + 5 + 25 and eligibility boundaries',()=>{
  const c=setup(),d=C.evaluate(c);
  assert.deepEqual([d.f.points,d.t.pivot,d.t.points,d.total,d.qualified],[70,true,25,100,true]);
  assert.equal(d.status,'Entry Candidate');
  for(const [k,v] of [['rsi','40'],['cap','10000'],['equity','No'],['complete','No'],['date','']])
    assert.equal(C.evaluate({...c,screen:{...c.screen,[k]:v}}).qualified,false);
  c.readings.push({date:'2025-01-10',rsi:56});assert(C.evaluate(c).qualified);
  assert.deepEqual([19,20,30,35,40].map(C.rsiBand),['Extreme oversold','Oversold','Weak momentum','Recovery watch','Above screening threshold']);
});
test('partial, negative, unassessed, red flags and settings are distinct',()=>{
  const c=setup();
  c.fund[1].answer='Partial';assert.equal(C.evaluate(c).total,92.5);
  c.fund[1].answer='';assert.equal(C.evaluate(c).f.earned[1],null);assert(!C.evaluate(c).qualified);
  c.fund[1].answer='No';assert.equal(C.evaluate(c).f.earned[1],0);assert(C.evaluate(c).qualified);
  c.flags[1]='';assert(!C.evaluate(c).qualified);
  c.flags[1]='Yes';assert.equal(C.evaluate(c).status,'Fundamental Red Flag');assert(!C.evaluate(c).qualified);
  c.flags[1]='No';c.settings.minScore=86;assert(!C.evaluate(c).qualified);
});
test('strict lows, colour neutrality, incomplete candles, price and date checks',()=>{
  const c=setup(),a=c.attempts[0],valid=()=>C.validateAttempt(a,'2025-02-01',c.screen.date);
  valid();a.bars[2].low=95;assert.equal(C.technical(a).pivot,false);assert(!C.evaluate(c).qualified);
  a.bars[2].low=96;a.bars[2].open=106;assert(C.technical(a).pivot);assert(!C.technical(a).green);
  a.complete='No';assert.equal(C.technical(a).pivot,null);assert.throws(valid);
  a.complete='Yes';a.bars[0].high=96;assert.throws(valid);
  a.bars[0].high=105;a.bars[1].date='2025-01-06';assert.throws(valid);
  a.bars[1].date='2025-03-02';assert.throws(valid);
});
test('relative volume and breakout date, validity, ambiguity and invalidation',()=>{
  const c=setup(),a=c.attempts[0];
  assert.equal(C.technical(a).rv,1.5);
  for(const invalid of ['',0,-1]){a.average=invalid;assert.equal(C.technical(a).rv,null)}
  a.average=1000;a.date=a.bars[2].date;assert.equal(C.technical(a).points,15);
  a.date='2025-01-15';a.sessions=6;assert.equal(C.evaluate(c).status,'Setup Expired');
  a.sessions=5;assert(C.evaluate(c).qualified);a.intact='No';
  assert.equal(C.evaluate(c).status,'Setup Invalidated');assert(!C.evaluate(c).qualified);
  a.intact='Unknown';a.sequence='Unknown';assert.equal(C.evaluate(c).status,'Ambiguous');
  assert(!C.evaluate(c).qualified);a.sequence='Low first';assert(C.technical(a).invalid);
  a.intact='Yes';a.sequence='Breakout first';assert(C.evaluate(c).qualified);
});
test('A–F variation gates are independent',()=>{
  const c=setup();
  const run=()=>[...'ABCDEF'].filter(x=>C.variant(c,x)).join('');
  assert.equal(run(),'ABCDEF');c.screen.rsi='35';assert.equal(run(),'ADEF');
  c.attempts[0].frame='Weekly';assert.equal(run(),'AF');
  c.attempts[0].frame='Daily';c.attempts[0].average='1500';assert.equal(run(),'AD');
  c.attempts=[];assert.equal(run(),'A');
});
test('risk, buffer, sizing, cash ceiling, and invalid denominator',()=>{
  const d=C.evaluate(setup());
  assert.deepEqual(d.p.levels,[122,136,150]);assert.equal(d.p.rr,2);
  assert.deepEqual([d.p.maxLoss,d.p.riskQty,d.p.cashQty,d.p.qty,d.p.loss,d.p.investment,d.p.profit],[500,35,27,27,378,2916,756]);
  assert.equal(C.plan({entry:108,buffer:.15},95).stop,94.85);
  assert.equal(C.plan({entry:10,stop:10}).rr,null);
  assert.equal(C.plan({entry:10,stop:8,target:9}).rr,null);
  assert.equal(C.plan({entry:10,stop:8,capital:1,portfolio:100}).qty,0);
});
test('actual gap fill, net win/loss classification, exclusion of open and ambiguous positions',()=>{
  const tr=(price,cost)=>({entry:{price:100,qty:10,stop:95},exit:{date:'2025-02-02',price,held:4,cost,slip:0}});
  const gap=tr(90,10),active={entry:{}};
  assert.equal(C.outcome(gap).r,-2.2);
  const d=C.stats([tr(115,20),gap,tr(101,10),active,{...gap,ambiguous:true}]);
  assert.deepEqual([d.total,d.closed,d.wins,d.losses,d.flat,d.active],[5,3,1,1,1,1]);
  assert.equal(d.winRate,100/3);assert.equal(d.factor,130/110);assert.equal(d.expectancy,2/3);
  assert.equal(C.stats([active]).winRate,null);assert.equal(C.stats([tr(115,0)]).factor,null);
});
test('daily lows must be positive, ordered, complete, recent and from the live journal',()=>{
  const today='2025-01-10',bars=[105,100,102].map((low,i)=>({low,date:'2025-01-0'+(6+i)}));
  const a={bars,frame:'Daily',complete:'Yes'},cycle={attempts:[a],mode:'Paper Trade'};
  const evaluate=(attempt={},c={},asOf='',manual)=>C.dailyLow([{...cycle,attempts:[{...a,...attempt}],...c}],manual,asOf,today).result;
  assert.equal(evaluate(),true);
  for(const v of [{frame:'Weekly'},{complete:'No'},{bars:[]},{bars:bars.slice(0,2)}])assert.equal(evaluate(v),null);
  for(const v of [{mode:'Backtest'},{archived:true},{legacy:{}}])assert.equal(evaluate({},v),null);
  for(const v of [{intact:'No'},{sequence:'Low first'}])assert.equal(evaluate(v),false);
  for(const v of [{date:bars[2].date},{date:'2025-01-12'},{low:0},{low:' '},{low:-1},{low:Infinity}]){
    assert.equal(evaluate({bars:[bars[0],{...bars[1],...v},bars[2]]}),null);
  }
  for(const low of [102,105,110])assert.equal(evaluate({bars:[bars[0],{...bars[1],low},bars[2]]}),false);
  assert.equal(evaluate({}, {},'2025-01-09'),null);
  const manual=[bars[1],bars[2],{date:'2025-01-09',low:98}];
  assert.equal(evaluate({}, {},'2025-01-09',manual),false);
  assert.equal(evaluate({}, {},'2025-01-10',manual),null);
  assert.equal(evaluate({}, {},'2025-01-08',bars.map(b=>({...b,low:101}))),true);
  assert.equal(C.dailyLow([],bars,'',today).result,true);
  const recent={...a,bars:manual};
  assert.equal(evaluate({},{attempts:[recent,a]}),false);
});
test('each result is independent and missing evidence never counts as a match',()=>{
  assert.deepEqual(C.threeChecks(null,'—',null,10).values,[null,null,null]);
  assert.deepEqual(C.threeChecks(true,'Improving',99,100).values,[true,true,true]);
  assert.deepEqual(C.threeChecks(false,'Flat',100,100).values,[false,false,false]);
  assert.deepEqual(C.threeChecks(null,'Deteriorating',120,100).values,[null,false,false]);
  assert.equal(C.threeChecks(true,'Improving','',100).met,2);
  assert.equal(C.threeChecks(true,'Improving',120,0).pending,1);
});
