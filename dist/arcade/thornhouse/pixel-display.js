'use strict';
// A texture cell is either repeated a whole number of times or sampled at
// a whole-number stride. Only the final conversion to CSS units uses the DPR.
function thornPixelFit(width,height,roomWidth,roomHeight,cover=false){
  const fit=cover?Math.max(roomWidth/width,roomHeight/height):Math.min(roomWidth/width,roomHeight/height);
  const repeat=Math.max(1,cover?Math.ceil(fit):Math.floor(fit));
  const stride=Math.max(1,cover?Math.floor(1/fit):Math.ceil(1/fit));
  return {repeat,stride,width:Math.ceil(width/stride)*repeat,height:Math.ceil(height/stride)*repeat};
}

// Decimate at a fixed stride. Browser sampling at a half-texel boundary
// can otherwise alternate between adjacent pixels in the same source column.
function thornDecimate(source,output,stride){
  const {width,height}=source.canvas;
  const pixels=new Uint32Array(source.getImageData(0,0,width,height).data.buffer);
  const target=new Uint32Array(output.data.buffer),middle=Math.floor(stride/2);
  for(let row=0;row<output.height;row++){
    const from=Math.min(height-1,row*stride+middle)*width;
    for(let col=0;col<output.width;col++){
      target[row*output.width+col]=pixels[from+Math.min(width-1,col*stride+middle)];
    }
  }
}

(()=>{
  const world=document.getElementById('world'),frame=world.parentElement.parentElement;
  const style=document.documentElement.style;
  let previousWidth=0,previousHeight=0,previousDpr=0,small;
  function fitPreview(fit){
    if(fit.stride===1){
      if(small){small.remove();small=null;world.presentPixels=null}
      return;
    }
    if(!small){
      small=document.createElement('canvas');
      small.className='field-sample';
      small.setAttribute('aria-hidden','true');
      world.after(small);
    }
    small.width=fit.width;small.height=fit.height;
    const out=small.getContext('2d'),frame=out.createImageData(fit.width,fit.height);
    world.presentPixels=()=>{
      thornDecimate(world.getContext('2d'),frame,fit.stride);
      out.putImageData(frame,0,0);
    };
    if(!world.hidden)world.presentPixels();
  }
  function publishPitch(){
    // Measure the containing frame. Measuring the fitted stage instead would
    // prevent it from growing when another integer zoom level becomes possible.
    const immersive=document.documentElement.classList.contains('immersive-play');
    // Computed dimensions are in the unrotated coordinate system. On the title
    // page the frame height is derived from the fitted width, so ignore it.
    const box=getComputedStyle(frame),dpr=window.devicePixelRatio||1;
    const width=parseFloat(box.width),height=immersive?parseFloat(box.height):Infinity;
    if(!(width>0&&height>0)||(width===previousWidth&&height===previousHeight&&dpr===previousDpr))return;
    previousWidth=width;previousHeight=height;previousDpr=dpr;
    const fit=thornPixelFit(world.width,world.height,Math.max(1,Math.floor(width*dpr)),Math.max(1,Math.floor(height*dpr)));
    fitPreview(fit);
    style.setProperty('--field-width',fit.width/dpr+'px');
    style.setProperty('--field-margin',Math.floor((width-fit.width/dpr)/2)+'px');
    style.setProperty('--field-height',fit.height/dpr+'px');
    style.setProperty('--world-dot',fit.repeat/dpr+'px');
    window.dispatchEvent(new Event('thorn-pixel-pitch'));
  }
  function watchDensity(){
    const resolution=window.matchMedia('(resolution: '+window.devicePixelRatio+'dppx)');
    resolution.addEventListener('change',()=>{publishPitch();watchDensity()},{once:true});
  }
  new ResizeObserver(publishPitch).observe(frame);
  window.addEventListener('resize',publishPitch);
  watchDensity();
  publishPitch();
})();
