import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run, Foes} = loadCombatHarness('({Run: ThornGame.Run, Foes: ThornFoes})');

function arena(...ids) {
  const g = new Run(542);
  g.start();
  g.phase='play';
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

test('each morning dew increases capacity and heals half a heart', () => {
  const g = arena();
  g.player.hp = 2;
  for (let copy=1;copy<=3;copy++) {
    g.phase='reward';
    g.offers=['vial'];
    assert.ok(g.choose('vial'));
    assert.equal(g.player.max,4+copy*.5);
    assert.equal(g.player.hp,2+copy*.5);
  }
  assert.equal(g.canChoose('vial'),false);
});

test('multiple reductions cannot stack on the same hit and only actual HP loss triggers the counter',()=>{
  const g=arena('survival07','survival24','survival25','survival26');
  const e=g.spawn('mob',105,100,Foes.species[0]);e.hp=e.max=40;e.armor=0;
  g.player.hp=2;g.hurt('contact',e,.25);assert.equal(g.player.hp,2);assert.equal(e.hp,40);
  assert.equal(Object.keys(g.guardReady).length,1);assert.equal(g.passiveHitUntil,0);
  g.clock=1;g.player.invul=0;g.hurt('contact',e,1);assert.equal(g.player.hp,1);
  assert.ok(Math.abs(e.hp-(40-g.attackPower*.82))<1e-8);assert.equal(g.passiveHitUntil,5);
});

test('pulse ward is spent before HP, expires and never stacks on repeated inputs',()=>{
  const g=arena('survival05'),e=g.spawn('bud',250,150);g.player.hp=2;
  assert.ok(g.dash());assert.equal(g.castWard,.25);g.player.invul=0;
  g.hurt('contact',e,.5);assert.equal(g.player.hp,1.75);assert.equal(g.castWard,0);
  g.clock=1;g.player.dashTime=0;g.player.dashCD=0;assert.ok(g.dash());assert.equal(g.castWard,0);
  g.clock=10;g.player.dashTime=0;g.player.dashCD=0;assert.ok(g.dash());assert.equal(g.castWard,.25);
  g.clock=14;g.player.invul=0;
  g.hurt('contact',e,.5);assert.equal(g.player.hp,1.25);
});

test('healing needs combat, obeys the shared timer, pauses in menus and starts fresh in the next room',()=>{
  const g=arena('survival19','survival38','survival15'),e=g.spawn('bud',420,160);
  g.enemyStep=()=>{};g.player.shoot=1e6;g.player.hp=1;g.clock=7;
  g.phase='shop';for(let i=0;i<300;i++)g.step(.03);assert.equal(g.player.hp,1);
  g.phase='play';for(let i=0;i<242;i++)g.step(.03);assert.equal(g.player.hp,1.25);
  const next=g.rooms.find(r=>r!==g.room&&r.type==='fight');g.enter(next.id);assert.equal(Object.keys(g.healProgress).length,0);
  g.player.hp=.25;g.player.invul=0;g.hurt('contact',e);assert.equal(g.player.hp,1);assert.ok(g.phoenixUsed);
  g.player.invul=0;g.hurt('contact',e,2);assert.equal(g.phase,'lost');
});
