'use strict';
const ThornHaste=(()=>{
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  // Known item effects, independent of translated descriptions. Unknown items stay available.
  const itemEffects={
    junk03:['haste'],food06:['haste'],pendant01:['coin','haste'],
    pendant06:['move','haste'],shears:['damage','haste']
  };
  const unused='현재 구성에 적용되는 효과 없음';
  function compatibility(g,sourceEffects){
    const bag=g.inventory||{};
    const basic=!bag.dovlin&&!bag.toyShotgun,skills=[];
    // Follow the active-skill precedence in Run.dash, not the hero name or one frame's hit count.
    // Both strike counts are sampled before cooldown starts; mime samples during the performance.
    const supports=excluded=>sourceEffects.some(e=>!excluded.includes(e.when));
    if(!bag.dovlin&&!bag.hood&&!bag.honorSword){
      if(bag.toolbox){if(supports(['cooling']))skills.push('긴급 수리 타수')}
      else if(bag.brokenMask&&supports(['cooling','ready']))skills.push('찬사받는 피날레 타수');
    }
    const useful=basic||skills.length>0;
    const notice=basic?'':'현재 일반 공격에는 적용되지 않음. '+
      (skills.length?skills.join('·')+'에는 적용됩니다.':'현재 보유 기술에도 적용되지 않습니다.');
    return {basic,skills,useful,notice};
  }
  function status(g){return compatibility(g,[{stat:'haste',when:'always'}])}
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
    return sources.length?compatibility(g,sources).notice:'';
  }
  function reason(g,id,upgrade){
    const sources=effects(g,id,upgrade);
    return sources.length&&sources.every(e=>e.stat==='haste'&&!compatibility(g,[e]).useful)?unused:'';
  }
  function blocked(g,id){return reason(g,id,false)}
  function upgradeBlocked(g,id){return reason(g,id,true)}
  return {status,hasEffect,notice,blocked,upgradeBlocked,unused};
})();
if(typeof module!=='undefined')module.exports=ThornHaste;
