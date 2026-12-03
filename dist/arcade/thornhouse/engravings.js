'use strict';
const ThornEngravings=(()=>{
  // Percent of all ordinary reward slots, conditional on owning the original.
  const slotPercent=.01;
  const catalog={
    paradiseToolbox:{
      base:'toolbox',name:'만개한 낙원의 공구함',minimumTargets:1,temperBase:684,temperStep:32.4,
      get description(){return `긴급 수리 한 타가 공격력의 ${this.temperBase}% 피해를 줍니다. 적 한 기만 있어도 발동하며, 다른 표적이 없으면 같은 적을 다시 공격합니다. 공격 횟수는 공격 속도에 따라 8~16회입니다.`}
    },
    eternalPerfume:{
      base:'perfume',name:'영원을 머금은 잔향',period:.75,temperBase:450,temperStep:36,
      get description(){return `10초 동안 잔향 분신이 ${this.period}초마다 공격력의 ${this.temperBase}%로 공격합니다. 장착한 공격 유물의 방식과 분신의 유물 효과가 그대로 적용됩니다.`}
    },
    immortalHood:{
      base:'hood',name:'불멸자의 두건',extraHearts:4,reflectPercent:1200,temperBase:40,temperStep:4,
      get description(){return `각인하는 순간 최대 체력이 ${this.extraHearts}칸 늘고 그만큼 회복합니다. 피격 시 실제로 잃은 체력의 ${this.reflectPercent}%를 공격한 적에게 반사합니다. 7초간 피격되지 않을 때마다 추가 공격력의 ${this.temperBase}%만큼 회복합니다.`}
    },
    oracleMask:{
      base:'brokenMask',name:'빚어진 신탁의 가면',joyPercent:400,sorrowBonus:240,temperBase:6,temperStep:-.5,
      get description(){return `기쁨은 타격 피해의 ${this.joyPercent}%를 구역 안의 적에게 즉시 균등 분산합니다. 슬픔은 적이 받는 피해를 ${this.sorrowBonus}% 높입니다. 감정 구역은 10초간 지속되고 종료 후 기본 쿨타임은 ${this.temperBase}초입니다.`}
    }
  };
  const byBase=Object.fromEntries(Object.entries(catalog).map(([id,entry])=>[entry.base,id]));
  for(const entry of Object.values(catalog)){entry.art=entry.base;entry.limit=1;entry.category='character'}
  function active(game,base){
    const entry=catalog[game.engraving];
    return entry?.base===base?entry:undefined;
  }
  return {slotPercent,catalog,byBase,active};
})();
if(typeof module!=='undefined')module.exports=ThornEngravings;
