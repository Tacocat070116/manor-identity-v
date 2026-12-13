import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const read=name=>readFileSync(new URL('./dist/arcade/thornhouse/'+name+'.js',import.meta.url),'utf8');
// Keep real release, collision and material selection. Capture drawing commands
// at the court renderer boundary so these tests need no browser or image atlas.
const {Run,Foes,Fx,profile}=loadThornhouse(`
  ${read('boss-effects')}
  ((court)=>{
    class Path2D {rect(){}}
    const FlorabyssReview={guidePath(c,read){c.guides.push(read)}};
    const ThornBossEffects={style:court.style,reviewHatch(){},reviewRim(){},
      area(c,h,id){c.areas.push({h,id})},rim(c,h,id){c.rims.push({h,id})}};
    ${read('foe-effects')}
    return {Run:ThornGame.Run,Foes:ThornFoes,Fx:ThornFoeEffects,profile:court.bloom.profile};
  })(ThornBossEffects)
`);
const context=()=>({guides:[],areas:[],rims:[],save(){},restore(){},beginPath(){},lineTo(){},stroke(){},fillRect(){}});
function arena(){
  const g=new Run(211);g.start();g.resetArena();g.phase='play';g.room.depth=8;g.nextAttackCue=20;
  Object.assign(g.player,{x:320,y:180,shoot:99,invul:0});
  g.rng=()=>0;
  return g;
}
function prepare(g,move,species=Foes.species.find(f=>f.moves.includes(move))){
  const e=g.spawn(species.rank,160,180,species);
  e.age=2;e.side=1;Foes.warning(g,e,move);
  return e;
}
function samePoint([x,y],target){
  assert.ok(Math.hypot(x-target.x,y-target.y)<1e-7,`(${x}, ${y}) vs (${target.x}, ${target.y})`);
}
function aligned(path,shot){
  const [x,y]=path(0),[u,v]=path(1);
  assert.ok(Math.abs((u-x)*shot.vy-(v-y)*shot.vx)<1e-7);
  assert.ok((u-x)*shot.vx+(v-y)*shot.vy>0);
}

test('every ordinary and summoned enemy warns without touching live combat or rolling a follow-up',()=>{
  const g=arena();
  for(const species of [...Foes.species,Foes.bud])for(const move of species.moves){
    g.resetArena();g.floor=species===Foes.bud?2:Math.floor(species.index/20);
    const e=prepare(g,move,species),c=context();
    const before=()=>JSON.stringify([e,g.player,g.hazards,g.hostile,g.events,g.mobImpacts]);
    const saved=before(),rng=g.rng;
    g.rng=()=>assert.fail('drawing consumed combat RNG');
    Fx.signal(c,e,g,false);
    for(const h of g.hazards)Fx.ground(c,h,g.floor,false);
    g.rng=rng;
    assert.equal(before(),saved,move);
    assert.ok(c.guides.length+c.areas.length>0,species.name+' '+move);
    assert.ok(c.areas.every(a=>profile(a.id)));
  }
});

test('rush centre lines follow the actual slowed, curved and blocked walk at 60 Hz',()=>{
  for(const move of ['dash','hook','trail']){
    const g=arena(),e=prepare(g,move);
    e.snaredUntil=10;
    if(move==='dash')g.beds.push({x:202,y:150,w:20,h:60});
    const [line]=Fx.trace(e,g);
    Foes.release(g,e);
    for(let i=0;i<60&&e.charge>0;i++)Foes.step(g,e,1/60);
    samePoint(line.point(1),e);
    if(move==='hook')assert.ok(e.y<180);
    if(move==='dash')assert.ok(e.x+e.r<=202);
    if(move==='trail')assert.ok(g.hazards.some(h=>h.mobAction==='trail'&&h.owner===e.id));
  }
});

test('cover stops direct shots, deflects a bank and lets the rail through',()=>{
  const g=arena(),e=prepare(g,'jab');
  g.beds.push({x:190,y:145,w:20,h:70});
  const end=move=>{Foes.warning(g,e,move);return Fx.trace(e,g)[0].point(1)[0]};
  assert.ok(end('jab')<190);assert.ok(end('bank')<e.x);assert.ok(end('rail')>210);
  const wall={x:211,rushing:new Set()};g.emotion={wall};
  assert.ok(end('rail')<wall.x);
  end('dash');assert.equal(wall.rushing.size,0);
});

test('locked second volleys and burst repeats point along the actual outgoing rays',()=>{
  for(const move of ['fan','ring','cross','burst']){
    const g=arena(),e=prepare(g,move);
    Foes.release(g,e);g.hostile=[];
    const c=context();Fx.signal(c,e,g,true);
    Foes.step(g,e,e.aftershot?.wait??e.volleyWait);
    assert.ok(g.hostile.length>0);assert.equal(c.guides.length,g.hostile.length);
    g.hostile.forEach((b,i)=>{aligned(c.guides[i],b);assert.equal(b.mobAction,move)});
  }
});

test('a split starts at the end of the single stem and both children outlive their owner',()=>{
  const g=arena(),e=prepare(g,'fork');
  const [stem,left,right]=Fx.trace(e,g);
  Foes.release(g,e);
  assert.equal(g.hostile.length,1);
  e.hp=0;g.spawn('bud',440,300).fire=10;
  for(let i=0;i<30&&g.hostile.length===1;i++)g.step(1/60);
  assert.ok(!g.enemies.includes(e));assert.equal(g.hostile.length,2);
  samePoint(stem.point(1),g.hostile[0]);
  g.hostile.forEach((b,i)=>{
    const line=i?right:left;
    samePoint(line.point(0),b);aligned(line.point,b);
    assert.equal(b.owner,e.id);assert.equal(b.mobAction,'fork');assert.ok(!b.design);
  });
  assert.equal(g.mobImpacts[0].action,'fork');
  for(let i=0;i<12;i++)g.step(1/60);
  assert.equal(g.mobImpacts.length,0);
});

test('the boss warning disc is only a view of a delayed spike and never changes its hit test',()=>{
  const g=arena(),e=prepare(g,'flare'),h=g.hazards[1],c=context();
  assert.ok(h.delay>0);assert.equal(h.owner,e.id);assert.equal(h.mobAction,'flare');
  const draw=()=>{Fx.ground(c,h,g.floor,false);Fx.ground(c,h,g.floor,false,true)};
  draw();assert.equal(c.areas.length+c.rims.length,0);
  h.delay=0;e.action='jab';draw();
  const {h:disc,id}=c.areas[0];
  assert.ok(profile(id));assert.notEqual(disc,h);assert.equal(c.rims[0].h,disc);
  assert.deepEqual([disc.shape,disc.x,disc.y,disc.r,disc.wait],['disc',h.x,h.y,h.r,h.wait]);
  assert.ok(!h.design);
  assert.ok(g.hazardTouches(h,{x:h.x+h.r+3.99,y:h.y}));
  assert.ok(!g.hazardTouches(h,{x:h.x+h.r+4.01,y:h.y}));
  h.wait=-.1;draw();assert.equal(c.areas[1].h.wait,-.1);
  h.live=0;draw();assert.equal(c.areas.length,2);assert.equal(c.rims.length,2);
});
