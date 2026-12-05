'use strict';
const ThornRelicEffects=(()=>{
  const tau=Math.PI*2,shadow='#322c40',pearl='#eef7ff';
  const expansionTips=new Map();
  const upright=new Set(['atk02','atk03','atk04','atk08','atk16']);
  function expansionTip(ctx,id,x,y,angle,scale){
    if(!ThornAttackExpansion.rules[id])return false;
    let image=expansionTips.get(id);
    if(!image){image=new Image();image.src=ThornScene.artUrl(id);expansionTips.set(id,image)}
    if(!image.complete||!image.naturalWidth)return false;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));
    if(!upright.has(id))ctx.rotate(angle+Math.PI/4);
    ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,-6,-6,12,12);ctx.restore();return true;
  }
  function line(ctx,points,color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.stroke();
  }
  function dot(ctx,x,y,w,h,color){
    ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function facet(ctx,points,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.closePath();ctx.fill();
  }
  function glint(ctx,x,y,size,color){
    dot(ctx,x-size,y,2*size+1,1,color);dot(ctx,x,y-size,1,2*size+1,color);
  }
  // Draw inside the resolved simulation segment so solid cover cuts the stream.
  function water(ctx,length,m,t,opacity){
    const width=Math.min(6,m.width*1.25),edge=width*.45;
    ctx.globalAlpha=opacity*.75;
    line(ctx,[[0,0],[length,0]],'#344d72',width+2.5);
    ctx.globalAlpha=opacity*.92;
    line(ctx,[[0,0],[length,0]],m.color,width);
    line(ctx,[[0,-.4],[length,-.4]],'#effbff',Math.max(1,width*.38));
    const phase=(t*118)%23;
    for(let x=phase;x<length;x+=23){
      const end=Math.min(length,x+8);
      line(ctx,[[x,edge],[end,edge*.3]],'#4788b1',1.2);
      dot(ctx,x, -edge,Math.min(3,length-x),1,pearl);
    }
    if(m.lane===0&&length>6){
      ctx.strokeStyle='#9edced';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(4,0,2,edge+1.5,0,0,tau);ctx.stroke();
    }
    if(m.head&&length>3){
      const age=1-m.life/m.maxLife,back=2+6*age;
      for(const sign of [-1,1]){
        line(ctx,[[length-2,sign],[Math.max(0,length-back),sign*(3+age*4)]],m.color,1.3);
        dot(ctx,Math.max(0,length-back-2),sign*(4+age*5),1.5,1.5,pearl);
      }
    }
  }
  const strawTints=['#a7d9eb','#78e0dc','#91ecc4','#ecdb98','#ffd177'];
  function siphon(ctx,s){
    const owner=s.cast.owner,e=s.latched,stage=s.siphonStage,clone=s.cast.attack.clone;
    if(s.finished||!stage||!e||e.hp<=0)return;
    const tint=strawTints[stage-1],dx=e.x-owner.x,dy=e.y-owner.y,len=Math.hypot(dx,dy);
    const start=Math.min(6,len*.25),end=len-Math.min(e.r*.55,len*.25);
    ctx.save();ctx.globalAlpha=clone?.64:.95;
    ctx.translate(owner.x,owner.y);ctx.rotate(Math.atan2(dy,dx));
    const bore=1+(stage-1)*.55;
    line(ctx,[[start,0],[end,0]],'#303346',bore+2);
    line(ctx,[[start,0],[end,0]],tint,bore);
    const gap=25-stage*2,travel=s.latchAge*(46+8*stage);
    for(let x=end-travel%gap;x>start;x-=gap){
      const w=Math.min(x-start,1+stage);
      dot(ctx,x-w,-1,w,stage>2?2:1,pearl);
    }
    // A quick flash at the coupling accompanies the newly filled gauge segment.
    const sinceRise=s.latchAge-(stage-1)*1.5;
    if(stage>1&&sinceRise>=0&&sinceRise<.2)glint(ctx,end,0,Math.ceil(3*(1-sinceRise/.2)),pearl);
    ctx.restore();

    // Keep both gauges readable when the perfume double overlaps its owner.
    const x=Math.round(owner.x)-10;
    const y=Math.round(owner.y)+(owner.y+23<=ctx.canvas.height?(clone?18:11):(clone?-37:-30));
    ctx.save();ctx.globalAlpha=clone?.83:1;
    dot(ctx,x,y,21,5,'#25313a');
    for(let i=0;i<5;i++)dot(ctx,x+1+4*i,y+1,3,3,i<stage?tint:'#566365');
    ctx.restore();
  }
  function material(ctx,len,m,t,fade){
    const id=m.visualId,age=1-m.life/m.maxLife;
    if(m.detail==='wire'||m.detail==='woven'){
      line(ctx,[[0,0],[len,0]],shadow,2.6);
      line(ctx,[[0,0],[len,0]],m.color,1);
      for(let x=6+(t*15)%12;x<len;x+=12)line(ctx,[[x-2,1],[x+1,-1]],'#eddefa');
      return;
    }
    if(m.detail==='ink'){
      const w=1.9*fade;
      facet(ctx,[[0,0],[len*.09,-w*.9],[len*.6,-w*.55],[len,0],[len*.66,w],[len*.15,w*.4]],'#7377bc');
      line(ctx,[[len*.14,0],[len*.55,-.7],[len*.8,0]],m.color);
      dot(ctx,len-2,-1.5,3,3,'#afb7ee');dot(ctx,len-4,2,1,1,m.color);return;
    }
    if(m.shape==='ring'){
      // One annulus consists of several clipped facets. Etch the sound wave sparingly.
      line(ctx,[[0,0],[len+.35,0]],m.color,1.5);
      if(m.lane%3===0&&len>=4){
        line(ctx,[[len*.18,2],[len*.68,2]],'#e2dfcf');
        if(m.lane%6===0)dot(ctx,len*.5,-1,1.5,2.5,pearl);
      }
      return;
    }
    if(m.shape==='hourglass'||id==='field82'){
      if(len>9)line(ctx,[[0,0],[len,0]],m.color,.7);
      const sway=Math.sin(t*8+m.lane*2);
      dot(ctx,len*.25,age*3+sway,2,1,m.color);dot(ctx,len*.73,1-age*2,1.3,1.3,pearl);return;
    }
    if(m.shape==='cross'||m.shape==='scissors'||m.shape==='sickle'||m.shape==='lance'||id==='field04'){
      const w=Math.min(m.width*.34,2.2)*fade;
      facet(ctx,[[0,0],[len*.60,-w*.85],[len,0],[len*.48,w]],m.color);
      if(len>4)line(ctx,[[len*.55,-w*.7],[len,0]],pearl,.85);
      return;
    }
    if(id==='field49'||id==='field55'||id==='field73'){
      facet(ctx,[[0,0],[len*.32,-1.25],[len,0],[len*.65,1.1]],m.color);
      if(age>.36)dot(ctx,len*.3,1+age*2,1,1,m.color);return;
    }
    const w=Math.max(1,Math.min(3,m.width*.4));
    line(ctx,[[0,0],[len,0]],m.color,w*fade+.35);
    if(len>9)line(ctx,[[len*.36,-.6],[len*.83,-.6]],pearl,.85);
  }
  function trails(ctx,game){
    const heads=new Map();
    for(const stroke of game.patternStrokes){
      if(stroke.weapon==='atk06')siphon(ctx,stroke);
      if(!stroke.burrWave&&stroke.visualId==='field17'&&stroke.shape==='ring'&&stroke.age>=0&&stroke.age<.16){
        ctx.save();ctx.globalAlpha=(1-stroke.age/.17)*(stroke.cast.attack.clone?.5:1);
        ThornWeaponHeads.draw(ctx,'field17',stroke.x+Math.cos(stroke.angle)*13,stroke.y-5+Math.sin(stroke.angle)*10,stroke.angle,game.clock,.8);
        ctx.restore();
      }
    }
    for(const m of game.patternMarks){
      const dx=m.tx-m.x,dy=m.ty-m.y,len=Math.hypot(dx,dy);
      const fade=Math.max(0,m.life/m.maxLife),opacity=(m.clone?.50:1)*fade;
      if(m.head&&fade>.35)heads.set(m.tipKey,m);
      if(len<.45)continue;
      ctx.save();ctx.translate(m.x,m.y);ctx.rotate(Math.atan2(dy,dx));
      ctx.lineCap='butt';ctx.lineJoin='round';ctx.globalAlpha=opacity*.81;
      if(m.beam){
        water(ctx,len,m,game.clock,opacity);
        if(m.lane===0&&len>12&&m.visualId==='field01')ThornWeaponHeads.draw(ctx,'field01',7,0,0,game.clock,.65);
      }
      else material(ctx,len,m,game.clock,fade);
      ctx.restore();
    }
    return heads;
  }
  function tips(ctx,heads,time){
    for(const m of heads.values()){
      const fade=Math.min(1,m.life/m.maxLife*1.35);
      const dx=m.tx-m.x,dy=m.ty-m.y,angle=Math.hypot(dx,dy)>1?Math.atan2(dy,dx):m.angle;
      ctx.save();ctx.globalAlpha=fade*(m.clone?.57:1);
      if(m.beam&&!m.harpoon){glint(ctx,m.tx,m.ty,2,pearl);ctx.restore();continue}
      const id=m.harpoon?'field41':m.visualId;
      // A stuck burr or saw must stay readable against the enemy sprite.
      const y=m.detail==='latch'?m.ty-4:m.ty;
      if(m.detail==='mine'){
        const pulse=(time*1.6)%1;
        ctx.globalAlpha*=1-pulse;ctx.strokeStyle=m.color;ctx.lineWidth=1;ctx.beginPath();
        ctx.ellipse(m.tx,y+2,4+5*pulse,2+pulse,0,0,tau);ctx.stroke();
        ctx.globalAlpha=fade*(m.clone?.57:1);
      }
      if(!ThornWeaponHeads.draw(ctx,id,m.tx,y,angle,time,m.clone?.80:1)&&!expansionTip(ctx,id,m.tx,y,angle,m.clone?.80:1)){
        ctx.translate(m.tx,y);ctx.rotate(angle);
        facet(ctx,[[-4,-2],[0,-2],[4,0],[0,2],[-4,1]],m.color);
        line(ctx,[[-2,0],[2,0]],pearl);
      }
      ctx.restore();
    }
  }
  return {trails,tips};
})();
