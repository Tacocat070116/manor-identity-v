import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encounters, shuffleEncounters, roundStages} from './dist/arcade-events.js';
import {mountSurprise, encounterTiming} from './dist/arcade.js';
import {mountArcade} from './dist/arcade-lobby.js';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

class Element {
 handlers=new Map();
 dataset={};children=[];attributes={};hidden=false;
 style={setProperty:(key,value)=>{this.style[key]=value;}};
 addEventListener(type,fn){this.handlers.set(type,fn);}
 removeEventListener(type){this.handlers.delete(type);}
 emit(type,detail={}){this.handlers.get(type)?.({target:this,preventDefault(){},...detail});}
 setAttribute(key,value){this.attributes[key]=value;}
 closest(key){return key==='button'?this:null;}
 contains(){return false;}
 append(child){this.children.push(child);}
 remove(){}
 focus(){}
}

function setup(difficulty='nightmare') {
 const root=new Element(), doc=new Element(), win=new Element();
 const nodes=new Map(),timers=new Map(),frames=new Map();
 let now=0,serial=0;
 const el=selector=>{
  if(!nodes.has(selector))nodes.set(selector,new Element());
  return nodes.get(selector);
 };
 root.ownerDocument=doc;doc.defaultView=win;doc.documentElement=new Element();doc.body=new Element();
 root.querySelector=el;root.querySelectorAll=doc.querySelectorAll=()=>[];
 doc.querySelector=()=>null;doc.createElement=()=>new Element();
 el('.px-hearts').children=[new Element(),new Element(),new Element()];
 el('.px-lanes').firstElementChild=new Element();
 Object.assign(win,{
  performance:{now:()=>now},
  MutationObserver:class{observe(){} disconnect(){}},
  setTimeout(fn,delay){timers.set(++serial,{fn,at:now+delay});return serial;},
  clearTimeout(id){timers.delete(id);},
  requestAnimationFrame(fn){frames.set(++serial,fn);return serial;},
  cancelAnimationFrame(id){frames.delete(id);}
 });
 let cleanup;
 const dispose=()=>cleanup?.();
 function advance(ms){
  now+=ms;
  for(const [id,timer] of [...timers])if(timer.at<=now){timers.delete(id);timer.fn();}
  for(const [id,fn] of [...frames]){frames.delete(id);fn(now);}
 }
 const target=el('.px-primary'), controls=el('.px-inputs');
 function touch(side){
  if(!cleanup){cleanup=mountSurprise(root,difficulty,()=>{});return;}
  target.dataset.side=side;
  const e={target,button:0,pointerId:1,isPrimary:true};
  controls.emit('pointerdown',e);
  controls.emit('pointerup',e);
  controls.emit('click',{target,detail:0});
 }
 function release(){
  for(let i=0;i<2 && el('.px-cabinet').dataset.phase==='warning';i++){
   assert.equal(timers.size,1);
   advance([...timers.values()][0].at-now);
  }
  assert.equal(el('.px-cabinet').dataset.phase,'active');
 }
 return {root,el,doc,win,advance,release,elapse:ms=>{now+=ms;},touch,dispose,timers,frames,phase:()=>el('.px-cabinet').dataset.phase};
}

