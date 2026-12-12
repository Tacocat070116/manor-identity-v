'use strict';
// Ask from the Start gesture. The CSS viewport also works when the browser
// rejects fullscreen or implements neither orientation API.
function createThornPlayDisplay(modal,onFullscreenExit){
  const root=document.documentElement,orientation=window.screen?.orientation;
  const current=()=>document.fullscreenElement||document.webkitFullscreenElement;
  let session=null,owner=null,wasFullscreen=false;
  function unlock(){
    try{orientation?.unlock?.()}catch{}
  }
  function landscape(run){
    if(run.lockRequested||!orientation?.lock)return;
    run.lockRequested=true;
    try{
      Promise.resolve(orientation.lock('landscape')).then(()=>{
        if(!session?.lockRequested)unlock();
      },()=>{run.lockRequested=false});
    }catch{run.lockRequested=false}
  }
  function release(){
    if(!owner||current()!==root)return;
    owner=null;
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    try{Promise.resolve(exit?.call(document)).catch(()=>{})}catch{}
  }
  function changed(){
    const active=current()===root,entered=!wasFullscreen&&active,exited=wasFullscreen&&!active;
    wasFullscreen=active;
    if(active){
      if(!session){release();return}
      landscape(session);
      // WebKit may have placed the new fullscreen document above the open picker.
      if(entered&&modal.open){
        const focused=document.activeElement;
        modal.close();modal.showModal();
        if(modal.contains(focused))focused.focus({preventScroll:true});
      }
    }else if(exited){
      owner=null;
      if(session){
        if(session.lockRequested){session.lockRequested=false;unlock()}
        onFullscreenExit();
      }
    }
  }
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  function enter(){
    if(session)return;
    const run={lockRequested:false};
    session=run;
    root.classList.add('immersive-play');
    const request=root.requestFullscreen||root.webkitRequestFullscreen;
    wasFullscreen=current()===root;
    if(current()||!request){landscape(run);return}
    owner=run;
    function denied(){
      if(owner===run)owner=null;
      if(session===run)landscape(run);
    }
    try{
      const pending=root.requestFullscreen?request.call(root,{navigationUI:'hide'}):request.call(root);
      pending?.then(changed,denied);
    }catch{denied()}
  }
  function leave(){
    if(!session)return;
    const previous=session;
    session=null;
    root.classList.remove('immersive-play');
    if(previous.lockRequested)unlock();
    release();
  }
  return {enter,leave};
}
