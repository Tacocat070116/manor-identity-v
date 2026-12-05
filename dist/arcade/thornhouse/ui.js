'use strict';
(()=>{
 const $=id=>document.getElementById(id),{Run,RELICS}=ThornGame,paint=new ThornScene.Painter($('world'));
 const abilityName=bag=>bag.dovlin?'다음!':bag.hood?'지원 요청':bag.honorSword?'승부':bag.brokenMask?'감정 방출':bag.perfume?'향수':bag.toolbox?'긴급 수리':'데하';
 const engravings=ThornEngravings,haste=ThornHaste;
 const {roster}=ThornSurvivors,market=ThornMarket,items={...RELICS,...ThornTrinkets.catalog,...ThornBooks.catalog,...market.catalog};
 const bagLabels={relic:'유물',item:'잡동사니',book:'수상한 마법책',food:'음식',pendant:'팬던트'};
 let category='relic',healthStamp='';
 let game=new Run(),selected='seed',dialogKind='',last=0,acc=0,toastTime=0,pendingDash=0,pendingTool=false,stickPointer=null;
 const vec={x:0,y:0},keys=new Set();
 const modal=$('modal'),inner=$('modal-inner'),stage=$('stage');
 const artKey=id=>items[id]?.art??id;
 const relicArt=id=>ThornScene.artUrl(artKey(id));
 const filter=$('relic-filter'),labels=ThornGame.categoryLabels;
 for(const [key,label] of Object.entries(labels))filter.add(new Option(label,key));
 filter.onchange=()=>syncInventory();
 const relicDescription=(id,bag=game.inventory)=>(ThornPassives.liveDescription(id,game.smithRanks[id]||0)??ThornGrafts.describe(RELICS,bag,id,game.smithRanks[id]||0)).replaceAll('정원사 주위',roster[game.character].name+' 주위');
 function attackRangeText(id,bag=game.inventory){
   if(RELICS[id]?.category!=='attack'&&!['dovlin','seed','toolbox','compass','perfume'].includes(id)&&!ThornBooks.catalog[id])return '';
   const ally=game.attackRange('repairAlly');
   return '일반 공격 · '+ThornRewardGuide.rangeText(game,bag)+(id==='toolbox'?' / 긴급 수리 아군 자동 조준 '+ThornDungeon.formatMeters(ally.ideal)+' · 최대 '+ThornDungeon.formatMeters(ally.max):'');
 }
 const storage={get(k,f){try{return localStorage.getItem('manor-thornhouse-'+k)??f}catch{return f}},set(k,v){try{localStorage.setItem('manor-thornhouse-'+k,v)}catch{}}};
 let sound=storage.get('sound','on')==='on',audio=null;
 const score=new ThornMusicBox();
 score.setVolume(Number(storage.get('music-volume','28')));
 let music=storage.get('music',sound?'on':'off')==='on',foreground=!document.hidden;
 function syncMusic(){
   const playing=game.phase==='play'||game.phase==='reward'||game.phase==='stairs'||game.phase==='shop'||game.phase==='smith';
   score.sync(audio,music&&playing&&foreground&&!document.hidden&&!['pause','exit','guide','talents','codex'].includes(dialogKind),ThornMusicBox.trackFor(game.floor,game.room));
 }
 function unlockAudio(){
   if(!sound&&!music)return;
   try{if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio=new AC();audio.onstatechange=syncMusic}}
     if(audio&&audio.state!=='running')audio.resume().then(syncMusic).catch(()=>{});else syncMusic()
   }catch{}
 }
 function tone(freq,end,len=.1,volume=.035,wave='sine',delay=0){
   if(!sound||!audio||audio.state!=='running')return;
   const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;osc.type=wave;
   osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
   gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.001,t+len);
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+len+.015);
 }
 function soundButton(){
   const button=$('sound');button.querySelector('img').src='art/'+(sound?'sound':'mute')+'.png';
   button.setAttribute('aria-pressed',String(sound));button.title=sound?'효과음 끄기':'효과음 켜기';button.setAttribute('aria-label',button.title);
 }
 function musicSettings(){
   const fromPause=dialogKind==='pause';
   if(modal.open&&!fromPause)return;
   openDialog('volume','오르골 음량');
   const label=document.createElement('label');label.className='volume-label';label.htmlFor='music-volume';
   const amount=document.createElement('output');amount.setAttribute('for','music-volume');
   label.append('배경음악',amount);
   const slider=document.createElement('input');slider.id='music-volume';slider.type='range';
   slider.min='0';slider.max='100';slider.step='1';slider.value=Math.round(score.volume*100);
   const update=()=>{amount.value=slider.value+'%';slider.setAttribute('aria-valuetext',amount.value)};
   slider.oninput=()=>{
     score.setVolume(slider.valueAsNumber);storage.set('music-volume',slider.value);update();unlockAudio();
   };
   inner.append(label,slider);update();
   const row=actions(),mute=button(row,'',false,()=>{
     music=!music;storage.set('music',music?'on':'off');refreshMute();unlockAudio();syncMusic();
   });
   function refreshMute(){mute.textContent=music?'음악 끄기':'음악 켜기'}
   refreshMute();
   const done=button(row,'닫기',true,()=>{
     if(fromPause){closeDialog();pause()}else closeDialog();
   });
   done.dataset.closeVolume='';slider.focus({preventScroll:true});
 }
 $('music').onclick=musicSettings;
 $('sound').onclick=()=>{sound=!sound;storage.set('sound',sound?'on':'off');soundButton();unlockAudio();tone(420,550)};
 function resetStick(){stickPointer=null;vec.x=vec.y=0;$('stick').firstElementChild.style.transform=''}
 function requestSkill(){pendingDash=1}
 function clearInput(){keys.clear();pendingDash=0;pendingTool=false;resetStick()}
 function openDialog(kind,title,detail=''){
   clearInput();dialogKind=kind;modal.dataset.kind=kind;inner.replaceChildren();
   const h=document.createElement('h2');h.id='modal-title';h.textContent=title;
   if(['reward','replace','talents','shop','smith','codex'].includes(kind)){h.tabIndex=-1;h.autofocus=true}
   inner.append(h);
   if(detail){const p=document.createElement('p');p.textContent=detail;inner.append(p)}
   if(!modal.open)modal.showModal();syncMusic();
 }
 function giveFocus(){
   const initial=inner.querySelector('h2[tabindex]')||inner.querySelector('button:not(:disabled)');
   initial?.focus({preventScroll:true});
 }
 function closeDialog(){if(modal.open)modal.close();dialogKind='';last=0;acc=0;clearInput();if(game.phase==='play')stage.focus({preventScroll:true});syncMusic()}
 function actions(){const el=document.createElement('div');el.className='modal-actions';inner.append(el);return el}
 function button(parent,text,primary,fn){
   const b=document.createElement('button');b.className=primary?'primary':'secondary';b.textContent=text;b.onclick=fn;parent.append(b);return b;
 }
 function notify(str,sec=2.7,engraved=false){
   const notice=$('notice');notice.textContent=str;notice.classList.toggle('engraved',engraved);notice.hidden=false;toastTime=sec;
 }
 function fusionLabel(recipe,label='합성'){
   return label+' · '+recipe.name+' ('+RELICS[recipe.a].name+' × '+RELICS[recipe.b].name+')';
 }
 function knightText(el,text){
   const terms=/(명예의 검|풍요의 전당|명예로운 심장|대결투|승부|장미 서약의 검|\d+(?:\.\d+)?(?:초|개|칸|회|타|m|%))/g;
   richText(el,text,terms);
 }
 function richText(el,text,terms){
   el.classList.add('honor-description');el.replaceChildren();
   for(const [index,part] of text.split(terms).entries()){
     if(!part)continue;
     const node=document.createElement(index%2?'b':'span');
     node.textContent=part;el.append(node);
   }
 }
 function swordDetails(parent){
   const panel=document.createElement('details');panel.className='honor-details';
   const summary=document.createElement('summary');summary.textContent='명예의 검 · 기술 상세';panel.append(summary);
   for(const [title,body] of ThornKnight.details(engravings.active(game,'honorSword')).slice(1)){
     const head=document.createElement('strong'),para=document.createElement('p');
     head.textContent=title;knightText(para,title==='승부'?body+' 현재 적용 쿨타임 '+Number((ThornKnight.cooldown*game.cooldownFactor).toFixed(2))+'초.':body);panel.append(head,para);
   }
   parent.append(panel);
 }
 const hoodTerms=/(불멸자의 두건|녹색 두건|굳은 의지|지원 요청|아군 오폭 주의|[\d,]+(?:\.\d+)?(?:초|칸|%|회|m)|[¼½]칸)/g;
 function hoodText(el,text){richText(el,text,hoodTerms)}
 function hoodDetails(parent){
   const engraving=engravings.active(game,'hood');
   const base=ThornCoreTempering.specs.hood;
   const cd=(base.base+base.step*ThornCoreTempering.rank(game,'hood'))*game.cooldownFactor;
   const panel=document.createElement('details');panel.className='honor-details';
   const summary=document.createElement('summary');summary.textContent=(engraving?.name??'녹색 두건')+' · 기술 상세';panel.append(summary);
   for(const [title,body] of ThornMercenary.sections(Number(cd.toFixed(3)),engraving)){
     const head=document.createElement('strong'),para=document.createElement('p');
     head.textContent=title;hoodText(para,body);panel.append(head,para);
   }
   parent.append(panel);
 }
 function syncInventory(){
   const bag={relic:game.inventory,item:{...game.trinkets,...(game.book?{[game.book.id]:game.book.rank}:{})},food:game.foods,pendant:game.pendants}[category];
   filter.hidden=category!=='relic';
   const root=$('items'),ids=Object.keys(bag).filter(id=>bag[id]>0&&(filter.hidden||filter.value==='all'||RELICS[id].category===filter.value));root.replaceChildren();
   if(!ids.includes(selected))selected=ids[0];
   for(const tab of document.querySelectorAll('.bag-tabs [data-bag]'))tab.setAttribute('aria-pressed',String(tab.dataset.bag===category));
   $('item-count').textContent=category==='relic'||category==='item'?ids.reduce((n,id)=>n+bag[id],0)+'개':market.count(game,category)+' / '+market.limits[category]+'개';
   if(!ids.length){const empty=document.createElement('p');empty.className='bag-empty';empty.textContent=category==='relic'?'아직 이 분류에서 획득한 유물이 없습니다.':category==='item'?'아직 획득한 잡동사니나 마법책이 없습니다.':category==='food'?'아직 먹은 음식이 없습니다.':'아직 획득한 팬던트가 없습니다.';root.append(empty);return}
   for(const id of ids){
     const b=document.createElement('button');b.className='slot filled'+(selected===id?' selected':'');
     const engraving=engravings.active(game,id);
     if(engraving)b.classList.add('engraved');
     b.title=engraving?'각인 · '+engraving.name:items[id].name;b.setAttribute('aria-label',b.title+(bag[id]>1?' '+bag[id]+'개':''));b.setAttribute('aria-pressed',String(selected===id));
     const img=document.createElement('img');img.src=ThornScene.artUrl(engraving?.art??artKey(id));img.alt='';b.append(img);
     if(bag[id]>1){const count=document.createElement('em');count.textContent='×'+bag[id];b.append(count)}
     b.onclick=()=>{selected=id;syncInventory();root.querySelector('.selected')?.focus({preventScroll:true})};root.append(b);
   }
   for(let i=ids.length;i<6;i++){const e=document.createElement('span');e.className='slot';e.setAttribute('aria-hidden','true');root.append(e)}
   const info=document.createElement('div');info.className='item-detail';
   const name=document.createElement('strong'),desc=document.createElement('p');
   const engraving=engravings.active(game,selected);
   if(engraving)info.classList.add('engraved');
   name.textContent=engraving?.name??items[selected].name;
   if(category==='relic'){
     const tag=document.createElement('small');tag.className='relic-class';tag.textContent=engraving?'각인 · '+items[selected].name:labels[RELICS[selected].category];info.append(tag);
   }
   if(ThornBooks.catalog[selected]){
     const tag=document.createElement('small');tag.className='relic-class';tag.textContent='수상한 마법책 · '+game.book.rank+'/3권';info.append(tag);
   }
   info.append(name);
   if(selected==='toyShotgun'){
     const mag=ThornShotgun.colors[game.shotgunColor],line=document.createElement('p');line.className='combo-note';
     line.textContent=mag?mag.name+' 장착 · '+mag.effect:'기본 탄창 장착';info.append(line);
   }
   const fusion=category==='relic'&&ThornGrafts.active(game.inventory,selected)[0];
   if(fusion){
     const label=document.createElement('p');label.className='combo-note';label.textContent=fusionLabel(fusion);
     info.append(label);desc.textContent=(ThornPassives.liveDescription(selected,game.smithRanks[selected]||0)||'')+' '+ThornGrafts.describeCombo(game.inventory,fusion);
   }else desc.textContent=category==='relic'?(engraving?engravings.description(engraving,ThornCoreTempering.rank(game,selected)):relicDescription(selected)):ThornBooks.catalog[selected]?ThornBooks.description(selected,game.book.rank,game.inventory.toolbox):items[selected].description;
   if(selected==='toyShotgun')desc.textContent=(game.inventory.toolbox?ThornToolbox.descriptions.toyShotgun+' ':'')+ThornShotgun.description(game);
   if(selected==='dovlin'){
     desc.textContent=ThornDovlin.summary;
     const panel=document.createElement('details');panel.className='honor-details';
     const summary=document.createElement('summary');summary.textContent='다음! · 도블린 세 종류';panel.append(summary);
     for(const [name,body] of ThornDovlin.sections){
       const head=document.createElement('strong'),para=document.createElement('p');
       head.textContent=name;richText(para,body,/(다음!|[0-9]+(?:\.[0-9]+)?(?:초|%|m|회))/g);panel.append(head,para);
     }
     info.append(desc,panel);
   }
   if(selected==='honorSword')knightText(desc,engraving?.description??ThornKnight.sections[0][1]);
   if(selected==='hood')hoodText(desc,engraving?engravings.description(engraving,ThornCoreTempering.rank(game,selected)):ThornMercenary.summary);
   if(selected!=='dovlin')info.append(desc);
   const speedNote=selected==='dovlin'||selected===ThornShotgun.id?haste.status(game).notice:
     [...new Set((fusion?[fusion.a,fusion.b]:[selected]).map(id=>haste.notice(game,id)).filter(Boolean))].join(' ');
   if(speedNote){const note=document.createElement('p');note.className='combo-note';note.textContent=speedNote;info.append(note)}
   const rangeText=attackRangeText(selected);
   if(rangeText){const range=document.createElement('p');range.className='tempered-value';range.textContent=rangeText;info.append(range)}
   if(selected==='hood')hoodDetails(info);
   if(selected==='honorSword')swordDetails(info);
   if(category==='relic'&&game.smithRanks?.[selected]){
     const upgrade=ThornSmith.options(game,'relic').find(entry=>entry.id===selected);
     if(upgrade){
       const value=document.createElement('p');value.className='tempered-value';
       value.textContent='강화 +'+upgrade.rank+' · '+upgrade.label+' '+smithValue(upgrade.before,upgrade.unit);info.append(value);
     }
   }
   root.append(info);

 }
 for(const tab of document.querySelectorAll('.bag-tabs [data-bag]'))tab.onclick=()=>{category=tab.dataset.bag;syncInventory()};
 function syncHearts(){
   const p=game.player,h=$('hearts'),will=!!game.inventory.hood;
   const stamp=[p.max,p.hp.toFixed(4),will,p.ward].join('/');
   if(stamp===healthStamp)return;healthStamp=stamp;h.replaceChildren();
   const label=will?'굳은 의지':'체력';
   $('health-label').textContent=label;
   h.setAttribute('aria-label',label+' '+Number(p.hp.toFixed(2))+' / '+p.max);
   for(let i=0;i<Math.ceil(p.max);i++){
     const fraction=Math.max(0,Math.min(1,p.hp-i));
     const im=document.createElement('img');im.src='art/heart.png';im.alt='';
     if(will)im.dataset.will='true';
     if(fraction===1){h.append(im);continue}
     im.className='off';
     if(!fraction){h.append(im);continue}
     const slot=document.createElement('span');slot.className='heart-slot';
     const fill=im.cloneNode();fill.className='';slot.style.setProperty('--missing',(100-100*fraction)+'%');
     slot.append(im,fill);h.append(slot);
   }
   if(p.ward){
     const shield=document.createElement('span');shield.className='ward-icon';shield.title='보호막 ½칸';h.append(shield);
     h.setAttribute('aria-label',h.getAttribute('aria-label')+' · 보호막 ½칸');
   }
 }
 const coinReadouts=[$('coins'),$('arena-coins')],shardProgress=$('shards'),shardsLeft=$('arena-shards');
 function syncResources(){
   const coins=String(game.coins),cost=game.shardCost,progress=game.shards+' / '+cost;
   for(const el of coinReadouts)if(el.textContent!==coins)el.textContent=coins;
   if(shardProgress.textContent!==progress){
     shardProgress.textContent=progress;
   }
   const left=String(Math.max(0,cost-game.shards));
   if(shardsLeft.textContent!==left)shardsLeft.textContent=left;
 }
 function syncHUD(){
   syncHearts();
   $('survivor-face').src=ThornScene.artUrl(game.character+'-portrait');$('survivor-name').textContent=roster[game.character].name;
   syncResources();
   syncGrowth();
   const weapon=ThornEquipment.weapon(game),icon=$('power-icon');
   icon.src=relicArt(weapon);icon.alt=RELICS[weapon].name;icon.title=icon.alt;
   $('power').textContent=Number(game.attackPower.toFixed(2));$('room-count').textContent=game.visited;
   $('floor-label').textContent=game.theme.label+' · '+game.theme.name;
   $('zone').textContent=game.theme.label+' · '+game.room.name;$('journal-room').textContent=game.room.name;
 }
 function syncGrowth(){
   const max=game.level===20,xp=$('xp');
   $('growth').classList.toggle('overflow',max);
   $('level').textContent=max?'MAX +'+game.overflowLevel:'Lv. '+game.level;
   const label=max?'초과 레벨 경험치':'경험치';
   xp.max=game.xpGoal;xp.value=game.xp;
   xp.title=label+' '+game.xp+' / '+game.xpGoal;
   xp.setAttribute('aria-label',label);xp.setAttribute('aria-valuetext',game.xp+' / '+game.xpGoal);
   const btn=$('talent-button');btn.textContent=game.points?'특성 +'+game.points:'특성';btn.classList.toggle('available',game.points>0);
 }
 function showTalents(restoreKey){
   if(game.phase!=='play'||(modal.open&&dialogKind!=='talents'))return;
   openDialog('talents',roster[game.character].name+'의 특성',(game.level===20?'특성 레벨 20 MAX · 초과 레벨 '+game.overflowLevel:'레벨 '+game.level)+' · 경험치 '+game.xp+' / '+game.xpGoal+' · 남은 포인트 '+game.points);
   for(const [key,talent] of Object.entries(ThornGrafts.talents)){
     const rank=game.talents[key]||0,b=document.createElement('button'),speed=key==='focus'?haste.status(game):null;
     b.className='talent-choice';b.disabled=!game.points||game.preparingMime||game.reloading||game.swapping||!!(speed&&!speed.useful);
     const name=document.createElement('strong'),effect=document.createElement('small');
     name.textContent=talent.name+' · '+rank+'단계';
     effect.textContent=(game.inventory.toolbox&&key==='focus'?'공격 속도':key==='breath'?abilityName(game.inventory)+' 재사용 속도':talent.effect)+' +'+(talent.step*rank)+talent.unit+' → +'+(talent.step*(rank+1))+talent.unit;
     if(speed?.notice){const note=document.createElement('span');note.className='talent-note';note.textContent=speed.notice;effect.append(note)}
     const add=document.createElement('span');add.className='talent-plus';add.textContent='+';add.setAttribute('aria-hidden','true');
     b.setAttribute('aria-label',talent.name+' 1단계 올리기');b.append(name,effect,add);b.dataset.talent=key;b.onclick=e=>{if(game.learn(key)){syncHUD();if((game.inventory.honorSword||game.inventory.hood)&&key==='breath')syncInventory();showTalents(e.detail===0?key:null)}};inner.append(b);
   }
   const back=button(actions(),'탐사 계속',true,closeDialog);
   if(typeof restoreKey==='string'){(inner.querySelector('[data-talent="'+restoreKey+'"]:enabled')||back).focus({preventScroll:true})}
   else giveFocus();
 }
 $('talent-button').onclick=showTalents;
 const gatePositions=[[240,23],[461,150],[240,277],[19,150]];
 const stock=$('honor-hearts');
 function syncHonorStock(hall,unused=0){
   stock.hidden=!hall&&!unused;
   stock.classList.toggle('dispersing',!hall&&unused>0);
   if(!hall){
     stock.classList.remove('honor-denied');
     if(unused)[...stock.children].forEach((heart,i)=>heart.classList.toggle('used',i>=unused));
     stock.removeAttribute('aria-label');return;
   }
   const label='명예로운 심장 '+hall.hearts+' / '+ThornKnight.capacity;
   if(stock.getAttribute('aria-label')!==label){
     stock.dataset.count=hall.hearts;stock.setAttribute('aria-label',label);
     [...stock.children].forEach((heart,i)=>heart.classList.toggle('used',i>=hall.hearts));
   }
 }
 function spendFlash(slot,kind){
   const heart=stock.children[slot];
   heart.classList.remove('honor-pledge','honor-block');
   void heart.offsetWidth;
   heart.classList.add(kind);
 }
 const toolButton=$('tool'),dashButton=$('dash');
 function interactionHUD(){
   const kind=game.toolContext()?.kind,trade=kind==='smith'||kind==='shop';
   const toolName=trade?'구매':kind==='obstacle'?'제거':'';
   toolButton.hidden=!toolName;
   const locked=game.preparingMime||game.swapping||game.reloading||game.phase!=='play'||!!game.repair||game.player.dashTime>0||game.player.toolCD>0;
   toolButton.disabled=locked||!toolName;
   if(toolName&&$('tool-caption').textContent!==toolName){
     $('tool-caption').textContent=toolName;
     $('tool-icon').src=trade?'art/coin.png':'art/toolbox.png';
   }
   const hint=kind==='smith'?'대장장이':kind==='shop'?'항아리 상점':'';
   if($('utility-message').textContent!==hint)$('utility-message').textContent=hint;
   $('utility-hint').hidden=!hint;
 }
 function skillHUD(){
   const p=game.player,hall=game.hall,after=game.hallAfter;
   const effectUntil=game.emotion?.until||game.perfumeUntil;
   const cooling=!hall&&!effectUntil&&!game.repair&&p.dashCD>0;
   const needsTargets=game.inventory.toolbox&&!game.repair&&!cooling&&!ThornRepair.enoughTargets(game);
   const caption=game.preparingMime?(game.emotion.kind==='joy'?'우산 준비':'장갑 착용'):game.swapping?'교체 중':game.reloading?'장전 중':game.airRaid?'공습 중':hall?(hall.engraving?'대결투 ×'+(hall.hearts+Number(hall.bonusDuel)):'대결투'):game.repair?'수리 중':game.emotion?(game.emotion.kind==='joy'?'우산 묘기':'마임 공연'):game.perfumeUntil?'잔향 보호':abilityName(game.inventory);
   const remaining=game.preparingMime?game.emotion.ready-game.clock:game.swapping?game.dovlin.swapEnd-game.clock:game.reloading?ThornShotgun.remaining(game):game.airRaid?game.airRaid.end-game.clock:hall?hall.end-game.clock:effectUntil?effectUntil-game.clock:p.dashCD;
   const status=remaining>0?(Math.ceil(remaining*10-1e-8)/10).toFixed(1)+'초':game.repair?game.repair.beat+' / '+game.repair.strikeLimit:needsTargets?'표적 없음':game.inventory.dovlin?ThornDovlin.names[game.dovlin.mode]:'';
   if($('dash-caption').textContent!==caption)$('dash-caption').textContent=caption;
   const readout=$('dash-readout');
   readout.hidden=!status;if(readout.textContent!==status)readout.textContent=status;
   dashButton.classList.toggle('cooling',cooling);
   if(cooling){
     const progress=1-Math.min(1,p.dashCD/game.skillCooldown);
     dashButton.style.setProperty('--cooldown-angle',(progress*360).toFixed(1)+'deg');
   }
   if(game.inventory.dovlin)dashButton.dataset.bottle=game.dovlin.mode;else delete dashButton.dataset.bottle;
   dashButton.classList.toggle('support-call',!!game.inventory.hood);
   dashButton.classList.toggle('support-active',!!game.airRaid);
   dashButton.classList.toggle('honor-duel',!!hall);
   syncHonorStock(hall,after&&game.clock-after.start<.32?after.unused:0);
   const disabled=game.swapping||game.reloading||game.phase!=='play'||!!game.airRaid||cooling||!!effectUntil||!!game.repair||!!needsTargets;
   dashButton.disabled=disabled;
   const unavailable=disabled||!!hall&&(!hall.hearts&&!hall.bonusDuel||!ThornKnight.activeHere(game)||!ThornKnight.target(game));
   dashButton.setAttribute('aria-disabled',String(unavailable));
   if(hall)dashButton.style.setProperty('--duel-angle',(360*(1-Math.min(1,remaining/ThornKnight.duration))).toFixed(2)+'deg');
   const label=game.reloading?'장전 중 · 이동 가능 · '+status:game.airRaid?'공습 종료까지 '+status:hall?caption+' · 명예로운 심장 '+hall.hearts+'개 · 정산까지 '+status:caption+' · '+(cooling?'재사용까지 ':'')+(status||'준비');
   if(dashButton.getAttribute('aria-label')!==label)dashButton.setAttribute('aria-label',label);
 }
 function fastHUD(){
   const p=game.player;
   const ammo=$('shotgun-ammo');ammo.hidden=!game.inventory.toyShotgun;
   if(!ammo.hidden){
     const label=game.reloading?'장전 '+(Math.ceil(ThornShotgun.remaining(game)*10-1e-8)/10).toFixed(1)+'초':'잔탄 '+(ThornShotgun.capacity(game)-(p.shellsUsed||0))+'/'+ThornShotgun.capacity(game);
     if(ammo.textContent!==label)ammo.textContent=label;
     ammo.style.color=ThornShotgun.colors[game.shotgunColor]?.tint||'';
   }
   syncHearts();syncResources();interactionHUD();skillHUD();
   const near=game.room.clear?gatePositions.findIndex(([x,y],i)=>
     Math.hypot(x-p.x,y-p.y)<55&&['mini','mid','boss'].includes(game.rooms[game.room.doors[i]]?.type)):-1;
   const gateName=near>=0?{mini:'미니보스 방',mid:'중간보스 방',boss:'수문장 방'}[game.rooms[game.room.doors[near]].type]:'';
   const msg=game.room.clear?(gateName?gateName+' 입구':'통로 개방'):game.waveDelay>0?'다음 무리 접근':'';
   const passage=$('passage-status');
   if(passage.textContent!==msg){passage.textContent=msg;passage.hidden=!msg}
   const boss=game.enemies.find(e=>['boss','mini','mid'].includes(e.type));
   $('boss-hud').hidden=!boss;
   if(boss){const rank=e=>e.type==='mini'?'미니보스':e.type==='mid'?'중간보스':'보스';
     const hp=Math.max(0,Math.ceil(boss.hp)),maxHP=Math.ceil(boss.max);
     const name=boss.court?.name||boss.profile?.name||game.theme.guardian;
     const skill=ThornCourt.skillName(boss),skillLine=$('boss-skill');
     if(skillLine.textContent!==skill)skillLine.textContent=skill;
     skillLine.hidden=!skill;
     $('boss-name').textContent=name;$('boss-hp').textContent=hp+'/'+maxHP;
     $('boss-hud').setAttribute('aria-label',rank(boss)+' '+name+' · 체력 '+hp+' / '+maxHP);
     const bar=$('boss-hud').querySelector('b'),pending=game.hall?.records.get(boss)?.damage||0;
     bar.style.setProperty('--recorded',Math.min(1,pending/Math.max(.00001,boss.hp))*100+'%');
     bar.classList.toggle('honor-recorded',pending>0);
     bar.style.width=Math.max(0,boss.hp)/boss.max*100+'%'}
 }
 const mapMarkers={
   smith:['map-anvil','대장장이'],shop:['coin','항아리 상점'],
   mini:['map-crown-mini','미니보스'],mid:['map-crown-mid','중간보스'],boss:['map-crown-boss','메인 보스']
 };
 function markerArt(key){
   const img=document.createElement('img');img.alt='';img.src='art/'+mapMarkers[key][0]+'.png';return img;
 }
 function roomMarkers(room){
   const keys=[];
   if(ThornDungeon.isBossRoom(room))keys.push(room.type);
   if(room.smith)keys.push('smith');
   if(room.jar)keys.push('shop');
   return keys;
 }
 function drawLocalMap(){
   const room=game.room,grid=$('field-map-rooms'),directions=['위','오른쪽','아래','왼쪽'];
   const tile=document.createElement('span');tile.className='local-room';
   for(const key of roomMarkers(room))tile.append(markerArt(key));
   grid.replaceChildren(tile);
   const exits=Object.keys(room.doors);
   for(const d of exits){
     const path=document.createElement('span');path.className='local-path dir-'+d;
     if(room.crossed[d]||game.rooms[room.doors[d]].visited)path.classList.add('traveled');
     grid.append(path);
   }
   $('minimap-button').setAttribute('aria-label','미니맵 확대 · '+room.name+' · 연결된 길 '+exits.map(d=>directions[d]).join(', '));
 }
 function drawRoomMap(grid){
   const rooms=game.clearedRooms();grid.replaceChildren();
   if(!rooms.length)return;
   const known=new Set(rooms.map(r=>r.id)),left=Math.min(...rooms.map(r=>r.x)),top=Math.min(...rooms.map(r=>r.y));
   const types={start:'입구',fight:'전투',store:'상점',vault:'종자고',rest:'샘'};
   const tiles=document.createDocumentFragment();
   for(const room of rooms){
     const tile=document.createElement('button'),current=room===game.room;
     tile.className='map-room';tile.type='button';
     tile.style.gridColumn=String(room.x-left+1);tile.style.gridRow=String(room.y-top+1);
     if(known.has(room.doors[3]))tile.classList.add('west-link');
     if(known.has(room.doors[0]))tile.classList.add('north-link');
     const markers=roomMarkers(room);
     for(const key of markers)tile.append(markerArt(key));
     if(!markers.length)tile.textContent=types[room.type];
     if(current)tile.setAttribute('aria-current','location');
     const names=markers.map(key=>mapMarkers[key][1]);
     tile.title=[current?'현재 위치':'',room.name,...names].filter(Boolean).join(' · ');
     tile.setAttribute('aria-label',tile.title+' ('+(room.x-left+1)+'열 '+(room.y-top+1)+'행)');
     tile.disabled=!game.room.clear||current;
     tile.onclick=()=>{
       if(!tile.isConnected||dialogKind!=='minimap'||!game.travelTo(room))return;
       closeDialog();
       events();paint.draw(game);fastHUD();
     };
     tiles.append(tile);
   }
   grid.append(tiles);
 }
 function minimap(){
   if(game.phase!=='play'||modal.open)return;
   openDialog('minimap',game.theme.label+' · 미니맵',game.room.clear?'민트색 테두리가 현재 위치입니다. 돌아갈 방을 누르세요.':'전투를 마치면 클리어한 방으로 이동할 수 있어요.');
   const viewport=document.createElement('div');viewport.className='minimap-viewport';
   const grid=document.createElement('div');grid.className='minimap-grid';
   grid.setAttribute('role','group');grid.setAttribute('aria-label','클리어한 방');
   drawRoomMap(grid);viewport.append(grid);inner.append(viewport);
   const legend=document.createElement('div');legend.className='map-legend';
   for(const [key,marker] of Object.entries(mapMarkers)){
     const label=document.createElement('span');label.append(markerArt(key),marker[1]);legend.append(label);
   }
   inner.append(legend);
   const back=button(actions(),'탐사 계속',true,closeDialog);
   back.focus({preventScroll:true});
   const here=grid.querySelector('[aria-current]');
   if(here){viewport.scrollLeft=here.offsetLeft-(viewport.clientWidth-here.offsetWidth)/2;viewport.scrollTop=here.offsetTop-(viewport.clientHeight-here.offsetHeight)/2}
 }
 $('minimap-button').onclick=minimap;
 function screen(active){
   document.body.classList.toggle('playing',active);
   $('field-map').hidden=!active;$('zone').hidden=!active;$('growth').hidden=!active;$('title-screen').hidden=active;$('world').hidden=!active;$('touch-controls').hidden=!active;
   $('battle-hud').hidden=!active;$('pause').hidden=!active;$('status').textContent=active?'탐사 중':'탐사 대기';
   if(!active){syncHonorStock(null);toolButton.hidden=true;$('utility-hint').hidden=true;$('boss-hud').hidden=true;$('notice').hidden=true}

 }
 function begin(character){
   closeDialog();unlockAudio();screen(true);game.start(character);stage.focus({preventScroll:true});
   if(matchMedia('(max-height:520px) and (orientation:landscape)').matches)window.scrollTo(0,0);
   events();paint.draw(game);fastHUD();
 }
 function home(){game=new Run();closeDialog();score.offset=0;category='relic';filter.value='all';selected='seed';screen(false);syncHUD();syncInventory();$('start').focus({preventScroll:true})}
 function retry(){home();characters()}
 function picker(options,confirmLabel,onConfirm,cancel,previous){
   let chosen=options.some(entry=>entry.id===previous&&!entry.disabled)?previous:null;
   const cards=[];
   const detail=document.createElement('details');
   detail.className='reward-detail';
   const summary=document.createElement('summary'),full=document.createElement('p');
   summary.textContent='상세 효과';detail.append(summary,full);
   function updateDetail(entry){
     detail.open=false;detail.hidden=!entry?.guide||entry.description===entry.guide.tip;
     full.textContent=detail.hidden?'':entry.description;
   }
   for(const entry of options){
     const b=document.createElement('button');b.type='button';b.className='reward-btn';b.disabled=!!entry.disabled;
     b.setAttribute('aria-pressed',String(chosen===entry.id));const img=document.createElement('img');img.src=ThornScene.artUrl(entry.image);img.alt='';
     const copy=document.createElement('div'),name=document.createElement('strong'),text=document.createElement('small');
     name.textContent=entry.name;text.textContent=entry.description;if(entry.id==='hood')hoodText(text,ThornMercenary.summary);if(entry.id==='honorSword')knightText(text,ThornKnight.sections[0][1]);
     if(entry.category&&!entry.guide){const label=document.createElement('small');label.className='relic-class';label.textContent=bagLabels[entry.category]||labels[entry.category];copy.append(label)}
     copy.append(name);
     if(entry.guide){
       const role=document.createElement('small'),range=document.createElement('small');
       role.className='weapon-role';role.textContent=entry.guide.role;
       range.className='weapon-range';range.textContent=entry.guide.range;
       text.textContent=entry.guide.tip;
       copy.append(role,range);
     }
     copy.append(text);
     if(entry.note){const line=document.createElement('small');line.className='combo-note';line.textContent=entry.note;copy.append(line)}
     b.append(img,copy);inner.append(b);cards.push(b);
     b.onclick=()=>{chosen=entry.id;updateDetail(entry);for(const other of cards)other.setAttribute('aria-pressed',String(other===b));confirm.disabled=false};
   }
   if(options.some(entry=>entry.guide)){
     updateDetail(options.find(entry=>entry.id===chosen));inner.append(detail);
   }
   const row=actions();
   const confirm=button(row,confirmLabel,true,()=>{if(confirm.isConnected&&chosen!==null)onConfirm(chosen)});confirm.disabled=chosen===null;
   if(cancel)button(row,'닫기',false,cancel);
   if(dialogKind==='reward')button(row,'아이템 도감',false,()=>openCodex(()=>rewards(chosen)));
   giveFocus();
 }
 function characters(){
   openDialog('characters','생존자를 고르세요','이번 탐사에서 사용할 캐릭터를 선택하세요.');
   picker(Object.entries(roster).map(([id,ch])=>({id,image:id+'-portrait',name:ch.name,description:'전용 유물 · '+RELICS[ch.exclusive].name})),
     '탐사 시작',begin,closeDialog);
 }
 function rewardCard(id){
   const item=items[id];
   const card={id,image:artKey(id),category:item.category,name:item.name,description:item.description};
   if(ThornBooks.catalog[id]){
     const {mode,rank}=ThornBooks.plan(game,id);
     card.description=ThornBooks.description(id,rank,game.inventory.toolbox)+' '+attackRangeText(id);
     card.note=mode==='replace'?'교체 대상 · '+ThornBooks.catalog[game.book.id].name+' '+game.book.rank+'권 · 새 책 1권':'획득 후 '+rank+'/3권';
     return card;
   }
   if(ThornTrinkets.catalog[id]){card.note=haste.notice(game,id);return card}
   const plan=ThornEquipment.plan(game,id),bag={...game.inventory};
   for(const old of plan.removed)delete bag[old];
   bag[id]=(bag[id]||0)+1;
   const fusion=plan.recipe||ThornGrafts.potential(bag,id)[0];
   card.description=fusion?[ThornPassives.liveDescription(id,game.smithRanks[id]||0),ThornGrafts.describeCombo(bag,fusion)].filter(Boolean).join(' '):relicDescription(id,bag);
   const notes=[];
   if(item.category==='attack'||id==='dovlin'||id==='compass'&&fusion){
     const ranks={...game.smithRanks};
     for(const old of plan.removed)delete ranks[old];
     card.guide=ThornRewardGuide.forAttack(id,bag,fusion,card.description);
     card.guide.range=ThornRewardGuide.rangeText(game,bag,ranks);
     if(bag.toolbox&&(id==='field01'||fusion?.lead==='field01')){
       card.description='정면 70도 범위의 적을 한 번씩 타격합니다. 첫 적은 공격력의 75% 피해를 받고, 뒤쪽 적은 순서에 따라 피해가 15%씩 줄어 최대 75% 감소합니다.';
       if(fusion)card.description+=' 맞은 적마다 실제 피해의 70%(보스 40%)를 포크에 기록하며 처형하면 2초간 공격 속도가 30% 증가합니다.';
     }
     if(id==='compass'&&fusion)card.description=relicDescription(id,bag);
   }else{
     const rangeText=attackRangeText(id,bag);if(rangeText)notes.push(rangeText);
   }
   if(plan.mode==='replace')notes.push('교체 대상 · '+plan.removed.map(key=>RELICS[key].name).join(' + '));
   if(fusion)notes.push(fusionLabel(fusion,game.inventory[id]?'합성':'획득 시 합성'));
   const preview={...game,inventory:bag};
   const speedNote=[...new Set((fusion?[fusion.a,fusion.b]:[id]).map(key=>haste.notice(preview,key)).filter(Boolean))].join(' ');
   if(speedNote)notes.push(speedNote);
   card.note=notes.join(' · ');
   return card;
 }
 function acquireReward(id,approval){
   if(!game.choose(id,approval)){
     if(game.phase==='reward')rewards();
     return;
   }
   unlockAudio();category=ThornTrinkets.catalog[id]||ThornBooks.catalog[id]?'item':'relic';selected=id;
   if(category==='relic'&&filter.value!=='all')filter.value=RELICS[id].category;
   closeDialog();events();
 }
 function confirmReplacement(id,plan){
   const offers=game.offers,discarded=[...plan.removed];
   const book=!!ThornBooks.catalog[id],kind=book?'마법서':'유물';
   openDialog('replace',book?'마법서를 교체할까요?':'공격 유물을 교체할까요?',book?'확인하면 현재 마법서를 모두 내려놓고 새 마법서를 1권 장착합니다.':'확인하면 현재 장착 중인 공격 유물을 버립니다.');
   const summary=document.createElement('dl');summary.className='weapon-swap';
   function addItem(label,ids,showHeld){
     const term=document.createElement('dt');term.textContent=label;
     const group=document.createElement('dd');
     for(const key of ids){
       const line=document.createElement('span'),icon=document.createElement('img');
       icon.src=relicArt(key);icon.alt='';
       let name=items[key].name;
       if(book)name+=' · '+(showHeld?plan.heldRank:1)+'권';
       if(showHeld&&game.inventory[key]>1)name+=' ×'+game.inventory[key];
       if(showHeld&&game.smithRanks[key])name+=' · 강화 +'+game.smithRanks[key];
       line.append(icon,name);group.append(line);
     }
     summary.append(term,group);
   }
   addItem('버릴 '+kind,discarded,true);addItem('장착할 '+kind,[id],false);inner.append(summary);
   const row=actions(),back=button(row,'다시 고르기',false,()=>{
     if(back.isConnected&&dialogKind==='replace'&&game.phase==='reward')rewards(game.offers===offers?id:undefined);
   });
   back.dataset.cancelSwap='';
   const confirm=button(row,'버리고 장착',true,()=>{
     if(!confirm.isConnected||confirm.disabled||dialogKind!=='replace'||game.phase!=='reward')return;
     confirm.disabled=true;
     if(game.offers!==offers){rewards();return}
     acquireReward(id,{replace:discarded,heldRank:plan.heldRank});
   });
   giveFocus();
 }
 function rewards(previous){
   openDialog('reward',game.opening?'첫 보상을 고르세요':'보상을 고르세요','효과를 살펴보고 확인을 눌러 획득하세요.');
   picker(game.offers.map(rewardCard),'획득 확인',id=>{
     const plan=ThornBooks.catalog[id]?ThornBooks.plan(game,id):ThornEquipment.plan(game,id);
     if(plan.mode==='replace'){confirmReplacement(id,plan);return}
     acquireReward(id);
   },null,previous);
   if(game.offers.includes('honorSword'))swordDetails(inner);
   if(game.offers.includes('hood'))hoodDetails(inner);

 }
 function closeTrade(){if(game.phase===dialogKind)game.phase='play';closeDialog()}
 function smithValue(value,unit){return Number(value.toFixed(4)).toLocaleString('ko-KR',{maximumFractionDigits:4})+unit}
 function tradeShelf(title,icon){
   const heading=inner.querySelector('h2'),badge=document.createElement('img');
   badge.src='art/'+icon+'.png';badge.alt='';heading.prepend(badge);
   const wallet=document.createElement('div');wallet.className='smith-wallet';
   const purse=document.createElement('span');purse.textContent=title;
   const coin=document.createElement('img');coin.src='art/coin.png';coin.alt='';
   const balance=document.createElement('strong');balance.textContent=game.coins.toLocaleString('ko-KR')+'코인';
   wallet.append(purse,coin,balance);inner.append(wallet);
   const list=document.createElement('div');list.className='trade-list';list.tabIndex=0;list.setAttribute('aria-label','거래 목록');
   return list;
 }
 function tradeRow(list,{name,image,effect,change,cost,blocked,action,onBuy,engraved=false}){
   const row=document.createElement('div');row.className=engraved?'trade-row engraved':'trade-row';
   const icon=document.createElement('img');icon.className='trade-icon';icon.src=ThornScene.artUrl(image);icon.alt='';
   const copy=document.createElement('div');copy.className='trade-copy';
   const title=document.createElement('strong');title.textContent=name;copy.append(title);
   if(effect){const detail=document.createElement('small');detail.textContent=effect;copy.append(detail)}
   const diff=document.createElement('span');diff.className='trade-change';diff.textContent=change;copy.append(diff);
   const end=document.createElement('div');end.className='trade-end';
   const price=document.createElement('small');price.textContent=cost?cost+'코인':'';end.append(price);
   const buy=button(end,blocked||action,false,()=>{
     if(!buy.isConnected||buy.disabled)return;
     if(buy.dataset.armed==='yes'){buy.disabled=true;onBuy();return}
     for(const other of list.querySelectorAll('[data-armed="yes"]')){
       other.dataset.armed='';other.textContent=other.dataset.action;other.setAttribute('aria-label',other.dataset.label);other.closest('.trade-row').classList.remove('armed');
     }
     row.classList.add('armed');buy.dataset.armed='yes';buy.textContent='확인';
     buy.setAttribute('aria-label',name+' '+action+' 확인');
   });
   buy.dataset.action=action;buy.disabled=!!blocked;
   buy.dataset.label=name+' '+(blocked||action);buy.setAttribute('aria-label',buy.dataset.label);
   row.append(icon,copy,end);list.append(row);return row;
 }
 function shop(){
   if(game.phase!=='shop')return;
   const stock=game.room.jar.stock;
   openDialog('shop','금빛 항아리');
   const list=tradeShelf('음식 '+market.count(game,'food')+'/3 · 팬던트 '+market.count(game,'pendant')+'/1','shop-jar');
   inner.append(list);
   if(!stock.length)list.textContent='판매할 물건이 없습니다.';
   for(const id of stock){
     const item=market.catalog[id],cost=market.price(game,id);
     tradeRow(list,{name:item.name,image:id,effect:[item.description,haste.notice(game,id)].filter(Boolean).join(' '),change:market.change(game,id),cost,
       blocked:market.blocked(game,id)?'효과 없음':!market.available(game,id)?'동일 장비 보유':cost>game.coins?'코인 부족':'',action:market.replacements(game,id).length?'교체':'구매',
       onBuy:()=>{if(market.replacements(game,id).length)shopSwap(id);else finishPurchase(id)}});
   }

   button(actions(),'닫기',false,closeTrade);giveFocus();
 }
 function finishPurchase(id,replace=null){
   if(!market.purchase(game,id,replace)){shop();return}
   category=market.catalog[id].kind;selected=id;closeDialog();events();syncHUD();syncInventory();
 }
 function shopSwap(id){
   const offered=market.catalog[id];
   openDialog('shop',offered.name+' 교체','내려놓을 장비를 선택하고 교체를 확인하세요.');
   const list=tradeShelf('보유 코인','shop-jar');inner.append(list);
   for(const old of market.replacements(game,id)){
     const prior=market.catalog[old];
     tradeRow(list,{name:prior.name+' → '+offered.name,image:old,effect:'해제 · '+prior.description,
       change:'장착 · '+[offered.description,haste.notice(game,id)].filter(Boolean).join(' '),cost:market.price(game,id),blocked:market.blocked(game,id)?'효과 없음':'',action:'교체',onBuy:()=>finishPurchase(id,old)});
   }
   button(actions(),'취소',false,shop);giveFocus();
 }
 function smith(kind='relic',message='',scroll=0){
   if(game.phase!=='smith')return;
   openDialog('smith','대장장이');
   const list=tradeShelf('보유 코인','map-anvil');
   const tabs=document.createElement('div');tabs.className='bag-tabs smith-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','거래 분류');
   for(const [id,label] of [['relic','유물'],['engraving','각인'],['magazine','색칠놀이'],['stat','기본 능력치'],['potion','회복 물약']]){
     if(id==='magazine'&&!game.inventory.toyShotgun)continue;
     if(id==='engraving'&&!ThornSmith.engravingOffer(game))continue;
     const tab=button(tabs,label,false,()=>{if(id!==kind)smith(id)});
     tab.setAttribute('aria-pressed',String(id===kind));
   }
   inner.append(tabs,list);
   if(kind==='engraving'){
     const q=ThornSmith.engravingOffer(game);
     if(!q)list.textContent='이 전용 유물에는 각인이 없습니다.';
     else tradeRow(list,{engraved:true,name:q.name,image:q.id,effect:q.description,
       change:q.base==='honorSword'?items[q.base].name:items[q.base].name+' +'+q.rank+' · 강화 단계 계승',cost:q.cost,blocked:q.blocked,action:'각인',
       onBuy:()=>{
         const bought=ThornSmith.engrave(game,q.id);
         if(bought){unlockAudio();tone(440,850,.23);syncHUD();syncInventory();fastHUD()}
         smith(kind,bought?q.name+' 각인 완료':'각인 조건을 다시 확인해 주세요.');
       }}).classList.add('forge-offer');
   }else if(kind==='magazine'){
     for(const [color,mag] of Object.entries(ThornShotgun.colors)){
       const q=ThornSmith.magazineOffer(game,color);
       tradeRow(list,{name:q.name,image:'mag-'+color,effect:q.effect,
         change:'현재 탄창 · '+(ThornShotgun.colors[game.shotgunColor]?.name||'기본 탄창'),cost:q.cost,blocked:q.blocked,action:'장착',
         onBuy:()=>{const ok=ThornSmith.buyMagazine(game,color);syncInventory();fastHUD();smith(kind,ok?mag.name+' 장착 완료':'장착 조건을 다시 확인해 주세요.')}});
     }
   }else if(kind==='potion'){
     const q=ThornSmith.potion(game);
     tradeRow(list,{name:q.name,image:'smithPotion',effect:'구매 즉시 체력을 최대 1칸 회복합니다.',
       change:'체력 '+smithValue(q.before,'')+' → '+smithValue(q.after,'칸'),cost:q.cost,
       blocked:q.before>=q.after?'체력 가득':game.coins<q.cost?'코인 부족':'',action:'구매',
       onBuy:()=>{const bought=ThornSmith.buyPotion(game,q.before);if(bought){unlockAudio();tone(350,590,.15);syncHearts();syncResources()}
         smith(kind,bought?'체력 '+smithValue(q.after-q.before,'칸')+'을 회복했습니다.':'구매 조건을 다시 확인해 주세요.')}});
   }else{
     const icons={attack:'thorn',haste:'feather',movement:'runner',health:'heart'};
     const entries=ThornSmith.options(game,kind);
     if(!entries.length)list.textContent='강화할 유물이 없습니다.';
     for(const q of entries){
       const max=q.rank===q.maxRank,before=smithValue(q.before,q.unit);
       const engraving=kind==='relic'&&engravings.active(game,q.id);
       tradeRow(list,{engraved:!!engraving,name:q.name+' +'+q.rank,image:kind==='stat'?icons[q.id]:(engraving?.art??artKey(q.id)),effect:[q.label,q.notice].filter(Boolean).join(' '),
         change:max?before:before+' → '+smithValue(q.after,q.unit),cost:q.cost,action:'강화',
         blocked:max?'MAX':q.blocked?'효과 없음':game.coins<q.cost?'코인 부족':'',onBuy:()=>{
           const offset=list.scrollTop,bought=ThornSmith.buy(game,kind,q.id,q.rank);
           if(bought){unlockAudio();tone(400,650,.15);syncHUD();syncInventory();fastHUD()}
           smith(kind,bought?q.name+' +'+(q.rank+1)+' 강화 완료':'강화 조건을 다시 확인해 주세요.',offset);
         }});
     }
   }
   if(message){const receipt=document.createElement('p');receipt.className='smith-receipt';receipt.setAttribute('role','status');receipt.textContent=message;inner.append(receipt)}
   button(actions(),'닫기',false,closeTrade);giveFocus();list.scrollTop=scroll;
 }
 function pause(){
   if(game.phase!=='play'||modal.open&&dialogKind!=='pause')return;
   openDialog('pause','일시 정지','돌아가면 멈춘 자리에서 탐사를 이어갑니다.');$('status').textContent='일시 정지';
   const row=actions();button(row,'탐사 계속',true,resume);button(row,'탐사 종료',false,confirmExit);
   button(row,'아이템 도감',false,()=>openCodex(pause));button(row,'오르골 음량',false,musicSettings);giveFocus();
 }
 function confirmExit(){
   openDialog('exit','이번 탐사를 끝낼까요?','이번에 모은 소지품과 탐사 진행 상황은 사라집니다.');
   const row=actions();button(row,'탐사 계속',true,resume);button(row,'입구로 돌아가기',false,home);giveFocus();
 }
 function resume(){unlockAudio();closeDialog();$('status').textContent='탐사 중'}
 $('pause').onclick=pause;
 function openCodex(returnTo){
   const trigger=document.activeElement;
   showThornCodex({game,inner,openDialog,giveFocus,done:()=>{
     closeDialog();
     if(returnTo)returnTo();
     else if(game.phase!=='play'&&trigger?.isConnected)trigger.focus({preventScroll:true});
   }});
 }
 $('item-codex').onclick=()=>{if(!modal.open)openCodex()};
 function guide(){
   if(modal.open)return;
   openDialog('guide','게임 안내','씨앗과 유물로 마지막 층의 수문장을 쓰러뜨리세요.');
   const list=document.createElement('ul');list.className='guide-list';
   for(const line of ['바닥 벽돌 한 장의 가로 길이는 1m입니다. 적정 사거리 안의 적을 자동으로 조준하고, 이미 조준한 적은 최대 사거리까지 공격합니다. 두 거리는 적 몸통의 가장자리까지 잽니다. 수정처럼 명중 뒤에 갈라지는 파편은 처음 맞힌 자리에서 최대 2m까지 날아갑니다. 고정된 돌과 철골은 조준을 막습니다. 바텐더의 수상한 도블린은 장애물 너머의 적도 조준합니다.','열린 문으로 걸어가세요. 이미 다녀온 방의 입구에는 밝은 민트색 발자국이 빛납니다.','공격은 유물에 따라 색과 모양이 달라집니다. 적의 주황빛 가시탄과 갈라지는 바닥을 피하세요. 왕관이 새겨진 문 너머에는 수문장이 있습니다.','가까이 다가가 공구로 화분과 나무 상자, 통, 마른 가지를 부수세요. 숨겨진 조각과 유물은 다가가면 줍습니다. 바닥에 고정된 석재와 철골 받침대는 엄폐물로 쓸 수 있어요.','적을 처치하거나 장애물을 부수면 코인이 나올 수 있어요. 금빛 항아리 옆에서 구매(E)를 눌러 음식과 팬던트를 구매하세요. 같은 상점에서 다시 살 수 있고, 음식 3개·팬던트 1개를 채운 뒤에도 기존 장비를 골라 교체할 수 있습니다.','탐험 중 대장장이를 만나면 가까이에서 구매(E)를 누르세요. 코인으로 유물과 기본 능력치를 강화하거나, 20코인에 회복 물약을 사서 체력 한 칸을 채울 수 있어요. 기사의 명예의 검이나 용병의 녹색 두건을 보유했다면 '+engravings.cost+'코인으로 탐사당 한 번 각인할 수 있어요. 기존 강화 단계는 이어집니다.', '유물 조각을 모으거나 종자고를 발견하면 보상을 고릅니다. 기본 보상 후보는 잡동사니 64%, 수상한 마법책 9%, 유물 27% 확률로 등장합니다. 마법책은 한 번에 한 종류만 장착합니다. 같은 책은 3권까지 모아 효과를 강화할 수 있어요. 다른 책을 고르고 교체를 확인하면 기존 책을 모두 내려놓고 새 책 1권으로 시작합니다. 획득 가능한 전용 유물이 있으면 유물 후보 중 한 자리에 우선 등장합니다. 잡동사니는 모을 때마다 이번 탐사의 능력치를 조금씩 높여요. 회복 아이템은 체력이 가득 차면 남겨 두었다가 돌아와도 돼요.','공격 유물은 51종, 유틸·생존 유물은 각 50종입니다. 합성되는 두 유물을 모으면 두 유물의 작동 방식이 하나로 바뀝니다. 첫 공격 유물은 기본 씨앗을 대신합니다. 장착 중인 공격 유물과 짝을 이루면 한 무기로 합쳐지고, 다른 공격 유물을 장착하려면 기존 유물을 버릴지 다시 확인해야 합니다. 전용 유물은 해당 생존자에게만 등장합니다.','레벨마다 기본 공격력이 0.05 오릅니다. 20레벨까지는 특성 포인트를 1 얻고 다음 전투에서 적의 최대 체력이 1레벨 기준으로 5%씩 늘어납니다. 진행 중인 전투는 증원과 보스 소환물까지 입장 당시 레벨을 사용합니다. 이후에는 빨간 경험치 게이지를 채울 때마다 초과 레벨과 공격력이 계속 오릅니다.','왼쪽 위 미니맵은 현재 방과 연결된 길을 보여줘요. 눌러 펼치면 클리어한 방으로 돌아갈 수 있어요. 갈림길은 다른 길과 다시 만나기도 해요. 한 층에서 보스방을 제외한 '+ThornDungeon.NORMAL_ROOM_LIMIT+'번째 방을 지나면 바로 옆에 수문장 방이 있습니다. 수문장을 쓰러뜨리고 계단에 서면 다음 층으로 내려갈 수 있습니다. 내려가기 전까지는 돌아다닐 수 있어요.','PC는 WASD로 이동하고 방향키로 조준합니다. E는 상호작용, Space는 데하·긴급 수리·지원 요청·향수·감정 방출·승부·대결투·다음!, Esc는 일시 정지입니다. 휴대폰에서는 이동 패드와 기술 버튼을 사용합니다. 장애물 곁에서는 제거, 상점·대장장이 곁에서는 구매가 표시됩니다.']){
     const li=document.createElement('li');li.textContent=line;list.append(li)
   }inner.append(list);if(game.character==='knight')swordDetails(inner);if(game.character==='mercenary')hoodDetails(inner);button(actions(),'확인',true,()=>{closeDialog();if(game.phase==='play')$('status').textContent='탐사 중'});giveFocus();
 }
 $('guide').onclick=guide;
 function journeyStats(){
   const t=Math.floor(game.elapsed);
   return '발견한 방 '+game.visited+'개 · 처치 '+game.kills+'마리 · '+Math.floor(t/60)+'분 '+(t%60)+'초';
 }
 function end(){
   const won=game.phase==='won';$('status').textContent=won?'탐사 완료':'탐사 종료';$('pause').hidden=true;
   if(won){
     openDialog('ending','유리 지붕 너머로','마지막 가시가 힘을 잃자 천장에 엉켜 있던 뿌리가 풀립니다. '+(game.character==='gardener'?'정원사는 흙 속에 남은 작은 씨앗 하나를 공구함에 담습니다.':'흙 속에 남은 작은 씨앗 하나를 챙겨 온실을 떠납니다.'));
     const image=document.createElement('div');image.className='ending-image';inner.prepend(image);
     button(actions(),'온실 밖으로',true,epilogue);
   }else{
     openDialog('end','온실에 밤이 내렸습니다',game.theme.label+' '+game.room.name+'에서 발걸음이 멈췄습니다.');
     addStats();const row=actions();button(row,'다시 도전',true,retry);button(row,'입구로',false,home);
   }
   giveFocus();
 }
 function addStats(){const el=document.createElement('div');el.className='ending-stats';el.textContent=journeyStats();inner.append(el)}
 function epilogue(){
   openDialog('end','가시가 걷힌 아침','다음 봄, 온실 입구에 흰 꽃이 피었습니다. '+roster[game.character].name+(game.character==='mercenary'?'이':'가')+' 지하에서 가져온 씨앗은 더 이상 가시를 틔우지 않았습니다.');
   const image=document.createElement('div');image.className='ending-image';
   image.classList.add('dawn');
   const tag=document.createElement('span');tag.className='ending-marker';tag.textContent='가시온실 · 에필로그';inner.prepend(image,tag);addStats();
   const row=actions();button(row,'입구로',true,home);button(row,'새로 도전',false,retry);giveFocus();
 }
 function stairs(){
   openDialog('stairs','아래층으로 내려갈까요?','내려가면 이 층으로 돌아올 수 없습니다. 모은 소지품과 남은 체력은 그대로 가져갑니다.');
   const row=actions();
   button(row,'내려가기',true,()=>{if(game.descend()){closeDialog();events();paint.draw(game);fastHUD()}});
   button(row,'더 둘러보기',false,()=>{game.stay();closeDialog()});giveFocus();
 }
 function events(){
   const pending=game.events.splice(0);
   const perfumeGuarded=pending.some(e=>e.type==='perfumeGuard');
   if(pending.some(e=>['enter','clear','guardian','chosen'].includes(e.type)))drawLocalMap();
   if(pending.some(e=>e.type==='leech'))syncHearts();
   for(const e of pending){
     if(e.type==='enter'){
       syncHUD();syncMusic();if(e.fresh)tone(300,380,.12,.025);
       if(game.room.type==='start')notify(e.fresh?(game.floor?'낯선 바람이 계단 아래에서 불어옵니다.':'열린 문으로 이동하세요. 화분 곁에서 제거를 누르세요.'):'지나온 발자국이 남아 있습니다.',3.5);
       else if(game.room.type==='rest')notify(game.room.drops.some(d=>d.kind==='well')?'샘에 다가가면 잃은 체력을 회복해요.':'달빛 샘은 잠잠합니다.');
       else if(['mini','mid'].includes(game.room.type)&&!game.room.clear)notify(game.room.name+' · '+game.enemies[0].profile.name,2.7);
       else if(game.room.type==='boss')notify(game.room.clear?'계단에서 아래층으로 내려갈 수 있어요.':game.room.name+' 등장',2.3);
       else if(game.room.type==='vault'&&game.room.drops.some(d=>d.kind==='relic'))notify('받침대에 씨앗 하나가 놓여 있습니다.');
       else if(game.room.type==='store'&&e.fresh)notify('금빛 항아리에 다가가 구매를 누르면 상점이 열립니다.');
       else if(!e.fresh)notify('지나온 방입니다.',1.1);
     }
     if(e.type==='execute')notify('포크 처형 · 공격 속도 상승',1.2);
     if(e.type==='chosen'){
       syncInventory();syncHUD();
       tone(440,720,.19);
       notify(e.combos?.length?'조합 완성 · '+e.combos.map(c=>c.name).join(', '):items[e.key].name+' 획득')}
     if(e.type==='xp'){
       if(e.levels||e.overflow){syncHUD();tone(440,760,.19);notify(e.overflow?'초과 레벨 +'+game.overflowLevel+' · 공격력 상승':'레벨 '+game.level+' · 공격력 상승 · 특성 +'+e.levels,2.7)}
       else syncGrowth();
     }
     if(e.type==='coin')syncResources();
     if(e.type==='shop')shop();
     if(e.type==='smith')smith();
     if(e.type==='purchase'){syncHUD();syncInventory();notify(items[e.id].name+(items[e.id].kind==='food'?' 먹음':' 착용'))}
     if(e.type==='repair')tone(240,710,.18,.035,'triangle');
     if(e.type==='emotion'){const joy=e.kind==='joy';notify(joy?'찬사받는 피날레 · 접은 우산을 휘두르며 가까운 적을 끌어당깁니다.':'혹평받는 피날레 · 좌우로 벽을 밀어 석고상을 깨고 주변 적을 기절시키세요.',1.8);tone(joy?480:450,joy?690:310,.25,.025)}
     if(e.type==='hallOpen'){tone(784,785,.34,.025);tone(1568,1550,.26,.014,'triangle',.05);tone(493,496,.67,.013,'sine',.12)}
     if(e.type==='hallChord'&&music&&score.volume>0){tone(370,372,.8,.033*score.volume,'triangle');tone(554,556,.82,.025*score.volume,'sine',.06)}
     if(e.type==='hallDenied'){
       stock.classList.remove('honor-denied');void stock.offsetWidth;stock.classList.add('honor-denied');
     }
     if(e.type==='hallPledge'){if(e.slot!==null)spendFlash(e.slot,'honor-pledge');tone(105,52,.17,.045)}
     if(e.type==='hallGuard'){spendFlash(e.slot,'honor-block');tone(1080,530,.12,.028,'triangle')}
     if(e.type==='duelStrike'){const final=e.final;tone(800+e.stage*100,final?275:410,.065,.018,'sawtooth');tone(final?2110:1500,980,final?.17:.065,.014,'triangle')}
     if(e.type==='hallClose'){tone(1320,260,.14,.023,'sawtooth');tone(990,1480,.33,.021,'sine',.105);if(e.hit)tone(177,72,.19,.035,'triangle',.14)}
     if(e.type==='perfume')tone(600,840,.22,.025);
     if(e.type==='perfumeGuard'){syncHearts();tone(760,440,.19,.03);notify('잔향이 피해를 막았습니다.',1.3)}
     if(e.type==='supportCall')tone(380,850,.18,.025);
     if(e.type==='airImpact'&&e.index%3===0)tone(124,52,.09,.018,'triangle');
     if(e.type==='willHeal'){syncHearts();const h=$('hearts');h.classList.remove('will-recovery');void h.offsetWidth;h.classList.add('will-recovery');tone(380,620,.14,.018)}
     if(e.type==='shard'){syncHUD();tone(480,640,.10);notify('유물 조각 획득',1)}
     if(e.type==='heal'){syncHUD();tone(350,590,.15);notify('체력을 회복했습니다.',1.4)}
     if(e.type==='break')tone(170,75,.1,.04,'triangle');
     if(e.type==='toolMiss')notify('부술 물건 가까이에서 공구를 사용하세요.',1.1);
     if(e.type==='clear'){
       syncMusic();tone(380,510,.12);
       if(game.room.smith)notify('대장장이 가까이에서 구매를 눌러 강화를 의뢰하세요.',2.7);
       else notify('문이 열렸습니다.',1.3);
     }
     if(e.type==='reinforcements'){tone(170,250,.15);notify('또 다른 무리가 다가옵니다.',1.4)}
     if(e.type==='shield')notify('수문장이 뿌리로 몸을 감쌉니다. 연결된 봉오리를 부수세요.',3);
     if(e.type==='unshield')notify('뿌리가 풀렸어요. 수문장을 다시 공격할 수 있습니다.',2);
     if(e.type==='guardian'){syncMusic();tone(380,690,.3);notify('수문장이 쓰러졌습니다. 중앙 계단이 열렸어요.',4)}
     if(e.type==='stairs')stairs();
     if(e.type==='dash')tone(320,110,.12,.035,'triangle');
     if(e.type==='hurt'){if(!perfumeGuarded&&!e.honorGuarded)tone(170,65,.18,.075,'triangle');syncHUD()}
     if(e.type==='swing')tone(210,86,.085,.018,'triangle');
     if(e.type==='scatter')tone(320,72,.095,.024,'square');
     if(e.type==='shot')tone(430,160,.065,.013,'triangle');
     if(e.type==='enemyShot')tone(165,90,.10,.025);
     if(e.type==='reward'){tone(480,700,.19,.05);rewards()}
     if(e.type==='end'){syncHUD();tone(game.phase==='won'?330:190,game.phase==='won'?660:75,.35,.05);end()}
   }
 }
 $('start').onclick=characters;
 const used=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyE']);
 window.addEventListener('keydown',e=>{
   if(e.code==='Escape'&&!modal.open&&game.phase==='play'){e.preventDefault();pause();return}
   if(game.phase!=='play'||modal.open||!used.has(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target!==$('dash'))return;
   e.preventDefault();if(e.code==='Space'&&!e.repeat&&!keys.has(e.code)&&!dashButton.disabled)requestSkill();keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)pendingTool=true;
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 modal.addEventListener('cancel',e=>{
   e.preventDefault();
   if(dialogKind==='codex'){inner.querySelector('[data-codex-back]').click();return}
   if(dialogKind==='volume'){inner.querySelector('[data-close-volume]').click();return}
   if(dialogKind==='minimap'){closeDialog();return}
   if(['pause','exit'].includes(dialogKind))resume();
   if(dialogKind==='replace'){inner.querySelector('[data-cancel-swap]').click();return}
   if(dialogKind==='shop'||dialogKind==='smith'){closeTrade();return}
   if(dialogKind==='characters'||dialogKind==='guide'||dialogKind==='talents')closeDialog();
   if(dialogKind==='stairs'){game.stay();closeDialog()}
 });
 function quiet(){foreground=false;syncMusic();if(game.phase==='play'&&!modal.open)pause();clearInput()}
 function foregrounded(){foreground=true;syncMusic()}
 window.addEventListener('blur',quiet);window.addEventListener('focus',foregrounded);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();else foregrounded()});
 window.addEventListener('pagehide',quiet);window.addEventListener('pageshow',foregrounded);
 const stick=$('stick');
 function setStick(e){
   const box=stick.getBoundingClientRect(),radius=box.width*.40;
   const x=(e.clientX-box.left-box.width/2)/radius,y=(e.clientY-box.top-box.height/2)/radius;
   const n=Math.hypot(x,y);vec.x=n<.15?0:x/Math.max(1,n);vec.y=n<.15?0:y/Math.max(1,n);
   stick.firstElementChild.style.transform='translate('+vec.x*radius*.73+'px,'+vec.y*radius*.73+'px)';
 }
 stick.addEventListener('pointerdown',e=>{if(stickPointer!==null||modal.open)return;e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);setStick(e)});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)setStick(e)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,e=>{if(e.pointerId===stickPointer)resetStick()});
 function bindAction(button,request){
   const press=()=>{if(!button.disabled&&!button.hidden&&!modal.open&&game.phase==='play')request()};
   button.addEventListener('pointerdown',e=>{e.preventDefault();press()});
   button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)press()});
 }
 bindAction(dashButton,requestSkill);
 bindAction(toolButton,()=>{pendingTool=true});

 function tick(now){
   if(!last)last=now;const delta=Math.min((now-last)/1000,.1);last=now;
   if(game.phase==='play'&&!modal.open){
     acc+=delta;
     while(acc>=1/60&&game.phase==='play'&&!modal.open){
       game.step(1/60,{x:vec.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),y:vec.y+Number(keys.has('KeyS'))-Number(keys.has('KeyW')),ax:Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),ay:Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),dash:pendingDash,tool:pendingTool});
       pendingDash=Math.max(0,pendingDash-1);pendingTool=false;acc-=1/60;events();
     }
     if(toastTime>0){toastTime-=delta;if(toastTime<=0)$('notice').hidden=true}
     paint.draw(game);fastHUD();
   }else acc=0;
   requestAnimationFrame(tick);
 }
 soundButton();screen(false);syncInventory();syncHUD();requestAnimationFrame(tick);
})();