test('game selection opens its guide before difficulty and supports returning after play',()=>{
 const x=setup(), leave=mountArcade(x.root);
 const choose=dataset=>{
  const button=new Element();Object.assign(button.dataset,dataset);
  x.root.emit('click',{target:button});
 };
 assert.match(x.root.innerHTML,/data-game="surprise"/);
 assert.match(x.root.innerHTML,/data-game="thornhouse"/);
 choose({game:'thornhouse'});
 assert.match(x.root.innerHTML,/가시온실 입장/);
 for(const {name} of Object.values(loadThornhouse('ThornSurvivors.roster')))assert.ok(x.root.innerHTML.includes(name),name);
 assert.ok(x.root.innerHTML.includes('href="./arcade/thornhouse/"'));
 const gamePage=new URL('./dist/arcade/thornhouse/index.html',import.meta.url);
 const gameHTML=readFileSync(gamePage,'utf8');
 assert.match(gameHTML,/id="start"/);
 for(const [,file] of gameHTML.matchAll(/(?:src|href)="([^"]+)"/g)){
  assert.ok(!file.startsWith('/')&&!file.includes(':'),file);
  assert.ok(readFileSync(new URL(file,gamePage)).length>0,file);
 }
 assert.doesNotMatch(x.root.innerHTML,/하트 3개|data-mode=/);
 choose({lobby:'back'});
 assert.doesNotMatch(x.root.innerHTML,/data-mode=/);
 choose({game:'surprise'});assert.match(x.root.innerHTML,/교정과 조율/);
 choose({lobby:'start'});assert.match(x.root.innerHTML,/난이도 선택/);
 for(const mode of ['normal','hard','nightmare'])assert.ok(x.root.innerHTML.includes('data-mode="'+mode+'"'));
 choose({lobby:'back'});assert.match(x.root.innerHTML,/게임 안내/);
 choose({lobby:'start'});choose({mode:'hard'});
 assert.equal(x.phase(),'warning');assert.match(x.root.innerHTML,/어려움 최고/);
 x.el('.px-stop').emit('click');assert.equal(x.phase(),'over');
 x.el('.px-select-game').emit('click');assert.match(x.root.innerHTML,/data-game="surprise"/);
 choose({game:'surprise'});choose({lobby:'start'});choose({mode:'nightmare'});
 assert.equal(x.phase(),'warning');assert.match(x.root.innerHTML,/악몽 최고/);
 leave();assert.equal(x.timers.size+x.frames.size,0);assert.equal(x.doc.documentElement.dataset.arcade,undefined);
});

