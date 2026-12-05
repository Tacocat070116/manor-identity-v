'use strict';
// Player-facing roles are tied to the attack form. The range comes from the same
// equipment preview as targeting, including forge ranks and every third swing.
const ThornRewardGuide=(()=>{
  const roles={
    dovlin:'곡사 투척 · 병 교체',
    toyShotgun:'근거리 · 산탄 집중',
    mirror:'벽 반사 · 우회 타격',prism:'분열 · 후열 타격',ember:'단일 집중 · 화상',
    coil:'다수 대상 · 연쇄 타격',crescent:'왕복 · 재타격',moon:'근접 견제 · 공전',
    lens:'세 번째 사격 · 관통',split:'분산 사격 · 집중 명중',thorn:'단발 · 공격력 증가',
    feather:'연사 · 공격 간격 단축',bloom:'직선 관통 · 후열 타격',echo:'네 번째 공격 · 주변 타격',
    field01:'직선 관통 · 지속 사격',field04:'벽면 파편 · 측면 타격',field10:'단일 대상 · 후속 타격',
    field11:'교차 공격 · 이중 타격',field16:'고립 표적 · 정지 사격',field17:'원형 파동 · 거리 보너스',
    field26:'부착 · 가시 폭발',field28:'설치 · 범위 폭발',field35:'경로 조종 · 이동 사격',
    field39:'설치 · 길목 차단',field41:'누적 · 처형',field47:'충전 · 관통',
    field49:'표적 전환 · 연결 타격',field55:'빗나감 축적 · 후속 깃털',field64:'후열 조준 · 역방향 관통',
    field66:'공격 예고 · 반격',field73:'처치 · 후속 파편',field82:'경로 기록 · 되감기',
    atk01:'근거리 · 밀쳐내기',atk02:'지점 조준 · 중심 명중',atk03:'단일 대상 · 반복 명중',
    atk04:'다수 대상 · 순차 조준',atk05:'좌우 타격 · 중심 명중',atk06:'단일 대상 · 연결 유지',
    atk07:'원거리 · 회수 타격',atk08:'설치 · 테두리 타격',atk09:'탄환 방어 · 강화 타격',
    atk10:'단일 대상 · 이동 견제',atk11:'밀쳐내기 · 벽 충돌',atk12:'회전 광선 · 전열 타격',
    atk13:'직선 타격 · 장애물 활용',atk14:'두 대상 · 끌어당기기',atk15:'연속 도약 · 착지 타격',
    atk16:'지점 공격 · 타격점 증가',atk17:'단일 대상 · 주변 베기',atk18:'표식 · 측면 재타격',
    atk19:'근접 견제 · 밀쳐내기',atk20:'단일 대상 · 지연 타격'
  };
  const combos={
    'compass:prism':'분열 · 유도 파편','split:crescent':'분산 사격 · 왕복 타격','mirror:coil':'벽 반사 · 연쇄 타격',
    'field01:field41':'지속 관통 · 처형','field26:field17':'부착 · 연쇄 파동','field39:field10':'설치 · 톱날 고정',
    'atk02:atk07':'거리 벌리기 · 낙하 타격','atk10:atk18':'측면 이동 · 추가 타격','atk05:atk12':'좌우 조준 · 중심 명중',
    'atk08:atk03':'테두리 명중 · 봉인','atk15:atk09':'탄환 방어 · 착지 강화','atk16:atk04':'지점 공격 · 경로 타격',
    'atk01:atk11':'근거리 · 벽 충돌','atk06:atk20':'연결 유지 · 추가 피해'
  };
  const meleeRoles={
    mirror:'근거리 · 벽 반동',split:'근거리 · 휘두르기 강화',moon:'근거리 · 추가 타격',
    bloom:'근거리 · 다중 타격',lens:'세 번째 휘두르기 · 사거리 증가',thorn:'근거리 · 공격력 증가',
    feather:'근거리 · 공격 간격 단축',atk07:'근거리 · 회수 타격',field01:'근거리 · 관통 타격',
    atk19:'근거리 · 밀쳐내기','field01:field41':'근접 관통 · 처형',
    'compass:prism':'근거리 · 수정 이빨','split:crescent':'근거리 · 교차 베기','mirror:coil':'벽 타격 · 방전'
  };
  const meleeTips={
    field01:'한 번 휘두를 때 정면의 적을 함께 맞힙니다. 가까운 적부터 피해를 받고 뒤쪽 적에게는 피해가 줄어듭니다.',
    'field01:field41':'정면의 여러 적에게 한 번에 포크를 꽂습니다. 뒤쪽 적의 포크에는 관통으로 줄어든 피해가 기록됩니다.',
    atk19:'정면의 적을 찌르다가, 휘두를 범위 옆쪽에 일반 적이 바짝 붙으면 우산을 펼쳐 밀어냅니다.',
    atk06:'공구함 정면에서 한 적과 연결하면 0.5초마다 피해를 주고 1.5초마다 강해집니다(최대 5단계). 적이 범위를 벗어나거나 엄폐하면 처음부터 다시 쌓습니다.',
    'atk06:atk20':'공구함 정면의 한 적에 연결을 유지하면 흡입이 강해지고, 세 번째 흡입마다 다른 공격으로 입힌 피해 일부를 더합니다.'
  };
  const tips={
    dovlin:'엄폐물 너머로 감전, 지속 화상, 밀집 폭발·코인용 술을 바꿔 던집니다. 다른 병으로 바꿔도 남은 화상은 계속됩니다.',
    toyShotgun:'가까이에서 4발을 한 적에게 모으면 공격력의 520% 피해를 줍니다. 작거나 먼 적은 탄환 사이로 빗나갈 수 있습니다. 장전 중에는 이동만 가능합니다.',
    crescent:'낫잎이 되돌아오는 경로에 적을 두면 같은 적을 두 번 벨 수 있습니다.',
    moon:'씨앗이 날아가기 전 몸 주위를 한 바퀴 돕니다. 가까이 붙은 적을 이 궤도에 걸치면 먼저 벨 수 있습니다.',
    prism:'앞의 적을 먼저 맞히면 그 자리에서 세 갈래의 수정이 2m까지 퍼져 뒤쪽 적을 노립니다.',
    lens:'세 번째 사격에 적들을 일렬로 두면 사거리가 긴 빛살로 최대 세 적을 꿰뚫습니다.',
    field35:'던진 뒤 이동 방향을 틀면 매듭의 머리도 돌아갑니다. 비켜 가던 적을 다시 겨눌 수 있습니다.',
    field64:'적을 일렬로 두면 뒤쪽의 가장 먼 적에 새가 내려앉고, 돌아오는 길에 앞줄까지 꿰뚫습니다.',
    atk13:'부술 수 있는 장애물에 삽날을 맞히면 흙을 뜹니다. 다음 공격은 흙덩이를 던져 착지점 주변을 함께 맞힙니다.',
    atk01:'일반 적을 부채가 펼쳐지는 쪽으로 밀어내, 가까이 붙은 적과 거리를 벌립니다.',
    atk06:'한 적과 연결을 유지하면 0.5초마다 피해를 주고 1.5초마다 강해집니다(최대 5단계). 적이 사거리 밖으로 나가거나 엄폐하면 처음부터 다시 쌓습니다.',
    atk07:'줄을 거둘 때 피해를 주며, 멀리서 맞힐수록 강해집니다.',
    field01:'물줄기에 적을 일렬로 세우면 0.25초마다 함께 맞습니다. 첫 적은 공격력의 75% 피해를 받고 뒤로 갈수록 약해집니다.',
    field41:'포크 피해의 70%(보스 40%)를 기록합니다. 남은 체력이 기록량보다 낮아지면 처형하고 2초간 공격 속도가 30% 오릅니다.',
    field55:'빗나갈 때마다 깃털을 최대 셋까지 모읍니다. 다음 명중 때 모은 깃털이 표적 뒤로 2m까지 날아갑니다.',
    ember:'같은 적의 불씨가 꺼지기 전에 다시 맞히면 화상이 이어져 점점 강해집니다.',
    mirror:'씨앗을 벽이나 장애물에 맞히면 최대 두 번 튕겨, 되돌아오는 길에 있는 적을 노릴 수 있습니다.',
    bloom:'적을 일렬로 세우면 씨앗이 앞의 적을 뚫고 뒤의 적까지 맞힙니다.',
    'atk06:atk20':'한 적에 빨대를 유지하면 흡입이 강해집니다. 세 번 흡입할 때마다 그동안 다른 공격으로 입힌 피해 일부가 더해집니다.'
  };
  function forAttack(id,bag,fusion,description){
    const key=fusion?fusion.a+':'+fusion.b:id;
    const role=(bag.toolbox&&meleeRoles[key])||combos[key]||roles[id];
    // Toolbox-specific effects are already defined by the equipped form.
    const tip=(bag.toolbox?meleeTips[key]:tips[key])||description;
    return {role,tip};
  }
  function rangeText(game,bag,ranks=game.smithRanks){
    const band=sequence=>{
      const lead=game.basicRangeKey(sequence,bag);
      const melee=bag.toolbox?ThornToolbox.reachFor(bag,ranks,sequence):null;
      const {ideal,max}=game.attackRange(lead,melee);
      return '자동 조준 '+ThornDungeon.formatMeters(ideal)+' · 최대 '+ThornDungeon.formatMeters(max);
    };
    const ordinary=band(1),third=bag.lens?band(3):ordinary;
    return ordinary+(third!==ordinary?' / 세 번째 공격 '+third:'');
  }
  return {forAttack,rangeText};
})();
