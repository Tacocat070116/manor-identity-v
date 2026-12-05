'use strict';
const ThornDovlin=(()=>{
  const {TILE_WIDTH:m}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const modes=['shock','fire','blast'],names={shock:'완전 짜릿해',fire:'완전 뜨거워',blast:'완전 황홀해'};
  const swapTime=.35,fireRadius=1.25*m,blastRadius=m,eps=1e-8;
  const summary='기본 공격으로 장애물 너머의 적에게 도블린을 던집니다. 자동 조준 4.5m · 최대 5m. 획득하면 기존 공격 유물을 교체하며, 이후 다른 공격 유물은 보상에 등장하지 않습니다.';
  const sections=[
    ['다음!','0.35초 동안 모든 행동을 멈추고 짜릿해 → 뜨거워 → 황홀해 순서로 병을 바꿉니다. 황홀해 다음에는 짜릿해로 돌아옵니다.'],
    [names.shock,'병의 직격은 공격력의 80%입니다. 맞은 적은 0.45초마다 5회 감전됩니다. 매회 공격력의 80%를 대상과 그 주변 4m 안의 적에게 균등하게 나눕니다.'],
    [names.fire,'직격 피해 없이 착지점에 반경 1.25m의 불길이 3초 동안 남습니다. 초당 공격력의 120% 피해를 주며, 불길 안에 연속으로 머문 적은 2초마다 화상 피해가 20%씩 증가합니다(최대 +100%, 초당 공격력의 240%). 불길이 겹쳐도 한 번만 적용되며, 모든 불길에서 벗어나면 화상과 중첩이 즉시 사라집니다.'],
    [names.blast,'멀리 던질수록 늦게 터집니다. 착지 0.25~0.45초 뒤 반경 1m 안의 적에게 공격력의 130% 피해를 주고 폭심에서 0.3m 밀어냅니다.']
  ];
  function reset(g){
    g.dovlin={mode:g.dovlin?.mode||modes[0],swapEnd:0,bottles:[],zones:[],shocks:[],heat:new Map(),effects:[]};
  }
  function swapping(g){return !!g.dovlin?.swapEnd}
  function swap(g){
    if(swapping(g))return false;
    g.dovlin.swapEnd=g.clock+swapTime;g.player.moving=false;return true;
  }
  function finishSwap(g){
    const s=g.dovlin;
    if(s.swapEnd&&g.clock+eps>=s.swapEnd){
      s.mode=modes[(modes.indexOf(s.mode)+1)%modes.length];s.swapEnd=0;
    }
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function throwBottle(g,angle,target){
    const p=g.player,s=g.dovlin,range=g.attackRange('dovlin');
    const reach=Math.min(range.max,target?dist(p,target):range.max);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    // Clip the ray at the room edge without changing the throw direction.
    const length=Math.min(reach,dx>0?(461-p.x)/dx:dx<0?(19-p.x)/dx:Infinity,
      dy>0?(278-p.y)/dy:dy<0?(26-p.y)/dy:Infinity);
    const attack=Attack.volley(false,++p.volley);
    Object.assign(attack,{origin:{x:p.x,y:p.y},range,bookHeading:angle});
    const lands=g.clock+.22+.18*length/range.max;
    if(Math.abs(dx)>.05)p.face=Math.sign(dx);
    s.bottles.push({mode:s.mode,face:p.face,x:p.x+dx*length,y:p.y+dy*length,angle,lands,
      burst:lands+.25+.2*length/range.max,start:g.clock,attack,power:g.attackPower,landed:false});
    p.shoot=g.attackInterval;
    g.event('shot');
  }
  function mark(g,kind,point,at,r=0,end=point){
    g.dovlin.effects.push({kind,x:point.x,y:point.y,tx:end.x,ty:end.y,at,r});
  }
  function land(g,b){
    if(b.mode==='fire'){
      g.dovlin.zones.push({x:b.x,y:b.y,start:b.lands,end:b.lands+3,attack:b.attack,power:b.power});return;
    }
    if(b.mode!=='shock')return;
    const e=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(b,e,3)).sort((a,c)=>dist(b,a)-dist(b,c))[0];
    mark(g,'shatter',b,b.lands);
    if(e&&Attack.hit(g,e,b.power*.8,b.attack,'dovlin')>0&&e.hp>0){
      g.dovlin.shocks.push({source:e,power:b.power,left:5,next:b.lands+.45});
    }
  }
  function explode(g,b){
    mark(g,'blast',b,b.burst,blastRadius);
    for(const e of g.enemies.slice()){
      if(!g.canBasicAttack(e)||!Ranges.inRange(b,e,blastRadius))continue;
      if(Attack.hit(g,e,b.power*1.3,b.attack,'dovlin')<=0||e.hp<=0)continue;
      const angle=dist(b,e)>eps?Math.atan2(e.y-b.y,e.x-b.x):b.angle;
      const steps=Math.ceil(.3*m/2),step=.3*m/steps;
      for(let i=0;i<steps;i++)g.move(e,Math.cos(angle)*step,Math.sin(angle)*step,e.r);
    }
  }
  function shockTicks(g){
    for(const s of g.dovlin.shocks){
      while(s.left&&s.next<=g.clock+eps&&s.source.hp>0){
        if(g.canBasicAttack(s.source)){
          const targets=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(s.source,e,4*m));
          for(const e of targets){
            g.damage(e,s.power*.8/targets.length,false,0,'dovlinShock');
            mark(g,'arc',s.source,s.next,0,e);
          }
        }
        s.left--;s.next+=.45;
      }
    }
    g.dovlin.shocks=g.dovlin.shocks.filter(s=>s.left&&s.source.hp>0);
  }
  function burn(g,e,z,from,to){
    const heat=g.dovlin.heat;
    let h=heat.get(e);
    if(!h||h.until<from-eps){h={since:from,next:from+.25,until:from};heat.set(e,h)}
    h.until=Math.max(h.until,to);
    while(h.next<=to+eps&&e.hp>0){
      const tier=Math.min(5,Math.floor((h.next-h.since-.125)/2));
      Attack.hit(g,e,z.power*.3*(1+tier*.2),z.attack,'dovlinFire');
      h.next+=.25;
    }
  }
  function update(g,dt){
    const s=g.dovlin,now=g.clock;
    s.bottles=s.bottles.filter(b=>{
      if(now+eps<b.lands)return true;
      if(!b.landed){b.landed=true;land(g,b)}
      if(b.mode!=='blast')return false;
      if(now+eps<b.burst)return true;
      explode(g,b);return false;
    });
    shockTicks(g);
    // Merge successive time slices of overlapping pools. Each target owns one tick clock.
    for(const e of g.enemies){
      if(!g.canBasicAttack(e)){s.heat.delete(e);continue}
      for(const z of s.zones){
        if(!Ranges.inRange(z,e,fireRadius))continue;
        const from=Math.max(now-dt,z.start,s.heat.get(e)?.until??-Infinity),to=Math.min(now,z.end);
        if(to>from)burn(g,e,z,from,to);
      }
      if(s.heat.has(e)&&!s.zones.some(z=>z.end>now+eps&&Ranges.inRange(z,e,fireRadius)))s.heat.delete(e);
    }
    s.zones=s.zones.filter(z=>z.end>now+eps);
    for(const e of s.heat.keys())if(e.hp<=0)s.heat.delete(e);
    s.effects=s.effects.filter(f=>now-f.at<.24);
  }
  return {summary,sections,modes,names,fireRadius,blastRadius,swapTime,reset,swap,swapping,finishSwap,throwBottle,update};
})();
if(typeof module!=='undefined')module.exports=ThornDovlin;