function generator(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

function startWith(t,card,accept=()=>true){
 for(let seed=1;seed<10000;seed++){
  const random=generator(seed);
  if(shuffleEncounters(random)[0]!==card)continue;
  const stages=roundStages(card,'nightmare',random);
  if(!accept(stages))continue;
  t.mock.method(Math,'random',generator(seed));
  return stages;
 }
 assert.fail('No matching deal for '+card.name);
}

test('each deck deals every encounter exactly once and changes between games',()=>{
 const names=encounters.map(e=>e.hunter+'/'+e.name);
 assert.equal(new Set(names).size,38);
 assert.equal(new Set(encounters.map(e=>e.kind)).size,5);
 const first=shuffleEncounters(()=>0), last=shuffleEncounters(()=>.999);
 assert.deepEqual(new Set(first),new Set(encounters));
 assert.deepEqual(new Set(last),new Set(encounters));
 assert.notDeepEqual(first,last);
 assert.notEqual(shuffleEncounters(()=>0,first[0].kind)[0].kind,first[0].kind);
});

test('a full nightmare deck plays every opener and its complete random chain',()=>{
 const x=setup(), seen=new Map();let total=0,stagesPlayed=0;
 x.touch();
 while(Number(x.el('[data-round]').textContent)<=encounters.length){
  assert.ok(++stagesPlayed<=encounters.length*3);
  const board=x.el('.px-cabinet'), {kind,variant}=board.dataset;
  assert.equal(x.phase(),board.dataset.rush==='return'?'active':'warning');
  const performer=x.el('.px-performer');
  assert.equal(performer.hidden,['butterfly','pallet','gate','cipher'].includes(board.dataset.effect));
  const warningRow=performer.style['--row'];
  if(variant==='fusion')assert.equal(x.el('[data-name]').textContent,'조각상');
  x.release();
  assert.equal(x.phase(),'active');
  const title=x.el('[data-name]').textContent;
  const label=x.el('[data-hunter]').textContent;
  const round=Number(x.el('[data-round]').textContent);
  if(!seen.has(round))seen.set(round,label.includes(' · ')?label.split(' · ')[0]:title);
  if(variant==='fusion')assert.equal(title,'숭고의 형상');
  const encounter=encounters.find(e=>e.name===title);
  const window=encounterTiming(encounter,Number(x.el('[data-round]').textContent),1,'nightmare').window;
  assert.equal(board.dataset.effect,encounter.effect);
  assert.equal(performer.style['--row'],warningRow);
  assert.doesNotMatch(label,/\d+\/\d+/);
  assert.equal(board.dataset.performance,'strike');
  total+=['beat','gauge'].includes(kind)?2:1;
  if(kind==='lane')x.touch(board.dataset.side);
  else if(kind==='tap')x.touch();
  else if(kind==='dodge'){
   x.advance(board.dataset.ready?10:parseFloat(board.style['--travel'])-window+10);assert.equal(board.dataset.ready,'yes');x.touch();
  }
  else {
   const stages=variant==='double'?2:1;
   for(let i=0;i<stages;i++){
    const meter=x.el('.px-meter').style;
    const center=(parseFloat(meter['--start'])+parseFloat(meter['--width'])/2)/100;
    x.advance(parseFloat(board.style['--travel'])*(variant==='reverse'?1-center:center));
    x.touch();
    if(i+1<stages)assert.equal(x.phase(),'active');
   }
  }
  assert.equal(x.phase(),'result',title);
  assert.equal(board.dataset.hit,'yes',title);
  x.advance(1200);
 }
 assert.ok(stagesPlayed>=encounters.length*2);assert.deepEqual(new Set(seen.values()),new Set(encounters.map(card=>card.name)));
 assert.equal(x.el('[data-round]').textContent,'39');
 assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 3개');
 assert.equal(Number(x.el('[data-score]').textContent),total);
 x.dispose();
 assert.equal(x.timers.size+x.frames.size,0);
 assert.equal(x.doc.documentElement.dataset.arcade,undefined);
});

test('background suspends the same encounter and each early touchscreen input costs only one heart',()=>{
 const x=setup();x.touch();const name=x.el('[data-name]').textContent;
 x.doc.hidden=true;x.doc.emit('visibilitychange');x.advance(12000);
 assert.equal(x.phase(),'paused');
 x.doc.hidden=false;x.touch();assert.equal(x.phase(),'warning');
 assert.equal(x.el('[data-name]').textContent,name);
 for(const lives of [2,1,0]){
  x.touch();
  assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 '+lives+'개');
  x.advance(1150);
 }
 assert.equal(x.phase(),'over');x.touch();
 assert.equal(x.el('[data-round]').textContent,'1');
 assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 3개');
 x.dispose();
});

test('dodge opens at impact and closes at the deadline, including between animation frames',t=>{
 t.mock.method(Math,'random',()=>.999);
 const move=encounters.find(e=>e.effect==='statue'), timing=encounterTiming(move,1,.86+.999*.30,'nightmare');
 for(const [delay,hit] of [[0,false],[timing.hitAt-1,false],[timing.hitAt,true],[timing.duration-1,true],[timing.duration,false]]){
  const x=setup();x.touch();x.release();
  assert.equal(x.el('.px-cabinet').dataset.effect,'statue');
  x.elapse(delay);
  x.touch();assert.equal(x.el('.px-cabinet').dataset.hit,hit?'yes':'no');
  x.dispose();
 }
});

for(const name of ['찰나의 생멸','연이은 생멸','밀랍 사격','사진관의 섬광']){
 test(name+' scores on first contact and ignores a release in the next round',t=>{
  const card=encounters.find(e=>e.name===name);
  assert.equal(card.kind,'tap');startWith(t,card);
  const x=setup();x.touch();x.release();x.advance(137);
  const target=x.el('.px-primary'), controls=x.el('.px-inputs');
  const pointer={target,button:0,pointerId:7,isPrimary:true};
  assert.equal(x.el('.px-meter').hidden,true);
  controls.emit('pointerdown',pointer);
  assert.equal(x.phase(),'result');assert.match(x.el('.px-dialogue strong').textContent,/137ms$/);
  assert.equal(x.el('[data-score]').textContent,'1');
  x.advance(1200);assert.equal(x.phase(),'warning');
  controls.emit('pointerup',pointer);controls.emit('click',{target,detail:1});
  assert.equal(x.phase(),'warning');assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 3개');
  x.dispose();
 });
}

test('one keypress or assistive click blocks a chain attack, within the reaction window',t=>{
 const card=encounters.find(e=>e.name==='암실에서 탈출');
 for(const input of ['Space','Enter','click','early','timeout']){
  const [,next]=startWith(t,card);
  const x=setup();x.touch();
  const target=x.el('.px-primary');
  assert.equal(x.el('.px-cabinet').dataset.kind,'tap');
  if(input==='early')x.touch();
  else{
   x.release();
   const duration=parseFloat(x.el('.px-cabinet').style['--travel']);
   x.advance(input==='timeout'?duration:duration-1);
   if(input==='click')x.el('.px-inputs').emit('click',{target,detail:0});
   else if(input!=='timeout'){
    x.doc.emit('keydown',{target,code:input,repeat:true});assert.equal(x.phase(),'active');
    x.doc.emit('keydown',{target,code:input,repeat:false});
   }
  }
  const success=input!=='early'&&input!=='timeout';
  assert.equal(x.phase(),'result');assert.equal(x.el('[data-score]').textContent,success?'1':'0');
  assert.equal(x.el('.px-hearts').attributes['aria-label'],success?'남은 하트 3개':'남은 하트 2개');
  x.advance(1200);
  if(success){assert.equal(x.el('[data-hunter]').textContent,'암실에서 탈출 · '+next.move.hunter);assert.equal(x.el('.px-cabinet').dataset.effect,next.move.effect);}
  else assert.equal(x.el('[data-round]').textContent,'2');
  x.dispose();
 }
});

test('the higher speed has a playable floor and previous records are shown separately',t=>{
 for(const e of encounters.filter(e=>!e.openers)){
  const first=encounterTiming(e,1), last=encounterTiming(e,21);
  assert.ok(last.duration<first.duration);
  assert.deepEqual(encounterTiming(e,90),last);
  if(['rocket','lizard','wheel'].includes(e.effect)){
   assert.equal(first.hitAt,0);assert.equal(last.duration,last.contactAt+80);
  }else{
   assert.equal(first.window,400);assert.equal(last.window,360);
   if(e.kind==='dodge')assert.equal(last.duration-last.hitAt,360);
  }
 }
 const store=new Map([['manor-arcade-surprise-best-v1','81'],['manor-arcade-surprise-nightmare-v1','7']]);
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>store.get(key)}});
 t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
 const x=setup();x.touch();
 assert.equal(x.el('[data-best]').textContent,'0');assert.match(x.el('[data-legacy]').textContent,/이전 악몽 최고 기록 · 7점/);assert.match(x.el('[data-legacy]').textContent,/81점/);
 x.dispose();
});


