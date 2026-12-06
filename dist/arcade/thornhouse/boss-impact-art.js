'use strict';
const ThornBossImpactArt=(()=>{
  // Each strip is painted in court-finale order. Travel points right in the
  // channel and weapon strips; floor impacts keep their lighting in world space.
  const frames=8, bosses=39;
  function sheet(name,revision,width,height){
    const image=typeof Image==='undefined'?null:new Image();
    if(image)image.src='art/'+name+'.png?v='+revision;
    return {image,width,height};
  }
  const impacts=sheet('court-impact-pixels','52bf8bc1e7e1',72,72);
  const channels=sheet('court-channel-pixels','228001a75386',36,18);
  const weapons=sheet('court-ordnance-pixels','77befd51ad23',36,26);
  function loaded(atlas){
    return !!atlas.image&&atlas.image.complete!==false&&atlas.image.width===atlas.width*frames;
  }
  function frameAt(progress){
    return Math.min(frames-1,Math.max(0,Math.floor((progress||0)*frames)));
  }
  function paint(c,atlas,id,x,y,w,h,heading,frame,flip){
    if(!loaded(atlas)||!Number.isInteger(id?.slot)||id.slot<0||id.slot>=bosses||w<=0||h<=0)return false;
    c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));
    if(heading)c.rotate(heading);
    if(flip)c.scale(-1,1);
    const {width,height,image}=atlas;
    w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
    c.drawImage(image,frame*width,id.slot*height,width,height,-Math.round(w/2),-Math.round(h/2),w,h);
    c.restore();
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
  return {impact,track,object,ready};
})();
