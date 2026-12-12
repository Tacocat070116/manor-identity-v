import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('./dist/arcade/thornhouse/controls.js',import.meta.url),'utf8');
const player={x:240,y:150};
const idle={x:0,y:0,ax:0,ay:0,dash:false,tool:false};

class Element extends EventTarget{
  captures=new Set();
  firstElementChild={style:{}};
  constructor(name,rect={}){
    super();this.name=name;this.rect=rect;
  }
  closest(selectors){return selectors.split(',').includes(this.name)?this:null}
  getBoundingClientRect(){return this.rect}
  setPointerCapture(id){this.captures.add(id)}
  hasPointerCapture(id){return this.captures.has(id)}
  releasePointerCapture(id){this.captures.delete(id)}
}
class Button extends Element{}

function send(receiver,type,properties){
  const event=new Event(type,{cancelable:true});
  for(const [key,value] of Object.entries(properties))Object.defineProperty(event,key,{value});
  receiver.dispatchEvent(event);
  return event;
}

function setup(turned=false){
  const window=new EventTarget();
  const world=new Element('canvas',{left:70,top:20,width:240,height:150});
  world.width=480;world.height=300;
  const stick=new Element('div',{left:0,top:30,width:100,height:100});
  const skill=new Button('button'),interact=new Button('button');
  let playing=true,focused=null;
  const document={documentElement:{}};
  const getComputedStyle=()=>({getPropertyValue:()=>turned?'1':''});
  const {bind}=vm.runInNewContext(source+'\nThornControls',{window,Element,HTMLButtonElement:Button,document,getComputedStyle});
  const controls=bind({world,stick,skill,interact,playing:()=>playing,focusField:()=>{focused=world},pause:()=>{
    playing=false;controls.clear();
  }});
  const read=()=>({...controls.read(player)});
  const key=(type,code,target=world,options={})=>send(window,type,{code,target,...options});
  const pointer=(node,type,pointerId,clientX=0,clientY=0)=>send(node,type,{button:0,pointerId,clientX,clientY});
  return {world,stick,skill,interact,read,key,pointer,focused:()=>focused,resume:()=>{playing=true}};
}

test('pointer and keyboard issue the same movement, manual aim, skill and interaction',()=>{
  const keys=setup(),pad=setup();
  for(const code of ['KeyD','ArrowRight','ArrowUp','Space','KeyE'])keys.key('keydown',code);
  pad.pointer(pad.stick,'pointerdown',1,100,80);
  pad.pointer(pad.world,'pointerdown',2,225,60); // Relative to the player at (190,95) in the page.
  pad.pointer(pad.skill,'pointerdown',3);
  pad.pointer(pad.interact,'pointerdown',4);
  const expected={x:1,y:0,ax:1,ay:-1,dash:true,tool:true};
  assert.deepEqual(keys.read(),expected);assert.deepEqual(pad.read(),expected);
  assert.equal(pad.focused(),pad.world);
  // Browser-generated pointer clicks, or a held key, must not fire either action twice.
  keys.key('keydown','Space',keys.skill,{repeat:true});keys.key('keydown','KeyE',keys.world,{repeat:true});
  send(pad.skill,'click',{detail:1,pointerType:'touch'});
  assert.deepEqual(keys.read(),{...expected,dash:false,tool:false});
  assert.deepEqual(pad.read(),{...expected,dash:false,tool:false});
  pad.pointer(pad.world,'pointercancel',2);
  keys.key('keyup','ArrowUp');keys.key('keyup','ArrowRight');
  assert.deepEqual(keys.read(),{...idle,x:1});assert.deepEqual(pad.read(),{...idle,x:1});
  pad.pointer(pad.stick,'pointerup',1);keys.key('keyup','KeyD');
  assert.deepEqual(pad.read(),idle);assert.deepEqual(keys.read(),idle);
});

test('form inputs keep native keys and a pause clears captured pointers and queued actions',()=>{
  const {key,pointer,read,world,stick,skill,interact,resume}=setup();
  const select=new Element('select');
  for(const code of ['ArrowDown','Space','KeyD','Escape'])assert.equal(key('keydown',code,select).defaultPrevented,false);
  assert.equal(key('keydown','Space',interact).defaultPrevented,false);
  assert.deepEqual(read(),idle);
  key('keydown','KeyW');key('keydown','Space',skill);
  pointer(stick,'pointerdown',1,100,80);pointer(world,'pointerdown',2,75,25);
  assert.equal(key('keydown','Escape').defaultPrevented,true);
  assert.equal(stick.hasPointerCapture(1),false);assert.equal(world.hasPointerCapture(2),false);
  pointer(stick,'pointermove',1,0,80);pointer(world,'pointerdown',3,225,60);key('keydown','KeyE');
  resume();assert.deepEqual(read(),idle);
  // Native button activation (e.g. keyboard/assistive technology) still issues the shared action.
  send(interact,'click',{detail:0});
  assert.deepEqual(read(),{...idle,tool:true});
});


test('portrait fallback maps every stick and aim direction into the rotated field',()=>{
  const {world,stick,read,pointer}=setup(true);
  // Apply the same quarter-turn as the CSS wrapper in a 375px viewport.
  const turn=({left,top,width,height})=>({left:375-top-height,top:left,width:height,height:width});
  world.rect=turn(world.rect);stick.rect=turn(stick.rect);
  for(const [x,y] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
    pointer(stick,'pointerdown',1,375-80-y*40,50+x*40);
    pointer(world,'pointerdown',2,375-95-y*30,190+x*30);
    const command=read();
    assert.equal(command.ax,x);assert.equal(command.ay,y);
    assert.equal(Math.sign(command.x),x);assert.equal(Math.sign(command.y),y);
    pointer(world,'pointerup',2);pointer(stick,'pointerup',1);
  }
  assert.deepEqual(read(),idle);
});

test('music volume follows taps and captured drags on both landscape and rotated tracks',()=>{
  for(const turned of [false,true]){
    const document={documentElement:{}};
    const getComputedStyle=()=>({getPropertyValue:()=>turned?'1':''});
    const {bindVolume}=vm.runInNewContext(source+'\nThornControls',{document,getComputedStyle,Event});
    const slider=new Element('input',turned?{left:50,top:24,width:44,height:400}:{left:24,top:50,width:400,height:44});
    slider.valueAsNumber=26;
    slider.focus=()=>{};
    const values=[],commits=[];
    slider.addEventListener('input',()=>values.push(slider.valueAsNumber));
    slider.addEventListener('change',()=>commits.push(slider.valueAsNumber));
    bindVolume(slider);
    function at(type,percent,pointerId=1){
      const pos=24+4*percent;
      return send(slider,type,{button:0,pointerId,clientX:turned?72:pos,clientY:turned?pos:72});
    }
    at('pointerdown',26);
    assert.ok(slider.hasPointerCapture(1));
    assert.ok(send(slider,'touchstart',{}).defaultPrevented);
    at('pointermove',59);at('pointermove',90,2);
    at('pointermove',83);at('pointerup',83);
    assert.equal(slider.hasPointerCapture(1),false);
    at('pointerdown',17);at('pointerup',17);
    at('pointerdown',-5);at('pointermove',112);at('pointercancel',0);
    at('pointermove',13);
    assert.deepEqual(values,[59,83,17,0,100]);
    assert.deepEqual(commits,[83,17,100]);
    assert.equal(slider.valueAsNumber,100);
  }
});
