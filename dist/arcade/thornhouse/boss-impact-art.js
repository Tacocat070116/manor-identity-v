'use strict';
const ThornBossImpactArt=(()=>{
  // Each strip is painted in court-finale order. Travel points right in the
  // channel and weapon strips. Floor impacts keep their lighting in world space.
  const frames=8, bosses=39;
  function sheet(name,revision,width,height){
    const image=typeof Image==='undefined'?null:new Image();
    if(image)image.src='art/'+name+'.png?v='+revision;
    return {image,width,height};
  }
  const impacts=sheet('court-impact-pixels','52bf8bc1e7e1',72,72);
  const channels=sheet('court-channel-pixels','228001a75386',36,18);
  const weapons=sheet('court-ordnance-pixels','7b5a732d0551',36,26);
  function loaded(atlas){
    return !!atlas.image&&atlas.image.complete!==false&&atlas.image.width===atlas.width*frames;
  }
  function frameAt(progress){
    return Math.min(frames-1,Math.max(0,Math.floor((progress||0)*frames)));
  }
  // Resample each pose on the world lattice before compositing it. Canvas
  // rotation can add fractional coverage even with image smoothing disabled.
  const cells=new WeakMap(),tiles=new Map();
  let tilePixels=0;
  function surface(w,h){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas;
  }
  function sourceCell(image,sx,sy,sw,sh){
    let entries=cells.get(image);
    if(!entries){entries=new Map();cells.set(image,entries)}
    const key=[sx,sy,sw,sh].join('/');
    let cell=entries.get(key);
    if(cell)return cell;
    const c=surface(sw,sh).getContext('2d',{willReadFrequently:true});
    c.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
    const colors=new Uint32Array(c.getImageData(0,0,sw,sh).data.buffer);
    const base=colors.slice(),dots=[];
    // Separate solitary highlights and flecks from their backing material so
    // each can be placed once after a warning changes size or orientation.
    for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
      const i=y*sw+x,v=colors[i];
      if(!v)continue;
      const left=x?colors[i-1]:0,right=x+1<sw?colors[i+1]:0;
      const up=y?colors[i-sw]:0,down=y+1<sh?colors[i+sw]:0;
      if(left===v||right===v||up===v||down===v)continue;
      if(left===right&&(left===up||left===down))base[i]=left;
      else if(up===down&&(up===left||up===right))base[i]=up;
      else continue;
      dots.push(i);
    }
    cell={colors,base,dots,key:image.src+'/'+key};
    if(entries.size>=64)entries.delete(entries.keys().next().value);
    entries.set(key,cell);return cell;
  }
  function blit(c,image,sx,sy,sw,sh,x,y,w,h,heading=0,flip=false){
    w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
    // The angular cache precision is finer than one dot at the farthest corner.
    const precision=2*Math.max(w,h);
    const angle=Math.round(Math.atan2(Math.sin(heading),Math.cos(heading))*precision);
    const cell=sourceCell(image,sx,sy,sw,sh),key=[cell.key,w,h,angle,flip].join('/');
    let tile=tiles.get(key);
    if(!tile){
      const co=Math.cos(angle/precision),si=Math.sin(angle/precision),sign=flip?-1:1;
      const halfW=Math.ceil((Math.abs(co)*w+Math.abs(si)*h)/2);
      const halfH=Math.ceil((Math.abs(si)*w+Math.abs(co)*h)/2);
      const canvas=surface(2*halfW,2*halfH),ctx=canvas.getContext('2d');
      const data=ctx.createImageData(canvas.width,canvas.height),out=new Uint32Array(data.data.buffer);
      const changed=w!==sw||h!==sh||angle!==0;
      const source=changed?cell.base:cell.colors;
      for(let row=0;row<canvas.height;row++){
        const dy=row+.5-halfH;
        for(let col=0;col<canvas.width;col++){
          const dx=col+.5-halfW;
          const u=Math.floor((sign*(co*dx+si*dy)/w+.5)*sw);
          const v=Math.floor(((-si*dx+co*dy)/h+.5)*sh);
          if(u>=0&&u<sw&&v>=0&&v<sh)out[row*canvas.width+col]=source[v*sw+u];
        }
      }
      if(changed)for(const i of cell.dots){
        const dx=sign*((i%sw+.5)/sw-.5)*w,dy=((Math.floor(i/sw)+.5)/sh-.5)*h;
        const col=Math.floor(halfW+co*dx-si*dy),row=Math.floor(halfH+si*dx+co*dy);
        out[row*canvas.width+col]=cell.colors[i];
      }
      ctx.putImageData(data,0,0);
      tile={canvas,halfW,halfH};tiles.set(key,tile);tilePixels+=out.length;
      while((tilePixels>512*1024||tiles.size>192)&&tiles.size>1){
        const oldest=tiles.keys().next().value,old=tiles.get(oldest).canvas;
        tilePixels-=old.width*old.height;tiles.delete(oldest);
      }
    }else{
      tiles.delete(key);tiles.set(key,tile);
    }
    c.drawImage(tile.canvas,Math.round(x)-tile.halfW,Math.round(y)-tile.halfH);
  }
  function paint(c,atlas,id,x,y,w,h,heading,frame,flip){
    if(!loaded(atlas)||!Number.isInteger(id?.slot)||id.slot<0||id.slot>=bosses||w<=0||h<=0)return false;
    const {width,height,image}=atlas;
    blit(c,image,frame*width,id.slot*height,width,height,x,y,w,h,heading,flip);
    return true;
  }
  function impact(c,id,x,y,diameter,progress,variant=0){
    // The paint fits inside a radius of 29 native pixels about the contact.
    const size=diameter*1.19;
    return paint(c,impacts,id,x,y,size,size,0,frameAt(progress),!!(variant&1));
  }
  function track(c,id,x,y,length,width,heading,progress,variant=0){
    return paint(c,channels,id,x,y,length,width,heading,(frameAt(progress)+(variant&3))%frames,false);
  }
  function object(c,id,x,y,length,heading=0,progress=0){
    return paint(c,weapons,id,x,y,length*1.15,length*.83,heading,frameAt(progress),false);
  }
  function ready(){return [impacts,channels,weapons].every(loaded)}
  return {impact,track,object,ready,blit};
})();
