import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,Grafts,Toolbox} = loadThornhouse('({Run:ThornGame.Run,Grafts:ThornGrafts,Toolbox:ThornToolbox})');
const east = {x:1,y:0}, neutral = {x:0,y:0};

function arena(...items) {
  const g = new Run(8);
  g.start('gardener');
  for (const id of items) {
    g.phase='reward';
    g.offers=[id];
    assert.ok(g.choose(id),id);
  }
  Object.assign(g.player,{x:110,y:145});
  g.enemies=[]; g.beds=[];
  return g;
}

function target(g,x,y) {
  const enemy=g.spawn('bud',x,y);
  Object.assign(enemy,{hp:100,max:100,r:3});
  return enemy;
}
function wall(g,x,y,w,h,hp=Infinity) {
  const prop={x,y,w,h,hp,solid:true};
  g.beds.push(prop);
  return prop;
}
function advance(g,seconds,step=1/60) {
  for(let left=seconds;left>1e-9;left-=step){
    const dt=Math.min(left,step);
    g.clock+=dt; Grafts.update(g,dt);
  }
}

test('seed, enhanced lens and returning leaves enforce the enemy body edge at their cast limit',()=>{
  for(const items of [[],['lens'],['crescent']]){
    for(const step of [1/120,1/24]){
      for(const offset of [-.01,.01]){
        const g=arena(...items),p=g.player;
        if(items.includes('lens'))p.volley=2;
        const {max}=g.attackRange(g.basicRangeKey(p.volley+1));
        const enemy=target(g,p.x+max+3+offset,p.y);
        Grafts.fire(g,east);
        p.x+=65;
        advance(g,2,step);
        assert.equal(enemy.hp<100,offset<0,items.join()+' '+step+' '+offset);
        assert.equal(g.bolts.length,0);
      }
    }
  }
});

test('permanent cover blocks a core lock and a finite crate still intercepts its physical projectile',()=>{
  const g=arena(),p=g.player,enemy=target(g,p.x+90,p.y);
  const obstacle=wall(g,p.x+40,p.y-8,2,16);
  Grafts.aimAndFire(g,neutral);
  assert.equal(g.attackTarget,null);
  assert.equal(p.volley,0);
  obstacle.hp=10; p.shoot=0;
  Grafts.aimAndFire(g,neutral);
  assert.equal(g.attackTarget,enemy);
  advance(g,1);
  assert.equal(enemy.hp,100);
  assert.ok(obstacle.hp<10);
});

test('core arcs and spellbook ink or chain cannot extend a cast beyond its cap',()=>{
  for(const id of ['coil','bookChain','bookFuse']){
    for(const inside of [false,true]){
      const g=arena(id),p=g.player;
      const {max}=g.attackRange(g.basicRangeKey(p.volley+1));
      const anchor=target(g,p.x+max-21,p.y);
      // The secondary target sits beside the primary ray.
      const distanceFromOrigin=max+3+(inside?-4:4),dy=16;
      const other=target(g,p.x+Math.sqrt(distanceFromOrigin**2-dy**2),p.y+dy);
      Grafts.fire(g,east);
      advance(g,1.8,1/120);
      assert.ok(anchor.hp<100,id+' hit the primary target');
      assert.equal(other.hp<100,inside,id+' secondary limit');
    }
  }
});

test('chained lightning picks a visible alternate from the original impact point, skipping nearer hidden enemies',()=>{
  const g=arena('coil'),p=g.player;
  const anchor=target(g,p.x+80,p.y);
  const hidden=target(g,p.x+80,p.y+20);
  const exposed=target(g,p.x+80,p.y-30);
  wall(g,anchor.x-4,anchor.y+11,8,.3);
  Grafts.fire(g,east);
  advance(g,.8);
  assert.ok(anchor.hp<100);
  assert.equal(hidden.hp,100);
  assert.ok(exposed.hp<100);
});

test('homing ignores a closer hidden enemy and respects the remaining flight budget after a reflection',()=>{
  const g=arena('compass','mirror'),p=g.player;
  target(g,p.x+12,p.y+30);
  target(g,p.x+80,p.y);
  wall(g,p.x+2,p.y+9,16,.3);
  Grafts.fire(g,east);
  advance(g,.04);
  const bolt=g.bolts[0];
  assert.ok(Math.abs(bolt.vy)<1e-8,'visible target lies on the launch heading');
  const h=arena('mirror');
  const obstacle=wall(h,h.player.x+70,h.player.y-14,5,28);
  Grafts.fire(h,east);
  const rebound=h.bolts[0],maximum=rebound.attack.range.max;
  advance(h,.36,.01);
  assert.ok(rebound.banked);
  const traveledToWall=obstacle.x-2-h.player.x;
  const within=target(h,obstacle.x-2-(maximum-traveledToWall)+7,h.player.y);
  const beyond=target(h,within.x-17,h.player.y);
  advance(h,1,.01);
  assert.ok(within.hp<100);
  assert.equal(beyond.hp,100);
  const empty=arena('mirror');
  wall(empty,empty.player.x+70,empty.player.y-14,5,28);
  Grafts.fire(empty,east);
  advance(empty,.80,.01);
  assert.equal(empty.bolts.length,0,'a bounce cannot start a fresh flight budget');
});

