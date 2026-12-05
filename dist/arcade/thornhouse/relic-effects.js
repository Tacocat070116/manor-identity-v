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
    const stations=Math.max(1,Math.ceil(length/6)),top=[],bottom=[];
    for(let i=0;i<=stations;i++){
      const x=length*i/stations,ripple=x*.21-t*15;
      const width=Math.min(m.width*.72,2.8)*(.8+.2*Math.sin(ripple));
      const center=Math.sin(ripple*.5)*.65;
      top.push([x,center-width]);bottom.push([x,center+width]);
    }
    ctx.globalAlpha=opacity*.9;
    const outline=top.concat(bottom.reverse());
    facet(ctx,outline,'#67b1cf');
    line(ctx,top,'#e0f7ef',1.1);line(ctx,bottom,'#354f75',1.4);
    for(let x=(t*108)%19;x<length;x+=19){
      const end=Math.min(length,x+7),height=Math.sin(x*.21-t*15);
      line(ctx,[[x,height+1],[end,height-1]],'#d1f3ff',1.4);
      if(end+2<length)dot(ctx,end+1,height-1,1,1,'#d1f3ff');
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
    // The bent mouthpiece stays at the caster. Liquid returns along the clear bore.
    const bend=Math.min(8,(end-start)*.32),join=start+bend;
    const bore=1+(stage-1)*.55;
    const tube=[[start,-bend*.55],[start+bend*.45,-bend*.55],[join,0],[end,0]];
    line(ctx,tube,'#253647',bore+2.8);
    line(ctx,tube,tint,bore+1.2);
    if(end>join+1)line(ctx,[[join,0],[end,0]],'#455766',bore);
    if(bend>2){
      line(ctx,[[join,-1.6],[join,1.6]],pearl,1.2);
      dot(ctx,end-1,-1-bore*.5,2,2+bore,tint);
    }
    const gap=25-stage*2,travel=s.latchAge*(46+8*stage);
    for(let x=end-travel%gap;x>join;x-=gap){
      const w=Math.min(x-join,1+stage);
      dot(ctx,x-w,-.7,w,stage>2?2:1,tint);
      if(w>2.5)dot(ctx,x-w,-.7,1,1,pearl);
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
  function anchor(ctx,x,setting){
    line(ctx,[[x-2,2],[x+2,-3]],'#322d41',2.9);
    line(ctx,[[x-2,2],[x+2,-3]],setting?'#978b9c':'#dfc4bc',1.2);
    dot(ctx,x,-4,3,2,setting?'#b7b1b3':'#efdbc1');
    if(!setting)dot(ctx,x+1,-4,2,1,'#fff4e2');
  }
  function wire(ctx,len,m,t){
    const setting=m.detail==='wireSet';
    if(setting){
      for(let x=0;x<len;x+=6)line(ctx,[[x,0],[Math.min(len,x+3),0]],'#bdacc8',1);
    }else{
      const wave=(m.pluck||0)*Math.sin(t*64)*2.4;
      const string=[[0,0],[len*.23,wave*.7],[len*.48,-wave],[len*.76,wave*.7],[len,0]];
      line(ctx,string,'#332e3d',2.8);line(ctx,string,'#bbadc0',1);
      // Pale twists remain legible on grey floor tiles even when the string is still.
      for(let x=9;x<len-4;x+=15){
        const y=wave*(1-Math.abs(2*x/len-1));
        line(ctx,[[x-2,y+1],[x,y-1],[x+2,y-1]],'#e6dbe5',1.6);
      }
    }
    anchor(ctx,0,setting);if(len>5)anchor(ctx,len,setting);
  }
  function lens(ctx,len){
    const width=Math.min(2.4,len*.05);
    facet(ctx,[[2,-.6],[len,-width],[len,width],[2,.6]],'#d7c78a');
    line(ctx,[[2,0],[len,0]],'#fffae2',1);
    dot(ctx,1,-3,3,6,'#5c5760');dot(ctx,3,-2,2,4,'#fff0ad');
  }
  // These short accents come from confirmed contacts, including when several enemies
  // stand in the same stream. The free end of a jet never produces a hit flash.
  function contact(ctx,m){
    const life=m.life/m.maxLife,age=1-life;
    ctx.save();ctx.translate(m.tx,m.ty);ctx.rotate(m.angle);ctx.globalAlpha=life*(m.clone?.54:1);
    if(m.detail==='waterHit'){
      const size=1+age*5;
      for(const side of [-1,1]){
        const x=-1-size*.7,y=side*(1+size);
        line(ctx,[[0,side],[x,y]],'#81cbdc',1.7);dot(ctx,x-1,y,2,1,'#e1f7ff');
        dot(ctx,-size*1.8,side*(size+2),1,1,'#b3e8ed');
      }
    }else if(m.detail==='wireHit'){
      const spread=3+age*4;
      line(ctx,[[-spread,0],[-2,-3*life],[1,3*life],[spread,0]],'#eee0f3',1.4);
      for(const side of [-1,1])dot(ctx,side*2,side*(4+age*3),1,2,'#d6bfd5');
    }else{
      for(const side of [-1,1]){
        const x=side*(2+age*5);line(ctx,[[x,-3],[x+side*2,0],[x,3]],'#ffe9ae',1.4);
      }
    }
    ctx.restore();
  }
  function soilClod(ctx,m){
    const x=m.tx,y=m.ty;
    facet(ctx,[[x-5,y-1],[x-3,y-4],[x+2,y-4],[x+5,y-1],[x+4,y+2],[x,y+4],[x-4,y+2]],'#574335');
    facet(ctx,[[x-4,y-1],[x-2,y-3],[x+2,y-3],[x+4,y],[x+1,y+2],[x-3,y+1]],'#bc9260');
    dot(ctx,x-2,y-3,2,1,'#e9cd8b');dot(ctx,x+1,y,2,1,'#856844');dot(ctx,x-4,y+4,2,1,'#9e7b52');
  }
  function material(ctx,len,m,t,fade){
    const id=m.visualId,age=1-m.life/m.maxLife;
    if(m.detail==='wire'||m.detail==='wireSet'||m.detail==='woven'){wire(ctx,len,m,t);return}
    if(id==='atk12'){lens(ctx,len);return}
    if(m.detail==='soilAim'){
      // Only a few scuffs preview the landing. The soil itself is still airborne.
      line(ctx,[[len*.15,0],[len*.56,0]],'#b19d79',1);return;
    }
    if(m.detail==='soilBurst'){
      const step=1+age*5;
      // A cut face, an ochre underside and a few loose grains stay legible on brick.
      line(ctx,[[0,1],[len*.40,2],[len*.7,1]],'#b28e64',2);
      facet(ctx,[[len*.12,0],[len*.35,-step],[len*.65,-step*.6],[len*.72,1],[len*.40,2]],'#d3a071');
      line(ctx,[[len*.27,-step*.7],[len*.35,-step],[len*.58,-step*.7]],'#ffdb9e',1.4);
      dot(ctx,len*.81,-step-2,1.6,1.4,'#e4bd86');return;
    }
    if(id==='atk13'){
      line(ctx,[[0,0],[len,0]],'#5f4d42',2);
      dot(ctx,len*.55,1,2,1,'#bf9c69');return;
    }
    if(id==='field49'&&m.detail!=='ink'){
      line(ctx,[[0,0],[len,0]],'#474159',1.8);dot(ctx,len*.7,0,1,1,'#9787a5');return;
    }
    if(m.detail==='ink'){
      const w=2.6*fade;
      facet(ctx,[[0,0],[len*.13,-w],[len*.38,-w*.6],[len*.7,-w*.4],[len,0],[len*.62,w*.45],[len*.18,w]],'#75809c');
      line(ctx,[[len*.07,.5],[len*.22,-.7],[len*.73,0]],'#ccd2e9',1);
      line(ctx,[[len*.07,w+.7],[len*.23,w+1],[len*.38,w*.6]],'#888299',1);
      dot(ctx,0,-2,3,4,'#a7adca');dot(ctx,len*.18,w+2,2,1,'#9fa5ba');return;
    }
    if(m.shape==='ring'){
      if(id==='field17'){
        // A single sounding rim: darker inner edge and brass resonator notches.
        line(ctx,[[0,1],[len,1]],'#7b6556',2.2);
        line(ctx,[[0,0],[len,0]],'#f2d79b',1.5);
        if(m.lane%4===0&&len>=4){
          line(ctx,[[len*.2,2],[len*.48,4],[len*.77,2]],'#d6b97d',1.2);
          dot(ctx,len*.43,-1,2,1,'#fff4c9');
        }
      }else if(id==='field28'){
        facet(ctx,[[len*.1,1],[len*.45,-2],[len*.88,0],[len*.65,1]],'#afcee1');
        dot(ctx,len*.52,-2,1.3,1.1,pearl);
      }else line(ctx,[[0,0],[len,0]],m.color,1.4);
      return;
    }
    if(m.shape==='hourglass'||id==='field82'){
      const echo=m.detail==='sandEcho',grain=echo?'#adb8cb':'#e6c287';
      const steps=Math.max(1,Math.ceil(len/5));
      for(let i=0;i<steps;i++){
        const x=len*(i+.35)/steps,y=Math.sin(x*.31+t*13)*1.4;
        dot(ctx,x,y,2,1,grain);if(i%2===0)dot(ctx,x+1,-y-1,1,1,echo?'#dfe4f1':'#fbebbe');
      }
      return;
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
    const heads=new Map(),contacts=[];
    for(const stroke of game.patternStrokes){
      if(stroke.weapon==='atk06')siphon(ctx,stroke);
      if(!stroke.burrWave&&stroke.visualId==='field17'&&stroke.shape==='ring'&&stroke.age>=0&&stroke.age<.26){
        const phase=Math.min(1,stroke.age/.12),strike=stroke.age-.12;
        const swing=strike<0?-.75*phase:.65*Math.cos(strike*26)*(1-strike/.14);
        ctx.save();ctx.globalAlpha=(stroke.cast.attack.clone?.54:1)*Math.min(1,(.26-stroke.age)*16);
        ctx.translate(stroke.x+Math.cos(stroke.angle)*8,stroke.y-4+Math.sin(stroke.angle)*6);
        ctx.rotate(swing);
        ThornWeaponHeads.draw(ctx,'field17',0,4,0,game.clock,1);
        ctx.restore();
      }
    }
    for(const m of game.patternMarks){
      const dx=m.tx-m.x,dy=m.ty-m.y,len=Math.hypot(dx,dy);
      const fade=Math.max(0,m.life/m.maxLife),opacity=(m.clone?.50:1)*fade;
      if(m.detail==='waterHit'||m.detail==='chimeHit'||m.detail==='wireHit'){contacts.push(m);continue}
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
    for(const m of contacts)contact(ctx,m);
    return heads;
  }
  function tips(ctx,heads,time){
    for(const m of heads.values()){
      const fade=Math.min(1,m.life/m.maxLife*1.35);
      const dx=m.tx-m.x,dy=m.ty-m.y,angle=Math.hypot(dx,dy)>1?Math.atan2(dy,dx):m.angle;
      ctx.save();ctx.globalAlpha=fade*(m.clone?.57:1);
      if((m.beam&&!m.harpoon)||m.detail==='wireSet'||m.detail==='wire'||m.visualId==='atk12'){
        ctx.restore();continue;
      }
      if(m.detail==='soilClod'){soilClod(ctx,m);ctx.restore();continue}
      if(m.detail==='sand'||m.detail==='sandEcho'){
        ctx.translate(m.tx,m.ty);ctx.rotate(angle);
        const echo=m.detail==='sandEcho';
        facet(ctx,[[-5,-1],[-1,-2],[3,0],[-1,2],[-5,1]],echo?'#b5bac6':'#b79a6d');
        dot(ctx,-2,-1,2,2,echo?'#e3e8f2':'#ffedbd');ctx.restore();continue;
      }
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
