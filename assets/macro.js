// Manual series. Never infer observation dates from the publication timestamp.
function macroExtras(){
  return ['Rate','Cpi','Gdp'].flatMap(k=>['source'+k,...Array.from({length:5},(_,i)=>['period'+k+i,'release'+k+i]).flat()]);
}
function macroMetadata(m){
  return Object.fromEntries(macroExtras().filter(k=>typeof m?.[k]==='string'&&m[k].trim()).map(k=>[k,m[k].trim()]));
}
function macroDateLabel(m,key,i,compact=false){
  const value=m['period'+key+i];
  if(!value)return '';
  if(key==='Gdp')return quarterLabel(value)||value;
  const date=new Date(value.length===7?value+'-01':value);
  return isNaN(date)?'':date.toLocaleDateString('en-GB',{timeZone:'UTC',day:key==='Rate'?'numeric':undefined,month:'short',year:compact?'2-digit':'numeric'});
}
function datedMacroFields(s,key,i){
  const name=key==='Rate'?'Decision date':key==='Cpi'?'Observation month':'Quarter ending';
  return f(s,'period'+key+i,name,key==='Rate'?'date':'month')+f(s,'release'+key+i,'Release date','date');
}
function validateMacroDates(m){
  for(const key of ['Rate','Cpi','Gdp']){
    let last='';
    for(let i=0;i<5;i++){
      const period=m['period'+key+i],release=m['release'+key+i];
      if(period&&(!(key==='Rate'?validOrderDate(period):/^\d{4}-(0[1-9]|1[0-2])$/.test(period))||period<=last||period>today()||key==='Gdp'&&!/-(03|06|09|12)$/.test(period)))throw Error('Check '+key+' dates. Use oldest first and quarter-end months for GDP.');
      if(release&&(!validOrderDate(release)||release>today()||period&&release<period))throw Error('Check the release date for '+key+'.');
      if(period)last=period;
    }
  }
}
function macroSourceLine(s,key,i){
  const period=macroDateLabel(s,key,i),release=s['release'+key+i];
  const threshold={Rate:90,Cpi:50,Gdp:125}[key];
  const stale=release&&days(release,today())>threshold;
  const agency=key==='Rate'?'RBI':'MoSPI';
  const target=key==='Rate'?'https://www.rbi.org.in/':'https://www.mospi.gov.in/';
  return `<p class="v5-source">${esc(period||'Period missing')} · ${release?'Released '+date4(release):'Release date missing'}<br>
    ${esc(s['source'+key]||'Source not recorded')} · <a href="${target}" rel="noopener noreferrer" target="_blank">Check ${agency}</a>
    ${stale||!period||!release?`<strong>${stale?'Check for a newer release':'Freshness unverified'}</strong>`:''}</p>`;
}
function dateMacroReview(root,m){
  const dated=['Rate','Cpi','Gdp'].every(k=>{const i=macroSeries(m,k).findLastIndex(v=>v!=null);return m['period'+k+i]&&m['release'+k+i]});
  const summary=root.querySelector('.macro-status31');
  if(!dated&&summary){
    summary.querySelector('h3').textContent='Recorded economic trends';
    summary.insertAdjacentHTML('afterbegin','<p class="v5-caution">Some readings are undated. Check the official releases before interpreting these trends.</p>');
  }
}

