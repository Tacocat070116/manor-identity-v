'use strict';
const ThornSurvivors=(()=>{
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const roster={
    gardener:{name:'정원사',exclusive:'toolbox'},
    perfumer:{name:'조향사',exclusive:'perfume'},
    mercenary:{name:'용병',exclusive:'hood'},
    knight:{name:'기사',exclusive:'honorSword'},
    mime:{name:'무언극 아티스트',exclusive:'brokenMask'}
  };
  const sorrowDamageBonus=18;
  const Knight=typeof module==='undefined'?ThornKnight:require('./knight.js');
  const Mercenary=typeof module==='undefined'?ThornMercenary:require('./mercenary.js');
  const exclusives={
    honorSword:{name:'명예의 검',description:Knight.sections.map(([name,body])=>name+' · '+body).join('\n'),limit:1},
    perfume:{name:'달콤한 잔향',description:'데하가 향수로 바뀝니다. 8초 동안 조향사의 2초 전 위치를 따라가는 잔향 분신을 만듭니다. 분신은 표적이 되지 않으며, 자신의 공격 간격의 2배마다 공격력의 75%로 공격합니다(최소 간격 0.35초). 장착한 공격 유물을 함께 사용하고 유물의 추가 효과는 절반만 적용되며, 마법서는 복제하지 않습니다. 체력 피해를 받을 때 분신이 대신 사라지며 그 피해를 한 번 막습니다. 다른 무적이나 방어 효과로 피해를 완전히 막으면 분신은 유지됩니다. 방을 옮기면 분신도 함께 이동하며, 새 방에서 처음 2초 동안은 입장 위치에 머뭅니다. 분신이 사라진 순간부터 기본 쿨타임 10초가 시작됩니다.',limit:1},
    brokenMask:{name:'부숴진 가면',description:`데하가 감정 방출로 바뀝니다. 사용하면 기쁨과 슬픔 중 하나가 각각 50% 확률로 발동합니다. 감정 구역이 끝나면 기본 쿨타임 15초가 시작됩니다. 기쁨은 10초간 이동 속도를 6% 높입니다. 적에게 적중할 때마다 기쁨 구역 안에서 피해를 받을 수 있는 모든 적에게 피해를 즉시 균등하게 나누어 입힙니다. 슬픔은 10초간 이 방에 있는 적의 이동 속도를 6% 낮추고 받는 피해를 ${sorrowDamageBonus}% 높입니다.`,limit:1},
    hood:{name:'상처투성이 팔꿈치 보호대',description:[Mercenary.summary,...Mercenary.sections().map(([title,body])=>title+' · '+body)].join('\n'),limit:1}
  };
  function init(g){
    g.character='gardener';g.images=[];g.perfumeTrail=[];g.emotion=null;g.perfumeUntil=0;g.willRecoveryAt=Infinity;
  }
  const willInterval=7,perfumeDuration=8,perfumeDelay=2;
  const perfumeInterval=g=>Math.min(Engravings.active(g,'perfume')?.period??Infinity,Math.max(.35,g.attackInterval*2));
  function resetWillRecovery(g){g.willRecoveryAt=g.clock+willInterval}
  function reflectWill(g,wound,taken){
    const engraving=Engravings.active(g,'hood');
    if(!engraving||wound.room!==g.room||wound.attacker==null)return;
    const enemy=g.enemies.find(e=>e.id===wound.attacker);
    if(enemy?.hp>0&&g.damage(enemy,taken*engraving.reflectPercent/100,false,0,'willReflect')>0)
      g.heroEffect('will',g.player,enemy,.52);
  }
  function healWillIfDue(g){
    if(!Engravings.active(g,'hood')||g.phase!=='play')return;
    if(g.clock+1e-8<g.willRecoveryAt)return;
    // A missed or full-health tick never banks a later burst of healing.
    g.willRecoveryAt=g.clock+willInterval;
    const p=g.player;
    const amount=g.bonusAttackPower*Temper.value(g,'hood')/100;
    const heal=Math.min(p.max-p.hp,amount);
    if(p.hp>0&&heal>0){p.hp+=heal;g.burst(p.x,p.y,'#b5f5c9',6);g.heroEffect('willHeal',p,p,.6);g.event('willHeal')}
  }
  function recordPerfumeMovement(g,start,end,fromX,fromY){
    // Separate segments also replay instant relocations without sliding across walls.
    if(end>start)g.perfumeTrail.push({start,end,fromX,fromY,x:g.player.x,y:g.player.y});
  }
  function placeImage(g,image){
    const segment=g.perfumeTrail[0];
    if(!segment){image.x=g.player.x;image.y=g.player.y;return}
    const progress=Math.max(0,Math.min(1,(g.clock-perfumeDelay-segment.start)/(segment.end-segment.start)));
    image.x=segment.fromX+(segment.x-segment.fromX)*progress;
    image.y=segment.fromY+(segment.y-segment.fromY)*progress;
  }
  function finishPerfume(g,endedAt=g.clock){
    if(!g.perfumeUntil)return false;
    const images=new Set(g.images);
    for(const image of images)image.until=Math.min(image.until,endedAt);
    // Released projectiles and placed attacks remain; an active siphon needs its caster.
    g.patternStrokes=g.patternStrokes.filter(s=>s.weapon!=='atk06'||!images.has(s.cast.owner));
    g.images=[];g.perfumeUntil=0;
    g.player.dashCD=Math.max(0,g.skillCooldown-Math.max(0,g.clock-endedAt));
    return true;
  }
  function blockPerfume(g){
    if(!g.inventory.perfume||!g.perfumeUntil||g.clock+1e-8>=g.perfumeUntil||!g.images.length)return false;
    finishPerfume(g);
    g.heroEffect('perfumeGuard',g.player,g.player,.7);g.event('perfumeGuard');
    return true;
  }
  function enter(g){
    g.perfumeTrail.length=0;
    // Extend the entrance position back to cover the first two seconds in this room.
    if(g.character==='perfumer')recordPerfumeMovement(g,g.clock-perfumeDelay,g.clock,g.player.x,g.player.y);
    if(g.perfumeUntil&&g.clock+1e-8>=g.perfumeUntil){finishPerfume(g,g.perfumeUntil);return}
    for(const image of g.images){
      image.floor=g.floor;image.room=g.roomId;placeImage(g,image);
    }
  }
  function tick(g,_dt,fire){
    const trail=g.perfumeTrail,cutoff=g.clock-perfumeDelay;
    while(trail.length>1&&trail[1].start<=cutoff+1e-9)trail.shift();
    for(const image of g.images){
      if(image.floor===g.floor&&image.room===g.roomId&&g.clock<=image.until+1e-8)placeImage(g,image);
      if(g.clock+1e-8>=image.next&&image.next<=image.until){
        image.next+=perfumeInterval(g);if(image.floor===g.floor&&image.room===g.roomId)fire(g,image);
      }
    }
    if(g.perfumeUntil&&g.clock+1e-8>=g.perfumeUntil){
      finishPerfume(g,g.perfumeUntil);
    }
  }
  function releaseEmotion(g){
    const kind=g.rng()<.5?'joy':'sorrow';
    g.emotion={kind,room:g.room,until:g.clock+10};
    g.heroEffect(kind,g.player,g.player,.8);
    g.event('emotion',{kind});
  }
  function expireEmotion(g){
    const zone=g.emotion;
    if(!zone||g.clock+1e-8<zone.until)return;
    g.emotion=null;
    const overshoot=Math.max(0,g.clock-zone.until);
    g.player.dashCD=Math.max(0,g.skillCooldown-overshoot);
  }
  function cast(g){
    const p=g.player;
    g.perfumeUntil=g.clock+(Engravings.active(g,'perfume')?.duration??perfumeDuration);
    g.images=[{x:p.x,y:p.y,face:p.face,floor:g.floor,room:g.roomId,until:g.perfumeUntil,next:g.clock+perfumeInterval(g),volley:0}];
    placeImage(g,g.images[0]);
    g.event('perfume');
  }
  return {roster,exclusives,sorrowDamageBonus,init,enter,recordPerfumeMovement,resetWillRecovery,reflectWill,healWillIfDue,releaseEmotion,expireEmotion,tick,cast,blockPerfume};
})();
if(typeof module!=='undefined')module.exports=ThornSurvivors;
