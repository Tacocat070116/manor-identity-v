'use strict';
const ThornRepair=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const interval=.12, travel=.075, baseStrikes=8, maxStrikes=16;
  const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  function landing(g,e,heading){
    for(const offset of [0,.35,-.35,.7,-.7,1.05,-1.05,1.45,-1.45]){
      const a=heading+Math.PI+offset,r=e.r+7,x=e.x+r*Math.cos(a),y=e.y+r*Math.sin(a);
      if(x>=19&&x<=W-19&&y>=26&&y<=H-22&&g.clearPath(e,{x,y},6))return {x,y};
    }
    return null;
  }
  function canTarget(g,e){
    if(e.hp<=0||e.shield)return false;
    const heading=e.heading??Math.atan2(g.player.y-e.y,g.player.x-e.x);
    return !!landing(g,e,heading);
  }
  function minimumTargets(){return 1}
  function enoughTargets(g){
    const minimum=minimumTargets(g);let count=0;
    for(const e of g.enemies)if(canTarget(g,e)&&++count===minimum)return true;
    return false;
  }
  function acquire(g,previous){
    const options=g.enemies.filter(e=>e.hp>0&&!e.shield).sort((a,b)=>gap(g.player,a)-gap(g.player,b));
    const fresh=options.filter(e=>!previous.includes(e.id));
    // Revisit the least recent target first when fewer than three are available.
    const fallback=options.filter(e=>previous.includes(e.id)).sort((a,b)=>previous.lastIndexOf(a.id)-previous.lastIndexOf(b.id));
    for(const enemy of [...fresh,...fallback]){
      const heading=enemy.heading??Math.atan2(g.player.y-enemy.y,g.player.x-enemy.x);
      const to=landing(g,enemy,heading);
      if(to)return {enemy,to,heading,repeated:previous.includes(enemy.id)};
    }
    return null;
  }
  function start(g){
    if(g.repair||!enoughTargets(g))return false;
    const attackSpeed=g.baseAttackInterval/g.attackInterval;
    const strikeLimit=Math.min(maxStrikes,Math.max(baseStrikes,Math.floor(baseStrikes*attackSpeed+1e-9)));
    g.repair={beat:0,strikeLimit,time:0,history:[],flight:null,landed:false};
    g.player.toolTime=0;g.player.dashTime=0;
    g.followSwings=[];g.swings=[];g.patternStrokes=[];g.patternMarks=[];g.attackTarget=null;
    g.heroEffect('gear',g.player,g.player,.78);g.event('repair');return true;
  }
  function finish(g){
    if(!g.repair)return;
    const p=g.player,flight=g.repair.flight;
    // An interrupted dash can be crossing cover. End on its last safe side.
    if(flight&&!g.repair.landed&&g.beds.some(b=>{
      const x=Math.max(b.x,Math.min(p.x,b.x+b.w)),y=Math.max(b.y,Math.min(p.y,b.y+b.h));
      return Math.hypot(p.x-x,p.y-y)<6;
    })){p.x=flight.from.x;p.y=flight.from.y}
    p.dashCD=g.skillCooldown;g.repair=null;
  }
  function step(g,dt){
    const r=g.repair,p=g.player;
    if(!r)return;
    if(!enoughTargets(g)){finish(g);return}
    if(r.time===0){
      const selected=acquire(g,r.history);
      if(!selected){finish(g);return}
      r.flight={...selected,from:{x:p.x,y:p.y}};r.landed=false;
      g.heroEffect('zip',p,r.flight.to,.22);
    }
    r.time+=dt;
    const f=r.flight;
    if(f&&!r.landed){
      const t=Math.min(1,r.time/travel),q=t*(2-t);
      p.x=f.from.x+(f.to.x-f.from.x)*q;p.y=f.from.y+(f.to.y-f.from.y)*q;
    }
    if(!r.landed&&r.time+1e-9>=travel){
      const e=f?.enemy;
      let hit=null;
      const end=e&&e.hp>0&&!e.shield?landing(g,e,e.heading??f.heading):null;
      if(!end){finish(g);return}
      r.landed=true;r.beat++;
      p.x=end.x;p.y=end.y;
      const angle=Math.atan2(e.y-p.y,e.x-p.x);
      p.dx=Math.cos(angle);p.dy=Math.sin(angle);p.face=p.dx<0?-1:1;
      const shearsBonus=g.inventory.shears?temper.value(g,'shears'):0;
      const repeatScale=f.repeated?.7:1;
      const power=(g.attackPower*temper.value(g,'toolbox')/100+shearsBonus)*repeatScale;
      const dealt=g.damage(e,power,true,0,'repair');
      if(g.inventory.shears&&dealt>0)g.shearsUntil=g.clock+3;
      if(dealt>0){
        hit=e.id;
        if(e.hp<=0)g.repairAllies.push({body:e,x:e.x,y:e.y,until:g.clock+4,next:g.clock+.25});
      }
      g.swings.push({x:p.x,y:p.y,angle:Math.atan2(p.dy,p.dx),reach:32,arc:Math.PI*70/180,kind:'swing',tint:'#f7d188',life:.14,duration:.14});
      r.history.push(hit);if(r.history.length>2)r.history.shift();
      if(!g.repair)return;
      if(r.beat===r.strikeLimit){finish(g);g.heroEffect('gear',p,p,.38);return}
    }
    if(r.time+1e-9>=interval){const extra=Math.max(0,r.time-interval);r.time=0;if(extra>1e-9)step(g,extra)}
  }
  function allies(g,dt){
    g.repairAllies=g.repairAllies.filter(a=>a.until>g.clock+1e-9);
    for(const a of g.repairAllies){
      if(a.body?.court)a.stepping=false;
      const range=g.attackRange('repairAlly');
      const e=g.autoCandidates(a,range,a.target)[0];
      a.target=e;
      if(!e)continue;
      const d=gap(a,e);
      if(d>45){
        const x=a.x,y=a.y,stride=Math.min(d-45,80*dt);
        g.move(a,(e.x-x)*stride/d,(e.y-y)*stride/d,6);
        if(a.body?.court){
          const travel=Math.hypot(a.x-x,a.y-y);
          a.stepping=travel>.01;a.strideTravel=(a.strideTravel||0)+travel;
          if(a.stepping&&Math.abs(a.x-x)>travel*.12)a.courtFacing=Math.sign(a.x-x);
        }
      }
      if(g.clock>=a.next&&g.clearPath(a,e,1)){
        if(a.body?.court){a.courtHitAt=g.clock;if(Math.abs(e.x-a.x)>d*.12)a.courtFacing=Math.sign(e.x-a.x)}
        a.next=g.clock+.75;g.heroEffect('ally',a,e,.18);g.damage(e,1,false,0,'repairAlly');
      }
    }
  }
  return {minimumTargets,enoughTargets,start,finish,step,allies};
})();
if(typeof module!=='undefined')module.exports=ThornRepair;
