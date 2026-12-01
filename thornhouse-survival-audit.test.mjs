import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Survival, Foes} = loadThornhouse('({Run: ThornGame.Run, Survival: ThornSurvival, Foes: ThornFoes})');

function arena(...ids) {
  const g = new Run(542);
  g.start();
  g.choose(g.offers[0]);
  g.enter(g.rooms.find(room => room.type === 'fight').id);
  g.beds = [];
  g.enemies = [];
  g.clock = 0;
  Object.assign(g.player, {x: 100, y: 100, max: 4, hp: 4, invul: 0});
  for (const id of ids) {
    g.phase = 'reward';
    g.offers = [id];
    assert.ok(g.choose(id));
  }
  g.player.invul = 0;
  return g;
}

test('silk keeps the first 32 pixels of the walked trail through turns', () => {
  const g = arena('survival18');
  g.hurt('hazard', {});
  g.player.x = 119;
  Survival.tick(g, .01);
  g.player.y = 124;
  Survival.tick(g, .01);
  const thread = g.survivalState.arena.thread;
  assert.equal(thread.length, 32);
  assert.deepEqual(Array.from(thread.points, p => [p.x, p.y]), [[100,100], [119,100], [119,113]]);
  const enemy = g.spawn('mob', 119, 100, Foes.species[0]);
  Survival.tick(g, .01);
  assert.equal(g.survivalState.arena.pinned.enemy, enemy);
});

test('teacup counts only combat after acquisition and pauses between waves', () => {
  const g = arena();
  g.clock = 20;
  Survival.tick(g, .02);
  g.phase = 'reward';
  g.offers = ['survival47'];
  assert.ok(g.choose('survival47'));
  g.player.hp = 2;
  const enemy = g.spawn('mob', 160, 100, Foes.species[0]);
  g.clock = 24;
  Survival.tick(g, 4);
  assert.equal(g.player.hp, 2);
  enemy.hp = 0;
  g.clock = 34;
  Survival.tick(g, 10);
  g.spawn('mob', 160, 100, Foes.species[0]);
  g.clock = 41;
  Survival.tick(g, 7);
  assert.equal(g.player.hp, 2);
  g.clock = 42;
  Survival.tick(g, 1);
  assert.equal(g.player.hp, 2.25);
});

test('damage memory lasts six seconds across a room transition', () => {
  const g = arena('survival25');
  g.hurt('projectile', {});
  const next = g.rooms.find(room => room.id !== g.roomId && room.type === 'fight');
  g.enter(next.id);
  g.clock = 5.9;
  g.player.invul = 0;
  g.hurt('projectile', {});
  assert.equal(g.player.hp, 2.25);
});

test('survival forecast uses first contact with the actual projectile radius', () => {
  const g = arena('survival24');
  const large = {x: 158, y: 112, vx: -70, vy: 0, radius: 10, life: 3};
  const small = {...large, radius: 2};
  g.hostile = [small, large];
  Survival.tick(g, .02);
  const rays = g.survivalState.arena.rays;
  assert.equal(rays.length, 1);
  assert.equal(rays[0].b, large);
  assert.ok(rays[0].t < .8);
});

test('the owl pen only interrupts aimed fire and the wedge requires a blocked charge', () => {
  const g = arena('survival12','survival45');
  const e = g.spawn('mob', 150, 100, Foes.species[0]);
  Object.assign(e, {action: 'ring', wind: .5});
  Survival.tick(g,.01);
  g.beds = [{x: 130,y: 93,w: 5,h: 14}];
  Survival.tick(g,.01);
  assert.equal(e.wind,.5);
  g.beds = [{x: 155,y: 111,w: 16,h: 10}];
  Object.assign(e,{charge: .01, dashAngle: 0});
  Survival.tick(g,.01);
  e.x += 4;
  e.charge = 0;
  Survival.tick(g,.01);
  assert.equal(g.survivalExtra.visit.wedge, undefined);
});

test('a linked pair of charging enemies stays within its original separation until expiry', () => {
  const g = arena('survival21');
  const a = g.spawn('mob', 75, 100, Foes.species[0]);
  const b = g.spawn('mob', 125, 100, Foes.species[0]);
  g.player.shoot = 10;
  Object.assign(a, {age: 1, action: 'dash', charge: 1, chargeAge: 0, dashAngle: Math.PI});
  Object.assign(b, {age: 1, action: 'dash', charge: 1, chargeAge: 0, dashAngle: 0});
  for (let frame = 0; frame < 10; frame++) {
    g.step(.03);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y) <= 50.000001);
  }
  g.clock = 2;
  g.step(.03);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y) > 50);
});

test('abilities and a broken obstacle create their described protection in a cleared room', () => {
  const g = arena('survival02','survival05','survival16','survival29');
  g.room.clear = true;
  assert.ok(g.dash());
  const area = g.survivalState.arena;
  assert.ok(area.anchor && area.shutter && area.shutter.lure);
  const obstacle = {x: 110, y: 105, w: 10, h: 10, hp: 1};
  g.beds.push(obstacle);
  g.breakProp(obstacle,1);
  assert.equal(area.stump.x,115);
  assert.equal(area.stump.y,110);
});

test('each morning dew increases capacity and heals one heart', () => {
  const g = arena();
  g.player.hp = 2;
  for (let copy=1;copy<=3;copy++) {
    g.phase='reward';
    g.offers=['vial'];
    assert.ok(g.choose('vial'));
    assert.equal(g.player.max,4+copy);
    assert.equal(g.player.hp,2+copy);
  }
  assert.equal(g.canChoose('vial'),false);
});

test('garnet refunds at most the health actually lost when the phoenix revives its wearer', () => {
  const g = arena('survival15','survival19');
  g.player.hp = .25;
  g.hurt('hazard',{});
  assert.equal(g.player.hp,1);
  const stone = g.survivalState.arena.stone;
  assert.equal(stone.amount,.25);
  Object.assign(g.player,{x: stone.x, y: stone.y});
  Survival.tick(g,.01);
  assert.equal(g.player.hp,1.25);
});
