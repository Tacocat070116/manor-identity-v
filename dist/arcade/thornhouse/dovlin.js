'use strict';
const ThornDovlin=(()=>{
  const {TILE_WIDTH:m}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const modes=['shock','fire','blast'],names={shock:'완전 짜릿해',fire:'완전 뜨거워',blast:'완전 황홀해'};
  const rate=1.8,swapTime=.45,blastRadius=m,eps=1e-8;
  const burnStep=.7,burnCap=10,burnTick=.25,burnDuration=3;
  const coinCaps=Object.freeze({mob:3,bud:1,mini:6,mid:10,boss:20});
  const coinLimitText=`적 한 기당 추가 코인은 일반 적 ${coinCaps.mob}개, 뿌리 봉오리 ${coinCaps.bud}개, 미니보스 ${coinCaps.mini}개, 중간보스 ${coinCaps.mid}개, 층 보스·최종 보스 ${coinCaps.boss}개까지 생성됩니다. 자연 처치 드롭은 별도입니다.`;
  const summary='기본 공격으로 장애물 너머의 적에게 도블린을 던집니다. 자동 조준 3.5m · 최대 4m. 획득하면 기존 공격 유물을 교체하며, 이후 다른 공격 유물은 보상에 등장하지 않습니다.';
  const standard={speedBonus:0,extraPercent:0,shockMeters:5,shockBonus:10,burnIncrease:24,burnMax:360,blastMeters:1,coinMin:1,coinMax:3};
  function profile(g){return Engravings.active(g,'dovlin')??standard}
  function details(r=standard){return [
    ['과음해도 사람답게','기본 공격 속도는 초당 1.8회로 고정됩니다. 공격 속도 증가 효과를 받지 않습니다.'+(r.speedBonus?` 병의 비행 속도가 ${r.speedBonus}% 증가합니다.`:'')],
    ['다음!','0.45초 동안 모든 행동을 멈추고 짜릿해 → 뜨거워 → 황홀해 순서로 병을 바꿉니다. 황홀해 다음에는 짜릿해로 돌아옵니다.'+(r.extraPercent?` 기본 병을 던진 뒤 ${r.extraDelay}초 후, 세 종류 중 하나를 같은 확률로 골라 한 병 더 던집니다. 추가 병은 해당 병 피해의 ${r.extraPercent}%를 줍니다.`:'')],
    [names.shock,`직격 대상과 주변에 흩어진 적에게 감전 피해를 줍니다. 직격 시 공격력의 80% 피해를 주고 3초간 감전시킵니다. 0.9초마다 감전 피해가 발생하며, 한 번의 기본 총 피해는 공격력의 30%입니다. 매회 직격 대상 주변 ${r.shockMeters}m 안의 다른 적 1기당 총 피해 계수가 ${r.shockBonus}%p 증가하고, 직격 대상과 주변 적이 이 총 피해를 균등하게 나눠 받습니다. 병마다 감전이 별도로 적용되며, 감전의 중심 대상이 죽으면 해당 감전의 남은 피해도 종료됩니다.`],
    [names.fire,`오래 유지할수록 강해지는 화상을 남깁니다. 화상을 유지하며 다른 술을 함께 사용할 수 있습니다. 직격 피해 없이 맞힌 적을 ${burnDuration}초간 불태웁니다. 화상은 초당 공격력의 120%에서 시작해 0.7초마다 피해 계수가 ${r.burnIncrease}%p씩 증가하며, 최대 초당 ${r.burnMax}%까지 강해집니다. 같은 적을 다시 맞히면 별도 화상을 중첩하지 않고 현재 단계를 유지한 채 지속시간을 ${burnDuration}초로 갱신합니다. 다른 술로 바꿔도 화상은 계속되며, 서로 다른 적의 화상은 독립적으로 유지됩니다.`+(r.extraPercent?' 기본 화염병 적중 후 3초는 온전한 피해를 주고, 추가 병만으로 유지되는 구간에는 피해가 30%로 줄어듭니다.':'')],
    [names.blast,`밀집한 적을 폭발로 공격하고 추가 코인을 얻습니다. 거리에 따라 착지 0.35~0.65초 뒤 폭발해 반경 ${r.blastMeters}m 안의 적마다 공격력의 90% 피해를 줍니다. 유효한 폭발 피해마다 26% 확률로 ${r.coinMin}~${r.coinMax}코인을 생성합니다. `+coinLimitText+' 맞은 적에게 취기 표식이 2초간 남습니다. 취기는 감속·기절·받는 피해 증가를 부여하지 않으며, 다른 술이나 마법책 피해로 추가 코인이 발생하지 않습니다.']
  ]}
  const sections=details();
  function reset(g){
    g.dovlinCoinsGenerated??=0;
    g.dovlin={mode:g.dovlin?.mode||modes[0],swapEnd:0,nextThrow:null,pendingThrows:[],bottles:[],shocks:[],heat:new Map(),effects:[]};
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
  function release(g,bottle,angle,reach){
    const p=g.player,range=bottle.attack.range;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    // Clip the ray at the room edge without changing the throw direction.
    const length=Math.min(reach,range.max,dx>0?(461-p.x)/dx:dx<0?(19-p.x)/dx:Infinity,
      dy>0?(278-p.y)/dy:dy<0?(26-p.y)/dy:Infinity);
    const lands=bottle.start+(.22+.18*length/range.max)/(1+bottle.rules.speedBonus/100);
    if(Math.abs(dx)>.05)p.face=Math.sign(dx);
    const flight={...bottle,origin:{x:p.x,y:p.y},face:p.face,angle,x:p.x+dx*length,y:p.y+dy*length,
      lands,burst:lands+.35+.30*length/range.max,landed:false};
    g.dovlin.bottles.push(flight);
    g.event('shot');
    return flight;
  }
  function throwBottle(g,angle,target){
    const p=g.player,s=g.dovlin,range=g.attackRange('dovlin'),rules=profile(g);
    const attack=Attack.volley(false,++p.volley);
    Object.assign(attack,{origin:{x:p.x,y:p.y},range,bookHeading:angle});
    const shot={mode:s.mode,rules,start:g.clock,attack,power:g.attackPower};
    const main=release(g,shot,angle,target?dist(p,target):range.max);
    if(rules.extraPercent){
      const mode=modes[Math.floor(g.rng()*modes.length)];
      const bottle={...shot,mode,extra:true,start:g.clock+rules.extraDelay,power:shot.power*rules.extraPercent/100};
      s.pendingThrows.push({bottle,aim:main});
    }
    // Preserve the scheduled cadence across fractional frames, without banking missed throws.
    const due=s.nextThrow;
    s.nextThrow=(due!==null&&Math.abs(g.clock-due)<=.033+eps?due:g.clock)+1/rate;
    p.shoot=s.nextThrow-g.clock;
  }
  function mark(g,kind,point,at,r=0,end=point){
    g.dovlin.effects.push({kind,x:point.x,y:point.y,tx:end.x,ty:end.y,at,r});
  }
  function land(g,b){
    if(b.mode==='blast')return;
    const target=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(b,e,3)).sort((a,c)=>dist(b,a)-dist(b,c))[0];
    if(b.mode==='fire'){
      if(target){
        let heat=g.dovlin.heat.get(target);
        if(!heat){
          heat={since:b.lands,paid:b.lands,next:b.lands+burnTick,pending:0,fullUntil:b.lands,fullPower:0};
          g.dovlin.heat.set(target,heat);
        }else if(b.rules.extraPercent){
          // Preserve damage earned before a refresh without adding an extra hit.
          heat.pending+=burnDamage(heat,b.lands);
          heat.paid=b.lands;
        }
        heat.until=b.lands+burnDuration;heat.attack=b.attack;heat.power=b.power;heat.rules=b.rules;
        if(!b.extra){heat.fullUntil=heat.until;heat.fullPower=b.power}
      }
      return;
    }
    mark(g,'shatter',b,b.lands);
    if(target&&Attack.hit(g,target,b.power*.8,b.attack,'dovlin')>0&&target.hp>0){
      g.dovlin.shocks.push({source:target,power:b.power,rules:b.rules,next:b.lands+.9,end:b.lands+3});
    }
  }
  function explode(g,b){
    const radius=b.rules.blastMeters*m;
    mark(g,'blast',b,b.burst,radius);
    for(const e of g.enemies.slice()){
      if(!g.canBasicAttack(e)||!Ranges.inRange(b,e,radius))continue;
      e.tipsyUntil=b.burst+2;
      if(Attack.hit(g,e,b.power*.9,b.attack,'dovlinBlast')>0)dropCoins(g,e,b.rules);
    }
  }
  function dropCoins(g,e,rules){
    // The budget belongs to this enemy, not to a drink, status effect or boss phase.
    const budget=e.dovlinCoinBudget??={limit:coinCaps[e.type]??coinCaps.mob,generated:0};
    const remaining=budget.limit-budget.generated;
    // Keep the original draw sequence after the cap so later natural drops do not shift.
    if(g.coinRoll()>=.26)return;
    const count=Math.min(remaining,rules.coinMin+Math.floor(g.coinRoll()*(rules.coinMax-rules.coinMin+1)));
    if(count<=0)return;
    budget.generated+=count;g.dovlinCoinsGenerated+=count;
    for(let i=0;i<count;i++)g.room.drops.push({kind:'coin',source:'dovlin',x:e.x+(i-(count-1)/2)*3,y:e.y});
  }
  function shockTicks(g,now){
    for(const s of g.dovlin.shocks){
      while(s.next<=now+eps&&s.next<=s.end+eps&&s.source.hp>0){
        if(g.canBasicAttack(s.source)){
          const targets=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(s.source,e,s.rules.shockMeters*m));
          const share=s.power*(.30+s.rules.shockBonus/100*(targets.length-1))/targets.length;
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
  function burnTotal(age,rules){
    const tier=burnTier(age),step=rules.burnIncrease/100;
    const earlier=burnStep*tier*(1.2+step*(tier-1)/2);
    return earlier+(age-tier*burnStep)*Math.min(rules.burnMax/100,1.2+tier*step);
  }
  function burnDamage(h,to){
    const split=Math.max(h.paid,Math.min(to,h.fullUntil));
    const at=time=>burnTotal(time-h.since,h.rules);
    return (at(split)-at(h.paid))*h.fullPower+(at(to)-at(split))*h.power;
  }
  function tickStatuses(g,now){
    shockTicks(g,now);
    for(const [e,h] of g.dovlin.heat){
      if(g.canBasicAttack(e)){
        while(h.paid<h.until-eps&&Math.min(h.next,h.until)<=now+eps&&e.hp>0){
          const to=Math.min(h.next,h.until);
          const damage=h.pending+burnDamage(h,to);
          h.pending=0;
          Attack.hit(g,e,damage,h.attack,'dovlinFire');
          h.paid=to;h.next+=burnTick;
        }
      }
      if(!g.canBasicAttack(e)||h.until<=now+eps)g.dovlin.heat.delete(e);
    }
  }
  function update(g){
    const s=g.dovlin,now=g.clock,events=[];
    while(s.pendingThrows.length&&s.pendingThrows[0].bottle.start<=now+eps){
      const {bottle,aim}=s.pendingThrows.shift();
      const reach=dist(g.player,aim);
      const angle=reach>eps?Math.atan2(aim.y-g.player.y,aim.x-g.player.x):aim.angle;
      release(g,bottle,angle,reach);
    }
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
  return {summary,sections,profile,details,modes,names,rate,burnTier,burnDuration,coinCaps,blastRadius,swapTime,reset,swap,swapping,finishSwap,throwBottle,update};
})();
if(typeof module!=='undefined')module.exports=ThornDovlin;
