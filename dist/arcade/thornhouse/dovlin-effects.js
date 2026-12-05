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
  function flambé(c,z,t,still){
    const r=ThornDovlin.fireRadius,age=Math.max(0,t-z.start);
    const fade=Math.min(1,(z.end-t)*3+.18);c.globalAlpha=clamp(fade);
    for(let i=0;i<4;i++){
      const a=i*tau/4+.22;
      ring(c,z.x,z.y,r,'#ee9a69aa',a,a+.87);
    }
    // Curls and highlights stay within the real pool footprint.
    const stage=still?0:t;
    // Two ribbons of spilled liquor curl into low sheets of flame.
    for(let strand=0;strand<2;strand++){
      const lip=[],rim=[];
      for(let j=0;j<=18;j++){
        const a=j*.13+strand*Math.PI+.35,rr=r*(.29+.023*j);
        const x=z.x+Math.cos(a)*rr,y=z.y+Math.sin(a)*rr*.68;
        lip.push([x,y]);rim.push([x+2,y-(2+3*(1+Math.sin(j*1.2+stage*6)))]);
      }
      path(c,lip.concat(rim.reverse()),'#d85b3d8c',true);path(c,lip,'#f3a45eaa');
    }
    for(let i=0;i<9;i++){
      const a=i*2.39996+z.x*.02,rad=Math.sqrt((i+.6)/10)*r*.86;
      const x=z.x+Math.cos(a)*rad,y=z.y+Math.sin(a)*rad;
      const wave=.5+.5*Math.sin(stage*7+i*2.3);
      flame(c,x,y,7+wave*8,Math.sin(stage*5+i)*2);
      if(!still&&wave>.8){c.fillStyle='#ffd78d';c.fillRect(Math.round(x+2),Math.round(y-14),1,2)}
    }
    if(age<.28)ring(c,z.x,z.y,r*clamp(age/.28),'#ffd092',.1,5.65);
    c.globalAlpha=1;
  }
  function floor(c,g,still){
    if(!g.inventory.dovlin)return;
    const s=g.dovlin,t=g.clock;c.save();
    if(s.zones.length){
      // Fill the actual union once so coincident puddles cannot build an opaque overlay.
      c.beginPath();for(const z of s.zones){c.moveTo(z.x+ThornDovlin.fireRadius,z.y);c.arc(z.x,z.y,ThornDovlin.fireRadius,0,tau)}
      c.fillStyle='#c95e4829';c.fill();
      const drawn=[];
      for(let i=s.zones.length-1;i>=0;i--){const z=s.zones[i];
        if(drawn.some(v=>Math.hypot(v.x-z.x,v.y-z.y)<5))continue;
        drawn.push(z);flambé(c,z,t,still);
      }
    }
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
      const tier=Math.min(5,Math.floor((t-h.since)/2));if(!tier)continue;
      const x=Math.round(e.x-tier*2),y=Math.round(e.y+e.r+2);
      c.fillStyle='#482c32';c.fillRect(x-1,y-1,tier*4+1,5);
      for(let j=0;j<tier;j++){c.fillStyle='#ffae64';c.fillRect(x+j*4,y,2,3);c.fillStyle='#ffe3a4';c.fillRect(x+j*4,y,1,1)}
    }
    if(s.effects.length)impacts(c,g,still);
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
  return {floor,air,pose,mix,held};
})();
