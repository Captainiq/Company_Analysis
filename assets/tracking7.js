// Monitoring projections are pure. Dates used for sorting never replace a quoted period.
const Tracking7=(()=>{
  const schema=PUBLIC_SCHEMA.tracking;
  const groups=['Next 30 days','Days 31–90','Later','Event-based','Awaiting review','Completed'];
  const delivery=['Achieved','Partially achieved','Missed','Delayed','Awaiting review','Not yet due'];
  const priority=r=>({High:1,Medium:2,Low:3})[r.priority]||4;
  const id=prefix=>prefix+'-'+(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''));
  const closed=r=>['Achieved','Cancelled'].includes(r.status);
  const shared=s=>s.shareMonitoring===true||guestStudies.has(s);
  const month=(year,n)=>year+'-'+String(n).padStart(2,'0');
  function period(value){
    const text=String(value||'').trim();
    if(validOrderDate(text))return {start:text,end:text,label:date4(text),exact:true};
    let start,length=1;
    const fy=/^(?:(Q[1-4]|H[12])\s*)?FY\s*(?:20)?(\d{2})(?:[-/](?:20)?(\d{2}))?$/i.exec(text);
    const mo=/^([a-z]+)[\s-]+(20\d\d)$/i.exec(text);
    const cq=/^Q([1-4])\s*(?:CY\s*)?(20\d\d)$/i.exec(text);
    if(fy){
      if(fy[3]&&Number(fy[3])!==(Number(fy[2])+1)%100)return null;
      const part=fy[1]?.toUpperCase(),year=2000+Number(fy[3]||fy[2]);
      const q=part==='H2'?3:part==='H1'?1:Number(part?.[1]||1);
      start=month(year-(q===4?0:1),[0,4,7,10,1][q]);
      length=!part?12:part.startsWith('H')?6:3;
    }else if(cq){
      start=month(+cq[2],+cq[1]*3-2);length=3;
    }else if(/^20\d\d-(0[1-9]|1[0-2])$/.test(text))start=text;
    else if(mo){
      const names='january february march april may june july august september october november december'.split(' ');
      const index=names.findIndex(m=>[m,m.slice(0,3)].includes(mo[1].toLowerCase()));
      if(index<0)return null;
      start=month(+mo[2],index+1);
    }else return null;
    const end=new Date(Date.parse(monthShift(start,length)+'-01T00:00:00Z')-86400000).toISOString().slice(0,10);
    return {start:start+'-01',end,label:text,exact:false};
  }
  function milestone(r,now=today()){
    const p=period(r.expectedPeriod);
    const overdue=r.status==='Overdue for review'||(validOrderDate(r.nextReviewDate)&&r.nextReviewDate<now)||p&&p.end<now;
    const wait=p?Math.max(0,days(now,p.start)):null;
    const group=closed(r)?5:overdue?4:!p?3:wait<=30?0:wait<=90?1:2;
    return {row:r,when:p,group};
  }
  function timeline(s,now=today()){
    return (s?.upcoming||[]).map(r=>milestone(r,now)).sort((a,b)=>a.group-b.group||
      (a.when?.start||'').localeCompare(b.when?.start||'')||priority(a.row)-priority(b.row));
  }
  function nextMilestone(s,now=today()){
    const entry=timeline(s,now).find(x=>x.group<3&&filled(x.row.name));
    return entry?{...entry.when,name:entry.row.name}:null;
  }
  function guidance(r,now=today()){
    const when=period(r.guidancePeriod);
    const inactive=['Unavailable','Withdrawn'].includes(r.outcome);
    const future=when&&when.end>now||validOrderDate(r.guidanceDate)&&r.guidanceDate>now;
    const actual=num(r.actualValue),target=num(r.targetValue),high=num(r.targetHigh);
    const numeric=r.targetType==='Numeric'&&target!=null&&actual!=null;
    const range=r.targetType==='Range'&&target!=null&&high!=null&&high>=target&&actual!=null;
    const ratio=numeric&&target>0?actual/target*100:null;
    const manual=r.outcome==='Met'?'Achieved':r.outcome;
    let result='Awaiting review';
    if(inactive)result=r.outcome;
    else if(future)result='Not yet due';
    else if(delivery.slice(0,4).includes(manual))result=manual;
    else if(manual==='Awaiting review')result=manual;
    else if(when&&range)result=actual>=target&&actual<=high?'Achieved':'Missed';
    else if(when&&numeric&&['At least','At most'].includes(r.targetRule)){
      const met=r.targetRule==='At most'?actual<=target:actual>=target;
      result=met?'Achieved':'Missed';
    }
    // Include only evaluated commitments with known, elapsed time windows.
    const eligible=!!when&&!inactive&&!future&&delivery.slice(0,4).includes(result);
    return {when,result,eligible,ratio:Number.isFinite(ratio)?ratio:null};
  }
  function available(s,type){
    if(!s||availability(s,type)==='Not Available')return [];
    return (s.monitors||[]).filter(r=>r.type===type);
  }
  function deliveryStats(s,now=today()){
    const rows=available(s,'Management guidance').map(r=>({row:r,...guidance(r,now)}));
    const counts=Object.fromEntries(delivery.map(k=>[k,rows.filter(r=>r.result===k).length]));
    const evaluated=rows.filter(r=>r.eligible),done=evaluated.filter(r=>r.result==='Achieved').length;
    const next=rows.filter(r=>['Awaiting review','Not yet due','Delayed'].includes(r.result))
      .sort((a,b)=>(a.when?.end||'9999').localeCompare(b.when?.end||'9999'))[0];
    return {rows,counts,next,done,total:evaluated.length,rate:evaluated.length?done/evaluated.length*100:null};
  }
  function quarterly(s){
    const stamp=r=>parseQuarter(r.lastQuarter)||(/^\d{4}-(03|06|09|12)$/.test(r.lastQuarter)?r.lastQuarter:'');
    return available(s,'Quarterly earnings').filter(r=>stamp(r)).sort((a,b)=>stamp(b).localeCompare(stamp(a)));
  }
  function earningsDirection(s){
    const r=quarterly(s)[0];
    if(!r)return '';
    const v=[r.revenueYoY,r.operatingProfitYoY,r.netProfitYoY].map(num).filter(n=>n!=null);
    if(v.length<2)return '';
    const label=v.every(n=>n===0)?'Flat':v.every(n=>n>=0)?'Growing':v.every(n=>n<=0)?'Declining':'Mixed';
    return label+' YoY · '+(quarterLabel(r.lastQuarter)||r.lastQuarter);
  }
  function risk(s){
    const major=riskChecks.find(([k])=>s[k]==='Yes');
    if(major)return major[1];
    const causes=orderedReasons(s).filter(({i})=>['Worsening','Unchanged'].includes(s['reasonDirection'+i])||s['reasonSeverity'+i]==='High');
    const rank=({i})=>priority({priority:s['reasonSeverity'+i]})*2-(s['reasonDirection'+i]==='Worsening'?1:0);
    return causes.sort((a,b)=>rank(a)-rank(b))[0]?.r||s.thesisContradictions||'';
  }
  const eventTypes=['Major order wins','Credit Rating','Promoter Action'];
  const events=s=>[...s.catalysts,...s.monitors.filter(r=>eventTypes.includes(r.type))];
  function eventDay(r){
    const date=r.type==='Major order wins'?r.orderDate:r.type==='Credit Rating'?r.creditEventDate:r.eventDate;
    return validOrderDate(date)?date:validOrderDate(r.filingDate)?r.filingDate:'';
  }
  function eventComplete(s){
    const rows=s.catalysts;
    return rows.length?rows.every(r=>
      (hasFields(r,['name','filingDate','confidence','confirm','notes'])&&r.confidence!=='Unknown')||
      (filled(r.name)&&eventDay(r)&&filled(r.notes)&&schema.categories.includes(r.eventCategory))):
      s.monitors.some(r=>eventTypes.includes(r.type)&&availability(s,r.type)==='Available'&&monitorComplete(r)&&eventDay(r));
  }
  function publishRow(s,r,keys,group){
    const out=studyFields(r,keys,group);
    const fields=shared(s)?schema.fields[group]||[]:group==='catalysts'?['eventCategory','eventDate']:[];
    for(const key of fields)if(filled(r[key]))out[key]=String(r[key]);
    return out;
  }
  function publish(s,d){
    if(!shared(s))return;
    for(const key of schema.fields.strings)if(filled(s[key]))d[key]=String(s[key]);
    for(const [key,fields] of Object.entries(schema.records))
      if(s[key]?.length)d[key]=s[key].map(r=>publicRecord(r,fields));
    const included=new Set(events(d).map(r=>r.eventId).filter(Boolean));
    for(const r of d.upcoming||[])if(!included.has(r.relatedEventId))r.relatedEventId='';
  }
  function validate(d){
    const check=(ok)=>{if(!ok)throw Error('Invalid public monitoring data')};
    const dates=(r,keys)=>keys.every(k=>!r[k]||validOrderDate(r[k]));
    for(const [key,fields] of Object.entries(schema.records))if(Object.hasOwn(d,key))
      check(Array.isArray(d[key])&&d[key].every(r=>exactKeys(r,fields)&&fields.every(k=>typeof r[k]==='string')));
    check(!d.finalRecovery||schema.recovery.includes(d.finalRecovery));
    for(const r of d.upcoming||[])check((!r.status||schema.statuses.includes(r.status))&&dates(r,['announcementDate','achievementDate','nextReviewDate']));
    for(const r of d.macroDrivers||[])check(dates(r,['lastReviewed']));
    const records=d.catalysts.concat(d.monitors);
    for(const r of records)check((!r.eventCategory||schema.categories.includes(r.eventCategory))&&dates(r,['eventDate','guidanceDate']));
    for(const [list,key] of [[records,'eventId'],[d.upcoming||[],'catalystId']]){
      const ids=list.map(r=>r[key]).filter(Boolean);
      check(ids.length===new Set(ids).size);
    }
  }

  // Freeze earlier inputs on Apply only. Old records acquire stable IDs when edited or linked.
  function remember(r,old,keys){
    if(!old)return;
    const prior=publicRecord(old,keys);
    if(keys.some(k=>filled(prior[k]))&&keys.some(k=>prior[k]!==String(r[k]??'')))
      r.trackingHistory=[...(old.trackingHistory||[]),{savedOn:today(),prior}];
  }
  function linkEvent(s,c,e){
    c.catalystId||=id('CAT');
    e.eventId||=id('EV');
    e.relatedCatalystId=c.catalystId;
    c.relatedEventId=e.eventId;
  }
  function connect(s,r,isCatalyst,old){
    const pool=events(s),others=s.upcoming;
    const c=isCatalyst?r:others.find(x=>x.catalystId&&x.catalystId===r.relatedCatalystId);
    const ref=c?.relatedEventId;
    let e=isCatalyst?pool.find(x=>ref&&x.eventId===ref):r;
    if(isCatalyst&&/^row-\d+$/.test(ref))e=pool[Number(ref.slice(4))];
    if(isCatalyst&&ref&&!e)throw Error('Choose an existing event or clear the link.');
    if(!isCatalyst&&r.relatedCatalystId&&!c)throw Error('Choose an existing catalyst or clear the link.');
    if(c&&e){
      if(isCatalyst&&e.relatedCatalystId&&e.relatedCatalystId!==c.catalystId||
        !isCatalyst&&c.relatedEventId&&c.relatedEventId!==e.eventId)
        throw Error('That record already has a link. Select a different record.');
    }
    if(old?.achievedEventId&&old.relatedEventId!==ref||old?.generatedEvent&&old.relatedCatalystId!==r.relatedCatalystId)
      throw Error('The link to a confirmed achievement cannot be replaced.');
    if(isCatalyst){
      for(const x of pool)if(x!==e&&r.catalystId&&x.relatedCatalystId===r.catalystId)delete x.relatedCatalystId;
      r.catalystId||=id('CAT');
    }else{
      for(const x of others)if(x!==c&&r.eventId&&x.relatedEventId===r.eventId){
        if(x.achievedEventId===r.eventId)throw Error('Keep the confirmed achievement linked.');
        delete x.relatedEventId;
      }
      r.eventId||=id('EV');
    }
    if(isCatalyst&&r.status==='Achieved'){
      e=e||pool.find(x=>x.relatedCatalystId===r.catalystId||r.achievedEventId&&x.eventId===r.achievedEventId);
      if(!e){
        e={eventId:id('EV'),generatedEvent:true,name:r.name,eventDate:r.achievementDate||'',
          eventCategory:schema.categories.includes(r.category)?r.category:'Other material events',
          notes:r.actualAchievement||'',confirm:'Achieved',eventSource:/^https?:\/\//i.test(r.source)?r.source:''};
        s.catalysts.push(e);
      }else if(e.generatedEvent){
        // Fill omitted results later, but preserve any explicit edit in the log.
        if(!e.eventDate||e.eventDate===old?.achievementDate)e.eventDate=r.achievementDate||e.eventDate;
        if(!e.notes||e.notes===old?.actualAchievement)e.notes=r.actualAchievement||e.notes;
      }
      e.eventId||=id('EV');
      r.achievedEventId=e.eventId;
    }
    if(c&&e)linkEvent(s,c,e);
  }
  function apply(s,scope,snapshot){
    if(!scope?.array)return;
    const {array,index}=scope,r=s[array][index];
    const old=JSON.parse(snapshot).stocks.find(x=>x.id===s.id)?.[array]?.[index];
    const dateKeys=array==='upcoming'?['achievementDate','announcementDate']:
      array==='macroDrivers'?['lastReviewed']:array==='catalysts'?['eventDate','filingDate']:
      r.type==='Management guidance'?['guidanceDate']:eventTypes.includes(r.type)?['eventDate','creditEventDate','orderDate','filingDate']:[];
    if(dateKeys.some(k=>r[k]&&r[k]!==old?.[k]&&(!validOrderDate(r[k])||r[k]>today())))
      throw Error('Enter a date on or before today. Record future milestones in Stage 06.');
    if(array==='upcoming'){
      if(!filled(r.name))throw Error('Enter a catalyst name.');
      if(r.achievementDate&&r.announcementDate&&r.achievementDate<r.announcementDate)throw Error('Achievement precedes the announcement.');
      connect(s,r,true,old);
      remember(r,old,schema.records.upcoming.filter(k=>!['relatedEventId','catalystId'].includes(k)));
    }else if(array==='catalysts'||eventTypes.includes(r.type)){
      if(array==='catalysts'&&!filled(r.name))throw Error('Enter an event title.');
      if(array==='catalysts'&&Values7.kinds.includes(r.eventCategory)&&
        (['sharesBefore','sharesAfter'].some(k=>filled(r[k])&&!pos(r[k]))||r.actionExDate&&(!validOrderDate(r.actionExDate)||r.actionExDate>today())))
        throw Error('Use positive share counts and a valid effective ex-date.');
      connect(s,r,false,old);
    }else if(r.type==='Management guidance'){
      if(r.targetType==='Range'&&num(r.targetValue)!=null&&num(r.targetHigh)!=null&&num(r.targetHigh)<num(r.targetValue))
        throw Error('The upper limit must be at least the lower limit.');
      remember(r,old,['item','guidancePeriod','revisedGuidance','outcome',...schema.fields.guidance]);
    }else if(array==='thesisItems'){
      if(!filled(r.description))throw Error('Enter a rerating thesis.');
      remember(r,old,schema.records.thesisItems);
    }
  }
  return {schema,groups,delivery,period,priority,closed,milestone,timeline,nextMilestone,deliveryStats,
    guidance,available,quarterly,earningsDirection,risk,events,eventDay,eventComplete,shared,publishRow,publish,validate,apply};
})();
