'use strict';
const ThornSurvivors=(()=>{
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const roster={
    gardener:{name:'정원사',exclusive:'toolbox'},
    perfumer:{name:'조향사',exclusive:'perfume'},
    mercenary:{name:'용병',exclusive:'hood'},
    mime:{name:'무언극 아티스트',exclusive:'brokenMask'}
  };
  const exclusives={
    perfume:{name:'달콤한 잔향',description:'데하가 향수로 바뀝니다. 그 자리에 10초 동안 잔향 분신을 남깁니다. 분신은 표적이 되거나 피해를 받지 않으며 1.5초마다 공격력의 75%로 공격합니다. 분신의 유물 효과는 절반만 적용됩니다. 잔향이 사라진 뒤부터 기본 재사용 시간 10초가 시작됩니다.',limit:1},
    brokenMask:{name:'부숴진 가면',description:'데하가 감정 방출로 바뀝니다. 사용하면 기쁨과 슬픔 중 하나가 각각 50% 확률로 발동합니다. 감정 구역이 끝나면 기본 쿨타임 15초가 시작됩니다. 기쁨은 10초간 이동 속도를 6% 높입니다. 이 방의 적은 그동안 죽지 않으며, 적중한 피해를 모아 구역이 끝날 때 방 안의 모든 적에게 똑같이 나누어 입힙니다. 슬픔은 10초간 이 방에 있는 적의 이동 속도를 6% 낮추고 받는 피해를 15% 높입니다.',limit:1},
    hood:{name:'녹색 두건',description:'체력이 2칸 늘고 모든 하트가 굳은 의지로 바뀝니다. 피격 시 받은 피해의 20%를 공격한 적에게 되돌려줍니다. 적에게 피해를 받지 않고 7초를 보낼 때마다 추가 공격력의 4%만큼 체력을 회복합니다.',limit:1}
  };
  function init(g){
    g.character='gardener';g.images=[];g.emotion=null;g.perfumeUntil=0;g.willRecoveryAt=Infinity;
  }
  const willInterval=7;
  function resetWillRecovery(g){g.willRecoveryAt=g.clock+willInterval}
  function reflectWill(g,kind,source,taken){
    const attackerId=kind==='contact'?source?.id:source?.owner;
    if(attackerId==null)return;
    resetWillRecovery(g);
    const attacker=g.enemies.find(e=>e.id===attackerId);
    if(attacker&&g.damage(attacker,taken*.20,false,0,'willReflect')>0){
      g.heroEffect('will',g.player,attacker,.52);
    }
  }
  function healWillIfDue(g){
    if(!g.inventory.hood||g.clock+1e-8<g.willRecoveryAt)return;
    g.willRecoveryAt+=willInterval;
    const p=g.player;
    const heal=Math.min(p.max-p.hp,g.bonusAttackPower*Temper.value(g,'hood')/100);
    if(heal>0){p.hp+=heal;g.burst(p.x,p.y,'#b5f5c9',6)}
  }
  function tick(g,dt,fire){
    for(const image of g.images){
      if(g.clock+1e-8>=image.next&&image.next<=image.until){
        image.next+=1.5;if(image.floor===g.floor&&image.room===g.roomId)fire(g,image);
      }
    }
    g.images=g.images.filter(i=>g.clock<i.until-1e-8);
    if(g.perfumeUntil&&g.clock+1e-8>=g.perfumeUntil){
      const overshoot=Math.max(0,g.clock-g.perfumeUntil);
      g.player.dashCD=Math.max(0,g.skillCooldown-overshoot);
      g.perfumeUntil=0;
    }
  }
  function releaseEmotion(g){
    const kind=g.rng()<.5?'joy':'sorrow';
    g.emotion={kind,room:g.room,until:g.clock+10,ledger:new Map()};
    g.heroEffect(kind,g.player,g.player,.8);
    g.event('emotion',{kind});
  }
  function expireEmotion(g){
    const zone=g.emotion;
    if(!zone||g.clock+1e-8<zone.until)return;
    g.emotion=null;
    const overshoot=Math.max(0,g.clock-zone.until);
    g.player.dashCD=Math.max(0,g.skillCooldown-overshoot);
    if(zone.kind!=='joy'||zone.room!==g.room||!zone.ledger.size)return;
    const targets=g.enemies.filter(e=>e.hp>0);
    if(!targets.length)return;
    const total=Array.from(zone.ledger.values()).reduce((sum,n)=>sum+n,0);
    const share=total/targets.length,settlement={xp:0};
    // Snapshot the room before payouts can spawn buds or remove a boss shield.
    for(const e of targets.filter(e=>!e.shield)){
      g.damage(e,share,false,0,'joyRelease',settlement);
      g.heroEffect('curtainCall',e,e,.44);
    }
    g.gainXP(settlement.xp);
  }
  function cast(g){
    const p=g.player;
    g.perfumeUntil=g.clock+10;
    g.images.push({x:p.x,y:p.y,face:p.face,floor:g.floor,room:g.roomId,until:g.perfumeUntil,next:g.clock+1.5,volley:0});
    g.event('perfume');
  }
  return {roster,exclusives,init,resetWillRecovery,reflectWill,healWillIfDue,releaseEmotion,expireEmotion,tick,cast};
})();
if(typeof module!=='undefined')module.exports=ThornSurvivors;
