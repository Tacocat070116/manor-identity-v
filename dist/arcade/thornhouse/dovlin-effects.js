'use strict';
const ThornDovlinEffects=(()=>{
  const inks={shock:'#8ae3e8',fire:'#ffae63',blast:'#e6a0ef'};
  function circle(c,x,y,r,color,fill=false){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.stroke()}
  }
  function bottle(c,x,y,angle,mode){
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);
    c.fillStyle='#2c2633';c.fillRect(-4,-2,8,7);c.fillRect(-2,-5,4,4);
    c.fillStyle='#ebc587';c.fillRect(-2,-6,4,2);c.fillStyle=inks[mode];c.fillRect(-3,0,6,4);
    c.fillStyle='#eff6d9';c.fillRect(-2,-2,1,4);
    c.fillStyle='#463945';c.fillRect(0,1,2,1);c.restore();
  }
  function position(b,t){
    const u=Math.max(0,Math.min(1,(t-b.start)/(b.lands-b.start))),o=b.attack.origin;
    return {x:o.x+(b.x-o.x)*u,y:o.y+(b.y-o.y)*u,u};
  }
  function floor(c,g,still){
    if(!g.inventory.dovlin)return;
    const s=g.dovlin,t=g.clock;
    c.save();
    for(const z of s.zones){
      const r=ThornDovlin.fireRadius;
      circle(c,z.x,z.y,r,'#dd6c2821',true);circle(c,z.x,z.y,r,'#ed945f88');
      for(let j=0;j<7;j++){
        const a=j*2.4+z.start,offset=Math.sqrt((j+.5)/7)*r*.88;
        const x=Math.round(z.x+Math.cos(a)*offset),y=Math.round(z.y+Math.sin(a)*offset);
        const h=still?4:3+Math.floor(3*(.5+.5*Math.sin(t*9+j)));
        c.fillStyle='#de7142';c.fillRect(x-2,y-h,4,h);c.fillStyle='#f9c274';c.fillRect(x,y-h-2,1,h);
      }
    }
    for(const b of s.bottles){
      const p=position(b,t);
      if(!b.landed){
        c.fillStyle='#19162366';c.fillRect(Math.round(p.x)-3,Math.round(p.y),7,2);
      }else if(b.mode==='blast'){
        const r=ThornDovlin.blastRadius;
        circle(c,b.x,b.y,r,'#dc9de877');circle(c,b.x,b.y,r*Math.min(1,(t-b.lands)/(b.burst-b.lands)),'#f6b8ec');
        bottle(c,b.x,b.y-3,-.42,'blast');
      }
    }
    c.restore();
  }
  function air(c,g,still){
    if(!g.inventory.dovlin)return;
    const s=g.dovlin,t=g.clock,p=g.player;
    c.save();
    if(s.swapEnd){
      const u=1-(s.swapEnd-t)/ThornDovlin.swapTime;
      bottle(c,p.x+7*p.face,p.y-10-(still?0:Math.sin(u*Math.PI)*8),still?0:u*6.28,s.mode);
    }
    for(const b of s.bottles){
      if(b.landed)continue;
      const q=position(b,t),height=8*(1-q.u)+Math.sin(Math.PI*q.u)*33;
      bottle(c,q.x,q.y-height,still?-.4:q.u*4+b.angle,b.mode);
    }
    for(const [e,h] of s.heat){
      const tier=Math.min(5,Math.floor((t-h.since)/2));
      for(let j=0;j<tier;j++){
        c.fillStyle='#68372c';c.fillRect(e.x-7+j*3,e.y+e.r+2,3,4);
        c.fillStyle='#ffbd64';c.fillRect(e.x-7+j*3,e.y+e.r+2,2,3);
      }
    }
    for(const f of s.effects){
      const u=Math.min(1,(t-f.at)/.24);
      c.globalAlpha=1-u;
      if(f.kind==='arc'){
        if(f.x===f.tx&&f.y===f.ty){
          c.strokeStyle=inks.shock;c.beginPath();c.moveTo(f.x+2,f.y-12);c.lineTo(f.x-3,f.y-5);c.lineTo(f.x+2,f.y-5);c.lineTo(f.x-2,f.y+2);c.stroke();
        }else{
          const dx=f.tx-f.x,dy=f.ty-f.y,n=Math.hypot(dx,dy);
          c.beginPath();c.moveTo(f.x,f.y);
          for(let j=1;j<5;j++){const a=(j%2?1:-1)*3;c.lineTo(f.x+dx*j/5-dy/n*a,f.y+dy*j/5+dx/n*a)}
          c.lineTo(f.tx,f.ty);c.strokeStyle=inks.shock;c.stroke();
        }
      }else{
        const r=f.r||8;circle(c,f.x,f.y,Math.max(1,r*(.3+.7*u)),f.kind==='blast'?inks.blast:inks.shock);
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3+.35,reach=r*(.3+.7*u);
          c.fillStyle=j%2?'#fff1de':inks[f.kind==='blast'?'blast':'shock'];
          c.fillRect(Math.round(f.x+Math.cos(angle)*reach),Math.round(f.y+Math.sin(angle)*reach),2,3);
        }
      }
    }
    c.restore();
  }
  return {floor,air};
})();
