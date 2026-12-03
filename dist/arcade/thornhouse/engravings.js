'use strict';
const ThornEngravings=(()=>{
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const cost=100;
  const catalog={
    roseSword:{
      base:'honorSword',name:'장미 서약의 검',beats:7,sweepRadius:36,
      describe(){return `풍요의 전당마다 대결투를 1회 더 사용할 수 있습니다. 첫 대결투에는 명예로운 심장을 소비하지 않습니다. 대결투가 ${this.beats}타로 늘어나며, 마지막 타격은 결투 상대 주위 반경 ${formatMeters(this.sweepRadius)}를 크게 휩쓸어 범위 안의 적마다 한 타분의 피해를 기록합니다. 전당이 끝날 때 함께 정산됩니다.`}
    },
  };
  const byBase=Object.fromEntries(Object.entries(catalog).map(([id,entry])=>[entry.base,id]));
  function description(entry){return entry.describe()}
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
