'use strict';
const ThornFieldTempering=(()=>{
  const original=typeof module==='undefined'?ThornPatterns:require('./attack-patterns.js');
  const expansion=typeof module==='undefined'?ThornAttackExpansion:require('./attack-expansion.js');
  const percent=(label,base=100,step=10)=>({label,unit:'%',base,step});
  const hitDamage=percent('유물 피해 배율');
  const specs=Object.fromEntries(Object.keys({...original,...expansion.rules}).map(id=>[id,hitDamage]));
  specs.field41=percent('처형 기록량 배율 (일반 70% · 보스 40% 기준)');

  // A fused component improves the part of the single attack supplied by that relic.
  const fused={
    field01:['field41',percent('관통 물줄기 피해 배율')],
    field26:['field17',percent('열매가 붙을 때의 피해 배율')],
    field17:['field26',percent('방울 파동 피해 배율')],
    field39:['field10',percent('톱줄에 걸릴 때의 피해 배율')],
    field10:['field39',percent('톱날 지속 피해 배율')],
    atk02:['atk07',percent('심추 낙하 피해 배율')],
    atk07:['atk02',percent('최대 거리에서 추가되는 피해',66,8)],
    atk10:['atk18',percent('시침핀이 박힐 때의 피해 배율')],
    atk18:['atk10',percent('쐐기가 벌어질 때의 피해 배율')],
    atk12:['atk05',percent('빛줄기 피해 배율')],
    atk05:['atk12',percent('진자 중앙에서 추가되는 피해',66,8)],
    atk08:['atk03',percent('밀랍틀 테두리 피해 배율')],
    atk03:['atk08',percent('봉인이 닫힐 때의 피해 배율')],
    atk15:['atk09',percent('착지 피해 배율')],
    atk09:['atk15',percent('탄환을 받은 착지의 추가 피해 배율')],
    atk16:['atk04',percent('첫 눈 타격 피해 배율')],
    atk04:['atk16',percent('구르는 진주 피해 배율')],
    atk01:['atk11',percent('부채살 타격 피해 배율')],
    atk11:['atk01',percent('장애물 충돌 피해 배율')],
    atk06:['atk20',percent('빨대 흡입 피해 배율')],
    atk20:['atk06',percent('모아 두는 피해의 상한 배율')]
  };
  function specFor(g,id){
    const result=fused[id];
    return result&&g.inventory[result[0]]?result[1]:specs[id];
  }
  function ratio(g,id,scale=1){
    const stat=specFor(g,id),rank=Math.min(3,Math.max(0,g.smithRanks?.[id]||0));
    return (stat.base+rank*stat.step*scale)/100;
  }
  return {specs,specFor,ratio};
})();
if(typeof module!=='undefined')module.exports=ThornFieldTempering;
