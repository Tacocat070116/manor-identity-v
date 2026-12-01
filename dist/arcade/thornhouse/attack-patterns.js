'use strict';
const ThornPatterns=(()=>{
  const ice='#a5dcff',violet='#c5a8ff',aqua='#82e4dc',gold='#f2d690';
  const pearl='#e8e5ff',fern='#a9e0a5',lilac='#d6b9ee',blue='#a0baff';

  function attack(name,description,shape,accent,glyph,color,reach,width,duration){
    return {name,description,shape,accent,glyph,color,reach,width,duration};
  }
  return {
    field01:attack('누군가의 수도꼭지','조준한 방향으로 물줄기를 계속 뿜습니다. 물줄기에 닿은 적에게 0.25초마다 피해를 줍니다. 첫 적은 온전한 피해를 받고, 뒤쪽 적은 관통 순서에 따라 피해가 15%씩 줄어 최대 75%까지 감소합니다.',
      'beam','thread','drop',ice,520,4,.24),
    field04:attack('물결 유리','물결치는 유리 조각이 벽이나 장애물에 부딪히면 깨집니다. 깨진 면을 따라 파편이 양쪽으로 날아가 엄폐물 옆을 노립니다.',
      'wave','ripple','drop',aqua,205,5,.65),
    field10:attack('생울타리 톱','톱날이 처음 맞은 적에게 걸립니다. 그 자리에 박힌 채 0.2초마다 세 번 더 갈아내므로 튼튼한 적에게 유리합니다.',
      'saw','ripple','gear',fern,192,7,.65),
    field11:attack('빗날 가위','두 빗날이 벌어졌다가 안으로 닫힙니다. 교차점에서 양날을 모두 맞히면 두 번째 날이 55%의 추가 피해를 줍니다.',
      'scissors','pinch','blade',ice,150,5,.43),
    field16:attack('외과용 칼날','X자로 절개합니다. 움직이지 않고 던지면 주변에 다른 적이 없는 표적의 절개 피해가 55% 증가합니다.',
      'cross','pinch','blade',pearl,170,3,.36),
    field17:attack('문지기 방울','원형 종소리가 발밑에서 한 번 퍼집니다. 바깥 가장자리에서는 가까운 곳의 두 배까지 피해를 줍니다.',
      'ring','ripple','loop',gold,148,6,.63),
    field26:attack('점박이 도꼬마리','첫 적의 몸에 열매를 붙입니다. 다른 적이 가까이 오면 둘 사이로 가시가 터지며, 홀로 남으면 1초 뒤 붙은 적만 찌릅니다.',
      'fork','echo','tooth',lilac,169,8,.62),
    field28:attack('유리 석류','겨눈 방향에 유리 석류를 심습니다. 최대 2초 동안 기다렸다가 근처에 적이 오면 한 번 터져 주변을 휩씁니다.',
      'mine','pinch','shard',ice,181,6,.59),
    field35:attack('녹색 구두끈','던진 매듭은 날아가는 동안 캐릭터의 이동 방향을 따라 휘어집니다. 발걸음으로 매듭을 몰아 비껴간 적을 노릴 수 있습니다.',
      'zigzag','split','loop',fern,183,5,.57),
    field39:attack('숯빛 실타래','조준선에 실을 팽팽하게 겁니다. 실은 1.2초간 남아 처음 닿는 적을 각각 한 번 베며, 첫 장애물에서 끊깁니다.',
      'whip','orbit','loop',violet,157,6,.75),
    field41:attack('녹슨 포크','적에게 포크를 던져 꽂습니다. 포크가 꽂힌 적은 받는 피해가 10% 증가하고 이동 속도가 5% 감소합니다. 남은 체력이 꽂힌 포크의 피해량 합보다 낮아지면 포크를 뽑아 처형합니다. 처형 시 2초간 공격 속도가 50% 증가합니다.',
      'fork','pinch','fork',gold,238,5,.48),
    field47:attack('금고 태엽키','발사 지점에서 0.55초 동안 태엽을 감습니다. 가까이 온 적이 있으면 즉시 짧게 후려칩니다. 끝까지 감으면 강한 관통 송곳이 튀어나갑니다.',
      'lance','spiral','gear',gold,195,5,.32),
    field49:attack('까치 깃펜','처음 맞힌 자리에 먹점을 찍습니다. 다음 깃펜이 다른 적을 맞히면 앞선 먹점부터 한 획을 그어 사이에 선 적을 벱니다.',
      'zigzag','ripple','feather',blue,180,4,.57),
    field55:attack('왕관 깃털','왕관 모양으로 깃털을 날립니다. 빗나간 공격마다 깃털을 하나씩 세 개까지 모으고, 다음 명중 때 모은 깃털을 표적 너머로 쏩니다.',
      'fountain','echo','feather',gold,210,6,.62),
    field64:attack('유리 물총새','조준선 뒤쪽의 가장 먼 적에게 유리새가 먼저 내려앉습니다. 그곳에서 되돌아오며 뒤부터 앞 순서로 적들을 꿰뚫습니다.',
      'lance','pinch','shard',aqua,247,4,.36),
    field66:attack('유리 반딧불','겨눈 쪽에서 공격을 준비하는 적 한 기를 비춥니다. 그 적이 공격을 내기 직전 강한 섬광으로 되받아칩니다. 준비 중인 적이 없으면 가까운 표적에 약한 빛을 냅니다.',
      'lance','echo','star',fern,193,5,.28),
    field73:attack('은백양 잎','은빛 잎이 활처럼 휘어 돌아옵니다. 잎이 적을 쓰러뜨리면 그 자리에 남은 잎맥 세 갈래가 적 무리 속으로 날아갑니다.',
      'sickle','return','leaf',pearl,156,6,.65),
    field82:attack('거꾸로 흐르는 모래시계','두 모래줄기를 쏩니다. 다음 공격 때는 직전에 이 모래를 쏘았던 위치와 방향에서도 모래줄기가 45% 위력으로 다시 흘러갑니다.',
      'hourglass','return','drop',blue,211,5,.72)
  };
})();
if(typeof module!=='undefined')module.exports=ThornPatterns;
