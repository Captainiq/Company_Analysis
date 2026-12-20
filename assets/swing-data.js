'use strict';
const SwingData=(()=>{
  const C=SwingCore,{n,req,good,validDate}=C, purposes=['Fundamental Investing','Swing Trading','Both'];
  const vftc=s=>s.researchPurpose!==purposes[1];
  const member=s=>purposes.slice(1).includes(s.researchPurpose);
  const latest=s=>s.swing?.cycles.findLast(c=>!c.archived)||s.swing?.cycles.at(-1);
  function duplicate(stocks,ticker,name,except){
    const key=marketSymbol(ticker),label=marketName(name);
    return stocks.find(x=>x.id!==except&&((key&&marketSymbol(x.ticker)===key)||(label&&marketName(x.company)===label)));
  }
  function validateSettings(k){
    for(const [key,max] of Object.entries({capMin:1e12,rsiMax:100,minScore:100,minFund:70,volumeMin:1000,valid:1000,rrMin:1000,targetR:1000,hold:10000,riskPct:100,positions:10000})){
      req(good(k[key])&&+k[key]<=max,'Check the '+key+' threshold.');
      if(['valid','hold','positions'].includes(key))req(Number.isInteger(+k[key]),'Use whole sessions and position counts.');
    }
    req(!k.buffer||good(k.buffer),'The buffer must be positive.');
  }
  function checkScreen(s){
    for(const k of ['date','capDate','rsiDate'])if(s[k])validDate(s[k],today());
    req(!s.rsiDate||!s.date||s.rsiDate<=s.date,'The weekly reading must be available by the screening date.');
    if(s.rsi!=null&&s.rsi!=='')req(n(s.rsi)!=null&&s.rsi>=0&&s.rsi<=100,'RSI must be between 0 and 100.');
    for(const f of ['cap','close'])if(s[f])req(good(s[f]),'Check the capitalisation and signal close.');
  }
  function checkPlan(p,low,k){
    for(const key of ['entry','stop','buffer','target','previous','capital','portfolio','hold','riskPct']){
      if(p[key]!==''&&p[key]!=null)req(good(p[key]),'Check the positive values in your plan.');
    }
    const d=C.plan(p,low,k);
    if(p.stop||p.buffer&&low)req(d.stop>0&&(!d.entry||d.risk>0),'Stop must be positive and below entry.');
    if(p.target&&d.entry)req(d.target>d.entry,'Target must exceed entry.');
    if(p.capital&&p.portfolio)req(+p.capital<=+p.portfolio,'Available funds cannot exceed the portfolio.');
    req(!p.riskPct||+p.riskPct<=100,'Risk cannot exceed 100%.');
  }
  function checkBottom(b,s){
    for(const key of ['lowDate','highDate','targetDate','d5','d10','d15']){
      if(!b[key])continue;
      validDate(b[key],today());
      req(b[key]>s.date,'Observations must follow the signal date.');
    }
    req(!b.low||!b.high||+b.low<=+b.high,'The lowest price exceeds the highest.');
    let last='';
    for(const k of [5,10,15]){
      const date=b['d'+k];
      if(date){
        req(!last||last<=date,'Check the recovery dates.');
        req(!b.high||C.change(b.high,s.close)>=k-1e-8,'Recovery exceeds the observed high.');
        last=date;
      }
    }
    if(b.complete==='Yes'){
      req(typeof b.episode==='string'&&b.episode.trim()&&n(b.prior)!=null&&+b.prior>=0&&+b.prior<=100,'Check the episode and prior RSI.');
      req(s.date&&s.close&&b.lowDate&&b.highDate&&good(b.low)&&good(b.high)&&good(b.window),'Provide the signal, window, dated high and low first.');
      for(const i of [5,10,20,40,60])if(i<=+b.window&&b['p'+i])req(+b['p'+i]>=+b.low&&+b['p'+i]<=+b.high,'Forward price falls outside the observed range.');
    }
  }
  const validRecord=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj);
  const unique=(list,key='id')=>Array.isArray(list)&&list.every(x=>validRecord(x)&&typeof x[key]==='string'&&x[key])&&new Set(list.map(x=>x[key])).size===list.length;
  function validate(lib){
    req(!lib.swingVersion||lib.swingVersion===1,'Unsupported Swing backup version. Keep the original file.');
    if(lib.swingSettings)validateSettings(lib.swingSettings);
    const ids=new Set();
    for(const s of lib.stocks){
      if(s.researchPurpose)req(purposes.includes(s.researchPurpose),'Invalid research purpose.');
      if(!s.swing){req(!member(s),'Missing Swing research cycles.');continue}
      req(!member(s)||s.swing.cycles?.length,'Missing Swing cycle.');
      if(Object.hasOwn(s.swing,'manualLows')){
        req(C.lowSeries(s.swing.manualLows,today()),'Enter three positive lows in date order, oldest first.');
      }
      if(Object.hasOwn(s.swing,'leadingKpi'))req(typeof s.swing.leadingKpi==='string'&&s.swing.leadingKpi.trim(),'Invalid leading KPI.');
      req(unique(s.swing.cycles),'Invalid or duplicate Swing cycles.');
      for(const c of s.swing.cycles){
        req(!ids.has(c.id)&&C.types.includes(c.mode)&&validRecord(c.screen)&&validRecord(c.summary)&&(!Object.hasOwn(c,'bottom')||validRecord(c.bottom))&&validRecord(c.settings),'Invalid Swing cycle.');
        ids.add(c.id);
        validateSettings(c.settings);checkScreen(c.screen);if(c.bottom)checkBottom(c.bottom,c.screen); // Legacy vault only
        for(const k of ['fund','reasons','flags','catalysts','readings'])req(Array.isArray(c[k]),'Invalid Swing assessment.');
        req(c.catalysts.every(validRecord)&&c.reasons.every(x=>x==null||validRecord(x))&&c.readings.every(validRecord),'Invalid assessment records.');
        req(c.fund.every(x=>!x||['','Yes','Partial','No'].includes(x.answer))&&c.flags.every(x=>!x||['Yes','No'].includes(x)),'Invalid assessment answer.');
        if(c.plan)checkPlan(c.plan,null,c.settings);
        if(c.legacy){
          const original=journal(c.legacy.record);
          req(c.legacy.net===original.net&&c.legacy.score===original.score,'Invalid imported journal calculations.');
        }
        for(const r of c.readings){
          validDate(r.date,today());
          req(n(r.rsi)!=null&&r.rsi>=0&&r.rsi<=100,'Invalid RSI history.');
        }
        req(unique(c.readings,'date'),'Duplicate weekly readings.');
        req(unique(c.attempts)&&unique(c.trades),'Duplicate attempt or trade.');
        for(const a of c.attempts){
          req(['Daily','Weekly'].includes(a.frame)&&Array.isArray(a.bars)&&a.bars.length===3&&a.bars.every(validRecord),'Invalid candles.');
          C.validateAttempt(a,today(),c.screen.date);
          if(a.plan)checkPlan(a.plan,C.technical(a,c.settings).low,c.settings);
        }
        for(const t of c.trades){
          const e=t.entry;
          req(t.snapshot?.summary&&validRecord(t.snapshot.settings)&&validRecord(t.snapshot.plan)&&Array.isArray(t.snapshot.catalysts)&&validRecord(t.entry)&&!ids.has(t.id)&&t.companyId===s.id&&t.cycleId===c.id&&t.type===c.mode&&t.snapshot?.company&&t.snapshot.screen&&t.snapshot.score&&
            good(e.price)&&good(e.stop)&&+e.stop<+e.price&&+e.target>+e.price&&good(e.qty)&&Number.isSafeInteger(+e.qty),'Invalid trade or snapshot.');
          ids.add(t.id);validDate(e.date,today());
          if(t.exit){validDate(t.exit.date,today());req(t.exit.date>=e.date&&good(t.exit.price)&&good(t.exit.held)&&[t.exit.cost,t.exit.slip].every(v=>v===''||n(v)!=null&&n(v)>=0)&&C.exits.includes(t.exit.reason),'Invalid exit.')}
        }
      }
    }
    return lib;
  }
  // Never store a password, token, key or plaintext research in browser storage.
  function localFile(key,write){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open('panapetty-owner-recovery',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('vaults');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('vaults',write?'readwrite':'readonly'),store=tx.objectStore('vaults');
        const request=write?store.put(write,key):store.get(key);
        tx.oncomplete=()=>{db.close();resolve(request.result)};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    });
  }
  let pending=Promise.resolve(),dirtyKey='',prepared=false;
  function encryptedCopy(lib,slot,required=false){
    req(canManage(),'Owner sign-in required.');
    const key=ownerKey,user=ownerUsername,salt=ownerSalt,snapshot=structuredClone(lib);
    const job=pending.then(async()=>{
      const vault=await makeVault(snapshot,user,key,salt);
      req(key===ownerKey,'Session changed.');
      try{await localFile(salt+':'+slot,vault)}
      catch{
        if(!required)throw Error('Device autosave unavailable. Export an encrypted backup.');
        download('Panapetty-'+slot+'-'+today()+'.json',JSON.stringify(vault),'application/json');
        req(confirm('Device storage is unavailable. Confirm you saved the encrypted recovery download before continuing.'),'Recovery copy required.');
      }
    });
    pending=job.catch(()=>{});
    return job;
  }
  async function prepare(){
    if(!state.swingVersion&&!prepared){
      await encryptedCopy(state,'before-swing',true);
      prepared=true;
    }
  }
  function autosave(){
    if(!canManage()||state.swingVersion!==1)return;
    const mark=research4();
    if(!dirtyKey&&mark===ownerBaseline){dirtyKey=mark;return}
    if(mark===dirtyKey)return;
    dirtyKey=mark;
    encryptedCopy(state,'latest').catch(e=>{dirtyKey='';if(canManage())toast(e.message)});
  }
  async function restoreCopy(slot){
    await pending;
    const vault=await localFile(ownerSalt+':'+slot);
    req(vault,'No such encrypted recovery copy in this browser.');
    await unlockWithKey(vault,ownerKey,ownerUsername);
    download('Panapetty-'+slot+'.json',JSON.stringify(vault),'application/json');
  }
  function enroll(s,purpose,settings,mode){
    s.researchPurpose=purpose;
    if(member(s)){
      s.swing??={cycles:[]};
      if(!s.swing.cycles.length)s.swing.cycles.push(C.cycle(settings,mode));
    }
  }
  // Manual v1 and Swing v2 use the same symbol/date identity and percentage-cost convention.
  function journal(r){
    req(validRecord(r)&&Object.values(r).every(v=>typeof v==='string')&&['symbol','date','cap','basis','side','rsi','close','entry','cost','hit','fill','low','high','notes'].every(k=>typeof r[k]==='string'),'Invalid journal fields.');
    req(/^[A-Z0-9][A-Z0-9&._-]{0,29}$/.test(r.symbol)&&['then','now'].includes(r.basis)&&['up','down'].includes(r.side)&&['target','stop','time','pending'].includes(r.hit),'Invalid symbol or outcome.');
    validDate(r.date,today());
    req(+r.cap>10000&&n(r.cap)&&good(r.close)&&n(r.rsi)!=null&&r.rsi>=0&&r.rsi<=100&&(+r.rsi<40)===(r.side==='down')&&n(r.cost)!=null&&r.cost>=0&&r.cost<=100,'Invalid screen or charges.');
    for(const k of ['entry','fill','low','high','average','riskPlan','floor','goal'])if(r[k])req(good(r[k]),'Invalid journal price or volume.');
    req(!r.riskPlan||(!r.floor||+r.floor<+r.riskPlan)&&(!r.goal||+r.goal>+r.riskPlan),'Check original planned levels.');
    if(r.volume)req(n(r.volume)!=null&&+r.volume>=0,'Invalid volume.');
    for(const k of ['cause','temp','core','debt','value','kpi','event','flag','pivot','green','above','breakout'])req(!r[k]||r[k]==='1','Invalid journal assessment.');
    const closed=r.hit!=='pending',e=+r.entry,lo=+r.low,hi=+r.high;
    req((closed?e>0:!r.fill)&&(r.hit!=='time'||good(r.fill))&&(!lo||!hi||lo<=hi),'Check the journal outcome and entry.');
    const fill=closed?+r.fill||e*(r.hit==='target'?1.1:.95):null;
    req(![e,fill].some(v=>v&&(lo&&v<lo-1e-7||hi&&v>hi+1e-7)),'Entry or fill outside the range.');
    req(!(r.hit==='stop'&&(lo>e*.95+1e-7||fill>e*.95+.0051)||r.hit==='target'&&(hi&&hi<e*1.1-1e-7||fill<e*1.1-.0051)||r.hit==='time'&&(lo&&lo<=e*.95+1e-7||hi>=e*1.1-1e-7||fill<=e*.95+1e-7||fill>=e*1.1-1e-7)),'Outcome conflicts with the journal rules.');
    const net=closed?Math.round(((fill/e-1)*100-r.cost)*1e8)/1e8:null;
    const score=['cause','temp','core','debt','value','kpi','event'].reduce((v,key,i)=>v+(r[key]?C.weights[i]:0),0)+
      ['pivot','green','above','breakout'].reduce((v,key,i)=>v+(r[key]?(i===3?10:5):0),0)+(+r.average>0&&+r.volume/r.average>=1.5?5:0);
    return {record:structuredClone(r),net,fill,score,stop:e?e*.95:null,target:e?e*1.1:null};
  }
  async function importJournal(obj){
    req(Array.isArray(obj.records)&&obj.records.length,'No journal records.');
    const mark=research4(),draft=structuredClone(state);let added=0,skipped=0,created=0;
    for(const r of obj.records){
      const legacy=journal(r);
      let s=duplicate(draft.stocks,r.symbol,'');
      if(!s){s={...blank(),ticker:r.symbol,company:r.symbol,sector:r.sector||'',researchPurpose:purposes[1]};draft.stocks.push(s);created++}
      if(!member(s))s.researchPurpose=purposes[2];
      s.swing??={cycles:[]};
      if(s.swing.cycles.some(c=>c.screen.date===r.date)){skipped++;continue}
      const c=C.cycle(draft.swingSettings,'Backtest');
      c.screen={date:r.date,rsiDate:r.date,cap:r.cap,basis:r.basis==='then'?'Historical':'Current',capDate:r.basis==='then'?r.date:'',rsi:r.rsi,close:r.close,notes:r.notes};
      c.legacy=legacy;c.updated=today();c.summary={main:r.why||'',conclusion:r.catalyst||''};
      c.bottom={low:r.low,high:r.high,window:'40'};
      if(r.flag)c.summary.warning='Legacy red flag. Assess before use.';
      s.swing.cycles.push(c);
      if(s.swing.cycles.every(v=>v.legacy))s.swing.cycles.sort((a,b)=>a.screen.date.localeCompare(b.screen.date));
      else {s.swing.cycles.pop();s.swing.cycles.unshift(c)}
      added++;
    }
    validate(draft);
    req(added,'No new signals. Existing symbol/date pairs were kept.');
    if(!confirm(added+' signals · '+created+' new companies · '+skipped+' duplicates skipped. Merge as historical observations? Existing research stays intact.'))return;
    await prepare();await encryptedCopy(state,'before-import',true);
    req(canManage()&&research4()===mark,'The library changed during import. Please review again.');
    state={...draft,swingVersion:1,version:6};save();Swing.open('list');
  }
  const publicStates=C.outcomes.filter(x=>!['Active Trade','Target Achieved','Stop-loss Hit','Time Exit','Fundamental Thesis Failed','Trade Closed'].includes(x));
  // Project the current company data at render time. Never write a verdict,
  // modify a VFTC assessment, or mix it into historical trade snapshots.
  function checks(s){
    const now=today(),sw=s.swing,low=C.dailyLow(sw.cycles,sw.manualLows,s.asOf,now);
    const byName=(s.kpis||[]).filter(r=>r.name===sw.leadingKpi);
    const kpi=sw.leadingKpi?(byName.length===1?byName[0]:null):watchIndicator(s).sample?.r;
    const trend=kpi&&!hasZeroHistory(kpi)?kpiTrend(kpi):'—';
    const close=C.dateOK(s.asOf)&&s.asOf<=now&&good(s.price)?n(s.price):null;
    const fair=valuation(s).base;
    return {...C.threeChecks(low.result,trend,close,fair),low,kpi,trend,close,fair};
  }
  function share(s){
    if(!member(s)||!s.swing.cycles.some(c=>!c.archived&&c.mode!=='Backtest'&&!c.legacy))return null;
    const {dailyLow,kpiImproved,undervalued,pending}=checks(s);
    if(pending===3)return null;
    return {company:String(s.company),ticker:String(s.ticker),sector:String(s.sector),dailyLow,kpiImproved,undervalued};
  }
  function validateShares(rows){
    const profile=['company','ticker','sector'],checks=['dailyLow','kpiImproved','undervalued'];
    const legacy=['date','rsi','fundamental','low','momentum','status'];
    const exact=(r,keys)=>Object.keys(r).length===profile.length+keys.length&&keys.every(k=>Object.hasOwn(r,k));
    req(Array.isArray(rows)&&rows.every(r=>validRecord(r)&&profile.every(k=>Object.hasOwn(r,k)&&typeof r[k]==='string'&&r[k].length<=300)&&(
      exact(r,checks)&&checks.every(k=>r[k]===null||typeof r[k]==='boolean')||
      exact(r,legacy)&&C.dateOK(r.date)&&Number.isFinite(r.rsi)&&r.rsi>=0&&r.rsi<=100&&
      Number.isFinite(r.fundamental)&&r.fundamental>=0&&r.fundamental<=70&&Number.isInteger(r.fundamental*2)&&[0,5].includes(r.low)&&
      [0,5,10,15,20,25].includes(r.momentum)&&publicStates.includes(r.status))),'Invalid public Swing research.');
    return rows;
  }
  return {purposes,vftc,member,latest,duplicate,validateSettings,checkScreen,checkPlan,checkBottom,validate,encryptedCopy,prepare,autosave,restoreCopy,enroll,journal,importJournal,checks,share,validateShares};
})();
