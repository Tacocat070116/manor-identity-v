'use strict';
const ThornTrinkets=(()=>{
  const entries=[
    ['junk01','나무막대기','공격력','attack',3],
    ['junk02','찢어진 신발','이동 속도','movement',2.5],
    ['junk03','늘어진 고무줄','일반 공격 속도','haste',3],
    ['junk04','마모된 숫돌','보스급 적에게 주는 피해','bossDamage',5],
    ['junk05','낡은 태엽','기술 재사용 속도','abilityHaste',3],
    ['junk06','헐거운 나사','체력 40% 이하인 적에게 주는 피해','finish',5]
  ];
  const catalog={},rates=new Map();
  for(const [id,name,label,stat,percent] of entries){
    catalog[id]={id,name,description:'첫 획득 시 '+label+' +'+percent+'%. 2개째부터 하나당 +'+percent/2+'%p. 최대 6개, 합계 +'+percent*3.5+'%.',category:'item',art:id,limit:6};
    rates.set(stat,{id,rate:percent/100});
  }
  function bonus(g,stat){
    const e=rates.get(stat),n=e?Math.min(6,g.trinkets?.[e.id]||0):0;
    return n?e.rate*(1+(n-1)*.5):0;
  }
  return {catalog,bonus};
})();
if(typeof module!=='undefined')module.exports=ThornTrinkets;
