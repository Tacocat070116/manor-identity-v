'use strict';
const ThornTrinkets=(()=>{
  const entries=[
    ['junk01','나무막대기','공격력이','attack',2],
    ['junk02','찢어진 신발','이동 속도가','movement',1.5],
    ['junk03','늘어진 고무줄','기본 공격 속도가','haste',1.5],
    ['junk04','마모된 숫돌','보스에게 주는 피해가','bossDamage',2],
    ['junk05','낡은 태엽','기술 재사용 속도가','abilityHaste',1.5],
    ['junk06','헐거운 나사','전리품을 줍는 범위가','pickupRange',10]
  ];
  const catalog={},rates=new Map();
  for(const [id,name,label,stat,percent] of entries){
    catalog[id]={id,name,description:label+' '+percent+'% 증가합니다.',category:'item',art:id};
    rates.set(stat,{id,rate:percent/100});
  }
  function bonus(game,stat){
    const entry=rates.get(stat);
    return entry?(game.trinkets?.[entry.id]||0)*entry.rate:0;
  }
  return {catalog,bonus};
})();
if(typeof module!=='undefined')module.exports=ThornTrinkets;
