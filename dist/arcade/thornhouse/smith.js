'use strict';
const ThornSmith=(()=>{
  const Field=typeof module==='undefined'?ThornFieldTempering:require('./field-tempering.js');
  const Core=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Utility=typeof module==='undefined'?ThornUtility:require('./utility-relics.js');
  const Survival=typeof module==='undefined'?ThornSurvival:require('./survival-relics.js');
  const catalog=()=>typeof module==='undefined'?ThornGame.RELICS:require('./engine.js').RELICS;
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Survivors=typeof module==='undefined'?ThornSurvivors:require('./survivors.js');
  const authors=[Core,Field,Utility,Survival];
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const Haste=typeof module==='undefined'?ThornHaste:require('./attack-speed.js');
  const prices={relic:[36,58,84],stat:[14,24,38]};
  const statSpecs={
    attack:{name:'기본 공격력',label:'공격력 배율',unit:'%',base:100,step:6},
    haste:{name:'기본 공격 속도',label:'공격 속도 배율',unit:'%',base:100,step:4},
    movement:{name:'기본 이동 속도',label:'이동 속도 배율',unit:'%',base:100,step:3},
    health:{name:'최대 체력',label:'최대 체력',unit:'칸',step:1}
  };
  function init(g){g.smithRanks={};g.smithStats={}}
  function factor(g,id){return 1+(g.smithStats?.[id]||0)*statSpecs[id].step/100}
  function near(g){
    const s=g.room.smith;
    return !!s&&g.room.clear&&Math.hypot(s.x-g.player.x,s.y-g.player.y)<=35&&g.clearPath(g.player,s,1);
  }
  function quote(g,kind,id){
    let spec,name,rank;
    if(kind==='relic'){
      if(!Object.hasOwn(g.inventory,id)||!g.inventory[id])return null;
      const source=authors.find(module=>Object.hasOwn(module.specs,id));
      if(!source)return null;
      spec=source.specFor?source.specFor(g,id):source.specs[id];name=Engravings.active(g,id)?.name??catalog()[id].name;
      rank=g.smithRanks?.[id]||0;
    }else if(kind==='stat'&&Object.hasOwn(statSpecs,id)){
      spec=statSpecs[id];name=spec.name;rank=g.smithStats?.[id]||0;
    }else return null;
    const maxRank=prices[kind].length;
    const before=kind==='stat'&&id==='health'?g.player.max:spec.base+spec.step*rank;
    const after=before+(rank<maxRank?spec.step:0);
    const round=n=>Math.round(n*10000)/10000;
    const hasteStat=kind==='stat'&&id==='haste';
    const blocked=hasteStat?(!Haste.status(g).useful?Haste.unused:''):kind==='relic'?Haste.upgradeBlocked(g,id):'';
    const notice=hasteStat?Haste.notice(g):kind==='relic'?Haste.notice(g,id,true):'';
    return {kind,id,name,rank,maxRank,label:spec.label,unit:spec.unit,before:round(before),after:round(after),cost:prices[kind][rank]??0,blocked,notice};
  }
  function options(g,kind){
    const ids=kind==='stat'?Object.keys(statSpecs):kind==='relic'?Object.keys(g.inventory):[];
    return ids.map(id=>quote(g,kind,id)).filter(Boolean);
  }
  function magazineOffer(g,color){
    if(!g.inventory.toyShotgun||!Object.hasOwn(Shotgun.colors,color))return null;
    const mag=Shotgun.colors[color];
    return {name:mag.name,effect:mag.effect,cost:Shotgun.price,blocked:g.shotgunColor===color?'장착 중':g.coins<Shotgun.price?'코인 부족':''};
  }
  function buyMagazine(g,color){
    if(g.phase!=='smith'||!near(g))return false;
    const q=magazineOffer(g,color);
    if(!q||q.blocked)return false;
    g.coins-=q.cost;Shotgun.setMagazine(g,color);return true;
  }
  function engravingOffer(g){
    const base=Survivors.roster[g.character].exclusive,id=Engravings.byBase[base];
    if(!id)return null;
    const entry=Engravings.catalog[id],rank=Core.rank(g,base),cost=Engravings.cost;
    const blocked=g.engraving?'각인 완료':!g.inventory[base]?'전용 유물 필요':g.coins<cost?'코인 부족':'';
    return {id,base,cost,rank,name:entry.name,description:Engravings.description(entry,rank),blocked};
  }
  function engrave(g,id){
    if(g.phase!=='smith'||!near(g))return false;
    const offer=engravingOffer(g);
    if(!offer||offer.id!==id||offer.blocked)return false;
    g.coins-=offer.cost;g.engraving=id;
    return true;
  }
  function potion(g){
    const {hp,max}=g.player;
    return {name:'생명 회복 물약',cost:20,before:hp,after:Math.min(max,hp+1)};
  }
  function buyPotion(g,expectedHP){
    if(g.phase!=='smith'||!near(g))return false;
    const offer=potion(g);
    if(offer.before!==expectedHP||offer.after<=offer.before||g.coins<offer.cost)return false;
    g.coins-=offer.cost;
    g.player.hp=offer.after;
    return true;
  }
  function buy(g,kind,id,expectedRank){
    if(g.phase!=='smith'||!near(g))return false;
    const offer=quote(g,kind,id);
    if(!offer||offer.blocked||offer.rank!==expectedRank||offer.rank>=offer.maxRank||g.coins<offer.cost)return false;
    const before=g.cooldownFactor;
    const ranks=kind==='stat'?g.smithStats:g.smithRanks;
    ranks[id]=offer.rank+1;g.coins-=offer.cost;
    if(kind==='relic')Core.applied(g,id);
    else if(id==='health'){g.player.max+=1;g.player.hp+=1}
    g.adjustKnightCooldown(before);return true;
  }
  return {init,factor,near,options,buy,magazineOffer,buyMagazine,engravingOffer,engrave,potion,buyPotion};
})();
if(typeof module!=='undefined')module.exports=ThornSmith;
