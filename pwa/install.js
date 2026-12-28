(() => {
  const install=document.getElementById('installApp');
  const standalone=matchMedia('(display-mode: standalone)');
  let prompt;
  const sync=()=>{install.hidden=standalone.matches||!!navigator.standalone};
  sync();
  standalone.addEventListener?.('change',sync);
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    prompt=event;
    sync();
  });
  window.addEventListener('appinstalled',()=>{prompt=null;install.hidden=true});
  install.onclick=async()=>{
    if(prompt){
      const event=prompt;
      prompt=null;
      try{await event.prompt();return}catch{}
    }
    document.getElementById('installHelp').showModal();
  };
  const note=document.getElementById('offlineNote');
  function status(){
    const cached=document.documentElement.hasAttribute('data-cached-research');
    note.hidden=navigator.onLine&&!cached;
    note.textContent=!navigator.onLine?'Offline · Cloud updates paused. Published prices may be stale.':
      'Saved research · Refresh to check for updates.';
  }
  window.addEventListener('research-cache',status);
  window.addEventListener('offline',status);
  window.addEventListener('online',()=>{
    status();
    if(!accessMode||accessMode==='guest'&&view==='public')refreshPublic4();
  });
  status();
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
      console.warn('Offline app installation unavailable.');
    });
  }
})();
