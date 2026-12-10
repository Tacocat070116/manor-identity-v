'use strict';
const ThornEngravings=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const cost=100;
  const catalog={
    engravedDovlin:{
      base:'dovlin',name:'자정의 도블린',speedBonus:10,extraPercent:30,extraDelay:.4,shockMeters:7,shockBonus:12,
      burnIncrease:20,burnMax:300,blastMeters:1.2,coinMin:1,coinMax:3,
      describe(){return `병 투사체 속도 +${this.speedBonus}%. 기본 병을 던지고 ${this.extraDelay}초 후에 무작위 병 1개를 더 던져 해당 병 피해의 ${this.extraPercent}%를 줍니다. 감전은 ${this.shockMeters}m 내 다른 적마다 +${this.shockBonus}%p, 화상은 0.7초마다 +${this.burnIncrease}%p씩 최대 ${this.burnMax}%까지 증가합니다. 폭발 반경은 ${this.blastMeters}m이며, 기본 황홀해의 코인 보상이 ${this.coinMin}~${this.coinMax}개로 늘어납니다. 추가 황홀해는 피해와 취기만 줍니다.`}
    },
    immortalHood:{
      base:'hood',name:'불멸자의 두건',recovery:4,bombardment:10,count:34,precision:21,burnPercent:7,
      describe(){return `굳은 의지가 ${this.recovery}초마다 ${healthPoints(0.25)} HP를 회복합니다. 지원 요청은 ${this.bombardment}초 동안 ${this.count}회 폭격하며 처음 ${this.precision}회는 적을 겨냥합니다. 화상은 0.5초마다 공격력의 ${this.burnPercent}% 피해를 줍니다.`}
    },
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
