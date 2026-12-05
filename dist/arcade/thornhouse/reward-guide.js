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
    atk06:'공구함 정면에서 한 적과 연결하면 0.5초마다 피해를 줍니다. 다음 단계까지 1.75 / 2 / 2.25 / 2.5초가 걸리며 최대 5단계입니다. 적이 범위를 벗어나거나 엄폐하면 처음부터 다시 쌓습니다.',
    'atk06:atk20':'공구함 정면의 한 적에 연결을 유지하면 흡입이 강해지고, 세 번째 흡입마다 다른 공격으로 입힌 피해 일부를 더합니다.'
  };
  const tips={
    dovlin:'엄폐물 너머로 감전·화상·폭발 병을 바꿔 던집니다. 기본 황홀해의 폭발로 적에게 피해를 주면 코인을 얻을 수 있습니다.',
    toyShotgun:'가까이에서 4발을 한 적에게 모으면 공격력의 520% 피해를 줍니다. 작거나 먼 적은 탄환 사이로 빗나갈 수 있습니다. 장전 중에는 이동만 가능합니다.',
    crescent:'낫잎이 되돌아오는 경로에 적을 두면 같은 적을 두 번 벨 수 있습니다.',
    moon:'씨앗이 날아가기 전 몸 주위를 한 바퀴 돕니다. 가까이 붙은 적을 이 궤도에 걸치면 먼저 벨 수 있습니다.',
    prism:'앞의 적을 먼저 맞히면 그 자리에서 세 갈래의 수정이 2m까지 퍼져 뒤쪽 적을 노립니다.',
    lens:'세 번째 사격에 적들을 일렬로 두면 사거리가 긴 빛살로 최대 세 적을 꿰뚫습니다.',
    field35:'던진 뒤 이동 방향을 틀면 매듭의 머리도 돌아갑니다. 비켜 가던 적을 다시 겨눌 수 있습니다.',
    field64:'적을 일렬로 두면 뒤쪽의 가장 먼 적에 새가 내려앉고, 돌아오는 길에 앞줄까지 꿰뚫습니다.',
    atk13:'부술 수 있는 장애물에 삽날을 맞히면 흙을 뜹니다. 다음 공격은 흙덩이를 던져 착지점 주변을 함께 맞힙니다.',
    atk01:'일반 적을 부채가 펼쳐지는 쪽으로 밀어내, 가까이 붙은 적과 거리를 벌립니다.',
    atk06:'한 적과 연결을 유지하면 0.5초마다 피해를 줍니다. 다음 단계까지 1.75 / 2 / 2.25 / 2.5초가 걸리며 최대 5단계입니다. 적이 사거리 밖으로 나가거나 엄폐하면 처음부터 다시 쌓습니다.',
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
  // Baseline contact coefficients are shared with the codex. Reward summaries below
  // apply the proposed inventory and forge ranks without changing the live run.
  const hits={
    seed:'씨앗 한 발 100%',split:'1개 장착 시 67% × 2발 · 2개 장착 시 56% × 3발',
    mirror:'직격 100% · 반사 후 100%',prism:'직격 100% · 파편 한 개당 32%',ember:'직격 100% · 기본 화상 3초 합계 120%',
    coil:'직격 100% · 전류 34%',crescent:'가는 길 100% · 돌아오는 길 72%',moon:'공전 48% · 발사 100%',
    lens:'일반 사격 100% · 세 번째 사격 135%',echo:'직격 100% · 네 번째 공격 명중 시 주변 적에게 명중 피해의 55%',
    thorn:'증가한 공격력의 100%',feather:'한 발 100%',bloom:'관통한 적마다 100%',
    field01:'0.25초당 첫 적 75% · 두 번째 63.75% · 여섯 번째부터 18.75%',
    field04:'직격 100% · 벽면 파편 한 개당 52%',field10:'첫 타격 55% · 후속 25.85% × 3회',
    field11:'첫 칼날 100% · 같은 적에게 두 번째 칼날 55%',field16:'일반 100% · 정지 상태에서 고립된 적 155%',
    field17:'거리 비례 72~144%',field26:'부착 53% · 가시 폭발 63.6% 또는 고립 표적 추가타 50.35%',
    field28:'폭발 118%',field35:'매듭 100%',field39:'적 한 기당 81%',field41:'포크 직격 100% · 실제 포크 피해 기록률 일반 70%, 보스 40%',
    field47:'즉시 타격 80% · 완충 148%',field49:'직격 100% · 먹점 사이 58%',field55:'직격 100% · 모은 깃털 한 개당 36%',
    field64:'관통한 적마다 100%',field66:'일반 섬광 78% · 반격 섬광 168%',field73:'직격 100% · 잎맥 한 갈래당 45%',
    field82:'직격 100% · 되감기 45%',
    atk01:'부채살 100%',atk02:'바깥 100% · 중심 140%',atk03:'일반 100% · 봉인 완성 145%',
    atk04:'첫 진주 100% · 두 번째와 세 번째 각 45%',atk05:'끝 76% · 중앙 최대 130%',
    atk06:ThornAttackExpansion.sipInterval+'초당 '+ThornAttackExpansion.sipDamageText,
    atk07:'회수 거리 비례 69~131%',atk08:'테두리 100%',atk09:'일반 100% · 탄환 흡수 후 135%',
    atk10:'꽂기 78% · 뽑기 42.12%',atk11:'직격 100% · 벽 충돌 추가 최대 35%',
    atk12:'빛줄기 100%',atk13:'삽날 100% · 흙덩이 122%',atk14:'적 한 기당 84%',
    atk15:'첫 착지 85% · 두 번째 94% · 마지막 110%',atk16:'타격점 100%',
    atk17:'고립 표적 116% · 이웃이 있을 때 축 65%, 반원 82%',atk18:'일반 100% · 측면 재명중 160%',
    atk19:'찌르기 100% · 펼치기 81%',atk20:'집기 59% · 닫기 42.48% + 그동안 잃은 체력(추가분은 공격력의 60%까지)'
  };
  const fusionHits={
    'compass:prism':hits.prism,'split:crescent':'가는 길 두 발 합계 134% · 돌아오는 길은 각 발 피해의 72%',
    'mirror:coil':'직격 100% · 반사면에서 전류 42%','field01:field41':hits.field01,
    'field26:field17':'부착 77% · 파동 85%','field39:field10':'접촉 63.18% · 후속 약 29.69% × 3회',
    'atk02:atk07':'낙하 74~140%','atk10:atk18':'꽂기 78% · 측면에서 뽑기 67.86%',
    'atk05:atk12':'빛줄기 68~134%','atk08:atk03':'테두리 100% · 봉인 55%',
    'atk15:atk09':hits.atk15+' · 탄환 흡수 시 해당 착지 피해 ×1.35',
    'atk16:atk04':'첫 눈 100% · 구르는 진주 100%','atk01:atk11':hits.atk11,
    'atk06:atk20':hits.atk06+' · 세 번째 타격에 최대 60% 추가'
  };
  const summaryRoles={
    seed:'단일 적 · 기본 공격',toyShotgun:'근거리 · 전탄 명중',split:'근거리 · 집중 명중',
    thorn:'단일 적 · 한 발 강화',feather:'단일 적 · 지속 공격',bloom:'다수 적 · 직선 관통',
    mirror:'엄폐 지형 · 벽 반사',prism:'다수 적 · 후열 타격',ember:'단일 적 · 지속 화상',
    coil:'인접한 적 · 연쇄 타격',crescent:'왕복 경로 · 두 번 타격',moon:'근접한 적 · 공전 타격',
    lens:'일렬의 적 · 주기적 관통',echo:'밀집한 적 · 주기적 폭발',
    field01:'일렬의 적 · 지속 관통',field04:'엄폐 지형 · 측면 파편',field10:'단일 적 · 연속 타격',
    field11:'교차 지점 · 두 날 명중',field16:'고립한 적 · 정지 공격',field17:'먼 적 · 파동 테두리',
    field26:'밀집한 적 · 부착 폭발',field28:'길목 · 설치 폭발',field35:'이동 전투 · 경로 조종',
    field39:'길목 · 다수 적 차단',field41:'단일 적 · 누적 처형',field47:'거리 확보 · 충전 관통',
    field49:'표적 전환 · 사이의 적 타격',field55:'이동 전투 · 빗나감 보완',field64:'일렬의 적 · 후열 관통',
    field66:'공격 준비 중인 적 · 반격',field73:'다수 약체 · 처치 파편',field82:'지난 공격 경로 · 재타격',
    atk01:'근접한 일반 적 · 밀쳐내기',atk02:'정지한 적 · 중심 명중',atk03:'느린 적 · 반복 명중',
    atk04:'다수 적 · 세 표적 조준',atk05:'중앙의 적 · 진자 명중',atk06:'단일 적 · 연결 유지',
    atk07:'먼 적 · 회수 타격',atk08:'길목 · 테두리 유도',atk09:'탄환이 많은 전투 · 흡수',
    atk10:'이동하는 적 · 추가 타격',atk11:'벽 근처 일반 적 · 충돌',atk12:'펼쳐진 적 · 전열 훑기',
    atk13:'부술 장애물 · 범위 공격',atk14:'두 일반 적 · 끌어모으기',atk15:'전방의 적 · 연속 착지',
    atk16:'다수 적 · 타격점 확대',atk17:'고립·인접한 적 · 적응 공격',atk18:'측면 이동 · 재명중',
    atk19:'옆뒤의 일반 적 · 밀쳐내기',atk20:'집중 공격 · 지연 추가타'
  };
  const number=value=>Number(value.toFixed(2));
  const percent=value=>number(value)+'%';
  function attackSummary(game,id,bag,fusion,ranks=game.smithRanks){
    const key=fusion?fusion.a+':'+fusion.b:id;
    if(!hits[id]&&id!=='toyShotgun'&&!fusionHits[key])return null;
    const stats={inventory:bag,smithRanks:ranks||{}},melee=!!bag.toolbox;
    const core=id=>ThornCoreTempering.value(stats,id);
    const rank=id=>ThornCoreTempering.rank(stats,id);
    const scale=id=>ThornFieldTempering.ratio(stats,id);
    const damage=(id,base=100)=>percent(base*scale(id));
    const meters=ThornDungeon.formatMeters;
    const splitCount=bag.split||0,splitTotal=100+core('split')*splitCount;
    const pierce=(bag.bloom||0)+rank('bloom');
    const field=ThornFieldRelics.rules[id];
    const flight=weapon=>number(ThornFieldRelics.rules[weapon].duration*(melee?.79:1));
    const radius=value=>meters(value);
    const mainReach=game.attackRange(fusion?.lead||id,melee?ThornToolbox.reachFor(bag,ranks||{},1):null).max;
    const hit=label=>label+' (공격력 비례).';
    const fork='포크 적중 뒤 받는 피해 +10%, 이동 속도 −5%. 실제 포크 피해의 '+percent(70*scale('field41'))+
      '(보스 '+percent(40*scale('field41'))+')를 기록해 남은 체력이 기록량 미만이면 처형; 처형 시 2초간 공격 속도 +30%.';
    const siphon=()=>{
      const stages=ThornAttackExpansion.sipDamageText.match(/[\d.]+/g).map(value=>percent(Number(value)*scale('atk06'))).join(' → ');
      return '한 적과 연결해 '+ThornAttackExpansion.sipInterval+'초마다 '+hit(stages)+
        ' 2~5단계까지 각각 1.75 / 2 / 2.25 / 2.5초. 공격 중단·엄폐·사거리 이탈 시 초기화.';
    };
    let ability='',cadence='일반 공격 주기(기본 0.46초, 공격 속도 적용)';
    if(id==='toyShotgun'){
      const color=ThornShotgun.colors[game.shotgunColor]||{};
      ability='산탄 4발, 탄환당 공격력의 130%(전탄 520%). 탄환 사이 '+(color.angle??11.25)+'°. '+
        ThornShotgun.capacity(game)+'회 사격 후 '+(color.reload??2)+'초 장전; 장전 중 이동만 가능.';
      cadence='초당 '+ThornShotgun.rate(game)+'회 고정 · 공격 속도 미적용';
    }else if(key==='compass:prism'){
      ability='직격 100%, '+(melee?'다른 적 최대 셋을 긁는 수정 이빨':'뒤로 갈라져 적을 추적하는 파편 3개')+
        ' 각각 '+percent(core('prism'))+' (공격력 비례). '+ThornGrafts.describe(ThornGame.RELICS,bag,'compass',rank('compass'));
    }else if(key==='split:crescent'){
      ability=melee?'교차 휘두르기 '+percent(splitTotal)+', 0.19초 뒤 되감기 '+percent(splitTotal*core('crescent')/100)+' (공격력 비례).':
        (splitCount+1)+'발의 낫잎이 왕복. 나갈 때 한 발 '+percent(splitTotal/(splitCount+1))+
        ', 돌아올 때 '+percent(splitTotal/(splitCount+1)*core('crescent')/100)+' (공격력 비례).';
    }else if(key==='mirror:coil'){
      const arcReach=melee?ThornToolbox.reachFor(bag,ranks||{},1)*core('mirror')/100:78*core('mirror')/100;
      ability='직격 100%. 공격마다 처음 닿은 벽·장애물에서 '+radius(arcReach)+' 안의 적 한 기에 전류 '+percent(core('coil'))+
        ' (공격력 비례). '+(melee?'정면 70°에서 시전자와 반사면 모두에게 보이는 적을 타격.':'씨앗은 최대 2회 반사.');
    }else if(key==='field01:field41'){
      ability=(melee?'정면 휘두르기':'직선 관통')+': 첫 적 공격력의 '+damage('field01',75)+', 뒤로 갈수록 피해 15%씩 감소(최대 75% 감소). '+fork;
      if(!melee)cadence='0.25초마다 고정 타격 · 공격 속도 미적용';
    }else if(key==='field26:field17'){
      ability='부착 '+damage('field26',77)+'; 3초간 붙은 적이 피해를 받으면 주변에 파동 '+damage('field17',85)+
        ' (공격력 비례). 파동 반경 '+radius(melee?27:56)+' · 모든 열매가 재발동 대기 1.5초 공유.';
    }else if(key==='field39:field10'){
      ability='0.18초에 톱줄 설치, 접촉 대기 최대 1.2초. 첫 접촉 '+damage('field39',63.18)+
        ', 이후 0.2초마다 '+damage('field10',29.6946)+' × 최대 3회 (공격력 비례). 줄 이탈 시 후속타 중단.';
    }else if(key==='atk02:atk07'){
      ability=flight('atk02')+'초 뒤 반경 '+radius(melee?10:19)+'에 낙하. 낙하 순간 거리가 멀수록 공격력의 '+
        damage('atk02',74)+'~'+damage('atk02',74+100*scale('atk07'))+' 피해.';
    }else if(key==='atk10:atk18'){
      ability='꽂기 '+damage('atk10',78)+'. 1.2초 안에 적이 꽂힌 방향의 옆으로 '+radius(10)+' 이상 이동하면 '+
        damage('atk18',67.86)+' 추가 (공격력 비례).';
    }else if(key==='atk05:atk12'){
      ability='빛줄기가 좌우로 훑어 적마다 한 번 타격. 양 끝 '+damage('atk12',68)+'~중앙 '+
        damage('atk12',68+100*scale('atk05'))+' (공격력 비례). 앞의 적이 뒤의 적을 가림.';
    }else if(key==='atk08:atk03'){
      ability='반경 '+radius(melee?10:19)+' 육각 틀이 1초간 시전자 쪽으로 초당 0.4m 이동. 테두리 '+damage('atk08')+
        ', 맞은 적이 유지 중 중심으로 들어오면 '+damage('atk03',55)+' 추가 (공격력 비례).';
    }else if(key==='atk15:atk09'){
      ability='착지 3회 '+[85,94,110].map(value=>damage('atk15',value)).join(' / ')+' (공격력 비례), 반경 '+radius(melee?5:10)+
        '. 일반 탄환 1발 흡수 시 다음 착지 피해 ×'+number(1+.35*scale('atk09'))+', 반경 2배. 마지막은 전방의 가장 튼튼한 적 조준; 한 적은 한 번 타격.';
    }else if(key==='atk16:atk04'){
      ability='주사위 눈 1→6 순환. 첫 눈 '+damage('atk16')+', 눈 사이를 구르는 진주 '+damage('atk04')+
        ' (공격력 비례). 진주는 눈 사이를 0.1초에 이동하며, 한 적은 한 번만 타격.';
    }else if(key==='atk01:atk11'){
      ability='부채살 '+damage('atk01')+' (공격력 비례). 일반 적을 옆으로 최대 '+radius(18)+
        ' 밀며, 벽·장애물에 막힌 비율만큼 최대 '+damage('atk11',35)+' 추가 충돌 피해.';
    }else if(key==='atk06:atk20'){
      ability=siphon()+' 세 번째 흡입마다 다른 공격으로 잃은 체력을 추가(공격력의 '+damage('atk20',60)+' 한도).';
      cadence=ThornAttackExpansion.sipInterval+'초마다 고정 흡입 · 공격 속도 미적용';
    }else if(field){
      const d=base=>damage(id,base),raw=base=>hit(d(base));
      const actions={
        field01:(melee?'정면 타격으로 첫 적 ':'직선 물줄기로 첫 적 ')+d(75)+', 둘째 '+d(63.75)+', 여섯째부터 '+d(18.75)+
          ' (공격력 비례). 뒤쪽 적마다 피해 15%씩 감소, 최대 75% 감소.',
        field04:'직격 '+d(100)+'. 벽·장애물 충돌 시 양쪽 면을 따라 파편 각 '+d(52)+' (공격력 비례), 파편은 각각 최대 2m.',
        field10:'첫 적에 톱날을 박아 '+d(55)+', 이후 0.2초마다 '+d(25.85)+' × 3회 (공격력 비례).',
        field11:'두 칼날이 교차. 첫 날 '+d(100)+', 같은 적에게 둘째 날 '+d(55)+' (공격력 비례).',
        field16:'X자 절개 '+d(100)+'. 정지해서 공격하고 표적 '+radius(52)+' 안에 다른 적이 없으면 '+raw(155),
        field17:'0.12초 준비 뒤 원형 파동의 테두리로 적마다 한 번 타격. 거리 비례 '+d(72)+'~'+raw(144),
        field26:'첫 적에 부착 '+d(53)+'. 다른 적이 '+radius(melee?22:37)+' 안에 오면 반경 2m 가시 폭발 '+d(63.6)+
          '; 없으면 1초 뒤 부착 대상에 '+d(50.35)+' 추가 (공격력 비례).',
        field28:'전방 최대 '+radius(Math.min(mainReach,(melee?mainReach:ThornFieldRelics.rules.field28.reach)*.53))+
          '에 석류를 설치해 최대 2초 대기. 0.12초 뒤부터 '+radius(melee?19:34)+' 안의 적을 감지하면 반경 2m 폭발 '+raw(118),
        field35:'매듭 '+d(100)+' (공격력 비례). 이동 방향으로 비행 경로를 조종하고, 정지하면 마지막 방향 유지.',
        field39:'0.18초에 실 설치, 설치 시작부터 1.2초 유지. 닿은 적마다 한 번 '+d(81)+' (공격력 비례). 첫 장애물에서 멈춤.',
        field41:'직격 100% (공격력 비례). '+fork,
        field47:'0.55초 충전 후 관통 '+d(148)+'. 충전 중 '+radius(melee?15:29)+' 안에 적이 접근하면 즉시 '+raw(80),
        field49:'첫 적을 맞혀 '+d(100)+' 피해와 먹점. 다음 공격이 다른 적을 맞히면 두 먹점 사이 적에게 '+raw(58),
        field55:'직격 '+d(100)+'. 빗나갈 때마다 깃털 1개, 최대 3개 저장. 다음 명중 시 표적 뒤로 각각 '+d(36)+
          ' (공격력 비례) 피해의 깃털 발사, 파편 최대 2m.',
        field64:'조준선의 가장 먼 적에서 되돌아오며 앞줄까지 관통. 적마다 '+raw(100),
        field66:'공격 준비 중인 적의 공격 직전에 '+d(168)+' 반격. 해당 적이 없으면 일반 섬광 '+raw(78),
        field73:'은빛 잎 '+d(100)+'. 처치 시 명중 지점에서 파편 3갈래, 각각 '+d(45)+' (공격력 비례), 최대 2m.',
        field82:'직격 '+d(100)+'. 다음 공격 0.16초 뒤 지난 공격 경로를 역방향으로 되감아 '+raw(45),
        atk01:'부채살 '+d(100)+' (공격력 비례). 일반 적을 부채가 열리는 쪽으로 '+radius(9)+' 밀어냄.',
        atk02:flight('atk02')+'초 뒤 반경 '+radius(melee?10:19)+'에 낙하. 바깥 '+d(100)+', 중심 '+radius(7)+' 안은 '+raw(140),
        atk03:'첫 적 '+d(100)+'. 2초 안에 같은 적이 원래 위치에서 '+radius(9)+' 이내에 있을 때 다시 명중하면 '+raw(145),
        atk04:'0.16초 간격으로 서로 다른 적 최대 3기 조준. 첫 진주 '+d(100)+', 둘째·셋째 각 '+raw(45),
        atk05:'진자가 좌우로 한 번 흔들려 타격. 양 끝 '+d(76)+'~중앙 '+d(130)+' (공격력 비례). 다음 공격은 반대 방향.',
        atk06:siphon(),
        atk07:'줄을 펼친 뒤 회수할 때만 타격. 맞은 적과 발사 지점의 거리에 비례해 '+d(69)+'~'+raw(131),
        atk08:'반경 '+radius(melee?10:19)+'의 빈 육각 틀이 1초간 시전자 쪽으로 초당 0.4m 이동. 테두리에 닿은 적마다 한 번 '+raw(100),
        atk09:'회전 편자 '+d(100)+'. 비행 중 일반 탄환 1발을 지우면 이번 편자 피해 '+raw(135),
        atk10:'첫 적에 핀을 꽂아 '+d(78)+'. 1.2초 안에 적이 꽂힌 자리에서 '+radius(10)+' 이상 이동하면 '+d(42.12)+' 추가 (공격력 비례).',
        atk11:'직격 '+d(100)+'. 일반 적을 최대 '+radius(18)+' 밀며, 벽·장애물에 막힌 비율만큼 최대 '+d(35)+' 추가 (공격력 비례).',
        atk12:'좁은 빛줄기로 좌우를 훑어 적마다 한 번 '+d(100)+' (공격력 비례). 앞의 적이 뒤의 적을 가림.',
        atk13:'삽날 '+d(100)+'. 부술 장애물을 맞히면 다음 공격이 '+flight('atk13')+'초 뒤 착지하는 흙덩이로 변경: 반경 '+radius(melee?10:26)+'에 '+raw(122),
        atk14:'추 2개, 적마다 '+d(84)+' (공격력 비례). 서로 다른 적 둘을 맞히면 각자 최대 '+radius(14)+' 끌어모음; 보스는 이동하지 않음.',
        atk15:'반경 '+radius(melee?5:10)+'에 3회 착지: '+[85,94,110].map(d).join(' / ')+
          ' (공격력 비례). 마지막 도약은 전방에서 체력이 가장 많은 적 조준; 한 적은 한 번 타격.',
        atk16:flight('atk16')+'초 뒤 주사위 눈 1→6 순환으로 타격점 생성. 눈마다 반경 '+radius(3)+', 한 적에게 '+d(100)+' (공격력 비례)를 한 번 타격.',
        atk17:radius(melee?26:66)+' 안에 이웃 적이 없으면 '+d(116)+'. 있으면 축 '+d(65)+', 이웃까지 반원 베기 '+raw(82),
        atk18:'첫 적 '+d(100)+'. 3초 안에 같은 적을 60° 이상 다른 방향에서 다시 맞히면 '+raw(160),
        atk19:'정면 찌르기 '+d(100)+'. '+(melee?'정면 타격 범위 가장자리 ':'옆뒤 ')+radius(melee?25:39)+' 안에 일반 적이 있으면 최대 '+radius(Math.min(mainReach,51))+
          '까지 펼쳐 '+d(81)+' 피해와 '+radius(12)+' 밀쳐내기 (공격력 비례).',
        atk20:'집기 '+d(59)+', 0.6초 뒤 닫기 '+d(42.48)+' (공격력 비례). 집힌 동안 다른 타격으로 잃은 체력을 추가, 공격력의 '+d(60)+' 한도.'
      };
      ability=actions[id];
      if(id==='atk06')cadence=ThornAttackExpansion.sipInterval+'초마다 고정 흡입 · 공격 속도 미적용';
      if(id==='field01'&&!melee)cadence='0.25초마다 고정 타격 · 공격 속도 미적용';
    }else{
      const primary=melee?'휘두르기':'직격';
      const actions={
        seed:primary+' 100% (공격력 비례).',
        split:melee?'한 번 휘둘러 '+percent(splitTotal)+' (공격력 비례).':
          (splitCount+1)+'발을 분산 발사. 한 발 '+percent(splitTotal/(splitCount+1))+', 전탄 '+percent(splitTotal)+' (공격력 비례).',
        thorn:'유물이 더하는 공격력 +'+number(core('thorn'))+'. '+primary+' 100% (증가한 공격력 비례).',
        feather:'한 발 100% (공격력 비례). 공격 간격 −'+percent(100*(1-(1-core('feather')/100)**(bag.feather||1)))+
          ' ('+(bag.feather||1)+'개, 개당 −'+percent(core('feather'))+' 곱연산).',
        bloom:'적마다 100% (공격력 비례). '+(melee?'휘두르기 사거리 증가, 최대 '+(2+pierce)+'기 타격.':'최대 '+(1+pierce)+'기 직선 관통.'),
        mirror:melee?'휘두르기 100%. 벽·장애물을 치면 0.11초 뒤 '+percent(core('mirror'))+'로 한 번 되받아치기 (공격력 비례).':
          '직격 100%. 벽·장애물에서 최대 2회 반사, 첫 반사 뒤 '+percent(core('mirror'))+' (공격력 비례).',
        prism:primary+' 100%. '+(melee?'명중 지점 2m 안의 다른 적 최대 셋에게 수정 이빨 각각 ':'첫 명중 뒤 후방으로 최대 2m 파편 3개, 각각 ')+percent(core('prism'))+' (공격력 비례).',
        ember:primary+' 100%, 처음 맞힌 적 한 기에 '+ThornPassives.burnDuration(stats,3)+'초 화상. 0.5초마다 기본 '+percent(ThornPassives.burnDamage(stats,core('ember')/6))+
          ' (공격력 비례). 화상 유지 1.5초마다 +20%(최대 +60%); 재명중 시 갱신, 둘 이상 화상 시 피해 −25%.',
        coil:primary+' 100%, 가까운 다른 적 한 기에 전류 '+percent(core('coil'))+' (공격력 비례). '+
          (melee?'전류도 휘두르기 범위 내.':'전류 탐색 반경 '+radius(78)+'; 발사 지점 최대 사거리 안에서 연쇄.'),
        crescent:melee?'휘두르기 100%, 0.19초 뒤 같은 범위에 '+percent(core('crescent'))+' (공격력 비례)로 재타격.':
          '가는 길 100%, 돌아오는 길 '+percent(core('crescent'))+' (공격력 비례). 왕복 경로에서 같은 적을 두 번 타격.',
        moon:melee?'휘두르기 100%, 정면 '+radius(24)+' 안에 '+percent(core('moon'))+' 추가 (공격력 비례).':
          '반경 '+radius(27)+'에서 0.78초간 한 바퀴 공전 '+percent(core('moon'))+', 이후 발사 100% (공격력 비례).',
        lens:primary+' 100%, 세 번째 공격은 '+percent(100+core('lens'))+' (공격력 비례). '+
          (melee?'세 번째 휘두르기 사거리 증가.':'세 번째 빛살은 최대 3기 관통.'),
        echo:primary+' 공격력의 100%. 네 번째 공격이 명중하면 명중 지점 2m 안의 다른 적 최대 셋에 명중 피해의 '+percent(core('echo'))+'.'
      };
      ability=actions[id];
    }
    if(!ability)return null;
    let role=combos[key]||summaryRoles[id]||roles[id];
    if(melee)role=meleeRoles[key]||role;
    const form=melee&&id!=='toyShotgun'?'공구함 정면 70° · ':'';
    return {role,summary:[ability,form+cadence,'기본 공격 사거리: '+rangeText(game,bag,ranks)].join('\n')};
  }
  return {forAttack,rangeText,attackSummary,hits,fusionHits};
})();
