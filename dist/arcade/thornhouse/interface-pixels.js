'use strict';
// Menus keep their original layout and accessible images. Paint the artwork at
// the same dot pitch as the field, including boss portraits cut from sprite sheets.
(()=>{
  const selector='img,.boss-art>span,.cover-art,.ending-image,.ward-icon';
  const canv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const surfaces=new Map(),sources=new Map(),visible=new Set(),dirty=new Set();
  let queued=false;

  function artwork(img,region,fit){
    const {repeat,stride,width,height}=fit;
    const k=[img.src,...region,repeat,stride].join('|');
    if(surfaces.has(k))return surfaces.get(k);
    const [x,y,sw,sh]=region;
    const target=canv(width,height),ctx=target.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    // Extend the destination in whole samples on both axes for odd-sized
    // frames. Clamp the final sample to this cell, never its atlas neighbour.
    if(stride===1)ctx.drawImage(img,x,y,sw,sh,0,0,width,height);
    else{
      const src=canv(sw,sh).getContext('2d');
      src.drawImage(img,x,y,sw,sh,0,0,sw,sh);
      const data=ctx.createImageData(width,height);
      thornDecimate(src,data,stride);
      ctx.putImageData(data,0,0);
    }
    const value='url("'+target.toDataURL()+'")';
    if(surfaces.size>=240)surfaces.delete(surfaces.keys().next().value);
    surfaces.set(k,value);
    return value;
  }
  function sourceOf(url){
    let img=sources.get(url);
    if(!img){
      img=new Image();sources.set(url,img);
      img.onload=()=>{for(const el of visible)if(el.tagName!=='IMG')schedule(el)};
      img.src=url;
    }
    return img;
  }
  // Sample the ward's CSS outline at world-cell centres.
  function wardGlyph(style,w,h,width,height){
    const clip=style.getPropertyValue('--mark-outline').trim(),ink=style.getPropertyValue('--mark-ink').trim();
    const key=['ward',clip,ink,w,h,width,height].join('/');
    if(surfaces.has(key))return surfaces.get(key);
    const ctx=canv(w,h).getContext('2d'),path=new Path2D();
    const length=(str,size)=>parseFloat(str)*(str.endsWith('%')?size/100:1);
    if(clip.startsWith('polygon(')){
      for(const [i,point] of clip.slice(8,-1).split(',').entries()){
        const [x,y]=point.trim().split(/\s+/);
        path[i?'lineTo':'moveTo'](length(x,width),length(y,height));
      }
      path.closePath();
    }else path.rect(0,0,width,height);
    ctx.fillStyle=ink;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(ctx.isPointInPath(path,(x+.5)*width/w,(y+.5)*height/h))ctx.fillRect(x,y,1,1);
    }
    const value='url("'+ctx.canvas.toDataURL()+'")';
    if(surfaces.size>=240)surfaces.delete(surfaces.keys().next().value);
    surfaces.set(key,value);
    return value;
  }

  function paint(el,pitch,field,turned){
    if(!el.isConnected||!visible.has(el))return;
    const cs=getComputedStyle(el),rect=ThornControls.logicalRect(el,turned);
    if(!rect.width||!rect.height)return;
    const photo=el.matches('.cover-art,.ending-image'),sprite=el.dataset.pixelSheet;
    const mark=el.matches('.ward-icon');
    const img=mark?null:el.tagName==='IMG'?el:sourceOf(sprite||(el.classList.contains('dawn')?'art/dawn.png':'art/conservatory.png'));
    if(img&&(!img.complete||!img.naturalWidth))return;
    const px=k=>parseFloat(cs.getPropertyValue(k))||0;
    const left=px('padding-left'),top=px('padding-top'),bl=px('border-left-width'),bt=px('border-top-width');
    const width=rect.width-bl-left-px('border-right-width')-px('padding-right');
    const height=rect.height-bt-top-px('border-bottom-width')-px('padding-bottom');
    if(width<=0||height<=0)return;
    let sx=0,sy=0,sw=mark?width:img.naturalWidth,sh=mark?height:img.naturalHeight;
    if(sprite){
      const [cols,rows,x,y]=el.dataset.pixelFrame.split(',').map(Number);
      sw/=cols;sh/=rows;sx=x*sw;sy=y*sh;
    }
    // Frame illustrations fill their background just as in the original UI.
    // Clip using CSS background-position, allowing different mobile crops.
    const space=n=>Math.max(1,(photo?Math.ceil:Math.floor)(n/pitch));
    const fit=mark?{width:space(width),height:space(height)}:thornPixelFit(sw,sh,space(width),space(height),photo);
    const {width:w,height:h}=fit;
    const cssW=w*pitch,cssH=h*pitch;
    const style=el.style;
    style.setProperty('--pixel-art',mark?wardGlyph(cs,w,h,width,height):artwork(img,[sx,sy,sw,sh],fit));
    style.setProperty('--pixel-size',cssW+'px '+cssH+'px');
    if(!photo){
      const align=(n,start)=>start+pitch*Math.round((n-start)/pitch);
      const x=align(rect.left+bl+left+(width-cssW)/2,field.left)-rect.left-bl;
      const y=align(rect.top+bt+top+(height-cssH)/2,field.top)-rect.top-bt;
      style.setProperty('--pixel-at',x+'px '+y+'px');
      el.classList.add('fitted-pixel-art');
    }
  }
  function schedule(el){
    dirty.add(el);if(queued)return;
    queued=true;requestAnimationFrame(()=>{
      queued=false;
      const pitch=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--world-dot'));
      const turned=ThornControls.rotated();
      const field=ThornControls.logicalRect(document.getElementById('stage'),turned);
      if(pitch>0)for(const node of dirty)paint(node,pitch,field,turned);
      dirty.clear();
    });
  }
  const resize=new ResizeObserver(entries=>{for(const {target} of entries)if(visible.has(target))schedule(target)});
  const intersection=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting){visible.add(target);schedule(target)}else visible.delete(target);
    }
  });
  function visit(root,add){
    if(root.nodeType!==1)return;
    const children=[...root.querySelectorAll(selector)];if(root.matches(selector))children.push(root);
    for(const node of children){
      if(add){intersection.observe(node);resize.observe(node)}
      else{intersection.unobserve(node);resize.unobserve(node);visible.delete(node);dirty.delete(node)}
    }
  }
  new MutationObserver(changes=>{
    for(const m of changes){
      if(m.type==='attributes'){
        if(m.target.classList.contains('fitted-pixel-art'))m.target.classList.remove('fitted-pixel-art');
        if(visible.has(m.target))schedule(m.target);
      }else if(m.addedNodes.length||m.removedNodes.length){
        for(const n of m.removedNodes)visit(n,false);
        for(const n of m.addedNodes)visit(n,true);
      }
    }
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  document.addEventListener('load',e=>{if(visible.has(e.target))schedule(e.target)},true);
  const refit=()=>{for(const el of visible)schedule(el)};
  window.addEventListener('resize',refit);
  window.addEventListener('thorn-pixel-pitch',refit);
  visit(document.body,true);
})();
