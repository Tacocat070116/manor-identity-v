'use strict';
const ThornDovlin=(()=>{
  const {TILE_WIDTH:m}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const modes=['shock','fire','blast'],names={shock:'완전 짜릿해',fire:'완전 뜨거워',blast:'완전 황홀해'};
  const rate=1.8,swapTime=.45,blastRadius=m,eps=1e-8;
  const burnStep=.7,burnCap=10,burnTick=.25;
  const summary='기본 공격으로 장애물 너머의 적에게 도블린을 던집니다. 자동 조준 3.5m · 최대 4m. 획득하면 기존 공격 유물을 교체하며, 이후 다른 공격 유물은 보상에 등장하지 않습니다.';
  const sections=[
    ['과음해도 사람답게','기본 공격 속도는 초당 1.8회로 고정됩니다. 공격 속도 증가 효과를 받지 않습니다.'],
    ['다음!','0.45초 동안 모든 행동을 멈추고 짜릿해 → 뜨거워 → 황홀해 순서로 병을 바꿉니다. 황홀해 다음에는 짜릿해로 돌아옵니다.'],
    [names.shock,'직격 시 공격력의 80% 피해를 주고 3초간 감전시킵니다. 0.9초마다 공격력의 30% 피해를 줍니다. 매회 직격 대상 주변 5m 안의 다른 적 1기당 총 피해 계수가 10%p 증가하며, 직격 대상과 주변 적이 이 피해를 균등하게 나눠 받습니다. 병마다 감전이 별도로 적용됩니다.'],
    [names.fire,'직격 피해 없이 맞은 적을 3초간 불태웁니다. 화상은 초당 공격력의 120% 피해를 주고, 0.7초마다 기본 화상 피해의 20%씩 강해집니다. 최대 +200%(초당 공격력의 360%)까지 증가합니다. 다시 맞히면 단계를 유지하고 지속시간을 3초로 갱신합니다.'],
    [names.blast,'거리에 따라 착지 0.35~0.65초 뒤 폭발합니다. 반경 1m 안의 적에게 2초간 취기를 부여하고 공격력의 90% 피해를 줍니다. 최초 폭발을 포함해 ‘완전 황홀해’ 피해를 받을 때마다 26% 확률로 1~3코인을 떨어뜨립니다.']
  ];
  function reset(g){
    g.dovlin={mode:g.dovlin?.mode||modes[0],swapEnd:0,nextThrow:null,bottles:[],shocks:[],heat:new Map(),effects:[]};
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
      burst:lands+.35+.30*length/range.max,start:g.clock,attack,power:g.attackPower,landed:false});
    // Preserve the scheduled cadence across fractional frames, without banking missed throws.
    const due=s.nextThrow;
    s.nextThrow=(due!==null&&Math.abs(g.clock-due)<=.033+eps?due:g.clock)+1/rate;
    p.shoot=s.nextThrow-g.clock;
    g.event('shot');
  }
  function mark(g,kind,point,at,r=0,end=point){
    g.dovlin.effects.push({kind,x:point.x,y:point.y,tx:end.x,ty:end.y,at,r});
  }
  function land(g,b){
    if(b.mode==='blast')return;
    const target=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(b,e,3)).sort((a,c)=>dist(b,a)-dist(b,c))[0];
    if(b.mode==='fire'){
      if(target){
        const heat=g.dovlin.heat.get(target);
        if(heat){
          heat.until=b.lands+3;heat.attack=b.attack;heat.power=b.power;
        }else{
          g.dovlin.heat.set(target,{since:b.lands,paid:b.lands,next:b.lands+burnTick,until:b.lands+3,attack:b.attack,power:b.power});
        }
      }
      return;
    }
    mark(g,'shatter',b,b.lands);
    if(target&&Attack.hit(g,target,b.power*.8,b.attack,'dovlin')>0&&target.hp>0){
      g.dovlin.shocks.push({source:target,power:b.power,next:b.lands+.9,end:b.lands+3});
    }
  }
  function explode(g,b){
    mark(g,'blast',b,b.burst,blastRadius);
    for(const e of g.enemies.slice()){
      if(!g.canBasicAttack(e)||!Ranges.inRange(b,e,blastRadius))continue;
      e.tipsyUntil=b.burst+2;
      if(Attack.hit(g,e,b.power*.9,b.attack,'dovlinBlast')>0)dropCoins(g,e);
    }
  }
  function dropCoins(g,e){
    if(g.coinRoll()>=.26)return;
    const count=1+Math.floor(g.coinRoll()*3);
    for(let i=0;i<count;i++)g.room.drops.push({kind:'coin',x:e.x+(i-(count-1)/2)*3,y:e.y});
  }
  function shockTicks(g,now){
    for(const s of g.dovlin.shocks){
      while(s.next<=now+eps&&s.next<=s.end+eps&&s.source.hp>0){
        if(g.canBasicAttack(s.source)){
          const targets=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(s.source,e,5*m));
          const share=s.power*(.30+.10*(targets.length-1))/targets.length;
          for(const e of targets){
            g.damage(e,share,false,0,'dovlinShock');
            mark(g,'arc',s.source,s.next,0,e);
          }
        }
        s.next+=.9;
      }
    }
    g.dovlin.shocks=g.dovlin.shocks.filter(s=>s.end>now+eps&&s.source.hp>0);
  }
  function burnTier(age){return Math.min(burnCap,Math.floor((age+eps)/burnStep))}
  // Integrate across every 0.7s boundary even when a damage tick straddles two tiers.
  function burnTotal(age){
    const tier=burnTier(age);
    return 1.2*(age*(1+.2*tier)-.2*burnStep*tier*(tier+1)/2);
  }
  function tickStatuses(g,now){
    shockTicks(g,now);
    for(const [e,h] of g.dovlin.heat){
      if(g.canBasicAttack(e)){
        while(h.paid<h.until-eps&&Math.min(h.next,h.until)<=now+eps&&e.hp>0){
          const to=Math.min(h.next,h.until);
          const damage=h.power*(burnTotal(to-h.since)-burnTotal(h.paid-h.since));
          Attack.hit(g,e,damage,h.attack,'dovlinFire');
          h.paid=to;h.next+=burnTick;
        }
      }
      if(!g.canBasicAttack(e)||h.until<=now+eps)g.dovlin.heat.delete(e);
    }
  }
  function update(g){
    const s=g.dovlin,now=g.clock,events=[];
    for(const b of s.bottles){
      if(!b.landed&&b.lands<=now+eps)events.push({at:b.lands,b,burst:false});
      if(b.mode==='blast'&&b.burst<=now+eps)events.push({at:b.burst,b,burst:true});
    }
    for(const event of events.sort((a,b)=>a.at-b.at)){
      tickStatuses(g,event.at);
      if(event.burst)explode(g,event.b);
      else{event.b.landed=true;land(g,event.b)}
    }
    tickStatuses(g,now);
    s.bottles=s.bottles.filter(b=>!b.landed||(b.mode==='blast'&&now+eps<b.burst));
    s.effects=s.effects.filter(f=>now-f.at<.24);
  }
  return {summary,sections,modes,names,rate,burnTier,blastRadius,swapTime,reset,swap,swapping,finishSwap,throwBottle,update};
})();
if(typeof module!=='undefined')module.exports=ThornDovlin;
