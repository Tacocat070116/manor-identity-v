'use strict';
// Selection text shares the live catalogs with combat. Longer rules remain
// available to the inventory without hiding conditions or shared caps.
const ThornSupportTooltips=(()=>{
  const {points:healthPoints}=ThornHealth;
  const situations={
    opening:'전투 초반',long:'장기 교전',healthy:'고체력 유지',injured:'체력 손실 후',
    low:'저체력 위기',moving:'이동 전투',still:'정지 전투',cast:'기술 후 연계',
    hit:'피격 직후',kill:'처치 연계',calm:'무피해 유지',elite:'보스전',many:'다수 적',
    duel:'단일 적',close:'근접 교전',far:'원거리 유지',ready:'기술 비축',cooling:'기술 대기 중',
    projectile:'탄막 방어',contact:'접촉 방어',hazard:'장판·폭발 방어'
  };
  const purposes={
    attack:'화력 강화',haste:'연속 공격',move:'기동력',recharge:'기술 순환',slow:'접근 억제',
    invul:'연속 피격 방지',boss:'보스 타격',finish:'마무리',opener:'선제 타격',
    guard:'피해 경감',heal:'체력 회복'
  };
  const specialRoles={
    burn:'화상 강화·지속전',castPulse:'기술 발동·주변 타격',deathPulse:'다수 적·처치 폭발',counter:'피격 후·주변 반격',
    castWard:'기술 발동·피해 방어',snare:'기술 발동·접근 억제',clearHeal:'전투 사이·체력 회복',
    killHeal:'다수 적·처치 회복',killRefund:'다수 적·기술 순환',clearRefund:'전투 사이·기술 순환',
    coin:'장기 탐사·코인 수급',revive:'치명 피해·부활'
  };
  const fusionRoles={
    'utility28:utility29':'전투 초반·돌파와 선제 공격',
    'utility30:utility31':'무피해 유지·기술 순환',
    'utility32:utility33':'단일 적·피격 후 탈출',
    'utility35:utility43':'다수 적·보스전',
    'utility01:utility08':'고체력 유지·근접 마무리',
    'utility21:utility22':'정지 공격·접근 억제',
    'utility15:utility38':'처치 연계·장기 탐사',
    'utility03:utility36':'장기 탐사·기술 순환',
    'utility06:utility24':'이동 전투·기술 순환',
    'survival10:survival30':'다수 적·이동 방어',
    'survival09:survival31':'정지 회복·장기 탐사',
    'survival02:survival19':'저체력·회복과 탈출',
    'survival04:survival48':'장판·폭발 방어',
    'survival05:survival16':'기술 발동·피해 방어',
    'survival08:survival45':'보스전·접촉 방어',
    'survival13:survival24':'전투 초반·거리 확보',
    'survival36:survival42':'이동 회복·거리 유지'
  };
  const bookRoles={
    bookFork:'다수 적·추가 갈래',bookEcho:'단일 적·후속 타격',bookReturn:'왕복 경로·재타격',
    bookFuse:'밀집한 적·지연 폭발',bookChain:'인접한 적·연쇄 타격',
    bookMark:'단일 적·집중 공격',bookFrost:'단일 적·접근 억제'
  };
  const itemRoles={
    junk01:'상시 화력 강화',junk02:'거리 유지·기동력',junk03:'연속 공격',
    junk04:'보스전·화력 강화',junk05:'기술 순환',junk06:'낮은 적 체력·마무리',
    food01:'최대 체력 확보',food02:'전투 사이·체력 회복',food03:'연속 피격 방지',
    food04:'상시 화력 강화',food05:'낮은 적 체력·마무리',food06:'연속 공격',
    food07:'거리 유지·기동력',food08:'기술 순환',food09:'저체력·화력 강화',
    food10:'보스전·화력 강화',pendant01:'장기 탐사·연속 공격',
    pendant02:'선제 타격·마무리',pendant03:'전투 사이·체력 회복',
    pendant04:'접근 억제·보스 타격',pendant05:'전투마다·첫 피격 방어',
    pendant06:'기술 후·기동 사격',pendant07:'전투 사이·기술 순환',
    pendant08:'음식 수집·화력과 기동력',pendant09:'연속 피격 방지·저체력 탈출',
    pendant10:'보스전·성장'
  };
  const num=n=>Number(Number(n).toFixed(3));
  const rankOf=(ranks,id)=>Math.max(0,Math.min(3,ranks?.[id]||0));

  function compact(text){
    return text
      .replace(/^두 재료의 효과를 유지합니다\.\s*/,'')
      .replace(/ 같은 종류의 전투 보너스는 합계 ([\d.]+)(%|초)까지 적용됩니다\./g,' (같은 전투 보너스 합계 상한 $1$2).')
      .replace(' 조건을 만족한 시간만 세며 방 이동·체력 완충 시 진척을 비웁니다.',' 조건 충족 시간만 누적.')
      .replace(` 주기 회복 유물 전체에서 6초당 최대 ${healthPoints(0.25)} HP입니다.`,` 주기 회복 유물 공통 상한 6초당 ${healthPoints(0.25)} HP.`)
      .replace(' 한 피격당 한 유물만 적용되며 피해 경감 유물은 3초의 공통 대기시간을 가집니다.',' 피격당 1개 적용·경감 유물 공통 대기 3초.')
      .replace(` 한 방에서 방 클리어 회복은 최대 ${healthPoints(0.5)} HP입니다.`,` 방 클리어 회복 유물 합계 상한 방당 ${healthPoints(0.5)} HP.`)
      .replace(` 한 처치로 발동하는 회복은 최대 ${healthPoints(0.25)} HP입니다.`,` 처치 회복 유물 합계 상한 처치당 ${healthPoints(0.25)} HP.`)
      .replace(' 처치 단축은 1초마다 합계 최대 1초입니다.',' 처치 단축 합계 상한 1초당 1초.')
      .replace(' 클리어 단축은 합계 최대 3초입니다.',' 클리어 단축 합계 상한 3초.')
      .trim();
  }
  function effectRole(effect){
    if(specialRoles[effect.stat])return specialRoles[effect.stat];
    const purpose=purposes[effect.stat];
    if(effect.when==='always'){
      if(effect.stat==='opener')return '높은 적 체력·선제 타격';
      if(effect.stat==='finish')return '낮은 적 체력·마무리';
      if(effect.stat==='boss')return '보스전·화력 강화';
      return '상시·'+purpose;
    }
    return situations[effect.when]+'·'+purpose;
  }
  function baseEffect(bag,id){
    return ThornPassives.effectsFor({inventory:bag},id).find(e=>e.id===id&&!e.partner);
  }
  function combined(parts){
    const common=[];
    const rules=/피격당 1개 적용·경감 유물 공통 대기 3초\.|주기 회복 유물 공통 상한 6초당 \d+(?:\.\d+)? HP\.|방 클리어 회복 유물 합계 상한 방당 \d+(?:\.\d+)? HP\.|처치 회복 유물 합계 상한 처치당 \d+(?:\.\d+)? HP\.|처치 단축 합계 상한 1초당 1초\.|클리어 단축 합계 상한 3초\./g;
    const effects=parts.map(text=>compact(text).replace(rules,rule=>{
      if(!common.includes(rule))common.push(rule);
      return '';
    }).trim());
    return [...effects,...common].join(' ');
  }
  function capDetails(effects){
    const kinds=new Set(effects.map(e=>e.stat));
    const sections=[];
    if([...kinds].some(stat=>Object.hasOwn(purposes,stat)&&!['guard','heal'].includes(stat))){
      sections.push(['전투 보너스 상한','표시된 상한은 같은 전투 보너스를 가진 유틸·생존 유물과 그 합성 효과끼리 공유합니다. 음식·팬던트·잡동사니·특성 및 기본 유물의 효과는 별도로 적용됩니다.']);
    }
    if(kinds.has('clearHeal')||kinds.has('clearRefund')){
      sections.push(['클리어 효과의 상한','방 클리어 회복·대기시간 단축의 합계 상한은 이 전투 보너스 유물 계열끼리 공유합니다. 새벽 이슬·음식·팬던트의 효과는 별도로 적용됩니다.']);
    }
    return sections;
  }
  function passive(id,bag,ranks,fusion){
    const effect=baseEffect(bag,id);
    if(!effect)return null;
    const full=ThornPassives.liveDescription(id,rankOf(ranks,id));
    if(!fusion)return {role:effectRole(effect),summary:compact(full),sections:[['상세 효과',full],...capDetails([effect])]};
    const a=baseEffect(bag,fusion.a),b=baseEffect(bag,fusion.b);
    if(!a||!b)return null;
    const details=[fusion.a,fusion.b].map(key=>[
      ThornGame.RELICS[key].name,
      ThornPassives.liveDescription(key,rankOf(ranks,key))
    ]);
    const bonus=ThornGrafts.describeCombo(bag,fusion).replace(/^두 재료의 효과를 유지합니다\.\s*/,'');
    return {
      role:fusionRoles[fusion.a+':'+fusion.b]||effectRole(a),
      summary:combined([...details.map(([,text])=>text),'합성 추가: '+bonus]),
      sections:[...details,['합성 추가 효과',bonus],...capDetails([a,b,...ThornPassives.effectsFor({inventory:bag},fusion.a).filter(e=>e.partner===fusion.b)])]
    };
  }
  function rangeText(game,bag,ranks){
    if(typeof ThornRewardGuide==='undefined'||typeof game.basicRangeKey!=='function'||typeof game.attackRange!=='function')return '';
    return ThornRewardGuide.rangeText(game,bag,ranks);
  }
  function book(game,id,bag,ranks,options){
    const held=options.mode==='held';
    const rank=Math.max(1,Math.min(3,options.bookRank??(held?(game.book?.id===id?game.book.rank:1):ThornBooks.plan(game,id).rank)));
    const full=ThornBooks.description(id,rank,!!bag.toolbox);
    const distance=ThornDungeon.formatMeters;
    let summary=full;
    if(id==='bookFuse')summary=summary.replace('주변에','주위 '+distance(ThornBooks.ranges.blast)+' 안에');
    if(id==='bookChain')summary=summary.replace('가까운 다른 적 한 기에게',distance(ThornBooks.ranges.chain)+' 안의 다른 적 한 기에게');
    const reach=rangeText(game,bag,ranks);
    summary=rank+'권: '+summary+(reach?' 기본 공격 사거리 내 적용: '+reach+'.':' 기본 공격 사거리 안에서 적용됩니다.');
    const label=id==='bookFrost'?'이동 속도 감소':id==='bookReturn'?'귀환 확률':'공격력 계수';
    const sections=[
      ['현재 효과',full],
      [label+' · 1권 → 2권 → 3권',ThornBooks.catalog[id].values.map(n=>n+'%').join(' → ')],
      ['장착과 강화','마법서는 한 종류만 장착합니다. 같은 책을 다시 얻으면 최대 3권까지 강화하며, 다른 책으로 교체하면 새 책은 1권으로 시작합니다.']
    ];
    if(id==='bookFuse')sections.push(['폭발 범위','명중 지점 주위 '+distance(ThornBooks.ranges.blast)+'이며, 발사 당시 기본 공격의 최대 사거리와 시야 제한도 적용됩니다.']);
    if(id==='bookChain')sections.push(['연쇄 범위','첫 적에서 '+distance(ThornBooks.ranges.chain)+' 안의 다른 적 한 기를 찾으며, 발사 당시 기본 공격의 최대 사거리와 시야 제한도 적용됩니다.']);
    return {role:bookRoles[id],summary,sections};
  }
  function core(game,id,bag,ranks){
    const preview={inventory:bag,smithRanks:ranks},rank=rankOf(ranks,id);
    let full=ThornGrafts.describe(ThornGame.RELICS,bag,id,rank),summary=full,role;
    if(id==='compass'){
      role=bag.toolbox?'근접 교전·조준 보정':'이동하는 적·유도 보정';
      const reach=rangeText(game,bag,ranks);
      if(reach)summary+=' '+reach+'.';
      return {role,summary,sections:[['유도·조준 규칙',full]]};
    }
    if(id==='amber'){
      role='기술 순환·발동 후 이동';
      full=full.replace('9%',num(ThornCoreTempering.value(preview,id))+'%');
      summary=full+' 최대 '+ThornGame.RELICS[id].limit+'개.';
      return {role,summary,sections:[['대기시간 계산','개별 꽃가루의 감소율을 곱해서 적용합니다. '+full]]};
    }
    if(id==='vial'){
      const count=Math.max(1,bag[id]||0),health=healthPoints(ThornCoreTempering.value({...preview,inventory:{...bag,[id]:count}},id));
      role='최대 체력·저체력 회복';
      summary=`최대 체력 총 +${health} HP(${count}개 보유 기준). 획득 즉시 ${healthPoints(0.5)} HP 회복. 전투 방 클리어 시 체력이 절반 이하면 ${healthPoints(0.25)} HP 회복(보유 개수와 무관하게 1회).`;
      return {role,summary,sections:[['장착·회복 규칙',ThornGame.RELICS[id].description],['중복과 강화',`최대 ${ThornGame.RELICS[id].limit}개. 한 개당 최대 체력 +${healthPoints(0.5)} HP, 강화 단계당 최대 체력 +${healthPoints(ThornCoreTempering.specs.vial.step)} HP.`]]};
    }
    if(id==='shears'){
      role='긴급 수리·공격 연계';
      const damage=num(ThornCoreTempering.value(preview,id));
      if(bag.toolbox){
        summary='긴급 수리 적중 후 3초간 일반 공격 속도 +10%.'+(damage?' 긴급 수리 1타마다 고정 피해 +'+damage+'.':'');
      }else{
        role='이동 경로·기술 후 공격';
        summary=full.replace('100% + 1','100% + '+damage);
        full=summary;
      }
      return {role,summary,sections:[['상세 효과',full]]};
    }
    return null;
  }
  function summarize(game,id,bag=game.inventory,ranks=game.smithRanks,fusion=null,options={}){
    bag=bag||{};ranks=ranks||{};
    if(ThornBooks.catalog[id])return book(game,id,bag,ranks,options);
    const item=ThornTrinkets.catalog[id]||ThornMarket.catalog[id];
    if(item){
      const sections=[];
      if(item.kind)sections.push(['장착 한도',(item.kind==='food'?'음식':'팬던트')+' 총 '+ThornMarket.limits[item.kind]+'개.']);
      return {role:itemRoles[id],summary:item.description,sections};
    }
    // Attack fusions, including the compass's guided shards, belong to the
    // attack guide so their complete hit coefficients remain in one place.
    if(fusion&&(!baseEffect(bag,fusion.a)||!baseEffect(bag,fusion.b)))return null;
    const result=passive(id,bag,ranks,fusion);
    if(result)return result;
    return ['compass','amber','vial','shears'].includes(id)?core(game,id,bag,ranks):null;
  }
  return {summarize};
})();
