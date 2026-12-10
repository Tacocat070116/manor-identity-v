'use strict';
const ThornSkillGuideB=(()=>{
  const {points}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const Dovlin=typeof module==='undefined'?ThornDovlin:require('./dovlin.js');
  const Knight=typeof module==='undefined'?ThornKnight:require('./knight.js');
  const Mime=typeof module==='undefined'?ThornMime:require('./mime.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');

  const drink=game=>Dovlin.profile(game??{});
  const fire=game=>Dovlin.burnStats(game,drink(game));
  const afterCooldown=(base,game)=>Number((base*(game?.cooldownFactor??1)).toFixed(2))+'초';
  const spirits='수상한 도블린 획득';
  const switchBottle='수상한 도블린 장착 중';
  const hall='명예의 검 획득';
  const mask='부서진 가면 획득';
  const engrave='전용 유물 획득 후 대장간에서 '+Engravings.cost+'코인으로 각인';
  const {engravedDovlin,roseSword}=Engravings.catalog;
  const bottles=Dovlin.modes.map(mode=>Dovlin.names[mode]).join(' → ');
  const band=Ranges.profile('dovlin');
  const {direct,shock,blast}=Dovlin.damagePercent;
  const {roomCoinCaps,coinCaps}=Dovlin;
  return {
    bartender:[
      {name:'과음해도 사람답게',kind:'기본 공격 대체 · 패시브',unlock:spirits,
        description:'기본 공격으로 장애물 너머에 술병을 던집니다. 수상한 도블린을 얻으면 기존 공격 유물을 교체하고 이후 보상에서 다른 공격 유물이 제외됩니다.',
        facts:[
          ['투척 속도','초당 '+Dovlin.rate+'회 고정'],
          ['사거리','자동 조준 '+formatMeters(band.ideal)+' · 최대 '+formatMeters(band.max)],
          ['투척 비용','0코인']
        ]},
      {name:'다음!',kind:'데하 대체 · 액티브',unlock:spirits,
        description:'스킬 버튼을 눌러 다음 병으로 바꿉니다. 마지막 병에서 한 번 더 누르면 첫 병으로 돌아갑니다.',
        facts:[
          ['교체 순서',bottles],
          ['교체 시간',Dovlin.swapTime+'초 동안 이동·공격 정지'],
          ['재사용 대기시간','없음']
        ]},
      {name:Dovlin.names.shock,kind:'도블린 · 감전',unlock:switchBottle,
        description:'직격한 적을 중심으로 감전 피해를 나눕니다. 여러 병의 감전은 각각 작동하며, 중심의 적이 쓰러지면 그 병의 감전이 끝납니다.',
        facts:[
          ['직격 피해','공격력의 '+direct+'%'],
          ['지속 시간','3초 동안 0.9초마다 감전'],
          ['분배 피해',game=>'공격력의 '+shock+'%에 주변 적 한 기당 '+drink(game).shockBonus+'%p를 더해 균등 분배'],
          ['분배 대상',game=>'직격 대상과 그 주변 '+drink(game).shockMeters+'m 안의 적']
        ]},
      {name:Dovlin.names.fire,kind:'도블린 · 화상',unlock:switchBottle,
        description:'직격한 적에게 화상을 겁니다. 같은 적을 다시 맞히면 화상의 세기를 유지한 채 지속 시간이 갱신됩니다. 병을 바꿔도 남은 화상은 지속됩니다.',
        facts:[
          ['직격 피해','0'],
          ['화상 지속',game=>fire(game).duration+'초'],
          ['초당 피해',game=>'공격력의 '+fire(game).start+'%에서 시작해 0.7초마다 '+fire(game).step+'%p 증가'],
          ['최대 피해',game=>'화상을 7초간 이어 가면 초당 공격력의 '+fire(game).max+'%']
        ]},
      {name:Dovlin.names.blast,kind:'도블린 · 폭발',unlock:switchBottle,
        description:'착지 후 0.35~0.65초 뒤 폭발해 범위 안의 적에게 2초간 취기 표식을 남깁니다. 기본 병으로 피해를 준 적마다 코인을 떨어뜨릴 수 있습니다.',
        facts:[
          ['폭발',game=>'반경 '+drink(game).blastMeters+'m · 공격력의 '+blast+'%'],
          ['코인 드롭',game=>'적 한 기당 '+Dovlin.coinChance+'% 확률로 '+drink(game).coinMin+'~'+drink(game).coinMax+'코인'],
          ['적별 코인 한도','일반 '+coinCaps.mob+' · 봉오리 '+coinCaps.bud+' · 미니보스 '+coinCaps.mini+' · 중간보스 '+coinCaps.mid+' · 층·최종 보스 '+coinCaps.boss],
          ['방별 코인 한도','일반·미니보스방 '+roomCoinCaps.normal+' · 중간보스방 '+roomCoinCaps.mid+' · 층·최종 보스방 '+roomCoinCaps.boss]
        ]},
      {name:engravedDovlin.name,kind:'수상한 도블린 · 각인',unlock:engrave,
        description:'기본 병 뒤에 무작위 병을 한 번 더 던집니다. 세 종류가 같은 확률로 나오며, 추가 황홀해는 폭발 피해와 취기 표식만 줍니다.',
        facts:[
          ['추가 투척','기본 병 투척 '+engravedDovlin.extraDelay+'초 후 · 해당 병 피해의 '+engravedDovlin.extraPercent+'%'],
          ['병 비행 속도','+'+engravedDovlin.speedBonus+'%'],
          ['감전·화상','감전 '+engravedDovlin.shockMeters+'m · 다른 적마다 +'+engravedDovlin.shockBonus+'%p / 화상 기본 증가량 '+engravedDovlin.burnIncrease+'%p · 기본 상한 '+engravedDovlin.burnMax+'%'],
          ['폭발·보상','반경 '+engravedDovlin.blastMeters+'m · 기본 황홀해 보상 '+engravedDovlin.coinMin+'~'+engravedDovlin.coinMax+'코인']
        ]}
    ],
    knight:[
      {name:'승부',kind:'데하 대체 · 액티브',unlock:hall,
        description:'현재 방에 풍요의 전당을 펼치고 명예로운 심장을 얻습니다. 전당 안에서는 같은 버튼으로 대결투를 걸 수 있습니다.',
        facts:[
          ['지속 시간','최대 '+Knight.duration+'초'],
          ['명예로운 심장','전당마다 '+Knight.capacity+'개'],
          ['재사용 대기시간',game=>'전당 종료 후 '+afterCooldown(Knight.cooldown,game)]
        ]},
      {name:'대결투',kind:'승부 · 연계기',unlock:'풍요의 전당이 열린 동안',
        description:'최대 HP가 가장 높은 공격 가능한 적을 자동으로 골라 피해를 기록합니다. 전당이 닫힐 때 기록한 피해를 한꺼번에 줍니다. 연격 중에도 이동하거나 다른 적을 공격할 수 있습니다.',
        facts:[
          ['소모',game=>Engravings.active(game??{},'honorSword')?'전당마다 첫 결투 무료 · 이후 명예로운 심장 1개':'명예로운 심장 1개'],
          ['타격 횟수',game=>(Engravings.active(game??{},'honorSword')?.beats??6)+'회'],
          ['한 타당 피해','이미 기록한 피해를 뺀 대상의 현재 HP(최소 0)의 3% + 공격력의 135%'],
          ['조기 정산','마지막 적을 기록한 피해로 처치할 수 있으면 최대 1초 뒤 정산']
        ]},
      {name:'명예로운 심장',kind:'승부 · 방어 자원',unlock:'풍요의 전당을 열 때',
        description:'대결투와 방어에 같은 심장을 씁니다. 다른 방어 효과를 적용하고도 체력 피해가 남으면 심장 하나를 자동으로 소모합니다.',
        facts:[
          ['방어량',`심장 1개당 한 번의 피해를 최대 ${points(1)} HP 방어`],
          ['보유 기간','전당 안에서 재충전되지 않으며, 전당이 닫히면 남은 심장 소멸']
        ]},
      {name:roseSword.name,kind:'명예의 검 · 각인',unlock:engrave,
        description:'풍요의 전당마다 첫 대결투를 무료로 사용합니다. 마지막 타격은 결투 상대 주변까지 휩쓸고, 기록한 피해를 전당이 닫힐 때 함께 줍니다.',
        facts:[
          ['대결투',roseSword.beats+'회 타격 · 이후 결투마다 심장 1개 소모'],
          ['마지막 타격','반경 '+formatMeters(roseSword.sweepRadius)+' 안에서 결투 상대와 장애물로 가로막히지 않은 적에게도 한 타분 기록']
        ]}
    ],
    mime:[
      {name:'감정 분출',kind:'데하 대체 · 액티브',unlock:mask,
        description:'버튼에 예고된 감정으로 공연합니다. 다음 감정은 방을 옮겨도 유지됩니다. 준비 중에는 움직일 수 없고, 공연이 끝날 때까지 일반 공격이 멈춥니다.',
        facts:[
          ['공연 시간','준비 0.75초를 포함해 최대 10초'],
          ['다음 감정','첫 공연은 기쁨·슬픔 각 50% · 이후 직전과 다른 감정이 나올 확률 70%'],
          ['재사용 대기시간',game=>'공연 종료 후 '+afterCooldown(Temper.value(game??{},'brokenMask'),game)],
          ['적 전멸','공연을 즉시 끝내고 남은 공연 시간의 절반만큼 재사용 대기시간 단축']
        ]},
      {name:'진실 혹은 거짓',kind:'감정 분출 · 패시브',unlock:'감정 분출 사용 시',
        description:'기쁨과 슬픔 모두 준비 동작부터 석고 체력을 얻습니다. 피해를 받으면 기본 HP보다 먼저 석고 체력이 줄어듭니다.',
        facts:[
          ['석고 체력',points(Mime.plasterHearts)+' HP'],
          ['지속 시간','공연 종료·중단 시 남은 석고 체력 소멸']
        ]},
      {name:Mime.titles.joy,kind:'감정 분출 · 기쁨',unlock:'다음 감정이 기쁨일 때',
        description:'준비가 끝나면 우산을 휘두르고, 이후 한 바퀴마다 한 번씩 주변 적을 칩니다. 회전 중 이동 속도가 9% 증가하며 적과의 몸통 충돌 피해를 무시합니다.',
        facts:[
          ['회전 시간','최대 9.25초'],
          ['범위·끌어당기기','반경 '+formatMeters(Mime.strikeRadius)+' 타격 · 2m 안의 적을 초당 1m씩 끌어당김'],
          ['타격 횟수','공격 속도에 따라 '+Mime.minStrikes+'~'+Mime.maxStrikes+'회'],
          ['한 타당 피해','공격력의 140% · 보스방에 보스급 적 한 기만 남으면 280%']
        ]},
      {name:Mime.titles.sorrow,kind:'감정 분출 · 슬픔',unlock:'다음 감정이 슬픔일 때',
        description:'방의 장애물이 금 간 석고상으로 바뀝니다. 준비가 끝나면 제자리에 서서 방을 세로로 가로지르는 석고벽을 좌우 입력으로 밀 수 있습니다.',
        facts:[
          ['벽 이동','좌우 최대 초당 '+formatMeters(Mime.wallSpeed)],
          ['방어','적 투사체와 돌진 차단 · 작은 적은 가운데 통로로 걸어서 통과'],
          ['추가 석고상','적을 밀어낼 경로에 최대 9개'],
          ['수동 종료','공연 시작 2초 후부터 스킬 재입력 · 재사용 대기시간 전부 적용']
        ]},
      {name:'금 간 석고상',kind:'슬픔 · 지형 효과',unlock:'혹평받는 피날레 공연 중',
        description:'석고벽이나 벽에 밀린 적이 닿으면 석고상이 한 번 깨집니다. 충돌한 적과 주변 적을 함께 타격하고, 공연이 끝나면 원래 지형이 돌아옵니다.',
        facts:[
          ['파편 범위','석고상 중심 반경 0.75m'],
          ['피해','공격력의 110% + 초당 공격 횟수 × 5'],
          ['기절','1.25초']
        ]}
    ]
  };
})();
if(typeof module!=='undefined')module.exports=ThornSkillGuideB;