test('all openers can lead to every other skill and to both nightmare chain lengths',()=>{
 const moves=encounters.filter(card=>!card.openers);
 const random=generator(14);
 for(const card of encounters){
  const openings=new Set(), followers=new Set(), lengths=new Set();
  for(let run=0;run<2000;run++){
   const stages=roundStages(card,'nightmare',random);
   lengths.add(stages.length);
   openings.add(stages[0].move);
   followers.add(stages[1].move);
   assert.ok(stages.every(stage=>moves.includes(stage.move)));
  }
  assert.deepEqual(openings,new Set(card.openers||[card]));
  assert.deepEqual(followers,new Set(moves),card.name);
  assert.deepEqual(lengths,new Set([2,3]));
 }
});

test('resuming an interrupted warning retains its cues and orientation',()=>{
 const x=setup();x.touch();
 const board=x.el('.px-cabinet');
 const state=()=>[board.dataset.facing, board.dataset.side,board.style['--tell'],x.el('[data-name]').textContent];
 const before=state();
 x.doc.hidden=true;x.doc.emit('visibilitychange');x.doc.hidden=false;
 x.touch();assert.equal(x.phase(),'warning');assert.deepEqual(state(),before);
 x.dispose();
});

test('a pending attack survives pause and failing it ends the route with one lost heart',t=>{
 const route=encounters.find(card=>card.name==='판자 뒤의 매복');
 const [,next]=startWith(t,route);
 const x=setup();x.touch();x.release();
 const board=x.el('.px-cabinet');x.touch(board.dataset.side);
 assert.equal(x.phase(),'result');assert.equal(x.el('[data-score]').textContent,'1');
 x.doc.hidden=true;x.doc.emit('visibilitychange');x.advance(5000);
 x.doc.hidden=false;x.touch();assert.equal(x.phase(),'result');x.advance(760);
 assert.equal(x.phase(),'warning');assert.equal(x.el('[data-hunter]').textContent,'판자 뒤의 매복 · '+next.move.hunter);
 x.touch();x.advance(1200);
 assert.equal(x.el('[data-round]').textContent,'2');
 assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 2개');
 assert.equal(x.el('[data-score]').textContent,'1');x.dispose();
});

