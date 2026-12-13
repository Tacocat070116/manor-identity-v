'use strict';
// Ordinary enemies borrow the court's red danger ink, charge particles, path
// markers and erupting materials. A trail or a dotted arrow is never a hitbox.
const ThornFoeEffects=(()=>{
  const {sin,cos,round,hypot,atan2,min,max,PI}=Math;
  const ink=ThornBossEffects.style({review:true});
  const materials={
    mine:  [['mini',4],['mid',7],['mini',2]],
    mortar:[['mini',3],['mid',0],['boss',11]],
    flare: [['boss',0],['mini',5],['boss',12]],
    hop:   [['mini',8],['mid',4],['mini',6]],
    trail: [['mid',9],['mini',10],['mini',12]]
  };
  const groundOnly=new Set(['mine','mortar','flare','hop']);
  const discs=new WeakMap();
  function ground(c,h,floor,still,top=false){
    if(h.delay>0||h.live<=0)return;
    let mark=discs.get(h);
    if(!mark){
      const [rank,index]=(materials[h.mobAction]||materials.mortar)[floor];
      // Keep rendering metadata out of Run.hazardTouches.
      const id={review:{rank,index}};
      const shape={...h,shape:h.shape||'disc',
        fxSlot:h.mobAction==='flare'?1:h.mobAction==='trail'?2:0};
      mark={id,shape};discs.set(h,mark);
    }
    const {shape,id}=mark;
    shape.wait=h.wait;shape.live=h.live;
    if(top)ThornBossEffects.rim(c,shape,id,true);
    else ThornBossEffects.area(c,shape,id,still);
  }

  // Trace the first part of a shot with the actual release and collision code.
  // Both the actors and the world used for tracing are private. Follow-up shots
  // are read only when locked, never predicted by sampling the combat RNG.
  const paths=new WeakMap();
  function trace(e,game){
    if(groundOnly.has(e.action))return [];
    const wall=game.emotion?.wall;
    const probe={
      floor:game.floor,room:game.room,beds:game.beds,player:{x:-1000,y:-1000},
      emotion:wall?{wall:{x:wall.x,rushing:new Set()}}:null,
      hostile:[],hazards:[],rng:()=>1,event(){},hurt(){},
      move:(body,x,y,r)=>game.move(body,x,y,r),moveRush:ThornGame.Run.prototype.moveRush,
      enemySpeed:(body,speed)=>game.enemySpeed(e,speed)
    };
    const actor={...e};
    const dt=1/60,lines=[];
    if(actor.aftershot||actor.repeat>0){
      for(const angle of actor.aftershot?.angles||[actor.angle]){
        const speed=actor.aftershot?.speed??(85+game.floor*13);
        probe.hostile.push({x:e.x,y:e.y,vx:speed*cos(angle),vy:speed*sin(angle),life:5});
      }
    }else ThornFoes.release(probe,actor);
    if(actor.charge>0){
      const pts=[[e.x,e.y]];
      for(let i=0;i<50&&actor.charge>0;i++){
        ThornFoes.step(probe,actor,dt);
        pts.push([actor.x,actor.y]);
      }
      const band=route(pts,e.r);
      if(band)lines.push(band);
    }
    // A fork starts as one shot. Its two children appear during the dry run
    // exactly where the projectile would split, even on the faster floors.
    for(const b of probe.hostile){
      const pts=[[b.x,b.y]];
      const split=b.forkAfter>0,child=e.action==='fork'&&!split;
      const length=b.rail?108:b.curve?65:b.bounces?87:child?35:54;
      const steps=Math.min(120,Math.ceil(length/(dt*hypot(b.vx,b.vy))));
      for(let i=0;i<steps&&b.life>0;i++){
        ThornFoes.projectile(probe,b,dt,ThornGame.overlaps);
        if(b.life>0||b.forkAfter<=0)pts.push([b.x,b.y]);
      }
      const line=route(pts,b.rail?3:0,child||e.action==='pincer'?0:8);
      if(line)lines.push(line);
    }
    return lines;
  }

  // Retain the true centreline when turning around cover. The two lip paths
  // use the exact same pixel rim painter as a boss disc.
  function route(pts,radius,trim=0){
    let length=0;
    const dist=[0];
    for(let i=1;i<pts.length;i++){
      length+=hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);dist.push(length);
    }
    if(length<trim+3)return null;
    function point(t){
      const d=trim+t*(length-trim);
      let lo=0,hi=pts.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(dist[mid]<d)lo=mid;else hi=mid;
      }
      const f=(d-dist[lo])/(dist[hi]-dist[lo]||1);
      return [pts[lo][0]*(1-f)+pts[hi][0]*f,pts[lo][1]*(1-f)+pts[hi][1]*f];
    }
    if(!radius)return {point};
    const solid=new Path2D(),dashes=new Path2D();
    const n=Math.ceil(length*1.5);
    let prev=point(0);
    for(let i=1;i<=n;i++){
      const curr=point(i/n),dx=curr[0]-prev[0],dy=curr[1]-prev[1],s=radius/(hypot(dx,dy)||1);
      for(const sign of [-1,1]){
        const x=round(curr[0]-sign*s*dy),y=round(curr[1]+sign*s*dx);
        solid.rect(x,y,1,1);if(i%17<10)dashes.rect(x,y,1,1);
      }
      prev=curr;
    }
    return {point,radius,pts,solid,dashes};
  }
  function signal(c,e,game,still){
    // The disc is both the warning and the actual landing for these attacks.
    if(groundOnly.has(e.action))return;
    const stage=e.aftershot||e.repeat||e.target;
    const wall=game.emotion?.wall?.x,cover=game.beds.length;
    const rate=['dash','trail','hook'].includes(e.action)?game.enemySpeed(e,1):0;
    let cached=paths.get(e);
    if(!cached||cached.stage!==stage||cached.target!==e.target||cached.x!==e.x||cached.y!==e.y||
        cached.cover!==cover||cached.wall!==wall||cached.rate!==rate||cached.action!==e.action){
      cached={stage,target:e.target,x:e.x,y:e.y,action:e.action,cover,wall,rate,lines:trace(e,game)};
      paths.set(e,cached);
    }
    const wait=e.aftershot?.wait??(e.repeat>0?e.volleyWait:e.wind);
    c.save();
    for(const q of cached.lines){
      if(q.radius){
        c.save();c.beginPath();
        for(const [x,y] of q.pts)c.lineTo(x,y);
        c.strokeStyle=ThornBossEffects.reviewHatch(c,ink.hatch);
        c.lineWidth=q.radius*2;c.stroke();c.restore();
        ThornBossEffects.reviewRim(c,q.solid,q.dashes,wait);
      }
      FlorabyssReview.guidePath(c,q.point,wait<=.22?ink.light:ink.dash);
      const [x,y]=q.point(still?.56:1-(wait*2.3)%1);
      dot(c,x,y,ink.light,2);
    }
    c.restore();
  }
  function dot(c,x,y,col,size=1){
    c.fillStyle=col;c.fillRect(round(x),round(y),size,size);
  }
  function stroke(c,x,y,X,Y,col,size=1){
    const n=max(1,Math.ceil(max(Math.abs(X-x),Math.abs(Y-y))));
    c.fillStyle=col;
    for(let i=0;i<=n;i++)c.fillRect(round(x+(X-x)*i/n),round(y+(Y-y)*i/n),size,size);
  }

  // Distinguish a direct seed, a cutting feather, a rotating shell and a
  // splitting bud. The bright core stays at the centre of the collision disc.
  const forms={fan:'feather',drift:'feather',recoil:'feather',ring:'shell',bank:'shell',
    spiral:'shell',fork:'bud',pincer:'bud',rail:'lance',burst:'lance',cross:'star'};
  // One extra pixel per side on the sprite only. Keep the white centre on
  // the projectile and the thin trails behind it, even in a dense volley.
  const shotInk={edge:'#210d24',red:'#ff3256',flare:'#ff866e',light:'#fffde9'};
  function shot(c,b,t,still){
    const key=forms[b.mobAction],a=atan2(b.vy,b.vx),dx=cos(a),dy=sin(a);
    const x=round(b.x),y=round(b.y),life=5-b.life;
    const spin=still?0:t*6;
    const {edge,red,flare,light}=shotInk;
    const tail=b.rail?17:b.curve?12:key==='lance'?10:8;
    const point=(u,v)=>[x+u*dx-v*dy,y+u*dy+v*dx];
    c.save();
    for(const sign of [-1,1]){
      const bend=b.curve?Math.sign(b.curve)*2:0;
      const spread=(b.forkAfter>0?5:key==='feather'?4:2)*sign;
      const [tx,ty]=point(-tail,spread+bend);
      stroke(c,tx,ty,x,y,edge,2);
      stroke(c,tx,ty,x,y,sign>0?red:ink.dash);
    }
    if(key==='lance'){
      const [u,v]=point(-tail-2,0);
      stroke(c,u,v,x,y,light);
    }
    if(key==='shell'||key==='star'){
      const n=key==='star'?4:3;
      for(let i=0;i<n;i++){
        const f=a+2*PI*i/n+spin*(b.curve||1);
        const u=x+6*cos(f),v=y+6*sin(f);
        stroke(c,u-1,v-1,x,y,edge,3);stroke(c,u,v,x,y,i%2?ink.dash:red);
      }
    }
    for(let j=-5;j<=5;j++){
      const w=5-Math.abs(j);
      c.fillStyle=edge;c.fillRect(x-w,y+j,2*w+1,1);
      if(w){c.fillStyle=j<0?flare:red;c.fillRect(x-w+1,y+j,w*2-1,1)}
    }
    dot(c,x-1,y-1,light,3);
    c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);
    if(key==='shell')dot(c,x,y,ink.hatch);
    if(key==='bud'){
      for(const sign of [-1,1]){
        const [u,v]=point(-5,sign*3);
        dot(c,u-1,v-1,edge,3);dot(c,u,v,light);
      }
    }
    if(life<.11&&!still){
      for(const sign of [-1,1]){
        const [u,v]=point(-life*hypot(b.vx,b.vy),sign*(3+life*36));
        dot(c,u,v,ink.dash,2);dot(c,u,v,light);
      }
    }
    c.restore();
  }
  function wake(c,e,game,still){
    if(!(e.charge>0||e.slide>0)||!e.stepping)return;
    const a=e.heading,dx=cos(a),dy=sin(a),len=e.charge>0?20:11;
    c.save();
    for(const s of [-1,1]){
      for(let n=3;n<len;n++){
        const f=n/len,w=s*(e.r*(1-f*.47)+sin(f*4+(still?0:game.clock*18)));
        const x=e.x-dx*n-dy*w,y=e.y-dy*n+dx*w;
        dot(c,x,y,ink.shade,2);dot(c,x,y,f<.35?ink.light:f<.7?ink.ink:ink.hatch);
        if(n%5===0)dot(c,x-w*dy*.6,y+w*dx*.6,ink.dash);
      }
    }
    c.restore();
  }
  function impact(c,f,t,still){
    const p=still?.45:(t-f.at)/.18;
    if(p<0||p>=1)return;
    c.save();
    const count=f.action==='bank'?6:5;
    for(let i=0;i<count;i++){
      const a=f.angle+i*2*PI/count,d=(i%2?9:6)*(1-(1-p)**2);
      const x=f.x+cos(a)*d,y=f.y+sin(a)*d-3*sin(PI*p);
      if(p<.62)stroke(c,x,y,x-2*cos(a),y-2*sin(a),ink.ink,2);
      dot(c,x,y,p<.72?ink.light:ink.dash);
    }
    c.restore();
  }
  return {trace,signal,ground,wake,shot,impact};
})();
