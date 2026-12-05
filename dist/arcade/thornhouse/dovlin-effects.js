'use strict';
const ThornDovlinEffects=(()=>{
  const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n));
  const drinks={
    shock:{ink:'#25505a',glass:'#67d9cd',light:'#ecffe4',shape:[[-2,-5],[1,-5],[1,-2],[4,0],[2,5],[-3,4],[-4,1],[-2,-1]]},
    fire:{ink:'#743c36',glass:'#ff9254',light:'#ffe4a4',shape:[[-1,-5],[1,-5],[1,-2],[3,0],[5,3],[4,5],[-4,5],[-5,3],[-3,0],[-1,-2]]},
    blast:{ink:'#65416d',glass:'#daa1e8',light:'#ffebf6',shape:[[-1,-6],[1,-6],[1,-3],[3,-1],[4,1],[3,4],[1,5],[-2,5],[-4,3],[-4,0],[-1,-3]]}
  };
  function path(c,pts,color,fill=false,width=1){
    c.beginPath();for(const [i,[x,y]] of pts.entries()){
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }
    if(fill){c.closePath();c.fillStyle=color;c.fill()}
    else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  }
  function ring(c,x,y,r,color,start=0,end=tau,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,Math.max(.1,r),start,end);c.stroke();
  }
  function glint(c,x,y,r,col){
    path(c,[[x,y-r],[x+1,y-1],[x+r*.72,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r*.72,y],[x-1,y-1]],col,true);
  }
  function bottle(c,x,y,a,mode){
    const d=drinks[mode];
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(a);
    path(c,d.shape,d.ink,true);
    c.fillStyle=d.glass;c.fillRect(-2,0,4,4);c.fillStyle='#e4c594';c.fillRect(-2,-6,4,2);
    c.fillStyle=d.light;c.fillRect(-2,-1,1,3);c.fillRect(0,-4,1,2);
    if(mode==='shock')path(c,[[2,0],[0,2],[2,2],[0,4]],d.light);
    if(mode==='fire')path(c,[[-3,3],[0,1],[3,3],[1,4]],'#ffd882',true);
    if(mode==='blast'){c.fillStyle='#fff0d5';c.fillRect(1,1,1,1);c.fillRect(0,3,1,1)}
    c.restore();
  }
  // Centre of the glass in each painted 28px idle/walk cell, relative to the player's feet.
  const grips=[[6,-7],[7,-7],[7,-8],[6,-9],[6,-9],[6,-8],[6,-7],[6,-6],
    [7,-7],[8,-8],[9,-9],[8,-8],[7,-8],[6,-8],[5,-8],[6,-6]];
  function held(c,g,frame){
    const ink=drinks[g.dovlin.mode],[dx,dy]=grips[frame];
    c.save();c.translate(Math.round(g.player.x),Math.round(g.player.y));c.scale(g.player.face,1);
    // Recolour just the four glass pixels. Preserve the cork, cuff and fingers in the sprite.
    c.fillStyle=ink.glass;c.fillRect(dx-1,dy,2,1);c.fillRect(dx,dy+1,1,1);c.fillRect(dx+1,dy-1,1,1);
    c.fillStyle=ink.light;c.fillRect(dx,dy,1,1);c.restore();
  }
  function flightX(b,u){
    const start=b.attack.origin.x+6*b.face;
    return start+(b.x-start)*u;
  }
  function flight(b,u){
    u=clamp(u);
    const o=b.attack.origin,arc=Math.sin(Math.PI*u);
    return {x:flightX(b,u),
      y:o.y+(b.y-o.y)*u-10*(1-u)-33*arc};
  }
  function pose(g,still){
    if(!g.inventory.dovlin)return null;
    const s=g.dovlin;
    if(s.swapEnd)return still?3:Math.min(3,Math.floor(4*clamp(1-(s.swapEnd-g.clock)/ThornDovlin.swapTime)));
    const last=s.bottles.at(-1),age=last?g.clock-last.start:Infinity;
    return age<.20?(still?5:4+Math.floor(clamp(age/.20)*4)):null;
  }
  // Release and catch sockets of the four swap poses, in ground-relative coordinates.
  function mixPoint(u,still){
    if(still)return [5,-7];
    const lift=Math.sin(u*Math.PI);
    return [3+2*u+4*lift,-5-2*u-15*lift];
  }
  function mix(c,g,still){
    const p=g.player,s=g.dovlin,u=clamp(1-(s.swapEnd-g.clock)/ThornDovlin.swapTime);
    const next=ThornDovlin.modes[(ThornDovlin.modes.indexOf(s.mode)+1)%3];
    const mode=u<.5?s.mode:next,colour=drinks[mode];
    c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(p.face,1);
    const [x,y]=mixPoint(u,still);
    if(!still){
      const trail=[];
      for(let j=0;j<5;j++){const q=Math.max(0,u-j*.048);trail.push(mixPoint(q,false))}
      path(c,trail,colour.glass,false,2);
    }
    c.save();c.translate(Math.round(x),Math.round(y));
    const size=still?.65:.65+.35*Math.sin(u*Math.PI);
    c.scale(size,size);bottle(c,0,0,still?0:u*tau,mode);c.restore();
    if(u>.35&&u<.68)glint(c,x+5,y-5,3,colour.light);
    c.restore();
  }
  function flame(c,x,y,h,wind){
    path(c,[[x-3,y],[x-4,y-h*.42],[x-2,y-h*.3],[x+wind,y-h],[x+2+wind,y-h*.52],[x+3,y-h*.6],[x+3,y-1],[x+1,y+1]],'#cf583d',true);
    path(c,[[x-2,y],[x-1,y-h*.34],[x+1+wind,y-h*.65],[x+1,y-h*.22],[x+2,y],[x,y+1]],'#ffba5d',true);
    c.fillStyle='#fff0ab';c.fillRect(Math.round(x),Math.round(y-2),1,2);
  }
  // Each drink stains the edges of the glasshouse. Cache the glass and its engraved
  // corners; only the scattered sparks, embers or champagne pearls drift in play.
  const glassLayers=new Map();
  function etchedCorner(c,mode){
    const d=drinks[mode];
    if(mode==='shock'){
      const branch=[[1,42],[15,29],[19,31],[32,17],[39,19],[55,9],[73,11]];
      path(c,branch,d.ink,false,3);path(c,branch,'#9aebe6bb');
      path(c,[[19,31],[20,23],[28,14],[27,8]],'#83dad4ad');
      path(c,[[40,18],[52,19],[61,15]],'#a7e6dead');
      for(const [x,y] of [[15,29],[32,17],[55,9]])glint(c,x,y,2.4,'#e2ffedca');
    }else if(mode==='fire'){
      for(const [x,y,h] of [[5,46,31],[16,28,20],[32,19,14],[48,12,9]]){
        path(c,[[x-4,y],[x-6,y-h*.33],[x-1,y-h*.6],[x+2,y-h],[x+4,y-h*.64],
          [x+1,y-h*.38],[x+3,y-h*.25],[x+6,y-h*.48],[x+5,y-3],[x+1,y+1]],'#e87b4a9c',true);
        path(c,[[x-1,y-1],[x-2,y-h*.23],[x+1,y-h*.45],[x+2,y-h*.18],[x+3,y-2]],'#ffd18da8',true);
      }
      path(c,[[1,53],[8,38],[20,26],[43,18],[61,9],[79,8]],'#eab07791');
    }else{
      c.strokeStyle='#e8b7dbb0';c.lineWidth=1;c.beginPath();
      c.moveTo(-4,45);c.bezierCurveTo(11,35,4,17,22,18);c.bezierCurveTo(40,19,31,29,26,25);
      c.bezierCurveTo(20,18,43,12,68,9);c.stroke();
      for(const [x,y,r] of [[11,32,3.4],[18,12,2.1],[42,20,2.5],[55,8,1.4]]){
        ring(c,x,y,r,'#de9ac5c9');ring(c,x,y,r,'#ffeacb',3.6,4.8);
      }
      glint(c,28,12,3,'#ffedcf');glint(c,52,15,2.1,'#f5d4e2');
    }
  }
  function bottleSeal(c,mode){
    const d=drinks[mode];
    // The cabochon at the top of the frame carries the label's emblem.
    path(c,[[-10,0],[-7,-6],[0,-9],[7,-6],[10,0],[7,6],[0,9],[-7,6]],d.ink+'dc',true);
    path(c,[[-10,0],[-7,-6],[0,-9],[7,-6],[10,0],[7,6],[0,9],[-7,6],[-10,0]],d.glass+'cd');
    for(const side of [-1,1]){
      path(c,[[side*12,-1],[side*17,-3],[side*29,-3],[side*34,-5],[side*43,-5]],d.glass+'aa');
      path(c,[[side*12,2],[side*18,0],[side*24,0]],d.light+'88');
    }
    if(mode==='shock')path(c,[[1,-6],[-4,1],[0,1],[-2,6],[5,-2],[1,-2]],'#d8fff0',true);
    else if(mode==='fire')flame(c,0,4,11,.7);
    else{
      path(c,[[-5,-4],[5,-4],[3,0],[1,2],[-1,2],[-3,0]],d.light,true);
      path(c,[[-3,-2],[3,-2],[1,0],[-1,0]],d.glass,true);
      c.fillStyle=d.light;c.fillRect(0,1,1,3);c.fillRect(-3,4,7,1);
    }
  }
  function refractedLight(c,mode){
    // Wide, translucent caustics belong to the floor, behind every attack warning.
    const d=drinks[mode],tint=c.createLinearGradient(4,22,156,208);
    tint.addColorStop(0,d.glass+'04');tint.addColorStop(.29,d.light+'2a');
    tint.addColorStop(.68,d.glass+'10');tint.addColorStop(1,d.glass+'00');
    c.fillStyle=tint;c.beginPath();
    if(mode==='shock'){
      c.moveTo(13,7);c.lineTo(36,7);c.lineTo(93,107);c.lineTo(82,102);
      c.lineTo(158,226);c.lineTo(60,90);c.lineTo(69,96);
    }else if(mode==='fire'){
      c.moveTo(-4,242);c.bezierCurveTo(56,193,14,139,67,88);
      c.bezierCurveTo(56,115,59,126,63,135);c.bezierCurveTo(95,113,92,75,119,52);
      c.bezierCurveTo(88,97,108,128,65,166);c.bezierCurveTo(38,190,50,212,-4,256);
    }else{
      c.moveTo(-5,153);c.bezierCurveTo(42,102,66,149,101,106);
      c.bezierCurveTo(127,74,117,50,140,26);c.bezierCurveTo(122,63,143,81,111,116);
      c.bezierCurveTo(71,158,39,120,-5,174);
    }
    c.closePath();c.fill();
  }
  function glassLayer(mode){
    if(glassLayers.has(mode))return glassLayers.get(mode);
    const canvas=document.createElement('canvas'),w=canvas.width=ThornGame.W,h=canvas.height=ThornGame.H;
    const c=canvas.getContext('2d'),d=drinks[mode];
    const wash=c.createLinearGradient(0,0,0,h);
    for(const [stop,alpha] of [[0,'5e'],[.18,'19'],[.43,'06'],[.62,'05'],[.83,'13'],[1,'4d']])
      wash.addColorStop(stop,d.glass+alpha);
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    refractedLight(c,mode);c.save();c.translate(w,h);c.scale(-1,-1);refractedLight(c,mode);c.restore();
    for(const x of [0,w])for(const y of [0,h]){
      const halo=c.createRadialGradient(x,y,1,x,y,129);
      halo.addColorStop(0,d.glass+'70');halo.addColorStop(.45,d.glass+'29');halo.addColorStop(1,d.glass+'00');
      c.fillStyle=halo;c.fillRect(x-129,y-129,258,258);
      c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1);
      if(y)c.globalAlpha=.68;
      etchedCorner(c,mode);c.restore();
    }
    c.save();c.translate(w/2,10);bottleSeal(c,mode);c.restore();
    glassLayers.set(mode,canvas);return canvas;
  }
  function atmosphere(c,g,still){
    const s=g.dovlin,mode=s.mode,d=drinks[mode],w=ThornGame.W,h=ThornGame.H;
    c.drawImage(glassLayer(mode),0,0);
    if(s.swapEnd&&!still){
      const next=ThornDovlin.modes[(ThornDovlin.modes.indexOf(mode)+1)%ThornDovlin.modes.length];
      c.save();c.globalAlpha=clamp(1-(s.swapEnd-g.clock)/ThornDovlin.swapTime);
      c.drawImage(glassLayer(next),0,0);c.restore();
    }
    c.save();
    const t=still?0:g.clock;
    for(let i=0;i<18;i++){
      const u=(i*.61803+t/(7+i%5))%1;
      const x=Math.round((i*73%w)+4*Math.sin(t*.9+i));
      const interior=i>=14;
      const y=Math.round(interior?52+(i*47)%192-15*u:i%2?h-5-u*48:53-u*48);
      c.globalAlpha=(interior?.30:.64)*Math.min(1,7*u,7*(1-u));
      if(mode==='shock')glint(c,x,y,i%3===0?2.8:1.8,d.light);
      else if(mode==='fire'){
        path(c,[[x-1,y+2],[x,y-1],[x+2,y-3],[x+1,y+1]],i%2?d.light:d.glass,true);
      }else{
        const r=1.5+i%3*.6;ring(c,x,y,r,d.glass);ring(c,x,y,r,d.light,3.5,4.7);
      }
    }
    c.restore();
  }
  function floor(c,g,still){
    if(!g.inventory.dovlin)return;
    const s=g.dovlin,t=g.clock;c.save();
    atmosphere(c,g,still);
    for(const b of s.bottles){
      if(b.landed){
        if(b.mode!=='blast')continue;
        const u=clamp((t-b.lands)/(b.burst-b.lands)),r=ThornDovlin.blastRadius;
        ring(c,b.x,b.y,r,'#dba3e57d');
        ring(c,b.x,b.y,r,'#ffe3f4',-Math.PI/2,-Math.PI/2+tau*u,1.6);
        for(let i=0;i<4;i++){
          const a=i*tau/4,dist=r-2;
          glint(c,b.x+dist*Math.cos(a),b.y+dist*Math.sin(a),2,'#f6d7e7');
        }
        bottle(c,b.x,b.y-4,-.2,b.mode);
        for(let i=0;i<3;i++){const lift=(u+i/3)%1;ring(c,b.x+Math.sin(i*4+lift)*4,b.y-9-lift*8,1+lift,'#edc0ef')}
      }else{
        const u=clamp((t-b.start)/(b.lands-b.start)),o=b.attack.origin;
        c.fillStyle='#201a2766';c.fillRect(Math.round(flightX(b,u))-3,Math.round(o.y+(b.y-o.y)*u)+1,7,2);
      }
    }
    c.restore();
  }
  function lightning(c,f,u,still){
    const dx=f.tx-f.x,dy=f.ty-f.y,n=Math.hypot(dx,dy);
    if(n>1){
      const count=Math.max(3,Math.ceil(n/12)),points=[[f.x,f.y-2]];
      for(let j=1;j<count;j++){
        const q=j/count,flip=j%2?1:-1;
        const off=flip*(2.7+2*Math.sin(j*1.7+f.at*7+(still?0:u*4)));
        points.push([f.x+dx*q-dy/n*off,f.y+dy*q+dx/n*off-2]);
      }
      points.push([f.tx,f.ty-2]);path(c,points,'#38a6b5ad',false,3);path(c,points,'#d7fff1',false,1.2);
      const mid=points[Math.floor(count/2)];
      path(c,[mid,[mid[0]+dx/n*4-dy/n*6,mid[1]+dy/n*4+dx/n*6],[mid[0]+dx/n*10-dy/n*5,mid[1]+dy/n*10+dx/n*5]],'#88eede');
    }
    const x=f.tx,y=f.ty-2;
    path(c,[[x+1,y-11],[x-5,y],[x-1,y],[x-4,y+7],[x+6,y-4],[x+1,y-4]],'#38545d',true);
    path(c,[[x+1,y-9],[x-3,y-1],[x,y-1],[x-2,y+4],[x+4,y-3],[x,y-3]],'#cffff0',true);
  }
  function shatter(c,f,u){
    glint(c,f.x,f.y,8*(1-u)+1,'#c8fff3');
    for(let i=0;i<5;i++){
      const a=i*tau/5-.4,r=4+8*u,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r-u*3;
      path(c,[[x,y],[x+3*Math.cos(a),y+3*Math.sin(a)],[x-1,y+2]],'#7ad9cb',true);
    }
  }
  function champagne(c,f,u,still){
    // A crown of liquid opens into one pressure ring; bubbles are cosmetic.
    const radius=f.r*(.28+.72*(1-(1-u)**2)),points=[];
    ring(c,f.x,f.y,radius,'#fad1ef',0,tau,1.8);
    for(let i=0;i<=24;i++){
      const a=i*tau/24,peak=i%2===0?1:.72,rad=radius*peak;
      points.push([f.x+Math.cos(a)*rad,f.y+Math.sin(a)*rad]);
    }
    path(c,points,'#be80be',false,1.5);
    const up=still?.55:Math.sin(Math.PI*u);
    for(let i=0;i<5;i++){
      const a=i*tau/5+.28,dx=Math.cos(a),dy=Math.sin(a),r=radius;
      const endX=f.x+dx*r*.95,endY=f.y+dy*r*.95-up*(7+i%2*3);
      const lip=[[f.x+dx*r*.48,f.y+dy*r*.48],[f.x+dx*r*.71-dy*2,f.y+dy*r*.71+dx*2-up*3],
        [endX,endY],[f.x+dx*r*.67+dy*2,f.y+dy*r*.67-dx*2]];
      path(c,lip,'#c484bcba',true);path(c,lip.slice(1,3),'#ffe1e3');
      ring(c,endX,endY-2,1+i%2,'#fff2d1');
    }
    for(let i=0;i<(still?4:8);i++){
      const a=i*tau/8+.23,d=radius*.74,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;
      ring(c,x,y-(still?0:4*u),1.6+(i%3),'#ffe2e4');
      if(i%2===0)glint(c,x-2,y-4,3.8,'#fff1c9');
    }
    glint(c,f.x,f.y,Math.max(1,(1-u)*11),'#fff2cf');
  }
  function air(c,g,still){
    if(!g.inventory.dovlin)return;
    const s=g.dovlin,t=g.clock;c.save();
    for(const b of s.bottles){
      if(b.landed)continue;
      const u=clamp((t-b.start)/(b.lands-b.start)),p=flight(b,u),d=drinks[b.mode];
      if(!still){
        const tail=[];
        for(let i=0;i<=4;i++){const q=flight(b,u-.035*i);tail.push([q.x,q.y])}
        path(c,tail,d.ink,false,3);path(c,tail,d.glass,false,1);
        c.fillStyle=d.light;c.fillRect(Math.round(tail[3][0])-1,Math.round(tail[3][1])-1,2,1);
      }
      bottle(c,p.x,p.y,still?-.3:u*5.3+b.angle,b.mode);
    }
    for(const [e,h] of s.heat){
      const tier=ThornDovlin.burnTier(t-h.since),spread=Math.min(8,e.r);
      const phase=still?0:t*7;
      for(const side of [-1,1]){
        flame(c,e.x+side*spread*.65,e.y-1,6+tier*.65+Math.sin(phase+side),side*Math.sin(phase));
      }
    }
    if(s.effects.length)impacts(c,g,still);
    c.restore();
  }
  // Four-pixel digits stay sharp on the native 480px canvas, including the two-digit cap.
  const digits=[
    [6,9,9,9,9,9,6],[2,6,2,2,2,2,7],[6,9,1,2,4,8,15],[14,1,1,6,1,1,14],
    [2,6,10,10,15,2,2],[15,8,8,14,1,1,14],[6,8,8,14,9,9,6],
    [15,1,2,2,4,4,4],[6,9,9,6,9,9,6],[6,9,9,7,1,1,6]
  ];
  function badge(c,x,y,w,edge){
    c.fillStyle='#23212b';c.fillRect(x+1,y,w-2,13);c.fillRect(x,y+1,w,11);
    c.fillStyle=edge;c.fillRect(x+2,y+1,w-4,1);c.fillRect(x+2,y+11,w-4,1);
  }
  function status(c,g,e,barHalf,barY){
    if(!g.inventory.dovlin||e.hp<=0)return;
    const heat=g.dovlin.heat.get(e),tipsy=e.tipsyUntil>g.clock;
    if(!heat&&!tipsy)return;
    const stack=heat?ThornDovlin.burnTier(g.clock-heat.since):0;
    const burnWidth=heat?(stack===10?27:22):0,total=burnWidth+(heat&&tipsy?1:0)+(tipsy?14:0);
    const y=Math.max(1,Math.min(ThornGame.H-14,Math.round(barY-4)));
    let x=Math.round(e.x+barHalf+3);
    if(x+total>=ThornGame.W)x=Math.max(1,Math.round(e.x-barHalf-3-total));
    c.save();
    if(heat){
      badge(c,x,y,burnWidth,stack===10?'#ffd277':'#9b604a');
      flame(c,x+6,y+9,8.5,1);
      c.fillStyle='#e1ba97';
      for(const [dx,dy] of [[0,0],[2,0],[1,1],[0,2],[2,2]])c.fillRect(x+11+dx,y+5+dy,1,1);
      c.fillStyle=stack===10?'#ffe29d':'#fff1d5';
      let digitX=x+16;
      for(const char of String(stack)){
        const mask=digits[Number(char)];
        for(let row=0;row<7;row++)for(let col=0;col<4;col++){
          if(mask[row]&(8>>col))c.fillRect(digitX+col,y+3+row,1,1);
        }
        digitX+=5;
      }
      x+=burnWidth+1;
    }
    if(tipsy){
      // Reapplying tipsy only extends this enemy's deadline; all hits share this one marker.
      badge(c,x,y,14,'#976e94');
      c.fillStyle='#ffe8ef';c.fillRect(x+3,y+3,8,2);c.fillRect(x+4,y+5,6,2);
      c.fillRect(x+5,y+7,4,1);c.fillRect(x+6,y+8,2,2);c.fillRect(x+4,y+10,6,1);
      c.fillStyle='#ce89c8';c.fillRect(x+4,y+5,6,1);c.fillRect(x+6,y+6,3,1);
    }
    c.restore();
  }
  let impactLayer;
  function impacts(c,g,still){
    const hazards=g.hazards.filter(h=>!(h.delay>0)&&h.live>0);
    let layer=c;
    if(hazards.length){
      if(!impactLayer){
        const canvas=document.createElement('canvas');
        canvas.width=ThornGame.W;canvas.height=ThornGame.H;impactLayer=canvas.getContext('2d');
      }
      layer=impactLayer;layer.clearRect(0,0,layer.canvas.width,layer.canvas.height);
    }
    layer.save();
    for(const f of g.dovlin.effects){
      const u=clamp((g.clock-f.at)/.24);layer.globalAlpha=(1-u)**.62;
      if(f.kind==='arc')lightning(layer,f,u,still);
      else if(f.kind==='blast')champagne(layer,f,u,still);
      else shatter(layer,f,u);
    }
    if(hazards.length){
      // Remove only the flash pixels across a threat's outline, leaving the scene below intact.
      layer.globalAlpha=1;layer.globalCompositeOperation='destination-out';
      layer.strokeStyle='#000';layer.lineWidth=4;
      for(const h of hazards)layer.stroke(ThornBossEffects.footprint(h));
    }
    layer.restore();
    if(hazards.length)c.drawImage(layer.canvas,0,0);
  }
  return {floor,air,status,pose,mix,held};
})();