test('the 700 ms appearance is followed by an independent 800–3000 ms wait',t=>{
 for(const [random,wait] of [[0,800],[.5,1900],[.9999999,3000]]){
  t.mock.method(Math,'random',()=>random);
  const x=setup();x.touch();
  assert.equal(x.el('.px-cabinet').style['--tell'],'700ms');
  x.advance(700);assert.equal(x.phase(),'warning');
  x.advance(wait-1);assert.equal(x.phase(),'warning');
  x.advance(1);assert.equal(x.phase(),'active');x.dispose();
 }
});

test('rocket, falling Luchino and wheel accept Dead Hard on entry and show an early press',t=>{
 for(const name of ['로켓 돌진','치명 추격','가시 바퀴 돌진']){
  const card=encounters.find(e=>e.name===name);
  assert.equal(card.kind,'dodge');assert.equal(encounterTiming(card,1).hitAt,0);
  for(const early of [false,true]){
   startWith(t,card);
   const x=setup(), board=x.el('.px-cabinet');x.touch();assert.equal(x.el('.px-primary').textContent,'데하');
   if(!early){x.release();assert.equal(board.dataset.ready,'yes');x.advance(76);}
   x.touch();assert.equal(board.dataset.dodged,'yes');assert.equal(board.dataset.hit,early?'no':'yes');
   assert.equal(x.el('[data-average]').textContent,early?'—':'76');
   x.advance(1200);assert.equal(board.dataset.dodged,undefined);x.dispose();
  }
 }
});

test('every lane keeps the danger side hidden until the common floor cue',t=>{
 for(const card of encounters.filter(e=>!e.openers&&e.kind==='lane')){
  for(const correct of [true,false]){
   startWith(t,card);const x=setup(), board=x.el('.px-cabinet');x.touch();
   const cue=x.el('.px-floor-cue');
   assert.equal(board.dataset.side,undefined);assert.equal(cue.textContent,'');
   x.el('.px-pause').emit('click');x.advance(500);x.el('.px-resume').emit('click');
   assert.equal(board.dataset.side,undefined);
   x.release();const safe=board.dataset.side;
   assert.ok(['left','right'].includes(safe));
   assert.equal(cue.textContent,safe==='left'?'오른쪽 바닥이 위험해요.':'왼쪽 바닥이 위험해요.');
   assert.match(x.el('.px-dialogue strong').textContent,/붉은 구역의 반대쪽/);
   assert.doesNotMatch(x.el('.px-dialogue strong').textContent,/왼쪽|오른쪽/);
   x.advance(120);x.touch(correct?safe:(safe==='left'?'right':'left'));
   assert.equal(board.dataset.hit,correct?'yes':'no');x.dispose();
  }
 }
});

test('rush contact gives a visible approach and the wheel always arrives before the rocket',()=>{
 const move=effect=>encounters.find(e=>e.effect===effect);
 for(const [mode,expected] of [['normal',690],['hard',650],['nightmare',553]]){
  assert.equal(encounterTiming(move('lizard'),1,1,mode).contactAt,expected);
 }
 for(const level of [1,10,21,90]){
  for(const pace of [.86,1,1.16]){
   const [wheel,rocket,lizard]=['wheel','rocket','lizard'].map(k=>encounterTiming(move(k),level,pace,'hard'));
   assert.ok(wheel.contactAt>=395&&wheel.contactAt<=515);
   assert.ok(rocket.contactAt>=555);
   assert.ok(lizard.contactAt>=550&&lizard.contactAt<=730);
   for(const t of [wheel,rocket,lizard]){
    assert.equal(t.hitAt,0);assert.equal(t.duration,t.contactAt+80);
   }
  }
 }
});

