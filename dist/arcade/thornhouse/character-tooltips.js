'use strict';
const ThornCharacterTooltips=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const Dungeon=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Toolbox=typeof module==='undefined'?ThornToolbox:require('./toolbox.js');
  const Grafts=typeof module==='undefined'?ThornGrafts:require('./grafts.js');
  const Survivors=typeof module==='undefined'?ThornSurvivors:require('./survivors.js');
  const Mercenary=typeof module==='undefined'?ThornMercenary:require('./mercenary.js');
  const Knight=typeof module==='undefined'?ThornKnight:require('./knight.js');
  const Mime=typeof module==='undefined'?ThornMime:require('./mime.js');
  const Dovlin=typeof module==='undefined'?ThornDovlin:require('./dovlin.js');
  const supported=new Set(Object.values(Survivors.roster).map(hero=>hero.exclusive));
  const number=value=>String(Number(value.toFixed(4)));
  const metres=Dungeon.formatMeters;
  const copy=sections=>sections.map(([title,body])=>[title,body]);
  const band=range=>'자동 조준 '+metres(range.ideal)+' · 최대 '+metres(range.max);
  function attackRange(game,bag,ranks){
    const at=sequence=>{
      const lead=game.basicRangeKey?game.basicRangeKey(sequence,bag):'seed';
      const reach=bag.toolbox?Toolbox.reachFor(bag,ranks,sequence):null;
      return band(Ranges.profile(lead,reach));
    };
    const normal=at(1),third=bag.lens?at(3):normal;
    return normal+(third!==normal?' / 세 번째 공격 '+third:'');
  }
  function toolbox(game,preview){
    const {inventory:bag,smithRanks:ranks}=preview;
    const coefficient=number(Temper.value(preview,'toolbox'));
    const shears=bag.shears?Temper.value(preview,'shears'):0;
    const damage='공격력 '+coefficient+'%'+(shears?' + 고정 '+number(shears):'');
    const range=attackRange(game,bag,ranks),allyRange=band(Ranges.profile('repairAlly'));
    const original=Grafts.newRelics.toolbox.description.replace('공격력의 '+Temper.specs.toolbox.base+'%','공격력의 '+coefficient+'%');
    const divider='데하가 긴급 수리로 바뀝니다.',parts=original.split(divider);
    const summary=[
      '일반 공격을 정면 70° 근접 공격으로 변경. '+range+'.',
      `적중 시 2초간 이동 속도 +3%, 최대 3중첩. 적중 시 ${healthPoints(0.25)} HP 회복, 체력이 가득 차면 2초간 ${healthPoints(0.5)} HP 보호막(중첩·연장 불가). 회복·보호막은 일반 공격·긴급 수리 공용 쿨타임 1.5초.`,
      '긴급 수리: 공격 가능한 적 1기 이상일 때 방 안 적 뒤로 이동하며 무적 8타(공속 비례 최대 16타). 1타 '+damage+'. 최근 2타 내 같은 적 재타격은 총 피해 ×70%. 종료 후 기본 쿨타임 20초.',
      '처치한 적은 4초간 아군: 0.75초마다 고정 1 피해. '+allyRange+'.'
    ].join('\n');
    return {role:'근접전·연속 처치',summary,sections:[
      ['근접 공격과 회복',parts[0]],
      ['긴급 수리',divider+(parts[1]||'')],
      ['현재 타격과 사거리','긴급 수리 1타는 '+damage+'입니다. 최근 두 번 안에 다시 맞힌 적에게는 접목 가위의 추가 피해까지 포함한 총 피해의 70%를 줍니다. 일반 공격은 '+range+'입니다.'],
      ['긴급 수리 아군','긴급 수리로 처치한 적이 4초간 아군이 됩니다. 첫 공격은 전환 0.25초 뒤부터 가능하며, 이후 0.75초마다 고정 피해 1로 공격합니다. '+allyRange+'.']
    ]};
  }
  function perfume(game,preview){
    const coefficient=number(Temper.value(preview,'perfume'));
    const range=attackRange(game,preview.inventory,preview.smithRanks);
    const original=Survivors.exclusives.perfume.description.replace('공격력의 '+Temper.specs.perfume.base+'%','공격력의 '+coefficient+'%');
    return {role:'화력 보조·피격 방어',summary:[
      '향수: 8초간 2초 전 위치를 따르는 분신 1기 생성(적의 표적에서 제외).',
      '현재 무기 공격 간격 ×2마다 공격력 '+coefficient+'%로 공격(최소 간격 0.35초). 장착 공격 유물 사용·추가 효과 50%·마법서 복제 불가. '+range+'.',
      '실제 체력 피해 1회를 대신 막고 소멸. 다른 방어로 전부 막으면 유지하며, 방 이동 시 함께 이동. 분신 소멸 후 기본 쿨타임 10초.'
    ].join('\n'),sections:[['향수와 잔향 분신',original],['분신 사거리',range+'. 분신의 위치를 기준으로 장착한 공격 유물의 사거리를 적용합니다.']]};
  }
  function hood(preview){
    const rules=Mercenary.profile(preview),cooldown=number(Temper.value(preview,'hood'));
    const burn=Mercenary.burnStats(preview,rules);
    return {role:'다수 적·장기 생존',summary:[
      `녹색 두건 최초 획득 시 최대 체력 +${healthPoints(2)} HP·${healthPoints(2)} HP 회복. 적이 남은 방에서 체력 피해 없이 ${rules.recovery}초마다 ${healthPoints(0.25)} HP 회복.`,
      '지원 요청: '+Mercenary.lead+'초간 이동·일반 공격 정지 후 '+rules.bombardment+'초간 '+rules.count+'회 폭격. 첫 '+rules.precision+'회는 적 조준(연속 동일 표적 제외), 이후 '+(rules.count-rules.precision)+'회 무작위. 구역은 방 가로 전체·신호탄 위아래 '+metres(60)+'.',
      '착탄 '+Mercenary.lead+'초 전 위치 고정. 반경 '+metres(Mercenary.radius)+'에 공격력 120% + 화상 '+burn.duration+'초(0.5초마다 '+burn.percent+'%, 총 '+burn.total+'%·재명중 시 지속시간 갱신).',
      `오폭으로 자신도 ${healthPoints(0.5)} HP 피해(최소 0.6초 간격·피격 무적 미부여). 종료 후 기본 쿨타임 ${cooldown}초. 방을 떠나면 남은 공습 취소.`
    ].join('\n'),sections:[['녹색 두건',Mercenary.summary],...copy(Mercenary.sections(cooldown,rules,preview))]};
  }
  function sword(preview){
    const engraving=Engravings.active(preview,'honorSword');
    const count=engraving?.beats??6;
    const summary=[
      '승부: 방 전체에 최대 '+Knight.duration+'초간 전당을 펼쳐 명예로운 심장 '+Knight.capacity+'개 획득. 종료 후 기본 쿨타임 '+Knight.cooldown+'초.',
      '대결투: '+(engraving?'첫 1회 무료, 이후 ':'')+'심장 1개를 소비해 최대 체력이 가장 높은 공격 가능한 적에게 '+count+'연타. 각 타격은 (적 현재 체력 − 이미 기록한 피해, 최소 0)의 3% + 공격력 135%를 기록하고 전당 종료 시 일괄 정산.',
      engraving?'마지막 타격은 표적 주변 반경 '+metres(engraving.sweepRadius)+'의 엄폐되지 않은 적에게도 한 타분을 기록.':'결투 대상은 일반 공격에서 제외되며 정산 전에는 다른 피해로 처치되지 않음.',
      `심장 1개로 체력 피해 1회를 최대 ${healthPoints(1)} HP 방어(공격과 공유·재충전 불가). 방에 적 1기만 남고 기록 피해로 처치 가능하면 1초 뒤 정산.`
    ];
    if(engraving)summary.push('결투 대상은 일반 공격에서 제외·정산 전 다른 피해로 처치 불가.');
    const sections=copy(Knight.details(engraving));
    if(engraving)sections.push(['장미 휩쓸기 범위','마지막 타격은 결투 상대 주위 반경 '+metres(engraving.sweepRadius)+'에서 표적과의 사이가 장애물로 가려지지 않은 적에게만 한 타분의 피해를 기록합니다.']);
    return {role:engraving?'강적과 밀집 적·집중 결투':'단일 강적·집중 결투',summary:summary.join('\n'),sections};
  }
  function mask(preview){
    const cooldown=number(Temper.value(preview,'brokenMask'));
    const original=Mime.summary.replace('기본 쿨타임 '+Temper.specs.brokenMask.base+'초','기본 쿨타임 '+cooldown+'초');
    return {role:'다수 적·광역 제어',summary:[
      '감정 분출: 행동이 멈추는 준비 0.75초 포함 10초, 공연 중 일반 공격 중단. 종료 후 기본 쿨타임 '+cooldown+'초. 공연 중 적 전멸 시 즉시 종료하고 남은 공연 시간의 50%만큼 쿨타임 단축. 다음 감정은 버튼에 예고되며 방 이동 시 유지. 첫 기쁨/슬픔 각 50%, 이후 직전과 다른 감정 확률 70%.',
      `진실 혹은 거짓: 감정 분출 시 석고 체력 ${healthPoints(2)} HP 획득. 기본 체력보다 먼저 소모되며 공연 종료·중단 즉시 소멸.`,
      '기쁨: 이동 +9%·몸통 충돌 피해 무시. 2m 안 적을 초당 1m로 끌어당기고, 반경 1.5m에 공격력 140% ×15타(첫 타격 후 한 바퀴마다 1타, 공속 비례 최대 45타). 보스방에 보스급 적 한 기만 남으면 타격당 280%.',
      '슬픔: 기존 장애물을 석고상으로 바꾸고 벽으로 적을 밀 경로에 최대 9개 추가. 시작 2초 후 재입력으로 종료 가능. 직접 종료 시 쿨타임 전부 적용. 이동 불가, 방 세로 전체 석고벽을 좌우 최대 '+metres(Mime.wallSpeed)+'/초로 조작. 작은 적은 통로로 이동 가능. 적 투사체와 돌진은 통로에서도 차단.',
      '벽이나 밀린 적이 석고상에 닿으면 충돌한 적과 반경 0.75m에 공격력 110% + 초당 공격 횟수 ×5 피해·1.25초 기절(석고상당 1회). 종료 시 원래 지형 복구.'
    ].join('\n'),sections:[['감정 분출',original],...copy(Mime.sections)]};
  }
  function dovlin(preview){
    const rules=Dovlin.profile(preview),burn=Dovlin.burnStats(preview,rules);
    const {damagePercent,coinChance,coinCaps:caps,roomCoinCaps:roomCaps}=Dovlin;
    return {role:rules.extraPercent?'광역 공격·추가 투척':'엄폐 너머 공격·지속전',summary:[
      '기존 공격 유물 교체·이후 공격 유물 보상 제외. 장애물 너머 투척, '+band(Ranges.profile('dovlin'))+'. 초당 '+Dovlin.rate+'회 고정(공속 미적용), 투척 무료. '+Dovlin.modes.map(mode=>Dovlin.names[mode]).join('→')+' 교체 시 '+Dovlin.swapTime+'초간 행동 정지.'+(rules.extraPercent?' 병 비행 속도 +10%. 기본 병 투척 '+rules.extraDelay+'초 후 무작위 병 1개 추가(해당 병 피해의 30%).':''),
      Dovlin.names.shock+'(분산 적): 직격 공격력 '+damagePercent.direct+'% + 3초 감전. 0.9초마다 총 '+damagePercent.shock+'% + '+rules.shockMeters+'m 내 다른 적 1기당 '+rules.shockBonus+'%p를 대상들과 균등 분배. 병별 중첩·중심 적 사망 시 종료.',
      Dovlin.names.fire+'(지속 화력): 직격 0, '+burn.duration+'초 화상. 초당 공격력 '+burn.start+'%에서 0.7초마다 +'+burn.step+'%p, 최대 '+burn.max+'%. 재명중 시 단계 유지·시간 갱신(중첩 불가), 술을 바꿔도 유지.',
      Dovlin.names.blast+'(밀집·수급): 착지 0.35~0.65초 뒤 반경 '+rules.blastMeters+'m에 공격력 '+damagePercent.blast+'%. 기본 폭발로 피해를 준 적마다 '+coinChance+'%로 '+rules.coinMin+'~'+rules.coinMax+'코인. 적별 상한: 일반 '+caps.mob+'·봉오리 '+caps.bud+'·미니 '+caps.mini+'·중간 '+caps.mid+'·층/최종 보스 '+caps.boss+'개. 방 전체 한도: 일반·미니 '+roomCaps.normal+'·중간 '+roomCaps.mid+'·층/최종 보스 '+roomCaps.boss+'개. 취기 2초.'+(rules.extraPercent?' 추가 폭발은 피해와 취기만 부여.':'')
    ].join('\n'),sections:[[rules.name??Survivors.exclusives.dovlin.name,Dovlin.summary],...copy(Dovlin.details(rules,preview))]};
  }
  function summarize(game,id,bag=game.inventory,ranks=game.smithRanks){
    const selected=Engravings.catalog[id],base=selected?.base||id;
    if(!supported.has(base))return null;
    const preview={inventory:{...bag,[base]:Math.max(1,bag?.[base]||0)},smithRanks:ranks||{},engraving:selected?id:game.engraving};
    let result;
    if(base==='toolbox')result=toolbox(game,preview);
    else if(base==='perfume')result=perfume(game,preview);
    else if(base==='hood')result=hood(preview);
    else if(base==='honorSword')result=sword(preview);
    else if(base==='brokenMask')result=mask(preview);
    else result=dovlin(preview);
    if(selected){
      result.sections.unshift(['각인 효과',Engravings.description(selected)]);
      result.sections.push(['각인 조건',Survivors.exclusives[base].name+' 보유 · 대장장이 '+Engravings.cost+'코인. 탐사당 한 번 각인하며 기존 강화 단계는 유지됩니다.']);
    }
    return result;
  }
  return {summarize};
})();
if(typeof module!=='undefined')module.exports=ThornCharacterTooltips;
