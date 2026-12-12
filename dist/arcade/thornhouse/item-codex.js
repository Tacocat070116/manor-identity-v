'use strict';
const ThornCodex=(()=>{
  const {points:healthPoints}=ThornHealth;
  const groups={equipment:'기본 장비',attack:'공격 유물',utility:'유틸 유물',survival:'생존 유물',character:'전용 유물',engraving:'각인',fusion:'합성 유물',item:'잡동사니',book:'마법서',food:'음식',pendant:'팬던트',magazine:'색 탄창',supplies:'소모품·획득물'};
  const {hits,fusionHits}=ThornRewardGuide;
  function entry(id,name,group,arts,effect){
    return {id,name,group,arts,effect,rows:[],sections:[],forge:[]};
  }
  function forgeRows(inventory,engraving=null){
    const preview={inventory,engraving,smithRanks:{}};
    return ThornSmith.options(preview,'relic').map(offer=>{
      const values=[];
      for(let rank=0;rank<=offer.maxRank;rank++){
        preview.smithRanks[offer.id]=rank;
        const before=ThornSmith.options(preview,'relic').find(q=>q.id===offer.id).before;
        values.push(offer.unit==='칸'?healthPoints(before)+' HP':before+offer.unit);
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
      if(base==='dovlin'){e.effect=engraving?.description??ThornDovlin.summary;e.sections=ThornDovlin.details(engraving)}
      if(hits[id])e.rows.push(['기본 공격력 계수',hits[id]]);
      if(item.category==='attack'||['dovlin','seed','toolbox','compass'].includes(base))e.rows.push(['사거리',ThornRewardGuide.rangeText(game,bag,{})]);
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
      ['smithPotion',potion.name,'smithPotion','대장장이에게 '+potion.cost+'코인을 지불하면 즉시 최대 '+healthPoints(potion.after)+' HP를 회복합니다.'],
      ['heart','회복 하트','heart',`${healthPoints(1)} HP를 회복합니다. 체력이 가득 차 있으면 바닥에 남습니다.`],
      ['well','휴식방 회복 하트','heart',`${healthPoints(2)} HP를 회복합니다. 체력이 가득 차 있으면 바닥에 남습니다.`],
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
  function matches(entries,group,query,labels=groups){
    const compact=s=>s.normalize('NFC').toLocaleLowerCase('ko').replace(/\s+/g,'');
    const term=compact(query);
    return entries.filter(e=>(!group||e.group===group)&&(!term||compact([e.name,labels[e.group],e.effect,...e.rows.flat(),...e.sections.flat(),...e.forge.flat()].join(' ')).includes(term)));
  }
  return {title:'아이템 도감',filterLabel:'아이템 분류',searchLabel:'이름 또는 효과 검색',detailLabel:'효과',groups,entries,matches};
})();

// The shared game dialog pauses simulation and owns Escape. Keep navigation local to each visit.
function showThornCodex({game,inner,openDialog,giveFocus,selection,guide=ThornCodex,done}){
  const catalog=guide.entries(game);
  const pickedId=guide.current?.(game)??(selection?.fusion?selection.fusion.a+':'+selection.fusion.b:selection?.id);
  let group='',floor='',query='',scroll=0;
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
    if(entry.portrait?.rank){
      const {rank,row}=entry.portrait,frame=FlorabyssReview.sprite(rank,row,0);
      const img=node('img');img.alt='';img.src=frame.toDataURL();
      img.width=frame.width;img.height=frame.height;
      wrap.classList.add('boss-art');
      wrap.style.minWidth=frame.width+'px';wrap.style.minHeight=frame.height+'px';
      wrap.append(img);return wrap;
    }
    if(entry.portrait){
      const {sheet,cols,rows,x,y}=entry.portrait;
      const sprite=node('span');sprite.setAttribute('aria-hidden','true');
      sprite.dataset.pixelSheet=ThornScene.artUrl(sheet);
      sprite.dataset.pixelFrame=[cols,rows,x,y].join(',');
      sprite.style.backgroundImage='url("'+ThornScene.artUrl(sheet)+'")';
      sprite.style.backgroundSize=cols*100+'% '+rows*100+'%';
      sprite.style.backgroundPosition=x/(cols-1)*100+'% '+(rows>1?y/(rows-1)*100:0)+'%';
      wrap.classList.add('boss-art');wrap.append(sprite);return wrap;
    }
    for(const art of entry.arts){
      const img=node('img');if(lazy)img.loading='lazy';img.src=ThornScene.artUrl(art);img.alt='';img.width=30;img.height=30;wrap.append(img);
    }
    return wrap;
  }
  function rich(text){
    const fragment=document.createDocumentFragment();
    for(const part of text.split(/([+−-]?(?:\d+(?:\.\d+)?|[¼½¾])(?:%p?|초| HP|회|타|개|기|권|배|코인|m|단계|도)?)/g)){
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
    intro.append(artwork(e),node('span',null,guide.groups[e.group]),back);body.append(intro);
    if(selection&&e.id===pickedId){
      body.append(node('h3',null,'선택 시 효과와 수치'));
      const current=node('p','codex-mechanics');current.append(rich(selection.mechanics));body.append(current);
    }
    body.append(node('h3',null,guide.detailLabel));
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
    openDialog('codex',guide.title);heading();
    const filters=node('div','codex-filters');
    const select=node('select'),search=node('input');select.setAttribute('aria-label',guide.filterLabel);
    select.add(new Option('전체 분류',''));
    for(const [id,label] of Object.entries(guide.groups))select.add(new Option(label,id));
    select.value=group;search.type='search';search.placeholder=guide.searchLabel;search.setAttribute('aria-label',search.placeholder);search.value=query;
    filters.append(select);
    if(guide.floors){
      const floorSelect=node('select');floorSelect.setAttribute('aria-label','등장 층');
      floorSelect.add(new Option('전체 층',''));
      guide.floors.forEach((label,i)=>floorSelect.add(new Option(label,String(i))));
      floorSelect.value=floor;
      floorSelect.onchange=()=>{floor=floorSelect.value;render()};
      filters.classList.add('boss-filters');filters.append(floorSelect);
    }
    filters.append(search);
    const count=node('div','codex-count');count.setAttribute('role','status');
    const grid=node('div','codex-grid');inner.append(filters,count,grid);
    function render(){
      const matches=ThornCodex.matches(catalog,group,query,guide.groups);
      const subset=floor===''?matches:matches.filter(e=>e.levels.includes(Number(floor)));
      count.textContent=(group?guide.groups[group]:'전체')+' · '+subset.length+'종';
      const result=document.createDocumentFragment();
      for(const e of subset){
        const b=node('button','codex-card');b.type='button';b.dataset.id=e.id;
        const label=node('span');label.append(node('small',null,guide.groups[e.group]),node('strong',null,e.name));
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
  const picked=catalog.find(e=>e.id===pickedId);
  if(picked)detail(picked);else list();
}
