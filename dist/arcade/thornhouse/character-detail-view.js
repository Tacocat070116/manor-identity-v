'use strict';

function showThornCharacterDetails({id,run,inner,openDialog,giveFocus,done,backLabel}){
  const profile=ThornCharacterProfile.read(id,run);
  openDialog('character-profile',profile.name);

  function element(tag,text,cls){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function pairs(rows,cls){
    const list=element('dl',undefined,cls);
    for(const [label,value] of rows){
      const pair=element('div');
      pair.append(element('dt',label),element('dd',value));
      list.append(pair);
    }
    return list;
  }

  const header=element('div',undefined,'profile-header');
  const icon=element('img');
  icon.alt='';icon.src=ThornScene.artUrl(id+'-portrait');
  const identity=element('div');
  const title=inner.querySelector('h2');
  const exclusive=ThornSurvivors.roster[id].exclusive;
  identity.append(title,element('p','전용 유물 · '+ThornGame.RELICS[exclusive].name));
  const back=element('button',backLabel,'secondary');
  back.type='button';back.dataset.profileBack='';back.onclick=done;
  header.append(icon,identity,back);

  const contents=element('div',undefined,'profile-contents');
  const stats=element('section');
  stats.append(element('h3',profile.live?'현재 능력치':'탐사 시작 능력치'),pairs(profile.stats,'profile-stats'));
  const skills=element('section',undefined,'character-skills');
  skills.append(element('h3','스킬'));
  for(const skill of profile.skills){
    const card=element('details'),summary=element('summary');
    const heading=element('span',undefined,'profile-skill-heading');
    heading.append(element('small',skill.kind),element('strong',skill.name));
    summary.append(heading,element('span',skill.unlock,'profile-unlock'));
    const body=element('div',undefined,'profile-skill-body');
    body.append(element('p',skill.description));
    if(skill.facts.length)body.append(pairs(skill.facts,'profile-facts'));
    card.append(summary,body);
    skills.append(card);
  }
  const defense=element('section',undefined,'character-skills armor-detail');
  const card=element('details'),summary=element('summary');
  summary.append(element('strong','방어력과 관통력'));
  const info=element('div',undefined,'profile-skill-body');
  info.append(element('p','적의 방어력 1당 받는 피해가 1% 줄어듭니다. 방어력 감소는 0까지만 적용됩니다. 그다음 내 관통력만큼 방어력을 무시하고, 남는 관통력 1당 피해가 0.3% 증가합니다.'));
  if(profile.live){
    const fmt=n=>String(Number(n.toFixed(2))),targets=new Map();
    for(const e of run.enemies){
      if(e.hp<=0)continue;
      const a=run.armorState(e),name=e.court?.name??e.profile?.name??'적';
      const result='방어력 '+fmt(a.remaining)+' → '+fmt(a.effective)+' · 피해 '+fmt(100*a.multiplier)+'%';
      targets.set(name+'|'+result,[name,result]);
    }
    if(targets.size){
      info.append(element('p','현재 방의 적에게 줄 피해 비율입니다. 방어력과 내 관통력만 반영합니다.'),pairs(targets.values(),'profile-facts'));
    }
  }
  card.append(summary,info);defense.append(card);
  card.ontoggle=()=>{
    if(card.open&&card.offsetTop+card.offsetHeight>contents.scrollTop+contents.clientHeight)
      contents.scrollTop=card.offsetTop;
  };
  contents.append(stats,defense,skills);
  inner.append(header,contents);
  giveFocus();
}
