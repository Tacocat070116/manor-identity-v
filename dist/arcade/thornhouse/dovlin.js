'use strict';
const ThornDovlin=(()=>{
  const {W,H,TILE_WIDTH:m}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const modes=['shock','fire','blast'],names={shock:'완전 짜릿해',fire:'완전 뜨거워',blast:'완전 황홀해'};
  const rate=1.8,swapTime=.45,blastRadius=m,eps=1e-8;
  const burnStep=.7,burnCap=10,burnTick=.25,burnDuration=3;
  const damagePercent=Object.freeze({direct:70,shock:24,fire:100,blast:75});
  const coinChance=18;
  const coinCaps=Object.freeze({mob:2,bud:1,mini:4,mid:6,boss:10});
  const roomCoinCaps=Object.freeze({normal:4,mini:4,mid:6,boss:10});
  const coinLimitText=`적 한 기당 추가 코인 한도는 일반 적 ${coinCaps.mob}개, 뿌리 봉오리 ${coinCaps.bud}개, 미니보스 ${coinCaps.mini}개, 중간보스 ${coinCaps.mid}개, 층·최종 보스 ${coinCaps.boss}개입니다. 한 방에서는 일반·미니보스방 ${roomCoinCaps.normal}개, 중간보스방 ${roomCoinCaps.mid}개, 층·최종 보스방 ${roomCoinCaps.boss}개까지 생성됩니다. 증원과 소환물도 이 한도를 공유합니다. 처치·파괴물 코인은 따로 얻습니다.`;
  const summary='기본 공격으로 장애물 너머의 적에게 도블린을 던집니다. 자동 조준 3.5m · 최대 4m. 획득하면 기존 공격 유물을 교체하며, 이후 다른 공격 유물은 보상에 등장하지 않습니다.';
  const standard={speedBonus:0,extraPercent:0,shockMeters:5,shockBonus:8,burnIncrease:16,burnMax:260,blastMeters:1,coinMin:1,coinMax:2};
  function profile(g){return Engravings.active(g,'dovlin')??standard}
  function burnStats(g,r){
    const percent=value=>Number(Passives.burnDamage(g,value).toFixed(3));
    return {duration:Passives.burnDuration(g,burnDuration),start:percent(damagePercent.fire),step:percent(r.burnIncrease),max:percent(r.burnMax)};
  }
  function details(r=standard,g){
    const burn=burnStats(g,r);
    return [
    ['과음해도 사람답게','기본 공격 속도는 초당 1.8회로 고정되며, 병을 던지는 데 코인이 들지 않습니다.'+(r.speedBonus?` 병의 비행 속도가 ${r.speedBonus}% 증가합니다.`:'')],
    ['다음!','0.45초 동안 모든 행동을 멈추고 짜릿해 → 뜨거워 → 황홀해 순서로 병을 바꿉니다. 황홀해 다음에는 짜릿해로 돌아옵니다.'+(r.extraPercent?` 기본 병을 던진 뒤 ${r.extraDelay}초 후, 세 종류 중 하나를 같은 확률로 골라 한 병 더 던집니다. 추가 병은 해당 병 피해의 ${r.extraPercent}%를 줍니다.`:'')],
    [names.shock,`직격한 적에게 공격력의 ${damagePercent.direct}% 피해를 주고 3초간 감전시킵니다. 0.9초마다 직격 대상과 주변 ${r.shockMeters}m 안의 적이 공격력의 ${damagePercent.shock}% 피해를 나눠 받습니다. 주변에 다른 적이 한 기 늘 때마다 분배할 피해가 ${r.shockBonus}%p 증가합니다. 감전은 병마다 따로 걸리며, 직격 대상이 쓰러지면 해당 병의 감전도 끝납니다.`],
    [names.fire,`직격 피해 없이 적을 ${burn.duration}초간 불태웁니다. 화상은 초당 공격력의 ${burn.start}%에서 시작해 ${burnStep}초마다 ${burn.step}%p씩 강해지고, 7초간 유지하면 최대 ${burn.max}%에 도달합니다. 같은 적을 다시 맞히면 현재 단계를 유지한 채 지속시간이 ${burn.duration}초로 갱신됩니다. 다른 병으로 바꿔도 남은 화상은 계속됩니다.`+(r.extraPercent?` 기본 화염병 적중 후 ${burn.duration}초간은 온전한 피해를 주고, 추가 병만으로 불타는 동안에는 현재 단계 피해의 ${r.extraPercent}%를 줍니다.`:'')],
    [names.blast,`거리에 따라 착지 0.35~0.65초 뒤 폭발해 반경 ${r.blastMeters}m 안의 적마다 공격력의 ${damagePercent.blast}% 피해를 주고 2초간 취기 표식을 남깁니다. 기본 병의 폭발로 실제 피해를 준 적마다 ${coinChance}% 확률로 ${r.coinMin}~${r.coinMax}코인을 떨어뜨립니다. 처치한 적도 포함됩니다. `+(r.extraPercent?'추가 병의 폭발은 피해와 취기만 줍니다. ':'')+coinLimitText]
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
    const length=Math.min(reach,range.max,dx>0?(W-19-p.x)/dx:dx<0?(19-p.x)/dx:Infinity,
      dy>0?(H-22-p.y)/dy:dy<0?(26-p.y)/dy:Infinity);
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
        heat.duration=Passives.burnDuration(g,burnDuration);
        heat.until=b.lands+heat.duration;heat.attack=b.attack;heat.power=b.power;heat.rules=b.rules;
        if(!b.extra){heat.fullUntil=heat.until;heat.fullPower=b.power}
      }
      return;
    }
    mark(g,'shatter',b,b.lands);
    if(target&&Attack.hit(g,target,b.power*damagePercent.direct/100,b.attack,'dovlin')>0&&target.hp>0){
      g.dovlin.shocks.push({source:target,power:b.power,rules:b.rules,next:b.lands+.9,end:b.lands+3});
    }
  }
  function explode(g,b){
    const radius=b.rules.blastMeters*m;
    mark(g,'blast',b,b.burst,radius);
    for(const e of g.enemies.slice()){
      if(!g.canBasicAttack(e)||!Ranges.inRange(b,e,radius))continue;
      e.tipsyUntil=b.burst+2;
      const dealt=Attack.hit(g,e,b.power*damagePercent.blast/100,b.attack,'dovlinBlast');
      if(dealt>0&&!b.extra)dropCoins(g,e,b.rules);
    }
  }
  function dropCoins(g,e,rules){
    const room=g.room;
    const budget=e.dovlinCoinBudget??={limit:coinCaps[e.type]??coinCaps.mob,generated:0};
    const roomLimit=roomCoinCaps[room.type]??roomCoinCaps.normal;
    const roomGenerated=room.dovlinCoinsGenerated??0;
    const remaining=Math.min(budget.limit-budget.generated,roomLimit-roomGenerated);
    // Keep the original draw sequence after the cap so later natural drops do not shift.
    if(g.coinRoll()>=coinChance/100)return;
    const count=Math.min(remaining,rules.coinMin+Math.floor(g.coinRoll()*(rules.coinMax-rules.coinMin+1)));
    if(count<=0)return;
    budget.generated+=count;room.dovlinCoinsGenerated=roomGenerated+count;g.dovlinCoinsGenerated+=count;
    for(let i=0;i<count;i++)room.drops.push({kind:'coin',source:'dovlin',x:e.x+(i-(count-1)/2)*3,y:e.y});
  }
  function shockTicks(g,now){
    for(const s of g.dovlin.shocks){
      while(s.next<=now+eps&&s.next<=s.end+eps&&s.source.hp>0){
        if(g.canBasicAttack(s.source)){
          const targets=g.enemies.filter(e=>g.canBasicAttack(e)&&Ranges.inRange(s.source,e,s.rules.shockMeters*m));
          const share=s.power*(damagePercent.shock+s.rules.shockBonus*(targets.length-1))/(100*targets.length);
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
    const tier=burnTier(age),step=rules.burnIncrease/100,base=damagePercent.fire/100;
    const earlier=burnStep*tier*(base+step*(tier-1)/2);
    return earlier+(age-tier*burnStep)*Math.min(rules.burnMax/100,base+tier*step);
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
          Attack.hit(g,e,Passives.burnDamage(g,damage),h.attack,'dovlinFire');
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
  return {summary,sections,profile,details,modes,names,rate,burnTier,burnDuration,burnStats,damagePercent,coinChance,coinCaps,roomCoinCaps,blastRadius,swapTime,reset,swap,swapping,finishSwap,throwBottle,update};
})();
if(typeof module!=='undefined')module.exports=ThornDovlin;
