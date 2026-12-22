// Earlier encrypted libraries and public files may still contain review history.
// Accept validated records on import without displaying or republishing them.
const Reviews7=(()=>{
  const names=PUBLIC_SCHEMA.reviewParameters;
  function validate(c){
    if(!c||!exactKeys(c,['previousDate','currentDate','rows'])||!validOrderDate(c.previousDate)||
      !validOrderDate(c.currentDate)||c.previousDate>c.currentDate||!Array.isArray(c.rows)||!c.rows.length||c.rows.length>names.length||
      !c.rows.every(r=>r&&exactKeys(r,['parameter','previous','current','change'])&&names.includes(r.parameter)&&
        Object.values(r).every(v=>typeof v==='string'&&v.trim()))||new Set(c.rows.map(r=>r.parameter)).size!==c.rows.length)
      throw Error('Invalid review comparison');
  }
  const validReview=r=>r&&validOrderDate(r.date)&&r.thesis&&
    ['risks','events','milestones','kpis','guidance'].every(key=>Array.isArray(r[key])&&r[key].every(v=>v&&typeof v==='object'));
  return {validate,validReview};
})();
