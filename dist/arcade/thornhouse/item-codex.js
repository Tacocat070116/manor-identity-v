'use strict';
const ThornCodex=(()=>{
  const groups={equipment:'기본 장비',attack:'공격 유물',utility:'유틸 유물',survival:'생존 유물',character:'전용 유물',engraving:'각인',fusion:'합성 유물',item:'잡동사니',book:'마법서',food:'음식',pendant:'팬던트',magazine:'색 탄창',supplies:'소모품·획득물'};
  // Unmodified player attacks. Percentages here describe contacts, separately from the forge multiplier.
  const hits={
    seed:'씨앗 한 발 100%',split:'1개 장착 시 67% × 2발 · 2개 장착 시 56% × 3발',
    mirror:'직격 100% · 반사 후 100%',prism:'직격 100% · 파편 한 개당 32%',ember:'직격 100% · 기본 화상 3초 합계 120%',
    coil:'직격 100% · 전류 34%',crescent:'가는 길 100% · 돌아오는 길 72%',moon:'공전 48% · 발사 100%',
    lens:'일반 사격 100% · 세 번째 사격 135%',echo:'직격 100% · 네 번째 명중 시 주변 적에게 명중 피해의 55%',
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
    'atk16:atk04':'첫 눈 100% · 구르는 진주 100%','atk01:atk11':hits.atk11,'atk06:atk20':hits.atk06+' · 세 번째 타격에 최대 60% 추가'
  };
  function entry(id,name,group,arts,effect){
    return {id,name,group,arts,effect,rows:[],sections:[],forge:[]};
  }
  function forgeRows(inventory,engraving=null){
    const preview={inventory,engraving,smithRanks:{}};
    return ThornSmith.options(preview,'relic').map(offer=>{
      const values=[];
      for(let rank=0;rank<=offer.maxRank;rank++){
        preview.smithRanks[offer.id]=rank;
        values.push(ThornSmith.options(preview,'relic').find(q=>q.id===offer.id).before+offer.unit);
      }
      return [Object.keys(inventory).length>1?offer.name+' · '+offer.label:offer.label,values.join(' → ')];
    });
  }
  function entries(game){
    const relics=ThornGame.RELICS,all=[];
    for(const [id,item] of Object.entries(relics)){
      const engraving=ThornEngravings.catalog[id],base=engraving?.base||id,bag={[base]:1};
      const effect=ThornPassives.liveDescription(id,0)??ThornGrafts.describe(relics,bag,id);
      const e=entry(id,item.name,engraving?'engraving':item.category,[item.art||id],effect);
      if(id===ThornShotgun.id){
        e.effect=ThornShotgun.shotText;
        e.rows.push(['기본 공격력 계수',ThornShotgun.hitText]);
        e.sections.push(['한계점',ThornShotgun.limitText],['색칠놀이',ThornShotgun.paintText],
          ...Object.values(ThornShotgun.colors).map(c=>[c.name,c.effect]));
      }
      if(id==='brokenMask'){e.effect=ThornMime.summary;e.sections=ThornMime.sections.slice()}
      if(id==='dovlin'){e.effect=ThornDovlin.summary;e.sections=ThornDovlin.sections}
      if(hits[id])e.rows.push(['기본 공격력 계수',hits[id]]);
      if(item.category==='attack'||['dovlin','seed','toolbox','compass'].includes(id))e.rows.push(['사거리',ThornRewardGuide.rangeText(game,bag,{})]);
      if(base==='hood'){e.effect=engraving?.description??ThornMercenary.summary;e.sections=ThornMercenary.sections(20,engraving)}
      if(base==='honorSword'){
        const parts=ThornKnight.details(engraving);
        if(!engraving)e.effect=parts[0][1];
        e.sections=parts.slice(1);
      }
      if(ThornToolbox.descriptions[id]&&id!=='toolbox')e.sections.push(['공구함 장착 시',ThornGrafts.describe(relics,{...bag,toolbox:1},id)]);
      const owner=Object.values(ThornSurvivors.roster).find(ch=>ch.exclusive===base);
      if(owner)e.rows.push(['전용 생존자',owner.name]);
      if(engraving)e.rows.push(['각인 조건',relics[base].name+' 보유 · 대장장이 '+ThornEngravings.cost+'코인']);
      if(item.limit>1)e.rows.push(['최대 보유',item.limit+'개']);
      e.forge=forgeRows(bag,engraving?id:null);
      all.push(e);
    }
    const bag=Object.fromEntries(Object.keys(relics).map(id=>[id,1]));
    for(const recipe of ThornGrafts.active(bag)){
      const {a,b,name}=recipe,pair={[a]:1,[b]:1},key=a+':'+b;
      const e=entry(key,name,'fusion',[relics[a].art||a,relics[b].art||b],ThornGrafts.describeCombo(pair,recipe));
      e.rows.push(['합성 재료',relics[a].name+' + '+relics[b].name]);
      if(fusionHits[key]){
        e.rows.push(['기본 공격력 계수',fusionHits[key]],['사거리',ThornRewardGuide.rangeText(game,pair,{})]);
      }else{
        for(const id of [a,b])e.sections.push([relics[id].name,ThornPassives.liveDescription(id,0)??relics[id].description]);
      }
      const melee=ThornGrafts.describeCombo({...pair,toolbox:1},recipe);
      if(melee!==e.effect)e.sections.push(['공구함 장착 시',melee]);
      e.forge=forgeRows(pair);all.push(e);
    }
    for(const [id,item] of Object.entries(ThornTrinkets.catalog)){
      all.push(entry(id,item.name,'item',[item.art],item.description));
    }
    for(const [id,item] of Object.entries(ThornBooks.catalog)){
      const e=entry(id,item.name,'book',[item.art],ThornBooks.description(id,1));
      const melee=ThornBooks.description(id,1,true);
      if(melee!==e.effect)e.sections.push(['공구함 장착 시 · 1권',melee]);
      const label=id==='bookFrost'?'이동 속도 감소':id==='bookReturn'?'귀환 확률':'공격력 계수';
      e.rows.push([label+' · 1권 → 2권 → 3권',item.values.map(n=>n+'%').join(' → ')]);
      all.push(e);
    }
    for(const [id,item] of Object.entries(ThornMarket.catalog)){
      const e=entry(id,item.name,item.kind,[id],item.description);
      e.rows.push(['상점 가격',ThornMarket.price(game,id)+'코인'],['장착 한도',groups[item.kind]+' 총 '+ThornMarket.limits[item.kind]+'개']);
      all.push(e);
    }
    for(const [color,mag] of Object.entries(ThornShotgun.colors)){
      const key='mag-'+color,e=entry(key,mag.name,'magazine',[key],mag.effect);
      e.rows.push(['전용 유물',ThornShotgun.relic.name],['장착·교체',ThornShotgun.price+'코인 · 한 색만 장착']);
      all.push(e);
    }
    const potion=ThornSmith.potion({player:{hp:0,max:2}});
    const supplies=[
      ['smithPotion',potion.name,'smithPotion','대장장이에게 '+potion.cost+'코인을 지불하면 즉시 체력을 '+potion.after+'칸 회복합니다.'],
      ['heart','회복 하트','heart','체력을 1칸 회복합니다. 체력이 가득 차 있으면 바닥에 남습니다.'],
      ['well','휴식방 회복 하트','heart','체력을 2칸 회복합니다. 체력이 가득 차 있으면 바닥에 남습니다.'],
      ['coin','코인','coin','주우면 1코인을 얻습니다. 상점과 대장장이에서 사용할 수 있습니다.'],
      ['shard','유물 조각','spark','한 번에 1개씩 줍습니다. 처음 7개를 모으면 보상을 고릅니다. 조각으로 보상을 받을 때마다 다음 필요량이 3개씩 늘어납니다.'],
      ['relicDrop','유물 보상','bloom','주우면 보상 후보 중 1개를 선택해 획득합니다.']
    ];
    for(const [id,name,art,effect] of supplies)all.push(entry(id,name,'supplies',[art],effect));
    for(const e of all){
      const ingredients=e.id.split(':');
      const preview=e.group==='fusion'?{...game,inventory:{...game.inventory,...Object.fromEntries(ingredients.map(id=>[id,1]))}}:game;
      const notice=e.id==='dovlin'||e.id===ThornShotgun.id?ThornHaste.status(game).notice:
        [...new Set(ingredients.map(id=>ThornHaste.notice(preview,id)).filter(Boolean))].join(' ');
      if(notice)e.rows.push(['현재 공속 적용',notice]);
    }
    return all.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  }
  function matches(entries,group,query){
    const compact=s=>s.normalize('NFC').toLocaleLowerCase('ko').replace(/\s+/g,'');
    const term=compact(query);
    return entries.filter(e=>(!group||e.group===group)&&(!term||compact([e.name,groups[e.group],e.effect,...e.rows.flat(),...e.sections.flat(),...e.forge.flat()].join(' ')).includes(term)));
  }
  return {groups,entries,matches};
})();

