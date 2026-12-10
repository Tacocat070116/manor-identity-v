'use strict';
const ThornSkillGuideA=(()=>{
  const {points}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Mercenary=typeof module==='undefined'?ThornMercenary:require('./mercenary.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const empty={inventory:{},smithRanks:{}};
  const number=value=>String(Number(value.toFixed(3)));
  const seconds=value=>number(value)+'초';
  const cooldown=(game,base)=>seconds(base*(game?.cooldownFactor??1));
  const rules=game=>Mercenary.profile(game||empty);
  const burn=game=>Mercenary.burnStats(game,rules(game));
  const engraving=Engravings.catalog.immortalHood;
  const toolUnlock='정원사 전용 유물 공구함...? 획득';
  const scentUnlock='조향사 전용 유물 달콤한 잔향 획득';
  const hoodUnlock='용병 전용 유물 녹색 두건 획득';

  function repairDamage(game){
    const preview={inventory:{...game?.inventory,toolbox:1},smithRanks:game?.smithRanks};
    const bonus=preview.inventory.shears?Temper.value(preview,'shears'):0;
    return '공격력의 '+number(Temper.value(preview,'toolbox'))+'%'+(bonus?' + 고정 피해 '+number(bonus):'');
  }
  function repairCount(game){
    const speed=game?.attackInterval?game.baseAttackInterval/game.attackInterval:1;
    const count=Math.max(8,Math.min(16,Math.floor(8*speed+1e-9)));
    return count+'회 · 공격 속도에 따라 최대 16회';
  }
  function perfumeInterval(game){
    if(!game?.attackInterval)return '무기 공격 간격의 2배 · 최소 0.35초';
    const weaponInterval=game.inventory?.toyShotgun?1/Shotgun.rate(game):game.attackInterval;
    return seconds(Math.max(.35,weaponInterval*2))+' · 무기 공격 간격의 2배, 최소 0.35초';
  }

  return {
    gardener:[
      {name:'다 부숴버려요!',kind:'기본 공격 변화',unlock:toolUnlock,
        description:'씨앗 대신 공구함을 휘두릅니다. 가까운 적을 자동으로 겨냥하거나 방향키로 휘두를 방향을 정할 수 있습니다.',
        facts:[['타격 범위','정면 70°'],['근접 적중','2초간 이동 속도 +3% · 최대 3중첩'],['산탄총 장착 시','공구함을 든 채 산탄 4발 발사']]},
      {name:'회복과 보호막',kind:'적중 효과',unlock:toolUnlock,
        description:'공구함 근접 공격이나 긴급 수리로 피해를 주면 체력을 회복합니다. 체력이 가득 찼을 때는 보호막을 얻습니다.',
        facts:[['체력 회복',points(.25)+' HP'],['보호막',points(.5)+' HP · 2초 지속, 중첩·연장 불가'],['공유 재사용 대기시간','회복 또는 보호막 발동 후 1.5초']]},
      {name:'긴급 수리',kind:'사용 기술',unlock:toolUnlock+' · 데하 대체',
        description:'무적 상태로 적 뒤에 이동해 연속 타격합니다. 최근 두 번의 타격에서 맞히지 않은 적 중 가장 가까운 적을 우선합니다. 공격할 적이 사라지면 기술이 끝납니다.',
        facts:[['사용 조건','뒤로 이동해 공격할 수 있는 적 1기 이상'],['타격 횟수',repairCount],['한 타 피해',repairDamage],['최근 두 타 안에 같은 적 재타격','추가 피해를 포함한 한 타 피해의 70%'],['재사용 대기시간',game=>'기술 종료 후 '+cooldown(game,20)]]},
      {name:'긴급 수리 아군',kind:'처치 효과',unlock:'긴급 수리로 적 처치',
        description:'처치한 적이 잠시 아군이 되어 다른 적을 공격합니다. 장애물에 막히면 공격할 수 없습니다.',
        facts:[['지속시간','4초'],['공격 시점','전환 0.25초 후부터 · 이후 0.75초 간격'],['한 타 피해','고정 피해 1'],['자동 조준 거리','2m · 최대 사거리 2.75m']]},
    ],
    perfumer:[
      {name:'향수',kind:'사용 기술',unlock:scentUnlock+' · 데하 대체',
        description:'잔향 분신 하나를 만들어 자신의 과거 이동 경로를 따라오게 합니다. 적은 분신을 표적으로 삼지 않습니다.',
        facts:[['지속시간','최대 8초'],['분신 위치','조향사의 2초 전 위치'],['방 이동','함께 이동해 새 방의 입장 지점에서 2초 대기'],['재사용 대기시간',game=>'분신 소멸 후 '+cooldown(game,10)]]},
      {name:'잔향 분신의 공격',kind:'분신 공격',unlock:'향수 사용 중',
        description:'분신은 자기 위치에서 조향사가 장착한 무기로 공격합니다. 장착한 공격 유물에 따라 공격 방식과 사거리가 달라집니다.',
        facts:[['공격 피해',game=>'공격력의 '+number(Temper.value(game||empty,'perfume'))+'%'],['공격 간격',perfumeInterval],['복제 범위','공격 유물의 추가 효과 50% · 마법서 제외']]},
      {name:'잔향의 방어',kind:'피격 효과',unlock:'잔향 분신 생존 중',
        description:'체력이 줄어들 피해를 받으면 분신이 대신 사라집니다. 무적이나 다른 방어 효과로 피해를 모두 막으면 분신은 계속 공격합니다.',
        facts:[['방어 횟수','분신 하나당 1회'],['방어 성공','해당 피해 전부 차단 · 향수 재사용 대기시간 시작']]},
    ],
    mercenary:[
      {name:'굳은 의지',kind:'지속 효과',unlock:hoodUnlock,
        description:'살아 있는 적이 남아 있고 체력이 부족하면 일정 시간마다 회복합니다. 적의 공격이나 자신의 폭격으로 체력이 줄면 처음부터 다시 셉니다.',
        facts:[['두건 획득 시',`최대 체력 +${points(2)} HP · ${points(2)} HP 회복`],['전투 중 회복',game=>seconds(rules(game).recovery)+`마다 ${points(.25)} HP`],['회복 대기 초기화','체력 피해를 받거나 체력이 가득 찼을 때, 전투 종료 또는 방 이동 시']]},
      {name:'지원 요청',kind:'사용 기술',unlock:hoodUnlock+' · 데하 대체',
        description:'신호총을 쏘면 폭격기가 신호탄 높이를 가로질러 포격합니다. 신호를 보낸 뒤에는 폭격 중에도 이동하고 공격할 수 있습니다. 방을 떠나면 남은 폭격이 취소됩니다.',
        facts:[['신호 발사',seconds(Mercenary.lead)+' 동안 이동·일반 공격 정지'],['포격 구역','방 가로 전체 · 신호탄 위아래 '+formatMeters(60)],['첫 착탄부터 마지막까지',game=>seconds(rules(game).bombardment)+' 동안 '+rules(game).count+'회'],['표적 선택',game=>'처음 '+rules(game).precision+'회는 직전 표적 외의 적을 조준 · 다른 적이 없거나 이후에는 무작위 지점'],['위치 예고','착탄 '+seconds(Mercenary.lead)+' 전 고정'],['재사용 대기시간',game=>'공습 종료 후 '+cooldown(game,Temper.value(game||empty,'hood'))]]},
      {name:'폭발과 화상',kind:'폭격 적중 효과',unlock:'지원 요청으로 폭격',
        description:'폭발로 피해를 입은 적은 화상을 입습니다. 다시 맞히면 다음 화상 피해 시점은 유지되고 지속시간만 갱신됩니다.',
        facts:[['폭발 피해','반경 '+formatMeters(Mercenary.radius)+' · 공격력의 120%'],['화상 피해',game=>{
          const effect=burn(game);
          return seconds(effect.duration)+' 동안 0.5초마다 공격력의 '+number(effect.percent)+'% · 총 '+number(effect.total)+'%';
        }],['자신이 폭발에 맞으면',`기본 피해 ${points(.5)} HP · 최소 0.6초 간격, 화상·피격 무적 없음`]]},
      {name:engraving.name,kind:'전용 각인',unlock:'녹색 두건 보유 · 대장장이 '+Engravings.cost+'코인',
        description:'녹색 두건을 각인하면 굳은 의지의 회복 간격이 짧아지고, 지원 요청의 포격 횟수와 화상 피해가 증가합니다. 탐사당 한 번 각인할 수 있습니다.',
        facts:[['굳은 의지',seconds(engraving.recovery)+`마다 ${points(.25)} HP 회복`],['지원 요청',seconds(engraving.bombardment)+' 동안 '+engraving.count+'회 · 처음 '+engraving.precision+'회 적 조준'],['기본 화상','0.5초마다 공격력의 '+engraving.burnPercent+'%']]},
    ],
  };
})();
if(typeof module!=='undefined')module.exports=ThornSkillGuideA;
