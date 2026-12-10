'use strict';
// The browser scales the finished world once. UI art uses that same logical
// dot size, including while the title hides the world canvas.
(()=>{
  const world=document.getElementById('world'),stage=world.parentElement;
  let previousWidth=0;
  function publishPitch(){
    const width=stage.getBoundingClientRect().width;
    if(width<=0||width===previousWidth)return;
    previousWidth=width;
    document.documentElement.style.setProperty('--world-dot',(width/world.width)+'px');
    window.dispatchEvent(new Event('thorn-pixel-pitch'));
  }
  new ResizeObserver(publishPitch).observe(stage);
  publishPitch();
})();
