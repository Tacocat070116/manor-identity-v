import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,Dovlin,Grafts,Game}=loadThornhouse('({Run:ThornGame.Run,Dovlin:ThornDovlin,Grafts:ThornGrafts,Game:ThornGame})');
const effects=vm.runInNewContext(
  ['native-pixels.js','dovlin-effects.js'].map(file=>readFileSync(new URL('./dist/arcade/thornhouse/'+file,import.meta.url),'utf8')).join('\n')+';ThornDovlinEffects;',
  {ThornDovlin:Dovlin,ThornGame:Game}
);
function arena(){
  const g=new Run(2);g.start('bartender');assert.ok(g.choose('dovlin'));
  g.beds=[];g.room.drops=[];g.room.clear=true;g.enemies=[];g.enemyStep=()=>{};
  Object.assign(g.player,{x:100,y:150,shoot:0});g.dovlin.mode='fire';return g;
}
function dummy(g,x=160,y=150){
  const e=g.spawn('bud',x,y);Object.assign(e,{hp:200,max:200,r:4});return e;
}
function advance(g,to){
  while(g.clock<to-1e-10){g.clock+=Math.min(.017,to-g.clock);Dovlin.update(g)}
}
function burn(g,e){
  g.player.shoot=0;Grafts.fire(g,{x:e.x-g.player.x,y:e.y-g.player.y});
  const b=g.dovlin.bottles.at(-1);advance(g,b.lands);assert.ok(g.dovlin.heat.has(e));
}
function render(g,e,leftGap=0,rightGap=0){
  const rects=[],c={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},
    fillRect(x,y,w,h){rects.push({color:this.fillStyle,x,y,w,h})}};
  effects.status(c,g,e,8,100,leftGap,rightGap);
  const i=rects.findIndex(r=>r.color==='#4e3a32');
  return {rects,track:i<0?null:rects[i],fill:i<0?null:rects[i+1]};
}

test('the burn badge counts down, refills without resetting its stage, survives a swap and freezes on pause',()=>{
  const g=arena(),e=dummy(g);burn(g,e);
  const initial=g.dovlin.heat.get(e),full=render(g,e);
  assert.equal(full.fill.w,full.track.w);assert.equal(full.fill.h,1);
  advance(g,g.clock+1.5);
  const half=render(g,e);assert.equal(half.fill.w,half.track.w/2);
  assert.ok(Dovlin.burnTier(g.clock-initial.since)>0);
  burn(g,e);
  assert.equal(g.dovlin.heat.get(e).since,initial.since);
  const renewed=render(g,e);assert.equal(renewed.fill.w,renewed.track.w);
  assert.ok(g.dash());advance(g,g.clock+Dovlin.swapTime);Dovlin.finishSwap(g);
  assert.equal(g.dovlin.mode,'blast');assert.ok(render(g,e).fill.w>0);
  const before=render(g,e),clock=g.clock;
  g.phase='reward';g.step(20);
  assert.equal(g.clock,clock);assert.deepEqual(render(g,e),before);
  g.phase='play';advance(g,g.dovlin.heat.get(e).until+.001);
  assert.equal(g.dovlin.heat.has(e),false);assert.equal(render(g,e).track,null);
});

test('separate enemies keep their own renewal clocks and death removes the burn badge',()=>{
  const g=arena(),a=dummy(g),b=dummy(g,160,210);burn(g,a);
  advance(g,g.clock+1.2);burn(g,b);
  const first=render(g,a),second=render(g,b);
  assert.ok(first.fill.w<second.fill.w);assert.equal(second.fill.w,second.track.w);
  advance(g,g.dovlin.heat.get(a).until-.5);
  const urgent=render(g,a);assert.ok(urgent.fill.w>0);assert.equal(urgent.fill.color,'#ff9254');
  const bBefore=render(g,b);a.hp=0;
  assert.equal(render(g,a).rects.length,0);assert.deepEqual(render(g,b),bBefore);
});

test('the maximum-stage renewal line stays inside its existing badge beside the tipsy marker at the screen edge',()=>{
  const g=arena(),e=dummy(g);burn(g,e);
  for(let i=0;i<4;i++){advance(g,g.clock+1.7);burn(g,e)}
  assert.equal(Dovlin.burnTier(g.clock-g.dovlin.heat.get(e).since),10);
  e.x=Game.W-6;e.tipsyUntil=g.clock+2;
  const shown=render(g,e,17),track=shown.track;
  assert.ok(track);assert.equal(track.h,1);assert.equal(shown.fill.w,track.w);
  assert.ok(shown.rects.every(r=>r.x>=0&&r.x+r.w<=Game.W));
  assert.ok(shown.rects.every(r=>r.x+r.w<e.x-8-17));
  e.x=8;
  assert.ok(render(g,e,0,17).rects.every(r=>r.x>e.x+8+17));
  const tipsy=shown.rects.find(r=>r.color==='#976e94');
  assert.ok(tipsy);assert.ok(track.x+track.w<tipsy.x);
});
