'use strict';
const ThornHaste=(()=>{
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  // Known item effects, independent of translated descriptions. Unknown items stay available.
  const itemEffects={
    junk03:['haste'],food06:['haste'],pendant01:['coin','haste'],
    pendant06:['move','haste']
  };
  const unused='현재 구성에 적용되는 효과 없음';
  function status(g){
    const basic=!g.inventory?.toyShotgun;
    const notice=basic?'':'현재 일반 공격에는 적용되지 않음. 현재 보유 기술에도 적용되지 않습니다.';
    return {basic,useful:basic,notice};
  }
  function effects(g,id,upgrade=false){
    const defined=Passives.effectsFor(g,id);
    const applicable=defined.filter(e=>!upgrade||(!e.partner&&e.step!==0));
    if(!defined.length)applicable.push(...(itemEffects[id]||[]).map(stat=>({stat,when:'always'})));
    // An empty food slot can still strengthen the equipped compass even if mint's haste is unused.
    if(id==='food06'&&g.pendants?.pendant08&&Object.values(g.foods||{}).reduce((a,n)=>a+n,0)<3){
      applicable.push({stat:'attack',when:'always'},{stat:'move',when:'always'});
    }
    return applicable;
  }
  function hasEffect(g,id){return effects(g,id).some(e=>e.stat==='haste')}
  function notice(g,id,upgrade=false){
    if(id===undefined)return status(g).notice;
    const sources=effects(g,id,upgrade).filter(e=>e.stat==='haste');
    return sources.length?status(g).notice:'';
  }
  function reason(g,id,upgrade){
    const sources=effects(g,id,upgrade);
    return !status(g).useful&&sources.length&&sources.every(e=>e.stat==='haste')?unused:'';
  }
  function blocked(g,id){return reason(g,id,false)}
  function upgradeBlocked(g,id){return reason(g,id,true)}
  return {status,hasEffect,notice,blocked,upgradeBlocked,unused};
})();
if(typeof module!=='undefined')module.exports=ThornHaste;
