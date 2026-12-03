'use strict';
const ThornEngravings=(()=>{
  // Percent of all ordinary reward slots, conditional on owning the original.
  const slotPercent=.01;
  const catalog={
    paradiseToolbox:{
      base:'toolbox',name:'만개한 낙원의 공구함',minimumTargets:1,temperBase:684,temperStep:32.4,
      get description(){return `기본 공구함의 근접 공격과 적중 회복·보호막을 유지합니다. 긴급 수리 한 타가 공격력의 ${this.temperBase}% 피해를 줍니다. 적 한 기만 있어도 발동하며, 같은 적을 다시 공격해도 피해가 줄어들지 않습니다. 공격 횟수는 공격 속도에 따라 8~16회입니다. 긴급 수리 도중에는 무적이며, 처치한 적은 4초간 아군이 됩니다. 기본 쿨타임은 스킬 종료 후 20초입니다.`}
    },
    eternalPerfume:{
      base:'perfume',name:'영원을 머금은 잔향',period:.75,temperBase:450,temperStep:36,
      get description(){return `10초 동안 조향사의 2초 전 위치를 따라가는 잔향 분신이 ${this.period}초마다 공격력의 ${this.temperBase}%로 공격합니다. 장착한 공격 유물을 함께 사용하며 추가 효과는 절반만 적용되고 마법서는 복제하지 않습니다. 체력 피해를 받을 때 분신이 대신 사라지며 그 피해를 한 번 막습니다. 방을 옮기면 분신도 함께 이동하며, 새 방에서 처음 2초 동안은 입장 위치에 머뭅니다. 분신이 사라진 순간부터 기본 쿨타임 10초가 시작됩니다.`}
    },
    immortalHood:{
      base:'hood',name:'불멸자의 두건',extraHearts:6,healHearts:4,reflectPercent:1200,temperBase:40,temperStep:4,
      get description(){return `결사 돌파와 굳은 의지를 유지합니다. 각인 시 최대 체력이 ${this.extraHearts}칸 늘고 현재 체력을 ${this.healHearts}칸 회복합니다. 예약 피해가 정산될 때 실제로 잃은 체력의 1,200%를 현재 방에 살아 있는 원래 공격자에게 반사합니다. 7초간 유효한 피격이 없을 때마다 추가 공격력의 ${this.temperBase}%만큼 체력을 회복합니다. 방을 옮겨도 무피격 시간은 유지됩니다. 대장장이 강화는 회복량에만 적용됩니다.`}
    },
    oracleMask:{
      base:'brokenMask',name:'빚어진 신탁의 가면',joyPercent:400,sorrowBonus:240,temperBase:6,temperStep:-.5,
      get description(){return `기쁨은 타격 피해의 ${this.joyPercent}%를 구역 안의 적에게 즉시 균등 분산합니다. 슬픔은 적이 받는 피해를 ${this.sorrowBonus}% 높입니다. 감정 구역은 10초간 지속되고 종료 후 기본 쿨타임은 ${this.temperBase}초입니다.`}
    }
  };
  const byBase=Object.fromEntries(Object.entries(catalog).map(([id,entry])=>[entry.base,id]));
  for(const [id,entry] of Object.entries(catalog)){entry.art=id;entry.limit=1;entry.category='character'}
  function active(game,base){
    const entry=catalog[game.engraving];
    return entry?.base===base?entry:undefined;
  }
  return {slotPercent,catalog,byBase,active};
})();
if(typeof module!=='undefined')module.exports=ThornEngravings;
