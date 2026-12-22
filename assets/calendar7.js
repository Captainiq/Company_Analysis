// Read the active library each time the dialog opens. No secondary dates or saved list.
const Calendar7=(()=>{
  const dialog=$('calendar76'),T=Tracking7;
  const filters={company:'Company',sector:'Sector',priority:'Priority',type:'Catalyst type',period:'Expected period',status:'Status'};
  const dateLabel=d=>validOrderDate(d)?date4(d):'';
  function collect(now=today()){
    const owner=canManage()&&!previewSession;
    const studies=owner?state.stocks:(publicData?.details||[]);
    return studies.flatMap((study,i)=>{
      if(!study||owner&&!SwingData.vftc(study)||!owner&&profileOnly(study))return [];
      const company=study.company||study.ticker||'Unnamed company',sector=sectorLabel(study.sector);
      const saved=publicReader()&&savedStudies.has(studyKey(publicData.watchlist[i]));
      const row=(name,type,status,priority,period,review,key,closed)=>{
        const when=T.period(period),due=validOrderDate(review)?review:'';
        const overdue=!closed&&(status==='Overdue for review'||(due?due<now:when&&when.end<now));
        return {i,company,sector,saved,name,type,status:status||'Not assessed',priority:priority||'Unassigned',
          period:period||'Event-based',when,due,key,overdue:!!overdue};
      };
      const entries=study.upcoming.map((r,j)=>row(r.name,r.category||'Other milestone',r.status,r.priority,r.expectedPeriod,r.nextReviewDate,'upcoming'+j,T.closed(r)));
      study.thesisItems.forEach((r,j)=>{
        if(filled(r.expectedPeriod))entries.push(row(r.description,'Rerating thesis',r.status,r.priority,r.expectedPeriod,'','thesis'+j,T.closed(r)));
      });
      for(const {row:r,result} of T.deliveryStats(study,now).rows){
        if(!filled(r.guidancePeriod)||['Unavailable','Withdrawn'].includes(result))continue;
        entries.push(row(r.item||r.revisedGuidance,'Management guidance',result,'',r.guidancePeriod,'','guidance'+study.monitors.indexOf(r),
          ['Achieved','Missed','Partially achieved'].includes(result)));
      }
      return entries;
    }).sort((a,b)=>(a.when?.start||'9999').localeCompare(b.when?.start||'9999')||T.priority(a)-T.priority(b)||a.company.localeCompare(b.company));
  }
  function open(){
    if(!accessMode||editing||dialog.open)return;
    if(publicReader())readSaved();
    const owner=canManage(),context=previewSession;
    const all=collect(),exact=all.filter(r=>r.when?.exact);
    let month=(exact.find(r=>r.period>=today())||exact.at(-1))?.period.slice(0,7)||today().slice(0,7);
    let mode='agenda',selected='',showFilters=false;
    const select=([k,label])=>`<label>${label}<select name="${k}"><option value="">All</option>${[...new Set(all.map(r=>r[k]).filter(Boolean))]
      .sort((a,b)=>a.localeCompare(b)).map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></label>`;
    dialog.innerHTML=`<div class="calTop76"><div><small>${owner?'Private workspace':context?'Frozen guest preview':'Published research'} · Stage 06</small>
      <h2 id="calendarTitle76">Catalyst Calendar</h2></div><button type="button" data-close76 aria-label="Close catalyst calendar">×</button></div>
      <div class="calBody76"><div class="tools76"><div class="tabs76"><button data-mode="agenda">Agenda</button><button data-mode="calendar">Calendar</button></div>
      <button type="button" aria-expanded="false" aria-controls="filters76" data-filter76>Filters</button><span role="status"></span></div>
      <form id="filters76" hidden>${Object.entries(filters).map(select).join('')}
      <div class="tools76">${publicReader()?'<label><input name="saved" type="checkbox">Saved companies</label>':''}
      <label><input name="overdue" type="checkbox">Overdue reviews</label><button type="reset">Clear filters</button></div></form>
      <div id="calendarResults76"></div></div>`;
    const form=dialog.querySelector('form'),output=$('calendarResults76');
    const items=(list)=>list.map(r=>`<button type="button" class="calRecord76" data-row76="${all.indexOf(r)}">
      <span>${esc(r.when?.label||r.period)}<small>${esc(r.type)}</small></span>
      <span><strong>${esc(r.name||'Untitled milestone')}</strong><small>${esc(r.company)} · ${esc(r.sector)}</small></span>
      <span>${esc(r.status)}<small>${esc(r.priority)}${r.due?' · Review '+dateLabel(r.due):''}</small>${r.overdue?'<b>Overdue for review</b>':''}</span></button>`).join('');
    const group=(title,rows)=>rows.length?`<section><h3>${esc(title)} <small>${rows.length}</small></h3>${items(rows)}</section>`:'';
    function grid(rows){
      const first=new Date(month+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7;
      const length=new Date(Date.parse(monthShift(month,1)+'-01T00:00:00Z')-86400000).getUTCDate();
      return `<div class="tools76 calMonth76"><button data-shift="-1" aria-label="Previous month">←</button>
        <input type="month" min="1900-01" max="2199-12" aria-label="Calendar month" value="${month}">
        <button data-shift="1" aria-label="Next month">→</button></div>
        <div class="calGrid76">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<span>'+d+'</span>').join('')}${'<span></span>'.repeat(offset)}
        ${Array.from({length},(_,j)=>{
          const day=month+'-'+String(j+1).padStart(2,'0'),n=rows.filter(r=>r.period===day).length;
          return n?`<button type="button" aria-label="${date4(day)}, ${n} scheduled" data-day="${day}" aria-pressed="${selected===day}">${j+1}<b>${n}</b></button>`:`<span>${j+1}</span>`;
        }).join('')}</div><p class="caption76">Choose a highlighted day to filter, or select it again to see the month.</p>`;
    }
    function renderList(){
      const f=new FormData(form);
      const list=all.filter(r=>Object.keys(filters).every(k=>!f.get(k)||r[k]===f.get(k))&&(!f.has('saved')||r.saved)&&(!f.has('overdue')||r.overdue));
      const dated=list.filter(r=>r.when?.exact);
      const visible=mode==='agenda'?dated:dated.filter(r=>selected?r.period===selected:r.period.startsWith(month));
      const approximate=list.filter(r=>r.when&&!r.when.exact),uncertain=list.filter(r=>!r.when);
      dialog.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
      dialog.querySelector('[role=status]').textContent=list.length+' of '+all.length+' entries';
      output.innerHTML=(mode==='calendar'?grid(dated):'')+
        (!all.length?'<p>No Stage 06 milestones or guidance periods are available in this view.</p>':
          !list.length?'<p>No entries match these filters.</p>':
          (group('Scheduled dates',visible)||(mode==='calendar'?'<p>No exact dates in this month.</p>':''))+
          group('Approximate periods · all months',approximate)+group('Event-based or undated',uncertain));
    }
    form.onchange=()=>{
      selected='';
      const f=new FormData(form);
      const first=exact.find(r=>Object.keys(filters).every(k=>!f.get(k)||r[k]===f.get(k))&&(!f.has('saved')||r.saved)&&(!f.has('overdue')||r.overdue));
      if(first)month=first.period.slice(0,7);
      renderList();
    };
    form.onreset=()=>queueMicrotask(form.onchange);
    form.onsubmit=e=>e.preventDefault();
    dialog.onchange=e=>{
      const el=e.target;
      if(el.type==='month'&&el.value&&el.validity.valid){month=el.value;selected='';renderList();output.querySelector('[type=month]').focus()}
    };
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||b.type==='reset')return;
      if(b.hasAttribute('data-close76'))return dialog.close();
      if(b.hasAttribute('data-filter76')){
        showFilters=!showFilters;form.hidden=!showFilters;b.setAttribute('aria-expanded',String(showFilters));return;
      }
      const {day,shift,row76}=b.dataset;
      if(row76!=null){
        const record=all[Number(row76)];
        if(!record||owner!==canManage()||previewSession!==context||!accessMode)return;
        dialog.close();
        if(owner)openCompany(state.stocks[record.i].id);else openPublished(record.i);
        goto(5);
        const fold=$('readview').querySelector(`[data-disclosure-key$=":${record.key}"]`);
        if(fold){
          if(fold.matches('details'))fold.open=true;
          (fold.querySelector('summary')||fold).focus({preventScroll:true});
          fold.scrollIntoView({block:'center'});
        }
        return;
      }
      if(b.dataset.mode){mode=b.dataset.mode;selected=''}
      if(day)selected=day===selected?'':day;
      if(shift){const m=monthShift(month,+shift);if(m>='1900-01'&&m<='2199-12')month=m;selected=''}
      renderList();
      if(day||shift)output.querySelector(day?`[data-day="${day}"]`:`[data-shift="${shift}"]`)?.focus({preventScroll:true});
    };
    dialog.onclose=()=>{
      if(dialog.open)return;
      dialog.replaceChildren();dialog.onclick=dialog.onchange=null;
      if(location.hash==='#calendar')history.replaceState(null,'','#watchlist');
    };
    renderList();dialog.showModal();dialog.scrollTop=0;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-calendar76],[data-short76]');
    if(!b)return;
    menu31(false);
    if(b.hasAttribute('data-calendar76'))return open();
    if(!publicReader())return;
    if(b.dataset.short76==='owner'){location.hash='owner';return}
    viewTo('public');
    if(b.dataset.short76==='saved')return savedDialog();
    if(readerSelection.size>=2)return compareStudies();
    readerMode='research';render();
    const box=document.querySelector('[data-compare]');
    if(box){box.focus();box.scrollIntoView({block:'center'})}
    toast('Select two or three studies, then choose Compare.');
  });
  return {collect,open};
})();
