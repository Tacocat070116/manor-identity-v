'use strict';
const ThornEngravings=(()=>{
  const cost=100;
  const catalog={
    roseSword:{
      base:'honorSword',name:'장미 서약의 검',beats:7,sweepRadius:36,
      describe(){return `풍요의 전당마다 대결투를 1회 더 사용할 수 있습니다. 첫 대결투에는 명예로운 심장을 소비하지 않습니다. 대결투가 ${this.beats}타로 늘어나며, 마지막 타격은 결투 상대 주위 ${this.sweepRadius}px를 크게 휩쓸어 범위 안의 적마다 한 타분의 피해를 기록합니다. 전당이 끝날 때 함께 정산됩니다.`}
    },
    paradiseToolbox:{
      base:'toolbox',name:'만개한 낙원의 공구함',repeatScale:.85,temperBase:135,temperStep:6,
      describe(value){return `기본 공구함의 근접 공격과 적중 회복·보호막을 유지합니다. 긴급 수리 한 타가 공격력의 ${value}% 피해를 줍니다. 적 한 기만 있어도 발동하며, 최근 두 타격의 대상과 겹치면 한 타 피해의 ${this.repeatScale*100}%를 줍니다. 공격 횟수는 공격 속도에 따라 8~16회입니다. 긴급 수리 도중에는 무적이며, 처치한 적은 4초간 아군이 됩니다. 기본 쿨타임은 스킬 종료 후 20초입니다.`}
    },
    eternalPerfume:{
      base:'perfume',name:'영원을 머금은 잔향',duration:9,period:.85,temperBase:95,temperStep:7.5,
      describe(value){return `${this.duration}초 동안 조향사의 2초 전 위치를 따라가는 잔향 분신이 공격력의 ${value}%로 공격합니다. 분신의 공격 간격은 자신의 공격 간격의 2배이며, 최소 0.35초에서 최대 ${this.period}초입니다. 장착한 공격 유물을 함께 사용하며 추가 효과는 절반만 적용되고 마법서는 복제하지 않습니다. 체력 피해를 받을 때 분신이 대신 사라지며 그 피해를 한 번 막습니다. 방을 옮기면 분신도 함께 이동하며, 새 방에서 처음 2초 동안은 입장 위치에 머뭅니다. 분신이 사라진 순간부터 기본 쿨타임 10초가 시작됩니다.`}
    },
    immortalHood:{
      base:'hood',name:'불멸자의 두건',extraHearts:2,healHearts:1,reflectPercent:200,temperBase:8,temperStep:1,
      describe(value){return `지원 요청과 굳은 의지를 유지합니다. 각인 시 최대 체력이 ${this.extraHearts}칸 늘고 현재 체력을 ${this.healHearts}칸 회복합니다. 적의 공격으로 실제로 잃은 체력의 ${this.reflectPercent}%를 현재 방에 살아 있는 원래 공격자에게 반사합니다. 7초간 실제 체력 피해를 받지 않을 때마다 추가 공격력의 ${value}%만큼 체력을 회복합니다. 방을 옮겨도 무피격 시간은 유지됩니다. 자기 폭격으로 체력이 줄면 회복 대기시간도 초기화되며 반사는 발생하지 않습니다. 각인 후 지원 요청의 기본 쿨타임은 20초이며, 대장장이 강화 단계는 무피격 회복량에 적용됩니다.`}
    },
    oracleMask:{
      base:'brokenMask',name:'빚어진 신탁의 가면',joyPercent:140,sorrowBonus:35,temperBase:13,temperStep:-.5,
      describe(value){return `기쁨은 타격 피해의 ${this.joyPercent}%를 구역 안의 적에게 즉시 균등 분산합니다. 슬픔은 적이 받는 피해를 ${this.sorrowBonus}% 높입니다. 감정 구역은 10초간 지속되고 종료 후 기본 쿨타임은 ${value}초입니다.`}
    }
  };
  const byBase=Object.fromEntries(Object.entries(catalog).map(([id,entry])=>[entry.base,id]));
  function description(entry,rank=0){return entry.temperBase===undefined?entry.describe():entry.describe(entry.temperBase+entry.temperStep*rank)}
  for(const [id,entry] of Object.entries(catalog)){
    entry.art=id;entry.limit=1;entry.category='character';entry.description=description(entry);
  }
  function active(game,base){
    const entry=catalog[game.engraving];
    return entry?.base===base?entry:undefined;
  }
  return {cost,catalog,byBase,active,description};
})();
if(typeof module!=='undefined')module.exports=ThornEngravings;