test('all dodge attacks reach the contact pose on the same clock used by input',t=>{
 for(const card of encounters.filter(e=>!e.openers&&e.kind==='dodge')){
  const [stage]=startWith(t,card);const x=setup();x.touch();x.release();
  const b=x.el('.px-cabinet'),part=['.px-performer','.px-cast','.px-foe'].map(x.el).find(el=>el.dataset.flight===card.effect);
  const {hitAt:cueAt,contactAt,duration}=encounterTiming(card,1,stage.pace,'nightmare');
  assert.equal(Number.parseFloat(b.style['--travel']),duration);
  if(cueAt){
   x.advance(cueAt-1);assert.equal(b.dataset.ready,undefined);
   x.advance(1);assert.equal(b.dataset.ready,'yes');assert.equal(part.style['--clearance'],.32);
  }
  x.advance(contactAt-cueAt);
  assert.equal(Number(part.style['--flight']),1);assert.ok(Number(part.style['--clearance'])===0);
  assert.equal(part.style['--attack-pose'],'80%');
  x.el('.px-pause').emit('click');x.advance(900);x.el('.px-resume').emit('click');
  x.touch();assert.equal(b.dataset.hit,'yes');x.dispose();
 }
});

test('pausing preserves a pending cue and excludes paused time from a measured reaction',t=>{
 startWith(t,encounters.find(e=>e.name==='찰나의 생멸'));
 const x=setup(), board=x.el('.px-cabinet');x.touch();x.advance(1000);
 const due=[...x.timers.values()][0].at;
 x.el('.px-pause').emit('click');assert.equal(x.phase(),'paused');assert.equal(x.el('.px-pause-menu').hidden,false);
 x.advance(6000);x.el('.px-resume').emit('click');assert.equal(x.phase(),'warning');
 x.advance(due-1001);assert.equal(x.phase(),'warning');x.advance(1);assert.equal(x.phase(),'active');
 x.advance(102);x.el('.px-pause').emit('click');x.advance(5000);x.el('.px-resume').emit('click');x.advance(31);
 x.touch();assert.equal(board.dataset.hit,'yes');assert.equal(x.el('[data-average]').textContent,'133');
 x.dispose();
});

test('each displayed calibration crossing gets one reaction sample, including double inputs',t=>{
 startWith(t,encounters.find(e=>e.name==='연속 교정'));
 const x=setup();x.touch();x.release();
 const board=x.el('.px-cabinet'), meter=x.el('.px-meter').style;
 for(const [n,afterFirstFrame] of [10,30].entries()){
  const span=parseFloat(board.style['--travel']), start=parseFloat(meter['--start'])/100;
  x.advance(span*start+1);x.advance(afterFirstFrame);x.touch();
  assert.equal(x.el('[data-average]').textContent,n?'20':'10');
 }
 assert.equal(board.dataset.hit,'yes');
 x.el('.px-pause').emit('click');x.el('.px-restart').emit('click');
 assert.equal(x.phase(),'warning');assert.equal(x.el('[data-average]').textContent,'—');
 assert.equal(x.el('[data-score]').textContent,'0');assert.equal(x.el('[data-round]').textContent,'1');
 x.dispose();
});

test('stop cancels the game from any live phase and cannot lose a heart or start another round',t=>{
 for(const when of ['warning','active','paused','result']){
  startWith(t,encounters.find(e=>e.name==='밀랍 사격'));
  const x=setup();x.touch();
  if(when!=='warning')x.release();
  if(when==='paused')x.el('.px-pause').emit('click');
  if(when==='result'){x.advance(87);x.touch();}
  x.el('.px-stop').emit('click');assert.equal(x.phase(),'over');
  x.advance(10000);assert.equal(x.phase(),'over');
  assert.equal(x.el('[data-score]').textContent,when==='result'?'1':'0');
  assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 3개');
  assert.equal(x.timers.size+x.frames.size,0);
  x.touch();assert.equal(x.phase(),'warning');assert.equal(x.el('[data-average]').textContent,'—');
  x.dispose();
 }
});

