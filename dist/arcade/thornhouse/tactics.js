'use strict';
const ThornTactics=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  function lead(game,e,seconds){
    const p=game.player,velocity=game.velocity||{x:0,y:0};
    return {x:clamp(p.x+velocity.x*seconds,22,W-22),y:clamp(p.y+velocity.y*seconds,29,H-25)};
  }
  function choose(game,moves){
    return moves[Math.floor(game.rng()*moves.length)];
  }
  function direction(game,e){
    const p=game.player,gait=e.profile.gait,dist=Math.hypot(p.x-e.x,p.y-e.y)||1;
    const forward={x:(p.x-e.x)/dist,y:(p.y-e.y)/dist};
    const shotLane=e.bodyRouteUntil>game.clock?game.clearPath(e,p,e.r):game.reaches(e);
    const fly=gait==='fly',side=e.id%2?1:-1;
    const range={perch:143,skate:90,flank:70,fly:76,stalk:12,guard:32}[gait];
    const radial=dist>range+16?1:dist<range-14?-.85:0;
    const flanking=['fly','skate','flank'].includes(gait);
    let lateral=flanking?(shotLane?.66:.92)*side:0;
    if(gait==='perch'&&!shotLane)lateral=.95*side;
    let x=forward.x*radial-forward.y*lateral,y=forward.y*radial+forward.x*lateral;
    // Find a firing lane around cover. Melee enemies keep the navigation field route.
    if(!fly&&!shotLane){
      const route=game.chase(e);
      x=route.x;y=route.y;
      if(flanking||gait==='perch'){
        for(const sign of [side,-side]){
          const pt={x:e.x-forward.y*sign*32,y:e.y+forward.x*sign*32};
          if(pt.x>20&&pt.x<W-20&&pt.y>27&&pt.y<H-24&&game.reaches(pt)&&game.clearPath(e,pt,e.r)){
            x=-forward.y*sign;y=forward.x*sign;break;
          }
        }
      }
    }
    for(const o of game.enemies){
      if(o===e||o.hp<=0)continue;
      const dx=e.x-o.x,dy=e.y-o.y,n=Math.hypot(dx,dy);
      if(n<34&&n>0){x+=dx/n*(1-n/34)*1.35;y+=dy/n*(1-n/34)*1.35}
    }
    const n=Math.max(1,Math.hypot(x,y));return {x:x/n,y:y/n};
  }
  // A telegraphed spike occupies its slot until its hitbox expires.
  function spikeSlot(game,except){
    let count=0;
    for(const h of game.hazards){
      if(h!==except&&h.groundSpike&&!(h.delay>0)&&h.live>0&&++count===3)return false;
    }
    return true;
  }
  function groundSpike(game,h){
    if(!(h.delay>0)&&!spikeSlot(game))return null;
    h.lead=h.wait;h.duration=h.live;
    h.groundSpike=true;game.hazards.push(h);return h;
  }
  // Time between a visible attack warning and its release.
  function windup(seconds){return Math.max(0,seconds-.2)}
  return {choose,lead,direction,windup,spikeSlot,groundSpike};
})();
if(typeof module!=='undefined')module.exports=ThornTactics;
