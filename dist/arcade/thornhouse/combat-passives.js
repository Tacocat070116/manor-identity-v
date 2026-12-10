'use strict';
const ThornPassives=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const ranges={near:60,castPulse:64,deathPulse:48,counter:68,snare:82};
  const conditions={
    always:['항상',()=>true],
    opening:['전투 시작 후 6초 동안',g=>fighting(g)&&g.clock-g.battleStart<6],
    long:['전투 시작 6초 후부터',g=>fighting(g)&&g.clock-g.battleStart>=6],
    healthy:['체력이 75% 이상일 때',g=>g.player.hp>=g.player.max*.75],
    injured:['체력이 75% 미만일 때',g=>g.player.hp<g.player.max*.75],
    low:['체력이 절반 이하일 때',g=>g.player.hp<=g.player.max*.5],
    moving:['이동 중',g=>g.player.moving],
    still:['제자리에 있을 때',g=>!g.player.moving],
    cast:['기술 발동 후 4초 동안',g=>g.clock<g.passiveCastUntil],
    hit:['적에게 체력을 잃은 뒤 4초 동안',g=>g.clock<g.passiveHitUntil],
    kill:['적 처치 후 4초 동안',g=>g.clock<g.passiveKillUntil],
    calm:['전투 중 3초간 체력 피해를 피하면',g=>fighting(g)&&g.clock-Math.max(g.battleStart,g.lastHealthLoss)>=3],
    elite:['보스급 적이 살아 있는 동안',g=>g.enemies.some(e=>e.hp>0&&['mini','mid','boss'].includes(e.type))],
    many:['살아 있는 적이 3기 이상일 때',g=>g.enemies.filter(e=>e.hp>0).length>=3],
    duel:['살아 있는 적이 1기일 때',g=>g.enemies.filter(e=>e.hp>0).length===1],
    close:[formatMeters(ranges.near)+' 안에 적이 있을 때',g=>g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=ranges.near)],
    far:['살아 있는 적이 모두 '+formatMeters(ranges.near)+' 밖에 있을 때',g=>fighting(g)&&!conditions.close[1](g)],
    ready:['기술 대기시간이 끝난 상태에서',g=>g.player.dashCD<=0&&!g.swapping&&!g.airRaid&&!g.hall&&!g.repair&&!g.emotion&&!g.perfumeUntil],
    cooling:['기술 대기시간 중',g=>g.player.dashCD>0],
    projectile:['적 투사체에 맞으면',(_g,kind)=>kind==='projectile'],
    contact:['적 몸통에 맞으면',(_g,kind)=>kind==='contact'],
    hazard:['바닥·폭발 공격에 맞으면',(_g,kind)=>kind==='hazard']
  };
  const stats={
    attack:['공격력','%',30],haste:['일반 공격 속도','%',35],move:['이동 속도','%',25],
    recharge:['진행 중인 기술 대기시간 감소 속도','%',30],slow:['일반 적 이동 속도 감소','%',22],
    invul:['적 피격 후 무적 시간','초',.45],boss:['보스급 적에게 주는 피해','%',25],
    finish:['체력 40% 이하인 적에게 주는 피해','%',25],opener:['체력 80% 이상인 적에게 주는 피해','%',25]
  };
  const burnExtension=1;
  const all=new Map(),byId=new Map();
  function liveDescription(id,rank){
    const e=all.get(id);
    return e?describe({...e,base:Number((e.base+e.step*rank).toFixed(3))}):null;
  }
  const fighting=g=>g.enemies.some(e=>e.hp>0);
  function describe(effect){
    const {stat,when,base}=effect,c=conditions[when][0];
    if(stats[stat]){
      const [label,unit,cap]=stats[stat];
      return c+' '+label+' +'+base+unit+'. 같은 종류의 전투 보너스는 합계 '+cap+unit+'까지 적용됩니다.';
    }
    if(stat==='burn')return '모든 화상의 피해량이 '+base+'% 증가하고, 지속시간이 '+burnExtension+'초 늘어납니다.';
    if(stat==='castPulse')return '기술을 발동하면 ' + formatMeters(ranges.castPulse) + ' 안의 경로가 열린 적에게 공격력의 '+base+'% 피해를 줍니다. 재사용 7초.';
    if(stat==='deathPulse')return '처치한 적 주위 ' + formatMeters(ranges.deathPulse) + ' 안의 다른 적에게 공격력의 '+base+'% 피해를 줍니다. 재사용 4초이며 연쇄 발동하지 않습니다.';
    if(stat==='counter')return '적에게 체력을 잃고 살아남으면 ' + formatMeters(ranges.counter) + ' 안의 적에게 공격력의 '+base+'% 피해를 줍니다. 재사용 8초. 자기 폭격으로는 발동하지 않습니다.';
    if(stat==='castWard')return `기술 발동 시 ${base}초 동안 피해를 최대 ${healthPoints(0.25)} HP 막는 보호막을 얻습니다. 중첩되지 않으며 재사용 9초입니다.`;
    if(stat==='snare')return '기술을 사용하면 ' + formatMeters(ranges.snare) + ' 안의 일반 적 이동 속도를 '+base+'초간 30% 낮춥니다. 재사용 8초입니다.';
    if(stat==='guard')return `${c} 받을 피해를 최대 ${healthPoints(0.25)} HP 줄입니다. 재사용 ${base}초. 한 피격당 한 유물만 적용되며 피해 경감 유물은 3초의 공통 대기시간을 가집니다.`;
    if(stat==='heal')return `${c} 부족한 체력을 전투 중 ${base}초마다 ${healthPoints(0.25)} HP씩 회복합니다. 조건을 만족한 시간만 세며 방 이동·체력 완충 시 진척을 비웁니다. 주기 회복 유물 전체에서 6초당 최대 ${healthPoints(0.25)} HP입니다.`;
    if(stat==='clearHeal')return `전투 방을 ${base}곳 클리어할 때마다 ${healthPoints(0.5)} HP를 회복합니다. 한 방에서 방 클리어 회복은 최대 ${healthPoints(0.5)} HP입니다.`;
    if(stat==='killHeal')return `적을 ${base}기 처치할 때마다 ${healthPoints(0.25)} HP를 회복합니다. 한 처치로 발동하는 회복은 최대 ${healthPoints(0.25)} HP입니다.`;
    if(stat==='killRefund')return '적을 처치하면 진행 중인 기술 대기시간을 '+base+'초 줄입니다. 처치 단축은 1초마다 합계 최대 1초입니다.';
    if(stat==='clearRefund')return '전투 방 클리어 시 진행 중인 기술 대기시간을 '+base+'초 줄입니다. 클리어 단축은 합계 최대 3초입니다.';
    if(stat==='coin')return '전투 방을 '+base+'곳 클리어할 때마다 3코인을 받습니다.';
    if(stat==='revive')return `탐사당 한 번, 치명 피해를 받으면 ${healthPoints(1)} HP로 부활하고 ${base}초간 무적이 됩니다.`;
    throw Error('Unknown passive '+stat);
  }
  // Short choice text uses the same trigger as the effect and leaves caps and timing in describe().
  const briefActions={
    attack:'공격력이 오릅니다.',haste:'일반 공격이 빨라집니다.',move:'이동 속도가 오릅니다.',
    recharge:'기술 대기시간이 더 빠르게 줄어듭니다.',slow:'일반 적의 이동 속도가 느려집니다.',
    invul:'피격 후 무적 시간이 늘어납니다.',boss:'보스급 적에게 더 큰 피해를 줍니다.',
    finish:'체력이 얼마 남지 않은 적에게 더 큰 피해를 줍니다.',opener:'체력이 많이 남은 적에게 더 큰 피해를 줍니다.',
    guard:'받는 피해를 줄입니다.',heal:'전투 중 체력을 조금씩 회복합니다.'
  };
  const briefEffects={
    burn:'모든 화상이 더 강해지고 오래 지속됩니다.',
    castPulse:'기술을 쓰면 엄폐물에 가려지지 않은 주변 적을 함께 공격합니다.',
    deathPulse:'적을 처치하면 가까이 있는 다른 적에게도 피해를 줍니다.',
    counter:'적에게 체력 피해를 받고 살아남으면 주변 적에게 반격합니다.',
    castWard:'기술을 쓰면 잠시 피해를 막아 주는 보호막을 얻습니다.',
    snare:'기술을 쓰면 주변 일반 적이 잠시 느려집니다.',
    clearHeal:'전투 방을 여러 곳 클리어할 때마다 체력을 회복합니다.',
    killHeal:'적을 여러 기 처치할 때마다 체력을 회복합니다.',
    killRefund:'적을 처치할 때마다 기술의 남은 대기시간이 줄어듭니다.',
    clearRefund:'전투 방을 클리어하면 기술의 남은 대기시간이 줄어듭니다.',
    coin:'전투 방을 여러 곳 클리어할 때마다 코인을 얻습니다.',
    revive:'탐사당 한 번, 치명적인 피해를 받으면 부활하고 잠시 무적이 됩니다.'
  };
  function brief(id,fusion){
    const e=fusion?byId.get(fusion.a)?.find(effect=>effect.partner===fusion.b):all.get(id);
    if(!e)return null;
    let text;
    if(briefActions[e.stat]){
      const when=e.when==='always'?'':conditions[e.when][0]+' ';
      text=when+briefActions[e.stat];
    }else{
      text=briefEffects[e.stat];
    }
    return fusion?'두 재료의 효과를 유지합니다. '+text:text;
  }
  function catalog(category,rows,fusions){
    const relics={},specs={},pairs=[];
    function define(id,stat,when,base,step,partner){
      const effect={id,stat,when,base,step,partner};
      const list=byId.get(id)||[];list.push(effect);byId.set(id,list);
      if(!partner){
        all.set(id,effect);
        const meta=stats[stat]||({burn:['화상 피해 증가량','%'],castPulse:['기술 충격 피해','%'],deathPulse:['처치 폭발 피해','%'],counter:['방어 반격 피해','%'],castWard:['보호막 지속시간','초'],snare:['감속 지속시간','초'],guard:['경감 재사용 시간','초'],heal:['회복 주기','초'],clearHeal:['회복에 필요한 방','곳'],killHeal:['회복에 필요한 처치','기'],killRefund:['처치 시 단축','초'],clearRefund:['클리어 시 단축','초'],coin:['코인 지급에 필요한 방','곳'],revive:['부활 후 무적','초']}[stat]);
        specs[id]={label:meta[0],unit:meta[1],base,step};
      }
      return effect;
    }
    for(const [id,name,art,stat,when,base,step] of rows){
      const effect=define(id,stat,when,base,step);
      relics[id]={name,art,category,limit:1,description:describe(effect)};
    }
    for(const [a,b,name,stat,when,base] of fusions){
      const effect=define(a,stat,when,base,0,b);
      pairs.push({a,b,name,description:'두 재료의 효과를 유지합니다. '+describe(effect)});
    }
    return {relics,specs,pairs};
  }
  function each(g,callback){
    for(const id of Object.keys(g.inventory)){
      if(!g.inventory[id])continue;
      for(const e of byId.get(id)||[]){
        if(e.partner&&!g.inventory[e.partner])continue;
        callback(e,e.base+e.step*(g.smithRanks[id]||0));
      }
    }
  }
  // Describe what adding either ingredient supplies, including a fusion completed by this item.
  function effectsFor(g,id){
    const bag=g.inventory||{},effects=[];
    for(const [owner,list] of byId){
      for(const e of list){
        if(owner===id?(!e.partner||bag[e.partner]):(e.partner===id&&bag[owner]))effects.push({...e});
      }
    }
    return effects;
  }
  function stat(g,key){
    let total=0;
    each(g,(e,v)=>{if(e.stat===key&&conditions[e.when][1](g))total+=v});
    return Math.min(stats[key][2],total);
  }
  function burnDuration(g,seconds){return seconds+(g?.inventory?.utility48?burnExtension:0)}
  function burnDamage(g,amount){
    if(!g?.inventory?.utility48)return amount;
    const {base,step}=all.get('utility48');
    return amount*(1+(base+step*(g.smithRanks?.utility48||0))/100);
  }
  function init(g){
    g.passiveCounts={};g.guardReady={};g.healProgress={};g.passiveCastUntil=g.passiveHitUntil=g.passiveKillUntil=0;
    g.procReady={};g.castWard=0;g.castWardUntil=0;g.nextGuard=g.nextHeal=g.nextRefund=0;g.lastHealthLoss=-Infinity;g.phoenixUsed=false;
  }
  function enter(g){
    g.battleStart=g.clock;g.castWard=0;g.healProgress={};g.passiveCastUntil=g.passiveHitUntil=g.passiveKillUntil=0;
  }
  function heal(g,amount){
    if(g.player.hp<=0||g.player.hp>=g.player.max)return;
    g.player.hp=Math.min(g.player.max,g.player.hp+amount);g.event('heal');
  }
  function tick(g,dt){
    if(!fighting(g))return;
    let due=false;
    each(g,(e,v)=>{
      if(e.stat!=='heal')return;
      const key=e.id+(e.partner||'');
      if(g.player.hp>=g.player.max){g.healProgress[key]=0;return}
      if(!conditions[e.when][1](g))return;
      g.healProgress[key]=(g.healProgress[key]||0)+dt;
      if(g.healProgress[key]>=v){g.healProgress[key]=0;due=true}
    });
    if(due&&g.clock>=g.nextHeal){g.nextHeal=g.clock+6;heal(g,.25)}
  }
  function mitigate(g,kind,loss){
    if(g.clock<g.nextGuard)return loss;
    let chosen=null;
    each(g,(e,v)=>{
      const key=e.id+(e.partner||'');
      if(e.stat==='guard'&&g.clock>=(g.guardReady[key]||0)&&conditions[e.when][1](g,kind)&&(!chosen||v<chosen.wait))chosen={key,wait:v};
    });
    if(!chosen)return loss;
    g.guardReady[chosen.key]=g.clock+chosen.wait;g.nextGuard=g.clock+3;
    return Math.max(0,loss-.25);
  }
  function trigger(g,stat,origin,range,cooldown){
    if(g.clock<(g.procReady[stat]||0))return;
    let best=0;
    each(g,(e,v)=>{if(e.stat===stat)best=Math.max(best,v)});
    if(!best)return;
    g.procReady[stat]=g.clock+cooldown;
    if(stat==='castWard'){g.castWard=.25;g.castWardUntil=g.clock+best;return}
    const power=g.attackPower*best/100;
    for(const enemy of [...g.enemies]){
      if(enemy===origin||enemy.hp<=0||enemy.shield||Math.hypot(enemy.x-origin.x,enemy.y-origin.y)>range+enemy.r||!g.hasTargetSight(origin,enemy)||!g.clearPath(origin,enemy,1))continue;
      if(stat==='snare'){if(enemy.type==='mob')enemy.snaredUntil=g.clock+best}
      else g.damage(enemy,power,false,0,'relicPulse');
    }
    g.burst(origin.x,origin.y,'#a3d9c5',5);
  }
  function cast(g){
    g.passiveCastUntil=g.clock+4;
    trigger(g,'castWard',g.player,0,9);trigger(g,'snare',g.player,ranges.snare,8);trigger(g,'castPulse',g.player,ranges.castPulse,7);
  }
  function healthLost(g){
    g.passiveHitUntil=g.clock+4;
    if(g.player.hp>0)trigger(g,'counter',g.player,ranges.counter,8);
  }
  function absorb(g,loss){
    const used=g.clock<g.castWardUntil?Math.min(loss,g.castWard):0;
    g.castWard-=used;return loss-used;
  }
  function award(g,event,enemy){
    let hearts=0,refund=0;
    each(g,(e,v)=>{
      const key=e.id+(e.partner||'');
      if((event==='kill'&&e.stat==='killRefund')||(event==='clear'&&e.stat==='clearRefund'))refund+=v;
      if((event==='kill'&&e.stat==='killHeal')||(event==='clear'&&['clearHeal','coin'].includes(e.stat))){
        g.passiveCounts[key]=(g.passiveCounts[key]||0)+1;
        if(g.passiveCounts[key]>=v){g.passiveCounts[key]=0;if(e.stat==='coin')g.coins+=3;else hearts+=e.stat==='clearHeal'?.5:.25}
      }
    });
    if(hearts)heal(g,Math.min(event==='kill'?.25:.5,hearts));
    if(event==='kill'){
      g.passiveKillUntil=g.clock+4;
      if(enemy)trigger(g,'deathPulse',enemy,ranges.deathPulse,4);
      if(g.clock<g.nextRefund||!g.player.dashCD)return;
      if(refund)g.nextRefund=g.clock+1;
    }
    g.player.dashCD=Math.max(0,g.player.dashCD-Math.min(event==='kill'?1:3,refund));
  }
  function rescue(g){
    if(!g.inventory.survival15||g.phoenixUsed)return false;
    g.phoenixUsed=true;g.player.hp=Math.min(1,g.player.max);
    g.player.invul=Math.max(g.player.invul,all.get('survival15').base+all.get('survival15').step*(g.smithRanks.survival15||0));
    g.event('heal');return true;
  }
  return {catalog,brief,liveDescription,effectsFor,stat,burnDuration,burnDamage,init,enter,tick,cast,healthLost,absorb,mitigate,award,rescue};
})();
if(typeof module!=='undefined')module.exports=ThornPassives;