test('each arcade sheet has one correctly sized cell per pose',()=>{
 for(const [file,cols,rows,size] of [
  ['cast-motion',6,9,64],['skill-motion',6,20,48],['encounter-motion',6,6,48],['gardener-portrait',1,1,64],['cast-skills',6,23,64]
 ]){
  const png=readFileSync(new URL('./dist/assets/arcade/'+file+'.png',import.meta.url));
  assert.equal(png.toString('ascii',12,16),'IHDR',file);
  assert.equal(png.readUInt32BE(16),cols*size,file);
  assert.equal(png.readUInt32BE(20),rows*size,file);
 }
});

test('each solo skill selects the matching row of performer poses',t=>{
 const effects=new Map();
 const selfRendered=new Set(['butterfly','pallet','gate','cipher']);
 for(const card of encounters.filter(card=>!card.openers)){
  startWith(t,card);
  const x=setup();x.touch();
  const performer=x.el('.px-performer');
  assert.equal(performer.hidden,selfRendered.has(card.effect),card.name);
  if(!performer.hidden){
   const row=parseFloat(performer.style['--row'])*22/100;
   assert.ok(Math.abs(row-Math.round(row))<1e-8 && row>=0 && row<=22,card.name);
   if(effects.has(card.effect))assert.equal(row,effects.get(card.effect));
   effects.set(card.effect,row);
  }
  x.dispose();
 }
 assert.equal(new Set(effects.values()).size,23);
});

test('the conductor repeats the downbeat at each playable note',t=>{
 startWith(t,encounters.find(card=>card.name==='두 박자 조율'));
 const x=setup();x.touch();x.release();
 const board=x.el('.px-cabinet'),meter=x.el('.px-meter').style;
 for(let note=0;note<2;note++){
  assert.equal(board.dataset.downbeat,undefined);
  const middle=(parseFloat(meter['--start'])+parseFloat(meter['--width'])/2)/100;
  x.advance(middle*parseFloat(board.style['--travel']));
  assert.equal(board.dataset.downbeat,'yes');
  x.touch();
 }
 assert.equal(x.phase(),'result');
 x.dispose();
});

test('nightmare shortens every playable window by 15% and keeps the same dodge cue',()=>{
 for(const card of encounters.filter(c=>!c.openers)){
  for(const round of [1,10,21])for(const pace of [.86,1,1.16]){
   const normal=encounterTiming(card,round,pace,'normal'),hard=encounterTiming(card,round,pace,'hard');
   const nightmare=encounterTiming(card,round,pace,'nightmare');
   assert.equal(nightmare.hitAt,hard.hitAt);
   assert.equal(nightmare.width,hard.width);
   assert.ok(Math.abs((nightmare.duration-nightmare.hitAt)-(hard.duration-hard.hitAt)*.85)<=1,card.name);
   if(card.kind==='dodge'&&!hard.hitAt)assert.equal(nightmare.contactAt,Math.round(hard.contactAt*.85));
   assert.ok(normal.duration>hard.duration);
   if(card.kind==='dodge'&&hard.hitAt)assert.equal(normal.window-hard.window,35);
  }
  for(const mode of ['normal','hard'])assert.equal(roundStages(card,mode).length,1);
  assert.ok(roundStages(card,'nightmare').length>=2);
 }
 for(const mode of ['normal','hard'])assert.equal(shuffleEncounters(Math.random,'',null,mode).length,30);
});
test('a double charge re-enters from the other side on the first frame after its exit',t=>{
 for(const effect of ['rocket','wheel']){
  const card=encounters.find(c=>c.effect===effect);
  const [,back]=startWith(t,card,stages=>stages[0].rush==='double');
  const x=setup();x.touch();const board=x.el('.px-cabinet'),facing=board.dataset.facing;
  x.release();x.touch();assert.equal(board.dataset.turn,effect);
  x.advance(80);x.el('.px-pause').emit('click');x.advance(1000);x.el('.px-resume').emit('click');
  x.advance(79);assert.equal(x.phase(),'result');
  x.advance(1);assert.equal(x.phase(),'active');assert.equal(board.dataset.ready,'yes');
  assert.notEqual(board.dataset.facing,facing);assert.equal(board.dataset.effect,effect);
  const duration=encounterTiming(card,1,back.pace,'nightmare').duration;
  assert.equal(parseFloat(board.style['--travel']),duration);
  x.elapse(duration-1);x.touch();assert.equal(x.el('[data-score]').textContent,'2');x.dispose();
 }
});

