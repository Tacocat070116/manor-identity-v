import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,combat,field,foes,overlaps}=loadThornhouse(
  '({Run:ThornGame.Run,combat:ThornGrafts,field:ThornFieldRelics,foes:ThornFoes,overlaps:ThornGame.overlaps})'
);
const idle={x:0,y:0},east={x:1,y:0};
const weapons=[
  ...Object.keys(field.rules).map(id=>[id]),
  ...Array.from(field.recipes,recipe=>[recipe.a,recipe.b])
];

function room(...inventory){
  const game=new Run(19);
  game.beds=[];Object.assign(game.player,{x:100,y:145});
  for(const id of inventory){
    game.phase='reward';game.offers=[id];assert.ok(game.choose(id),id);
  }
  return game;
}
function enemy(g,x,y=g.player.y){
  return Object.assign(g.spawn('mob',x,y,foes.species[0]),{hp:100,max:100,r:4,armor:0});
}
function step(g,frames){
  for(let i=0;i<frames;i++){g.clock+=1/60;combat.update(g,1/60,overlaps)}
}
function stone(g,x=110,y=139,w=.1,h=12){
  g.beds.push({kind:'stone',x,y,w,h,hp:Infinity});
}

test('every field weapon and crafted pair acquires at the ideal edge, retains only to max, and loses targets behind thin fixed cover',()=>{
  for(const ids of weapons){
    const g=room(...ids),id=ids.join('+'),range=g.attackRange(field.formFor(g).lead);
    const e=enemy(g,g.player.x);
    e.x=g.player.x+range.ideal+e.r+.01;
    assert.equal(combat.targetPlan(g,idle).target,null,id);
    e.x-=.01;assert.equal(combat.targetPlan(g,idle).target,e,id);
    g.attackTarget=e;e.x=g.player.x+range.max+e.r;
    assert.equal(combat.targetPlan(g,idle).target,e,id);
    e.x+=.01;assert.equal(combat.targetPlan(g,idle).target,null,id);
    e.x=130;stone(g);
    const visible=enemy(g,100,190);
    assert.equal(combat.targetPlan(g,idle).target,visible,id);
    visible.hp=0;
    combat.aimAndFire(g,idle,false);
    assert.equal(g.player.volley,0,id);
    assert.equal(g.patternStrokes.length,0,id);
  }
});

test('untriggered manual field casts keep their contacts and drawn segments inside the primary radius',()=>{
  for(const ids of weapons){
    const g=room(...ids),id=ids.join('+'),range=g.attackRange(field.formFor(g).lead);
    const outside=enemy(g,g.player.x+range.max+4+.1);
    combat.fire(g,east);
    for(let f=0;f<131;f++){
      if(g.waterStream)combat.aimAndFire(g,east,false);
      step(g,1);
      for(const mark of g.patternMarks){
        for(const [x,y] of [[mark.x,mark.y],[mark.tx,mark.ty]])
          assert.ok(Math.hypot(x-g.player.x,y-g.player.y)<=range.max+.001,id);
      }
    }
    assert.equal(outside.hp,100,id);
  }
});

test('firefly and abacus recheck fixed cover after launch and cannot pick a target outside the original radius',()=>{
  for(const id of ['field66','atk04']){
    const g=room(id),target=enemy(g,140);
    const far=enemy(g,g.player.x+g.attackRange(id).max+5);
    combat.fire(g,idle);stone(g);step(g,28);
    assert.equal(target.hp,100,id);
    assert.equal(far.hp,100,id);
  }
});

test('a clone field cast uses its own cover and lock independent of the player',()=>{
  const g=room('field01'),image={x:170,y:145,volley:0,until:8};
  const e=enemy(g,200);stone(g,154);
  combat.aimAndFire(g,idle,false);
  assert.equal(g.player.volley,0);
  combat.cloneFire(g,image);
  assert.equal(image.volley,1);assert.equal(image.attackTarget,e);
  e.x=image.x+g.attackRange('field01').max+e.r;
  combat.cloneFire(g,image);
  assert.equal(image.volley,2);
  e.x+=1;combat.cloneFire(g,image);
  assert.equal(image.volley,2);assert.equal(image.attackTarget,null);
});

test('active straw breaks on thin permanent cover while a saw planted before an enemy retreats finishes its three ticks',()=>{
  const siphon=room('atk06'),near=enemy(siphon,140);
  combat.fire(siphon,idle);
  assert.equal(field.activeSiphon(siphon,siphon.player).latched,near);
  stone(siphon);step(siphon,60);
  assert.equal(near.hp,100);
  const saw=room('field10'),victim=enemy(saw,137);
  combat.fire(saw,idle);
  for(let i=0;i<60&&victim.hp===100;i++)step(saw,1);
  const planted=victim.hp;assert.ok(planted<100);
  victim.x=410;step(saw,44);
  assert.ok(Math.abs((planted-victim.hp)-2*.55*.47*3)<1e-8);
});

