'use strict';
const ThornCoreTempering=(()=>{
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const spec=(label,unit,base,step)=>({label,unit,base,step});
  const specs={
    split:spec('쌍떡잎 한 개당 추가 피해','%',34,4),
    thorn:spec('유물이 더하는 공격력','',1,.20),
    feather:spec('날개 한 개당 공격 간격 감소','%',15,1.5),
    bloom:spec('추가 관통 대상','기',1,1),
    echo:spec('꼬투리 충격 피해','%',55,5),
    amber:spec('꽃가루 한 개당 기본 재사용 시간 감소','%',18,1.5),
    shears:spec('데하 타격에 더하는 피해','',1,.25),
    compass:spec('유도·조준 보정 배율','%',100,12),
    mirror:spec('첫 반사 뒤 피해 배율','%',100,8),
    prism:spec('파편 하나의 피해','%',32,3),
    ember:spec('3초 기본 화상 피해','%',120,12),
    coil:spec('감전 피해','%',34,4),
    crescent:spec('돌아오는 타격 피해','%',72,6),
    moon:spec('회전 타격 피해','%',48,5),
    lens:spec('세 번째 공격의 추가 피해','%',35,5),
    vial:spec('유물이 더하는 최대 체력','칸',1,.25),
    toolbox:spec('긴급 수리 1회 타격 피해 (공격력 비례)','%',114,5.4),
    perfume:spec('분신 공격 피해','%',75,6),
    brokenMask:spec('감정 구역 종료 후 기본 쿨타임','초',15,-.5),
    hood:spec('지원 요청 종료 후 기본 쿨타임','초',20,-.5)
  };
  const reflectionReach=spec('반사 전류의 탐색 거리 배율','%',100,12);
  const meleeRebound=spec('공구함 되받아치기 피해','%',55,5);
  const reflectedArc=spec('반사 지점의 감전 피해','%',42,4);
  const repairShears=spec('긴급 수리 타격에 더하는 피해','',0,specs.shears.step);
  function rank(g,id){return Math.min(3,Math.max(0,g.smithRanks?.[id]||0))}
  function specFor(g,id){
    const engraving=Engravings.active(g,id);
    if(engraving){
      const info=id==='hood'?spec('7초 무피격 회복량 (추가 공격력 비례)','%',engraving.temperBase,engraving.temperStep):specs[id];
      return {...info,base:engraving.temperBase,step:engraving.temperStep};
    }
    const bag=g.inventory||{};
    if(id==='mirror')return bag.coil?reflectionReach:bag.toolbox?meleeRebound:specs.mirror;
    if(id==='coil'&&bag.mirror)return reflectedArc;
    if(id==='shears'&&bag.toolbox)return repairShears;
    if((id==='thorn'||id==='bloom'||id==='vial')&&bag[id]>1)return {...specs[id],base:bag[id]};
    return specs[id];
  }
  function value(g,id){
    const info=specFor(g,id);
    return info.base+info.step*rank(g,id);
  }
  function intervalFactor(g,id){
    const count=g.inventory?.[id]||0;
    if(!count||!rank(g,id))return 1;
    const base=specs[id].base;
    return Math.pow((100-value(g,id))/(100-base),count);
  }
  function applied(g,id){
    if(id==='vial')g.player.max+=specs.vial.step;
  }
  return {specs,specFor,rank,value,intervalFactor,applied};
})();
if(typeof module!=='undefined')module.exports=ThornCoreTempering;