test('an ordinary follow-up keeps a short random warning and hides the next danger side until release',t=>{
 const wall=encounters.find(c=>c.effect==='fence');
 const [,next]=startWith(t,wall,stages=>stages[1].repeat);
 const x=setup(),board=x.el('.px-cabinet');x.touch();x.release();
 const safe=board.dataset.side;
 x.touch(safe);x.advance(359);assert.equal(x.phase(),'result');
 x.advance(1);assert.equal(x.phase(),'warning');assert.equal(board.dataset.side,undefined);
 const warning=160+Math.round(next.wait*.18);
 assert.ok(360+warning>=664 && 360+warning<=1060);
 x.advance(warning-1);assert.equal(x.phase(),'warning');
 x.advance(1);assert.equal(x.phase(),'active');assert.notEqual(board.dataset.side,safe);
 x.touch(board.dataset.side);assert.equal(x.el('[data-score]').textContent,'2');x.dispose();
});

test('a single pass leads to another skill and a feint delays the only playable rush',t=>{
 for(const effect of ['rocket','wheel']){
  const card=encounters.find(c=>c.effect===effect);
  for(const pattern of ['pass','feint']){
   const [stage,next]=startWith(t,card,stages=>stages[0].rush===pattern);
   const x=setup(),board=x.el('.px-cabinet');x.touch();
   x.advance(700+stage.wait);
   if(pattern==='feint'){
    assert.equal(board.dataset.feint,'yes');assert.equal(board.dataset.ready,undefined);
    assert.equal(x.phase(),'warning');
    const delay=parseFloat(board.style['--feint-travel'])+stage.feintDelay;
    x.advance(200);x.el('.px-pause').emit('click');x.advance(5000);
    x.el('.px-resume').emit('click');
    x.advance(delay-201);assert.equal(x.phase(),'warning');assert.equal(board.dataset.ready,undefined);
    x.advance(1);
   }
   assert.equal(x.phase(),'active');assert.equal(board.dataset.feint,undefined);
   assert.equal(board.dataset.ready,'yes');
   assert.equal(parseFloat(board.style['--travel']),encounterTiming(card,1,stage.pace,'nightmare').duration);
   x.advance(165);x.touch();assert.equal(x.el('[data-average]').textContent,'165');
   assert.equal(x.el('[data-score]').textContent,'1');x.advance(440);
   assert.equal(board.dataset.effect,next.move.effect);assert.notEqual(board.dataset.effect,effect);
   x.dispose();
  }
 }
});

test('responding to the feint is early and cancels the delayed rush',t=>{
 const card=encounters.find(c=>c.effect==='rocket');
 const [stage]=startWith(t,card,stages=>stages[0].rush==='feint');
 const x=setup(),board=x.el('.px-cabinet');x.touch();x.advance(700+stage.wait);
 assert.equal(board.dataset.feint,'yes');x.touch();
 assert.equal(board.dataset.hit,'no');assert.equal(x.el('[data-average]').textContent,'—');
 assert.equal(x.el('.px-hearts').attributes['aria-label'],'남은 하트 2개');
 x.advance(1500);assert.equal(x.phase(),'warning');assert.equal(x.el('[data-round]').textContent,'2');
 assert.equal(board.dataset.feint,undefined);assert.equal(x.timers.size,1);x.dispose();
});