test('fixed cover prevents idle field fire while a breakable crate can still be hit by a manually directed shot',()=>{
  const g=room('field41'),e=enemy(g,170);
  const prop={kind:'crate',x:130,y:135,w:10,h:20,hp:2};
  g.beds.push(prop);
  assert.equal(combat.targetPlan(g,idle).target,e);
  combat.fire(g,east);step(g,40);
  assert.equal(g.beds.includes(prop),false);assert.equal(e.hp,100);
});

test('a mine triggered inside primary range hits across the old limit but stops at 2m from its fixed centre',()=>{
  const g=room('field28'),range=g.attackRange('field28');
  const inside=enemy(g,g.player.x+range.max),outside=enemy(g,g.player.x+range.max+inside.r+.1);
  combat.fire(g,east);
  const centre=g.patternStrokes[0].anchor;
  const edge=enemy(g,centre.x+68+4),tooFar=enemy(g,centre.x+68+4+.01);
  g.player.y+=60;step(g,85);
  for(const hit of [inside,outside,edge])assert.equal(hit.hp,97.64);
  assert.equal(tooFar.hp,100);
});

test('toolbox straw channel consumes the actual extended swing range',()=>{
  const g=room('toolbox','atk06');
  g.player.pierce=3;
  const reach=combat.targetPlan(g,idle).reach;
  const target=enemy(g,g.player.x+reach);
  assert.equal(combat.targetPlan(g,idle).target,null);
  target.x-=18;combat.aimAndFire(g,idle,false);
  assert.equal(g.attackTarget,target);
  target.x=g.player.x+reach+target.r;
  step(g,30);
  assert.ok(target.hp<100);
  assert.equal(field.activeSiphon(g,g.player).latched,target);
  target.x+=.01;step(g,1);
  assert.equal(field.activeSiphon(g,g.player),undefined);
});

test('automatic aim puts a curved head or one of the two lanes on small stationary targets',()=>{
  for(const id of ['field04','field11','field16','field35','field49','field73','field82','atk14']){
    for(const fraction of [.55,.75,.98]){
      const g=room(id),origin=g.player;
      const dummy=enemy(g,origin.x+g.attackRange(id).ideal*fraction+6);
      dummy.r=6;
      combat.fire(g,idle);step(g,60);
      assert.ok(dummy.hp<100,id+' at '+fraction);
    }
  }
  for(const id of ['field73','atk14']){
    const g=room(id),p=g.player,dummy=enemy(g,p.x+g.attackRange(id).ideal*.75+6);
    dummy.r=6;
    const plan=combat.targetPlan(g,east);
    assert.equal(plan.angle,0,id);
    combat.fire(g,east);step(g,60);
    assert.equal(dummy.hp,100,id+' retains the gap between manually aimed lanes');
    combat.cloneFire(g,{x:p.x,y:p.y,volley:0,until:8});step(g,60);
    assert.ok(dummy.hp<100,id+' clone');
  }
});

test('field fragments travel from the actual contact, wall face or planted fruit after the caster moves',()=>{
  for(const id of ['field04','field26','field28','field55','field73']){
    const g=room(id),p=g.player;
    let primary;
    if(id==='field04')stone(g,145,80,6,130);
    else if(id==='field55'){
      combat.fire(g,east);step(g,70);
      primary=enemy(g,p.x+g.attackRange(id).ideal*.90);
    }else if(id!=='field28'){
      primary=enemy(g,p.x+g.attackRange(id).ideal*.8);
      if(id==='field73')primary.hp=.01;
      if(id==='field26')enemy(g,primary.x+12);
    }
    combat.fire(g,id==='field73'?idle:east);
    if(id==='field28'){
      const a=g.patternStrokes[0].anchor;
      enemy(g,a.x,a.y);
    }
    for(let i=0;i<120&&!g.patternStrokes.some(s=>s.sideEffect);i++)step(g,1);
    const children=g.patternStrokes.filter(s=>s.sideEffect);
    assert.equal(children.length,({field04:2,field26:1,field28:1,field55:1,field73:3})[id],id);
    const child=children[id==='field73'?1:0],centre=child.cast.origin;
    if(primary){
      assert.ok(Math.hypot(centre.x-primary.x,centre.y-primary.y)>primary.r-.001,id+' body contact');
    }
    if(id==='field04')assert.equal(centre.x,145);
    const dir=child.shape==='ring'?0:child.angle;
    function along(metres){
      const d=metres*34+4;
      // On the glass wall's exposed side, the ray is parallel to the wall face.
      const normalOffset=Math.hypot(child.x-centre.x,child.y-centre.y);
      const alongFace=Math.sqrt(d*d-normalOffset*normalOffset);
      return enemy(g,child.x+Math.cos(dir)*alongFace,child.y+Math.sin(dir)*alongFace);
    }
    const atEdge=along(2),pastEdge=along(2.01);
    p.x=55;p.y=55;
    step(g,60);
    assert.ok(atEdge.hp<100&&children.some(s=>s.hit.has(atEdge.id)),id+' reaches 2m');
    // Returning leaves can still hit with their primary stroke independently.
    assert.ok(children.every(s=>!s.hit.has(pastEdge.id)),id+' fragments stop after 2m');
  }
});
