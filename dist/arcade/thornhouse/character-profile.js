'use strict';
const ThornCharacterProfile=(()=>{
  const Game=typeof module==='undefined'?ThornGame:require('./engine.js');
  const Dungeon=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Survivors=typeof module==='undefined'?ThornSurvivors:require('./survivors.js');
  const Equipment=typeof module==='undefined'?ThornEquipment:require('./equipment.js');
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const Toolbox=typeof module==='undefined'?ThornToolbox:require('./toolbox.js');
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  const Health=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const guideA=typeof module==='undefined'?ThornSkillGuideA:require('./character-skill-guide-a.js');
  const guideB=typeof module==='undefined'?ThornSkillGuideB:require('./character-skill-guide-b.js');

  const guides={...guideA,...guideB};
  const previews=new Map();
  const number=value=>String(Number(value.toFixed(2)));
  function preview(id){
    if(!previews.has(id)){
      const game=new Game.Run(0);
      game.character=id;
      previews.set(id,game);
    }
    return previews.get(id);
  }

  function stats(game){
    const {hp,max}=game.player;
    const shotgun=!!game.inventory.toyShotgun;
    const rate=shotgun?Shotgun.rate(game):1/game.attackInterval;
    const rows=[
      ['체력',Health.points(hp)+' / '+Health.points(max)+' HP'],
      ['공격력',number(game.attackPower)],
      ['방어력 관통',number(game.armorPenetration)],
      ['일반 공격 속도',number(rate)+'회/초'+(shotgun?' · 장전 제외':'')],
      ['이동 속도',Dungeon.formatMeters(game.movementSpeed)+'/초'],
      ['스킬 가속',number((1/game.cooldownFactor-1)*100)+'%'+(game.inventory.dovlin?' · 병 교체 제외':'')]
    ];
    const recharge=Passives.stat(game,'recharge');
    if(recharge)rows.push(['진행 중인 대기시간 감소 속도','+'+number(recharge)+'%']);
    return rows;
  }

  function basicAttack(game){
    const bag=game.inventory,sequence=game.player.volley+1;
    const lead=game.basicRangeKey(sequence);
    const reach=bag.toolbox?Toolbox.reachFor(bag,game.smithRanks,sequence,game.player.pierce):null;
    const range=game.attackRange(lead,reach);
    const equipped=Equipment.attacks(game);
    if(bag.toolbox)equipped.unshift('toolbox');
    if(bag.dovlin)equipped.unshift('dovlin');
    if(!equipped.length)equipped.push('seed');
    const seed=equipped.length===1&&equipped[0]==='seed';
    const facts=[
      ['다음 공격의 자동 조준',Dungeon.formatMeters(range.ideal)],
      ['다음 공격의 최대 사거리',Dungeon.formatMeters(range.max)]
    ];
    if(seed)facts.unshift(['씨앗 한 발 피해','공격력의 100% · '+number(game.attackPower)]);
    return {
      name:equipped.map(id=>Game.RELICS[id].name).join(' + '),kind:'일반 공격',unlock:seed?'기본 장비':'현재 장착',
      description:seed?'가까운 적을 향해 가시 씨앗 한 발을 자동으로 쏩니다. 직접 조준하면 원하는 방향으로 쏠 수 있습니다.':'장착한 무기로 가까운 적을 자동 조준하거나 공격 방향을 직접 지정합니다.',
      facts
    };
  }

  function dash(game){
    const replaced=game.inventory[Survivors.roster[game.character].exclusive];
    return {
      name:'데하',kind:'기본 기술',unlock:replaced?'전용 유물로 대체됨':'처음부터 사용',
      description:'이동 방향으로 짧게 돌진합니다. 돌진이 끝난 뒤에도 잠깐 무적이 이어집니다.',
      facts:[['돌진 시간','0.2초'],['무적 시간','0.26초'],['재사용 대기시간',number(5*game.cooldownFactor)+'초']]
    };
  }

  function read(heroId,run=null){
    if(!Object.hasOwn(Survivors.roster,heroId))return null;
    const live=!!run&&run.character===heroId&&run.phase!=='title';
    const game=live?run:preview(heroId);
    const skills=guides[heroId].map(skill=>({
      ...skill,
      facts:skill.facts.map(([label,value])=>[label,typeof value==='function'?value(game):value])
    }));
    return {name:Survivors.roster[heroId].name,live,stats:stats(game),skills:[basicAttack(game),dash(game),...skills]};
  }
  return {read};
})();
if(typeof module!=='undefined')module.exports=ThornCharacterProfile;
