'use strict';
const ThornMercenaryEffects=(()=>{
  const {W,H}=ThornGame,{lead,radius,afterglow}=ThornMercenary;
  const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n));
  const wrap=(n,span)=>n-Math.floor(n/span)*span;
  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function polygon(c,vertices,color){
    c.beginPath();
    for(let i=0;i<vertices.length;i+=2){
      if(i)c.lineTo(vertices[i],vertices[i+1]);else c.moveTo(vertices[i],vertices[i+1]);
    }
    c.closePath();c.fillStyle=color;c.fill();
  }
  // Atlas rows contain the 18-frame blast variants, aircraft shadow and windblown smoke.
  const tile=48,frames=18,variants=3;
  const atlas=new Image();atlas.src='art/air-support.png?v=c3e971c04ab5';
  function explosions(c,g){
    if(!g.airFlashes.length||!atlas.naturalWidth)return;
    for(const b of g.airFlashes){
      const age=g.clock-b.at,u=clamp(age/afterglow),f=Math.min(frames-1,Math.floor(u*frames));
      if(age<.3){
        c.globalAlpha=(1-age/.3)*.85;c.strokeStyle='#ffd88b';c.lineWidth=1.5;
        c.beginPath();c.arc(b.x,b.y,Math.max(1,radius*clamp(.2+age*5)),0,tau);c.stroke();
      }
      c.globalAlpha=1;
      c.drawImage(atlas,f*tile,(b.index%variants)*tile,tile,tile,Math.round(b.x)-48,Math.round(b.y)-70,96,96);
    }
  }

  const rainByRaid=new WeakMap();
  function rainFor(raid,roomSeed){
    if(rainByRaid.has(raid))return rainByRaid.get(raid);
    // Sample once per call, independently of combat rolls and the number of frames drawn.
    const random=ThornGame.seeded(roomSeed^Math.round(raid.start*1000));
    const layers=[[],[]];
    for(const [layer,drops] of layers.entries()){
      // Pre-fill the sky. Each streak enters above the frame and follows its own path to the bottom.
      for(let start=-3.5;start<raid.duration;start+=(.2+1.6*random())/16){
        const speed=(layer?157:118)*(.85+.35*random());
        const slope=.16+.16*random(),length=(layer?6:4)+3*random();
        const travel=H+length,x=random()*(W+travel*slope);
        drops.push({start,end:start+travel/speed,x,speed,slope,length});
      }
    }
    rainByRaid.set(raid,layers);return layers;
  }
  function weather(c,g,t,still){
    c.globalAlpha=weatherOpacity(t,g.airRaid.duration);
    const time=still?0:t;
    // Wind-driven banks have wide, sparse silhouettes; never accumulate canvas particles.
    for(let i=0;i<8;i++){
      const x=wrap(i*103-time*(9+i%3),W+140)-70,y=22+(i*71)%(H-55)+Math.sin(time*.7+i)*4;
      if(atlas.naturalWidth)c.drawImage(atlas,150+(i%3)*90,148,88,24,Math.round(x),Math.round(y),105,20);
    }
    c.lineWidth=1;
    for(const [layer,drops] of rainFor(g.airRaid,g.room.seed).entries()){
      c.strokeStyle=layer?'#c5dbe074':'#acc7cd45';c.beginPath();
      for(const d of drops){
        if(d.start>time)break;
        if(time>=d.end)continue;
        const fall=(time-d.start)*d.speed,x=d.x-fall*d.slope,y=fall-d.length;
        c.moveTo(x,y);c.lineTo(x-d.length*d.slope,y+d.length);
      }
      c.stroke();
    }
  }
  function flyoverX(raid,age){
    const pass=clamp((age-.18)/(raid.duration-.4));
    return raid.right+75-(raid.right-raid.left+150)*pass;
  }
  function corridor(c,raid,age,still){
    const {left,right,top,bottom}=raid,width=right-left,height=bottom-top;
    const fade=clamp((raid.duration-age)/.45);
    c.globalAlpha=fade;
    const wash=c.createLinearGradient(0,top,0,bottom);
    wash.addColorStop(0,'#dc553e38');wash.addColorStop(.5,'#eb74281c');wash.addColorStop(1,'#f071433b');
    c.fillStyle=wash;c.fillRect(left,top,width,height);
    c.strokeStyle=age<.7?'#ff986cb3':'#e4835e77';c.lineWidth=1;c.setLineDash([9,5]);c.lineDashOffset=still?0:-age*10;
    c.beginPath();c.moveTo(left,top);c.lineTo(right,top);c.moveTo(left,bottom);c.lineTo(right,bottom);c.stroke();c.setLineDash([]);
  }
  function floor(c,g,still){
    const raid=g.airRaid;
    if(!raid&&!g.airFlashes.length)return;
    c.save();
    if(raid){
      const age=g.clock-raid.start;c.globalAlpha=weatherOpacity(age,raid.duration);
      box(c,0,0,W,H,'#17253452');corridor(c,raid,age,still);
    }
    explosions(c,g);c.restore();
  }
  function weatherOpacity(age,duration){return clamp(Math.min(.28+age*2,(duration-age)*3+.08))}
  function flyover(c,g,still){
    const raid=g.airRaid;if(!raid)return;
    const age=g.clock-raid.start;
    c.save();
    if(atlas.naturalWidth){
      const x=flyoverX(raid,age),y=raid.y+5-10*clamp(age/raid.duration);
      // Shade the terrain and bodies together. The overlay blend preserves emissive firelight.
      c.globalCompositeOperation='overlay';c.globalAlpha=(still?.57:.65)*clamp((raid.duration-age)/.45);
      c.drawImage(atlas,0,144,139,105,Math.round(x-69),Math.round(y-52),139,105);
      c.globalCompositeOperation='source-over';
    }
    weather(c,g,age,still);
    c.restore();
  }

  // Shoot, recoil, hold the launcher overhead, then lower it over the warning interval.
  function signalPose(c,g,pose,red,survivor,still){
    const raid=g.airRaid,p=g.player,u=clamp((g.clock-raid.start)/lead);
    const recoil=still?0:clamp(1-u/.34),lower=clamp((u-.48)/.52);
    c.save();c.translate(Math.round(p.x),Math.round(p.y)-4);c.scale(raid.face,1);
    c.save();c.rotate(-.15*recoil);c.scale(1+.06*recoil,1-.09*recoil);
    survivor(c,'mercenary',0,recoil,pose,1,red);c.restore();
    c.translate(4,-1+Math.round(recoil));c.rotate(.32-recoil*.14+lower*1.15);
    box(c,0,-7,4,8,'#384237');box(c,1,-7,3,5,red?'#c56e65':'#879a69');
    box(c,1,-10,4,4,'#cbaa80');box(c,2,-15,4,7,'#383640');box(c,2,-15,2,6,'#a6a79a');
    box(c,1,-16,6,2,'#dea260');box(c,2,-16,3,1,'#ffe5aa');
    if(u<.19){
      const s=still?.7:1-u*2;c.translate(3,-17);c.scale(s,s);
      polygon(c,[-6,-2,-2,-4,-4,-9,0,-6,2,-13,3,-5,8,-7,5,-2,8,0,2,0,0,3,-1,0],'#caff95');
      box(c,-1,-6,3,6,'#fff9ca');
    }
    c.restore();
  }
  function marker(c,raid,age,still){
    const x=raid.x,y=raid.y;
    c.strokeStyle='#a7f7acb3';c.lineWidth=1;c.beginPath();c.ellipse(x,y+2,8,3,0,0,tau);c.stroke();
    box(c,x-2,y-1,4,4,'#537b57');box(c,x-1,y-4,2,4,'#d5ffad');
    const u=clamp(age/lead),lift=1-(1-u)**2;
    const sx=x+raid.face*(8+u*6),sy=Math.max(8,y-19-lift*36);
    c.fillStyle='#a3ed8d88';c.beginPath();c.arc(sx,sy,still?4:4+Math.sin(age*9),0,tau);c.fill();
    box(c,sx-1,sy-2,3,4,'#e8ffbe');
    for(let i=1;i<=7;i++){
      const w=wrap(i/7+(still?0:age*.8),1),dy=age<lead?w*lift*33:-w*13;
      box(c,sx-(age<lead?raid.face*4:w*7),sy+dy,2,2,w<.45?'#d6f5ac98':'#a6b8a060');
    }
  }
  function warnings(c,g,still){
    const raid=g.airRaid;if(!raid)return;
    c.save();marker(c,raid,g.clock-raid.start,still);
    for(let i=raid.landed;i<raid.warned;i++){
      const b=raid.bombs[i],u=clamp((g.clock-b.warnAt)/lead);
      c.lineWidth=2;c.strokeStyle='#5f342d';c.beginPath();c.arc(b.x,b.y,radius-.8,0,tau);c.stroke();
      c.lineWidth=1;c.strokeStyle='#ffd493';c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
      let inside=0;
      for(let j=raid.landed;j<i;j++)if(Math.hypot(raid.bombs[j].x-b.x,raid.bombs[j].y-b.y)<3)inside++;
      c.strokeStyle='#fff1b8';c.beginPath();c.arc(b.x,b.y,radius-2-inside*2,-Math.PI/2,-Math.PI/2+tau*u);c.stroke();
      box(c,b.x-3,b.y,7,1,'#f4bc7b');box(c,b.x,b.y-3,1,7,'#f4bc7b');
      if(!still){
        const x=b.x+(1-u)*7,y=b.y-(1-u)*30;
        box(c,x,y-6,2,4,'#ffe4a4');box(c,x-1,y-3,4,4,'#50484a');box(c,x,y,2,2,'#eab982');
      }
    }
    c.restore();
  }
  return {floor,flyover,warnings,signalPose};
})();
