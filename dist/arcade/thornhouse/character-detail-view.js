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
  contents.append(stats,skills);
  inner.append(header,contents);
  giveFocus();
}
