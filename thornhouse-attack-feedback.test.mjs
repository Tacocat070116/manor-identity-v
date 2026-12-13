import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,combat}=loadThornhouse('({Run:ThornGame.Run,combat:ThornGrafts})');
const east={x:1,y:0};
function arena(...ids){
  const g=new Run(9);
  g.beds=[];g.enemies=[];Object.assign(g.player,{x:100,y:145});
  for(const id of ids){
    g.phase='reward';g.offers=[id];assert.ok(g.choose(id),id);
  }
  return g;
}
function dummy(g,x,y=145,r=4){
  return Object.assign(g.spawn('bud',x,y),{hp:100,max:100,r,armor:0});
}
function step(g,seconds,frame=1/60){
  for(let left=seconds;left>1e-8;left-=frame){
    const dt=Math.min(left,frame);g.clock+=dt;combat.update(g,dt);
  }
}
const marks=(g,detail)=>g.patternMarks.filter(m=>m.detail===detail);
function near(a,b){assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)}
function block(g,x,y=110,w=4,h=70,hp=Infinity){
  const bed={kind:'crate',x,y,w,h,hp};g.beds.push(bed);return bed;
}

test('a wire arms only after the line is set, stays planted as the caster moves and plucks once per damaged target',()=>{
  for(const frame of [1/24,1/120]){
    const g=arena('field39'),enemy=dummy(g,163),hidden=dummy(g,187);block(g,174);
    combat.fire(g,east);step(g,.17,frame);
    assert.ok(marks(g,'wireSet').length);assert.equal(enemy.hp,100);
    g.player.y+=55;step(g,.02,frame);near(enemy.hp,98.38);
    assert.equal(marks(g,'wireHit').length,1);assert.ok(marks(g,'wire').some(m=>m.pluck>0));
    const entrant=dummy(g,140,175);
    step(g,.3,frame);assert.equal(marks(g,'wireHit').length,0);
    entrant.y=145;step(g,.05,frame);near(entrant.hp,98.38);near(enemy.hp,98.38);
    step(g,1,frame);near(hidden.hp,100);assert.equal(g.patternStrokes.length,0);
  }
});
test('water generates contact foam for each actual recipient of a pulse, none at an empty or obstructed stream tip',()=>{
  const g=arena('field01'),front=dummy(g,122),back=dummy(g,151),hidden=dummy(g,200);
  block(g,175);combat.fire(g,east);
  for(let i=0;i<15;i++){combat.aimAndFire(g,east,false);step(g,1/60)}
  near(front.hp,98.5);near(back.hp,98.725);near(hidden.hp,100);
  combat.aimAndFire(g,east,false);step(g,1/60);
  assert.equal(marks(g,'waterHit').length,2);near(front.hp,97);near(back.hp,97.45);
  step(g,.2);assert.equal(marks(g,'waterHit').length,0);
  combat.fire(g,{x:0,y:1});step(g,1/60);
  assert.ok(marks(g,'flow').length);assert.equal(marks(g,'waterHit').length,0);
});
test('the bell is silent through windup, then hits near before far once even at low frame rates, with cover and toolbox sector respected',()=>{
  for(const frame of [1/10,1/30,1/120]){
    const g=arena('field17'),nearby=dummy(g,123),far=dummy(g,196),behind=dummy(g,100,195);
    block(g,91,163,18,4);combat.fire(g,east);
    step(g,.119,frame);assert.equal(g.patternMarks.length,0);
    step(g,.11,frame);assert.ok(nearby.hp<100);assert.equal(far.hp,100);
    assert.ok(marks(g,'chimeHit').length);
    const hp=nearby.hp;step(g,.7,frame);near(nearby.hp,hp);assert.ok(far.hp<hp);near(behind.hp,100);
  }
  const g=arena('toolbox','field17'),front=dummy(g,120),back=dummy(g,80);
  combat.fire(g,east);near(front.hp,100);step(g,.6);assert.ok(front.hp<100);near(back.hp,100);
});
test('the shovel loads from breakable scenery then lands one clod at the fixed marked site',()=>{
  const g=arena('atk13');block(g,123,132,8,26,1);
  combat.fire(g,east);step(g,.6);assert.equal(g.fieldMemory.get(g.player).soil,true);
  const moved=dummy(g,159),inside=dummy(g,159,165),outside=dummy(g,159,178);
  combat.fire(g,east);const target=g.patternStrokes[0].center;
  near(target.x,159);assert.equal(g.fieldMemory.get(g.player).soil,false);
  moved.y=80;g.player.x+=20;step(g,.31);
  near(inside.hp,100);assert.ok(marks(g,'soilAim').length&&marks(g,'soilClod').length);
  step(g,.13);near(inside.hp,97.56);near(moved.hp,100);near(outside.hp,100);
  assert.ok(marks(g,'soilBurst').length);step(g,.4);near(inside.hp,97.56);
});
test('the knot steers its travelling head, then keeps its tangent on release',()=>{
  const g=arena('field35');combat.fire(g,east);step(g,.15);
  const s=g.patternStrokes[0],x=s.knotTip.x;near(s.knotTip.y,145);
  g.velocity={x:0,y:50};step(g,.1);
  assert.ok(s.knotTip.x>x&&s.knotTip.y>145);assert.ok(s.angle>0);
  const last={...s.knotTip},angle=s.angle;
  g.velocity={x:0,y:0};g.player.y+=50;step(g,.1);
  near(s.angle,angle);near(Math.atan2(s.knotTip.y-last.y,s.knotTip.x-last.x),angle);
  assert.ok(s.knotTip.y<g.player.y);
});
test('quill stops at the first target; the next different target draws one damaging stroke across the old fixed dot',()=>{
  const g=arena('field49'),first=dummy(g,155),behind=dummy(g,179);
  combat.fire(g,east);step(g,.65);near(first.hp,98);near(behind.hp,100);
  first.y-=40;g.player.y=195;
  const second=dummy(g,155,195),between=dummy(g,155,174);
  combat.fire(g,east);step(g,.38);
  near(first.hp,98);near(second.hp,98);near(between.hp,98.84);near(behind.hp,100);
  const ink=marks(g,'ink')[0];assert.ok(ink);near(ink.x,155);near(ink.y,145);
});
test('sand retraces only the preceding clipped shot from far to near, including after a wall stopped it',()=>{
  for(const wall of [false,true]){
    const g=arena('field82'),nearby=dummy(g,133),far=dummy(g,170),beyond=dummy(g,209);
    if(wall)block(g,187);
    combat.fire(g,east);step(g,.78);near(nearby.hp,98);near(far.hp,98);
    g.player.y=220;combat.fire(g,east);step(g,.15);
    assert.equal(marks(g,'sandEcho').length,0);
    let farFrame,nearFrame;
    for(let i=0;i<110;i++){
      step(g,.01);
      if(far.hp<98&&farFrame===undefined)farFrame=i;
      if(nearby.hp<98&&nearFrame===undefined)nearFrame=i;
    }
    assert.ok(farFrame<nearFrame,'echo must reach the far enemy first, wall='+wall);
    near(far.hp,97.1);near(nearby.hp,97.1);near(beyond.hp,wall?100:97.1);
  }
});
test('guided sand remembers its bends and a rapid second cast cannot replay unreached ground',()=>{
  const g=arena('compass','field82'),offAxis=dummy(g,200,145);
  combat.fire(g,east);offAxis.y+=32;step(g,.28);
  const path=g.fieldMemory.get(g.player).sand,tip=path.at(-1);
  assert.ok(tip.y>g.player.y+3);
  g.player.y=240;combat.fire(g,east);
  const echo=g.patternStrokes.find(s=>s.detail==='sandEcho');
  assert.equal(echo.sandTrail.at(-1),tip);
  step(g,.18);assert.ok(echo.sandTip.y>145);
  assert.ok(path.at(-1).d>tip.d);
  assert.equal(echo.sandTrail.at(-1),tip);
});
test('damage accents respect immunity and a room reset discards previous lines, echoes and marks',()=>{
  for(const id of ['field01','field17','field39','field82']){
    const g=arena(id),e=dummy(g,124);e.shield=true;
    combat.fire(g,east);step(g,.4);
    near(e.hp,100);assert.ok(!g.patternMarks.some(m=>m.detail.endsWith('Hit')),id);
    g.resetArena();assert.equal(g.patternStrokes.length+g.patternMarks.length,0);
    assert.equal(g.fieldMemory.get(g.player),undefined);
  }
});