test('a clone acquires and tracks relative to its own body and loses the target behind local cover',()=>{
  const g=arena(),p=g.player,image={x:320,y:145,volley:0};
  const personal=target(g,p.x+22,p.y),local=target(g,image.x+38,image.y);
  g.attackTarget=personal;
  wall(g,235,100,8,90);
  Grafts.cloneFire(g,image);
  assert.equal(image.attackTarget,local);
  assert.equal(g.attackTarget,personal);
  assert.equal(image.volley,1);
  const range=g.attackRange('seed');
  local.x=image.x+range.ideal+10;
  Grafts.cloneFire(g,image);
  assert.equal(image.volley,2);
  wall(g,image.x+10,image.y-12,2,24);
  Grafts.cloneFire(g,image);
  assert.equal(image.attackTarget,null);
  assert.equal(image.volley,2);
});

test('delayed toolbox books and returning swings remain within both the original and current body reach',()=>{
  for(const id of ['bookEcho','bookReturn','crescent']){
    for(const relocated of [false,true]){
      const g=arena('toolbox',id),p=g.player;
      g.rng=()=>0;
      Grafts.fire(g,east);
      if(relocated)p.x+=100;
      const victim=target(g,p.x+25,p.y);
      advance(g,.25);
      assert.equal(victim.hp<100,!relocated,id);
    }
  }
});

test('forged reflection current keeps its own reach and can leave the exposed side of a solid wall',()=>{
  for(const rank of [0,3]){
    const g=arena('toolbox','mirror','coil'),p=g.player;
    g.smithRanks.mirror=rank;
    const base=Toolbox.reachFor(g.inventory,g.smithRanks,1);
    const enemy=target(g,p.x+base+10,p.y);
    wall(g,p.x+16,p.y+8,4,3);
    Grafts.fire(g,east);
    assert.equal(enemy.hp<100,rank===3);
  }
});

test('projectile fragments get two metres from the hit even at the primary limit, including forged and guided shards',()=>{
  const metre=34;
  for(const items of [['prism'],['prism','compass'],['echo']]){
    for(const fps of [30,120]){
      for(const atLimit of [false,true]){
        for(const metres of [.5,2,2.01]){
          const g=arena(...items),p=g.player;
          g.smithRanks.prism=atLimit?3:0;
          p.volley=3;
          const max=g.attackRange(g.basicRangeKey(4)).max;
          const first=target(g,p.x+(atLimit?max+3:40),p.y);
          // The seed touches this target when its own 3px tip meets the near body edge.
          const impactX=first.x-first.r-3;
          const other=target(g,impactX+metres*metre+3,p.y);
          Grafts.fire(g,east);
          p.x+=85;p.y+=50;
          advance(g,1.5,1/fps);
          const label=[items,fps,atLimit,metres].join('/');
          assert.ok(first.hp<100,label);
          assert.equal(other.hp<100,metres<=2,label);
          assert.equal(g.bolts.length,0,label);
        }
      }
    }
  }
});

test('solid cover after an impact blocks the secondary hit, and a missed primary cannot produce fragments',()=>{
  for(const items of [['prism'],['prism','compass'],['echo']]){
    const g=arena(...items),p=g.player;
    p.volley=3;
    const max=g.attackRange(g.basicRangeKey(4)).max;
    const primary=target(g,p.x+max+3,p.y);
    const beyond=target(g,primary.x+46,p.y);
    wall(g,primary.x+17,p.y-26,3,52);
    Grafts.fire(g,east);
    advance(g,1.4);
    assert.ok(primary.hp<100);
    assert.equal(beyond.hp,100);
    primary.x=p.x+max+3.01;primary.hp=100;p.volley=3;
    Grafts.fire(g,east);advance(g,1.4);
    assert.equal(primary.hp,100);
    assert.equal(beyond.hp,100);
  }
});

test('toolbox teeth and seed pods measure exactly two metres from the struck face outside the swing',()=>{
  for(const items of [['prism'],['prism','compass'],['echo']]){
    for(const metres of [.5,2,2.01]){
      const g=arena('toolbox',...items),p=g.player;
      p.volley=3;
      const first=target(g,p.x+Toolbox.reachFor(g.inventory,g.smithRanks,4),p.y);
      const impactX=first.x-first.r;
      const other=target(g,impactX+metres*34+3,p.y);
      Grafts.fire(g,east);
      assert.ok(first.hp<100);
      assert.equal(other.hp<100,metres<=2,items+' '+metres);
      if(metres===2){
        const visible=g.traces.find(t=>t.fx===items[0]);
        assert.ok(visible);
        assert.equal(visible.x,impactX);
        assert.equal(visible.tx,impactX+68);
      }
    }
  }
});
