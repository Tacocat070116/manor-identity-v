'use strict';
// Menus keep their original layout and accessible images. Paint the artwork at
// the same dot pitch as the field, including the portraits cut from sprite sheets.
(()=>{
  const engraving='.slot.engraved,.item-detail.engraved';
  const selector='img,.boss-art>span,.cover-art,.ending-image,.dash-mark,.ward-icon,'+engraving;
  const canv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const surfaces=new Map(),sources=new Map(),visible=new Set(),dirty=new Set();
  let queued=false;

  // An isolated ink in a flat patch should occupy one world cell even when
  // its parent image is enlarged. All colours come from the original sprite.
  function liftDots(surface){
    const {width:w,height:h}=surface,ctx=surface.getContext('2d');
    const frame=ctx.getImageData(0,0,w,h),cols=new Uint32Array(frame.data.buffer);
    const dots=[];
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x,ink=cols[i],base=cols[i-1];
      if(ink===base||frame.data[i*4+3]!==255||frame.data[(i-1)*4+3]!==255)continue;
      if(cols[i+1]===base&&cols[i-w]===base&&cols[i+w]===base&&
          cols[i-w-1]===base&&cols[i-w+1]===base&&cols[i+w-1]===base&&cols[i+w+1]===base){
        dots.push([x,y,ink,base]);
      }
    }
    if(dots.length){
      for(const [x,y,,base] of dots)cols[y*w+x]=base;
      ctx.putImageData(frame,0,0);
    }
    return dots;
  }

  function artwork(img,region,w,h){
    const k=[img.src,...region,w,h].join('|');
    if(surfaces.has(k))return surfaces.get(k);
    const [x,y,sw,sh]=region;
    const source=canv(sw,sh);
    source.getContext('2d').drawImage(img,x,y,sw,sh,0,0,sw,sh);
    const accents=w>sw&&h>sh?liftDots(source):[];
    const target=canv(w,h),ctx=target.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(source,0,0,w,h);
    if(accents.length){
      const frame=ctx.getImageData(0,0,w,h),cells=new Uint32Array(frame.data.buffer);
      for(const [x,y,ink] of accents)cells[Math.floor((y+.5)*h/sh)*w+Math.floor((x+.5)*w/sw)]=ink;
      ctx.putImageData(frame,0,0);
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
  // The shield, engraving glint and ability glyphs are authored in CSS. Sample those same
  // polygons, rounded rectangles and square shadow stamps at world-cell centres.
  function glyphLayer(style,single){
    const w=parseFloat(style.width),h=parseFloat(style.height);
    const left=single?0:parseFloat(style.left),top=single?0:parseFloat(style.top);
    if(style.display==='none'||(!single&&style.content==='none')||!(w>0&&h>0))return [];
    const path=new Path2D(),clip=single?style.getPropertyValue('--mark-outline').trim():style.clipPath;
    const length=(str,size)=>parseFloat(str)*(str.endsWith('%')?size/100:1);
    if(clip.startsWith('polygon(')){
      for(const [i,point] of clip.slice(8,-1).split(',').entries()){
        const [x,y]=point.trim().split(/\s+/);
        path[i?'lineTo':'moveTo'](length(x,w),length(y,h));
      }
      path.closePath();
    }else if(parseFloat(style.borderTopLeftRadius)>0){
      const radii=[style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius];
      path.roundRect(0,0,w,h,radii.map(r=>({x:length(r,w),y:length(r,h)})));
    }else path.rect(0,0,w,h);
    const layers=[];
    // These glyphs use only hard, zero-blur shadows.
    const shadows=Array.from(style.boxShadow.matchAll(/(rgba?\([^)]+\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px/g));
    for(const [,ink,x,y] of shadows.reverse())layers.push({path,x:left+Number(x),y:top+Number(y),ink});
    layers.push({path,x:left,y:top,ink:single?style.getPropertyValue('--mark-ink').trim():style.backgroundColor});
    return layers;
  }

  function glyph(el,w,h,width,height){
    const shield=el.matches('.ward-icon'),star=el.matches(engraving),button=el.parentElement;
    const key=['glyph',shield?'shield':star?'engraving':button.dataset.bottle||'dash',button.className,button.disabled,w,h].join('/');
    if(surfaces.has(key))return surfaces.get(key);
    const ctx=canv(w,h).getContext('2d');
    const layers=shield||star?glyphLayer(getComputedStyle(el,star?'::before':null),true):
      [...glyphLayer(getComputedStyle(el,'::before'),false),...glyphLayer(getComputedStyle(el,'::after'),false)];
    for(const layer of layers){
      ctx.fillStyle=layer.ink;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(ctx.isPointInPath(layer.path,(x+.5)*width/w-layer.x,(y+.5)*height/h-layer.y))ctx.fillRect(x,y,1,1);
      }
    }
    const value='url("'+ctx.canvas.toDataURL()+'")';
    if(surfaces.size>=240)surfaces.delete(surfaces.keys().next().value);
    surfaces.set(key,value);
    return value;
  }

  function paint(el,pitch,field){
    if(!el.isConnected||!visible.has(el))return;
    const cs=getComputedStyle(el),rect=el.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    if(el.matches(engraving)){
      const star=getComputedStyle(el,'::before');
      const width=parseFloat(star.width),height=parseFloat(star.height);
      const w=Math.max(1,Math.round(width/pitch)),h=Math.max(1,Math.round(height/pitch));
      el.style.setProperty('--glint-art',glyph(el,w,h,width,height));
      el.style.setProperty('--glint-size',(w*pitch)+'px '+(h*pitch)+'px');
      el.classList.add('fitted-glint');
      return;
    }
    const photo=el.matches('.cover-art,.ending-image'),sprite=el.dataset.pixelSheet;
    const mark=el.matches('.ward-icon,.dash-mark');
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
    const scale=photo?Math.max(width/sw,height/sh):Math.min(width/sw,height/sh);
    const dots=n=>Math.max(1,(photo?Math.ceil:Math.round)(n*scale/pitch));
    const w=dots(sw),h=dots(sh);
    const cssW=w*pitch,cssH=h*pitch;
    const style=el.style;
    style.setProperty('--pixel-art',mark?glyph(el,w,h,width,height):artwork(img,[sx,sy,sw,sh],w,h));
    style.setProperty('--pixel-size',cssW+'px '+cssH+'px');
    if(!photo){
      const align=(n,start)=>start+pitch*Math.round((n-start)/pitch);
      const x=align(rect.left+bl+left+(width-cssW)/2,field.left)-rect.left-bl;
      const y=align(rect.top+bt+top+(height-cssH)/2,field.top)-rect.top-bt;
      style.setProperty('--pixel-at',x+'px '+y+'px');
      if(el.matches('.heart-slot img+img')){
        const remaining=1-px('--missing')/100;
        style.setProperty('--heart-cut',Math.max(0,width-x-Math.round(remaining*w)*pitch)+'px');
      }
      el.classList.add('fitted-pixel-art');
    }
  }
  function schedule(el){
    dirty.add(el);if(queued)return;
    queued=true;requestAnimationFrame(()=>{
      queued=false;
      const pitch=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--world-dot'));
      const field=document.getElementById('stage').getBoundingClientRect();
      if(pitch>0)for(const node of dirty)paint(node,pitch,field);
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
  // fastHUD can assign the current bottle repeatedly while the game ticks.
  // Redraw this glyph only when its appearance has actually changed.
  const dash=document.getElementById('dash'),mark=dash.querySelector('.dash-mark');
  let previous='';
  new MutationObserver(()=>{
    const key=[dash.className,dash.disabled,dash.dataset.bottle].join('|');
    if(key!==previous){previous=key;if(visible.has(mark))schedule(mark)}
  }).observe(dash,{attributes:true,attributeFilter:['class','disabled','data-bottle']});
  visit(document.body,true);
})();
