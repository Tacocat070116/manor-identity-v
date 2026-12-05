'use strict';
const ThornEquipment=(()=>{
  const Grafts=typeof module==='undefined'?ThornGrafts:require('./grafts.js');
  const Field=typeof module==='undefined'?ThornFieldRelics:require('./field-relics.js');
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  // Run finishes assigning the shared catalog categories before the first reward opens.
  const catalog=()=>typeof module==='undefined'?ThornGame.RELICS:require('./engine.js').RELICS;

  function attacks(g){
    const relics=catalog();
    return Object.keys(g.inventory).filter(id=>g.inventory[id]>0&&relics[id]?.category==='attack').sort();
  }

  function weapon(g){
    if(g.inventory.dovlin)return 'dovlin';
    const ids=attacks(g);
    if(!ids.length)return g.inventory.toolbox?'toolbox':'seed';
    const fusion=Grafts.active(g.inventory,ids[0]).find(r=>ids.includes(r.a)&&ids.includes(r.b));
    return fusion?.lead||fusion?.a||ids[0];
  }

  function plan(g,key){
    const owned=attacks(g),relics=catalog();
    if(key==='dovlin')return {mode:owned.length?'replace':'equip',retained:[],removed:owned};
    if(relics[key]?.category!=='attack')return {mode:'keep',retained:owned,removed:[]};
    const matches=Grafts.potential(g.inventory,key);
    const attackPair=matches.find(r=>owned.includes(r.a===key?r.b:r.a));
    const retained=owned.filter(id=>id===key||id===attackPair?.a||id===attackPair?.b);
    const removed=owned.filter(id=>!retained.includes(id));
    let mode='equip';
    if(removed.length)mode='replace';
    else if(retained.includes(key))mode='keep';
    else if(attackPair)mode='fuse';
    // A utility recipe can be shown on the reward card without occupying another attack slot.
    return {mode,retained,removed,recipe:attackPair||matches[0]};
  }

  function clearAttacks(g){
    Field.stopWater(g);
    // Standalone spellbook shots and marks belong to the equipped book.
    g.bolts=g.bolts.filter(b=>b.book);
    g.swings.length=g.followSwings.length=g.traces.length=0;
    g.patternStrokes.length=g.patternMarks.length=0;
    g.fieldMemory=new WeakMap();
    g.attackTarget=null;
    g.player.volley=0;
    // A perfume image keeps its independent firing clock and uses the new weapon on its next cast.
    for(const image of g.images){
      image.volley=0;image.attackTarget=null;
      delete image.lastShot;
    }
  }

  function apply(g,key,decision=plan(g,key)){
    if(decision.mode==='keep')return;
    if(decision.removed.includes(Shotgun.id)||key===Shotgun.id){
      delete g.shotgunColor;
      for(const owner of [g.player,...g.images])Shotgun.reset(owner);
    }
    delete g.inventory.seed;
    clearAttacks(g);
    for(const id of decision.removed){
      const count=g.inventory[id],p=g.player;
      if(id==='thorn')p.power-=count;
      if(id==='split')p.shots-=count;
      if(id==='bloom')p.pierce-=count;
      if(id==='feather')p.interval/=.85**count;
      delete g.inventory[id];
      delete g.smithRanks[id];
    }
    g.fieldSlots=decision.retained.filter(id=>Field.rules[id]);
    if(decision.removed.includes('ember'))for(const e of g.enemies)delete e.burn;
    if(decision.removed.includes('field41')){
      g.forkHaste=0;g.forkHasteUntil=0;
      for(const e of g.enemies){delete e.forkScale;delete e.forkDamage}
    }
    if(decision.removed.includes('field01'))delete g.nextWaterTick;
    if(decision.removed.includes('field26')||decision.removed.includes('field17')){
      g.bellReady=0;
      for(const e of g.enemies)delete e.bellBurr;
    }
  }
  return {attacks,weapon,plan,apply};
})();
if(typeof module!=='undefined')module.exports=ThornEquipment;