// The shared game dialog pauses simulation and owns Escape. Keep navigation local to each visit.
function showThornCodex({game,inner,openDialog,giveFocus,done}){
  const catalog=ThornCodex.entries(game);
  let group='',query='',scroll=0;
  function node(tag,className,text){
    const el=document.createElement(tag);
    if(className)el.className=className;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function action(text,fn){
    const b=node('button','codex-action',text);b.type='button';b.onclick=fn;return b;
  }
  function artwork(entry,lazy=false){
    const wrap=node('span','codex-art');
    for(const art of entry.arts){
      const img=node('img');if(lazy)img.loading='lazy';img.src=ThornScene.artUrl(art);img.alt='';img.width=30;img.height=30;wrap.append(img);
    }
    return wrap;
  }
  function rich(text){
    const fragment=document.createDocumentFragment();
    for(const part of text.split(/([+−-]?(?:\d+(?:\.\d+)?|[¼½¾])(?:%p?|초|칸|회|타|개|기|권|배|코인|m|단계|도)?)/g)){
      fragment.append(/[0-9¼½¾]/.test(part)?node('b','codex-value',part):document.createTextNode(part));
    }
    return fragment;
  }
  function facts(rows){
    const dl=node('dl','codex-facts');
    for(const [label,value] of rows){
      const dd=node('dd');dd.append(rich(value));dl.append(node('dt',null,label),dd);
    }
    return dl;
  }
  function heading(back){
    const head=node('div','codex-head');head.append(inner.querySelector('h2'));
    const close=action('닫기',done);head.append(close);inner.prepend(head);
    // The native cancel handler uses this target without attaching a new listener on each view.
    (back||close).dataset.codexBack='';
  }
  function detail(e){
    openDialog('codex',e.name);
    const back=action('‹ 목록',()=>list(e.id));heading(back);
    const body=node('div','codex-page');
    const intro=node('div','codex-intro');
    intro.append(artwork(e),node('span',null,ThornCodex.groups[e.group]),back);body.append(intro);
    body.append(node('h3',null,'효과'));
    const p=node('p');p.append(rich(e.effect));body.append(p);
    if(e.rows.length)body.append(facts(e.rows));
    for(const [title,description] of e.sections){
      const section=node('section');section.append(node('h3',null,title));
      const effect=node('p');effect.append(rich(description));section.append(effect);body.append(section);
    }
    if(e.forge.length){
      body.append(node('h3',null,'대장장이 강화'),node('small',null,'기본 → 1단계 → 2단계 → 3단계'),facts(e.forge));
    }
    inner.append(body);giveFocus();
  }
  function list(focusId){
    openDialog('codex','아이템 도감');heading();
    const filters=node('div','codex-filters');
    const select=node('select'),search=node('input');select.setAttribute('aria-label','아이템 분류');
    select.add(new Option('전체 분류',''));
    for(const [id,label] of Object.entries(ThornCodex.groups))select.add(new Option(label,id));
    select.value=group;search.type='search';search.placeholder='이름 또는 효과 검색';search.setAttribute('aria-label',search.placeholder);search.value=query;
    filters.append(select,search);
    const count=node('div','codex-count');count.setAttribute('role','status');
    const grid=node('div','codex-grid');inner.append(filters,count,grid);
    function render(){
      const subset=ThornCodex.matches(catalog,group,query);
      count.textContent=(group?ThornCodex.groups[group]:'전체')+' · '+subset.length+'종';
      const result=document.createDocumentFragment();
      for(const e of subset){
        const b=node('button','codex-card');b.type='button';b.dataset.id=e.id;
        const label=node('span');label.append(node('small',null,ThornCodex.groups[e.group]),node('strong',null,e.name));
        b.append(artwork(e,true),label);b.onclick=()=>{scroll=grid.scrollTop;detail(e)};result.append(b);
      }
      if(!subset.length)result.append(node('p','codex-empty','검색 결과가 없습니다.'));
      grid.replaceChildren(result);grid.scrollTop=0;
    }
    select.onchange=()=>{group=select.value;render()};search.oninput=()=>{query=search.value;render()};
    render();grid.scrollTop=scroll;
    const prior=focusId&&grid.querySelector('[data-id="'+focusId+'"]');
    if(prior)prior.focus({preventScroll:true});else giveFocus();
  }
  list();
}
