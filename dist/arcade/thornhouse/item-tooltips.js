'use strict';
// A shared, read-only view of the held item or the equipment that a reward would produce.
const ThornItemTooltips=(()=>{
  function context(game,bag,ranks){
    return Object.assign(Object.create(Object.getPrototypeOf(game)),game,{inventory:bag,smithRanks:ranks,fieldSlots:ThornFieldRelics.keys(bag)});
  }
  function describe(game,id,{bag=game.inventory,ranks=game.smithRanks,fusion=null,mode='held'}={}){
    const item=ThornGame.RELICS[id]||ThornTrinkets.catalog[id]||ThornBooks.catalog[id]||ThornMarket.catalog[id];
    if(!item)return null;
    const preview=context(game,bag,ranks);
    fusion=fusion||ThornGrafts.active(bag,id)[0]||null;
    const text=ThornCharacterTooltips.summarize(preview,id,bag,ranks)
      ||ThornRewardGuide.attackSummary(preview,id,bag,fusion,ranks)
      ||ThornSupportTooltips.summarize(preview,id,bag,ranks,fusion,{mode});
    if(!text)throw new Error('Missing item tooltip: '+id);
    const sections=(text.sections||[]).map(([title,body])=>[title,body]);
    if(!sections.length){
      let full=ThornGame.RELICS[id]?(ThornPassives.liveDescription(id,ranks[id]||0)??ThornGrafts.describe(ThornGame.RELICS,bag,id,ranks[id]||0)):item.description;
      if(fusion)full=[ThornPassives.liveDescription(id,ranks[id]||0),ThornGrafts.describeCombo(bag,fusion)].filter(Boolean).join(' ');
      if(id===ThornShotgun.id){
        full=(bag.toolbox?ThornToolbox.descriptions[id]+' ':'')+ThornShotgun.description(preview);
        sections.push(['색 탄창',ThornShotgun.paintText],...Object.values(ThornShotgun.colors).map(m=>[m.name,m.effect]));
      }
      const tempered=[id,...(fusion?[fusion.a,fusion.b]:[])].some(key=>ranks[key]>0);
      const baseBurn=id==='ember'&&bag.utility48;
      if(full)sections.unshift([baseBurn?'기본 동작과 규칙 (라이터 적용 전)':tempered?'기본 동작과 규칙 (강화 전)':'효과 상세',full]);
      if(fusion?.a==='compass')sections.push(['현재 유도·조준 효과',ThornGrafts.describe(ThornGame.RELICS,bag,'compass',ranks.compass||0)]);
    }
    if(item.limit>1)sections.push(['보유 제한','최대 '+item.limit+'개까지 보유할 수 있습니다.']);
    const name=ThornEngravings.active(preview,id)?.name??item.name;
    const owner=ThornSurvivors.roster[game.character]?.name||'자신';
    const clean=value=>String(value).replaceAll('정원사 주위',owner+' 주위');
    const brief=ThornRewardCopy.summary(preview,id,fusion);
    if(!brief)throw new Error('Missing reward copy: '+id);
    return {name,role:text.role.replace(/\s*·\s*/g,' · '),summary:clean(brief),mechanics:clean(text.summary),sections:sections.map(([title,body])=>[title,clean(body)])};
  }
  function reward(game,id){
    const book=!!ThornBooks.catalog[id],relic=!!ThornGame.RELICS[id];
    const plan=book?ThornBooks.plan(game,id):ThornEquipment.plan(game,id);
    const bag={...game.inventory},ranks={...game.smithRanks};
    if(relic){
      for(const old of plan.removed){delete bag[old];delete ranks[old]}
      if(plan.mode!=='keep')delete bag.seed;
      bag[id]=(bag[id]||0)+1;
    }
    const preview=context(game,bag,ranks);
    if(id===ThornShotgun.id&&plan.mode!=='keep')delete preview.shotgunColor;
    const fusion=relic?(plan.recipe||ThornGrafts.active(bag,id)[0]||null):null;
    return {...describe(preview,id,{bag,ranks,fusion,mode:'pickup'}),plan,bag,ranks,fusion};
  }
  return {describe,reward};
})();
